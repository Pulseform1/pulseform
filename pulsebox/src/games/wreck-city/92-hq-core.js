  /* ================= SURVIVOR HEADQUARTERS: the core (save, economy, missions, trophies, survivors, city hooks) =================
     Owns S.hq. Everyone else reads it through hqS() and writes only through the functions here (the activities' bests in
     S.hq.act are LIFE's, saved with hqActSave). Every spend checks first and then takes the cash and the materials together
     (hqPay); a short lock per action (hqTx) turns double taps into one purchase; tiers go up once; claims pay once.
     In the city (hooks in 70-play.js, 72-meta.js, 77-actors.js, 87-meta-ui.js): material caches to pick up, a survivor
     waving to be rescued, the survivors' run bonuses and the radar marks. Input and drawing while the headquarters is
     open are routed in 90-end.js. */
  const HQ = { on: false, mode: 'walk', floor: 0, dirty: true, room: null, busy: false };
  const HQ_V = 1;   // save version of S.hq (hqMigrate brings older ones up)
  // future versions: HQ_MIG[n] = h => { ... } turns a version n-1 save into version n (never drops progress)
  const HQ_MIG = {};
  const HQK = { ls: {}, lock: false, cd: {}, dirty: false, objs: [], ptr: new Set(), warned: false };
  const HQ_FLVL = [1, 2, 4, 8, 12];   // level needed to buy or craft furniture of each rarity
  const HQ_SURF = { wall: HQ_WALLS, floor: HQ_FLOORS, door: HQ_DOORS, win: HQ_WINDOWS, ext: HQ_EXT };
  const hqO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const hqNum = (v, a, b, d = a) => { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };

  /* ---------- the save ---------- */
  function hqNew() {
    return { v: HQ_V, tier: 1, own: {}, placed: [], surf: {}, door: null, win: null, ext: null, sown: {}, light: { mode: 'cycle', tint: 'warm', neon: true }, mats: {},
      surv: {}, mis: {}, got: {}, prog: {}, troph: {}, cars: [], sea: {}, seen: {}, gar: { sel: null }, uid: 1, act: { hoops: 0, arcade: {}, pool: 0, garden: [] },
      stat: { built: 0, spent: 0, crafted: 0 }, found: {}, meal: -1, start: 0 };
  }
  function hqMigrate(h) {
    let v = Math.floor(+h.v) || 1;
    while (v < HQ_V) { v++; if (HQ_MIG[v]) try { HQ_MIG[v](h); } catch (e) { console.error('[HQ] migration', v, e); } }
    h.v = Math.max(v, HQ_V);   // a save from a newer version keeps its number (and its data)
  }
  const hqSurfDef = id => { for (const k in HQ_SURF) { const d = HQ_SURF[k].find(q => q.id === id); if (d) return [k, d]; } return [null, null]; };
  const hqFootOf = p => { const f = HQ_FBY[p.id] || { w: 1, d: 1 }, odd = p.r % 2; return [odd ? f.d : f.w, odd ? f.w : f.d]; };
  // repairs every field (called from metaFix on every load): unknown ids dropped, numbers clamped, nothing owned lost
  function hqFix(s) {
    if (!hqO(s.hq)) s.hq = hqNew();
    const h = s.hq, d = hqNew();
    for (const k in d) if (h[k] === undefined || hqO(d[k]) !== hqO(h[k]) || Array.isArray(d[k]) !== Array.isArray(h[k])) h[k] = d[k];
    hqMigrate(h);
    h.tier = Math.round(hqNum(h.tier, 1, HQ_TIERS.length, 1));
    const own = {}; for (const k in h.own) if (HQ_FBY[k]) { const n = Math.floor(hqNum(h.own[k], 0, 999, 0)); if (n) own[k] = n; } h.own = own;
    const used = new Set(), cnt = {}; let mx = 0;
    h.placed = h.placed.filter(p => hqO(p) && HQ_FBY[p.id] && isFinite(p.x) && isFinite(p.z)).map(p => {
      let u = Math.floor(+p.u); if (!(u > 0) || used.has(u)) u = 0; else used.add(u);
      const q = { u, id: p.id, f: Math.round(hqNum(p.f, -1, 2, 0)), x: Math.round(hqNum(p.x, -300, 300) * 2) / 2, z: Math.round(hqNum(p.z, -300, 300) * 2) / 2, r: ((Math.round(+p.r) || 0) % 4 + 4) % 4, room: HQ_RBY[p.room] ? p.room : 'yard' };
      mx = Math.max(mx, u); cnt[q.id] = (cnt[q.id] || 0) + 1; return q;
    });
    h.uid = Math.max(Math.floor(hqNum(h.uid, 1, 1e9, 1)), mx + 1);
    for (const p of h.placed) if (!p.u) p.u = h.uid++;
    for (const k in cnt) if ((h.own[k] || 0) < cnt[k]) h.own[k] = cnt[k];   // a placed piece is always owned
    if (!h.start) {   // a new headquarters (or an old save meeting it for the first time): the starting furniture, set out
      h.start = 1; const start = typeof HQ_START !== 'undefined' ? HQ_START : [];
      for (const q of start) if (HQ_FBY[q.id]) { h.placed.push({ u: h.uid++, id: q.id, f: q.f || 0, x: q.x, z: q.z, r: q.r || 0, room: q.room || 'living' }); h.own[q.id] = (h.own[q.id] || 0) + 1; }
      for (const f of HQ_FURN) if (f.how === 'start' && !h.own[f.id]) h.own[f.id] = 1;
    }
    for (const k in h.surf) { const v = h.surf[k]; if (!HQ_RBY[k] || !hqO(v)) { delete h.surf[k]; continue; } for (const w of ['wall', 'floor']) if (v[w] !== undefined && hqSurfDef(v[w])[0] !== w) delete v[w]; for (const w in v) if (w !== 'wall' && w !== 'floor') delete v[w]; }
    for (const w of ['door', 'win', 'ext']) if (h[w] !== null && hqSurfDef(h[w])[0] !== w) h[w] = null;
    for (const k in h.sown) if (!hqSurfDef(k)[0]) delete h.sown[k];
    const L = h.light; if (!HQ_LIGHTS.modes.some(m => m.id === L.mode)) L.mode = 'cycle'; if (!HQ_LIGHTS.tints.some(m => m.id === L.tint)) L.tint = 'warm'; L.neon = L.neon !== false;
    for (const k in L) if (!['mode', 'tint', 'neon'].includes(k)) delete L[k];
    const mats = {}; for (const m of HQ_MATS) mats[m.id] = Math.floor(hqNum(h.mats[m.id], 0, 99999, 0)); h.mats = mats;
    for (const k in h.surv) { const v = h.surv[k]; if (!HQ_SBY[k] || !hqO(v)) { delete h.surv[k]; continue; } if (v.room !== null && !HQ_RBY[v.room]) v.room = 'living'; v.t = hqNum(v.t, 0, 9e15, Date.now()); }
    for (const k in h.mis) if (!HQ_MSBY[k] || !isFinite(h.mis[k])) delete h.mis[k];
    for (const k in h.got) if (!h.mis[k] || !isFinite(h.got[k])) delete h.got[k];
    for (const k in h.prog) { const v = +h.prog[k]; if (!isFinite(v) || v < 0) delete h.prog[k]; else h.prog[k] = v; }
    for (const k in h.troph) if (!ACBY[k]) delete h.troph[k];
    for (const k in h.sea) if (!HQ_FBY[k] || !isFinite(h.sea[k])) delete h.sea[k];
    for (const k in h.seen) if (!HQ_RBY[k]) delete h.seen[k]; else h.seen[k] = 1;
    const cars = Array.isArray(s.cars) ? s.cars : [];
    h.cars = [...new Set(h.cars)].filter(t => cars.includes(t)); hqCarsSync(h, s);
    if (!cars.includes(h.gar.sel)) h.gar.sel = null;
    const a = h.act; a.hoops = hqNum(a.hoops, 0, 1e9, 0); a.pool = hqNum(a.pool, 0, 1e9, 0); if (!hqO(a.arcade)) a.arcade = {}; for (const k in a.arcade) if (!isFinite(a.arcade[k])) delete a.arcade[k];
    if (!Array.isArray(a.garden)) a.garden = []; a.garden = a.garden.filter(hqO);
    for (const k of ['built', 'spent', 'crafted']) h.stat[k] = hqNum(h.stat[k], 0, 1e12, 0);
    h.meal = Math.floor(hqNum(h.meal, -1, 1e7, -1));
  }
  // the garage's display order: your cars, as many as the tier holds
  function hqCarsSync(h = hqS(), s = S) {
    if (!h || !s) return; const cap = (HQ_TIERS[h.tier - 1] || HQ_TIERS[0]).cars;
    h.cars = h.cars.filter(t => s.cars.includes(t)); for (const t of s.cars) if (h.cars.length < cap && !h.cars.includes(t)) h.cars.push(t);
    h.cars.length = Math.min(h.cars.length, cap);
  }
  function hqGarageCars() { hqCarsSync(); return hqS().cars.slice(); }
  // set the garage's order (a subset of your cars, capped to the tier)
  function hqCarOrder(list) { const h = hqS(); if (!Array.isArray(list)) return false; h.cars = [...new Set(list)].filter(t => S.cars.includes(t)); hqCarsSync(); hqSave(); hqEvent('cars', h.cars); return true; }
  function hqS() { if (!S) return null; if (!hqO(S.hq)) hqFix(S); return S.hq; }
  function hqSave() { try { persist(); } catch (e) {} }
  // LIFE writes S.hq.act itself (bests, the garden): this checks it and saves
  function hqActSave() { const h = hqS(); if (!h) return; const a = h.act; if (!hqO(a.arcade)) a.arcade = {}; if (!Array.isArray(a.garden)) a.garden = []; a.hoops = hqNum(a.hoops, 0, 1e9, 0); a.pool = hqNum(a.pool, 0, 1e9, 0); hqSave(); }
  function hqTier() { return (hqS() || { tier: 1 }).tier; }
  function hqTierDef(t = hqTier()) { return HQ_TIERS[t - 1] || null; }
  function hqRoomsOpen() { return hqRoomsAt(hqTier()); }

  /* ---------- events ---------- */
  function hqOn(name, fn) { (HQK.ls[name] || (HQK.ls[name] = [])).push(fn); }
  function hqEvent(name, data) { for (const fn of HQK.ls[name] || []) try { fn(data); } catch (e) { console.error('[HQ] ' + name, e); } }
  // a short message: the headquarters' own toast while it is open, the game's card otherwise
  function hqNote(title, sub, col, kind) {
    try { if (HQ.on && typeof hqToast === 'function') { hqToast(sub ? title + ': ' + sub : title, kind === 'mission' ? 'tick' : kind === 'rescue' ? 'heart' : 'star'); return; } } catch (e) {}
    asMenu(() => notify({ kind: kind === 'rescue' ? 'mission' : kind || 'info', title, sub: sub || '', col: col || '#ffc531' }));
  }
  const hqAch = () => { try { asMenu(() => achCheck()); } catch (e) {} };

  /* ---------- prices ---------- */
  // { cash, mats, lvl } for 'tier' (the next tier), 'buy' / 'craft' (furniture), 'surf' (a wall, floor, door, window or outside look)
  function hqCost(kind, id) {
    const h = hqS(), z = { cash: 0, mats: {}, lvl: 1 };
    if (kind === 'tier') { const d = HQ_TIERS[h.tier]; return d ? { cash: d.cash, mats: Object.assign({}, d.mats), lvl: d.lvl, to: d.t } : Object.assign(z, { max: true }); }
    if (kind === 'surf') { const d = hqSurfDef(id)[1]; if (!d) return Object.assign(z, { locked: true }); const owned = !d.p || !!h.sown[id]; return { cash: owned ? 0 : d.p, mats: {}, lvl: 1, tier: d.tier || 1, owned }; }
    const f = HQ_FBY[id]; if (!f) return Object.assign(z, { locked: true });
    const lvl = HQ_FLVL[f.r] || 1, rare = !!(f.m && f.m.rare);
    if (kind === 'buy') {
      if (!f.p || f.how || rare) return Object.assign(z, { locked: true, lvl });
      const dl = hqDeal(), off = dl && dl.id === id ? dl.off : 0; return { cash: Math.round(f.p * (1 - off)), mats: {}, lvl, deal: off };
    }
    if (kind === 'craft') {
      if (!f.p || f.how || !f.m) return Object.assign(z, { locked: true, lvl });
      let k = rare ? .5 : .4, mk = 1; if (f.c === 'tech' && hqHas('tech')) { k *= .75; mk = .75; }
      const mats = {}; for (const m in f.m) mats[m] = Math.max(1, Math.ceil(f.m[m] * mk));
      return { cash: Math.round(f.p * k / 10) * 10, mats, lvl };
    }
    return Object.assign(z, { locked: true });
  }
  // { ok, why }: why 'max' | 'locked' | 'lvl' | 'cash' | 'mats' (mat: the first one short)
  function hqCan(c) {
    if (!S || !c || c.max) return { ok: false, why: 'max' };
    if (c.locked || (c.tier || 1) > hqTier()) return { ok: false, why: 'locked' };
    if ((S.lvl || 1) < (c.lvl || 1)) return { ok: false, why: 'lvl' };
    if (!(S.cash >= (c.cash || 0))) return { ok: false, why: 'cash' };
    const h = hqS(); for (const m in c.mats || {}) if (!((h.mats[m] || 0) >= c.mats[m])) return { ok: false, why: 'mats', mat: m };
    return { ok: true, why: '' };
  }
  // takes the cash and the materials together, or nothing at all
  function hqPay(c) {
    if (!hqCan(c).ok) return false;
    const h = hqS(), cash = Math.max(0, Math.floor(c.cash || 0));
    S.cash -= cash; S.st.spent += cash; h.stat.spent += cash; for (const m in c.mats || {}) h.mats[m] -= Math.max(0, c.mats[m]);
    return true;
  }
  // one action at a time, and the same action not again for `ms` (a double tap buys once)
  function hqTx(key, ms, f) {
    const now = Date.now(); if (HQK.lock || (HQK.cd[key] || 0) > now) return false;
    HQK.lock = true; try { const r = f(); if (r) HQK.cd[key] = Date.now() + ms; return r; } catch (e) { console.error('[HQ] ' + key, e); return false; } finally { HQK.lock = false; }
  }

  /* ---------- upgrading, buying, placing, decorating ---------- */
  // pays and raises the tier by one. `to` (optional): the tier the caller expects, so a repeated tap cannot go two up
  function hqUpgrade(to) {
    return hqTx('tier', 1500, () => {
      const h = hqS(), from = h.tier; if (to !== undefined && to !== from + 1) return false;
      const c = hqCost('tier'); if (!hqPay(c)) return false;
      h.tier = c.to; h.stat.built++; hqCarsSync();
      const open = hqRoomsAt(h.tier), fresh = HQ_TIERS[h.tier - 1].rooms;   // survivors whose favourite room just opened move in
      for (const id in h.surv) { const sv = HQ_SBY[id], q = h.surv[id]; if (fresh.includes(sv.room) && (q.room === 'living' || !open.includes(q.room))) q.room = sv.room; }
      hqTrack('tier'); hqSave(); hqEvent('tier', h.tier); hqAch(); hqFitAll();
      return true;
    });
  }
  // +1 of a piece of furniture, bought ('cash') or crafted ('craft')
  function hqBuy(id, how = 'cash') {
    const cr = how === 'craft';
    return hqTx('buy:' + id, 350, () => {
      const h = hqS(), f = HQ_FBY[id]; if (!f || !hqPay(hqCost(cr ? 'craft' : 'buy', id))) return false;
      h.own[id] = (h.own[id] || 0) + 1; if (cr) h.stat.crafted++;
      const ev = cr ? 'craft' : 'buy'; hqTrack(ev); hqTrack(ev + '_' + f.c);
      hqSave(); hqEvent('buy', { id, how: cr ? 'craft' : 'cash' }); hqAch(); return true;
    });
  }
  function hqStored(id) { const h = hqS(); return h ? (h.own[id] || 0) - h.placed.filter(p => p.id === id).length : 0; }
  function hqRoomOf(p) {
    if (typeof hqRoomAt === 'function') { const [w, d] = hqFootOf(p); try { const r = hqRoomAt(p.x + w / 2, p.z + d / 2, p.f); if (r) return r; } catch (e) {} }
    return HQ_RBY[p.room] ? p.room : 'yard';
  }
  const hqOk = p => { if (typeof hqValid !== 'function') return true; try { const v = hqValid(p); return !v || v.ok !== false; } catch (e) { return false; } };
  // place a stored piece: { id, f, x, z, r, room? } -> the placed object (with u), or null
  function hqPlace(o) {
    const h = hqS(), f = o && HQ_FBY[o.id]; if (!f || hqStored(o.id) < 1 || !isFinite(o.x) || !isFinite(o.z)) return null;
    const p = { u: h.uid, id: o.id, f: Math.round(hqNum(o.f, -1, 2, 0)), x: +o.x, z: +o.z, r: ((Math.round(+o.r) || 0) % 4 + 4) % 4, room: o.room };
    p.room = hqRoomOf(p); if (!hqOk(p)) return null;
    h.uid++; h.placed.push(p);
    const evs = new Set(['place', 'arrange', 'place_' + f.c, 'room_' + p.room]);
    if (f.fn === 'plant' || f.id === 'flower_arch') evs.add('place_plant');
    if (f.fn === 'plant' && HQ_RBY[p.room] && HQ_RBY[p.room].out) evs.add('plant_out');
    for (const e of evs) hqTrack(e);
    hqSave(); hqEvent('place', p); return p;
  }
  function hqMove(u, x, z, r, f) {
    const h = hqS(), p = h.placed.find(q => q.u === u); if (!p || !isFinite(x) || !isFinite(z)) return false;
    const q = Object.assign({}, p, { x: +x, z: +z, r: r === undefined ? p.r : ((Math.round(+r) || 0) % 4 + 4) % 4, f: f === undefined ? p.f : Math.round(hqNum(f, -1, 2, 0)) });
    q.room = hqRoomOf(q); if (!hqOk(q)) return false;
    Object.assign(p, q); hqTrack('arrange'); hqSave(); hqEvent('move', p); return true;
  }
  function hqStore(u) {
    const h = hqS(), i = h.placed.findIndex(q => q.u === u); if (i < 0) return false;
    const p = h.placed.splice(i, 1)[0]; hqSave(); hqEvent('store', p); return true;
  }
  // a pieces that no longer fits (after a layout change) gets a free spot in the same room, or goes to storage: never deleted
  function hqFindSpot(p) {
    if (typeof hqRoomAt !== 'function') return null;
    const L = typeof hqLay === 'function' ? hqLay(hqTier()) : null, P = L && L.plot || { x: -60, z: -40, w: 120, d: 80 };
    for (const r of [p.r, (p.r + 1) % 4, (p.r + 2) % 4, (p.r + 3) % 4]) for (let z = P.z; z < P.z + P.d; z++) for (let x = P.x; x < P.x + P.w; x++) {
      const q = Object.assign({}, p, { x, z, r }), [w, d] = hqFootOf(q); let room; try { room = hqRoomAt(x + w / 2, z + d / 2, p.f); } catch (e) { return null; }
      if (room === p.room && hqOk(q)) return { x, z, r };
    }
    return null;
  }
  function hqFitAll() {
    if (typeof hqValid !== 'function') return;
    const h = hqS(), bad = h.placed.filter(p => !hqOk(p));
    if (!bad.length) return;
    if (bad.length > Math.max(2, h.placed.length / 2)) { if (!HQK.warned) { HQK.warned = true; console.warn('[HQ] most placed pieces read as invalid: left as they are'); } return; }
    let stored = 0;
    for (const p of bad) { const s = hqFindSpot(p); if (s) { Object.assign(p, s); hqEvent('move', p); } else { h.placed.splice(h.placed.indexOf(p), 1); stored++; hqEvent('store', p); } }
    HQ.dirty = true; hqSave(); if (stored) hqNote('MOVED TO STORAGE', stored + (stored > 1 ? ' pieces' : ' piece') + ' no longer fit');
  }
  // kind 'wall' | 'floor' (per room) | 'door' | 'win' | 'ext': buys the look the first time, then applies it
  function hqSetSurf(kind, room, id) {
    return hqTx('surf:' + kind + ':' + room + ':' + id, 300, () => {
      const h = hqS(), [k, d] = hqSurfDef(id); if (!d || k !== kind) return false;
      const per = kind === 'wall' || kind === 'floor'; if (per && !hqRoomsOpen().includes(room)) return false;
      const c = hqCost('surf', id); if ((d.tier || 1) > h.tier) return false;
      if (!c.owned) { if (!hqPay(c)) return false; h.sown[id] = 1; }
      if (per) (h.surf[room] || (h.surf[room] = {}))[kind] = id; else h[kind] = id;
      hqTrack(kind === 'door' || kind === 'win' ? 'doorwin' : kind); hqSave(); hqEvent('surf', { kind, room: per ? room : null, id }); return true;
    });
  }
  function hqSetLight(p) {
    const L = hqS().light; if (!hqO(p)) return false;
    if (p.mode !== undefined && HQ_LIGHTS.modes.some(m => m.id === p.mode)) L.mode = p.mode;
    if (p.tint !== undefined && HQ_LIGHTS.tints.some(m => m.id === p.tint)) L.tint = p.tint;
    if (p.neon !== undefined) L.neon = !!p.neon;
    hqTrack('light'); hqSave(); hqEvent('light', L); return true;
  }
  // a free piece of furniture (a survivor's gift, a prize from an activity)
  function hqGive(id, why) {
    const h = hqS(); if (!HQ_FBY[id]) return false; h.own[id] = (h.own[id] || 0) + 1;
    hqNote('NEW FURNITURE', HQ_FBY[id].n + (why ? ' · ' + why : ''), '#4dfcff'); hqSave(); hqEvent('buy', { id, how: 'gift' }); hqAch(); return true;
  }

  /* ---------- materials ---------- */
  function hqMatAdd(id, n, src) {
    const h = hqS(); n = Math.floor(+n); if (!h || !HQ_MBY[id] || !(n > 0)) return 0;
    h.mats[id] = Math.min(99999, (h.mats[id] || 0) + n);
    if (src === 'city') { hqTrack('mats', n); hqTrack('mat_' + id, n); }
    if (src !== 'city' && src !== 'quiet' && HQ.on) hqNote('+' + n + ' ' + HQ_MBY[id].n);
    if (K.state !== 'play') hqSave(); hqEvent('mats', { id, n, src }); return n;
  }

  /* ---------- missions ---------- */
  // counts an event towards the missions (n: how many; 'wave' counts one per wave cleared)
  function hqTrack(ev, n = 1) {
    const h = hqS(); if (!h || typeof ev !== 'string') return; n = +n; if (!isFinite(n) || n <= 0) return;
    if (ev === 'wave') n = 1;
    for (const m of HQ_MIS) if (m.ev === ev && !h.mis[m.id] && h.prog['b:' + m.id] === undefined && hqMisOpen(m, h)) h.prog['b:' + m.id] = h.prog[ev] || 0;   // opened before this event: it counts
    h.prog[ev] = (h.prog[ev] || 0) + n; HQK.dirty = true;
    if (K.state !== 'play') hqMisCheck();
  }
  function hqSeaNow(name) { try { return seaB() === name || seaF() === name; } catch (e) { return false; } }
  const hqMisOpen = (m, h) => (!m.after || !!h.mis[m.after]) && (!m.surv || !!h.surv[m.surv]) && (!m.sea || hqSeaNow(m.sea));
  const hqMisVal = (m, h) => { if (m.v) { try { return +m.v(S) || 0; } catch (e) { return 0; } } return (h.prog[m.ev] || 0) - (h.prog['b:' + m.id] || 0); };
  function hqMisCheck() {
    HQK.dirty = false; const h = hqS(); if (!h) return;
    for (let pass = 0, more = true; more && pass < 8; pass++) {
      more = false;
      for (const m of HQ_MIS) {
        if (h.mis[m.id] || !hqMisOpen(m, h)) continue;
        if (m.ev && h.prog['b:' + m.id] === undefined) h.prog['b:' + m.id] = h.prog[m.ev] || 0;   // event missions count from when they open
        if (hqMisVal(m, h) >= m.need) {
          h.mis[m.id] = Date.now(); more = true;
          hqNote('HQ MISSION COMPLETE', m.n, '#ffc531', 'mission'); try { SFX('bell', { f: 523, n: 2 }); } catch (e) {}
          hqEvent('mission', { id: m.id, done: true });
        }
      }
    }
  }
  // the missions open now (and finished ones); all = true lists every mission
  function hqMissions(all) {
    const h = hqS(); if (!h) return []; if (HQK.dirty) hqMisCheck();
    return HQ_MIS.filter(m => all || h.mis[m.id] || hqMisOpen(m, h)).map(m => {
      const done = !!h.mis[m.id];
      return { id: m.id, n: m.n, t: m.t, prog: done ? m.need : Math.max(0, Math.min(m.need, Math.floor(hqMisVal(m, h)))), need: m.need, done, got: !!h.got[m.id],
        rew: m.rew, chain: m.after || null, open: hqMisOpen(m, h), surv: m.surv || null, sea: m.sea || null };
    });
  }
  // pays a finished mission, once
  function hqClaim(id) {
    return hqTx('claim:' + id, 500, () => {
      const h = hqS(), m = HQ_MSBY[id]; if (!m || !h.mis[id] || h.got[id]) return false;
      h.got[id] = Date.now(); const r = m.rew;
      if (r.cash > 0) { S.cash += r.cash; S.st.earned += r.cash; }
      for (const k in r.mats) hqMatAdd(k, r.mats[k], 'quiet');
      if (r.item && HQ_FBY[r.item]) h.own[r.item] = (h.own[r.item] || 0) + 1;
      if (r.cos) asMenu(() => grant(r.cos));
      if (r.xp > 0) asMenu(() => addXP(r.xp));
      hqSave(); hqEvent('mission', { id, claim: true }); hqAch(); return true;
    });
  }

  /* ---------- trophies ---------- */
  // earned achievements as trophies (kind: the model; tier 0 bronze .. 3 platinum); hidden: the player put it away
  function hqTrophies() {
    const h = hqS(); if (!h) return [];
    return ACH.filter(a => S.ach[a.id]).map(a => {
      const q = HQ_TROPHIES[a.id] || [HQ_TKIND[a.cat] || 'cup', a.cash >= 25000 ? 3 : a.cash >= 8000 ? 2 : a.cash >= 2500 ? 1 : 0];
      return { id: a.id, ach: a.id, name: a.name, text: a.t, date: +S.ach[a.id] || 0, kind: q[0], tier: q[1], hidden: !!h.troph[a.id], secret: !!a.secret, cat: a.cat };
    }).sort((a, b) => a.date - b.date);
  }
  function hqTrophyHide(id, hide) { const h = hqS(); if (!ACBY[id]) return false; if (hide) h.troph[id] = true; else delete h.troph[id]; hqSave(); hqEvent('troph', id); return true; }

  /* ---------- survivors ---------- */
  // is a survivor with this bonus (or role, or id) living with you?
  function hqHas(k) { const h = hqS(); return !!h && HQ_SURV.some(s => h.surv[s.id] && (s.bonus.k === k || s.role === k || s.id === k)); }
  function hqSurvivors() {
    const h = hqS(); if (!h) return [];
    return HQ_SURV.map(s => { const q = h.surv[s.id]; return { id: s.id, n: s.n, role: s.role, look: s.look, room: q ? q.room : null, rescued: !!q, t: q ? q.t : 0, bonus: s.bonus.txt, pers: s.pers, find: s.find.txt, lines: s.lines, mis: s.mis, pref: s.room }; });
  }
  function hqRescue(id) {
    const h = hqS(), s = HQ_SBY[id]; if (!h || !s || h.surv[id]) return false;
    h.surv[id] = { room: hqRoomsOpen().includes(s.room) ? s.room : 'living', t: Date.now() };
    hqTrack('rescue'); hqNote('SURVIVOR RESCUED', s.n + ' moved into your headquarters', '#7ad957', 'rescue');
    if (s.bonus.gift) hqGive(s.bonus.gift, 'a gift from ' + s.n);
    hqSave(); hqEvent('rescue', id); hqAch(); return true;
  }
  function hqAssign(id, room) {
    const h = hqS(); if (!h || !h.surv[id] || (room !== null && !hqRoomsOpen().includes(room))) return false;
    h.surv[id].room = room; hqTrack('assign'); hqSave(); hqEvent('assign', { id, room }); return true;
  }
  // the merchant's daily deal: one piece 30% off, a new one every day
  function hqDeal() {
    if (!hqHas('deal')) return null;
    const pool = HQ_FURN.filter(f => f.p && !f.how && !(f.m && f.m.rare) && f.r >= 1); const r = mulberry(dayNum() * 31 + 7);
    return { id: pool[Math.floor(r() * pool.length)].id, off: .3 };
  }
  // the cook's free meal: XP once a day
  function hqMealReady() { return hqHas('meal') && hqS().meal !== dayNum(); }
  function hqMeal() {
    if (!hqMealReady()) return 0; const h = hqS(), xp = Math.min(600, 100 + 10 * (S.lvl || 1));
    h.meal = dayNum(); asMenu(() => addXP(xp)); hqTrack('meal'); hqSave(); hqEvent('meal', xp); return xp;
  }
  function hqGrowK() { return hqHas('garden') ? 2 : 1; }   // the gardener: plants grow twice as fast

  /* ---------- seasons: this season's decorations, yours for good once you visit during it ---------- */
  function hqSeaGrant() {
    const h = hqS(), got = [];
    for (const f of HQ_FURN) if (f.how && f.how.startsWith('sea:') && hqSeaNow(f.how.slice(4)) && !h.sea[f.id]) { h.sea[f.id] = Date.now(); h.own[f.id] = (h.own[f.id] || 0) + 1; got.push(f.n); }
    if (got.length) { hqNote('SEASONAL DECORATIONS', got.join(', '), '#ff8ac0'); hqSave(); hqEvent('buy', { how: 'sea', ids: got }); }
    return got;
  }

  /* ---------- open, close, drive out ---------- */
  function hqOpen() {
    if (HQ.on) return true; if (!S || !(K.state === 'title' || K.state === 'over')) return false;
    if (K.state === 'over') { const b = document.getElementById('bMenu'); if (b) b.click(); }   // back to the title first (the save stays)
    for (const id of ['sTitle', 'sOver']) { const e = document.getElementById(id); if (e) e.hidden = true; }
    HQ.on = true; HQ.mode = 'walk'; HQ.dirty = true; HQ.busy = false; HQ.room = null;
    hqCarsSync(); hqSeaGrant(); hqTrack('visit');
    for (const f of ['hqWorldEnter', 'hqUiEnter', 'hqLifeEnter']) hqCall(f);
    hqFitAll(); hqMisCheck(); hqEvent('open'); hqSave(); return true;
  }
  function hqCall(name, ...a) { try { const f = { hqWorldEnter: typeof hqWorldEnter === 'function' && hqWorldEnter, hqUiEnter: typeof hqUiEnter === 'function' && hqUiEnter, hqLifeEnter: typeof hqLifeEnter === 'function' && hqLifeEnter,
    hqWorldExit: typeof hqWorldExit === 'function' && hqWorldExit, hqUiExit: typeof hqUiExit === 'function' && hqUiExit, hqLifeExit: typeof hqLifeExit === 'function' && hqLifeExit }[name]; if (f) f(...a); } catch (e) { console.error('[HQ] ' + name, e); } }
  function hqClose(quiet) {
    if (!HQ.on) return false;
    for (const f of ['hqLifeExit', 'hqUiExit', 'hqWorldExit']) hqCall(f);
    HQ.on = false; HQ.mode = 'walk'; HQK.ptr.clear();
    if (!quiet) { const e = document.getElementById('sTitle'); if (e) e.hidden = false; }
    hqEvent('close'); hqSave(); return true;
  }
  // make a car your ride and head straight out into Zombie Town (the PLAY button's run)
  function hqDriveOut(carId) {
    if (!HQ.on || !S || HQK.lock) return false;
    if (carId) { if (!S.cars.includes(carId)) return false; S.ride = carId; hqS().gar.sel = carId; }
    hqTrack('driveout'); hqSave(); hqClose(true);
    MODE = 'city'; SUB = 'free';
    if (kitStart) kitStart(); else { const b = document.getElementById('bPlay'); if (b) b.click(); }
    return true;
  }
  // every frame while the headquarters is open (from GAME.update, before WORLD's step)
  function hqCoreStep() {
    const h = hqS(); if (!h) return;
    if (HQ.room && HQ_RBY[HQ.room] && !h.seen[HQ.room]) { h.seen[HQ.room] = 1; hqTrack('room'); hqAch(); hqSave(); }
    if (HQK.dirty) hqMisCheck();
  }
  // pointers: the kit only passes them on in a match, so while the headquarters is open (title state) they come from here
  {
    const toK = e => [K.view.x0 + e.clientX / innerWidth * (K.view.x1 - K.view.x0), K.view.y0 + e.clientY / innerHeight * (K.view.y1 - K.view.y0)];
    const fwd = t => e => {
      if (!HQ.on || K.state === 'play' || typeof hqPointer !== 'function') return;
      if (t === 'down') { if (!e.target || e.target.tagName !== 'CANVAS') return; HQK.ptr.add(e.pointerId); }
      else if (t === 'up') { if (!HQK.ptr.has(e.pointerId)) return; HQK.ptr.delete(e.pointerId); }
      else if (!HQK.ptr.has(e.pointerId) && e.pointerType !== 'mouse') return;
      const [x, y] = toK(e); try { hqPointer(t, x, y, e); } catch (er) { console.error('[HQ] pointer', er); }
    };
    addEventListener('pointerdown', fwd('down')); addEventListener('pointermove', fwd('move')); addEventListener('pointerup', fwd('up')); addEventListener('pointercancel', fwd('up'));
  }

  /* ================= in the city: material caches, a survivor to rescue, the survivors' run bonuses ================= */
  function hqRunStart() {
    const h = hqS(); GS.hqc = null; if (!h || K.bot) return;
    const c = GS.hqc = { t: 0, init: false, st: 2, ft: 2, want: null, sv: null, mt: 1, got: 0 };
    if (GS.mode === 'city' && GS.sub === 'free') {
      const ok = HQ_SURV.filter(s => !h.surv[s.id] && (S.lvl || 1) >= s.find.lvl && h.tier >= s.find.tier && (s.find.dist === 'any' || s.find.dist === GS.dist));
      if (ok.length && R() < (Object.keys(h.surv).length ? .45 : 1)) { c.want = ok[0]; c.svT = rr(25, 60); }
    }
  }
  function hqMatRoll() {
    const W = HQ_MATSPAWN.w, B = HQ_MATSPAWN.dist[GS.dist] || {}, ws = HQ_MATS.map(m => (W[m.id] || 0) * (B[m.id] || 1));
    let r = R() * ws.reduce((a, b) => a + b, 0), i = 0; while (i < ws.length - 1 && (r -= ws[i]) > 0) i++;
    const m = HQ_MATS[i].id, a = HQ_MATSPAWN.amt[m] || [1, 2]; let n = ri(a[0], a[1]);
    if (hqHas('scav')) n = Math.floor(n * 1.2 + R());   // the scavenger: +20% on average
    if (hqRoomsOpen().includes('warehouse') && R() < .3) n++;   // the storage warehouse: room for more, so caches are emptied fully (about +10%)
    return [m, n];
  }
  // a cache next to a building, on a lot or at a gas station, out of sight
  function hqMatSpawn(near) {
    const h = hqS(), [m, n] = hqMatRoll();
    const ok = (t, x, y) => t === LOT || t === GAS || ((t === WALK || t === PLAZA) && [[T, 0], [-T, 0], [0, T], [0, -T]].some(([dx, dy]) => tileAt(x + dx, y + dy) === BLD));
    let s = null;
    if (typeof near === 'number') { const me = GS.pl.car || GS.pl; s = [me.x + near, me.y + near * .3]; }   // tests
    else if (near) { const me = GS.pl.car || GS.pl; for (let k = 0; k < 40 && !s; k++) { const a = R() * TAU, d = rr(60, 160), x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d; if (walkable(tileAt(x, y))) s = [x, y]; } }
    else s = offscreenSpot(380, 1500, ok);
    if (!s) return null;
    const p = { k: 'mat', m, v: n, kind: HQ_MATSPAWN.kind[m] || 'crate', x: s[0], y: s[1], t: 0, world: false };
    if (m === 'rare' && !h.own.meteor && !h.found.meteor && R() < HQ_MATSPAWN.meteor) p.met = true;
    GS.pickups.push(p); return p;
  }
  // walked over a cache (70-play.js stepPickups)
  function hqCityPick(p) {
    if (K.bot) return; const h = hqS(), M = HQ_MBY[p.m]; if (!h || !M) return;
    hqMatAdd(p.m, p.v, 'city'); GS.hqc && (GS.hqc.got += p.v);
    GS.pops.push({ x: p.x, y: p.y - 10, s: '+' + p.v + ' ' + M.n.toUpperCase(), c: M.c, t: 0, big: p.m === 'rare' });
    SFX(p.m === 'rare' ? 'kaching' : 'coin');
    if (p.met && !h.own.meteor) { h.own.meteor = 1; h.found.meteor = Date.now(); asMenu(() => notify({ kind: 'coll', title: 'RARE FIND', sub: 'Meteorite Display: it is waiting in your headquarters', col: '#ff4d6d' })); }
  }
  // every frame of a real run (72-meta.js metaStep)
  function hqCityStep(dt) {
    const c = GS.hqc, pl = GS.pl; if (!c || pl.dead) return; c.t += dt;
    if (!c.init) {   // after the run's kit is applied: the survivors' bonuses
      c.init = true;
      if (hqHas('medic')) { pl.max = Math.round(pl.max * 1.15); pl.hp = pl.max; }
      if (hqHas('guard')) pl.armor = Math.min(100, (pl.armor || 0) + 25);
      if (hqHas('ride')) for (const car of GS.cars) if (car.mine) car.max = car.hp = Math.round(car.max * 1.2);
      if (hqHas('xp')) GS.xpK = (GS.xpK || 1) * 1.1;
    }
    if (HQK.dirty && (c.mt -= dt) <= 0) { c.mt = 1; hqMisCheck(); }
    const cfg = GS.mode === 'zombie' ? HQ_MATSPAWN.waves : GS.sub === 'free' || GS.sub === 'explore' ? HQ_MATSPAWN.city : null;
    if (cfg) {
      let n = 0; for (const p of GS.pickups) if (p.k === 'mat') { n++; if (p.t > 5) p.t = 5; }   // caches stay until picked up or left far behind
      if ((c.ft -= dt) <= 0) { c.ft = 2; GS.pickups = GS.pickups.filter(p => p.k !== 'mat' || hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 2600); }
      if (c.first === undefined) { c.first = 1; for (let k = 0; k < cfg.first; k++) if (hqMatSpawn()) n++; }
      if ((c.st -= dt) <= 0) { c.st = cfg.every * rr(.7, 1.3); if (n < cfg.max) hqMatSpawn(); }
    }
    // the survivor: turns up somewhere visible, waves, and is rescued the moment you reach them
    if (c.want && !c.sv && c.t > c.svT) {
      const s = offscreenSpot(450, 950, t => t === WALK || t === PLAZA); if (s) { c.sv = { s: c.want, x: s[0], y: s[1], a: 0, ph: 0 }; c.want = null; toastMsg('A survivor is waving for help: look for the green mark on the radar'); }
    }
    const v = c.sv;
    if (v && !v.done) {
      const me = pl.car || pl, d = hyp(v.x - me.x, v.y - me.y);
      if (d > 2400) { const s = offscreenSpot(450, 950, t => t === WALK || t === PLAZA); if (s) { v.x = s[0]; v.y = s[1]; } }   // stays within reach
      if (d < (pl.car ? 70 : 46)) {
        v.done = true; hqRescue(v.s.id); banner('SURVIVOR RESCUED!', '#7ad957'); SFX('unlock'); addXP(150);
        GS.pops.push({ x: v.x, y: v.y - 10, s: v.s.n.toUpperCase() + ' IS SAFE', c: '#7ad957', t: 0, big: true }); c.sv = null;
      }
    }
  }
  // drawn inside drawPickups3 (77-actors.js): the caches and the waving survivor
  function hqCity3(fx, fy, R2, box) {
    if (!GS || !X) return; const L = HQK.objs, c = GS.hqc;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.gs !== GS || K.bot || HQ.on || (q.p && !GS.pickups.includes(q.p)) || (q.v && (!c || c.sv !== q.v))) { X.scene.remove(q.o); if (q.p) q.p.o3 = null; if (q.v) q.v.rig = null; L.splice(i, 1); } }
    if (K.bot || !c) return;
    const far = (x, y) => Math.abs(x - fx) > R2 || Math.abs(y - fy) > R2;
    for (const p of GS.pickups) {
      if (p.k !== 'mat') continue; const vis = !far(p.x, p.y), M = HQ_MBY[p.m], bob = Math.sin(K.t * 3 + p.x) * 2, ry = K.t * 1.2 + p.y;
      if (typeof hqMatModel === 'function' && p.o3 === undefined) { let o = null; try { o = hqMatModel(p.m); } catch (e) {} p.o3 = o || null; if (o) { X.scene.add(o); L.push({ o, p, gs: GS }); } }
      if (p.o3) { p.o3.visible = vis; p.o3.position.set(p.x, 2 + bob, p.y); p.o3.rotation.y = ry; p.o3.scale.setScalar(1.7); }
      if (!vis) continue;
      const k = 44 + Math.sin(K.t * 4 + p.y) * 6; mA.makeScale(k, 1, k); mA.setPosition(p.x, .9, p.y); put(I.glow, mA, col(p.m === 'rare' ? '#ff4d6d' : M.c));
      if (p.o3) continue;
      shadow(p.x, p.y, 22, 22); const y = 10 + bob;
      if (p.kind === 'toolbox') { box(p.x, y, p.y, 22, 11, 11, ry, '#c8402a'); box(p.x, y + 1, p.y, 22.6, 3, 11.6, ry, M.c); box(p.x, y + 8, p.y, 10, 3, 3, ry, '#2b2f3a'); }
      else if (p.kind === 'scrap') { box(p.x, y - 2, p.y, 20, 7, 16, ry, M.c); box(p.x + 4, y + 4, p.y - 2, 12, 6, 9, ry + .7, '#6b707a'); box(p.x - 5, y + 3, p.y + 3, 8, 5, 8, ry - .5, M.c); }
      else { box(p.x, y, p.y, 18, 15, 18, ry, '#8a5d38'); box(p.x, y, p.y, 18.6, 4, 18.6, ry, M.c); box(p.x, y + 7.6, p.y, 6, 1, 18.8, ry, '#5a3a20'); }
    }
    const v = c.sv; if (!v || far(v.x, v.y)) { if (v && v.rig) v.rig.g.visible = false; return; }
    const me = GS.pl.car || GS.pl; v.a = Math.atan2(me.y - v.y, me.x - v.x); v.ph += .02;
    if (I2) beam(v.x, v.y, '#7ad957', 220, 18);
    if (typeof hqPerson === 'function' && v.rig === undefined) { let r = null; try { r = hqPerson(v.s.look); } catch (e) {} v.rig = r && r.g ? r : null; if (v.rig) { X.scene.add(v.rig.g); L.push({ o: v.rig.g, v, gs: GS }); } }
    if (v.rig) { const g = v.rig.g; g.visible = true; g.position.set(v.x, 0, v.y); g.rotation.y = Math.PI / 2 - v.a; try { v.rig.pose('wave', K.t, 1 / 60); } catch (e) {} }
    else drawPerson3({ x: v.x, y: v.y, a: v.a, ph: v.ph, moving: false, look: { skin: v.s.look.skin, hair: v.s.look.hair, shirt: v.s.look.top, pants: v.s.look.legs }, kind: 'player', state: 'idle', flash: 0 }, null);
  }
  // radar marks (87-meta-ui.js metaRadar): the survivor, the caches, and the collector's first minute
  function hqRadar(dot, blink) {
    const c = GS.hqc; if (!c) return;
    for (const p of GS.pickups) if (p.k === 'mat') dot(p.x, p.y, HQ_MBY[p.m].c, 2.6);
    if (c.sv) dot(c.sv.x, c.sv.y, blink ? '#7ad957' : '#ffffff', 6);
    if (c.t < 60 && hqHas('radar')) for (const q of city.cols || []) if (!S.col.items[GS.dist + ':' + q.i]) dot(q.x, q.y, '#4dfcff', 3.5);
  }
