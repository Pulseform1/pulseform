/* ---------- boot, first-time guide, heartbeat, test hooks and the economy simulation ---------- */

const GUIDE = [
  { at: ['hub'], t: 'Welcome to Dragon Packs!', d: `There are ${CLAN_CARDS.length} dragons to collect across ${CATS.length} clans. You have free packs waiting: tap <b>Open Packs</b> and rip one open.`, hl: '#tPacks' },
  { at: ['hub', 'packs', 'store'], t: 'Sell what you pull', d: 'Duplicate dragons turn into coins. Visit the <b>Market</b> to see clan prices and sell.', hl: '#tMarket' },
  { at: ['hub', 'market'], t: 'Customers pay more', d: 'Customers in <b>My Shop</b> pay 1.5 to 4 times market value for the dragons they want.', hl: '#tShop' },
  { at: ['hub', 'shop'], t: 'Save up for better packs', d: 'Better packs in the <b>Store</b> unlock as your shop levels up. They hold two- and three-headed dragons, and boxes of 5 or 10 cost a little less per pack.', hl: '#tStore' }
];
function guideCheck() {
  const g = $('#guide');
  $$('.pulse-hl:not(.tile)').forEach(e => e.classList.remove('pulse-hl'));
  $$('.tile.pulse-hl').forEach(e => { if (e.id !== 'tQuests') e.classList.remove('pulse-hl'); });
  if (!S || S.guide >= GUIDE.length) { g.hidden = true; return; }
  if (S.guide === 0 && S.stats.packs > 0) S.guide = 1;
  if (S.guide === 1 && UI.screen === 'market') S.guide = 2;
  if (S.guide === 2 && UI.screen === 'shop') S.guide = 3;
  if (S.guide === 3 && UI.screen === 'store') { S.guide = GUIDE.length; save(); g.hidden = true; toast('Tip: fill a clan album in Collection for packs and coins, and claim your free daily pack in Rewards!', 'quest'); return; }
  const st = GUIDE[S.guide];
  if (!st.at.includes(UI.screen)) { g.hidden = true; return; }
  let hl = st.hl, txt = st.d;
  if (UI.screen === 'packs') { hl = '.invi'; txt = 'Tap a pack to open it.'; }
  if (UI.screen === 'store' && S.guide === 1) { hl = null; txt = 'Buy packs here when you have coins. First, open the ones you have!'; }
  if (UI.screen === 'market' && S.guide === 2) { hl = null; txt = 'Hot clans sell high today. When you are ready, head back and open <b>My Shop</b>.'; }
  if (UI.screen === 'shop' && S.guide === 3) { hl = null; txt = 'Serve customers with spare cards, put good cards on display, and grade the valuable ones. Then visit the <b>Store</b>.'; }
  g.innerHTML = `<b class="gt">${st.t}</b>${txt}<div class="gbtns"><button class="btn small" id="gSkip">Skip guide</button></div>`;
  g.hidden = false;
  g.classList.toggle('bottom', UI.screen !== 'hub');
  $('#gSkip').onclick = () => { S.guide = GUIDE.length; save(); guideCheck(); };
  if (hl) setTimeout(() => { const e = $(hl); if (e) e.classList.add('pulse-hl'); }, 60);
  save();
}
function drawCardBack(x, W) {
  const s = W / 500;
  x.save(); x.scale(s, s);
  rrp(x, 0, 0, 500, 700, 32);
  const g = x.createLinearGradient(0, 0, 500, 700); g.addColorStop(0, '#ffe8a0'); g.addColorStop(0.5, '#b88420'); g.addColorStop(1, '#ffe08a');
  x.fillStyle = g; x.fill();
  rrp(x, 24, 24, 452, 652, 20);
  const bg = x.createRadialGradient(250, 300, 20, 250, 300, 420); bg.addColorStop(0, '#4a3a9a'); bg.addColorStop(0.6, '#1a1240'); bg.addColorStop(1, '#0a0820');
  x.fillStyle = bg; x.fill();
  x.save(); rrp(x, 24, 24, 452, 652, 20); x.clip(); x.translate(250, 330);
  for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = 'rgba(255,220,140,0.07)'; x.beginPath(); x.moveTo(0, 0); x.lineTo(500, -14); x.lineTo(500, 14); x.fill(); }
  x.restore();
  drawSigil(x, 250, 300, 1.7);
  x.font = `400 60px ${FONT_L}`; x.textAlign = 'center'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = '#3a1e02'; logoLine(x, 'DRAGON', 250, 500, 8, (t, px) => x.strokeText(t, px, 500), (t, px) => { x.fillStyle = '#f4dc9a'; x.fillText(t, px, 500); }, true); x.fillStyle = '#f4dc9a'; x.textAlign = 'center'; x.fillText('PACKS', 250, 562); x.textAlign = 'left';
  x.restore();
}

async function boot() {
  const bar = $('.ld-bar i'), step = p => { bar.style.width = p + '%'; };
  drDefs();
  { const lt = $('.ld-title'); if (lt) lt.innerHTML = logoHTML(false); const bt = $('.brand-t'); if (bt) bt.innerHTML = logoHTML(false); }
  tabLockInit();
  loadSave();
  initMastery(); passState(); applyCosmetics();
  if (!S.cards.length && !S.items.length && !S.stats.packs) {
    for (let i = 0; i < 3; i++) addPackItem('hatch', 'mixed', 'starter');
    addPackItem('scale', 'mixed', 'starter');
    saveNow();
  }
  step(10);
  $('.ld-sigil').style.backgroundImage = `url(${iconURL('sigil', 0, 60)})`;
  $('.brand-sigil').style.backgroundImage = `url(${iconURL('sigil', 0, 40)})`;
  if (typeof THREE === 'undefined') { $('.ld-msg').textContent = 'Could not load the 3D engine. Check your connection and reload.'; return; }
  initMaterials();
  initMain();
  step(30);
  SC.all.hub = makeHubScene(); applyCosmetics();
  SC.all.open = makeOpenScene();
  openPointer(SC.all.open);
  onResize();
  marketTick(); ensureQuests();
  step(50);
  setToggles();
  $('#btnSettings').onclick = () => { SFX.click(); settingsPanel(); };
  if (S.settings.reduced != null) REDUCED = !!S.settings.reduced;
  document.body.classList.toggle('reduced', REDUCED);
  $('#btnSfx').onclick = () => { setSfx(!S.settings.sfx); setToggles(); SFX.click(); };
  $('#btnMusic').onclick = () => { setMusic(!S.settings.music); setToggles(); };
  $('#btnHome').onclick = () => { SFX.back(); if (!$('#inspect').hidden) closeInspect(); go('hub'); };
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!$('#modal').hidden) $('#modal').hidden = true;
    else if (!$('#inspect').hidden) closeInspect();
  });
  try { await Promise.race([document.fonts ? Promise.all([document.fonts.load('700 30px Cinzel'), document.fonts.load('900 30px Cinzel'), document.fonts.load('800 20px Nunito'), document.fonts.load('400 30px "Lilita One"')]) : 0, wait(2500)]); } catch (e) {}
  step(80);
  refreshCurrency();
  go('hub');
  welcomeBack();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { S.lastSeen = NOW(); saveNow(); } else welcomeBack(); });
  setInterval(uiTick, 1000);
  if (SV.fail) showRecovery(); else if (SV.blocked) showBlocked(); else if (SV.readOnly) readOnlyBanner();
  step(100);
  setTimeout(() => { $('#loading').style.transition = 'opacity .4s'; $('#loading').style.opacity = 0; setTimeout(() => $('#loading').remove(), 450); }, 150);
}

/* ---------- economy simulation: a scripted "normal player" on a virtual clock, using the real economy code ---------- */
/* the five upgrades and level counts the shop had before the upgrade tree grew, for before/after economy runs */
const LEGACY_UP = { case: 4, bell: 3, podium: 2, lab: 2, decor: 4 };
/* inj (tests only): { at: minute, id, sell } hands the bot one card mid-run, to measure how much a lucky pull changes the curve */
function econSim(minutes, seed, inj) {
  const saved = S, savedNo = NO_SAVE;
  NO_SAVE = true;
  S = newSave();
  let t0 = Date.parse('2026-11-02T10:00:00'), lastGap = 0, awayCoins = 0;
  const jarSaved = { away: JAR.away, hours: JAR.hours };
  if (inj && inj.oldJar) { JAR.away = 1; JAR.hours = [3, 6, 9, 12, 15, 18]; }
  SIM = { t: t0 };
  for (let i = 0; i < 3; i++) addPackItem('hatch', 'mixed', 'starter');
  addPackItem('scale', 'mixed', 'starter');
  const afford = {}, bought = {}, levels = {}, snaps = [], log = [], disc = {};
  let seenN = 0, it = 0;
  let ultExp = 0, godExp = 0, primeExp = 0;
  const spend = s => { SIM.t += s * 1000; };
  const mins = () => (SIM.t - t0) / 60000;
  let lastDay = 0;
  try {
    while (mins() < minutes) {
      const day = Math.floor(mins() / 60);
      if (day !== lastDay || mins() === 0) { lastDay = day; }
      /* offline gaps (tests only): after every 30 minutes of play the player is away for 8 hours, then collects */
      if (inj && inj.gaps && mins() - lastGap >= 30) { lastGap = mins(); SIM.t += 8 * 3600000; t0 += 8 * 3600000; worldTick(); const j0 = S.coins; collectJar(); awayCoins += S.coins - j0; }
      worldTick();
      while (snaps.length < Math.floor(mins() / 30)) snaps.push({ min: Math.round(mins()), level: S.level, coins: S.coins, earned: S.stats.earned, found: Object.keys(S.seen).length, packs: S.stats.packs, mastered: masteredCount(), league: S.show ? S.show.league : 0, pass: passTier(), seasons: Object.keys((S.pass && S.pass.badges) || {}).length, reopens: S.rep ? S.rep.n : 0, stars: S.stats.stars || 0, exp: S.stats.expeditions || 0, best: S.stats.best ? CARD[S.stats.best.id].name + ' ' + S.stats.best.v : '' });
      if (inj && inj.id && !inj.done && mins() >= inj.at) { inj.done = true; const r = addCard(inj.id, false, 'pack'); if (inj.sell) sellCard(r.inst.uid); else if (inj.show) setDisplay(0, r.inst.uid); }
      for (const p of PRODUCTS) for (const n of BOX_SIZES) { const k = p.id + 'x' + n; if (!afford[k] && S.level >= p.lvl && S.coins >= priceOf(p, n)) afford[k] = mins(); }
      if (!levels[S.level]) levels[S.level] = mins();
      if (++it % 20 === 0) { seenN = Object.keys(S.seen).length; for (const q of [25, 50, 75, 90]) if (disc[q] == null && seenN >= CARDS.length * q / 100) disc[q] = mins(); }
      const ds = dailyState(); if (ds.ready) claimDaily();
      if (!(inj && inj.noWheel) && wheelReady()) spinWheel();
      S.quests.list.forEach((q, i) => { if (q.done && !q.claimed) claimQuest(i, false); });
      S.weekly.list.forEach((q, i) => { if (q.done && !q.claimed) claimQuest(i, true); });
      for (const a of ACHS) if (achState(a) === 'ready') claimAch(a.id);
      for (const c of CATS) for (let i = 0; i < ALBUM_STEPS.length; i++) if (albumStep(c.id, i) === 'ready') claimAlbum(c.id, i);
      if (S.jar.v > 20) collectJar();
      /* round 8: the bot keeps expeditions running, adds stars to its best cards, enters the weekly show, works the
         bounty board, claims pass tiers and trophies, and reopens the shop once it has outgrown level 30 */
      if (!(inj && inj.no8)) {
        if (!inj || !inj.noExp) for (const e of expState().list.filter(expDone)) { claimExp(e.id); spend(4); }
        while ((!inj || !inj.noExp) && expState().list.length < expSlots()) {
          const free = S.cards.filter(i => !locked(i.uid)).sort((a, b) => EXP.weight[CARD[b.id].r] * starMult(b) - EXP.weight[CARD[a.id].r] * starMult(a));
          const team = []; const used = new Set();
          for (const i of free) { if (team.length >= 3) break; if (used.has(i.id) && free.length > 6) continue; team.push(i.uid); used.add(i.id); }
          if (team.length < 3) break;
          let best = 0, bp = -1; for (let ri = 0; ri < REGIONS.length; ri++) { const p = expPower(team, ri); if (p > bp) { bp = p; best = ri; } }
          if (!startExp(best, inj && inj.gaps ? 3 : 1, team)) break; spend(6);
        }
        if (!inj || !inj.noStars) for (const i of S.cards.filter(x => cardValue(x) >= 40 && !locked(x.uid)).sort((a, b) => cardValue(b) - cardValue(a)).slice(0, 12)) if (canStar(i) && S.coins > starCost(i).coins * 4) { addStar(i.uid); spend(4); }
        if (!inj || !inj.noShow) { const st = showState(); if (!st.entry) { const top = S.cards.slice().sort((a, b) => cardShowScore(b) - cardShowScore(a)).slice(0, 3); if (top.length === 3) { enterShow(top.map(i => i.uid)); spend(8); } } }
        if (!inj || !inj.noBounty) for (const b of ensureBounties()) if (bountyCandidates(b).length >= b.n) { fulfilBounty(b.id); spend(6); }
        if (!inj || !inj.noPass) { const pg = passProgress(); for (let k = 1; k <= pg.tier; k++) if (!passState().claimed[k]) claimPass(k); }
        for (const t of TROPHIES) if (trophyState(t) === 'ready') claimTrophy(t.id);
        if (S.level >= REOPEN_LVL + (inj && inj.reopenAt ? inj.reopenAt : 4)) { reopenShop(); for (const p of PERKS) while (buyPerk(p.id)); spend(20); }
      }
      let acted = false;
      for (const cu of S.customers.slice()) {
        const need = cu.want.kind === 'bulk' ? cu.want.n : 1;
        let pool = spareCopies(true).filter(i => matches(cu.want, i)).sort((a, b) => cardValue(a) - cardValue(b));
        if (pool.length < need) pool = S.cards.filter(i => !locked(i.uid) && matches(cu.want, i) && CARD[i.id].r <= 2).sort((a, b) => cardValue(a) - cardValue(b));
        if (pool.length >= need) { serveCustomer(cu.id, pool.slice(0, need).map(i => i.uid)); spend(8); acted = true; }
      }
      const spare = spareCopies(true).sort((a, b) => cardValue(b) - cardValue(a));
      while (S.auctions.length < auctionSlots()) { const c = spare.find(i => cardValue(i) >= 60 && !locked(i.uid)); if (!c) break; startAuction(c.uid); spend(6); acted = true; }
      for (const j of S.grading.filter(j => j.ready)) revealGrade(j.uid);
      while (S.grading.length < gradeSlots()) { const c = spareCopies(true).find(i => !i.grade && cardValue(i) >= 150 && !locked(i.uid) && S.coins > gradeFee(i) * 3); if (!c) break; startGrading(c.uid); spend(5); acted = true; }
      while (S.display.length < displaySlots()) S.display.push(null);
      for (let i = 0; i < displaySlots(); i++) if (!S.display[i]) { const firsts = S.cards.filter(x => !locked(x.uid) && ownedCount(x.id) === 1).sort((a, b) => cardValue(b) - cardValue(a)); if (firsts[0] && cardValue(firsts[0]) >= 20) { setDisplay(i, firsts[0].uid); spend(3); } }
      const unl = PRODUCTS.filter(p => S.level >= p.lvl), topT = unl[unl.length - 1];
      const goals = unl.map(p => [p, 1]).concat([[topT, 5], [topT, 10]]), goalP = goals.find(([p, n]) => !bought[p.id + 'x' + n]);
      const reserve = goalP ? priceOf(goalP[0], goalP[1]) : 0;
      for (const u of UPGRADES) { const l = upL(u.id); if (inj && inj.legacy && !(LEGACY_UP[u.id] > l)) continue; if (l < u.cost.length && S.level >= u.lvl[l] && S.coins > u.cost[l] * 1.6 && S.coins - u.cost[l] >= reserve * 0.5) { buyUpgrade(u.id); spend(4); } }
      if (!(inj && inj.noForge)) for (const fr of [1, 2, 3, 4]) while (forgeInputs(fr).length >= 5 && forge(fr)) spend(6);
      const low = spareCopies(true).filter(i => CARD[i.id].r <= 1 && !locked(i.uid));
      if (low.length > 6) { for (const i of low.slice(6)) sellCard(i.uid); spend(5); acted = true; }
      const extra = spareCopies(true).filter(i => CARD[i.id].r >= 2 && !locked(i.uid)).sort((a, b) => cardValue(a) - cardValue(b));
      if (extra.length > 5) { for (const i of extra.slice(0, extra.length - 5)) sellCard(i.uid); spend(4); }
      if (S.items.length) { const it = S.items[0]; if (it.type === 'box') { openBoxItem(it); spend(10); } else { ultExp += 5 / prodOf(it.prod).ult; godExp += 1 / godOdds(prodOf(it.prod)); primeExp += 5 / primeOdds(prodOf(it.prod)); openPackItem(it); spend(35); } acted = true; continue; }
      let pick = null, n = 1;
      if (goalP && priceOf(goalP[0], goalP[1]) > 200 && S.cards.length >= 12) {
        const cost = priceOf(goalP[0], goalP[1]);
        if (S.coins >= cost) { pick = goalP[0]; n = goalP[1]; }
        else if (goalP[1] > 1 && spareCopies(true).length < 4) pick = unl.filter(p => p.price <= cost * 0.08 && S.coins >= p.price).pop() || null;
      }
      else { pick = unl.filter(p => S.coins >= p.price).pop() || null; }
      if (pick) { buyProduct(pick.id, 'mixed', n); if (!bought[pick.id]) bought[pick.id] = mins(); if (!bought[pick.id + 'x' + n]) bought[pick.id + 'x' + n] = mins(); spend(4); acted = true; continue; }
      if (!acted) spend(10);
    }
  } finally {
    JAR.away = jarSaved.away; JAR.hours = jarSaved.hours;
    const out = { afford, bought, levels, snaps, disc, why: SIM.why || {}, end: { awayCoins, upSpent: S.stats.upSpent || 0, upLevels: upTotal(), primeChance: 1 - Math.exp(-primeExp), primes: S.stats.pulls[PRIME] || 0, ultChance: 1 - Math.exp(-ultExp), godChance: 1 - Math.exp(-godExp), gods: S.stats.god || 0, level: S.level, earned: S.stats.earned, packs: S.stats.packs, found: Object.keys(S.seen).length, total: CARDS.length, customers: S.stats.customers, auctions: S.stats.auctions, graded: S.stats.graded, pulls: S.stats.pulls } };
    if (inj && inj.keep) econSim.save = S;
    S = saved; SIM = null; NO_SAVE = savedNo;
    econSim.last = out;
  }
  return econSim.last;
}

/* hooks for automated tests: run on a scratch inventory or report state */
window.MA = {
  get S() { return S; }, SC, CARDS, CARD, CATS, RAR, PRODUCTS, packCanvas, boxCanvas, levelUpFx, lvEmblem, lvDefs, refreshCurrency, PROD, BOX_SIZES, priceOf, ULT_ID, go, openPack, buyProduct, claimQuest, openInspect, sellCard, startAuction, startGrading, gradeMany, revealGrade, gradingTick, gradeSlots, serveCustomer, setDisplay, buyUpgrade, worldTick, econSim,
  frames(on) { if (on) SC.frameLog = []; else { const f = SC.frameLog || []; SC.frameLog = null; return f; } },
  simulate(n, prod, theme) {
    const owned = {}, counts = [0, 0, 0, 0, 0, 0, 0, 0], seen = new Set();
    let pity = 0, firstDup = 0, dupInPack = 0, cards = 0, pityHits = 0, firstDupCard = 0;
    const P = prodOf(prod || 'scale');
    for (let i = 0; i < n; i++) {
      const res = rollPack(P, theme || 'mixed', owned, pity);
      pity = res.pity; if (res.pityHit) pityHits++;
      if (new Set(res.cards.map(c => c.id)).size !== 5) dupInPack++;
      for (const c of res.cards) { cards++; counts[c.r]++; if (owned[c.id] && !firstDup) { firstDup = i + 1; firstDupCard = cards; } owned[c.id] = (owned[c.id] || 0) + 1; seen.add(c.id); }
    }
    return { packs: n, cards, counts, pct: counts.map(x => +(x / cards * 100).toFixed(3)), dupInPack, firstDupPack: firstDup, firstDupCard, distinct: seen.size, pityHits };
  },
  openHeadless(n, prod) { const out = []; for (let i = 0; i < n; i++) { const it = addPackItem(prod || 'scale', 'mixed', 'test'); out.push(openPackItem(it).reveal.map(r => r.c.id)); } refreshCurrency(); return out; },
  testReveal(ids, theme) { const reveal = ids.map(id => { const inst = { uid: 'test' + id, id, foil: false, grade: 0, at: Date.now() }; return { inst, c: CARD[id], r: CARD[id].r, isNew: true, foil: false, v: cardValue(inst) }; }); openPack({ iid: 'test', type: 'pack', prod: 'titan', theme: theme || 'mixed' }, { reveal, pityHit: false }); },
  ultTrial(prod, packs) { const P = Object.assign({}, prodOf(prod), { god: Infinity }); let hits = 0; for (let i = 0; i < packs; i++) { const r = rollPack(P, 'mixed', {}, 0); for (const c of r.cards) if (c.r === TOP) hits++; } return { prod, packs, cards: packs * 5, hits, expect: packs * 5 / P.ult }; },
  godTrial(prod, packs) { const P = prodOf(prod); let hits = 0, ult = 0; for (let i = 0; i < packs; i++) { const r = rollPack(P, 'mixed', {}, 0); if (r.god) { hits++; if (r.cards.some(c => c.r === TOP)) ult++; } } return { prod, packs, hits, ult, expect: packs / godOdds(P) }; },
  godContents(n) { let bad = 0, ult = 0; for (let i = 0; i < n; i++) { const r = rollPack(prodOf('hatch'), 'mixed', {}, 0, null, { god: true }), rs = r.cards.map(c => c.r), m = rs.filter(x => x === 5).length, top = rs.filter(x => x === TOP || x === PRIME || isHi(x)).length; if (rs.includes(TOP)) ult++; if (!(r.god && r.cards.every(c => c.foil) && new Set(r.cards.map(c => c.id)).size === 5 && m + top >= 4 && rs.every(x => x >= 4))) bad++; } return { n, bad, ult }; },
  testGodPack(prod) { const it = addPackItem(prod || 'titan', 'mixed', 'test'); const res = openPackItem(it, { god: true }); refreshCurrency(); openPack(it, res); return res.reveal.map(rv => rv.c.id); },
  primeTrial(prod, packs) { const P = Object.assign({}, prodOf(prod), { god: Infinity }); let hits = 0; const by = {}; for (let i = 0; i < packs; i++) { const r = rollPack(P, 'mixed', {}, 0); for (const c of r.cards) if (c.r === PRIME) { hits++; by[c.id] = (by[c.id] || 0) + 1; } } return { prod, packs, cards: packs * 5, hits, expect: packs * 5 / primeOdds(P), distinct: Object.keys(by).length }; },
  godPrime(n) { let p = 0; for (let i = 0; i < n; i++) { const r = rollPack(prodOf('hatch'), 'mixed', {}, 0, null, { god: true }); if (r.cards.some(c => c.r === PRIME)) p++; } return { n, p }; },
  testPrime(k) { const id = 'prm' + String(k).padStart(2, '0'); this.testReveal([id], 'mixed'); return id; },
  pityNeverTop(packs) { let bad = 0; const P = Object.assign({}, prodOf('titan'), { ult: Infinity, prime: Infinity, god: Infinity }); for (let i = 0; i < packs; i++) { const r = rollPack(P, 'mixed', {}, PITY - 1); for (const c of r.cards) if ((c.r === TOP || c.r === PRIME)) bad++; } return bad; },
  testCustomer(id) { const cu = newCustomer(); cu.want = { kind: 'card', id, mult: 3 }; S.customers.push(cu); save(); return cu.id; },
  grant(id, o) { const r = addCard(id, o && o.foil, 'test'); if (o && o.grade) r.inst.grade = o.grade; save(); return r.inst.uid; },
  saveNow() { return saveNow(); }, simSave() { return econSim.save; }, SV, encodeSave, decodeStored, packSave, unpackSave, lzwPack, lzwUnpack, normalizeSave, migrateSave(d) { return migrate(d); }, backupsList, restoreBackup, backupPut, isNewerSave,
  UPGRADES, upL, buyUpgrade, affordableUpgrades,
  limitedTheme() { return limitedBox().theme; },
  WHEEL, spinWheel, wheelReady, wheelOpen, wheelRoll, wheelGive, wheelForce(i) { WHEEL_FORCE = i; },
  mastered, masteredCount, checkMastery, initMastery, clanMult, festClan, festWeek, festNow, festState, festEvent, claimFest, festPack, festPanel, festBadges, FEST,
  ensureTrades, makeOffer, acceptTrade, declineTrade, tradeWindow, tradeVal, tradePanel, TRADE, hallPicks, hallOpen, BD, ACHS, achState,
  openPackItem, albumCount, CLAN_CARDS, newSaveKeys() { return Object.keys(newSave()); }, cardValue, locked,
  starCost, starFodder, addStar, starsOf, STAR_MULT, expSlots, startExp, claimExp, expReward, expPower, expBusy, EXP, REGIONS, enterShow, judgeShow, showState, showField, cardShowScore, entryScore, SHOW,
  passXp, passTier, passSeason, passState, claimPass, passReward, passProgress, reopenShop, canReopen, repState, buyPerk, PERKS, ensureBounties, fulfilBounty, bountyCandidates, bountyNext, COSMETICS, grantCosmetic, equipCosmetic, cosState, TROPHIES, trophyState, claimTrophy, trophyCount, cabinetPanel, wardrobePanel, reopenPanel, openEverything, openAllCount, artIds() { return [...ART.img.keys(), ...ART.wait.keys(), ...ART.queue]; },
  festTrial(n) { const saved = S, sn = NO_SAVE; NO_SAVE = true; S = newSave(); const cat = festNow(), out = { n: 0, clan: 0, noRare: 0, r: RAR.map(() => 0) }; try { const prod = festPack(); for (let i = 0; i < n; i++) { const res = rollPack(prod, cat, {}, 0, null); if (!res.cards.some(c => rRank(c.r) >= 2)) out.noRare++; for (const c of res.cards) { out.n++; if (CARD[c.id].cat === cat) out.clan++; out.r[c.r]++; } } } finally { S = saved; NO_SAVE = sn; } return out; },
  artStages(id, W) { const g = paintArtGen(CARD[id], W || ART.W), t = []; let t0 = performance.now(), st; while (!(st = g.next()).done) { const t1 = performance.now(); t.push(Math.round(t1 - t0)); t0 = t1; } t.push(Math.round(performance.now() - t0)); return t; },
  openCount() { const O = SC.all.open; return O && O.res ? O.res.reveal.length : 0; },
  dayKey,
  forge, forgeShow, forgeInputs, claimDaily, settingsPanel, forgeTrial(n) { const saved = S, sn = NO_SAVE; NO_SAVE = true; S = newSave(); S.level = 30; S.coins = 1e12; const out = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; try { for (let i = 0; i < n; i++) { const r = i % 5, c = BY_R[r][i % BY_R[r].length]; for (let k = 0; k < 6; k++) addCard(c.id, false, 'test'); const f = forge(r); if (f) out[f.out]++; if (S.cards.length > 3000) S.cards = []; } } finally { S = saved; NO_SAVE = sn; } return out; },
  jarInfo() { return { rate: displayRate(), cap: jarCap(), v: S.jar.v, away: JAR.away, hours: jarHours() }; }, wb() { return WB.last; },
  limited() { return limitedBox(); }, hiOdds, primeOdds, hiCounts() { return HI_TIERS.map(r => BY_R[r].length); },
  openDebug() { const O = SC.all.open; return { peeled: !!(O && O.cur && O.cur.slot._peeled), dragged: !!(O && O.cur && O.cur.front._dragged), state: O && O.state, ci: O && O.ci, cur: !!(O && O.cur), tweens: TWEENS.length, hitstop: O && O.hitstop, wd: WD.log.slice(-5) }; },
  boxFaces(prod, theme, n) { return ['front', 'side', 'top', 'back'].map(f => boxFoilCanvas(prod, theme, n, f).image.toDataURL('image/jpeg', 0.85)); },
  /* a pack with chosen cards, for tests: grants them through the pack path and returns a ready reveal */
  presetPack(ids) { return { reveal: ids.map(id => addCard(id, false, 'pack')) }; }, salePrice,
  /* opens n packs and n/5 boxes on a scratch inventory and reports every bonus: lucky bonuses per pack, the rarity of every
     lucky card and every Bonus Pack guarantee, and whether every box pack opens to 5 cards */
  bonusTrial(n) {
    const saved = S, savedNo = NO_SAVE; NO_SAVE = true; S = newSave(); S.level = 60; S.coins = 1e12;
    const out = { packs: 0, lucky: 0, luckyCoins: 0, luckyCards: [0, 0, 0, 0, 0, 0, 0, 0], sleeves: [0, 0, 0, 0, 0, 0, 0, 0], bags: 0, bad: 0, short: 0, bonusPacks: 0 };
    try {
      for (let i = 0; i < n; i++) {
        const prod = PRODUCTS[i % PRODUCTS.length].id, it = addPackItem(prod, i % 3 ? 'mixed' : CATS[i % CATS.length].id, 'shop');
        const r = openPackItem(it); out.packs++;
        if (r.lucky) { out.lucky++; if (r.lucky.kind === 'coins') out.luckyCoins++; else { out.luckyCards[r.lucky.rv.r]++; if (r.lucky.rv.r >= 4) out.bad++; } }
        if (i % 5 === 0) { const bx = { iid: 'tb' + i, type: 'box', prod, theme: 'mixed', n: i % 10 === 0 ? 10 : 5 }; S.items.push(bx); const ps = openBoxItem(bx); if (ps.bag) out.bags++; for (const it of ps) { const rr = openPackItem(it); if (rr.reveal.length !== 5) out.short++; if (it.bonus) { out.bonusPacks++; const want = it.bonus === 'E' ? 3 : 2; if (!rr.reveal.some(v => rRank(v.r) >= want)) out.bad++; if (rr.bonusSlot) { out.sleeves[rr.bonusSlot.r]++; if (rr.bonusSlot.r >= 4) out.bad++; } } } S.items = []; }
        if (S.cards.length > 4000) S.cards = S.cards.slice(-500);
      }
    } finally { S = saved; NO_SAVE = savedNo; }
    return out;
  },
  exportSave, async importCode(code) { const d = await decodeSave(code); importSave(d); return true; },
  /* one reading of every number an upgrade changes, for the upgrade test */
  upEffects() {
    const cu = newCustomer(rng(5)), hot = S.market.hot[0] || CATS[0].id, any = CARDS.find(c => c.r === 3);
    return { display: displaySlots(), custSlots: customerSlots(), gap: Math.round(customerGap()), patience: cu.until - cu.arrived, budget: +cu.want.mult.toFixed(4), vip: +(vipBase(upL('decor')) + upL('billboard') * 0.03).toFixed(3),
      trophy: Math.round(1000 * (1 + upL('trophy') * 0.15)), clerkCap: upL('clerk') ? clerkCap(upL('clerk')) : 0, forecast: canForecast(hot), sell: 1 + upL('appraiser') * 0.02, auctions: auctionSlots(), podium: podiumBonus(),
      grades: gradeSlots(), gradeT: gradeTime(), price: priceOf(PROD.crown, 1), tipRate: +displayRate().toFixed(3), club: upL('club') ? clubProd(upL('club')) : '', spot: limitedBox().left, jarCap: Math.round(jarCap()),
      gradedVal: cardValue({ id: any.id, grade: 9, foil: false }), charmR: +charmOdds(PROD.hatch.odds)[2].toFixed(4), charmL: charmOdds(PROD.hatch.odds).slice(4).join(','), baseL: PROD.hatch.odds.slice(4).join(',') };
  }, startAuctions, auctionSlots,
  wipe() { NO_SAVE = true; try { localStorage.removeItem(SAVE_KEY); } catch (e) {} },
  manual(on) { SC.manual = !!on; },
  tick(dt) { frame(dt, dt * 1000); fxManual(dt); stepTimers(dt); },
  state() { return { screen: UI.screen, open: SC.all.open && SC.all.open.state, dpr: GFX.dpr, frameMs: GFX.frameMs, coins: S.coins, level: S.level, art: ART.queue.length + (ART.busy ? 1 : 0) }; }
};
boot().catch(e => { console.error(e); const m = $('.ld-msg'); if (m) m.textContent = 'Something went wrong while loading: ' + e.message; });
