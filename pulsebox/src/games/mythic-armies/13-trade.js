/* ---------- Collector trades: travelling collectors offer card-for-card swaps. Two offers are open at a time and a new
   pair arrives every three hours. Most are fair (the card you get is worth 90% to 115% of the one you give); about one in
   eight is a great deal (140% to 200%). They only ever offer Common to Mythic cards, never anything rarer. ---------- */
const TRADE = { every: 3 * 3600e3, open: 2, great: 0.12, kinds: ['collector', 'hoarder', 'scholar', 'trader', 'tamer', 'bard'] };
function tradeWindow(t) { return Math.floor((t || NOW()) / TRADE.every); }
function tradeVal(id) { return cardValue({ id, foil: false, grade: 0 }); }
function tradeCopy(id) { return S.cards.filter(i => i.id === id && !locked(i.uid)).sort((a, b) => (a.grade - b.grade) || (a.foil - b.foil) || (cardValue(a) - cardValue(b)))[0] || null; }
function makeOffer(R, taken) {
  const o = ownedCounts();
  const pool = S.cards.filter(i => !locked(i.uid) && !i.grade && !i.foil && CARD[i.id].r >= 1 && CARD[i.id].r <= 5 && !taken.has(i.id));
  if (!pool.length) return null;
  const spares = pool.filter(i => o[i.id] > 1), src = spares.length && R() < 0.85 ? spares : pool;
  const want = src[Math.floor(R() * src.length)], wv = tradeVal(want.id);
  const great = R() < TRADE.great, lo = great ? 1.4 : 0.9, hi = great ? 2.0 : 1.15;
  const fits = c => c.r <= 5 && c.id !== want.id && !taken.has(c.id) && (v => v >= wv * lo && v <= wv * hi)(tradeVal(c.id));
  let cands = CARDS.filter(fits);
  if (!cands.length) return null;
  const fresh = cands.filter(c => !o[c.id] && !S.seen[c.id]);
  if (fresh.length && R() < 0.75) cands = fresh;
  const give = cands[Math.floor(R() * cands.length)];
  taken.add(want.id); taken.add(give.id);
  return { id: newUid('t'), npc: pick(R, NAMES_A) + ' the ' + pick(R, TRADE.kinds), face: Math.floor(R() * 1e9), want: want.id, give: give.id, great };
}
function ensureTrades() {
  const w = tradeWindow();
  if (!S.trades || S.trades.w !== w) S.trades = { w, list: [], n: 0 };
  /* each window brings TRADE.open offers in all; a player with nothing to trade yet gets them as soon as they have cards */
  const T = S.trades; if (T.n == null) T.n = T.list.length;
  if (T.n < TRADE.open) {
    const R = rng(w * 7919 + hashStr(S.device || 'x') + T.n * 101), taken = new Set(T.list.flatMap(t => [t.want, t.give]));
    for (let k = 0; k < 6 && T.n < TRADE.open; k++) { const t = makeOffer(R, taken); if (!t) break; T.list.push(t); T.n++; }
  }
  return T.list;
}
function tradeLast(t) { return S.cards.filter(i => i.id === t.want).length <= 1; }
/* swaps one unlocked copy (the plainest one) for the collector's card */
function acceptTrade(tid) {
  const t = (S.trades && S.trades.list || []).find(x => x.id === tid);
  if (!t) return null;
  const mine = tradeCopy(t.want);
  if (!mine) return null;
  removeCard(mine.uid);
  const rv = addCard(t.give, false, 'trade');
  S.trades.list = S.trades.list.filter(x => x !== t);
  S.stats.trades = (S.stats.trades || 0) + 1; passXp(12, 'trade');
  gainXp(6 + Math.min(5, CARD[t.give].r) * 3);
  saveNow();
  return { rv, gave: mine };
}
function declineTrade(tid) { if (!S.trades) return; S.trades.list = S.trades.list.filter(x => x.id !== tid); saveNow(); }
/* the hub badge counts a fresh pair of offers until the trades panel has been opened */
function tradesReady() { const l = ensureTrades(); return S.trades.seen === S.trades.w ? 0 : l.filter(t => tradeCopy(t.want)).length; }
function tradePanel() {
  const list = ensureTrades(), ms = (tradeWindow() + 1) * TRADE.every - NOW();
  S.trades.seen = S.trades.w; refreshBadges();
  const next = `${Math.floor(ms / 36e5)} h ${Math.floor(ms / 6e4) % 60} m`;
  const box = showModal({ title: 'Collector trades', html: `<p class="sub">Travelling collectors swap one of their cards for one of yours. New offers arrive in ${next}.</p><div class="trades"></div>`, buttons: [{ t: 'Close', fn: () => { if (UI.screen === 'hub') rerender(); } }] });
  const wrap = box.querySelector('.trades');
  if (!list.length) wrap.appendChild(el('div', 'panel pad sub', 'No collectors are visiting right now. Check back when the next ones arrive.'));
  for (const t of list) {
    const have = tradeCopy(t.want), vg = tradeVal(t.want), vt = tradeVal(t.give), d = el('div', 'trade panel' + (t.great ? ' great' : ''));
    d.innerHTML = `${t.great ? '<span class="ribbon">GREAT DEAL</span>' : ''}<div class="tnpc"><img src="${faceURL(t.face, 40)}" alt=""><b>${esc(t.npc)}</b></div><div class="tswap"><div class="tside"><span class="sub">You give</span><div class="tc tgive"></div><em>${coinTxt(vg)}</em></div><div class="tarrow">⇄</div><div class="tside"><span class="sub">You get</span><div class="tc tget"></div><em>${coinTxt(vt)}${!S.seen[t.give] ? ' · <b class="newtag">NEW</b>' : ''}</em></div></div><div class="btns"></div>`;
    d.querySelector('.tgive').appendChild(cardEl(t.want, { w: 104, lite: true }));
    d.querySelector('.tget').appendChild(cardEl(t.give, { w: 104, lite: true, missing: !S.seen[t.give] }));
    const ok = el('button', 'btn small gold' + (have ? '' : ' dis'), have ? 'Trade' : 'You have none'), no = el('button', 'btn small', 'No thanks');
    const go2 = () => { const r = acceptTrade(t.id); if (!r) return; SFX.buy(); vibrate(20); closeModal(); tradeDone(r); };
    ok.onclick = () => { if (!have) { toast(`You need an unlocked copy of ${CARD[t.want].name}.`); return; } if (tradeLast(t)) showModal({ title: 'Trade your last copy?', html: `<p><b>${esc(CARD[t.want].name)}</b> is your only copy. After the trade it leaves your collection, though it stays discovered in your album.</p>`, buttons: [{ t: 'Trade it', cls: 'gold', fn: go2 }, { t: 'Keep it', fn: tradePanel }] }); else go2(); };
    no.onclick = () => { SFX.soft(); declineTrade(t.id); tradePanel(); };
    d.querySelector('.btns').append(ok, no);
    wrap.appendChild(d);
  }
}
function tradeDone(r) {
  const card = cardEl(r.rv.inst, { w: Math.min(200, Math.round(GFX.w * 0.45)) });
  const box = showModal({ title: 'Trade complete', html: `<div class="tdone"></div><p style="text-align:center"><b style="color:${rarityColor(r.rv.r)}">${RAR[r.rv.r].name}</b> · ${esc(r.rv.c.name)}${r.rv.isNew ? ' · <b class="newtag">NEW</b>' : ''}</p>`, buttons: [{ t: 'More offers', cls: 'gold', fn: tradePanel }, { t: 'Done', fn: () => { if (UI.screen === 'hub') rerender(); } }] });
  box.querySelector('.tdone').appendChild(card);
  refreshBadges();
}
