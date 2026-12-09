/* ---------- the county ----------
   Everything here is a pure function of the seed: ask about any spot and you get the same answer every time, so nothing
   has to be stored. Districts are blobs round seeded centres; roads lie on a 64 m grid (a main road every 512 m
   everywhere, side streets where a district wants them); each 32 m chunk between the roads holds its buildings. */
const Z = { FARM: 0, WOODS: 1, LAKE: 2, DOWN: 3, SUB: 4, IND: 5, TRAIL: 6 };
const ZNAME = ['Farmland', 'Woods', 'Lake', 'Downtown', 'Suburb', 'Industrial', 'Trailer park'];
const ZCOL = ['#7fae5b', '#3f7a4a', '#4a8fc7', '#b9b4aa', '#8fbf6a', '#a39a8c', '#a8b87a'];
// landmarks: hand-designed places dropped into the generated town (one of each), with what is found there
const LANDMARKS = [['hospital', 'Hospital', 4], ['police', 'Police station', 2], ['fire', 'Fire station', 2], ['school', 'School', 2], ['mall', 'Mall', 2], ['market', 'Supermarket', 1], ['library', 'Library', 2],
  ['townhall', 'Town hall', 3], ['gunshop', 'Gun shop', 1], ['hardware', 'Hardware shop', 1], ['pharmacy', 'Pharmacy', 1], ['sports', 'Sports shop', 1], ['cinema', 'Cinema', 2], ['church', 'Church', 2], ['diner', 'Diner', 1],
  ['bar', 'Bar', 1], ['motel', 'Motel', 2], ['gas', 'Gas station', 1], ['garage', 'Mechanic', 1], ['vet', 'Vet clinic', 1], ['radio', 'Radio station', 2], ['bowling', 'Bowling alley', 1], ['bookshop', 'Bookshop', 1]];
function makeTown(seed) {
  const R = mulberry(seed), a0 = R() * TAU, C = WORLD / 2, at = (a, d) => [C + Math.cos(a) * d, C + Math.sin(a) * d];
  const T = { seed, down: [C + (R() - .5) * 300, C + (R() - .5) * 300, 400], subs: [], ind: null, trail: null, lake: null, lm: new Map() };
  for (let i = 0; i < 3; i++) { const p = at(a0 + i * TAU / 3 + (R() - .5) * .5, 780 + R() * 260); T.subs.push([p[0], p[1], 400 + R() * 90]); }
  { const p = at(a0 + TAU / 6 + (R() - .5) * .4, 760 + R() * 120); T.ind = [p[0], p[1], 300]; }
  { const p = at(a0 + TAU / 2 + (R() - .5) * .4, 1350 + R() * 150); T.trail = [p[0], p[1], 170]; }
  { const p = at(a0 + TAU * 5 / 6 + (R() - .5) * .4, 1450 + R() * 150); T.lake = [p[0], p[1], 380, 250, R() * 3]; }
  // which district a spot is in (edges wobble with noise so nothing is a perfect circle)
  T.zone = (x, z) => {
    const w = (noise(x / 90, z / 90, seed) - .5) * 110, d = (c) => Math.hypot(x - c[0], z - c[1]) + w;
    { const L = T.lake, co = Math.cos(L[4]), si = Math.sin(L[4]), dx = x - L[0], dz = z - L[1], u = (dx * co + dz * si) / L[2], v = (-dx * si + dz * co) / L[3]; if (u * u + v * v < 1 + w / 400) return Z.LAKE; }
    if (d(T.down) < T.down[2]) return Z.DOWN; if (d(T.ind) < T.ind[2]) return Z.IND; if (d(T.trail) < T.trail[2]) return Z.TRAIL;
    for (const s of T.subs) if (d(s) < s[2]) return Z.SUB;
    return noise(x / 260, z / 260, seed + 7) > .56 ? Z.WOODS : Z.FARM;
  };
  // roads: is there one along the 64 m grid line k, beside the 64 m cell c? (v: the line runs north-south)
  T.road = (k, c, v) => {
    if (k <= 0 || k >= WORLD / 64) return false; const x = v ? k * 64 : c * 64 + 32, z = v ? c * 64 + 32 : k * 64, zn = T.zone(x, z);
    if (zn === Z.LAKE) return false; if (k % 8 === 0) return true;
    if (zn === Z.DOWN || zn === Z.TRAIL) return true; if (zn === Z.SUB) return v ? k % 2 === 0 : true; if (zn === Z.IND) return k % 2 === 0;
    return false;
  };
  // the landmarks take the downtown chunks nearest the middle, shuffled by the seed (the gas station and motel go to the edge)
  { const dc = [Math.floor(T.down[0] / CH), Math.floor(T.down[1] / CH)], cand = [];
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const cx = dc[0] + i, cz = dc[1] + j; if (T.zone(cx * CH + 16, cz * CH + 16) === Z.DOWN) cand.push([cx, cz, Math.hypot(i, j) + hash(cx, cz, seed) * 5]); }
    cand.sort((a, b) => a[2] - b[2]); LANDMARKS.forEach((L, i) => { const q = cand[Math.min(cand.length - 1, i * 2 + 1)]; if (q) T.lm.set(q[0] + ',' + q[1], L); }); }
  return T;
}
// what a room holds: [name, width, depth, height, colour, loot table]. Furniture is also what you search.
const FURN = {
  kitchen: [['Fridge', .9, .8, 1.8, 0xe8ecef, 'fridge'], ['Counter', 2.2, .7, .95, 0xc9b28f, 'kitchen'], ['Stove', .8, .7, .95, 0x9aa0a6, 'kitchen']],
  living: [['Sofa', 2.2, .9, .8, 0x7a8fb5, null], ['Shelf', 1.4, .4, 1.8, 0x8a6a48, 'shelf'], ['TV stand', 1.3, .5, .6, 0x4a4038, 'shelf']],
  bedroom: [['Bed', 1.6, 2.1, .6, 0xd9c9b0, null], ['Wardrobe', 1.3, .6, 2, 0x8a6a48, 'wardrobe'], ['Bedside table', .5, .5, .6, 0x8a6a48, 'bedside']],
  bathroom: [['Cabinet', .8, .35, 1.2, 0xe8ecef, 'medicine'], ['Bath', 1.7, .8, .6, 0xf4f6f8, null]],
  garage: [['Workbench', 2.2, .7, .95, 0x7a6a58, 'tools'], ['Tool crate', .9, .7, .7, 0xb85a3a, 'tools'], ['Shelf', 1.6, .5, 1.9, 0x8a8f96, 'tools']],
  shop: [['Shelves', 3.2, .6, 1.8, 0xaab0b8, 'shop'], ['Shelves', 3.2, .6, 1.8, 0xaab0b8, 'shop'], ['Counter', 2.4, .8, 1, 0xc9b28f, 'till']],
  office: [['Desk', 1.6, .8, .78, 0x8a6a48, 'desk'], ['Filing cabinet', .6, .6, 1.3, 0x8a8f96, 'desk'], ['Shelf', 1.4, .4, 1.8, 0x8a6a48, 'shelf']],
  store: [['Crate', 1.1, 1.1, 1, 0xb08a58, 'crate'], ['Crate', 1.1, 1.1, 1, 0xb08a58, 'crate'], ['Metal shelf', 2.4, .6, 2, 0x8a8f96, 'crate']],
  ward: [['Bed', 1, 2.1, .7, 0xf4f6f8, null], ['Medicine cabinet', 1, .4, 1.8, 0xe8ecef, 'medicine'], ['Locker', .6, .6, 1.9, 0x8a8f96, 'medicine']],
  armoury: [['Gun locker', 1.2, .5, 1.9, 0x4a5058, 'guns'], ['Locker', .6, .6, 1.9, 0x8a8f96, 'guns'], ['Desk', 1.6, .8, .78, 0x8a6a48, 'desk']],
};
const LOOT = {
  fridge: ['Milk', 'Eggs', 'Cheese', 'Leftover stew', 'Apple', 'Butter', 'Soda', 'Lettuce'], kitchen: ['Canned beans', 'Canned soup', 'Rice', 'Pasta', 'Kitchen knife', 'Frying pan', 'Can opener', 'Matches', 'Salt', 'Rolling pin'],
  shelf: ['Book', 'Magazine', 'Skill book', 'Batteries', 'Candle', 'Board game', 'Radio'], wardrobe: ['Jacket', 'Jeans', 'Boots', 'Sheet', 'Belt', 'Backpack', 'Wool hat'], bedside: ['Flashlight', 'Painkillers', 'Watch', 'Notebook', 'Lighter', 'Sleeping pills'],
  medicine: ['Bandage', 'Painkillers', 'Disinfectant', 'Antibiotics', 'Splint', 'Cotton balls', 'Tweezers', 'Vitamins'], tools: ['Hammer', 'Nails', 'Crowbar', 'Wrench', 'Saw', 'Duct tape', 'Screwdriver', 'Rope', 'Hand axe', 'Fuel can', 'Planks'],
  shop: ['Canned beans', 'Crisps', 'Water bottle', 'Chocolate', 'Cereal', 'Batteries', 'Tissues', 'Soda', 'Dog food'], till: ['Lighter', 'Gum', 'Pen', 'Key ring'], desk: ['Pen', 'Paper', 'Stapler', 'Key', 'Map of the county', 'Scissors'],
  crate: ['Planks', 'Nails', 'Metal sheet', 'Rope', 'Tarp', 'Canned beans', 'Sandbag', 'Wire'], guns: ['Pistol', 'Pistol rounds', 'Shotgun', 'Shotgun shells', 'Hunting rifle', 'Rifle rounds', 'Holster', 'Cleaning kit'],
};
// which rooms a kind of building is split into
const ROOMS = { house: ['living', 'kitchen', 'bedroom', 'bathroom', 'bedroom', 'garage'], trailer: ['living', 'bedroom'], shop: ['shop', 'store'], office: ['office', 'office', 'office', 'store'], warehouse: ['store', 'store', 'office'], farm: ['kitchen', 'living', 'bedroom', 'bathroom'], barn: ['store'], cabin: ['living', 'bedroom'],
  hospital: ['ward', 'ward', 'ward', 'office', 'store', 'ward'], police: ['office', 'armoury', 'office', 'store'], gunshop: ['shop', 'armoury'], pharmacy: ['shop', 'ward'], fire: ['garage', 'office', 'kitchen', 'bedroom'], school: ['office', 'office', 'kitchen', 'store', 'office', 'office'], hardware: ['shop', 'garage'], garage: ['garage', 'office'] };
const WALLC = { house: [0xe9dcc3, 0xd8c9a8, 0xc9d3dc, 0xe3c8b0, 0xb9c7a8], trailer: [0xd9dde0, 0xc8d6c0], shop: [0xc9a98a, 0xb8b0a0, 0xa9b8c0], office: [0x9aa6b2, 0xb2aaa0], warehouse: [0x9a9f8a, 0x8f989f], farm: [0xf0e6d0], barn: [0xa8503a], cabin: [0x8a6a48], lm: [0xd0c4b0, 0xb8c0c8, 0xc8b8a0] };
const ROOFC = { house: [0x8a4a3a, 0x5a6470, 0x6a5a48, 0x4a5a4a], trailer: [0xa8b0b8], shop: [0x5a5f66], office: [0x4a4f56], warehouse: [0x6a7078], farm: [0x7a3a2a], barn: [0x5a2a20], cabin: [0x3f4a38], lm: [0x4a4f56] };
// the buildings in one chunk, with the ground info a chunk needs. Pure: the same chunk always comes out the same.
function chunkPlan(T, cx, cz) {
  const x0 = cx * CH, z0 = cz * CH, s = T.seed, zn = T.zone(x0 + 16, z0 + 16), h = (n) => hash(cx * 7 + n, cz * 13 + n * 3, s);
  const rW = cx % 2 === 0 && T.road(cx / 2, Math.floor(cz / 2), true), rE = cx % 2 !== 0 && T.road((cx + 1) / 2, Math.floor(cz / 2), true), rN = cz % 2 === 0 && T.road(cz / 2, Math.floor(cx / 2), false), rS = cz % 2 !== 0 && T.road((cz + 1) / 2, Math.floor(cx / 2), false);
  const P = { cx, cz, x0, z0, zone: zn, rW, rE, rN, rS, b: [], trees: [], cars: [], fences: [] };
  // the ground free of road and pavement
  const ax = x0 + (rW ? 7 : 2), bx = x0 + CH - (rE ? 7 : 2), az = z0 + (rN ? 7 : 2), bz = z0 + CH - (rS ? 7 : 2), w = bx - ax, d = bz - az;
  const face = rS ? 2 : rN ? 0 : rE ? 1 : rW ? 3 : 2;   // the side its front door is on: 0 north, 1 east, 2 south, 3 west
  const add = (kind, x, z, bw, bd, floors, name, fc) => { const col = WALLC[WALLC[kind] ? kind : 'lm'], rc = ROOFC[ROOFC[kind] ? kind : 'lm'], B = { id: cx * NCH + cz + ':' + P.b.length, kind, name: name || null, x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2, w: Math.round(bw), d: Math.round(bd), floors, face: fc == null ? face : fc, wall: col[Math.floor(h(31 + P.b.length) * col.length)], roof: rc[Math.floor(h(41 + P.b.length) * rc.length)], gable: kind === 'house' || kind === 'farm' || kind === 'barn' || kind === 'cabin' };
    layoutRooms(B, s); P.b.push(B); return B; };
  const lm = T.lm.get(cx + ',' + cz);
  if (zn === Z.LAKE) return P;
  if (lm && w > 18 && d > 18) add(ROOMS[lm[0]] ? lm[0] : 'office', ax + 1, az + 1, w - 2, d - 2, lm[2], lm[1]);
  else if (zn === Z.DOWN) { if (h(1) < .9) { const k = h(2) < .5 ? 'shop' : 'office'; add(k, ax + 1, az + 1, w - 2, d - 2, k === 'office' ? 2 + Math.floor(h(3) * 3) : 1); } if (rS || rN) P.cars.push([x0 + 6 + h(4) * 20, rS ? z0 + CH - 5.4 : z0 + 5.4, 0, h(5)]); }
  else if (zn === Z.SUB) {
    if (h(1) < .93) { const bw = 10 + Math.floor(h(2) * 4), bd = 8 + Math.floor(h(3) * 4), hx = ax + 2 + h(4) * Math.max(0, w - bw - 4), hz = face === 2 ? bz - bd - 3 : face === 0 ? az + 3 : az + 2 + h(5) * Math.max(0, d - bd - 4);
      add('house', hx, hz, bw, bd, h(6) < .3 ? 2 : 1); P.fences.push([ax, az, w, d]); }
    for (let i = 0; i < 3; i++) if (h(10 + i) < .6) P.trees.push([ax + 1 + h(20 + i) * (w - 2), face === 2 ? az + 1 + h(30 + i) * 6 : bz - 1 - h(30 + i) * 6, .8 + h(40 + i) * .5]);
    if (h(7) < .35) P.cars.push([face === 2 ? x0 + 8 + h(8) * 16 : x0 + 8, face === 2 ? z0 + CH - 5.4 : z0 + 5.4, 0, h(9)]);
  }
  else if (zn === Z.IND) { if (h(1) < .7) add('warehouse', ax + 1, az + 1, w - 2, d - 2, 2); else for (let i = 0; i < 4; i++) P.cars.push([ax + 4 + (i % 2) * 9, az + 5 + Math.floor(i / 2) * 9, 1, h(50 + i)]); }
  else if (zn === Z.TRAIL) { for (let i = 0; i < 2; i++) if (h(1 + i) < .85) add('trailer', ax + 2 + i * 12, az + 4 + h(3 + i) * 4, 5, 12, 1, null, 3); }
  else if (zn === Z.FARM) { if (h(1) < .022 && w > 20) { add('farm', ax + 2, az + 3, 12, 9, 2); add('barn', ax + 16, az + 12, 9, 12, 2); } else if (h(2) < .3) for (let i = 0; i < 2; i++) P.trees.push([x0 + 3 + h(20 + i) * 26, z0 + 3 + h(30 + i) * 26, 1 + h(40 + i) * .5]); P.field = h(3) < .55 ? 1 + Math.floor(h(4) * 3) : 0; }
  else if (zn === Z.WOODS) { const n = 9 + Math.floor(h(1) * 8); for (let i = 0; i < n; i++) P.trees.push([x0 + 1 + h(20 + i) * 30, z0 + 1 + h(60 + i) * 30, .9 + h(100 + i) * .9]); if (h(2) < .012) add('cabin', x0 + 11, z0 + 11, 8, 7, 1, null, 2); }
  return P;
}
// split a building's floor into rooms, put a door in every inside wall and on the front, and furniture round the walls
function layoutRooms(B, seed) {
  const R = mulberry((hash(B.x * 3, B.z * 5, seed) * 1e9) | 0), types = ROOMS[B.kind] || ROOMS.office, rooms = [], walls = [], want = Math.max(1, Math.min(types.length, Math.floor(B.w * B.d / 22)));
  let rects = [{ x: 0, z: 0, w: B.w, d: B.d }];
  for (let guard = 0; rects.length < want && guard < 20; guard++) { rects.sort((a, b) => b.w * b.d - a.w * a.d); const r = rects[0], alongX = r.w >= r.d, L = alongX ? r.w : r.d; if (L < 7) break; const cut = Math.round(lp(.4, .6, R()) * L);
    const door = 1 + R() * ((alongX ? r.d : r.w) - 3.4);   // where the doorway is, along the new wall
    walls.push(alongX ? { x: r.x + cut, z: r.z, len: r.d, v: true, door } : { x: r.x, z: r.z + cut, len: r.w, v: false, door });
    rects.splice(0, 1, alongX ? { x: r.x, z: r.z, w: cut, d: r.d } : { x: r.x, z: r.z, w: r.w, d: cut }, alongX ? { x: r.x + cut, z: r.z, w: r.w - cut, d: r.d } : { x: r.x, z: r.z + cut, w: r.w, d: r.d - cut }); }
  B.furn = [];
  rects.forEach((r, i) => { const type = types[i % types.length]; rooms.push(Object.assign({ type }, r)); const list = FURN[type] || [];
    list.forEach((f, k) => { const side = (k + i) % 4, fw = side % 2 ? f[2] : f[1], fd = side % 2 ? f[1] : f[2]; if (fw > r.w - 1.6 || fd > r.d - 1.6) return;
      const t = .2 + R() * .6, x = side === 0 || side === 2 ? r.x + .5 + t * (r.w - fw - 1) : side === 1 ? r.x + r.w - fw - .35 : r.x + .35, z = side === 1 || side === 3 ? r.z + .5 + t * (r.d - fd - 1) : side === 0 ? r.z + .35 : r.z + r.d - fd - .35;
      if (B.furn.some(q => x < q.x + q.w + .3 && x + fw + .3 > q.x && z < q.z + q.d + .3 && z + fd + .3 > q.z)) return;
      B.furn.push({ n: f[0], x, z, w: fw, d: fd, h: f[3], col: f[4], loot: f[5], i: B.furn.length }); }); });
  B.rooms = rooms; B.walls = walls; B.door = 1.5 + R() * ((B.face % 2 ? B.d : B.w) - 4.2);
}
// what is in a container: rolled from its table the first time anyone looks, the same every time after (until taken)
function lootOf(T, B, f) { if (!f.loot) return []; const R = mulberry((hash(f.i + 1, (B.x * 31 + B.z) | 0, T.seed) * 1e9) | 0), tab = LOOT[f.loot], n = R() < .18 ? 0 : 1 + Math.floor(R() * 3.4), out = []; for (let i = 0; i < n; i++) out.push(tab[Math.floor(R() * tab.length)]); return out; }
// the whole county, counted (the spike's proof of size): buildings by kind, rooms, containers, and how long it took
function countyStats(T) { const t0 = performance.now(), kinds = {}, zones = new Array(7).fill(0); let b = 0, rooms = 0, cont = 0, lm = 0;
  for (let cx = 0; cx < NCH; cx++) for (let cz = 0; cz < NCH; cz++) { const P = chunkPlan(T, cx, cz); zones[P.zone]++; for (const B of P.b) { b++; kinds[B.kind] = (kinds[B.kind] || 0) + 1; rooms += B.rooms.length; cont += B.furn.filter(f => f.loot).length; if (B.name) lm++; } }
  return { buildings: b, rooms, containers: cont, landmarks: lm, kinds, zones: Object.fromEntries(zones.map((n, i) => [ZNAME[i], n])), ms: Math.round(performance.now() - t0), km: WORLD / 1000 }; }
