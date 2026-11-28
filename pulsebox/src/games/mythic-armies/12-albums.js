/* ---------- collection albums and the inspect view ---------- */

const CL = { cat: 'all', show: 'all', sort: 'num', page: 0, select: false, picked: new Map(), sell: new Set(), q: '', view: 'all', asort: 'mixed', large: false, allTop: 0 };
/* the copy of a card that goes to auction: a spare duplicate if there is one, never a locked copy */
function auctionCopy(id) { const list = S.cards.filter(i => i.id === id && !locked(i.uid) && cardValue(i) >= 15).sort((a, b) => cardValue(a) - cardValue(b)); return list.length ? (list.length > 1 || S.cards.filter(i => i.id === id).length > 1 ? list[0] : list[list.length - 1]) : null; }
const CL_PAGE = 60;
function drawSpark(cv, vals, col) {
  const k = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth || 80, h = cv.clientHeight || 30;
  cv.width = w * k; cv.height = h * k;
  const x = cv.getContext('2d'); x.scale(k, k);
  if (vals.length < 2) return;
  const mn = Math.min(...vals), mx = Math.max(...vals), rg = Math.max(0.0001, mx - mn);
  const px = i => 2 + i / (vals.length - 1) * (w - 4), py = v => h - 3 - (v - mn) / rg * (h - 6);
  x.beginPath(); vals.forEach((v, i) => i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v)));
  x.lineWidth = 2; x.strokeStyle = col; x.lineJoin = 'round'; x.stroke();
  x.lineTo(px(vals.length - 1), h); x.lineTo(px(0), h); x.closePath();
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hexA(col, 0.35)); g.addColorStop(1, hexA(col, 0)); x.fillStyle = g; x.fill();
  x.fillStyle = col; x.beginPath(); x.arc(px(vals.length - 1), py(vals[vals.length - 1]), 2.5, 0, 7); x.fill();
}
function gcell(inst, o) {
  o = o || {};
  const c = CARD[inst.id], d = el('div', 'gcell');
  const card = cardEl(inst, { w: o.w || 112, lite: true, missing: o.missing });
  d.appendChild(card);
  if (o.cnt > 1) d.appendChild(el('span', 'cnt', 'x' + o.cnt));
  if (o.fresh) d.appendChild(el('span', 'nb' + (inst.grade ? ' nb-slab' : ''), 'NEW'));
  d.appendChild(el('div', 'meta', o.missing ? `<span style="color:${rarityColor(c.r)}">${RAR[c.r].name}</span><em style="color:var(--dim)">???</em>` : `${esc(c.name)}<em>${coinTxt(cardValue(inst))}</em>`));
  return d;
}
/* the mixed order of the All-cards view: a fixed shuffle that keeps neighbours from sharing a clan or a high rarity */
function mixedOrder() {
  if (mixedOrder.v) return mixedOrder.v;
  const arr = shuffle(rng(20251125), CARDS.slice());
  for (let i = 1; i < arr.length; i++) {
    const p = arr[i - 1], q = arr[i - 2], bad = c => c.cat === p.cat || (q && c.cat === q.cat) || (c.r >= 2 && c.r === p.r);
    if (!bad(arr[i])) continue;
    for (let j = i + 1; j < Math.min(arr.length, i + 80); j++) if (!bad(arr[j])) { const t = arr[i]; arr[i] = arr[j]; arr[j] = t; break; }
  }
  mixedOrder.idx = {}; arr.forEach((c, i) => { mixedOrder.idx[c.id] = i; });
  return (mixedOrder.v = arr);
}
/* an undiscovered card: face down, with its rarity (and clan, except for Primeval and the Cataclysm card) underneath */
function ghostCell(c, w) {
  const d = el('div', 'gcell'), cat = CAT[c.cat];
  d.appendChild(mysteryEl(c.id, { w, lite: true }));
  d.appendChild(el('div', 'meta', `<span style="color:${rarityColor(c.r)}">${RAR[c.r].name}</span><em style="color:var(--dim)">${c.r === PRIME || c.r === TOP ? '???' : cat.name}</em>`));
  return d;
}
const CL_SORTS = { mixed: 'Mixed', rarity: 'Rarity', value: 'Value', name: 'Name', newest: 'Newest', clan: 'Clan' };
RENDER.coll = () => {
  const s = $('#s-coll');
  const oldVs = s.querySelector('.vscroll'); if (oldVs && oldVs.clientHeight > 0 && CL.view !== 'albums') CL.allTop = oldVs.scrollTop;
  s.innerHTML = '';
  const o = ownedCounts(), found = Object.keys(S.seen).length, allView = CL.view !== 'albums';
  const bar = el('div', 'bar');
  bar.append(backBtn(), el('h2', 'title', 'Collection'), el('span', 'sub', `${found} / ${CARDS.length} discovered`), el('div', 'grow'));
  const seg = el('div', 'seg');
  for (const [v, t] of [['all', 'All cards'], ['albums', 'Albums'], ['binder', 'Binder']]) { const b = el('button', 'pill' + ((CL.view || 'all') === v ? ' on' : ''), t); b.onclick = () => { if ((CL.view || 'all') === v) return; CL.view = v; CL.page = 0; SFX.soft(); RENDER.coll(); }; seg.appendChild(b); }
  bar.appendChild(seg);
  /* the binder has its own clan picker and page controls */
  if (CL.view === 'binder') {
    bar.appendChild(binderClanSelect());
    const fb = el('button', 'btn small gold', 'Forge'); fb.title = 'Dragon Forge: fuse 5 spares into a better card'; fb.onclick = () => { SFX.click(); forgePanel(); }; bar.appendChild(fb);
    s.append(bar); s.append(binderEl(bar.getBoundingClientRect().bottom)); return;
  }
  const mk = (key, opts) => { const sel = el('select', 'sel'); sel.setAttribute('aria-label', key); for (const [v, t] of opts) { const op = el('option', '', t); op.value = v; if (CL[key] === v) op.selected = true; sel.appendChild(op); } sel.onchange = () => { CL[key] = sel.value; CL.page = 0; CL.allTop = 0; SFX.soft(); RENDER.coll(); }; return sel; };
  bar.append(mk('show', [['all', 'All cards'], ['owned', 'Owned'], ['missing', 'Missing'], ['new', 'New'], ['dups', 'Duplicates'], ['graded', 'Graded'], ['wish', 'Wishlist']]));
  if (allView) bar.append(mk('asort', Object.entries(CL_SORTS)));
  else bar.append(mk('sort', [['num', 'Album order'], ['value', 'Value'], ['rarity', 'Rarity'], ['name', 'Name'], ['newest', 'Newest']]));
  if (allView) { const lg = el('button', 'btn small' + (CL.large ? ' on' : ''), CL.large ? 'Normal size' : 'Large'); lg.onclick = () => { CL.large = !CL.large; CL.allTop = 0; SFX.soft(); RENDER.coll(); }; bar.appendChild(lg); }
  { const inp = el('input', 'sel'); inp.type = 'search'; inp.id = 'collSearch'; inp.placeholder = 'Search names'; inp.value = CL.q; inp.setAttribute('aria-label', 'Search discovered cards by name'); inp.style.maxWidth = '160px';
    let tm = 0; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { CL.q = inp.value.trim().toLowerCase(); CL.page = 0; CL.allTop = 0; RENDER.coll(); const i2 = $('#collSearch'); if (i2) { i2.focus(); const n = i2.value.length; try { i2.setSelectionRange(n, n); } catch (e) {} } }, 250); };
    bar.appendChild(inp); }
  { const sel = el('button', 'btn small pink' + (CL.select ? ' on' : ''), CL.select ? 'Cancel select' : 'Select'); sel.onclick = () => { if (CL.select) CL.select = false; else { const fa = auctionSlots() - S.auctions.length, fg = gradeSlots() - S.grading.length; CL.select = CL.smode === 'sell' || (fa <= 0 && fg <= 0) ? 'sell' : CL.smode === 'grade' && fg > 0 || fa <= 0 ? 'grade' : 'auction'; } CL.picked.clear(); CL.sell.clear(); SFX.soft(); RENDER.coll(); }; bar.appendChild(sel); }
  { const fb = el('button', 'btn small gold', 'Forge'); fb.title = 'Dragon Forge: fuse 5 spares into a better card'; fb.onclick = () => { SFX.click(); forgePanel(); }; bar.appendChild(fb); }
  if (Object.keys(S.fresh).length) { const clr = el('button', 'btn small', 'Clear NEW'); clr.onclick = () => { S.fresh = {}; save(); RENDER.coll(); refreshBadges(); }; bar.appendChild(clr); }
  s.appendChild(bar);
  const wrap = el('div', 'coll' + (allView ? ' allview' : ''));
  const side = el('div', 'coll-side scroll');
  const cb = (id, name, n, tot, icon, col) => {
    const b = el('button', 'cat-btn' + (CL.cat === id ? ' on' : '') + (mastered(id) ? ' mastered' : ''), `${icon ? `<img src="${icon}" alt="">` : ''}<div style="flex:1;min-width:0">${name}<div class="pb"><i style="width:${n / tot * 100}%;background:${col}"></i></div></div><em>${n}/${tot}</em>`);
    b.onclick = () => { CL.cat = id; CL.page = 0; SFX.soft(); RENDER.coll(); };
    side.appendChild(b);
  };
  const main = el('div', 'coll-main');
  const insts = {};
  for (const i of S.cards) (insts[i.id] = insts[i.id] || []).push(i);
  const best = {};
  for (const id in insts) { let b = null, bv = -1; for (const i of insts[id]) { const v = cardValue(i); if (v > bv) { bv = v; b = i; } } best[id] = [b, bv]; }
  const bestInst = id => best[id] ? best[id][0] : null, bestVal = id => best[id] ? best[id][1] : 0;
  const last = {}; for (const i of S.cards) last[i.id] = Math.max(last[i.id] || 0, i.at);
  let list;
  if (allView) list = mixedOrder().slice();
  else {
    cb('all', `All albums <span class="mbadge sm" title="Clans mastered">★ ${masteredCount()}/${CATS.length}</span>`, found, CARDS.length, null, '#ffd070');
    for (const c of CATS) cb(c.id, c.name + ' ' + masteryBadge(c.id, true), albumCount(c.id), clanSize(c.id), iconURL('cat', c.id, 26), c.col);
    cb('primeval', 'Primeval', PRIME_CARDS.filter(c => S.seen[c.id] || o[c.id]).length, PRIME_CARDS.length, null, PRIME_COL);
    if (CL.cat !== 'all' && CL.cat !== 'primeval') {
      const ab = el('div', 'panel pad', `<div class="bar" style="margin:0"><img src="${iconURL('cat', CL.cat, 30)}" style="width:40px;height:40px;border-radius:50%"><div class="grow"><b style="font:800 16px var(--fd)">${CAT[CL.cat].name} album</b> ${masteryBadge(CL.cat)}<div class="sub">${albumCount(CL.cat)} of ${clanSize(CL.cat)} found · rewards at ${ALBUM_STEPS.map(st => st.n).join(', ')} cards</div></div></div>`);
      const steps = el('div', 'steps');
      ALBUM_STEPS.forEach((st, i) => { const stt = albumStep(CL.cat, i); const b = el('button', stt, (stt === 'claimed' ? '✓ ' : '') + st.n + ': ' + st.text); b.onclick = () => { if (claimAlbum(CL.cat, i)) { SFX.buy(); toast(`Album reward: ${st.text}`, 'coin'); RENDER.coll(); } else toast(`Find ${st.n} ${CAT[CL.cat].name} cards to claim this`); }; steps.appendChild(b); });
      ab.appendChild(steps);
      { const n = albumCount(CL.cat), t = clanSize(CL.cat), m = mastered(CL.cat); ab.appendChild(el('div', 'mastery', `<span class="sub" style="flex:none">${m ? '<b style="color:#ffd36a">★ Clan mastered</b>' : '<b>Clan Mastery</b>'}</span><div class="pb"><i style="width:${n / t * 100}%;background:${m ? '#ffd36a' : CAT[CL.cat].col}"></i></div><span class="sub" style="flex:none">${m ? `+5% on every ${CAT[CL.cat].name} sale and auction` : `${n} / ${t} · find them all for +5% on sales and auctions`}</span>`)); }
      main.appendChild(ab);
    } else if (CL.cat === 'primeval') main.appendChild(el('div', 'panel pad', `<b style="font:800 16px var(--fd);color:${PRIME_COL}">Primeval dragons</b><div class="sub">Twelve one-off dragons from the dawn of the world. Any pack can hold one: about 1 in 30,000 cards in a Titan pack, 1 in 50,000 in a Hatchling pack.</div>`));
    list = CARDS.filter(c => CL.cat === 'all' || c.cat === CL.cat);
  }
  if (CL.q) list = list.filter(c => (S.seen[c.id] || o[c.id]) && c.name.toLowerCase().includes(CL.q));
  list = list.filter(c => { const n = o[c.id] || 0; switch (CL.show) { case 'owned': return n; case 'missing': return !n; case 'new': return S.fresh[c.id]; case 'dups': return n > 1; case 'graded': return (insts[c.id] || []).some(i => i.grade); case 'wish': return S.wish[c.id]; default: return true; } });
  const mi = mixedOrder.idx || (mixedOrder(), mixedOrder.idx);
  const sorters = { num: (a, b) => a.num - b.num, mixed: (a, b) => mi[a.id] - mi[b.id], value: (a, b) => bestVal(b.id) - bestVal(a.id) || rRank(b.r) - rRank(a.r) || b.base - a.base, rarity: (a, b) => rRank(b.r) - rRank(a.r) || (allView ? mi[a.id] - mi[b.id] : a.num - b.num), name: (a, b) => a.name.localeCompare(b.name), newest: (a, b) => (last[b.id] || 0) - (last[a.id] || 0) || (allView ? mi[a.id] - mi[b.id] : a.num - b.num), clan: (a, b) => (CAT[a.cat].i - CAT[b.cat].i) || a.num - b.num };
  list.sort(sorters[allView ? (CL.asort || 'mixed') : CL.sort] || sorters.num);
  /* tapping a card: inspect it, or pick it for auction in select mode */
  let selBar = () => {};
  let sellIds = new Set([...CL.sell].map(u => (instByUid(u) || {}).id).filter(Boolean));
  const tap = (c, d, bi) => {
    if (!CL.select) { SFX.soft(); if (allView) { const vs = s.querySelector('.vscroll'); if (vs) CL.allTop = vs.scrollTop; } openInspect(bi ? bi.uid : c.id); return; }
    if (CL.select === 'sell') {
      const mine = [...CL.sell].filter(u => { const i = instByUid(u); return i && i.id === c.id; });
      if (mine.length) { for (const u of mine) CL.sell.delete(u); d.classList.remove('sel'); }
      else {
        const cp = bi && S.cards.filter(i => i.id === c.id && !locked(i.uid)).sort((a, b) => (a.grade - b.grade) || cardValue(a) - cardValue(b))[0];
        if (!cp) { toast(bi ? 'Every copy of this card is in use (display, auction or grading).' : 'You do not own this card.'); return; }
        CL.sell.add(cp.uid); d.classList.add('sel');
      }
      SFX.soft(); selBar(); return;
    }
    const grade = CL.select === 'grade', free = grade ? gradeSlots() - S.grading.length : auctionSlots() - S.auctions.length;
    if (CL.picked.has(c.id)) { CL.picked.delete(c.id); d.classList.remove('sel'); }
    else {
      const cp = bi && (grade ? gradeCopy(c.id) : auctionCopy(c.id));
      if (!cp) { toast(grade ? 'No ungraded copy of this card is free to grade.' : 'No copy of this card can go to auction (worth 15+ coins and not in use).'); return; }
      if (CL.picked.size >= free) { toast(`You have ${free} free ${grade ? 'grading' : 'auction'} slot${free === 1 ? '' : 's'}.`); return; }
      CL.picked.set(c.id, cp.uid); d.classList.add('sel');
    }
    SFX.soft(); selBar();
  };
  const cell = (c, w) => {
    const bi = bestInst(c.id), d = !bi && !S.seen[c.id] ? ghostCell(c, w) : gcell(bi || { id: c.id }, { w, missing: !bi, cnt: o[c.id], fresh: S.fresh[c.id] });
    if (CL.select === 'sell' ? sellIds.has(c.id) : CL.select && CL.picked.has(c.id)) d.classList.add('sel');
    d.onclick = () => tap(c, d, bi);
    return d;
  };
  let anchor;
  if (allView) {
    /* one continuous, virtualised scroll of every card: only the rows near the viewport exist in the page */
    const vs = el('div', 'vscroll scroll'), inner = el('div', 'vinner');
    vs.appendChild(inner); main.appendChild(vs); anchor = vs;
    const rowsOn = new Map();
    let L = null, raf = 0;
    const layout = () => {
      const W = Math.max(200, vs.clientWidth - 8), small = GFX.w < 440;
      let cw = CL.large ? Math.min(W - 28, small ? 340 : 260) : small ? 100 : 118, cols = Math.max(1, Math.floor((W + 12) / (cw + 16)));
      if (!CL.large && small && cols < 3) { cols = 3; cw = Math.floor((W - 16 * 3) / 3); }
      return { cw, cols, rowH: Math.round(cw * 1.4 + 50), rows: Math.ceil(list.length / cols), pad: Math.max(0, (W - cols * (cw + 16)) / 2) };
    };
    const drop = (ri, row) => { for (const m of row.querySelectorAll('.mc')) { if (VIS_IO) VIS_IO.unobserve(m); const id = m.dataset.id; const qi = id ? ART.queue.indexOf(id) : -1; if (qi >= 0 && !artNow(id)) { ART.queue.splice(qi, 1); ART.wait.delete(id); } } row.remove(); rowsOn.delete(ri); };
    /* new rows appear at once as light placeholders and are filled a couple per frame, nearest the viewport first, so
       a fast fling never has to build a whole screen of cards in one frame */
    let fillRaf = 0;
    const fill = () => {
      fillRaf = 0;
      const top = vs.scrollTop, mid = top + (vs.clientHeight || 600) / 2, todo = [...rowsOn].filter(([, row]) => row._sk).sort((a, b) => Math.abs(a[0] * L.rowH - mid) - Math.abs(b[0] * L.rowH - mid));
      const n = ART.hold && performance.now() < ART.hold ? 1 : 2;
      for (const [ri, row] of todo.slice(0, n)) { row.textContent = ''; for (let k = 0; k < L.cols; k++) { const c = list[ri * L.cols + k]; if (!c) break; row.appendChild(cell(c, L.cw)); } row._sk = false; }
      if (todo.length > n) fillRaf = requestAnimationFrame(fill);
    };
    const draw = () => {
      raf = 0;
      const top = vs.scrollTop, h = vs.clientHeight || 600, r0 = Math.max(0, Math.floor(top / L.rowH) - 2), r1 = Math.min(L.rows - 1, Math.ceil((top + h) / L.rowH) + 2);
      for (const [ri, row] of rowsOn) if (ri < r0 || ri > r1) drop(ri, row);
      for (let ri = r0; ri <= r1; ri++) {
        if (rowsOn.has(ri)) continue;
        const row = el('div', 'vrow'); row.style.transform = `translateY(${ri * L.rowH}px)`; row.style.height = L.rowH + 'px'; row.style.paddingLeft = L.pad + 'px';
        row.innerHTML = Array.from({ length: Math.min(L.cols, list.length - ri * L.cols) }, () => `<div class="gcell"><div class="mc skel" style="--w:${L.cw}px"></div></div>`).join('');
        row._sk = true; inner.appendChild(row); rowsOn.set(ri, row);
      }
      if (!fillRaf) fillRaf = requestAnimationFrame(fill);
      const vis = [];
      for (let ri = Math.floor(top / L.rowH); ri <= Math.ceil((top + h) / L.rowH); ri++) for (let k = 0; k < L.cols; k++) { const c = list[ri * L.cols + k]; if (c && o[c.id]) vis.push(c.id); }
      prioritiseArt(vis);
      CL.allTop = top;
    };
    const relayout = () => { L = layout(); inner.style.height = L.rows * L.rowH + 'px'; for (const [ri, row] of [...rowsOn]) drop(ri, row); draw(); };
    /* while the list moves, the animated foil layers step aside (the art, frame and glow stay) and come back once it settles */
    let still = 0;
    vs.addEventListener('scroll', () => {
      ART.hold = performance.now() + 300;
      if (!vs.classList.contains('moving')) vs.classList.add('moving');
      clearTimeout(still); still = setTimeout(() => vs.classList.remove('moving'), 220);
      if (!raf) raf = requestAnimationFrame(draw);
    }, { passive: true });
    vs._relayout = relayout;
    if (!list.length) inner.innerHTML = '<div class="sub" style="padding:30px;text-align:center">No cards match.</div>';
    requestAnimationFrame(() => { if (!vs.isConnected) return; L = layout(); inner.style.height = L.rows * L.rowH + 'px'; vs.scrollTop = Math.min(CL.allTop || 0, Math.max(0, L.rows * L.rowH - vs.clientHeight)); draw(); });
    s._vs = vs;
  } else {
    const grid = el('div', 'grid scroll'); anchor = grid;
    grid.style.flex = '1';
    if (!list.length) grid.innerHTML = '<div class="sub" style="grid-column:1/-1;padding:30px;text-align:center">No cards match.</div>';
    const w = GFX.w < 440 ? 96 : 112;
    grid.style.setProperty('--gw', (w + 6) + 'px');
    const pages = Math.max(1, Math.ceil(list.length / CL_PAGE));
    CL.page = Math.max(0, Math.min(CL.page || 0, pages - 1));
    const shown = list.slice(CL.page * CL_PAGE, CL.page * CL_PAGE + CL_PAGE);
    for (const c of shown) grid.appendChild(cell(c, w));
    prioritiseArt(shown.filter(c => o[c.id] || S.seen[c.id]).slice(0, 24).map(c => c.id));
    main.appendChild(grid);
    if (pages > 1) {
      const pg = el('div', 'pager');
      const go = d => { CL.page += d; SFX.soft(); RENDER.coll(); const g = $('#s-coll .grid'); if (g) g.scrollTop = 0; };
      const prev = el('button', 'btn small', '‹ Prev'), next = el('button', 'btn small', 'Next ›');
      prev.disabled = CL.page === 0; next.disabled = CL.page >= pages - 1;
      prev.onclick = () => go(-1); next.onclick = () => go(1);
      pg.append(prev, el('span', 'sub', `Page <b>${CL.page + 1}</b> of ${pages} · cards ${CL.page * CL_PAGE + 1}–${Math.min(list.length, CL.page * CL_PAGE + CL_PAGE)} of ${list.length}`), next);
      main.appendChild(pg);
    }
  }
  selBar = () => {
    let sb = main.querySelector('.selbar');
    if (!CL.select) { if (sb) sb.remove(); return; }
    if (CL.select === 'sell') {
      sellIds = new Set([...CL.sell].map(u => (instByUid(u) || {}).id).filter(Boolean));
      const seg = el('div', 'seg');
      for (const [m, t] of [['auction', 'Auction'], ['grade', 'Grade'], ['sell', 'Sell']]) { const b = el('button', CL.select === m ? 'on' : '', t); b.onclick = () => { if (CL.select === m) return; CL.select = CL.smode = m; CL.picked.clear(); CL.sell.clear(); SFX.soft(); RENDER.coll(); }; seg.appendChild(b); }
      const nb = sellBar(CL.sell, () => list.map(c => c.id), () => { selBar(); for (const d of main.querySelectorAll('.gcell')) { const m = d.querySelector('.mc'); if (m && m.dataset.id) d.classList.toggle('sel', sellIds.has(m.dataset.id)); } });
      nb.insertBefore(seg, nb.firstChild);
      if (sb) sb.replaceWith(nb); else main.appendChild(nb);
      return;
    }
    if (!sb) { sb = el('div', 'selbar'); main.insertBefore(sb, anchor); }
    const grade = CL.select === 'grade', free = grade ? gradeSlots() - S.grading.length : auctionSlots() - S.auctions.length, uids = [...CL.picked.values()];
    const fee = grade ? uids.reduce((a, u) => { const i = instByUid(u); return a + (i ? gradeFee(i) : 0); }, 0) : 0;
    sb.innerHTML = '';
    const seg = el('div', 'seg');
    for (const [m, t] of [['auction', 'Auction'], ['grade', 'Grade'], ['sell', 'Sell']]) { const b = el('button', CL.select === m ? 'on' : '', t); b.onclick = () => { if (CL.select === m) return; CL.select = CL.smode = m; CL.picked.clear(); CL.sell.clear(); SFX.soft(); RENDER.coll(); }; seg.appendChild(b); }
    sb.appendChild(seg);
    sb.appendChild(el('span', 'sub', `Tap up to <b>${free}</b> · <b>${CL.picked.size}</b> selected${grade && uids.length ? ` · fee <b style="color:${fee > S.coins ? '#ff8a8a' : 'var(--gold)'}">${fmt(fee)}</b>` : ''}`));
    if (grade) {
      const go2 = el('button', 'btn small teal' + (CL.picked.size ? '' : ' dis'), CL.picked.size ? `Grade selected (${CL.picked.size}) · ${fmt(fee)}` : 'Grade selected');
      go2.onclick = () => { if (!CL.picked.size) return; if (fee > S.coins) { SFX.error(); toast(`Not enough coins: the fees come to ${fmt(fee)}.`); return; } const n = gradeMany(uids); CL.select = false; CL.picked.clear(); if (n) { SFX.click(); toast(`Sent ${n} card${n > 1 ? 's' : ''} for grading. Reveal them in My Shop.`); } else toast('Those cards could not be sent for grading.'); RENDER.coll(); };
      sb.appendChild(go2);
    } else {
      const go2 = el('button', 'btn small pink' + (CL.picked.size ? '' : ' dis'), `Auction selected (${CL.picked.size})`);
      go2.onclick = () => { if (!CL.picked.size) return; const n = startAuctions(uids); CL.select = false; CL.picked.clear(); if (n) { SFX.buy(); toast(`Listed ${n} card${n > 1 ? 's' : ''} for auction! Watch them in the Market.`); } RENDER.coll(); };
      sb.appendChild(go2);
    }
  };
  selBar();
  if (allView) wrap.append(main); else wrap.append(side, main);
  s.appendChild(wrap);
};
window.addEventListener('resize', () => { const vs = UI.screen === 'coll' && $('#s-coll .vscroll'); if (vs && vs._relayout) vs._relayout(); });

/* ---------- inspect: the full effect version of a card, its market value and every action ---------- */
function openInspect(ref) {
  const inst = typeof ref === 'string' && CARD[ref] ? null : instByUid(ref);
  const id = inst ? inst.id : ref, c = CARD[id], own = ownedCount(id);
  const v = $('#inspect');
  v.hidden = false; v.innerHTML = '';
  document.body.classList.add('inspecting');
  if (own) { if (S.fresh[id]) { delete S.fresh[id]; save(); } }
  const close = el('button', 'back x-close', '✕'); close.setAttribute('aria-label', 'Close');
  close.onclick = () => { SFX.back(); closeInspect(); };
  v.appendChild(close);
  const wrap = el('div', 'ins');
  const cw = Math.round(Math.min(340, GFX.w < 820 && GFX.h > GFX.w ? GFX.w * 0.62 : GFX.w * 0.32, (GFX.h - (GFX.h < 520 ? 70 : 150)) / 1.4));
  const holder = el('div', 'ins-card');
  const card = cardEl(inst || { id }, { w: cw, missing: !own });
  holder.appendChild(card);
  if (own) attachFx(card, c.r);
  if (own) setTimeout(() => card.classList.add('popnow'), 120);
  const info = el('div', 'ins-info');
  wrap.append(holder, info);
  v.appendChild(wrap);
  VW.close = closeInspect;
  if (!own) {
    const where = c.r === TOP ? `Any pack can hold it: from 1 in ${fmt(PROD.hatch.ult)} cards in a Hatchling pack to 1 in ${fmt(PROD.titan.ult)} in a Titan pack, and 1 in ${GOD_ULT} God Packs. No guarantee or pity timer gives it.`
      : isHi(c.r) ? `Any pack can hold a ${RAR[c.r].name} dragon: 1 in ${fmt(hiOdds(PROD.hatch)[c.r - 8])} cards in a Hatchling pack up to 1 in ${fmt(hiOdds(PROD.cosmic)[c.r - 8])} in a Cosmic pack. God Packs can lift a Mythic slot into this tier.`
      : c.r === PRIME ? `Any pack can hold a Primeval dragon: 1 in ${fmt(PROD.hatch.prime)} cards in a Hatchling pack up to 1 in ${fmt(PROD.titan.prime)} in a Titan pack, and 1 in ${GOD_PRIME} God Packs. Each of the 12 is equally likely.`
      : `Best from ${CAT[c.cat].name} packs (most cards in them are ${CAT[c.cat].name}) and from today's spotlight when it is ${CAT[c.cat].name}. ${RAR[c.r].name} cards are likeliest in ${['Hatchling and Scale', 'Scale and Fang', 'Fang and Talon', 'Talon and Crown', 'Crown and Titan', 'Titan'][c.r]} packs. Pulls always prefer cards you do not own.`;
    info.innerHTML = `<div class="ins-name" style="color:${rarityColor(c.r)}">${S.seen[id] ? esc(c.name) + ' · no copy left' : 'Undiscovered ' + RAR[c.r].name}</div><div class="sub">${c.r === PRIME ? 'Primeval' : c.r === TOP ? 'Above all clans' : CAT[c.cat].name + ' clan'} · card #${c.num}</div><div class="lockbox">${where}</div>`;
    const wl = el('button', 'btn small', S.wish[id] ? '♥ On wishlist' : '♡ Wishlist'); wl.onclick = () => { if (S.wish[id]) delete S.wish[id]; else S.wish[id] = 1; save(); wl.textContent = S.wish[id] ? '♥ On wishlist' : '♡ Wishlist'; };
    info.appendChild(wl);
    return;
  }
  const hist = (S.market.hist[c.cat] || [1]).map(x2 => Math.round(c.base * x2 * (inst.grade ? GRADE_MULT[inst.grade] : 1) * (inst.foil ? 2 : 1)));
  const tr = trendOf(c.cat), hot = S.market.hot.includes(c.cat), cold = S.market.cold.includes(c.cat);
  info.innerHTML = `<div><div class="ins-name">${esc(c.name)}</div><div class="sub"><b style="color:${rarityColor(c.r)}">${RAR[c.r].name}</b> · ${CAT[c.cat].name}${inst.foil ? ' · <b style="color:#ff9af0">FOIL x2</b>' : ''}${inst.grade ? ` · <b>Grade ${inst.grade}</b> (x${GRADE_MULT[inst.grade]})` : ''} · #${c.num}</div></div>
    <div class="panel pad"><div class="bar" style="margin:0"><div class="grow"><span class="sub">Market value</span><div class="ins-val">${coinTxt(cardValue(inst))}</div><span class="${tr >= 0 ? 'up' : 'down'}" style="font-weight:900;font-size:13px">${tr >= 0 ? '▲' : '▼'} ${Math.abs(tr * 100).toFixed(1)}% recently</span> ${hot ? '<span class="tag hot">HOT TODAY</span>' : cold ? '<span class="tag cold">COLD TODAY</span>' : ''}</div><canvas class="spark" style="width:150px;height:56px"></canvas></div></div>
    <dl class="kv"><dt>Copies owned</dt><dd>${own}</dd><dt>Base value</dt><dd>${fmt(c.base)}</dd><dt>Clan price index</dt><dd>${(catIdx(c.cat) * 100).toFixed(0)}%</dd><dt>Best price so far</dt><dd>${fmt(Math.max(...hist))}</dd></dl>
    <div class="actions" id="insAct"></div><div class="sub" id="insNote"></div>`;
  requestAnimationFrame(() => drawSpark(info.querySelector('.spark'), hist, tr >= 0 ? '#7dffa8' : '#ff8a8a'));
  const act = info.querySelector('#insAct'), note = info.querySelector('#insNote');
  if (upL('appraiser') >= 3 && !locked(inst.uid)) { const f = forecast(c.cat); note.innerHTML = `<b>Appraiser:</b> ${CAT[c.cat].name} prices look set to ${f >= 0 ? 'rise' : 'fall'} about ${Math.abs(f * 100).toFixed(1)}% at the next market move. ${f >= 0.01 ? 'Worth holding a little longer.' : f <= -0.01 ? 'A good time to sell.' : 'Steady either way.'}`; }
  const lockedWhy = locked(inst.uid) ? (S.display.includes(inst.uid) ? 'This copy is in your display case.' : S.auctions.some(a => a.uid === inst.uid) ? 'This copy is up for auction.' : (S.grading.some(j => j.uid === inst.uid && j.ready) ? 'This copy is back from grading, still sealed.' : `This copy is being graded (${S.grading.length} of ${gradeSlots()} slots in use).`)) : '';
  const add = (label, cls, fn, dis) => { const b = el('button', 'btn ' + cls + (dis ? ' dis' : ''), label); b.onclick = fn; act.appendChild(b); return b; };
  if (lockedWhy) { note.textContent = lockedWhy; if (S.display.includes(inst.uid)) add('Remove from display', '', () => { setDisplay(S.display.indexOf(inst.uid), null); SFX.soft(); openInspect(inst.uid); }); if (S.grading.some(j => j.uid === inst.uid && j.ready)) add('Reveal grade', 'gold', () => { closeInspect(); slabReveal([inst.uid], false); }); }
  else {
    add(`Sell ${coinTxt(cardValue(inst))}`, 'gold', () => { const n = sellCard(inst.uid); if (n) { SFX.coin(); toast(`Sold for ${fmt(n)} coins`, 'coin'); const next = S.cards.find(x => x.id === id); if (next) openInspect(next.uid); else closeInspect(); } });
    add(`Auction (${S.auctions.length}/${auctionSlots()})`, 'pink', () => { if (S.auctions.length >= auctionSlots()) { toast(`All ${auctionSlots()} auction slots are busy.`); return; } const a = startAuction(inst.uid); if (a) { SFX.buy(); toast(`Listed for auction! ${S.auctions.length} of ${auctionSlots()} slots in use.`); openInspect(inst.uid); } }, S.auctions.length >= auctionSlots());
    { const sc = starCost(inst), s = starsOf(inst);
      if (sc) { const have = starFodder(inst).length, ok = have >= sc.dups && S.coins >= sc.coins;
        add(`★ Star ${s + 1} · ${sc.dups} cop${sc.dups === 1 ? 'y' : 'ies'} + ${coinTxt(sc.coins)}`, 'gold' + (ok ? '' : ' dis'), () => { if (have < sc.dups) { toast(`You need ${sc.dups} more plain cop${sc.dups === 1 ? 'y' : 'ies'} of ${c.name} (you have ${have}).`); return; } if (S.coins < sc.coins) { toast(`You need ${fmt(sc.coins - S.coins)} more coins.`); return; } const r = addStar(inst.uid); if (r) { SFX.reveal(Math.min(5, r.stars)); SFX.win(); vibrate(30); toast(`${c.name} is now ${'★'.repeat(r.stars)}!`, 'quest'); openInspect(inst.uid); } }); }
      else note.insertAdjacentHTML('beforeend', '<div><b style="color:#ffd447">★★★★★ Fully starred</b></div>'); }
    if (!inst.grade) {
      const used = S.grading.length, full = used >= gradeSlots();
      add(`Grade ${coinTxt(gradeFee(inst))} · ${used}/${gradeSlots()} slots`, 'teal', () => { if (S.grading.length >= gradeSlots()) { toast(`All ${gradeSlots()} grading slots are busy.`); return; } if (S.coins < gradeFee(inst)) { SFX.error(); toast('Not enough coins'); return; } if (startGrading(inst.uid)) { SFX.click(); toast(`Sent for grading (${gradeTime() / 1000}s). ${S.grading.length} of ${gradeSlots()} slots in use.`); openInspect(inst.uid); } }, full);
      if (gradeSlots() - used > 1) add('Grade several…', 'small teal', () => gradePicker(gradeSlots() - S.grading.length, [inst.uid], () => openInspect(inst.uid)));
    }
    const free = S.display.findIndex(u => !u);
    add('Display', '', () => { const i = S.display.findIndex(u => !u); if (i < 0) { toast('Your display case is full. Upgrade it in My Shop.'); return; } setDisplay(i, inst.uid); SFX.soft(); toast('Added to your display case'); openInspect(inst.uid); }, free < 0);
  }
  const wl = add(S.wish[id] ? '♥ Wishlist' : '♡ Wishlist', 'small', () => { if (S.wish[id]) delete S.wish[id]; else S.wish[id] = 1; save(); wl.textContent = S.wish[id] ? '♥ Wishlist' : '♡ Wishlist'; });
  if (own > 1) {
    const others = S.cards.filter(x => x.id === id && x.uid !== inst.uid);
    const row = el('div', 'bar'); row.style.marginTop = '4px';
    row.appendChild(el('span', 'sub', 'Other copies:'));
    for (const o2 of others.slice(0, 8)) { const b = el('button', 'pill', `${o2.grade ? 'G' + o2.grade : 'Raw'}${o2.foil ? ' foil' : ''} · ${fmt(cardValue(o2))}`); b.onclick = () => openInspect(o2.uid); row.appendChild(b); }
    info.appendChild(row);
  }
}
const VW = { close: null };
function closeInspect() { const v = $('#inspect'); v.hidden = true; v.innerHTML = ''; document.body.classList.remove('inspecting'); VW.close = null; if (UI.screen !== 'open') rerender(); refreshBadges(); }
