/* ---------- Grand Reopening: from shop level 30 the shop can close for a refit and reopen. Level, coins and shop upgrades
   start again; every card, the whole collection, cosmetics, achievements and the Dragon Pass stay. Each reopening pays
   Reputation for a permanent perk tree, adds a star to the shop sign, and makes the early levels go faster. ---------- */
const REOPEN_LVL = 30;
const PERKS = [
  { id: 'sale', name: 'Famous Prices', max: 10, cost: 1, eff: l => `+${l * 2}% on every sale and auction` },
  { id: 'flow', name: 'Word of Mouth', max: 8, cost: 1, eff: l => `customers arrive ${l * 5}% faster` },
  { id: 'crowd', name: 'Packed Auctions', max: 10, cost: 1, eff: l => `+${l * 3}% auction crowds` },
  { id: 'speed', name: 'Trail Maps', max: 8, cost: 1, eff: l => `expeditions ${l * 4}% shorter` },
  { id: 'scouts', name: 'Scout Lodge', max: 2, cost: 4, eff: l => `+${l} expedition slot${l === 1 ? '' : 's'}` },
  { id: 'start', name: 'Grand Opening', max: 5, cost: 1, eff: l => `start each reopening with ${fmt(2000 * (1 + l))} coins` },
  { id: 'pass', name: 'Season Regular', max: 8, cost: 1, eff: l => `+${l * 4}% Dragon Pass XP` }
];
function repState() { if (!S.rep) S.rep = { pts: 0, perks: {}, n: 0, best: 0 }; return S.rep; }
function repL(id) { return (S && S.rep && S.rep.perks[id]) || 0; }
/* reputation for a reopening: more for a higher level, and one more for every 10 cards discovered since the last one */
function reopenGain() { const st = repState(); return 3 + Math.floor(Math.max(0, S.level - REOPEN_LVL) / 3) + Math.floor(Math.max(0, Object.keys(S.seen).length - (st.seenAt || 0)) / 60); }
function canReopen() { return S.level >= REOPEN_LVL; }
function reopenShop() {
  if (!canReopen()) return null;
  const st = repState(), gain = reopenGain();
  st.pts += gain; st.n++; st.best = Math.max(st.best, S.level); st.seenAt = Object.keys(S.seen).length;
  /* cards in the display, at auction or being graded come home first: auctions are called off and grading finishes */
  S.auctions = []; S.grading.forEach(j => { const i = instByUid(j.uid); if (i && j.grade) i.grade = j.grade; }); S.grading = [];
  S.display = S.display.map(() => null);
  S.level = 1; S.xp = 0; S.coins = 2000 * (1 + repL('start'));
  for (const k of Object.keys(S.up)) S.up[k] = 0;
  S.customers = []; S.jar = { v: 0, t: 0 };
  S.stats.reopens = (S.stats.reopens || 0) + 1;
  saveNow(); refreshCurrency();
  return { gain, n: st.n };
}
/* the faster start: XP from everything is multiplied while the shop is below the level it last reached */
function reopenXpMult() { const st = S.rep; if (!st || !st.n || S.level >= (st.best || 0)) return 1; return 1 + Math.min(1.5, st.n * 0.5); }
/* each level of a perk costs a little more than the last */
function perkCost(p) { return p.cost + Math.floor(repL(p.id) / 2); }
function buyPerk(id) {
  const st = repState(), p = PERKS.find(x => x.id === id);
  if (!p) return false;
  const cost = perkCost(p);
  if (repL(id) >= p.max || st.pts < cost) return false;
  st.pts -= cost; st.perks[id] = repL(id) + 1; saveNow();
  return true;
}
