/* ---------- economy: products and odds, pulls, market prices, selling, customers, auctions, grading, upgrades,
   levels, quests, achievements, albums, daily rewards. All timing goes through NOW() so the economy can be simulated. ---------- */

let SIM = null;
function NOW() { return SIM ? SIM.t : Date.now(); }
function uiOn() { return !SIM; }

/* ---------- the pack ladder: six tiers, each sold as a single pack or in boxes of 5 and 10 ----------
   odds are the rarity weights (Common..Mythic) for cards 1-4, last is card 5 (the pack's guarantee).
   ult is "1 in N cards" for the Cataclysm card, rolled on its own for every card: no guarantee or pity can give it. */
const PRODUCTS = [
  { id: 'hatch', name: 'Hatchling Pack', price: 45, lvl: 1, xp: 5, odds: [76, 19, 4.2, 0.7, 0.09, 0.01], ult: 1000000, prime: 50000, col: '#d0d8e4', col2: '#6a7a90', blurb: 'Cheap and cheerful. Mostly young dragons.' },
  { id: 'scale', name: 'Scale Pack', price: 100, lvl: 2, xp: 9, odds: [62, 27, 8.6, 2, 0.35, 0.05], ult: 700000, prime: 40000, col: '#7ae8a8', col2: '#1e7a52', blurb: 'Better odds on every card.' },
  { id: 'fang', name: 'Fang Pack', price: 230, lvl: 3, xp: 16, odds: [48, 32, 15, 4.2, 0.7, 0.1], last: [0, 0, 84, 13.5, 2.2, 0.3], ult: 450000, prime: 30000, col: '#7ac8ff', col2: '#1e4aa8', blurb: 'A Rare or better in every pack.' },
  { id: 'talon', name: 'Talon Pack', price: 520, lvl: 5, xp: 26, odds: [36, 34, 20, 8.4, 1.4, 0.2], last: [0, 0, 0, 90, 8.8, 1.2], ult: 300000, prime: 20000, col: '#c88aff', col2: '#4a1aa0', blurb: 'An Epic or better in every pack.' },
  { id: 'crown', name: 'Crown Pack', price: 1050, lvl: 8, xp: 38, odds: [24, 32, 26, 14, 3.4, 0.6], last: [0, 0, 0, 78, 19, 3], ult: 200000, prime: 14000, col: '#ffd36b', col2: '#9a6410', blurb: 'Epic or better, with big Legendary odds.' },
  { id: 'titan', name: 'Titan Pack', price: 2600, lvl: 11, xp: 60, odds: [10, 26, 32, 22, 8.5, 1.5], last: [0, 0, 0, 0, 88, 12], ult: 150000, prime: 10000, col: '#ff8a5a', col2: '#6a0e1e', blurb: 'A two-headed Legendary or better in every pack.' },
  { id: 'obsidian', name: 'Obsidian Pack', price: 6000, lvl: 15, xp: 90, odds: [4, 18, 32, 28, 14, 4], last: [0, 0, 0, 0, 80, 20], ult: 110000, prime: 7500, god: 8000, col: '#c8a050', col2: '#120c14', blurb: 'Black glass and gold. Two Legendaries or better are common here.' },
  { id: 'starforged', name: 'Starforged Pack', price: 15000, lvl: 22, xp: 130, odds: [0, 10, 30, 34, 19, 7], last: [0, 0, 0, 0, 70, 30], ult: 80000, prime: 5500, god: 6000, col: '#c8f0ff', col2: '#2a3a8a', blurb: 'Crystal-cut. The best odds yet at Insane and up.' },
  { id: 'cosmic', name: 'Cosmic Pack', price: 40000, lvl: 30, xp: 200, odds: [0, 0, 25, 40, 24, 11], last: [0, 0, 0, 0, 55, 45], ult: 60000, prime: 4000, god: 4500, col: '#e0b0ff', col2: '#14062a', blurb: 'Starlight sealed in foil. The place to hunt Insane, Colossal and Ascendant dragons.' }
];
const PROD = {}; PRODUCTS.forEach((p, i) => { p.i = i; p.tier = i; PROD[p.id] = p; });
/* boxes carry a full Bonus Pack (and, for 10, a coin bag worth BOX_BAG of the price), so a box of 5 has no discount and a box of 10 only a small one */
const BOX_SIZES = [1, 5, 10], BOX_DISC = { 1: 1, 5: 1, 10: 0.97 }, BOX_BAG = 0.05;
function priceOf(p, n) { n = n || 1; const off = 1 - upL('distributor') * 0.02; if (p.id === 'limited') return Math.round(p.price * off / 5) * 5; return n === 1 ? Math.round(p.price * off) : Math.round(p.price * n * BOX_DISC[n] * off / 5) * 5; }
function boxName(p, n) { return n > 1 ? `${p.name.replace(/ Pack$/, '')} Box of ${n}` : p.name; }
/* a limited box rotates every day: five packs themed on the day's spotlight clan, with boosted odds, and it sells out */
function limitedBox() {
  const d = dayKey(), R = rng(d * 977), cat = CATS[Math.floor(R() * CATS.length)].id;
  return { id: 'limited', name: `${CAT[cat].name} Spotlight`, price: 1300, lvl: 3, packs: 5, xp: 20, theme: cat, themed: 0.85, odds: [40, 32, 18, 8, 1.6, 0.4], last: [0, 0, 70, 24, 5, 1], ult: 400000, prime: 30000, col: CAT[cat].col, col2: CAT[cat].dark, tier: 2, blurb: `Box of 5 packs, 85% ${CAT[cat].name}. Today only, ${3 + upL('spotlight') - (S.limited.day === d ? S.limited.n : 0)} left.`, left: 3 + upL('spotlight') - (S.limited.day === d ? S.limited.n : 0), day: d };
}
function prodOf(id) { return id === 'limited' ? limitedBox() : id === 'festival' ? festPack() : PROD[id]; }
const PITY = 40;
const SELL_FEE = 0, AUCTION_FEE = 0.1, AUCTION_SECS = 90;

/* ---------- pulls: rarity first, then prefer cards the player does not own ---------- */
function rollFrom(w, R) { const tot = w.reduce((a, b) => a + b, 0); let x = (R || Math.random)() * tot; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return w.length - 1; }
/* the God Pack: any pack can turn into one when it is opened, never bought and never from pity. Four or five
   foil Mythics, the fifth a Legendary or Mythic, and 1 in 20 of them hides the Cataclysm card in one slot */
const GOD_ODDS = [40000, 30000, 22000, 17000, 13000, 10000, 8000, 6000, 4500], GOD_ULT = 20, GOD_PRIME = 10;
function primeOdds(prod) { return prod.prime || 40000; }
/* per-card odds of the three high tiers, worked out from the Primeval odds so the chain always holds for single cards:
   each Insane card is more common than each Colossal, then Ascendant, then Primeval, then the Cataclysm card; and as a
   tier, Insane is rarer than Mythic */
function hiOdds(prod) {
  if (prod._hi) return prod._hi;
  const P = primeOdds(prod), o = prod.odds || [1], mf = (o[5] || 0) / o.reduce((a, b) => a + b, 0), M = mf > 0 ? 1 / mf : 1e9;
  const I = Math.round(Math.max(0.186 * P, Math.min(1.15 * M, 0.29 * P))), C = Math.round(Math.max(0.45 * P, 2.1 * I)), A = Math.round(Math.max(1.056 * P, 2.1 * C));
  return (prod._hi = [I, C, A]);
}
function godOdds(prod) { return prod.god || GOD_ODDS[prod.tier || 0] || 20000; }
function rollPack(prod, theme, owned, pity, R, force) {
  R = R || Math.random;
  const god = !!(force && force.god) || R() < 1 / godOdds(prod);
  let rar = [], pityHit = false;
  if (god) {
    rar = [5, 5, 5, 5, R() < 0.5 ? 4 : 5];
    if (R() < 1 / GOD_ULT) rar[Math.floor(R() * 4)] = TOP;
    if (R() < 1 / GOD_PRIME) { const k = rar.indexOf(5); if (k >= 0) rar[k] = PRIME; }
    /* a God Pack can also lift one more Mythic slot into the high tiers */
    { const k = rar.indexOf(5), g = R(); if (k >= 0) rar[k] = g < 1 / 30 ? ASCEND : g < 1 / 12 ? COLOSSAL : g < 1 / 4 ? INSANE : 5; }
  } else {
    const ho = hiOdds(prod);
    for (let i = 0; i < 5; i++) rar.push(R() < 1 / prod.ult ? TOP : R() < 1 / primeOdds(prod) ? PRIME : R() < 1 / ho[2] ? ASCEND : R() < 1 / ho[1] ? COLOSSAL : R() < 1 / ho[0] ? INSANE : rollFrom(i === 4 && prod.last ? prod.last : charmOdds(prod.odds), R));
    if (pity + 1 >= PITY && !rar.some(r => r >= 4)) { const k = rar.indexOf(Math.min(...rar)); rar[k] = R() < 0.92 ? 4 : 5; pityHit = true; }
  }
  rar.sort((a, b) => rRank(a) - rRank(b));
  const used = new Set(), cards = [], themed = prod.themed || 0.6;
  for (const r of rar) {
    const c = r === TOP && !used.has(ULT_ID) ? ULT : r === PRIME ? pickPrime(owned, used, R) : isHi(r) ? pickHi(r, theme, owned, used, R) : pickCard(theme, themed, r === TOP ? 5 : r, owned, used, R);
    used.add(c.id);
    cards.push({ id: c.id, r: c.r, foil: god || R() < 0.035 });
  }
  /* the reveal order is random, so the best card can come first, last or anywhere between */
  shuffle(R, cards);
  return { cards, pity: rar.some(r => r >= 4) ? 0 : pity + 1, pityHit, god };
}
/* high-tier cards: the themed clan's card when it has one at that tier, otherwise any, unfound ones first */
function pickHi(r, theme, owned, used, R) {
  const all = BY_R[r].filter(c => !used.has(c.id)), mine = all.filter(c => c.cat === theme), pool = mine.length && R() < 0.6 ? mine : all;
  const fresh = pool.filter(c => !owned[c.id]);
  return pick(R, fresh.length && R() < 0.7 ? fresh : pool);
}
/* Primeval dragons come from every pack equally, unfound ones first */
function pickPrime(owned, used, R) {
  const all = PRIME_CARDS.filter(c => !used.has(c.id)), fresh = all.filter(c => !owned[c.id]), pool = fresh.length ? fresh : all;
  return pool[Math.floor(R() * pool.length)];
}
function pickCard(theme, themed, r, owned, used, R) {
  const cats = CATS.map(c => c.id);
  const first = theme && theme !== 'mixed' && R() < themed ? theme : cats[Math.floor(R() * cats.length)];
  const order = [first].concat(shuffle(R, cats.filter(c => c !== first)));
  for (const cid of order) {
    const pool = (BY_CR[cid + r] || []).filter(c => !used.has(c.id) && !owned[c.id]);
    if (pool.length) return pool[Math.floor(R() * pool.length)];
  }
  const dup = (BY_CR[first + r] || []).filter(c => !used.has(c.id));
  if (dup.length) return dup[Math.floor(R() * dup.length)];
  const any = BY_R[r].filter(c => !used.has(c.id));
  return any[Math.floor(R() * any.length)];
}
/* copies owned per card id. Read-only for callers: it is cached until the card list changes (a card added, removed or
   the list replaced), since achievements and badges ask for it many times a second */
let OWNED = { s: null, a: null, n: -1, f: null, l: null, o: null };
function ownedCounts() {
  const c = S.cards, n = c.length, f = n ? c[0].uid : null, l = n ? c[n - 1].uid : null;
  if (OWNED.s === S && OWNED.a === c && OWNED.n === n && OWNED.f === f && OWNED.l === l) return OWNED.o;
  const o = {}; for (const x of c) o[x.id] = (o[x.id] || 0) + 1;
  OWNED = { s: S, a: c, n, f, l, o };
  return o;
}
function ownedCount(id) { let n = 0; for (const c of S.cards) if (c.id === id) n++; return n; }
function instByUid(uid) { return S.cards.find(c => c.uid === uid); }
function addCard(id, foil, src) {
  const inst = { uid: newCardUid(), id, foil: !!foil, grade: 0, at: Math.round(NOW() / 60000) * 60000 };
  S.cards.push(inst);
  const c = CARD[id], isNew = !S.seen[id];
  let bonus = 0;
  if (isNew) { S.seen[id] = 1; S.fresh[id] = 1; checkMastery(c.cat); if (c.cat === festNow()) festEvent('fnew', 1); if (src === 'pack') { gainXp(2 + Math.min(5, CARD[id].r) * 3); bonus = DISC_BONUS[Math.min(5, c.r)]; earn(bonus, 'discover'); } }
  S.stats.pulls[c.r]++;
  const v = cardValue(inst);
  if (!S.stats.best || v > S.stats.best.v) S.stats.best = { id, v, foil: !!foil, at: NOW() };
  return { inst, c, isNew, r: c.r, foil: !!foil, v, bonus };
}
/* ---------- bonuses ----------
   A first-time card from a pack pays a small discovery bonus. About 1 pack in 25 throws in a Lucky Bonus after its last
   card: a coin bag, or one extra Rare or Epic card. Boxes of 5 come with a full five-card Bonus Pack holding a sure Rare
   or Epic; boxes of 10 with a Bonus Pack holding a sure Epic, and a coin bag. None of these can ever be Legendary or better, a Primeval dragon
   or the Cataclysm card, and none of them touch those odds: they are rolled separately, after the pack. */
const DISC_BONUS = [1, 2, 3, 5, 8, 12], LUCKY_ODDS = 25;
function luckyRarity(R) { return R() < 0.75 ? 2 : 3; }
function sleeveRarity(kind, R) { return kind === 'E' ? 3 : R() < 0.8 ? 2 : 3; }
function bonusCard(theme, themed, r, R) { return pickCard(theme || 'mixed', themed || 0.6, Math.min(3, r), ownedCounts(), new Set(), R); }
function openPackItem(item, force) {
  const prod = item.prod === 'limited' ? Object.assign({}, limitedBox(), { left: 1 }) : prodOf(item.prod);
  const res = rollPack(prod, item.theme, ownedCounts(), S.pity, null, force);
  if (item.prod === 'festival' && item.theme === festNow()) festEvent('fpack', 1);
  /* a box's Bonus Pack is a full pack of five that also guarantees one Rare or Epic (an Epic from a box of 10). The
     guarantee only replaces the weakest card when nothing that good came up, so it can never make a Legendary or better,
     and the normal per-card rolls for the rarest tiers are untouched */
  let bonusSlot = null;
  if (item.bonus) {
    const want = sleeveRarity(item.bonus, Math.random);
    if (!res.cards.some(c => rRank(c.r) >= want)) {
      const k = res.cards.reduce((bi, c, i, a) => rRank(c.r) < rRank(a[bi].r) ? i : bi, 0), ids = new Set(res.cards.map(c => c.id));
      let c = null; for (let t = 0; t < 12 && (!c || ids.has(c.id)); t++) c = bonusCard(item.theme, prod.themed, want, Math.random);
      res.cards[k] = { id: c.id, r: c.r, foil: false }; bonusSlot = { r: c.r };
    }
  }
  if (S.boost && S.boost.charm > 0) S.boost.charm--;
  if (res.god) S.stats.god = (S.stats.god || 0) + 1;
  S.pity = res.pity;
  S.items = S.items.filter(i => i.iid !== item.iid);
  S.stats.packs++;
  const reveal = res.cards.map(g => addCard(g.id, g.foil, 'pack'));
  questEvent('pack', 1);
  passXp(2 + (prod.tier || 0), 'pack');
  if (reveal.some(r => r.r >= 2)) questEvent('rarepull', 1);
  if (reveal.some(r => r.r >= 4)) questEvent('legpull', 1);
  { const nn = reveal.filter(r => r.isNew).length; if (nn) questEvent('discover', nn); }
  gainXp(prod.xp);
  let lucky = null;
  if (!res.god && Math.random() < 1 / LUCKY_ODDS) {
    if (Math.random() < 0.5) { const coins = Math.max(20, Math.round((item.paid || prod.price) * (0.3 + Math.random() * 0.6) / 5) * 5); earn(coins, 'lucky'); lucky = { kind: 'coins', coins }; }
    else { const c = bonusCard(item.theme, prod.themed, luckyRarity(Math.random), Math.random); lucky = { kind: 'card', rv: addCard(c.id, false, 'pack') }; }
    S.stats.lucky = (S.stats.lucky || 0) + 1;
  }
  saveNow();
  return { reveal, pityHit: res.pityHit, god: res.god, lucky, bonusSlot, bonus: !!item.bonus };
}
function addPackItem(prod, theme, src) { const it = { iid: newUid('p'), type: 'pack', prod, theme: theme || 'mixed', src: src || 'shop', at: NOW() }; S.items.push(it); return it; }
function buyProduct(pid, theme, n) {
  const p = prodOf(pid);
  n = pid === 'limited' ? p.packs : (n || 1);
  const cost = priceOf(p, n);
  if (!p || S.level < p.lvl || S.coins < cost) return null;
  if (pid === 'festival') theme = p.theme;
  if (pid === 'limited') { if (p.left <= 0) return null; if (S.limited.day !== p.day) S.limited = { day: p.day, n: 0 }; S.limited.n++; theme = p.theme; }
  S.coins -= cost; S.stats.spent += cost;
  const items = [];
  if (n > 1) { const it = { iid: newUid('b'), type: 'box', prod: pid, theme: theme || 'mixed', n, at: NOW() }; S.items.push(it); items.push(it); }
  else { const it = addPackItem(pid, theme, 'shop'); it.paid = cost; items.push(it); }
  questEvent('buy', 1);
  save(); refreshCurrency();
  return items;
}
function packsLeft() { return S.items.length; }
function openBoxItem(item) {
  S.items = S.items.filter(i => i.iid !== item.iid);
  const out = [];
  const per = Math.round(priceOf(prodOf(item.prod), item.n) / item.n);
  for (let i = 0; i < item.n; i++) { const it = addPackItem(item.prod, item.theme, 'box'); it.paid = per; out.push(it); }
  if (item.n >= 5) { const sl = addPackItem(item.prod, item.theme, 'bonus'); sl.bonus = item.n >= 10 ? 'E' : 'R'; sl.paid = 0; out.push(sl); }
  if (item.n >= 10) { out.bag = Math.round(priceOf(prodOf(item.prod), item.n) * BOX_BAG / 5) * 5; earn(out.bag, 'bonus'); }
  saveNow();
  return out;
}

/* ---------- market: every category has a price index that drifts, with hot and cold categories each day ---------- */
const TICK_MS = 90 * 1000, HIST = 24;
function marketDay() {
  const d = dayKey(new Date(NOW()));
  if (S.market.day === d) return;
  const R = rng(d * 131 + 7), ids = shuffle(R, CATS.map(c => c.id));
  S.market.day = d; S.market.hot = ids.slice(0, 3); S.market.cold = ids.slice(3, 6);
}
function marketTarget(cat) { return S.market.hot.includes(cat) ? 1.45 : S.market.cold.includes(cat) ? 0.72 : 1; }
function marketTick(force) {
  marketDay();
  const M = S.market, now = NOW();
  if (!M.t) { M.t = now; for (const c of CATS) { M.idx[c.id] = Math.round(marketTarget(c.id) * (0.9 + Math.random() * 0.2) * 1e4) / 1e4; M.hist[c.id] = [M.idx[c.id]]; } }
  let n = Math.min(24, Math.floor((now - M.t) / TICK_MS));
  if (force) n = Math.max(n, 1);
  for (let k = 0; k < n; k++) {
    for (const c of CATS) {
      const tgt = marketTarget(c.id), cur = M.idx[c.id] || 1;
      /* four decimals is plenty for a price index and keeps the save small */
      const v = Math.round(clamp(cur + (tgt - cur) * 0.18 + marketNoise(c.id), 0.45, 2.4) * 1e4) / 1e4;
      S.market.next[c.id] = null;
      M.idx[c.id] = v;
      const h = M.hist[c.id] || (M.hist[c.id] = []);
      h.push(v); if (h.length > HIST) h.shift();
    }
    M.t += TICK_MS;
  }
  if (n) save();
  return n;
}
function catIdx(cat) { return S.market.idx[cat] || 1; }
const GRADE_MULT = [1, 0.7, 0.8, 0.85, 0.9, 1, 1.15, 1.35, 1.7, 2.5, 5];
function cardValue(inst, cat) {
  const c = CARD[inst.id];
  return Math.max(1, Math.round(c.base * catIdx(cat || c.cat) * clanMult(cat || c.cat) * starMult(inst) * (inst.grade ? GRADE_MULT[inst.grade] * (1 + upL('sleeves') * 0.04) : 1) * (inst.foil ? 2 : 1)));
}
function baseValue(id) { const c = CARD[id]; return Math.max(1, Math.round(c.base * catIdx(c.cat))); }
function trendOf(cat) { const h = S.market.hist[cat] || [1]; return h.length < 2 ? 0 : (h[h.length - 1] - h[Math.max(0, h.length - 4)]) / h[Math.max(0, h.length - 4)]; }
function locked(uid) { return S.display.includes(uid) || S.auctions.some(a => a.uid === uid) || S.grading.some(g => g.uid === uid) || expBusy(uid); }
function removeCard(uid) {
  const i = S.cards.findIndex(c => c.uid === uid);
  if (i < 0) return null;
  const inst = S.cards.splice(i, 1)[0];
  S.display = S.display.map(u => u === uid ? null : u);
  return inst;
}
function earn(n, why) { S.coins += n; S.stats.earned += n; if (SIM) { SIM.why = SIM.why || {}; SIM.why[why || 'other'] = (SIM.why[why || 'other'] || 0) + n; } if (why === 'sale') questEvent('salecoins', n); save(); refreshCurrency(); }
/* what the market pays for a card right now: its value with today's clan price, plus the Appraiser's cut */
function salePrice(inst) { return Math.round(cardValue(inst) * (1 + upL('appraiser') * 0.02 + repL('sale') * 0.02)); }
function sellCard(uid) {
  const inst = instByUid(uid);
  if (!inst || locked(uid)) return 0;
  const v = salePrice(inst);
  removeCard(uid);
  festSold(inst);
  S.stats.sold++;
  earn(v, 'sale');
  passXp(Math.min(6, Math.floor(Math.sqrt(v) / 8)), 'sale');
  questEvent('sell', 1);
  gainXp(1 + Math.floor(Math.sqrt(v) / 3));
  return v;
}
function spareCopies(keepOne) { const seen = {}, out = []; const list = S.cards.slice().sort((a, b) => (b.grade - a.grade) || (b.foil - a.foil)); for (const c of list) { if (locked(c.uid)) { seen[c.id] = 1; continue; } if (keepOne && !seen[c.id]) { seen[c.id] = 1; continue; } out.push(c); } return out; }

/* ---------- customers ---------- */
const NAMES_A = ['Pip', 'Mara', 'Tobin', 'Juno', 'Ezra', 'Wren', 'Odo', 'Lumi', 'Bram', 'Kit', 'Nell', 'Rafi', 'Suki', 'Dax', 'Ivy', 'Moss', 'Yara', 'Fenn', 'Quill', 'Rue', 'Abe', 'Zia', 'Hollis', 'Mabel'];
const NAMES_B = ['the Collector', 'from Uptown', 'the Kid', 'Sparkfield', 'Quickcoin', 'the Grandmother', 'Moonbeam', 'the Trader', 'Bramblecot', 'the Fan', 'Silverleaf', 'the Professor', 'Pocketwatch', 'the Tourist'];
function customerSlots() { return 3 + upL('bell') + upL('expand'); }
function customerGap() { return 95 * (1 - repL('flow') * 0.05) * Math.pow(0.84, upL('bell')) * (1 - upL('sign') * 0.07) * 1000 * (1 - Math.min(0.35, S.level * 0.025)); }
function decorBonus() { return 1 + upL('decor') * 0.08; }
function newCustomer(R) {
  R = R || Math.random;
  const lv = S.level, o = ownedCounts(), ownedIds = Object.keys(o);
  const vip = R() < vipBase(upL('decor')) + upL('billboard') * 0.03;
  const maxR = clamp(1 + Math.floor(lv / 3) + (vip ? 1 : 0), 1, 5);
  const roll = R();
  let want;
  if (roll < 0.34) { const cat = pick(R, CATS).id, r = Math.floor(R() * (maxR + 1)); want = { kind: 'cat', cat, r, mult: 1.6 + R() * 1.0 + r * 0.15 }; }
  else if (roll < 0.58) { const r = Math.min(maxR, Math.floor(R() * (maxR + 1))); want = { kind: 'rar', r, mult: 1.5 + R() * 0.9 }; }
  else if (roll < 0.8) { const pool = ownedIds.length && R() < 0.65 ? ownedIds.map(id => CARD[id]).filter(c => c.r <= maxR) : CARDS.filter(c => c.r <= maxR); const c = pool.length ? pick(R, pool) : pick(R, CARDS); want = { kind: 'card', id: c.id, mult: 2.4 + R() * 1.4 }; }
  else { const cat = pick(R, CATS).id; want = { kind: 'bulk', cat, n: 3, mult: 2.6 + R() * 1.2 }; }
  if (vip) want.mult *= 1.4;
  want.mult *= 1 + upL('billboard') * 0.04;
  const dur = (5 + R() * 5) * 60 * 1000 * (1 + upL('lounge') * 0.3);
  return { id: newUid('k'), name: pick(R, NAMES_A) + ' ' + pick(R, NAMES_B), face: Math.floor(R() * 1e9), vip, want, tip: Math.round(6 + R() * 16 + lv * 2.5), arrived: NOW(), until: NOW() + dur };
}
function customerTick() {
  const now = NOW();
  const before = S.customers.length;
  S.customers = S.customers.filter(c => c.until > now);
  let added = 0;
  if (!S.nextCustomer) S.nextCustomer = now + 8000;
  while (S.nextCustomer <= now && S.customers.length < customerSlots()) {
    S.customers.push(newCustomer());
    added++;
    S.nextCustomer += customerGap() * (0.7 + Math.random() * 0.6);
    if (now - S.nextCustomer > customerGap() * 3) S.nextCustomer = now + customerGap() * 0.5;
  }
  if (S.customers.length >= customerSlots() && S.nextCustomer < now) S.nextCustomer = now + customerGap() * 0.5;
  if (added || before !== S.customers.length) save();
  return added;
}
function wantText(w) {
  if (w.kind === 'cat') return `any ${w.r ? RAR[w.r].name + ' or better ' : ''}${CAT[w.cat].name} card`;
  if (w.kind === 'rar') return `any ${RAR[w.r].name} card`;
  if (w.kind === 'card') return CARD[w.id].name;
  return `${w.n} ${CAT[w.cat].name} cards`;
}
function matches(w, inst) { const c = CARD[inst.id]; if (w.kind === 'cat') return c.cat === w.cat && c.r >= w.r; if (w.kind === 'rar') return c.r === w.r; if (w.kind === 'card') return c.id === w.id; return c.cat === w.cat; }
function levelBonus() { return 1 + Math.max(0, S.level - 3) * 0.04; }
function offerFor(cu, insts) { return Math.round(insts.reduce((a, i) => a + cardValue(i), 0) * cu.want.mult * decorBonus() * levelBonus()); }
function serveCustomer(cid, uids) {
  const cu = S.customers.find(c => c.id === cid);
  if (!cu) return 0;
  const insts = uids.map(instByUid).filter(Boolean);
  const need = cu.want.kind === 'bulk' ? cu.want.n : 1;
  if (insts.length !== need || insts.some(i => !matches(cu.want, i) || locked(i.uid))) return 0;
  const pay = offerFor(cu, insts), tip = cu.tip;
  for (const i of insts) { removeCard(i.uid); festSold(i); }
  S.customers = S.customers.filter(c => c !== cu);
  S.stats.customers++; S.stats.sold += insts.length;
  earn(pay + tip, 'sale');
  questEvent('customer', 1); questEvent('sell', insts.length); passXp(6, 'customer');
  gainXp(15 + Math.floor(Math.sqrt(pay) / 2));
  saveNow();
  return pay + tip;
}

/* ---------- auctions against NPC bidders (the whole bid schedule is fixed at listing, so reloads are consistent) ---------- */
const AUCTION_SLOTS = 5;
function auctionSlots() { return AUCTION_SLOTS + upL('auctioneer'); }
/* the podium upgrade draws bigger crowds now that every player has five auction slots */
function podiumBonus() { return 1 + upL('podium') * 0.06; }
function startAuction(uid) {
  const inst = instByUid(uid);
  if (!inst || locked(uid) || S.auctions.length >= auctionSlots()) return null;
  const c = CARD[inst.id], v = cardValue(inst), now = NOW(), dur = AUCTION_SECS * 1000;
  const hot = S.market.hot.includes(c.cat) ? 1.12 : S.market.cold.includes(c.cat) ? 0.9 : 1;
  const R = rng(Math.floor(Math.random() * 1e9));
  const final = Math.round(v * hot * (0.8 + R() * 0.75 + (R() < 0.12 ? 0.6 : 0)) * (inst.grade >= 8 ? 1.1 : 1) * podiumBonus() * (1 + repL('sale') * 0.02 + repL('crowd') * 0.03));
  const nb = 3 + Math.floor(R() * 4), bids = [];
  let amt = Math.max(1, Math.round(v * 0.5));
  for (let i = 0; i < nb + 4; i++) {
    const t = Math.round(dur * (0.06 + 0.9 * Math.pow((i + 1) / (nb + 5), 1.4)));
    amt = Math.min(final, Math.round(amt + (final - amt) * (0.25 + R() * 0.35)));
    if (i === nb + 3) amt = final;
    bids.push({ t, name: pick(R, NAMES_A) + ' ' + pick(R, ['K.', 'B.', 'T.', 'M.', 'R.', 'J.', 'S.']), amt });
  }
  const a = { id: newUid('a'), uid, start: now, end: now + dur, bids, final, est: v };
  S.auctions.push(a);
  questEvent('auction', 1);
  saveNow();
  return a;
}
function auctionNow(a) { const t = NOW() - a.start; let cur = null; for (const b of a.bids) if (b.t <= t) cur = b; return cur; }
function auctionTick() {
  const done = [];
  for (const a of S.auctions.slice()) {
    if (NOW() < a.end) continue;
    const inst = removeCard(a.uid);
    S.auctions = S.auctions.filter(x => x !== a);
    if (!inst) continue;
    const net = Math.round(a.final * (1 - AUCTION_FEE));
    S.stats.auctions++; S.stats.sold++; festSold(inst);
    if (net > (S.stats.bestAuction || 0)) S.stats.bestAuction = net;
    earn(net, 'sale');
    questEvent('auctionwin', 1); passXp(10, 'auction');
    gainXp(10 + Math.floor(Math.sqrt(net) / 3));
    done.push({ a, inst, net });
  }
  if (done.length) saveNow();
  return done;
}

/* ---------- grading ----------
   Five grading slots from the start, each with its own timer. A finished card waits in its slot, still sealed, until the
   player reveals it (one by one or all at once); only then does the grade land on the card. The Grading Lab upgrade makes
   graders faster and gives low grades a second look. */
/* with five slots, grading pays a little more in fees and a little less in XP than the single slot did, so the early levels
   do not race ahead */
const GRADE_SLOTS = 5, GRADE_FEE = 0.15, GRADE_W = [1, 1, 2, 3, 10, 18, 25, 25, 12, 3];
function gradeFee(inst) { return Math.max(15, Math.round(cardValue(inst) * GRADE_FEE)); }
function gradeTime() { return Math.round(LAB_T[Math.min(upL('lab'), LAB_T.length - 1)] * (1 - upL('grader') * 0.1)) * 1000; }
function gradeSlots() { return GRADE_SLOTS + upL('grader'); }
function gradeRoll(R) {
  R = R || Math.random;
  let g = rollFrom(GRADE_W, R) + 1;
  if (R() < labSecond(upL('lab'))) g = Math.max(g, rollFrom(GRADE_W, R) + 1);
  return g;
}
function gradeCopy(id) { return S.cards.filter(i => i.id === id && !i.grade && !locked(i.uid)).sort((a, b) => cardValue(b) - cardValue(a))[0] || null; }
function startGrading(uid) {
  const inst = instByUid(uid);
  if (!inst || inst.grade || locked(uid) || S.grading.length >= gradeSlots()) return null;
  const fee = gradeFee(inst);
  if (S.coins < fee) return null;
  S.coins -= fee; S.stats.spent += fee;
  const job = { uid, start: NOW(), end: NOW() + gradeTime(), grade: gradeRoll() };
  S.grading.push(job);
  questEvent('grade', 1);
  refreshCurrency(); saveNow();
  return job;
}
/* several at once: refused whole if the slots or the coins are not there for all of them */
function gradeMany(uids) {
  const list = [...new Set(uids)].map(instByUid).filter(i => i && !i.grade && !locked(i.uid));
  if (!list.length || list.length > gradeSlots() - S.grading.length) return 0;
  if (list.reduce((a, i) => a + gradeFee(i), 0) > S.coins) return 0;
  let n = 0; for (const i of list) if (startGrading(i.uid)) n++;
  return n;
}
function gradingTick() {
  const done = [];
  for (const j of S.grading) if (!j.ready && NOW() >= j.end) { j.ready = true; const inst = instByUid(j.uid); if (inst) done.push({ inst, grade: j.grade }); }
  const n = S.grading.length; S.grading = S.grading.filter(j => instByUid(j.uid));
  if (done.length || n !== S.grading.length) saveNow();
  return done;
}
function revealGrade(uid) {
  const j = S.grading.find(x => x.uid === uid && x.ready);
  if (!j) return null;
  S.grading = S.grading.filter(x => x !== j);
  const inst = instByUid(uid);
  if (!inst) return null;
  inst.grade = j.grade; S.stats.graded++; if (j.grade === 10) S.stats.gem10++; gainXp(4 + Math.ceil(j.grade / 2)); passXp(10 + j.grade, 'grade');
  saveNow();
  return { inst, grade: j.grade };
}

/* ---------- display case, tip jar and upgrades ---------- */
function displaySlots() { const l = upL('case'); return 3 + 2 * Math.min(l, 4) + Math.max(0, l - 4) + upL('expand'); }
function setDisplay(i, uid) {
  if (i >= displaySlots()) return false;
  while (S.display.length < displaySlots()) S.display.push(null);
  if (uid && locked(uid) && !S.display.includes(uid)) return false;
  S.display = S.display.map(u => u === uid ? null : u);
  S.display[i] = uid;
  if (uid) questEvent('display', 1);
  save();
  return true;
}
/* visitors tip on what they see, but a single trophy card cannot carry the shop: above 4,000 coins a card's pull on tips
   grows only with the square root, so a lucky Primeval or Cataclysm on display is a nice bonus rather than a runaway */
const TIP_KNEE = 4000;
function tipWorth(v) { return v <= TIP_KNEE ? v : TIP_KNEE + Math.sqrt((v - TIP_KNEE) * TIP_KNEE) * 0.5; }
function displayRate() { let v = 0; for (const u of S.display) { const i = u && instByUid(u); if (i) v += tipWorth(cardValue(i)); } return v * 0.004 * decorBonus() * (1 + upL('sleeves') * 0.1) + vendingAt(upL('vending'), S.level); }
/* the tip jar: full rate while the game is open and in view, a fifth of it while away (closed, or a hidden tab). It keeps
   filling for the Vault's window (8 hours at first, up to 48) and holds that window's worth of away-rate tips. Time is
   real elapsed time, clamped: a clock that jumps back counts as nothing, beyond the window counts as nothing more. */
const JAR = { away: 0.2, hours: [8, 12, 16, 24, 36, 48] };
function jarHours() { return JAR.hours[Math.min(JAR.hours.length - 1, upL('vault'))]; }
function jarCap() { return Math.max(200, displayRate() * JAR.away * jarHours() * 60); }
function jarTick() {
  const now = NOW(), raw = Math.max(0, now - (S.jar.t || now)), away = raw > 5000 || (typeof document !== 'undefined' && document.hidden && !SIM);
  const dt = Math.min(raw, jarHours() * 3600 * 1000);
  S.jar.t = now;
  const add = displayRate() * (away ? JAR.away : 1) * dt / 60000;
  S.jar.v = Math.min(S.jar.v + add, Math.max(jarCap(), S.jar.v));
  return away ? add : 0;
}
function collectJar() { jarTick(); const n = Math.floor(S.jar.v); if (n < 1) return 0; S.jar.v -= n; earn(n, 'jar'); saveNow(); return n; }

/* ---------- levels ---------- */
function xpNeed(l) { return Math.round(70 * Math.pow(l, 1.35)); }
function gainXp(n) {
  if (S.boost && S.boost.xp > NOW()) n *= 2;
  n = Math.round(n * reopenXpMult());
  S.xp += n;
  let ups = 0;
  while (S.xp >= xpNeed(S.level)) { S.xp -= xpNeed(S.level); S.level++; ups++; const bonus = 25 * S.level; S.coins += bonus; S.stats.earned += bonus; if (uiOn()) levelUpFx(S.level, bonus); }
  return ups;
}

/* ---------- daily reward, quests, achievements, albums ---------- */
const DAILY_CAL = [{ coins: 60, prod: 'scale' }, { coins: 100, prod: 'scale' }, { coins: 150, prod: 'fang' }, { coins: 200, prod: 'fang' }, { coins: 300, prod: 'talon' }, { coins: 400, prod: 'talon' }, { coins: 500, box: 'fang' }];
function dailyText(rw) { return `${fmt(rw.coins)} coins + ${rw.box ? 'a ' + PROD[rw.box].name.replace(/ Pack$/, '') + ' Box of 5' : 'a ' + PROD[rw.prod].name}`; }
function dailyState() { const d = dayKey(new Date(NOW())); return { d, ready: S.daily.day !== d }; }
function claimDaily() {
  const { d, ready } = dailyState();
  if (!ready) return null;
  /* a seven-day calendar: missing one day keeps the streak, missing two starts it again */
  const y = new Date(NOW()); y.setDate(y.getDate() - 1); const y2 = new Date(NOW()); y2.setDate(y2.getDate() - 2);
  S.daily.streak = S.daily.day === dayKey(y) || S.daily.day === dayKey(y2) ? S.daily.streak + 1 : 1;
  S.daily.day = d;
  const day = (S.daily.streak - 1) % 7, rw = DAILY_CAL[day];
  if (rw.box) { S.items.push({ iid: newUid('b'), type: 'box', prod: rw.box, theme: 'mixed', n: 5, at: NOW() }); }
  if (rw.prod) addPackItem(rw.prod, 'mixed', 'daily');
  if (upL('club')) addPackItem(clubProd(upL('club')), 'mixed', 'club');
  earn(rw.coins, 'daily'); passXp(25, 'daily');
  saveNow();
  return { coins: rw.coins, prod: rw.prod || rw.box, streak: S.daily.streak, day: day + 1, text: dailyText(rw) };
}
const QUEST_POOL = [
  { id: 'pack', text: 'Open 3 packs', goal: 3, coins: 90 },
  { id: 'sell', text: 'Sell 12 cards', goal: 12, coins: 70 },
  { id: 'customer', text: 'Serve 2 customers', goal: 2, coins: 100 },
  { id: 'auction', text: 'Start an auction', goal: 1, coins: 80 },
  { id: 'grade', text: 'Grade a card', goal: 1, coins: 70 },
  { id: 'salecoins', text: 'Earn 600 coins from sales', goal: 600, coins: 110 },
  { id: 'rarepull', text: 'Pull a Rare or better', goal: 1, coins: 60 },
  { id: 'display', text: 'Put a card on display', goal: 1, coins: 50 },
  { id: 'discover', text: 'Discover 4 new cards', goal: 4, coins: 90 },
  { id: 'upgrade', text: 'Buy a shop upgrade', goal: 1, coins: 120 }
];
const WEEKLY_POOL = [
  { id: 'pack', text: 'Open 30 packs', goal: 30, coins: 900, prod: 'fang' },
  { id: 'customer', text: 'Serve 20 customers', goal: 20, coins: 1200, prod: 'fang' },
  { id: 'salecoins', text: 'Earn 12,000 coins from sales', goal: 12000, coins: 1500, prod: 'talon' },
  { id: 'auctionwin', text: 'Complete 6 auctions', goal: 6, coins: 1000, prod: 'fang' },
  { id: 'legpull', text: 'Pull 2 Legendary or better cards', goal: 2, coins: 1400, prod: 'talon' },
  { id: 'discover', text: 'Discover 40 new cards', goal: 40, coins: 1100, prod: 'fang' },
  { id: 'upgrade', text: 'Buy 4 shop upgrade levels', goal: 4, coins: 1500, prod: 'talon' }
];
function weekKey() { const d = new Date(NOW()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); }
function ensureQuests() {
  const d = dayKey(new Date(NOW())), w = weekKey();
  if (S.quests.day !== d || !S.quests.list.length) {
    const R = rng(d * 31 + hashStr(S.device)), ids = shuffle(R, QUEST_POOL.map(q => q.id)).slice(0, 3);
    S.quests = { day: d, list: ids.map(id => ({ id, prog: 0, done: false, claimed: false })) };
  }
  if (S.weekly.week !== w || !S.weekly.list.length) {
    const R = rng(w * 17 + hashStr(S.device)), ids = shuffle(R, WEEKLY_POOL.map(q => q.id)).slice(0, 3);
    S.weekly = { week: w, list: ids.map(id => ({ id, prog: 0, done: false, claimed: false })) };
  }
}
function questEvent(key, n) {
  if (!S.quests) return;
  ensureQuests();
  for (const [list, pool, label] of [[S.quests.list, QUEST_POOL, 'Quest'], [S.weekly.list, WEEKLY_POOL, 'Weekly quest']]) for (const q of list) {
    if (q.id !== key || q.done) continue;
    const def = pool.find(x => x.id === q.id);
    q.prog = Math.min(def.goal, q.prog + n);
    if (q.prog >= def.goal) { q.done = true; if (uiOn()) toast(`${label} complete: ${def.text}`, 'quest'); }
  }
  if (uiOn()) refreshBadges();
}
function claimQuest(i, weekly) {
  const list = weekly ? S.weekly.list : S.quests.list, q = list[i];
  if (!q || !q.done || q.claimed) return 0;
  q.claimed = true;
  const def = (weekly ? WEEKLY_POOL : QUEST_POOL).find(x => x.id === q.id);
  if (def.prod) addPackItem(def.prod, 'mixed', 'quest');
  earn(def.coins, 'quest'); passXp(weekly ? 120 : 30, 'quest');
  gainXp(weekly ? 80 : 25);
  saveNow();
  return def.coins;
}
const ACHS = [
  { id: 'pack1', text: 'Open your first pack', coins: 20, test: () => S.stats.packs >= 1 },
  { id: 'pack25', text: 'Open 25 packs', coins: 120, test: () => S.stats.packs >= 25 },
  { id: 'pack100', text: 'Open 100 packs', coins: 450, test: () => S.stats.packs >= 100 },
  { id: 'sell1', text: 'Sell your first card', coins: 20, test: () => S.stats.sold >= 1 },
  { id: 'sell100', text: 'Sell 100 cards', coins: 200, test: () => S.stats.sold >= 100 },
  { id: 'cust1', text: 'Serve your first customer', coins: 30, test: () => S.stats.customers >= 1 },
  { id: 'cust25', text: 'Serve 25 customers', coins: 300, test: () => S.stats.customers >= 25 },
  { id: 'auc1', text: 'Complete an auction', coins: 40, test: () => S.stats.auctions >= 1 },
  { id: 'auc10', text: 'Complete 10 auctions', coins: 350, test: () => S.stats.auctions >= 10 },
  { id: 'grade1', text: 'Grade a card', coins: 30, test: () => S.stats.graded >= 1 },
  { id: 'gem10', text: 'Get a perfect grade 10', coins: 400, test: () => S.stats.gem10 >= 1 },
  { id: 'own50', text: 'Discover 50 cards', coins: 70, test: () => Object.keys(S.seen).length >= 50 },
  { id: 'own120', text: 'Discover 120 cards', coins: 250, test: () => Object.keys(S.seen).length >= 120 },
  { id: 'own200', text: 'Discover 200 cards', coins: 750, test: () => Object.keys(S.seen).length >= 200 },
  { id: 'own400', text: 'Discover 400 cards', coins: 2000, test: () => Object.keys(S.seen).length >= 400 },
  { id: 'own600', text: 'Discover 600 cards', coins: 6000, test: () => Object.keys(S.seen).length >= 600 },
  { id: 'own1000', text: 'Discover 1,000 cards', coins: 4000, test: () => Object.keys(S.seen).length >= 1000 },
  { id: 'own1500', text: 'Discover 1,500 cards', coins: 9000, test: () => Object.keys(S.seen).length >= 1500 },
  { id: 'clans25', text: `Discover a card from all ${CATS.length} clans`, coins: 800, test: () => CATS.every(c => albumCount(c.id) > 0) },
  { id: 'epic', text: 'Pull an Epic card', coins: 60, test: () => S.stats.pulls[3] > 0 },
  { id: 'legend', text: 'Pull a two-headed Legendary dragon', coins: 300, test: () => S.stats.pulls[4] > 0 },
  { id: 'mythic', text: 'Pull a three-headed Mythic dragon', coins: 1500, test: () => S.stats.pulls[5] > 0 },
  { id: 'top', text: 'Pull Thrennax, the Cataclysm card', coins: 50000, test: () => S.stats.pulls[TOP] > 0 },
  { id: 'insane1', text: 'Pull an Insane dragon', coins: 5000, test: () => (S.stats.pulls[INSANE] || 0) > 0 },
  { id: 'colossal1', text: 'Pull a Colossal dragon', coins: 9000, test: () => (S.stats.pulls[COLOSSAL] || 0) > 0 },
  { id: 'ascend1', text: 'Pull an Ascendant dragon', coins: 15000, test: () => (S.stats.pulls[ASCEND] || 0) > 0 },
  { id: 'prime1', text: 'Pull a Primeval dragon', coins: 12000, test: () => (S.stats.pulls[PRIME] || 0) > 0 },
  { id: 'prime3', text: 'Discover 3 different Primeval dragons', coins: 30000, test: () => PRIME_CARDS.filter(c => S.seen[c.id]).length >= 3 },
  { id: 'primeAll', text: 'Discover all 12 Primeval dragons', coins: 150000, test: () => PRIME_CARDS.every(c => S.seen[c.id]) },
  { id: 'godpack', text: 'Open a God Pack', coins: 25000, test: () => (S.stats.god || 0) > 0 },
  { id: 'earn10k', text: 'Earn 10,000 coins in total', coins: 120, test: () => S.stats.earned >= 10000 },
  { id: 'earn100k', text: 'Earn 100,000 coins in total', coins: 750, test: () => S.stats.earned >= 100000 },
  { id: 'level5', text: 'Reach shop level 5', coins: 100, test: () => S.level >= 5 },
  { id: 'level10', text: 'Reach shop level 10', coins: 400, test: () => S.level >= 10 },
  { id: 'album1', text: 'Complete a whole album', coins: 300, test: () => CATS.some(c => albumCount(c.id) >= clanSize(c.id)) },
  { id: 'upgrade3', text: 'Buy 3 shop upgrades', coins: 150, test: () => Object.values(S.up).reduce((a, b) => a + b, 0) >= 3 },
  { id: 'upgrade10', text: 'Reach 10 upgrade levels', coins: 800, test: () => upTotal() >= 10 },
  { id: 'upgrade30', text: 'Reach 30 upgrade levels', coins: 6000, test: () => upTotal() >= 30 },
  { id: 'upgrade60', text: 'Reach 60 upgrade levels', coins: 40000, test: () => upTotal() >= 60 },
  { id: 'staff4', text: 'Hire all four staff', coins: 5000, test: () => ['clerk', 'appraiser', 'auctioneer', 'grader'].every(id => upL(id) > 0) },
  { id: 'upmax', text: 'Fully upgrade anything', coins: 8000, test: () => UPGRADES.some(u => upL(u.id) >= upMax(u)) },
  { id: 'upall', text: 'Own at least one level of every upgrade', coins: 25000, test: () => UPGRADES.every(u => upL(u.id) > 0) },
  { id: 'streak7', text: 'Claim daily rewards 7 days in a row', coins: 350, test: () => S.daily.streak >= 7 },
  { id: 'master5', text: 'Master 5 clans (complete their albums)', coins: 3000, test: () => masteredCount() >= 5 },
  { id: 'master10', text: 'Master 10 clans', coins: 12000, test: () => masteredCount() >= 10 },
  { id: 'master20', text: 'Master 20 clans', coins: 40000, test: () => masteredCount() >= 20 },
  { id: 'master40', text: 'Master 40 clans', coins: 150000, test: () => masteredCount() >= 40 },
  { id: 'fest1', text: 'Earn a Clan Festival badge', coins: 1500, test: () => festBadges().length >= 1 },
  { id: 'trade1', text: 'Complete a collector trade', coins: 150, test: () => (S.stats.trades || 0) >= 1 },
  { id: 'trade10', text: 'Complete 10 collector trades', coins: 1500, test: () => (S.stats.trades || 0) >= 10 }
];
function achState(a) { return S.ach[a.id] === 'claimed' ? 'claimed' : a.test() ? 'ready' : 'locked'; }
function claimAch(id) { const a = ACHS.find(x => x.id === id); if (!a || achState(a) !== 'ready') return 0; S.ach[id] = 'claimed'; const c = Math.round(a.coins * (1 + upL('trophy') * 0.15)); earn(c, 'ach'); saveNow(); return c; }
const CLAN_N = {};
for (const c of CLAN_CARDS) CLAN_N[c.cat] = (CLAN_N[c.cat] || 0) + 1;
function clanSize(cat) { return CLAN_N[cat] || 0; }
/* an album is a clan's Common to Mythic cards; the rarer tiers are collected on top and never count towards it */
const CLAN_BY_CAT = {}; for (const c of CLAN_CARDS) (CLAN_BY_CAT[c.cat] = CLAN_BY_CAT[c.cat] || []).push(c);
function albumCount(cat) { const o = ownedCounts(); let n = 0; for (const c of CLAN_BY_CAT[cat] || []) if (o[c.id] || S.seen[c.id]) n++; return n; }
const ALBUM_STEPS = [{ n: 6, coins: 25, text: '25 coins' }, { n: 12, coins: 60, text: '60 coins' }, { n: 18, coins: 120, text: '120 coins + Hatchling pack', prod: 'hatch' }, { n: 25, coins: 250, text: '250 coins' }, { n: 31, coins: 500, text: '500 coins + Fang pack', prod: 'fang' }, { n: 38, coins: 1000, text: '1,000 coins' }, { n: 44, coins: 3000, text: '3,000 coins + Crown pack', prod: 'crown' }];
function albumStep(cat, i) { if (S.albumRw[cat + i]) return 'claimed'; return albumCount(cat) >= ALBUM_STEPS[i].n ? 'ready' : 'locked'; }
function claimAlbum(cat, i) { if (albumStep(cat, i) !== 'ready') return false; S.albumRw[cat + i] = 1; const st = ALBUM_STEPS[i]; if (st.prod) addPackItem(st.prod, cat, 'album'); earn(st.coins, 'album'); saveNow(); return true; }
function claimableCount() {
  ensureQuests();
  return S.quests.list.filter(q => q.done && !q.claimed).length + S.weekly.list.filter(q => q.done && !q.claimed).length + ACHS.filter(a => achState(a) === 'ready').length + (dailyState().ready ? 1 : 0);
}
/* one heartbeat for all timed systems */
function worldTick() {
  marketTick();
  const nc = customerTick();
  const au = auctionTick();
  const gr = gradingTick();
  const ck = clerkTick();
  jarTick();
  return { nc, au, gr, ck };
}
