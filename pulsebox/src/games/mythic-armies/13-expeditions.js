/* ---------- Dragon Expeditions: teams of three dragons travel to the clan regions on timed trips. Team power comes from
   rarity, stars and how many of the team belong to the region. Trips pay coins and XP, often a pack, sometimes an
   expedition-only cosmetic, and now and then a bonus card that is never better than Epic. A dragon away on a trip is busy:
   it cannot be sold, auctioned, graded, shown or fused. Trips keep running while you are away and simply wait to be
   collected, so they never pile up beyond your slots. ---------- */
const EXP = {
  slots0: 2, max: 5,
  trips: [{ m: 15, name: 'Scouting run', pay: 0.35, pack: 0.03, cos: 0, card: 0.03 }, { m: 60, name: 'Day trip', pay: 1, pack: 0.12, cos: 0.02, card: 0.06 }, { m: 240, name: 'Long haul', pay: 2.4, pack: 0.3, cos: 0.06, card: 0.1 }, { m: 480, name: 'Grand expedition', pay: 3.6, pack: 0.5, cos: 0.12, card: 0.15 }],
  weight: [1, 2, 4, 8, 16, 32, 64, 48, 40, 52, 60]
};
function expSlots() { return Math.min(EXP.max, EXP.slots0 + upL('camp') + (typeof repL === 'function' ? repL('scouts') : 0)); }
function expState() { if (!S.exp) S.exp = { list: [], done: 0, seen: {} }; return S.exp; }
function expBusy(uid) { return !!(S.exp && S.exp.list.some(e => e.uids.includes(uid))); }
function regionOf(i) { return REGIONS[((i % REGIONS.length) + REGIONS.length) % REGIONS.length]; }
function expPower(uids, ri) {
  const rg = regionOf(ri);
  return Math.round(uids.map(instByUid).filter(Boolean).reduce((a, i) => { const c = CARD[i.id]; return a + EXP.weight[c.r] * starMult(i) * (rg.ids.includes(c.cat) ? 1.3 : 1) * (i.foil ? 1.1 : 1); }, 0));
}
/* the speed perk from Reputation shortens every trip */
function expMinutes(t) { return Math.round(EXP.trips[t].m * (1 - (typeof repL === 'function' ? repL('speed') * 0.04 : 0))); }
function expReward(power, t, R) {
  R = R || Math.random;
  const tr = EXP.trips[t], m = tr.m, lv = Math.max(1, S.level);
  /* longer trips pay more in total but less per hour, so short trips while you play and long ones while you sleep both make sense */
  const coins = Math.round((10 + 2 * Math.pow(power, 0.9)) * tr.pay * (1 + lv * 0.03) / 5) * 5, xp = Math.round(m * 0.15 + power * 0.15);
  const out = { coins, xp, pack: null, cos: null, card: null };
  if (R() < Math.min(0.8, tr.pack * (1 + power / 300))) { const un = PRODUCTS.filter(p => S.level >= p.lvl && p.i <= PROD.titan.i); out.pack = (un[Math.max(0, un.length - (t >= 2 ? 1 : 2))] || PRODUCTS[0]).id; }
  if (tr.cos && R() < tr.cos) { const pool = COSMETICS.filter(c => c.src === 'exp' && !cosOwned(c.id)); if (pool.length) out.cos = pool[Math.floor(R() * pool.length)].id; }
  /* the bonus card: a Rare, or an Epic one time in four, from the region's clans; never Legendary or better */
  if (R() < tr.card) out.card = { r: R() < 0.25 ? 3 : 2 };
  return out;
}
function startExp(ri, t, uids) {
  const st = expState();
  if (st.list.length >= expSlots() || uids.length !== 3 || new Set(uids).size !== 3) return null;
  if (uids.some(u => { const i = instByUid(u); return !i || locked(u); })) return null;
  const power = expPower(uids, ri), now = NOW();
  const e = { id: newUid('x'), ri, t, uids: uids.slice(), start: now, end: now + expMinutes(t) * 60000, power };
  st.list.push(e);
  questEvent('expedition', 1);
  saveNow();
  return e;
}
function expDone(e) { return NOW() >= e.end; }
function claimExp(id, R) {
  const st = expState(), e = st.list.find(x => x.id === id);
  if (!e || !expDone(e)) return null;
  const rw = expReward(e.power, e.t, R), rg = regionOf(e.ri);
  st.list = st.list.filter(x => x !== e); st.done++;
  earn(rw.coins, 'expedition'); gainXp(rw.xp);
  if (rw.pack) addPackItem(rw.pack, 'mixed', 'expedition');
  if (rw.cos) grantCosmetic(rw.cos);
  if (rw.card) { const theme = rg.ids[Math.floor(Math.random() * rg.ids.length)], c = bonusCard(theme, 0.9, rw.card.r, Math.random); rw.card.rv = addCard(c.id, false, 'expedition'); }
  S.stats.expeditions = (S.stats.expeditions || 0) + 1;
  if (typeof passXp === 'function') passXp(10 + e.t * 10, 'expedition');
  saveNow(); refreshCurrency();
  return Object.assign({ e, region: rg.name }, rw);
}
