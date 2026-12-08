
  /* ================= the city ================= */
  const T = 64, MW = 104, MH = 104, WPX = MW * T, WPY = MH * T;
  const WATER = 0, ROAD = 1, WALK = 2, GRASS = 3, BLD = 4, PLAZA = 5, LOT = 6, GAS = 7;
  let tiles, rdir, city;   // rdir: 1 horizontal road, 2 vertical road, 3 crossing
  const tAt = (tx, ty) => tx < 0 || ty < 0 || tx >= MW || ty >= MH ? WATER : tiles[ty * MW + tx];
  const tileAt = (x, y) => tAt(Math.floor(x / T), Math.floor(y / T));
  const solidT = t => t === BLD || t === WATER;
  const walkable = t => t === WALK || t === PLAZA || t === GRASS || t === LOT || t === GAS;

  function genCity(seed) {
    const r = mulberry(seed), ri2 = (a, b) => Math.floor(a + r() * (b - a + 1));
    tiles = new Uint8Array(MW * MH).fill(GRASS); rdir = new Uint8Array(MW * MH);
    const LAND0 = 3, LAND1 = MW - 4;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (x < LAND0 || y < LAND0 || x > LAND1 || y > LAND1) tiles[y * MW + x] = WATER;
    const xs = [], ys = [];
    for (let x = LAND0 + 2; x < LAND1 - 6; x += ri2(9, 13)) xs.push(x);
    for (let y = LAND0 + 2; y < LAND1 - 6; y += ri2(9, 13)) ys.push(y);
    for (const x of xs) for (let y = LAND0; y <= LAND1; y++) for (const xx of [x, x + 1]) { tiles[y * MW + xx] = ROAD; rdir[y * MW + xx] |= 2; }
    for (const y of ys) for (let x = LAND0; x <= LAND1; x++) for (const yy of [y, y + 1]) { tiles[yy * MW + x] = ROAD; rdir[yy * MW + x] |= 1; }
    const bld = [], trees = [], props = [], lots = [], parking = [], shops = [];
    // blocks between the roads (and between the outer roads and the shore)
    const bx = [LAND0 - 2].concat(xs, [LAND1 + 1]), by = [LAND0 - 2].concat(ys, [LAND1 + 1]);
    for (let i = 0; i + 1 < bx.length; i++) for (let j = 0; j + 1 < by.length; j++) {
      const x0 = bx[i] + 2, x1 = bx[i + 1] - 1, y0 = by[j] + 2, y1 = by[j + 1] - 1;
      if (x1 - x0 < 2 || y1 - y0 < 2) continue;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || y === y0 || y === y1) tiles[y * MW + x] = WALK;
      // split the inside into lots
      const split = (lx, ly, lw, lh, d) => {
        if (lw <= 0 || lh <= 0) return;
        if (d < 3 && (lw > 7 || lh > 7) && r() < .9) {
          if (lw >= lh) { const k = ri2(3, lw - 3); split(lx, ly, k, lh, d + 1); split(lx + k, ly, lw - k, lh, d + 1); }
          else { const k = ri2(3, lh - 3); split(lx, ly, lw, k, d + 1); split(lx, ly + k, lw, lh - k, d + 1); }
          return;
        }
        lots.push({ x: lx, y: ly, w: lw, h: lh });
      };
      split(x0 + 1, y0 + 1, x1 - x0 - 1, y1 - y0 - 1, 0);
    }
    for (const L of lots) {
      const k = r(), set = t => { for (let y = L.y; y < L.y + L.h; y++) for (let x = L.x; x < L.x + L.w; x++) tiles[y * MW + x] = t; };
      const px = L.x * T, py = L.y * T, pw = L.w * T, ph = L.h * T;
      if (k < .62 || L.w * L.h > 60 && k < .8) {
        set(BLD);
        const hgt = .9 + r() * r() * 3.2, wall = pick2(r, ['#c98f6a', '#b9a58e', '#9aa6b6', '#d4c39a', '#a98aa0', '#8fa98a', '#c7b8a8', '#9a8a7a']);
        const roof = pick2(r, ['#7e8794', '#a35d4a', '#6e7f6a', '#8a7a9a', '#b8a27a', '#5f6b7d', '#9a6a5a', '#c4c0b6']);
        const det = []; for (let n = 0; n < 2 + L.w * L.h / 6; n++) det.push({ x: r(), y: r(), w: .08 + r() * .12, h: .08 + r() * .12, k: r() < .2 ? 'tank' : r() < .5 ? 'vent' : 'box' });
        bld.push({ x: px, y: py, w: pw, h: ph, hgt, wall, roof, det, glass: r() < .3, pad: hgt > 2.6 && r() < .5 });
      } else if (k < .76) {
        set(GRASS);
        for (let n = 0; n < L.w * L.h * .45; n++) trees.push({ x: px + 24 + r() * (pw - 48), y: py + 24 + r() * (ph - 48), r: 18 + r() * 12, c: pick2(r, ['#3f9a3a', '#4fae45', '#358a3a', '#5bb04a']) });
        if (L.w > 3 && L.h > 3) for (let x = L.x; x < L.x + L.w; x++) tiles[(L.y + (L.h >> 1)) * MW + x] = WALK;
      } else if (k < .87) {
        set(LOT);
        for (let y = L.y; y < L.y + L.h; y++) for (let x = L.x; x < L.x + L.w; x++) if (r() < .45) parking.push({ x: x * T + 32, y: y * T + 32, a: (r() < .5 ? 0 : Math.PI) + (L.w >= L.h ? Math.PI / 2 : 0) });
        if (r() < .5) props.push({ k: 'barrel', x: px + 20, y: py + 20, r: 12, hp: 40 });
      } else if (k < .95 || L.w < 3 || L.h < 3) {
        set(PLAZA);
        if (L.w >= 3 && L.h >= 3) props.push({ k: 'fountain', x: px + pw / 2, y: py + ph / 2, r: 34, solid: true });
      } else {
        set(GAS);
        const n = Math.min(4, Math.max(2, L.w - 1));
        for (let q = 0; q < n; q++) props.push({ k: 'pump', x: px + pw * (q + 1) / (n + 1), y: py + ph / 2, r: 14, hp: 60, solid: true });
      }
    }
    // shops: on the sidewalk in front of a building
    const fronts = [];
    for (const b of bld) {
      const tx0 = b.x / T, ty0 = b.y / T, tw = b.w / T, th = b.h / T;
      for (let x = tx0; x < tx0 + tw; x++) { if (tAt(x, ty0 - 1) === WALK && tAt(x, ty0 - 2) === ROAD) fronts.push({ b, x: x * T + 32, y: (ty0 - 1) * T + 32, side: 0 }); if (tAt(x, ty0 + th) === WALK && tAt(x, ty0 + th + 1) === ROAD) fronts.push({ b, x: x * T + 32, y: (ty0 + th) * T + 32, side: 2 }); }
    }
    const used = new Set(), placeShop = (kind, n) => { for (let tries = 0; n > 0 && tries < 400; tries++) { const f = fronts[Math.floor(r() * fronts.length)]; if (!f || used.has(f.b) || shops.some(s => hyp(s.x - f.x, s.y - f.y) < 1400)) continue; used.add(f.b); f.b.shop = kind; shops.push({ kind, x: f.x, y: f.y, b: f.b }); n--; } };
    placeShop('gun', 4); placeShop('spray', 3);
    // the road network: one node per crossing; traffic keeps right
    const nodes = []; const nid = {};
    for (let i = 0; i < xs.length; i++) for (let j = 0; j < ys.length; j++) { const n = { i, j, x: (xs[i] + 1) * T, y: (ys[j] + 1) * T, nb: [null, null, null, null] }; nid[i + ',' + j] = n; nodes.push(n); }
    for (const n of nodes) { n.nb[0] = nid[(n.i + 1) + ',' + n.j] || null; n.nb[1] = nid[n.i + ',' + (n.j + 1)] || null; n.nb[2] = nid[(n.i - 1) + ',' + n.j] || null; n.nb[3] = nid[n.i + ',' + (n.j - 1)] || null; }
    // obstacles in buckets for quick lookups
    const ob = new Map(), addOb = o => { const k = Math.floor(o.x / T) + ',' + Math.floor(o.y / T); if (!ob.has(k)) ob.set(k, []); ob.get(k).push(o); };
    for (const t of trees) { t.solid = true; t.k = 'tree'; addOb(t); }
    for (const p of props) addOb(p);
    // skull pickups for rampages, spread around
    const skulls = [];
    for (const rp of RAMPAGES) for (let tries = 0; tries < 200; tries++) { const x = ri2(LAND0, LAND1), y = ri2(LAND0, LAND1); if (tAt(x, y) === WALK && !skulls.some(s => hyp(s.x - x * T, s.y - y * T) < 1500)) { skulls.push({ rp, x: x * T + 32, y: y * T + 32 }); break; } }
    city = { xs, ys, bld, trees, props, parking, shops, nodes, ob, skulls };
    groundCache.clear();
  }
  function pick2(r, a) { return a[Math.floor(r() * a.length)]; }
  function obNear(x, y, f) { const tx = Math.floor(x / T), ty = Math.floor(y / T); for (let j = ty - 1; j <= ty + 1; j++) for (let i = tx - 1; i <= tx + 1; i++) { const a = city.ob.get(i + ',' + j); if (a) for (const o of a) f(o); } }

  /* ---------- collision ---------- */
  // push a circle out of buildings, water and solid props; returns true if it touched anything
  function collideCircle(e, r) {
    let hit = false;
    const tx0 = Math.floor((e.x - r) / T), tx1 = Math.floor((e.x + r) / T), ty0 = Math.floor((e.y - r) / T), ty1 = Math.floor((e.y + r) / T);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      if (!solidT(tAt(tx, ty))) continue;
      const nx = cl(e.x, tx * T, tx * T + T), ny = cl(e.y, ty * T, ty * T + T), dx = e.x - nx, dy = e.y - ny, d = hyp(dx, dy);
      if (d < r) { hit = true; if (d > .001) { e.x = nx + dx / d * r; e.y = ny + dy / d * r; } else { const cx = tx * T + 32, cy = ty * T + 32; if (Math.abs(e.x - cx) > Math.abs(e.y - cy)) e.x = e.x < cx ? tx * T - r : tx * T + T + r; else e.y = e.y < cy ? ty * T - r : ty * T + T + r; } }
    }
    obNear(e.x, e.y, o => { if (!o.solid || o.dead) return; const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy), m = r + o.r; if (d < m && d > .001) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; hit = true; } });
    e.x = cl(e.x, r, WPX - r); e.y = cl(e.y, r, WPY - r);
    return hit;
  }
  // distance along a ray to the first building (grid walk); water does not stop bullets
  function rayWall(x, y, dx, dy, max) {
    let tx = Math.floor(x / T), ty = Math.floor(y / T);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, ddx = Math.abs(1 / (dx || 1e-9)) * T, ddy = Math.abs(1 / (dy || 1e-9)) * T;
    let nx = ((dx > 0 ? tx + 1 : tx) * T - x) / (dx || 1e-9), ny = ((dy > 0 ? ty + 1 : ty) * T - y) / (dy || 1e-9), d = 0;
    if (tAt(tx, ty) === BLD) return 0;
    while (d < max) {
      if (nx < ny) { d = nx; nx += ddx; tx += sx; } else { d = ny; ny += ddy; ty += sy; }
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return Math.min(d, max);
      if (tAt(tx, ty) === BLD) return Math.min(d, max);
    }
    return max;
  }
  const los = (x0, y0, x1, y1) => { const d = hyp(x1 - x0, y1 - y0); return d < 1 || rayWall(x0, y0, (x1 - x0) / d, (y1 - y0) / d, d) >= d - 1; };

  /* ---------- drawing the ground: 512px chunks drawn once and kept (most recent 28) ---------- */
  const CH = 512, groundCache = new Map();
  const th = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function groundChunk(cx, cy) {
    const key = cx + ',' + cy; let c = groundCache.get(key);
    if (c) { groundCache.delete(key); groundCache.set(key, c); return c; }
    c = document.createElement('canvas'); c.width = c.height = CH; const g = c.getContext('2d');
    const tx0 = cx * CH / T, ty0 = cy * CH / T, n = CH / T;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) drawTile(g, tx0 + i, ty0 + j, i * T, j * T);
    // building shadows and tree shadows (light from the top left)
    g.save(); g.translate(-cx * CH, -cy * CH); g.fillStyle = 'rgba(20,24,40,.28)';
    for (const b of city.bld) if (b.x < (cx + 1) * CH + 200 && b.x + b.w > cx * CH - 200 && b.y < (cy + 1) * CH + 200 && b.y + b.h > cy * CH - 200) {
      const s = 10 + b.hgt * 14; g.beginPath(); g.moveTo(b.x + b.w, b.y); g.lineTo(b.x + b.w + s, b.y + s); g.lineTo(b.x + b.w + s, b.y + b.h + s); g.lineTo(b.x + s, b.y + b.h + s); g.lineTo(b.x, b.y + b.h); g.lineTo(b.x + b.w, b.y + b.h); g.closePath(); g.fill();
    }
    for (const t of city.trees) if (Math.abs(t.x - (cx + .5) * CH) < CH / 2 + 60 && Math.abs(t.y - (cy + .5) * CH) < CH / 2 + 60) { g.beginPath(); g.ellipse(t.x + 9, t.y + 11, t.r, t.r * .9, 0, 0, TAU); g.fill(); }
    for (const p of city.props) if (Math.abs(p.x - (cx + .5) * CH) < CH / 2 + 60 && Math.abs(p.y - (cy + .5) * CH) < CH / 2 + 60) drawPropBase(g, p);
    g.restore();
    groundCache.set(key, c);
    if (groundCache.size > 28) groundCache.delete(groundCache.keys().next().value);
    return c;
  }
  function drawTile(g, tx, ty, x, y) {
    const t = tAt(tx, ty), h = th(tx, ty);
    if (t === WATER) {
      g.fillStyle = '#2f7db0'; g.fillRect(x, y, T, T);
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 8 + h * 20, y + 20 + h * 20); g.quadraticCurveTo(x + 22 + h * 20, y + 12 + h * 20, x + 36 + h * 20, y + 20 + h * 20); g.stroke();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) !== WATER) { g.fillStyle = '#e8d7a0'; g.fillRect(x + (dx > 0 ? T - 10 : 0), y + (dy > 0 ? T - 10 : 0), dx ? 10 : T, dy ? 10 : T); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + (dx > 0 ? T - 14 : dx < 0 ? 10 : 0), y + (dy > 0 ? T - 14 : dy < 0 ? 10 : 0), dx ? 4 : T, dy ? 4 : T); }
      return;
    }
    if (t === ROAD) {
      g.fillStyle = '#4b505b'; g.fillRect(x, y, T, T);
      g.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 3; k++) g.fillRect(x + th(tx + k, ty) * 56, y + th(tx, ty + k) * 56, 6, 4);
      const d = rdir[ty * MW + tx];
      if (d === 1 || d === 2) {
        const horiz = d === 1, first = horiz ? !(rdir[(ty - 1) * MW + tx] & 1) || tAt(tx, ty - 1) !== ROAD : !(rdir[ty * MW + tx - 1] & 2) || tAt(tx - 1, ty) !== ROAD;
        // the yellow centre line sits on the edge shared by the two lanes
        g.fillStyle = '#f2c94c';
        if (horiz) { const ly = first ? y + T - 2 : y - 2; for (let k = 0; k < 2; k++) g.fillRect(x + 6 + k * 32, ly, 20, 4); }
        else { const lx = first ? x + T - 2 : x - 2; for (let k = 0; k < 2; k++) g.fillRect(lx, y + 6 + k * 32, 4, 20); }
        // zebra crossings next to a crossing
        g.fillStyle = 'rgba(255,255,255,.85)';
        if (horiz) { for (const s of [-1, 1]) if (rdir[ty * MW + tx + s] === 3) for (let k = 0; k < 4; k++) g.fillRect(s > 0 ? x + T - 18 : x + 4, y + 4 + k * 15, 14, 9); }
        else { for (const s of [-1, 1]) if (rdir[(ty + s) * MW + tx] === 3) for (let k = 0; k < 4; k++) g.fillRect(x + 4 + k * 15, s > 0 ? y + T - 18 : y + 4, 9, 14); }
      }
      return;
    }
    if (t === WALK) {
      g.fillStyle = '#cfcabd'; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, 31, 31); g.strokeRect(x + 33, y + 33, 30, 30); g.strokeRect(x + 33, y + 1, 30, 31); g.strokeRect(x + 1, y + 33, 31, 30);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) === ROAD) { g.fillStyle = '#9b968a'; g.fillRect(x + (dx > 0 ? T - 6 : 0), y + (dy > 0 ? T - 6 : 0), dx ? 6 : T, dy ? 6 : T); }
      if (h < .05) { g.fillStyle = '#3c3f46'; g.beginPath(); g.arc(x + 32, y + 32, 6, 0, TAU); g.fill(); }
      return;
    }
    if (t === GRASS) {
      g.fillStyle = '#6cbf4f'; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(40,110,40,.25)';
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + th(tx * 3 + k, ty) * T, y + th(tx, ty * 3 + k) * T, 4 + th(tx + k, ty + k) * 7, 0, TAU); g.fill(); }
      if (h > .9) { g.fillStyle = ['#ffde59', '#ff7ab8', '#ffffff'][Math.floor(h * 100) % 3]; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + 14 + k * 14, y + 20 + (k % 2) * 16, 3, 0, TAU); g.fill(); } }
      return;
    }
    if (t === PLAZA) { g.fillStyle = (tx + ty) % 2 ? '#dccaa2' : '#d2bf96'; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(120,90,50,.15)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, T - 2, T - 2); return; }
    if (t === LOT) { g.fillStyle = '#5d626d'; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x, y, 3, T * .7); g.fillRect(x + T - 3, y + T * .3, 3, T * .7); return; }
    if (t === GAS) { g.fillStyle = '#9ea2aa'; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, T - 2, T - 2); if (h < .3) { g.fillStyle = 'rgba(30,30,40,.18)'; g.beginPath(); g.ellipse(x + 30, y + 34, 14, 8, h * 6, 0, TAU); g.fill(); } return; }
    if (t === BLD) { g.fillStyle = '#6a6e78'; g.fillRect(x, y, T, T); }
  }
  function drawPropBase(g, p) {
    if (p.k === 'fountain') {
      g.fillStyle = '#9aa3ad'; g.beginPath(); g.arc(p.x, p.y, p.r + 8, 0, TAU); g.fill(); g.fillStyle = '#4aa8e0'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      g.fillStyle = '#c4ccd4'; g.beginPath(); g.arc(p.x, p.y, 10, 0, TAU); g.fill();
    }
  }
  // the gas pumps, barrels and their states change, so they are drawn every frame
  function drawProp(g, p) {
    if (p.k === 'pump') {
      if (p.dead) { g.fillStyle = '#2a2a2a'; rrect(g, p.x - 12, p.y - 9, 24, 18, 3); g.fill(); return; }
      g.fillStyle = '#1e2229'; rrect(g, p.x - 13, p.y - 10, 26, 20, 4); g.fill(); g.fillStyle = '#e0453a'; rrect(g, p.x - 11, p.y - 8, 22, 16, 3); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(p.x - 6, p.y - 4, 12, 4);
    } else if (p.k === 'barrel') {
      if (p.dead) return;
      g.fillStyle = '#1e2229'; g.beginPath(); g.arc(p.x, p.y, 12, 0, TAU); g.fill(); g.fillStyle = '#d8402e'; g.beginPath(); g.arc(p.x, p.y, 10, 0, TAU); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 6, 0, TAU); g.stroke();
    } else if (p.k === 'fountain') {
      g.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + K.t * 2, d = 12 + (K.t * 30 + k * 7) % 18; g.beginPath(); g.arc(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 2.5, 0, TAU); g.fill(); }
    }
  }
  function drawGround(g, v) {
    const cx0 = Math.max(0, Math.floor(v.x0 / CH)), cx1 = Math.min(Math.ceil(WPX / CH) - 1, Math.floor(v.x1 / CH)), cy0 = Math.max(0, Math.floor(v.y0 / CH)), cy1 = Math.min(Math.ceil(WPY / CH) - 1, Math.floor(v.y1 / CH));
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) g.drawImage(groundChunk(cx, cy), cx * CH, cy * CH);
  }
  // buildings lean away from the camera (a cheap 3D look); the far ones are drawn first
  function drawBuildings(g, v, camX, camY) {
    const vis = [];
    for (const b of city.bld) if (b.x < v.x1 + 300 && b.x + b.w > v.x0 - 300 && b.y < v.y1 + 300 && b.y + b.h > v.y0 - 300) vis.push(b);
    vis.sort((a, b) => hyp(b.x + b.w / 2 - camX, b.y + b.h / 2 - camY) - hyp(a.x + a.w / 2 - camX, a.y + a.h / 2 - camY));
    for (const b of vis) {
      const k = b.hgt * .075, ox = (b.x + b.w / 2 - camX) * k, oy = (b.y + b.h / 2 - camY) * k, x = b.x, y = b.y, w = b.w, h = b.h;
      const wall = (ax, ay, bx2, by2, shade) => {
        g.fillStyle = shade; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx2, by2); g.lineTo(bx2 + ox, by2 + oy); g.lineTo(ax + ox, ay + oy); g.closePath(); g.fill();
        // window rows
        g.strokeStyle = b.glass ? 'rgba(160,220,255,.55)' : 'rgba(255,240,200,.35)'; g.lineWidth = 3; const rows = Math.max(1, Math.round(b.hgt * 2.2));
        g.beginPath(); for (let q = 1; q <= rows; q++) { const f = q / (rows + 1); g.moveTo(ax + ox * f + (bx2 - ax) * .08, ay + oy * f + (by2 - ay) * .08); g.lineTo(bx2 + ox * f - (bx2 - ax) * .08, by2 + oy * f - (by2 - ay) * .08); } g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
      };
      g.lineJoin = 'round';
      if (oy < 0) wall(x, y + h, x + w, y + h, shade(b.wall, -.12)); else if (oy > 0) wall(x, y, x + w, y, shade(b.wall, -.28));
      if (ox < 0) wall(x + w, y, x + w, y + h, shade(b.wall, -.2)); else if (ox > 0) wall(x, y, x, y + h, shade(b.wall, -.06));
      const rx = x + ox, ry = y + oy;
      g.fillStyle = b.roof; g.fillRect(rx, ry, w, h); g.strokeStyle = '#1f2229'; g.lineWidth = 4; g.strokeRect(rx, ry, w, h);
      g.strokeStyle = shade(b.roof, .18); g.lineWidth = 3; g.strokeRect(rx + 6, ry + 6, w - 12, h - 12);
      for (const d of b.det) {
        const dx = rx + 10 + d.x * (w - 20 - d.w * w), dy = ry + 10 + d.y * (h - 20 - d.h * h);
        if (d.k === 'tank') { g.fillStyle = '#8a6a4a'; g.beginPath(); g.arc(dx + 10, dy + 10, 11, 0, TAU); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 2; g.stroke(); }
        else { g.fillStyle = d.k === 'vent' ? '#b8bcc4' : shade(b.roof, -.15); g.fillRect(dx, dy, Math.min(26, d.w * w), Math.min(22, d.h * h)); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.strokeRect(dx, dy, Math.min(26, d.w * w), Math.min(22, d.h * h)); }
      }
      if (b.pad) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(rx + w / 2, ry + h / 2, Math.min(w, h) * .28, 0, TAU); g.stroke(); txt(g, 'H', rx + w / 2, ry + h / 2 + 2, HF(Math.min(w, h) * .3), '#ffd23f'); }
      if (b.shop) { const s = SHOPS[b.shop]; g.fillStyle = s.col; rrect(g, rx + w / 2 - 58, ry + h / 2 - 16, 116, 32, 8); g.fill(); g.strokeStyle = '#1f2229'; g.lineWidth = 3; g.stroke(); txt(g, s.name, rx + w / 2, ry + h / 2 + 1, HF(17), '#fff', 'center', 3); }
    }
  }
  const shadeCache = new Map();
  function shade(hex, k) {
    const key = hex + k; let s = shadeCache.get(key); if (s) return s;
    const n = parseInt(hex.slice(1), 16), f = c => Math.round(cl(k < 0 ? c * (1 + k) : c + (255 - c) * k, 0, 255));
    s = 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; shadeCache.set(key, s); return s;
  }
  function drawTrees(g, v) {
    for (const t of city.trees) {
      if (t.x < v.x0 - 40 || t.x > v.x1 + 40 || t.y < v.y0 - 40 || t.y > v.y1 + 40) continue;
      g.fillStyle = '#1f2229'; g.beginPath(); g.arc(t.x, t.y, t.r + 3, 0, TAU); g.fill();
      g.fillStyle = t.c; g.beginPath(); g.arc(t.x, t.y, t.r, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(t.x - t.r * .3, t.y - t.r * .3, t.r * .5, 0, TAU); g.fill();
    }
  }
