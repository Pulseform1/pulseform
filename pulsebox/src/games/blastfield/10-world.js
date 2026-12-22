  /* ---------- the block world. 0.5 m blocks in one flat array; nothing in here draws ---------- */
  const BS = .5, NX = 1152, NY = 96, NZ = 1152, CS = 32, CXN = NX / CS, CYN = NY / CS, CZN = NZ / CS, NXZ = NX * NZ, SEAL = 4, SEA = SEAL * BS - .12;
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
    { n: 'glass', soft: 2.4, hp: 1, col: '#bfe6f2', val: 2, weak: 1, glass: 1 },
    { n: 'metal', soft: .75, hp: 10, col: '#9fb0bd', val: 3 },
    { n: 'steel', soft: .5, hp: 30, col: '#56606e', val: 6 },
    { n: 'fuel', soft: 1.6, hp: 2, col: '#d9482b', val: 4, fuel: 1 },
    { n: 'plaster', soft: 1.05, hp: 5, col: '#efe3c8', val: 2, weak: 1 },
    { n: 'tile', soft: 1.1, hp: 4, col: '#c8683e', val: 2, weak: 1 },
    { n: 'leaves', soft: 1.6, hp: 1, col: '#4f9a3a', val: 0, weak: 1 },
    { n: 'paint', soft: .75, hp: 10, col: '#3f7fc4', val: 3 },
    { n: 'dirt', soft: .6, hp: 8, ter: 1, col: '#7a6044' },
    { n: 'rubber', soft: 1, hp: 6, col: '#26282b', val: 1, weak: 1 }, { n: 'red', soft: .9, hp: 6, col: '#a33a2c', val: 2, weak: 1 }, { n: 'yellow', soft: .9, hp: 6, col: '#c9a23a', val: 2, weak: 1 }, { n: 'white', soft: .9, hp: 6, col: '#d8d6cf', val: 2, weak: 1 },
    { n: 'green', soft: .9, hp: 6, col: '#4d6b4a', val: 2, weak: 1 }, { n: 'lamp', soft: 1.4, hp: 1, col: '#ffe9a8', val: 2, weak: 1 },
    { n: 'rust', soft: .75, hp: 10, col: '#7a4f35', val: 3 }, { n: 'darkwood', soft: 1.2, hp: 3, col: '#5d4630', val: 1, weak: 1 },
    { n: 'snow', soft: .7, hp: 6, ter: 1, col: '#e6ecf0' }, { n: 'ice', soft: 1.3, hp: 3, col: '#b9dde8', val: 2, weak: 1, glass: 1 }, { n: 'sandstone', soft: .55, hp: 12, ter: 1, col: '#c48a52' }, { n: 'pine', soft: 1.6, hp: 1, col: '#2e5238', val: 0, weak: 1 },
    { n: 'redwood', soft: 1.25, hp: 3, col: '#93402f', val: 1, weak: 1 }, { n: 'log', soft: 1.1, hp: 4, col: '#6b4a2e', val: 1, weak: 1 }, { n: 'snowpack', soft: 1.4, hp: 2, col: '#e9eef2', val: 0, weak: 1 },
    { n: 'scorched', soft: .6, hp: 8, ter: 1, col: '#3d342c' }, { n: 'runway paint', soft: 0, hp: 1e9, ter: 1, col: '#ecebe4' }];
  const MARK = MAT.length - 1;   // the runway's white paint (as hard as the rock under it)
  const TER = MAT.map(m => !!(m && m.ter));
  let W = null, HM = null, LM = null, worldSeed = 0, worldEdits = 0, worldMap = 'rust';
  const MAPS = { rust: { n: 'Rustbay', d: 'A harbour town on an island' }, frost: { n: 'Frostpine', d: 'A snowy lumber valley and a frozen lake' }, sun: { n: 'Sunstone Quarry', d: 'A desert mine, a canyon and a frontier town' }, forts: { n: 'Twin Forts', d: 'Two forts across a river: the Base Battle map' }, air: { n: 'Airstrip Island', d: 'A long runway, and an oil rig far out at sea: made for dogfights' } };
  const dmg = new Map(), dirty = new Set();
  const I = (x, y, z) => x + NX * (z + NZ * y);
  const getB = (x, y, z) => (x < 0 || y < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) ? 0 : W[x + NX * (z + NZ * y)];
  /* ----- small blocks: a block that is only partly broken is cut into 3 x 3 x 3 small blocks (17 cm). SUB holds, for each
     such block, a mask of which of its 27 small blocks are left (bit sx + 3 sz + 9 sy); whole blocks are not in it, so the
     untouched world costs nothing extra. SUBC lists them per chunk for drawing ----- */
  const SUB = new Map(), SUBC = new Map(), FULL = 134217727, S3 = BS / 3;
  const pc27 = m => { m = m - ((m >> 1) & 0x55555555); m = (m & 0x33333333) + ((m >> 2) & 0x33333333); return (((m + (m >> 4)) & 0xF0F0F0F) * 0x1010101) >>> 24; };
  const ckOf = (x, y, z) => (x >> 5) + CXN * ((z >> 5) + CZN * (y >> 5));
  const subIx = (x, y, z, wx, wy, wz) => { const a = Math.min(2, Math.max(0, Math.floor((wx / BS - x) * 3))), b = Math.min(2, Math.max(0, Math.floor((wy / BS - y) * 3))), c = Math.min(2, Math.max(0, Math.floor((wz / BS - z) * 3))); return a + 3 * c + 9 * b; };
  function subSet(i, x, y, z, mask) { if (!SUB.has(i)) { const k = ckOf(x, y, z); let s = SUBC.get(k); if (!s) SUBC.set(k, s = new Set()); s.add(i); } SUB.set(i, mask); }
  function subDel(i, x, y, z) { if (SUB.delete(i)) { const k = ckOf(x, y, z), s = SUBC.get(k); if (s) { s.delete(i); if (!s.size) SUBC.delete(k); } } }
  // the small blocks of one block in order of distance from each one, for bullets chipping outward from where they hit
  const SORD = []; for (let k0 = 0; k0 < 27; k0++) { const d = k => { const a = k % 3 - k0 % 3, b = ((k / 3) | 0) % 3 - ((k0 / 3) | 0) % 3, c = ((k / 9) | 0) - ((k0 / 9) | 0); return a * a + b * b + c * c; }; SORD.push(Array.from({ length: 27 }, (_, k) => k).sort((a, b) => d(a) - d(b) || a - b)); }
  // is there a block at this point (metres)? Under the world counts as solid
  const solidAt = (wx, wy, wz) => { if (wy < 0) return true; const x = Math.floor(wx / BS), y = Math.floor(wy / BS), z = Math.floor(wz / BS); if (x < 0 || z < 0 || x >= NX || y >= NY || z >= NZ) return false; const i = x + NX * (z + NZ * y); if (W[i] === 0) return false; if (!SUB.size) return true;
    const sm = SUB.get(i); return sm === undefined || ((sm >> subIx(x, y, z, wx, wy, wz)) & 1) === 1; };
  // the top of the highest block at or under a height (metres), for standing things on the ground
  function topAt(wx, wz, fromY) { const x = Math.floor(wx / BS), z = Math.floor(wz / BS); if (x < 0 || z < 0 || x >= NX || z >= NZ) return 0; let y = Math.min(NY - 1, Math.floor(fromY / BS));
    for (; y >= 0; y--) { const i = x + NX * (z + NZ * y); if (!W[i]) continue; const sm = SUB.size ? SUB.get(i) : undefined; if (sm === undefined) return (y + 1) * BS;
      const k0 = subIx(x, y, z, wx, 0, wz) % 9; for (let sy = 2; sy >= 0; sy--) if ((sm >> (k0 + 9 * sy)) & 1) return (y + (sy + 1) / 3) * BS; }
    return 0; }
  // the ground can be dug about 2 m (4 blocks) under where it was; deeper is bedrock
  const GDEEP = 4, digOk = (x, y, z) => y >= GD[x + z * NX];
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
    if (MAT[m].fuel && out.fuel.length < 90) out.fuel.push(x, y, z); if (dmg.size) dmg.delete(i); if (SUB.size) subDel(i, x, y, z); markDirty(x, y, z);
  }
  // take small blocks out of one block; a block with three or fewer small blocks left crumbles away entirely
  function subApply(i, x, y, z, mask, nm, out) {
    if (pc27(nm) <= 3) { rmCell(i, x, y, z, out); return; }
    const gone = pc27(mask) - pc27(nm), m = W[i]; out.chip += gone; out.cval += (MAT[m].val | 0) * gone / 27; if (out.chips.length < 1200) out.chips.push(i, m, gone); subSet(i, x, y, z, nm); markDirty(x, y, z);
  }
  // a blast's edge passes through this block: only the small blocks inside the blast go
  function carveSub(i, x, y, z, cx, cy, cz, rr, out, vs) {
    const mask = SUB.size && SUB.has(i) ? SUB.get(i) : FULL, r2 = rr * rr; let nm = mask; vs = vs || 1;
    for (let k = 0; k < 27; k++) { if (!((nm >> k) & 1)) continue; const ex = x + (k % 3 + .5) / 3 - cx, ez = z + (((k / 3) | 0) % 3 + .5) / 3 - cz; let ey = y + (((k / 9) | 0) + .5) / 3 - cy; if (ey < 0) ey *= vs; if (ex * ex + ey * ey + ez * ez <= r2) nm &= ~(1 << k); }
    // a nick of only a few small blocks off a whole block is not worth the extra faces: the block stays whole
    if (nm !== mask && !(mask === FULL && pc27(nm) >= 24)) subApply(i, x, y, z, mask, nm, out);
  }
  /* ----- crashing through: what it takes to smash one block with a vehicle. Weak things go cheaply, concrete and metal
     cost a lot, steel, rock and the ground never give ----- */
  const RAMC = MAT.map(m => !m ? 1e9 : m.ter ? -1 : m.n === 'steel' || m.soft <= 0 ? 1e9 : m.hp * (m.weak ? .6 : 1.2)), RAMQ = [];
  // what a tank pays: it is heavy enough to tear metal for less, and to force its way through steel
  const RAMH = MAT.map(m => !m ? 1e9 : m.ter ? -1 : m.soft <= 0 ? 1e9 : m.n === 'steel' ? m.hp * .9 : m.hp * (m.weak ? .65 : .7));
  // a box in front of a vehicle (metres): from (x, z) forward along (dx, dz) for len, hw to each side, from height y to y1.
  // Blocks go nearest first while the energy E lasts. With out null nothing changes (a dry run: what would it cost?).
  // Returns the energy spent, how many blocks, and how far in something stopped it (-1: nothing did)
  // slope: how much the bottom of the box rises per metre forward, so a ramp or stairs a vehicle can climb are not a wall
  function ramBox(x, y, z, dx, dz, hw, y1, len, E, out, slope, hv) { slope = slope || 0; const RC = hv ? RAMH : RAMC;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const rx = -dz, rz = dx, ex = Math.abs(dx) * len + Math.abs(rx) * hw * 2, ez = Math.abs(dz) * len + Math.abs(rz) * hw * 2;
    const mx = x + dx * len / 2, mz = z + dz * len / 2, x0 = Math.max(0, Math.floor((mx - ex / 2 - .5) / BS)), x1 = Math.min(NX - 1, Math.floor((mx + ex / 2 + .5) / BS)), z0 = Math.max(0, Math.floor((mz - ez / 2 - .5) / BS)), z1 = Math.min(NZ - 1, Math.floor((mz + ez / 2 + .5) / BS)), y0c = Math.max(1, Math.floor(y / BS)), y1c = Math.min(NY - 1, Math.floor(y1 / BS));
    const Q = RAMQ; Q.length = 0;
    for (let cy = y0c; cy <= y1c; cy++) for (let cz = z0; cz <= z1; cz++) { const base = NX * (cz + NZ * cy); for (let cx = x0; cx <= x1; cx++) { const m = W[base + cx]; if (!m) continue; if (RC[m] < 0) continue; const px = (cx + .5) * BS - x, pz = (cz + .5) * BS - z, a = px * dx + pz * dz, sd = px * rx + pz * rz;
      if (a < -.36 || a > len + .36 || Math.abs(sd) > hw + .36) continue; Q.push(a, base + cx, cx, cy, cz); } }
    // nearest first, the same order on every screen
    const ord = []; for (let k = 0; k < Q.length; k += 5) ord.push(k); ord.sort((p, q) => Q[p] - Q[q] || Q[p + 1] - Q[q + 1]);
    let spent = 0, n = 0, block = -1, first = -1;
    for (const k of ord) { const a = Q[k], i = Q[k + 1], cx = Q[k + 2], cy = Q[k + 3], cz = Q[k + 4], m = W[i]; if (!m) continue;
      const mask = SUB.size && SUB.has(i) ? SUB.get(i) : FULL; let nm = mask;
      for (let q = 0; q < 27; q++) { if (!((nm >> q) & 1)) continue; const px = cx * BS + (q % 3 + .5) * S3 - x, py = cy * BS + (((q / 9) | 0) + .5) * S3, pz = cz * BS + (((q / 3) | 0) % 3 + .5) * S3 - z, qa = px * dx + pz * dz, qs = px * rx + pz * rz;
        if (qa >= 0 && qa <= len && Math.abs(qs) <= hw && py >= y + slope * qa && py <= y1) nm &= ~(1 << q); }
      if (nm === mask) continue; const c = RC[m] * (pc27(mask) - pc27(nm)) / 27 * (LM.hard.length && hardAt(cx, cy, cz) ? 6 : 1);
      if (c >= 1e8) { block = Math.max(0, a); break; } if (c > E - spent) { block = Math.max(0, a); break; }
      spent += c; n++; if (first < 0) first = Math.max(0, a); if (out) { if (mask === FULL && nm === 0) rmCell(i, cx, cy, cz, out); else subApply(i, cx, cy, cz, mask, nm, out); } }
    return { spent, n, block, first };
  }
  // the ground gives way in a shallow bowl (half as deep as it is wide), and what is left around it is scorched and strewn with dirt
  const CRV = 2.1, BURNT = MAT.findIndex(m => m && m.n === 'scorched'), DIRT = MAT.findIndex(m => m && m.n === 'dirt'), CRUST = MAT.map(m => !!(m && m.ter && m.soft > 0));
  // reinforced zones (the Base Battle cores): every block there takes several blasts, bullets and rams do a sixth of the work
  const HARDHP = 10, hardAt = (x, y, z) => { const H = LM && LM.hard; if (!H || !H.length) return false; for (const b of H) if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return true; return false; };
  function blast(cx, cy, cz, r, weak, out) {
    const R = r * 1.6, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(NX - 1, Math.ceil(cx + R)), y0 = Math.max(1, Math.floor(cy - R)), y1 = Math.min(NY - 1, Math.ceil(cy + R)), z0 = Math.max(0, Math.floor(cz - R)), z1 = Math.min(NZ - 1, Math.ceil(cz + R));
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const dy = y + .5 - cy, dz = z + .5 - cz, base = x0 + NX * (z + NZ * y);
      for (let x = x0; x <= x1; x++) { const m = W[base + x - x0]; if (!m) continue; const M = MAT[m]; if (weak && !M.weak) continue; const rr = r * M.soft; if (rr <= 0) continue; const vs = M.ter && dy < 0 ? CRV : 1, ey = dy * vs, dx = x + .5 - cx, d2 = dx * dx + ey * ey + dz * dz;
        if (M.ter && !digOk(x, y, z)) continue;
        if (d2 >= (rr + .87) * (rr + .87)) continue; const d = Math.sqrt(d2);
        // reinforced: a block takes several hits before it goes, each adding damage by how close the blast was
        if (LM.hard.length && hardAt(x, y, z)) { const i = base + x - x0, c = (dmg.get(i) || 0) + (1 - d / (rr + .87)) * 1.5; if (c >= HARDHP) { dmg.delete(i); rmCell(i, x, y, z, out); } else { dmg.set(i, c); out.hit = 1; } continue; }
        if (d + .87 <= rr) rmCell(base + x - x0, x, y, z, out); else carveSub(base + x - x0, x, y, z, cx, cy, cz, rr, out, vs); } }
    if (weak || BURNT < 0) return;
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const dy = y + .5 - cy, dz = z + .5 - cz, base = x0 + NX * (z + NZ * y);
      for (let x = x0; x <= x1; x++) { const i = base + x - x0, m = W[i]; if (!CRUST[m] || m === BURNT) continue; const up = W[i + NX * NZ]; if (up && !(SUB.size && SUB.has(i + NX * NZ))) continue;
        const rr = r * MAT[m].soft, ey = dy < 0 ? dy * CRV : dy, dx = x + .5 - cx, d2 = dx * dx + ey * ey + dz * dz; if (d2 >= (rr + 2.4) * (rr + 2.4)) continue;
        const nm2 = d2 < (rr + 1.1) * (rr + 1.1) ? BURNT : m === DIRT ? 0 : DIRT; if (nm2) { W[i] = nm2; markDirty(x, y, z); } } }
  }
  function applyEdit(e) {
    const out = { n: 0, val: 0, rem: [], fuel: [], isl: [], cells: [], hit: 0, fall: 0, chip: 0, cval: 0, chips: [] }; worldEdits++;
    if (e[0] === 's') blast(e[1] / BS, e[2] / BS, e[3] / BS, e[4] / BS, e[5] === 1 || e[5] === 3, out);
    else if (e[0] === 'v') ramBox(e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9], out, e[10] || 0, e[11] === 1 ? 1 : 0);
    else if (e[0] === 'c') { const ax = e[1] / BS, ay = e[2] / BS, az = e[3] / BS, bx = e[4] / BS, by = e[5] / BS, bz = e[6] / BS, r = e[7] / BS, len = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.ceil(len / Math.max(.6, r * .7)));
      for (let k = 0; k <= n; k++) { const t = k / n; blast(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t, r, 0, out); } }
    // a bullet chips small blocks off outward from where it hit, more the softer the block; ground is three times as tough
    else if (e[0] === 'b') { const x = e[1], y = e[2], z = e[3]; if (x >= 0 && y > 0 && z >= 0 && x < NX && y < NY && z < NZ) { const i = I(x, y, z), m = W[i];
      if (m && MAT[m].soft > 0 && (!MAT[m].ter || digOk(x, y, z))) { const c = (dmg.get(i) || 0) + e[4] * 9 / (MAT[m].hp * (MAT[m].ter ? 3 : 1) * (hardAt(x, y, z) ? 6 : 1)), n = Math.floor(c), mask = SUB.size && SUB.has(i) ? SUB.get(i) : FULL;
        if (n >= pc27(mask) - 3) rmCell(i, x, y, z, out); else { dmg.set(i, c - n); out.hit = 1; if (n > 0) { const ord = SORD[e[5] >= 0 && e[5] < 27 ? e[5] | 0 : 13]; let nm = mask, left = n; for (let q = 0; q < 27 && left > 0; q++) if ((nm >> ord[q]) & 1) { nm &= ~(1 << ord[q]); left--; } subApply(i, x, y, z, mask, nm, out); } } } } }
    // ['p', id, cells, mats]: a fallen piece settling as rubble, written back into the world (only into empty space)
    else if (e[0] === 'p') { const C = e[2], M = e[3]; for (let k = 0; k < C.length; k++) { const i = C[k]; if (W[i] || !(M[k] > 0 && M[k] < 64) || TER[M[k]]) continue; W[i] = M[k]; const y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0; markDirty(r - z * NX, y, z); } }
    if (out.cells.length) { collapse(out); if ((e[0] === 's' && e[4] >= 1.2) || e[0] === 'c') necks(out); }
    out.n += Math.floor(out.chip / 27); out.val += Math.floor(out.cval);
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
          if (y === 0 || comp.length > LIMIT || (LM.hard.length && hardAt(x, y, z))) { held = true; break; }
          for (let q = 0; q < 6; q++) {
            if ((q === 1 && x === NX - 1) || (q === 2 && x === 0) || (q === 3 && z === NZ - 1) || (q === 4 && z === 0) || (q === 0 && y === NY - 1)) continue;
            const j = i + NB[q], m = W[j]; if (!m || m & 64) continue; if (m & 128 || TER[m]) { held = true; break; }
            W[j] = m | 192; comp.push(j); stack.push(j); }
          if (held) break; }
        if (held) { for (let q = 0; q < comp.length; q++) { W[comp[q]] &= 191; seen.push(comp[q]); } }
        else { const mats = new Uint8Array(comp.length); for (let q = 0; q < comp.length; q++) { const i = comp[q], m = W[i] & 63, y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX; mats[q] = m; W[i] = 0; out.val += MAT[m].val | 0; if (MAT[m].fuel && out.fuel.length < 90) out.fuel.push(x, y, z); if (dmg.size) dmg.delete(i); if (SUB.size) subDel(i, x, y, z); markDirty(x, y, z); }
          out.n += comp.length; out.fall += comp.length; out.isl.push({ cells: Int32Array.from(comp), mats }); } } }
    for (let q = 0; q < seen.length; q++) W[seen[q]] &= 63;
  }
  /* ----- weak points: Teardown only drops what is cut loose completely, so a whole house can stand on one block. Here,
     from the hole, the structure is taken level by level from the top down: everything joined above a level, and the blocks
     it stands on just below. When those supports are far fewer than the levels above had (a narrowing: a shot-out ground
     floor, a thin column under a deck) and weaker than the weight they carry, they give way and all of it comes down ----- */
  const NKW = MAT.map(m => !m ? 0 : m.n === 'leaves' ? .2 : m.glass || m.n === 'wood' ? .6 : 1), NKS = MAT.map(m => !m ? 0 : Math.min(30, m.hp)), NKK = 16;
  function dropCells(comp, out) { const mats = new Uint8Array(comp.length);
    for (let q = 0; q < comp.length; q++) { const i = comp[q], m = W[i] & 63, y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX; mats[q] = m; W[i] = 0; out.val += MAT[m].val | 0; if (MAT[m].fuel && out.fuel.length < 90) out.fuel.push(x, y, z); if (dmg.size) dmg.delete(i); if (SUB.size) subDel(i, x, y, z); markDirty(x, y, z); }
    out.n += comp.length; out.fall += comp.length; out.isl.push({ cells: Int32Array.from(comp), mats }); }
  // (the search keeps its lists in reused typed arrays: a big building can mean tens of thousands of blocks, and growing
  // plain arrays that size made a blast hitch. Same order, same result as before.)
  let NR = new Int32Array(1 << 16), NS = new Int32Array(1 << 16), NL = new Int32Array(1 << 14), NL2 = new Int32Array(1 << 14), NM = new Int32Array(1 << 16);
  const grow = (a, n) => { if (n < a.length) return a; const b = new Int32Array(Math.max(n + 1, a.length * 2)); b.set(a); return b; };
  function necks(out) {
    const cells = out.cells, n0 = Math.min(cells.length, 400); let budget = 16000, nm = 0;
    for (let c = 0; c < n0 && budget > 0; c++) { const ci = cells[c];
      for (let k = 0; k < 6 && budget > 0; k++) { const s = ci + NB[k]; if (s < 0 || s >= W.length) continue; const v0 = W[s]; if (!v0 || v0 & 64 || TER[v0]) continue;
        let L = (s / NXZ) | 0; if (L <= 1) continue; W[s] = v0 | 64; NM = grow(NM, nm); NM[nm++] = s;
        let nr = 0, ns = 0, nl = 0; NR[nr++] = s; NS[ns++] = s; NL[nl++] = s;
        let mass = 0, grounded = false, maxS = 0, rPrev = 0;
        while (!grounded) {
          // everything joined to it at this level or above
          while (ns && !grounded) { const i = NS[--ns]; mass += NKW[W[i] & 63]; const y = (i / NXZ) | 0, r = i - y * NXZ, z = (r / NX) | 0, x = r - z * NX;
            for (let q = 0; q < 6; q++) { if ((q === 1 && x === NX - 1) || (q === 2 && x === 0) || (q === 3 && z === NZ - 1) || (q === 4 && z === 0) || (q === 0 && y === NY - 1)) continue;
              const j = i + NB[q], m = W[j]; if (!m || m & 64) continue; if (TER[m]) { grounded = true; break; } const yj = (j / NXZ) | 0; if (yj < L) continue;
              W[j] = m | 64; NM = grow(NM, nm); NM[nm++] = j; NR = grow(NR, nr); NR[nr++] = j; NS = grow(NS, ns); NS[ns++] = j; if (yj === L) { NL = grow(NL, nl); NL[nl++] = j; } } }
          if (grounded || nr > 30000) break;
          // what it stands on, one level down
          let sn = 0, str = 0; for (let t = 0; t < nl; t++) { const j = NL[t] - NXZ, m = W[j]; if (!m || m & 64) continue; if (TER[m] || L - 1 <= 1) { grounded = true; break; } NL2 = grow(NL2, sn); NL2[sn++] = j; str += NKS[m]; }
          if (grounded || !sn) break; budget -= nr - rPrev; rPrev = nr;
          let hard = false; if (LM.hard.length) for (let t = 0; t < sn && !hard; t++) { const j = NL2[t], y = (j / NXZ) | 0, r = j - y * NXZ, z = (r / NX) | 0; hard = !!hardAt(r - z * NX, y, z); }
          if (sn * 3 <= Math.max(maxS, nl) && mass > str * NKK && !hard) {
            for (let t = 0; t < sn; t++) { const j = NL2[t], y = (j / NXZ) | 0, r = j - y * NXZ, z = (r / NX) | 0; rmCell(j, r - z * NX, y, z, out); }
            const R = NR.slice(0, nr); for (let t = 0; t < nr; t++) W[R[t]] &= 63; dropCells(R, out); break; }
          maxS = Math.max(maxS, sn); L--; nl = 0; for (let t = 0; t < sn; t++) { const j = NL2[t]; W[j] |= 64; NM = grow(NM, nm); NM[nm++] = j; NR = grow(NR, nr); NR[nr++] = j; NS = grow(NS, ns); NS[ns++] = j; NL = grow(NL, nl); NL[nl++] = j; }
          if (budget <= 0) break; } } }
    for (let t = 0; t < nm; t++) { const i = NM[t]; if (W[i]) W[i] &= 63; }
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
  function worldHash() { let h = 2166136261; for (let i = 0; i < W.length; i++) { const v = W[i]; if (v) h = Math.imul(h ^ (v + i), 16777619); } let s = 0; for (const [i, m] of SUB) s = (s + Math.imul(m ^ i, 2654435761) + (i >>> 3)) >>> 0; return (h ^ s) >>> 0; }
  // a straight line through the blocks (metres): the first block it meets, where, and the face it came in through
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let x = Math.floor(ox / BS), y = Math.floor(oy / BS), z = Math.floor(oz / BS); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(BS / dx) : 1e9, tdy = dy ? Math.abs(BS / dy) : 1e9, tdz = dz ? Math.abs(BS / dz) : 1e9;
    let tx = dx ? ((dx > 0 ? (x + 1) * BS - ox : ox - x * BS) / Math.abs(dx)) : 1e9, ty = dy ? ((dy > 0 ? (y + 1) * BS - oy : oy - y * BS) / Math.abs(dy)) : 1e9, tz = dz ? ((dz > 0 ? (z + 1) * BS - oz : oz - z * BS) / Math.abs(dz)) : 1e9, t = 0, ax = 1;
    for (let n = 0; n < 900 && t <= max; n++) {
      if (y < 0) return { t, x, y, z, m: 1, nx: 0, ny: 1, nz: 0, px: ox + dx * t, py: oy + dy * t, pz: oz + dz * t };
      if (x >= 0 && z >= 0 && x < NX && y < NY && z < NZ) { const ci = x + NX * (z + NZ * y), m = W[ci]; if (m) { const sm = SUB.size ? SUB.get(ci) : undefined;
          if (sm === undefined) { const px = ox + dx * t, py = oy + dy * t, pz = oz + dz * t, nx = ax === 0 ? -sx : 0, ny = ax === 1 ? -sy : 0, nz = ax === 2 ? -sz : 0; return { t, x, y, z, m, nx, ny, nz, px, py, pz, sub: subIx(x, y, z, px - nx * .01, py - ny * .01, pz - nz * .01) }; }
          const hs = subRay(x, y, z, m, sm, ox, oy, oz, dx, dy, dz, t, ax, t > max ? t : max); if (hs) return hs; } }
      if (tx < ty && tx < tz) { t = tx; tx += tdx; x += sx; ax = 0; } else if (ty < tz) { t = ty; ty += tdy; y += sy; ax = 1; } else { t = tz; tz += tdz; z += sz; ax = 2; }
    }
    return null;
  }
  // inside a partly broken block: step through its 3 x 3 x 3 small blocks the same way
  function subRay(cx, cy, cz, m, mask, ox, oy, oz, dx, dy, dz, t0, ax, max) {
    const px = ox + dx * t0, py = oy + dy * t0, pz = oz + dz * t0, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, bx = cx * BS, by = cy * BS, bz = cz * BS;
    let x = Math.min(2, Math.max(0, Math.floor((px - bx) / S3))), y = Math.min(2, Math.max(0, Math.floor((py - by) / S3))), z = Math.min(2, Math.max(0, Math.floor((pz - bz) / S3)));
    const tdx = dx ? Math.abs(S3 / dx) : 1e9, tdy = dy ? Math.abs(S3 / dy) : 1e9, tdz = dz ? Math.abs(S3 / dz) : 1e9;
    let tx = dx ? t0 + (dx > 0 ? bx + (x + 1) * S3 - px : px - (bx + x * S3)) / Math.abs(dx) : 1e9, ty = dy ? t0 + (dy > 0 ? by + (y + 1) * S3 - py : py - (by + y * S3)) / Math.abs(dy) : 1e9, tz = dz ? t0 + (dz > 0 ? bz + (z + 1) * S3 - pz : pz - (bz + z * S3)) / Math.abs(dz) : 1e9, t = t0;
    for (let n = 0; n < 9 && t <= max; n++) { if (x < 0 || y < 0 || z < 0 || x > 2 || y > 2 || z > 2) return null; const k = x + 3 * z + 9 * y;
      if ((mask >> k) & 1) return { t, x: cx, y: cy, z: cz, m, sub: k, nx: ax === 0 ? -sx : 0, ny: ax === 1 ? -sy : 0, nz: ax === 2 ? -sz : 0, px: ox + dx * t, py: oy + dy * t, pz: oz + dz * t };
      if (tx < ty && tx < tz) { t = tx; tx += tdx; x += sx; ax = 0; } else if (ty < tz) { t = ty; ty += tdy; y += sy; ax = 1; } else { t = tz; tz += tdz; z += sz; ax = 2; } }
    return null;
  }
  /* ----- Rustbay: a harbour town on an island, built by code from a seed ----- */
  function hash2(x, z, s) { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ s; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), fx = sm(x - xi), fz = sm(z - zi); return lp(lp(hash2(xi, zi, s), hash2(xi + 1, zi, s), fx), lp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), fx), fz); }
  const setB = (x, y, z, m) => { if (x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ) W[x + NX * (z + NZ * y)] = m; };
  function box(x0, y0, z0, x1, y1, z1, m) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) setB(x, y, z, m); }
  // after the world is made: in each column, how deep the ground can be dug (four blocks under the top of the ground)
  let GD = null;
  /* ----- a runway near every spawn (each fort's on the Base Battle map): the flattest open strip close by, 65 m long and
     6 m wide, levelled and laid in bedrock so nothing can blow it up. With the short take-off it is plenty ----- */
  const LEAF = MAT.findIndex(m => m && m.n === 'leaves');
  function addRunway(wx, wz) { const sx = Math.round(wx / BS), sz = Math.round(wz / BS), LEN = 130, HW = 6; let best = null;
    for (let r = 14; r <= 220 && !(best && best.c < 2 && r > 40); r += 6) for (let a = 0; a < 24; a++) { const an = a / 24 * TAU, cx = Math.round(sx + Math.cos(an) * r), cz = Math.round(sz + Math.sin(an) * r);
      for (const ax of [0, 1]) { const hs = []; let ok = true, bl = 0;
        for (let u = -LEN / 2; u <= LEN / 2 && ok; u += 3) for (let v = -HW; v <= HW && ok; v += 3) { const x = ax ? cx + v : cx + u, z = ax ? cz + u : cz + v; if (x < 4 || z < 4 || x >= NX - 4 || z >= NZ - 4) { ok = false; break; } const h = HM[x + z * NX]; if (h <= SEAL + 2) { ok = false; break; } hs.push(h);
          for (let y = h; y < Math.min(NY, h + 14); y++) { const m = W[x + NX * (z + NZ * y)]; if (m && !TER[m]) { if (m === LEAF) bl += .05; else { ok = false; break; } } } }
        if (!ok) continue; hs.sort((p, q) => p - q); const med = hs[hs.length >> 1]; let c = bl + r * .01; for (const h of hs) c += Math.abs(h - med) * .4; if (!best || c < best.c) best = { c, cx, cz, ax, h: med }; } }
    if (!best) return; const { cx, cz, ax, h } = best;
    for (let u = -LEN / 2 - 2; u <= LEN / 2 + 2; u++) for (let v = -HW - 2; v <= HW + 2; v++) { const x = ax ? cx + v : cx + u, z = ax ? cz + u : cz + v, edge = Math.abs(u) > LEN / 2 || Math.abs(v) > HW;
      const hh = edge ? Math.max(h - 1, Math.min(h, HM[x + z * NX])) : h; for (let y = 1; y < NY; y++) { const i = x + NX * (z + NZ * y), m = W[i]; if (y < hh - 1) { if (!m) W[i] = 16; } else if (y === hh - 1) W[i] = edge ? (TER[m] ? m : 3) : 1; else if (y < hh + 16 && (!m || TER[m] || m === LEAF)) W[i] = 0; } HM[x + z * NX] = hh; }
    (LM.runways || (LM.runways = [])).push([cx * BS, h * BS, cz * BS, ax]); }
  /* Rustbay's airstrip: a long, wide runway on new land built out from the coast nearest the spawn, over open water,
     so it adds to the island instead of taking a part of it. 160 m long and 36 m wide (the airliner's wings fit with
     room to spare), rock all the way down so it cannot be blown up, with painted edges, a dashed centre line and
     threshold bars. A short piece reaches back onto the shore and is levelled so you can drive or taxi onto it */
  function addAirstrip(wx, wz) { const sx = Math.round(wx / BS), sz = Math.round(wz / BS), LEN = 260, HW = 30, SH = 6, IN = 14; let best = null;
    for (let a = 0; a < 32; a++) { const an = a / 32 * TAU, dx = Math.cos(an), dz = Math.sin(an);
      // walk out from the spawn to the first open water in this direction
      let r = 10; for (; r < 420; r += 2) { const x = Math.round(sx + dx * r), z = Math.round(sz + dz * r); if (x < 8 || z < 8 || x >= NX - 8 || z >= NZ - 8) { r = 1e9; break; } if (HM[x + z * NX] <= SEAL) break; } if (r > 400) continue;
      for (const ax of [0, 1]) { const ux = ax ? 0 : Math.sign(dx) || 1, uz = ax ? Math.sign(dz) || 1 : 0; if ((ax ? Math.abs(dz) : Math.abs(dx)) < .5) continue;
        const ox = Math.round(sx + dx * r) - ux * IN, oz = Math.round(sz + dz * r) - uz * IN; let ok = true, land = [], wet = 0, dry = 0, bl = 0;
        // mostly open water past the shore (a little curving coastline under it is fine), and nothing built in the way: no buildings, docks or bridges
        for (let u = 0; u <= LEN && ok; u += 2) for (let v = -HW - SH; v <= HW + SH && ok; v += 3) { const x = ox + ux * u + (ax ? v : 0), z = oz + uz * u + (ax ? 0 : v); if (x < 6 || z < 6 || x >= NX - 6 || z >= NZ - 6) { ok = false; break; }
          const h = HM[x + z * NX]; if (u <= IN) land.push(h); else if (h <= SEAL) wet++; else dry++;
          for (let y = Math.max(1, SEAL - 1); y < Math.min(NY, h + 22); y++) { const m = W[x + NX * (z + NZ * y)]; if (m && !TER[m] && m !== LEAF) { bl++; break; } } }
        if (!ok || bl > 6 || dry > (wet + dry) * .06) continue; land.sort((p, q) => p - q); const h = cl(land[land.length >> 1] || SEAL + 3, SEAL + 3, SEAL + 9), c = r * .2 + bl * 4 + dry * .5;
        if (!best || c < best.c) best = { c, ox, oz, ux, uz, ax, h }; } }
    if (!best) return; const { ox, oz, ux, uz, ax, h } = best;
    for (let u = -4; u <= LEN; u++) for (let v = -HW - SH; v <= HW + SH; v++) { const x = ox + ux * u + (ax ? v : 0), z = oz + uz * u + (ax ? 0 : v), av = Math.abs(v), edgeEnd = u < 0;
      // the paint: edge lines, a dashed centre line, threshold bars at each end
      const paint = av <= HW && (Math.abs(av - (HW - 2)) <= .5 || (av <= 1 && u > 30 && u < LEN - 30 && Math.floor(u / 12) % 2 === 0) || ((u > 6 && u < 22) || (u > LEN - 22 && u < LEN - 6)) && av < HW - 5 && Math.floor((av + 1) / 3) % 2 === 0);
      const hh = edgeEnd ? Math.max(h - 1, Math.min(h, HM[x + z * NX])) : h;
      for (let y = 1; y < NY; y++) { const i = x + NX * (z + NZ * y), m = W[i]; if (y < hh - 1) W[i] = 1; else if (y === hh - 1) W[i] = av > HW ? 1 : paint ? MARK : 1; else if (y < hh + 22 && (!m || TER[m] || m === LEAF)) W[i] = 0; } HM[x + z * NX] = hh; }
    const cxv = ox + ux * LEN / 2, czv = oz + uz * LEN / 2; (LM.runways || (LM.runways = [])).push([cxv * BS, h * BS, czv * BS, ax]); LM.strip = [cxv * BS, h * BS, czv * BS, ax, LEN * BS, (HW * 2) * BS]; }
  // the small runway by the spawn: not on the Airstrip map, and not on Rustbay, whose planes use the airstrip (the town keeps its roads and grass)
  function genWorld(seed, map) { genWorld0(seed, map); if (worldMap === 'rust' && LM.spawn) addAirstrip(LM.spawn[0], LM.spawn[2]); { const sp = worldMap === 'forts' && LM.fort.A ? [LM.fort.A, LM.fort.B] : worldMap === 'air' || (worldMap === 'rust' && LM.strip) ? [] : [LM.spawn]; for (const p of sp) if (p) addRunway(p[0], p[2]); for (const pd of LM.pads) pd.y = topAt(pd.x, pd.z, 60); LM.spawn[1] = topAt(LM.spawn[0], LM.spawn[2], 60); }
    if (!GD) GD = new Uint8Array(NXZ);
    for (let c = 0; c < NXZ; c++) { let y = 0; while (y < NY && TER[W[c + NXZ * y]]) y++; GD[c] = Math.max(1, y - GDEEP); } }
  function genWorld0(seed, map) {
    if (!W) { W = new Uint8Array(NX * NY * NZ); HM = new Uint8Array(NXZ); } else W.fill(0);
    dmg.clear(); dirty.clear(); SUB.clear(); SUBC.clear(); worldSeed = seed; worldEdits = 0;
    const R = mulberry(seed), ri = (a, b) => a + Math.floor(R() * (b - a + 1)), G = 8;
    LM = { pads: [], tg: {}, spawn: [128, G * BS, 196, 0], hard: [] }; worldMap = MAPS[map] ? map : 'rust';
    LM.fort = {}; if (worldMap === 'forts') { genForts(); return; } if (worldMap === 'air') { genAir(); return; }
    if (worldMap !== 'rust') { genAlt(); return; }
    const road = (x, z) => (x >= 176 && x < 344 && z >= 212 && z < 388 && ((x - 176) % 40 < 8 || (z - 212) % 40 < 8)) || (x >= 256 && x < 264 && z >= 380 && z < 436) || (z >= 292 && z < 300 && x >= 112 && x < 396) || (x >= 100 && x < 114 && z >= 180 && z < 384) || (z >= 292 && z < 300 && x >= 444 && x < 480);
    for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
      const wob = (vnoise(x / 38, z / 38, seed) - .5) * .09, e1 = (1 - Math.sqrt(((x - 230) / 170) * ((x - 230) / 170) + ((z - 270) / 190) * ((z - 270) / 190)) + wob) * 170, e2 = (1 - Math.hypot(x - 470, z - 300) / 34 + wob) * 34, isl = (cx, cz, rx, rz) => (1 - Math.sqrt(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2) + wob) * Math.min(rx, rz), dE = Math.max(e1, e2, isl(840, 250, 250, 200), isl(300, 860, 260, 210), isl(860, 850, 230, 220));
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
      // floors are 3.5 m (taller than they were) so buildings sit right next to the vehicles; never over the height limit
      fh = fh <= 5 ? 7 : Math.round(fh * 1.3); { const G0 = o.base || 8; while (fl > 1 && G0 + fl * fh > NY - 14) fl--;
        // a small house gets 2 m wider each way when the ground round it is clear, so it is not dwarfed by the cars
        if (w <= 16 && d <= 14 && !o.core && !o.curtain) { let free = true; for (let y = G0; y < G0 + fl * fh + 2 && free; y++) for (let z = z0 - 5; z <= z0 + d + 4 && free; z++) for (let x = x0 - 5; x <= x0 + w + 4; x++) { if (x >= x0 && x < x0 + w && z >= z0 && z < z0 + d) continue; const m = getB(x, y, z); if (m && !TER[m]) { free = false; break; } }
          if (free) { x0 -= 2; z0 -= 2; w += 4; d += 4; } } }
      const G = o.base || 8, rm = o.roofM || 13, x1 = x0 + w - 1, z1 = z0 + d - 1, top = G + fl * fh;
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
      if (o.roof === 13) for (let k = 0; k * 2 < d + 2; k++) { box(x0 - 1, top + 1 + k, z0 - 1 + k, x1 + 1, top + 1 + k, z0 - 1 + k, rm); box(x0 - 1, top + 1 + k, z1 + 1 - k, x1 + 1, top + 1 + k, z1 + 1 - k, rm); for (let z = z0 + k; z <= z1 - k; z++) { setB(x0, top + 1 + k, z, wall); setB(x1, top + 1 + k, z, wall); } }
      else { for (let a = 0; a < w; a++) { setB(x0 + a, top + 1, z0, wall); setB(x0 + a, top + 1, z1, wall); } for (let a = 0; a < d; a++) { setB(x0, top + 1, z0 + a, wall); setB(x1, top + 1, z0 + a, wall); } }
      if (o.balc) for (let f = 1; f < fl; f++) for (let a = 2; a + 3 < w; a += 5) { const y = G + f * fh; box(x0 + a, y, z1 + 1, x0 + a + 2, y, z1 + 2, 7); box(x0 + a, y + 1, z1 + 2, x0 + a + 2, y + 1, z1 + 2, 17); setB(x0 + a, y + 1, z1 + 1, 17); setB(x0 + a + 2, y + 1, z1 + 1, 17); }
      return top;
    }
    function tree(x, z) { const y = HM[x + z * NX], hgt = ri(5, 8); if (y < G || getB(x, y, z)) return; box(x, y, z, x, y + hgt, z, 5); const r = ri(2, 3); for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy * 1.6 + dz * dz <= r * r + .5 && !(dx === 0 && dz === 0 && dy < 0)) setB(x + dx, y + hgt + dy + 1, z + dz, 14); }
    function crate(x, y, z, len, alongX, m) { const x1 = x + (alongX ? len : 5) - 1, z1 = z + (alongX ? 5 : len) - 1; box(x, y, z, x1, y + 4, z1, m); box(x + 1, y + 1, z + 1, x1 - 1, y + 3, z1 - 1, 0); }
    // downtown: sixteen lots between the roads
    let tallest = 0;
    // a row of shops: glass fronts, striped awnings, a sign board
    function shops(x0, z0, w, d, fl) { building(x0, z0, w, d, fl, ri(0, 1) ? 6 : 12, 5, { floor: 7 }); const z1 = z0 + d - 1, mx = x0 + (w >> 1), ac = [18, 21, 19, 15][ri(0, 3)]; box(x0 + 1, G + 1, z1, x0 + w - 2, G + 3, z1, 8); box(mx - 1, G, z1, mx, G + 2, z1, 0);
      box(x0, G + 4, z1 + 1, x0 + w - 1, G + 4, z1 + 3, ac); for (let a = 0; a < w; a += 2) setB(x0 + a, G + 4, z1 + 3, 20); box(x0 + 2, G + 5, z1 + 1, x0 + w - 3, G + 6, z1 + 1, [20, 19, 21][ri(0, 2)]); }
    // a park: sand paths in a cross, a fountain, trees, benches
    function park(x0, z0) { for (let z = z0; z < z0 + 30; z++) for (let x = x0; x < x0 + 30; x++) { const p = Math.abs(x - x0 - 14.5) < 2 || Math.abs(z - z0 - 14.5) < 2; if (p && HM[x + z * NX] === G) setB(x, G - 1, z, 2); }
      const cx = x0 + 14.5, cz = z0 + 14.5; for (let z = z0 + 8; z < z0 + 22; z++) for (let x = x0 + 8; x < x0 + 22; x++) { const d = Math.hypot(x - cx, z - cz); if (d < 6.5 && d >= 5.3) box(x, G, z, x, G + 1, z, 7); else if (d < 5.3) { setB(x, G - 1, z, 7); setB(x, G, z, 8); } }
      box(x0 + 14, G, z0 + 14, x0 + 15, G + 3, z0 + 15, 7); box(x0 + 13, G + 4, z0 + 13, x0 + 16, G + 4, z0 + 16, 7); setB(x0 + 14, G + 5, z0 + 14, 8); setB(x0 + 15, G + 5, z0 + 15, 8);
      for (const [a, b] of [[4, 4], [24, 5], [5, 24], [24, 24], [3, 14], [25, 13]]) tree(x0 + a, z0 + b); for (const [a, b] of [[10, 12], [18, 12], [10, 18], [18, 18]]) { box(x0 + a, G, z0 + b, x0 + a + 2, G, z0 + b, 24); box(x0 + a, G, z0 + b + 1, x0 + a + 2, G + 1, z0 + b + 1, 24); } }
    // a building site: a half-built frame of slabs and steel columns, scaffolding, a hoarding, and a tower crane with a load on its hook
    function site(x0, z0) { for (let a = 0; a < 30; a++) for (const [fx, fz] of [[x0 + a, z0], [x0 + a, z0 + 29], [x0, z0 + a], [x0 + 29, z0 + a]]) if (a % 12 < 10) box(fx, G, fz, fx, G + 2, fz, a % 6 < 3 ? 19 : 9);
      const bx = x0 + 4, bz = z0 + 4; for (let f = 0; f < 3; f++) { const y = G + f * 5; if (f) box(bx, y, bz, bx + 15, y, bz + 13, 7); for (let a = 0; a <= 15; a += 5) for (let b = 0; b <= 13; b += 13) box(bx + a, y + (f ? 1 : 0), bz + b, bx + a, y + 4, bz + b, 10); }
      box(bx, G, bz, bx + 15, G + 3, bz, 6); box(bx + 1, G + 1, bz, bx + 3, G + 2, bz, 0); box(bx + 15, G + 15, bz, bx + 15, G + 15, bz + 13, 10);
      for (let y = G; y <= G + 14; y++) for (let a = 0; a <= 15; a += 3) { setB(bx + a, y, bz + 15, 10); if ((y - G) % 5 === 4) box(bx, y, bz + 14, bx + 15, y, bz + 15, 5); }
      const cx = x0 + 24, cz = z0 + 6, H = G + 52; for (let y = G; y <= H; y++) { for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) setB(cx + a, y, cz + b, 10); if ((y - G) % 4 === 0) { box(cx, y, cz, cx + 2, y, cz, 10); box(cx, y, cz + 2, cx + 2, y, cz + 2, 10); } }
      box(cx - 1, H + 1, cz - 1, cx + 3, H + 2, cz + 3, 19); box(cx - 26, H + 3, cz + 1, cx + 10, H + 3, cz + 1, 10); box(cx - 26, H + 4, cz, cx + 10, H + 4, cz, 19); box(cx - 26, H + 4, cz + 2, cx + 10, H + 4, cz + 2, 19); box(cx + 6, H, cz, cx + 9, H + 2, cz + 2, 7); box(cx + 1, H + 5, cz + 1, cx + 1, H + 9, cz + 1, 10);
      box(cx - 18, G + 22, cz + 1, cx - 18, H + 2, cz + 1, 10); box(cx - 20, G + 18, cz - 1, cx - 16, G + 21, cz + 3, 7); tg('crane', cx - 26, G, cz - 1, cx + 10, H + 9, cz + 3);
      for (const [a, b] of [[20, 22], [24, 24]]) { box(x0 + a, G, z0 + b, x0 + a + 2, G, z0 + b + 2, 5); box(x0 + a, G + 1, z0 + b, x0 + a + 2, G + 2, z0 + b + 2, 6); } }
    // a church: a nave with a pitched roof and a bell tower with clock faces and a spire
    function church(x0, z0) { building(x0 + 3, z0 + 4, 15, 22, 1, 7, 9, { floor: 5, roof: 13, plain: 1 }); const tx = x0 + 19, tz = z0 + 20, T = G + 30;
      box(tx, G, tz, tx + 5, T, tz + 5, 6); box(tx + 1, G + 1, tz + 1, tx + 4, T - 1, tz + 4, 0); box(tx + 2, G, tz + 5, tx + 3, G + 3, tz + 5, 0); for (const [a, b] of [[2, -1], [2, 6]]) box(tx + a, T - 6, tz + Math.max(0, Math.min(5, b)), tx + a + 1, T - 4, tz + Math.max(0, Math.min(5, b)), 0);
      for (let k = 0; k < 9; k++) { const r = 3 - k * .38; if (r < 0) break; for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) if (Math.abs(a - 2.5) <= r && Math.abs(b - 2.5) <= r) setB(tx + a, T + 1 + k, tz + b, 13); }
      for (const [fx, fz, alongX] of [[tx, tz - 1, true], [tx, tz + 6, true], [tx - 1, tz, false], [tx + 6, tz, false]]) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) setB(alongX ? fx + 2.5 + a + .5 | 0 : fx, T - 9 + b, alongX ? fz : fz + 2.5 + a + .5 | 0, a === 0 && b >= 0 ? 17 : 20); }
    for (let lz = 0; lz < 4; lz++) for (let lx = 0; lx < 4; lx++) { const x0 = 186 + 40 * lx, z0 = 222 + 40 * lz, sp = lx === 0 && lz === 0 ? 'church' : lx === 0 && lz === 3 ? 'park' : lx === 3 && lz === 0 ? 'site' : '', k = (lx === 1 && lz === 1) ? 9 : (lx === 2 && lz === 2) ? 8 : sp ? -1 : [0, 2, 3, 4, 4, 5, 6, 6, 7, 7][ri(0, 9)];
      if (sp === 'church') church(x0, z0); else if (sp === 'park') park(x0, z0); else if (sp === 'site') site(x0, z0); else if (k === 4) { shops(x0 + 1, z0 + 15, 13, 12, 2); shops(x0 + 15, z0 + 15, 14, 12, ri(2, 3)); tree(x0 + 5, z0 + 4); tree(x0 + 22, z0 + 5); } else
      if (k >= 8) { const fl = k === 9 ? 16 : 13, w = 22, top = building(x0 + 4, z0 + 4, w, w, fl, 7, 5, { curtain: 1, core: 1 }); if (k === 9) { tg('skyline', x0 + 4, G, z0 + 4, x0 + 3 + w, top + 2, z0 + 3 + w); tallest = top; box(x0 + 14, top + 1, z0 + 14, x0 + 15, top + 9, z0 + 15, 10); } }
      else if (k >= 5) building(x0 + ri(1, 3), z0 + ri(1, 3), ri(18, 24), ri(16, 22), ri(3, 7), [6, 12, 7][k - 5], 5, { floor: 7, balc: k !== 7 });
      else if (k >= 2) { building(x0 + 1, z0 + 2, 13, 11, ri(1, 2), k === 2 ? 6 : 12, 5, { floor: 5, roof: 13 }); building(x0 + 16, z0 + 14, 12, 12, ri(1, 2), k === 3 ? 6 : 12, 5, { floor: 5, roof: 13 }); tree(x0 + 22, z0 + 5); tree(x0 + 5, z0 + 22); }
      else if (k === 0) for (let n = 0; n < 7; n++) tree(x0 + ri(2, 27), z0 + ri(2, 27)); }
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
    // the works on the west side: a brick factory with a sawtooth roof and a tall chimney, fuel tanks, a filling station, a car park
    { box(116, G, 220, 172, G + 40, 384, 0); const top = building(120, 224, 44, 28, 1, 6, 12, { floor: 7, plain: 1 }); tg('factory', 120, G, 224, 163, top + 7, 251);
      for (let x = 120; x < 164; x++) { const i = (x - 120) % 8; box(x, top + 1, 225, x, top + 1 + Math.floor(i * .8), 250, i === 7 ? 8 : 9); }
      box(166, G, 226, 170, G + 56, 230, 6); box(167, G + 1, 227, 169, G + 56, 229, 0); box(166, G + 49, 226, 170, G + 51, 230, 20); box(166, G + 52, 226, 170, G + 54, 230, 18); box(167, G + 52, 227, 169, G + 56, 229, 0); tg('chimney', 166, G, 226, 170, G + 56, 230); LM.smoke = [168.5 * BS, (G + 57) * BS, 228.5 * BS, 168, G + 55, 228];
      box(163, G + 9, 227, 166, G + 10, 228, 9); box(140, G, 252, 141, G + 3, 256, 9); box(130, G, 252, 131, G + 3, 256, 9);
      for (const [cx, cz] of [[126, 262], [136, 262]]) for (let y = G; y < G + 8; y++) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const d2 = dx * dx + dz * dz; if (d2 <= 10) setB(cx + dx, y, cz + dz, d2 > 6 || y === G + 7 ? 23 : 11); }
      for (let z = 302; z < 332; z++) for (let x = 122; x < 170; x++) if (HM[x + z * NX] === G) setB(x, G - 1, z, 4);
      for (const [px, pz] of [[128, 308], [128, 322], [146, 308], [146, 322]]) box(px, G, pz, px, G + 7, pz, 10); box(125, G + 8, 305, 149, G + 8, 325, 20); box(125, G + 9, 305, 149, G + 9, 305, 18); box(125, G + 9, 325, 149, G + 9, 325, 18); box(125, G + 9, 305, 125, G + 9, 325, 18); box(149, G + 9, 305, 149, G + 9, 325, 18);
      for (const [px, pz] of [[133, 312], [133, 318], [141, 312], [141, 318]]) { box(px, G, pz, px + 1, G + 2, pz, 18); setB(px, G + 3, pz, 20); setB(px + 1, G + 3, pz, 20); }
      shops(152, 304, 15, 12, 1); box(150, G, 320, 151, G + 1, 321, 11); box(153, G, 320, 154, G + 1, 321, 11); tg('gas', 125, G, 305, 166, G + 9, 325);
      for (let z = 338; z < 382; z++) for (let x = 122; x < 170; x++) if (HM[x + z * NX] === G) setB(x, G - 1, z, x % 5 === 4 && (z < 349 || z > 369) ? 20 : 4); }
    // the suburb on the east side: rows of houses with gardens
    for (let z0 = 224; z0 < 370; z0 += 22) for (const x0 of [354, 377]) { if (z0 < 302 && z0 + 16 > 290) continue; if (!flat(x0 - 2, z0 - 2, x0 + 15, z0 + 17)) continue; box(x0 - 2, G, z0 - 2, x0 + 15, G + 20, z0 + 17, 0);
      building(x0, z0, 13, 11, ri(1, 2), [6, 12, 12][ri(0, 2)], 5, { floor: 5, roof: 13 }); for (let a = -2; a <= 15; a++) if (a % 6 < 5) { setB(x0 + a, G, z0 + 17, 24); setB(x0 - 2, G, z0 - 2 + a + 2, 24); } tree(x0 + 12, z0 + 14); for (let z = z0 + 11; z <= z0 + 17; z++) for (let x = x0 + 2; x <= x0 + 5; x++) setB(x, G - 1, z, 4); }
    // the big wheel by the south shore: two steel rims, spokes, an A-frame each side, twelve gondolas
    { const ln = (ax, ay, az, bx, by, bz, m) => { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay), Math.abs(bz - az))); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n); setB(Math.round(ax + (bx - ax) * t), Math.round(ay + (by - ay) * t), Math.round(az + (bz - az) * t), m); } };
      const cx = 150, cz = 400, hy = G + 27, Rr = 22; box(124, G, 390, 176, G + 54, 410, 0); box(132, G - 1, 391, 168, G - 1, 409, 7);
      for (const z of [cz - 2, cz + 2]) { for (let a = 0; a < 360; a += 1.2) { const r = a * Math.PI / 180; setB(Math.round(cx + Math.cos(r) * Rr), Math.round(hy + Math.sin(r) * Rr), z, 10); } for (let a = 0; a < 360; a += 30) { const r = a * Math.PI / 180; ln(cx, hy, z, cx + Math.cos(r) * Rr, hy + Math.sin(r) * Rr, z, 10); } }
      box(cx - 1, hy - 1, cz - 3, cx + 1, hy + 1, cz + 3, 9); for (const z of [cz - 5, cz + 5]) { ln(cx - 13, G, z, cx, hy, z + (z < cz ? 2 : -2), 10); ln(cx + 13, G, z, cx, hy, z + (z < cz ? 2 : -2), 10); ln(cx - 7, G + 14, z, cx + 7, G + 14, z, 10); }
      for (let a = 15; a < 360; a += 30) { const r = a * Math.PI / 180, gx = Math.round(cx + Math.cos(r) * Rr), gy = Math.round(hy + Math.sin(r) * Rr); box(gx, gy - 2, cz - 1, gx, gy, cz + 1, 10); box(gx - 1, gy - 6, cz - 1, gx + 1, gy - 3, cz + 1, [18, 19, 15, 21][(a / 30 | 0) % 4]); box(gx - 1, gy - 5, cz - 1, gx + 1, gy - 4, cz - 1, 8); }
      building(160, 410, 6, 5, 1, 12, 4, { floor: 7 }); tg('wheel', 124, G, 390, 176, G + 52, 410); }
    // the lighthouse on the west coast: a striped tower, a gallery, a glass lamp room and a red dome
    { const cx = 82, cz = 214, b = Math.max(HM[cx + cz * NX], 4); box(cx - 7, b, cz - 7, cx + 7, b + 45, cz + 7, 0); for (let y = b; y < b + 34; y++) { const r = 4.6 - (y - b) * .045; for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) { const d = Math.hypot(dx, dz); if (d <= r && d > r - 1.3) setB(cx + dx, y, cz + dz, Math.floor((y - b) / 6) % 2 ? 18 : 20); } }
      for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) { const d = Math.hypot(dx, dz); if (d <= 5.2) setB(cx + dx, b + 34, cz + dz, 10); if (d <= 5.2 && d > 4.3) setB(cx + dx, b + 35, cz + dz, 17); if (d <= 3.2) { for (let y = b + 35; y <= b + 38; y++) if (d > 2.2) setB(cx + dx, y, cz + dz, 8); if (d <= 3.2) setB(cx + dx, b + 39, cz + dz, 18); if (d <= 2) setB(cx + dx, b + 40, cz + dz, 18); } }
      box(cx, b + 35, cz, cx, b + 37, cz, 22); box(cx, b + 41, cz, cx, b + 42, cz, 10); box(cx - 1, b, cz + 4, cx, b + 2, cz + 4, 0); tg('lighthouse', cx - 6, b, cz - 6, cx + 6, b + 42, cz + 6); }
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
      for (let x = 124; x < 166; x += 5) for (const z of [339, 370]) if (P() < .72) car(x + 1, z, false, [18, 19, 20, 21, 15, 20][pi(0, 5)]);
      for (let n = 0; n < 2; n++) car(355 + n * 23 + 2, 224 + 22 * pi(0, 5) + 12, false, [18, 19, 20, 21, 15][pi(0, 4)]);
      for (let z = 190; z < 380; z += 24) for (const x of [98, 115]) if (free(x, z, x, z)) { box(x, G, z, x, G + 1, z, 20); setB(x, G + 2, z, z % 48 === 0 ? 18 : 22); } }
    LM.fort = {}; for (const [id, x0, z0] of [['A', 135, 150], ['B', 340, 180]]) { box(x0 - 2, G, z0 - 2, x0 + 23, G + 16, z0 + 23, 0); building(x0, z0, 22, 22, 2, 7, 5, { floor: 7 }); box(x0 + 8, G, z0 + 8, x0 + 13, G + 5, z0 + 13, 10); box(x0 + 9, G + 1, z0 + 9, x0 + 12, G + 4, z0 + 12, 11); box(x0 + 9, G + 14, z0 + 9, x0 + 9, G + 22, z0 + 9, 10); box(x0 + 10, G + 19, z0 + 9, x0 + 14, G + 21, z0 + 9, id === 'A' ? 15 : 13); tg('fort' + id, x0 + 8, G, z0 + 8, x0 + 13, G + 5, z0 + 13); LM.fort[id] = [(x0 + 11) * BS, G * BS, (z0 + 27) * BS, 0]; }
    LM.pads.push({ k: 'tank', x: 132, z: 206, yaw: Math.PI }, { k: 'tank', x: 124, z: 206, yaw: Math.PI }, { k: 'car', x: 117, z: 206, yaw: Math.PI }, { k: 'truck', x: 111, z: 206, yaw: Math.PI }, { k: 'heli', x: 159, z: 206, yaw: 0 }, { k: 'heli', x: 235, z: 150, yaw: 0 },
      { k: 'jet', x: 53.5, z: 185, yaw: 0 }, { k: 'jet', x: 53.5, z: 96, yaw: Math.PI }, { k: 'boat', x: 100, z: 240, yaw: Math.PI }, { k: 'boat', x: 170, z: 233, yaw: Math.PI });
    LM.pads.push({ k: 'tank', x: 66, z: 92, yaw: 0 }, { k: 'tank', x: 184, z: 107, yaw: 0 });
    expand();
    for (const p of LM.pads) p.y = p.k === 'boat' ? SEA : topAt(p.x, p.z, 40);
    LM.tall = tallest; LM.spawn[1] = topAt(LM.spawn[0], LM.spawn[2], 40);
    // count each target's blocks, so missions know how much is left
    LM.cnt = {}; for (const id in LM.tg) LM.cnt[id] = countTarget(id);
    /* ----- the other two maps. Both are closed valleys (mountains or mesas all round), each with its own landmarks ----- */
    /* ---------- the land beyond the old map: five times the room ----------
       Rustbay gets three new islands joined by bridges (a downtown, a port, suburbs); Frostpine and Sunstone get new
       villages, forests, lakes, camps, towns, mesas and oil fields across the wider valley. The old town is untouched. */
    function expand() {
      const th = worldMap, OLD = 548, top0 = th === 'frost' ? 25 : th === 'sun' ? 2 : 3, sub0 = th === 'sun' ? 27 : 16;
      const col = (x, z) => HM[x + z * NX], inOld = (x, z) => x < OLD && z < OLD;
      const level = (x0, z0, x1, z1, h, keep) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { if (x < 1 || z < 1 || x >= NX - 1 || z >= NZ - 1) continue; HM[x + z * NX] = h; for (let y = 1; y < NY; y++) { const i = x + NX * (z + NZ * y); if (y < h) W[i] = y === h - 1 ? top0 : y > h - 5 ? sub0 : 1; else if (!keep && y < h + 40) W[i] = 0; } } };
      const pave = (x0, z0, x1, z1, m) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const h = col(x, z); if (h > SEAL + 1) setB(x, h - 1, z, m); } };
      const cyl = (cx, cz, r, y0, y1, m, cap) => { for (let y = y0; y <= y1; y++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const d2 = dx * dx + dz * dz; if (d2 > r * r + r) continue; if (y === y1 && cap) setB(cx + dx, y, cz + dz, cap); else if (d2 > (r - 1) * (r - 1) + r - 1 || y === y0) setB(cx + dx, y, cz + dz, m); } };
      const pine = (x, z) => { const y = col(x, z); if (getB(x, y, z)) return; const ht = ri(7, 12); box(x, y, z, x, y + ht, z, 30); for (let k = 0; k < 4; k++) { const r = 3 - k * .8, yy = (y + 3 + k * 2.2) | 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (Math.abs(dx) + Math.abs(dz) <= r * 1.3) setB(x + dx, yy, z + dz, th === 'frost' && k === 3 ? 31 : 28); } };
      const leafy = (x, z) => { const y = col(x, z); if (getB(x, y, z)) return; const hg = ri(5, 8); box(x, y, z, x, y + hg, z, 5); const r = ri(2, 3); for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy + dz * dz <= r * r + 1) setB(x + dx, y + hg + dy, z + dz, 14); };
      const cactus = (x, z) => { const g = col(x, z); if (getB(x, g, z)) return; box(x, g, z, x, g + ri(3, 6), z, 21); setB(x - 1, g + 2, z, 21); box(x - 1, g + 3, z, x - 1, g + 4, z, 21); };
      const containers = (x0, z0, n) => { for (let k = 0; k < n; k++) { const x = x0 + (k % 3) * 7, z = z0 + ((k / 3) | 0) * 4, h = col(x, z); if (h < G) continue; const st = ri(1, 3); for (let s2 = 0; s2 < st; s2++) { const m = [18, 19, 21, 15, 23, 20][ri(0, 5)], y = h + s2 * 3; box(x, y, z, x + 5, y + 2, z + 2, m); box(x + 1, y + 1, z, x + 4, y + 1, z, m === 20 ? 9 : 20); } } };
      const gasTank = (cx, cz) => { const h = col(cx, cz); cyl(cx, cz, 4, h, h + 7, 11, 9); box(cx - 5, h, cz - 5, cx - 5, h + 8, cz - 5, 10); box(cx + 5, h, cz + 5, cx + 5, h + 8, cz + 5, 10); };
      const chimney = (x, z, ht) => { const h = col(x, z); box(x, h, z, x + 3, h + ht, z + 3, 6); box(x, h + ht - 2, z, x + 3, h + ht - 2, z + 3, 18); };
      const tower = (x, z, w, d, fl) => building(x, z, w, d, fl, R() < .5 ? 7 : 6, 5, { base: col(x + (w >> 1), z + (d >> 1)), curtain: R() < .55, core: fl > 5 });
      const house = (x, z) => building(x, z, ri(11, 14), ri(9, 12), ri(1, 2), [12, 6, 5, 7][ri(0, 3)], 5, { base: col(x + 5, z + 5), floor: 5, roof: 13, roofM: [13, 23, 24][ri(0, 2)] });
      const shed = (x, z, w, d, ht, wall, roofM) => building(x, z, w, d, 1, wall, ht, { base: col(x + (w >> 1), z + (d >> 1)), plain: 1, floor: 7, roof: roofM || 9 });
      const isFlat = (x0, z0, x1, z1, h) => { for (let z = z0; z <= z1; z += 3) for (let x = x0; x <= x1; x += 3) if (col(x, z) !== h) return false; return col(x1, z1) === h; };
      if (th === 'rust') {
        // bridges between the islands (decks over the water, posts down to the seabed)
        const bridge = (x0, z0, x1, z1, alongX) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { if (col(x, z) >= G || getB(x, G - 1, z)) continue; setB(x, G - 1, z, 4); const edge = alongX ? (z === z0 || z === z1) : (x === x0 || x === x1); if (edge) setB(x, G, z, 10); if (((alongX ? x : z) % 14) === 0 && edge) box(x, 0, z, x, G - 2, z, 7); } };
        bridge(500, 296, 600, 303, true); bridge(140, 425, 147, 700, false); bridge(555, 856, 635, 863, true); bridge(856, 445, 863, 635, false);
        const zones = [{ x0: 600, z0: 60, x1: 1090, z1: 445, k: 'down' }, { x0: 45, z0: 655, x1: 560, z1: 1070, k: 'port' }, { x0: 630, z0: 632, x1: 1092, z1: 1072, k: 'sub' }];
        for (const zn of zones) {
          for (let z = zn.z0; z <= zn.z1; z++) for (let x = zn.x0; x <= zn.x1; x++) if (col(x, z) === G && ((x - zn.x0) % 40 < 7 || (z - zn.z0) % 40 < 7)) setB(x, G - 1, z, 4);
          for (let bz = zn.z0 + 7; bz + 33 <= zn.z1; bz += 40) for (let bx = zn.x0 + 7; bx + 33 <= zn.x1; bx += 40) {
            if (!isFlat(bx, bz, bx + 32, bz + 32, G)) { if (col(bx + 16, bz + 16) === G) for (let k = 0; k < 4; k++) leafy(bx + ri(2, 30), bz + ri(2, 30)); continue; }
            const r = R();
            if (zn.k === 'down') { if (r < .42) tower(bx + 3, bz + 3, ri(18, 24), ri(18, 24), ri(4, 11)); else if (r < .82) { tower(bx + 2, bz + 2, 13, 13, ri(3, 7)); tower(bx + 17, bz + 17, 13, 13, ri(3, 7)); } else { pave(bx, bz, bx + 32, bz + 32, 7); for (let k = 0; k < 5; k++) leafy(bx + ri(3, 29), bz + ri(3, 29)); } }
            else if (zn.k === 'port') { if (r < .38) shed(bx + 2, bz + 3, ri(24, 29), ri(20, 26), 9, 9, 23); else if (r < .6) { pave(bx, bz, bx + 32, bz + 32, 7); containers(bx + 3, bz + 3, ri(9, 18)); } else if (r < .8) { pave(bx, bz, bx + 32, bz + 32, 7); gasTank(bx + 9, bz + 9); gasTank(bx + 23, bz + 22); } else { shed(bx + 3, bz + 3, 20, 16, 7, 6, 9); chimney(bx + 25, bz + 24, ri(18, 30)); } }
            else { if (r < .78) { house(bx + 2, bz + 3); house(bx + 18, bz + 18); leafy(bx + 28, bz + 5); leafy(bx + 6, bz + 28); for (let a = 0; a < 32; a += 1) if (a % 6 < 5) setB(bx + a, G, bz + 16, 24); } else { for (let k = 0; k < 9; k++) leafy(bx + ri(2, 30), bz + ri(2, 30)); box(bx + 14, G, bz + 14, bx + 18, G, bz + 18, 20); } }
          }
        }
        LM.pads.push({ k: 'tank', x: 420, z: 170, yaw: 0 }, { k: 'heli', x: 430, z: 200, yaw: 0 }, { k: 'tank', x: 150, z: 430, yaw: 0 }, { k: 'heli', x: 430, z: 420, yaw: 0 }, { k: 'boat', x: 290, z: 160, yaw: 0 }, { k: 'boat', x: 150, z: 300, yaw: 0 });
      } else {
        // sites spread over the new ground; each becomes a village, a forest, a lake, a camp, a town, a mesa or an oil field
        const frost = th === 'frost', kinds = frost ? ['village', 'village', 'forest', 'forest', 'lake', 'camp'] : ['town', 'town', 'mesa', 'oil', 'oil', 'pit'];
        let n = 0;
        for (let sz = 60; sz < NZ - 150; sz += 132) for (let sx = 60; sx < NX - 150; sx += 132) {
          const cx = sx + ri(20, 60), cz = sz + ri(20, 60); if (inOld(cx + 60, cz + 60) || cx < 110 || cz < (frost ? 190 : 110) || cx > NX - 170 || cz > NZ - 170) continue;
          const k = kinds[(n++ * 7 + ri(0, 5)) % kinds.length], base = frost ? G : 24;
          if (k === 'village' || k === 'town') { level(cx - 4, cz - 4, cx + 84, cz + 84, base, false); pave(cx + 38, cz - 4, cx + 45, cz + 84, frost ? 31 : 27); pave(cx - 4, cz + 38, cx + 84, cz + 45, frost ? 31 : 27);
            for (let q = 0; q < 4; q++) { const qx = cx + (q & 1) * 48, qz = cz + (q >> 1) * 48; if (frost) { building(qx + 2, qz + 2, ri(12, 15), ri(10, 12), ri(1, 2), q & 1 ? 30 : 29, 5, { base, floor: 5, roof: 13, roofM: 31 }); building(qx + 20, qz + 20, ri(10, 13), ri(9, 11), 1, 30, 5, { base, floor: 5, roof: 13, roofM: 31 }); pine(qx + 33, qz + 6); }
              else { building(qx + 2, qz + 2, ri(12, 18), ri(10, 14), ri(1, 2), 27, 5, { base, floor: 27, roof: 27, plain: 1 }); building(qx + 20, qz + 20, ri(10, 14), ri(10, 13), 1, 12, 5, { base, floor: 27, roof: 27, plain: 1 }); cactus(qx + 33, qz + 8); } }
            if (R() < .5) { const h = base; box(cx + 39, h, cz + 39, cx + 44, h + 18, cz + 44, frost ? 29 : 27); box(cx + 40, h + 18, cz + 40, cx + 43, h + 22, cz + 43, frost ? 31 : 6); } }
          else if (k === 'forest') { for (let q = 0; q < 70; q++) pine(cx + ri(0, 90), cz + ri(0, 90)); }
          else if (k === 'lake') { for (let z = cz; z <= cz + 90; z++) for (let x = cx; x <= cx + 90; x++) { const d = ((x - cx - 45) / 45) ** 2 + ((z - cz - 45) / 38) ** 2; if (d < 1) { HM[x + z * NX] = 2; for (let y = 1; y < NY; y++) W[x + NX * (z + NZ * y)] = y === 1 ? 16 : y === 3 ? 26 : 0; } } for (let q = 0; q < 24; q++) { const a = R() * TAU; pine(Math.round(cx + 45 + Math.cos(a) * 52), Math.round(cz + 45 + Math.sin(a) * 45)); } }
          else if (k === 'camp') { level(cx, cz, cx + 50, cz + 50, base, false); building(cx + 4, cz + 4, 14, 10, 1, 30, 5, { base, floor: 5, roof: 13, roofM: 31 }); const h = base; box(cx + 30, h, cz + 30, cx + 30, h + 16, cz + 30, 30); box(cx + 36, h, cz + 30, cx + 36, h + 16, cz + 30, 30); box(cx + 30, h, cz + 36, cx + 30, h + 16, cz + 36, 30); box(cx + 36, h, cz + 36, cx + 36, h + 16, cz + 36, 30); box(cx + 29, h + 16, cz + 29, cx + 37, h + 16, cz + 37, 5); box(cx + 29, h + 17, cz + 29, cx + 37, h + 19, cz + 29, 30);
            for (let q = 0; q < 6; q++) box(cx + 6 + q * 3, h, cz + 24, cx + 7 + q * 3, h + 1, cz + 34, 30); for (let q = 0; q < 20; q++) pine(cx + ri(-10, 60), cz + ri(-10, 60)); }
          else if (k === 'mesa') { const r0 = ri(26, 38), hh = ri(16, 28); for (let z = cz - r0 - 6; z <= cz + r0 + 6; z++) for (let x = cx - r0 - 6; x <= cx + r0 + 6; x++) { const d = Math.hypot(x - cx, z - cz) + (vnoise(x / 9, z / 9, seed + 5) - .5) * 12; if (d > r0 + 4) continue; const h = Math.min(NY - 10, base + (d < r0 ? hh : Math.round(hh * (r0 + 4 - d) / 4))); if (h <= col(x, z)) continue; HM[x + z * NX] = h; for (let y = 1; y < h; y++) W[x + NX * (z + NZ * y)] = y === h - 1 ? 2 : (y >> 2) & 1 ? 27 : 18; } }
          else if (k === 'oil') { level(cx, cz, cx + 70, cz + 70, base, false); for (let q = 0; q < 4; q++) { const x = cx + 8 + (q & 1) * 36, z = cz + 8 + (q >> 1) * 36, h = base; for (let y = 0; y < 22; y++) { const w2 = Math.max(1, 4 - (y >> 2)); setB(x - w2, h + y, z - w2, 10); setB(x + w2, h + y, z - w2, 10); setB(x - w2, h + y, z + w2, 10); setB(x + w2, h + y, z + w2, 10); if (y % 5 === 4) { box(x - w2, h + y, z - w2, x + w2, h + y, z - w2, 10); box(x - w2, h + y, z + w2, x + w2, h + y, z + w2, 10); } } box(x - 1, h + 22, z - 1, x + 1, h + 23, z + 1, 18); gasTank(x + 12, z + 12); } }
          else if (k === 'pit') { for (let z = cz; z <= cz + 80; z++) for (let x = cx; x <= cx + 80; x++) { const d = Math.hypot(x - cx - 40, z - cz - 40); if (d > 40) continue; const h = Math.max(8, base - Math.round((40 - d) / 4) * 3); HM[x + z * NX] = h; for (let y = h; y < base + 6; y++) W[x + NX * (z + NZ * y)] = 0; setB(x, h - 1, z, d < 12 ? 16 : 27); } shed(cx + 90, cz + 10, 18, 12, 7, 9, 23); containers(cx + 90, cz + 30, 6); }
          if (n <= 3) LM.pads.push({ k: n & 1 ? 'tank' : 'heli', x: (cx + 40) * BS, z: (cz - 10) * BS, yaw: 0 });
        }
        for (let q = 0; q < 900; q++) { const x = ri(80, NX - 80), z = ri(80, NZ - 80); if (inOld(x, z)) continue; const h = col(x, z); if (frost ? (h >= G && h <= G + 6) : h === 24) { if (frost) pine(x, z); else if (q % 3 === 0) cactus(x, z); } }
      }
    }
    /* ----- Twin Forts, the Base Battle map: an island with a walled fort at each end, each with a core to defend, vehicle
       bays and an airstrip behind; between them open fields, trenches and tank traps, a ruined village on both banks
       of a river, three bridges over it, and woods on the flanks for cover ----- */
    function genForts() {
      const tg = (id, x0, y0, z0, x1, y1, z1) => { (LM.tg[id] = LM.tg[id] || []).push([x0, y0, z0, x1, y1, z1]); };
      const vn = (x, z, f, s) => vnoise(x / f, z / f, seed + s), RX0 = 300, RX1 = 340, FA = [80, 240], FB = [520, 240], FS = 60;
      const col = (x, z) => HM[x + z * NX];
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const wob = (vn(x, z, 40, 1) - .5) * .12, e = (1 - Math.sqrt(((x - 330) / 330) ** 2 + ((z - 270) / 190) ** 2) + wob) * 150;
        let h = e >= 10 ? G : e >= 0 ? Math.floor(2 + e / 10 * 6) : Math.max(1, Math.floor(2 + e / 12));
        // low rolling hills away from the forts and the river
        const nearF = Math.min(Math.hypot(x - FA[0] - 30, z - FA[1] - 30), Math.hypot(x - FB[0] - 30, z - FB[1] - 30));
        if (h === G && nearF > 70) h += Math.max(0, Math.round((vn(x, z, 34, 2) - .55) * 9));
        // the river, running north to south down the middle, with shelving banks
        const rd = Math.min(Math.abs(x - (RX0 + RX1) / 2 - Math.sin(z / 37) * 6) - (RX1 - RX0) / 2, 99); if (rd < 0) h = 2; else if (rd < 4) h = Math.min(h, 3 + rd);
        HM[x + z * NX] = h; const top = h <= SEAL + 1 ? 2 : 3;
        for (let y = 0; y < h; y++) W[x + NX * (z + NZ * y)] = y === 0 ? 1 : y === h - 1 ? top : 16;
      }
      const flatten = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = x + z * NX; if (HM[i] < SEAL + 2) continue; for (let y = 1; y < NY; y++) { const k = x + NX * (z + NZ * y); if (y < G) { if (!W[k]) W[k] = 16; } else W[k] = 0; } W[x + NX * (z + NZ * (G - 1))] = 3; HM[i] = G; } };
      const pave = (x0, z0, x1, z1, m) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (col(x, z) > SEAL + 1) setB(x, col(x, z) - 1, z, m); };
      const tree = (x, z) => { const y = col(x, z); if (y < G || getB(x, y, z)) return; const hg = ri(5, 8); box(x, y, z, x, y + hg, z, 5); const r = ri(2, 3); for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy + dz * dz <= r * r + 1 && !getB(x + dx, y + hg + dy, z + dz)) setB(x + dx, y + hg + dy, z + dz, 14); };
      // the two forts
      for (const [id, F] of [['A', FA], ['B', FB]]) { const [x0, z0] = F, x1 = x0 + FS - 1, z1 = z0 + FS - 1, gateE = id === 'A';
        flatten(x0 - 30, z0 - 14, x1 + 30, z1 + 14); pave(x0, z0, x1, z1, 7);
        // outer walls two thick and five metres high, battlements on top, a gate facing the enemy
        for (let t = 0; t < 2; t++) for (let a = 0; a < FS; a++) for (const [x, z] of [[x0 + a, z0 + t], [x0 + a, z1 - t], [x0 + t, z0 + a], [x1 - t, z0 + a]]) { const gate = Math.abs(z - (z0 + FS / 2)) < 6 && (gateE ? x >= x1 - 1 : x <= x0 + 1); if (gate) continue; box(x, G, z, x, G + 9, z, 7); if (t === 0 && a % 3 !== 1) setB(x, G + 10, z, 7); }
        for (const gz of [z0 + FS / 2 - 7, z0 + FS / 2 + 6]) box(gateE ? x1 - 2 : x0, G, gz, gateE ? x1 + 1 : x0 + 2, G + 12, gz, 6);
        box(gateE ? x1 - 1 : x0, G + 10, z0 + FS / 2 - 7, gateE ? x1 : x0 + 1, G + 12, z0 + FS / 2 + 6, 6);
        // a brick tower on each corner
        for (const [cx, cz] of [[x0, z0], [x1 - 7, z0], [x0, z1 - 7], [x1 - 7, z1 - 7]]) building(cx, cz, 8, 8, 3, 6, 5, { floor: 7, roof: 13, roofM: 23, plain: 1 });
        // the core: a steel vault round a fuel heart, inside a concrete bunker; this is what the other side has to blow up
        const kx = x0 + (gateE ? 14 : FS - 20), kz = z0 + FS / 2 - 3; box(kx - 4, G, kz - 4, kx + 9, G + 8, kz + 9, 7); box(kx - 3, G, kz - 3, kx + 8, G + 7, kz + 8, 0); box(kx - 4, G, kz + 1, kx - 4, G + 4, kz + 4, 0); box(kx + 9, G, kz + 1, kx + 9, G + 4, kz + 4, 0);
        box(kx - 1, G, kz - 1, kx + 6, G + 6, kz + 6, 10); box(kx, G, kz, kx + 5, G + 5, kz + 5, 10); box(kx + 1, G + 1, kz + 1, kx + 4, G + 4, kz + 4, 9); tg('fort' + id, kx, G, kz, kx + 5, G + 5, kz + 5); LM.hard.push([kx - 4, G, kz - 4, kx + 9, G + 9, kz + 9]);
        box(kx + 2, G + 8, kz + 2, kx + 3, G + 16, kz + 3, 10); box(kx + 3, G + 13, kz + 2, kx + 7, G + 15, kz + 2, id === 'A' ? 15 : 18);
        // a command building and a barracks inside the walls
        building(gateE ? x0 + 34 : x0 + 6, z0 + 6, 18, 12, 2, 6, 5, { floor: 7, roof: 13, roofM: 24 }); building(gateE ? x0 + 34 : x0 + 6, z1 - 18, 18, 12, 1, 12, 5, { floor: 5, roof: 13, roofM: 23 });
        // the vehicle bay and an airstrip behind the fort
        const bx = gateE ? x0 - 26 : x1 + 4; pave(bx, z0 - 6, bx + 22, z1 + 6, 4); building(bx + 2, z0 + 4, 18, 14, 1, 9, 7, { floor: 7, roof: 9, plain: 1 }); box(gateE ? bx + 19 : bx + 2, G, z0 + 8, gateE ? bx + 19 : bx + 2, G + 5, z0 + 14, 0);
        const sx = gateE ? x0 - 42 : x1 + 30; pave(sx, z0 - 120, sx + 9, z1 + 120, 4); for (let z = z0 - 118; z < z1 + 118; z += 8) box(sx + 4, G - 1, z, sx + 5, G - 1, z + 3, 20);
        const m = (bx + 11) * BS, f = gateE ? -Math.PI / 2 : Math.PI / 2;
        LM.pads.push({ k: 'tank', x: m, z: (z0 + 22) * BS, yaw: f }, { k: 'tank', vt: 'ltank', x: m, z: (z0 + 30) * BS, yaw: f }, { k: 'tank', vt: 'htank', x: m, z: (z0 + 38) * BS, yaw: f }, { k: 'car', vt: 'truck', x: m, z: (z0 + 46) * BS, yaw: f }, { k: 'heli', x: m, z: (z1 + 14) * BS, yaw: f }, { k: 'jet', x: (sx + 5) * BS, z: (z0 - 60) * BS, yaw: Math.PI });
        LM.fort[id] = [(gateE ? x0 + 44 : x0 + 16) * BS, G * BS, (z0 + FS / 2) * BS, f]; }
      // three bridges over the river
      for (const bz of [150, 270, 390]) for (let z = bz - 4; z <= bz + 4; z++) for (let x = RX0 - 12; x <= RX1 + 12; x++) { if (col(x, z) >= G) continue; setB(x, G - 1, z, z === bz - 4 || z === bz + 4 ? 10 : 4); if (z === bz - 4 || z === bz + 4) setB(x, G, z, 10); if ((x - RX0) % 10 === 0) box(x, 1, z, x, G - 2, z, 10); }
      // a ruined village on each bank: houses with walls and roofs knocked in
      for (const vx of [236, 352]) for (let n = 0; n < 5; n++) { const x = vx + (n % 2) * 26 + ri(0, 4), z = 186 + n * 36 + ri(0, 6); if (col(x + 6, z + 6) < G) continue; flatten(x - 1, z - 1, x + 15, z + 13); building(x, z, ri(11, 14), ri(9, 12), ri(1, 2), [6, 12, 7][ri(0, 2)], 5, { floor: 5, roof: 13, roofM: [13, 23][ri(0, 1)] });
        for (let k = 0; k < 3; k++) { const hx = x + ri(0, 10), hz = z + ri(0, 8), hy = G + ri(1, 7), r = ri(2, 4); for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy + dz * dz <= r * r) setB(hx + dx, hy + dy, hz + dz, 0); } }
      // no-man's land: zig-zag trenches with sandbags, steel tank traps, old craters
      for (const tx of [178, 470]) { let z = 140; while (z < 400) { const x = tx + (((z / 24) | 0) % 2 ? 6 : -6); for (let d = 0; d < 24 && z < 400; d++, z++) for (let w = -1; w <= 1; w++) { const xx = x + w; if (col(xx, z) !== G) continue; setB(xx, G - 1, z, 0); setB(xx, G - 2, z, 16); setB(xx, G - 3, z, 32); HM[xx + z * NX] = G - 2; if (w === (tx < 330 ? 1 : -1)) { setB(xx + (tx < 330 ? 1 : -1), G, z, 12); if (z % 3) setB(xx + (tx < 330 ? 1 : -1), G + 1, z, 12); } } } }
      for (let n = 0; n < 26; n++) { const x = ri(195, 455), z = ri(150, 390); if (Math.abs(x - 320) < 34 || col(x, z) !== G || getB(x, G, z)) continue; for (let a = -2; a <= 2; a++) { setB(x + a, G + 2 + a * 0, z + a, 10); setB(x + a, G + 2, z - a, 10); } box(x, G, z, x, G + 1, z, 10); }
      for (let n = 0; n < 14; n++) { const cx = ri(190, 460), cz = ri(140, 400), r = ri(4, 7); if (Math.abs(cx - 320) < 34) continue; for (let dz = -r - 2; dz <= r + 2; dz++) for (let dx = -r - 2; dx <= r + 2; dx++) { const d = Math.hypot(dx, dz), x = cx + dx, z = cz + dz; if (col(x, z) !== G || getB(x, G, z)) continue; if (d < r) { const dep = Math.round(2 * (1 - d / r)); for (let k = 0; k < dep; k++) setB(x, G - 1 - k, z, 0); setB(x, G - 1 - dep, z, 32); HM[x + z * NX] = G - dep; } else if (d < r + 2) setB(x, G - 1, z, 16); } }
      // woods on the north and south flanks, and a scatter of trees
      for (let n = 0; n < 260; n++) { const x = ri(150, 510), z = n % 2 ? ri(96, 140) : ri(400, 446); tree(x, z); }
      for (let n = 0; n < 60; n++) tree(ri(160, 500), ri(150, 390));
      LM.spawn = LM.fort.A.slice(); LM.spawn[1] = 0;
      for (const p of LM.pads) p.y = topAt(p.x, p.z, 60);
      LM.tall = 0; LM.spawn[1] = topAt(LM.spawn[0], LM.spawn[2], 60); LM.cnt = {}; for (const id in LM.tg) LM.cnt[id] = countTarget(id);
    }
    /* ----- Airstrip Island, for dogfights: a flat island with one long runway, an apron, three hangars, a control tower
       and fuel tanks (the few things to break), and far out at sea an oil rig on steel legs: decks, a derrick, a helipad ----- */
    function genAir() {
      const tg = (id, x0, y0, z0, x1, y1, z1) => { (LM.tg[id] = LM.tg[id] || []).push([x0, y0, z0, x1, y1, z1]); };
      const vn = (x, z, f, s) => vnoise(x / f, z / f, seed + s), col = (x, z) => HM[x + z * NX], CX = 330, CZ = 300, RX0 = 150, RX1 = 520, RZ = 290;
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const wob = (vn(x, z, 46, 1) - .5) * .14, e = (1 - Math.sqrt(((x - CX) / 235) ** 2 + ((z - CZ) / 135) ** 2) + wob) * 150;
        let h = e >= 10 ? G : e >= 0 ? Math.floor(2 + e / 10 * 6) : Math.max(1, Math.floor(2 + e / 12));
        // gentle dunes away from the runway and the apron
        if (h === G && (Math.abs(z - RZ) > 40 || x < RX0 - 10 || x > RX1 + 10)) h += Math.max(0, Math.round((vn(x, z, 30, 2) - .6) * 7));
        HM[x + z * NX] = h; const top = h <= SEAL + 1 ? 2 : 3;
        for (let y = 0; y < h; y++) W[x + NX * (z + NZ * y)] = y === 0 ? 1 : y === h - 1 ? top : 16;
      }
      // the runway: 190 m long and 13 m wide, laid in bedrock so it cannot be blown up; the apron and a taxiway beside it
      for (let z = RZ - 13; z <= RZ + 13; z++) for (let x = RX0; x <= RX1; x++) { if (col(x, z) < G) continue; const dz = Math.abs(z - RZ), edge = x < RX0 + 14 || x > RX1 - 14;
        setB(x, G - 1, z, 1); }
      for (let z = RZ + 14; z <= RZ + 70; z++) for (let x = 240; x <= 430; x++) if (col(x, z) >= G) setB(x, G - 1, z, 4);
      // three hangars, open to the apron, a control tower, fuel tanks
      for (const hx of [252, 312, 372]) { const z0 = RZ + 72, w = 44, d = 34, hy = 14; for (let y = G; y < G + hy; y++) for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const wall = a === 0 || a === w - 1 || b === d - 1, front = b === 0; if ((wall || (front && y > G + 9)) ) setB(hx + a, y, z0 + b, a % 6 === 0 ? 10 : 9); }
        for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) setB(hx + a, G + hy, z0 + b, 9); tg('hangar', hx, G, z0, hx + w - 1, G + hy, z0 + d - 1); }
      { const tx = 440, tz = RZ + 30; building(tx, tz, 12, 12, 3, 7, 5, { floor: 7, roof: 7, plain: 1 }); const ty = G + 3 * 7 + 1; for (let y = ty; y < ty + 6; y++) for (let a = -2; a < 16; a++) for (let b = -2; b < 16; b++) { const rim = a === -2 || a === 15 || b === -2 || b === 15; if (y === ty) setB(tx + a, y, tz + b, 7); else if (rim) setB(tx + a, y, tz + b, y < ty + 5 ? 8 : 7); } for (let a = -2; a < 16; a++) for (let b = -2; b < 16; b++) setB(tx + a, ty + 6, tz + b, 7); box(tx + 6, ty + 7, tz + 6, tx + 7, ty + 14, tz + 7, 10); tg('tower', tx, G, tz, tx + 13, ty + 14, tz + 13); }
      for (const [fx, fz] of [[200, RZ + 50], [214, RZ + 50], [200, RZ + 64]]) { for (let y = G; y < G + 9; y++) for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) if (dx * dx + dz * dz <= 26) setB(fx + dx, y, fz + dz, dx * dx + dz * dz >= 18 || y === G + 8 ? 9 : 11); tg('fuel', fx - 5, G, fz - 5, fx + 5, G + 9, fz + 5); }
      for (let n = 0; n < 70; n++) { const x = ri(130, 540), z = n % 2 ? ri(190, 250) : ri(380, 420); if (col(x, z) >= G && !getB(x, col(x, z), z)) tree(x, z); }
      // the oil rig: four steel legs from the sea floor, two decks, a derrick, a crane, a flare boom and a helipad
      const OX = 900, OZ = 860, L = 30, D1 = 34, D2 = 48;
      for (const [lx, lz] of [[-L, -L], [L, -L], [-L, L], [L, L]]) { for (let y = 1; y < D2; y++) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b <= 5) setB(OX + lx + a, y, OZ + lz + b, 10); }
      for (const yy of [12, 24]) for (let k = -L; k <= L; k++) for (const [ax, az] of [[k, -L], [k, L], [-L, k], [L, k]]) setB(OX + ax, yy, OZ + az, 10);
      for (const [y0, r, m] of [[D1, L + 6, 9], [D2, L + 2, 9]]) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { setB(OX + a, y0, OZ + b, (a + b) % 7 === 0 ? 10 : m); if (Math.abs(a) === r || Math.abs(b) === r) setB(OX + a, y0 + 1, OZ + b, 10); }
      for (let y = D1 + 1; y < D2; y++) for (let a = -14; a <= 14; a++) for (let b = -10; b <= 10; b++) if (Math.abs(a) === 14 || Math.abs(b) === 10) setB(OX - 10 + a, y, OZ + 6 + b, y % 5 === 0 ? 8 : 12);
      for (let y = D2 + 1; y < D2 + 40; y++) { const w = Math.max(1, Math.round(7 - (y - D2) * .16)); for (const [a, b] of [[-w, -w], [w, -w], [-w, w], [w, w]]) setB(OX + 14 + a, y, OZ - 12 + b, 10); if ((y - D2) % 6 === 0) for (let k = -w; k <= w; k++) { setB(OX + 14 + k, y, OZ - 12 - w, 10); setB(OX + 14 + k, y, OZ - 12 + w, 10); setB(OX + 14 - w, y, OZ - 12 + k, 10); setB(OX + 14 + w, y, OZ - 12 + k, 10); } }
      for (let k = 0; k < 36; k++) setB(OX + L + 2 + k, D2 + 2 + (k >> 2), OZ + L, 10); box(OX + L + 36, D2 + 10, OZ + L - 1, OX + L + 38, D2 + 12, OZ + L + 1, 11);
      for (let a = -12; a <= 12; a++) for (let b = -12; b <= 12; b++) if (a * a + b * b <= 150) setB(OX - 16 + a, D2 + 1, OZ - 16 + b, (Math.abs(a) < 2 && Math.abs(b) < 7) || (Math.abs(b) < 2 && Math.abs(a) < 7 && a > -6 && a < 6 && Math.abs(a) > 3) ? 2 : 7);
      tg('rig', OX - L - 6, 1, OZ - L - 6, OX + L + 38, D2 + 40, OZ + L + 6);
      // vehicles: fighters lined up on the apron facing the runway, helicopters, flak and tanks; a helicopter on the rig
      const m = x => x * BS, rz = (RZ + 40) * BS;
      LM.pads.push({ k: 'jet', x: m(262), z: rz, yaw: Math.PI }, { k: 'jet', vt: 'ijet', x: m(292), z: rz, yaw: Math.PI }, { k: 'jet', vt: 'ajet', x: m(322), z: rz, yaw: Math.PI }, { k: 'jet', vt: 'prop', x: m(352), z: rz, yaw: Math.PI }, { k: 'jet', vt: 'bjet', x: m(390), z: rz + 4, yaw: Math.PI },
        { k: 'heli', x: m(250), z: m(RZ + 62), yaw: 0 }, { k: 'heli', vt: 'sheli', x: m(276), z: m(RZ + 62), yaw: 0 }, { k: 'tank', vt: 'ftank', x: m(460), z: m(RZ + 60), yaw: 0 }, { k: 'tank', vt: 'ftank', x: m(180), z: m(RZ - 30), yaw: 0 }, { k: 'tank', x: m(470), z: m(RZ + 80), yaw: 0 }, { k: 'car', vt: 'truck', x: m(420), z: m(RZ + 64), yaw: 0 },
        { k: 'heli', x: m(OX - 16), z: m(OZ - 16), yaw: 0, y: (D2 + 1.05) * BS });
      LM.spawn = [m(330), 0, m(RZ + 52), 0]; for (const p of LM.pads) if (p.y === undefined) p.y = topAt(p.x, p.z, 60);
      LM.tall = 0; LM.spawn[1] = topAt(LM.spawn[0], LM.spawn[2], 60); LM.cnt = {}; for (const id in LM.tg) LM.cnt[id] = countTarget(id);
    }
    function genAlt() {
      const tg = (id, x0, y0, z0, x1, y1, z1) => { (LM.tg[id] = LM.tg[id] || []).push([x0, y0, z0, x1, y1, z1]); }, vn = (x, z, f, s) => vnoise(x / f, z / f, seed + s);
      const rect = (x, z, r) => x >= r[0] - 8 && x <= r[2] + 8 && z >= r[1] - 8 && z <= r[3] + 8 ? Math.min(1, Math.max(0, Math.min(x - r[0] + 8, r[2] + 8 - x, z - r[1] + 8, r[3] + 8 - z) / 8)) : 0;
      const line = (ax, ay, az, bx, by, bz, m, th) => { const n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay), Math.abs(bz - az))); for (let i = 0; i <= n; i++) { const t = i / Math.max(1, n), x = Math.round(ax + (bx - ax) * t), y = Math.round(ay + (by - ay) * t), z = Math.round(az + (bz - az) * t); if (th) box(x, y, z, x + th - 1, y, z + th - 1, m); else setB(x, y, z, m); } };
      const disc = (cx, cz, r, y0, y1, wall, fillM, roofM) => { for (let y = y0; y <= y1; y++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const d2 = dx * dx + dz * dz; if (d2 > r * r + r) continue; setB(cx + dx, y, cz + dz, y === y1 && roofM ? roofM : d2 > (r - 1) * (r - 1) + r - 1 ? wall : fillM); } };
      const colH = (x, z, h, top, under, deep) => { HM[x + z * NX] = h; for (let y = 0; y < h; y++) W[x + NX * (z + NZ * y)] = y === h - 1 ? top : y >= h - 4 ? under : deep; };
      if (worldMap === 'frost') {
        // a valley: mountains to the north and round the edges, a frozen lake, flat ground for the village, the mill and the airstrip
        const zones = [[100, 290, 252, 440], [280, 165, 425, 255], [70, 140, 102, 300], [180, 52, 222, 88]], lake = [335, 345, 80, 55];
        for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const ex = Math.min(x, NX - 1 - x, z, NZ - 1 - z), edge = sm(1 - ex / 75), north = sm((150 - z) / 120);
          let h = G + Math.floor(edge * 40 + north * (24 + vn(x, z, 30, 3) * 14) + vn(x, z, 40, 1) * 4 * (1 - edge * .5) + vn(x, z, 11, 2) * 2 * Math.max(edge, north));
          let fz = 0, lodge = false; for (const r of zones) { const f = rect(x, z, r); if (f > fz) { fz = f; lodge = r[1] === 52; } } if (fz > 0) h = Math.round(lp(h, lodge ? 34 : G, fz));
          const dl = ((x - lake[0]) / lake[2]) ** 2 + ((z - lake[1]) / lake[3]) ** 2; if (dl < 1.3) h = dl < 1 ? 2 : Math.min(h, Math.round(lp(4, G, (dl - 1) / .3)));
          h = Math.min(NY - 14, h); colH(x, z, h, dl < 1 ? 16 : 25, 16, h > G + 16 ? 1 : 16); if (dl < 1) setB(x, 3, z, 26); }
        const road = (x0, z0, x1, z1) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (HM[x + z * NX] === G) setB(x, G - 1, z, 4); };
        road(72, 140, 100, 300); road(96, 290, 300, 297); road(258, 180, 265, 297);
        const pine = (x, z) => { const y = HM[x + z * NX]; if (getB(x, y, z) || y < 5) return; const ht = ri(7, 12); box(x, y, z, x, y + ht, z, 30); for (let k = 0; k < 4; k++) { const r = 3 - k * .8, yy = (y + 3 + k * 2.2) | 0; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (Math.abs(dx) + Math.abs(dz) <= r * 1.3) { setB(x + dx, yy, z + dz, 28); setB(x + dx, yy + 1, z + dz, Math.abs(dx) + Math.abs(dz) <= r * .8 ? 28 : 31); } } setB(x, y + ht + 1, z, 31); };
        // the village: log cabins with snow on the roofs, a store, a church, fences, lamps
        for (let n = 0; n < 9; n++) { if (n === 4 || n === 5) continue; const x0 = 108 + (n % 3) * 48 + ri(0, 6), z0 = 306 + Math.floor(n / 3) * 42 + ri(0, 4); building(x0, z0, ri(12, 15), ri(10, 12), ri(1, 2), n % 2 ? 30 : 29, 5, { floor: 5, roof: 13, roofM: 31 }); for (let a = -2; a < 18; a++) if (a % 5 < 4) setB(x0 + a, G, z0 - 3, 24); pine(x0 + 19, z0 + 4); }
        building(156, 344, 22, 14, 2, 29, 5, { floor: 5, roof: 13, roofM: 31 }); box(156, G + 4, 358, 177, G + 4, 360, 24); box(159, G + 5, 358, 174, G + 6, 358, 20); church(200, 340);
        for (let x = 110; x < 250; x += 20) { box(x, G, 299, x, G + 7, 299, 17); setB(x, G + 7, 300, 17); setB(x, G + 6, 300, 22); }
        // the sawmill: a long red mill, stacked logs, a log ramp, a wooden water tower, a fuel shed
        { const top = building(290, 175, 52, 30, 1, 29, 10, { floor: 5, roof: 29, plain: 1 }); box(290, G, 190, 290, G + 6, 196, 0); tg('mill', 290, G, 175, 341, top + 2, 204);
          for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) box(300 + k * 2 + r, G + r, 214, 300 + k * 2 + r, G + r, 236, 30);
          for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - r; k++) box(350, G + r, 180 + k * 3 + r, 380, G + r, 181 + k * 3 + r, 30);
          for (let i = 0; i <= 14; i++) { box(326 + i, G + Math.floor(i * .7), 210, 326 + i, G + Math.floor(i * .7), 213, 17); if (i % 4 === 0 && i) box(326 + i, G, 210, 326 + i, G + Math.floor(i * .7) - 1, 210, 10); }
          for (const [a, b] of [[0, 0], [8, 0], [0, 8], [8, 8]]) box(395 + a, G, 215 + b, 395 + a, G + 13, 215 + b, 30); disc(399, 219, 5, G + 14, G + 20, 29, 0, 24); for (let y = G + 14; y <= G + 20; y += 3) disc(399, 219, 5, y, y, 23, 0); for (let k = 0; k < 4; k++) disc(399, 219, 4 - k, G + 21 + k, G + 21 + k, 24, 24);
          tg('mill', 393, G, 212, 405, G + 25, 225); building(408, 236, 10, 8, 1, 29, 5, { floor: 5, roof: 13, roofM: 31 }); box(410, G, 246, 413, G + 1, 248, 11); }
        // the ski lift: pylons up the mountain, two cables, chairs, and a lodge at the top
        { let prev = null, y0 = 99, y1 = 0; for (let i = 0; i <= 7; i++) { const z = 286 - i * 29, x = 200, g = HM[x + z * NX], t = g + 14; y0 = Math.min(y0, g); y1 = Math.max(y1, t + 2); box(x, g, z, x + 1, t, z + 1, 10); box(x - 4, t, z, x + 5, t + 1, z + 1, 19);
            if (prev) for (const cx of [x - 4, x + 5]) { line(cx, prev[1], prev[0], cx, t, z, 10); for (let s = 4; s < 26; s += 7) { const zz = Math.round(prev[0] + (z - prev[0]) * s / 29), yy = Math.round(prev[1] + (t - prev[1]) * s / 29); box(cx, yy - 3, zz, cx, yy - 1, zz, 17); box(cx - 1, yy - 4, zz - 1, cx + 1, yy - 4, zz + 1, i % 2 ? 18 : 19); } }
            prev = [z, t]; } tg('lift', 194, y0, 80, 207, y1, 290);
          building(186, 58, 26, 18, 2, 30, 5, { floor: 5, roof: 13, roofM: 31, base: 34 }); }
        // three wind turbines on the mountainside: white towers, a nacelle, three long blades
        for (const [tx, tz] of [[252, 104], [302, 98], [352, 104]]) { const b = HM[tx + tz * NX], H = b + 44; for (let y = b; y <= H; y++) { const s = y < b + 22 ? 1 : 0; box(tx - s, y, tz - s, tx + 1 + s, y, tz + 1 + s, 20); if (s) box(tx, y, tz, tx + 1, y, tz + 1, 0); }
          box(tx - 1, H + 1, tz - 3, tx + 2, H + 4, tz + 4, 20); box(tx, H + 2, tz + 5, tx + 1, H + 3, tz + 5, 9); const hz = tz + 6, hx = tx + .5, hy = H + 2.5;
          for (const a0 of [90, 210, 330]) { const r = a0 * Math.PI / 180; for (let k = 0; k <= 36; k++) { const x = Math.round(hx + Math.cos(r) * k), y = Math.round(hy + Math.sin(r) * k), w = k < 24 ? 1 : 0; box(x, y, hz, x + w, y, hz, k > 30 ? 18 : 20); } }
          box(tx, H + 1, hz, tx + 1, H + 4, hz, 9); tg('turbines', tx - 1, b, tz - 3, tx + 2, H + 40, hz); }
        // a radio mast on a peak
        { const tx = 400, tz = 70, b = HM[tx + tz * NX]; for (let y = 0; y < 30; y++) { const s = y < 20 ? 2 : 1; for (const [a, c] of [[-s, -s], [s, -s], [-s, s], [s, s]]) setB(tx + a, b + y, tz + c, 10); if (y % 5 === 0) box(tx - s, b + y, tz - s, tx + s, b + y, tz + s, 10); } box(tx, b + 30, tz, tx, b + 38, tz, 10); setB(tx, b + 39, tz, 22); }
        for (let n = 0; n < 700; n++) { const x = ri(30, 480), z = ri(30, 480); let inZ = false; for (const r of zones) if (x > r[0] - 6 && x < r[2] + 6 && z > r[1] - 6 && z < r[3] + 6) inZ = true; const dl = ((x - lake[0]) / lake[2]) ** 2 + ((z - lake[1]) / lake[3]) ** 2; if (!inZ && dl > 1.4 && Math.abs(x - 200) > 8 && !(z > 286 && z < 302)) pine(x, z); }
        LM.pads.push({ k: 'tank', x: 70, z: 147, yaw: 0 }, { k: 'tank', x: 76, z: 147, yaw: 0 }, { k: 'car', x: 82, z: 147, yaw: 0 }, { k: 'heli', x: 116, z: 155, yaw: 0 }, { k: 'heli', x: 175, z: 118, yaw: 0 }, { k: 'jet', x: 43, z: 145, yaw: 0 }, { k: 'jet', x: 43, z: 122, yaw: 0 });
        LM.spawn = [104, 0, 146, 0];
      } else {
        // the quarry: high desert ground, mesas round the edge, a dry canyon, a terraced open pit with water at the bottom
        const GS = 24, pit = [300, 262], town = [70, 285, 145, 435], strip = [188, 380, 208, 492];
        for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) { const ex = Math.min(x, NX - 1 - x, z, NZ - 1 - z), edge = sm(1 - ex / 60);
          let h = GS + Math.floor(edge * (24 + vn(x, z, 25, 4) * 10) + vn(x, z, 30, 1) * 2 * (1 - edge));
          for (const [bx, bz, br] of [[118, 150, 30], [430, 400, 24], [250, 440, 18]]) { const d = Math.hypot(x - bx, z - bz) + vn(x, z, 9, 7) * 6; if (d < br) h = Math.max(h, GS + 22); else if (d < br + 4) h = Math.max(h, GS + Math.round(22 * (br + 4 - d) / 4)); }
          const cw = Math.abs(x - 162 - Math.sin(z / 40) * 6); if (cw < 13 && ex > 20) h = Math.min(h, Math.round(lp(10, GS, sm((cw - 7) / 6))));
          const dp = Math.hypot(x - pit[0], (z - pit[1]) * 1.15); if (dp < 98) h = Math.min(h, Math.max(2, GS - 4 * Math.ceil((98 - dp) / 13)));
          const fz = Math.max(rect(x, z, town), rect(x, z, strip)); if (fz > 0 && dp >= 98) h = Math.round(lp(h, GS, fz));
          colH(x, z, h, h <= 5 ? 16 : h > GS + 3 || (dp < 98 && h < GS) ? 27 : 2, h > GS + 3 || dp < 98 ? 27 : 2, 27); }
        for (let z = strip[1]; z <= strip[3]; z++) for (let x = strip[0]; x <= strip[2]; x++) setB(x, GS - 1, z, 4);
        for (let x = 60; x <= 300; x++) for (let z = 296; z <= 301; z++) if (HM[x + z * NX] === GS) setB(x, GS - 1, z, 16);
        // the rail line on a wooden trestle over the canyon, with a train on it
        { const RZ = 140; for (let x = 30; x <= 480; x++) { if (x % 2 === 0) box(x, GS, RZ - 3, x, GS, RZ + 3, 24); setB(x, GS + 1, RZ - 2, 10); setB(x, GS + 1, RZ + 2, 10); }
          for (let x = 140; x <= 186; x += 4) { const g = HM[x + RZ * NX]; if (g < GS) { box(x, g, RZ - 3, x, GS - 1, RZ - 3, 24); box(x, g, RZ + 3, x, GS - 1, RZ + 3, 24); for (let y = g; y < GS - 1; y += 3) line(x, y, RZ - 3, x, Math.min(GS - 1, y + 3), RZ + 3, 24); } }
          tg('trestle', 140, 8, RZ - 3, 186, GS + 1, RZ + 3);
          const car = (x0, m, load) => { box(x0, GS + 2, RZ - 3, x0 + 12, GS + 2, RZ + 3, 10); for (const a of [1, 10]) for (const b of [-3, 3]) box(x0 + a, GS + 1, RZ + b, x0 + a + 1, GS + 2, RZ + b, 17); box(x0, GS + 3, RZ - 3, x0 + 12, GS + 7, RZ + 3, m); box(x0 + 1, GS + 4, RZ - 2, x0 + 11, GS + 7, RZ + 2, load); };
          car(196, 23, 23); car(210, 23, 23); car(224, 23, 0);
          { const x0 = 238; box(x0, GS + 2, RZ - 3, x0 + 16, GS + 2, RZ + 3, 10); box(x0, GS + 3, RZ - 3, x0 + 6, GS + 10, RZ + 3, 10); box(x0 + 1, GS + 7, RZ - 3, x0 + 5, GS + 9, RZ + 3, 8); box(x0 + 7, GS + 3, RZ - 2, x0 + 16, GS + 8, RZ + 2, 10); box(x0 + 13, GS + 9, RZ - 1, x0 + 14, GS + 12, RZ, 17); box(x0, GS + 3, RZ - 3, x0 + 16, GS + 3, RZ + 3, 18); box(x0 + 16, GS + 5, RZ - 1, x0 + 17, GS + 6, RZ, 22); } }
        // the crusher plant on the rim: a tall steel hall, a hopper, silos, a conveyor down into the pit
        { const top = building(355, 120, 30, 24, 3, 9, 7, { floor: 9, plain: 1, base: GS }); box(362, top + 1, 126, 376, top + 6, 136, 23); box(364, top + 2, 128, 374, top + 6, 134, 0); tg('crusher', 355, GS, 120, 384, top + 6, 143);
          for (const sx of [392, 404, 416]) { disc(sx, 128, 5, GS, GS + 20, 9, 0, 9); for (let y = GS + 2; y < GS + 20; y += 5) disc(sx, 128, 5, y, y, 10, 0); tg('crusher', sx - 5, GS, 123, sx + 5, GS + 20, 133); }
          const ey = HM[300 + 195 * NX] + 1; line(352, top - 2, 140, 300, ey, 195, 17, 2); for (let i = 0; i <= 12; i++) { const x = Math.round(352 - 52 * i / 12), z = Math.round(140 + 55 * i / 12), y = Math.round(top - 2 - (top - 2 - ey) * i / 12), g = HM[x + z * NX]; if (y - 1 > g) box(x, g, z, x, y - 1, z, 10); } }
        // on the terraces: explosive crates, big dump trucks, a drill rig
        for (let n = 0; n < 16; n++) { const a = n / 16 * TAU + .3, r = 30 + (n % 4) * 15, x = Math.round(pit[0] + Math.cos(a) * r), z = Math.round(pit[1] + Math.sin(a) * r / 1.15), g = HM[x + z * NX]; if (g <= 5) continue;
          if (n % 3 === 0) { box(x, g, z, x + 2, g + 1, z + 2, 11); setB(x + 1, g + 2, z + 1, 11); }
          else if (n % 5 === 1) { box(x, g + 1, z, x + 7, g + 3, z + 13, 19); box(x + 1, g + 4, z + 1, x + 6, g + 6, z + 4, 19); box(x + 2, g + 5, z, x + 5, g + 6, z, 8); box(x + 1, g + 4, z + 6, x + 6, g + 4, z + 12, 23); for (const b of [2, 10]) { box(x - 1, g, z + b, x, g + 2, z + b + 2, 17); box(x + 7, g, z + b, x + 8, g + 2, z + b + 2, 17); } } }
        { const x = 255, z = 222, g = HM[x + z * NX]; box(x, g, z, x + 4, g + 2, z + 4, 19); box(x + 2, g + 3, z + 2, x + 2, g + 18, z + 2, 10); box(x + 1, g + 18, z + 1, x + 3, g + 19, z + 3, 19); }
        // a giant bucket-wheel digger on the west terraces: crawlers, a yellow body, a lattice boom out over the pit, a wheel of buckets, a counterweight
        { const x0 = 214, z0 = 254, g = HM[x0 + 6 + (z0 + 8) * NX]; for (const b of [0, 13]) box(x0, g, z0 + b, x0 + 22, g + 2, z0 + b + 3, 17); box(x0 + 1, g + 3, z0, x0 + 21, g + 3, z0 + 16, 10);
          box(x0 + 3, g + 4, z0 + 2, x0 + 19, g + 13, z0 + 14, 19); box(x0 + 5, g + 14, z0 + 4, x0 + 12, g + 18, z0 + 9, 19); box(x0 + 6, g + 15, z0 + 3, x0 + 11, g + 17, z0 + 3, 8); box(x0 + 14, g + 14, z0 + 7, x0 + 15, g + 26, z0 + 8, 10);
          const by = g + 12, bz = z0 + 8; for (const dz of [-2, 2]) for (const dy of [0, 3]) line(x0 + 19, by + dy, bz + dz, x0 + 52, by + dy - 10, bz + dz, 10); for (let k = 0; k <= 33; k += 3) line(x0 + 19 + k, by - k * .3 | 0, bz - 2, x0 + 19 + k, (by + 3 - k * .3) | 0, bz + 2, 10);
          line(x0 + 15, g + 26, bz, x0 + 50, by - 6, bz, 10); const wx = x0 + 54, wy = by - 10; for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180; for (const dz of [-1, 1]) setB(Math.round(wx + Math.cos(r) * 8), Math.round(wy + Math.sin(r) * 8), bz + dz, 10); }
          for (let a = 0; a < 360; a += 30) { const r = a * Math.PI / 180, bx2 = Math.round(wx + Math.cos(r) * 9), by2 = Math.round(wy + Math.sin(r) * 9); box(bx2 - 1, by2 - 1, bz - 2, bx2 + 1, by2 + 1, bz + 2, 23); line(wx, wy, bz, wx + Math.cos(r) * 8, wy + Math.sin(r) * 8, bz, 10); }
          line(x0 + 3, g + 12, bz, x0 - 14, g + 16, bz, 10); line(x0 + 15, g + 26, bz, x0 - 12, g + 17, bz, 10); box(x0 - 18, g + 12, bz - 3, x0 - 12, g + 18, bz + 3, 7); tg('excavator', x0 - 18, g, z0, wx + 10, g + 27, z0 + 16); }
        // two oil derricks on the east flats, with fuel barrels round their feet
        for (const [dx, dz] of [[440, 236], [446, 318]]) { const g = HM[dx + dz * NX], H = 42; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) line(dx + sx * 5, g, dz + sz * 5, dx + sx, g + H, dz + sz, 10);
          for (let y = 4; y < H; y += 5) { const s = Math.round(5 - 4 * y / H); for (const [a, b, c, d] of [[-s, -s, s, -s], [-s, s, s, s], [-s, -s, -s, s], [s, -s, s, s]]) line(dx + a, g + y, dz + b, dx + c, g + y, dz + d, 10); }
          box(dx - 2, g + H, dz - 2, dx + 2, g + H + 1, dz + 2, 18); box(dx - 6, g, dz - 6, dx + 6, g, dz + 6, 7); for (const [a, b] of [[7, 0], [7, 3], [-8, 2], [3, 7]]) box(dx + a, g, dz + b, dx + a + 1, g + 1, dz + b + 1, 11); tg('derricks', dx - 6, g, dz - 6, dx + 6, g + H + 1, dz + 6); }
        // the frontier town: false-front stores with porches, a water tower, a little church
        for (let n = 0; n < 8; n++) { const side = n % 2, x0 = side ? 108 : 76, z0 = 302 + Math.floor(n / 2) * 32 + (side ? 6 : 0), w = 14, d = 16, f = ri(1, 2), wm = n % 3 ? 24 : 12;
          const top = building(x0, z0, w, d, f, wm, 5, { floor: 5, base: GS, roof: 24 }), fx = side ? x0 : x0 + w - 1; box(fx, top + 1, z0, fx, top + 4, z0 + d - 1, wm); box(fx, top + 2, z0 + 3, fx, top + 3, z0 + d - 4, [18, 21, 20, 19][n % 4]);
          const px = side ? x0 - 3 : x0 + w + 2; box(Math.min(px, fx), GS + 4, z0, Math.max(px, fx), GS + 4, z0 + d - 1, 24); for (const b of [0, d - 1]) box(px, GS, z0 + b, px, GS + 3, z0 + b, 24); box(px, GS, z0 + 2, px, GS, z0 + d - 3, 24); }
        for (const [a, b] of [[0, 0], [6, 0], [0, 6], [6, 6]]) box(124 + a, GS, 284 + b, 124 + a, GS + 12, 284 + b, 24); disc(127, 287, 5, GS + 13, GS + 19, 24, 0, 24); for (let k = 0; k < 4; k++) disc(127, 287, 4 - k, GS + 20 + k, GS + 20 + k, 24, 24);
        { const cx = 126, cz = 330, top = building(cx, cz, 12, 18, 1, 12, 7, { floor: 5, roof: 13, base: GS }); box(cx + 4, GS, cz + 17, cx + 7, top + 12, cz + 21, 12); box(cx + 5, GS + 1, cz + 18, cx + 6, top + 11, cz + 20, 0); box(cx + 5, GS, cz + 21, cx + 6, GS + 2, cz + 21, 0); box(cx + 5, top + 12, cz + 19, cx + 6, top + 15, cz + 19, 24); box(cx + 4, top + 14, cz + 19, cx + 7, top + 14, cz + 19, 24); }
        for (let n = 0; n < 70; n++) { const x = ri(40, 470), z = ri(40, 470), g = HM[x + z * NX]; if (g !== GS || getB(x, g, z) || Math.hypot(x - pit[0], z - pit[1]) < 104 || (x >= strip[0] - 3 && x <= strip[2] + 3 && z >= strip[1] - 3) || (x >= town[0] - 4 && x <= town[2] + 4 && z >= town[1] - 4 && z <= town[3] + 4) || Math.abs(z - 140) < 6) continue;
          const k = ri(0, 2); if (k === 0) { box(x, g, z, x, g + ri(3, 6), z, 21); setB(x - 1, g + 2, z, 21); box(x - 1, g + 3, z, x - 1, g + 4, z, 21); setB(x + 1, g + 3, z, 21); box(x + 1, g + 4, z, x + 1, g + 5, z, 21); } else if (k === 1) box(x, g, z, x + 1, g + 1, z + 1, 23); else { box(x, g, z, x, g + 1, z, 24); box(x - 1, g + 1, z, x + 1, g + 1, z, 24); } }
        LM.pads.push({ k: 'tank', x: 66, z: 148, yaw: Math.PI / 2 }, { k: 'tank', x: 66, z: 154, yaw: Math.PI / 2 }, { k: 'truck', x: 66, z: 160, yaw: Math.PI / 2 }, { k: 'heli', x: 175, z: 80, yaw: 0 }, { k: 'heli', x: 90, z: 180, yaw: 0 }, { k: 'jet', x: 96, z: 240, yaw: 0 }, { k: 'jet', x: 102, z: 240, yaw: 0 });
        LM.spawn = [62, 0, 150, Math.PI / 2];
      }
      expand();
      for (const p of LM.pads) p.y = p.k === 'boat' ? SEA : topAt(p.x, p.z, 60);
      LM.tall = 0; LM.spawn[1] = topAt(LM.spawn[0], LM.spawn[2], 60); LM.cnt = {}; for (const id in LM.tg) LM.cnt[id] = countTarget(id);
    }
  }
  function countTarget(id) { let n = 0; for (const b of LM.tg[id]) for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) { const base = NX * (z + NZ * y); for (let x = b[0]; x <= b[3]; x++) { const m = W[base + x]; if (m && !TER[m]) n += SUB.size && SUB.has(base + x) ? pc27(SUB.get(base + x)) / 27 : 1; } } return Math.round(n); }
