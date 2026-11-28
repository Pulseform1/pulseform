/* ---------- the Dragon Pass: a 28-day season of 50 tiers, all free. Pass XP comes from everything you do; each tier pays
   coins, packs, boxes or a cosmetic, and tier 50 gives the season badge. Seasons follow the calendar, so everyone shares
   them, and the first visit after a season ends shows a recap. ---------- */
const PASS = { tiers: 50, days: 28, epoch: new Date(2026, 0, 5).getTime() };
function passSeason(t) { return Math.floor(((t || NOW()) - PASS.epoch) / (PASS.days * 864e5)); }
function passEnds() { return PASS.epoch + (passSeason() + 1) * PASS.days * 864e5 - NOW(); }
function passNeed(tier) { return 200 + tier * 20; }
function passState() {
  const s = passSeason();
  if (!S.pass) S.pass = { season: s, xp: 0, claimed: {}, last: null, badges: {} };
  if (S.pass.season !== s) {
    const old = S.pass;
    S.pass = { season: s, xp: 0, claimed: {}, last: { season: old.season, tier: passTierOf(old.xp), xp: old.xp, seen: false }, badges: old.badges || {} };
  }
  return S.pass;
}
function passTierOf(xp) { let t = 0, need = 0; while (t < PASS.tiers && xp >= need + passNeed(t + 1)) { need += passNeed(t + 1); t++; } return t; }
function passTier() { return passTierOf(passState().xp); }
function passProgress() { const st = passState(), t = passTierOf(st.xp); let base = 0; for (let k = 1; k <= t; k++) base += passNeed(k); return { tier: t, into: st.xp - base, need: t >= PASS.tiers ? 0 : passNeed(t + 1) }; }
/* every source of pass XP goes through here; the sim and the UI read the same numbers */
function passXp(n, why) {
  if (!S || !(n > 0)) return;
  const st = passState(), t0 = passTierOf(st.xp);
  st.xp += Math.round(n * (1 + (typeof repL === 'function' ? repL('pass') * 0.04 : 0)));
  const t1 = passTierOf(st.xp);
  if (t1 > t0 && uiOn()) toast(`Dragon Pass tier ${t1}!`, 'quest');
}
/* the reward ladder: coins scale with your level; packs climb with the tier; boxes at 10/20/30/40; a cosmetic every ten
   tiers from 5; the season badge at 50 */
function passReward(tier) {
  if (tier === 50) return { badge: true, coins: 5000, text: 'Season badge + 5,000 coins' };
  if (tier % 10 === 5) return { cos: PASS_COS[(Math.floor(tier / 10) + passState().season * 5) % PASS_COS.length], text: 'A cosmetic' };
  if (tier % 10 === 0) { const p = ['fang', 'talon', 'crown', 'titan'][tier / 10 - 1]; return { box: p, text: `${PROD[p].name.replace(/ Pack$/, '')} Box of 5` }; }
  if (tier % 3 === 0) { const p = tier < 15 ? 'scale' : tier < 30 ? 'fang' : tier < 42 ? 'talon' : 'crown'; return { pack: p, text: PROD[p].name }; }
  const coins = Math.round((40 + tier * 10) * (1 + Math.min(40, S.level) * 0.06) / 5) * 5;
  return { coins, text: `${fmt(coins)} coins` };
}
function claimPass(tier) {
  const st = passState();
  if (st.claimed[tier] || tier > passTierOf(st.xp) || tier < 1) return null;
  const rw = passReward(tier);
  st.claimed[tier] = 1;
  if (rw.coins) earn(rw.coins, 'pass');
  if (rw.pack) addPackItem(rw.pack, 'mixed', 'pass');
  if (rw.box) S.items.push({ iid: newUid('b'), type: 'box', prod: rw.box, theme: 'mixed', n: 5, at: NOW() });
  if (rw.cos) grantCosmetic(rw.cos);
  if (rw.badge) st.badges['s' + st.season] = 1;
  saveNow(); refreshCurrency();
  return rw;
}
function passClaimable() { const st = passState(), t = passTierOf(st.xp); let n = 0; for (let k = 1; k <= t; k++) if (!st.claimed[k]) n++; return n; }
