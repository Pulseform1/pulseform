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
     Each gun is built once from its side-view art (GART in 80-hud.js): every part becomes a low-poly solid with its own
     thickness and rounded edges (g3Solid: barrels and scopes become tubes, warheads are turned on a lathe), lit with the
     toon look at a 3/4 angle and drawn with the game's renderer into an offscreen target. The pixels are read back, given a cartoon outline and a soft shadow, and kept as a small canvas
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
    if (pic) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, 0, 0, c.width, c.height); c.dataset.g3 = '1'; if (c.dataset.sil) gunSil(c); if (c.parentNode) c.parentNode.classList.add('on'); return true; }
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
    const hemi = new THREE.HemisphereLight(0xffffff, 0x8f8a80, .52); scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff6e8, .55); key.position.set(-.35, 1, .85); scene.add(key);
    const rim = new THREE.DirectionalLight(0xcfe0ff, .3); rim.position.set(.9, .25, -.6); scene.add(rim);
    G3.L = [hemi, key, rim];
    const d = new Uint8Array([105, 105, 105, 255, 165, 165, 165, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
    G3.grad = new THREE.DataTexture(d, 4, 1, THREE.RGBAFormat); G3.grad.minFilter = G3.grad.magFilter = THREE.NearestFilter; G3.grad.generateMipmaps = false; G3.grad.needsUpdate = true;
    G3.scene = scene; G3.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1000); G3.rts = {};
  }
  // materials, shared by every gun: the art's material codes (GMAT), plain paint, or a glow ('*#hex')
  function g3Mat(m) {
    let mt = G3.mats.get(m); if (mt) return mt;
    // glow: still shaded, but lit from inside; metal: a hard highlight; the rest: toon paint
    if (m[0] === '*') { const c = new THREE.Color(m.slice(1)); mt = new THREE.MeshToonMaterial({ color: c.clone().multiplyScalar(.75), emissive: c.clone().multiplyScalar(.42), gradientMap: G3.grad }); }
    else { const base = GMAT[m] ? GMAT[m][0] : m, fin = GMAT[m] ? GMAT[m][1] : 'p';
      mt = fin === 'm' ? new THREE.MeshPhongMaterial({ color: new THREE.Color(base), specular: 0x6a707c, shininess: 38, flatShading: false })
        : new THREE.MeshToonMaterial({ color: new THREE.Color(base), gradientMap: G3.grad }); }
    G3.mats.set(m, mt); return mt;
  }
  // the gun in your hands, as a group of solids (see hgGeo): its side in the XY plane (the art's y is down, three's is up), thickness along Z
  function g3Build(parts) {
    const grp = new THREE.Group(), geos = [];
    const add = (geo, m, x = 0, y = 0, z = 0, rz = 0) => { const me = new THREE.Mesh(geo, hgMat(m)); me.position.set(x, y, z); me.rotation.z = rz; grp.add(me); geos.push(geo); };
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
  /* ---------- the shop picture's gun: the same art, given real volume ----------
     Each part gets a thickness from what it is: the receiver (the biggest slab) is thickest, stocks a little less, grips and
     magazines thinner, other slabs by their size; a part drawn over most of an earlier one stands just proud of it (a panel,
     a vent, a stripe), so the art's paint order becomes depth. Long thin rects become tubes (a barrel, a scope with lenses),
     short ones at a tube's end its muzzle (with a bore), trapezoids on a tube's end cones; slabs are bevelled round. Every
     solid gets an ink contour (an inverted hull), metal a highlight, and glowing paint still glows. */
  function g3Solid(parts, v = {}) {
    const grp = new THREE.Group(), geos = [], ol = G3.gol || (G3.gol = outlineMat(.3)), SOL = [];
    const add = (geo, m, x = 0, y = 0, z = 0, ink = true) => { const me = new THREE.Mesh(geo, g3Mat(m)); me.position.set(x, y, z); grp.add(me); geos.push(geo);
      if (ink) me.add(new THREE.Mesh(geo, ol)); return me; };
    const glow = m => m[0] === '*', fin = m => GMAT[m] ? GMAT[m][1] : glow(m) ? 'g' : 'p';
    // a part's outline in the art (y down): its box, and a test for a point inside it
    const box = q => { const t = q[0]; if (t === 'r' || t === 's' || t === 'k') return [q[1], q[2], q[1] + q[3], q[2] + q[4]]; if (t === 'c' || t === 'q') return [q[1] - q[3], q[2] - q[3], q[1] + q[3], q[2] + q[3]];
      if (t === 'p') { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; const A = q[1]; for (let i = 0; i < A.length; i += 2) { a = Math.min(a, A[i]); c = Math.max(c, A[i]); b = Math.min(b, A[i + 1]); d = Math.max(d, A[i + 1]); } return [a, b, c, d]; }
      return [Math.min(q[1], q[3]), Math.min(q[2], q[4]), Math.max(q[1], q[3]), Math.max(q[2], q[4])]; };
    const inPoly = (A, x, y) => { let o = false; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) { const xi = A[i], yi = A[i + 1], xj = A[j], yj = A[j + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
    const hitOf = (q, B) => q[0] === 'p' ? (x, y) => inPoly(q[1], x, y) : q[0] === 'c' ? (x, y) => Math.hypot(x - q[1], y - q[2]) <= q[3] : (x, y) => x >= B[0] && x <= B[2] && y >= B[1] && y <= B[3];
    const area = (q, B) => q[0] === 'p' ? (() => { let s = 0; const A = q[1]; for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) s += A[j] * A[i + 1] - A[i] * A[j + 1]; return Math.abs(s) / 2; })() : q[0] === 'c' ? Math.PI * q[3] * q[3] : (B[2] - B[0]) * (B[3] - B[1]);
    // the receiver: the biggest solid slab; everything's thickness is measured against it
    let body = null, bodyA = 0;
    for (const q of parts) if ((q[0] === 'r' || q[0] === 'p') && !glow(q[q[0] === 'r' ? 5 : 2])) { const B = box(q), a = area(q, B); if (a > bodyA) { bodyA = a; body = B; } }
    if (!body) body = [-10, -5, 10, 5];
    const bodyH = body[3] - body[1], core = Math.max(5, Math.min(9.5, bodyH * .8)), bcy = (body[1] + body[3]) / 2;
    // how far the solids made so far reach out at a point, and over most of a part
    const supAt = (x, y) => { let d = 0; for (const s of SOL) if (s.D > d && s.hit(x, y)) d = s.D; return d; };
    const cover = (hit, B) => { const pts = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = B[0] + (B[2] - B[0]) * (i + .5) / 5, y = B[1] + (B[3] - B[1]) * (j + .5) / 5; if (hit(x, y)) pts.push(x, y); }
      if (!pts.length) pts.push((B[0] + B[2]) / 2, (B[1] + B[3]) / 2);
      let all = 0, most = 0; const n = pts.length / 2;
      for (const s of SOL) { let k = 0; for (let i = 0; i < pts.length; i += 2) if (s.hit(pts[i], pts[i + 1])) k++; if (k >= n * .95) all = Math.max(all, s.D); if (k >= n * .4) most = Math.max(most, s.D); }
      return [all, most]; };
    const solid = (B, hit, D) => SOL.push({ B, hit, D });
    // a slab: an outline extruded to D, its edges rounded (kept inside the art's outline)
    const slab = (shape, D, B, m, proud) => { const mn = Math.min(B[2] - B[0], B[3] - B[1]), bt = Math.max(.12, Math.min(D * .2, 1.3, mn * .28)), bs = Math.max(.1, Math.min(bt, mn * .24));
      const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.15, D - 2 * bt), bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelOffset: proud ? -bs * .2 : -bs, bevelSegments: 2, curveSegments: 5 });
      g.translate(0, 0, -Math.max(.15, D - 2 * bt) / 2); return add(g, m); };
    const rshape = (a, b, w, h, r) => { const s = new THREE.Shape(), rr = Math.max(.05, Math.min(r || 0, w / 2 - .01, h / 2 - .01)), y0 = -b - h, y1 = -b;
      s.moveTo(a + rr, y0); s.lineTo(a + w - rr, y0); s.quadraticCurveTo(a + w, y0, a + w, y0 + rr); s.lineTo(a + w, y1 - rr); s.quadraticCurveTo(a + w, y1, a + w - rr, y1);
      s.lineTo(a + rr, y1); s.quadraticCurveTo(a, y1, a, y1 - rr); s.lineTo(a, y0 + rr); s.quadraticCurveTo(a, y0, a + rr, y0); return s; };
    // a tube along x from x0 to x1 (radius r0 at the back, r1 at the front), centred on art height y
    const tubeX = (x0, x1, y, r0, r1, m, seg = 16) => { const g = new THREE.CylinderGeometry(r1, r0, x1 - x0, seg, 1); g.rotateZ(-Math.PI / 2); return add(g, m, (x0 + x1) / 2, -y, 0); };
    const cylZ = (x, y, r, d, m, ink = true, seg = 20) => { const g = new THREE.CylinderGeometry(r, r, d, seg); g.rotateX(Math.PI / 2); return add(g, m, x, -y, 0, ink); };
    const tubes = [];   // [x0, x1, y, r] of the tubes so far (muzzles and cones fit onto them)
    const onTube = (B, tol = 1.6) => tubes.find(t => Math.abs((B[1] + B[3]) / 2 - t[2]) <= Math.max(1, t[3]) && (Math.abs(B[0] - t[1]) <= tol || Math.abs(B[2] - t[0]) <= tol || (B[0] < t[1] && B[2] > t[0] && B[0] > t[0] - tol)));
    const X1 = parts.reduce((v, q) => Math.max(v, box(q)[2]), -1e9);
    const bore = (x, y, r) => { const g = new THREE.CylinderGeometry(r, r, .5, 14); g.rotateZ(-Math.PI / 2); add(g, '#0b0c0f', x + .1, -y, 0, false); };
    parts.forEach((q, i) => {
      const t = q[0], B = box(q), w = B[2] - B[0], h = B[3] - B[1], cx = (B[0] + B[2]) / 2, cy = (B[1] + B[3]) / 2, e = i * .04;
      if (t === 'r' || t === 'p') {
        const m = t === 'r' ? q[5] : q[2], hit = hitOf(q, B), [all, most] = cover(hit, B);
        // a lens: a thin glowing upright on a tube's end
        if (t === 'r' && glow(m) && w <= h * .45 && onTube(B, 1)) { tubeX(B[0], B[2] + .3, cy, h / 2, h / 2, m, 18); solid(B, hit, h + e); return; }
        // a capsule: a box rounded right round its ends (a fuel tank, a canister)
        if (t === 'r' && !glow(m) && !all && h >= 4 && w >= h * 1.4 && (q[6] || 0) >= h / 2 - .3) { const r = h / 2;
          tubeX(B[0] + r, B[2] - r, cy, r, r, m, 20); for (const x of [B[0] + r, B[2] - r]) add(new THREE.SphereGeometry(r, 20, 12), m, x, -cy); solid(B, hit, h + e); return; }
        if (t === 'r' && glow(m)) { const D = Math.max(all || most || core * .5, 1) + .7 + e; add(new THREE.BoxGeometry(w, h, D), m, cx, -cy); solid(B, hit, D); return; }
        // a tube (barrel, scope, pipe): long and thin, not lying on a thicker slab
        const rail = t === 'r' && h <= 2.6 && cy < body[1] + 1 && (m === 'B' || fin(m) === 'w');
        if (t === 'r' && (h <= 4.6 ? w >= h * 3.4 : h <= 7 && (w >= h * 5.5 || w >= h * 2.5 && (q[6] || 0) >= h * .3)) && !rail && !(all > h + .4)) {
          const r = h / 2, scope = h >= 2.8 && cy < body[1] - .3 && cx > body[0] - 4;
          tubeX(B[0], B[2], cy, r, r, m);
          if (scope) {
            const lg = new THREE.CylinderGeometry(r * .78, r * .78, .5, 16); lg.rotateZ(-Math.PI / 2); add(lg, '*#8fd8ff', B[2] + .1, -cy, 0, false);
            const lb = new THREE.CylinderGeometry(r * .7, r * .7, .5, 16); lb.rotateZ(-Math.PI / 2); add(lb, '#1a2a3a', B[0] - .1, -cy, 0, false); }
          tubes.push([B[0], B[2], cy, r]); solid(B, hit, h + e); return; }
        // a muzzle: short and at least as tall as the tube it caps (the gun's front end gets a bore)
        if (t === 'r' && !glow(m) && w <= h * 2.2 && h <= 8 && h >= 1.6 && !(all > h + .4)) { const tb = onTube(B);
          if (tb && (h >= tb[3] * 2 - .2 || Math.abs(cy - tb[2]) <= .6)) { tubeX(B[0], B[2], cy, h / 2, h / 2, m, 18); if (B[2] >= X1 - 2) bore(B[2], cy, Math.max(.4, Math.min(h * .28, tb[3] * .8))); tubes.push([B[0], B[2], cy, h / 2]); solid(B, hit, h + e); return; } }
        // a cone: a trapezoid with upright ends on a tube's end (a flared stock, a scope's bell, a rocket's fins)
        if (t === 'p' && q[1].length === 8) { const A = q[1], xs = [A[0], A[2], A[4], A[6]], xl = Math.min(...xs), xr = Math.max(...xs);
          const L = [], R = []; for (let k = 0; k < 8; k += 2) (Math.abs(A[k] - xl) < .3 ? L : Math.abs(A[k] - xr) < .3 ? R : []).push(A[k + 1]);
          const tb = L.length === 2 && R.length === 2 && onTube(B);
          if (tb && !(all > h)) { const yc = (L[0] + L[1] + R[0] + R[1]) / 4, r0 = Math.abs(L[0] - L[1]) / 2, r1 = Math.abs(R[0] - R[1]) / 2; tubeX(xl, xr, yc, r0, r1, m, 18); tubes.push([xl, xr, yc, Math.max(r0, r1)]); solid(B, hit, h + e); return; } }
        // a warhead or a flare: a polygon even about its middle, on a tube's end (or the gun's nose), is turned on a lathe
        if (t === 'p' && !glow(m) && !all) { const tb = onTube(B), A = q[1];
          if (tb && Math.abs(cy - tb[2]) <= 1 && (Math.abs(B[0] - tb[1]) <= 1.6 || Math.abs(B[2] - tb[0]) <= 1.6) || B[2] >= X1 - .5 && w >= 3 && h >= 3) {
            const prof = []; let even = true;
            for (let k = 0; k <= 12; k++) { const x = B[0] + w * Math.min(.999, Math.max(.001, k / 12)); let lo = 1e9, hi = -1e9;
              for (let i = 0, j = A.length - 2; i < A.length; j = i, i += 2) { const x0 = A[j], y0 = A[j + 1], x1 = A[i], y1 = A[i + 1]; if ((x0 <= x) !== (x1 <= x)) { const y = y0 + (y1 - y0) * (x - x0) / (x1 - x0); lo = Math.min(lo, y); hi = Math.max(hi, y); } }
              if (lo > hi) { even = false; break; } if (Math.abs((lo + hi) / 2 - cy) > 1.3) even = false; prof.push(new THREE.Vector2(Math.max(.05, (hi - lo) / 2), x - cx)); }
            if (even) { prof.unshift(new THREE.Vector2(0, -w / 2)); prof.push(new THREE.Vector2(0, w / 2)); const g = new THREE.LatheGeometry(prof, 18); g.rotateZ(-Math.PI / 2); add(g, m, cx, -cy); tubes.push([B[0], B[2], cy, h / 2]); solid(B, hit, h + e); return; } } }
        // a slab: the receiver, a stock, a grip or magazine, or a panel lying on another part
        let D;
        if (all) D = all + .8;
        else {
          if (area(q, B) >= bodyA * .3 && h >= 4.5) D = core;
          else if (cy > bcy + 2 && h >= w * 1.1) D = core * .7;
          else if (cx < body[0]) D = core * .8;
          else D = Math.max(2.4, Math.min(Math.min(w, h) * .9, core * .85));
          if (most) D = Math.max(D, most + .5);
        }
        D += e;
        let shape; if (t === 'r') shape = rshape(q[1], q[2], q[3], q[4], q[6]); else { shape = new THREE.Shape(); const A = q[1]; for (let k = 0; k < A.length; k += 2) k ? shape.lineTo(A[k], -A[k + 1]) : shape.moveTo(A[k], -A[k + 1]); }
        slab(shape, D, B, m, all > 0); solid(B, hit, D); return;
      }
      if (t === 'c') { const [, a, b, r, m] = q, sup = supAt(a, b), big = v.ball && r >= 5;
        if (big) { const g = new THREE.SphereGeometry(r, 24, 16); g.scale(1, 1, .85); add(g, m, a, -b); solid(B, hitOf(q, B), r * 1.7 + e); return; }
        const D = (sup ? sup + (r < 2.2 ? .8 : .6) : Math.max(2, Math.min(r * 1.1, core * .9))) + e; cylZ(a, b, r, D, m, !glow(m) && r > 1, r < 2 ? 12 : 28); solid(B, hitOf(q, B), D); return; }
      if (t === 'k') { const [, a, b, w2, h2] = q, D = Math.max(supAt(a + w2 / 2, b + h2 / 2), 1) + .35 + e; add(new THREE.BoxGeometry(w2, h2, D), '#0b0c0f', a + w2 / 2, -b - h2 / 2, 0, false); return; }
      if (t === 'g') { const [, x0, y0, x1, y1, n] = q; if (!n) return; const D = Math.max(supAt((x0 + x1) / 2, (y0 + y1) / 2), 1) + .25 + e;
        for (let k = 0; k < n; k++) add(new THREE.BoxGeometry(.4, Math.abs(y1 - y0), D), '#0b0c0f', x0 + (x1 - x0) * (k + .5) / n, -(y0 + y1) / 2, 0, false); return; }
      if (t === 'l') { if (String(q[5]).startsWith('rgba')) return; const [, x0, y0, x1, y1, m, lw] = q, len = Math.hypot(x1 - x0, y1 - y0); if (len < .1) return;
        const r = Math.max(.45, lw / 2), sup = supAt((x0 + x1) / 2, (y0 + y1) / 2), ang = -Math.atan2(y1 - y0, x1 - x0);
        let g; if (sup > r * 2 + .3) g = new THREE.BoxGeometry(len, r * 2, sup + .3 + e); else { g = new THREE.CylinderGeometry(r, r, len, 10, 1); g.rotateZ(Math.PI / 2); }
        g.rotateZ(ang); add(g, m, (x0 + x1) / 2, -(y0 + y1) / 2, 0, r > .7); return; }
      if (t === 's') { const [, a, b, w2, h2, r] = q, s = rshape(a, b, w2, h2, r), hole = rshape(a + 1.1, b, w2 - 2.2, h2 - 1.1, Math.max(.1, r - 1)); s.holes.push(hole);
        const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: .3, bevelSize: .25, bevelOffset: -.25, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -.8); add(g, '#1b1d21'); return; }
      if (t === 'q') { if (String(q[4]).startsWith('rgba')) return; const sup = supAt(q[1], q[2]), tr = Math.max(.35, q[5] / 2);
        if (sup > tr * 2 + .4) { for (const z of [-1, 1]) add(new THREE.TorusGeometry(q[3], tr, 6, 22), q[4], q[1], -q[2], z * sup / 2); return; }
        add(new THREE.TorusGeometry(q[3], tr, 8, 22), q[4], q[1], -q[2]); }
    });
    return { grp, geos };
  }
  // per-gun views, where the default turn hides something: r = [tilt, turn, roll], pad = how much of the card it fills
  const G3V = { grenade: { ball: 1 } };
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
    const { grp, geos } = g3Build(parts); grp.updateMatrixWorld(true);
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
    const v = G3V[id] || {}, { grp, geos } = g3Solid(parts, v);
    // a 3/4 view: turned so the muzzle comes toward you, tipped to show the top, nose slightly up
    const r = v.r || [.42, -.62, .06]; grp.rotation.set(r[0], r[1], r[2]);
    // the guns' own light: a warm key from the upper left, a cool rim from the right, less flat fill
    const L = G3.L, was = L.map(l => l.intensity), kp = L[1].position.clone(), rp = L[2].position.clone();
    L[0].intensity = .42; L[1].intensity = .7; L[1].position.set(-.5, 1, .7); L[2].intensity = .55; L[2].position.set(1, .55, -.25);
    try { return g3Shoot(grp, geos, G3W, G3H, v.pad || .9); }
    finally { L.forEach((l, i) => { l.intensity = was[i]; }); L[1].position.copy(kp); L[2].position.copy(rp); }
  }
  // draw one group (already turned to its view) into a W x H picture, outlined, with a soft shadow; null if it failed
  function g3Shoot(grp, geos, PW, PH, pad) {
    const W = PW * G3S, H = PH * G3S, k = W + 'x' + H;
    let T = G3.rts[k]; if (!T) T = G3.rts[k] = { rt: new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false }), buf: new Uint8Array(W * H * 4) };
    G3.scene.add(grp); grp.updateMatrixWorld(true);
    // fitted round the model; or (pad = [x0, y0, x1, y1]) a fixed frame, for a scene laid out in its picture's own units
    let cx, cy, hw, hh;
    if (Array.isArray(pad)) { cx = (pad[0] + pad[2]) / 2; cy = (pad[1] + pad[3]) / 2; hw = (pad[2] - pad[0]) / 2; hh = (pad[3] - pad[1]) / 2; }
    else { const bb = new THREE.Box3().setFromObject(grp), bw = bb.max.x - bb.min.x, bh = bb.max.y - bb.min.y, asp = W / H; cx = (bb.min.x + bb.max.x) / 2; cy = (bb.min.y + bb.max.y) / 2;
      hw = bw / 2 / pad; hh = bh / 2 / pad; if (hw / hh > asp) hh = hw / asp; else hw = hh * asp; }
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
