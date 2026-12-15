  /* ================= the shop's 3D guns, and the kit (gear from the Items tab that works by itself) ================= */

  /* ---------- the street arsenal in your hands: [len, height, width] and a second piece (see GUNS, GUN2 in 77-actors.js) ---------- */
  Object.assign(GUNS, { uzi: [12, 4.4, 3], sawnoff: [18, 3.4, 4.4], carbine: [27, 3.8, 3], slug: [26, 3.6, 3.2], dmr: [36, 3.6, 3], harpoon: [30, 4.2, 3.4], firerifle: [28, 4.4, 3.4], stormsmg: [18, 4.6, 3.4] });
  Object.assign(GUN2, { uzi: [4, 22, 3, 6, 2.6, '#1c1e22'], sawnoff: [-6, 24.5, 6, 4, 3, '#7a4521'], carbine: [4, 23, 4, 6, 3, '#a68a5e'], slug: [10, 24.5, 9, 2.6, 3.6, '#2a2c31'],
    dmr: [8, 30.5, 12, 3, 3, '#14161c'], harpoon: [22, 26.5, 16, 1.4, 1.4, '#c8ccd4'], firerifle: [6, 22.5, 7, 6, 4, '#ff8a3d'], stormsmg: [12, 26.5, 7, 6, 5, '#8fe3ff'] });

  /* ---------- the kit: used up at the start of a run (start: true in KIT) or the moment it is needed ---------- */
  const kitHas = id => !K.bot && !!S && (S.items[id] || 0) > 0;
  const kitUse = id => { S.items[id] = Math.max(0, (S.items[id] || 0) - 1); persist(); };
  function kitRunStart() {
    // the run's multipliers: cash, XP, running speed, your cars' engine and damage taken, noise, combo pay, Red Gem caches
    Object.assign(GS, { cashK: 1, xpK: 1, spdK: 1, carK: 1 + .1 * upL('engine'), carDmgK: 1, noiseK: 1, comboK: 1, gemX: 0, adrT: 0 });
    if (K.bot || !GS.real) return;
    const pl = GS.pl, on = [], use = (id, name) => { if (!kitHas(id)) return false; kitUse(id); on.push(name); return true; };
    if (pl.armor < 100) { if (kitHas('plate')) { kitUse('plate'); pl.armor = 100; on.push('Riot Plate'); } else if (kitHas('vest')) { kitUse('vest'); pl.armor = Math.min(100, pl.armor + 50); on.push('Kevlar Vest'); } }
    if (use('luck', 'Lucky Charm')) GS.cashK = 1.5;
    if (use('brain', 'Brain Food')) GS.xpK = 1.5;
    if (use('drink', 'Energy Drink')) GS.spdK = 1.15;
    if (use('vitamin', 'Vitamins')) { pl.max += 25; pl.hp = pl.max; }
    if (use('tires', 'Spare Tires')) GS.carDmgK = .6;
    if (use('nitro', 'Nitro Can')) GS.carK *= 1.2;
    if (use('shoe', 'Golden Horseshoe')) GS.comboK = 2;
    // kept for a run where they work: noise only counts in Zombie Town, caches need your HQ (and a mode that has them)
    if (GS.mode === 'city' && GS.sub !== 'race' && GS.sub !== 'explore' && use('smoke', 'Smoke Bomb')) GS.noiseK = .6;
    if (GS.hqc && (GS.mode === 'zombie' || GS.sub === 'free' || GS.sub === 'explore') && use('gemfind', 'Gem Finder')) GS.gemX = 1;
    if (on.length) toastMsg('Kit: ' + on.join(', '));
  }
  // after the player takes a hit (hurtPlayer): an adrenaline shot under 30% health, a first aid kit under 25%, a second wind instead of dying
  function kitHurt(pl, dmg) {
    if (K.bot || !GS.real || pl.dead) return;
    if (pl.hp <= 0) {
      if (dmg >= 900 || !kitHas('wind')) return;
      kitUse('wind'); pl.hp = Math.ceil(pl.max * .5); banner('SECOND WIND!', '#7ad957'); SFX('medkit'); K.flash('#ffffff', .35);
      GS.pops.push({ x: pl.x, y: pl.y - 10, s: 'BACK UP!', c: '#7ad957', t: 0, big: true }); return;
    }
    if (pl.hp < pl.max * .3 && kitHas('adren')) { kitUse('adren'); pl.hp = Math.min(pl.max, pl.hp + 35); GS.adrT = 6; GS.pops.push({ x: pl.x, y: pl.y - 10, s: 'ADRENALINE! +35', c: '#4dfcff', t: 0, big: true }); SFX('medkit'); K.flash('#4dfcff', .2); }
    if (pl.hp < pl.max * .25 && kitHas('aidkit')) { kitUse('aidkit'); pl.hp = Math.min(pl.max, pl.hp + 60); GS.pops.push({ x: pl.x, y: pl.y - 10, s: '+60 FIRST AID', c: '#ff6a6a', t: 0 }); SFX('medkit'); }
  }
  // the car you drive is about to blow up (wreckCar): a repair kit puts it back together instead
  function kitCar(c) {
    if (K.bot || !GS || !GS.real || !kitHas('toolkit')) return false;
    kitUse('toolkit'); c.hp = Math.round(c.max * .6); c.fireT = 0; c.dmgMarks.length = 0;
    GS.pops.push({ x: c.x, y: c.y - 20, s: 'REPAIR KIT!', c: '#ffd23f', t: 0, big: true }); SFX('clack'); return true;
  }
  // the kit's pictures in the shop (the older items keep theirs: see shopIcon in 80-hud.js)
  function kitIcon(g, ic, x, y, s) {
    const OL = '#14161c', fs = (c, w = 2.5) => { g.fillStyle = c; g.fill(); g.strokeStyle = OL; g.lineWidth = w; g.stroke(); };
    if (ic === 'plate') { g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
      g.beginPath(); g.moveTo(-17, -15); g.lineTo(-7, -17); g.lineTo(0, -11); g.lineTo(7, -17); g.lineTo(17, -15); g.lineTo(15, 17); g.lineTo(-15, 17); g.closePath(); fs('#3a3f4c');
      rrect(g, -10, -6, 20, 18, 3); fs('#8a8f99', 2); g.fillStyle = '#ffd23f'; g.fillRect(-10, -1, 20, 3); g.restore(); return; }
    if (ic === 'heart') { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(-24, 0, -13, -19, 0, -8); g.bezierCurveTo(13, -19, 24, 0, 0, 15); fs('#e0453a', 3);
      g.strokeStyle = '#ffffff'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-11, 0); g.lineTo(-4, 0); g.lineTo(-1, -6); g.lineTo(3, 6); g.lineTo(6, 0); g.lineTo(11, 0); g.stroke(); g.restore(); return; }
    if (ic === 'clover') { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#2f6a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(3, 12, 8, 17); g.stroke();
      for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.arc(-3.6, -7.5, 5.6, 0, TAU); g.arc(3.6, -7.5, 5.6, 0, TAU); fs('#7ad957', 2); g.restore(); }
      g.beginPath(); g.arc(0, 0, 3, 0, TAU); fs('#5ab83a', 1.5); g.restore(); return; }
    if (ic === 'brain') { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.ellipse(0, 0, 19, 14, 0, 0, TAU); fs('#ff9ab8', 3);
      g.strokeStyle = '#d0587e'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -13); g.lineTo(0, 13); g.moveTo(-12, -6); g.quadraticCurveTo(-6, -2, -12, 3); g.moveTo(12, -6); g.quadraticCurveTo(6, -2, 12, 3);
      g.moveTo(-6, -10); g.quadraticCurveTo(-3, -6, -7, -3); g.moveTo(6, 6); g.quadraticCurveTo(3, 10, 8, 11); g.stroke(); g.restore(); return; }
    // the newer kit: simple flat stand-ins for the 3D pictures
    const B = { adren: 1, drink: 1, vitamin: 1, tires: 1, nitro: 1, shoe: 1, smoke: 1, gemfind: 1 };
    if (B[ic]) { g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round';
      const rr = (a, b, w, h, r, c) => { rrect(g, a, b, w, h, r); fs(c); }, ci = (a, b, r, c) => { g.beginPath(); g.arc(a, b, r, 0, TAU); fs(c); };
      if (ic === 'adren') { g.rotate(-.7); rr(-6, -14, 12, 24, 3, '#9fe9ff'); rr(-9, -18, 18, 4, 2, '#2b2f38'); rr(-2, 10, 4, 8, 1, '#ff8a2a'); }
      else if (ic === 'drink') { rr(-10, -16, 20, 32, 5, '#7ad957'); g.beginPath(); g.moveTo(2, -10); g.lineTo(-5, 1); g.lineTo(0, 1); g.lineTo(-2, 10); g.lineTo(5, -2); g.lineTo(0, -2); g.closePath(); fs('#ffc531', 1.5); }
      else if (ic === 'vitamin') { rr(-10, -10, 20, 26, 4, '#ff9a3a'); rr(-11, -17, 22, 8, 3, '#f4f6f9'); }
      else if (ic === 'tires') { ci(-8, 4, 12, '#26292f'); ci(-8, 4, 5, '#a9b3c2'); ci(9, -4, 12, '#26292f'); ci(9, -4, 5, '#a9b3c2'); }
      else if (ic === 'nitro') { rr(-8, -16, 16, 32, 7, '#3d7fd6'); rr(-8, -2, 16, 6, 0, '#e8413a'); }
      else if (ic === 'shoe') { g.lineCap = 'round'; g.strokeStyle = OL; g.lineWidth = 11; g.beginPath(); g.arc(0, -2, 12, Math.PI * .8, Math.PI * 2.2); g.stroke(); g.strokeStyle = '#ffc531'; g.lineWidth = 6; g.stroke(); }
      else if (ic === 'smoke') { ci(8, -10, 8, '#e6e9ef'); ci(14, -2, 6, '#e6e9ef'); rr(-12, -6, 14, 22, 3, '#5b6472'); }
      else { g.beginPath(); g.moveTo(-8, -6); g.lineTo(8, -6); g.lineTo(13, 0); g.lineTo(0, 16); g.lineTo(-13, 0); g.closePath(); fs('#ff3b5c'); g.beginPath(); g.arc(10, -10, 8, 0, TAU); g.strokeStyle = OL; g.lineWidth = 3.5; g.stroke(); }
      g.restore(); return; }
    shopIcon(g, ic, x, y, s);
  }

  /* ---------- the shop's 3D gun pictures ----------
     Each gun is built once from its side-view art (GART in 80-hud.js): every part is extruded into a low-poly solid
     (barrels become cylinders), lit with the toon look at a 3/4 angle and drawn with the game's renderer into an
     offscreen target. The pixels are read back, given a cartoon outline and a soft shadow, and kept as a small canvas
     per gun: the shop only copies that picture, so nothing is drawn per frame while it is open. Until a gun's picture
     is ready (and whenever the 3D renderer is missing) the flat icon is shown. */
  const G3 = { pics: new Map(), want: new Map(), q: [], on: false, rt: null, scene: null, cam: null, mats: new Map(), grad: null, fail: false, buf: null };
  const G3W = 424, G3H = 160, G3S = 2;   // the card canvas size, and the supersampling it is drawn at
  const g3Ok = () => !G3.fail && gfx === 2 && !!X && !!window.THREE;
  // draw a gun's 3D picture into a shop canvas: true if it was ready, false (and queued) if the flat icon is needed now
  function gun3dDraw(c, id) { return g3Ok() && !!GART[id] && g3Get(c, id); }
  // the same for an upgrade's or an item's picture (built by o3Build in 86c-shop3d-objs.js)
  function obj3dDraw(c, id) { return g3Ok() && !!O3[id] && g3Get(c, 'o:' + id); }
  function g3Get(c, id) {
    const pic = G3.pics.get(id);
    if (pic) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height); c.dataset.g3 = '1'; if (c.parentNode) c.parentNode.classList.add('on'); return true; }
    if (!G3.want.has(id)) { G3.want.set(id, []); G3.q.push(id); }
    G3.want.get(id).push(c);
    if (!G3.on) { G3.on = true; requestAnimationFrame(g3Pump); }
    return false;
  }
  // make a few pictures a frame (about 10 ms), then hand each to the canvases waiting for it
  function g3Pump() {
    const t0 = performance.now();
    while (G3.q.length && performance.now() - t0 < 10) {
      const id = G3.q.shift(), cs = G3.want.get(id) || []; G3.want.delete(id);
      let pic = null; try { pic = id.startsWith('o:') ? o3Make(id.slice(2)) : g3Make(id); } catch (e) { console.error('[Dead End Blvd] 3D shop picture failed', id, e); G3.fail = true; }
      if (!pic) { G3.q.length = 0; G3.want.clear(); break; }
      G3.pics.set(id, pic);
      for (const c of cs) if (c.isConnected) g3Get(c, id);
    }
    if (G3.q.length) requestAnimationFrame(g3Pump); else G3.on = false;
  }
  function g3Setup() {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8a80, .52));
    const key = new THREE.DirectionalLight(0xfff6e8, .55); key.position.set(-.35, 1, .85); scene.add(key);
    const rim = new THREE.DirectionalLight(0xcfe0ff, .3); rim.position.set(.9, .25, -.6); scene.add(rim);
    const d = new Uint8Array([105, 105, 105, 255, 165, 165, 165, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
    G3.grad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); G3.grad.minFilter = G3.grad.magFilter = THREE.NearestFilter; G3.grad.generateMipmaps = false; G3.grad.needsUpdate = true;
    G3.scene = scene; G3.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1000); G3.rts = {};
    G3.edge = new THREE.LineBasicMaterial({ color: 0x14161c, transparent: true, opacity: .5 });
  }
  // materials, shared by every gun: the art's material codes (GMAT), plain paint, or a glow ('*#hex')
  function g3Mat(m) {
    let mt = G3.mats.get(m); if (mt) return mt;
    if (m[0] === '*') mt = new THREE.MeshBasicMaterial({ color: new THREE.Color(gShade(m.slice(1), .3)) });
    else { const base = GMAT[m] ? GMAT[m][0] : m, fin = GMAT[m] ? GMAT[m][1] : 'p';
      mt = new THREE.MeshToonMaterial({ color: new THREE.Color(fin === 'm' ? gShade(base, -.1) : base), gradientMap: G3.grad }); }
    G3.mats.set(m, mt); return mt;
  }
  // one gun as a group of solids, its side in the XY plane (the art's y is down, three's is up), thickness along Z
  function g3Build(parts, hand) {
    const grp = new THREE.Group(), geos = [];
    const add = (geo, m, x = 0, y = 0, z = 0, rz = 0) => { const me = new THREE.Mesh(geo, hand ? hgMat(m) : g3Mat(m)); me.position.set(x, y, z); me.rotation.z = rz; grp.add(me); geos.push(geo);
      if (m[0] !== '*' && !hand) { const eg = new THREE.EdgesGeometry(geo, 28), ln = new THREE.LineSegments(eg, G3.edge); ln.position.copy(me.position); ln.rotation.copy(me.rotation); grp.add(ln); geos.push(eg); } };
    const ext = (shape, d) => { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: .45, bevelSize: .3, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; };
    const rshape = (a, b, w, h, r) => { const s = new THREE.Shape(), rr = Math.max(.05, Math.min(r || 0, w / 2 - .01, h / 2 - .01)), y0 = -b - h, y1 = -b;
      s.moveTo(a + rr, y0); s.lineTo(a + w - rr, y0); s.quadraticCurveTo(a + w, y0, a + w, y0 + rr); s.lineTo(a + w, y1 - rr); s.quadraticCurveTo(a + w, y1, a + w - rr, y1);
      s.lineTo(a + rr, y1); s.quadraticCurveTo(a, y1, a, y1 - rr); s.lineTo(a, y0 + rr); s.quadraticCurveTo(a, y0, a + rr, y0); return s; };
    const cylX = (x0, y0, x1, y1, r, m, d = 0) => { const len = Math.hypot(x1 - x0, y1 - y0); if (len < .1) return; const g = new THREE.CylinderGeometry(r, r, len, 10, 1); g.rotateZ(Math.PI / 2);
      add(g, m, (x0 + x1) / 2, -(y0 + y1) / 2, d, -Math.atan2(y1 - y0, x1 - x0)); };
    parts.forEach((q, i) => {
      const t = q[0], D = 4.4 + i * .05;   // each part a little thicker than the one behind it, so nothing fights for the same surface
      if (t === 'r') { const [, a, b, w, h, m, r] = q;
        if (m[0] === '*') { add(new THREE.BoxGeometry(w, h, D + .9), m, a + w / 2, -b - h / 2); return; }
        if (h <= 4.2 && w >= h * 4) { cylX(a, b + h / 2, a + w, b + h / 2, h / 2, m); return; }   // a barrel or a rail
        if (w <= 1.2 && h <= 3) { add(new THREE.BoxGeometry(w, h, D + .6), m, a + w / 2, -b - h / 2); return; }   // a muzzle hole or a pin
        add(ext(rshape(a, b, w, h, r), D), m); }
      else if (t === 'p') { const A = q[1], s = new THREE.Shape(); for (let k = 0; k < A.length; k += 2) k ? s.lineTo(A[k], -A[k + 1]) : s.moveTo(A[k], -A[k + 1]); add(ext(s, D), q[2]); }
      else if (t === 'c') { const [, a, b, r, m] = q, g = new THREE.CylinderGeometry(r, r, r < 2.2 ? D + .8 : D + .2, 18); g.rotateX(Math.PI / 2); add(g, m, a, -b); }
      else if (t === 'k') { const [, a, b, w, h] = q; add(new THREE.BoxGeometry(w, h, D + .5), '#0b0c0f', a + w / 2, -b - h / 2); }
      else if (t === 'g') { const [, x0, y0, x1, y1, n] = q; if (!n) return; for (let k = 0; k < n; k++) add(new THREE.BoxGeometry(.4, Math.abs(y1 - y0), D + .3), '#0b0c0f', x0 + (x1 - x0) * (k + .5) / n, -(y0 + y1) / 2); }
      else if (t === 'l') { if (String(q[5]).startsWith('rgba')) return; cylX(q[1], q[2], q[3], q[4], Math.max(.45, q[6] / 2), q[5]); }
      else if (t === 's') { const [, a, b, w, h, r] = q, s = rshape(a, b, w, h, r), hole = rshape(a + 1.1, b, w - 2.2, h - 1.1, Math.max(.1, r - 1)); s.holes.push(hole); add(ext(s, 1.4), '#1b1d21'); }
      else if (t === 'q') { if (String(q[4]).startsWith('rgba')) return; add(new THREE.TorusGeometry(q[3], Math.max(.35, q[5] / 2), 6, 18), q[4], q[1], -q[2]); }
    });
    return { grp, geos };
  }
  /* ---------- the gun in your hands: the same art, as one solid shape per gun (vertex-coloured, outlined) ---------- */
  // Every part of the art is baked into one geometry, scaled so the gun is its in-game length, with its grip where the
  // hands are. Each gun is one instanced mesh (made the first time someone holds it), so a crowd of armed zombie cops
  // costs a draw call per gun type, not per part.
  const HG = new Map();
  function hgMat(m) {
    let mt = G3.mats.get('h' + m); if (mt) return mt;
    const glow = m[0] === '*', base = glow ? gShade(m.slice(1), .3) : GMAT[m] ? GMAT[m][0] : m, fin = GMAT[m] ? GMAT[m][1] : 'p';
    mt = { color: new THREE.Color(fin === 'm' ? gShade(base, .06) : base) }; G3.mats.set('h' + m, mt); return mt;
  }
  function hgGeo(id) {
    const parts = GART[id], g = GUNS[id]; if (!parts || !g || !g[0]) return null;
    const { grp, geos } = g3Build(parts, true); grp.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(grp), len = bb.max.x - bb.min.x;
    // the grip: just behind the trigger guard (or a third of the way back, for a gun without one)
    const tg = parts.find(q => q[0] === 's'), gx = tg ? tg[1] + tg[3] * .2 : bb.min.x + len * .35, gy = tg ? -tg[2] : (bb.min.y + bb.max.y) / 2;
    const s = Math.max(g[0] * 1.12, 12) / len, sz = Math.max(.22, g[2] / 5.2);
    const pos = [], nor = [], colr = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
    grp.traverse(o => {
      if (!o.isMesh) return; const ge = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = ge.attributes.position, N = ge.attributes.normal, c = o.material.color;
      nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.push((v.x - gx) * s, (v.y - gy) * s, v.z * sz);
        v.fromBufferAttribute(N, i).applyMatrix3(nm); v.z *= s / sz; v.normalize(); nor.push(v.x, v.y, v.z); colr.push(c.r, c.g, c.b);
      }
      if (ge !== o.geometry) ge.dispose();
    });
    for (const ge of geos) ge.dispose();
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    out.computeBoundingSphere(); return out;
  }
  // put one gun in a person's hands (B: the body, ya: the aim turn, rec: the kick); false if it has no model
  function handGun(B, id, ya, rec) {
    let P = HG.get(id);
    if (P === undefined) {
      let geo = null; try { if (window.THREE && X && X.vtoon) geo = hgGeo(id); } catch (e) { console.error('[Dead End Blvd] hand gun failed', id, e); }
      P = null;
      if (geo) {
        const max = 80, m = new THREE.InstancedMesh(geo, X.vtoon, max); m.count = 0; m.frustumCulled = false; m.renderOrder = 4; X.scene.add(m);
        if (!X.olGun) X.olGun = outlineMat(.32);
        const q = new THREE.InstancedMesh(geo, X.olGun, max); q.instanceMatrix = m.instanceMatrix; q.count = 0; q.frustumCulled = false; q.renderOrder = 4; X.scene.add(q);
        P = { m, n: 0, max, ol: q }; I['hg_' + id] = P;   // reset and sent to the GPU with every other pool
      }
      HG.set(id, P);
    }
    if (!P) return false;
    put(P, wm(B, loc(0, 25.2, 0, 0, ya, 0, 11.2 - rec * 10, 0, 0)));
    return true;
  }
  function g3Make(id) {
    if (!G3.scene) g3Setup();
    const parts = GART[id]; if (!parts) return null;
    const { grp, geos } = g3Build(parts);
    // a 3/4 view: turned so the muzzle comes a little toward you, tipped to show the top, nose slightly up
    grp.rotation.set(.32, -.5, .05);
    return g3Shoot(grp, geos, G3W, G3H, .9);
  }
  // draw one group (already turned to its view) into a W x H picture, outlined, with a soft shadow; null if it failed
  function g3Shoot(grp, geos, PW, PH, pad) {
    const W = PW * G3S, H = PH * G3S, k = W + 'x' + H;
    let T = G3.rts[k]; if (!T) T = G3.rts[k] = { rt: new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false }), buf: new Uint8Array(W * H * 4) };
    G3.scene.add(grp); grp.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(grp), cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2;
    const bw = bb.max.x - bb.min.x, bh = bb.max.y - bb.min.y, asp = W / H;
    let hw = bw / 2 / pad, hh = bh / 2 / pad; if (hw / hh > asp) hh = hw / asp; else hw = hh * asp;
    const cam = G3.cam; cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.position.set(cx, cy, 300); cam.lookAt(cx, cy, 0); cam.updateProjectionMatrix();
    const r = X.renderer, oRT = r.getRenderTarget(), oC = r.getClearColor(new THREE.Color()), oA = r.getClearAlpha();
    let ok = true;
    try { r.setRenderTarget(T.rt); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(G3.scene, cam); r.readRenderTargetPixels(T.rt, 0, 0, W, H, T.buf); }
    catch (e) { ok = false; console.error(e); }
    finally { r.setRenderTarget(oRT); r.setClearColor(oC, oA); G3.scene.remove(grp); for (const g of geos) g.dispose(); }
    if (!ok) return null;
    // the pixels come bottom row first: flip them into a canvas (and give up if nothing was drawn: a lost context)
    const src = document.createElement('canvas'); src.width = W; src.height = H; const sg = src.getContext('2d'), img = sg.createImageData(W, H), B = T.buf, row = W * 4;
    let any = 0; for (let y = 0; y < H; y++) { const from = (H - 1 - y) * row; img.data.set(B.subarray(from, from + row), y * row); }
    for (let i = 3; i < B.length; i += 64) if (B[i]) { any = 1; break; }
    if (!any) { G3.fail = true; return null; }
    sg.putImageData(img, 0, 0);
    // the outline: the silhouette in ink, stamped around it, under a soft shadow; then the picture itself on top
    const sil = document.createElement('canvas'); sil.width = W; sil.height = H; const lg = sil.getContext('2d');
    lg.drawImage(src, 0, 0); lg.globalCompositeOperation = 'source-in'; lg.fillStyle = '#14161c'; lg.fillRect(0, 0, W, H);
    const ring = document.createElement('canvas'); ring.width = W; ring.height = H; const rg = ring.getContext('2d'), ow = 2.2 * G3S;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; rg.drawImage(sil, Math.cos(a) * ow, Math.sin(a) * ow); }
    rg.drawImage(sil, 0, 0);
    const out = document.createElement('canvas'); out.width = PW; out.height = PH; const og = out.getContext('2d');
    og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high';
    og.save(); og.shadowColor = 'rgba(10,12,18,.32)'; og.shadowBlur = 7; og.shadowOffsetY = 5; og.drawImage(ring, 0, 0, PW, PH); og.restore();
    og.drawImage(src, 0, 0, PW, PH);
    return out;
  }
