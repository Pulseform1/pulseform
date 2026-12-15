
  /* ================= the city ================= */
  const T = 64, MW = 104, MH = 104, WPX = MW * T, WPY = MH * T;
  const WATER = 0, ROAD = 1, WALK = 2, GRASS = 3, BLD = 4, PLAZA = 5, LOT = 6, GAS = 7;
  let tiles, rdir, city, TH = OLD_THEME;   // rdir: 1 horizontal road, 2 vertical road, 3 crossing
  // the map is endless: it wraps round seamlessly in both directions (drive off one side and you're back on the
  // other, with no edge or sea), so tile lookups wrap and the city's fixed things are moved to whichever copy of
  // the map is nearest the player (wrapCity)
  const md = (a, n) => { a %= n; return a < 0 ? a + n : a; };
  const wrapD = (d, W) => d - W * Math.round(d / W);   // the shortest way across a wrapped distance
  const tAt = (tx, ty) => tiles[md(ty, MH) * MW + md(tx, MW)];
  const rdAt = (tx, ty) => rdir[md(ty, MH) * MW + md(tx, MW)];
  const tileAt = (x, y) => tAt(Math.floor(x / T), Math.floor(y / T));
  const solidT = t => t === BLD || t === WATER;
  const walkable = t => t === WALK || t === PLAZA || t === GRASS || t === LOT || t === GAS;

  // dist: which district (its look comes from DISTS in 12-meta-data.js; Old Town is the original map, unchanged)
  function genCity(seed, dist) {
    dist = dist || 'oldtown'; TH = themeOf(dist);
    const r = mulberry(seed), ri2 = (a, b) => Math.floor(a + r() * (b - a + 1));
    tiles = new Uint8Array(MW * MH).fill(GRASS); rdir = new Uint8Array(MW * MH);
    const LAND0 = 0, LAND1 = MW - 1;
    // roads 9-14 tiles apart that add up exactly to the map's size, so the last block meets the first road again
    const lanes = N => { const w = []; let sum = 0; while (sum < N - 13) { const k = ri2(9, 13); w.push(k); sum += k; } while (sum !== N) { const i = Math.floor(r() * w.length); if (sum < N && w[i] < 14) { w[i]++; sum++; } else if (sum > N && w[i] > 9) { w[i]--; sum--; } } const out = []; let at = 0; for (const k of w) { out.push(at); at += k; } return out; };
    const xs = lanes(MW), ys = lanes(MH);
    for (const x of xs) for (let y = LAND0; y <= LAND1; y++) for (const xx of [x, x + 1]) { tiles[y * MW + xx] = ROAD; rdir[y * MW + xx] |= 2; }
    for (const y of ys) for (let x = LAND0; x <= LAND1; x++) for (const yy of [y, y + 1]) { tiles[yy * MW + x] = ROAD; rdir[yy * MW + x] |= 1; }
    const bld = [], trees = [], props = [], lots = [], parking = [], shops = [];
    // blocks between the roads (and between the outer roads and the shore)
    const bx = xs.concat([MW]), by = ys.concat([MH]);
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
      if (k < TH.bldK || L.w * L.h > 60 && k < .8) {
        set(BLD);
        const hgt = (.9 + r() * r() * 3.2) * TH.hgt, wall = pick2(r, TH.walls);
        const roof = pick2(r, TH.roofs);
        const det = []; for (let n = 0; n < 2 + L.w * L.h / 6; n++) det.push({ x: r(), y: r(), w: .08 + r() * .12, h: .08 + r() * .12, k: r() < .2 ? 'tank' : r() < .5 ? 'vent' : 'box' });
        const floors = Math.max(2, Math.round(hgt * 2.2));
        bld.push({ x: px, y: py, w: pw, h: ph, hgt, floors, h3: floors * 36 + 12, wall, roof, det, glass: r() < TH.glass, pad: hgt > 2.6 && r() < .5 });
      } else if (k < TH.park) {
        set(GRASS);
        for (let n = 0; n < L.w * L.h * .45; n++) trees.push({ x: px + 24 + r() * (pw - 48), y: py + 24 + r() * (ph - 48), r: 18 + r() * 12, c: pick2(r, TH.treeCols) });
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
    if (TH.barrels) { const r2 = mulberry(seed ^ 0x2f1e); for (const L of lots) if (tiles[L.y * MW + L.x] === LOT || tiles[L.y * MW + L.x] === GRASS) for (let n = 0; n < TH.barrels; n++) if (r2() < .6) props.push({ k: 'barrel', x: L.x * T + 20 + r2() * (L.w * T - 40), y: L.y * T + 20 + r2() * (L.h * T - 40), r: 12, hp: 40 }); }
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
    const NI = xs.length, NJ = ys.length;   // the network wraps round with the map
    for (const n of nodes) { n.nb[0] = nid[md(n.i + 1, NI) + ',' + n.j]; n.nb[1] = nid[n.i + ',' + md(n.j + 1, NJ)]; n.nb[2] = nid[md(n.i - 1, NI) + ',' + n.j]; n.nb[3] = nid[n.i + ',' + md(n.j - 1, NJ)]; }
    // obstacles in buckets for quick lookups
    const ob = new Map(), addOb = o => { const k = obKey(Math.floor(o.x / T), Math.floor(o.y / T)); if (!ob.has(k)) ob.set(k, []); ob.get(k).push(o); };
    for (const t of trees) { t.solid = true; t.k = 'tree'; addOb(t); }
    for (const p of props) addOb(p);
    // skull pickups for rampages, spread around
    const skulls = [];
    // (rampage skulls removed: no skull pickups in the streets)
    const bAt = new Int16Array(MW * MH).fill(-1); bld.forEach((b, i) => { for (let y = b.y / T; y < (b.y + b.h) / T; y++) for (let x = b.x / T; x < (b.x + b.w) / T; x++) bAt[y * MW + x] = i; });   // which building stands on each tile
    city = { bAt, xs, ys, bld, trees, props, parking, shops, nodes, ob, skulls, dist, th: TH, seed };
    placeHidden(seed, dist); decayCity(seed);
    groundCache.clear(); mini = null;
  }
  // the district's hidden things, always in the same places: 10 collectibles tucked away in parks and corners, two
  // secret places, a rare car (in the districts that have one) and spots for seasonal decorations
  const RARE_AT = { oldtown: 'hearse', downtown: 'golden', beach: 'icecream', snow: 'plow', future: 'hover' };
  const SECRET_NAMES = { oldtown: [['The Quiet Garden', 'A park the dead never found'], ['Land\'s End', 'The far corner of Old Town']], downtown: [['Rooftop Shadows', 'A courtyard hidden between towers'], ['Lost Plaza', 'A square no map remembers']],
    beach: [['Smugglers\' Cove', 'A hidden stretch of sand'], ['Lighthouse Point', 'The end of the boardwalk']], industrial: [['The Boiler Room', 'Somebody hid their savings here'], ['Rail Yard End', 'Where the tracks give up']],
    desert: [['Oasis', 'Shade and silence in the dunes'], ['Bone Yard', 'Old bones, older secrets']], snow: [['Frozen Pond', 'Perfectly still, perfectly quiet'], ['North Pole', 'As far north as you can go']],
    future: [['Server Garden', 'Trees grown in a data centre'], ['The Edge', 'Where the neon ends']] };
  function placeHidden(seed, dist) {
    const r = mulberry(seed ^ 0x7c0ffee), cols = [], secrets = [], decor = [];
    const deep = (x, y, t) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (tAt(x + i, y + j) !== t) return false; return true; };
    const far = (list, x, y, d) => !list.some(q => hyp(q.x - x, q.y - y) < d);
    for (let k = 0; k < 4000 && cols.length < 10; k++) {
      const x = 4 + Math.floor(r() * (MW - 8)), y = 4 + Math.floor(r() * (MH - 8)), t = tAt(x, y);
      const ok = (t === GRASS && deep(x, y, GRASS)) || (k > 1500 && (t === PLAZA || t === LOT || t === GRASS));
      if (ok && far(cols, x * T, y * T, 900)) cols.push({ i: cols.length, x: x * T + 32, y: y * T + 32 });
    }
    // secret one: the most hidden bit of park; secret two: the far corner of the land
    let best = null; for (let k = 0; k < 3000; k++) { const x = 5 + Math.floor(r() * (MW - 10)), y = 5 + Math.floor(r() * (MH - 10)); if (tAt(x, y) === GRASS && deep(x, y, GRASS) && far(cols, x * T, y * T, 300)) { best = [x, y]; break; } }
    const nm = SECRET_NAMES[dist] || SECRET_NAMES.oldtown;
    if (best) secrets.push({ i: 0, x: best[0] * T + 32, y: best[1] * T + 32, r: 70, name: nm[0][0], text: nm[0][1], cash: 2000 });
    const cn = [[5, 5], [MW - 6, 5], [5, MH - 6], [MW - 6, MH - 6]][Math.floor(r() * 4)]; secrets.push({ i: 1, x: cn[0] * T + 32, y: cn[1] * T + 32, r: 130, name: nm[1][0], text: nm[1][1], cash: dist === 'industrial' ? 5000 : 2500 });
    // the rare car: on a car park or a quiet bit of grass well away from the middle
    let rare = null; const rt = RARE_AT[dist];
    if (rt) for (let k = 0; k < 3000 && !rare; k++) { const x = 4 + Math.floor(r() * (MW - 8)), y = 4 + Math.floor(r() * (MH - 8)), t = tAt(x, y); if ((t === LOT || t === GRASS && deep(x, y, GRASS)) && hyp(x - MW / 2, y - MH / 2) > 22) rare = { type: rt, x: x * T + 32, y: y * T + 32, a: r() * TAU }; }
    // seasonal decorations: plazas and fountains, and a few street corners
    for (const p of city.props) if (p.k === 'fountain') decor.push({ x: p.x + 60, y: p.y, k: 'big' });
    for (let k = 0; k < 600 && decor.length < 40; k++) { const x = 4 + Math.floor(r() * (MW - 8)), y = 4 + Math.floor(r() * (MH - 8)); if (tAt(x, y) === WALK && far(decor, x * T, y * T, 500)) decor.push({ x: x * T + 32, y: y * T + 32, k: 'small' }); }
    Object.assign(city, { cols, secrets, rare, decor });
  }
  function pick2(r, a) { return a[Math.floor(r() * a.length)]; }
  const obKey = (i, j) => md(j, MH) * 1024 + md(i, MW);   // a number, not a string: these lookups run thousands of times a frame
  function obNear(x, y, f) { const tx = Math.floor(x / T), ty = Math.floor(y / T); for (let j = ty - 1; j <= ty + 1; j++) for (let i = tx - 1; i <= tx + 1; i++) { const a = city.ob.get(obKey(i, j)); if (a) for (const o of a) f(o); } }

  // move the city's fixed things (trees, props, parking bays, shops, road crossings, lamps, junk, collectibles...)
  // to the copy of the map nearest (rx, ry). Only things more than half a map away jump, and they jump by exactly
  // one map, so nothing you can see ever moves. Cars kept around while far away (yours, the rare one) come too.
  let wrapAt = null;
  function wrapCity(rx, ry, force, statOnly) {
    if (!city) return;
    if (!force && wrapAt && Math.abs(rx - wrapAt[0]) < 256 && Math.abs(ry - wrapAt[1]) < 256) return;
    wrapAt = [rx, ry];
    const mv = o => { if (!o || typeof o.x !== 'number') return; const dx = WPX * Math.round((rx - o.x) / WPX), dy = WPY * Math.round((ry - o.y) / WPY); if (dx || dy) { o.x += dx; o.y += dy; } };
    const all = a => { if (Array.isArray(a)) for (const o of a) mv(o); };
    for (const k of ['trees', 'props', 'parking', 'shops', 'nodes', 'skulls', 'cols', 'secrets', 'decor', 'lamps', 'season']) all(city[k]);
    mv(city.rare);
    if (city.dec) for (const k in city.dec) if (Array.isArray(city.dec[k]) && k !== 'win') all(city.dec[k]);
    if (city.sea) { for (const k in city.sea) if (Array.isArray(city.sea[k]) && k !== 'strings') all(city.sea[k]); mv(city.sea.center); }   // the season's collectibles and glows (73-season.js)
    if (!statOnly && GS && GS.pl && GS.cars) for (const c of GS.cars) if (c !== GS.pl.car) mv(c);
    if (!statOnly && GS && GS.corpses) all(GS.corpses);   // the fallen stay where they fell, on the copy of the map you are in
  }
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
    // (obNear written out here: this runs for every person, car and bit of junk each frame, and a callback made garbage)
    const ox = Math.floor(e.x / T), oy = Math.floor(e.y / T);
    for (let j = oy - 1; j <= oy + 1; j++) for (let i = ox - 1; i <= ox + 1; i++) { const a = city.ob.get(obKey(i, j)); if (a) for (let n = 0; n < a.length; n++) { const o = a[n];
      if (!o.solid || o.dead) continue; const dx = e.x - o.x, dy = e.y - o.y, d = hyp(dx, dy), m = r + o.r; if (d < m && d > .001) { e.x = o.x + dx / d * m; e.y = o.y + dy / d * m; hit = true; } } }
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
      if (tAt(tx, ty) === BLD) return Math.min(d, max);
    }
    return max;
  }
  const los = (x0, y0, x1, y1) => { const d = hyp(x1 - x0, y1 - y0); return d < 1 || rayWall(x0, y0, (x1 - x0) / d, (y1 - y0) / d, d) >= d - 1; };

  /* ---------- the ground: 512px chunks painted once (the 3D view turns each into a texture) ---------- */
  const CH = 512, groundCache = new Map();
  const th = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  function groundChunk(cx, cy) {
    cx = md(cx, WPX / CH); cy = md(cy, WPY / CH);   // every copy of the map shares the same painted squares
    const key = cx + ',' + cy; let c = groundCache.get(key);
    if (c) { groundCache.delete(key); groundCache.set(key, c); return c; }
    c = document.createElement('canvas'); c.width = c.height = CH; const g = c.getContext('2d', { willReadFrequently: true });
    const tx0 = cx * CH / T, ty0 = cy * CH / T, n = CH / T;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { drawTile(g, tx0 + i, ty0 + j, i * T, j * T); groundDecay(g, tAt(tx0 + i, ty0 + j), tx0 + i, ty0 + j, i * T, j * T); }
    shadeChunk(g, cx, cy); seaGround(g, cx, cy);   // the season's puddles, flowers, leaves (73-season.js)
    // building shadows and tree shadows (light from the top left)
    g.save(); g.translate(-cx * CH, -cy * CH); g.fillStyle = 'rgba(20,24,40,.28)';
    // (things are drawn from their copy nearest this square, so shadows carry across the map's seams)
    const mx = (cx + .5) * CH, my = (cy + .5) * CH, ix = v => v + wrapD(mx - v, WPX) - (mx - v), iy = v => v + wrapD(my - v, WPY) - (my - v);
    for (const b0 of city.bld) { const ox = ix(b0.x + b0.w / 2) - b0.x - b0.w / 2, oy = iy(b0.y + b0.h / 2) - b0.y - b0.h / 2, b = { x: b0.x + ox, y: b0.y + oy, w: b0.w, h: b0.h }; if (b.x < (cx + 1) * CH + 200 && b.x + b.w > cx * CH - 200 && b.y < (cy + 1) * CH + 200 && b.y + b.h > cy * CH - 200) {
      const s = b0.h3 * .5; g.beginPath(); g.moveTo(b.x + b.w, b.y); g.lineTo(b.x + b.w + s, b.y + s); g.lineTo(b.x + b.w + s, b.y + b.h + s); g.lineTo(b.x + s, b.y + b.h + s); g.lineTo(b.x, b.y + b.h); g.lineTo(b.x + b.w, b.y + b.h); g.closePath(); g.fill();
    } }
    for (const t of city.trees) { const x = ix(t.x), y = iy(t.y); if (Math.abs(x - mx) < CH / 2 + 60 && Math.abs(y - my) < CH / 2 + 60) { g.beginPath(); g.ellipse(x + 9, y + 11, t.r, t.r * .9, 0, 0, TAU); g.fill(); } }
    for (const p of city.props) { const ox = ix(p.x) - p.x, oy = iy(p.y) - p.y; if (Math.abs(p.x + ox - mx) < CH / 2 + 60 && Math.abs(p.y + oy - my) < CH / 2 + 60) { g.save(); g.translate(ox, oy); drawPropBase(g, p); g.restore(); } }
    g.restore();
    groundCache.set(key, c);
    if (groundCache.size > 28) groundCache.delete(groundCache.keys().next().value);
    return c;
  }
  // snow banks / blown sand along the kerbs and in patches (districts only: Old Town has no TH.drift)
  function driftOn(g, tx, ty, x, y, kind) {
    g.fillStyle = TH.drift;
    if (kind === ROAD) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) !== ROAD) {
      for (let k = 0; k < 4; k++) { const u = th(tx * 7 + k, ty * 5 + dx + dy * 3), r = 7 + u * 9, a = (k + .5) / 4 * T; g.beginPath(); g.arc(dx ? x + (dx > 0 ? T : 0) : x + a, dy ? y + (dy > 0 ? T : 0) : y + a, r, 0, TAU); g.fill(); }
    }
    const n = kind === ROAD ? 2 : 3;
    for (let k = 0; k < n; k++) { const u = th(tx + 31 * k, ty + 17), v = th(tx + 13, ty + 29 * k); if (u > (kind === ROAD ? .55 : .35)) { g.globalAlpha = kind === ROAD ? .3 + v * .3 : .55 + v * .4; g.beginPath(); g.ellipse(x + u * T, y + v * T, 6 + v * 12, 4 + u * 6, u * 3, 0, TAU); g.fill(); g.globalAlpha = 1; } }
  }
  function drawTile(g, tx, ty, x, y) {
    const t = tAt(tx, ty), h = th(tx, ty);
    if (t === WATER) {
      g.fillStyle = TH.water; g.fillRect(x, y, T, T);
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 8 + h * 20, y + 20 + h * 20); g.quadraticCurveTo(x + 22 + h * 20, y + 12 + h * 20, x + 36 + h * 20, y + 20 + h * 20); g.stroke();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) !== WATER) { g.fillStyle = TH.shore; g.fillRect(x + (dx > 0 ? T - 10 : 0), y + (dy > 0 ? T - 10 : 0), dx ? 10 : T, dy ? 10 : T); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + (dx > 0 ? T - 14 : dx < 0 ? 10 : 0), y + (dy > 0 ? T - 14 : dy < 0 ? 10 : 0), dx ? 4 : T, dy ? 4 : T); }
      return;
    }
    if (t === ROAD) {
      g.fillStyle = TH.road; g.fillRect(x, y, T, T);
      g.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 3; k++) g.fillRect(x + th(tx + k, ty) * 56, y + th(tx, ty + k) * 56, 6, 4);
      if (TH.drift) driftOn(g, tx, ty, x, y, ROAD);
      const d = rdAt(tx, ty);
      if (d === 1 || d === 2) {
        const horiz = d === 1, first = horiz ? !(rdAt(tx, ty - 1) & 1) || tAt(tx, ty - 1) !== ROAD : !(rdAt(tx - 1, ty) & 2) || tAt(tx - 1, ty) !== ROAD;
        // the yellow centre line sits on the edge shared by the two lanes
        g.fillStyle = TH.line;
        if (horiz) { const ly = first ? y + T - 2 : y - 2; for (let k = 0; k < 2; k++) g.fillRect(x + 6 + k * 32, ly, 20, 4); }
        else { const lx = first ? x + T - 2 : x - 2; for (let k = 0; k < 2; k++) g.fillRect(lx, y + 6 + k * 32, 4, 20); }
        // zebra crossings next to a crossing
        g.fillStyle = 'rgba(255,255,255,.85)';
        if (horiz) { for (const s of [-1, 1]) if (rdAt(tx + s, ty) === 3) for (let k = 0; k < 4; k++) g.fillRect(s > 0 ? x + T - 18 : x + 4, y + 4 + k * 15, 14, 9); }
        else { for (const s of [-1, 1]) if (rdAt(tx, ty + s) === 3) for (let k = 0; k < 4; k++) g.fillRect(x + 4 + k * 15, s > 0 ? y + T - 18 : y + 4, 9, 14); }
      }
      return;
    }
    if (t === WALK) {
      g.fillStyle = TH.walk; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, 31, 31); g.strokeRect(x + 33, y + 33, 30, 30); g.strokeRect(x + 33, y + 1, 30, 31); g.strokeRect(x + 1, y + 33, 31, 30);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) === ROAD) { g.fillStyle = TH.curb; g.fillRect(x + (dx > 0 ? T - 6 : 0), y + (dy > 0 ? T - 6 : 0), dx ? 6 : T, dy ? 6 : T); }
      if (h < .05) { g.fillStyle = '#3c3f46'; g.beginPath(); g.arc(x + 32, y + 32, 6, 0, TAU); g.fill(); }
      if (TH.drift) driftOn(g, tx, ty, x, y, WALK);
      return;
    }
    if (t === GRASS) {
      g.fillStyle = TH.grass; g.fillRect(x, y, T, T); g.fillStyle = TH.grassDot;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + th(tx * 3 + k, ty) * T, y + th(tx, ty * 3 + k) * T, 4 + th(tx + k, ty + k) * 7, 0, TAU); g.fill(); }
      if (h > .9 && TH.flowers) { g.fillStyle = ['#ffde59', '#ff7ab8', '#ffffff'][Math.floor(h * 100) % 3]; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + 14 + k * 14, y + 20 + (k % 2) * 16, 3, 0, TAU); g.fill(); } }
      return;
    }
    if (t === PLAZA) { g.fillStyle = TH.plaza[(tx + ty) % 2]; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(120,90,50,.15)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, T - 2, T - 2); return; }
    if (t === LOT) { g.fillStyle = TH.lot; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x, y, 3, T * .7); g.fillRect(x + T - 3, y + T * .3, 3, T * .7); return; }
    if (t === GAS) { g.fillStyle = TH.gas; g.fillRect(x, y, T, T); g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, T - 2, T - 2); if (h < .3) { g.fillStyle = 'rgba(30,30,40,.18)'; g.beginPath(); g.ellipse(x + 30, y + 34, 14, 8, h * 6, 0, TAU); g.fill(); } return; }
    if (t === BLD) { g.fillStyle = TH.bld; g.fillRect(x, y, T, T); }
  }
  function drawPropBase(g, p) {
    if (p.k === 'fountain') {
      g.fillStyle = '#9aa3ad'; g.beginPath(); g.arc(p.x, p.y, p.r + 8, 0, TAU); g.fill(); g.fillStyle = '#4aa8e0'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
      g.fillStyle = '#c4ccd4'; g.beginPath(); g.arc(p.x, p.y, 10, 0, TAU); g.fill();
    }
  }
