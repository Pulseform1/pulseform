  /* ===== the battle ===== */
  let B = null;
  const NB_W = 41, NB_H = 24, BK = 32;                 // zombie buckets (32px) for crowding and area hits
  const bHead = new Int32Array(NB_W * NB_H), bNext = new Int32Array(4000);
  const solid = (cx, cy) => { if (cy < 0 || cy >= GH) return true; if (cx >= GW) return !B.ent[cy]; if (cx < 0) return B.grid[cy * GW] !== 1; const i = cy * GW + cx; return B.grid[i] !== 1 || B.bar[i] > 0; };
  const wallAt = (x, y) => { const cx = Math.floor(x / CELL), cy = Math.floor((y - TOP) / CELL); if (cx >= GW) return !(cy >= 0 && cy < GH && B.ent[cy]); return cx < 0 || cy < 0 || cy >= GH || B.grid[cy * GW + cx] !== 1; };
  function los(x0, y0, x1, y1) {
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy), n = Math.ceil(d / 14);
    for (let i = 1; i < n; i++) if (wallAt(x0 + dx * i / n, y0 + dy * i / n)) return false;
    return true;
  }
  const cellC = (cx, cy) => [cx * CELL + CELL / 2, TOP + cy * CELL + CELL / 2];

  function newBattle(o) {
    const map = MAPS[o.map], grid = new Uint8Array(GW * GH);
    for (const [x, y, w, h] of map.rects) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < GW && j < GH) grid[j * GW + i] = 1;
    const ent = []; for (let j = 0; j < GH; j++) ent[j] = grid[j * GW + GW - 1] === 1;
    const bands = []; let s = -1; for (let j = 0; j <= GH; j++) { if (j < GH && ent[j]) { if (s < 0) s = j; } else if (s >= 0) { bands.push([s, j - 1]); s = -1; } }
    const tw = o.twist || {}, baseMax = 20 + tr('base');
    B = {
      o, map, zone: ZONES[o.zone || 0], grid, ent, bands, bar: new Float32Array(GW * GH), occ: new Int16Array(GW * GH).fill(-1),
      dist: new Float32Array(GW * GH), fdx: new Float32Array(GW * GH), fdy: new Float32Array(GW * GH),
      zs: [], units: [], bars: [], tr: [], shells: [], fx: [], spits: [], pops: [], decals: [], crate: null, crateT: 22,
      cash: (o.cash ?? 1500) + tr('cash') + (tw.start || 0), kills: 0, earned: 0, baseHp: baseMax, baseMax,
      wave: 0, waves: o.waves, queue: [], spawnT: 0, spawnGap: .1, state: 'break', breakT: 4, t: 0, freezeT: 0,
      abil: Object.fromEntries(ABIL.map(a => [a.id, { cd: 0, used: false }])), sel: null, selU: null, hover: null,
      speed: S.speed || 1, tw, bmul: (1 + tr('bounty')) * (tw.cash || 1), udmg: (1 + tr('dmg')) * (tw.udmg || 1), uhp: (1 + tr('hp')) * (tw.uhp || 1),
      cool: 1 - tr('cool'), bought: {}, bossDown: 0, bruteDown: 0, over: null, shakeT: 0, msg: null,
    };
    // maps with more than one way into the base start with extra cash: there is more to cover
    let exits = 0; for (let j = 0; j < GH; j++) if (grid[j * GW] === 1 && (j === 0 || grid[(j - 1) * GW] !== 1)) exits++;
    if (exits > 1) B.cash = Math.round(B.cash * (1 + .4 * (exits - 1)));
    B.floorCv = null;   // the floor layer is painted once (30-art) and blood is stamped onto it
    flow();
    return B;
  }

  /* ---------- flow field: every floor cell knows the cheapest way to the base; soldiers and barricades cost extra ---------- */
  function flow() {
    const n = GW * GH, dist = B.dist, done = new Uint8Array(n); dist.fill(1e9);
    for (let j = 0; j < GH; j++) if (B.grid[j * GW] === 1) dist[j * GW] = 0;
    const cost = i => 1 + (B.occ[i] >= 0 ? 1.5 : 0) + (B.bar[i] > 0 ? 30 : 0);
    for (;;) {
      let bi = -1, bd = 1e9; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < bd) { bd = dist[i]; bi = i; }
      if (bi < 0) break; done[bi] = 1;
      const cx = bi % GW, cy = (bi / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const k = y * GW + x; if (B.grid[k] !== 1 || done[k]) continue;
        if (dx && dy && (B.grid[cy * GW + x] !== 1 || B.grid[y * GW + cx] !== 1)) continue;
        const nd = bd + cost(k) * (dx && dy ? 1.42 : 1); if (nd < dist[k]) dist[k] = nd;
      }
    }
    // each cell points at its best neighbour
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
      const i = cy * GW + cx; if (B.grid[i] !== 1) continue;
      let bd = dist[i], bx = cx === 0 ? -1 : 0, by = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= GW || y >= GH) continue;
        const k = y * GW + x; if (B.grid[k] !== 1) continue; if (dx && dy && (B.grid[cy * GW + x] !== 1 || B.grid[y * GW + cx] !== 1)) continue;
        if (dist[k] < bd - 1e-4) { bd = dist[k]; bx = dx; by = dy; }
      }
      const l = Math.hypot(bx, by) || 1; B.fdx[i] = bx / l; B.fdy[i] = by / l;
    }
  }

  /* ---------- waves ---------- */
  function waveMix(w) {
    const o = B.o, L = o.L, tw = B.tw, mix = Object.assign({ walker: 10 }, L >= 2 ? { runner: 3 } : {}, L >= 4 && w >= 2 ? { armored: 2 } : {}, L >= 6 ? { spitter: 1.4 } : {}, L >= 8 ? { boomer: 1.4 } : {}, tw.mix || {});
    if (tw.mix) for (const k in mix) if (!(k in tw.mix)) delete mix[k];
    const n = Math.round((12 + w * 18) * o.count * (tw.count || 1));
    const tot = Object.values(mix).reduce((a, b) => a + b, 0), list = [];
    for (let i = 0; i < n; i++) { let r = R() * tot; for (const k in mix) { r -= mix[k]; if (r <= 0) { list.push(k); break; } } }
    const brutes = (L >= 3 && w >= 3 ? Math.floor(w / 3 + L / 6) : 0) * (tw.brutes || 1);
    for (let i = 0; i < brutes; i++) list.splice(Math.floor(R() * list.length * .8) + Math.floor(list.length * .2), 0, 'brute');
    if (o.endless ? w % 10 === 0 : o.boss && w === B.waves) list.splice(Math.floor(list.length * .55), 0, 'boss');
    return list;
  }
  function startWave() {
    B.wave++; B.queue = waveMix(B.wave); B.state = 'fight';
    B.hpMul = B.o.hp * (.7 + .1 * (B.wave - 1)) * (B.tw.hp || 1) * (B.o.endless ? 1 + .05 * B.wave : 1);
    B.spawnGap = Math.max(.012, (8 + B.wave * 1.1) / B.queue.length);
    for (const u of B.units) u.hp = Math.min(u.max, u.hp + u.max * .5);
    banner(B.o.endless || B.wave < B.waves ? 'WAVE ' + B.wave : 'FINAL WAVE', B.queue.includes('boss') ? 'A BOSS IS COMING' : '');
    K.sfx(180, .5, 'sawtooth', .07, -60); K.sfx(240, .5, 'sawtooth', .05, -80, .15);
  }
  function banner(a, b) { B.msg = { a, b, t: 0 }; }
  function spawnZombie(type) {
    const d = ZOMBIES[type], band = pick(B.bands), y0 = TOP + band[0] * CELL + d.r + 2, y1 = TOP + (band[1] + 1) * CELL - d.r - 2;
    const hp = d.hp * B.hpMul;
    B.zs.push({ t: type, d, x: GW * CELL + 10 + R() * 70, y: lp(y0, y1, R()), vx: 0, vy: 0, hp, max: hp, r: d.r, sp: d.sp * (.85 + R() * .3), atk: 0, spitT: R() * 2, hitT: 0, dead: false, ph: R() * TAU, fd: 999, band, tgt: null });
  }

  /* ---------- soldiers ---------- */
  const priceOf = d => Math.round(d.cost * Math.pow(1.18, B.units.filter(u => u.d === d).length));
  const canPlace = (cx, cy) => cx >= 0 && cy >= 0 && cx < GW - 4 && cy < GH && B.grid[cy * GW + cx] === 1 && B.occ[cy * GW + cx] < 0 && !(B.bar[cy * GW + cx] > 0);
  function placeUnit(d, cx, cy, free) {
    if (!canPlace(cx, cy)) return false;
    const price = priceOf(d);
    if (!free && B.cash < price) return false;
    if (!free) B.cash -= price;
    const [x, y] = cellC(cx, cy), hp = d.hp * B.uhp;
    const u = { d, lv: 1, x, y, cx, cy, hp, max: hp, cd: .2, tgt: null, ang: Math.PI, spin: 0, flash: 0, kills: 0, spent: price, r: d.tank ? 21 : d.kind === 'melee' ? 16 : 14, recoil: 0, swing: 0, bob: R() * 5 };
    B.units.push(u); B.occ[cy * GW + cx] = 1; flow();
    K.sfx(520, .08, 'triangle', .1); K.sfx(780, .1, 'triangle', .08, 0, .06);
    puff(x, y, '#ffffff', 8);
    return u;
  }
  function removeUnit(u, died) {
    const i = B.units.indexOf(u); if (i < 0) return; B.units.splice(i, 1); B.occ[u.cy * GW + u.cx] = -1;
    if (B.selU === u) B.selU = null; flow();
    if (died) { K.sfx(120, .35, 'sawtooth', .1, -60); K.noise(.25, .12, 300); blood(u.x, u.y, 14, true); B.fx.push({ k: 'down', x: u.x, y: u.y, t: 0, T: 1.2, d: u.d }); }
  }
  function upgradeUnit(u) {
    if (u.lv >= MAXLV) return false; const c = upCost(u.d, u.lv); if (B.cash < c) return false;
    B.cash -= c; u.spent += c; u.lv++; const m = u.d.hp * B.uhp * lvHp(u.lv); u.max = m; u.hp = m;
    K.chime(523 + u.lv * 60, [0, 4, 7]); B.fx.push({ k: 'lvl', x: u.x, y: u.y, t: 0, T: .8 }); return true;
  }
  function sellUnit(u) { B.cash += Math.round(u.spent * .5); removeUnit(u); K.sfx(900, .08, 'square', .06); K.sfx(700, .08, 'square', .06, 0, .06); }
  function placeBarricade(cx, cy) {
    const a = ABY.barricade, st = B.abil.barricade, c = a.cost * (1 + .25 * B.bars.length);
    if (!canPlace(cx, cy) || cx < 1 || st.cd > 0 || B.cash < c || B.bars.length >= 6) return false;
    B.cash -= c; const hp = 900 * B.o.hp; const b = { cx, cy, hp, max: hp, i: cy * GW + cx }; B.bars.push(b); B.bar[b.i] = hp; flow();
    st.cd = a.cd; if (!K.bot && !B.o.sim) S.stats.barricades++; K.noise(.12, .12, 1200); K.sfx(200, .12, 'square', .08);
    // push any zombie standing in it back out
    const [x, y] = cellC(cx, cy); for (const z of B.zs) if (Math.abs(z.x - x) < CELL / 2 + z.r && Math.abs(z.y - y) < CELL / 2 + z.r) { z.x = x + CELL / 2 + z.r + 1; }
    return true;
  }

  /* ---------- damage ---------- */
  function hurt(z, dmg, u) {
    if (z.dead) return; if (z.d.armor) dmg = Math.max(dmg * .3, dmg - z.d.armor);
    z.hp -= dmg; z.hitT = .09; if (u) u.dealt = (u.dealt || 0) + dmg;
    if (z.hp <= 0) killZ(z, u);
  }
  function killZ(z, u, quiet) {
    if (z.dead) return; z.dead = true;
    const cash = Math.round(z.d.cash * B.bmul); B.cash += cash; B.earned += cash; B.kills++; if (u) u.kills++;
    if (z.t === 'brute') { B.bruteDown++; K.sfx(90, .3, 'sawtooth', .1, -40); }
    if (z.t === 'boss') { B.bossDown++; K.shake(18); K.sfx(60, .9, 'sawtooth', .15, -30); banner('BOSS DOWN!', '+' + fmt(cash)); blood(z.x, z.y, 40, true); }
    blood(z.x, z.y, z.t === 'brute' ? 12 : z.t === 'boss' ? 30 : 4, z.t !== 'walker' && z.t !== 'runner');
    if (B.pops.length < 26 || z.t !== 'walker') B.pops.push({ x: z.x, y: z.y - 8, s: fmt(cash), t: 0, big: cash >= 300 });
    if (z.d.boom && !quiet) boom(z.x, z.y, z.d.boom, z.d.boomDmg * B.o.hp);
    if (B.decals.length < 400) B.decals.push({ x: z.x, y: z.y, r: z.r, t: 0, col: z.d.dark, rot: R() * TAU });
    if (R() < .25) K.sfx(140 + R() * 80, .06, 'square', .03, -40);
  }
  // a boomer bursting: hurts soldiers and barricades
  function boom(x, y, r, dmg) {
    B.fx.push({ k: 'boom', x, y, r, t: 0, T: .45, col: '#d7e05a' }); K.noise(.3, .16, 200); K.shake(5);
    for (const u of B.units.slice()) if (Math.hypot(u.x - x, u.y - y) < r + u.r) hitUnit(u, dmg);
    for (const b of B.bars.slice()) { const [bx, by] = cellC(b.cx, b.cy); if (Math.hypot(bx - x, by - y) < r + 20) hitBar(b, dmg); }
  }
  function explode(x, y, r, dmg, u, col) {
    B.fx.push({ k: 'boom', x, y, r, t: 0, T: .4, col: col || '#ffb03a' });
    forNear(x, y, r + 30, z => { const d = Math.hypot(z.x - x, z.y - y); if (d < r + z.r) hurt(z, dmg * (1 - .5 * d / (r + z.r)), u); });
    scorch(x, y, r * .6);
  }
  function hitUnit(u, dmg) { u.hp -= dmg; u.flash = .1; if (u.hp <= 0) removeUnit(u, true); }
  function hitBar(b, dmg) {
    b.hp -= dmg; B.bar[b.i] = Math.max(.001, b.hp);
    if (b.hp <= 0) { B.bar[b.i] = 0; B.bars.splice(B.bars.indexOf(b), 1); flow(); const [x, y] = cellC(b.cx, b.cy); puff(x, y, '#a8794a', 16); K.noise(.3, .14, 500); }
  }
  // every live zombie near a point (through the buckets)
  function forNear(x, y, r, f) {
    const x0 = Math.max(0, Math.floor((x - r) / BK)), x1 = Math.min(NB_W - 1, Math.floor((x + r) / BK)), y0 = Math.max(0, Math.floor((y - r) / BK)), y1 = Math.min(NB_H - 1, Math.floor((y + r) / BK));
    for (let by = y0; by <= y1; by++) for (let bx = x0; bx <= x1; bx++) for (let i = bHead[by * NB_W + bx]; i >= 0; i = bNext[i]) { const z = B.zs[i]; if (z && !z.dead) f(z); }
  }
  function buckets() {
    bHead.fill(-1);
    for (let i = 0; i < B.zs.length && i < bNext.length; i++) { const z = B.zs[i]; const bx = cl(Math.floor(z.x / BK), 0, NB_W - 1), by = cl(Math.floor(z.y / BK), 0, NB_H - 1), k = by * NB_W + bx; bNext[i] = bHead[k]; bHead[k] = i; }
  }

  /* ---------- the horde moves ---------- */
  function moveZombies(dt) {
    const slow = B.freezeT > 0 ? .25 : 1;
    for (const z of B.zs) {
      if (z.dead) continue;
      z.hitT -= dt; z.ph += dt * 6;
      const cx = Math.floor(z.x / CELL), cy = Math.floor((z.y - TOP) / CELL);
      let dx = -1, dy = 0;
      if (cx < GW && cx >= 0 && cy >= 0 && cy < GH) { const i = cy * GW + cx; if (B.grid[i] === 1) { dx = B.fdx[i]; dy = B.fdy[i]; z.fd = B.dist[i]; } }
      else z.fd = 999;
      // touching a soldier: stop and bite
      let biting = null;
      for (const u of B.units) { const ddx = z.x - u.x, ddy = z.y - u.y, rr = z.r + u.r + 2; if (ddx * ddx + ddy * ddy < rr * rr) { biting = u; break; } }
      // a barricade in the way: smash it
      let bar = null;
      if (!biting && B.bars.length) {
        const nx = Math.floor((z.x + dx * (z.r + 6)) / CELL), ny = Math.floor((z.y + dy * (z.r + 6) - TOP) / CELL);
        if (nx >= 0 && ny >= 0 && nx < GW && ny < GH && B.bar[ny * GW + nx] > 0) bar = B.bars.find(b => b.i === ny * GW + nx);
      }
      if (z.d.boom && biting) { killZ(z, null); continue; }
      if (biting || bar) {
        z.atk += dt * slow;
        if (z.atk > .5) { const dmg = z.d.dps * .5 * B.o.hp * Math.sqrt(B.hpMul / B.o.hp); if (biting) hitUnit(biting, dmg); else hitBar(bar, dmg); z.atk = 0; }
        z.vx *= .5; z.vy *= .5;
      } else {
        const sp = z.sp * slow;
        z.vx = lp(z.vx, dx * sp, Math.min(1, dt * 8)); z.vy = lp(z.vy, dy * sp, Math.min(1, dt * 8));
      }
      // spitters lob at the nearest soldier in reach
      if (z.d.spit && B.units.length) {
        z.spitT -= dt * slow;
        if (z.spitT <= 0) {
          z.spitT = z.d.spitRate; let best = null, bd = z.d.spit;
          for (const u of B.units) { const d = Math.hypot(u.x - z.x, u.y - z.y); if (d < bd && los(z.x, z.y, u.x, u.y)) { bd = d; best = u; } }
          if (best) { B.spits.push({ x: z.x, y: z.y, u: best, t: 0, T: bd / 260, x0: z.x, y0: z.y, dmg: z.d.spitDmg * B.o.hp }); K.sfx(300, .08, 'sine', .04, -150); }
        }
      }
      z.x += z.vx * dt; z.y += z.vy * dt;
      // a zombie that has not moved for a while (wedged on a corner) is helped to the next cell on its way
      if ((z.wt = (z.wt || 0) + dt) > 5) {
        if (!biting && !bar && z.lx !== undefined && Math.hypot(z.x - z.lx, z.y - z.ly) < 8 && cx >= 0 && cx < GW && cy >= 0 && cy < GH) { const i = cy * GW + cx; const [nx, ny] = cellC(cl(cx + Math.round(B.fdx[i]), 0, GW - 1), cl(cy + Math.round(B.fdy[i]), 0, GH - 1)); if (B.grid[Math.floor((ny - TOP) / CELL) * GW + Math.floor(nx / CELL)] === 1) { z.x = nx; z.y = ny; } }
        z.wt = 0; z.lx = z.x; z.ly = z.y;
      }
    }
    buckets();
    // crowding: zombies push each other apart (this is what makes the horde pile up in the halls)
    for (let i = 0; i < B.zs.length; i++) {
      const z = B.zs[i]; if (z.dead) continue;
      const bx = cl(Math.floor(z.x / BK), 0, NB_W - 1), by = cl(Math.floor(z.y / BK), 0, NB_H - 1);
      for (let yy = Math.max(0, by - 1); yy <= Math.min(NB_H - 1, by + 1); yy++) for (let xx = Math.max(0, bx - 1); xx <= Math.min(NB_W - 1, bx + 1); xx++)
        for (let j = bHead[yy * NB_W + xx]; j >= 0; j = bNext[j]) {
          if (j <= i) continue; const o = B.zs[j]; if (o.dead) continue;
          const ddx = o.x - z.x, ddy = o.y - z.y, rr = z.r + o.r, d2 = ddx * ddx + ddy * ddy;
          if (d2 < rr * rr && d2 > 1e-4) {
            const d = Math.sqrt(d2), push = (rr - d) / d * .5, wz = o.r * o.r / (z.r * z.r + o.r * o.r);
            z.x -= ddx * push * wz * 1.6; z.y -= ddy * push * wz * 1.6; o.x += ddx * push * (1 - wz) * 1.6; o.y += ddy * push * (1 - wz) * 1.6;
          }
        }
    }
    // soldiers and walls push zombies out
    for (const z of B.zs) {
      if (z.dead) continue;
      for (const u of B.units) { const ddx = z.x - u.x, ddy = z.y - u.y, rr = z.r + u.r, d2 = ddx * ddx + ddy * ddy; if (d2 < rr * rr && d2 > 1e-4) { const d = Math.sqrt(d2); z.x = u.x + ddx / d * rr; z.y = u.y + ddy / d * rr; } }
      collideWalls(z);
      if (z.x < -z.r) { z.dead = true; z.gone = true; const h = z.t === 'boss' ? 10 : z.t === 'brute' ? 3 : 1; B.baseHp -= h; B.baseHit = .5; K.shake(6); K.sfx(110, .2, 'square', .1, -40); }
    }
  }
  function collideWalls(z) {
    if (z.x >= GW * CELL - 2) { const y0 = TOP + z.band[0] * CELL + z.r, y1 = TOP + (z.band[1] + 1) * CELL - z.r; z.y = cl(z.y, y0, y1); return; }
    const cx = Math.floor(z.x / CELL), cy = Math.floor((z.y - TOP) / CELL);
    // shoved right inside a wall by the crowd: pop out through the nearest open side
    if (solid(cx, cy)) {
      const rx = cx * CELL, ry = TOP + cy * CELL, opts = [[z.x - rx, -1, 0], [rx + CELL - z.x, 1, 0], [z.y - ry, 0, -1], [ry + CELL - z.y, 0, 1]].filter(o => !solid(cx + o[1], cy + o[2])).sort((a, b) => a[0] - b[0]);
      if (opts.length) { const [, ox, oy] = opts[0]; if (ox) z.x = ox < 0 ? rx - z.r - .5 : rx + CELL + z.r + .5; else z.y = oy < 0 ? ry - z.r - .5 : ry + CELL + z.r + .5; }
      else { let bi = -1, bd = 1e9; for (let k = 0; k < GW * GH; k++) if (B.grid[k] === 1 && !(B.bar[k] > 0)) { const [x, y] = cellC(k % GW, (k / GW) | 0), d = (x - z.x) ** 2 + (y - z.y) ** 2; if (d < bd) { bd = d; bi = k; } } if (bi >= 0) { const [x, y] = cellC(bi % GW, (bi / GW) | 0); z.x = x; z.y = y; } }
      return;
    }
    for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
      if (!solid(i, j)) continue;
      const rx = i * CELL, ry = TOP + j * CELL, px = cl(z.x, rx, rx + CELL), py = cl(z.y, ry, ry + CELL), ddx = z.x - px, ddy = z.y - py, d2 = ddx * ddx + ddy * ddy;
      if (d2 < z.r * z.r) {
        if (d2 > 1e-4) { const d = Math.sqrt(d2); z.x = px + ddx / d * z.r; z.y = py + ddy / d * z.r; }
        else { z.x += (z.x < rx + CELL / 2 ? -1 : 1) * 2; }
      }
    }
  }

  /* ---------- soldiers fight ---------- */
  function pickTarget(u, range) {
    let best = null, bf = 1e9;
    const r2 = range * range;
    for (const z of B.zs) {
      if (z.dead || z.x > GW * CELL + 4) continue; const dx = z.x - u.x, dy = z.y - u.y; if (dx * dx + dy * dy > r2) continue;
      const f = z.fd + (z.t === 'boss' ? -3 : 0); if (f < bf && los(u.x, u.y, z.x, z.y)) { bf = f; best = z; }
    }
    return best;
  }
  function inRange(u, z, range) { return z && !z.dead && (z.x - u.x) ** 2 + (z.y - u.y) ** 2 < range * range; }
  function muzzle(u) { const l = u.d.tank ? 30 : 22; return [u.x + Math.cos(u.ang) * l, u.y + Math.sin(u.ang) * l]; }
  function tracer(x0, y0, x1, y1, col, w) { if (B.tr.length < 160) B.tr.push({ x0, y0, x1, y1, t: 0, col: col || '#fff3a0', w: w || 2 }); }
  function wallHit(x0, y0, ang, range) { const n = Math.ceil(range / 12); for (let i = 1; i <= n; i++) { const x = x0 + Math.cos(ang) * i * 12, y = y0 + Math.sin(ang) * i * 12; if (wallAt(x, y)) return i * 12; } return range; }
  function rayHits(x0, y0, ang, range) {
    const cx = Math.cos(ang), cy = Math.sin(ang), out = [], lim = wallHit(x0, y0, ang, range);
    forNear(x0 + cx * lim / 2, y0 + cy * lim / 2, lim / 2 + 20, z => { const dx = z.x - x0, dy = z.y - y0, t = dx * cx + dy * cy; if (t < 0 || t > lim) return; const perp = Math.abs(dx * cy - dy * cx); if (perp < z.r + 2) out.push([t, z]); });
    out.sort((a, b) => a[0] - b[0]); return [out, lim];
  }
  function stepUnits(dt) {
    for (const u of B.units.slice()) {
      const d = u.d, dmg = d.dmg * lvDmg(u.lv) * B.udmg;
      u.cd -= dt; u.flash -= dt; u.recoil = Math.max(0, u.recoil - dt * 6); u.swing = Math.max(0, u.swing - dt * 4);
      if (d.kind === 'melee') {
        if (u.cd > 0) continue; let n = 0;
        forNear(u.x, u.y, d.range + 20, z => { if (n >= d.hits) return; if (Math.hypot(z.x - u.x, z.y - u.y) < d.range + z.r) { if (!n) u.ang = Math.atan2(z.y - u.y, z.x - u.x); hurt(z, dmg, u); n++; } });
        if (n) { u.cd = d.rate; u.swing = 1; K.sfx(600, .04, 'square', .03, -300); B.fx.push({ k: 'slash', x: u.x, y: u.y, a: u.ang, t: 0, T: .15 }); }
        continue;
      }
      if (!inRange(u, u.tgt, d.range) || (u.retarget = (u.retarget || 0) - dt) <= 0) { u.tgt = pickTarget(u, d.range); u.retarget = .4; }
      const z = u.tgt;
      if (d.kind === 'mini') u.spin = cl(u.spin + (z ? dt * 1.2 : -dt * .8), 0, 1);
      if (!z) continue;
      const want = Math.atan2(z.y - u.y, z.x - u.x); let da = (want - u.ang) % TAU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
      u.ang += cl(da, -dt * (d.tank ? 5 : 14), dt * (d.tank ? 5 : 14));
      if (Math.abs(da) > .35) continue;
      if (d.kind === 'flame') {
        const [mx, my] = muzzle(u); let hit = 0;
        forNear(u.x, u.y, d.range + 20, q => { const dx = q.x - u.x, dy = q.y - u.y, dist = Math.hypot(dx, dy); if (dist > d.range + q.r) return; let a = Math.atan2(dy, dx) - u.ang; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < d.arc) { hurt(q, dmg * dt, u); hit++; } });
        if (B.fx.length < 500) for (let i = 0; i < 2; i++) { const a = u.ang + (R() - .5) * d.arc * 1.3, s = 260 + R() * 120; B.fx.push({ k: 'fire', x: mx, y: my, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, T: d.range / s }); }
        if ((u.snd = (u.snd || 0) - dt) <= 0) { K.noise(.18, .05, 900); u.snd = .16; }
        continue;
      }
      if (u.cd > 0) continue;
      const [mx, my] = muzzle(u); u.recoil = 1; u.flashM = .05;
      if (d.kind === 'gun' || d.kind === 'mini') {
        hurt(z, dmg, u); tracer(mx, my, z.x + (R() - .5) * 6, z.y + (R() - .5) * 6, d.kind === 'mini' ? '#ffe27a' : '#fff3a0', 2);
        u.cd = d.kind === 'mini' ? d.rate * (1 + 3 * (1 - u.spin)) : d.rate;
        if (d.kind === 'mini') { if (R() < .5) K.sfx(150 + R() * 40, .04, 'square', .04, -60); } else { K.noise(.06, .07, 1800); K.sfx(220, .05, 'square', .04, -120); }
      } else if (d.kind === 'shot') {
        for (let p = 0; p < d.pellets; p++) { const a = u.ang + (R() - .5) * d.spread, [hits, lim] = rayHits(mx, my, a, d.range); const h = hits[0]; if (h) hurt(h[1], dmg, u); const L = h ? h[0] : lim; tracer(mx, my, mx + Math.cos(a) * L, my + Math.sin(a) * L, '#ffd27a', 1.5); }
        u.cd = d.rate; K.noise(.14, .12, 700); K.sfx(120, .1, 'square', .06, -60);
      } else if (d.kind === 'pierce') {
        const [hits, lim] = rayHits(mx, my, u.ang, d.range); let n = 0, end = lim;
        for (const [t, q] of hits) { hurt(q, dmg * (1 - n * .12), u); if (++n >= d.pierce) { end = t; break; } }
        tracer(mx, my, mx + Math.cos(u.ang) * end, my + Math.sin(u.ang) * end, '#ffffff', 3); u.cd = d.rate; K.noise(.12, .12, 2400); K.sfx(900, .12, 'square', .05, -700);
      } else if (d.kind === 'lob') {
        const tx = z.x + z.vx * .3, ty = z.y + z.vy * .3, dist = Math.hypot(tx - mx, ty - my);
        B.shells.push({ x0: mx, y0: my, x1: tx, y1: ty, t: 0, T: d.tank ? dist / 900 : .25 + dist / 700, dmg, r: d.splash, u, tank: d.tank });
        u.cd = d.rate; if (d.tank) { K.noise(.25, .16, 120); K.sfx(70, .3, 'sawtooth', .12, -30); K.shake(3); } else K.sfx(330, .12, 'sine', .07, -200);
      } else if (d.kind === 'chain') {
        let cur = z, px = mx, py = my; const hit = new Set(), pts = [[mx, my]];
        for (let n = 0; n < d.chain && cur; n++) {
          hurt(cur, dmg * (1 - n * .08), u); hit.add(cur); pts.push([cur.x, cur.y]); px = cur.x; py = cur.y; let nx = null, nd = 95;
          forNear(px, py, 95, q => { if (hit.has(q)) return; const dd = Math.hypot(q.x - px, q.y - py); if (dd < nd) { nd = dd; nx = q; } }); cur = nx;
        }
        B.fx.push({ k: 'zap', pts, t: 0, T: .18 }); u.cd = d.rate; K.sfx(1400, .1, 'sawtooth', .05, -1100); K.noise(.08, .05, 3000);
      }
    }
  }
  function stepShots(dt) {
    for (let i = B.shells.length - 1; i >= 0; i--) { const s = B.shells[i]; s.t += dt; if (s.t >= s.T) { B.shells.splice(i, 1); explode(s.x1, s.y1, s.r, s.dmg, s.u, s.tank ? '#ff8a2a' : '#c08aff'); K.noise(.22, s.tank ? .16 : .1, 220); if (s.tank) K.shake(4); } }
    for (let i = B.spits.length - 1; i >= 0; i--) { const s = B.spits[i]; s.t += dt; if (s.t >= s.T) { B.spits.splice(i, 1); if (B.units.includes(s.u)) { hitUnit(s.u, s.dmg); B.fx.push({ k: 'goo', x: s.u.x, y: s.u.y, t: 0, T: .4 }); } } }
    for (let i = B.tr.length - 1; i >= 0; i--) if ((B.tr[i].t += dt) > .07) B.tr.splice(i, 1);
    for (let i = B.fx.length - 1; i >= 0; i--) { const f = B.fx[i]; f.t += dt; if (f.k === 'fire') { f.x += f.vx * dt; f.y += f.vy * dt; } if (f.t > f.T) B.fx.splice(i, 1); }
    for (let i = B.pops.length - 1; i >= 0; i--) { const p = B.pops[i]; p.t += dt; p.y -= 34 * dt; if (p.t > .8) B.pops.splice(i, 1); }
  }

  /* ---------- abilities ---------- */
  function useAbility(id, x, y) {
    const a = ABY[id], st = B.abil[id]; if (!a || st.cd > 0 || (a.once && st.used) || !abilityOpen(a)) return false;
    if (id === 'grenade') {
      const fromX = 20, fromY = FIELD_B - 20;
      B.shells.push({ x0: fromX, y0: fromY, x1: x, y1: y, t: 0, T: .55, dmg: 170 * B.o.hp, r: 88, u: null, gren: true }); if (!K.bot && !B.o.sim) S.stats.grenades++; K.sfx(500, .2, 'sine', .06, -300);
    } else if (id === 'barricade') {
      const cx = Math.floor(x / CELL), cy = Math.floor((y - TOP) / CELL); if (!placeBarricade(cx, cy)) return false; return true;
    } else if (id === 'freeze') {
      B.freezeT = 6; K.flash('#bfefff', .5); K.chime(1046, [0, 7, 12, 19]); banner('FROZEN!', '');
    } else if (id === 'airstrike') {
      for (let i = 0; i < 8; i++) B.shells.push({ x0: x + 400, y0: y - 300, x1: x + (i - 3.5) * 48 + (R() - .5) * 16, y1: y + (R() - .5) * 60, t: 0, T: .6 + i * .07, dmg: 240 * B.o.hp, r: 72, u: null, air: true });
      B.fx.push({ k: 'jet', x, y, t: 0, T: 1.3 }); K.sfx(200, 1.2, 'sawtooth', .06, 300);
    } else if (id === 'nuke') {
      st.used = true; K.flash('#ffffff', 1); K.shake(26); K.noise(1.2, .25, 60);
      for (const z of B.zs) if (!z.dead && z.x < GW * CELL + 60) { if (z.t === 'boss') hurt(z, z.max / 3, null); else killZ(z, null, true); }
      banner('NUKE!', ''); return true;
    }
    st.cd = a.cd * B.cool; return true;
  }
  const abilityOpen = a => B.o.free || (B.o.unlockAll ? true : (S.cleared + 1 >= a.unlock));
  const unitOpen = d => B.o.free || S.cleared + 1 >= d.unlock;

  /* ---------- the step ---------- */
  function stepBattle(dt) {
    if (!B || B.over) return;
    B.t += dt; if (B.msg && B.o.sim) B.msg.t += dt; B.baseHit = Math.max(0, (B.baseHit || 0) - dt);
    for (const k in B.abil) B.abil[k].cd = Math.max(0, B.abil[k].cd - dt);
    B.freezeT = Math.max(0, B.freezeT - dt);
    if (B.state === 'break') { B.breakT -= dt; if (B.breakT <= 0) startWave(); }
    else if (B.state === 'fight') {
      if (B.queue.length) {
        B.spawnT -= dt;
        while (B.spawnT <= 0 && B.queue.length && B.zs.length < 800) { spawnZombie(B.queue.shift()); B.spawnT += B.spawnGap; }
        if (B.zs.length >= 800) B.spawnT = Math.max(B.spawnT, 0);   // held back by the cap: don't bank a burst
      } else if (!B.zs.length) {
        if (!B.o.endless && B.wave >= B.waves) return endBattle(true);
        B.state = 'break'; B.breakT = 7; const bonus = Math.round((400 + B.wave * 250) * B.bmul); B.cash += bonus; banner('WAVE ' + B.wave + ' CLEARED', '+' + fmt(bonus) + ' bonus'); K.chime(660);
      }
    }
    moveZombies(dt); stepUnits(dt); stepShots(dt);
    if (B.zs.some(z => z.dead)) { B.zs = B.zs.filter(z => !z.dead); buckets(); }
    for (let i = B.decals.length - 1; i >= 0; i--) if ((B.decals[i].t += dt) > 1.4) B.decals.splice(i, 1);
    // supply crates
    if (B.state === 'fight') { B.crateT -= dt; if (B.crateT <= 0 && !B.crate) dropCrate(); }
    if (B.crate) { B.crate.t += dt; if (B.crate.t > 14) B.crate = null; }
    if (B.baseHp <= 0) endBattle(false);
  }
  function dropCrate() {
    B.crateT = 28 + R() * 14; const cells = [];
    for (let cy = 0; cy < GH; cy++) for (let cx = 2; cx < 22; cx++) if (B.grid[cy * GW + cx] === 1 && B.occ[cy * GW + cx] < 0 && !(B.bar[cy * GW + cx] > 0)) cells.push([cx, cy]);
    if (!cells.length) return; const [cx, cy] = pick(cells), [x, y] = cellC(cx, cy); B.crate = { x, y, t: 0 }; K.sfx(880, .15, 'triangle', .06, 200);
  }
  function openCrate() {
    const c = B.crate; if (!c || c.t < .8) return false; B.crate = null; const r = R();
    if (r < .12 && !B.o.noMedal) { B.crateMedals = (B.crateMedals || 0) + 1; banner('SUPPLY DROP', '+1 MEDAL'); }
    else if (r < .4) { for (const k in B.abil) B.abil[k].cd = 0; banner('SUPPLY DROP', 'Abilities ready!'); }
    else { const v = Math.round((1500 + B.wave * 900) * B.bmul); B.cash += v; banner('SUPPLY DROP', '+' + fmt(v) + ' cash'); }
    K.chime(784, [0, 4, 7, 12]); puff(c.x, c.y, '#ffd23f', 18); return true;
  }

  // waves fully beaten: during a break the current wave is done
  const survived = () => Math.max(0, B.state === 'break' || B.over && B.over.win ? B.wave : B.wave - 1);
  function endBattle(win) {
    if (B.over) return;
    const o = B.o, st = !win ? 0 : B.baseHp >= B.baseMax * .8 ? 3 : B.baseHp >= B.baseMax * .4 ? 2 : 1;
    let medals = B.crateMedals || 0, first = false, best = false;
    if (!o.sim && !K.bot) {
      S.kills += B.kills; S.stats.brutes += B.bruteDown; S.stats.bosses += B.bossDown; S.stats.cash += B.earned;
      if (win) S.stats.wins++;
      if (o.level) {
        const prev = S.stars[o.L] || 0; if (st > prev) { medals += (st - prev) * 2; S.stars[o.L] = st; }
        if (win && o.L > S.cleared) { S.cleared = o.L; first = true; medals += 3; }
      } else if (o.endless) {
        const k = 'm' + o.map, pb = S.endless[k] || 0, sv = survived(); if (sv > pb) { S.endless[k] = sv; best = true; }
        medals += Math.floor(sv / 3);
      } else if (o.daily && win && o.day === dayKey() && (dailyInfo(), !S.daily.done)) { S.daily.done = true; medals += 10; }
      S.medals += medals;
      if (B.kills > S.bestRun) { S.bestRun = B.kills; best = true; }
      report(S.bestRun); K.save.best = Math.max(K.save.best || 0, S.bestRun); persist();
    }
    B.over = { win, stars: st, medals, first, best, t: 0 };
    if (win) { K.chime(523, [0, 4, 7, 12, 16]); } else { K.sfx(200, .8, 'sawtooth', .1, -150); K.sfx(150, 1, 'sawtooth', .08, -100, .3); }
  }
