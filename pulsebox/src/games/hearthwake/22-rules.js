  /* ---------- the state of a game, and the rules of land, cities, building, research and song ----------
     S is the whole game, plain data. EV collects what happened for the drawing side (null when nobody is watching). */
  let S = null, EV = null;
  const ev = (k, o) => { if (EV) EV.push(Object.assign({ k }, o)); };
  const rnd = () => { S.rs = S.rs + 0x6D2B79F5 | 0; let t = Math.imul(S.rs ^ S.rs >>> 15, 1 | S.rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rint = (a, b) => a + Math.floor(rnd() * (b - a + 1)), rpick = a => a[Math.floor(rnd() * a.length)];
  const SPD = () => SPEEDS[S.o.speed], LVL = () => LEVELS[S.o.level];
  // the Murk (realm 99) fights too, but knows nothing and has no modifiers
  const has = (r, id) => r !== MURK && !!S.realms[r].disc[id];
  const md = (r, k) => r === MURK ? 0 : S.realms[r].mods[k] || 0;
  const pct = v => 1 + v / 100;
  const news = (r, text, o) => { const R = S.realms[r]; if (!R || !R.human) return; const q = Object.assign({ turn: S.turn, text }, o); S.news.push(q); if (S.news.length > 160) S.news.shift(); ev('news', q); };

  function newGame(o) {
    // o: { seed, w, h, type, speed, level, facs: [people of each realm], human: index of the player's realm or -1 }
    const M = buildWorld(o), n = MN;
    S = { v: 1, seed: o.seed, rs: (o.seed * 7919 + 13) | 0, o: Object.assign({}, o), turn: 1, age: 0, tin: 0, night: false, map: M,
      own: new Int16Array(n).fill(-1), imp: new Uint8Array(n), ward: new Uint8Array(n), tier: new Uint8Array(n), won: new Uint8Array(n), dark: new Uint8Array(n), road: new Uint8Array(n), ua: new Int32Array(n), uh: new Int32Array(n), vil: new Int8Array(n).fill(-1), hol: new Int8Array(n).fill(-1),
      realms: [], cities: [], units: {}, uid: 1, wonders: {}, villages: [], hollows: [], roads: [], news: [], over: null, lens: null, rel: [], deals: [], roadK: {}, stir: 0, tale: null, hist: [] };
    M.villages.forEach((t, i) => { S.vil[t] = i; S.villages.push({ t, i, k: i % VILK.length, n: VILN[(i * 5 + o.seed) % VILN.length], f: {}, want: null, gone: 0 }); });
    M.hollows.forEach(t => addHollow(t));
    o.facs.forEach((f, i) => {
      const F = FACS[f];
      S.realms.push({ i, fac: f, human: i === o.human, alive: true, ember: 30, song: 0, fame: 0, trads: {}, nT: 0, creed: 'kin', disc: { fire: 1 }, cur: null, prog: {}, used: {}, bank: 0, ins: { hearth: 0, craft: 0, blade: 0, wave: 0, star: 0 }, deeds: {}, seen: new Uint8Array(n), vis: new Uint8Array(n),
        met: {}, natw: {}, ruins: 0, wins: 0, kills: 0, holes: 0, cut: 0, cap: -1, settlers: 0, kindled: 0, pendT: [], pendG: null, weary: 0, broke: 0, mods: {}, routes: [], inc: [0, 0, 0, 0, 0], lit: [], seenN: 0, bias: rngFrom(o.seed + i * 77)(), plan: {} });
      if (F.id === 'tessk') { S.realms[i].disc.herd = 1; }
      if (F.id === 'merrow') { S.realms[i].disc.raft = 1; }
    });
    S.realms.forEach((R, i) => { S.rel.push(S.realms.map(() => ({ st: 'peace', since: 0, mods: {}, roads: false, pact: false, truce: 0, calm: 0, op: 0 }))); calcMods(i); });
    S.realms.forEach((R, i) => { const t = M.starts[i]; spawn(i, 'settler', t); spawn(i, 'torch', t); const w = freeNear(t, i); if (w >= 0) spawn(i, 'way', w); });
    S.realms.forEach((R, i) => look(i));
    return S;
  }

  /* ---------- modifiers: everything a people, creed, tradition, wonder or discovery changes, added up ---------- */
  const DISCM = { fest: { warm: 1 }, heal: { warm: 1, heal: 10, grow: 10 }, clean: { grow: 10 }, oil: { nightBurn: -25 }, glass: { sight: 1 }, prism: { pL: 12 }, voice: { pS: 15, pE: 15 }, charter: { slots: 1 }, nav: { mpSea: 1 }, rails: { routeE: 2 }, steel: { wardC: -10, wonC: -10 }, press: { insight: 10 }, barter: { routes: 1 }, ledger: { routes: 1 }, sky: { routes: 1 } };
  function calcMods(r) {
    const R = S.realms[r], m = {}, add = (q, k = 1) => { for (const a in q) m[a] = (m[a] || 0) + q[a] * k; };
    add(FACS[R.fac].m); add(CREEDS[R.creed].m); for (const id in R.trads) add(TRADS[TRADI[id]].m, R.trads[id]);
    for (const id in DISCM) if (R.disc[id]) add(DISCM[id]);
    for (const id in S.wonders) if (S.cities[S.wonders[id]].r === r && WONS[WONI[id]].mods) add(WONS[WONI[id]].mods);
    for (const b of R.boons || []) if (b.u > S.turn) add({ [b.k]: b.v });
    let fl = 0; for (const c of S.cities) if (c.cap && c.r === r && c.orig !== r) fl++; if (fl) add({ pE: 5, pS: 5, str: 1 }, fl);
    R.flames = fl; R.mods = m; R.res = null; return m;
  }

  /* ---------- land ---------- */
  const realmAt = t => { const c = S.own[t]; return c < 0 ? -1 : S.cities[c].r; };
  const deepMurk = t => S.map.ring[t] > S.age;
  const landT = t => !isWater(S.map.terr[t]);
  const riverSides = t => { let b = S.map.riv[t], c = 0; while (b) { c += b & 1; b >>= 1; } return c; };
  const resKnown = (r, t) => { const q = RES[S.map.res[t]]; return q && (!q.need || has(r, q.need)) ? q : null; };
  const isTown = t => S.ward[t] > 0;
  // the woods, marsh or oasis stay when a family does one of these
  const KEEPS = { lumber: 1, grove: 1, lodge: 1, orchard: 1, look: 1, digs: 1, boats: 1, salt: 1 };
  const nearNat = (t, f) => { for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && S.map.nat[j]) f(NATW[S.map.nat[j] - 1]); } };

  /* what a tile gives realm r with improvement i (0: worked as it is). why: collects lines for the tooltip */
  function tileY(t, r, i, c, why) {
    const M = S.map, T = M.terr[t], q = IMPS[i], id = q ? q.id : '', y = [0, 0, 0, 0, 0];
    const add = (n, a) => { let any = 0; for (let k = 0; k < 5; k++) { y[k] += a[k]; if (a[k]) any = 1; } if (why && any) why.push([n, a]); };
    const one = (n, k, v) => { if (!v) return; const a = [0, 0, 0, 0, 0]; a[k] = v; add(n, a); };
    if (M.rel[t] !== R_MOUNT) add(TERR[T].n, TERR[T].y);
    if (M.rel[t] === R_HILL) one('Hills', CR, 1);
    if (M.cov[t] && (!q || KEEPS[id] || (id === 'farm' && M.cov[t] === C_MARSH))) add(COVR[M.cov[t]].n, COVR[M.cov[t]].y);
    const rs = resKnown(r, t); if (rs) add(rs.n, rs.y);
    if (q) {
      add(q.n, q.y); const R = S.realms[r], D = R.disc;
      if (id === 'farm' || id === 'terrace') { if (D.sow) one('Sowing', FO, 1); if (D.water && M.fresh[t]) one('Waterworks', FO, 1); if (D.crop) { let f = 0; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && (S.imp[j] === IMPI.farm || S.imp[j] === IMPI.terrace) && realmAt(j) === r) f++; } if (f >= 2) one('Crop Turning', FO, 1); } if (D.glassh) one('Glasshouses', FO, 1); if (c && c.riverF && M.riv[t]) one('The Great Weir', FO, 1); }
      else if (id === 'herds' || id === 'lodge') { if (D.herd) one('Herding', FO, 1); if (id === 'herds') { one('Endless Grass', CR, md(r, 'herdC')); one('Endless Grass', SO, md(r, 'herdS')); } }
      else if (id === 'mine') { if (D.smelt) one('Smelting', CR, 1); if (D.steam) one('Steam', CR, 1); if (M.rel[t] === R_HILL) one('Deep Halls', CR, md(r, 'hillC')); }
      else if (id === 'quarry') { if (D.mason) one('Master Masons', CR, 2); }
      else if (id === 'lumber') { if (D.iron) one('Ironwork', CR, 1); }
      else if (id === 'grove') { if (D.paper) one('Paper', LO, 1); }
      else if (id === 'digs') { if (D.paper) one('Paper', LO, 1); if (M.ruin[t] === 2) one('Old ruin', LO, 1); }
      else if (id === 'boats') { if (D.ship) one('Shipwrights', FO, 1); if (D.nav && T === T_OCEAN) one('Deep Charts', EM, 1); one('Born Afloat', FO, md(r, 'coastF')); one('Born Afloat', CR, md(r, 'coastC')); }
      else if (id === 'green') { if (D.fest) one('Festivals', SO, 1); let w = 0; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && (S.won[j] || M.nat[j])) w++; } one('Beside a wonder', SO, w); }
      else if (id === 'mirror') { if (D.sunglass) one('Sunglass', EM, 3); }
      else if (id === 'way') { if (S.road[t]) one('On a road', EM, 1); }
      for (let k = 0; k < 5; k++) { const v = md(r, id + k); if (v) one('Traditions', k, v); }
      if (M.riv[t]) { one('Water Roads', FO, md(r, 'riverF')); one('Water Roads', EM, md(r, 'riverE')); }
      if (T === T_DUNE) { one('Sand and Light', FO, md(r, 'duneF')); one('Sand and Light', EM, md(r, 'duneE')); one('Sand and Light', LO, md(r, 'duneL')); }
      if (T === T_STEPPE && M.rel[t] !== R_MOUNT) one('Endless Grass', FO, md(r, 'steppeF'));
      nearNat(t, w => add(w.n, w.adj));
    }
    return y;
  }
  /* what a family of realm r could do on a tile */
  function workOpts(t, r) {
    const M = S.map, T = M.terr[t], L = M.rel[t], V = M.cov[t], D = S.realms[r].disc, out = [], put = id => out.push(IMPI[id]);
    if (M.nat[t] || S.ward[t] || S.won[t] || S.vil[t] >= 0) return out;
    const rs = resKnown(r, t);
    if (isWater(T)) { if (T === T_OCEAN ? D.nav : D.raft) put('boats'); if (T === T_COAST && D.raft && !(rs && rs.imp === 'boats')) put('salt'); return out; }
    if (L === R_MOUNT) { if (md(r, 'mount')) put('deep'); return out; }
    if (rs && IMPI[rs.imp] && !['farm', 'boats'].includes(rs.imp)) put(rs.imp);
    if (L === R_FLAT) {
      if (T === T_MEADOW || T === T_STEPPE || (T === T_MOOR && D.sow) || (T === T_DUNE && (M.fresh[t] && V !== C_OASIS))) put('farm');
      if (T !== T_ICE && T !== T_DUNE && V !== C_MARSH) put('green');
      if ((T === T_STEPPE || (T === T_MEADOW && D.herd)) && !V && !(rs && rs.imp === 'herds')) put('herds');
    } else { if (!(rs && rs.imp === 'mine')) put('mine'); if (D.sow && (T === T_MEADOW || T === T_STEPPE || T === T_MOOR)) put('terrace'); put('look'); }
    if (V === C_WOODS || V === C_RAIN) { put('lumber'); put('grove'); if (V === C_WOODS && !(rs && rs.imp === 'lodge')) put('lodge'); }
    if (V === C_MARSH) { put('grove'); if (!out.includes(IMPI.digs)) put('digs'); }
    if (V === C_OASIS) { put('orchard'); put('grove'); }
    if (!V && (T === T_MOOR || T === T_ICE) && !(rs && rs.imp === 'lodge')) put('lodge');
    if (T === T_DUNE || T === T_ICE || (D.sunglass && L === R_FLAT && !V)) put('mirror');
    if (!V && (T === T_DUNE || T === T_MOOR || T === T_ICE) && !out.includes(IMPI.digs)) put('digs');
    if (M.ruin[t] === 2 && !out.includes(IMPI.digs)) put('digs');
    if (!V && L === R_FLAT && T !== T_ICE) put('way');
    return [...new Set(out)];
  }

  /* ---------- cities ---------- */
  const cityTiles = c => { const o = []; for (const t of within(c.t, 3)) if (S.own[t] === c.i) o.push(t); return o; };
  const townOf = c => { const o = [c.t]; for (const t of within(c.t, 3)) if (t !== c.t && S.own[t] === c.i && isTown(t)) o.push(t); return o; };
  const growNeed = c => { const n = Math.max(0, c.pop + c.grow - 1); return Math.round((14 + 10 * n + 5.2 * Math.pow(n, 1.9)) * SPD().k * (1 - Math.min(50, md(c.r, 'grow')) / 100)); };
  const slotsOf = c => 1 + Math.floor((c.pop + c.grow) / 3) + md(c.r, 'slots') + (c.b.council ? 1 : 0);
  const wardsOf = c => { let k = 0; for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.ward[t] >= 1 && S.ward[t] <= 8) k++; return k; };
  const wardTile = (c, w) => { for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.ward[t] === w) return t; return -1; };
  const cityCap = r => 4 + S.age + md(r, 'cap');
  const citiesOf = r => S.cities.filter(c => c.r === r);

  // the kinds of land a Lorehall can look out on
  const landKind = t => { const M = S.map; if (M.nat[t]) return 'a natural wonder'; if (isTown(t) || S.won[t]) return ''; if (M.rel[t] === R_MOUNT) return 'mountain'; if (M.cov[t] === C_OASIS) return 'oasis'; if (M.cov[t] === C_MARSH) return 'marsh'; if (M.cov[t] === C_WOODS) return 'woods'; if (M.cov[t] === C_RAIN) return 'rainwood'; if (M.terr[t] === T_LAKE) return 'lake'; if (isWater(M.terr[t])) return 'sea'; if (M.rel[t] === R_HILL) return 'hills'; return TERR[M.terr[t]].n.toLowerCase(); };
  /* what the land around would give a ward of kind w on tile t. Returns [yields, reasons] */
  function wardAdj(c, w, t) {
    const M = S.map, W = WARDS[w], y = [0, 0, 0, 0, 0], why = []; let v = 0; const nb = []; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0) nb.push(j); }
    const town = j => S.own[j] === c.i && (isTown(j) || S.won[j]);
    if (W.id === 'lore') { const k = new Set(); for (const j of nb) { const a = landKind(j); if (a) k.add(a); } if (M.riv[t]) k.add('river'); v = Math.max(0, k.size - 1); if (v) why.push([`${k.size} kinds of land: ${[...k].join(', ')}`, v]); }
    else if (W.id === 'forge') { let a = 0; for (const j of nb) if (realmAt(j) === c.r && [IMPI.mine, IMPI.quarry, IMPI.lumber, IMPI.deep].includes(S.imp[j])) a++; if (a) why.push([`${a} mine${a > 1 ? 's' : ''}, quarries or lumber`, a]); if (M.riv[t]) why.push(['River', 1]); v = a + (M.riv[t] ? 1 : 0); }
    else if (W.id === 'market') { let a = 0; for (const j of nb) if (town(j)) a++; if (a) why.push([`${a} part${a > 1 ? 's' : ''} of the town beside it`, a]); const rd = S.road[t] || nb.some(j => S.road[j]); if (rd) why.push(['On a road', 1]); v = a + (rd ? 1 : 0); }
    else if (W.id === 'song') { let wild = 0, mo = 0, sh = 0, wo = 0; for (const j of nb) { if (M.nat[j] || S.won[j]) wo++; else if (M.rel[j] === R_MOUNT) mo++; else if (isWater(M.terr[j])) sh++; else if (M.cov[j] && !isTown(j) && (!S.imp[j] || S.imp[j] === IMPI.grove)) wild++; } if (wild) why.push([`${wild} wild wood${wild > 1 ? 's' : ''}`, wild]); if (mo) why.push(['Mountain view', mo]); if (sh) why.push(['Water view', sh]); if (M.riv[t]) why.push(['River', 1]); if (wo) why.push([wo > 1 ? `${wo} wonders` : 'A wonder', wo * 2]); v = wild + mo + sh + wo * 2 + (M.riv[t] ? 1 : 0); }
    else if (W.id === 'garden') { let a = riverSides(t); for (const j of nb) if (isWater(M.terr[j]) || M.cov[j] === C_OASIS) a++; v = Math.min(4, a); if (v) why.push([`${v} side${v > 1 ? 's' : ''} on water`, v]); }
    else if (W.id === 'harbour') { const lb = md(c.r, 'harbL'); if (lb) { why.push(['The long log-book', lb]); y[LO] += lb; } let a = 0, b = 0; for (const j of nb) { if (M.res[j] && isWater(M.terr[j])) a++; if (town(j)) b++; } if (a) { why.push([`${a} sea resource${a > 1 ? 's' : ''}`, a]); y[FO] += a; } if (b) why.push([`${b} part${b > 1 ? 's' : ''} of the town beside it`, b]); v = a + b; }
    else if (W.id === 'beacon') { if (M.rel[t] === R_HILL) { v = 1; why.push(['On a hill', 1]); } }
    y[W.y] += v; return [y, why];
  }
  /* everything a ward gives */
  function wardY(c, t, why) {
    const w = S.ward[t], W = WARDS[w], r = c.r, y = [0, 0, 0, 0, 0], add = (n, a) => { for (let k = 0; k < 5; k++) y[k] += a[k]; if (why && a.some(v => v)) why.push([n, a]); };
    add(W.n, W.base); const [a, rs] = wardAdj(c, w, t); add(rs.length ? 'Land around: ' + rs.map(q => `${q[0]} +${q[1]}`).join(', ') : 'Land around', a);
    for (let k = 0; k < S.tier[t]; k++) { const B = W.b[k], m = k === 2 && has(r, 'spark') ? 1.25 : 1; const by = B.y.map(v => v * m); if (md(r, 'bld1')) by[W.y] += md(r, 'bld1'); add(B.n, by); }
    if (W.id === 'lore' && has(r, 'press')) add('Printing', [0, 0, 0, 2, 0]);
    return y;
  }
  const mainY = t => { if (S.won[t]) { const y = WONS[S.won[t] - 1].y; let b = 0; for (let k = 1; k < 5; k++) if (y[k] > y[b]) b = k; return b; } const w = S.ward[t]; return w === W_HEARTH ? FO : w ? WARDS[w].y : 0; };
  /* plazas: every corner where three parts of one town meet. extra: a tile to pretend is part of the town */
  function plazasOf(c, extra = -1) {
    const T = new Set(townOf(c)); if (extra >= 0) T.add(extra); const out = [];
    for (const t of T) for (let d = 0; d < 6; d++) { const a = NB[t * 6 + d], b = NB[t * 6 + (d + 1) % 6]; if (a > t && b > t && T.has(a) && T.has(b)) out.push([t, a, b]); }
    return out;
  }
  // a plaza pays one of what each of its three sides makes
  function plazaY(c, p, w = 0, wt = -1) { const y = [0, 0, 0, 0, 0]; for (const t of p) y[t === wt ? (w >= 100 ? (() => { const q = WONS[w - 100].y; let b = 0; for (let k = 1; k < 5; k++) if (q[k] > q[b]) b = k; return b; })() : WARDS[w].y) : mainY(t)]++; for (let k = 0; k < 5; k++) y[k] += md(c.r, 'plaza' + k); return y; }

  /* the luxuries and soldiers' resources a realm can use: improved in its own land, plus what others trade it */
  function resOf(r) {
    const R = S.realms[r]; if (R.res) return R.res; const o = {};
    for (let t = 0; t < MN; t++) { const q = S.map.res[t]; if (q && S.own[t] >= 0 && S.cities[S.own[t]].r === r && !S.dark[t] && RES[q] && S.imp[t] === IMPI[RES[q].imp] && resKnown(r, t)) o[RES[q].id] = (o[RES[q].id] || 0) + 1; }
    for (const q of S.realms) if (q.i !== r) for (const d of dealsWith(r, q.i)) { if (d.a === r && d.give) o[d.give] = (o[d.give] || 0) - 1; if (d.b === r && d.give) o[d.give] = (o[d.give] || 0) + 1; if (d.a === r && d.get) o[d.get] = (o[d.get] || 0) + 1; if (d.b === r && d.get) o[d.get] = (o[d.get] || 0) - 1; }
    return R.res = o;
  }
  const luxOf = r => { const o = resOf(r); let n = 0; for (const k in o) if (o[k] > 0 && RES[RESI[k]].k === 'l') n++; return n; };
  const dealsWith = (a, b) => S.deals.filter(d => (d.a === a && d.b === b) || (d.a === b && d.b === a));

  /* how a city feels. Returns [value, reasons] */
  function warmthOf(c) {
    const r = c.r, R = S.realms[r], why = [], add = (n, v) => { if (v) why.push([n, v]); return v; };
    let w = add('A fire to come home to', c.cap && c.orig === r ? 5 : 4); w += add('Crowded streets', -Math.floor(Math.max(0, c.pop - 1) * .6)); w += add('Luxuries', luxOf(r));
    const g = wardTile(c, WARDI.garden); if (g >= 0) { let v = WARDS[WARDI.garden].warm; for (let k = 0; k < S.tier[g]; k++) v += WARDS[WARDI.garden].b[k].warm; w += add('Hearth Gardens', v); }
    w += add('Traditions, creed and discoveries', md(r, 'warm'));
    const over = citiesOf(r).length - cityCap(r); if (over > 0) w += add('Too many cities to look after', -over);
    let d = 0; for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.dark[t]) d++; if (d) w += add('Dark land', -Math.ceil(d / 2));
    if (R.weary >= 6) w += add('Tired of war', -Math.floor(R.weary / 6)); if (R.broke) w += add('No Ember for the lamps', -2);
    if (c.took > 0) w += add('Newly taken', -Math.ceil(c.took / 4)); if (c.glad > 0) w += add('In a good mood', 3); if (S.night && !c.b.grid) w += add('Long Night', -1);
    return [w, why];
  }
  const MOODS = [{ n: 'Cold', k: .75, g: 0, c: '#7fa8d8' }, { n: 'Chilly', k: .9, g: .55, c: '#a8c4dd' }, { n: 'Warm', k: 1, g: 1, c: '#ffcf8a' }, { n: 'Glowing', k: 1.1, g: 1.2, c: '#ffb04a' }];
  const moodOf = w => w <= -4 ? 0 : w < 0 ? 1 : w < 4 ? 2 : 3;

  /* everything a city makes in a turn. why: lines for the city panel */
  function cityCalc(c, why) {
    const r = c.r, R = S.realms[r], y = [0, 0, 0, 0, 0], put = (n, a) => { for (let k = 0; k < 5; k++) y[k] += a[k]; if (why) why.push([n, a]); };
    put('The hearth', [3, 2, 2, 1, 1]); if (c.cap && c.orig === r) put('First Flame', [0, 1, 3, 2, 1]);
    { const a = [0, 1, 2, 3, 4].map(k => md(r, 'cen' + k)); if (a.some(v => v)) put('Traditions', a); }
    put('Families', [0, 0, c.pop * .3, c.pop * .35, c.pop * .25]);
    { const b = [0, 0, 0, 0, 0]; for (const id in c.b) if (BLDI[id].y) for (let k = 0; k < 5; k++) b[k] += BLDI[id].y[k]; if (b.some(v => v)) put('Hearth buildings', b); }
    const land = [0, 0, 0, 0, 0], wards = [0, 0, 0, 0, 0], wons = [0, 0, 0, 0, 0], pl = [0, 0, 0, 0, 0];
    for (const t of within(c.t, 3)) { if (S.own[t] !== c.i || S.dark[t]) continue;
      if (S.imp[t]) { const a = tileY(t, r, S.imp[t], c); for (let k = 0; k < 5; k++) land[k] += a[k]; }
      else if (S.ward[t] && S.ward[t] < 9) { const a = wardY(c, t); for (let k = 0; k < 5; k++) wards[k] += a[k]; }
      if (S.won[t]) { const a = WONS[S.won[t] - 1].y; for (let k = 0; k < 5; k++) wons[k] += a[k]; } }
    for (const p of plazasOf(c)) { const a = plazaY(c, p); for (let k = 0; k < 5; k++) pl[k] += a[k]; }
    if (land.some(v => v)) put('Families on the land', land); if (wards.some(v => v)) put('Wards', wards); if (pl.some(v => v)) put('Plazas', pl); if (wons.some(v => v)) put('Wonders', wons);
    for (const q of S.villages) if (!q.gone && (q.f[r] || 0) >= 6) { const a = [0, 0, 0, 0, 0]; a[VILK[q.k].y] = 1 + S.age; if (VILK[q.k].y < 2 || c.cap) { if (VILK[q.k].y >= 2) a[VILK[q.k].y] = 3 + S.age * 3; put('Friends in ' + q.n, a); } }
    for (const q of R.routes) if (q.dom && (q.to === c.i)) put('Trade route', [2 + S.age, 2 + S.age, 0, 0, 0]);
    const [w, wy] = warmthOf(c), mo = MOODS[moodOf(w)], f = (R.human ? LVL().me : S.o.human < 0 ? 1 : LVL().ai), P = ['pF', 'pC', 'pE', 'pL', 'pS'].map(k => pct(md(r, k)));
    if (why && mo.k !== 1) why.push([mo.n + ' city', mo.k, 'x']); if (why) P.forEach((p, k) => { if (p !== 1) why.push([YN[k] + ' bonus', p, 'x', k]); });
    const out = y.map((v, k) => v * mo.k * P[k] * f);
    return { y: out, warm: w, warmWhy: wy, mood: moodOf(w), raw: y };
  }
  const BURN = [1, 1.5, 2.1, 2.9];
  const nightBurn = c => c.b.grid ? 0 : (1 + c.pop * .45 + wardsOf(c) * .5) * BURN[S.age] * LVL().night * Math.max(.2, pct(md(c.r, 'nightBurn')));
  const upkeep = r => { let n = 0; for (const id in S.units) { const u = S.units[id]; if (u.r === r && u.k !== 'settler') n += [1, 1.5, 2.2, 3][UNITS[u.k].age]; } return Math.max(0, n - 3); };
  function routePay(r, q) { return q.dom ? [0, 0, 0, 0, 0] : [0, 0, 4 + S.age * 2 + md(r, 'routeE') + Math.min(3, Math.floor(hexDist(S.cities[q.from].t, S.cities[q.to].t) / 9)), 1 + S.age, 0]; }
  /* what a realm makes each turn */
  function realmCalc(r) {
    const R = S.realms[r], y = [0, 0, 0, 0, 0], L = [], cs = citiesOf(r); let burn = 0, glow = 0;
    for (const c of cs) { const q = cityCalc(c); c.last = q; for (let k = 0; k < 5; k++) y[k] += q.y[k]; if (q.mood === 3) glow++; if (S.night) burn += nightBurn(c); }
    L.push(['Cities', y.slice()]); let rt = [0, 0, 0, 0, 0]; for (const q of R.routes) { const a = routePay(r, q); for (let k = 0; k < 5; k++) rt[k] += a[k]; } if (rt.some(v => v)) L.push(['Trade routes', rt]);
    const up = upkeep(r); if (up) L.push(['Soldiers', [0, 0, -up, 0, 0]]); if (burn) L.push(['Lamps through the Night', [0, 0, -burn, 0, 0]]);
    let bank = 0; if (has(r, 'bank')) { bank = Math.min(20, Math.floor(R.ember / 40)); if (bank) L.push(['Banking', [0, 0, bank, 0, 0]]); }
    let dl = 0; for (const d of S.deals) { if (d.a === r) dl += (d.eg || 0) * -1 + (d.er || 0); if (d.b === r) dl += (d.eg || 0) - (d.er || 0); } if (dl) L.push(['Deals', [0, 0, dl, 0, 0]]);
    for (let k = 0; k < 5; k++) y[k] += rt[k]; y[EM] += bank + dl - up - burn; R.inc = y; R.incWhy = L; R.glow = glow; return y;
  }

  /* ---------- growing: a new family chooses a tile ---------- */
  // tiles a city can settle a family on: its own unworked land, or free land beside its border within three
  function growTiles(c) {
    const out = [], M = S.map;
    for (const t of within(c.t, 3)) {
      if (t === c.t || S.ward[t] || S.won[t] || S.imp[t] || M.nat[t] || deepMurk(t) || S.vil[t] >= 0 || S.hol[t] >= 0) continue; const o = S.own[t]; if (o !== c.i) { if (o >= 0) continue; let near = false; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && S.own[j] === c.i) near = true; } if (!near) continue; }
      if (workOpts(t, c.r).length) out.push(t);
    }
    return out;
  }
  function claim(c, t) {
    if (S.own[t] === c.i) return; S.own[t] = c.i;
    // mountains, wonders and water that are now mostly inside the border come with it
    for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j < 0 || S.own[j] >= 0 || hexDist(j, c.t) > 3 || deepMurk(j)) continue; if (!(S.map.rel[j] === R_MOUNT || S.map.nat[j])) continue; let k = 0; for (let e = 0; e < 6; e++) { const q = NB[j * 6 + e]; if (q >= 0 && S.own[q] === c.i) k++; } if (k >= 3) S.own[j] = c.i; }
    S.realms[c.r].res = null;
  }
  function settleFamily(ci, t, i) {
    const c = S.cities[ci]; if (c.grow < 1 || !growTiles(c).includes(t) || !workOpts(t, c.r).includes(i)) return false;
    claim(c, t); c.grow--; c.pop++; setWork(c, t, i); ev('grow', { c: ci, t, i }); checkDeeds(c.r); look(c.r); return true;
  }
  function setWork(c, t, i) {
    const M = S.map, id = IMPS[i].id; if (M.cov[t] && !KEEPS[id] && !(id === 'farm' && M.cov[t] === C_MARSH)) { if (M.cov[t] === C_WOODS || M.cov[t] === C_RAIN) S.realms[c.r].cut++; M.cov[t] = 0; ev('cover', { t }); }
    S.imp[t] = i; S.dark[t] = 0; S.realms[c.r].res = null;
  }
  // a family can change what it does; the land rests for two turns
  function changeWork(ci, t, i) { const c = S.cities[ci]; if (S.own[t] !== ci || !S.imp[t] || S.imp[t] === i || !workOpts(t, c.r).includes(i)) return false; setWork(c, t, i); S.dark[t] = 2; ev('work', { t, i }); return true; }
  const kindleCost = r => Math.round((22 + S.realms[r].kindled * 9) * SPD().k * (1 + S.age * .4));
  function kindleTiles(c) { return growLand(c); }
  function growLand(c) { const out = []; for (const t of within(c.t, 3)) { if (S.own[t] >= 0 || deepMurk(t) || S.vil[t] >= 0) continue; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && S.own[j] === c.i) { out.push(t); break; } } } return out; }
  function kindle(ci, t) { const c = S.cities[ci], R = S.realms[c.r], k = kindleCost(c.r); if (R.ember < k || !growLand(c).includes(t)) return false; R.ember -= k; R.kindled++; claim(c, t); ev('claim', { c: ci, t }); look(c.r); return true; }

  /* ---------- founding ---------- */
  function canFound(t, r) {
    const M = S.map; if (t < 0 || isWater(M.terr[t]) || M.rel[t] === R_MOUNT || M.nat[t] || S.own[t] >= 0 || S.vil[t] >= 0 || S.hol[t] >= 0 || deepMurk(t) || M.terr[t] === T_ICE) return false;
    for (const c of S.cities) if (hexDist(c.t, t) < 4) return false; return true;
  }
  function found(uid) {
    const u = S.units[uid]; if (!u || u.k !== 'settler' || !canFound(u.t, u.r)) return -1; const t = u.t, r = u.r; removeUnit(u); return makeCity(r, t);
  }
  const CITYHP = 150;
  function makeCity(r, t, o = {}) {
    const R = S.realms[r], names = CITYN[FACS[R.fac].id], used = S.cities.map(c => c.n), first = !S.cities.some(c => c.orig === r);
    const c = { i: S.cities.length, r, orig: r, cap: first, n: o.n || names.find(q => !used.includes(q)) || 'New ' + names[S.cities.length % names.length], t, pop: 0, grow: 1 + (first ? 0 : md(r, 'newpop')), food: 0, over: 0, q: [], prog: {}, b: {}, hp: 100, wall: 0, born: S.turn, took: 0, shot: 0, focus: null, made: {} }; c.hp = CITYHP;
    S.cities.push(c); if (first) R.cap = c.i; const M = S.map; if (M.cov[t]) { M.cov[t] = 0; ev('cover', { t }); } S.ward[t] = W_HEARTH; S.imp[t] = 0; S.own[t] = c.i; if (M.ruin[t] === 1) M.ruin[t] = 0;
    for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && S.own[j] < 0 && !deepMurk(j) && S.vil[j] < 0) S.own[j] = c.i; }
    R.res = null; let coast = false; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && M.terr[j] === T_COAST) coast = true; } c.coast = coast;
    if (coast) deed(r, 'coast'); if (M.riv[t]) deed(r, 'river'); planRoad(c); calcMods(r); ev('found', { c: c.i, r }); look(r); checkDeeds(r); return c.i;
  }
  // a road grows a tile a turn from a new city to its nearest sister
  function planRoad(c, to) {
    let b = to, bd = 13; if (!b) for (const q of S.cities) if (q !== c && q.r === c.r) { const d = hexDist(q.t, c.t); if (d < bd) { bd = d; b = q; } } if (!b) return;
    const p = landPath(c.t, b.t, 400); if (p && p.length < 26) S.roads.push({ p, i: 0 });
  }

  /* ---------- building ----------
     Items are short strings: u:torch, w:3:812 (ward 3 on tile 812), t:3 (next building of ward 3), b:oven, x:choir:812 (wonder), l:1 (stage of the Lens) */
  const wardCost = r => { let n = 0; for (const c of S.cities) if (c.r === r) n += wardsOf(c); return (38 + n * 7) * (1 + S.age * .25); };
  function itemCost(c, it) {
    const [k, a] = it.split(':'), r = c.r, sp = SPD().k; let v = 0;
    if (k === 'u') { v = a === 'settler' ? (48 + 13 * Math.max(0, S.realms[r].settlers - 1)) * pct(md(r, 'settle')) : UNITS[a].c * pct(md(r, 'unitC')) * (needRes(r, a) ? 1.5 : 1) * (wardTile(c, WARDI.bastion) >= 0 && UNITS[a].cl !== 'ship' ? .85 : 1); if (UNITS[a].cl === 'ship') { const h = wardTile(c, WARDI.harbour); if (h >= 0) v *= S.tier[h] > 1 ? .7 : .85; } }
    else if (k === 'w') v = wardCost(r) * pct(md(r, 'wardC')) * (WARDS[a].id === 'harbour' ? pct(md(r, 'harbC')) : 1);
    else if (k === 't') { const t = wardTile(c, +a), B = t >= 0 ? WARDS[a].b[S.tier[t]] : null; v = (B ? B.c : 999) * pct(md(r, 'bldC')); }
    else if (k === 'b') v = BLDI[a].c * pct(md(r, 'bldC')); else if (k === 'x') v = WONS[WONI[a]].c * pct(md(r, 'wonC')); else if (k === 'l') v = LENS_C * pct(md(r, 'wonC') + md(r, 'lensC'));
    return Math.max(8, Math.round(v * sp));
  }
  // soldiers whose metal or horses you lack cost half as much again
  const needRes = (r, k) => { const q = UNITS[k].res; return q && !((resOf(r)[q] || 0) > 0) ? q : null; };
  function unitOpts(r) { const F = S.realms[r].fac, D = S.realms[r].disc, out = []; for (const k in UNITS) { const U = UNITS[k]; if (U.cl === 'beast' || (U.own !== undefined && U.own !== F) || (U.need && !D[U.need])) continue; if (Object.values(UNITS).some(q => q.rep === k && q.own === F)) continue; if (U.up) { let up = U.up, sk = false; while (up) { const q = own(up, F); if (!UNITS[q].need || D[UNITS[q].need]) sk = true; up = UNITS[up].up; } if (sk) continue; } out.push(k); } return out; }
  const own = (k, f) => { for (const q in UNITS) if (UNITS[q].rep === k && UNITS[q].own === f) return q; return k; };
  function wardSpots(c, w) {
    const W = WARDS[w], M = S.map, out = []; if (wardTile(c, w) >= 0) return out;
    for (const t of within(c.t, 3)) { if (S.own[t] !== c.i || t === c.t || S.ward[t] || S.won[t] || M.nat[t] || M.rel[t] === R_MOUNT || S.dark[t]) continue; const wt = isWater(M.terr[t]); if (W.id === 'harbour' ? !wt || M.terr[t] === T_OCEAN || M.res[t] : wt) continue; if (M.terr[t] === T_ICE) continue;
      let by = false; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && S.own[j] === c.i && isTown(j)) by = true; } if (!by) continue;
      if (W.id === 'garden') { let ok = !!M.fresh[t]; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0 && isWater(M.terr[j])) ok = true; } if (!ok) continue; }
      out.push(t); }
    return out;
  }
  function wonderSpots(c, wi) {
    const W = WONS[wi], M = S.map, out = []; if (S.wonders[W.id] !== undefined) return out;
    for (const t of within(c.t, 3)) { if (S.own[t] !== c.i || t === c.t || S.ward[t] || S.won[t] || M.nat[t] || M.rel[t] === R_MOUNT || isWater(M.terr[t]) || S.dark[t]) continue; const nb = []; for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0) nb.push(j); }
      const flat = M.rel[t] === R_FLAT; let ok = W.on === 'any' || (W.on === 'hill' && !flat) || (W.on === 'open' && flat && (M.terr[t] === T_MEADOW || M.terr[t] === T_STEPPE) && !M.cov[t]) || (W.on === 'river' && flat && M.riv[t]) || (W.on === 'flat' && flat) || (W.on === 'woods' && (M.cov[t] === C_WOODS || M.cov[t] === C_RAIN || nb.some(j => M.cov[j] === C_WOODS || M.cov[j] === C_RAIN))) || (W.on === 'shore' && nb.some(j => M.terr[j] === T_COAST)) || (W.on === 'high' && (!flat || nb.some(j => M.rel[j] === R_MOUNT)));
      if (ok && W.id === 'gardens') ok = !!M.fresh[t] || M.terr[t] === T_DUNE; if (ok && W.beside) ok = nb.some(j => S.own[j] === c.i && W.beside.some(b => b === 'hearth' ? S.ward[j] === W_HEARTH : S.ward[j] === WARDI[b])); if (ok) out.push(t); }
    return out;
  }
  /* everything a city could start now. Each: { it, kind, cost } */
  function buildOpts(c) {
    const r = c.r, D = S.realms[r].disc, out = [], put = (it, kind) => out.push({ it, kind, cost: itemCost(c, it) });
    if (wardsOf(c) < slotsOf(c)) for (let w = 1; w < WARDS.length; w++) if (D[WARDS[w].need] && !c.q.some(q => q.startsWith('w:' + w + ':')) && wardSpots(c, w).length) put('w:' + w + ':-1', 'ward');
    for (let w = 1; w < WARDS.length; w++) { const t = wardTile(c, w); if (t >= 0 && S.tier[t] < 3 && D[WARDS[w].b[S.tier[t]].need]) put('t:' + w, 'bld'); }
    for (const b of BLDS) if (!c.b[b.id] && D[b.need] && (!b.pre || c.b[b.pre]) && !(b.id === 'wall1' && (c.b.wall2 || c.b.wall3))) put('b:' + b.id, 'bld');
    for (const w of WONS) if (D[w.need] && S.wonders[w.id] === undefined && wonderSpots(c, w.i).length) put('x:' + w.id + ':-1', 'won');
    if (D.lens && !(S.realms[r].lens >= 3)) put('l:' + ((S.realms[r].lens || 0) + 1), 'won');
    for (const k of unitOpts(r)) { if (UNITS[k].cl === 'ship' && !(c.coast || wardTile(c, WARDI.harbour) >= 0)) continue; put('u:' + k, k === 'settler' ? 'set' : 'unit'); }
    return out;
  }
  function itemOk(c, it) {
    const [k, a, t] = it.split(':'), r = c.r, D = S.realms[r].disc;
    if (k === 'u') return unitOpts(r).includes(a); if (k === 'w') return !!D[WARDS[a].need] && wardsOf(c) < slotsOf(c) && wardSpots(c, +a).includes(+t); if (k === 't') { const q = wardTile(c, +a); return q >= 0 && S.tier[q] < 3 && !!D[WARDS[a].b[S.tier[q]].need]; }
    if (k === 'b') return !c.b[a] && !!D[BLDI[a].need]; if (k === 'x') return S.wonders[a] === undefined && wonderSpots(c, WONI[a]).includes(+t); if (k === 'l') return !!D.lens && (S.realms[r].lens || 0) === +a - 1; return false;
  }
  function itemName(it) { const [k, a] = it.split(':'); return k === 'u' ? UNITS[a].n : k === 'w' ? WARDS[a].n : k === 'b' ? BLDI[a].n : k === 'x' ? WONS[WONI[a]].n : k === 'l' ? 'Great Lens, stage ' + a : ''; }
  const tierName = (c, w) => { const t = wardTile(c, +w); return t >= 0 && S.tier[t] < 3 ? WARDS[w].b[S.tier[t]].n : ''; };
  function enqueue(ci, it, front) { const c = S.cities[ci]; if (!itemOk(c, it)) return false; if (front) c.q.unshift(it); else c.q.push(it); return true; }
  const buyCost = (c, it) => { const left = Math.max(0, itemCost(c, it) - (c.prog[it] || 0)); return Math.ceil(left * 2.1 + 8 * SPD().k); };
  function buy(ci, it) { const c = S.cities[ci], R = S.realms[c.r], k = it[0]; if (k === 'x' || k === 'l' || !itemOk(c, it) || c.bought === S.turn) return false; const v = buyCost(c, it); if (R.ember < v) return false; if (k === 'u' && !unitRoom(c, it.split(':')[1])) return false; R.ember -= v; delete c.prog[it]; c.bought = S.turn; complete(c, it); const i = c.q.indexOf(it); if (i >= 0) c.q.splice(i, 1); return true; }
  const unitRoom = (c, k) => { const helper = isHelper(k); if (UNITS[k].cl === 'ship') return shipSpot(c) >= 0; return !(helper ? S.uh : S.ua)[c.t] || freeNear(c.t, c.r, helper) >= 0; };
  function shipSpot(c) { const h = wardTile(c, WARDI.harbour), L = h >= 0 ? [h, ...within(h, 1)] : []; for (const t of [...L, ...within(c.t, 1)]) if (isWater(S.map.terr[t]) && S.map.terr[t] !== T_LAKE && !S.ua[t]) return t; return -1; }
  function complete(c, it) {
    const [k, a, tt] = it.split(':'), r = c.r, R = S.realms[r], t = +tt;
    if (k === 'u') { const U = UNITS[a]; let at = U.cl === 'ship' ? shipSpot(c) : c.t; if (U.cl !== 'ship' && (isHelper(a) ? S.uh : S.ua)[c.t]) at = freeNear(c.t, r, isHelper(a)); if (at < 0) return false; const u = spawn(r, a, at); const b = wardTile(c, WARDI.bastion); if (b >= 0 && U.cl !== 'civil') u.xp += 4 + S.tier[b] * 4; if (a === 'settler') R.settlers++; ev('made', { c: c.i, u: u.id }); news(r, `${c.n} trained ${U.n}`, { t: at, ic: 'sword' }); }
    else if (k === 'w') { S.imp[t] = 0; if (S.map.cov[t]) { S.map.cov[t] = 0; ev('cover', { t }); } S.ward[t] = +a; S.tier[t] = 0; R.res = null; ev('ward', { c: c.i, t, w: +a }); news(r, `${c.n} built its ${WARDS[a].n}`, { t, ic: WARDS[a].id }); const p = plazasOf(c); if (p.length > (c.pl || 0)) { ev('plaza', { c: c.i, p }); } c.pl = p.length; }
    else if (k === 't') { const q = wardTile(c, +a); S.tier[q]++; ev('tier', { c: c.i, t: q }); news(r, `${c.n} finished its ${WARDS[a].b[S.tier[q] - 1].n}`, { t: q, ic: WARDS[a].id }); }
    else if (k === 'b') { c.b[a] = 1; if (BLDI[a].wall) { c.wall = BLDI[a].wall; } ev('bld', { c: c.i, b: a }); news(r, `${c.n} built its ${BLDI[a].n}`, { t: c.t, ic: 'craft' }); }
    else if (k === 'x') { const W = WONS[WONI[a]]; S.imp[t] = 0; if (S.map.cov[t] && W.on !== 'woods') { S.map.cov[t] = 0; ev('cover', { t }); } S.map.cov[t] = 0; S.won[t] = W.i + 1; S.ward[t] = W_WONDER; S.wonders[W.id] = c.i; if (W.city) Object.assign(c, W.city); R.res = null; calcMods(r); if (W.gives) { if (W.gives.ins) R.ins[W.gives.ins] += W.gives.n; if (W.gives.insAll) for (const q of CONK) R.ins[q]++; if (W.gives.trad) drawTrad(r); }
      ev('wonder', { c: c.i, t, w: W.i, r }); for (const q of S.realms) if (q.human) news(q.i, q.i === r ? `${c.n} finished ${W.n}!` : `${W.n} was built in ${q.met[r] ? c.n : 'a far land'}`, { t: q.i === r ? t : -1, ic: 'wonder', big: 1 }); deed(r, 'wonder'); c.pl = plazasOf(c).length;
      // everyone else who was building it gets their work back as Ember
      for (const o of S.cities) for (const q of Object.keys(o.prog)) if (q.startsWith('x:' + a + ':')) { S.realms[o.r].ember += Math.round(o.prog[q] * .6); delete o.prog[q]; o.q = o.q.filter(z => !z.startsWith('x:' + a + ':')); if (S.realms[o.r].human) news(o.r, `${o.n} had to stop building ${W.n}. The work was sold for Ember.`, { t: o.t, ic: 'wonder' }); } }
    else if (k === 'l') { R.lens = +a; ev('lens', { c: c.i, r, n: +a }); for (const q of S.realms) if (q.human) news(q.i, q.i === r ? `Stage ${a} of the Great Lens stands in ${c.n}` : `${FACS[R.fac].n} finished stage ${a} of the Great Lens!`, { t: c.t, ic: 'star', big: 1 }); if (+a === 3) { S.lens = { r, c: c.i, left: LENS_HOLD }; } }
    c.made[k] = (c.made[k] || 0) + 1; checkDeeds(r); return true;
  }

  /* ---------- research ---------- */
  const discCost = (r, id) => { const D = DISC[id], R = S.realms[r]; let v = D.c * SPD().k * (D.age > S.age ? 1.5 : Math.pow(.78, S.age - D.age)); if (R.used[id]) v *= Math.max(.2, .5 - md(r, 'insight') / 100); return Math.max(5, Math.round(v)); };
  const discOpen = (r, id) => { const R = S.realms[r], D = DISC[id]; return !R.disc[id] && D.age <= S.age + 1 && D.req.every(q => R.disc[q]); };
  const discList = r => DISK.filter(id => discOpen(r, id));
  function research(r, id) { if (!discOpen(r, id)) return false; const R = S.realms[r]; R.cur = id; if (R.bank > 0) { R.prog[id] = (R.prog[id] || 0) + R.bank; R.bank = 0; studied(r); } return true; }
  function useInsight(r, id) { const R = S.realms[r], k = DISC[id].k; if (R.disc[id] || R.used[id] || !(R.ins[k] > 0)) return false; R.ins[k]--; R.used[id] = 1; ev('insight', { r, id }); if (R.cur === id) studied(r); return true; }
  function studied(r) {
    const R = S.realms[r], id = R.cur; if (!id) return; const need = discCost(r, id); if ((R.prog[id] || 0) < need) return;
    R.bank = Math.min(R.prog[id] - need, need); delete R.prog[id]; R.disc[id] = 1; R.cur = null; R.nD = Object.keys(R.disc).length; R.res = null; calcMods(r); ev('disc', { r, id }); news(r, `Discovered ${DISC[id].n}`, { ic: 'lore', disc: id });
  }
  /* which look a realm's buildings have: how much it knows */
  const eraOf = r => { const n = Object.keys(S.realms[r].disc).length - 1; return n >= 30 ? 3 : n >= 19 ? 2 : n >= 9 ? 1 : 0; };

  /* ---------- song and traditions ---------- */
  const tradNeed = r => { const n = S.realms[r].nT; return Math.round((20 + 12 * n + 8 * n * n) * SPD().k); };
  function drawTrad(r) {
    const R = S.realms[r], n = 3 + md(r, 'draw'), pool = TRADS.filter(t => (R.trads[t.id] || 0) < 2 && !(t.id === 'choice' && R.trads.choice)), pick = [];
    while (pick.length < n && pool.length) { const w = pool.map(t => (R.trads[t.id] ? .5 : 1) * (pick.some(p => TRADS[TRADI[p]].s === t.s) ? .35 : 1)); let q = rnd() * sum(w), i = 0; while (i < w.length - 1 && (q -= w[i]) > 0) i++; pick.push(pool[i].id); pool.splice(i, 1); }
    R.pendT.push(pick); ev('trad', { r });
  }
  function takeTrad(r, id) { const R = S.realms[r], p = R.pendT[0]; if (!p || !p.includes(id)) return false; R.pendT.shift(); R.trads[id] = (R.trads[id] || 0) + 1; R.nT++; calcMods(r); for (const c of citiesOf(r)) c.last = null; ev('tradTaken', { r, id }); return true; }
  const reformCost = r => has(r, 'charter') ? 0 : Math.round((60 + 60 * S.age) * SPD().k);
  const creedsOpen = r => Object.values(CREEDS).filter(c => c.age <= S.age && c.id !== 'kin');
  function setCreed(r, id, free) { const R = S.realms[r], C = CREEDS[id]; if (!C || C.age > S.age || R.creed === id) return false; if (!free) { const k = reformCost(r); if (R.ember < k) return false; R.ember -= k; } R.creed = id; calcMods(r); ev('creed', { r, id }); return true; }

  /* ---------- deeds ---------- */
  function deed(r, id) { const R = S.realms[r]; if (r === MURK || !R || R.deeds[id]) return; const D = DEEDS.find(q => q.id === id); R.deeds[id] = S.turn; R.ins[D.k]++; ev('deed', { r, id }); news(r, `Deed: ${D.n}. An Insight in ${CONS[D.k].n}`, { ic: 'lore', deed: id }); }
  function checkDeeds(r) {
    const R = S.realms[r]; if (!R) return; const cs = citiesOf(r); let farms = 0, mines = 0, grove = 0, pl = 0; const f2 = [IMPI.farm, IMPI.terrace], m2 = [IMPI.mine, IMPI.quarry, IMPI.deep];
    for (const c of cs) { for (const t of within(c.t, 3)) if (S.own[t] === c.i) { const i = S.imp[t]; if (f2.includes(i)) farms++; if (m2.includes(i)) mines++; if (i === IMPI.grove) grove++; } const p = plazasOf(c).length; c.pl = p; pl += p; if (c.pop >= 8) deed(r, 'big'); if (wardsOf(c) >= 3) deed(r, 'ward3'); }
    R.plz = pl; if (farms >= 4) deed(r, 'farms'); if (mines >= 3) deed(r, 'mines'); if (grove >= 3) deed(r, 'grove'); if (pl >= 1) deed(r, 'plaza'); if (pl >= 4) deed(r, 'plaza4'); if (cs.length >= 5) deed(r, 'cities'); if (luxOf(r) >= 3) deed(r, 'lux'); if (R.routes.length >= 3) deed(r, 'routes'); if (R.wins >= 5) deed(r, 'wins'); if (R.ruins >= 3) deed(r, 'ruins'); const nw = Object.keys(R.natw).length; if (nw >= 1) deed(r, 'natw'); if (nw >= 3) deed(r, 'natw3'); if (R.seenN >= Math.min(350, MN * .3)) deed(r, 'seen');
  }

  /* ---------- trade routes: chosen on their own, best first; a realm can ask for a partner ---------- */
  function setRoutes(r) {
    const R = S.realms[r], cs = citiesOf(r), n = has(r, 'barter') ? md(r, 'routes') : 0; if (!cs.length || !n) { R.routes = []; return; }
    const opts = []; for (const q of S.realms) if (q.i !== r && q.alive && R.met[q.i] && S.rel[r][q.i].st !== 'war') for (const c of citiesOf(q.i)) { let b = null, bd = 99; for (const a of cs) { const d = hexDist(a.t, c.t); if (d < bd) { bd = d; b = a; } } if (b && bd < 30 && (S.realms[r].seen[c.t])) opts.push({ from: b.i, to: c.i, dom: false, v: 10 + (R.want === q.i ? 50 : 0) + Math.min(3, bd / 9) + (S.rel[r][q.i].pact ? 2 : 0) - opts.filter(o => S.cities[o.to].r === q.i).length }); }
    for (const c of cs) if (!c.cap || cs.length > 1) { const a = cs.find(q => q !== c); if (a) opts.push({ from: a.i, to: c.i, dom: true, v: 6 - c.pop * .3 }); }
    opts.sort((a, b) => b.v - a.v); const old = R.routes; R.routes = opts.slice(0, n).map(o => ({ from: o.from, to: o.to, dom: o.dom }));
    for (const q of R.routes) if (!q.dom && !old.some(o => o.to === q.to && o.from === q.from)) { const k = q.from + '_' + q.to; if (!S.roadK[k]) { S.roadK[k] = 1; planRoad(S.cities[q.from], S.cities[q.to]); } }
  }

  /* ---------- the start of a realm's turn: cities work, families grow, things get finished ---------- */
  function startTurn(r) {
    const R = S.realms[r]; if (!R.alive) return; calcMods(r); setRoutes(r); const y = realmCalc(r), k = SPD().k;
    for (const c of citiesOf(r)) {
      const q = c.last, need0 = growNeed(c); c.food += q.y[FO] * MOODS[q.mood].g; if (c.took > 0) c.took--;
      // no room left on the land: the food feeds a slower town instead
      if (c.grow > 1 && !growTiles(c).length) c.food = Math.min(c.food, need0 - 1);
      let need = growNeed(c); while (c.food >= need && c.grow < 3) { c.food -= need; if (c.b.granary) c.food += need * .5; c.grow++; ev('ready', { c: c.i }); news(r, `A new family is ready in ${c.n}`, { t: c.t, ic: 'food', c: c.i }); need = growNeed(c); if (c.b.granary) break; }
      if (c.grow > 0 && !growTiles(c).length && c.pop + c.grow > c.pop) { if (c.grow >= 1 && !growTiles(c).length) { c.grow--; c.pop++; } }
      build(c, q.y[CR]); const mx = maxHp(c); if (c.hp < mx && !c.hit) c.hp = Math.min(mx, c.hp + 14); c.hit = 0; c.shot = 0;
      for (const t of within(c.t, 3)) if (S.own[t] === c.i && S.dark[t] && !S.night) { S.dark[t]--; if (!S.dark[t]) { R.res = null; ev('relit', { t }); } }
    }
    R.ember += y[EM]; R.broke = 0; if (R.ember < 0) { R.ember = 0; R.broke = 1; if (S.night) dimEdge(r); else { const L = unitsOf(r).filter(u => UNITS[u.k].cl !== 'civil'); if (y[EM] < -4 && L.length > 4 && rnd() < .4) { const u = L[L.length - 1]; news(r, `${UNITS[u.k].n} went home: there was no Ember to pay them`, { t: u.t, ic: 'ember' }); removeUnit(u); } } }
    if (R.cur) { R.prog[R.cur] = (R.prog[R.cur] || 0) + y[LO]; studied(r); } else R.bank = Math.min(R.bank + y[LO], 60 * k * (1 + S.age * 3));
    R.song += y[SO]; let need = tradNeed(r); while (R.song >= need) { R.song -= need; drawTrad(r); R.nT++; need = tradNeed(r); R.nT--; if (R.pendT.length > 2) break; }
    let wn = 0; for (const id in S.wonders) if (S.cities[S.wonders[id]].r === r) wn++; R.wn = wn;
    R.fame += (y[SO] * .5 + wn * 2 + Object.keys(R.natw).length * .4 + (R.plz || 0) * .3 + (R.glow || 0) * .8) * pct(md(r, 'fame'));
    if (R.weary > 0 && !S.realms.some(q => q.alive && q.i !== r && S.rel[r][q.i].st === 'war')) R.weary = Math.max(0, R.weary - 2);
    for (const u of unitsOf(r)) readyUnit(u); look(r); checkDeeds(r);
  }
  function build(c, craft) {
    const r = c.r; c.q = c.q.filter(it => itemOk(c, it)); if (!c.q.length) { c.over = Math.min(c.over + craft * .6, 40 * SPD().k * (1 + S.age)); return; }
    let pot = craft + c.over; c.over = 0; for (let g = 0; g < 3 && c.q.length && pot > 0; g++) { const it = c.q[0], need = itemCost(c, it), have = c.prog[it] || 0; if (have + pot < need) { c.prog[it] = have + pot; pot = 0; break; } const left = have + pot - need; if (!complete(c, it)) { c.prog[it] = need; pot = 0; break; } delete c.prog[it]; c.q.shift(); c.q = c.q.filter(q => itemOk(c, q)); pot = Math.min(left, craft); }
    c.over = pot;
  }
  const turnsFor = (c, it) => { const y = c.last || (c.last = cityCalc(c)), left = itemCost(c, it) - (c.prog[it] || 0) - c.over; return left <= 0 ? 1 : Math.max(1, Math.ceil(left / Math.max(.5, y.y[CR]))); };
  const growTurns = c => { const q = c.last || (c.last = cityCalc(c)), g = q.y[FO] * MOODS[q.mood].g; return g <= 0 ? 99 : Math.max(1, Math.ceil((growNeed(c) - c.food) / g)); };

  /* ---------- how bright a realm is: the score everyone can see ---------- */
  function legacy(r) {
    const R = S.realms[r]; if (!R) return 0; let s = 0; for (const c of citiesOf(r)) { s += 5 + c.pop * 2 + wardsOf(c) * 3 + (c.pl || 0) * 2 + (c.cap ? 10 : 0); if (c.orig !== r && c.orig !== undefined) s += c.cap ? 60 : 8; }
    s += (Object.keys(R.disc).length - 1) * 4 + R.nT * 4 + (R.wn || 0) * 15 + R.fame * .05 + Object.keys(R.natw).length * 2 + (R.nights || 0) * 6; return Math.round(s);
  }
