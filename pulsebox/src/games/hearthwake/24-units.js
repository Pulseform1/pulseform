  /* ---------- units: where they stand, how they move, what they see and how they fight ----------
     One army and one helper (Wayfarers or siege) may share a tile. S.ua and S.uh hold their numbers. */
  const isHelper = k => UNITS[k].cl === 'civil' || UNITS[k].cl === 'siege';
  const slotOf = k => isHelper(k) ? S.uh : S.ua;
  const unitsOf = r => { const o = []; for (const id in S.units) if (S.units[id].r === r) o.push(S.units[id]); return o; };
  const armyAt = t => S.units[S.ua[t]], helpAt = t => S.units[S.uh[t]];
  const promo = (u, k) => { let v = 0; for (const p of u.pr) v += PROMOS[p][k] || 0; return v; };
  const foes = (a, b) => a !== b && (a === MURK || b === MURK || (S.rel[a][b].st === 'war' && S.rel[a][b].truce < S.turn));
  const seaborne = u => isWater(S.map.terr[u.t]) && UNITS[u.k].cl !== 'ship' && !UNITS[u.k].fly;
  function mpMax(u) {
    const U = UNITS[u.k]; if (u.r === MURK) return U.mp; if (seaborne(u)) return 3 + md(u.r, 'mpSea');
    return U.mp + promo(u, 'mp') + (U.cl === 'foot' || U.cl === 'bow' ? md(u.r, 'mpFoot') : U.cl === 'horse' ? md(u.r, 'mpHorse') : U.cl === 'ship' ? md(u.r, 'mpSea') : 0);
  }
  function spawn(r, k, t, o) {
    const u = Object.assign({ id: S.uid++, r, k, t, hp: 100, mp: 0, xp: 0, lv: 0, pr: [], pp: [], ord: null, camp: 0, acted: 0, moved: 0 }, o);
    if (UNITS[k].hp) u.hp = UNITS[k].hp; S.units[u.id] = u; slotOf(k)[t] = u.id; u.mp = mpMax(u); ev('spawn', { u: u.id, r, uk: k, t }); return u;
  }
  function removeUnit(u) { const s = slotOf(u.k); if (s[u.t] === u.id) s[u.t] = 0; delete S.units[u.id]; ev('gone', { u: u.id, r: u.r, t: u.t }); }
  // the nearest free place to stand on land
  function freeNear(t, r, helper, rad = 3) {
    const s = helper ? S.uh : S.ua, o = helper ? S.ua : S.uh;
    for (const j of within(t, rad)) {
      if (s[j] || isWater(S.map.terr[j]) || S.map.rel[j] === R_MOUNT || deepMurk(j) || S.vil[j] >= 0 || (S.hol[j] >= 0 && r !== MURK)) continue; if (o[j] && S.units[o[j]].r !== r) continue;
      if (S.ward[j] === W_HEARTH && (r === MURK || S.cities[S.own[j]].r !== r)) continue; return j;
    }
    return -1;
  }

  /* ---------- moving ---------- */
  const mayEnter = (r, t, k) => { const o = realmAt(t); if (o < 0 || o === r || r === MURK) return true; const q = S.rel[r][o]; return q.st === 'war' || q.roads || q.pact || UNITS[k].cl === 'scout' || UNITS[k].cl === 'civil'; };
  const crossesRiver = (a, b) => { const d = dirTo(a, b); return d >= 0 && (S.map.riv[a] >> d & 1) === 1; };
  /* what one step costs: 0 means it cannot be done, 9 that it takes the rest of the turn */
  function stepCost(u, a, b) {
    const M = S.map, U = UNITS[u.k], r = u.r, T = M.terr[b], L = M.rel[b], V = M.cov[b]; if (deepMurk(b) || S.vil[b] >= 0) return 0;
    const sea = isWater(T), from = isWater(M.terr[a]);
    if (U.cl === 'ship') { if (sea) return T === T_LAKE || (T === T_OCEAN && !U.ocean && !has(r, 'nav')) ? 0 : 1; return S.ward[b] === W_HEARTH && realmAt(b) === r && S.cities[S.own[b]].coast ? 1 : 0; }
    if (U.fly) return 1;
    if (sea) { if (r === MURK) return 0; if (md(r, 'afloat')) return 1; if (!has(r, T === T_OCEAN ? 'ship' : 'raft')) return 0; return from ? 1 : 9; }
    if (L === R_MOUNT) return md(r, 'mount') ? 2 : 0; if (from && !md(r, 'afloat')) return 9;
    let c = T === T_STEPPE && !V && L === R_FLAT ? .75 : 1; const wood = V === C_WOODS || V === C_RAIN;
    if ((L === R_HILL || wood || V === C_MARSH) && !isTown(b)) { c = 2; if (U.cl === 'scout' || u.k === 'strider' || promo(u, 'rough') || (u.k === 'thorn' && wood && L === R_FLAT)) c = 1; if (u.k === 'delver' && L === R_HILL && !wood) c = 1; }
    if (S.road[a] && S.road[b]) return has(r, 'rails') ? .25 : .5;
    if (crossesRiver(a, b) && !md(r, 'riverRoad') && u.k !== 'strider') c += 1; return c;
  }
  // walking next to an enemy army ends the move, except for riders and scouts
  function held(u, t) { const cls = UNITS[u.k].cl; if (cls === 'horse' || cls === 'scout' || u.r === MURK) return false; const sea = isWater(S.map.terr[t]); for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j < 0 || !S.ua[j]) continue; const e = S.units[S.ua[j]]; if (foes(u.r, e.r) && isWater(S.map.terr[j]) === sea && (S.realms[u.r].vis[j])) return true; } return false; }
  const knows = (r, t) => r === MURK || S.realms[r].vis[t];
  // blind: plan with what the realm can see; the walk itself finds out the rest
  function canPass(u, b, blind) {
    if (!blind || knows(u.r, b)) { const a = S.ua[b], h = S.uh[b]; if (a && S.units[a].r !== u.r) return false; if (h && S.units[h].r !== u.r) return false; }
    if (S.ward[b] === W_HEARTH && (u.r === MURK || S.cities[S.own[b]].r !== u.r)) return false; if (S.hol[b] >= 0 && u.r !== MURK && isHelper(u.k)) return false; return mayEnter(u.r, b, u.k);
  }
  const canStop = (u, b) => { const s = slotOf(u.k)[b]; return !s || s === u.id; };
  /* everywhere a unit can get to this turn: tile -> { mp left, from } */
  function reach(u) {
    const out = new Map([[u.t, { mp: u.mp, from: -1 }]]), q = [[u.mp, u.t]], R = u.r === MURK ? null : S.realms[u.r];
    while (q.length) {
      let bi = 0; for (let i = 1; i < q.length; i++) if (q[i][0] > q[bi][0]) bi = i; const [m, t] = q.splice(bi, 1)[0]; if (m <= 0 || out.get(t).mp > m) continue;
      for (let d = 0; d < 6; d++) {
        const b = NB[t * 6 + d]; if (b < 0 || (R && !R.seen[b])) continue; const c = stepCost(u, t, b); if (!c || !canPass(u, b, true)) continue;
        let left = c >= 9 ? 0 : m - c; if (left < .01 || held(u, b)) left = 0; const o = out.get(b); if (o && o.mp >= left) continue; out.set(b, { mp: left, from: t }); q.push([left, b]);
      }
    }
    for (const t of [...out.keys()]) if (t !== u.t && !canStop(u, t)) out.get(t).pass = 1;
    return out;
  }
  const pathIn = (map, t) => { const p = []; while (t >= 0 && map.has(t)) { p.push(t); t = map.get(t).from; } p.reverse(); p.shift(); return p; };
  /* a small heap: smallest number out first */
  function heap() {
    const k = [], v = [];
    return { size: () => k.length,
      push(a, b) { let i = k.length; k.push(a); v.push(b); while (i) { const p = (i - 1) >> 1; if (k[p] <= a) break; k[i] = k[p]; v[i] = v[p]; i = p; } k[i] = a; v[i] = b; },
      pop() { const r = v[0], a = k.pop(), b = v.pop(), n = k.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= a) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = a; v[i] = b; } return r; } };
  }
  const PF = { n: 0, st: 0 };
  /* the quickest way to a tile (or to within `near` of it), counted in turns. Returns the tiles after the first, or null */
  function pathTo(u, goal, near = 0, max = 2600) {
    if (hexDist(u.t, goal) <= near && canStop(u, u.t)) return []; if (PF.n !== MN) { PF.n = MN; PF.g = new Float32Array(MN); PF.l = new Float32Array(MN); PF.f = new Int32Array(MN); PF.o = new Uint32Array(MN); PF.c = new Uint32Array(MN); }
    const { g, l, f, o, c: cl2 } = PF, st = ++PF.st, H = heap(), top = Math.max(1, mpMax(u)), R = u.r === MURK ? null : S.realms[u.r]; g[u.t] = 1 - Math.min(u.mp, top) / top; l[u.t] = Math.min(u.mp, top); f[u.t] = -1; o[u.t] = st; H.push(0, u.t); let end = -1;
    while (H.size()) {
      const t = H.pop(); if (cl2[t] === st) continue; cl2[t] = st; if (t !== u.t && (t === goal || (near && hexDist(t, goal) <= near && canStop(u, t)))) { end = t; break; } if (--max < 0) break;
      const L = l[t] > 0 ? l[t] : top, base = l[t] > 0 ? g[t] - (1 - l[t] / top) : g[t];
      for (let d = 0; d < 6; d++) {
        const b = NB[t * 6 + d]; if (b < 0 || cl2[b] === st) continue; const unk = R && !R.seen[b], c = unk ? (deepMurk(b) ? 0 : 1.3) : stepCost(u, t, b); if (!c || (!unk && !canPass(u, b, true))) continue;
        let left = c >= 9 ? 0 : L - c; if (left < .01 || (!unk && held(u, b))) left = 0; const ng = base + 1 - left / top; if (o[b] === st && g[b] <= ng) continue; o[b] = st; g[b] = ng; l[b] = left; f[b] = t; H.push(ng + hexDist(b, goal) * .22 / top, b);
      }
    }
    if (end < 0) return null; const p = []; for (let t = end; t !== u.t; t = f[t]) p.push(t); PF.turns = Math.max(1, Math.ceil(g[end] - .001)); return p.reverse();
  }
  /* a way over land for a road */
  function landPath(a, b, max) {
    const g = new Map([[a, 0]]), f = new Map(), H = heap(), done = new Set(); H.push(0, a);
    while (H.size()) { const t = H.pop(); if (done.has(t)) continue; done.add(t); if (t === b) { const p = [b]; let q = b; while (q !== a) { q = f.get(q); p.push(q); } return p.reverse(); } if (--max < 0) return null;
      for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j < 0 || done.has(j) || isWater(S.map.terr[j]) || S.map.rel[j] === R_MOUNT || S.map.nat[j] || deepMurk(j)) continue; const c = g.get(t) + (S.road[j] ? .45 : 1 + (S.map.rel[j] ? .8 : 0) + (S.map.cov[j] ? .5 : 0) + (S.map.riv[t] >> d & 1 ? .4 : 0)); if (!g.has(j) || c < g.get(j)) { g.set(j, c); f.set(j, t); H.push(c + hexDist(j, b) * .45, j); } } }
    return null;
  }
  /* walks along a path as far as this turn allows. Returns the number of steps */
  function walk(u, path) {
    let n = 0, wait = null; if (!path || !path.length || u.mp <= 0) return 0; const s = slotOf(u.k), gone = [u.t], see = []; s[u.t] = 0;
    while (n < path.length && u.mp > 0) {
      const b = path[n], c = stepCost(u, u.t, b); if (!c || !canPass(u, b)) break; let left = c >= 9 ? 0 : u.mp - c; if (left < .01 || held(u, b)) left = 0;
      if (!canStop(u, b)) { let ok = false, m = left, at = b; for (let k = n + 1; k < path.length && m > 0; k++) { const cc = stepCost(u, at, path[k]); if (!cc || !canPass(u, path[k])) break; m = cc >= 9 || held(u, path[k]) ? 0 : Math.max(0, m - cc); at = path[k]; if (canStop(u, at)) { ok = true; break; } } if (!ok) break; }
      if (!wait) { wait = { u: u.id, r: u.r, uk: u.k, path: gone, see }; ev('move', wait); }
      u.t = b; u.mp = left; u.moved = 1; u.camp = 0; n++; gone.push(b); if (canStop(u, b)) { s[b] = u.id; if (arrive(u, see, n)) break; s[b] = 0; }
    }
    s[u.t] = u.id; return n;
  }
  /* what happens on stepping onto a tile. True: stop here, there is something to look at */
  function arrive(u, see, step) {
    if (u.r === MURK) return false; const r = u.r, R = S.realms[r], t = u.t, before = R.human ? threats(r) : null, nu = [];
    eye(R, t, sightOf(u), UNITS[u.k].fly, nu); if (nu.length) { if (see) see.push([step, nu]); notice(r, nu); }
    if (R.meets) meetAll(r); if (S.hol[t] >= 0 && !isHelper(u.k)) clearHollow(S.hol[t], u); if (S.map.ruin[t] === 1) searchRuin(u);
    for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && S.vil[j] >= 0) greetVillage(r, S.vil[j]); }
    if (!before) return false; const now = threats(r); for (const id of now) if (!before.has(id)) return true; return false;
  }
  const threats = r => { const o = new Set(), v = S.realms[r].vis; for (const id in S.units) { const q = S.units[id]; if (q.r !== r && foes(r, q.r) && v[q.t]) o.add(id); } return o; };
  // walk to a tile over as many turns as it takes
  function goTo(u, t, near = 0) { const p = pathTo(u, t, near); if (!p || !p.length) { u.ord = null; return 0; } const n = walk(u, p); if (S.units[u.id]) u.ord = u.t === p[p.length - 1] ? null : { k: 'go', t, near }; return n; }
  function camp(u) { u.camp = Math.max(1, u.camp); u.ord = { k: 'camp' }; }

  /* ---------- seeing. seen: ever; vis: right now ---------- */
  const sightOf = u => Math.max(1, UNITS[u.k].sight + md(u.r, 'sight') + promo(u, 'sight') - (S.night && UNITS[u.k].cl !== 'scout' && !u.pr.includes('lampp') ? 1 : 0));
  const hides = (t, high) => S.map.rel[t] === R_MOUNT || (!high && !isTown(t) && (S.map.rel[t] === R_HILL || S.map.cov[t] === C_WOODS || S.map.cov[t] === C_RAIN));
  function mark(R, t, nu) {
    if (deepMurk(t)) return; R.vis[t] = 1; if (R.seen[t]) return; R.seen[t] = 1; R.seenN++; if (nu) nu.push(t); const w = S.map.nat[t]; if (!w || R.natw[w]) return; R.natw[w] = S.turn;
    const N = NATW[w - 1], first = !S.realms.some(q => q !== R && q.natw[w]); if (first) R.ins[N.f]++; R.fame += first ? 12 : 5; ev('natw', { r: R.i, t, w: w - 1, first }); news(R.i, first ? `Found ${N.n}, first of all peoples. An Insight in ${CONS[N.f].n}` : `Found ${N.n}`, { t, ic: 'wonder', big: 1 });
  }
  function eye(R, t, s, fly, nu) {
    const high = fly || S.map.rel[t] !== R_FLAT; mark(R, t, nu); let ring = [t]; const got = new Set(ring);
    for (let d = 1; d <= s; d++) { const next = []; for (const a of ring) { if (d > 1 && !fly && hides(a, high)) continue; for (let k = 0; k < 6; k++) { const j = NB[a * 6 + k]; if (j < 0 || got.has(j) || hexDist(j, t) !== d) continue; got.add(j); next.push(j); mark(R, j, nu); } } ring = next; }
  }
  function look(r) {
    const R = S.realms[r]; if (!R || !R.alive) return; const nu = []; R.vis.fill(0);
    for (const id in S.units) { const u = S.units[id]; if (u.r === r) eye(R, u.t, sightOf(u), UNITS[u.k].fly, nu); }
    for (const c of S.cities) { if (c.r !== r) continue; eye(R, c.t, 2 + md(r, 'sight'), 1, nu); for (const t of within(c.t, 3)) if (S.own[t] === c.i) { mark(R, t, nu); for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0) mark(R, j, nu); } if (S.imp[t] === IMPI.look || S.ward[t] === WARDI.beacon) eye(R, t, 3, 1, nu); } }
    for (const v of S.villages) if (!v.gone && (v.f[r] || 0) >= 3) for (const j of within(v.t, 2)) mark(R, j, nu);
    for (const q of S.realms) if (q.i !== r && q.alive) { if (S.rel[r][q.i].pact) { for (let t = 0; t < MN; t++) if (q.vis[t]) mark(R, t, nu); } if (R.disc.voice && q.cap >= 0) for (const j of within(S.cities[q.cap].t, 2)) mark(R, j, nu); }
    R.meets = S.realms.some(q => q.i !== r && q.alive && !R.met[q.i]); if (nu.length) notice(r, nu); if (R.meets) meetAll(r);
  }
  const notice = (r, nu) => { if (S.realms[r].human) ev('see', { r, tiles: nu }); };
  function meetAll(r) {
    const R = S.realms[r]; for (const id in S.units) { const u = S.units[id]; if (u.r !== r && u.r !== MURK && !R.met[u.r] && R.vis[u.t]) meet(r, u.r); } for (const c of S.cities) if (c.r !== r && !R.met[c.r] && R.vis[c.t]) meet(r, c.r);
    R.meets = S.realms.some(q => q.i !== r && q.alive && !R.met[q.i]);
  }
  function meet(a, b) { const A = S.realms[a], B = S.realms[b]; if (A.met[b] || a === b) return; A.met[b] = S.turn; B.met[a] = S.turn; ev('meet', { a, b }); for (const [x, y] of [[a, b], [b, a]]) { deed(x, 'meet'); news(x, `Met the ${FACS[S.realms[y].fac].full}`, { ic: 'talk', realm: y, big: 1 }); } }

  /* ---------- how strong a fighter is, line by line ----------
     o: { att: attacking, shot: from a distance, from, at: tiles, foe: a unit or null, city: a city or null } */
  function power(u, o) {
    const U = UNITS[u.k], r = u.r, M = S.map, why = [], add = (n, v) => { if (v) why.push([n, Math.round(v)]); return v; }, t = u.t, E = o.foe ? UNITS[o.foe.k] : null, er = o.foe ? o.foe.r : o.city ? o.city.r : -1;
    let v = o.shot && o.att ? U.rs : U.str; why.push([U.n, v]); const wood = M.cov[t] === C_WOODS || M.cov[t] === C_RAIN, hill = M.rel[t] === R_HILL, murk = r === MURK;
    v += add('Wounded', -Math.round((100 - u.hp) / 9)); if (seaborne(u)) v += add('On rafts', -Math.round(U.str * .3));
    if (!o.att) {
      if (hill || M.rel[t] === R_MOUNT) v += add('High ground', 3); if (wood) v += add('Trees for cover', 3); if (M.cov[t] === C_MARSH) v += add('Stuck in the marsh', -2); if (S.imp[t] === IMPI.look && realmAt(t) === r) v += add('Lookout', 4); if (S.ward[t] === WARDI.bastion && realmAt(t) === r) v += add('Bastion', 6);
      if (u.camp && !murk) v += add('Dug in', u.camp > 1 ? 6 : 3); v += add('Shield wall', promo(u, 'def'));
    } else {
      if (!o.shot) { if (crossesRiver(o.from, o.at) && !md(r, 'riverRoad') && u.k !== 'weirg' && !(S.road[o.from] && S.road[o.at])) v += add('Across a river', -4); let fl = 0; for (let d = 0; d < 6; d++) { const j = NB[o.at * 6 + d]; if (j < 0 || j === u.t) continue; const a = armyAt(j); if (a && a.r === r) fl++; } v += add('Friends around the target', Math.min(6, fl * 2)); v += add('Drilled', promo(u, 'atk')); }
      else v += add('Steady aim', promo(u, 'shot')); if (o.foe && o.foe.hp < 70) v += add('Run down', promo(u, 'hurt'));
      if (o.city) { v += add('Made for walls', U.city || 0); v += add('City breakers', promo(u, 'city')); if (u.k === 'delver') v += add('Deepdelver', 8); }
    }
    if (E) { if (U.cl === 'foot' && E.cl === 'horse') v += add('Shields against riders', 6); if (U.cl === 'horse' && (E.cl === 'bow' || E.cl === 'siege' || E.cl === 'scout')) v += add('Riding them down', 6); if (o.shot && !o.att && U.cl === 'foot') v += 0; }
    if (!murk) {
      v += add('Traditions and creed', md(r, 'str')); if (realmAt(t) === r) v += add('Home ground', md(r, 'strHome')); if (er === MURK) v += add('Hunters of the Murk', md(r, 'strBeast')); if (wood) v += add('Living Wood', md(r, 'strWood')); if (hill || wood) v += add('Rangers', promo(u, 'rough')); if (S.night) v += add('Lamp bearers', promo(u, 'night'));
      if (u.k === 'weirg' && M.riv[t]) v += add('Beside a river', 7); if (u.k === 'delver' && (hill || M.rel[t] === R_MOUNT) && !o.city) v += add('Deepdelver', 8); if (u.k === 'thorn' && wood) v += add('In the trees', 6); if (u.k === 'glance' && !S.night) v += add('Mirrored by day', 8);
    } else { if (S.night) v += add('The Long Night', 3); if (beaconNear(t)) v += add('Too much light', -8); if (er >= 0 && S.realms[er] && S.realms[er].human) v += add('The dark itself', LVL().beast); if (S.hol[t] >= 0) v += add('In its hollow', 3); }
    return { v: Math.max(1, v), why };
  }
  const beaconNear = t => { for (const j of within(t, 2)) if (S.ward[j] === WARDI.beacon && !S.dark[j]) return true; return false; };
  // what a city's own defenders are worth
  function cityPower(c) {
    const r = c.r, why = [], add = (n, v) => { if (v) why.push([n, Math.round(v)]); return v; }, D = S.realms[r].disc, base = D.auto ? 62 : D.powder ? 45 : D.iron ? 30 : 17; let v = add('City guard', base); v += add('Families', Math.min(8, Math.floor(c.pop / 2)));
    if (S.map.rel[c.t] === R_HILL) v += add('On a hill', 4); if (c.cap) v += add('First Flame', 4); v += add('Walls', c.wall ? 3 + Math.round(c.wall / 25) : 0); const b = wardTile(c, WARDI.bastion); if (b >= 0) v += add('Bastion', 4 + (S.map.rel[b] === R_HILL ? 2 : 0) + (S.tier[b] ? WARDS[WARDI.bastion].b[S.tier[b] - 1].def : 0));
    const g = armyAt(c.t); if (g && g.r === r) v += add('Soldiers inside', 5 + (g.camp > 1 ? 2 : 0)); v += add('Traditions and creed', md(r, 'str') + md(r, 'strHome')); return { v, why };
  }
  const maxHp = c => CITYHP + (c.wall || 0);
  const hit = d => cl(30 * Math.exp(d / 24), 4, 100);

  /* ---------- fighting ---------- */
  // who would be hit on a tile by realm r
  function foeAt(t, r) {
    const ci = S.ward[t] === W_HEARTH ? S.own[t] : -1; if (ci >= 0) return foes(r, S.cities[ci].r) ? { k: 'city', c: S.cities[ci] } : null;
    const a = armyAt(t); if (a) return foes(r, a.r) ? { k: 'unit', u: a } : null; const h = helpAt(t); return h && foes(r, h.r) ? { k: 'help', u: h } : null;
  }
  function canAttack(u, t) {
    const U = UNITS[u.k]; if (u.acted || u.mp <= 0 || U.cl === 'civil') return null; const d = hexDist(u.t, t); if (d > (U.rng || 1) || !d) return null; const f = foeAt(t, u.r); if (!f || !knows(u.r, t) || (u.r === MURK && f.k === 'city')) return null;
    if (U.rs) return seaborne(u) || (U.cl === 'siege' && u.moved) ? null : f;
    if (f.k === 'city') return stepFrom(u, t) ? f : null; if (isWater(S.map.terr[t]) && !seaborne(u)) return null; return stepCost(u, u.t, t) ? f : null;
  }
  // a city can be stormed from any side a unit could walk in from
  const stepFrom = (u, t) => !(isWater(S.map.terr[u.t]) && u.r === MURK) && !UNITS[u.k].fly;
  /* what would happen, without luck: { A, D, out, back, whyA, whyD } */
  function odds(u, t, f = foeAt(t, u.r)) {
    if (!f) return null; const shot = !!UNITS[u.k].rs, a = power(u, { att: true, shot, from: u.t, at: t, foe: f.u || null, city: f.c || null }); if (f.k === 'help') return { A: a.v, D: 1, out: 100, back: 0, whyA: a.why, whyD: [['Nobody guards them', 1]], shot, f };
    const d = f.k === 'city' ? cityPower(f.c) : power(f.u, { att: false, shot, from: u.t, at: t, foe: u }); let out = hit(a.v - d.v); if (f.k === 'city' && f.c.hp > CITYHP && UNITS[u.k].cl !== 'siege') out *= .35;
    return { A: a.v, D: d.v, out, back: shot ? 0 : hit(d.v - a.v), whyA: a.why, whyD: d.why, shot, f };
  }
  function attack(u, t) {
    const f = canAttack(u, t); if (!f) return null; const U = UNITS[u.k], o = odds(u, t, f), luck = () => .88 + rnd() * .24, r = u.r, R = r === MURK ? null : S.realms[r];
    const e = { u: u.id, ur: r, uk: u.k, from: u.t, at: t, shot: o.shot, kind: f.k, v: f.u ? f.u.id : f.c.i, vr: f.u ? f.u.r : f.c.r, vk: f.u ? f.u.k : '', da: 0, dd: 0 };
    u.camp = 0; u.ord = null; u.acted = 1; u.mp = U.cl === 'horse' ? Math.max(0, u.mp - 1) : 0; e.k = 'fight'; if (EV) EV.push(e);
    if (f.k === 'help') { e.take = 1; takeHelper(f.u, u); if (!o.shot && !foeAt(t, r)) advance(u, t, e); return e; }
    if (f.k === 'city') {
      const c = f.c; e.dd = Math.max(1, Math.round(o.out * luck())); c.hit = 1; if (!o.shot) { e.da = Math.round(o.back * luck()); u.hp -= e.da; }
      if (u.hp <= 0) { c.hp = Math.max(1, c.hp - e.dd); e.killA = 1; dies(u, c.r); } else if (o.shot) c.hp = Math.max(1, c.hp - e.dd); else { c.hp -= e.dd; if (c.hp <= 0) { e.taken = 1; takeCity(c, r, u); } } e.vh = c.hp; e.uh = u.hp; if (S.units[u.id]) gainXp(u, 3); stirWar(r, e.vr); return e;
    }
    const D = f.u; e.dd = Math.round(o.out * luck()); if (!o.shot) e.da = Math.round(o.back * luck());
    if (e.dd >= D.hp && e.da >= u.hp) { if (u.hp / e.da >= D.hp / e.dd) e.da = u.hp - 1; else e.dd = D.hp - 1; }
    D.hp -= e.dd; u.hp -= e.da; e.vh = D.hp; e.uh = u.hp; D.camp = Math.min(D.camp, 1); if (D.ord && D.ord.k !== 'camp') D.ord = null;
    if (D.hp <= 0) { e.killD = 1; dies(D, r); won(u, D); if (!o.shot && !foeAt(t, r)) advance(u, t, e); else if (!o.shot) { const h = helpAt(t); if (h && foes(r, h.r) && !armyAt(t)) { takeHelper(h, u); advance(u, t, e); } } } else if (u.hp <= 0) { e.killA = 1; dies(u, D.r); won(D, u); } else { gainXp(u, 4); gainXp(D, 3); }
    if (r !== MURK && e.vr !== MURK) stirWar(r, e.vr); return e;
  }
  const stirWar = (a, b) => { for (const r of [a, b]) if (r !== MURK) S.realms[r].weary += .35; };
  // after winning up close a unit steps into the empty tile
  function advance(u, t, e) { if (!S.units[u.id] || !canStop(u, t) || (S.ward[t] === W_HEARTH && S.cities[S.own[t]].r !== u.r)) return; if (!UNITS[u.k].fly && !stepCost(u, u.t, t)) return; const s = slotOf(u.k); if (s[u.t] === u.id) s[u.t] = 0; u.t = t; s[t] = u.id; e.adv = 1; arrive(u); }
  function won(u, v) {
    if (!S.units[u.id]) return; gainXp(u, 8); if (u.r === MURK) return; const R = S.realms[u.r]; R.wins++; if (v.r === MURK) { R.kills++; const g = Math.round((5 + 5 * UNITS[v.k].age) * SPD().k); R.ember += g; ev('gain', { r: u.r, t: v.t, y: EM, n: g }); } else R.fame += 3 + 3 * S.age;
    if (md(u.r, 'spoils')) { const g = 5 + 4 * S.age; R.ember += g; R.song += g; } if (R.wins >= 5) deed(u.r, 'wins');
  }
  function dies(u, by) { if (u.r !== MURK) { S.realms[u.r].weary += 1; news(u.r, `${UNITS[u.k].n} lost to ${by === MURK ? 'the Murk' : 'the ' + FACS[S.realms[by].fac].n}`, { t: u.t, ic: 'sword' }); } ev('die', { u: u.id, r: u.r, uk: u.k, t: u.t, by }); removeUnit(u); }
  /* Wayfarers caught alone go with whoever caught them; from the Murk they run home. Siege is lost */
  function takeHelper(h, u) {
    const t = h.t, was = h.r; if (UNITS[h.k].cl !== 'civil') { dies(h, u.r); return; } const s = S.uh; s[t] = 0;
    if (u.r === MURK) { const cs = citiesOf(was).sort((a, b) => hexDist(a.t, t) - hexDist(b.t, t)); let at = -1; for (const c of cs) { at = freeNear(c.t, was, true); if (at >= 0) break; } if (at < 0) { h.t = t; s[t] = h.id; dies(h, MURK); return; } h.t = at; s[at] = h.id; h.hp = Math.max(20, h.hp - 30); h.mp = 0; h.ord = null; ev('fled', { u: h.id, from: t, t: at }); news(was, 'Wayfarers ran home from the Murk', { t: at, ic: 'flag' }); return; }
    h.r = u.r; h.mp = 0; h.ord = null; s[t] = h.id; ev('caught', { u: h.id, r: u.r, was, t }); opin(was, u.r, 'caught', -8, .3); news(was, `Your Wayfarers were taken by the ${FACS[S.realms[u.r].fac].n}`, { t, ic: 'flag' }); news(u.r, 'Wayfarers joined you', { t, ic: 'flag' });
  }
  function takeCity(c, r, u) {
    const was = c.r, R = S.realms[r], Q = S.realms[was]; for (const g of [armyAt(c.t), helpAt(c.t)]) if (g && g.r === was) { const at = UNITS[g.k].cl === 'ship' ? -1 : freeNear(c.t, was, isHelper(g.k), 2); if (at >= 0 && at !== c.t && g.hp > 35) { slotOf(g.k)[c.t] = 0; g.t = at; slotOf(g.k)[at] = g.id; g.hp = Math.max(15, g.hp - 40); ev('fled', { u: g.id, from: c.t, t: at }); } else dies(g, r); }
    const lost = Math.max(1, Math.floor(c.pop * .25)), T = within(c.t, 3).filter(t => S.own[t] === c.i && S.imp[t]).reverse(); for (let i = 0; i < lost && c.pop > 1; i++) { c.pop--; if (T[i] !== undefined) S.imp[T[i]] = 0; }
    c.r = r; c.hp = 80; c.took = c.orig === r ? 3 : 14; c.q = []; c.prog = {}; c.food = 0; c.grow = 0; c.over = 0; c.auto = 0; c.last = null; c.hit = 1; if (S.lens && S.lens.c === c.i) { S.lens = null; Q.lens = 2; ev('lensLost', { r: was, by: r }); }
    const s = slotOf(u.k); if (s[u.t] === u.id) s[u.t] = 0; u.t = c.t; s[c.t] = u.id; R.res = Q.res = null; calcMods(r); calcMods(was); ev('taken', { c: c.i, r, was });
    for (const q of S.realms) { if (q.human) news(q.i, q.i === r ? `${c.n} is yours` : `The ${FACS[R.fac].n} took ${c.n}${q.i === was ? ' from you' : ''}`, { t: q.seen[c.t] ? c.t : -1, ic: 'flag', big: q.i === r || q.i === was ? 1 : 0 }); if (q.i !== r && q.i !== was && q.met[r]) opin(q.i, r, 'taker', c.orig === r ? 0 : c.cap ? -8 : -4, .12); } opin(was, r, 'taken', c.cap ? -30 : -14, .1);
    Q.weary += 4; R.fame += Math.round((c.cap ? 90 : 20) * (1 + S.age * .6) * SPD().k); look(r); look(was); if (!S.cities.some(q => q.r === was)) fall(was, r);
  }
  // a realm with no cities left is gone
  function fall(r, by) { const R = S.realms[r]; R.alive = false; for (const u of unitsOf(r)) removeUnit(u); S.deals = S.deals.filter(d => d.a !== r && d.b !== r); R.routes = []; ev('fall', { r, by }); for (const q of S.realms) if (q.human && q.i !== r) news(q.i, `The ${FACS[R.fac].full} are no more`, { ic: 'flag', big: 1 }); }

  /* ---------- learning ---------- */
  function gainXp(u, n) { if (u.r === MURK) return; u.xp += n; while (u.lv < XPL.length - 1 && u.xp >= XPL[u.lv + 1]) { u.lv++; const C = Object.keys(PROMOS).filter(p => PROMOS[p].k.includes(UNITS[u.k].cl) && !u.pr.includes(p) && !u.pp.some(q => q.includes(p))); if (!C.length) break; const a = C.splice(Math.floor(rnd() * C.length), 1)[0], b = C.length ? C[Math.floor(rnd() * C.length)] : null; u.pp.push(b ? [a, b] : [a]); if (u.lv >= 2) deed(u.r, 'vet'); ev('level', { u: u.id, r: u.r, t: u.t }); } }
  function takePromo(u, p) { const q = u.pp[0]; if (!q || !q.includes(p)) return false; u.pp.shift(); u.pr.push(p); u.hp = Math.min(100, u.hp + 25); if (PROMOS[p].mp) u.mp += PROMOS[p].mp; ev('promo', { u: u.id, p }); return true; }
  // the best thing a unit could be turned into right now
  function upTo(u) { if (u.r === MURK) return null; const F = S.realms[u.r].fac, D = S.realms[u.r].disc; let k = UNITS[u.k].up, best = null; while (k) { const q = own(k, F); if (!UNITS[q].need || D[UNITS[q].need]) best = q; k = UNITS[q].up; } return best; }
  const upCost = (u, k) => Math.round(((UNITS[k].c - (UNITS[u.k].c || 0)) * 1.15 + 12) * SPD().k * (needRes(u.r, k) ? 1.5 : 1) * pct(md(u.r, 'unitC')));
  function upgrade(u) { const k = upTo(u), R = S.realms[u.r]; if (!k || realmAt(u.t) !== u.r || seaborne(u)) return false; const v = upCost(u, k); if (R.ember < v) return false; R.ember -= v; u.k = k; u.mp = Math.min(u.mp, mpMax(u)); ev('upgrade', { u: u.id, uk: k, t: u.t }); return true; }
  function disband(u) { if (realmAt(u.t) === u.r) S.realms[u.r].ember += Math.round((UNITS[u.k].c || 0) * .25 * SPD().k); removeUnit(u); }

  /* ---------- a unit at the start and at the end of its realm's turn ---------- */
  const litAt = (t, r) => { const c = S.own[t]; if (c >= 0 && !S.dark[t] && (r === S.cities[c].r || !foes(r, S.cities[c].r))) return true; if (beaconNear(t)) return true; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && (S.vil[j] >= 0 || (S.ward[j] === W_HEARTH && S.cities[S.own[j]].r === r))) return true; } return false; };
  function readyUnit(u) {
    const r = u.r; if (!u.moved && !u.acted && u.hp < 100) { const o = realmAt(u.t); let h = S.ward[u.t] === W_HEARTH ? 26 : o === r ? 18 : o < 0 ? 10 : 6; h += md(r, 'heal') + promo(u, 'heal'); for (let d = 0; d < 6; d++) { const a = armyAt(NB[u.t * 6 + d]); if (a && a.r === r && a.pr.includes('medp')) { h += 5; break; } } if (S.night && !litAt(u.t, r)) h = 0; if (seaborne(u)) h = Math.min(h, 5); u.hp = Math.min(100, u.hp + h); if (u.hp === 100 && u.ord && u.ord.k === 'rest') { u.ord = null; u.camp = 0; } }
    if (u.camp) u.camp = Math.min(2, u.camp + 1); u.mp = mpMax(u); u.acted = 0; u.moved = 0;
  }
  function endUnits(r) {
    for (const u of unitsOf(r)) {
      if (S.own[u.t] >= 0 && S.dark[u.t] && S.cities[S.own[u.t]].r === r && !isHelper(u.k)) { S.dark[u.t] = 0; S.realms[r].res = null; ev('relit', { t: u.t }); }
      // out in the dark at Night: those who made camp have a fire, the rest get hurt
      if (S.night && !u.camp && !UNITS[u.k].fly && !u.pr.includes('lampp') && !litAt(u.t, r) && !isWater(S.map.terr[u.t])) { const d = Math.min(u.hp - 5, 8 + S.age * 2); if (d > 0) { u.hp -= d; ev('cold', { u: u.id, t: u.t, d }); } }
    }
  }
  /* cities with walls, and Bastions, shoot at whoever is close. Nobody has to click for it */
  function cityShots(r) {
    for (const c of citiesOf(r)) {
      const b = wardTile(c, WARDI.bastion), from = []; if (c.wall) from.push(c.t); if (b >= 0 && !S.dark[b]) from.push(b); if (!from.length) continue; const p = cityPower(c).v;
      for (const t of from) {
        let best = null, bv = 0, bd = 0; for (const j of within(t, 2)) { const a = armyAt(j) || helpAt(j); if (!a || !foes(r, a.r) || !S.realms[r].vis[j] || UNITS[a.k].cl === 'civil') continue; const d = hit(p * .94 - power(a, { att: false, shot: true, from: t, at: j, foe: null }).v), v = d >= a.hp ? 300 : d + (100 - a.hp) * .4; if (v > bv) { bv = v; best = a; bd = d; } }
        if (!best) continue; const d = Math.round(bd * (.88 + rnd() * .24)); best.hp -= d; const e = { from: t, at: best.t, u: best.id, d, r, vh: best.hp }; e.k = 'volley'; if (EV) EV.push(e); if (best.hp <= 0) { e.kill = 1; if (best.r === MURK) { S.realms[r].kills++; S.realms[r].ember += 3 + 3 * S.age; } dies(best, r); }
      }
    }
  }
