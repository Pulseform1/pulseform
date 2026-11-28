/* ---------- DOM UI: navigation, top bar, toasts, modal, hub, store (the box ladder), unopened packs, quests and stats ---------- */

const UI = { screen: null, theme: 'mixed' };
const SVG = {
  pack: '<svg viewBox="0 0 24 24"><path d="M6 3h12l-1 3H7z"/><path d="M7 6h10v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M10 12l2-2 2 2-2 3z"/></svg>',
  store: '<svg viewBox="0 0 24 24"><path d="M4 9l2-5h12l2 5"/><path d="M4 9h16v11H4z"/><path d="M9 20v-6h6v6"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 7h6M9 11h6"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/><path d="M15 6h4v4"/></svg>',
  shop: '<svg viewBox="0 0 24 24"><path d="M3 10h18"/><path d="M5 10v10h14V10"/><path d="M3 10l2-6h14l2 6"/><circle cx="12" cy="15" r="2"/></svg>',
  quest: '<svg viewBox="0 0 24 24"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  trade: '<svg viewBox="0 0 24 24"><path d="M4 8h14l-4-4M20 16H6l4 4"/></svg>',
  gift: '<svg viewBox="0 0 24 24"><path d="M4 10h16v10H4z"/><path d="M3 7h18v3H3z"/><path d="M12 7v13"/><path d="M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0"/></svg>',
  sfx: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>'
};
const SCREEN_SCENE = { hub: ['hub', true], adv: ['hub', false], store: ['hub', false], packs: ['hub', false], quests: ['hub', false], coll: ['hub', false], market: ['hub', false], shop: ['hub', false], open: ['open', true] };
const RENDER = {};
function go(name, arg) {
  if (UI.screen === 'open' && name !== 'open' && OPEN.leave) OPEN.leave();
  UI.screen = name;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 's-' + name));
  const sc = SCREEN_SCENE[name] || ['hub', true];
  setScene(sc[0]);
  if (SC.all[sc[0]]) SC.all[sc[0]].live = sc[1];
  SC.needs = true;
  if (RENDER[name]) RENDER[name](arg);
  guideCheck();
}
function rerender() { if (RENDER[UI.screen] && UI.screen !== 'open') RENDER[UI.screen](); }
function backBtn(to) { const b = el('button', 'back', '‹'); b.setAttribute('aria-label', 'Back'); b.onclick = () => { SFX.back(); go(to || 'hub'); }; return b; }
function toast(msg, kind) {
  if (!uiOn()) return;
  const t = el('div', 'toast' + (kind ? ' ' + kind : ''), esc(msg));
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 3100);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
}
function refreshCurrency() {
  if (!S || !uiOn()) return;
  const c = $('#cCoins');
  if (c && c.textContent !== fmt(S.coins)) { c.textContent = fmt(S.coins); c.parentNode.classList.remove('bump'); void c.offsetWidth; c.parentNode.classList.add('bump'); }
  lvBarInit(); lvBar();
}
/* badges are worked out once per burst of changes: opening a box of packs asks many times, the page shows the last answer */
let BADGE_DUE = false;
function refreshBadges() {
  if (!uiOn() || BADGE_DUE) return;
  BADGE_DUE = true;
  queueMicrotask(() => { BADGE_DUE = false; if (S && uiOn()) refreshBadgesNow(); });
}
function refreshBadgesNow() {
  const set = (sel, n) => { const b = $(sel); if (b) { b.textContent = n; b.hidden = !n; } };
  set('#bdPacks', packsLeft());
  set('#bdQuests', claimableCount());
  set('#bdShop', S.customers.length + S.grading.filter(j => j.ready).length);
  { const u = $('#bdUp'); if (u) u.hidden = !affordableUpgrades(); }
  set('#bdColl', Object.keys(S.fresh).length);
  set('#bdAdv', advCount());
}
function showModal(o) {
  const m = $('#modal');
  m.innerHTML = '';
  const box = el('div', 'mbox panel');
  box.innerHTML = `<h3>${o.title}</h3>${o.html || ''}`;
  const bs = el('div', 'btns');
  for (const b of o.buttons || [{ t: 'OK' }]) {
    const btn = el('button', 'btn ' + (b.cls || ''), b.t);
    btn.onclick = () => { SFX.click(); if (b.keep) { b.fn && b.fn(); return; } m.hidden = true; if (b.fn) b.fn(); };
    bs.appendChild(btn);
  }
  box.appendChild(bs);
  m.appendChild(box);
  m.hidden = false;
  return box;
}
function closeModal() { $('#modal').hidden = true; }
function coinTxt(n) { return `<i class="ico-coin"></i>${fmt(n)}`; }
function setToggles() {
  $('#btnSfx').innerHTML = SVG.sfx; $('#btnMusic').innerHTML = SVG.music;
  $('#btnSfx').classList.toggle('off', !S.settings.sfx);
  $('#btnMusic').classList.toggle('off', !S.settings.music);
}
function rarityName(r) { return RAR[r].name; }
function rarityColor(r) { return RAR[r].col; }

/* ---------- hub ---------- */
RENDER.hub = () => {
  const s = $('#s-hub');
  const found = Object.keys(S.seen).length, dl = dailyState().ready;
  s.innerHTML = `<div class="hub-l"><div class="hub-logo">${logoHTML(true)}<small>OPEN · COLLECT · SELL</small></div>
    <div class="hub-tag">Rip open packs, hatch dazzling dragon cards, sell them to customers and at auction, then save up for better packs. Somewhere out there is a three-headed Cataclysm card almost nobody has.</div>
    <div class="sub" style="margin-top:8px;pointer-events:auto"><b style="color:var(--gold)">${found} / ${CARDS.length}</b> cards discovered · best pull ever: ${S.stats.best ? esc(CARD[S.stats.best.id].name) + ' (' + fmt(S.stats.best.v) + ')' : 'none yet'}</div></div>
    <div class="hub-r"><div class="tiles">
      <button class="tile big" id="tPacks"><span class="ti">${SVG.pack}</span><div><b>Open Packs</b><span>${packsLeft() ? packsLeft() + ' waiting to be opened' : 'Buy packs in the store'}</span></div><em class="badge" id="bdPacks"></em></button>
      <button class="tile" id="tStore"><span class="ti">${SVG.store}</span><div><b>Store</b><span>Packs and boxes of 5 or 10</span></div></button>
      <button class="tile" id="tColl"><span class="ti">${SVG.book}</span><div><b>Collection</b><span>${found} / ${CARDS.length} · albums</span></div><em class="badge" id="bdColl"></em></button>
      <button class="tile" id="tMarket"><span class="ti">${SVG.chart}</span><div><b>Market</b><span>Prices, selling, auctions</span></div></button>
      <button class="tile" id="tShop"><span class="ti">${SVG.shop}</span><div><b>My Shop</b><span>Customers, display, upgrades</span></div><em class="badge" id="bdShop"></em><em class="badge up" id="bdUp" hidden>UP</em></button>
      <button class="tile${dl ? ' pulse-hl' : ''}" id="tQuests"><span class="ti">${dl ? SVG.gift : SVG.quest}</span><div><b>${dl ? 'Free pack!' : 'Rewards'}</b><span>Daily pack, quests, stats</span></div><em class="badge" id="bdQuests"></em></button>
      <button class="tile" id="tAdv"><span class="ti">${SVG.trade}</span><div><b>Adventures</b><span>Expeditions, shows, bounties · Pass tier ${passTier()}/${PASS.tiers}</span></div><em class="badge" id="bdAdv"></em></button>
    </div></div>`;
  const nav = { tPacks: 'packs', tStore: 'store', tColl: 'coll', tMarket: 'market', tShop: 'shop', tQuests: 'quests' };
  for (const k in nav) $('#' + k).onclick = () => { SFX.click(); go(nav[k]); };
  $('#tAdv').onclick = () => { SFX.click(); go('adv'); };
  { const tl = document.querySelector('#s-hub .tiles'); if (tl) { tl.insertAdjacentElement('afterend', jarWidget()); const wb = el('button', 'wheelbtn panel' + (wheelReady() ? ' ready' : ''), `<span class="wico"></span><b>Daily Wheel</b><span class="sub">${wheelReady() ? 'A free spin is waiting!' : 'Spun today · back at midnight'}</span>${wheelReady() ? '<em class="badge">1</em>' : ''}`); wb.id = 'wheelBtn'; wb.onclick = () => { SFX.click(); wheelOpen(); };
    const fst = festState(), fc = CAT[fst.cat], fready = FEST.quests.filter((q, k) => !fst.claimed[k] && fst.prog[k] >= q.goal).length;
    const row = el('div', 'hubrow');
    const fb = el('button', 'festbtn panel', `<img src="${iconURL('cat', fst.cat, 30)}" alt=""><span><b>${fc.name} Festival</b><span class="sub">+40% on ${fc.name} cards · ${fst.claimed.filter(Boolean).length}/3 quests</span></span>${fready ? `<em class="badge">${fready}</em>` : ''}`); fb.id = 'festBtn'; fb.style.setProperty('--fc', fc.col); fb.onclick = () => { SFX.click(); festPanel(); };
    const hb = el('button', 'hallbtn panel', `<span class="hico">★</span><span><b>Hall of Fame</b><span class="sub">Your six finest cards</span></span>`); hb.id = 'hallBtn'; hb.onclick = () => { SFX.click(); hallOpen(); };
    row.append(fb, hb);
    tl.insertAdjacentElement('afterend', row); tl.insertAdjacentElement('afterend', wb); } }
  refreshBadges();
  const best = S.stats.best ? S.stats.best.id : S.cards.length ? S.cards.map(c => CARD[c.id]).sort((a, b) => rRank(b.r) - rRank(a.r))[0].id : 'emb18';
  SC.all.hub.setFeatured(best);
};

/* a clan chooser for 40 clans: search by name or element, grouped by region, works at phone width */
function clanPicker(onPick) {
  const box = showModal({ title: 'Choose a clan', html: '<input class="sel csearch" type="search" placeholder="Search clans or elements" aria-label="Search clans"><div class="cpick scroll"></div>', buttons: [{ t: 'Close' }] });
  const inp = box.querySelector('.csearch'), list = box.querySelector('.cpick');
  const draw = () => {
    const q = inp.value.trim().toLowerCase(); list.innerHTML = '';
    for (const rg of REGIONS) {
      const ids = rg.ids.filter(id => CAT[id] && (!q || CAT[id].name.toLowerCase().includes(q) || CAT[id].el.toLowerCase().includes(q) || rg.name.toLowerCase().includes(q)));
      if (!ids.length) continue;
      list.appendChild(el('div', 'cregion', rg.name));
      const row = el('div', 'pill-row');
      for (const id of ids) { const b = el('button', 'pill' + (UI.theme === id ? ' on' : ''), `<img src="${iconURL('cat', id, 18)}" alt="">${CAT[id].name}<em>${CAT[id].el}</em>`); b.onclick = () => { SFX.soft(); $('#modal').hidden = true; onPick(id); }; row.appendChild(b); }
      list.appendChild(row);
    }
    if (!list.children.length) list.appendChild(el('div', 'sub', 'No clan matches.'));
  };
  inp.oninput = draw; draw();
  if (!IS_TOUCH) setTimeout(() => inp.focus(), 50);
}
/* ---------- store: a grid of pack tiers (rows) by single pack, box of 5 and box of 10 (columns) ---------- */
const ART_CV = {};
function cvCopy(src) { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; }
function packCached(prod, theme) {
  const k = 'pk' + prod + theme;
  if (!ART_CV[k]) { const cv = document.createElement('canvas'); cv.width = 240; cv.height = 382; drawPackFront(cv.getContext('2d'), 240, 382, prod, theme, true); ART_CV[k] = cv; }
  return ART_CV[k];
}
function packCanvas(prod, theme) { return cvCopy(packCached(prod, theme)); }
function boxCanvas(prod, theme, n) {
  const k = 'bx' + prod + theme + n;
  if (!ART_CV[k]) { const cv = document.createElement('canvas'); cv.width = 260; cv.height = 260; drawBoxImage(cv.getContext('2d'), 260, 260, prod, theme, n); ART_CV[k] = cv; }
  return cvCopy(ART_CV[k]);
}
function packImage(prod, theme) { return packCanvas(prod, theme).toDataURL('image/png'); }
/* fills placeholders one at a time so the store opens instantly even on slow machines */
const ART_Q = [];
function queueArt(holder, make) { ART_Q.push([holder, make]); if (ART_Q.length === 1) setTimeout(pumpStoreArt, 0); }
function pumpStoreArt() { const job = ART_Q.shift(); if (!job) return; const [h, make] = job; if (h.isConnected) { const c = make(); c.className = 'pimg'; h.replaceChildren(c); if (h.classList.contains('shine')) h.appendChild(el('i', 'sweep')); } if (ART_Q.length) setTimeout(pumpStoreArt, 0); }
/* single packs get a band of light sweeping across them every few seconds (a CSS transform, so it costs the main thread nothing) */
let SHINE_N = 0;
function shineCls(tier) { SHINE_N++; return ` shine t${tier || 0}`; }
function shineDelay(h) { h.style.setProperty('--d', (-(SHINE_N * 1.37) % 5).toFixed(2) + 's'); }
function ultOdds(p) { return `1 in ${fmt(p.ult)}`; }
function oddsLine(p) {
  const tot = p.odds.reduce((a, b) => a + b, 0);
  return RAR.slice(0, 6).map((r, i) => p.odds[i] ? `<span style="color:${rarityColor(i)}"><b>${r.id}</b> ${+(p.odds[i] / tot * 100).toFixed(p.odds[i] / tot < 0.001 ? 3 : p.odds[i] / tot < 0.01 ? 2 : 1)}%</span>` : '').join('') + `<span style="color:${PRIME_COL}"><b>P</b> 1 in ${fmt(primeOdds(p))} cards</span><span style="color:${TOP_COL}"><b>X</b> ${ultOdds(p)} cards</span>` + `<span style="color:#ffe08a"><b>God Pack</b> 1 in ${fmt(godOdds(p))} packs</span>`;
}
function oddsTable(p) {
  const tot = p.odds.reduce((a, b) => a + b, 0), tot2 = p.last ? p.last.reduce((a, b) => a + b, 0) : tot, u = 1 / p.ult;
  let h = '<table style="width:100%;font-size:12.5px;border-collapse:collapse;text-align:right"><tr><th style="text-align:left">Rarity</th><th>Cards 1-4</th><th>Card 5</th><th>Per pack*</th><th>Value</th></tr>';
  const f = v => v === 0 ? '-' : (v * 100).toFixed(v < 0.0001 ? 4 : v < 0.001 ? 3 : v < 0.01 ? 2 : 1) + '%';
  for (let r = 0; r < TOP; r++) {
    const a = p.odds[r] / tot * (1 - u), b = (p.last ? p.last[r] : p.odds[r]) / tot2 * (1 - u), per = 1 - Math.pow(1 - a, 4) * (1 - b);
    h += `<tr><th style="text-align:left;color:${rarityColor(r)}">${RAR[r].name}${r === 4 ? ' (2 heads)' : r === 5 ? ' (3 heads)' : ''}</th><td>${f(a)}</td><td>${f(b)}</td><td>${f(per)}</td><td>~${fmt(RAR[r].base)}</td></tr>`;
  }
  { const ho = hiOdds(p); HI_TIERS.forEach((r, k) => { h += `<tr><th style="text-align:left;color:${RAR[r].col}">${RAR[r].name} (${BY_R[r].length} dragons)</th><td>1 in ${fmt(ho[k])}</td><td>1 in ${fmt(ho[k])}</td><td>1 in ${fmt(Math.round(ho[k] / 5))}</td><td>~${fmt(RAR[r].base)}</td></tr>`; }); }
  h += `<tr><th style="text-align:left;color:${PRIME_COL}">Primeval (12 dragons)</th><td>1 in ${fmt(primeOdds(p))}</td><td>1 in ${fmt(primeOdds(p))}</td><td>1 in ${fmt(Math.round(primeOdds(p) / 5))}</td><td>~${fmt(RAR[PRIME].base)}</td></tr>`;
  h += `<tr><th style="text-align:left;color:${TOP_COL}">Cataclysm</th><td>${ultOdds(p)}</td><td>${ultOdds(p)}</td><td>1 in ${fmt(Math.round(p.ult / 5))}</td><td>${fmt(RAR[TOP].base)}</td></tr>`;
  h += `<tr><th style="text-align:left;color:#ffe08a">God Pack</th><td colspan="3">1 in ${fmt(godOdds(p))} packs</td><td>4-5 foil Mythics</td></tr>`;
  return h + `</table><p class="sub" style="margin-top:6px">Bonuses: about 1 pack in ${LUCKY_ODDS} ends with a Lucky Bonus, either a coin bag or one extra card (75% Rare, 25% Epic). A box of 5 adds a sixth, Bonus Pack whose five cards include a Rare or Epic (80% / 20%) for sure; a box of 10 adds a Bonus Pack with a sure Epic and a coin bag worth ${Math.round(BOX_BAG * 100)}% of its price. The guarantee replaces the weakest card only when nothing that good came up. Bonuses are rolled after the pack and never give a Legendary or better card, a Primeval dragon or the Cataclysm card.</p><p class="sub" style="margin-top:6px">*Chance of at least one card of that rarity per pack. The Primeval dragons and the Cataclysm card are rolled on their own for every card: no guarantee, box or pity timer can give them. Any pack can also turn into a God Pack when you open it (four or five foil Mythics, and 1 in ${GOD_ULT} of them holds the Cataclysm card); it can never be bought. Rarity is rolled first, then you get a dragon you have not found yet whenever one is left. A two-headed Legendary or better is guaranteed within ${PITY} packs (${PITY - S.pity} to go).</p>`;
}
function buyFlow(p, theme, n) {
  const cost = priceOf(p, n);
  if (S.level < p.lvl) { SFX.error(); toast(`Reach shop level ${p.lvl} to unlock ${p.name}`); return; }
  if (S.coins < cost) { SFX.error(); toast(`You need ${fmt(cost - S.coins)} more coins`); return; }
  const items = buyProduct(p.id, theme, n);
  if (!items) { SFX.error(); return; }
  SFX.buy();
  const what = n > 1 ? `${boxName(p, n)} added: open it to unpack ${n} packs.` : `${p.name} added and ready to open.`;
  showModal({ title: 'Purchased!', html: `<p>${what}</p>`, buttons: [{ t: 'Keep shopping', fn: () => RENDER.store() }, { t: n > 1 ? 'Open the box' : 'Open now', cls: 'gold', fn: () => openPack(items[0]) }] });
}
RENDER.store = () => {
  const s = $('#s-store');
  s.innerHTML = '';
  ART_Q.length = 0;
  const bar = el('div', 'bar');
  bar.append(backBtn(), el('h2', 'title', 'Store'), el('span', 'sub', `Two-headed Legendary+ guaranteed within <b style="color:var(--gold)">${PITY - S.pity}</b> packs`));
  s.appendChild(bar);
  const themes = el('div', 'themes');
  const tb = (id, label, icon) => { const b = el('button', 'pill' + (UI.theme === id ? ' on' : ''), (icon ? `<img src="${icon}" alt="">` : '') + label); b.onclick = () => { SFX.soft(); UI.theme = id; RENDER.store(); }; themes.appendChild(b); return b; };
  /* with 40 clans the picker shows the current choice, today's spotlight and hot clans, and opens a searchable list */
  tb('mixed', 'All clans');
  if (UI.theme !== 'mixed') tb(UI.theme, CAT[UI.theme].name, iconURL('cat', UI.theme, 18));
  const pickB = el('button', 'pill pick', `Choose a clan ▾ <em>${CATS.length}</em>`); pickB.onclick = () => { SFX.click(); clanPicker(id => { UI.theme = id; RENDER.store(); }); }; themes.appendChild(pickB);
  for (const id of [limitedBox().theme].concat(S.market.hot)) if (id !== UI.theme && CAT[id] && !themes.querySelector(`[data-c="${id}"]`)) { const b = tb(id, CAT[id].name, iconURL('cat', id, 18)); b.dataset.c = id; b.title = 'Hot or in the spotlight today'; }
  s.appendChild(themes);
  { const on = themes.querySelector('.on'); if (on && on.offsetLeft > themes.clientWidth * 0.6) themes.scrollLeft = on.offsetLeft - 60; }
  s.appendChild(el('div', 'sub', UI.theme === 'mixed' ? 'All-clan packs draw dragons evenly from every clan.' : `${CAT[UI.theme].name} packs: 60% ${CAT[UI.theme].name} dragons (${CAT[UI.theme].el}), the rest from every clan.`));
  const grid = el('div', 'tiers scroll');
  const head = el('div', 'trow thead', '<div class="tinfo"></div><div class="tcell">Single pack</div><div class="tcell">Box of 5</div><div class="tcell">Box of 10</div>');
  grid.appendChild(head);
  const lim = limitedBox();
  const cell = (p, theme, n, extra) => {
    const lockedP = S.level < p.lvl, cost = priceOf(p, n), soldOut = p.id === 'limited' && p.left <= 0;
    const d = el('div', 'tcell' + (lockedP ? ' locked' : ''));
    const holder = el('div', 'pimgw' + (n > 1 ? ' box' : '') + (n >= 10 ? ' big' : '') + (n === 1 && !lockedP ? shineCls(p.tier) : ''));
    if (n === 1) shineDelay(holder);
    d.appendChild(holder);
    queueArt(holder, () => n > 1 ? boxCanvas(p.id, theme, n) : packCanvas(p.id, theme));
    if (extra) d.appendChild(el('div', 'save', extra));
    const can = !lockedP && S.coins >= cost && !soldOut;
    const b = el('button', 'btn small gold' + (can ? '' : ' dis'), lockedP ? `Level ${p.lvl}` : soldOut ? 'Sold out' : coinTxt(cost));
    b.onclick = () => buyFlow(p, theme, n);
    holder.onclick = () => b.click();
    d.appendChild(b);
    return d;
  };
  {
    const fp = festPack(), fc = CAT[fp.theme], ms = festEnds(), fd = Math.floor(ms / 864e5), fh = Math.floor(ms / 36e5) % 24;
    const row = el('div', 'trow lim festrow' + (S.level < fp.lvl ? ' locked' : ''));
    row.style.setProperty('--fc', fc.col);
    const info = el('div', 'tinfo', `<span class="ribbon">FESTIVAL WEEK · ${fd}d ${fh}h left</span><b style="color:${fc.col}">${esc(fp.name)}</b><span class="sub">${esc(fp.blurb)} ${fc.name} cards are worth 40% more until the festival ends.</span><div class="odds">${oddsLine(fp)}</div>`);
    const od = el('button', 'btn small', 'Odds'); od.onclick = () => showModal({ title: fp.name + ' odds', html: oddsTable(fp) }); info.appendChild(od);
    const fq = el('button', 'btn small gold', 'Festival quests'); fq.onclick = () => { SFX.click(); festPanel(); }; info.appendChild(fq);
    row.append(info, cell(fp, fp.theme, 1), cell(fp, fp.theme, 5, `+ Bonus Pack with a Rare or Epic`), cell(fp, fp.theme, 10, `+ Bonus Pack with an Epic, and a coin bag`));
    grid.appendChild(row);
  }
  {
    const row = el('div', 'trow lim');
    const hrs = Math.floor(msToMidnight() / 3600000), mins = Math.floor(msToMidnight() / 60000) % 60;
    const info = el('div', 'tinfo', `<span class="ribbon">TODAY ONLY · ${hrs}h ${mins}m</span><b style="color:${lim.col}">${esc(lim.name)}</b><span class="sub">${esc(lim.blurb)}</span><div class="odds">${oddsLine(lim)}</div>`);
    const od = el('button', 'btn small', 'Odds'); od.onclick = () => showModal({ title: lim.name + ' odds', html: oddsTable(lim) }); info.appendChild(od);
    row.append(info, el('div', 'tcell empty'), cell(lim, lim.theme, 5), el('div', 'tcell empty'));
    grid.appendChild(row);
  }
  for (const p of PRODUCTS) {
    const row = el('div', 'trow t' + p.tier + (S.level < p.lvl ? ' locked' : ''));
    const info = el('div', 'tinfo', `<b style="color:${p.col}">${p.name}</b><span class="sub">${esc(p.blurb)}${S.level < p.lvl ? ` · <b>unlocks at level ${p.lvl}</b>` : ''}</span><div class="odds">${oddsLine(p)}</div>`);
    const od = el('button', 'btn small', 'Odds'); od.onclick = () => showModal({ title: p.name + ' odds', html: oddsTable(p) }); info.appendChild(od);
    row.append(info, cell(p, UI.theme, 1), cell(p, UI.theme, 5, `+ Bonus Pack with a Rare or Epic`), cell(p, UI.theme, 10, `+ Bonus Pack with an Epic, and a coin bag · save ${fmt(p.price * 10 - priceOf(p, 10))}`));
    grid.appendChild(row);
  }
  s.appendChild(grid);
};

/* ---------- unopened packs and boxes ---------- */
RENDER.packs = () => {
  const s = $('#s-packs');
  s.innerHTML = '';
  ART_Q.length = 0;
  const bar = el('div', 'bar');
  bar.append(backBtn(), el('h2', 'title', 'Your Packs'), el('div', 'grow'), el('span', 'sub', `Two-headed Legendary+ guaranteed within <b style="color:var(--gold)">${PITY - S.pity}</b> packs`));
  s.appendChild(bar);
  /* Open all: every pack, and every box with its bonus pack, in one go */
  if (S.items.length > 1) {
    const n = openAllCount(), ob = el('button', 'btn gold openall', `Open all (${n})`); ob.id = 'openAllBtn';
    ob.onclick = () => { SFX.click(); if (n > 20) showModal({ title: `Open all ${n} packs?`, html: `<p>Every pack and box you hold opens now${S.items.some(i => i.type === 'box') ? ', boxes with their Bonus Packs' : ''}. You can skip the show at any time; every card is kept.</p>`, buttons: [{ t: 'Not now' }, { t: `Open all ${n}`, cls: 'gold', fn: () => openEverything() }] }); else openEverything(); };
    const row = el('div', 'bar openallrow'); row.appendChild(ob); row.appendChild(el('span', 'sub', 'Big pulls still get their moment: Legendary and Mythic flash, and anything rarer gets a full spotlight.'));
    s.appendChild(row);
  }
  const inv = el('div', 'inv scroll');
  const groups = {};
  for (const it of S.items) { const k = it.type + '|' + it.prod + '|' + it.theme + '|' + (it.n || 1); (groups[k] = groups[k] || []).push(it); }
  const keys = Object.keys(groups).sort((a, b) => { const A = a.split('|'), B = b.split('|'); return (A[0] === 'box' ? -1 : 1) - (B[0] === 'box' ? -1 : 1) || ((prodOf(B[1]) || { tier: 0 }).tier - (prodOf(A[1]) || { tier: 0 }).tier); });
  for (const k of keys) {
    const list = groups[k], it = list[0], p = prodOf(it.prod), isBox = it.type === 'box';
    const d = el('button', 'invi' + (isBox ? ' isbox' : ''));
    const holder = el('div', 'pimgw' + (isBox ? ' box' : shineCls(p.tier)));
    if (!isBox) shineDelay(holder);
    d.appendChild(holder);
    queueArt(holder, () => isBox ? boxCanvas(it.prod, it.theme, it.n) : packCanvas(it.prod, it.theme));
    d.insertAdjacentHTML('beforeend', `<b>${esc(isBox ? boxName(p, it.n) : p.name)}</b><small>${it.theme === 'mixed' ? 'All clans' : CAT[it.theme].name}${isBox ? ' · tap to unpack' : ''}</small><span class="tag cnt">x${list.length}</span>`);
    d.onclick = () => { SFX.click(); openPack(it); };
    inv.appendChild(d);
  }
  if (!S.items.length) {
    const e = el('div', 'panel pad', `<div style="text-align:center;padding:16px"><b style="font:900 20px var(--fd)">No packs left</b><p class="sub" style="margin:8px 0 14px">Sell dragons in the Market or to customers in your shop, then buy more packs in the Store.</p></div>`);
    const row = el('div', 'bar'); row.style.justifyContent = 'center';
    const b1 = el('button', 'btn gold', 'Store'); b1.onclick = () => go('store');
    const b2 = el('button', 'btn', 'Market'); b2.onclick = () => go('market');
    const b3 = el('button', 'btn', 'My Shop'); b3.onclick = () => go('shop');
    row.append(b1, b2, b3); e.firstChild.appendChild(row);
    inv.appendChild(e);
  }
  s.appendChild(inv);
};

/* ---------- rewards: daily pack, quests, achievements, stats ---------- */
RENDER.quests = () => {
  ensureQuests();
  const s = $('#s-quests');
  s.innerHTML = '';
  const bar = el('div', 'bar');
  bar.append(backBtn(), el('h2', 'title', 'Rewards'), el('div', 'grow'));
  { const n = trophiesReady(), b = el('button', 'btn small gold', `Trophy cabinet${n ? ` (${n})` : ''}`); b.onclick = () => { SFX.click(); cabinetPanel(n ? 'ready' : 'all'); }; const w = el('button', 'btn small', 'Wardrobe'); w.onclick = () => { SFX.click(); wardrobePanel(); }; bar.append(b, w); }
  s.appendChild(bar);
  const cols = el('div', 'cols2');
  const L = el('div', 'scroll'), R = el('div', 'scroll');
  const ds = dailyState();
  const daily = el('div', 'panel pad');
  daily.innerHTML = `<div class="bar" style="margin:0"><div class="grow"><b style="font:800 16px var(--fd)">Daily free pack</b><div class="sub">Streak: ${S.daily.streak} day${S.daily.streak === 1 ? '' : 's'} · rewards grow each day, day 7 brings a Box of 5</div></div></div>`;
  const db = el('button', 'btn ' + (ds.ready ? 'gold pulse-hl' : 'dis'), ds.ready ? 'Claim' : `Come back in ${Math.floor(msToMidnight() / 3600000)}h`);
  db.onclick = () => { const r = claimDaily(); if (!r) return; SFX.buy(); toast(`Day ${r.day}: ${r.text}`, 'coin'); RENDER.quests(); refreshBadges(); };
  daily.firstChild.appendChild(db);
  { const done = S.daily.streak ? (S.daily.streak - 1) % 7 + 1 : 0, today = ds.ready ? done % 7 : done - 1, cal = el('div', 'dcal');
    DAILY_CAL.forEach((rw, i) => cal.appendChild(el('div', 'dday' + (i < done && !(ds.ready && done === 7) ? ' got' : '') + (ds.ready && i === (done === 7 ? 0 : done) ? ' today' : '') + (i === 6 ? ' big' : ''), `<b>Day ${i + 1}</b><span>${fmt(rw.coins)}</span><em>${rw.box ? 'Box of 5' : PROD[rw.prod].name.replace(/ Pack$/, '')}</em>`)));
    daily.appendChild(cal); daily.appendChild(el('div', 'sub', 'Miss one day and your streak waits for you; miss two and it starts again.')); }
  L.appendChild(daily);
  const qsec = (title, list, pool, weekly) => {
    L.appendChild(el('h3', 'sec', title));
    const ql = el('div', 'q-list');
    list.forEach((q, i) => {
      const def = pool.find(x => x.id === q.id);
      const d = el('div', 'q' + (q.claimed ? ' claimed' : q.done ? ' done' : ''), `<div class="qt"><b>${def.text}</b><div class="pbar"><i style="width:${q.prog / def.goal * 100}%"></i></div><span class="sub">${fmt(q.prog)} / ${fmt(def.goal)}${def.prod ? ' · + ' + PROD[def.prod].name : ''}</span></div>`);
      const b = el('button', 'btn small ' + (q.done && !q.claimed ? 'gold' : 'dis'), q.claimed ? 'Claimed' : coinTxt(def.coins));
      b.onclick = () => { const n = claimQuest(i, weekly); if (n) { SFX.coin(); toast(`+${fmt(n)} coins`, 'coin'); RENDER.quests(); } };
      d.appendChild(b); ql.appendChild(d);
    });
    L.appendChild(ql);
  };
  qsec('Daily quests', S.quests.list, QUEST_POOL, false);
  qsec('Weekly quests', S.weekly.list, WEEKLY_POOL, true);
  const lk = el('div', 'lockbox', '<b>Coming with online accounts:</b> trading cards with friends. It needs a server to keep every collection safe, so it is not in this version.');
  lk.style.marginTop = '12px';
  L.appendChild(lk);
  R.appendChild(el('h3', 'sec', 'Your stats'));
  const st = S.stats, mins = Math.round((Date.now() - st.started) / 60000);
  const sg = el('div', 'statg');
  for (const [k, v] of [['Coins earned', fmt(st.earned)], ['Packs opened', fmt(st.packs)], ['Cards sold', fmt(st.sold)], ['Customers served', fmt(st.customers)], ['Auctions', fmt(st.auctions)], ['Best auction', fmt(st.bestAuction)], ['Cards graded', fmt(st.graded)], ['Discovered', Object.keys(S.seen).length + ' / ' + CARDS.length], ['Best pull ever', st.best ? esc(CARD[st.best.id].name) + ' · ' + fmt(st.best.v) : '-'], ['Mythic+ pulls', st.pulls[5] + st.pulls[6]], ['Shop level', `<span class="lv-stat">${lvEmblem(S.level, 'sm')}${lvTier(S.level).name}</span>`], ['Days played', Math.max(1, Math.ceil(mins / 1440))]]) sg.appendChild(el('div', 'stat', `<small>${k}</small><b>${v}</b>`));
  R.appendChild(sg);
  { const xb = el('div', 'bar'); xb.style.margin = '8px 0 4px';
    const ex = el('button', 'btn small teal', 'Export save'), im = el('button', 'btn small', 'Import save');
    ex.onclick = () => saveExportBox(); im.onclick = () => saveImportBox();
    xb.append(el('span', 'sub', 'Moving to another page or link? Take your progress with you.'), ex, im); R.appendChild(xb); }
  R.appendChild(el('h3', 'sec', 'Achievements'));
  const al = el('div', 'q-list');
  for (const a of ACHS) {
    const stt = achState(a);
    const d = el('div', 'q' + (stt === 'claimed' ? ' claimed' : stt === 'ready' ? ' done' : ''), `<div class="qt"><b>${a.text}</b><span class="sub">${stt === 'locked' ? 'In progress' : stt === 'ready' ? 'Complete!' : 'Claimed'}</span></div>`);
    const b = el('button', 'btn small ' + (stt === 'ready' ? 'gold' : 'dis'), stt === 'claimed' ? 'Done' : coinTxt(a.coins));
    b.onclick = () => { const n = claimAch(a.id); if (n) { SFX.coin(); toast(`+${fmt(n)} coins`, 'coin'); RENDER.quests(); } };
    d.appendChild(b); al.appendChild(d);
  }
  R.appendChild(al);
  cols.append(L, R);
  s.appendChild(cols);
};
function checkAchToasts() { for (const a of ACHS) if (!S.ach[a.id] && a.test()) { S.ach[a.id] = 'ready'; toast(`Achievement: ${a.text}`, 'quest'); } refreshBadges(); }
/* save transfer dialogs */
async function saveExportBox() {
  const code = await exportSave();
  const box = showModal({ title: 'Export save', html: `<p class="sub">Copy this code, open the game on the other page, and use Import save there. It holds all your cards, coins and progress.</p><textarea class="savecode" id="saveCode" readonly rows="5">${code}</textarea><p class="sub" id="saveMsg">${fmt(code.length)} characters</p>`,
    buttons: [{ t: 'Close' }, { t: 'Copy', cls: 'gold', keep: true, fn: async () => { const ta = $('#saveCode'), msg = $('#saveMsg'); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { try { ta.select(); ok = document.execCommand('copy'); } catch (e2) { ok = false; } } msg.textContent = ok ? 'Copied! Paste it into Import save on the other page.' : 'Select the code above and copy it.'; } }] });
  const ta = box.querySelector('#saveCode'); if (ta) ta.onclick = () => ta.select();
}
function saveImportBox() {
  showModal({ title: 'Import save', html: '<p class="sub">Paste a save code from Export save.</p><textarea class="savecode" id="saveIn" rows="5" placeholder="MA1…"></textarea><p class="sub" id="saveErr" style="color:#ff9a9a"></p>',
    buttons: [{ t: 'Cancel' }, { t: 'Import', cls: 'gold', keep: true, fn: async () => {
      const err = $('#saveErr');
      let d = null; try { d = await decodeSave($('#saveIn').value); } catch (e) { err.textContent = e.message; SFX.error(); return; }
      const n = d.cards.length;
      showModal({ title: 'Replace your progress?', html: `<p>This replaces your current progress with the imported save: level ${d.level}, ${fmt(d.coins)} coins and ${fmt(n)} cards. This page's current save is lost.</p>`,
        buttons: [{ t: 'Cancel' }, { t: 'Replace', cls: 'gold', fn: () => { importSave(d); location.reload(); } }] });
    } }] });
}
/* ---------- settings: volumes, motion, opening defaults and save transfer in one place ---------- */
function settingsPanel() {
  const v = k => Math.round(vol(k) * 100);
  const box = showModal({ title: 'Settings', html: `<div class="setg">
    ${[['master', 'Master volume'], ['sfx', 'Sound effects'], ['music', 'Music']].map(([k, t]) => `<label>${t}<input type="range" min="0" max="100" value="${v(k)}" data-vol="${k}"><b>${v(k)}%</b></label>`).join('')}
    <label class="tog"><input type="checkbox" id="setReduced" ${REDUCED ? 'checked' : ''}> Reduced motion</label>
    <label class="tog"><input type="checkbox" id="setFast" ${S.settings.fast ? 'checked' : ''}> Fast open by default</label>
    <label class="tog"><input type="checkbox" id="setAuto" ${S.settings.autoSell ? 'checked' : ''}> Auto-sell duplicates after each pack</label>
    <div class="bar" style="margin-top:6px"><button class="btn small teal" id="setExport">Export save</button><button class="btn small" id="setImport">Import save</button><button class="btn small" id="setBackup">Restore backup</button></div><p class="sub" style="margin:4px 0 0">Save size ${fmt(Math.round((SV.bytes || 0) / 1024))} KB · backups are kept on this device</p></div>`, buttons: [{ t: 'Done', cls: 'gold' }] });
  box.querySelectorAll('input[data-vol]').forEach(inp => { inp.oninput = () => { S.settings.vol = S.settings.vol || {}; S.settings.vol[inp.dataset.vol] = inp.value / 100; inp.nextElementSibling.textContent = inp.value + '%'; applyVolumes(); save(); }; });
  box.querySelector('#setReduced').onchange = e => { S.settings.reduced = e.target.checked; REDUCED = e.target.checked; document.body.classList.toggle('reduced', REDUCED); save(); };
  box.querySelector('#setFast').onchange = e => { S.settings.fast = e.target.checked; save(); };
  box.querySelector('#setAuto').onchange = e => { S.settings.autoSell = e.target.checked; save(); };
  box.querySelector('#setExport').onclick = () => saveExportBox();
  box.querySelector('#setImport').onclick = () => saveImportBox();
  box.querySelector('#setBackup').onclick = () => backupsPanel(false);
}
