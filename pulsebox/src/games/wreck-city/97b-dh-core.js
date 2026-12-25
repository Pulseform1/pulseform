  /* ================= DEAD HIGHWAY: the save, the rules and the rewards =================
     S.dh holds everything this mode keeps: gears (this mode's own currency), the fortress (tier, expansions, the
     equipment and where it sits), the cosmetics, the levels, milestones, achievements and statistics. dhS() repairs it
     on first use (a missing or damaged save gets a fresh one; numbers are clamped, unknown ids dropped), so an old save
     simply gains a Dead Highway section. Nothing here can make a balance negative, and losing a level never takes a
     purchase away. The rare glowing red zombies (every mode) pay exactly one Red Gem each into the headquarters' own
     balance, up to a daily limit, and the gem is saved at once. */
  const DH = { on: false, ph: 'garage', run: null, t: 0, ver: 0, panel: null };
  const DHK = { fixed: null, deckV: -1, deck: null, statV: -1, stat: null };
  const DH_V = 1;
  const dhO = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const dhN = (v, lo, hi, d) => { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const DH_STATS = ['kills', 'gearsAll', 'dist', 'waves', 'chal', 'bosses', 'ups', 'runs', 'fails', 'time', 'reds', 'rams', 'bestRun', 'sups', 'routes', 'evts'];

  function dhFix(s) {
    // a run's build stands in for the garage's while a level runs (97o): fix the garage's
    let d = dhO(s.dh) ? s.dh : {}; if (typeof d.toJSON === 'function') { d = d.toJSON(); if (typeof DHUC === 'object') { DHUC.on = false; DHUC.g = null; DHUC.rb = null; } } const o = { v: DH_V };
    o.gears = Math.floor(dhN(d.gears, 0, 1e13, 0));
    o.best = Math.floor(dhN(d.best, 0, 1e6, 0));
    o.cur = Math.floor(dhN(d.cur, 1, o.best + 1, o.best + 1));
    o.tier = Math.floor(dhN(d.tier, 0, DH_TIERS.length - 1, 0));
    o.exp = {}; for (const e of DH_EXP) o.exp[e.id] = Math.floor(dhN(d.exp && d.exp[e.id], 0, 20, 0));
    o.uid = Math.floor(dhN(d.uid, 1, 1e9, 1));
    o.items = [];
    for (const it of Array.isArray(d.items) ? d.items : []) {
      if (!dhO(it) || !DH_QBY[it.id]) continue;
      const u = Math.floor(dhN(it.u, 1, 1e9, 0)) || o.uid++; if (o.items.some(q => q.u === u)) continue;
      o.items.push({ u, id: it.id, lv: Math.floor(dhN(it.lv, 1, DH_QMAX, 1)), on: !!it.on, s: Math.floor(dhN(it.s, 0, 10, 0)), x: Math.floor(dhN(it.x, -40, 40, 0)), z: Math.floor(dhN(it.z, -20, 80, 0)), r: Math.floor(dhN(it.r, 0, 3, 0)), spent: Math.floor(dhN(it.spent, 0, 1e12, 0)) });
      if (dhO(it.mats)) { const m = {}; for (const k in it.mats) if (DH_MBY[k]) m[k] = Math.floor(dhN(it.mats[k], 0, 1e6, 0)); o.items[o.items.length - 1].mats = m; }   // a crafted piece remembers its parts (97h)
      o.uid = Math.max(o.uid, u + 1);
    }
    o.cos = {}; o.cown = {};
    if (dhO(d.cown)) for (const k in d.cown) if (DH_CBY[k]) o.cown[k] = 1;
    for (const [c] of DH_CCATS) { const first = DH_COS.find(q => q.cat === c); o.cown[first.id] = 1; const v = d.cos && d.cos[c]; o.cos[c] = v && DH_CBY[v] && DH_CBY[v].cat === c && o.cown[v] ? v : first.id; }
    o.ach = {}; if (dhO(d.ach)) for (const k in d.ach) if (DH_ABY[k]) o.ach[k] = 1;
    o.mile = {}; if (dhO(d.mile)) for (const k in d.mile) if (DH_MILE.some(m => '' + m.L === k)) o.mile[k] = 1;
    o.lr = {}; if (dhO(d.lr)) for (const k in d.lr) if (+k >= 1 && +k <= o.best + 1) o.lr[k] = 1;
    o.envs = {}; if (dhO(d.envs)) for (const k in d.envs) if (dhEnvAny(k)) o.envs[k] = 1;
    o.st = {}; for (const k of DH_STATS) o.st[k] = dhN(d.st && d.st[k], 0, 1e15, 0);
    o.sup = dhSupFix(d.sup);   // supply stations found and routes finished
    o.reg = dhRegFix(d.reg);
    o.plat = dhPlatFix(d.plat, d, o);
    o.crew = dhCrewFix(d.crew); o.bx = dhBossFix(d.bx);   // the survivors (97j)   // the convoy's platforms (97i); old trailer sections become standard platforms
    o.craft = dhCraftFix(d.craft);   // parts, blueprints, modules, kits and canisters (97h)   // regions found and cleared, the time of day, the weathers seen (97g)
    o.odo = dhOdoFix(d.odo); o.tt = dhTitleFix(d.tt, o);   // mileage and collection rewards collected, titles earned (97l)
    o.title = dhTitleOk(d.title) && o.tt[d.title] ? d.title : '';
    o.name = typeof d.name === 'string' ? d.name.replace(/[\u0000-\u001f<>&"`\\]/g, '').slice(0, 22) : '';
    o.set = { auto: false, buzz: !d.set || d.set.buzz !== false, sfx: !d.set || d.set.sfx !== false, shake: !d.set || d.set.shake !== false, wfx: !d.set || d.set.wfx !== false };
    o.intro = !!d.intro;
    // the fortress's condition, as a share of its full condition: it carries over from wave to wave and level to level until it is destroyed
    o.hpK = dhN(d.hpK, 0, 1, 1); if (!(o.hpK > 0)) o.hpK = 1;
    // hull add-ons: id -> level (missing = not owned)
    // vehicle skins (97q): the ones owned and the one equipped; every save starts with The Survivor
    o.skOwn = { survivor: 1 }; if (dhO(d.skOwn)) for (const k in d.skOwn) if (DH_SKBY[k]) o.skOwn[k] = 1;
    o.skin = DH_SKBY[d.skin] && o.skOwn[d.skin] ? d.skin : 'survivor';
    o.repN = Math.floor(dhN(d.repN, 0, 1000, 0));   // repairs since the last level started
    o.hull = {}; if (dhO(d.hull)) for (const k in d.hull) if (DH_HBY[k]) { const l = Math.floor(dhN(d.hull[k], 0, DH_HMAX, 0)); if (l > 0) o.hull[k] = l; }
    // a brand new fortress comes with two Scrap Plinkers bolted on, so the first level can be fought
    if (!d.v && !o.items.length) { o.items.push({ u: o.uid++, id: 'plink', lv: 1, on: true, s: 0, x: -2, z: 3, r: 0, spent: 0 }, { u: o.uid++, id: 'plink', lv: 1, on: true, s: 0, x: 1, z: 3, r: 0, spent: 0 }); }
    s.dh = o; DHK.fixed = o; DH.ver++;
    // pieces that no longer fit (an old or edited save) go back into storage rather than vanish
    const deck = dhDeck(o); for (const it of o.items) if (it.on && !dhFits(o, deck, it, it.s, it.x, it.z, it.r, it.u)) it.on = false;
    return o;
  }
  function dhS() { if (!S) return null; if (!dhO(S.dh) || S.dh !== DHK.fixed || S.dh.v !== DH_V) dhFix(S); return S.dh; }
  function dhSave() { try { persist(); } catch (e) {} }

  /* ---------- gears ---------- */
  function dhGearAdd(n) { const d = dhS(); n = Math.floor(+n); if (!d || !(n > 0)) return 0; d.gears = Math.min(1e13, d.gears + n); d.st.gearsAll = Math.min(1e15, d.st.gearsAll + n); return n; }
  function dhGearSpend(n) { const d = dhS(); n = Math.floor(+n); if (!d || !(n >= 0) || d.gears < n) return false; d.gears -= n; return true; }

  /* ---------- the fortress: its deck, cell by cell ---------- */
  // Section 0 is the main body: the main deck (W columns centred on 0, L rows from row 0 at the cab backwards), the front
  // platform ahead of row 0, the rear platform behind the last row and the side sponsons on both flanks. Each trailer
  // section (s >= 1) has its own rows 0..5. Growing never moves a placed piece: rows are added at the back and columns on
  // both sides, so whatever was on a platform ends up on the deck that took its place.
  const DH_CAB = [[-1, 0], [0, 0], [-1, 1], [0, 1]];
  function dhDeck(d) {
    d = d || dhS(); const e = d.exp, W = 4 + 2 * e.wid, L = 6 + 2 * e.len, F = e.front, Rr = e.rear, Sd = e.side, Wf = Math.max(2, W - 2), Wt = Math.max(4, W - 2);
    const cells = new Map(), K = (s, x, z) => s + ':' + x + ':' + z, add = (s, x, z, t) => cells.set(K(s, x, z), t);
    for (let z = 0; z < L; z++) for (let x = -W / 2; x < W / 2; x++) add(0, x, z, 'deck');
    for (let z = -F; z < 0; z++) for (let x = -Wf / 2; x < Wf / 2; x++) add(0, x, z, 'front');
    for (let z = L; z < L + Rr; z++) for (let x = -W / 2; x < W / 2; x++) add(0, x, z, 'rear');
    if (Sd) for (let z = 1; z < L - 1; z++) for (let k = 0; k < Sd; k++) { add(0, -W / 2 - 1 - k, z, 'side'); add(0, W / 2 + k, z, 'side'); }
    for (const [x, z] of DH_CAB) add(0, x, z, 'cab');
    const secs = []; let row = L + Rr + 1;
    // the convoy's platforms (97i): each its own section, its own size, one row of hitch between them
    const P = d.plat || []; let half = W / 2 + Sd, np = 0;
    P.forEach((p, i) => { const s = i + 1; secs.push({ s, z0: row, W: p.w, L: p.l, t: p.t }); for (let z = 0; z < p.l; z++) for (let x = -p.w / 2; x < p.w / 2; x++) add(s, x, z, 'trailer'); np += p.t === 'std' ? 0 : p.w * p.l; row += p.l + 1; half = Math.max(half, p.w / 2); });
    const rows0 = -F, rows1 = P.length ? row - 1 : L + Rr;   // the fortress runs from row rows0 to row rows1 (exclusive)
    return { W, L, F, R: Rr, Sd, Wf, Wt, cells, secs, rows0, rows1, half, key: K, n: cells.size - 4, np };
  }
  function dhDeckNow() { const d = dhS(); if (DHK.deckV !== DH.ver || !DHK.deck) { DHK.deck = dhDeck(d); DHK.deckV = DH.ver; } return DHK.deck; }
  // row z of section s, in the fortress's own rows (the main body's numbering)
  const dhRow = (deck, s, z) => s ? deck.secs[s - 1].z0 + z : z;
  const dhFoot = (q, r) => r & 1 ? [q.l, q.w] : [q.w, q.l];
  // can piece it (its type) sit at x, z of section s turned r? (not on the cab, not off the deck, not over another piece)
  function dhFits(d, deck, it, s, x, z, r, ignoreU) {
    const q = DH_QBY[it.id]; if (!q) return false; const [w, l] = dhFoot(q, r);
    for (let i = 0; i < w; i++) for (let j = 0; j < l; j++) { const t = deck.cells.get(deck.key(s, x + i, z + j)); if (!t || t === 'cab') return false; }
    for (const o of d.items) {
      if (!o.on || o.u === ignoreU || o.s !== s) continue; const [ow, ol] = dhFoot(DH_QBY[o.id], o.r);
      if (x < o.x + ow && o.x < x + w && z < o.z + ol && o.z < z + l) return false;
    }
    return true;
  }
  // the first free spot for a piece (front to back, middle out), or null
  function dhFreeSpot(d, deck, it, r) {
    const tries = [];
    for (let s = 0; s <= deck.secs.length; s++) for (let z = s ? 0 : deck.rows0; z < (s ? deck.secs[s - 1].L : deck.L + deck.R); z++) for (let x = -deck.half - 1; x <= deck.half; x++) tries.push([s, x, z]);
    tries.sort((a, b) => a[0] - b[0] || Math.abs(a[1] + .5) - Math.abs(b[1] + .5) || a[2] - b[2]);
    for (const [s, x, z] of tries) if (dhFits(d, deck, it, s, x, z, r)) return { s, x, z, r };
    return null;
  }

  /* ---------- what the fortress adds up to ---------- */
  function dhStat() {
    const d = dhS(); if (DHK.statV === DH.ver && DHK.stat) return DHK.stat;
    const e = d.exp, deck = dhDeckNow(); let hp = 120 * (1 + .15 * d.tier) + deck.n * 2.5 - (deck.np || 0) * 1.5, red = .03 * e.armor, gear = 0, sh = 0, sr = 0, rep = .45 * e.cabin;
    hp *= 1 + .12 * e.armor + .1 * e.wheel;
    for (const it of d.items) { if (!it.on) continue; const q = DH_QBY[it.id], lv = it.lv;
      if (q.k === 'armor') { hp += dhQStat(q, 'hp', lv); red += dhQStat(q, 'red', lv); }
      else if (q.k === 'gear') gear += dhQStat(q, 'pct', lv);
      else if (q.k === 'shield') { sh += dhQStat(q, 'sh', lv); sr += dhQStat(q, 'rg', lv); }
      else if (q.k === 'repair') rep += dhQStat(q, 'hps', lv); }
    // the hull add-ons, summed by where they are
    const hu = { sDps: 0, sSlow: 0, sKnock: 0, rDps: 0, ram: 0, fKnock: 0, mine: 0, mineDmg: 0 };
    for (const id in d.hull) { const h = DH_HBY[id], l = d.hull[id]; if (!h) continue; const v = k => dhHStat(h, k, l);
      if (h.spot === 'side') { hu.sDps += v('dps'); hu.sSlow = 1 - (1 - hu.sSlow) * (1 - Math.min(.8, v('slow'))); hu.sKnock += v('knock'); }
      else if (h.spot === 'front') { hu.ram += v('ram'); hu.fKnock = Math.max(hu.fKnock, h.knock || 0); }
      else { hu.rDps += v('dps'); hu.mine += v('mine'); hu.mineDmg = Math.max(hu.mineDmg, v('dmg')); } }
    hu.sSlow = Math.min(.8, hu.sSlow);
    DHK.stat = { hu, hp: Math.round(hp), red: Math.min(.6, red), gear: Math.min(2.5, gear), sh: Math.round(sh), sr, rep, spd: 11 * (1 + .05 * e.wheel), ram: 20 * (1 + .6 * e.front) * (1 + .25 * d.tier) * (1 + hu.ram), deck };
    dhCraftStat(DHK.stat);   // the workshop's modules (97h)
    dhConvStat(DHK.stat);    // the convoy's platforms (97i)
    dhCrewStat(DHK.stat);    // the crew on duty (97j)
    dhUcStat(DHK.stat);      // the run's upgrade cards (97o)
    DHK.statV = DH.ver; return DHK.stat;
  }

  /* ---------- buying and building ---------- */
  const dhOwnN = id => dhS().items.filter(q => q.id === id).length;
  function dhEqLocked(q) { const d = dhS(); if (d.tier < q.tier) return 'Needs the ' + DH_TIERS[q.tier].n; if (d.best < q.lv) return 'Complete level ' + q.lv; return ''; }
  // buys a piece; it goes onto the first free spot, or into storage when the deck is full. Returns the new item or null.
  function dhBuyEq(id) {
    const d = dhS(), q = DH_QBY[id]; if (!q || dhEqLocked(q) || !dhGearSpend(q.c)) return null;
    const it = { u: d.uid++, id, lv: 1, on: false, s: 0, x: 0, z: 0, r: 0, spent: q.c }, sp = dhFreeSpot(d, dhDeckNow(), it, 0);
    if (sp) Object.assign(it, sp, { on: true });
    d.items.push(it); DH.ver++; dhAchCheck(); dhSave(); dhSfx('buy'); return it;
  }
  function dhUpCost(it) { return it.lv >= DH_QMAX ? 0 : Math.round(dhQUp(DH_QBY[it.id], it.lv) * dhCrewK('up')); }
  function dhUpgrade(u) {
    const d = dhS(), it = d.items.find(q => q.u === u); if (!it || it.lv >= DH_QMAX) return false;
    const c = dhUpCost(it); if (!dhGearSpend(c)) return false;
    it.lv++; it.spent += c; d.st.ups++; DH.ver++; dhAchCheck(); dhSave(); dhSfx('up'); return true;
  }
  const dhRefund = it => Math.floor((it.spent || 0) * .5);
  // removing a piece for good gives back half of everything spent on it
  function dhSell(u) {
    const d = dhS(), i = d.items.findIndex(q => q.u === u); if (i < 0) return 0;
    const it = d.items[i], g = dhRefund(it); d.items.splice(i, 1); if (g) { d.gears = Math.min(1e13, d.gears + g); }
    if (it.mats && d.craft) { const back = {}; for (const k in it.mats) back[k] = Math.floor(it.mats[k] * .5); dhMatAdd(back); }   // a crafted piece gives back half its parts too
    DH.ver++; dhSave(); dhSfx('sell'); return g;
  }
  function dhPlace(u, s, x, z, r) {
    const d = dhS(), it = d.items.find(q => q.u === u); if (!it) return false;
    if (!dhFits(d, dhDeckNow(), it, s, x, z, r, u)) return false;
    Object.assign(it, { s, x, z, r, on: true }); DH.ver++; dhSave(); dhSfx('place'); return true;
  }
  // hull add-ons: bought once, raised to level 5, removed for half of everything spent on them
  const dhHullLocked = h => dhS().best < h.lv ? 'Complete level ' + h.lv : '';
  const dhHullSpent = (h, l) => { let c = h.c; for (let i = 1; i < l; i++) c += dhHUp(h, i); return c; };
  function dhHullBuy(id) {
    const d = dhS(), h = DH_HBY[id]; if (!h || d.hull[id] || dhHullLocked(h) || !dhGearSpend(h.c)) return false;
    d.hull[id] = 1; DH.ver++; dhAchCheck(); dhSave(); dhSfx('buy'); return true;
  }
  function dhHullUp(id) {
    const d = dhS(), h = DH_HBY[id], l = d.hull[id]; if (!h || !l || l >= DH_HMAX || !dhGearSpend(dhHUp(h, l))) return false;
    d.hull[id] = l + 1; d.st.ups++; DH.ver++; dhAchCheck(); dhSave(); dhSfx('up'); return true;
  }
  function dhHullSell(id) {
    const d = dhS(), h = DH_HBY[id], l = d.hull[id]; if (!h || !l) return 0;
    const g = Math.floor(dhHullSpent(h, l) * .5); delete d.hull[id]; d.gears = Math.min(1e13, d.gears + g); DH.ver++; dhSave(); dhSfx('sell'); return g;
  }
  // paid repairs (gears): what it costs to bring the fortress back to full, and doing it
  // repairs are hard work: one repair patches at most a third of the hull, costs about three times what it used to,
  // and every further repair before the next level costs half as much again
  const DH_REPC = .34;
  function dhRepairPart() { const r = DH.run, d = dhS(), max = r ? r.F.max : dhStat().hp, hp = r ? r.F.hp : max * d.hpK, miss = Math.max(0, max - hp); return { max, hp, miss, fix: Math.min(miss, max * DH_REPC) }; }
  function dhRepairCost() {
    const d = dhS(), p = dhRepairPart();
    return p.miss < .5 ? 0 : Math.max(15, Math.ceil(p.fix * 1.8 * (1 + d.tier * .25) * (1 + .5 * (d.repN || 0))));
  }
  function dhRepair() {
    const c = dhRepairCost(), d = dhS(), r = DH.run; if (!c || (r && (r.ph === 'dead' || r.ph === 'wave')) || !dhGearSpend(c)) return false;
    const p = dhRepairPart(), hp = Math.min(p.max, p.hp + p.fix); if (r) r.F.hp = hp; d.hpK = Math.min(1, hp / p.max); d.repN = (d.repN || 0) + 1; dhSave(); dhSfx('up'); return true;
  }
  function dhStore(u) { const d = dhS(), it = d.items.find(q => q.u === u); if (!it || !it.on) return false; it.on = false; DH.ver++; dhSave(); dhSfx('store'); return true; }

  const dhTierT = () => DH_TIERS[dhS().tier];
  function dhExpCap(id) { return Math.max(0, Math.round(DH_EBY[id].cap(dhTierT()))); }
  function dhExpCost(id) { return DH_EBY[id].c(dhS().exp[id]); }
  function dhExpand(id) {
    const d = dhS(), e = DH_EBY[id]; if (!e || d.exp[id] >= dhExpCap(id)) return false;
    if (!dhGearSpend(dhExpCost(id))) return false;
    d.exp[id]++; DH.ver++; const deck = dhDeck(d); for (const it of d.items) if (it.on && !dhFits(d, deck, it, it.s, it.x, it.z, it.r, it.u)) it.on = false;
    dhAchCheck(); dhSave(); dhSfx('expand'); return true;
  }
  function dhTierNext() { const d = dhS(); return d.tier + 1 < DH_TIERS.length ? DH_TIERS[d.tier + 1] : null; }
  function dhTierWhy() { const t = dhTierNext(); if (!t) return 'Top tier'; if (dhS().best < t.lvl) return 'Complete level ' + t.lvl; return ''; }
  function dhTierUp() {
    const d = dhS(), t = dhTierNext(); if (!t || dhTierWhy() || !dhGearSpend(t.cost)) return false;
    d.tier++; DH.ver++; dhAchCheck(); dhSave(); dhSfx('tier'); return true;
  }

  /* ---------- cosmetics ---------- */
  function dhCosWhy(c) {
    const d = dhS(), h = c.how;
    if (d.cown[c.id]) return '';
    if (h.mile) return 'Milestone: level ' + h.mile;
    if (h.lvl) return d.best >= h.lvl ? '' : 'Complete level ' + h.lvl;
    if (h.ach) return d.ach[h.ach] ? '' : 'Achievement: ' + DH_ABY[h.ach].n;
    if (h.reg) return 'Clear the ' + DH_RBY[h.reg].n + ' region';
    if (h.craft) return 'Craft it in the workshop';
    if (h.crew) return h.crew;
    if (h.boss) return 'First win against ' + DH_BBY[h.boss].n.replace(/^THE /, 'the ').toLowerCase().replace(/(^|\s)\S/g, m => m.toUpperCase());
    if (h.odo || h.coll) return dhCosWhy8(h);
    if (h.g) return '';
    return '';
  }
  // unlocks it if it can be (free unlocks, a level reached, an achievement, or gears for the bought ones)
  function dhCosGet(id) {
    const d = dhS(), c = DH_CBY[id]; if (!c) return false; if (d.cown[id]) return true;
    if (dhCosWhy(c)) return false;
    if (c.how.g) { if (!dhGearSpend(c.how.g)) return false; dhSfx('buy'); }
    d.cown[id] = 1; dhSave(); return true;
  }
  function dhCosWear(id) { const d = dhS(), c = DH_CBY[id]; if (!c || !d.cown[id]) return false; d.cos[c.cat] = id; DH.ver++; dhSave(); return true; }
  const dhCos = cat => DH_CBY[dhS().cos[cat]];

  /* ---------- levels ---------- */
  // what a level is made of: its waves, how many walk in each, how tough they are, its challenge wave and its boss
  function dhLevel(L) {
    L = Math.max(1, Math.floor(L)); const nW = Math.min(6, 3 + Math.floor(L / 12)), chal = L % 5 === 0 ? DH_CHAL[(L / 5 - 1) % DH_CHAL.length] : null, boss = L % 10 === 0 ? DH_BOSS[(L / 10 - 1) % DH_BOSS.length] : null;
    const hpMul = (L <= 100 ? 1 + .085 * (L - 1) : 9.4 + .03 * (L - 100)) * (1 + .002 * Math.max(0, L - 400));
    const kinds = Object.keys(DH_ZK).filter(k => k !== 'red' && k !== 'gem' && DH_ZK[k].lv <= L);
    const waves = [];
    for (let w = 1; w <= nW; w++) {
      const n = Math.min(110, Math.round(9 + L * 1.25 + w * 3 + (L > 30 ? (L - 30) * .3 : 0)));
      const ch = chal && w === nW ? chal : null;
      waves.push({ n: ch ? Math.round(n * 1.25) : n, chal: ch, boss: boss && w === nW ? boss : null, rate: Math.min(6.5, 1.2 + L * .05 + w * .15) });
    }
    return { L, nW, waves, hpMul, dmgMul: 1 + Math.min(4, (L - 1) * .03), spdMul: 1 + Math.min(.35, (L - 1) * .004), kinds, env: dhEnvOf(L), chal, boss, gearMul: 1 + Math.min(6, (L - 1) * .02) };
  }
  // the kind of a new zombie in a level's wave
  function dhPickKind(lv, wave) {
    const mix = wave.chal && wave.chal.mix; let r = R();
    if (mix) { for (const k in mix) { r -= mix[k]; if (r <= 0) return k; } return Object.keys(mix)[0]; }
    const L = lv.L, w = { walk: 1, run: L >= 3 ? .25 + Math.min(.35, L * .01) : 0, big: L >= 6 ? .06 + Math.min(.1, L * .002) : 0, armor: L >= 9 ? .1 + Math.min(.15, L * .003) : 0, tank: L >= 12 ? .04 + Math.min(.08, L * .001) : 0 };
    let tot = 0; for (const k in w) tot += w[k]; r *= tot; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'walk';
  }

  /* ---------- level complete: the reward, milestones, records ---------- */
  function dhLevelDone(L, run) {
    const d = dhS(), first = !d.lr[L], base = dhLevelReward(L), g = first ? base : Math.max(3, Math.round(base * .1)), out = { L, first, g, mile: null, cos: [], title: '' };
    d.lr[L] = 1; dhGearAdd(g);
    if (L > d.best) d.best = L; d.cur = Math.min(d.best + 1, L + 1);
    const m = DH_MILE.find(q => q.L === L);
    if (m && !d.mile[L]) { d.mile[L] = 1; out.mile = m; dhGearAdd(m.g); for (const id of m.cos) if (DH_CBY[id]) { d.cown[id] = 1; out.cos.push(DH_CBY[id]); } if (m.t) { out.title = m.t; d.title = m.t; d.tt[m.t] = 1; } }
    d.st.bestRun = Math.max(d.st.bestRun, run ? run.kills : 0);
    dhRegLevelDone(L, out);
    dhCraftLevelDone(L, out);
    dhCrewLevelDone(L, out);   // crew experience, a survivor after a boss (97j)   // parts, and a blueprint for a boss level (97h)   // a night drive, a region cleared (97g)
    out.ach = dhAchCheck(); dhSave(); return out;
  }
  // a stat as the achievements read it
  function dhStatOf(k) {
    const d = dhS(), st = d.st;
    switch (k) {
      case 'best': return d.best; case 'kills': return st.kills; case 'gearsAll': return st.gearsAll; case 'dist': return st.dist / DH_MILE_U;
      case 'reds': return redzS().tot; case 'exps': { let n = 0; for (const e of DH_EXP) n += d.exp[e.id]; return n; }
      case 'eqOwn': return new Set(d.items.map(q => q.id)).size + Object.keys(d.hull).length; case 'miles': return Object.keys(d.mile).length; case 'ups': return st.ups;
      case 'envs': return Object.keys(d.envs).length; case 'bosses': return st.bosses; case 'tier': return d.tier + 1; case 'waves': return st.waves; case 'chal': return st.chal;
    }
    return dhStatOf2(k);
  }
  const DH_MILE_U = 900;   // world units to a mile on the odometer
  // awards every achievement now reached (its gears, its cosmetic if any); returns the new ones
  function dhAchCheck() {
    const d = dhS(), got = [];
    for (const a of DH_ACH) { if (d.ach[a.id] || dhStatOf(a.stat) < a.need) continue; d.ach[a.id] = 1; dhGearAdd(a.g); if (a.m) dhMatAdd(a.m); if (a.t) { d.tt[a.t] = 1; if (!d.title) d.title = a.t; } got.push(a); }
    // cosmetics unlocked by an achievement or a level are free: claim them as soon as they can be
    for (const c of DH_COS) if (!d.cown[c.id] && !c.how.g && !c.how.mile && (c.how.lvl || c.how.ach) && !c.how.reg && !dhCosWhy(c)) d.cown[c.id] = 1;
    if (got.length && typeof dhuAchToast === 'function') for (const a of got) dhuAchToast(a);
    dhOdoCheck();   // mileage and collection rewards (97l)
    return got;
  }

  /* ================= GLOWING RED ZOMBIES (every mode) =================
     Rare: a zombie may rise glowing red (Zombie Town about 1 in 300 new zombies, Endless Waves 1 in 200, Dead Highway a
     few a level at most), only one at a time in the town and the waves, and none once today's limit is reached. Each one
     defeated pays exactly one Red Gem into the headquarters' balance (the same balance everything else uses), once: the
     zombie is marked paid before the gem is added, and the save is written straight away. */
  const REDZ_CAP = 10;   // gems a day from red zombies, across every mode
  const redzDay = () => { const t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); };
  function redzS() {
    if (!S) return { d: '', n: 0, tot: 0 };
    if (!dhO(S.redz)) S.redz = { d: '', n: 0, tot: 0 };
    const r = S.redz; r.n = Math.floor(dhN(r.n, 0, 1e6, 0)); r.tot = Math.floor(dhN(r.tot, 0, 1e9, 0)); if (typeof r.d !== 'string') r.d = '';
    const day = redzDay(); if (r.d !== day) { r.d = day; r.n = 0; }
    return r;
  }
  const redzCan = () => !!S && !K.bot && redzS().n < REDZ_CAP;
  try { if (typeof HQ_GEMSRC === 'object') { HQ_GEMSRC.redz = 'Glowing red zombie'; HQ_GEMSRC.gemz = 'Gem zombie'; } } catch (e) {}
  // a new city or wave zombie: maybe it glows (the town: 1 in 300; waves: 1 in 200); never two at once
  function redzMaybe(p, chance) {
    if (!p || !redzCan() || !GS || !GS.real || R() >= chance) return;
    for (const q of GS.peds) if (q.redz && !q.dead) return;
    redzMake(p);
  }
  function redzMake(p) {
    p.redz = 1; p.hp = p.max = Math.round(p.max * 1.5);
    p.look = Object.assign({}, p.look, { skin: '#ff5a4a', shirt: '#5a0d12', pants: '#330a0d' });
  }
  // a red zombie went down: one gem, once. where: 'city', 'waves' or 'dh'
  function redzPay(p, where) {
    if (!p || !p.redz || p.redPaid) return 0; p.redPaid = 1;
    const r = redzS(); if (r.n >= REDZ_CAP) return 0;
    r.n++; r.tot++;
    if (where === 'dh') { const d = dhS(); d.st.reds++; }
    const n = typeof hqGemAdd === 'function' ? hqGemAdd(1, 'redz') : 0;
    try { persist(); } catch (e) {}
    redzSfx();
    try { if (navigator.vibrate && !(S.set && S.set.haptics === false)) navigator.vibrate([20, 40, 30]); } catch (e) {}
    if (where !== 'dh') { try { if (GS && GS.pops) GS.pops.push({ x: p.x, y: p.y - 40, s: '+1 RED GEM', c: '#ff4d6d', t: 0, big: true }); for (let k = 0; k < 12; k++) GS.sparks.push({ x: p.x, y: p.y, vx: Math.cos(k / 12 * TAU) * 220, vy: Math.sin(k / 12 * TAU) * 220, t: 0, T: .45 }); } catch (e) {} }
    return n;
  }
  // its own sound: a low throb and a rising crystal chime (menu path: it plays in every mode, respects mute and the SFX volume)
  function redzSfx() {
    try {
      const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .01;
      auTone('sine', 90, 60, .35, .22, out, t, .01); auNoise(.25, .06, 'bandpass', 600, 2400, out, t, 1.4, false, .02);
      [0, 4, 7, 12].forEach((s, i) => auRing(880 * Math.pow(2, s / 12), [[1, 1], [2.01, .4], [3.98, .15]], .5, .07, out, t + .08 + i * .07));
    } catch (e) {}
  }

  /* ---------- the sound path for this mode (works on the title state, unlike the town's, which the demo bot holds) ---------- */
  const DHA = { g: null };
  function dhOut() {
    const c = K.ac; if (!c || (typeof AX === 'object' && AX.hidden) || (K.save && K.save.mute) || !auInit()) return null;
    if (S && S.dh && S.dh.set && S.dh.set.sfx === false && DH.on) return null;
    if (!DHA.g) { DHA.g = c.createGain(); DHA.g.connect(c.destination); }
    DHA.g.gain.value = (typeof auV === 'function' ? auV('vSfx') : .8) * .9; return DHA.g;
  }
  function dhSfx(k, v) {
    try {
      const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005; v = v === undefined ? 1 : v;
      if (t - (DHA['l' + k] || -9) < (k === 'gear' ? .05 : k === 'hit' ? .07 : .03)) return; DHA['l' + k] = t;
      switch (k) {
        case 'gear': auRing(1500 * rr(.95, 1.08), [[1, 1], [2.4, .3]], .14, .045 * v, out, t); break;
        case 'buy': auRing(1975, [[1, 1], [2.01, .35]], .28, .09, out, t); auRing(2637, [[1, 1], [2.02, .3]], .4, .09, out, t + .07); auNoise(.05, .03, 'highpass', 5000, 7000, out, t, .7); break;
        case 'up': [0, 5, 9].forEach((s, i) => auTone('square', 520 * Math.pow(2, s / 12), 520 * Math.pow(2, s / 12), .09, .05, out, t + i * .06)); auNoise(.2, .05, 'bandpass', 900, 3000, out, t, 2); break;
        case 'sell': auTone('triangle', 700, 300, .2, .08, out, t); auRing(1600, [[1, 1]], .2, .05, out, t + .05); break;
        case 'place': auNoise(.12, .12, 'lowpass', 1400, 300, out, t, .8, true); auRing(rr(300, 380), [[1, 1], [2.7, .4]], .25, .07, out, t + .01); break;
        case 'store': auTone('sine', 500, 260, .12, .07, out, t); break;
        case 'expand': auNoise(.5, .16, 'lowpass', 300, 1800, out, t, .7, true, .05); for (let i = 0; i < 4; i++) auRing(rr(250, 420), [[1, 1], [2.4, .4]], .3, .06, out, t + .1 + i * .09); break;
        case 'tier': auTone('sawtooth', 110, 220, .9, .08, out, t, .05); [0, 4, 7, 12].forEach((s, i) => auTone('triangle', 392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), .4, .08, out, t + .12 * i)); break;
        case 'ui': auTone('sine', 1250, 820, .045, .14, out, t, .002); break;
        case 'no': auTone('square', 180, 140, .14, .06, out, t); break;
        case 'shot': auNoise(.06, .05 * v, 'bandpass', 2400, 900, out, t, 1.2); auTone('square', 320, 120, .05, .025 * v, out, t); break;
        case 'bolt': auNoise(.1, .06 * v, 'highpass', 2000, 900, out, t, 1); auTone('triangle', 600, 200, .08, .04 * v, out, t); break;
        case 'flame': auNoise(.22, .05 * v, 'bandpass', 700, 400, out, t, .7, true); break;
        case 'pulse': auTone('sine', 160, 50, .35, .14 * v, out, t, .005); auNoise(.3, .08 * v, 'lowpass', 1200, 200, out, t, .7, true); break;
        case 'rocket': auNoise(.35, .06 * v, 'bandpass', 900, 2600, out, t, 1.6); break;
        case 'boom': auTone('sine', 110, 40, .4, .18 * v, out, t, .004); auNoise(.45, .14 * v, 'lowpass', 1600, 150, out, t, .7, true, .004); break;
        case 'zap': for (let i = 0; i < 3; i++) auNoise(.05, .07 * v, 'highpass', 3000, 5000, out, t + i * .04, 1.5); auTone('sawtooth', 900, 300, .12, .03 * v, out, t); break;
        case 'hit': auNoise(.08, .07 * v, 'lowpass', 900, 300, out, t, 1, true); auRing(rr(180, 260), [[1, 1], [2.3, .4]], .18, .04 * v, out, t); break;
        case 'ram': auNoise(.14, .1 * v, 'lowpass', 1200, 200, out, t, 1, true); auTone('sine', 140, 70, .14, .09 * v, out, t); break;
        case 'crash': auNoise(.4, .16, 'lowpass', 2400, 300, out, t, .8, true); for (let i = 0; i < 5; i++) auRing(rr(400, 1400), [[1, 1], [2.76, .4]], .2, .05, out, t + rr(0, .2)); break;
        case 'wave': [0, 7, 12].forEach((s, i) => auTone('sawtooth', 196 * Math.pow(2, s / 12), 196 * Math.pow(2, s / 12), .5, .05, out, t + i * .1, .02)); break;
        case 'clear': [0, 4, 7, 12, 16].forEach((s, i) => auRing(660 * Math.pow(2, s / 12), [[1, 1], [2, .3]], .5, .06, out, t + i * .08)); break;
        case 'level': [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => auTone('triangle', 330 * Math.pow(2, s / 12), 330 * Math.pow(2, s / 12), .22, .09, out, t + i * .1)); auNoise(.8, .04, 'highpass', 4000, 9000, out, t + .5, .6); break;
        case 'mile': [0, 7, 12, 16, 19, 24].forEach((s, i) => { auTone('sawtooth', 262 * Math.pow(2, s / 12), 262 * Math.pow(2, s / 12), .5, .04, out, t + i * .12, .03); auRing(1046 * Math.pow(2, s / 12), [[1, 1]], .4, .03, out, t + i * .12); }); break;
        case 'fail': [12, 7, 3, 0].forEach((s, i) => auTone('sawtooth', 220 * Math.pow(2, s / 12), 210 * Math.pow(2, s / 12), .35, .06, out, t + i * .2, .02)); break;
        case 'boss': auTone('sawtooth', 55, 45, 1.4, .12, out, t, .1); auTone('sawtooth', 82, 70, 1.4, .08, out, t + .2, .1); auNoise(1.2, .06, 'lowpass', 300, 120, out, t, .7, true, .2); break;
        case 'alarm': for (let i = 0; i < 2; i++) auTone('square', 880, 660, .16, .035, out, t + i * .2); break;
      }
    } catch (e) {}
  }
  function dhBuzz(ms) {
    if (S && S.set && S.set.haptics === false) return; if (!dhBuzzOk()) return;
    try { const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics; if (H) H.impact({ style: ms >= 45 ? 'HEAVY' : ms >= 20 ? 'MEDIUM' : 'LIGHT' }); else if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  /* ---------- open and close (behind the hazard-tape sweep, like the headquarters) ---------- */
  function dhOpen(now) {
    if (DH.on || (typeof HQ === 'object' && HQ.on)) return false; if (!S || !(K.state === 'title' || K.state === 'over')) return false;
    if (now === true || typeof hqTrans !== 'function') return dhOpenNow();
    return hqTrans('in', dhOpenNow);
  }
  function dhOpenNow() {
    if (DH.on) return true; if (!S || !(K.state === 'title' || K.state === 'over')) return false;
    if (K.state === 'over') { const b = document.getElementById('bMenu'); if (b) b.click(); }
    for (const id of ['sTitle', 'sOver']) { const e = document.getElementById(id); if (e) e.hidden = true; }
    dhS(); DH.on = true; DH.ph = 'garage'; DH.run = null; DH.t = 0;
    try { dhWorldEnter(); } catch (e) { console.error('[DH] world', e); }
    try { dhUiEnter(); } catch (e) { console.error('[DH] ui', e); }
    dhSave(); return true;
  }
  function dhClose(now) {
    if (!DH.on) return false;
    if (now === true || typeof hqTrans !== 'function') return dhCloseNow();
    return hqTrans('out', dhCloseNow);
  }
  function dhCloseNow() {
    if (!DH.on) return false;
    if (DH.run) dhRunAbandon();
    try { dhUiExit(); } catch (e) { console.error('[DH] ui', e); }
    try { dhWorldExit(); } catch (e) { console.error('[DH] world', e); }
    DH.on = false; DH.run = null; DH.ph = 'garage';
    const e = document.getElementById('sTitle'); if (e) e.hidden = false;
    try { menuStats(); } catch (er) {}
    dhSave(); return true;
  }
