  /* ================= the abandoned city: decay, landmarks and street junk (data and the painted ground) ================= */
  // Everything here is decided once per district from its seed, with its own random stream, so the map layout (roads,
  // lots, buildings, shops) is exactly what genCity made. About 70% of the buildings show some decay (b.dk 1..3), a few
  // heavy ones have a collapsed corner (b.cc), some become landmarks (b.lm: hospital, police, market, diner, apartments,
  // parking garage), and the streets get lamps, signals, signs, trash cans, crates, barricades, wrecks, rubble and fences.
  // The 3D side is in 74-world3.js; the ground grime is painted into the ground squares below.

  /* ---------- the washed-out palette: darker, slightly desaturated, overcast ---------- */
  const hexRGB = h => typeof h === 'number' ? [h >> 16 & 255, h >> 8 & 255, h & 255] : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgbHex = (c, num) => { const n = (Math.round(cl(c[0], 0, 255)) << 16) | (Math.round(cl(c[1], 0, 255)) << 8) | Math.round(cl(c[2], 0, 255)); return num ? n : '#' + n.toString(16).padStart(6, '0'); };
  function grime(h, s = .3, d = .86, tint) {
    if (typeof h !== 'number' && (typeof h !== 'string' || h[0] !== '#' || h.length !== 7)) return h;
    const c = hexRGB(h), l = c[0] * .3 + c[1] * .59 + c[2] * .11;
    const o = c.map(v => (v + (l - v) * s) * d);
    if (tint) { const t = hexRGB(tint[0]); for (let i = 0; i < 3; i++) o[i] = o[i] + (t[i] - o[i]) * tint[1]; }
    return rgbHex(o, typeof h === 'number');
  }
  const mixC = (a, b, k) => { const x = hexRGB(a), y = hexRGB(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * k), typeof a === 'number'); };
  // per district: how washed out, and the light (Downtown darker alleys, Industrial heavy fog, Snow cold blue, Beach cloudy)
  const GRIME = { oldtown: {}, downtown: { d: .82 }, beach: { s: .22, sky: [0x9aa6aa, .45] }, industrial: { s: .34, d: .8, fog: .68 }, desert: { s: .2, d: .9 },
    snow: { s: .2, d: .95, hemi: [0xc8dcff, .5], sun: [0xc8d8ff, .5] }, future: { s: .08, d: .92 } };
  function grimeTheme(t, id) {
    const o = Object.assign({}, t), G = GRIME[id] || {}, s = G.s === undefined ? .3 : G.s, d = G.d || .86, gt = ['#4a5238', .1];
    for (const k of ['road', 'walk', 'curb', 'lot', 'gas', 'bld', 'shore']) o[k] = grime(o[k], s, d);
    o.grass = grime(o.grass, s + .08, d * .95, gt); o.water = grime(o.water, s, d * .9); o.sea = grime(o.sea, s, d * .9);
    o.plaza = (o.plaza || []).map(c => grime(c, s, d)); o.walls = o.walls.map(c => grime(c, s, d * .96)); o.roofs = o.roofs.map(c => grime(c, s, d * .9));
    o.treeCols = o.treeCols.map(c => grime(c, s * .8, d * .92, gt)); o.line = grime(o.line, .35, .82);
    o.sky = mixC(o.sky, (G.sky || [0x7e887c, .38])[0], (G.sky || [0, .38])[1]); o.sky = grime(o.sky, .1, .9);
    o.hemi = mixC(o.hemi, (G.hemi || [0xc8d0bc, .45])[0], (G.hemi || [0, .45])[1]); o.sun = mixC(o.sun, (G.sun || [0xe8b888, .4])[0], (G.sun || [0, .4])[1]);
    o.fogN = (o.fogN || 1150) * .82 * (G.fog || 1); o.fogF = (o.fogF || 2650) * .88 * (G.fog || 1);
    if (o.mini) { const m = {}; for (const k in o.mini) m[k] = o.mini[k].map(v => v * .88); o.mini = m; }
    return o;
  }

  /* ---------- the plan: which building decays how, the landmarks, the street junk ---------- */
  const LM_INFO = {
    hosp: { name: 'HOSPITAL', wall: '#cfcabd', roof: '#8a9098' }, police: { name: 'POLICE', wall: '#4f5c6e', roof: '#3a414c' }, market: { name: 'MARKET', wall: '#a8957a', roof: '#6e6a62' },
    diner: { name: 'DINER', wall: '#9ab0a4', roof: '#7a5a50' }, apts: { name: 'APARTMENTS', wall: '#9a7a66', roof: '#5e5a58' }, park: { name: 'PARKING', wall: '#8e8e8a', roof: '#6e6f72' },
  };
  function decayCity(seed) {
    const r = mulberry((seed ^ 0x5eedd3c) >>> 0), dist = city.dist, B = city.bld;
    const bt = new Int16Array(MW * MH).fill(-1); B.forEach((b, i) => { for (let y = b.y / T; y < (b.y + b.h) / T; y++) for (let x = b.x / T; x < (b.x + b.w) / T; x++) bt[y * MW + x] = i; });
    const dT = new Uint8Array(MW * MH), zT = new Uint8Array(MW * MH);
    const far = (list, x, y, dd) => !list.some(q => hyp(q.x - x, q.y - y) < dd);
    const shopNear = (x, y, dd) => city.shops.some(s => hyp(s.x - x, s.y - y) < dd) || (city.skulls || []).some(s => hyp(s.x - x, s.y - y) < dd * .6);
    // how worn each building is: 0 kept (30%), 1 light, 2 worn, 3 wrecked
    for (const b of B) {
      const k = r(); b.dk = b.shop ? (k < .6 ? 1 : 0) : k < .3 ? 0 : k < .62 ? 1 : k < .86 ? 2 : 3; b.ds = r();
      b.cc = b.dk === 3 && !b.shop && !b.pad && b.w >= 192 && b.h >= 192 && r() < .75 ? 1 + Math.floor(r() * 4) : 0;
      b.lit = !b.shop && (b.dk === 0 ? r() < .45 : r() < .2) ? (b.dk === 0 ? 1 : 2) : 0;   // 1: survivors' warm lights, 2: a flickering light left on
      b.fr = bFront(b); b.lm = null;
      for (let y = b.y / T; y < (b.y + b.h) / T; y++) for (let x = b.x / T; x < (b.x + b.w) / T; x++) dT[y * MW + x] = b.dk;
    }
    // landmarks, spread out over the district
    const lms = [], pool = B.filter(b => !b.shop && b.fr && !b.pad && !b.cc).sort(() => r() - .5);
    const want = [['hosp', 2, b => b.w * b.h >= 6 * T * T], ['police', 2, b => b.w * b.h >= 4 * T * T], ['market', 2, b => b.w * b.h >= 4 * T * T], ['diner', 3, () => true],
      ['apts', 3, b => b.hgt > 1.5], ['park', 2, b => b.w * b.h >= 6 * T * T && b.w >= 192 && b.h >= 192]];
    for (const [k, n, ok] of want) for (let i = 0, got = 0; i < pool.length && got < n; i++) {
      const b = pool[i]; if (b.lm || !ok(b) || !far(lms.filter(q => q.k === k), b.x, b.y, 2200) || !far(lms, b.x, b.y, 500)) continue;
      const L = LM_INFO[k]; b.lm = k; b.wall = grime(L.wall, .2, .95); b.roof = grime(L.roof, .2, .95); b.glass = false; got++; lms.push({ k, x: b.x, y: b.y, b });
      if (k === 'hosp' || k === 'police') b.dk = Math.min(b.dk, 2);
      if (k === 'park') { b.floors = Math.min(Math.max(2, b.floors), 4); b.h3 = b.floors * 30 + 12; b.dk = Math.min(b.dk, 1); b.lit = 2; }
      if (k === 'apts') b.lit = b.lit || (r() < .5 ? 1 : 2);
    }
    // zones on open lots: two construction sites, an underground car park entrance or two, emergency shelters on plazas
    const zones = [], box3 = (x, y, t) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (tAt(x + i, y + j) !== t) return false; return true; };
    const findZ = (t, n, kind, dd) => { for (let k = 0, got = 0; k < 4000 && got < n; k++) { const x = 4 + Math.floor(r() * (MW - 10)), y = 4 + Math.floor(r() * (MH - 10)); if (!box3(x, y, t) || !far(zones, x * T, y * T, dd) || shopNear(x * T + 96, y * T + 96, 260)) continue; zones.push({ k: kind, x: x * T, y: y * T, tx: x, ty: y }); got++; } };
    findZ(LOT, 2, 'build', 1800); findZ(PLAZA, 2, 'shelter', 1800); findZ(LOT, 2, 'ramp', 1500);
    if (zones.filter(z => z.k === 'build').length < 2) findZ(GRASS, 1, 'build', 1800);
    for (const z of zones) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (z.k !== 'ramp' || i === 1) zT[(z.ty + j) * MW + z.tx + i] = z.k === 'build' ? 1 : z.k === 'shelter' ? 2 : 3;
    city.parking = city.parking.filter(p => !zT[Math.floor(p.y / T) * MW + Math.floor(p.x / T)]);
    // street furniture and junk
    const junk = [], lamps = [], wrecks = [], rub = [], fences = [], aid = [], tufts = [], posters = [];
    const addJ = (k, x, y, o) => { const j = Object.assign({ k, x, y, x0: x, y0: y, a: r() * TAU, r: 9, hp: 0 }, o || {}); j.a0 = j.a; junk.push(j); return j; };
    for (let ty = 3; ty < MH - 3; ty++) for (let tx = 3; tx < MW - 3; tx++) {
      const t = tAt(tx, ty), h = th(tx * 5 + 3, ty * 3 + 11), cx = tx * T + 32, cy = ty * T + 32;
      if (t === WALK) {
        // which way is the road, which way the building
        let rd = null, bd = null; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = tAt(tx + dx, ty + dy); if (n === ROAD && !rd) rd = [dx, dy]; if (n === BLD && !bd) bd = [dx, dy]; }
        if (rd && !bd && ((tx * 3 + ty * 7) % 5 === 0) && far(lamps, cx, cy, 300) && !shopNear(cx, cy, 90)) {
          const x = cx + rd[0] * 22, y = cy + rd[1] * 22; lamps.push({ k: 'lamp', x, y, a: Math.atan2(rd[1], rd[0]), st: h < .42 ? 0 : h < .8 ? 1 : 2, ph: r() * 50 });
        }
        if (bd && h > .86 && !shopNear(cx, cy, 80)) { const j = addJ(h > .95 ? 'bag' : 'can', cx + bd[0] * 20 + rr2(r, -12, 12) * Math.abs(bd[1]), cy + bd[1] * 20 + rr2(r, -12, 12) * Math.abs(bd[0]), { r: 8 }); if (r() < .35) { j.tip = 1; j.roll = r() * TAU; } }
        if (bd && dT[(ty + bd[1]) * MW + tx + bd[0]] >= 2 && h < .3) rub.push({ x: cx + bd[0] * 22, y: cy + bd[1] * 22, s: .7 + r() * .7, dx: bd[0], dy: bd[1] });
        if (bd && dT[(ty + bd[1]) * MW + tx + bd[0]] >= 2 && h > .3 && h < .36) for (let n = 0; n < 3; n++) addJ('brick', cx + bd[0] * 14 + rr2(r, -14, 14), cy + bd[1] * 14 + rr2(r, -14, 14), { r: 4 });
        if (h > .45 && h < .5 && (rd || bd)) tufts.push({ x: cx + rr2(r, -26, 26), y: cy + rr2(r, -26, 26), s: .6 + r() * .6 });
      } else if (t === GRASS) {
        // damaged fences along park edges that face a sidewalk
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) === WALK && th(tx * 11 + dx, ty * 13 + dy) < .42 && !zT[ty * MW + tx]) fences.push({ x: cx + dx * 30, y: cy + dy * 30, ax: dy !== 0 ? 1 : 0, s: th(tx + dx * 7, ty + dy * 5) });
        if (h < .08 && tAt(tx + 1, ty) === GRASS && tAt(tx - 1, ty) === GRASS) addJ('crate', cx + rr2(r, -14, 14), cy + rr2(r, -14, 14), { r: 11, hp: 26 });
      } else if (t === LOT && !zT[ty * MW + tx]) {
        const hasCar = city.parking.some(p => Math.abs(p.x - cx) < 20 && Math.abs(p.y - cy) < 20);
        if (!hasCar && h < .2 && far(wrecks, cx, cy, 380) && !shopNear(cx, cy, 160)) wrecks.push({ x: cx, y: cy, a: (r() < .5 ? 0 : Math.PI / 2) + rr2(r, -.4, .4), kind: pickW(r, dist), flip: r() < .15 });
        else if (!hasCar && h > .9) { const n = 1 + Math.floor(r() * 3); for (let q = 0; q < n; q++) addJ('crate', cx + rr2(r, -18, 18), cy + rr2(r, -18, 18), { r: 11, hp: 26, a: r() * .5 }); }
        if (h > .6 && h < .64) addJ('barr', cx, cy, { r: 12, a: r() < .5 ? 0 : Math.PI / 2 });
      } else if (t === PLAZA && !zT[ty * MW + tx]) {
        if (h < .05 && far(aid, cx, cy, 1600)) aid.push({ x: cx, y: cy, a: r() < .5 ? 0 : Math.PI / 2 });
        else if (h > .93) addJ('can', cx + rr2(r, -20, 20), cy + rr2(r, -20, 20), { r: 8, tip: 1, roll: r() * TAU });
      } else if (t === ROAD && rdir[ty * MW + tx] !== 3) {
        // an abandoned barricade across the outer lane now and then
        if (h < .012) { const d = rdir[ty * MW + tx], n = 2 + Math.floor(r() * 2); for (let q = 0; q < n; q++) addJ('barr', cx + (d === 1 ? (q - n / 2) * 26 : 0), cy + (d === 2 ? (q - n / 2) * 26 : 0), { r: 12, a: d === 1 ? 0 : Math.PI / 2 }); }
      }
    }
    // traffic signals and street signs at the crossings
    for (const n of city.nodes) {
      const h = th(n.i * 17 + 5, n.j * 23 + 7); const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const pk = c => ({ x: n.x + c[0] * 92, y: n.y + c[1] * 92 });
      if (tAt(Math.floor(pk(corners[0]).x / T), Math.floor(pk(corners[0]).y / T)) !== WALK) continue;
      const c1 = corners[Math.floor(h * 4) % 4], c2 = corners[(Math.floor(h * 4) + 2) % 4];
      if (h < .4) { const p = pk(c1); if (tAt(Math.floor(p.x / T), Math.floor(p.y / T)) === WALK) lamps.push({ k: 'sig', x: p.x, y: p.y, a: Math.atan2(-c1[1], -c1[0]), st: h < .25 ? 1 : h < .33 ? 3 : 2, ph: r() * 9 }); }
      if (h > .3) { const p = pk(c2); if (tAt(Math.floor(p.x / T), Math.floor(p.y / T)) === WALK && !shopNear(p.x, p.y, 70)) addJ('sign', p.x, p.y, { r: 5, a: Math.atan2(-c2[1], -c2[0]), v: Math.floor(th(n.i, n.j) * 4), tilt: th(n.j, n.i) < .3 ? .25 : 0 }); }
    }
    // supply caches: hidden piles of military crates in quiet corners (they pay out when smashed)
    for (let k = 0, got = 0; k < 3000 && got < 4; k++) {
      const x = 5 + Math.floor(r() * (MW - 10)), y = 5 + Math.floor(r() * (MH - 10)), t = tAt(x, y);
      if (t !== GRASS || tAt(x + 1, y) !== GRASS || tAt(x, y + 1) !== GRASS || tAt(x - 1, y) !== GRASS || tAt(x, y - 1) !== GRASS) continue;
      if (!far(junk.filter(j => j.k === 'cache'), x * T, y * T, 2000)) continue;
      for (let q = 0; q < 3; q++) addJ('cache', x * T + 32 + (q - 1) * 24, y * T + 32 + (q % 2) * 16, { r: 11, hp: 30, a: r() * .3 }); got++;
    }
    // posters and warning signs on worn street fronts
    for (const b of B) if (b.dk >= 1 && b.fr && !b.lm && !b.shop) { const n = b.dk; for (let q = 0; q < n; q++) posters.push({ b, s: b.fr.s, m: b.fr.m + (q - n / 2) * .7 + rr2(r, -.2, .2), y: 14 + r() * 14, v: Math.floor(r() * 12), tilt: rr2(r, -.12, .12) }); }
    // the zones' contents
    for (const z of zones) {
      const x = z.x, y = z.y;
      if (z.k === 'build') { wrecks.push({ x: x + 60, y: y + 140, a: .3, kind: 'dig', flip: false }); for (let q = 0; q < 3; q++) addJ('crate', x + 150 + q * 12, y + 40 + q * 8, { r: 11, hp: 26 }); addJ('barr', x + 20, y + 96, { r: 12, a: Math.PI / 2 }); addJ('barr', x + 172, y + 96, { r: 12, a: Math.PI / 2 }); }
      if (z.k === 'shelter') { aid.push({ x: x + 96, y: y + 50, a: 0, big: true }); for (let q = 0; q < 4; q++) addJ('crate', x + 40 + q * 26, y + 150, { r: 11, hp: 26 }); addJ('barr', x + 20, y + 20, { r: 12 }); }
    }
    // landmark extras: cop cars and an ambulance left outside, crates by the market
    for (const L of lms) {
      const f = L.b.fr, fp = frontPt(L.b, 70);
      if (L.k === 'police' && fp) { wrecks.push({ x: fp.x, y: fp.y, a: f.s % 2 ? Math.PI / 2 : 0, kind: 'cop', flip: false, nos: true }); }
      if (L.k === 'hosp' && fp) wrecks.push({ x: fp.x, y: fp.y, a: f.s % 2 ? Math.PI / 2 : 0, kind: 'amb', flip: false, nos: true });
      if (L.k === 'market' && fp) for (let q = 0; q < 2; q++) addJ('crate', fp.x + (f.s % 2 ? 0 : q * 22 - 30), fp.y + (f.s % 2 ? q * 22 - 30 : 0), { r: 11, hp: 26 });
    }
    // the wrecks are solid: three circles along each body (cars on their wheels; the digger is one big blob)
    for (const w of wrecks) {
      if (w.kind === 'dig') { const o = { k: 'wreck', x: w.x, y: w.y, r: 34, solid: true }; addObD(o); continue; }
      if (w.nos) continue;   // parked at a landmark on the sidewalk: you walk round the side; not solid (it sits half on the kerb)
      const fx = Math.cos(w.a), fy = Math.sin(w.a); for (const s of [-17, 0, 17]) addObD({ k: 'wreck', x: w.x + fx * s, y: w.y + fy * s, r: 14, solid: true });
    }
    for (const a of aid) if (a.big) addObD({ k: 'wreck', x: a.x, y: a.y, r: 24, solid: true });
    city.dec = { dT, zT, bt, junk, lamps, wrecks, rub, fences, aid, tufts, posters, zones, lms };
    city.lamps = lamps.filter(l => l.k === 'lamp' && l.st); for (const l of city.lamps) l.fl = l.st === 2;   // the ambience hums near lit lamps, buzzes near flickering ones
    junkGrid();
  }
  const rr2 = (r, a, b) => a + r() * (b - a);
  function pickW(r, dist) { const k = r(); return k < .55 ? 'sedan' : k < .75 ? 'van' : k < .86 ? 'cop' : k < .93 ? 'amb' : dist === 'industrial' ? 'box' : 'van'; }
  function addObD(o) { const k = obKey(Math.floor(o.x / T), Math.floor(o.y / T)); if (!city.ob.has(k)) city.ob.set(k, []); city.ob.get(k).push(o); }
  // the side of a building that faces a sidewalk with a road beyond, and the tile along it in the middle of that run
  function bFront(b) {
    const tx0 = b.x / T, ty0 = b.y / T, tw = b.w / T, tH = b.h / T, c = [[], [], [], []];
    for (let x = tx0; x < tx0 + tw; x++) { if (tAt(x, ty0 - 1) === WALK && tAt(x, ty0 - 2) === ROAD) c[0].push(x); if (tAt(x, ty0 + tH) === WALK && tAt(x, ty0 + tH + 1) === ROAD) c[2].push(x); }
    for (let y = ty0; y < ty0 + tH; y++) { if (tAt(tx0 + tw, y) === WALK && tAt(tx0 + tw + 1, y) === ROAD) c[1].push(y); if (tAt(tx0 - 1, y) === WALK && tAt(tx0 - 2, y) === ROAD) c[3].push(y); }
    let s = -1; for (let i = 0; i < 4; i++) if (c[i].length && (s < 0 || c[i].length > c[s].length)) s = i;
    if (s < 0) return null; const L = c[s]; return { s, m: L[Math.floor(L.length / 2)] + .5 };
  }
  // a point out in front of a building's street side, d units from its wall
  function frontPt(b, d) {
    const f = b.fr; if (!f) return null; const m = f.m * T;
    return f.s === 0 ? { x: m, y: b.y - d } : f.s === 2 ? { x: m, y: b.y + b.h + d } : f.s === 1 ? { x: b.x + b.w + d, y: m } : { x: b.x - d, y: m };
  }
  // junk in buckets by tile, so contacts only look at what is near
  function junkGrid() { const g = city.dec.jg = new Map(); for (const j of city.dec.junk) { j.bk = md(Math.floor(j.x / T), MW) + md(Math.floor(j.y / T), MH) * 1000; if (!g.has(j.bk)) g.set(j.bk, []); g.get(j.bk).push(j); } }
  function junkRebucket(j) { const k = md(Math.floor(j.x / T), MW) + md(Math.floor(j.y / T), MH) * 1000; if (k === j.bk) return; const g = city.dec.jg, a = g.get(j.bk); if (a) { const i = a.indexOf(j); if (i >= 0) a.splice(i, 1); } j.bk = k; if (!g.has(k)) g.set(k, []); g.get(k).push(j); }
  function junkNear(x, y, rad, f) { const g = city.dec.jg, n = Math.ceil(rad / T), tx = Math.floor(x / T), ty = Math.floor(y / T); for (let j = ty - n; j <= ty + n; j++) for (let i = tx - n; i <= tx + n; i++) { const a = g.get(md(i, MW) + md(j, MH) * 1000); if (a) for (let q = a.length - 1; q >= 0; q--) f(a[q]); } }
  // a new run: everything knocked over or smashed goes back where it was
  function resetDecay() {
    const D = city && city.dec; if (!D) return;
    D.junk = D.junk.filter(j => !j.tmp);
    for (const j of D.junk) { j.x = j.x0; j.y = j.y0; j.a = j.a0; j.vx = j.vy = j.vz = j.z = 0; j.mv = false; j.dead = false; j.down = 0; j.fallA = 0; j.bend = 0; if (j.hp0 === undefined) j.hp0 = j.hp; j.hp = j.hp0; if (j.tip0 === undefined) j.tip0 = j.tip || 0; j.tip = j.tip0; }
    for (const l of D.lamps) { l.down = 0; l.fallA = 0; }
    junkGrid();
  }

  /* ---------- the painted ground: cracks, weeds, grime, stains, rubble, shade in the alleys ---------- */
  function groundDecay(g, t, tx, ty, x, y) {
    const D = city.dec; if (!D || t === WATER || t === BLD) return;
    const h1 = th(tx * 3 + 1, ty * 7 + 2), h2 = th(tx * 11 + 5, ty * 5 + 3), h3 = th(tx * 7 + 9, ty * 13 + 1), z = D.zT[ty * MW + tx];
    const P = (k, a) => th(tx * 31 + k * 7, ty * 17 + k * 3 + a);
    if (z === 1) {   // a construction site: churned dirt, tyre ruts
      g.fillStyle = '#6a5a44'; g.fillRect(x, y, T, T); g.fillStyle = 'rgba(40,30,20,.35)';
      for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + P(k, 1) * T, y + P(k, 2) * T, 6 + P(k, 3) * 10, 3 + P(k, 4) * 6, P(k, 5) * 3, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(50,40,28,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + T, y + 26); g.moveTo(x, y + 44); g.lineTo(x + T, y + 50); g.stroke(); return;
    }
    if (z === 3) {   // the mouth of an underground car park: a ramp going down into the dark
      const gr = g.createLinearGradient(x, y, x, y + T); gr.addColorStop(0, '#3a3c40'); gr.addColorStop(1, '#0c0d10'); g.fillStyle = gr; g.fillRect(x + 8, y, T - 16, T);
      g.fillStyle = 'rgba(255,210,63,.5)'; for (let k = 0; k < 4; k++) g.fillRect(x + 8, y + k * 16, T - 16, 3); return;
    }
    // cracks: a few jagged dark lines, with weeds pushing through on the worn tiles
    const crack = (n, a) => {
      g.strokeStyle = 'rgba(18,20,18,' + a + ')'; g.lineWidth = 1.6; g.lineJoin = 'round';
      for (let k = 0; k < n; k++) { let px = x + P(k, 10) * T, py = y + P(k, 11) * T; const dir = P(k, 12) * TAU; g.beginPath(); g.moveTo(px, py); for (let s = 0; s < 5; s++) { px += Math.cos(dir + (P(k, 20 + s) - .5) * 1.6) * 9; py += Math.sin(dir + (P(k, 30 + s) - .5) * 1.6) * 9; g.lineTo(px, py); } g.stroke(); if (P(k, 40) < .55) { g.fillStyle = P(k, 41) < .5 ? '#5f7a3a' : '#6e8a44'; for (let s = 0; s < 3; s++) { g.beginPath(); g.ellipse(px - s * 3, py + s * 2, 2.6, 1.5, P(k, 42 + s) * 3, 0, TAU); g.fill(); } } }
    };
    if (t === ROAD) {
      if (h1 < .45) crack(1 + (h1 < .15), .38);
      if (h2 > .6) { g.fillStyle = TH.road; g.globalAlpha = .55; g.fillRect(x + P(1, 1) * 30, y + P(1, 2) * 30, 22, 22); g.globalAlpha = 1; }   // the paint wearing off the lines
      if (h2 < .06) { g.fillStyle = 'rgba(12,12,14,.55)'; g.beginPath(); g.ellipse(x + 20 + h3 * 24, y + 22 + h1 * 20, 9, 6, h3 * 3, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,120,120,.35)'; g.lineWidth = 2; g.stroke(); }   // a pothole
      if (h3 < .18) { g.fillStyle = 'rgba(25,30,22,.14)'; g.beginPath(); g.ellipse(x + P(2, 1) * T, y + P(2, 2) * T, 12 + h3 * 40, 8 + h1 * 12, h2 * 3, 0, TAU); g.fill(); }
    } else if (t === WALK) {
      if (h1 < .5) crack(1 + (h1 < .2), .32);
      // weeds along the slab joints
      if (h2 < .45) { g.fillStyle = '#5d7838'; for (let k = 0; k < 4; k++) { const jx = P(k, 50) < .5, a = P(k, 51) * T; g.beginPath(); g.ellipse(jx ? x + 32 : x + a, jx ? y + a : y + 32, 3, 1.8, jx ? 1.5 : 0, 0, TAU); g.fill(); } }
      if (h3 > .82) { g.fillStyle = 'rgba(235,228,205,.8)'; for (let k = 0; k < 2; k++) { g.save(); g.translate(x + P(k, 60) * T, y + P(k, 61) * T); g.rotate(P(k, 62) * 3); g.fillRect(-4, -3, 8, 6); g.restore(); } }   // litter
      if (h3 < .16) { g.fillStyle = 'rgba(30,34,26,.16)'; g.beginPath(); g.ellipse(x + 32, y + 32, 20 + h1 * 10, 14, h2 * 3, 0, TAU); g.fill(); }
    } else if (t === GRASS) {
      // overgrown: long grass strokes and bare dead patches
      g.strokeStyle = 'rgba(60,80,36,.55)'; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < 9; k++) { const gx = x + P(k, 70) * T, gy = y + P(k, 71) * T; g.moveTo(gx, gy); g.lineTo(gx + (P(k, 72) - .5) * 6, gy - 7 - P(k, 73) * 6); } g.stroke();
      if (h2 < .2) { g.fillStyle = 'rgba(120,104,70,.35)'; g.beginPath(); g.ellipse(x + P(3, 1) * T, y + P(3, 2) * T, 14, 9, h3 * 3, 0, TAU); g.fill(); }
    } else {
      if (h1 < .4) crack(1, .3);
      if (h2 < .25) { g.fillStyle = 'rgba(14,14,18,.22)'; g.beginPath(); g.ellipse(x + P(4, 1) * T, y + P(4, 2) * T, 10 + h3 * 12, 7, h1 * 3, 0, TAU); g.fill(); }   // oil
    }
    // dark red stains, cartoon style, here and there on the streets
    if ((t === ROAD || t === WALK || t === PLAZA) && h3 > .975) { g.fillStyle = 'rgba(92,22,24,.45)'; const sx = x + 14 + h1 * 30, sy = y + 14 + h2 * 30; g.beginPath(); g.ellipse(sx, sy, 10, 7, h1 * 3, 0, TAU); g.fill(); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(sx + (P(k, 80) - .5) * 30, sy + (P(k, 81) - .5) * 24, 1.5 + P(k, 82) * 2.5, 0, TAU); g.fill(); } }
    // next to a wrecked building: brick bits and dust
    let worst = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) === BLD) worst = Math.max(worst, D.dT[md(ty + dy, MH) * MW + md(tx + dx, MW)]);
    if (worst >= 2) { g.fillStyle = 'rgba(150,140,120,.25)'; g.beginPath(); g.ellipse(x + 32, y + 32, 26, 22, 0, 0, TAU); g.fill(); for (let k = 0; k < 6 * (worst - 1); k++) { g.fillStyle = P(k, 90) < .6 ? '#7e4a3a' : '#8a8580'; g.save(); g.translate(x + P(k, 91) * T, y + P(k, 92) * T); g.rotate(P(k, 93) * 3); g.fillRect(-3, -1.5, 6, 3); g.restore(); } }
  }
  // shade at the foot of the walls, deeper in narrow alleys (painted over a whole ground square, after its tiles)
  function shadeChunk(g, cx, cy) {
    if (!city.dec) return; const n = CH / T, tx0 = cx * n, ty0 = cy * n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const tx = tx0 + i, ty = ty0 + j, t = tAt(tx, ty); if (t === BLD || t === WATER) continue;
      const x = i * T, y = j * T; let sides = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (tAt(tx + dx, ty + dy) !== BLD) continue; sides++;
        const gr = dx ? g.createLinearGradient(dx > 0 ? x + T : x, 0, dx > 0 ? x + T - 26 : x + 26, 0) : g.createLinearGradient(0, dy > 0 ? y + T : y, 0, dy > 0 ? y + T - 26 : y + 26);
        gr.addColorStop(0, 'rgba(10,12,16,.34)'); gr.addColorStop(1, 'rgba(10,12,16,0)'); g.fillStyle = gr; g.fillRect(x, y, T, T);
      }
      if (sides >= 2 && t !== ROAD) { g.fillStyle = 'rgba(10,12,18,.2)'; g.fillRect(x, y, T, T); }   // an alley between two buildings
    }
  }
