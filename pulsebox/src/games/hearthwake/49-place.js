  /* ---------- everything that stands still, merged in blocks of tiles so a whole town is a few draw calls ----------
     Each block is built twice: with every detail for close up, plainer for far away. A block is built again when something in it changes. */
  const PL = { w: 5, h: 5, nx: 0, nz: 0, ch: [], dirty: new Set(), fires: [], smokes: [], glows: [], lampsOn: true };
  function placeInit() {
    if (PL.mat) { for (const c of PL.ch) dropChunk(c); } else { PL.uRise = { value: V4(0, 0, 0, 0) }; } PL.mat = shader(VS_PROP, FS_PROP, { uRise: PL.uRise }); PL.smat = shader(VS_FLAT, FS_FLAT, { uRise: PL.uRise }); PL.nx = Math.ceil(MW / PL.w); PL.nz = Math.ceil(MH / PL.h); PL.ch = []; PL.dirty.clear();
    for (let j = 0; j < PL.nz; j++) for (let i = 0; i < PL.nx; i++) { const c = { i: PL.ch.length, tiles: [], g: [null, null], m: null, s: null, stale: [true, true], lamps: [], fires: [], smokes: [], glows: [] }; for (let r = j * PL.h; r < Math.min(MH, (j + 1) * PL.h); r++) for (let q = i * PL.w; q < Math.min(MW, (i + 1) * PL.w); q++) c.tiles.push(r * MW + q); const a = c.tiles[0], b = c.tiles[c.tiles.length - 1]; c.box = new T3.Box3(V3(hexX(a) - 1.4, 0, hexZ(a) - 1.4), V3(hexX(b) + 2, 1.6, hexZ(b) + 1.4)); PL.ch.push(c); }
    TR.of = new Array(MN); for (let t = 0; t < MN; t++) treeTile(t); PL.lampsOn = true;
  }
  const chunkOf = t => Math.floor(rowOf(t) / PL.h) * PL.nx + Math.floor(colOf(t) / PL.w);
  function dropChunk(c) { for (const g of c.g) if (g) g.dispose(); if (c.m) { X.scene.remove(c.m); X.shs.remove(c.s); } c.g = [null, null]; c.m = c.s = null; }
  function touchProps(...ts) { for (const t of ts) { if (t < 0) continue; const c = PL.ch[chunkOf(t)]; if (c) c.stale = [true, true]; } PL.lampsOn = true; X.dirtySh = true; }
  // the whole land around a changed tile: ground, trees and buildings
  function touchTile(t) { if (t < 0 || !X || !LD.gm) return; if (!LD.all && !S.realms[VIEW()].seen[t]) { LD.late.add(t); return; } const L = within(t, 1); touchLand(t); for (const j of L) { treeTile(j); touchProps(j); } }
  const ctxFor = (r, t, dark) => { const F = FACS[S.realms[r].fac], si = ['timber', 'stone', 'clay'].indexOf(F.style); return { s: STYL[si], si, e: eraOf(r), c: F.c, c2: F.c2, R: rngFrom(t * 131 + 7), r, dark: !!dark }; };
  // all that stands on one tile
  function tileProps(t) {
    const M = S.map, R0 = S.realms[VIEW()]; if (!(R0.seen[t] || LD.all)) return; const y = isWater(M.terr[t]) ? 0 : hexY(t), at = f => B.at(hexX(t), y, hexZ(t), 0, 1, f);
    if (S.ward[t] === W_HEARTH) { const c = S.cities[S.own[t]]; at(() => hearthTile(ctxFor(c.r, t, false), t, c)); return; }
    if (S.won[t]) { const c = S.cities[S.own[t]]; at(() => wonderTile(ctxFor(c.r, t, S.dark[t]), t, S.won[t] - 1)); return; }
    if (S.ward[t]) { const c = S.cities[S.own[t]]; B.at(hexX(t), S.ward[t] === WARDI.harbour ? hexY(t) : y, hexZ(t), 0, 1, () => wardTileM(ctxFor(c.r, t, S.dark[t]), t, S.ward[t], S.tier[t], c)); return; }
    at(() => landProps(t));
  }
  function buildChunk(c, lod) {
    B.reset(); B.fine = lod === 0; B.lamps = []; const fires = [], smokes = [], glows = [], w = (x, y, z) => { const M = B.m; return [M[0] * x + M[1] * y + M[2] * z + M[9], M[3] * x + M[4] * y + M[5] * z + M[10], M[6] * x + M[7] * y + M[8] * z + M[11]]; }; B.fire = (x, y, z, s, g) => fires.push([...w(x, y, z), s * Math.hypot(B.m[0], B.m[6], B.m[3]), g ? 1 : 0]); B.smoke = (x, y, z, s, st) => smokes.push([...w(x, y, z), s, st ? 1 : 0]); B.glow = (x, y, z, s, col) => glows.push([...w(x, y, z), s, rgb(col)]);
    for (const t of c.tiles) { tileProps(t); }
    // plazas belong to the block of their lowest tile
    for (const q of S.cities) { if (!c.tiles.includes(q.t) && !within(q.t, 3).some(t => c.tiles.includes(t))) continue; const P = plazasOf(q); for (const p of P) { if (!c.tiles.includes(p[0]) || p.some(t => isWater(S.map.terr[t]))) continue; const x = (hexX(p[0]) + hexX(p[1]) + hexX(p[2])) / 3, z = (hexZ(p[0]) + hexZ(p[1]) + hexZ(p[2])) / 3; if (!(S.realms[VIEW()].seen[p[0]] || LD.all)) continue; const wet = rawY(x, z); plazaM(ctxFor(q.r, p[0], S.dark[p[0]]), x, z, Math.max(.035, wet), (p[0] * 7 + p[1]) % 4); } }
    if (c.g[lod]) c.g[lod].dispose(); c.g[lod] = B.i ? B.geo() : null; c.stale[lod] = false; c.lamps = B.lamps; c.fires = fires; c.smokes = smokes; c.glows = glows; B.lamps = null; B.fire = B.smoke = B.glow = null; if (c.g[lod] && !c.m) { c.m = new T3.Mesh(c.g[lod], PL.mat); c.m.frustumCulled = false; c.m.matrixAutoUpdate = false; c.m.renderOrder = 2; X.scene.add(c.m); c.s = new T3.Mesh(c.g[lod], PL.smat); c.s.frustumCulled = false; c.s.matrixAutoUpdate = false; X.shs.add(c.s); }
  }
  // builds what is in view and out of date, a little each frame, and shows the right version. all: finish everything now
  function placeStep(all) {
    const lod = CAM.d > (X.q > 2 ? 19 : X.q > 1 ? 15 : 11) ? 1 : 0, t0 = performance.now(); let made = false; for (const c of PL.ch) { const see = X.fr.intersectsBox(c.box); if (c.m) c.m.visible = c.s.visible = false; if (!see) continue; if (c.stale[lod] && (all || performance.now() - t0 < 14)) { buildChunk(c, lod); made = true; X.dirtySh = true; } const g = c.g[lod] || (c.stale[lod] ? c.g[1 - lod] : null); if (c.m && g) { c.m.geometry = c.s.geometry = g; c.m.visible = c.s.visible = true; } }
    if (made || PL.lampsOn) { PL.lampsOn = PL.ch.some(c => c.stale[lod] && X.fr.intersectsBox(c.box)); lampsNow(); } return made;
  }
  function lampsNow() { const L = []; PL.fires.length = PL.smokes.length = PL.glows.length = 0; for (const c of PL.ch) { for (const q of c.lamps) L.push([q[0], q[2], q[3], q[4][0] / 255 * q[5], q[4][1] / 255 * q[5], q[4][2] / 255 * q[5]]); PL.fires.push(...c.fires); PL.smokes.push(...c.smokes); PL.glows.push(...c.glows); } if (LD.extraLamps) L.push(...LD.extraLamps); drawLamps(L); }
