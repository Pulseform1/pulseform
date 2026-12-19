  /* ================= SANDBOX HEADQUARTERS: the core =================
     Owns S.hq (v3: the survival fortress). Everyone else reads it through hqS() and writes only through the functions here (LIFE writes its
     activity bests in S.hq.act and saves them with hqActSave). Red Gems are the headquarters' own currency: earned by
     playing (hqGemAdd, once per key in the ledger), spent on pieces (hqBuy) and land (hqExpand). Placing is checked by
     hqValid: pure 2D maths in cells (oriented rectangles, separating axes), with a spatial hash of the placed pieces so a
     check only looks at its neighbours. Prestige, HQ missions, the intro, residents and the city's Red Gem caches live
     here too. Hooks: 72-meta.js and 73-season.js (hqEarn: levels, achievements, challenges, missions, collectibles,
     secrets, districts, records, seasonal challenges), 70-play.js (hqCityPick), 77-actors.js (hqCity3), 87-meta-ui.js
     (hqRadar), 90-end.js (input, drawing and window.WRECK.hq). */
  const HQ = { on: false, mode: 'walk', dirty: true, busy: false, story: 0, sel: null, tab: null, photo: false };
  const HQ_V = 3;
  const HQK = { ls: {}, cd: {}, dirty: false, objs: [], ptr: new Set(), ver: 1, ix: null, ixv: 0, pre: null, prev: '', resPool: null, rkBusy: false };
  const hqO = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const hqNum = (v, a, b, d = a) => { v = +v; return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const hqInt = (v, a, b, d = a) => Math.round(hqNum(v, a, b, d));

  /* ---------- fortress stages: the score is the gems sunk into fort pieces (cum of every owned one) plus the land's fp ---------- */
  const HQ_STAGES = [{ n: 'Small Survival Camp', need: 0 }, { n: 'Protected Compound', need: 40, gem: 2 }, { n: 'Reinforced Settlement', need: 200, gem: 4 },
    { n: 'Heavily Fortified Stronghold', need: 700, gem: 8 }, { n: 'Massive Post-Apocalyptic Fortress', need: 2000, gem: 15 }];

  /* ---------- the catalog: the fortress pieces (91c), the retired old catalog and the old furniture ----------
     HQ_IBY knows every id (retired ones too, ret: 1, so the save migration can refund them); HQ_ITEMS is what the catalog
     lists and sells: no retired pieces and no upgrade-only levels (hide). */
  const HQ_ITEMS = [], HQ_IBY = {};
  (function hqCatalog() {
    for (const it of HQ_ITEMS_NEW) { HQ_IBY[it.id] = it; if (!it.ret && !it.hide) HQ_ITEMS.push(it); }
    for (const f of HQ_FURN) {
      if (HQ_IBY[f.id]) continue;   // the new catalog's piece of the same id wins (an owned old one becomes it)
      const cat = f.c === 'light' ? 'lighting' : f.c === 'plant' || f.c === 'outdoor' ? 'landscaping' : f.c === 'holiday' ? 'seasonal' : 'furniture';
      const rar = HQ_FUNC.includes(f.id) ? 1 : [0, 2, 3, 4, 5][f.r] || 0, how = HQ_FHOW[f.id], sea = f.how && f.how.startsWith('sea:') ? f.how.slice(4) : null;
      const it = { id: f.id, n: f.n, cat, sub: f.c, w: f.w, d: f.d, h: f.h || 0.1, cls: f.at === 'wall' ? 'hang' : 'solid', rar, exp: rar >= 5 ? 3 : rar >= 4 ? 2 : 1, old: 1,
        gem: how ? 0 : HQ_FGEM[f.id] || Math.max(5, Math.min(300, Math.round((f.p || 200) / 40))) };
      if (f.fn) it.fn = f.fn; if (how) it.how = how; if (sea) it.sea = sea; if (rar >= 4) it.lux = 1; if (f.fn === 'light' || f.fn === 'neon') it.glow = 1;
      it.ret = 1; HQ_IBY[it.id] = it;   // the old furniture is retired: known (refunded by the migration), never listed
    }
  })();
  hqMisData();
  const hqItem = id => HQ_IBY[id] || null;
  // a category (and subcategory) in display order: by subcategory, then price (rewards last)
  function hqItems(cat, sub) {
    const k = cat + '|' + (sub || ''), c = HQK.items || (HQK.items = {}); if (c[k]) return c[k];
    const subs = (HQ_ISUBS[cat] || []).map(q => q[0]), si = it => { const i = subs.indexOf(it.sub); return i < 0 ? 99 : i; };
    return c[k] = HQ_ITEMS.filter(it => (!cat || it.cat === cat) && (!sub || it.sub === sub)).map((it, i) => [it, i])
      .sort((a, b) => si(a[0]) - si(b[0]) || (a[0].gem || 1e6) - (b[0].gem || 1e6) || a[1] - b[1]).map(q => q[0]);
  }
  const hqThin = it => Math.min(it.w, it.d) <= 0.6;
  const hqWallish = it => !!it.sup;
  const hqGround0 = it => !!it.bp || !!it.fort || it.cat === 'vehicles' || it.cat === 'property' || it.cls === 'base';
  // walls and gates: 2 cells long, both ends on grid nodes, only quarter turns
  const hqWallF = it => !!it && (it.fort === 'wall' || it.fort === 'gate');

  /* ---------- the save ---------- */
  function hqNew() {
    return { v: HQ_V, gems: 0, gemLife: 0, gemSpent: 0, ledger: {}, land: 1, own: {}, placed: [], uid: 1, name: 'My Hideout', intro: { step: 0, caches: {} },
      mis: {}, got: {}, prog: {}, titles: [], title: null, res: {}, act: { hoops: 0, arcade: {}, pool: 0, garden: [] },
      set: { grid: true, zombies: true, time: null, lights: '#ffd27a', story: 3, sfx: true }, stat: { placed: 0, bought: 0, photos: 0, expands: 0, upgrades: 0 }, sea: {}, legacy: null, troph: {},
      fort: 0, fortRef: 0, fortN: 0, fortMsg: 0, stage: 0, def: { wins: 0, best: 0, last: 0, weekKey: '', weekWins: 0, played: 0 } };
  }
  const HQ_INTRO = { gem: 15, caches: [{ key: 'c1', x: -3, z: 2.5, n: 3 }, { key: 'c2', x: 3.5, z: 3, n: 4 }, { key: 'c3', x: 0.5, z: -3.5, n: 4 }] };
  // v1 (the garage that grew through 10 tiers) → v2 (the sandbox). The old save is kept under deb-hq-v1-backup first.
  function hqMigrate1(o) {
    try { if (!localStorage.getItem('deb-hq-v1-backup')) localStorage.setItem('deb-hq-v1-backup', JSON.stringify(o)); } catch (e) {}
    const h = hqNew(), tier = hqInt(o.tier, 1, 10, 1);
    const own = hqO(o.own) ? o.own : {}, placed = Array.isArray(o.placed) ? o.placed : [];
    for (const p of placed) if (hqO(p) && HQ_IBY[p.id]) own[p.id] = Math.max(+own[p.id] || 0, placed.filter(q => q && q.id === p.id).length);
    for (const k in own) if (HQ_IBY[k]) { const n = hqInt(own[k], 0, 9999, 0); if (n) h.own[k] = n; }   // everything owned stays owned, all in storage
    let mats = 0; if (hqO(o.mats)) for (const k in o.mats) mats += hqNum(o.mats[k], 0, 1e6, 0);
    let late = 0; if (hqO(o.mis)) for (const k in o.mis) { if (HQ_MSBY[k] && isFinite(o.mis[k])) { h.mis[k] = +o.mis[k]; if (hqO(o.got) && isFinite(o.got[k])) h.got[k] = +o.got[k]; } else if (!(hqO(o.got) && o.got[k])) late++; }
    h.land = tier;
    h.gems = h.gemLife = 150 * (tier - 1) + Math.round(mats / 4) + 50 + HQ_INTRO.gem + 25 * late;   // land as it was, materials as gems, a welcome, the intro's reward, old missions never claimed
    h.ledger.intro = 1; h.intro = { step: 'done', caches: Object.fromEntries(HQ_INTRO.caches.map(c => [c.key, 1])) };
    for (const c of HQ_INTRO.caches) h.ledger['ic:' + c.key] = 1;
    if (hqO(o.prog)) for (const k in o.prog) if (!k.startsWith('b:') && isFinite(o.prog[k]) && o.prog[k] > 0) h.prog[k] = +o.prog[k];
    if (hqO(o.act)) h.act = o.act;
    if (hqO(o.troph)) h.troph = o.troph;
    if (hqO(o.sea)) for (const k in o.sea) if (HQ_IBY[k]) h.sea[k] = +o.sea[k] || Date.now();
    if (hqO(o.surv)) for (const k in o.surv) if (HQ_RESBY[k]) h.res[k] = { home: null, t: hqNum(o.surv[k] && o.surv[k].t, 0, 9e15, Date.now()) };   // rescued survivors: residents waiting for a home
    h.legacy = { tier, at: Date.now() };
    return h;
  }
  // v2 → v3 (the fortress update), before anything drops unknown ids: every placed or owned old piece (retired, or an id the
  // catalog no longer knows) is taken away and its gem price refunded (unknown ids refund nothing); h.fortRef / h.fortN
  // add up what was refunded and h.fortMsg asks the UI for a one-time card. The first time (h.fort unset) it also gives a
  // free Survivor Tent and Campfire (in storage) so residents can be housed. Later loads only clean up stray retired pieces.
  function hqFortMigrate(h) {
    const first = !h.fort;
    if (!first && !h.placed.some(p => !hqO(p) || !HQ_IBY[p.id] || HQ_IBY[p.id].ret) && !Object.keys(h.own).some(k => HQ_IBY[k] && HQ_IBY[k].ret)) return;
    let ref = 0, n = 0; const pc = {};
    h.placed = h.placed.filter(p => { if (!hqO(p)) return false; const it = HQ_IBY[p.id]; if (it && !it.ret) return true; if (typeof p.id === 'string') pc[p.id] = (pc[p.id] || 0) + 1; return false; });
    for (const id in pc) {
      const it = HQ_IBY[id];
      if (it) { const c = Math.max(pc[id], hqInt(h.own[id], 0, 9999, 0)); ref += (it.gem || 0) * c; n += c; delete h.own[id]; }
      else n += pc[id];
    }
    for (const id in h.own) { const it = HQ_IBY[id]; if (!it || !it.ret) continue; const c = hqInt(h.own[id], 0, 9999, 0); ref += (it.gem || 0) * c; n += c; delete h.own[id]; }
    ref = Math.floor(Math.min(1e9, ref));
    h.gems = Math.min(1e9, h.gems + ref); h.gemSpent = Math.max(0, h.gemSpent - ref);
    h.fortRef = Math.floor(hqNum(h.fortRef, 0, 1e9, 0)) + ref; h.fortN = Math.floor(hqNum(h.fortN, 0, 1e9, 0)) + n; if (n > 0) h.fortMsg = 1;
    if (first) { for (const id of ['st_tent', 'st_fire']) h.own[id] = hqInt(h.own[id], 0, 9999, 0) + 1; h.fort = 1; }
    HQK.ver++;
  }
  // the UI showed the one-time refund card
  function hqFortMsgSeen() { const h = hqS(); if (!h || !h.fortMsg) return false; h.fortMsg = 0; hqSave(); return true; }
  // repairs every field (called from metaFix on every load): unknown ids dropped, numbers clamped, nothing owned lost.
  // Running it twice changes nothing.
  function hqFix(s) {
    if (!hqO(s.hq)) s.hq = hqNew();
    else if (!(+s.hq.v >= 2)) s.hq = hqMigrate1(s.hq);
    const h = s.hq, d = hqNew();
    for (const k in d) if (h[k] === undefined || (d[k] !== null && (hqO(d[k]) !== hqO(h[k]) || Array.isArray(d[k]) !== Array.isArray(h[k]) || typeof d[k] !== typeof h[k]))) h[k] = d[k];
    for (const k of ['gems', 'gemLife', 'gemSpent']) h[k] = Math.floor(hqNum(h[k], 0, 1e9, 0));
    hqFortMigrate(h);   // refunds old pieces BEFORE the unknown-id filters below
    const today = typeof dayNum === 'function' ? dayNum() : 0, led = {}, win = Math.floor(Date.now() / 216e5);
    for (const k in h.ledger) { if (!h.ledger[k]) continue; const m = /^d:(\d+):/.exec(k); if (m && +m[1] < today) continue; const w = /^dfe:(\d+)$/.exec(k); if (w && +w[1] < win) continue; led[k] = 1; } h.ledger = led;
    h.land = hqInt(h.land, 1, HQ_LAND.length, 1);
    const own = {}; for (const k in h.own) if (HQ_IBY[k]) { const n = hqInt(h.own[k], 0, 9999, 0); if (n) own[k] = n; } h.own = own;
    const used = new Set(), cnt = {}; let mx = 0;
    h.placed = h.placed.filter(p => hqO(p) && HQ_IBY[p.id] && isFinite(p.x) && isFinite(p.z)).map(p => {
      const it = HQ_IBY[p.id]; let u = Math.floor(+p.u); if (!(u > 0) || used.has(u)) u = 0; else used.add(u);
      const q = { u, id: p.id, x: Math.round(hqNum(p.x, -60, 60) * 100) / 100, z: Math.round(hqNum(p.z, -60, 60) * 100) / 100, y: hqInt(p.y, 0, 3, 0), r: ((Math.round(+p.r) || 0) % 8 + 8) % 8, c: hqInt(p.c, 0, Math.max(0, (it.cols || []).length - 1), 0) };
      mx = Math.max(mx, u); cnt[q.id] = (cnt[q.id] || 0) + 1; return q;
    });
    h.uid = Math.max(Math.floor(hqNum(h.uid, 1, 1e9, 1)), mx + 1);
    for (const p of h.placed) if (!p.u) p.u = h.uid++;
    for (const k in cnt) if ((h.own[k] || 0) < cnt[k]) h.own[k] = cnt[k];   // a placed piece is always owned
    h.name = hqCleanName(h.name) || 'My Hideout';
    if (!hqO(h.intro)) h.intro = { step: 0, caches: {} };
    if (h.intro.step !== 'done') h.intro.step = hqInt(h.intro.step, 0, 4, 0);
    if (!hqO(h.intro.caches)) h.intro.caches = {}; for (const k in h.intro.caches) if (!HQ_INTRO.caches.some(c => c.key === k)) delete h.intro.caches[k]; else h.intro.caches[k] = 1;
    for (const k in h.mis) if (!HQ_MSBY[k] || !isFinite(h.mis[k])) delete h.mis[k];
    for (const k in h.got) if (!h.mis[k] || !isFinite(h.got[k])) delete h.got[k];
    for (const k in h.prog) { const v = +h.prog[k]; if (!isFinite(v) || v < 0) delete h.prog[k]; else h.prog[k] = v; }
    h.titles = [...new Set(h.titles)].filter(t => typeof t === 'string' && hqTitleName(t));
    if (!h.titles.includes(h.title)) h.title = null;
    const pool = hqPoolBy(); for (const k in h.res) { const v = h.res[k]; if (!pool[k] || !hqO(v)) { delete h.res[k]; continue; } h.res[k] = { home: v.home == null ? null : Math.floor(+v.home) || null, t: hqNum(v.t, 0, 9e15, 0) }; }
    const a = h.act; a.hoops = hqNum(a.hoops, 0, 1e9, 0); a.pool = hqNum(a.pool, 0, 1e9, 0); if (!hqO(a.arcade)) a.arcade = {}; for (const k in a.arcade) if (!isFinite(a.arcade[k])) delete a.arcade[k];
    if (!Array.isArray(a.garden)) a.garden = []; a.garden = a.garden.filter(hqO);
    const st = h.set; for (const k in st) if (!(k in d.set)) delete st[k];
    for (const k of ['grid', 'zombies', 'sfx']) st[k] = st[k] !== false;
    st.time = st.time === null || st.time === undefined || !isFinite(st.time) ? null : hqNum(st.time, 0, 24, 12);
    if (!/^#[0-9a-f]{6}$/i.test(st.lights)) st.lights = d.set.lights; st.story = hqInt(st.story, 0, 3, 3);
    for (const k in d.stat) h.stat[k] = Math.floor(hqNum(h.stat[k], 0, 1e12, 0));
    for (const k in h.sea) if (!HQ_IBY[k] || !isFinite(h.sea[k])) delete h.sea[k];
    if (!hqO(h.legacy)) h.legacy = null; else h.legacy = { tier: hqInt(h.legacy.tier, 1, 10, 1), at: hqNum(h.legacy.at, 0, 9e15, 0) };
    for (const k in h.troph) if (!ACBY[k]) delete h.troph[k];
    h.fort = h.fort ? 1 : 0; h.fortMsg = h.fortMsg ? 1 : 0; h.fortRef = Math.floor(hqNum(h.fortRef, 0, 1e9, 0)); h.fortN = Math.floor(hqNum(h.fortN, 0, 1e9, 0));
    h.stage = hqInt(h.stage, 0, HQ_STAGES.length - 1, 0);
    const df = h.def; for (const k of ['wins', 'best', 'weekWins', 'played']) df[k] = Math.floor(hqNum(df[k], 0, 1e9, 0)); df.last = hqNum(df.last, 0, 9e15, 0);
    df.weekKey = typeof df.weekKey === 'string' && /^\d{4}-W\d{2}$/.test(df.weekKey) ? df.weekKey : ''; for (const k in df) if (!(k in d.def)) delete df[k];
    if (h.v < HQ_V) h.v = HQ_V;
    HQK.ver++; HQK.pre = null;
    hqHouse(h, true);
  }
  function hqS() { if (!S) return null; if (!hqO(S.hq) || !(+S.hq.v >= HQ_V)) hqFix(S); return S.hq; }
  // persist now (through the game's own save and its deb-save-backup copy); during a run the run's end saves it
  function hqSave() { if (K.state === 'play' && GS && !GS.ended) { HQK.unsaved = true; return; } HQK.unsaved = false; try { persist(); } catch (e) {} }
  // LIFE writes S.hq.act itself (bests, the garden): this checks it and saves
  function hqActSave() { const h = hqS(); if (!h) return; const a = h.act; if (!hqO(a.arcade)) a.arcade = {}; if (!Array.isArray(a.garden)) a.garden = []; a.hoops = hqNum(a.hoops, 0, 1e9, 0); a.pool = hqNum(a.pool, 0, 1e9, 0); hqMisCheck(); hqSave(); }

  /* ---------- events ---------- */
  function hqOn(name, fn) { (HQK.ls[name] || (HQK.ls[name] = [])).push(fn); }
  function hqEvent(name, data) { for (const fn of HQK.ls[name] || []) try { fn(data); } catch (e) { console.error('[HQ] ' + name, e); } }
  // a short message: the headquarters' toast while it is open, the game's card otherwise
  function hqNote(title, sub, col, kind) {
    try { if (HQ.on && typeof hqToast === 'function') { hqToast(sub ? title + ': ' + sub : title, kind === 'mission' ? 'tick' : kind === 'resident' ? 'heart' : 'star'); return; } } catch (e) {}
    try { asMenu(() => notify({ kind: kind === 'resident' ? 'mission' : kind || 'info', title, sub: sub || '', col: col || '#ff4d6d' })); } catch (e) {}
  }

  /* ---------- Red Gems ---------- */
  const hqGems = () => (hqS() || { gems: 0 }).gems;
  const HQ_GEMSRC = { cache: 'City cache', intro: 'Your plot', mission: 'Mission', level: 'Level up', achievement: 'Achievement', challenge: 'Challenge', collectible: 'Collectible',
    secret: 'Secret', district: 'New district', record: 'Personal best', season: 'Seasonal challenge', hq: 'HQ mission', garden: 'Harvest', rank: 'Prestige rank', test: 'Test',
    defence: 'Defence won', stage: 'Fortress stage', milestone: 'Fortress milestone', weekly: 'Weekly defence goal' };
  // adds n gems, once per key (a key already in the ledger pays nothing); returns the amount added
  function hqGemAdd(n, src = 'hq', key) {
    const h = hqS(); n = Math.floor(+n); if (!h || !(n > 0)) return 0;
    if (key) { if (h.ledger[key]) return 0; h.ledger[key] = 1; }
    h.gems = Math.min(1e9, h.gems + n); h.gemLife = Math.min(1e9, h.gemLife + n);
    HQK.dirty = true; hqSave(); hqEvent('gems', { n, src, total: h.gems });
    try {
      if (typeof hqGemFx === 'function') hqGemFx(n, src);
      else if (K.state === 'play' && GS && GS.pops && GS.pl) { if (src !== 'cache') GS.pops.push({ x: GS.pl.x, y: GS.pl.y - 30, s: '+' + n + ' RED GEM' + (n > 1 ? 'S' : ''), c: '#ff4d6d', t: 0, big: n >= 20 }); }
      else hqNote('+' + n + ' RED GEM' + (n > 1 ? 'S' : ''), HQ_GEMSRC[src] || '', '#ff4d6d', 'coll');
    } catch (e) {}
    return n;
  }
  // spends n gems on something outside the headquarters (the shop's gem guns): false if there are not enough
  function hqGemSpend(n, why) {
    const h = hqS(); n = Math.floor(+n); if (!h || !(n > 0) || h.gems < n) return false;
    h.gems -= n; h.gemSpent += n; HQK.dirty = true; hqSave(); hqEvent('spend', { n, why: why || '', total: h.gems }); return true;
  }
  // the city's gem sources (one-line hooks in 72-meta.js and 73-season.js). Cut again in the scarce-gems update: a
  // typical 5-minute run now brings 1-3 Red Gems in all, so 60 gems is a lot. Achievements pay 1 (2 for the biggest),
  // level ups 1-3, the rest small single digits; only the hard daily challenges pay (easy/medium ones pay cash and XP)
  function hqEarn(kind, a, b, c) {
    try {
      if (!S || K.bot && !(typeof MENU !== 'undefined' && MENU)) return 0;
      switch (kind) {
        case 'lvl': return hqGemAdd((+a || 0) >= 50 ? 3 : (+a || 0) >= 20 ? 2 : 1, 'level', 'lv:' + a);
        case 'ach': return hqGemAdd((+a.cash || 0) >= 40000 ? 2 : 1, 'achievement', 'ach:' + a.id);
        case 'ch': return a.fi !== undefined ? hqGemAdd(2, 'challenge') : a.d === 3 ? hqGemAdd(3, 'challenge') : a.d === 2 ? hqGemAdd(1, 'challenge') : 0;
        case 'mis': return a && b !== 'job' && c ? hqGemAdd(2, 'mission', 'ms:' + a.id) : R() < .2 ? hqGemAdd(1, 'mission') : 0;
        case 'col': return hqGemAdd(hqHas('col') ? 2 : 1, 'collectible', 'col:' + a);
        case 'seacol': return R() < .5 ? hqGemAdd(1, 'collectible') : 0;
        case 'secret': return hqGemAdd(3, 'secret', 'sec:' + a);
        case 'dist': return hqGemAdd(2, 'district', 'dist:' + a);
        case 'rec': return hqGemAdd(1, 'record', 'd:' + dayNum() + ':rec:' + a);
        case 'sea': return hqGemAdd(3, 'season', 'sea:' + a);
      }
    } catch (e) { console.error('[HQ] earn', kind, e); }
    return 0;
  }
  // the old materials (LIFE's garden and gifts until it moves to gems): a few gems instead
  function hqMatAdd(id, n, src) { n = Math.floor(+n); if (!(n > 0)) return 0; hqGemAdd(Math.max(1, Math.round(n / 40)), src === 'garden' || src === 'harvest' ? 'garden' : 'hq'); return n; }

  /* ---------- buying ---------- */
  const hqPrice = id => { const it = HQ_IBY[id]; return it ? it.gem || 0 : 0; };
  const hqOwned = id => (hqS().own[id] || 0);
  const hqPlacedN = id => { let n = 0; for (const p of hqS().placed) if (p.id === id) n++; return n; };
  const hqStored = id => hqOwned(id) - hqPlacedN(id);
  function hqSeasonNow(name) { const s = hqSeason(); return s.base === name || s.fest === name; }
  const HQ_SEAN = { winter: 'Winter', spring: 'Spring', summer: 'Summer', fall: 'Fall', christmas: 'Christmas', halloween: 'Halloween' };
  // null if it can be bought now, else { why, text }
  function hqLocked(id) {
    const it = HQ_IBY[id], h = hqS(); if (!it) return { why: 'how', text: 'Not available' };
    if (it.ret) return { why: 'how', text: 'No longer sold' };
    if (it.hide) return { why: 'how', text: 'Upgrade only' };
    if ((it.stage || 0) > hqStageNow(h)) return { why: 'stage', text: 'Unlocks at the stage ' + HQ_STAGES[it.stage].n };
    if (it.fort === 'heli' && hqHeliOwned(h) >= HQ_HELIMAX) return { why: 'max', text: 'At most ' + HQ_HELIMAX + ' helicopters' };
    if (it.how) {
      const [k, v] = it.how.split(':');
      if (k === 'rank') return { why: 'rank', text: 'Reach the prestige rank ' + (HQ_RANKS[+v] || { n: v }).n };
      if (k === 'mis') return { why: 'how', text: 'Reward: ' + (HQ_MSBY[v] ? HQ_MSBY[v].n + ' (' + HQ_MSBY[v].t + ')' : 'an HQ mission') };
      if (k === 'ach') return { why: 'how', text: 'Reward: the achievement ' + (ACBY[v] ? ACBY[v].name : v) };
      return { why: 'how', text: 'A special reward' };
    }
    if (!it.gem) return { why: 'how', text: 'Not sold' };
    if ((it.exp || 1) > h.land) return { why: 'land', text: 'Unlocks at ' + HQ_LAND[(it.exp || 1) - 1].n };
    if (it.sea && !h.sea[id] && !hqSeasonNow(it.sea)) return { why: 'season', text: 'Sold in ' + (HQ_SEAN[it.sea] || it.sea) + ' (yours for good once bought)' };
    return null;
  }
  // the highest fortress stage reached (kept even if the score drops) and the helicopters owned (every level)
  const hqStageNow = (h = hqS()) => Math.max(+h.stage || 0, hqFortStage(h).i);
  const hqHeliOwned = (h = hqS()) => { let n = 0; for (const k in h.own) { const it = HQ_IBY[k]; if (it && it.fort === 'heli') n += h.own[k]; } return n; };
  // { ok, why: 'gems' | 'locked' | 'busy', need }
  function hqCanBuy(id, n = 1) {
    n = Math.max(1, Math.floor(+n) || 1); const h = hqS(), cost = hqPrice(id) * n;
    if (hqLocked(id)) return { ok: false, why: 'locked', need: 0 };
    if (HQ_IBY[id].fort === 'heli' && hqHeliOwned(h) + n > HQ_HELIMAX) return { ok: false, why: 'locked', need: 0 };
    if ((HQK.cd['buy:' + id] || 0) > Date.now()) return { ok: false, why: 'busy', need: 0 };
    if (h.gems < cost) return { ok: false, why: 'gems', need: cost - h.gems };
    return { ok: true, why: '', need: 0 };
  }
  // pays, own += n, saves, fires 'buy'. A second identical purchase within 600 ms is refused (the duplicate-transaction guard)
  function hqBuy(id, n = 1) {
    n = Math.max(1, Math.min(999, Math.floor(+n) || 1));
    if (!hqCanBuy(id, n).ok) return false;
    const h = hqS(), it = HQ_IBY[id], cost = hqPrice(id) * n;
    HQK.cd['buy:' + id] = Date.now() + 600;
    h.gems -= cost; h.gemSpent += cost; h.own[id] = (h.own[id] || 0) + n; h.stat.bought += n;
    if (it.sea && !h.sea[id]) h.sea[id] = Date.now();
    hqTrack('buy', n); hqTrack('buy_' + it.cat, n);
    hqSave(); hqEvent('buy', { id, n }); hqStageCheck(); hqMisCheck(); return true;
  }
  // a free piece (a reward)
  function hqGive(id, why) {
    const h = hqS(), it = HQ_IBY[id]; if (!it || it.ret) return false; h.own[id] = (h.own[id] || 0) + 1; if (it.sea && !h.sea[id]) h.sea[id] = Date.now();
    if (why !== 'quiet') hqNote('NEW PIECE', it.n + (why ? ' · ' + why : ''), '#4dfcff');
    hqSave(); hqEvent('buy', { id, n: 1, gift: true }); return true;
  }

  /* ---------- land ---------- */
  const hqLand = (l = hqS().land) => HQ_LAND[Math.max(1, Math.min(HQ_LAND.length, l)) - 1];
  const hqLandHalf = (l) => hqLand(l).s / 2;
  function hqExpandInfo() {
    const h = hqS(), next = HQ_LAND[h.land] || null; if (!next) return { next: null, gem: 0, can: false, why: 'max' };
    const busy = (HQK.cd.expand || 0) > Date.now();
    return { next, gem: next.gem, can: !busy && h.gems >= next.gem, why: busy ? 'busy' : h.gems >= next.gem ? '' : 'gems', need: Math.max(0, next.gem - h.gems) };
  }
  function hqExpand() {
    const e = hqExpandInfo(); if (!e.can) return false;
    const h = hqS(); HQK.cd.expand = Date.now() + 1500;
    h.gems -= e.gem; h.gemSpent += e.gem; h.land = e.next.l; h.stat.expands++; HQK.ver++;
    hqTrack('expand'); hqSave(); hqEvent('expand', { l: h.land }); hqAfter(); return true;
  }

  /* ---------- geometry: footprints (oriented rectangles in cells) ---------- */
  // { cx, cz, hw, hd, a, c, s, corners } — local x turns to (c, -s), local z (the front) to (s, c): rotation.y = r * PI / 4
  function hqFoot(o) {
    const it = HQ_IBY[o.id] || { w: 1, d: 1 }, a = (((Math.round(+o.r) || 0) % 8) + 8) % 8 * Math.PI / 4;
    let c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) < 1e-9) c = 0; if (Math.abs(s) < 1e-9) s = 0;
    const hw = it.w / 2, hd = it.d / 2, cx = +o.x || 0, cz = +o.z || 0, P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    return { cx, cz, hw, hd, a, c, s, corners: [P(-hw, -hd), P(hw, -hd), P(hw, hd), P(-hw, hd)] };
  }
  const hqBB = f => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of f.corners) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; } return [a, b, c, d]; };
  // the area two convex quads share (Sutherland–Hodgman)
  function hqArea(A, B) {
    let P = A.corners;
    for (let i = 0; i < 4 && P.length; i++) {
      const [ax, az] = B.corners[i], [bx, bz] = B.corners[(i + 1) % 4], side = (x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax), Q = [];
      const sg = side(B.corners[(i + 2) % 4][0], B.corners[(i + 2) % 4][1]) >= 0 ? 1 : -1;
      for (let j = 0; j < P.length; j++) {
        const p = P[j], q = P[(j + 1) % P.length], sp = side(p[0], p[1]) * sg, sq = side(q[0], q[1]) * sg;
        if (sp >= 0) Q.push(p);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); Q.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
      P = Q;
    }
    let s = 0; for (let j = 0; j < P.length; j++) { const p = P[j], q = P[(j + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }
    return Math.abs(s) / 2;
  }
  const hqInside = (f, x, z, m = 0) => { const dx = x - f.cx, dz = z - f.cz, lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; return Math.abs(lx) <= f.hw + m && Math.abs(lz) <= f.hd + m; };
  // the gap between two footprints (0 when they overlap or touch)
  function hqGap(A, B) {
    if (hqArea(A, B) > 1e-6) return 0;
    const ps = (p, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], L = vx * vx + vz * vz, t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / L)) : 0; return Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t); };
    let m = 1e9; for (const [P, Q] of [[A, B], [B, A]]) for (const p of P.corners) for (let i = 0; i < 4; i++) m = Math.min(m, ps(p, Q.corners[i], Q.corners[(i + 1) % 4]));
    return m;
  }
  // the spatial hash of placed pieces (buckets of 4 cells), rebuilt when the placed list changes
  const HQ_BK = 4;
  function hqIndex() {
    if (HQK.ix && HQK.ixv === HQK.ver) return HQK.ix;
    const ix = new Map(), h = hqS();
    for (const o of h.placed) {
      const it = HQ_IBY[o.id]; if (!it) continue; const f = hqFoot(o), bb = hqBB(f), e = { o, it, f, bb };
      for (let i = Math.floor(bb[0] / HQ_BK); i <= Math.floor(bb[2] / HQ_BK); i++) for (let j = Math.floor(bb[1] / HQ_BK); j <= Math.floor(bb[3] / HQ_BK); j++) {
        const k = i * 4096 + j; let L = ix.get(k); if (!L) ix.set(k, L = []); L.push(e);
      }
    }
    HQK.ix = ix; HQK.ixv = HQK.ver; return ix;
  }
  // the placed pieces near a box (each once)
  function hqNear(bb, m = 0.3) {
    const ix = hqIndex(), out = [], seen = new Set();
    for (let i = Math.floor((bb[0] - m) / HQ_BK); i <= Math.floor((bb[2] + m) / HQ_BK); i++) for (let j = Math.floor((bb[1] - m) / HQ_BK); j <= Math.floor((bb[3] + m) / HQ_BK); j++) {
      const L = ix.get(i * 4096 + j); if (L) for (const e of L) if (!seen.has(e)) { seen.add(e); if (e.bb[0] <= bb[2] + m && e.bb[2] >= bb[0] - m && e.bb[1] <= bb[3] + m && e.bb[3] >= bb[1] - m) out.push(e); }
    }
    return out;
  }
  const HQ_OK = { ok: true, why: '' }, hqNo = why => ({ ok: false, why });
  // walls and gates against each other: perpendicular ones never conflict (corners, T and X joints); collinear ones only when
  // their spans overlap. a / b: { o, it } (the axis is x for r 0/4, z for r 2/6)
  function hqWallHit(a, b) {
    const ax = (((Math.round(+a.r) || 0) % 4) + 4) % 4 < 2, bx = (((Math.round(+b.r) || 0) % 4) + 4) % 4 < 2;
    if (ax !== bx) return false;
    const along = ax ? Math.abs(a.x - b.x) : Math.abs(a.z - b.z), perp = ax ? Math.abs(a.z - b.z) : Math.abs(a.x - b.x);
    return along < 1.95 && perp < 0.3;
  }
  // a wall or gate's two end nodes [[x, z], [x, z]] (where the world draws the posts)
  function hqWallEnds(o) { const ax = (((Math.round(+o.r) || 0) % 4) + 4) % 4 < 2; return ax ? [[o.x - 1, o.z], [o.x + 1, o.z]] : [[o.x, o.z - 1], [o.x, o.z + 1]]; }
  // can this piece stand here? { ok, why }: why 'land' | 'overlap' | 'support' | 'wall' | 'story' | 'locked' | 'max' (helicopters). opts.ignore: the u being moved
  function hqValid(o, opts) {
    const it = o && HQ_IBY[o.id]; if (!it || !isFinite(o.x) || !isFinite(o.z)) return hqNo('locked');
    const y = Math.round(+o.y || 0), ign = opts && opts.ignore; if (y < 0 || y > 3) return hqNo('story');
    const wl = hqWallF(it); if (wl && (((Math.round(+o.r) || 0) % 2) !== 0)) return hqNo('overlap');
    if (it.fort === 'heli') { let n = 0; for (const p of hqS().placed) if (p.u !== ign && (HQ_IBY[p.id] || {}).fort === 'heli') n++; if (n >= HQ_HELIMAX) return hqNo('max'); }
    if (y > 0 && hqGround0(it)) return hqNo('story');
    if (it.up && y === 0) return hqNo('story');
    const f = hqFoot(o), half = hqLandHalf() + 1e-6, bb = hqBB(f);
    if (bb[0] < -half || bb[1] < -half || bb[2] > half || bb[3] > half) return hqNo('land');
    const near = hqNear(bb, 0.4), thin = hqThin(it), blocksUp = it.bp ? Math.max(1, it.st || 0) : 0;
    let wall = it.cls !== 'hang', sup = y === 0 || it.cls === 'hang';
    const back = it.cls === 'hang' ? [f.cx - f.s * (f.hd + 0.1), f.cz - f.c * (f.hd + 0.1)] : null;
    for (const e of near) {
      if (e.o.u === ign) continue; const q = e.it, qy = e.o.y;
      // walls and gates against each other: their own rule
      if (wl && hqWallF(q)) { if (qy === y && hqWallHit(o, e.o)) return hqNo('overlap'); continue; }
      // collisions: the same layer and story; a building also blocks solids and hangs on every story below max(1, st)
      let hit = false;
      if (q.cls === it.cls && qy === y) hit = true;
      else if (q.bp && qy === 0 && (it.cls === 'solid' || it.cls === 'hang') && y < Math.max(1, q.st || 0)) hit = true;
      else if (blocksUp && y === 0 && (q.cls === 'solid' || q.cls === 'hang') && qy < blocksUp) hit = true;
      if (hit) { const A = hqArea(f, e.f); if (A > (thin && hqThin(q) && it.cls === q.cls && qy === y ? 0.2 : 0.02)) return hqNo('overlap'); }
      // what holds it up (stories above the ground)
      if (!sup) {
        if (it.up) { if ((qy === y - 1 && q.sup) || (qy === y && q.cls === 'ground')) { if (hqGap(f, e.f) <= 0.15) sup = true; } }
        else if (it.sup) { if ((qy === y - 1 && q.sup && hqArea(f, e.f) > 1e-4) || (qy === y && q.cls === 'ground' && hqInside(e.f, f.cx, f.cz, 0.05))) sup = true; }
        else if (qy === y && q.cls === 'ground' && hqInside(e.f, f.cx, f.cz, 0.05)) sup = true;
      }
      // a hanging piece needs a wall right behind it
      if (!wall && qy === y && q.sup && hqInside(e.f, back[0], back[1], 0.2)) wall = true;
    }
    if (!wall) return hqNo('wall');
    if (!sup) return hqNo('support');
    return HQ_OK;
  }
  // the height in units a piece stands at: its story, plus the lift of a foundation under its centre
  function hqBaseY(o) {
    const it = HQ_IBY[o.id], y = Math.round(+o.y || 0); let lift = 0;
    if (it && it.cls !== 'base') for (const e of hqNear([o.x, o.z, o.x, o.z], 0.05)) if (e.it.cls === 'base' && e.o.y === 0 && e.o.u !== o.u && hqInside(e.f, o.x, o.z, 0.01)) lift = Math.max(lift, e.it.lift || 0);
    return (y * HQ_STORY + lift) * HQ_CELL;
  }
  // grid snap (setting on): rotation in quarter turns and a footprint edge on the half-cell grid; off: 0.1 cells and 45°.
  // Walls and gates always snap: quarter turns, the centre on a whole cell node so both ends sit on grid nodes
  function hqSnap(o) {
    const it = HQ_IBY[o.id]; if (!it) return o; const g = hqS().set.grid, q = Object.assign({}, o);
    q.r = ((Math.round(+q.r) || 0) % 8 + 8) % 8;
    if (hqWallF(it)) { if (q.r % 2) q.r = (q.r + 1) % 8; q.x = Math.round(+q.x || 0); q.z = Math.round(+q.z || 0); return q; }
    if (g && q.r % 2) q.r = (q.r + 1) % 8;
    if (g) { const sw = q.r % 4 === 2, w = sw ? it.d : it.w, d = sw ? it.w : it.d; q.x = Math.round((q.x - w / 2) * 2) / 2 + w / 2; q.z = Math.round((q.z - d / 2) * 2) / 2 + d / 2; }
    else { q.x = Math.round(q.x * 10) / 10; q.z = Math.round(q.z * 10) / 10; }
    q.x = Math.round(q.x * 100) / 100; q.z = Math.round(q.z * 100) / 100; return q;
  }

  /* ---------- placing ---------- */
  const hqObj = u => hqS().placed.find(p => p.u === u) || null;
  const hqNorm = (o, it) => { const q = { x: Math.round(+o.x * 100) / 100, z: Math.round(+o.z * 100) / 100, y: hqInt(o.y, 0, 3, 0), r: ((Math.round(+o.r) || 0) % 8 + 8) % 8, c: hqInt(o.c, 0, Math.max(0, (it.cols || []).length - 1), 0) };
    if (hqWallF(it)) { q.x = Math.round(q.x); q.z = Math.round(q.z); if (q.r % 2) q.r = (q.r + 1) % 8; q.y = 0; } return q; };
  // { id, x, z, y, r, c } from storage onto the plot: the saved object (with u), or null
  function hqPlace(o) {
    const h = hqS(), it = o && HQ_IBY[o.id]; if (!it || hqStored(o.id) < 1 || !isFinite(o.x) || !isFinite(o.z)) return null;
    const p = Object.assign({ u: h.uid, id: o.id }, hqNorm(o, it)); if (!hqValid(p).ok) return null;
    h.uid++; h.placed.push(p); h.stat.placed++; HQK.ver++;
    hqTrack('place'); hqTrack('place_' + it.cat); if (it.sub) hqTrack('place_' + it.sub); if (it.fort) hqTrack('fort_' + it.fort);
    hqEvent('place', p);
    const ms = HQ_MILE[it.fort]; if (ms && !h.ledger['fm:' + it.fort]) { const g = hqGemAdd(ms[0], 'milestone', 'fm:' + it.fort); if (g) hqNote('FORTRESS MILESTONE', ms[1] + ' · +' + g + ' Red Gem' + (g > 1 ? 's' : ''), '#ffc531', 'mission'); }
    hqAfter(); hqSave(); return p;
  }
  function hqMove(u, to) {
    const h = hqS(), p = h.placed.find(q => q.u === u); if (!p || !hqO(to)) return false; const it = HQ_IBY[p.id];
    const q = Object.assign({}, p, hqNorm(Object.assign({}, p, to), it)); q.u = u;
    if (!isFinite(q.x) || !isFinite(q.z) || !hqValid(q, { ignore: u }).ok) return false;
    Object.assign(p, q); HQK.ver++; hqTrack('move'); hqEvent('move', p); hqAfter(); hqSave(); return true;
  }
  function hqStore(u) {
    const h = hqS(), i = h.placed.findIndex(q => q.u === u); if (i < 0) return false;
    const p = h.placed.splice(i, 1)[0]; HQK.ver++; if (HQ.sel === u) HQ.sel = null;
    hqTrack('store'); hqEvent('store', p); hqAfter(); hqSave(); return true;
  }
  // one-time gems for the first piece of a kind placed (ledger 'fm:<fort>')
  const HQ_MILE = { wall: [1, 'First wall up'], gate: [1, 'First gate hung'], def: [2, 'First defence manned'], heli: [5, 'First helicopter on the pad'] };
  // take a piece down and sell it back for half the gems sunk into it (cum: an upgraded piece counts its upgrades), rounded down;
  // retired pieces and pieces with no price can't be sold
  const hqSellPrice = id => { const it = HQ_IBY[id]; if (!it || it.ret) return 0; return Math.max(0, Math.floor((it.cum || it.gem || 0) / 2)); };
  function hqSell(u) {
    const h = hqS(), i = h.placed.findIndex(q => q.u === u); if (i < 0) return 0;
    const id = h.placed[i].id, back = hqSellPrice(id); if (!back || !(h.own[id] > 0)) return 0;
    h.placed.splice(i, 1); h.own[id]--; if (!h.own[id]) delete h.own[id];
    h.gems = Math.min(1e9, h.gems + back); HQK.ver++; if (HQ.sel === u) HQ.sel = null;
    hqTrack('sell'); hqEvent('sell', { id, n: back, total: h.gems }); hqEvent('gems', { n: back, src: 'sell', total: h.gems }); hqAfter(); hqSave(); return back;
  }
  function hqRecolor(u, c) {
    const p = hqObj(u), it = p && HQ_IBY[p.id]; if (!p || !it || !(it.cols && it.cols.length > 1)) return false;
    c = Math.floor(+c); if (!(c >= 0 && c < it.cols.length) || c === p.c) return false;
    p.c = c; hqTrack('recolor'); hqEvent('recolor', p); hqMisCheck(); hqSave(); return true;
  }
  // after anything on the plot changed: homes, the intro, fortress stages, prestige ranks, missions
  function hqAfter() { hqHouse(); hqIntroCheck(); hqStageCheck(); hqRankCheck(); hqMisCheck(); }

  /* ---------- upgrading: a chain piece (placed or in storage) becomes its next level where it stands ---------- */
  // { next: the next id or null, cost: gems, stage: the stage the next level needs, max: true at the top }
  function hqUpInfo(id) {
    const it = HQ_IBY[id], nx = it && it.upTo && HQ_IBY[it.upTo];
    return nx ? { next: nx.id, cost: it.upGem || Math.max(1, (nx.gem || 0) - (it.gem || 0)), stage: nx.stage || 0, max: false } : { next: null, cost: 0, stage: 0, max: true };
  }
  // u: a placed piece's u, or an item id (upgrades one of that piece in storage). { ok, why: 'max' | 'stage' | 'gems' | 'busy' | 'none', id, cost }
  function hqUpgrade(u) {
    const h = hqS(), p = typeof u === 'string' ? null : hqObj(+u), id = p ? p.id : typeof u === 'string' ? u : null, it = id && HQ_IBY[id];
    if (!it || it.ret || (!p && hqStored(id) < 1)) return { ok: false, why: 'none', id, cost: 0 };
    const U = hqUpInfo(id); if (U.max) return { ok: false, why: 'max', id, cost: 0 };
    if (U.stage > hqStageNow(h)) return { ok: false, why: 'stage', id: U.next, cost: U.cost };
    if (h.gems < U.cost) return { ok: false, why: 'gems', id: U.next, cost: U.cost };
    const ck = 'up:' + (p ? p.u : id); if ((HQK.cd[ck] || 0) > Date.now()) return { ok: false, why: 'busy', id: U.next, cost: U.cost };
    HQK.cd[ck] = Date.now() + 600;
    h.gems -= U.cost; h.gemSpent += U.cost; h.stat.upgrades = (h.stat.upgrades || 0) + 1;
    h.own[id] = Math.max(0, (h.own[id] || 0) - 1); if (!h.own[id]) delete h.own[id]; h.own[U.next] = (h.own[U.next] || 0) + 1;
    if (p) { p.id = U.next; const nx = HQ_IBY[U.next]; p.c = Math.min(p.c || 0, Math.max(0, (nx.cols || []).length - 1)); HQK.ver++; }
    hqTrack('upgrade'); hqEvent('upgrade', { u: p ? p.u : null, id: U.next, from: id, cost: U.cost }); hqEvent('spend', { n: U.cost, why: 'upgrade', total: h.gems });
    hqAfter(); hqSave(); return { ok: true, why: '', id: U.next, cost: U.cost };
  }

  /* ---------- the fortress: stages, pieces, defence rewards ---------- */
  // { i, n, score, need (next threshold or null), next (name or null) }
  function hqFortStage(h = hqS()) {
    let score = 0; if (!h) return { i: 0, n: HQ_STAGES[0].n, score: 0, need: HQ_STAGES[1].need, next: HQ_STAGES[1].n };
    for (const k in h.own) { const it = HQ_IBY[k]; if (it && it.fort && !it.ret) score += (it.cum || it.gem || 0) * (+h.own[k] || 0); }
    const L = HQ_LAND[Math.max(1, Math.min(HQ_LAND.length, h.land | 0 || 1)) - 1]; score += (L && L.fp) || 0;
    let i = 0; while (i + 1 < HQ_STAGES.length && score >= HQ_STAGES[i + 1].need) i++;
    const nx = HQ_STAGES[i + 1] || null; return { i, n: HQ_STAGES[i].n, score, need: nx ? nx.need : null, next: nx ? nx.n : null };
  }
  // pays each stage's gems once (ledger 'stage:<i>'), keeps h.stage at the highest reached, fires 'stage'
  function hqStageCheck() {
    const h = hqS(); if (!h) return; const F = hqFortStage(h);
    for (let i = 1; i <= F.i; i++) {
      if (i > h.stage) h.stage = i;
      if (h.ledger['stage:' + i]) continue;
      hqGemAdd(HQ_STAGES[i].gem || 0, 'stage', 'stage:' + i); h.ledger['stage:' + i] = 1;
      hqNote('FORTRESS STAGE', HQ_STAGES[i].n + ' · +' + (HQ_STAGES[i].gem || 0) + ' Red Gems', '#ffc531', 'mission');
      hqEvent('stage', { i, n: HQ_STAGES[i].n }); hqSave();
    }
  }
  // placed pieces of a fort kind: [{ o, it }] ('def+heli': everything that shoots, i.e. has def)
  function hqFortItems(kind) {
    const out = []; for (const o of hqS().placed) { const it = HQ_IBY[o.id]; if (it && (kind === 'def+heli' ? !!it.def : !kind ? !!it.fort : it.fort === kind)) out.push({ o, it }); } return out;
  }
  // the ISO week, 'YYYY-Www'
  function hqWeekKey(t = Date.now()) {
    const d = new Date(t); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const y = d.getUTCFullYear(), w = Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7); return y + '-W' + String(w).padStart(2, '0');
  }
  const HQ_DEFWIN = 216e5, HQ_WEEKN = 3;   // a win pays at most once per 6 hours; 3 wins in an ISO week pay the weekly bonus once
  // ms left until a defence win pays gems again (0: the next win pays)
  function hqDefCool() { const h = hqS(); if (!h) return 0; const w = Math.floor(Date.now() / HQ_DEFWIN); return h.ledger['dfe:' + w] ? Math.max(0, (w + 1) * HQ_DEFWIN - Date.now()) : 0; }
  // this week's goal: { wins, need, paid, key }
  function hqDefWeek() { const h = hqS(), k = hqWeekKey(), d = h.def; return { wins: d.weekKey === k ? d.weekWins : 0, need: HQ_WEEKN, paid: !!h.ledger['wk:' + k], key: k }; }
  // a defence event ended (96c-hq-fort.js): res { win, waves, kills, boss }. Records h.def; on a win pays 2 (+1 boss beaten,
  // +1 with a Radio Mast placed) once per 6 hours, and +2 once a week on the 3rd win of the ISO week. Returns the gems paid
  function hqDefReward(res) {
    const h = hqS(); if (!h || !hqO(res)) return 0; const d = h.def, now = Date.now(), wk = hqWeekKey(now);
    const win = !!res.win, waves = hqInt(res.waves, 0, 99, 0), kills = hqInt(res.kills, 0, 1e6, 0);
    d.played++; d.last = now; d.best = Math.max(d.best, waves); hqTrack('defplay');
    if (d.weekKey !== wk) { d.weekKey = wk; d.weekWins = 0; }
    let g = 0;
    if (win) {
      d.wins++; d.weekWins++; hqTrack('defwin');
      const key = 'dfe:' + Math.floor(now / HQ_DEFWIN);
      if (!h.ledger[key]) g += hqGemAdd(2 + (res.boss ? 1 : 0) + (hqFortItems('struct').some(q => q.o.id === 'st_radio') ? 1 : 0), 'defence', key);
      if (d.weekWins >= HQ_WEEKN && !h.ledger['wk:' + wk]) g += hqGemAdd(2, 'weekly', 'wk:' + wk);
      hqEvent('defwin', { waves, kills, boss: !!res.boss, gems: g });
    }
    hqEvent('defend', { win, waves, kills, boss: !!res.boss, gems: g }); hqMisCheck(); hqSave(); return g;
  }

  /* ---------- prestige ---------- */
  // an item's worth: price and rarity, a bit more for luxury (or item.pv)
  const hqPv = it => it.pv || Math.round((3 + 3 * Math.sqrt(it.gem || 40 * it.rar + 30)) * (1 + 0.15 * (it.rar || 0)) * (1 + 0.2 * (it.lux || 0)));
  function hqPrestige() {
    const h = hqS(), key = HQK.ver + '|' + h.land + '|' + Object.keys(h.mis).length + '|' + hqResN(h);
    if (HQK.pre && HQK.prev === key) return HQK.pre;
    const cnt = {}, cats = new Set(), subs = new Set(), facs = new Set(); let quality = 0, defs = 0;
    for (const o of h.placed) {
      const it = HQ_IBY[o.id]; if (!it) continue; const k = cnt[o.id] = (cnt[o.id] || 0) + 1;
      cats.add(it.cat); if (it.fort) subs.add(it.fort); if (it.fac) facs.add(it.fac); if (it.def) defs++;
      if (k <= 8) quality += hqPv(it) / (1 + (k - 1) * 0.5);   // repeats count less and less, and not at all after 8
    }
    const parts = {
      variety: Object.keys(cnt).length * 6 + cats.size * 25 + subs.size * 5,
      quality: Math.round(quality),
      land: (h.land - 1) * 150,
      fortress: hqFortStage(h).score + facs.size * 40 + Math.min(defs, 40) * 25 + hqStageNow(h) * 300,
      residents: Math.min(hqResN(h), 150) * 25,
      achievements: Object.keys(h.mis).length * 12,
    };
    let score = 0; for (const k in parts) score += parts[k];
    let i = 0; while (i + 1 < HQ_RANKS.length && score >= HQ_RANKS[i + 1].at) i++;
    HQK.pre = { score, rank: HQ_RANKS[i], next: HQ_RANKS[i + 1] || null, parts }; HQK.prev = key; return HQK.pre;
  }
  // the highest rank ever reached (ranks are kept even if the score drops)
  function hqRankMax(h = hqS()) { let m = 0; for (let i = 1; i < HQ_RANKS.length; i++) if (h.ledger['rank:' + i]) m = i; return m; }
  function hqRankCheck() {
    if (HQK.rkBusy) return; HQK.rkBusy = true;
    try {
      const h = hqS(), p = hqPrestige();
      for (let i = 1; i <= p.rank.i; i++) {
        if (h.ledger['rank:' + i]) continue; h.ledger['rank:' + i] = 1;
        const k = HQ_ITEMS.find(it => it.how === 'rank:' + i); if (k) h.own[k.id] = (h.own[k.id] || 0) + 1;
        if (!h.titles.includes('r' + i)) h.titles.push('r' + i);
        hqNote('NEW PRESTIGE RANK', HQ_RANKS[i].n + (k ? ' · ' + k.n + ' is yours' : ''), '#ffc531', 'mission');
        hqEvent('rank', { i, item: k ? k.id : null }); if (k) hqEvent('buy', { id: k.id, n: 1, gift: true });
      }
    } finally { HQK.rkBusy = false; }
  }

  /* ---------- titles ---------- */
  const hqTitleName = id => /^r\d$/.test(id) ? (HQ_RANKS[+id.slice(1)] || {}).n || null : HQ_TITLES[id] || null;
  function hqTitle(id) { const h = hqS(); if (id !== null && !h.titles.includes(id)) return false; h.title = id; hqSave(); hqEvent('set', { title: id }); return true; }
  // the names for the game's own title list (72-meta.js titlesOf), from any save
  const hqTitleNames = s => s && hqO(s.hq) && Array.isArray(s.hq.titles) ? s.hq.titles.map(hqTitleName).filter(Boolean) : [];

  /* ---------- HQ missions and achievements ---------- */
  const HQ_EVS = new Set(['place', 'buy', 'move', 'store', 'expand', 'visit', 'driveout', 'photo', 'name', 'recolor', 'harvest', 'hoops', 'arcade', 'pool', 'wave', 'collect', 'cache', 'rescue', 'talk', 'use', 'repel', 'sell', 'upgrade', 'defwin', 'defplay']);
  for (const m of HQ_MIS) if (typeof m.val === 'string') HQ_EVS.add(m.val);
  // counts an event (city events come in through 72-meta.js track(); only the ones a mission counts are kept)
  function hqTrack(ev, n = 1, extra) {
    const h = S && hqO(S.hq) && S.hq.v >= 2 ? S.hq : null; if (!h || typeof ev !== 'string') return; n = +n; if (!isFinite(n) || n <= 0) return;
    if (!HQ_EVS.has(ev) && !/^(place|buy|sea|fort)_/.test(ev)) return;
    if (ev === 'wave') n = 1; if (ev === 'photo') h.stat.photos += n;
    h.prog[ev] = (h.prog[ev] || 0) + n; HQK.dirty = true;
    if (K.state !== 'play') hqMisCheck();
  }
  const hqMisOpen = (m, h) => !m.after || (m.after === 'intro' ? h.intro.step === 'done' : !!h.mis[m.after]);
  const hqMisVal = (m, h) => { try { return typeof m.val === 'function' ? +m.val(h, S) || 0 : h.prog[m.val] || 0; } catch (e) { return 0; } };
  function hqMisCheck() {
    const h = hqS(); if (!h) return; HQK.dirty = false;
    for (const m of HQ_MIS) {
      if (h.mis[m.id] || !hqMisOpen(m, h) || hqMisVal(m, h) < m.need) continue;
      h.mis[m.id] = Date.now();
      hqNote(m.kind === 'achievement' ? 'HQ ACHIEVEMENT' : 'HQ MISSION COMPLETE', m.n, '#ffc531', 'mission'); try { SFX('bell', { f: 523, n: 2 }); } catch (e) {}
      hqEvent('mission', { id: m.id });
    }
  }
  // filter: 'mission' | 'achievement' (that kind) | 'ready' (done, not claimed) | 'all' (every one, even closed); none: the ones open now or done
  function hqMissions(filter) {
    const h = hqS(); if (!h) return []; if (HQK.dirty) hqMisCheck();
    const out = [];
    for (const m of HQ_MIS) {
      const done = !!h.mis[m.id], got = !!h.got[m.id];
      if (filter !== 'all' && !done && (!hqMisOpen(m, h) || (m.sea && !hqSeasonNow(m.sea)))) continue;
      if ((filter === 'mission' || filter === 'achievement') && m.kind !== filter) continue;
      if (filter === 'ready' && !(done && !got)) continue;
      out.push({ id: m.id, n: m.n, text: m.t, kind: m.kind, prog: done ? m.need : Math.max(0, Math.min(m.need, Math.floor(hqMisVal(m, h)))), need: m.need, done, got,
        rew: { gems: m.rew.gems || 0, item: m.rew.item || null, title: m.rew.title || null, cos: m.rew.cos || null }, sea: m.sea || null });
    }
    return out;
  }
  // pays a finished mission once; returns the reward, or null
  function hqClaim(id) {
    if (id === 'intro') { const n = hqIntroClaim(); return n ? { gems: n } : null; }
    const h = hqS(), m = HQ_MSBY[id]; if (!m || !h.mis[id] || h.got[id] || (HQK.cd['claim:' + id] || 0) > Date.now()) return null;
    HQK.cd['claim:' + id] = Date.now() + 500; h.got[id] = Date.now(); const r = m.rew;
    if (r.gems) hqGemAdd(r.gems, 'hq', 'mis:' + id);
    if (r.item && HQ_IBY[r.item]) hqGive(r.item, 'quiet');
    if (r.title && !h.titles.includes(r.title)) h.titles.push(r.title);
    if (r.cos) try { asMenu(() => grant(r.cos)); } catch (e) {}
    hqSave(); hqEvent('claim', { id, rew: r }); return { gems: r.gems || 0, item: r.item || null, title: r.title || null, cos: r.cos || null };
  }

  /* ---------- the intro mission: from an empty lot to the first Red Gems, a wall and a tent ---------- */
  const HQ_ISTEP = [
    { id: 'arrive', n: 'Your Camp', text: 'This wasteland lot is yours now. Time to build a fortress. Look around.' },
    { id: 'caches', n: 'Red Gems', text: 'Walk over the 3 glowing gem caches on your lot.' },
    { id: 'wall', n: 'First Wall', text: 'Open Build: buy a {wall_n} ({wall} gems) and place it.' },
    { id: 'tent', n: 'Shelter', text: 'Place your free Survivor Tent from storage so a survivor can move in.' },
    { id: 'claim', n: 'Reward', text: 'Claim {gem} Red Gems. More come from city runs, missions and defending your walls.' },
  ];
  const hqIstepText = i => HQ_ISTEP[i].text.replace('{wall_n}', (HQ_IBY.fw1 || { n: 'wall' }).n).replace('{wall}', hqPrice('fw1')).replace('{gem}', HQ_INTRO.gem);
  function hqIntro() {
    const h = hqS(), st = h.intro.step, done = st === 'done', i = done ? HQ_ISTEP.length : st;
    const left = HQ_INTRO.caches.filter(c => !h.intro.caches[c.key]).length;
    const target = done ? null : i === 0 ? { x: 0, z: 0 } : i === 1 ? { caches: hqIntroCaches(), left } : i === 2 ? { id: 'fw1', gem: hqPrice('fw1'), alt: 'fg1', altGem: hqPrice('fg1') }
      : i === 3 ? { id: 'st_tent', gem: 0, stored: hqStored('st_tent') } : { gem: HQ_INTRO.gem };
    return { step: st, steps: HQ_ISTEP.map((s, k) => ({ id: s.id, n: s.n, text: hqIstepText(k), done: done || k < i })), text: done ? '' : hqIstepText(i) + (i === 1 ? ' (' + (3 - left) + '/3)' : ''), done, target };
  }
  function hqIntroCaches() { const h = hqS(); return h.intro.step === 'done' ? [] : HQ_INTRO.caches.filter(c => !h.intro.caches[c.key]).map(c => Object.assign({}, c)); }
  function hqIntroPick(key) {
    const h = hqS(), c = HQ_INTRO.caches.find(q => q.key === key); if (!c || h.intro.step === 'done' || h.intro.caches[key]) return 0;
    h.intro.caches[key] = 1; const n = hqGemAdd(c.n, 'intro', 'ic:' + key);
    hqIntroCheck(); hqSave(); return n;
  }
  // the UI says the player has seen the welcome (step 0); picking a cache does it too
  function hqIntroNext() { const h = hqS(); if (h.intro.step !== 0) return false; h.intro.step = 1; hqEvent('intro', { step: 1 }); hqIntroCheck(); hqSave(); return true; }
  function hqIntroCheck() {
    const h = hqS(), I = h.intro; if (I.step === 'done') return;
    const p = h.prog, was = I.step;
    if (I.step === 0 && Object.keys(I.caches).length) I.step = 1;
    if (I.step === 1 && HQ_INTRO.caches.every(c => I.caches[c.key])) I.step = 2;
    if (I.step === 2 && (p.fort_wall || p.fort_gate || h.placed.some(o => hqWallF(HQ_IBY[o.id])))) I.step = 3;
    if (I.step === 3 && h.placed.some(o => (HQ_IBY[o.id] || {}).cap)) I.step = 4;
    if (I.step !== was) { hqEvent('intro', { step: I.step }); hqNote('YOUR PLOT', hqIntro().text, '#ff4d6d', 'mission'); }
  }
  function hqIntroClaim() {
    const h = hqS(); if (h.intro.step !== 4) return 0;
    h.intro.step = 'done'; const n = hqGemAdd(HQ_INTRO.gem, 'intro', 'intro');
    hqSave(); hqEvent('intro', { step: 'done' }); hqMisCheck(); return n;
  }

  /* ---------- residents ---------- */
  // every possible resident: the named ones, then the townsfolk (generated the same way every time)
  function hqPoolAll() {
    if (HQK.resPool) return HQK.resPool;
    const T = HQ_TOWNSFOLK, L = HQ_RES.slice(), rnd = mulberry(90210), pk = a => a[Math.floor(rnd() * a.length)];
    for (let i = 1; i <= T.n; i++) {
      const fem = rnd() < .5, top = HQ_COL.bright.concat(HQ_COL.paint)[Math.floor(rnd() * 14)];
      L.push({ id: 't' + i, n: pk(T.first) + ' ' + pk(T.last), role: 'resident', pers: 'One of the townsfolk.', gen: 1,
        look: { skin: pk(T.skin), hair: pk(T.hair), hairStyle: fem ? pk(['bun', 'pony', 'long', 'side', 'afro']) : pk(T.style), top, legs: pk(T.legs), shoes: '#2a2a2a', hat: null, role: '' },
        lines: [pk(T.lines), pk(T.lines), pk(T.lines)] });
    }
    return HQK.resPool = L;
  }
  const HQ_RESBY = Object.fromEntries(HQ_RES.map(r => [r.id, r]));
  const hqPoolBy = () => HQK.poolBy || (HQK.poolBy = Object.fromEntries(hqPoolAll().map(r => [r.id, r])));
  const hqResN = (h = hqS()) => { let n = 0; for (const k in h.res) if (h.res[k].home != null) n++; return n; };
  function hqCapacity(h = hqS()) { let n = 0; for (const o of h.placed) { const it = HQ_IBY[o.id]; if (it && it.cap) n += it.cap; } return n; }
  // gives homes: people whose home is gone wait again; the waiting line (rescued first, by arrival) moves into free homes
  function hqHouse(h = hqS(), quiet) {
    if (!h) return; const cap = new Map(), occ = new Map(), now = Date.now(), moved = [];
    for (const o of h.placed) { const it = HQ_IBY[o.id]; if (it && it.cap) cap.set(o.u, it.cap); }
    for (const id in h.res) { const r = h.res[id]; if (r.home == null) continue; if (!cap.has(r.home) || (occ.get(r.home) || 0) >= cap.get(r.home)) r.home = null; else occ.set(r.home, (occ.get(r.home) || 0) + 1); }
    let free = 0; for (const [u, c] of cap) free += c - (occ.get(u) || 0); if (free <= 0) return;
    const line = Object.keys(h.res).filter(id => h.res[id].home == null).sort((a, b) => h.res[a].t - h.res[b].t);
    for (const r of hqPoolAll()) { if (line.length >= free) break; if (!h.res[r.id] && !r.find) line.push(r.id); }
    for (const id of line) {
      let home = null; for (const [u, c] of cap) if ((occ.get(u) || 0) < c) { home = u; break; } if (home === null) break;
      occ.set(home, (occ.get(home) || 0) + 1); h.res[id] = { home, t: h.res[id] ? h.res[id].t : now }; moved.push(id);
    }
    if (quiet) return;
    for (const id of moved) { const r = hqPoolBy()[id]; hqNote('NEW RESIDENT', r.n + ' moved in', '#7ad957', 'resident'); hqEvent('resident', { id, home: h.res[id].home }); }
  }
  const hqResOut = (r, q) => ({ id: r.id, n: r.n, role: r.role, look: r.look, pers: r.pers, home: q ? q.home : null, line: r.lines[Math.floor(Math.random() * r.lines.length)], lines: r.lines,
    fac: (HQ_ROLES[r.role] || {}).fac || null, bonus: r.bonus ? r.bonus.txt : null });
  function hqResidents() { const h = hqS(), P = hqPoolBy(), out = []; for (const id in h.res) if (h.res[id].home != null && P[id]) out.push(hqResOut(P[id], h.res[id])); return out; }
  // every resident, and where they stand: 'home' (lives here), 'waiting' (here, no home yet), 'rescue' (wave for help in the city), 'pool' (comes when there is room)
  function hqResidentPool() {
    const h = hqS(); return hqPoolAll().map(r => { const q = h.res[r.id]; return Object.assign(hqResOut(r, q), { status: q ? (q.home != null ? 'home' : 'waiting') : r.find ? 'rescue' : 'pool', find: r.find ? r.find.txt : null }); });
  }
  // is a resident with this bonus (or role, or id) living here?
  function hqHas(k) { const h = hqS(); if (!h) return false; for (const id in h.res) { if (h.res[id].home == null) continue; const r = HQ_RESBY[id]; if (r && ((r.bonus && r.bonus.k === k) || r.role === k || r.id === k)) return true; } return false; }
  function hqRescue(id) {
    const h = hqS(), r = HQ_RESBY[id]; if (!h || !r || h.res[id]) return false;
    h.res[id] = { home: null, t: Date.now() }; hqHouse(h, true); const home = h.res[id].home != null;
    hqNote('SURVIVOR RESCUED', r.n + (home ? ' moved into your town' : ' waits for a home in your town'), '#7ad957', 'resident');
    hqEvent('resident', { id, home: h.res[id].home, rescued: true }); hqTrack('rescue'); hqSave(); return true;
  }

  /* ---------- facilities, settings, the town ---------- */
  function hqFacilities(fac) { const out = []; for (const o of hqS().placed) { const it = HQ_IBY[o.id]; if (it && it.fac && (!fac || it.fac === fac)) out.push({ o, it }); } return out; }
  const hqFacN = (h, fac) => { let n = 0; for (const o of h.placed) { const it = HQ_IBY[o.id]; if (it && it.fac === fac) n++; } return n; };
  function hqSet(p) {
    const st = hqS().set, d = hqNew().set; if (!hqO(p)) return false; const ok = {};
    for (const k in p) {
      const v = p[k];
      if (k === 'grid' || k === 'zombies' || k === 'sfx') st[k] = ok[k] = !!v;
      else if (k === 'time') st.time = ok.time = v === null ? null : hqNum(v, 0, 24, 12);
      else if (k === 'lights' && /^#[0-9a-f]{6}$/i.test(v)) st.lights = ok.lights = v;
      else if (k === 'story') st.story = ok.story = hqInt(v, 0, 3, d.story);
    }
    if (!Object.keys(ok).length) return false; hqSave(); hqEvent('set', ok); return true;
  }
  const hqCleanName = s => typeof s === 'string' ? s.replace(/[\u0000-\u001f<>&"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24).trim() : '';
  function hqTownName(s) { const h = hqS(), v = hqCleanName(s); if (!v) return false; const ch = v !== h.name; h.name = v; if (ch) hqTrack('name'); hqSave(); hqEvent('set', { name: v }); return v; }
  function hqStats() {
    const h = hqS(), p = hqPrestige(); let items = 0, bp = 0; for (const k in h.own) items += h.own[k]; for (const o of h.placed) if ((HQ_IBY[o.id] || {}).fort === 'struct') bp++;
    return { items, placed: h.placed.length, buildings: bp, residents: hqResN(h), facilities: new Set(hqFacilities().map(q => q.it.fac)).size, gemsEarned: h.gemLife, gemsSpent: h.gemSpent,
      land: h.land, prestige: p.score, rank: p.rank.n, missionsDone: Object.keys(h.mis).length, photos: h.stat.photos,
      stage: hqFortStage(h).n, walls: hqFortN(h, 'wall') + hqFortN(h, 'gate'), defences: hqFortN(h, 'def'), helis: hqFortN(h, 'heli'), defWins: h.def.wins, upgrades: h.stat.upgrades || 0 };
  }
  function hqSeason() { try { return { base: seaB(), fest: seaF() || '' }; } catch (e) { return { base: 'summer', fest: '' }; } }

  /* ---------- open, close, drive out ---------- */
  // hqOpen() / hqClose() are what the buttons call: the switch happens behind the debris sweep (91d-hq-trans.js); a press
  // while one is running does nothing. hqOpen(true) / hqClose(false, true) switch at once (the test hooks).
  function hqOpen(now) {
    if (HQ.on) return true; if (!S || !(K.state === 'title' || K.state === 'over')) return false;
    if (now === true || typeof hqTrans !== 'function') return hqOpenNow();
    return hqTrans('in', hqOpenNow);
  }
  function hqOpenNow() {
    if (HQ.on) return true; if (!S || !(K.state === 'title' || K.state === 'over')) return false;
    if (K.state === 'over') { const b = document.getElementById('bMenu'); if (b) b.click(); }   // back to the title first (the save stays)
    for (const id of ['sTitle', 'sOver']) { const e = document.getElementById(id); if (e) e.hidden = true; }
    HQ.on = true; HQ.mode = 'walk'; HQ.dirty = true; HQ.busy = false; HQ.sel = null; HQ.tab = null; HQ.photo = false; HQ.story = hqS().set.story;
    hqTrack('visit'); hqHouse();
    for (const f of ['hqWorldEnter', 'hqUiEnter', 'hqLifeEnter']) hqCall(f);
    hqStageCheck(); hqRankCheck(); hqMisCheck(); hqEvent('open'); hqSave(); return true;
  }
  function hqCall(name, ...a) { try { const f = { hqWorldEnter: typeof hqWorldEnter === 'function' && hqWorldEnter, hqUiEnter: typeof hqUiEnter === 'function' && hqUiEnter, hqLifeEnter: typeof hqLifeEnter === 'function' && hqLifeEnter,
    hqWorldExit: typeof hqWorldExit === 'function' && hqWorldExit, hqUiExit: typeof hqUiExit === 'function' && hqUiExit, hqLifeExit: typeof hqLifeExit === 'function' && hqLifeExit }[name]; if (f) f(...a); } catch (e) { console.error('[HQ] ' + name, e); } }
  function hqClose(quiet, now) {
    if (!HQ.on) return false;
    if (quiet || now === true || typeof hqTrans !== 'function') return hqCloseNow(quiet);
    return hqTrans('out', () => hqCloseNow());
  }
  function hqCloseNow(quiet) {
    if (!HQ.on) return false;
    for (const f of ['hqLifeExit', 'hqUiExit', 'hqWorldExit']) hqCall(f);
    HQ.on = false; HQ.mode = 'walk'; HQ.sel = null; HQK.ptr.clear();
    if (!quiet) { const e = document.getElementById('sTitle'); if (e) e.hidden = false; }
    hqEvent('close'); hqSave(); return true;
  }
  // make a car your ride and head straight out into Zombie Town (the PLAY button's run)
  function hqDriveOut(carId) {
    if (!HQ.on || !S) return false;
    if (carId) { if (!S.cars.includes(carId)) return false; S.ride = carId; }
    hqTrack('driveout'); hqSave(); hqClose(true);
    MODE = 'city'; SUB = 'free';
    if (kitStart) kitStart(); else { const b = document.getElementById('bPlay'); if (b) b.click(); }
    return true;
  }
  // every frame while the headquarters is open (from GAME.update, before WORLD's step)
  function hqCoreStep() { if (HQK.dirty) hqMisCheck(); }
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

  /* ================= in the city: Red Gem caches, a survivor to rescue, the residents' run bonuses =================
     Red Gems are scarce: the first cache turns up after a minute and a half or so, then one every 2-3 minutes at most (one at a
     time), nearly always 1 gem (1 in 10 is 2, and once in a blue moon a big one of 3). A normal 5-minute Zombie Town run finds
     about 1-2 of them. delay = seconds before the first, every = seconds between the rest. */
  const HQ_CACHE = { city: { first: 0, delay: 95, every: 160, max: 1 }, waves: { first: 0, delay: 150, every: 220, max: 1 }, amt: [1, 1, 1, 1, 1, 1, 1, 1, 1, 2], big: .004, bigN: 3 };
  function hqRunStart() {
    const h = hqS(); GS.hqc = null; if (!h || K.bot) return;
    const c = GS.hqc = { t: 0, init: false, st: 3, ft: 2, want: null, sv: null, mt: 1, got: 0 };
    if (GS.mode === 'city' && GS.sub === 'free') {
      const ok = HQ_RES.filter(r => r.find && !h.res[r.id] && (S.lvl || 1) >= r.find.lvl && h.land >= r.find.land && (r.find.dist === 'any' || r.find.dist === GS.dist));
      if (ok.length && R() < (Object.keys(h.res).length ? .4 : 1)) { c.want = ok[0]; c.svT = rr(25, 60); }
    }
  }
  // a cache next to a building, on a lot or at a gas station, out of sight (near: close to you; a number: tests)
  function hqGemSpawn(near) {
    const A = HQ_CACHE.amt; let v = R() < HQ_CACHE.big ? HQ_CACHE.bigN : A[Math.floor(R() * A.length)]; if (hqHas('scav')) v++;
    const ok = (t, x, y) => t === LOT || t === GAS || ((t === WALK || t === PLAZA) && [[T, 0], [-T, 0], [0, T], [0, -T]].some(([dx, dy]) => tileAt(x + dx, y + dy) === BLD));
    let s = null;
    if (typeof near === 'number') { const me = GS.pl.car || GS.pl; s = [me.x + near, me.y + near * .3]; }
    else if (near) { const me = GS.pl.car || GS.pl; for (let k = 0; k < 40 && !s; k++) { const a = R() * TAU, d = rr(60, 160), x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d; if (walkable(tileAt(x, y))) s = [x, y]; } }
    else s = offscreenSpot(380, 1500, ok);
    if (!s) return null;
    const p = { k: 'mat', gem: v, v, x: s[0], y: s[1], t: 0, world: false }; GS.pickups.push(p); return p;
  }
  // walked over a cache (70-play.js stepPickups)
  function hqCityPick(p) {
    if (K.bot) return; const v = Math.max(1, Math.floor(p.gem || p.v || 1));
    hqGemAdd(v, 'cache'); hqTrack('cache'); if (GS.hqc) GS.hqc.got += v;
    GS.pops.push({ x: p.x, y: p.y - 10, s: '+' + v + ' RED GEM' + (v > 1 ? 'S' : ''), c: '#ff4d6d', t: 0, big: v >= HQ_CACHE.bigN });
    SFX(v >= HQ_CACHE.bigN ? 'kaching' : 'coin');
  }
  // every frame of a real run (72-meta.js metaStep)
  function hqCityStep(dt) {
    const c = GS.hqc, pl = GS.pl; if (!c || pl.dead) return; c.t += dt;
    if (!c.init) {   // after the run's kit is applied: the residents' bonuses
      c.init = true;
      if (hqHas('medic')) { pl.max = Math.round(pl.max * 1.15); pl.hp = pl.max; }
      if (hqHas('guard')) pl.armor = Math.min(100, (pl.armor || 0) + 25);
      if (hqHas('ride')) for (const car of GS.cars) if (car.mine) car.max = car.hp = Math.round(car.max * 1.2);
      if (hqHas('xp')) GS.xpK = (GS.xpK || 1) * 1.1;
      if (hqHas('xp2')) GS.xpK = (GS.xpK || 1) * 1.1;
      if (hqHas('cash')) GS.cashK = (GS.cashK || 1) * 1.1;
    }
    if (HQK.dirty && (c.mt -= dt) <= 0) { c.mt = 1; hqMisCheck(); }
    const cfg = GS.mode === 'zombie' ? HQ_CACHE.waves : GS.sub === 'free' || GS.sub === 'explore' ? HQ_CACHE.city : null;
    if (cfg) {
      let n = 0; for (const p of GS.pickups) if (p.k === 'mat') { n++; if (p.t > 5) p.t = 5; }   // caches stay until picked up or left far behind
      if ((c.ft -= dt) <= 0) { c.ft = 2; GS.pickups = GS.pickups.filter(p => p.k !== 'mat' || hyp(p.x - GS.cam.x, p.y - GS.cam.y) < 2600); }
      if (c.first === undefined) { c.first = 1; c.st = cfg.delay * rr(.8, 1.2) / (GS.gemX ? 1.3 : 1); for (let k = 0; k < cfg.first + (GS.gemX || 0); k++) if (hqGemSpawn()) n++; }
      if ((c.st -= dt) <= 0) { c.st = cfg.every * rr(.7, 1.3) / (GS.gemX ? 1.3 : 1); if (n < cfg.max + (GS.gemX || 0)) hqGemSpawn(); }   // gemX: the Gem Finder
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
  // drawn inside drawPickups3 (77-actors.js): the gem caches and the waving survivor
  function hqCity3(fx, fy, R2, box) {
    if (!GS || !X) return; const L = HQK.objs, c = GS.hqc;
    for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.gs !== GS || K.bot || HQ.on || (q.p && !GS.pickups.includes(q.p)) || (q.v && (!c || c.sv !== q.v))) { X.scene.remove(q.o); if (q.p) q.p.o3 = null; if (q.v) q.v.rig = null; L.splice(i, 1); } }
    if (K.bot || !c) return;
    const far = (x, y) => Math.abs(x - fx) > R2 || Math.abs(y - fy) > R2;
    for (const p of GS.pickups) {
      if (p.k !== 'mat') continue; const vis = !far(p.x, p.y), bob = Math.sin(K.t * 3 + p.x) * 2, ry = K.t * 1.2 + p.y, v = p.gem || p.v || 1;
      if (typeof hqGemModel === 'function' && p.o3 === undefined) { let o = null; try { o = hqGemModel(12 + 3 * Math.min(v, 5)); } catch (e) {} p.o3 = o || null; if (o) { X.scene.add(o); L.push({ o, p, gs: GS }); } }
      if (p.o3) { p.o3.visible = vis; p.o3.position.set(p.x, 8 + bob, p.y); p.o3.rotation.y = ry; }
      if (!vis) continue;
      const k = 40 + 4 * v + Math.sin(K.t * 4 + p.y) * 6; mA.makeScale(k, 1, k); mA.setPosition(p.x, .9, p.y); put(I.glow, mA, col('#ff3b4d'));
      if (p.o3) continue;
      shadow(p.x, p.y, 22, 22); const y = 10 + bob, s = 1 + .08 * v;
      box(p.x, y, p.y, 18 * s, 14 * s, 18 * s, ry, '#5a3a2a'); box(p.x, y, p.y, 18.6 * s, 4, 18.6 * s, ry, '#ff4d6d');
      box(p.x, y + 11 * s, p.y, 8 * s, 8 * s, 8 * s, ry + .785, '#ff3b4d'); box(p.x, y + 11 * s, p.y, 5 * s, 9 * s, 5 * s, ry, '#ff9aa8');
    }
    const v = c.sv; if (!v || far(v.x, v.y)) { if (v && v.rig) v.rig.g.visible = false; return; }
    const me = GS.pl.car || GS.pl; v.a = Math.atan2(me.y - v.y, me.x - v.x); v.ph += .02;
    if (I2) beam(v.x, v.y, '#7ad957', 220, 18);
    if (typeof hqPerson === 'function' && v.rig === undefined) { let r = null; try { r = hqPerson(v.s.look); } catch (e) {} v.rig = r && r.g ? r : null; if (v.rig) { X.scene.add(v.rig.g); L.push({ o: v.rig.g, v, gs: GS }); } }
    if (v.rig) { const g = v.rig.g; g.visible = true; g.position.set(v.x, 0, v.y); g.rotation.y = Math.PI / 2 - v.a; try { v.rig.pose('wave', K.t, 1 / 60); } catch (e) {} }
    else drawPerson3({ x: v.x, y: v.y, a: v.a, ph: v.ph, moving: false, look: { skin: v.s.look.skin, hair: v.s.look.hair, shirt: v.s.look.top, pants: v.s.look.legs }, kind: 'player', state: 'idle', flash: 0 }, null);
  }
  // radar marks (87-meta-ui.js metaRadar): the caches, the survivor, and the engineer's collectibles in the first minute
  function hqRadar(dot, blink) {
    const c = GS.hqc; if (!c) return;
    for (const p of GS.pickups) if (p.k === 'mat') dot(p.x, p.y, '#ff4d6d', 2.6);
    if (c.sv) dot(c.sv.x, c.sv.y, blink ? '#7ad957' : '#ffffff', 6);
    if (c.t < 60 && hqHas('radar')) for (const q of city.cols || []) if (!S.col.items[GS.dist + ':' + q.i]) dot(q.x, q.y, '#4dfcff', 3.5);
  }

  /* ---------- trophies: earned achievements as trophies (the museum) ---------- */
  function hqTrophies() {
    const h = hqS(); if (!h) return [];
    return ACH.filter(a => S.ach[a.id]).map(a => {
      const q = HQ_TROPHIES[a.id] || [HQ_TKIND[a.cat] || 'cup', a.cash >= 25000 ? 3 : a.cash >= 8000 ? 2 : a.cash >= 2500 ? 1 : 0];
      return { id: a.id, ach: a.id, name: a.name, text: a.t, date: +S.ach[a.id] || 0, kind: q[0], tier: q[1], hidden: !!h.troph[a.id], secret: !!a.secret, cat: a.cat };
    }).sort((a, b) => a.date - b.date);
  }
  function hqTrophyHide(id, hide) { const h = hqS(); if (!ACBY[id]) return false; if (hide) h.troph[id] = true; else delete h.troph[id]; hqSave(); hqEvent('troph', id); return true; }
