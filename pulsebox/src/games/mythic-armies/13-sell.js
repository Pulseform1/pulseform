/* ---------- selling several cards at once, from the Collection and from the Market ----------
   Selections are kept as card instance ids, not page elements, so they survive the virtual scroll dropping rows. */
function sellPick(uids) { const insts = [...uids].map(instByUid).filter(i => i && !locked(i.uid)); return { insts, total: insts.reduce((a, i) => a + salePrice(i), 0) }; }
function sellRisky(insts) {
  const by = {}; for (const i of insts) by[i.id] = (by[i.id] || 0) + 1;
  return insts.map(i => { const why = []; if (CARD[i.id].r >= 4) why.push(RAR[CARD[i.id].r].name); if (by[i.id] >= ownedCount(i.id)) why.push('last copy'); if (i.grade) why.push('graded ' + i.grade); return why.length ? { i, why } : null; }).filter(Boolean);
}
function bodyPop(text) { const p = el('div', 'rw-pop val', text); p.style.left = '50%'; p.style.top = '45%'; document.body.appendChild(p); setTimeout(() => p.remove(), 1300); }
function bodyCoins(n) { for (let i = 0; i < Math.min(n, REDUCED ? 8 : 30); i++) { const c = el('i', 'rw-coin fixed'); c.style.left = (Math.random() * 100) + '%'; c.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's'; c.style.setProperty('--sp', ((Math.random() - 0.5) * 720).toFixed(0) + 'deg'); document.body.appendChild(c); setTimeout(() => c.remove(), 2400); } SFX.cash(8); }
function sellSelected(uids, done) {
  const { insts } = sellPick(uids);
  if (!insts.length) { toast('Nothing selected can be sold.'); return; }
  const risky = sellRisky(insts);
  const go = keep => {
    let got = 0, n = 0;
    for (const i of insts) { if (keep && keep.has(i.uid)) continue; const v = sellCard(i.uid); if (v) { got += v; n++; } }
    if (!n) { toast('Nothing was sold.'); return; }
    SFX.coin(); bodyCoins(10 + n); bodyPop(`+${fmt(got)} coins`);
    toast(`Sold ${n} card${n > 1 ? 's' : ''} for ${fmt(got)} coins`, 'coin');
    if (done) done(got, n);
  };
  if (!risky.length) { go(null); return; }
  showModal({ title: `Sell ${insts.length} cards?`, html: `<p>These ${risky.length} may be worth keeping:</p><ul class="selllist">${risky.map(({ i, why }) => `<li><b style="color:${rarityColor(CARD[i.id].r)}">${esc(CARD[i.id].name)}</b> · ${why.join(', ')} · ${fmt(salePrice(i))}</li>`).join('')}</ul>`,
    buttons: [{ t: 'Cancel' }, { t: 'Keep these, sell the rest', cls: 'teal', fn: () => go(new Set(risky.map(x => x.i.uid))) }, { t: 'Sell everything', cls: 'gold', fn: () => go(null) }] });
}
/* the sticky bar: count and total, the Sell button, and quick picks that work on the current filtered list */
function sellBar(sel, poolIds, refresh) {
  const bar = el('div', 'selbar sellbar');
  const { insts, total } = sellPick(sel);
  bar.appendChild(el('span', 'sub', `Sell <b>${insts.length}</b> card${insts.length === 1 ? '' : 's'} · <b style="color:var(--gold)">${fmt(total)}</b> coins`));
  const pool = () => { const ids = poolIds ? new Set(poolIds()) : null; return spareCopies(true).filter(i => !ids || ids.has(i.id)); };
  const quick = (t, fn) => { const b = el('button', 'btn small', t); b.onclick = () => { fn(); SFX.soft(); refresh(); }; bar.appendChild(b); };
  quick('All spare copies', () => { for (const i of pool()) sel.add(i.uid); });
  quick('All Commons and Uncommons', () => { for (const i of pool()) if (CARD[i.id].r <= 1) sel.add(i.uid); });
  quick('Clear', () => sel.clear());
  const go = el('button', 'btn small gold' + (insts.length ? '' : ' dis'), insts.length ? `Sell ${insts.length}` : 'Sell');
  go.onclick = () => { if (!insts.length) return; sellSelected(sel, () => { sel.clear(); refresh(); }); };
  bar.appendChild(go);
  return bar;
}
