  /* ---------- the block world. 0.5 m blocks in one flat array; nothing in here draws ---------- */
  const BS = .5, NX = 512, NY = 96, NZ = 512, CS = 32, CXN = NX / CS, CYN = NY / CS, CZN = NZ / CS, NXZ = NX * NZ, SEAL = 4, SEA = SEAL * BS - .12;
  // soft: how far a blast reaches into it (0 never breaks), hp: bullet damage to break one, ter: ground (never falls, holds things up),
  // weak: a tank drives through it, val: cash per block
  const MAT = [null,
    { n: 'rock', soft: 0, hp: 1e9, ter: 1, col: '#4a4e57' },
    { n: 'sand', soft: .6, hp: 8, ter: 1, col: '#e2cf9a' },
    { n: 'grass', soft: .6, hp: 8, ter: 1, col: '#6fae4c' },
    { n: 'asphalt', soft: .5, hp: 14, ter: 1, col: '#4b4f58' },
    { n: 'wood', soft: 1.25, hp: 3, col: '#a9743f', val: 1, weak: 1 },
    { n: 'brick', soft: 1, hp: 6, col: '#b5553c', val: 2, weak: 1 },
    { n: 'concrete', soft: .8, hp: 10, col: '#b9b8b2', val: 3 },
    { n: 'glass', soft: 1.5, hp: 1, col: '#bfe6f2', val: 2, weak: 1, glass: 1 },
    { n: 'metal', soft: .75, hp: 10, col: '#9fb0bd', val: 3 },
    { n: 'steel', soft: .5, hp: 30, col: '#56606e', val: 6 },
    { n: 'fuel', soft: 1.6, hp: 2, col: '#d9482b', val: 4, fuel: 1 },
    { n: 'plaster', soft: 1.05, hp: 5, col: '#efe3c8', val: 2, weak: 1 },
    { n: 'tile', soft: 1.1, hp: 4, col: '#c8683e', val: 2, weak: 1 },
    { n: 'leaves', soft: 1.6, hp: 1, col: '#4f9a3a', val: 0, weak: 1 },
    { n: 'paint', soft: .75, hp: 10, col: '#3f7fc4', val: 3 },
    { n: 'dirt', soft: .6, hp: 8, ter: 1, col: '#7a6044' },
    { n: 'rubber', soft: 1, hp: 6, col: '#26282b', val: 1, weak: 1 }, { n: 'red', soft: .9, hp: 6, col: '#a33a2c', val: 2, weak: 1 }, { n: 'yellow', soft: .9, hp: 6, col: '#c9a23a', val: 2, weak: 1 }, { n: 'white', soft: .9, hp: 6, col: '#d8d6cf', val: 2, weak: 1 },
    { n: 'green', soft: .9, hp: 6, col: '#4d6b4a', val: 2, weak: 1 }, { n: 'lamp', soft: 1.4, hp: 1, col: '#ffe9a8', val: 2, weak: 1 }, { n: 'rust', soft: .75, hp: 10, col: '#7a4f35', val: 3 }, { n: 'darkwood', soft: 1.2, hp: 3, col: '#5d4630', val: 1, weak: 1 }];
  const TER = MAT.map(m => !!(m && m.ter));
  let W = null, HM = null, LM = null, worldSeed = 0, worldEdits = 0;
  const dmg = new Map(), dirty = new Set();
  const I = (x, y, z) => x + NX * (z + NZ * y);
  const getB = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) ? 0 : W[x + NX * (z + NZ * y)];
  // is there a block at this point (metres)? Under the world counts as solid
  const solidAt = (wx, wy, wz) => { if (wy < 0) return true; const x = Math.floor(wx / BS), y = Math.floor(wy / BS), z = Math.floor(wz / BS); return (x < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) ? false : W[x + NX * (z + NZ * y)] !== 0; };
  // the top of the highest block at or under a height (metres), for standing things on the ground
  function topAt(wx, wz, fromY) { const x = Math.floor(wx / BS), z = Math.floor(wz / BS); if (x < 0 || z < 0 || x >= NX || z >= NZ) return 0; let y = Math.min(NY - 1, Math.floor(fromY / BS)); for (; y >= 0; y--) if (W[x + NX * (z + NZ * y)]) return (y + 1) * BS; return 0; }
  function markDirty(x, y, z) {
    const cx = x >> 5, cy = y >> 5, cz = z >> 5, lx = x & 31, ly = y & 31, lz = z & 31; dirty.add(cx + CXN * (cz + CZN * cy));
    if (lx === 0 && cx > 0) dirty.add(cx - 1 + CXN * (cz + CZN * cy)); else if (lx === 31 && cx < CXN - 1) dirty.add(cx + 1 + CXN * (cz + CZN * cy));
    if (lz === 0 && cz > 0) dirty.add(cx + CXN * (cz - 1 + CZN * cy)); else if (lz === 31 && cz < CZN - 1) dirty.add(cx + CXN * (cz + 1 + CZN * cy));
    if (ly === 0 && cy > 0) dirty.add(cx + CXN * (cz + CZN * (cy - 1))); else if (ly === 31 && cy < CYN - 1) dirty.add(cx + CXN * (cz + CZN * (cy + 1)));
  }
  /* ----- edits: the only way the world changes during a match, so the same list of edits gives the same town everywhere.
     ['s', x, y, z, r, weakOnly]  a blast (metres)      ['c', x1, y1, z1, x2, y2, z2, r]  a beam      ['b', bx, by, bz, power]  one block hit
     Returns what happened: n blocks gone, their cash, a sample of them for debris, fuel that went up, and the pieces left hanging (isl). */
  function rmCell(i, x, y, z, out) {
    const m = W[i]; W[i] = 0; out.n++; out.val += MAT[m].val | 0; out.cells.push(i); if (out.rem.length < 3000) out.rem.push(i, m);
    if (MAT[m].fuel && out.fuel.length < 90) out.fuel.push(x, y, z); if (dmg.size) dmg.delete(i); markDirty(x, y, z);
  }
  function blast(cx, cy, cz, r, weak, out) {
    const R = r * 1.6, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(NX - 1, Math.ceil(cx + R)), y0 = Math.max(1, Math.floor(cy - R)), y1 = Math.min(NY - 1, Math.ceil(cy + R)), z0 = Math.max(0, Math.floor(cz - R)), z1 = Math.min(NZ - 1, Math.ceil(cz + R));
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const dy = y + .5 - cy, dz = z + .5 - cz, base = x0 + NX * (z + NZ * y);
      for (let x = x0; x <= x1; x++) { const m = W[base + x - x0]; if (!m) continue; const M = MAT[m]; if (weak && !M.weak) continue; const rr = r * M.soft, dx = x + .5 - cx; if (dx * dx + dy * dy + dz * dz <= rr * rr) rmCell(base + x - x0, x, y, z, out); } }
  }
  function applyEdit(e) {
    const out = { n: 0, val: 0, rem: [], fuel: [], isl: [], cells: [], hit: 0, fall: 0 }; worldEdits++;
    if (e[0] === 's') blast(e[1] / BS, e[2] / BS, e[3] / BS, e[4] / BS, e[5] === 1 || e[5] === 3, out);
    else if (e[0] === 'c') { const ax = e[1] / BS, ay = e[2] / BS, az = e[3] / BS, bx = e[4] / BS, by = e[5] / BS, bz = e[6] / BS, r = e[7] / BS, len = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.ceil(len / Math.max(.6, r * .7)));
      for (let k = 0; k <= n; k++) { const t = k / n; blast(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, r, 0, out); } }
    else if (e[0] === 'b') { const x = e[1], y = e[2], z = e[3]; if (x >= 0 && y > 0 && z >= 0 && x < NX && y < NY && z < NZ) { const i = I(x, y, z), m = W[i];
      if (m && MAT[m].soft > 0) { const d = (dmg.get(i) || 0) + e[4]; if (d >= MAT[m].hp) rmCell(i, x, y, z, out); else { dmg.set(i, d); out.hit = 1; } } } }
    if (out.cells.length) { snapThin(out, e[0] === 's' && (e[5] === 1 || e[5] === 3)); collapse(out); }
    return out;
  }
  // after blocks go: anything that no longer reaches the ground comes away as a piece. A search runs from each neighbour of
  // the hole, diving down first; reaching ground (or a block already known to be held) ends it. Bit 7 marks seen, bit 6 the current piece.
  const NB = [NXZ, 1, -1, NX, -NX, -NXZ], LIMIT = 150000;
  function collapse(out) {
    const seen = [], cells = out.cells;
    for (let c = 0; c < cells.length; c++) { const ci = cells[c], cy = (ci / NXZ) | 0, cr = ci - cy * NXZ, cz = (cr / NX) | 0, cx = cr - cz * NX;
      for (let k = 0; k < 6; k++) {
        if ((k === 1 && cx === NX - 1) || (k === 2 && cx === 0) || (k === 3 && cz === NZ - 1) || (k === 4 && cz === 0) || (k === 0 && cy === NY - 1) || (k === 5 && cy === 0)) continue;
        const s = ci + NB[k], v = W[s]; if (!v || v & 128 || TER[v]) continue;
        const comp = [s], stack = [s]; W[s] = v | 192; let held = false;
        while (stack.length) { const i = stack.pop(), y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX;
          if (y === 0 || comp.length > LIMIT) { held = true; break; }
          for (let q = 0; q < 6; q++) {
            if ((q === 1 && x === NX - 1) || (q === 2 && x === 0) || (q === 3 && z === NZ - 1) || (q === 4 && z === 0) || (q === 0 && y === NY - 1)) continue;
            const j = i + NB[q], m = W[j]; if (!m || m & 64) continue; if (m & 128 || TER[m]) { held = true; break; }
            W[j] = m | 192; comp.push(j); stack.push(j); }
          if (held) break; }
        if (held) { for (let q = 0; q < comp.length; q++) { W[comp[q]] &= 191; seen.push(comp[q]); } }
        else { const mats = new Uint8Array(comp.length); for (let q = 0; q < comp.length; q++) { const i = comp[q], m = W[i] & 63, y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX; mats[q] = m; W[i] = 0; out.val += MAT[m].val | 0; if (MAT[m].fuel && out.fuel.length < 90) out.fuel.push(x, y, z); if (dmg.size) dmg.delete(i); markDirty(x, y, z); }
          out.n += comp.length; out.fall += comp.length; out.isl.push({ cells: Int32Array.from(comp), mats }); } } }
    for (let q = 0; q < seen.length; q++) W[seen[q]] &= 63;
  }
  // a blast often leaves a sliver of wall or a lone post holding everything up. Next to the hole, anything whose slice
  // (the blocks joined to it on its own level) is only a few blocks is too thin to carry weight and snaps as well.
  const SNAP = MAT.map(m => !m || m.ter ? 0 : m.n === 'steel' ? 1 : m.weak ? 8 : 5), NB4 = [1, -1, NX, -NX];
  function snapThin(out, weak) {
    const cells = out.cells, n0 = cells.length;
    for (let c = 0; c < n0; c++) { const ci = cells[c], cy = (ci / NXZ) | 0, cr = ci - cy * NXZ, cz = (cr / NX) | 0, cx = cr - cz * NX;
      for (let k = 0; k < 6; k++) {
        if ((k === 1 && cx === NX - 1) || (k === 2 && cx === 0) || (k === 3 && cz === NZ - 1) || (k === 4 && cz === 0) || (k === 0 && cy === NY - 1) || (k === 5 && cy <= 1)) continue;
        const s = ci + NB[k], v = W[s]; if (!v || TER[v] || (weak && !MAT[v].weak)) continue; const lim = SNAP[v], comp = [s]; W[s] = v | 64; let ground = false;
        for (let q = 0; q < comp.length && comp.length <= lim; q++) { const i = comp[q], r = i % NXZ, z = (r / NX) | 0, x = r - z * NX;
          for (let f = 0; f < 4; f++) { if ((f === 0 && x === NX - 1) || (f === 1 && x === 0) || (f === 2 && z === NZ - 1) || (f === 3 && z === 0)) continue; const j = i + NB4[f], m = W[j]; if (!m || m & 64) continue; if (TER[m]) { ground = true; continue; } W[j] = m | 64; comp.push(j); } }
        const small = comp.length <= lim && !ground; for (let q = 0; q < comp.length; q++) W[comp[q]] &= 63;
        if (small) for (let q = 0; q < comp.length; q++) { const i = comp[q], y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0; rmCell(i, r - z * NX, y, z, out); } } }
  }
  function worldHash() { let h = 2166136261; for (let i = 0; i < W.length; i++) { const v = W[i]; if (v) h = Math.imul(h ^ (v + i), 16777619); } return h >>> 0; }
  // a straight line through the blocks (metres): the first block it meets, where, and the face it came in through
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let x = Math.floor(ox / BS), y = Math.floor(oy / BS), z = Math.floor(oz / BS); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(BS / dx) : 1e9, tdy = dy ? Math.abs(BS / dy) : 1e9, tdz = dz ? Math.abs(BS / dz) : 1e9;
    let tx = dx ? ((dx > 0 ? (x + 1) * BS - ox : ox - x * BS) / Math.abs(dx)) : 1e9, ty = dy ? ((dy > 0 ? (y + 1) * BS - oy : oy - y * BS) / Math.abs(dy)) : 1e9, tz = dz ? ((dz > 0 ? (z + 1) * BS - oz : oz - z * BS) / Math.abs(dz)) : 1e9, t = 0, ax = 1;
    for (let n = 0; n < 900 && t <= max; n++) {
      if (y < 0) return { t, x, y, z, m: 1, nx: 0, ny: 1, nz: 0, px: ox + dx * t, py: oy + dy * t, pz: oz + dz * t };
      if (x >= 0 && z >= 0 && x < NX && y < NY && z < NZ) { const m = W[x + NX * (z + NZ * y)]; if (m) return { t, x, y, z, m, nx: ax === 0 ? -sx : 0, ny: ax === 1 ? -sy : 0, nz: ax === 2 ? -sz : 0, px: ox + dx * t, py: oy + dy * t, pz: oz + dz * t }; }
      if (tx < ty && tx < tz) { t = tx; tx += tdx; x += sx; ax = 0; } else if (ty < tz) { t = ty; ty += tdy; y += sy; ax = 1; } else { t = tz; tz += tdz; z += sz; ax = 2; }
    }
    return null;
  }
  /* ----- Rustbay: a harbour town on an island, built by code from a seed ----- */
  function hash2(x, z, s) { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ s; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = sm(x - xi), fz = sm(z - zi); return lp(lp(hash2(xi, zi, s), hash2(xi + 1, zi, s), fx), lp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), fx), fz); }
  const setB = (x, y, z, m) => { if (x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ) W[x + NX * (z + NZ * y)] = m; };
  function box(x0, y0, z0, x1, y1, z1, m) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) setB(x, y, z, m); }
  function genWorld(seed) {
    if (!W) { W = new Uint8Array(NX * NY * NZ); HM = new Uint8Array(NXZ); } else W.fill(0);
    dmg.clear(); dirty.clear(); worldSeed = seed; worldEdits = 0;
    const R = mulberry(seed), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), G = 8;
    LM = { pads: [], tg: {}, spawn: [128, G * BS, 196, 0] };
    const road = (x, z) => (x >= 176 && x < 344 && z >= 212 && z < 388 && ((x - 176) % 40 < 8 || (z - 212) % 40 < 8)) || (x >= 256 && x < 264 && z >= 380 && z < 436) || (z >= 292 && z < 300 && x >= 112 && x < 396) || (x >= 100 && x < 114 && z >= 180 && z < 384) || (z >= 292 && z < 300 && x >= 444 && x < 480);
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const wob = (vnoise(x / 38, z / 38, seed) - .5) * .09, e1 = (1 - Math.sqrt(((x - 230) / 170) * ((x - 230) / 170) + ((z - 270) / 190) * ((z - 270) / 190)) + wob) * 170, e2 = (1 - Math.hypot(x - 470, z - 300) / 34 + wob) * 34, dE = Math.max(e1, e2);
      let h = dE >= 10 ? G : dE >= 0 ? Math.floor(2 + dE / 10 * 6) : Math.max(1, Math.floor(2 + dE / 12)), hill = 0;
      if (dE > 4 && e1 > e2) { const hd = Math.hypot(x - 250, z - 130); hill = Math.floor(15 * sm(1 - hd / 78) + 2.2 * vnoise(x / 17, z / 17, seed + 7) * sm((1 - hd / 84) * 3)); h += hill; }
      const db = Math.hypot(x - 250, z - 126); if (db < 34) h = Math.min(h, 2 + (db > 27 ? Math.floor((db - 27) * 3) : 0));
      if (x >= 242 && x <= 258 && z >= 40 && z <= 100) h = Math.min(h, 2);
      const rd = h === G && !hill && road(x, z); HM[x + z * NX] = h;
      const top = rd ? 4 : (dE < 16 && h <= G) || h < SEAL + 2 ? 2 : 3;
      for (let y = 0; y < h; y++) W[x + NX * (z + NZ * y)] = y === 0 ? 1 : y === h - 1 ? top : top === 2 ? 2 : 16;
    }
    const flat = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (HM[x + z * NX] !== G) return false; return true; };
    const tg = (id, x0, y0, z0, x1, y1, z1) => { (LM.tg[id] = LM.tg[id] || []).push([x0, y0, z0, x1, y1, z1]); };
    // a building: floors, outer walls with windows, a roof; towers get a steel core that holds them up
    function building(x0, z0, w, d, fl, wall, fh, o) {
      const x1 = x0 + w - 1, z1 = z0 + d - 1, top = G + fl * fh;
      for (let f = 0; f < fl; f++) { const y = G + f * fh; if (f) box(x0, y, z0, x1, y, z1, o.floor || 7);
        for (let yy = y + (f ? 1 : 0); yy < y + fh; yy++) { const rel = yy - y;
          for (let a = 0; a < w; a++) { const win = o.curtain ? (a % 6 !== 0 && rel !== 0 && rel !== fh - 1) : ((a % 4 === 1 || a % 4 === 2) && rel >= 2 && rel <= fh - 2 && a > 0 && a < w - 1), m = win ? 8 : (o.curtain && a % 6 === 0 ? 7 : wall); setB(x0 + a, yy, z0, m); setB(x0 + a, yy, z1, m); }
          for (let a = 1; a < d - 1; a++) { const win = o.curtain ? (a % 6 !== 0 && rel !== 0 && rel !== fh - 1) : ((a % 4 === 1 || a % 4 === 2) && rel >= 2 && rel <= fh - 2), m = win ? 8 : (o.curtain && a % 6 === 0 ? 7 : wall); setB(x0, yy, z0 + a, m); setB(x1, yy, z0 + a, m); } } }
      box(x0, top, z0, x1, top, z1, o.roof === 13 ? (o.floor || 7) : o.roof || 7);
      const mx = x0 + (w >> 1); box(mx - 2, G, z1, mx + 1, G + 3, z1, 24); box(mx - 1, G, z1, mx, G + 2, z1, 0); if (!o.plain) { box(mx - 2, G + 4, z1 + 1, mx + 1, G + 4, z1 + 1, o.curtain ? 10 : 24); for (let a = 2; a < w - 2; a += 4) if (!o.curtain && Math.abs(x0 + a - mx) > 3) for (let f = 0; f < fl; f++) box(x0 + a - 1, G + f * fh + 1, z1 + 1, x0 + a + 2, G + f * fh + 1, z1 + 1, 7); }
      if (o.core) { const cw = Math.max(2, w >> 2), cd = Math.max(2, d >> 2); for (const [cx, cz] of [[x0 + cw, z0 + cd], [x1 - cw - 1, z0 + cd], [x0 + cw, z1 - cd - 1], [x1 - cw - 1, z1 - cd - 1]]) box(cx, G, cz, cx + 1, top, cz + 1, 10); }
      else if (w > 12) for (let f = 0; f < fl; f++) for (let yy = G + f * fh + (f ? 1 : 0); yy < G + (f + 1) * fh; yy++) for (let a = 1; a < d - 1; a++) if (a < (d >> 1) - 1 || a > (d >> 1)) setB(mx + 3, yy, z0 + a, wall === 6 ? 12 : wall);
      if (o.roof === 13) box(x0 + 2, top + 1, z0 + 3, x0 + 3, top + 7, z0 + 4, 6);
      else if (!o.plain) { box(x0 + 3, top + 1, z0 + 3, x0 + 6, top + 2, z0 + 5, 9); box(x0 + 4, top + 3, z0 + 4, x0 + 5, top + 3, z0 + 4, 17); if (w > 16) { box(x1 - 6, top + 1, z1 - 5, x1 - 4, top + 3, z1 - 3, 23); box(x1 - 3, top + 1, z0 + 2, x1 - 3, top + 6, z0 + 2, 10); } }
      if (o.roof === 13) for (let k = 0; k * 2 < d + 2; k++) { box(x0 - 1, top + 1 + k, z0 - 1 + k, x1 + 1, top + 1 + k, z0 - 1 + k, 13); box(x0 - 1, top + 1 + k, z1 + 1 - k, x1 + 1, top + 1 + k, z1 + 1 - k, 13); for (let z = z0 + k; z <= z1 - k; z++) { setB(x0, top + 1 + k, z, wall); setB(x1, top + 1 + k, z, wall); } }
      else { for (let a = 0; a < w; a++) { setB(x0 + a, top + 1, z0, wall); setB(x0 + a, top + 1, z1, wall); } for (let a = 0; a < d; a++) { setB(x0, top + 1, z0 + a, wall); setB(x1, top + 1, z0 + a, wall); } }
      return top;
    }
    function tree(x, z) { const y = HM[x + z * NX], hgt = ri(5, 8); if (y < G || getB(x, y, z)) return; box(x, y, z, x, y + hgt, z, 5); const r = ri(2, 3); for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy * 1.6 + dz * dz <= r * r + .5 && !(dx === 0 && dz === 0 && dy < 0)) setB(x + dx, y + hgt + dy + 1, z + dz, 14); }
    function crate(x, y, z, len, alongX, m) { const x1 = x + (alongX ? len : 5) - 1, z1 = z + (alongX ? 5 : len) - 1; box(x, y, z, x1, y + 4, z1, m); box(x + 1, y + 1, z + 1, x1 - 1, y + 3, z1 - 1, 0); }
    // downtown: sixteen lots between the roads
    let tallest = 0;
    for (let lz = 0; lz < 4; lz++) for (let lx = 0; lx < 4; lx++) { const x0 = 186 + 40 * lx, z0 = 222 + 40 * lz, k = (lx === 1 && lz === 1) ? 9 : (lx === 2 && lz === 2) ? 8 : ri(0, 7);
      if (k >= 8) { const fl = k === 9 ? 16 : 13, w = 22, top = building(x0 + 4, z0 + 4, w, w, fl, 7, 5, { curtain: 1, core: 1 }); if (k === 9) { tg('skyline', x0 + 4, G, z0 + 4, x0 + 3 + w, top + 2, z0 + 3 + w); tallest = top; box(x0 + 14, top + 1, z0 + 14, x0 + 15, top + 9, z0 + 15, 10); } }
      else if (k >= 5) building(x0 + ri(1, 3), z0 + ri(1, 3), ri(18, 24), ri(16, 22), ri(3, 7), [6, 12, 7][k - 5], 5, { floor: 7 });
      else if (k >= 2) { building(x0 + 1, z0 + 2, 13, 11, ri(1, 2), k === 2 ? 6 : 12, 5, { floor: 5, roof: 13 }); building(x0 + 16, z0 + 14, 12, 12, ri(1, 2), k === 3 ? 6 : 12, 5, { floor: 5, roof: 13 }); tree(x0 + 22, z0 + 5); tree(x0 + 5, z0 + 22); }
      else for (let n = 0; n < 7; n++) tree(x0 + ri(2, 27), z0 + ri(2, 27)); }
    for (let n = 0; n < 150; n++) { const x = ri(70, 400), z = ri(90, 440); if (HM[x + z * NX] >= G && W[I(x, HM[x + z * NX] - 1, z)] === 3 && !(x > 170 && x < 350 && z > 206 && z < 394) && Math.hypot(x - 250, z - 126) > 40 && !(x > 84 && x < 130 && z > 170 && z < 394)) tree(x, z); }
    // the harbour: the old warehouse (first mission), sheds, stacked boxes, cranes, docks and two ships
    { const top = building(196, 400, 44, 26, 2, 6, 7, { floor: 5 }); tg('warehouse', 196, G, 400, 239, top + 2, 425); for (let x = 200; x < 236; x += 8) box(x, G, 412, x, top - 1, 412, 5);
      building(276, 404, 30, 20, 1, 9, 9, { floor: 9 });
      for (let n = 0; n < 9; n++) { const x = 190 + ri(0, 9) * 13, z = 432 + ri(0, 1) * 8, hN = ri(1, 3), m = [15, 9, 13, 15][ri(0, 3)]; if (flat(x, z, x + 11, z + 4) && !getB(x, G, z)) for (let s = 0; s < hN; s++) crate(x, G + s * 5, z, 12, true, m); }
      for (const dx of [176, 318]) { box(dx, 7, 452, dx + 9, 7, 500, 5); for (let z = 456; z <= 500; z += 8) for (const px of [dx, dx + 9]) box(px, 1, z, px, 6, z, 5); }
      for (const cx of [214, 262]) { for (const [px, pz] of [[cx, 440], [cx + 9, 440], [cx, 449], [cx + 9, 449]]) box(px, G, pz, px, G + 30, pz, 10); for (let y = G + 6; y <= G + 30; y += 6) { box(cx, y, 440, cx + 9, y, 440, 10); box(cx, y, 449, cx + 9, y, 449, 10); box(cx, y, 440, cx, y, 449, 10); box(cx + 9, y, 440, cx + 9, y, 449, 10); } box(cx + 4, G + 30, 430, cx + 5, G + 31, 486, 10); box(cx + 3, G + 26, 440, cx + 6, G + 29, 446, 9); }
      for (const [sx, sz] of [[190, 462], [252, 476]]) { const L = 62, B = 14, Hh = 9;
        for (let a = 0; a < L; a++) { const tp = a > L - 14 ? Math.floor((a - (L - 14)) / 2.4) : a < 4 ? 2 - (a >> 1) : 0, za = sz + tp, zb = sz + B - 1 - tp; if (zb < za) continue;
          for (let z = za; z <= zb; z++) { HM[sx + a + z * NX] = Math.min(HM[sx + a + z * NX], 2); for (let y = 2; y < 8; y++) if (W[I(sx + a, y, z)] && TER[W[I(sx + a, y, z)]]) W[I(sx + a, y, z)] = 0; setB(sx + a, 1, z, 2); setB(sx + a, 2, z, 10); setB(sx + a, 2 + Hh, z, 5); }
          for (let y = 3; y < 2 + Hh; y++) { setB(sx + a, y, za, y < 6 ? 10 : 15); setB(sx + a, y, zb, y < 6 ? 10 : 15); if (a === 0 || a === L - 1 || a % 15 === 0) for (let z = za; z <= zb; z++) setB(sx + a, y, z, a % 15 === 0 && a && a < L - 1 ? 9 : 15); } }
        box(sx + 3, 12, sz + 2, sx + 12, 12, sz + B - 3, 12); for (let y = 12; y < 22; y++) for (let a = 3; a <= 12; a++) for (const z of [sz + 2, sz + B - 3]) setB(sx + a, y, z, y % 5 === 3 && a % 3 ? 8 : 12);
        for (let y = 12; y < 22; y++) for (let z = sz + 2; z <= sz + B - 3; z++) { setB(sx + 3, y, z, 12); setB(sx + 12, y, z, y % 5 === 3 && z % 3 ? 8 : 12); } box(sx + 3, 22, sz + 2, sx + 12, 22, sz + B - 3, 9); box(sx + 6, 23, sz + 5, sx + 8, 28, sz + 8, 10);
        for (let n = 0; n < 5; n++) { const cxp = sx + 16 + ri(0, 2) * 13, czp = sz + 2 + ri(0, 1) * 5; if (!getB(cxp, 12, czp) && cxp + 12 < sx + L - 14) for (let s = 0; s < ri(1, 2); s++) crate(cxp, 12 + s * 5, czp, 12, true, [15, 9, 13][ri(0, 2)]); }
        tg('ships', sx, 2, sz, sx + L - 1, 30, sz + B - 1); } }
    // the radio tower on the hill, the dam across the reservoir's outlet
    { const tx = 190, tz = 140, b = HM[tx + tz * NX]; for (let y = 0; y < 60; y++) { const s = Math.round(5 - 4 * y / 60); for (const [ax, az] of [[-s, -s], [s, -s], [-s, s], [s, s]]) setB(tx + ax, b + y, tz + az, 10);
        if (y % 6 === 0) for (let a = -s; a <= s; a++) { setB(tx + a, b + y, tz - s, 10); setB(tx + a, b + y, tz + s, 10); setB(tx - s, b + y, tz + a, 10); setB(tx + s, b + y, tz + a, 10); } }
      box(tx, b + 60, tz, tx, b + 72, tz, 10); box(tx - 2, b + 52, tz - 2, tx + 2, b + 52, tz + 2, 9); for (let y = b - 3; y < b; y++) box(tx - 6, y, tz - 6, tx + 6, y, tz + 6, 7); tg('tower', tx - 6, b, tz - 6, tx + 6, b + 73, tz + 6);
      box(236, 2, 84, 264, 22, 90, 7); for (let x = 238; x <= 262; x += 6) box(x, 2, 83, x + 1, 20, 83, 7); box(236, 23, 84, 264, 23, 84, 10); box(236, 23, 90, 264, 23, 90, 10); tg('dam', 240, 2, 84, 260, 22, 90); LM.res = [250 * BS, 126 * BS, 34 * BS, 14 * BS - .1]; }
    // the bridge to Depot Island and the fuel depot on it
    { box(376, 6, 290, 456, 7, 301, 7); for (let x = 400; x <= 440; x += 10) { box(x, 1, 291, x + 1, 5, 292, 7); box(x, 1, 299, x + 1, 5, 300, 7); } for (const z of [290, 301]) box(388, 8, z, 450, 8, z, 10);
      for (const x of [406, 432]) for (const z of [290, 301]) { box(x, 8, z, x + 1, 30, z, 10); for (let k = 1; k <= 20; k++) { setB(x - k, 30 - k, z, 10); setB(x + 1 + k, 30 - k, z, 10); } } for (const x of [406, 432]) box(x, 29, 290, x + 1, 30, 301, 10);
      tg('bridge', 396, 6, 290, 444, 8, 301);
      for (const [cx, cz] of [[462, 280], [478, 282], [460, 316], [477, 318], [486, 300]]) { if (HM[cx + cz * NX] < G) continue; for (let y = G; y < G + 11; y++) for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) { const d2 = dx * dx + dz * dz; if (d2 <= 36) setB(cx + dx, y, cz + dz, d2 > 25 || y === G + 10 ? 9 : 11); } tg('depot', cx - 6, G, cz - 6, cx + 6, G + 11, cz + 6); }
    }
    // the airstrip's hangar
    building(118, 330, 26, 30, 1, 9, 10, { floor: 9, plain: 1 }); box(118, G, 334, 118, G + 7, 355, 0);
    // two forts for the base battle, each with a steel vault around a fuel core
    // the small things that make it a town: street lamps, parked cars, fences, benches, bins, barrels and pallets
    { const P = mulberry(seed + 101), pi = (a, b) => a + Math.floor(P() * (b - a + 1)), free = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (HM[x + z * NX] !== G || getB(x, G, z) || getB(x, G + 1, z)) return false; return true; };
      const car = (x, z, alongX, c) => { const L = 9, Wd = 4, x1 = x + (alongX ? L : Wd) - 1, z1 = z + (alongX ? Wd : L) - 1; if (!free(x, z, x1, z1)) return; const at = (a, b, y, m) => alongX ? setB(x + a, y, z + b, m) : setB(x + b, y, z + a, m);
        for (const a of [1, 2, 6, 7]) for (const b of [0, 3]) at(a, b, G, 17); for (let a = 0; a < L; a++) for (let b = 0; b < Wd; b++) { at(a, b, G + 1, a === 0 && (b === 0 || b === 3) ? 22 : a === L - 1 && (b === 0 || b === 3) ? 18 : c); if (a >= 2 && a <= 6) { at(a, b, G + 2, (a === 2 || a === 6 || b === 0 || b === 3) ? 8 : 0); at(a, b, G + 3, c); } } };
      const lamp = (x, z, dx, dz) => { if (!free(x, z, x, z)) return; box(x, G, z, x, G + 8, z, 17); setB(x + dx, G + 8, z + dz, 17); setB(x + dx * 2, G + 8, z + dz * 2, 17); setB(x + dx * 2, G + 7, z + dz * 2, 22); };
      for (let k = 0; k < 5; k++) { const rx = 176 + 40 * k; for (let z = 226; z < 384; z += 40) { lamp(rx - 1, z, 1, 0); lamp(rx + 8, z + 20, -1, 0); } for (let n = 0; n < 3; n++) { const z = 224 + pi(0, 3) * 40 + pi(0, 12); car(rx + (n % 2 ? 4 : 0), z, false, [18, 19, 20, 21, 15, 20][pi(0, 5)]); } }
      for (let k = 0; k < 5; k++) { const rz = 212 + 40 * k; for (let n = 0; n < 2; n++) { const x = 188 + pi(0, 3) * 40 + pi(0, 12); car(x, rz + (n % 2 ? 4 : 0), true, [18, 19, 20, 21, 15, 20][pi(0, 5)]); } }
      for (let lz = 0; lz < 4; lz++) for (let lx = 0; lx < 4; lx++) { const x0 = 186 + 40 * lx, z0 = 222 + 40 * lz; if (getB(x0 + 6, G, z0 + 6) || getB(x0 + 12, G + 3, z0 + 12)) { const bx = x0 + pi(24, 27), bz = z0 + pi(2, 20); if (free(bx, bz, bx + 2, bz + 4)) { box(bx, G, bz, bx + 2, G + 2, bz + 4, 21); box(bx, G + 3, bz, bx + 2, G + 3, bz + 4, 17); } }
        else { for (let n = 0; n < 2; n++) { const bx = x0 + pi(4, 22), bz = z0 + pi(4, 24); if (free(bx, bz, bx + 3, bz + 1)) { box(bx, G, bz, bx + 3, G, bz, 24); box(bx, G, bz + 1, bx + 3, G + 1, bz + 1, 24); } } lamp(x0 + 14, z0 + 14, 1, 0); }
        if (getB(x0 + 1, G + 6, z0 + 2) === 13 || getB(x0 + 2, G + 12, z0 + 3) === 6 || getB(x0 + 2, G + 7, z0 + 3) === 6) for (let a = 0; a < 30; a++) for (const [fx, fz] of [[x0 + a, z0], [x0 + a, z0 + 29], [x0, z0 + a], [x0 + 29, z0 + a]]) if (a % 10 < 8 && free(fx, fz, fx, fz)) { setB(fx, G, fz, 24); if (a % 3 === 0) setB(fx, G + 1, fz, 24); } }
      for (let n = 0; n < 26; n++) { const x = pi(186, 322), z = pi(398, 446); if (!free(x, z, x + 2, z + 2)) continue; const k = pi(0, 3); if (k === 0) { box(x, G, z, x, G + 1, z, 18); box(x + 1, G, z + 1, x + 1, G + 1, z + 1, 18); setB(x, G, z + 1, 23); } else if (k === 1) { box(x, G, z, x + 2, G, z + 2, 5); box(x, G + 1, z, x + 2, G + 1 + pi(0, 1), z + 2, pi(0, 1) ? 24 : 5); } else if (k === 2) box(x, G, z, x + 1, G + 1, z + 1, 23); else { box(x, G, z, x + 1, G + 2, z + 1, 19); setB(x, G + 3, z, 17); } }
      for (let z = 190; z < 380; z += 24) for (const x of [98, 115]) if (free(x, z, x, z)) { box(x, G, z, x, G + 1, z, 20); setB(x, G + 2, z, z % 48 === 0 ? 18 : 22); } }
    LM.fort = {}; for (const [id, x0, z0] of [['A', 135, 150], ['B', 340, 180]]) { box(x0 - 2, G, z0 - 2, x0 + 23, G + 16, z0 + 23, 0); building(x0, z0, 22, 22, 2, 7, 5, { floor: 7 }); box(x0 + 8, G, z0 + 8, x0 + 13, G + 5, z0 + 13, 10); box(x0 + 9, G + 1, z0 + 9, x0 + 12, G + 4, z0 + 12, 11); box(x0 + 9, G + 14, z0 + 9, x0 + 9, G + 22, z0 + 9, 10); box(x0 + 10, G + 19, z0 + 9, x0 + 14, G + 21, z0 + 9, id === 'A' ? 15 : 13); tg('fort' + id, x0 + 8, G, z0 + 8, x0 + 13, G + 5, z0 + 13); LM.fort[id] = [(x0 + 11) * BS, G * BS, (z0 + 27) * BS, 0]; }
    LM.pads.push({ k: 'tank', x: 132, z: 206, yaw: Math.PI }, { k: 'tank', x: 124, z: 206, yaw: Math.PI }, { k: 'heli', x: 159, z: 206, yaw: 0 }, { k: 'heli', x: 235, z: 150, yaw: 0 },
      { k: 'jet', x: 53.5, z: 185, yaw: 0 }, { k: 'jet', x: 53.5, z: 96, yaw: Math.PI }, { k: 'boat', x: 100, z: 240, yaw: Math.PI }, { k: 'boat', x: 170, z: 233, yaw: Math.PI });
    LM.pads.push({ k: 'tank', x: 66, z: 92, yaw: 0 }, { k: 'tank', x: 184, z: 107, yaw: 0 });
    for (const p of LM.pads) p.y = p.k === 'boat' ? SEA : topAt(p.x, p.z, 40);
    LM.tall = tallest; LM.spawn[1] = topAt(LM.spawn[0], LM.spawn[2], 40);
    // count each target's blocks, so missions know how much is left
    LM.cnt = {}; for (const id in LM.tg) LM.cnt[id] = countTarget(id);
  }
  function countTarget(id) { let n = 0; for (const b of LM.tg[id]) for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) { const base = NX * (z + NZ * y); for (let x = b[0]; x <= b[3]; x++) { const m = W[base + x]; if (m && !TER[m]) n++; } } return n; }
