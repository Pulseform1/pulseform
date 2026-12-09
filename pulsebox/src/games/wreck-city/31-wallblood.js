
  /* ================= blood on the walls ================= */
  // Blood drops that fly into a building leave a splat on its wall, with drips running down; big sprays thrown at a
  // nearby wall do too. The splats are two instanced meshes (a dripping splat and a fine spray) drawn from a capped
  // list, so the walls of a long fight stay red without the cost growing.
  const WB = { pools: null };
  const wbCap = () => Math.round(((X && X.q && X.q.gore) || { drops: 700 }).drops / 4);
  function bldAtTile(tx, ty) { const i = city.bAt ? city.bAt[md(ty, MH) * MW + md(tx, MW)] : -1; return i >= 0 ? city.bld[i] : null; }
  // the drop went from (ox, oy) outside a building to (x, y) inside it, at height z: find the face it hit
  function wallHit(ox, oy, x, y, z, s) {
    const tx0 = Math.floor(ox / T), ty0 = Math.floor(oy / T), tx1 = Math.floor(x / T), ty1 = Math.floor(y / T);
    let nx = 0, ny = 0, tx = tx1, ty = ty1;
    if (tx1 !== tx0 && tAt(tx1, ty0) === BLD) { nx = tx1 > tx0 ? -1 : 1; ty = ty0; }
    else if (ty1 !== ty0 && tAt(tx0, ty1) === BLD) { ny = ty1 > ty0 ? -1 : 1; tx = tx0; }
    else return false;
    const b = bldAtTile(tx, ty); if (!b || b.cc || b.lm === 'park' || z > b.h3 - 6) return false;
    const inset = z < 12 ? 1 : 3;   // the ground-floor plinth stands a little proud of the wall
    const px = nx ? (nx < 0 ? tx * T + inset : (tx + 1) * T - inset) + nx * .7 : x, py = ny ? (ny < 0 ? ty * T + inset : (ty + 1) * T - inset) + ny * .7 : y;
    addWallBlood(px, py, Math.max(3, z), nx, ny, s);
    return true;
  }
  function addWallBlood(x, y, z, nx, ny, s) {
    const L = GS.wb || (GS.wb = []);
    // a drop landing on a fresh splat makes it bigger rather than adding another
    for (let i = L.length - 1; i >= Math.max(0, L.length - 24); i--) { const w = L[i]; if (w.nx === nx && w.ny === ny && Math.abs(w.x - x) + Math.abs(w.y - y) < 7 && Math.abs(w.z - z) < 9) { w.s = Math.min(w.s + s * .3, 34); w.c = Math.max(.6, w.c - .03); return; } }
    L.push({ x, y, z, nx, ny, s: Math.max(7, s * 1.8), k: s > 7 || R() < .55 ? 0 : 1, f: R() < .5 ? -1 : 1, c: .72 + R() * .3, a: (R() - .5) * .5 });
    const cap = wbCap(); if (L.length > cap) L.splice(0, L.length - cap);
  }
  // a big spray thrown in direction a: if a wall is close in that direction, paint it
  function sprayWall(x, y, s, a) {
    const dx = Math.cos(a), dy = Math.sin(a), r = s * 7, d = rayWall(x, y, dx, dy, r);
    if (d >= r || d < 1) return;
    const hx = x + dx * d, hy = y + dy * d;
    wallHit(hx - dx * 3, hy - dy * 3, hx + dx * 3, hy + dy * 3, 5 + R() * 26 * Math.max(0, 1 - d / r), s * 1.6);
  }
  function wbTex(drips) {
    return canvasTex(128, 128, g => {
      g.clearRect(0, 0, 128, 128); const r = mulberry(drips ? 77 : 99);
      if (drips) {
        g.fillStyle = '#8e0a0e'; for (let k = 0; k < 6; k++) { const x = 34 + r() * 60, w = 2 + r() * 4, l = 30 + r() * 52; g.fillRect(x - w / 2, 44, w, l); g.beginPath(); g.arc(x, 44 + l, w * .9, 0, TAU); g.fill(); }
        splatShape(g, 64, 42, 20, undefined, 5);
      } else {
        for (let k = 0; k < 70; k++) { const t = r() * TAU, d = Math.pow(r(), .7) * 58, rad = .8 + r() * 3.4 * (1 - d / 70); g.fillStyle = BLOOD[k & 3]; g.beginPath(); g.arc(64 + Math.cos(t) * d, 64 + Math.sin(t) * d * .8, rad, 0, TAU); g.fill(); }
        splatShape(g, 64, 64, 9, undefined, 11);
      }
    });
  }
  function drawWallBlood(fx, fy) {
    const L = GS.wb; if (!X) return;
    if (!WB.pools) {
      const mk = tex => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 240); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(240 * 3), 3); X.scene.add(m); return m; };
      WB.pools = [mk(wbTex(true)), mk(wbTex(false))]; WB.m = new THREE.Matrix4(); WB.e = new THREE.Euler(); WB.v = new THREE.Vector3(); WB.c = new THREE.Color();
    }
    const P = WB.pools, n = [0, 0];
    if (L) for (const w of L) {
      const x = fx + wrapD(w.x - fx, WPX), y = fy + wrapD(w.y - fy, WPY);
      if (Math.abs(x - fx) > 1300 || Math.abs(y - fy) > 1300) continue;
      const m = P[w.k]; if (n[w.k] >= 240) continue;
      WB.e.set(0, Math.atan2(w.nx, w.ny), w.k ? w.a : 0); WB.m.makeRotationFromEuler(WB.e);
      const sz = w.s * (w.k ? 2.7 : 3.3); WB.m.scale(WB.v.set(sz * w.f, sz, 1));
      WB.m.setPosition(x, Math.max(sz * .32, w.z - (w.k ? 0 : sz * .18)), y);
      m.setMatrixAt(n[w.k], WB.m); m.setColorAt(n[w.k], WB.c.setRGB(w.c, w.c, w.c)); n[w.k]++;
    }
    for (let k = 0; k < 2; k++) { const m = P[k], c = n[k]; m.count = c; m.visible = c > 0; if (!c) continue; m.instanceMatrix.updateRange.offset = 0; m.instanceMatrix.updateRange.count = c * 16; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) { m.instanceColor.updateRange.offset = 0; m.instanceColor.updateRange.count = c * 3; m.instanceColor.needsUpdate = true; } }
  }
