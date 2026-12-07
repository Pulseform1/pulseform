// Levels: a floor grid, solid boxes (shelves, walls, counters...) split into 1x1 draw pieces, and simple physics.
const FLOOR_IDS = ['none', 'marble', 'wood', 'carpet', 'check', 'arcade', 'tile', 'grass', 'roof', 'concrete', 'lava', 'water', 'dance', 'ice', 'rubber', 'court', 'cinema', 'red', 'mint', 'sand', 'metal', 'gold'];
const FL = Object.fromEntries(FLOOR_IDS.map((n, i) => [n, i]));
const tileHash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// each floor: a colour per tile (tiles of one colour are filled in one go), an optional line colour, and extras
const FLOORS = {
  marble: { col: (x, y) => (x + y) % 2 ? '#f4ead8' : '#efe1cb', line: 'rgba(160,130,100,.25)', gloss: 1 },
  wood: { col: (x, y) => ['#d99a5b', '#cf8f50', '#e0a466'][(tileHash(x, y >> 1) * 3) | 0], line: 'rgba(110,60,20,.25)' },
  carpet: { col: (x, y) => '#7d4bd1', line: null, dots: '#9466e0' },
  check: { col: (x, y) => (x + y) % 2 ? '#fff6e6' : '#ff8fb5', line: null },
  arcade: { col: (x, y) => '#2a2152', line: 'rgba(120,90,255,.35)', neon: 1 },
  tile: { col: (x, y) => (x + y) % 2 ? '#eef4f7' : '#e2ebf0', line: 'rgba(120,150,170,.35)' },
  grass: { col: (x, y) => tileHash(x, y) > .5 ? '#7fd45a' : '#76cc52', line: null, blades: 1 },
  roof: { col: (x, y) => '#6c7a99', line: 'rgba(40,50,80,.3)' },
  concrete: { col: (x, y) => tileHash(x, y) > .6 ? '#8d8aa0' : '#85829a', line: 'rgba(40,35,70,.25)' },
  lava: { col: (x, y, t) => { const v = Math.sin(t * 2 + x * .9 + y * 1.3) + Math.sin(t * 1.3 - x * .7 + y * .4); return v > .8 ? '#ffd23f' : v > -.4 ? '#ff7a1f' : '#e8431c'; }, line: null, anim: 1, glow: '#ff7a1f' },
  water: { col: (x, y, t) => Math.sin(t * 1.8 + x * .8 - y * .6) > .3 ? '#5cc8f0' : '#43b4e6', line: null, anim: 1, waves: 1 },
  dance: { col: (x, y, t) => { const k = ((x * 3 + y * 5 + Math.floor(t * 2.2)) % 5 + 5) % 5; return ['#ff5fa2', '#3d8bff', '#ffd23f', '#3fe0b0', '#a46cff'][k]; }, line: 'rgba(30,23,64,.5)', anim: 1 },
  ice: { col: (x, y) => tileHash(x, y) > .5 ? '#d8f3ff' : '#c9ecfc', line: 'rgba(255,255,255,.7)', gloss: 1 },
  rubber: { col: (x, y) => (x + y) % 2 ? '#2fbf8f' : '#29b083', line: null },
  court: { col: (x, y) => '#e8a35d', line: 'rgba(120,60,20,.18)' },
  cinema: { col: (x, y) => (x + y) % 2 ? '#7a1f3d' : '#6e1a36', line: null, dots: '#9a2c52' },
  red: { col: () => '#e2585a', line: 'rgba(80,20,30,.2)' },
  mint: { col: (x, y) => (x + y) % 2 ? '#bff2df' : '#afe9d3', line: 'rgba(40,120,90,.2)' },
  sand: { col: (x, y) => tileHash(x, y) > .5 ? '#f3d9a0' : '#efd293', line: null },
  metal: { col: (x, y) => (x + y) % 2 ? '#a9b0c6' : '#9ea6bd', line: 'rgba(40,40,70,.35)', rivets: 1 },
  gold: { col: (x, y, t) => Math.sin(t * 3 + x + y) > .6 ? '#ffe680' : '#ffcf3a', line: 'rgba(150,100,0,.3)', anim: 1 }
};

function newLevel(w, h, opts = {}) {
  const L = { w, h, floor: new Uint8Array(w * h), boxes: [], segs: [], grid: [], dyn: [], spawns: [], bg: opts.bg || ['#2a1e5c', '#4b2f8f'], killZ: -6, zones: [], name: opts.name || '', lights: [] };
  L.fill = (x0, y0, ww, hh, f) => { const id = typeof f === 'number' ? f : FL[f]; for (let y = Math.max(0, y0); y < Math.min(h, y0 + hh); y++) for (let x = Math.max(0, x0); x < Math.min(w, x0 + ww); x++) L.floor[x + y * w] = id; };
  L.at = (x, y) => { x = Math.floor(x); y = Math.floor(y); return x < 0 || y < 0 || x >= w || y >= h ? 0 : L.floor[x + y * w]; };
  L.box = (o) => { const b = Object.assign({ z: 0, h: 1, col: '#c9c2e0', kind: 'plain', solid: 1 }, o); b.id = L.boxes.length; L.boxes.push(b); return b; };
  // a dynamic box moves every frame (lifts, moving platforms); it is checked by physics and drawn whole
  L.dynBox = (o) => { const b = Object.assign({ z: 0, h: .4, col: '#8a5cff', kind: 'plat', solid: 1, dyn: 1, dx: 0, dy: 0, dz: 0 }, o); L.dyn.push(b); return b; };
  return L;
}
// split boxes into 1x1 pieces for draw ordering and index them by tile for physics
function finishLevel(L) {
  L.grid = Array.from({ length: L.w * L.h }, () => []);
  L.segs = [];
  for (const b of L.boxes) {
    for (let tx = Math.floor(b.x); tx < Math.ceil(b.x + b.w - 1e-6); tx++) for (let ty = Math.floor(b.y); ty < Math.ceil(b.y + b.d - 1e-6); ty++) if (tx >= 0 && ty >= 0 && tx < L.w && ty < L.h) L.grid[tx + ty * L.w].push(b);
    if (b.hidden) continue;
    const nx = Math.max(1, Math.ceil(b.w - 1e-6)), ny = Math.max(1, Math.ceil(b.d - 1e-6));
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = b.x + i * (b.w / nx), y = b.y + j * (b.d / ny), w = b.w / nx, d = b.d / ny;
      const seg = { b, x, y, w, d, i, j, nx, ny, faces: 1 | (j === ny - 1 ? 2 : 0) | (i === nx - 1 ? 4 : 0), key: x + w / 2 + y + d / 2 + b.z * .02 + (b.keyAdd || 0), tx: Math.floor(x + w / 2), ty: Math.floor(y + d / 2), stamp: 0 };
      L.segs.push(seg);
    }
  }
  L.segGrid = Array.from({ length: L.w * L.h }, () => []);
  for (const s of L.segs) if (s.tx >= 0 && s.ty >= 0 && s.tx < L.w && s.ty < L.h) L.segGrid[s.tx + s.ty * L.w].push(s);
  return L;
}
// boxes near a point (static from the grid, plus all dynamic ones)
const _near = [];
function boxesNear(L, x, y, r = 1) {
  _near.length = 0; const st = ++G.frameStamp;
  for (let tx = Math.floor(x - r); tx <= Math.floor(x + r); tx++) for (let ty = Math.floor(y - r); ty <= Math.floor(y + r); ty++) {
    if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) continue;
    for (const b of L.grid[tx + ty * L.w]) if (b._st !== st) { b._st = st; _near.push(b); }
  }
  for (const b of L.dyn) _near.push(b);
  return _near;
}
G.frameStamp = 1;
G.grav = 1;
// height of the ground under a point: the highest box top at or below z + step, or the floor (0), or -99 over a hole
function groundAt(L, x, y, z, r = .2, step = .45) {
  let g = L.at(x, y) ? 0 : -99, gb = null;
  for (const b of boxesNear(L, x, y, r + .1)) {
    if (!b.solid || b.ghost) continue;
    if (x + r * .6 < b.x || x - r * .6 > b.x + b.w || y + r * .6 < b.y || y - r * .6 > b.y + b.d) continue;
    const t = b.z + b.h; if (t <= z + step && t > g) { g = t; gb = b; }
  }
  return [g, gb];
}
// move a body (players, balls, carts): push out of solid boxes, then fall onto the ground. Returns what it hit.
function moveBody(L, o, dt, opt = {}) {
  const r = o.r || .35, hgt = o.hh || 1.4;
  o.vz -= 24 * G.grav * (o.gm == null ? 1 : o.gm) * dt;
  let nx = o.x + o.vx * dt, ny = o.y + o.vy * dt, hit = null;
  // ride a moving platform
  if (o.ground && o.ground.dyn && o.onGround) { nx += o.ground.dx; ny += o.ground.dy; }
  for (let it = 0; it < 2; it++) for (const b of boxesNear(L, nx, ny, r + 1)) {
    if (!b.solid || b.ghost) continue;
    const top = b.z + b.h;
    if (o.z >= top - .45 || o.z + hgt <= b.z) continue;
    const qx = clamp(nx, b.x, b.x + b.w), qy = clamp(ny, b.y, b.y + b.d);
    let dx = nx - qx, dy = ny - qy, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    if (d2 < 1e-9) {
      // centre inside the box: push out the shortest way
      const l = nx - b.x, rr = b.x + b.w - nx, t = ny - b.y, bo = b.y + b.d - ny, m = Math.min(l, rr, t, bo);
      if (m === l) { dx = -1; dy = 0; nx = b.x - r; } else if (m === rr) { dx = 1; dy = 0; nx = b.x + b.w + r; } else if (m === t) { dx = 0; dy = -1; ny = b.y - r; } else { dx = 0; dy = 1; ny = b.y + b.d + r; }
    } else {
      const d = Math.sqrt(d2), push = r - d; dx /= d; dy /= d; nx += dx * push; ny += dy * push;
    }
    const vn = o.vx * dx + o.vy * dy;
    if (vn < 0) { const e = opt.bounce || 0; o.vx -= (1 + e) * vn * dx; o.vy -= (1 + e) * vn * dy; hit = { b, nx: dx, ny: dy, v: -vn }; }
  }
  // level edges are walls unless the level says otherwise
  if (!L.open) {
    if (nx < r) { nx = r; if (o.vx < 0) { hit = hit || { wall: 1, v: -o.vx }; o.vx *= -(opt.bounce || 0); } }
    if (ny < r) { ny = r; if (o.vy < 0) { hit = hit || { wall: 1, v: -o.vy }; o.vy *= -(opt.bounce || 0); } }
    if (nx > L.w - r) { nx = L.w - r; if (o.vx > 0) { hit = hit || { wall: 1, v: o.vx }; o.vx *= -(opt.bounce || 0); } }
    if (ny > L.h - r) { ny = L.h - r; if (o.vy > 0) { hit = hit || { wall: 1, v: o.vy }; o.vy *= -(opt.bounce || 0); } }
  }
  o.x = nx; o.y = ny;
  let nz = o.z + o.vz * dt;
  // ceilings: bump heads on boxes above
  if (o.vz > 0) for (const b of boxesNear(L, nx, ny, r)) { if (!b.solid || b.ghost || b.noCeil) continue; if (nx > b.x && nx < b.x + b.w && ny > b.y && ny < b.y + b.d && o.z + hgt <= b.z && nz + hgt > b.z) { nz = b.z - hgt; o.vz = 0; } }
  const [g, gb] = groundAt(L, nx, ny, Math.max(o.z, nz), r);
  o.landed = 0;
  if (nz <= g && o.vz <= 0) {
    if (!o.onGround) o.landed = -o.vz;
    nz = g; o.onGround = true; o.ground = gb;
    if (gb && gb.bounce && o.landed > 1.5) { o.vz = Math.min(gb.bounce * 12, Math.max(gb.bounce * 9, o.landed * .85 * gb.bounce)); o.onGround = false; o.bounced = gb; }
    else if (opt.ballBounce && o.landed > 2) { o.vz = o.landed * opt.ballBounce; o.onGround = false; }
    else o.vz = 0;
  } else { o.onGround = false; o.ground = null; }
  o.z = nz;
  o.floorId = gb ? -1 : L.at(nx, ny);
  return hit;
}

// ---- drawing the level ----
function drawFloorTiles(c, L, x0, y0, x1, y1, want) {
  const t = G.t, groups = new Map(), extra = [];
  for (let ty = Math.max(0, y0); ty <= Math.min(L.h - 1, y1); ty++) for (let tx = Math.max(0, x0); tx <= Math.min(L.w - 1, x1); tx++) {
    const id = L.floor[tx + ty * L.w]; if (!id) continue;
    const f = FLOORS[FLOOR_IDS[id]]; if (!f || !!f.anim !== want) continue;
    const col = f.col(tx, ty, t); let g = groups.get(col); if (!g) { g = { col, line: f.line, tiles: [] }; groups.set(col, g); }
    g.tiles.push(tx, ty);
    if (f.gloss || f.neon || f.blades || f.waves || f.dots || f.rivets || f.glow) extra.push(f, tx, ty);
  }
  // the floor's thickness at its outer edges, so platforms over the void look solid
  c.fillStyle = shade(L.bg[0], .15);
  for (const g of groups.values()) {
    c.fillStyle = g.col; c.beginPath();
    for (let i = 0; i < g.tiles.length; i += 2) pQuad(c, g.tiles[i], g.tiles[i + 1], 0, 1, 1);
    c.fill();
    if (g.line) { c.strokeStyle = g.line; c.lineWidth = 1; c.stroke(); }
  }
  // edges over the void
  c.beginPath();
  for (const g of groups.values()) for (let i = 0; i < g.tiles.length; i += 2) {
    const x = g.tiles[i], y = g.tiles[i + 1];
    if (!L.at(x, y + 1)) { c.moveTo(isoX(x, y + 1), isoY(x, y + 1)); c.lineTo(isoX(x + 1, y + 1), isoY(x + 1, y + 1)); c.lineTo(isoX(x + 1, y + 1), isoY(x + 1, y + 1, -.5)); c.lineTo(isoX(x, y + 1), isoY(x, y + 1, -.5)); c.closePath(); }
  }
  c.fillStyle = 'rgba(40,25,80,.75)'; c.fill();
  c.beginPath();
  for (const g of groups.values()) for (let i = 0; i < g.tiles.length; i += 2) {
    const x = g.tiles[i], y = g.tiles[i + 1];
    if (!L.at(x + 1, y)) { c.moveTo(isoX(x + 1, y), isoY(x + 1, y)); c.lineTo(isoX(x + 1, y + 1), isoY(x + 1, y + 1)); c.lineTo(isoX(x + 1, y + 1), isoY(x + 1, y + 1, -.5)); c.lineTo(isoX(x + 1, y), isoY(x + 1, y, -.5)); c.closePath(); }
  }
  c.fillStyle = 'rgba(25,15,55,.85)'; c.fill();
  // details
  for (let i = 0; i < extra.length; i += 3) {
    const f = extra[i], x = extra[i + 1], y = extra[i + 2], h = tileHash(x, y);
    if (f.gloss && h > .55) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(isoX(x + .2, y + .5), isoY(x + .2, y + .5)); c.lineTo(isoX(x + .5, y + .2), isoY(x + .5, y + .2)); c.stroke(); }
    else if (f.neon && h > .7) { c.fillStyle = ['#ff5fa2', '#3fe0b0', '#ffd23f'][(h * 30 | 0) % 3]; c.beginPath(); c.arc(isoX(x + .5, y + .5), isoY(x + .5, y + .5), 1.6, 0, TAU); c.fill(); }
    else if (f.blades && h > .6) { c.strokeStyle = '#5fb13f'; c.lineWidth = 1.2; const sx = isoX(x + h, y + .5), sy = isoY(x + h, y + .5); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx - 2, sy - 5); c.moveTo(sx + 3, sy); c.lineTo(sx + 4, sy - 6); c.stroke(); }
    else if (f.waves && h > .5) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; const o = Math.sin(G.t * 2 + h * 9) * .2; c.beginPath(); c.moveTo(isoX(x + .2 + o, y + .5), isoY(x + .2 + o, y + .5)); c.quadraticCurveTo(isoX(x + .5 + o, y + .3), isoY(x + .5 + o, y + .3), isoX(x + .8 + o, y + .5), isoY(x + .8 + o, y + .5)); c.stroke(); }
    else if (f.dots && (x + y * 3) % 4 === 0) { c.fillStyle = f.dots; c.beginPath(); pQuad(c, x + .35, y + .35, 0, .3, .3); c.fill(); }
    else if (f.rivets) { c.fillStyle = 'rgba(60,60,90,.4)'; c.beginPath(); c.arc(isoX(x + .15, y + .15), isoY(x + .15, y + .15), 1.2, 0, TAU); c.fill(); }
    else if (f.glow && h > .8) { c.fillStyle = 'rgba(255,240,150,.8)'; c.beginPath(); c.arc(isoX(x + .5, y + .5), isoY(x + .5, y + .5) - Math.abs(Math.sin(G.t * 3 + h * 20)) * 8, 2, 0, TAU); c.fill(); }
  }
}
// The still floor is drawn once into 8x8-tile pictures (chunks) and pasted each frame; only animated floors
// (lava, water, dance, gold) are drawn live. A chunk is redrawn when the zoom or its tiles change.
const FC = { n: 8, k: 0, map: new Map(), lvl: null, any: false };
function chunkSig(L, cx0, cy0) { let h = 7; for (let y = cy0; y < Math.min(L.h, cy0 + FC.n); y++) for (let x = cx0; x < Math.min(L.w, cx0 + FC.n); x++) h = (h * 31 + L.floor[x + y * L.w]) | 0; return h; }
function drawFloor(c, L, vt) {
  const k = V.k;
  if (FC.lvl !== L || Math.abs(FC.k - k) > 1e-3) { FC.map.clear(); FC.lvl = L; FC.k = k; FC.any = FLOOR_IDS.some((n, i) => FLOORS[n] && FLOORS[n].anim && L.floor.includes(i)); }
  const n = FC.n, pad = 40, cw = (n * 2 * IW + pad * 2), ch = (n * 2 * IH + 19 + pad * 2);
  c.setTransform(1, 0, 0, 1, 0, 0);
  for (let cy = Math.floor(Math.max(0, vt.y0) / n) * n; cy <= Math.min(L.h - 1, vt.y1); cy += n) for (let cx0 = Math.floor(Math.max(0, vt.x0) / n) * n; cx0 <= Math.min(L.w - 1, vt.x1); cx0 += n) {
    const ox = (cx0 - cy - n) * IW - pad, oy = (cx0 + cy) * IH - pad;
    const sx = ox * k + V.ox, sy = oy * k + V.oy;
    if (sx > V.w || sy > V.h || sx + cw * k < 0 || sy + ch * k < 0) continue;
    const key = cx0 + cy * 4096, sig = chunkSig(L, cx0, cy);
    let e = FC.map.get(key);
    if (!e || e.sig !== sig) {
      if (!e) { if (FC.map.size > 60) { const old = FC.map.keys().next().value; const oe = FC.map.get(old); FC.map.delete(old); e = oe; } else e = { cv: document.createElement('canvas') }; }
      e.sig = sig; e.cv.width = Math.ceil(cw * k); e.cv.height = Math.ceil(ch * k);
      const g = e.cv.getContext('2d'); g.setTransform(k, 0, 0, k, -ox * k, -oy * k);
      drawFloorTiles(g, L, cx0 - 1, cy - 1, cx0 + n, cy + n, false);
    }
    FC.map.delete(key); FC.map.set(key, e);
    c.drawImage(e.cv, Math.round(sx), Math.round(sy));
  }
  c.setTransform(k, 0, 0, k, V.ox, V.oy);
  if (FC.any) drawFloorTiles(c, L, vt.x0, vt.y0, vt.x1, vt.y1, true);
}

// box decorations by kind. Each draws on top of a plain box piece (s) of box b.
const PRODUCT_COLS = ['#ff5fa2', '#3d8bff', '#ffd23f', '#3fe0b0', '#ff9a2e', '#a46cff', '#ffffff', '#5ccf4f'];
const BOXDRAW = {
  plain(c, s, b) { isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces, b.top); },
  wall(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces, b.top);
    // baseboard and a stripe
    if (s.faces & 2) { c.fillStyle = shade(b.col, -.35); faceRect(c, 'y', s.x, s.y + s.d, b.z, 0, 0, s.w, .18); c.fill(); if (b.stripe) { c.fillStyle = b.stripe; faceRect(c, 'y', s.x, s.y + s.d, b.z, 0, b.h * .62, s.w, b.h * .68); c.fill(); } }
    if (s.faces & 4) { c.fillStyle = shade(b.col, -.45); faceRect(c, 'x', s.x + s.w, s.y, b.z, 0, 0, s.d, .18); c.fill(); if (b.stripe) { c.fillStyle = shade(b.stripe, -.15); faceRect(c, 'x', s.x + s.w, s.y, b.z, 0, b.h * .62, s.d, b.h * .68); c.fill(); } }
  },
  shelf(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces, b.top);
    const rows = Math.max(1, Math.floor(b.h / .45)), h = tileHash(s.x * 7 + 1, s.y * 3 + 2);
    for (const side of ['y', 'x']) {
      if (!(s.faces & (side === 'y' ? 2 : 4))) continue;
      const fx = side === 'y' ? s.x : s.x + s.w, fy = side === 'y' ? s.y + s.d : s.y, len = side === 'y' ? s.w : s.d;
      for (let r = 0; r < rows; r++) {
        const v0 = .12 + r * (b.h - .15) / rows;
        c.fillStyle = shade(b.col, -.5); faceRect(c, side, fx, fy, b.z, 0, v0, len, v0 + .04); c.fill();
        for (let k = 0; k < 4; k++) {
          const u0 = .06 + k * len / 4, hh = .18 + tileHash(k + r * 5, h * 99) * .14;
          c.fillStyle = (b.goods || PRODUCT_COLS)[((h * 50 + k * 3 + r * 7) | 0) % (b.goods || PRODUCT_COLS).length];
          faceRect(c, side, fx, fy, b.z, u0, v0 + .04, u0 + len / 4 - .08, v0 + .04 + hh); c.fill();
          c.strokeStyle = 'rgba(30,23,64,.3)'; c.lineWidth = .8; c.stroke();
        }
      }
    }
  },
  counter(c, s, b) { isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces, b.top || '#fff6e6'); if (s.faces & 2) { c.fillStyle = shade(b.col, .2); faceRect(c, 'y', s.x, s.y + s.d, b.z, .05, b.h * .3, s.w - .05, b.h * .45); c.fill(); } },
  glass(c, s, b) {
    c.globalAlpha = .35; isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, '#bfe8ff', s.faces, null, false); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; c.beginPath();
    if (s.faces & 2) { const a = faceY(c, s.x, s.y + s.d, b.z, .2, .2), d = faceY(c, s.x, s.y + s.d, b.z, .5, b.h - .2); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); }
    c.stroke();
    isoBox(c, s.x, s.y, b.z + b.h - .08, s.w, s.d, .08, b.col || '#8a8fb0', s.faces);
  },
  mattress(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces, shade(b.col, .25));
    c.strokeStyle = shade(b.col, -.15); c.lineWidth = 1; c.beginPath(); const t = b.z + b.h;
    c.moveTo(isoX(s.x + .1, s.y + .5), isoY(s.x + .1, s.y + .5, t)); c.lineTo(isoX(s.x + s.w - .1, s.y + .5), isoY(s.x + s.w - .1, s.y + .5, t)); c.stroke();
    c.fillStyle = shade(b.col, .4); c.beginPath(); c.arc(isoX(s.x + .5, s.y + .5), isoY(s.x + .5, s.y + .5, t), 1.6, 0, TAU); c.fill();
    if (b.pillow && s.i === 0 && s.j === 0) { isoBox(c, s.x + .1, s.y + .15, t, .3, .7, .14, '#ffffff', 7); }
  },
  arcade(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces);
    const side = b.facing || 'y';
    if (s.faces & (side === 'y' ? 2 : 4)) {
      const fx = side === 'y' ? s.x : s.x + s.w, fy = side === 'y' ? s.y + s.d : s.y, len = side === 'y' ? s.w : s.d;
      c.fillStyle = '#120c2a'; faceRect(c, side, fx, fy, b.z, .12, b.h * .5, len - .12, b.h * .88); c.fill();
      const ph = G.t * 3 + s.x * 2 + s.y;
      c.fillStyle = `hsl(${(ph * 40) % 360},90%,62%)`; faceRect(c, side, fx, fy, b.z, .2, b.h * .56 + Math.sin(ph) * .04, len - .2, b.h * .82); c.globalAlpha = .75; c.fill(); c.globalAlpha = 1;
      c.fillStyle = shade(b.col, .3); faceRect(c, side, fx, fy, b.z, .1, b.h * .4, len - .1, b.h * .47); c.fill();
      c.fillStyle = PAL.red; const p = (side === 'y' ? faceY : faceX)(c, fx, fy, b.z, len * .35, b.h * .44); c.beginPath(); c.arc(p[0], p[1], 2, 0, TAU); c.fill();
      c.fillStyle = PAL.yellow; const p2 = (side === 'y' ? faceY : faceX)(c, fx, fy, b.z, len * .6, b.h * .44); c.beginPath(); c.arc(p2[0], p2[1], 2, 0, TAU); c.fill();
    }
  },
  fridge(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col || '#e8f4ff', s.faces);
    if (s.faces & 2) { c.fillStyle = 'rgba(150,220,255,.55)'; faceRect(c, 'y', s.x, s.y + s.d, b.z, .08, .2, s.w - .08, b.h - .15); c.fill(); for (let k = 0; k < 3; k++) { c.fillStyle = PRODUCT_COLS[(k + s.i) % 8]; faceRect(c, 'y', s.x, s.y + s.d, b.z, .15 + k * .25, .3, .3 + k * .25, .62); c.fill(); } }
  },
  plant(c, s, b) {
    isoBox(c, s.x + .2, s.y + .2, b.z, .6, .6, .45, '#c96b3c', 7);
    const x = isoX(s.x + .5, s.y + .5), y = isoY(s.x + .5, s.y + .5, b.z + .45), sw = Math.sin(G.t * 1.5 + s.x) * 2;
    c.fillStyle = '#3fae4a'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * 7 + sw, y - 16 + Math.sin(a) * 4, 6, 12, a * .3, 0, TAU); c.fill(); }
    c.fillStyle = '#5ccf4f'; c.beginPath(); c.ellipse(x + sw, y - 22, 8, 12, 0, 0, TAU); c.fill();
  },
  sofa(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h * .55, b.col, s.faces, shade(b.col, .2));
    if (b.back === 'x' || !b.back) isoBox(c, s.x, s.y, b.z + b.h * .55, s.w, .25, b.h * .45, shade(b.col, -.05), s.faces & 5 | 2);
  },
  table(c, s, b) {
    const t = b.z + b.h;
    c.fillStyle = shade(b.col, -.45);
    for (const [u, v] of [[.12, .12], [.88, .12], [.12, .88], [.88, .88]]) { if (u < .5 && v < .5) continue; const x = s.x + u * s.w, y = s.y + v * s.d; c.fillRect(isoX(x, y) - 1.5, isoY(x, y, t), 3, b.h * ZPX - 4); }
    isoBox(c, s.x, s.y, t - .12, s.w, s.d, .12, b.col, s.faces);
  },
  crate(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col || '#d9a066', s.faces);
    c.strokeStyle = 'rgba(110,60,20,.5)'; c.lineWidth = 1.2;
    if (s.faces & 2) { faceRect(c, 'y', s.x, s.y + s.d, b.z, .08, .08, s.w - .08, b.h - .08); c.stroke(); const a = faceY(c, s.x, s.y + s.d, b.z, .08, .08), d = faceY(c, s.x, s.y + s.d, b.z, s.w - .08, b.h - .08); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(d[0], d[1]); c.stroke(); }
    if (s.faces & 1) { c.fillStyle = 'rgba(240,225,180,.7)'; c.beginPath(); pQuad(c, s.x + s.w * .42, s.y, b.z + b.h, s.w * .16, s.d); c.fill(); }
  },
  stove(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col || '#c3c8d8', s.faces, '#3a3550');
    const t = b.z + b.h, on = b.on;
    for (const [u, v] of [[.3, .3], [.7, .7]]) { c.strokeStyle = on ? '#ff7a1f' : '#6c6690'; c.lineWidth = 2; ellipse(c, s.x + u * s.w, s.y + v * s.d, t, .13, .13); c.stroke(); }
  },
  pillar(c, s, b) { isoCyl(c, s.x + s.w / 2, s.y + s.d / 2, b.z, Math.min(s.w, s.d) * .45, b.h, b.col); },
  sign(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces);
    if (b.text && s.i === s.nx - 1 && s.j === s.ny - 1) drawFaceText(c, b);
  },
  screen(c, s, b) {
    isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, '#1b1530', s.faces);
    if (s.faces & 2) { const ph = G.t * .5 + s.i * .3; c.fillStyle = `hsl(${(200 + Math.sin(ph) * 60) | 0},70%,${50 + Math.sin(G.t * 3 + s.i) * 10}%)`; faceRect(c, 'y', s.x, s.y + s.d, b.z, 0, .15, s.w, b.h - .15); c.fill(); }
  },
  ball(c, s, b) { isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces); const h = tileHash(s.x, s.y); for (let k = 0; k < 4; k++) { c.fillStyle = PRODUCT_COLS[(h * 40 + k) % 8 | 0]; c.beginPath(); c.arc(isoX(s.x + .2 + tileHash(k, s.y) * .6, s.y + .2 + tileHash(s.x, k) * .6), isoY(s.x + .5, s.y + .5, b.z + b.h) + 2, 3, 0, TAU); c.fill(); } },
  rail(c, s, b) {
    const t = b.z + b.h; c.strokeStyle = b.col; c.lineWidth = 2;
    c.beginPath(); c.moveTo(isoX(s.x, s.y + s.d / 2), isoY(s.x, s.y + s.d / 2, t)); c.lineTo(isoX(s.x + s.w, s.y + s.d / 2), isoY(s.x + s.w, s.y + s.d / 2, t)); c.stroke();
    c.fillStyle = 'rgba(190,230,255,.3)'; c.beginPath(); pQuad(c, s.x, s.y + s.d / 2 - .02, b.z, s.w, .04); c.fill();
    for (const u of [0, s.w]) { c.beginPath(); c.moveTo(isoX(s.x + u, s.y + s.d / 2), isoY(s.x + u, s.y + s.d / 2, b.z)); c.lineTo(isoX(s.x + u, s.y + s.d / 2), isoY(s.x + u, s.y + s.d / 2, t)); c.stroke(); }
  }
};
// text painted on a box's +y face (along x) or +x face (along y)
function drawFaceText(c, b) {
  c.save();
  const side = b.textSide || (b.w >= b.d ? 'y' : 'x');
  if (side === 'y') { c.transform(IW, IH, 0, -ZPX, isoX(b.x, b.y + b.d), isoY(b.x, b.y + b.d, b.z)); }
  else { c.transform(IW, -IH, 0, -ZPX, isoX(b.x + b.w, b.y + b.d), isoY(b.x + b.w, b.y + b.d, b.z)); }
  const len = side === 'y' ? b.w : b.d;
  c.font = `900 ${b.h * .62}px 'Lilita One', 'Baloo 2', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.scale(1, -1);
  c.lineWidth = .08; c.strokeStyle = PAL.ink; c.fillStyle = b.textCol || '#fff';
  const tw = c.measureText(b.text).width, sc = Math.min(1, (len - .2) / tw);
  c.save(); c.translate(len / 2, -b.h / 2); c.scale(sc, 1); c.strokeText(b.text, 0, 0); c.fillText(b.text, 0, 0); c.restore();
  c.restore();
}
function drawSeg(c, s) { const b = s.b; (BOXDRAW[b.kind] || BOXDRAW.plain)(c, s, b); if (b.glow) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .2 + Math.sin(G.t * 4) * .1; isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.glow, s.faces, null, false); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; } }
function drawDyn(c, b) {
  const s = { x: b.x, y: b.y, w: b.w, d: b.d, faces: 7, i: 0, j: 0, nx: 1, ny: 1 };
  (BOXDRAW[b.kind] || BOXDRAW.plain)(c, s, b);
}
