/* ---------- Clan Mastery: discovering every card of a clan masters it for good. A mastered clan's cards sell and
   auction for 5% more, and its album gets a gold badge. ---------- */
const MASTERY_BOOST = 1.05;
function mastered(cat) { return !!(S.mastered && S.mastered[cat]); }
function initMastery() { S.mastered = S.mastered || {}; for (const c of CATS) if (!S.mastered[c.id] && clanSize(c.id) && albumCount(c.id) >= clanSize(c.id)) S.mastered[c.id] = NOW(); }
function masteredCount() { return S.mastered ? CATS.filter(c => S.mastered[c.id]).length : 0; }
/* called when a new card is discovered; an album only ever grows, so mastery is stored once and never re-checked */
function checkMastery(cat) {
  if (!CAT[cat] || !clanSize(cat) || mastered(cat)) return false;
  if (albumCount(cat) < clanSize(cat)) return false;
  S.mastered = S.mastered || {}; S.mastered[cat] = NOW();
  if (uiOn()) { toast(`Clan mastered: ${CAT[cat].name}! Its cards now sell and auction for 5% more.`, 'quest'); SFX.win(); }
  return true;
}
function masteryBadge(cat, small) { return mastered(cat) ? `<span class="mbadge${small ? ' sm' : ''}" title="Clan mastered: +5% on sales and auctions">★${small ? '' : ' MASTERED'}</span>` : ''; }

/* ---------- the weekly Clan Festival: one clan each week (the same clan for everyone, Monday to Sunday). Its cards
   are worth 40% more, a Festival pack is about 70% that clan with Fang-pack rarities, and three festival quests
   earn coins and a festival badge. ---------- */
const FEST = {
  boost: 1.4, themed: 0.7,
  quests: [
    { id: 'fpack', text: 'Open 3 Festival packs', goal: 3, coins: 500 },
    { id: 'fsell', text: 'Sell or auction 12 festival-clan cards', goal: 12, coins: 900 },
    { id: 'fnew', text: 'Discover 4 new festival-clan cards', goal: 4, coins: 1200 }
  ]
};
const FEST_ORDER = shuffle(rng(902107), CATS.map(c => c.id));
function festWeek(t) { const d = new Date(t || NOW()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Math.round((d - new Date(2026, 0, 5)) / 6048e5); }
function festClan(t) { const w = festWeek(t), n = FEST_ORDER.length; return FEST_ORDER[((w % n) + n) % n]; }
function festEnds() { const d = new Date(NOW()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7); return d - NOW(); }
const FEST_CACHE = { t: 0, cat: null };
function festNow() { const t = NOW(); if (t - FEST_CACHE.t > 30000 || t < FEST_CACHE.t) { FEST_CACHE.t = t; FEST_CACHE.cat = festClan(t); } return FEST_CACHE.cat; }
/* every price in the game goes through cardValue, so this one multiplier covers sales, customers and auctions */
function clanMult(cat) { return (mastered(cat) ? MASTERY_BOOST : 1) * (festNow() === cat ? FEST.boost : 1); }
function festPack() {
  const cat = festNow(), f = PROD.fang;
  return { id: 'festival', name: `${CAT[cat].name} Festival Pack`, price: 260, lvl: 3, xp: 18, theme: cat, themed: FEST.themed, odds: f.odds.slice(), last: f.last.slice(), ult: f.ult, prime: f.prime, col: CAT[cat].col, col2: CAT[cat].dark, tier: 2, blurb: `About 70% ${CAT[cat].name} cards, with the same rarities as a Fang pack. This week only.` };
}
function festState() {
  const w = festWeek();
  if (!S.fest || S.fest.week !== w) S.fest = { week: w, cat: festNow(), prog: FEST.quests.map(() => 0), claimed: FEST.quests.map(() => false) };
  return S.fest;
}
function festEvent(id, n) {
  if (!S) return;
  const st = festState(), k = FEST.quests.findIndex(q => q.id === id);
  if (k < 0 || st.prog[k] >= FEST.quests[k].goal) return;
  st.prog[k] = Math.min(FEST.quests[k].goal, st.prog[k] + (n || 1));
  if (st.prog[k] >= FEST.quests[k].goal && uiOn()) toast(`Festival quest complete: ${FEST.quests[k].text}`, 'quest');
}
function festSold(inst) { if (inst && CARD[inst.id] && CARD[inst.id].cat === festNow()) festEvent('fsell', 1); }
function claimFest(k) {
  const st = festState(), q = FEST.quests[k];
  if (!q || st.claimed[k] || st.prog[k] < q.goal) return 0;
  st.claimed[k] = true; earn(q.coins, 'quest'); passXp(50, 'festival');
  if (st.claimed.every(Boolean)) { S.badges = S.badges || {}; S.badges['fest' + st.week] = st.cat; if (uiOn()) toast(`Festival badge earned: ${CAT[st.cat].name} Festival!`, 'quest'); }
  saveNow();
  return q.coins;
}
function festBadges() { return Object.entries(S.badges || {}).filter(([k, v]) => /^fest/.test(k) && CAT[v]).map(([k, v]) => ({ week: +k.slice(4), cat: v })).sort((a, b) => b.week - a.week); }
function festPanel() {
  const st = festState(), cat = CAT[st.cat], ms = festEnds(), d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
  const rows = FEST.quests.map((q, k) => `<div class="fq"><div class="grow"><b>${esc(q.text)}</b><div class="pb"><i style="width:${st.prog[k] / q.goal * 100}%;background:${cat.col}"></i></div><span class="sub">${fmt(st.prog[k])} / ${fmt(q.goal)} · ${fmt(q.coins)} coins</span></div><button class="btn small ${st.claimed[k] ? 'dis' : st.prog[k] >= q.goal ? 'gold' : 'dis'}" data-k="${k}">${st.claimed[k] ? 'Claimed' : 'Claim'}</button></div>`).join('');
  const badges = festBadges();
  const box = showModal({ title: `${cat.name} Festival`, html: `<div class="festhead" style="--fc:${cat.col};--fd2:${cat.dark}"><img src="${iconURL('cat', st.cat, 48)}" alt=""><div><b>${cat.name} cards are worth 40% more this week</b><span class="sub">Ends in ${d} d ${h} h · ${cat.el} clan · Festival packs are in the store</span></div></div><div class="fqs">${rows}</div><p class="sub">Finish all three for the ${cat.name} Festival badge.${badges.length ? ` Badges so far: ${badges.map(b => `<span class="fbadge" style="--fc:${CAT[b.cat].col}">${CAT[b.cat].name}</span>`).join(' ')}` : ''}</p>`, buttons: [{ t: 'To the store', cls: 'gold', fn: () => go('store') }, { t: 'Close' }] });
  box.querySelectorAll('.fq .btn').forEach(b => { b.onclick = () => { const c = claimFest(+b.dataset.k); if (c) { SFX.buy(); bodyCoins(10); festPanel(); refreshCurrency(); refreshBadges(); } }; });
}
