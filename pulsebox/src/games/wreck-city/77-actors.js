  /* ================= 3D: zombies, gore, cars, effects and the camera ================= */
  // Every body part of every person (and every corpse and flying limb) is one instance of a shared shape, so all the
  // people in view cost about a dozen draw calls however many there are.
  let I = null, CV = null;
  let mA, mB, mW, BM, HM, KT, KS, eA, vA, vB, cT;   // scratch objects, made once three.js is here
  // one splat of the bloater's acid, drawn once into a texture: a wet, uneven puddle with runs and flung drops round
  // it, a dark burnt rim, a brighter deep middle, bubbles and a glossy shine (v picks one of four shapes)
  function slimeTex(v) {
    let sd = 1234 + v * 977; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    return canvasTex(256, 256, g => {
      const cx = 128, cy = 128, R = 80, TAU2 = Math.PI * 2, shapes = [];
      const blob = (x, y, rad, amp) => { const ph = [rnd() * 6, rnd() * 6, rnd() * 6], pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU2, q = rad * (1 + amp * (.55 * Math.sin(3 * a + ph[0]) + .3 * Math.sin(5 * a + ph[1]) + .2 * Math.sin(8 * a + ph[2]))); pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } return pts; };
      const trace = pts => { g.moveTo((pts[0][0] + pts[pts.length - 1][0]) / 2, (pts[0][1] + pts[pts.length - 1][1]) / 2); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.closePath(); };
      shapes.push(blob(cx, cy, R * .86, .16));
      // runs: tapering tongues out from the middle, ending in a fat drop
      const nr = 5 + (rnd() * 4 | 0);
      for (let k = 0; k < nr; k++) { const a = rnd() * TAU2, L = R * (1.02 + rnd() * .34), w = 6 + rnd() * 9, tx = cx + Math.cos(a) * L, ty = cy + Math.sin(a) * L, nx = -Math.sin(a), ny = Math.cos(a), bx = cx + Math.cos(a) * R * .5, by = cy + Math.sin(a) * R * .5;
        shapes.push([[bx + nx * w * 1.6, by + ny * w * 1.6], [tx + nx * w * .4, ty + ny * w * .4], [tx + Math.cos(a) * w * .6, ty + Math.sin(a) * w * .6], [tx - nx * w * .4, ty - ny * w * .4], [bx - nx * w * 1.6, by - ny * w * 1.6]]);
        shapes.push(blob(tx, ty, 3 + w * .45, .1)); }
      // flung drops
      const nd = 7 + (rnd() * 7 | 0); for (let k = 0; k < nd; k++) { const a = rnd() * TAU2, d = R * (1.12 + rnd() * .38); shapes.push(blob(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + rnd() * 5, .15)); }
      const all = () => { g.beginPath(); for (const p of shapes) trace(p); };
      g.lineJoin = 'round'; all(); g.lineWidth = 7; g.strokeStyle = '#24560c'; g.stroke();
      const gr = g.createRadialGradient(cx - 10, cy - 12, 8, cx, cy, R * 1.55); gr.addColorStop(0, '#d4ff6a'); gr.addColorStop(.35, '#9cec3c'); gr.addColorStop(.75, '#5cb81f'); gr.addColorStop(1, '#3b8a14');
      all(); g.fillStyle = gr; g.fill();
      // the deep middle, a shade lighter and a little see-through, and its rim
      const core = blob(cx + 4, cy + 3, R * .55, .2); g.beginPath(); trace(core); g.fillStyle = 'rgba(200,255,120,.38)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(40,100,10,.35)'; g.stroke();
      // bubbles: some whole, some popped into rings
      for (let k = 0; k < 14; k++) { const a = rnd() * TAU2, d = rnd() * R * .78, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, r = 1.5 + rnd() * 6;
        g.beginPath(); g.arc(x, y, r, 0, TAU2); if (rnd() < .6) { g.fillStyle = 'rgba(210,255,150,.45)'; g.fill(); } g.lineWidth = 1.3; g.strokeStyle = 'rgba(235,255,200,.8)'; g.stroke();
        g.beginPath(); g.arc(x - r * .35, y - r * .35, Math.max(.6, r * .25), 0, TAU2); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); }
      // the wet shine
      g.save(); g.translate(cx - 22, cy - 26); g.rotate(-.6); g.beginPath(); g.ellipse(0, 0, 26, 8, 0, 0, TAU2); g.fillStyle = 'rgba(255,255,255,.42)'; g.fill(); g.beginPath(); g.ellipse(22, 14, 8, 3.5, 0, 0, TAU2); g.fillStyle = 'rgba(255,255,255,.32)'; g.fill(); g.restore();
    });
  }
  function initActors() {
    mA = new THREE.Matrix4(); mB = new THREE.Matrix4(); mW = new THREE.Matrix4(); BM = new THREE.Matrix4(); HM = new THREE.Matrix4(); KT = new THREE.Matrix4(); KS = new THREE.Matrix4(); eA = new THREE.Euler(); vA = new THREE.Vector3(); vB = new THREE.Vector3(); cT = new THREE.Color();
    const sc = X.scene, mk = (geo, mat, max, o) => {
      o = o || {}; const m = new THREE.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false;
      if (o.colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      if (o.order) m.renderOrder = o.order; sc.add(m);
      const P = { m, n: 0, max, ol: null };
      if (o.ol) { const q = new THREE.InstancedMesh(geo, o.ol, max); q.instanceMatrix = m.instanceMatrix; q.count = 0; q.frustumCulled = false; sc.add(q); P.ol = q; }
      return P;
    };
    const T0 = toon(0xffffff), OL = X.olPerson;
    I = {
      leg: mk(roundedBox(5.2, 13, 5.2, 2.2, 1).translate(0, -6.5, 0), T0, 1800, { colored: true, ol: OL }),
      shoe: mk(roundedBox(8, 3.6, 5.8, 1.5, 1), toon(0x26272c), 1800, { ol: OL }),
      thigh: mk(roundedBox(5.4, 7.8, 5.4, 2.3, 1).translate(0, -3.4, 0), T0, 1800, { colored: true, ol: OL }),   // a leg in two parts, so it bends at the knee
      shin: mk(roundedBox(5, 7.4, 5, 2.1, 1).translate(0, -3.3, 0), T0, 1800, { colored: true, ol: OL }),
      hip: mk(roundedBox(8.5, 6, 12, 2.4, 1), T0, 900, { colored: true, ol: OL }),
      torso: mk(roundedBox(9.5, 14, 14, 3.8, 1), T0, 900, { colored: true, ol: OL }),
      arm: mk(roundedBox(4.6, 11.5, 4.6, 2, 1).translate(0, -5.75, 0), T0, 1800, { colored: true, ol: OL }),
      hand: mk(new THREE.SphereGeometry(2.8, 8, 6), T0, 1800, { colored: true }),
      head: mk(new THREE.SphereGeometry(7.6, 12, 9), T0, 900, { colored: true, ol: OL }),
      hair: mk(new THREE.SphereGeometry(8.1, 12, 6, 0, Math.PI * 2, 0, Math.PI * .5).rotateZ(.5), T0, 900, { colored: true }),
      eye: mk(new THREE.SphereGeometry(1.3, 6, 5), basic(0x15171d), 1800),
      visor: mk(new THREE.BoxGeometry(6, 1.4, 10), T0, 600, { colored: true }),
      mask: mk(new THREE.BoxGeometry(2.4, 4, 12.5), T0, 600, { colored: true }),
      gun: mk(new THREE.BoxGeometry(1, 1, 1).translate(.5, 0, 0), toon(0xffffff), 300, { colored: true }),
      stump: mk(new THREE.SphereGeometry(1, 10, 8), toon(0xc4161e), 600),
      bone: mk(new THREE.SphereGeometry(1, 6, 5), toon(0xf3ead8), 900),
      chunk: mk(new THREE.IcosahedronGeometry(1, 0), toon(0xffffff), 500, { colored: true }),
      drop: mk(new THREE.SphereGeometry(1, 6, 4), basic(0xd4262e), 800),
      print0: null, print1: null, print2: null, print3: null,
      pool: mk(new THREE.CylinderGeometry(1, 1, .5, 16), basic(0xa31f26, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 80, { order: 2 }),
      shadow: mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: X.shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 1200, { order: 1 }),
      glow: mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 60, { colored: true, order: 3 }),
      fire: mk(new THREE.IcosahedronGeometry(1, 0), basic(0xffffff), 700, { colored: true }),
      smoke: mk(new THREE.IcosahedronGeometry(1, 1), basic(0xffffff, { transparent: true, opacity: .55, depthWrite: false }), 500, { colored: true, order: 4 }),
      spark: mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffe38a), 300),
      tracer: mk(new THREE.BoxGeometry(1, 1, 1).translate(.5, 0, 0), basic(0xffffff), 300, { colored: true }),
      flash: mk(new THREE.OctahedronGeometry(1, 0), basic(0xffffff), 60, { colored: true }),
      rocket: mk(roundedBox(20, 6, 6, 2.5, 1), toon(0x3d5a3a), 40),
      nade: mk(new THREE.SphereGeometry(5.5, 10, 8), toon(0x3e5a2e), 60, { ol: OL }),
      pk: mk(roundedBox(1, 1, 1, .18, 1), toon(0xffffff), 400, { colored: true }),
      spray: mk(new THREE.SphereGeometry(1, 5, 4), basic(0xeaf6ff), 300),
      slime: mk(new THREE.SphereGeometry(1, 10, 8), toon(0xffffff), 400, { colored: true }),
    };
    // the acid splats: four hand-drawn shapes, each its own pool (a splat is a flat card turned to any angle)
    for (let v = 0; v < 4; v++) I['splat' + v] = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: slimeTex(v), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 60, { colored: true, order: 3 });
    // the player's x-ray: the same instance slots (the player is always drawn first, so slots 0..n), in a flat colour,
    // drawn only where something is already in front of them (a roof, a tree, a car), so a building never hides you.
    // Order: the world (0-1), then this (3), then the people themselves (4), so it never paints over your own body.
    { const xm = basic(0xffd23f, { depthFunc: THREE.GreaterDepth, depthWrite: false }); X.xr = {};
      for (const k of ['leg', 'hip', 'torso', 'arm', 'hand', 'head', 'hair', 'gun', 'visor', 'mask']) {
        const P = I[k], q = new THREE.InstancedMesh(P.m.geometry, xm, P.max); q.instanceMatrix = P.m.instanceMatrix; q.count = 0; q.visible = false; q.frustumCulled = false; q.renderOrder = 3; sc.add(q);
        P.m.renderOrder = 4; if (P.ol) P.ol.renderOrder = 4; X.xr[k] = { m: q, n: 0 };
      } }
    { // a shoe print: the ball of the foot and the heel, toe pointing along +x
      const sole = new THREE.Shape(); sole.absellipse(1.8, 0, 3.3, 1.9, 0, TAU); const heel = new THREE.Shape(); heel.absellipse(-3.4, 0, 1.7, 1.5, 0, TAU);
      const geo = new THREE.ShapeGeometry([sole, heel], 6).rotateX(-Math.PI / 2);
      [.78, .52, .32, .15].forEach((o, i) => { I['print' + i] = mk(geo, basic(0x6e080b, { transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 80, { order: 3 }); });
    }
    // cars: one paint shape and one trim shape per model, made once
    CV = { vis: new Map(), geo: {}, seat: {}, ol: basic(0x15171d, { side: THREE.BackSide }), lr: [basic(0x5a1418), basic(0xff2e3a)], lb: [basic(0x162a5a), basic(0x3a8bff)], blood: toon(0x8f0b10), dead: toon(0x2b2724), frame: 0 };
    for (const k in CARS) CV.geo[k] = carGeo(CARS[k], k);
    cityMarkers();
    X.aim = new THREE.Mesh(new THREE.RingGeometry(7, 10, 24).rotateX(-Math.PI / 2), basic(0xffffff, { transparent: true, opacity: .8, depthTest: false }));
    X.aim.renderOrder = 7; sc.add(X.aim);
    X.booms = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), basic(0xfff6d0, { transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 6; sc.add(m); X.booms.push(m); }
    initMeta3();
    // hats, gear and other solid extras draw after the x-ray too, or a backpack would light up the shirt under it
    for (const k in I2) { const P = I2[k]; if (!P.m.material.transparent && !P.m.renderOrder) { P.m.renderOrder = 4; if (P.ol) P.ol.renderOrder = 4; } }
  }
  // skulls (rampages) and the shop markers: part of the district's group
  function cityMarkers() {
    const sc = X.cityG;
    for (const s of city.skulls) { s.mesh = makeSkull(); sc.add(s.mesh); }
    for (const s of city.shops) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(s.kind === 'spray' ? 40 : 24, s.kind === 'spray' ? 48 : 31, 36).rotateX(-Math.PI / 2), basic(col(SHOPS[s.kind].col), { transparent: true, opacity: .85, depthWrite: false }));
      ring.position.set(s.x, 1, s.y); ring.renderOrder = 2; const bg = blkG(s.x, s.y); bg.add(ring); s.ring = ring;
      const tex = canvasTex(64, 64, c => { c.font = "48px 'Lilita One', 'Arial Black', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = '#14161c'; if (s.kind === 'gun') { c.strokeText('$', 32, 35); c.fillStyle = '#fff'; c.fillText('$', 32, 35); } else { c.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 7 : 20, a = i * Math.PI / 4 - Math.PI / 2; c.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } c.closePath(); c.lineJoin = 'round'; c.stroke(); c.fillStyle = '#fff'; c.fill(); } });
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false })); sp.scale.set(34, 34, 1); sp.position.set(s.x, 40, s.y); sp.renderOrder = 6; bg.add(sp); s.icon = sp;
    }
  }
  const reset = P => { P.n = 0; };
  // REC (while set): every put is also written down, so a body that will never move again is worked out once (drawCorpse3)
  let REC = null;
  function put(P, m, c) {
    if (REC) { REC.P.push(P); const e = m.elements; for (let i = 0; i < 16; i++) REC.m.push(e[i]); REC.c.push(c ? c.r : -1, c ? c.g : 0, c ? c.b : 0); }
    if (P.n >= P.max) return; P.m.setMatrixAt(P.n, m); if (c) P.m.setColorAt(P.n, c); P.n++;
  }
  // put a written-down body back: its parts straight into the instance slots, no matrix maths
  function replay(Q) {
    const Ps = Q.P, M = Q.m, Cc = Q.c;
    for (let i = 0; i < Ps.length; i++) {
      const P = Ps[i]; if (P.n >= P.max) continue;
      const a = P.m.instanceMatrix.array, o = P.n * 16, j = i * 16; for (let k = 0; k < 16; k++) a[o + k] = M[j + k];
      if (Cc[i * 3] >= 0 && P.m.instanceColor) { const ca = P.m.instanceColor.array, q = P.n * 3; ca[q] = Cc[i * 3]; ca[q + 1] = Cc[i * 3 + 1]; ca[q + 2] = Cc[i * 3 + 2]; }
      P.n++;
    }
  }
  // an empty pool is hidden (no draw call) and only the slots in use are sent to the GPU, not the whole buffer, every frame
  function flush(P) {
    const m = P.m, n = P.n; m.count = n; m.visible = n > 0; if (P.ol) { P.ol.count = n; P.ol.visible = n > 0; }
    if (!n) return;
    const a = m.instanceMatrix; a.updateRange.offset = 0; a.updateRange.count = n * 16; a.needsUpdate = true;
    const c = m.instanceColor; if (c) { c.updateRange.offset = 0; c.updateRange.count = n * 3; c.needsUpdate = true; }
  }
  // local transform: move to the joint (px, py, pz), turn (rx, ry, rz), then move by (ox, oy, oz) along the turned axes
  function loc(px, py, pz, rx, ry, rz, ox = 0, oy = 0, oz = 0, s = 1) {
    eA.set(rx, ry, rz); mA.makeRotationFromEuler(eA); vA.set(ox, oy, oz).applyMatrix4(mA);
    if (s !== 1) mA.scale(vB.set(s, s, s));
    mA.setPosition(px + vA.x, py + vA.y, pz + vA.z); return mA;
  }
  const wm = (B, L) => mW.multiplyMatrices(B, L);
  function shadow(x, y, sx, sz, a) { mA.makeRotationY(-(a || 0)); mA.scale(vB.set(sx, 1, sz)); mA.setPosition(x, .6, y); put(I.shadow, mA); }

  /* ---------- people ---------- */
  const CHAR = { skin: '#3a2a22', hair: '#1c1714', shirt: '#2a2420', pants: '#231e1b' };
  const GUNS = { pistol: [10, 3.4, 2.6], smg: [15, 4.2, 3], shotgun: [24, 3.4, 3], rifle: [26, 3.8, 3], grenade: [0, 0, 0], flamer: [22, 5.5, 5.5], rocket: [32, 6.5, 6.5], minigun: [26, 7, 7],
    revolver: [14, 4.4, 3], autoshot: [24, 5.4, 4], goldsmg: [16, 4.6, 3.2], sniper: [40, 3.6, 3], launcher: [26, 7.5, 7.5], laser: [30, 5.4, 4.4], gibray: [28, 8.5, 8.5],
    dualpist: [11, 3.6, 2.8], nailgun: [16, 6, 3.6], dbarrel: [28, 3.6, 4.4], crossbow: [24, 3.2, 3], lmg: [30, 5.6, 3.8], dragon: [24, 4, 3.4], drum: [22, 4.6, 3.4],
    tesla: [22, 6, 5], boomrifle: [30, 4.6, 3.6], flak: [26, 7, 6], cluster: [30, 7.5, 7.5], railgun: [42, 4.4, 4], plasma: [28, 6, 5], nuke: [32, 9, 9], blackhole: [26, 9.5, 9.5] };
  // a second piece on the bigger guns: [x, y, len, height, width, colour or null for the gun's own]
  const GUN2 = { flamer: [-8, 25, 7, 12, 9, '#d8402e'], rocket: [-8, 25, 10, 6, 6], minigun: [-8, 25, 7, 6, 6], sniper: [14, 30.5, 12, 3, 3, '#14161c'], launcher: [0, 21.5, 10, 4, 4, '#2a2e24'],
    laser: [20, 26.5, 14, 3, 3, '#5ff4ff'], gibray: [18, 26.5, 10, 10.5, 10.5, '#e066ff'], goldsmg: [6, 22, 4, 6, 3],
    dualpist: [6, 22, 4, 6, 3], nailgun: [4, 22, 5, 5, 4, '#2c2f36'], crossbow: [16, 26.5, 3, 2, 22, '#c8a06a'], lmg: [6, 23, 6, 6, 6, '#2c2f36'], dragon: [-4, 24, 8, 3, 3, '#ff8a3d'],
    drum: [4, 23, 7, 7, 7, '#3a2a1a'], tesla: [16, 26.5, 8, 7, 7, '#8fe3ff'], boomrifle: [24, 26.5, 8, 5, 5, '#ffb347'], flak: [18, 26.5, 8, 8, 8, '#2a2e24'], cluster: [-8, 25, 10, 6, 6, '#3a1a22'],
    railgun: [20, 26.5, 26, 1.6, 6, '#7dff6a'], plasma: [18, 26.5, 10, 4, 4, '#ff4dd2'], nuke: [26, 26.5, 8, 11, 11, '#ffe066'], blackhole: [18, 26.5, 10, 11, 11, '#6a2fd0'] };
  function pc(hex, flash) { if (!flash) return col(hex); return cT.copy(col(hex)).lerp(col('#ffffff'), flash); }
  // a whole person on top of base matrix B (feet at the origin, facing +X)
  // (the pose objects below are reused, one for the living and one for the dead, and the loops count instead of walking
  // little arrays: the same bodies, drawn the same way, without making garbage for every person every frame)
  const NOMISS = Object.freeze({}), PO = { flash: 0, leg: [0, 0], legX: [0, 0], knee: [0, 0], ank: [0, 0], arm: [[0, 0, 0], [0, 0, 0]], lean: 0, headX: 0, headZ: 0, twist: 0, roll: 0, armTw: 0 }, CO = { miss: null, burnt: false, leg: [0, 0], legX: [0, 0], arm: [[0, 0, 0], [0, 0, 0]], headZ: 0, headX: 0 };
  const arm2 = (A, a, b, c, d, e, f) => { A[0][0] = a; A[0][1] = b; A[0][2] = c; A[1][0] = d; A[1][1] = e; A[1][2] = f; return A; };
  let RDT = 1 / 60;   // this frame's time step, for the smoothed walk blend and turning (set in render3)
  function bodyParts(B, L, o) {
    const fl = o.flash || 0, miss = o.miss || NOMISS, burnt = o.burnt;
    const C = k => pc(burnt ? CHAR[k] || '#2a2420' : L[k], fl);
    // legs and shoes
    for (let s = -1; s <= 1; s += 2) {
      const key = s < 0 ? 'legL' : 'legR';
      if (miss[key]) { put(I.stump, wm(B, loc(0, 13, s * 3.3, 0, 0, 0, 0, 0, 0, 3))); put(I.bone, wm(B, loc(0, 12, s * 3.3, 0, 0, 0, 0, 0, 0, 1.4))); continue; }
      const i = s < 0 ? 0 : 1, rz = o.leg[i], rx = o.legX ? o.legX[i] : 0, kn = o.knee ? o.knee[i] : 0, an = o.ank ? o.ank[i] : 0;
      // hip, then knee (the shin folds back), then ankle (the foot turns to stay flat on the ground)
      KT.copy(wm(B, loc(0, 13, s * 3.3, rx, 0, rz))); put(I.thigh, KT, C('pants'));
      KS.multiplyMatrices(KT, loc(0, -6.4, 0, 0, 0, -kn)); put(I.shin, KS, C('pants'));
      put(I.shoe, mW.multiplyMatrices(KS, loc(0, -5, 0, 0, 0, an, 1.6, 0, 0)));
    }
    put(I.hip, wm(B, loc(0, 14.5, 0, 0, 0, 0)), C('pants'));
    put(I.torso, wm(B, loc(0, 22, 0, o.roll || 0, o.twist || 0, o.lean || 0)), C('shirt'));
    if (L.band && !burnt) put(I.mask, wm(B, loc(4.9, 22, 0, 0, 0, 0, 0, 0, 0, .9)), pc(L.band, fl));
    // arms and hands
    for (let s = -1; s <= 1; s += 2) {
      const key = s < 0 ? 'armL' : 'armR', i = s < 0 ? 0 : 1;
      if (miss[key]) { put(I.stump, wm(B, loc(0, 27.5, s * 9, 0, 0, 0, 0, 0, 0, 2.6))); continue; }
      const a = o.arm[i], tw = o.armTw || 0, ax = s * 9 * Math.sin(tw), ay = 27.5 - s * 9 * Math.sin(o.roll || 0) * .5;   // the shoulders ride the torso's twist and sway
      put(I.arm, wm(B, loc(ax, ay, s * 9, a[0], a[1], a[2])), C('shirt'));
      put(I.hand, wm(B, loc(ax, ay, s * 9, a[0], a[1], a[2], 0, -11.8, 0)), C('skin'));
    }
    // head
    if (miss.head) { put(I.stump, wm(B, loc(0, 29.5, 0, 0, 0, 0, 0, 0, 0, 4.4))); put(I.bone, wm(B, loc(0, 31, 0, 0, 0, 0, 0, 0, 0, 1.6))); return; }
    HM.copy(loc(0, 36.5, 0, (o.headX || 0) + (o.roll || 0) * .6, (o.twist || 0) * -.5, o.headZ || 0));
    put(I.head, wm(B, HM), C('skin'));
    const top = L.helmet || L.cap || L.hair;
    put(I.hair, wm(B, mB.multiplyMatrices(HM, loc(0, 0, 0, 0, 0, 0, 0, 0, 0, L.helmet ? 1.1 : 1))), pc(burnt ? '#1c1714' : top, fl));
    if (L.cap && !burnt) put(I.visor, wm(B, mB.multiplyMatrices(HM, loc(7.5, 3.6, 0, 0, 0, -.15))), pc(L.cap, fl));
    for (let s = -1; s <= 1; s += 2) put(I.eye, wm(B, mB.multiplyMatrices(HM, loc(6.5, .8, s * 2.7, 0, 0, 0))));
    if (L.bt && I2) bossParts(B, L, o);
  }
  // the legs for one moment of a step: thigh swing, knee bend (most as the foot swings through, a little as it takes
  // the weight), the ankle keeping the foot flat, and how far the body must drop so the lower foot stands on the ground
  // kind: 0 walk, 1 run, 2 zombie shamble (one good leg, one stiff leg dragged behind with the toe scuffing)
  function legPose(o, ph, mw, kind) {
    const sn = Math.sin(ph), cs = Math.cos(ph), sw = sn * mw, fw = Math.max(0, cs), bk = Math.max(0, -cs), L = o.leg, K = o.knee, A = o.ank;
    if (kind === 2) {
      L[0] = sw * .62; K[0] = (Math.pow(fw, 1.4) * .95 + bk * .2) * mw + .1;
      L[1] = -sw * .3 - .12 * mw; K[1] = .06 + bk * .14 * mw; o.legX[0] = 0; o.legX[1] = .14 * mw;
      A[0] = -(L[0] - K[0]) * .85; A[1] = -(L[1] - K[1]) * .35 + .28 * mw;   // the dragged foot points its toe down
    } else {
      const th = kind ? .9 : .58, kf = kind ? 1.55 : 1.0, ks = kind ? .3 : .16;
      L[0] = sw * th; L[1] = -sw * th; o.legX[0] = o.legX[1] = 0;
      K[0] = (Math.pow(fw, 1.4) * kf + bk * ks) * mw + .06; K[1] = (Math.pow(bk, 1.4) * kf + fw * ks) * mw + .06;
      for (let i = 0; i < 2; i++) { const sh = L[i] - K[i]; A[i] = -sh * .85 + (sh < -.25 ? (sh + .25) * .6 : 0); }   // flat foot; the trailing foot pushes off its toes
    }
    // the hip sits as high as the lower foot allows (13.2 = a straight leg from hip to sole)
    let d = 0; for (let i = 0; i < 2; i++) { const h = 6.4 * Math.cos(L[i]) + 6.8 * Math.cos(L[i] - K[i]); if (h > d) d = h; }
    return d - 13.2;
  }
  function drawPerson3(p, gunId) {
    // smooth body movement: the walk blends in and out instead of snapping, the body turns toward where it faces instead
    // of flipping, the hips and shoulders counter-twist and the weight shifts from foot to foot; zombies lurch and drag a leg
    const L = p.look, run = p.state === 'flee' || p.state === 'burn', zed = !!L.zombie;
    const kb = 1 - Math.exp(-RDT * 9), kt = 1 - Math.exp(-RDT * 14);
    const mw = p._mw = (p._mw === undefined ? (p.moving ? 1 : 0) : p._mw) + ((p.moving ? 1 : 0) - (p._mw || 0)) * kb;
    if (p._sd === undefined) p._sd = Math.random() * 6;
    const ra = p._ra = p._ra === undefined ? p.a : p._ra + angD(p._ra, p.a) * kt;
    const ph = p.ph || 0, sd = p._sd, sw = Math.sin(ph) * mw, step = .5 - .5 * Math.cos(2 * ph);   // step: 0 with the feet together, 1 with them furthest apart
    const big = p === GS.pl ? 1 : bigOf(p);
    const o = PO, A = PO.arm, drop = legPose(o, ph, mw, zed ? 2 : run ? 1 : 0);
    const bob = drop * big + (run ? step * 2.4 * mw : 0) + (1 - mw) * Math.sin(K.t * 2 + sd) * .22;   // feet on the ground, a little air when running, breathing when standing
    mB.makeRotationY(-ra); mB.setPosition(p.x, bob, p.y); if (big !== 1) mB.scale(vA.set(big, big, big)); const B = BM.copy(mB);
    shadow(p.x, p.y, 26 * big, 22 * big, ra);
    o.flash = p.flash > 0 ? Math.min(1, p.flash * 8) : 0;
    o.lean = run ? -.15 * (.4 + .6 * mw) : -.04 * mw; o.headX = 0; o.headZ = 0; o.twist = -sw * (run ? .16 : .1); o.roll = Math.sin(ph) * .035 * mw; o.armTw = 0;
    const gun = gunId && GUNS[gunId];
    if (gun && gun[0]) {
      const rec = p === GS.pl ? p.recoil * .25 : 0;
      // the player's arms and gun turn toward the aim while the body keeps facing the way you walk
      const ya = p === GS.pl && !p.car && p.aim !== undefined ? -cl(angD(ra, p.aim), -1.35, 1.35) : 0;
      o.twist *= .5;   // the shoulders hold the gun steady: only the hips swing
      arm2(A, 0, ya - .35, Math.PI / 2 - .05 - rec, 0, ya + .35, Math.PI / 2 - .05 - rec);
      if (!handGun(B, gunId, ya, rec)) { put(I.gun, wm(B, loc(0, 26.5, 0, 0, ya, 0, 9 - rec * 10, 0, 0)).scale(vB.set(gun[0], gun[1], gun[2])), col(WBY[gunId].col));
      const g2 = GUN2[gunId]; if (g2) put(I.gun, wm(B, loc(0, g2[1], 0, 0, ya, 0, g2[0] - rec * 10, 0, 0)).scale(vB.set(g2[2], g2[3], g2[4])), col(g2[5] || WBY[gunId].col)); }
    } else if (gun) arm2(A, -.2, 0, -sw * .6, .5, 0, Math.PI * .85);   // a grenade held up, ready to throw
    else if (zed) {
      // a shambling lurch: one good leg, one dragging and turned out, the body rocking over it, arms reaching and swaying, the head lolling
      const ln = p.lunge > 0 ? .35 : 0, wb = sw * .16 + Math.sin(K.t * 2.2 + sd) * .06, sp = .08 + Math.sin(K.t * 1.7 + sd) * .05;
      arm2(A, 0, -sp, Math.PI / 2 - .25 + wb + ln, 0, sp, Math.PI / 2 - .25 - wb * .7 + ln);
      o.roll = Math.sin(ph) * .11 * mw + Math.sin(K.t * 1.3 + sd) * .05; o.twist = -sw * .14; o.armTw = o.twist * .6;
      o.lean = -(.14 + step * .08 * mw + ln * .4);
      o.headX = Math.sin(K.t * 1.4 + sd) * .26 + Math.sin(ph) * .08 * mw; o.headZ = -(.08 + step * .06 * mw);
    }
    else if (run) { const wg = sw * .45; arm2(A, Math.PI - .55 + wg, 0, .2, -(Math.PI - .55) - wg, 0, .2); o.headX = Math.sin(ph * 2) * .06 * mw; o.armTw = o.twist; }
    else { arm2(A, .12 + Math.abs(sw) * .05, 0, -sw * .7 + (1 - mw) * Math.sin(K.t * 2 + sd) * .03, -.12 - Math.abs(sw) * .05, 0, sw * .7 - (1 - mw) * Math.sin(K.t * 2 + sd) * .03); o.armTw = o.twist; o.headZ = -step * .03 * mw; }
    bodyParts(B, L, o);
    if (p === GS.pl && I2 && !p.dead) drawPlayerCos();
    if (p.burn > 0 || p.state === 'burn') burnFx(p.x, p.y, 1);
    if (p.redz && !p.dead && I.glow.m) { const k = (64 + Math.sin(K.t * 6 + sd) * 10) * big; mA.makeScale(k, 1, k); mA.setPosition(p.x, .9, p.y); put(I.glow, mA, col('#ff2a1a'));   // a glowing red zombie (97b-dh-core.js)
      if (GS.sparks && Math.random() < .25) GS.sparks.push({ x: p.x + rr(-12, 12), y: p.y + rr(-12, 12), vx: rr(-30, 30), vy: rr(-30, 30), t: 0, T: rr(.25, .5) }); }
  }
  // a body on its back (a corpse); run over by a car, it is down already and a little squashed, but still a whole 3D body
  function drawCorpse3(c) {
    // settled (done toppling and sliding, 30-gore.js): its parts were worked out once, so just put them back
    const Q = c.q3; if (Q && Q.x === c.x && Q.y === c.y) { replay(Q); return; }
    const h = c.a - Math.PI / 2, ch = Math.cos(h), sh = Math.sin(h);
    // a fresh body topples over (gravity: slow, then fast, then a little bounce); a run-over one is down at once
    const k = c.flat ? 1 : Math.min(1, (c.t || 0) / .42), e = k * k, bo = c.flat || k < 1 ? 0 : Math.max(0, Math.sin(Math.min(1, ((c.t || 0) - .42) / .25) * Math.PI)) * 3;
    eA.set(0, Math.PI - h, 0); mB.makeRotationFromEuler(eA); mA.makeRotationZ(Math.PI / 2 * e); mB.multiply(mA);
    if (c.flat) mB.scale(vB.set(.72, 1.04, 1.12));   // squashed a little (front to back), never paper-flat
    const bg = c.big || 1; if (bg !== 1) mB.scale(vB.set(bg, bg, bg));   // a big zombie stays big
    mB.setPosition(c.x - ch * 22 * e * bg, (c.flat ? 4.4 : 5.8 * e) * bg + bo, c.y - sh * 22 * e * bg);
    const B = BM.copy(mB), P = c.pose;
    const o = CO; o.miss = c.miss; o.burnt = c.burnt; o.legX[0] = .28 + P[2]; o.legX[1] = -(.28 + P[3]); arm2(o.arm, 1.25 + P[0], 0, .15, -(1.25 + P[1]), 0, .15); o.headZ = P[0] * .3; o.headX = P[1] * .5;
    const rec = (c.t || 0) >= 2;   // it will not move again: write its parts down this time
    if (rec) REC = { P: [], m: [], c: [], x: c.x, y: c.y };
    bodyParts(B, c.look, o);
    shadow(c.x, c.y, 30 * bg, 44 * bg, c.a);
    if (rec) { c.q3 = { P: REC.P, m: new Float32Array(REC.m), c: new Float32Array(REC.c), x: c.x, y: c.y }; REC = null; }
  }
  // a flying (or fallen) body part
  function drawGib3(o) {
    const L = o.look, air = o.still <= .6 && o.z > .5;
    const y = Math.max(0, o.z) + (o.k === 'head' ? 7.5 : o.k === 'torso' ? 5 : o.k === 'chunk' ? o.s * .6 : 2.6);
    if (air) eA.set(o.rot * .8, o.rot, o.rot * 1.3); else eA.set(Math.PI / 2, o.rot, 0, 'YXZ');
    mB.makeRotationFromEuler(eA); eA.order = 'XYZ'; mB.setPosition(o.x, y, o.y); const B = BM.copy(mB);
    const C = k => col(L ? L[k] : '#c4161e');
    if (o.k === 'head') {
      put(I.head, wm(B, loc(0, 0, 0, 0, 0, 0)), C('skin'));
      put(I.hair, wm(B, loc(0, 0, 0, 0, 0, 0)), col(L.helmet || L.cap || L.hair));
      for (const s of [-1, 1]) put(I.eye, wm(B, loc(6.5, .8, s * 2.7, 0, 0, 0)));
      put(I.stump, wm(B, loc(0, -6.6, 0, 0, 0, 0, 0, 0, 0, 3.6))); put(I.bone, wm(B, loc(0, -8, 0, 0, 0, 0, 0, 0, 0, 1.3)));
    } else if (o.k === 'arm') {
      put(I.arm, wm(B, loc(0, 5.75, 0, 0, 0, 0)), C('shirt')); put(I.hand, wm(B, loc(0, -6, 0, 0, 0, 0)), C('skin'));
      put(I.stump, wm(B, loc(0, 6, 0, 0, 0, 0, 0, 0, 0, 2.5))); put(I.bone, wm(B, loc(0, 7.5, 0, 0, 0, 0, 0, 0, 0, 1.2)));
    } else if (o.k === 'leg') {
      put(I.leg, wm(B, loc(0, 6.5, 0, 0, 0, 0)), C('pants')); put(I.shoe, wm(B, loc(1.6, -6.7, 0, 0, 0, 0)));
      put(I.stump, wm(B, loc(0, 6.8, 0, 0, 0, 0, 0, 0, 0, 2.8))); put(I.bone, wm(B, loc(0, 8.3, 0, 0, 0, 0, 0, 0, 0, 1.3)));
    } else if (o.k === 'torso') {
      put(I.torso, wm(B, loc(0, 0, 0, 0, 0, 0)), C('shirt'));
      put(I.stump, wm(B, loc(0, 7.5, 0, 0, 0, 0, 0, 0, 0, 4))); put(I.stump, wm(B, loc(0, -7, 0, 0, 0, 0, 0, 0, 0, 4.4)));
    } else if (o.k === 'bone') {
      for (const s of [-1, 1]) { put(I.bone, wm(B, loc(s * 6, 0, 1.5, 0, 0, 0, 0, 0, 0, 2))); put(I.bone, wm(B, loc(s * 6, 0, -1.5, 0, 0, 0, 0, 0, 0, 2))); }
      put(I.bone, wm(B, loc(0, 0, 0, 0, 0, 0)).scale(vB.set(6, 1.4, 1.4)));
    } else put(I.chunk, wm(B, loc(0, 0, 0, 0, 0, 0, 0, 0, 0, o.s * 1.1)), col(o.col));
    if (o.z > 2) shadow(o.x, o.y, 12, 12, 0);
  }
  function burnFx(x, y, s) {
    for (let k = 0; k < 4; k++) {
      const t = K.t * 7 + k * 1.7 + x * .01, a = (t % 1), r = (7 - a * 4) * s;
      mA.makeRotationY(t); mA.scale(vB.set(r, r * 1.5, r)); mA.setPosition(x + Math.sin(t * 2.3) * 6 * s, 10 + a * 34 * s, y + Math.cos(t * 1.9) * 6 * s);
      put(I.fire, mA, col(a < .4 ? '#ffe36a' : a < .7 ? '#ff9a2a' : '#e0451c'));
    }
  }

  /* ---------- cars ---------- */
  function carGeo(d, type) {
    if (d.x3) { const G = carGeoX(d, type); if (G) return d.art ? artGeo(d, type, G) : G; }   // the big garage's own shapes (77b-cars-x.js); a rig's trailer (77c-cars-art.js)
    const L = d.len, Wd = d.wid, P = new GB(), Tr = new GB(), hw = Wd / 2, W = '#ffffff';
    // lift: a monster truck's body sits high on huge wheels; a hover car floats
    const lift = d.monster ? 11 : d.hover ? 6 : 0, wr = d.monster ? 12 : 5.6, ww = d.monster ? 8 : 4.6;
    const sports = type === 'sports' || d.low, low = sports ? -2.5 : 0, roofY = (d.box ? 0 : 23) + low + lift;
    P.box(-L / 2, 5 + lift, -hw, L / 2, 14 + low * .4 + lift, hw, W);                                     // body
    if (d.box) {
      P.box(-L / 2 + 1, 14 + lift, -hw + 1, L * .12, 36 + lift, hw - 1, W, { nobot: true });            // the cargo box
      Tr.box(L * .12, 14 + lift, -hw * .86, L * .3, 24 + lift, hw * .86, '#2a3a4f', { nobot: true }); P.box(L * .12, 24 + lift, -hw * .86, L * .3, 26.5 + lift, hw * .86, W, { nobot: true });
    } else if (d.buggy) {
      // an open frame: a roll cage of bars (open on top, so you can be seen at the wheel), seats, a wheel and a windscreen
      const y0 = 14 + lift, y1 = y0 + (d.jeep ? 20 : 21), x0 = -L * .28, x1 = L * .05, zc = hw - 2, DK = '#2a2d35';
      for (const sx of [x0, x1]) for (const sz of [-1, 1]) Tr.box(sx - 1, y0, sz * zc - 1, sx + 1, y1, sz * zc + 1, DK);
      for (const sz of [-1, 1]) Tr.box(x0 - 1, y1 - 2, sz * zc - 1, x1 + 1, y1, sz * zc + 1, DK, { nobot: true });   // the side rails
      for (const sx of [x0, x1]) Tr.box(sx - 1, y1 - 2, -zc, sx + 1, y1, zc, DK, { nobot: true });                     // front and back hoops
      Tr.box(-L * .24, y0, -hw * .7, -L * .06, y0 + 6, hw * .7, '#3a2e24'); Tr.box(-L * .25, y0, -hw * .7, -L * .21, y0 + 10, hw * .7, '#3a2e24');   // the bench and its back
      Tr.geo(new THREE.BoxGeometry(1.4, 11, 1.4), M4(L * .03, y0 + 4.5, -hw * .35, 0, 0, .5), DK); Tr.geo(new THREE.CylinderGeometry(2.8, 2.8, .7, 14), M4(0, y0 + 9.5, -hw * .35, 0, 0, .8), '#16171c');   // the steering wheel
      Tr.box(L * .1, y0, -hw * .8, L * .13, y0 + 9, hw * .8, '#6f93b8');
    } else {
      const back = d.wagon ? -L * .46 : -L * .3;
      Tr.box(back, 14 + low * .4 + lift, -hw * .86, L * .15, roofY - .5, hw * .86, '#2a3a4f', { nobot: true }); // glass
      Tr.box(L * .1, 15 + low * .4 + lift, -hw * .6, L * .14, roofY - 2, hw * .6, '#6f93b8', { nobot: true });   // a shine on the windscreen
      P.box(back - .01 * L, roofY - .5, -hw * .88, L * .13, roofY + 2.5, hw * .88, W, { nobot: true });         // roof
      if (type === 'limo') for (let k = 1; k < 4; k++) Tr.box(back + k * L * .14, 14 + lift, -hw - .2, back + k * L * .14 + 2, roofY - 1, hw + .2, W);
    }
    if (d.bed) { P.box(-L / 2, 14 + lift, -hw, -L * .32, 19 + lift, -hw + 2.5, W, { nobot: true }); P.box(-L / 2, 14 + lift, hw - 2.5, -L * .32, 19 + lift, hw, W, { nobot: true }); P.box(-L / 2, 14 + lift, -hw, -L / 2 + 2.5, 19 + lift, hw, W, { nobot: true }); Tr.box(-L / 2 + 2.5, 14 + lift, -hw + 2.5, -L * .32, 14.6 + lift, hw - 2.5, '#3a2e24'); }
    // wheels (or hover pads), bumpers, lights
    if (d.hover) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) Tr.geo(new THREE.CylinderGeometry(6, 7, 3, 12), M4(sx * L * .3, 4, sz * (hw - 4)), '#4dfcff'); }
    else {
      const wg = new THREE.CylinderGeometry(wr, wr, ww, 14), hub = new THREE.CylinderGeometry(wr * .46, wr * .46, ww + .4, 8);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { Tr.geo(wg, M4(sx * L * .3, wr, sz * (hw - 1.5 + (d.monster ? 4 : 0)), Math.PI / 2), '#16171c'); Tr.geo(hub, M4(sx * L * .3, wr, sz * (hw - 1.4 + (d.monster ? 4.2 : 0)), Math.PI / 2), d.gold ? '#ffe27a' : '#b8bcc4'); }
      if (d.monster) for (const sz of [-1, 1]) Tr.box(-L * .32, 6, sz * hw * .3 - 1.5, L * .32, 9, sz * hw * .3 + 1.5, '#2a2d35');
    }
    Tr.box(L / 2 - .5, 4 + lift, -hw - .5, L / 2 + 2, 8 + lift, hw + .5, '#2a2d35'); Tr.box(-L / 2 - 2, 4 + lift, -hw - .5, -L / 2 + .5, 8 + lift, hw + .5, '#2a2d35');
    for (const s of [-1, 1]) { Tr.box(L / 2 - .2, 9 + lift, s * hw * .62 - 3, L / 2 + .8, 12.5 + lift, s * hw * .62 + 3, '#fff3b0'); Tr.box(-L / 2 - .8, 9 + lift, s * hw * .62 - 3, -L / 2 + .2, 12.5 + lift, s * hw * .62 + 3, '#d8402e'); }
    if (type === 'police') { Tr.box(-L * .19, 5.2, -hw - .3, L * .19, 13.8, hw + .3, '#1f2a44', { nobot: true }); Tr.box(-4, roofY + 2.5, -hw * .7, 4, roofY + 3.5, hw * .7, '#2a2d35'); }
    if (type === 'swat') Tr.box(-L * .2, 36, -hw * .6, -L * .05, 37, hw * .6, '#2a2d35');
    if (d.sign) { Tr.box(-4, roofY + 2.5, -6, 4, roofY + 8, 6, '#ffe066'); Tr.box(-4.3, roofY + 4, -3, 4.3, roofY + 6.5, 3, '#1f2229'); }
    if (d.stripe) { Tr.box(L * .15, 14.05 + low * .4 + lift, -2.6, L / 2, 14.6 + low * .4 + lift, 2.6, '#ffffff', { nobot: true }); if (!d.buggy) Tr.box(-L * .31, roofY + 2.55, -2.6, L * .13, roofY + 3, 2.6, '#ffffff', { nobot: true }); }
    if (d.spoiler) carMod(Tr, d, 'spoiler', roofY, lift);
    if (d.rack) carMod(Tr, d, 'rack', roofY, lift);
    if (d.cone) { Tr.geo(new THREE.ConeGeometry(7, 16, 10), M4(-L * .1, 44, 0, Math.PI), '#e0b070'); Tr.geo(new THREE.SphereGeometry(8, 10, 8), M4(-L * .1, 54, 0), '#ffc8e0'); Tr.geo(new THREE.SphereGeometry(2, 6, 4), M4(-L * .1, 62, 0), '#e0263a'); }
    if (d.plow) { Tr.box(L / 2 + 2, 2, -hw - 6, L / 2 + 6, 16, hw + 6, '#ffd23f'); for (let k = -2; k <= 2; k++) Tr.box(L / 2 + 5.5, 3, k * 8 - 1, L / 2 + 6.5, 15, k * 8 + 1, '#14161c'); Tr.box(-4, roofY + 2.5, -hw * .5, 4, roofY + 5, hw * .5, '#ff8a00'); }
    if (d.wagon) { Tr.box(-L * .44, 16 + lift, -hw - .3, -L * .1, 18 + lift, hw + .3, '#c8c8cc'); }
    if (d.hover) { Tr.box(-L * .5, 9 + lift, -hw - .4, L * .5, 10.5 + lift, hw + .4, '#4dfcff'); }
    return { paint: P.build(), trim: Tr.build(), roofY, h: d.box ? 37 + lift : roofY + 3, lift };
  }
  // the extra bits you can fit to your own cars in the garage
  // (d.mA: where a big-garage car's roof, rear, hood and sides are, from carGeoX)
  function carMod(Tr, d, id, roofY, lift) {
    const L = d.len, hw = d.wid / 2, A = d.mA, y = A ? A.rearY : 14 + lift;
    if (id === 'spoiler') { for (const s of [-1, 1]) Tr.box(-L / 2 + 2, y, s * hw * .6 - 1, -L / 2 + 5, y + 8, s * hw * .6 + 1, '#2a2d35'); Tr.box(-L / 2 - 1, y + 7, -hw - 1, -L / 2 + 7, y + 9, hw + 1, '#14161c'); }
    else if (A && (id === 'rack' || id === 'lightbar' || id === 'flames')) {
      const t = A.top, x0 = A.tx - A.tl / 2, x1 = A.tx + A.tl / 2;
      if (id === 'rack') { Tr.box(x0 + A.tl * .05, t, -hw * .8, x1 - A.tl * .05, t + 1.5, hw * .8, '#2a2d35'); Tr.box(x0 + A.tl * .12, t + 1.5, -hw * .5, A.tx + A.tl * .1, t + 7, hw * .4, '#8a5a30'); Tr.geo(new THREE.CylinderGeometry(5, 5, 3, 10), M4(Math.min(x1 - 5, A.tx + A.tl * .28), t + 3, hw * .45), '#16171c'); }
      else if (id === 'lightbar') { Tr.box(x1 - 6, t, -hw * .8, x1, t + 3, hw * .8, '#2a2d35'); for (let k = -2; k <= 2; k++) Tr.box(x1, t + .5, k * hw * .3 - 2, x1 + 1, t + 2.5, k * hw * .3 + 2, '#fff3b0'); }
      else { const sz = (A.sz || hw) + .3; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) Tr.box(A.fx + k * 5, A.fy - 7 + (k % 2) * 2, s * sz - .4, A.fx + k * 5 + 7 - k, A.fy - 3 + (k % 2), s * sz + .4, k % 2 ? '#ffd23f' : '#ff6a1a'); }
    }
    else if (id === 'bullbar') { Tr.box(L / 2 + 1, 3 + lift, -hw + 2, L / 2 + 4, 15 + lift, hw - 2, '#8a8f99'); for (const s of [-1, 1]) Tr.box(L / 2 + 1, 13 + lift, s * hw * .5 - 1, L / 2 + 5, 15 + lift, s * hw * .5 + 1, '#8a8f99'); }
    else if (id === 'rack') { const t = d.box ? 37 + lift : roofY + 2.5; Tr.box(-L * .28, t, -hw * .8, L * .1, t + 1.5, hw * .8, '#2a2d35'); Tr.box(-L * .2, t + 1.5, -hw * .5, -L * .02, t + 7, hw * .4, '#8a5a30'); Tr.geo(new THREE.CylinderGeometry(5, 5, 3, 10), M4(L * .04, t + 3, hw * .45), '#16171c'); }
    else if (id === 'lightbar') { const t = d.box ? 37 + lift : roofY + 2.5; Tr.box(-2, t, -hw * .8, 4, t + 3, hw * .8, '#2a2d35'); for (let k = -2; k <= 2; k++) Tr.box(4, t + .5, k * hw * .3 - 2, 5, t + 2.5, k * hw * .3 + 2, '#fff3b0'); }
    else if (id === 'flames') { for (const s of [-1, 1]) for (let k = 0; k < 4; k++) Tr.box(L * .1 + k * 5, y - 7 + (k % 2) * 2, s * (hw + .1) - .4, L * .1 + k * 5 + 7 - k, y - 3 + (k % 2), s * (hw + .1) + .4, k % 2 ? '#ffd23f' : '#ff6a1a'); }
    else if (id === 'exhaust') { for (const s of [-1, 1]) Tr.geo(new THREE.CylinderGeometry(1.8, 1.8, 7, 8), M4(-L / 2 - 2, 6 + lift, s * hw * .45, 0, 0, Math.PI / 2), '#c8ccd4'); }
    else if (id === 'armor') { for (const s of [-1, 1]) Tr.box(-L * .35, 6 + lift, s * (hw + .2) - .8, L * .35, 13 + lift, s * (hw + .2) + .8, '#3a3f4c'); }
  }
  function carVis(c) {
    let v = CV.vis.get(c); if (v) return v;
    const G0 = CV.geo[c.type], G = G0.art && c.d.art ? G0.art.cab : G0, g = new THREE.Group(); g.rotation.order = 'YXZ';   // G: an articulated rig's cab (its trailer: artVis)
    if ((c.mods && c.mods.length) || c.design) { const Tm = new GB(); for (const id of c.mods || []) if (id !== 'glow' && !(id === 'spoiler' && c.type === 'semi' && G !== G0)) carMod(Tm, c.d, id, G.roofY, G.lift || 0); if (c.design) seaDesign(Tm, c.d, c.design, G.lift || 0, c.type); if (Tm.p.length) { const mm = new THREE.Mesh(Tm.build(), X.vtoon); g.add(mm); g.userData.modGeo = mm.geometry; } }
    const paint = toon(col(c.col)), pm = new THREE.Mesh(G.paint, paint), tm = new THREE.Mesh(G.trim, X.vtoon), om = new THREE.Mesh(G.ol || G.paint, CV.ol);
    om.scale.set(1 + 2.2 / c.d.len, 1 + 2.2 / (c.d.x3 ? Math.max(24, G.h) : 24), 1 + 2.2 / c.d.wid); om.position.y = -.6; g.add(pm, tm, om);
    if (c.d.gold) { paint.emissive = col('#3a2a00').clone(); }
    const blood = new THREE.Mesh(new THREE.BoxGeometry(2, 9, c.d.wid * .9), CV.blood); blood.position.set(c.d.len / 2 + 1.2, 9, 0); blood.visible = false; g.add(blood);
    v = { g, paint, pm, blood, colNow: c.col, seen: 0, lr: null, lb: null };
    if (c.d.cop) { const bx = new THREE.BoxGeometry(6, 3.5, c.d.wid * .32); v.lr = new THREE.Mesh(bx, CV.lr[0]); v.lb = new THREE.Mesh(bx, CV.lb[0]); const y = (c.type === 'swat' ? 37 : G.roofY + 4.5) + 1.7; v.lr.position.set(0, y, -c.d.wid * .18); v.lb.position.set(0, y, c.d.wid * .18); g.add(v.lr, v.lb); }
    if (G !== G0) artVis(c, v, G0);
    X.scene.add(g); CV.vis.set(c, v); return v;
  }
  /* ---------- you, at the wheel of an open car ---------- */
  // The cars with no roof over the seat (or only a canopy on posts) show you sitting in them while you drive: the same
  // body, outfit, skin and gear as on foot, smaller to fit the seat, hands on the wheel or the handlebar, legs forward
  // under the dash. Closed cars hide you as before. Each: where the seat is in the car's own frame (x forward, y up,
  // z across; y: the top of the seat), how big you are in it, where your hands go (the wheel's middle and half its
  // width) and whether a hat fits (not under the tuk-tuk's canopy).
  const SEATS = {
    tuktuk: d => ({ x: 1.6, y: 16.5, z: 0, s: .44, w: [d.len / 2 - 14, 20, 0, 4.2], hat: false }),
    tractor: d => ({ x: -d.len / 2 + 12, y: 19, z: 0, s: .64, w: [-4.6, 24.5, 0, 2.6] }),
    roadster: d => ({ x: -d.len * .17, y: 15.5, z: -d.wid * .15, s: .62, w: [d.len * .02, 18.5, -d.wid * .15, 2.4] }),
    buggy: d => ({ x: -d.len * .155, y: 20, z: -d.wid * .175, s: .5, w: [0, 23.5, -d.wid * .175, 2.4] }),
  };
  SEATS.jeep = SEATS.buggy;
  const seatOf = c => { const f = SEATS[c.type]; if (!f) return null; const k = c.type; return CV.seat[k] || (CV.seat[k] = f(c.d)); };
  const DO = { flash: 0, leg: [1.32, 1.32], arm: [[0, 0, 0], [0, 0, 0]], lean: -.08, headX: 0 };
  function drawDriver3(c, v) {
    const S0 = seatOf(c), pl = GS.pl; if (!S0) return;
    const s = S0.s, oy = S0.y - 11.5 * s;   // the bottom of the hips on the seat
    v.g.updateMatrix();   // the car as it is drawn this frame: where it is, its heading, its roll and pitch
    mA.makeTranslation(S0.x, oy, S0.z); mA.scale(vB.set(s, s, s)); const B = BM.multiplyMatrices(v.g.matrix, mA);
    // each arm reaches from its shoulder to its side of the wheel (in the body's own units)
    const W = S0.w;
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, dx = (W[0] - S0.x) / s, dy = (W[1] - oy) / s - 27.5, dz = (W[2] + sd * W[3] - S0.z) / s - sd * 9, l = Math.hypot(dx, dy, dz) || 1;
      const th = Math.acos(cl(-dy / l, -1, 1)), ph = Math.atan2(-dz / l, dx / l), A = DO.arm[i]; A[0] = 0; A[1] = ph; A[2] = th;
    }
    // the head leans a little into the turns
    const da = v.pa === undefined ? 0 : angD(v.pa, c.a); v.pa = c.a; v.tr = (v.tr || 0) * .85 + da * 9;
    DO.headX = cl(v.tr * .12, -.25, .25);
    bodyParts(B, pl.look, DO);
    if (I2) drawPlayerCos(S0.hat === false);
  }
  function drawCars(fx, fy, R2) {
    CV.frame++;
    for (const c of GS.cars) {
      if (Math.abs(c.x - fx) > R2 || Math.abs(c.y - fy) > R2) continue;
      const v = carVis(c); v.seen = CV.frame; v.g.visible = true;
      v.g.position.set(c.x, 0, c.y); v.g.rotation.y = -c.a; v.g.rotation.x = cl(-(c.slide || 0) * .00045, -.1, .1); v.g.rotation.z = c.dead ? 0 : cl((c.lastV !== undefined ? (c.v - c.lastV) : 0) * -.004, -.05, .05); c.lastV = c.v;
      const want = c.dead ? '#2b2724' : c.col;
      if (v.colNow !== want) { v.paint.color.copy(col(want)); v.colNow = want; }
      { const hk = c.hitT > 0 ? .45 : 0; if (c.d.gold) v.paint.emissive.setRGB(Math.max(hk, .23), Math.max(hk, .16), hk); else v.paint.emissive.setRGB(hk, hk, hk); }
      v.blood.visible = false; if (v.blood.visible) v.blood.scale.set(1, .4 + c.bloodFront * .6, .3 + c.bloodFront * .7);
      if (v.lr) { const on = c.siren && !c.dead && Math.floor(c.lightT * 8) % 2; v.lr.material = CV.lr[on ? 1 : 0]; v.lb.material = CV.lb[!on && c.siren && !c.dead ? 1 : 0]; if (c.siren && !c.dead) { mA.makeScale(90, 1, 90); mA.setPosition(c.x, .8, c.y); put(I.glow, mA, col(on ? '#ff2e3a' : '#3a8bff')); } }
      shadow(c.x, c.y, c.d.len + 16, c.d.wid + 14, c.a);
      if (c.mods && c.mods.includes('glow') && !c.dead) { mA.makeRotationY(-c.a); mA.scale(vB.set(c.d.len + 40, 1, c.d.wid + 34)); mA.setPosition(c.x, .9, c.y); put(I.glow, mA, col(c.glow || '#4dfcff')); }
      if ((X.night || 0) > .4 && (c.ai === 'player' || c.ai === 'police') && !c.dead) { const [hx, hy] = carFwd(c); mA.makeRotationY(-c.a); mA.scale(vB.set(170, 1, 70)); mA.setPosition(c.x + hx * (c.d.len / 2 + 80), .9, c.y + hy * (c.d.len / 2 + 80)); put(I.glow, mA, col('#fff3c0')); }
      if (c.fireT > 0) { burnFx(c.x + Math.cos(c.a) * c.d.len * .3, c.y + Math.sin(c.a) * c.d.len * .3, 1.6); burnFx(c.x, c.y, 1.3); }
      if (v.tg) artPlace(c, v);
      if (c === GS.pl.car && !GS.pl.dead && !c.dead && SEATS[c.type]) drawDriver3(c, v);
    }
    let live = null;
    for (const [c, v] of CV.vis) if (v.seen !== CV.frame) {
      if (CV.frame - v.seen < 600 && (live || (live = new Set(GS.cars))).has(c)) { v.g.visible = false; if (v.tg) v.tg.visible = false; continue; }
      artDrop(v); X.scene.remove(v.g); v.paint.dispose(); v.blood.geometry.dispose(); if (v.lr) v.lr.geometry.dispose(); if (v.g.userData.modGeo) v.g.userData.modGeo.dispose(); CV.vis.delete(c);
    }
  }


  /* ---------- rampage skulls ---------- */
  function makeSkull() {
    const g = new THREE.Group(), B = new GB();
    B.geo(new THREE.SphereGeometry(11, 16, 12), M4(0, 4, 0), '#f3ead8'); B.geo(roundedBox(13, 7, 12, 2, 1), M4(4, -5, 0), '#f3ead8');
    for (const s of [-1, 1]) B.geo(new THREE.SphereGeometry(3.4, 8, 6), M4(8.6, 4, s * 4.2), '#1f2229');
    B.geo(new THREE.ConeGeometry(2, 3.5, 3), M4(10.4, -.5, 0, 0, 0, -Math.PI / 2), '#1f2229');
    const m = new THREE.Mesh(B.build(), X.vtoon), o = new THREE.Mesh(m.geometry, outlineMat(.9)); g.add(m, o);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(30, 24).rotateX(-Math.PI / 2), basic(0xff3030, { transparent: true, opacity: .35, depthWrite: false })); glow.position.y = -27; g.add(glow);
    g.scale.setScalar(1.3); return g;
  }

  /* ---------- effects that live only for a moment ---------- */
  function stepEffects(dt) {
    for (let i = GS.fire.length - 1; i >= 0; i--) { const f = GS.fire[i]; f.t += dt; if (f.t > f.T) GS.fire.splice(i, 1); }
    for (let i = GS.booms.length - 1; i >= 0; i--) { const b = GS.booms[i]; b.t += dt; if (b.t > b.T) GS.booms.splice(i, 1); }
    for (let i = GS.sparks.length - 1; i >= 0; i--) { const s = GS.sparks[i]; s.t += dt; if (s.t > s.T) { GS.sparks.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; }
    for (let i = GS.tracers.length - 1; i >= 0; i--) { const t = GS.tracers[i]; t.t += dt; if (t.t > .07) GS.tracers.splice(i, 1); }
    for (let i = GS.flashes.length - 1; i >= 0; i--) { const f = GS.flashes[i]; f.t += dt; if (f.t > .05) GS.flashes.splice(i, 1); }
  }
  function drawEffects3(fx, fy, R2) {
    const near = (x, y, m = 0) => Math.abs(x - fx) < R2 + m && Math.abs(y - fy) < R2 + m;
    for (const f of GS.fire) { if (f.t < 0 || !near(f.x, f.y)) continue; const k = f.t / f.T, r = f.r * (1 - k * .55) * .8; mA.makeRotationY(f.x + k * 3); mA.scale(vB.set(r, r * 1.3, r)); mA.setPosition(f.x, 6 + k * 34 + r * .5, f.y); put(I.fire, mA, col(k < .3 ? '#fff0a0' : k < .6 ? '#ff9a2a' : '#c8401a')); }
    for (const s of GS.smoke) { if (s.t < 0 || !near(s.x, s.y)) continue; const k = s.t / s.T, r = s.r * (k > .75 ? (1 - k) * 4 : 1); mA.makeRotationY(s.x); mA.scale(vB.set(r, r, r)); mA.setPosition(s.x, 14 + s.t * 46, s.y); put(I.smoke, mA, col(s.dark ? '#3a383c' : '#d8d8dc')); }
    let bi = 0;
    for (const b of GS.booms) { if (bi >= X.booms.length) break; const m = X.booms[bi++], k = b.t / b.T; m.visible = true; m.scale.setScalar(b.r * (.35 + k * .75)); m.position.set(b.x, 12 + k * 30, b.y); m.material.opacity = (1 - k) * .95; m.material.color.copy(col(k < .3 ? '#fff6d0' : '#ffb347')); }
    for (; bi < X.booms.length; bi++) X.booms[bi].visible = false;
    for (const s of GS.sparks) { mA.makeRotationY(-Math.atan2(s.vy, s.vx)); mA.scale(vB.set(7, 1.3, 1.3)); mA.setPosition(s.x, 16, s.y); put(I.spark, mA); }
    for (const t of GS.tracers) { const a = Math.atan2(t.y1 - t.y0, t.x1 - t.x0), l = Math.hypot(t.x1 - t.x0, t.y1 - t.y0); mA.makeRotationY(-a); mA.scale(vB.set(l, t.w * .9, t.w * .9)); mA.setPosition(t.x0, 25, t.y0); put(I.tracer, mA, col(t.c)); }
    for (const f of GS.flashes) { mA.makeRotationY(-f.a); mA.scale(vB.set(11 * f.s, 5 * f.s, 5 * f.s)); mA.setPosition(f.x + Math.cos(f.a) * 6, 26, f.y + Math.sin(f.a) * 6); put(I.flash, mA, col(f.c || '#fff3a0')); }
    for (const r of GS.rockets) { if (r.w === 'launcher') { mA.makeRotationY(r.t * 9); mA.setPosition(r.x, 24, r.y); put(I.nade, mA); continue; } mA.makeRotationY(-r.a); if (r.mini) mA.scale(vB.set(.55, .6, .6)); mA.setPosition(r.x, 24, r.y); put(I.rocket, mA); burnFx(r.x - Math.cos(r.a) * 14, r.y - Math.sin(r.a) * 14, .5); }
    gun3Fx();   // the oddball arsenal's frost, sticky bombs, beacons and meteors (86b-arsenal.js)
    for (const n of GS.nades) { mA.makeRotationY(n.t * 6); mA.setPosition(n.x, n.z + 5.5, n.y); put(I.nade, mA); shadow(n.x, n.y, 12, 12); }
    for (const f of GS.flames) { const k = f.t / f.T, r = (8 + f.t * 40) * .75; mA.makeRotationY(f.x); mA.scale(vB.set(r, r, r)); mA.setPosition(f.x, 18 + f.t * 26, f.y); put(I.fire, mA, col(k < .3 ? '#fff0a0' : k < .6 ? '#ff9a2a' : '#c8401a')); }
    for (const d of GS.drops) { if (!near(d.x, d.y)) continue; mA.makeScale(d.r, d.r * 1.3, d.r); mA.setPosition(d.x, Math.max(.5, d.z), d.y); put(I.drop, mA); }
    for (const p of GS.pools) { mA.makeScale(p.r * 1.25, 1, p.r); mA.setPosition(p.x, .45, p.y); put(I.pool, mA); }
    // the bloater's acid: blobs arcing through the air, then bubbling green puddles
    for (const s of GS.spit) {
      if (s.t < 0) continue; const k = s.t / s.T, dx = s.x1 - s.x0, dy = s.y1 - s.y0, hl = Math.hypot(dx, dy) || 1;
      // a wobbling gob, stretched along the way it is flying, with a few drips trailing it
      for (let j = 0; j < 4; j++) {
        const kj = k - j * .035; if (kj < 0) break;
        const x = s.x0 + dx * kj, y = s.y0 + dy * kj, z = 30 + Math.sin(kj * Math.PI) * 150, vz = Math.cos(kj * Math.PI) * 150 * Math.PI;
        const wb = Math.sin(s.t * 26 + j), r = j ? 3.6 - j * .7 : 9;
        loc(x, z, y, 0, -Math.atan2(dy, dx), Math.atan2(vz, hl), 0, 0, 0); mA.scale(vB.set(r * (1.35 + .2 * wb), r * (.85 - .1 * wb), r * (.85 - .08 * wb)));
        put(I.slime, mA, col(j ? '#7fd63a' : '#9cf04a'));
        if (!j) { mA.makeScale(3.2, 2.4, 3.2); mA.setPosition(x - dx / hl * 3 - 2, z + 4, y - dy / hl * 3 - 2); put(I.slime, mA, col('#e6ffc4')); shadow(x, y, 22, 18); }
      }
    }
    for (const d of GS.slime) { loc(d.x, d.z + d.r, d.y, 0, -Math.atan2(d.vy, d.vx), Math.atan2(d.vz, Math.hypot(d.vx, d.vy)), 0, 0, 0); mA.scale(vB.set(d.r * 1.6, d.r * .8, d.r * .8)); put(I.slime, mA, col('#8ae63e')); }
    for (const s of GS.slimeS) { const k = s.t / s.T, sz = s.r * 3 * Math.min(1, s.t * 14) * (k > .7 ? 1 - (k - .7) / .3 * .6 : 1); mA.makeRotationY(s.rot); mA.scale(vB.set(sz, 1, sz)); mA.setPosition(s.x, .8, s.y); put(I['splat' + s.v], mA, cT.setRGB(1, 1, 1).multiplyScalar(1 - k * .45)); }
    for (const a of GS.acid) {
      // the puddle: splashes out past its size, settles, then dries and shrinks away at the end
      const k = a.t / a.T, gr = Math.min(1, a.t * 9), over = gr < 1 ? gr * 1.08 : 1 + .08 * Math.max(0, 1 - (a.t - .11) * 6), end = k > .8 ? 1 - (k - .8) / .2 * .55 : 1;
      const r = a.r * over * end, W = r * 2.95;
      mA.makeRotationY(a.rot || 0); mA.scale(vB.set(W, 1, W)); mA.setPosition(a.x, .9, a.y); put(I['splat' + (a.v || 0)], mA, cT.setRGB(1, 1, 1).multiplyScalar(k > .8 ? 1 - (k - .8) * 2 : 1));
      if (gr < 1) continue;
      // bubbles that swell and pop, and a thin green fume rising off it
      const sd = a.sd || 0;
      for (let j = 0; j < 4; j++) {
        const ph = (a.t * 1.3 + j * .27 + sd) % 1, n = Math.floor(a.t * 1.3 + j * .27 + sd), h = Math.sin(n * 12.99 + j * 78.2 + sd) * 43758.5, u = h - Math.floor(h), w = (h * 7.13) % 1;
        const bx = a.x + Math.cos(u * TAU) * r * .7 * w, by = a.y + Math.sin(u * TAU) * r * .7 * w, br = (2.2 + w * 3) * Math.sin(ph * Math.PI * .92) * (k > .85 ? 0 : 1);
        if (br > .2) { mA.makeScale(br, br * .8, br); mA.setPosition(bx, 1, by); put(I.slime, mA, col('#b8ff6e')); }
      }
      for (let j = 0; j < 2; j++) { const ph = (a.t * .55 + j * .5 + sd) % 1, sc = (6 + ph * 14) * (1 - ph * .4) * end; mA.makeScale(sc, sc * .8, sc); mA.setPosition(a.x + Math.sin(ph * 5 + j * 3 + sd) * r * .3, 6 + ph * 46, a.y + Math.cos(ph * 4 + j) * r * .3); put(I.smoke, mA, cT.set('#a6d86e').multiplyScalar(1 - ph * .5)); }
    }
    // fountains spray
    for (const p of city.props) if (p.k === 'fountain' && near(p.x, p.y, 100)) for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU + K.t * .6, q = (K.t * 1.1 + k * .37) % 1, d = 4 + q * (p.r * .75), y = 36 + q * 26 - q * q * 50;
      mA.makeScale(2.6, 2.6, 2.6); mA.setPosition(p.x + Math.cos(a) * d, y, p.y + Math.sin(a) * d); put(I.spray, mA);
    }
  }
  function drawPickups3(fx, fy, R2) {
    const box = (x, y, z, sx, sy, sz, ry, c) => { mA.makeRotationY(ry); mA.scale(vB.set(sx, sy, sz)); mA.setPosition(x, y, z); put(I.pk, mA, col(c)); };
    hqCity3(fx, fy, R2, box);   /* HQ */ // material caches and a survivor waiting (92-hq-core.js)
    for (const p of GS.pickups) {
      if (Math.abs(p.x - fx) > R2 || Math.abs(p.y - fy) > R2 || p.k === 'mat') continue;   /* HQ: mat */
      const y = 14 + Math.sin(K.t * 4 + p.x) * 3, ry = K.t * 2 + p.y;
      shadow(p.x, p.y, 20, 20);
      if (p.k === 'cash') { box(p.x, y, p.y, 16, 6, 10, ry, '#5fbf3f'); box(p.x, y, p.y, 4, 6.6, 10.6, ry, '#e9ffd8'); }
      else if (p.k === 'health') { if (p.help || GS.pl.hp < GS.pl.max * .4) { const k = 70 + Math.sin(K.t * 6) * 14; mA.makeScale(k, 1, k); mA.setPosition(p.x, .8, p.y); put(I.glow, mA, col('#ff3b3b')); }   // a pulsing red glow when you need it
        box(p.x, y * 1.3, p.y, 24, 24, 24, ry, '#ffffff'); box(p.x, y * 1.3, p.y, 25, 7, 17, ry, '#e0453a'); box(p.x, y * 1.3, p.y, 25, 17, 7, ry, '#e0453a'); }
      else if (p.k === 'clock') { box(p.x, y * 1.2, p.y, 18, 18, 6, ry, '#4dfcff'); box(p.x, y * 1.2, p.y, 12, 12, 6.6, ry, '#ffffff'); box(p.x, y * 1.2 + 3, p.y, 2, 6, 7, ry, '#14161c'); }
      else if (p.k === 'armor') { box(p.x, y, p.y, 5, 20, 16, ry, '#4da3ff'); box(p.x, y, p.y, 5.6, 8, 8, ry, '#d6ecff'); }
      else { box(p.x, y, p.y, 20, 12, 13, ry, '#6b7a3a'); box(p.x, y, p.y, 20.6, 3.5, 13.6, ry, '#ffd23f'); }
    }
    for (const s of city.skulls) {
      const show = s.done !== GS && Math.abs(s.x - fx) < R2 && Math.abs(s.y - fy) < R2; s.mesh.visible = show; if (!show) continue;
      s.mesh.position.set(s.x, 34 + Math.sin(K.t * 3) * 5, s.y); s.mesh.rotation.y = K.t * 1.5;
    }
    for (const s of city.shops) { const k = 1 + Math.sin(K.t * 4) * .08; s.ring.scale.set(k, 1, k); s.icon.position.y = 40 + Math.sin(K.t * 3) * 4; }
  }
  // is the point (x, h, y) hidden from the camera by a building? (a segment-box test against the nearby blocks)
  function behindBuilding(x, h, y) {
    const c0 = X.camera.position, sx = WPX * Math.floor(x / WPX), sy = WPY * Math.floor(y / WPY), c = { x: c0.x - sx, y: c0.y, z: c0.z - sy };   // the buildings are in the map's own square
    x -= sx; y -= sy; const dx = c.x - x, dy = c.y - h, dz = c.z - y;
    const mx0 = Math.min(x, c.x), mx1 = Math.max(x, c.x), mz0 = Math.min(y, c.z), mz1 = Math.max(y, c.z);
    for (const b of city.bld) {
      const x0 = b.x + 3, x1 = b.x + b.w - 3, z0 = b.y + 3, z1 = b.y + b.h - 3;
      if (x1 < mx0 || x0 > mx1 || z1 < mz0 || z0 > mz1) continue;
      // the three slabs (x, height, z) in turn, without building little arrays for each building tested
      let t0 = 0, t1 = 1;
      for (let ax = 0; ax < 3; ax++) {
        const o = ax === 0 ? x : ax === 1 ? h : y, d = ax === 0 ? dx : ax === 1 ? dy : dz, lo = ax === 0 ? x0 : ax === 1 ? 0 : z0, hi = ax === 0 ? x1 : ax === 1 ? b.h3 : z1;
        if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
        let a = (lo - o) / d, e = (hi - o) / d; if (a > e) { const s = a; a = e; e = s; }
        t0 = Math.max(t0, a); t1 = Math.min(t1, e); if (t0 > t1) break;
      }
      if (t0 <= t1 && t1 > .002) return true;
    }
    return false;
  }
  // how far to draw: no further than the fog's end (past it everything is sky-coloured) nor than the top edge of the screen
  // can see (where its ray meets the ground, plus room for tall buildings; the fog then closes in just before it). The old
  // fixed 3400-4250 drew town nobody could see: up to a third of the frame's draw calls.
  function viewDist() {
    const cam = X.camera, C = X.cam, base = 3400 * (X.tall || 1), top = C.pitch - cam.fov * Math.PI / 360;
    // in a car the haze eases in by up to 34%: the far town streaming past the top of the screen at speed is not drawn
    X.dk = lp(X.dk || 0, GS && GS.pl && GS.pl.car && !K.bot ? 1 : 0, .02); const hz = 1 - .34 * X.dk;
    const see = top > .06 ? C.dist * Math.sin(C.pitch) / Math.sin(top) + 750 : base, fog = X.scene.fog, f0 = (X.fogF0 || fog.far) * hz, n0 = (X.fogN0 || fog.near) * hz;
    // past the end of the fog everything is drawn in the sky's colour: invisible, so it is not drawn at all
    const far = Math.min(base, see, f0 + 60);
    if (Math.abs(far - cam.far) > 30) { cam.far = far; cam.updateProjectionMatrix(); }
    const ff = Math.min(f0, see - 40); fog.far = ff; fog.near = Math.min(n0, ff * .62);
  }
  /* ---------- the camera ---------- */
  // the zoom setting (S.set.zoom 0..1, .38 = the starting view, a little closer than the old .5): the camera's distance from 0.6x (close) to 1.45x (far)
  const camZoomV = () => { const z = S && S.set ? +S.set.zoom : NaN; return isFinite(z) && S.set.zoom !== null && S.set.zoom !== '' ? cl(z, 0, 1) : .38; };
  const camZoom = () => { const z = camZoomV(); return z < .5 ? .6 + z * .8 : 1 + (z - .5) * .9; };
  const zoomTxt = z => z < .3 ? 'Close' : z > .58 ? 'Far' : 'Normal';
  function stepCam3(dt) {
    const C = X.cam, pl = GS.pl, c = pl.car;
    if (c) { const sp = Math.abs(c.v); if (sp > 40) C.yaw += angD(C.yaw, c.a) * Math.min(1, dt * (1.2 + Math.min(1, sp / 400) * 1.4)); }
    const sp = c ? Math.min(1, Math.abs(c.v) / 600) : 0, mul = (X.tall || 1) > 1 && GS.touch ? 1.1 : (GS.touch ? 1.08 : 1) * (X.tall || 1);   // held upright, the camera sits closer: a bigger hero, like a phone game
    C.dist = lp(C.dist, (c ? 575 + sp * 105 : 540) * mul * (K.bot ? 1 : camZoom()), Math.min(1, dt * 2));   // in a car the camera backs off a little, not so far that the whole city has to be drawn
    C.pitch = lp(C.pitch, c ? .775 - sp * .035 : .8, Math.min(1, dt * 2));
    const off = (X.tall || 1) > 1 && GS.touch ? 70 : 0; C.x = GS.cam.x - Math.cos(C.yaw) * off; C.y = GS.cam.y - Math.sin(C.yaw) * off;
  }
  function placeCam() {
    const C = X.cam, cam = X.camera, fx = Math.cos(C.yaw), fz = Math.sin(C.yaw), d = C.dist, sh = X.shake;
    const sx = sh ? (Math.random() - .5) * sh * .8 : 0, sy = sh ? (Math.random() - .5) * sh * .8 : 0;
    cam.position.set(C.x - fx * d * Math.cos(C.pitch) + sx, d * Math.sin(C.pitch) + sy, C.y - fz * d * Math.cos(C.pitch));
    cam.lookAt(C.x + sx * .3, 8, C.y);
    cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  }
  // where the ground (at height h) is under a point of the kit's screen
  function screenToGround(kx, ky, h = 0) {
    const v = K.view, nx = (kx - v.x0) / (v.x1 - v.x0) * 2 - 1, ny = 1 - (ky - v.y0) / (v.y1 - v.y0) * 2;
    X.v2.set(nx, ny); X.ray.setFromCamera(X.v2, X.camera); const o = X.ray.ray.origin, d = X.ray.ray.direction;
    if (d.y > -.02) return null; const t = (h - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t];
  }
  function toScreen(x, y, z) {
    const v = K.view; X.v3.set(x, z, y).project(X.camera); if (X.v3.z > 1) return null;
    return [v.x0 + (X.v3.x + 1) / 2 * (v.x1 - v.x0), v.y0 + (1 - X.v3.y) / 2 * (v.y1 - v.y0)];
  }

  /* ---------- one frame ---------- */
  const SLOW_MS = 20;
  // the box (in its block's own frame) around everything in a block: each mesh's shape where it stands, each instance of
  // an instanced one, a sprite's full size; widened by 60 for what bobs, sways or pulses (shop markers, leaves)
  function blkBox(g) {
    const u = g.userData, box = u.box || (u.box = new THREE.Box3()), bb = new THREE.Box3(), m = new THREE.Matrix4(), mi = new THREE.Matrix4(); box.makeEmpty(); u.nk = g.children.length;
    g.traverse(o => {
      if (o === g) return; m.identity(); for (let q = o; q && q !== g; q = q.parent) { if (q.matrixAutoUpdate) q.updateMatrix(); m.premultiply(q.matrix); }
      if (o.isSprite) { const r = Math.max(o.scale.x, o.scale.y); bb.min.set(-r, -r, -r); bb.max.set(r, r, r); bb.applyMatrix4(m); box.union(bb); return; }
      const geo = o.geometry; if (!geo || !geo.attributes || !geo.attributes.position) return; if (!geo.boundingBox) geo.computeBoundingBox();
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mi); bb.copy(geo.boundingBox).applyMatrix4(mi.premultiply(m)); box.union(bb); } return; }
      bb.copy(geo.boundingBox).applyMatrix4(m); box.union(bb);
    });
    if (box.isEmpty()) box.set(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));   // (an empty block draws nothing either way)
    box.expandByScalar(60);
  }
  function render3(dt) {
    if (!X || !GS) return;
    RDT = Math.min(.1, Math.max(0, dt || 0)); stepTime(dt); setAtmos(GS.mode);
    X.shake = Math.max(0, X.shake - 60 * dt);
    placeCam();
    if (X.cloud) { const C0 = X.cam; X.cloud.position.x = Math.round(C0.x / 2000) * 2000; X.cloud.position.z = Math.round(C0.y / 2000) * 2000; const mp = X.cloud.material.map; mp.offset.x = (K.t * .004) % 1; mp.offset.y = (K.t * .0025) % 1; }
    const C = X.cam, fx = C.x + Math.cos(C.yaw) * 500, fy = C.y + Math.sin(C.yaw) * 500, R2 = 1500;
    const fr = (X.fr || (X.fr = new THREE.Frustum())).setFromProjectionMatrix(mB.multiplyMatrices(X.camera.projectionMatrix, X.camera.matrixWorldInverse));
    updateGround(fx, fy, 1900, fr);
    const TB = X._tb || (X._tb = new THREE.Box3());
    for (const tb of X.treeBlocks) { TB.copy(tb.box); if (tb.g) { TB.min.x += tb.g.position.x; TB.max.x += tb.g.position.x; TB.min.z += tb.g.position.z; TB.max.z += tb.g.position.z; } const v = fr.intersectsBox(TB); for (const m of tb.ms) m.visible = v; }
    // whole 1024px blocks out of view are skipped at once, instead of testing each of their buildings, decor and props
    // (each block's box holds everything in it, with room to spare, so nothing that would be seen is ever left out)
    if (X.blk) for (const g of X.blk.values()) { const u = g.userData; if (!u.box || u.nk !== g.children.length) blkBox(g); TB.copy(u.box); TB.min.x += g.position.x; TB.max.x += g.position.x; TB.min.z += g.position.z; TB.max.z += g.position.z; g.visible = fr.intersectsBox(TB); }
    // the part of the map in view, for spawning out of sight
    { const V = GS.view && GS.view.ok ? GS.view : (GS.view = { ok: 1 }); V.x0 = V.y0 = Infinity; V.x1 = V.y1 = -Infinity;
      for (let k = 0; k < 4; k++) { const a = k & 1 ? K.view.x1 : K.view.x0, b = k & 2 ? K.view.y1 : K.view.y0, q = screenToGround(a, b) || [C.x + Math.cos(C.yaw) * 2400 + (a < 640 ? -1 : 1) * 1200, C.y + Math.sin(C.yaw) * 2400];
        if (q[0] < V.x0) V.x0 = q[0]; if (q[0] > V.x1) V.x1 = q[0]; if (q[1] < V.y0) V.y0 = q[1]; if (q[1] > V.y1) V.y1 = q[1]; } }
    stepEffects(GS.fdt || 0); stepDecay3(GS.fdt || 0);
    if (X.cap30 && (X.fc = (X.fc || 0) + 1) % 2) return;   // Low graphics (or a struggling phone on Auto): a steady 30 fps
    for (const k in I) reset(I[k]); if (I2) for (const k in I2) reset(I2[k]);
    // only what the camera can see (the ground under the screen, plus a margin for things standing up into view)
    const V = GS.view, nearP = (p, m = 140) => p.x > V.x0 - m && p.x < V.x1 + m && p.y > V.y0 - m && p.y < V.y1 + m && Math.abs(p.x - fx) < R2 && Math.abs(p.y - fy) < R2;
    const pl = GS.pl; if (!pl.dead && !pl.car) drawPerson3(pl, pl.weapon);   // first: the x-ray reuses its slots
    for (const k in X.xr) X.xr[k].n = I[k].n;
    // the living first, then the fallen: however many bodies lie about, a zombie is never left without its slots
    for (const p of GS.peds) if (!p.dead && nearP(p, 140 + 60 * bigOf(p))) drawPerson3(p, KINDS[p.kind].gun && p.aggro ? KINDS[p.kind].gun : null);
    for (const c of GS.corpses) if (nearP(c)) drawCorpse3(c);
    for (const o of GS.gibs) if (nearP(o)) drawGib3(o);
    drawCars(fx, fy, R2 + 200); drawEffects3(fx, fy, R2); drawPickups3(fx, fy, R2); drawDecay3(fx, fy, R2, dt); drawMeta3(fx, fy, R2); drawSea3(fx, fy, R2);
    for (const p of city.props) if (p.mesh) { p.mesh.visible = !(p.dead && p.k === 'barrel'); if (p.k === 'pump' && p.dead && p.mesh.material !== p.deadMat) p.mesh.material = p.deadMat; }
    for (const k in I) flush(I[k]);
    for (const k in X.xr) { const r = X.xr[k]; r.m.count = r.n; r.m.visible = r.n > 0 && !K.bot; }
    // the aim ring under the mouse
    const src = pl.car || pl;
    X.aim.visible = !pl.dead && !GS.touch && !K.bot;
    if (X.aim.visible) { const d = Math.min(Math.hypot(pl.aimX - src.x, pl.aimY - src.y), 900); X.aim.position.set(src.x + Math.cos(pl.aim) * d, 2, src.y + Math.sin(pl.aim) * d); }
    // see through buildings only when one actually hides you: the hole opens (smoothly) once both your body and
    // your head are behind a building as seen from the camera, and closes again when you step back into view
    const me = pl.dead ? { x: C.x, y: C.y } : src, hh = pl.car ? [12, 24] : [20, 34];
    const hide = !K.bot && !pl.dead && hh.every(h => behindBuilding(me.x, h, me.y));
    X.cutR = lp(X.cutR || 0, hide ? 120 : 0, Math.min(1, dt * (hide ? 9 : 6)));
    X.cut.value.set(me.x, 20, me.y, X.cutR > 3 ? X.cutR : 0); X.camU.value.copy(X.camera.position);
    // build every shader the city can need once, up front (hidden pools, explosions, wall blood...), so none is
    // compiled for the first time in the middle of a drive, which stalls a phone for a moment
    if (X.warm !== city) { X.warm = city; X.renderer.compile(X.scene, X.camera); }
    viewDist();
    X.renderer.render(X.scene, X.camera);
    // lower the resolution if frames run slow, raise it again when there is room
    // Every change needs a sustained reading (2 s slow, or 8 s with room to spare), at least 4 s after the last one; a
    // step back up is not tried within 30 s of a step down, so the picture never see-saws. On Auto, a phone that is
    // still slow at the lowest resolution settles on a steady 30 fps. "Slow" is an average under about 50 fps (20 ms a
    // frame): a phone that keeps dropping the odd frame (judder, not a slide show) now gets the lighter settings too.
    if (K.state === 'play') {
      X.ms = X.ms * .94 + Math.min(dt, .1) * 1000 * .06; const T = K.t, calm = T - (X.lastAdj || -99) > 4;
      if (X.ms > SLOW_MS) { X.fastT = 0; X.slowT += dt;
        if (X.slowT > 2 && calm && X.auto && (X.lite || 0) < 2 && X.q.cloud !== false) { X.lite = (X.lite || 0) + 1; if (X.cloud) X.cloud.visible = X.lite < 1; X.slowT = 0; X.lastAdj = X.dropT = T; }   // the light effects go before the sharpness
        else if (X.slowT > 2 && calm && X.dyn > X.minDyn) { X.dyn = Math.max(X.minDyn, X.dyn - .1); X.slowT = 0; X.lastAdj = X.dropT = T; X.resize(); }
        else if (X.auto && !X.cap30 && X.dyn <= X.minDyn && X.ms > 30 && (X.slowAt = (X.slowAt || 0) + dt) > 5) { X.cap30 = true; X.lastAdj = T; } }
      else { X.slowT = 0; if (X.ms < 17.5 && (X.dyn < 1 || X.lite) && calm && T - (X.dropT || -99) > 30) { if ((X.fastT += dt) > 8) { if (X.dyn < 1) { X.dyn = Math.min(1, X.dyn + .08); X.resize(); } else { X.lite--; if (X.cloud) X.cloud.visible = X.lite < 1 && X.q.cloud; } X.fastT = 0; X.lastAdj = T; } } else X.fastT = 0; }
    }
  }
