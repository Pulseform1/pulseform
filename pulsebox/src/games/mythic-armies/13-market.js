/* ---------- the market: clan prices that drift, selling, and live auctions ---------- */

const MK = { sort: 'value', filter: 'spare', sel: null };
function pickCards(o) {
  const chosen = new Set(), multi = o.n > 1 || o.upTo;
  const done = () => { if (o.upTo ? !chosen.size : chosen.size !== o.n) { toast(o.upTo ? 'Choose at least one card' : `Choose ${o.n} cards`); return; } const keep = o.onPick([...chosen]) === false; if (!keep) closeModal(); };
  const box = showModal({ title: o.title, html: `<p class="sub">${o.sub || ''}</p>${o.summary ? '<p class="picksum" id="pickSum"></p>' : ''}<div class="pickgrid" id="pickGrid"></div>`, buttons: multi ? [{ t: 'Cancel' }, { t: o.confirm || 'Confirm', cls: 'gold', keep: true, fn: done }] : [{ t: 'Cancel' }] });
  const grid = box.querySelector('#pickGrid'), okBtn = multi ? box.querySelector('.btns .btn.gold') : null;
  const sum = () => { if (!o.summary) return; const r = o.summary([...chosen]); const sm = box.querySelector('#pickSum'); if (sm) sm.innerHTML = r.text; if (okBtn && r.btn) okBtn.textContent = r.btn; };
  const list = S.cards.filter(i => !locked(i.uid) && o.filter(i)).sort((a, b) => (o.sort ? o.sort(a, b) : cardValue(a) - cardValue(b)));
  if (!list.length) grid.innerHTML = `<div class="sub" style="grid-column:1/-1;padding:20px">${o.empty || 'No matching cards.'}</div>`;
  for (const u of o.pre || []) if (chosen.size < o.n && list.some(i => i.uid === u)) chosen.add(u);
  for (const inst of list.slice(0, 120)) {
    const d = gcell(inst, { w: 88 });
    if (o.extra) d.querySelector('.meta').insertAdjacentHTML('beforeend', o.extra(inst));
    if (chosen.has(inst.uid)) d.classList.add('sel');
    d.onclick = () => {
      SFX.soft();
      if (multi) { if (chosen.has(inst.uid)) chosen.delete(inst.uid); else if (chosen.size < o.n) chosen.add(inst.uid); else toast(`You can choose up to ${o.n}.`); d.classList.toggle('sel', chosen.has(inst.uid)); sum(); return; }
      closeModal(); o.onPick([inst.uid]);
    };
    grid.appendChild(d);
  }
  sum();
}
RENDER.market = () => {
  marketTick();
  const s = $('#s-market');
  s.innerHTML = '';
  const bar = el('div', 'bar');
  bar.append(backBtn(), el('h2', 'title', 'Market'), el('span', 'sub', 'Prices move every 90 seconds. Hot clans sell high today; hold cold ones for later.'));
  s.appendChild(bar);
  const body = el('div', 'scroll'); body.style.flex = '1';
  body.appendChild(el('h3', 'sec', `Auctions (${S.auctions.length} / ${auctionSlots()})`));
  const al = el('div', 'auclist'); al.id = 'aucList';
  for (const a of S.auctions) al.appendChild(auctionRow(a));
  if (!S.auctions.length) al.appendChild(el('div', 'lockbox', `List up to ${auctionSlots()} valuable cards and collectors will bid on each for ${AUCTION_SECS} seconds. Hot categories and high grades attract bigger bids. ${Math.round(AUCTION_FEE * 100)}% house fee.`));
  body.appendChild(al);
  const free = auctionSlots() - S.auctions.length;
  const ab = el('button', 'btn pink' + (free <= 0 ? ' dis' : ''), free > 1 ? `Start auctions (up to ${free})` : 'Start an auction');
  ab.style.marginTop = '8px';
  ab.onclick = () => { if (free <= 0) { toast(`All ${auctionSlots()} auction slots are busy.`); return; } auctionPicker(free, RENDER.market); };
  body.appendChild(ab);
  /* clan prices come after the auctions and fold away; folded by default on phones */
  if (MK.prices == null) MK.prices = GFX.w >= 700;
  const ph = el('button', 'sec fold' + (MK.prices ? ' open' : ''), `<span>Clan prices</span><em>${S.market.hot.map(id => CAT[id].name).join(', ')} hot today · ${MK.prices ? 'hide' : 'show all ' + CATS.length}</em>`);
  ph.style.marginTop = '18px'; ph.onclick = () => { MK.prices = !MK.prices; SFX.soft(); RENDER.market(); };
  body.appendChild(ph);
  const mkt = el('div', 'mkt');
  const order = CATS.slice().sort((a, b) => catIdx(b.id) - catIdx(a.id));
  if (MK.prices) for (const c of order) {
    const idx = catIdx(c.id), tr = trendOf(c.id), hot = S.market.hot.includes(c.id), cold = S.market.cold.includes(c.id);
    const row = el('div', 'mrow', `<img src="${iconURL('cat', c.id, 38)}" alt=""><div><b>${c.name}</b><span class="sub">${hot ? '<span class="hot">HOT today</span>' : cold ? '<span class="cold">COLD today</span>' : 'Steady'}</span></div><canvas></canvas><span class="pct ${tr >= 0 ? 'up' : 'down'}">${(idx * 100).toFixed(0)}%<br><small>${tr >= 0 ? '▲' : '▼'}${Math.abs(tr * 100).toFixed(1)}%</small></span>`);
    if (canForecast(c.id)) { const f = forecast(c.id), sb2 = row.querySelector('.sub'); if (sb2) sb2.insertAdjacentHTML('beforeend', ` · <b class="${f >= 0 ? 'up' : 'down'}" title="Appraiser forecast">next ${f >= 0 ? '▲' : '▼'} ${Math.abs(f * 100).toFixed(1)}%</b>`); }
    mkt.appendChild(row);
    requestAnimationFrame(() => drawSpark(row.querySelector('canvas'), S.market.hist[c.id] || [1], tr >= 0 ? '#7dffa8' : '#ff8a8a'));
  }
  if (MK.prices) body.appendChild(mkt);
  const sb = el('div', 'bar'); sb.style.marginTop = '16px';
  sb.append(el('h3', 'sec', 'Sell cards'), el('div', 'grow'));
  { const t = el('button', 'btn small pink' + (MK.sel ? ' on' : ''), MK.sel ? 'Done selecting' : 'Select several'); t.onclick = () => { MK.sel = MK.sel ? null : new Set(); SFX.soft(); RENDER.market(); }; sb.appendChild(t); }
  const mk = (opts, key) => { const sel = el('select', 'sel'); for (const [v, t] of opts) { const op = el('option', '', t); op.value = v; if (MK[key] === v) op.selected = true; sel.appendChild(op); } sel.onchange = () => { MK[key] = sel.value; RENDER.market(); }; return sel; };
  sb.append(mk([['spare', 'Spare copies'], ['all', 'All cards']], 'filter'), mk([['value', 'Highest value'], ['low', 'Lowest value'], ['rarity', 'Rarity']], 'sort'));
  const spare = spareCopies(true), low = spare.filter(i => CARD[i.id].r <= 1);
  const bulk = el('button', 'btn teal small' + (low.length ? '' : ' dis'), `Sell spare Commons & Uncommons (${low.length} · ${fmt(low.reduce((a, i) => a + cardValue(i), 0))})`);
  bulk.onclick = () => showModal({ title: 'Bulk sell?', html: `<p>Sell ${low.length} spare Common and Uncommon copies for ${fmt(low.reduce((a, i) => a + cardValue(i), 0))} coins? You keep one of every card.</p>`, buttons: [{ t: 'Cancel' }, { t: 'Sell', cls: 'gold', fn: () => { let t = 0; for (const i of low) t += sellCard(i.uid); SFX.coin(); toast(`+${fmt(t)} coins`, 'coin'); RENDER.market(); } }] });
  sb.appendChild(bulk);
  body.appendChild(sb);
  const grid = el('div', 'sellgrid');
  let list = (MK.filter === 'spare' ? spare : S.cards.filter(i => !locked(i.uid))).slice();
  list.sort(MK.sort === 'low' ? (a, b) => cardValue(a) - cardValue(b) : MK.sort === 'rarity' ? (a, b) => rRank(CARD[b.id].r) - rRank(CARD[a.id].r) : (a, b) => cardValue(b) - cardValue(a));
  if (!list.length) grid.innerHTML = `<div class="sub" style="grid-column:1/-1;padding:20px;text-align:center">${MK.filter === 'spare' ? 'No spare copies right now. Duplicates you pull show up here.' : 'No cards yet.'}</div>`;
  for (const inst of list.slice(0, 80)) {
    const d = gcell(inst, { w: 96 });
    if (MK.sel) {
      d.classList.toggle('sel', MK.sel.has(inst.uid));
      d.onclick = () => { if (MK.sel.has(inst.uid)) MK.sel.delete(inst.uid); else MK.sel.add(inst.uid); d.classList.toggle('sel', MK.sel.has(inst.uid)); SFX.soft(); mbar(); };
    } else {
      const b = el('button', 'btn small gold', 'Sell');
      b.onclick = e => { e.stopPropagation(); const n = sellCard(inst.uid); if (n) { SFX.coin(); toast(`+${fmt(n)} coins`, 'coin'); d.remove(); } };
      d.appendChild(b);
      d.querySelector('.mc').onclick = () => openInspect(inst.uid);
    }
    grid.appendChild(d);
  }
  body.appendChild(grid);
  const mbar = () => { if (!MK.sel) return; const old = s.querySelector('.sellbar'); const nb = sellBar(MK.sel, () => list.map(i => i.id), () => RENDER.market()); if (old) old.replaceWith(nb); else s.appendChild(nb); };
  s.appendChild(body);
  mbar();
};
/* choose up to the free number of slots at once; duplicates and the most valuable cards come first */
function auctionPicker(free, after) {
  pickCards({ title: free > 1 ? `Choose up to ${free} cards to auction` : 'Choose a card to auction', sub: `Cards worth 15 coins or more. Duplicates first. Each runs on its own for ${AUCTION_SECS} seconds.`, n: free, upTo: true, confirm: 'Auction selected',
    filter: i => cardValue(i) >= 15, sort: (a, b) => (ownedCount(b.id) > 1) - (ownedCount(a.id) > 1) || cardValue(b) - cardValue(a), empty: 'You have no cards worth 15+ coins to auction yet.',
    onPick: uids => { const n = startAuctions(uids); if (n) { SFX.buy(); toast(n > 1 ? `Listed ${n} cards for auction!` : 'Listed for auction!'); } if (after) after(); } });
}
function startAuctions(uids) { let n = 0; for (const u of uids) if (startAuction(u)) n++; return n; }
function auctionRow(a) {
  const inst = instByUid(a.uid);
  const d = el('div', 'auc');
  d.dataset.aid = a.id;
  if (!inst) return d;
  const card = cardEl(inst, { w: GFX.w < 440 ? 56 : 70, lite: true });
  card.onclick = () => openInspect(inst.uid);
  d.appendChild(card);
  const feed = el('div', 'feed');
  d.appendChild(feed);
  updateAuctionRow(d, a);
  return d;
}
function updateAuctionRow(d, a) {
  const feed = d.querySelector('.feed'), inst = instByUid(a.uid);
  if (!feed || !inst) return;
  const cur = auctionNow(a), left = Math.max(0, Math.ceil((a.end - NOW()) / 1000)), t = NOW() - a.start;
  const all = a.bids.filter(b => b.t <= t), seen = all.slice(-3).reverse(), crowd = new Set(all.map(b => b.name)).size;
  feed.innerHTML = `<b>${esc(CARD[inst.id].name)}</b> <span class="sub">· est. ${fmt(a.est)} · ${left}s left</span><div class="bid">${cur ? coinTxt(cur.amt) : '<span class="sub">Waiting for bids…</span>'}${crowd ? `<span class="who">${crowd} bidder${crowd > 1 ? 's' : ''}</span>` : ''}</div><div class="log">${seen.map(b => `${esc(b.name)} bid ${fmt(b.amt)}`).join('<br>')}</div><div class="pbar"><i style="width:${Math.min(100, t / (a.end - a.start) * 100)}%;background:linear-gradient(90deg,#ff9ae0,#ffd070)"></i></div>`;
  if (cur && d.dataset.last !== String(cur.amt)) { d.dataset.last = String(cur.amt); const now = performance.now(); if (now - (updateAuctionRow.snd || 0) > 300) { updateAuctionRow.snd = now; SFX.coin(); } }
}
