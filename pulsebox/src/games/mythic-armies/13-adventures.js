/* ---------- Adventures: one screen for Expeditions, Collector Shows, the Bounty Board, the Dragon Pass and collector
   trades, with a badge on each tab when something is waiting ---------- */
const ADV = { tab: 'exp' };
const ADV_TABS = [['exp', 'Expeditions'], ['show', 'Collector Show'], ['bounty', 'Bounties'], ['pass', 'Dragon Pass'], ['trade', 'Trades']];
function advBadges() { return { exp: expState().list.filter(expDone).length, show: showState().last && !showState().last.seen ? 1 : 0, bounty: ensureBounties().filter(b => bountyCandidates(b).length >= b.n).length, pass: passClaimable(), trade: tradesReady() }; }
function advCount() { const b = advBadges(); return b.exp + b.show + b.bounty + b.pass + b.trade; }
function regionArt(ri, w, h) {
  const key = 'rg' + ri + 'x' + w;
  if (ICONS[key]) return ICONS[key];
  const rg = regionOf(ri), cat = CAT[rg.ids[0]], cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'); x.scale(w / 100, h / 60); x.translate(0, -40);
  try { (WORLDS[cat.bg] || WORLDS.volcano)(x, rng(ri * 37 + 1), { perch: false, ground: 123 }); } catch (e) { x.fillStyle = cat.col; x.fillRect(0, 0, 100, 140); }
  return (ICONS[key] = cv.toDataURL('image/jpeg', 0.8));
}
function fmtLeft(ms) { ms = Math.max(0, ms); const h = Math.floor(ms / 36e5), m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1000) % 60; return h ? `${h}h ${m}m` : m ? `${m}m ${s}s` : `${s}s`; }
RENDER.adv = () => {
  const s = $('#s-adv'); s.innerHTML = '';
  const bar = el('div', 'bar'); bar.append(backBtn(), el('h2', 'title', 'Adventures'), el('div', 'grow'));
  s.appendChild(bar);
  const bd = advBadges(), tabs = el('div', 'seg advtabs');
  for (const [k, t] of ADV_TABS) { const b = el('button', 'pill' + (ADV.tab === k ? ' on' : ''), t + (bd[k] ? ` <em class="badge">${bd[k]}</em>` : '')); b.onclick = () => { ADV.tab = k; SFX.soft(); RENDER.adv(); }; tabs.appendChild(b); }
  s.appendChild(tabs);
  const body = el('div', 'advbody scroll'); s.appendChild(body);
  ({ exp: advExp, show: advShow, bounty: advBounty, pass: advPass, trade: advTrade })[ADV.tab](body);
};
function advTrade(body) { body.appendChild(el('div', 'panel pad', '<b>Collector trades</b><p class="sub">Travelling collectors swap one of their cards for one of yours. Two offers at a time, new ones every three hours.</p>')); const b = el('button', 'btn gold', 'See the offers'); b.onclick = () => { SFX.click(); tradePanel(); }; body.lastChild.appendChild(b); }
/* expeditions: the running trips with timers and a Collect button, then the seven regions to send a new team to */
function advExp(body) {
  const st = expState(), slots = expSlots();
  body.appendChild(el('div', 'sub', `Send three dragons on a trip. Rarer dragons, more stars and dragons from the region's own clans make a stronger team. Slots: ${st.list.length} / ${slots}${slots < EXP.max ? ' · the Expedition Camp upgrade adds more' : ''}.`));
  const run = el('div', 'explist');
  for (const e of st.list) {
    const rg = regionOf(e.ri), done = expDone(e), d = el('div', 'expcard panel' + (done ? ' done' : ''));
    d.innerHTML = `<img class="exart" src="${regionArt(e.ri, 160, 96)}" alt=""><div class="grow"><b>${esc(rg.name)}</b><span class="sub">${EXP.trips[e.t].name} · power ${e.power}</span><div class="pb"><i style="width:${Math.min(100, (NOW() - e.start) / (e.end - e.start) * 100)}%"></i></div><span class="sub exleft">${done ? 'Back home!' : fmtLeft(e.end - NOW()) + ' left'}</span></div><div class="exteam"></div>`;
    const tm = d.querySelector('.exteam'); for (const u of e.uids) { const i = instByUid(u); if (i) tm.appendChild(cardEl(i, { w: 40, lite: true })); }
    if (done) { const b = el('button', 'btn gold', 'Collect'); b.onclick = () => { const r = claimExp(e.id); if (!r) return; SFX.win(); expResult(r); }; d.appendChild(b); }
    run.appendChild(d);
  }
  body.appendChild(run);
  if (st.list.length >= slots) { body.appendChild(el('div', 'sub', 'Every slot is busy. Teams come home on their own, even while you are away.')); return; }
  const grid = el('div', 'rgrid');
  REGIONS.forEach((rg, ri) => {
    const d = el('button', 'rcard panel', `<img src="${regionArt(ri, 200, 120)}" alt=""><b>${esc(rg.name)}</b><span class="sub">${rg.ids.slice(0, 4).map(id => CAT[id] ? CAT[id].name : '').join(', ')}${rg.ids.length > 4 ? '…' : ''} home ground</span>`);
    d.onclick = () => { SFX.click(); expPlan(ri); };
    grid.appendChild(d);
  });
  body.appendChild(grid);
}
function expPlan(ri) {
  const rg = regionOf(ri);
  pickCards({ title: `Team for ${rg.name}`, sub: `Choose 3 dragons. ${rg.name} clans get a 30% bonus here.`, n: 3, filter: i => !expBusy(i.uid), sort: (a, b) => expPower([b.uid], ri) - expPower([a.uid], ri), extra: i => ` <span class="tag">⚡${expPower([i.uid], ri)}</span>`, confirm: 'Choose a trip',
    summary: u => ({ text: u.length ? `Team power ${expPower(u, ri)}` : 'Pick three dragons' }),
    onPick: uids => { const pw = expPower(uids, ri); setTimeout(() => showModal({ title: `${rg.name}: how long?`, html: `<p class="sub">Team power ${pw}. Longer trips pay more and are likelier to bring back packs, cosmetics and a bonus card.</p><div class="trips">${EXP.trips.map((t, k) => { const r = expReward(pw, k, () => 0.99); return `<button class="btn trip" data-k="${k}"><b>${t.name}</b><span>${fmtLeft(expMinutes(k) * 60000)} · about ${fmt(r.coins)} coins</span></button>`; }).join('')}</div>`, buttons: [{ t: 'Cancel' }] }), 0);
      setTimeout(() => document.querySelectorAll('#modal .trip').forEach(b => { b.onclick = () => { const e = startExp(ri, +b.dataset.k, uids); closeModal(); if (e) { SFX.buy(); toast(`The team set off for ${rg.name}`, 'quest'); } RENDER.adv(); }; }), 30); } });
}
function expResult(r) {
  const parts = [`<b>${fmt(r.coins)}</b> coins`, `<b>${r.xp}</b> XP`];
  if (r.pack) parts.push(`a <b>${PROD[r.pack].name}</b>`);
  if (r.cos) parts.push(`the <b>${COS[r.cos].name}</b>`);
  const box = showModal({ title: `Back from ${r.region}!`, html: `<p>The team brought home ${parts.join(', ')}${r.card ? ' and found a card:' : '.'}</p>${r.card ? '<div class="tdone"></div>' : ''}`, buttons: [{ t: 'Great', cls: 'gold', fn: () => RENDER.adv() }] });
  if (r.card) box.querySelector('.tdone').appendChild(cardEl(r.card.rv.inst, { w: 140 }));
  refreshBadges();
}
/* the weekly Collector Show: your league, your entry, this week's rivals, and last week's ceremony when it is new */
function advShow(body) {
  const st = showState(), L = st.league, lg = SHOW.leagues[L];
  if (st.last && !st.last.seen) { showCeremony(st.last); st.last.seen = true; saveNow(); }
  const ends = (() => { const d = new Date(NOW()); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + 7); return d - NOW(); })();
  body.appendChild(el('div', 'panel pad showhead', `<span class="lgbadge" style="--lc:${SHOW.cols[L]}">${lg}</span><div class="grow"><b>${lg} League</b><span class="sub">Judging in ${fmtLeft(ends)} · top 2 move up, bottom 2 move down · trophies: 🥇${st.trophies.gold} 🥈${st.trophies.silver} 🥉${st.trophies.bronze}</span></div>`));
  const ent = el('div', 'panel pad');
  if (st.entry) { ent.innerHTML = `<b>Your entry · score ${fmt(st.entry.score)}</b><div class="showcards"></div>`; const sc = ent.querySelector('.showcards'); for (const c of st.entry.cards) sc.appendChild(cardEl({ id: c.id, foil: c.foil, grade: c.grade, stars: c.stars }, { w: 86, lite: true })); }
  else ent.innerHTML = '<b>No entry yet</b><p class="sub">Enter your three best cards. Rarity, stars, grade and foil all score, and three from one clan score 25% more.</p>';
  const eb = el('button', 'btn gold', st.entry ? 'Change entry' : 'Enter 3 cards');
  eb.onclick = () => pickCards({ title: 'Your show entry', sub: 'Choose 3 cards. Three from one clan score 25% more, two score 10% more.', n: 3, filter: () => true, sort: (a, b) => cardShowScore(b) - cardShowScore(a), extra: i => ` <span class="tag">${fmt(Math.round(cardShowScore(i)))}</span>`, confirm: 'Enter',
    summary: u => ({ text: u.length ? `Score ${fmt(entryScore(u.map(instByUid).filter(Boolean).map(i => ({ id: i.id, stars: i.stars || 1, grade: i.grade, foil: i.foil }))))}` : 'Pick three cards' }),
    onPick: uids => { if (enterShow(uids)) { SFX.buy(); toast('Entered in the Collector Show', 'quest'); } RENDER.adv(); } });
  ent.appendChild(eb); body.appendChild(ent);
  const field = showField(L, st.week).concat(st.entry ? [{ name: 'You', you: true, score: st.entry.score }] : []).sort((a, b) => b.score - a.score);
  const tb = el('div', 'panel pad showfield', '<b>This week\'s rivals</b>');
  field.forEach((f, i) => tb.insertAdjacentHTML('beforeend', `<div class="srow${f.you ? ' you' : ''}${i < 2 ? ' up' : i >= field.length - 2 ? ' down' : ''}"><em>${i + 1}</em>${f.you ? '<b>You</b>' : `<img src="${faceURL(f.face, 24)}" alt="">${esc(f.name)}`}<span>${fmt(f.score)}</span></div>`));
  body.appendChild(tb);
}
function showCeremony(last) {
  if (last.missed) { showModal({ title: 'You missed the show', html: `<p>No entry last week, so you drop to the ${SHOW.leagues[last.nl]} League. Enter this week to climb back.</p>` }); return; }
  const top = last.field.slice(0, 3), names = ['gold', 'silver', 'bronze'];
  const box = showModal({ title: `${SHOW.leagues[last.league]} League results`, html: `<div class="rw-podium showpod">${[1, 0, 2].map(k => top[k] ? `<div class="pod ${names[k]}" style="order:${[1, 0, 2].indexOf(k)}"><div class="pface">${top[k].you ? '<b>YOU</b>' : `<img src="${faceURL(top[k].face, 40)}" alt="">`}</div><span class="sub">${esc(top[k].you ? 'You' : top[k].name)}</span><div class="step"><b>${k + 1}</b></div></div>` : '').join('')}</div><p style="text-align:center">You placed <b>${last.place}${['st', 'nd', 'rd'][last.place - 1] || 'th'}</b> and won <b>${fmt(last.pay)}</b> coins${last.cos ? ` and the <b>${COS[last.cos].name}</b>` : ''}. ${last.move > 0 ? `Promoted to the <b>${SHOW.leagues[last.nl]}</b> League!` : last.move < 0 ? `Down to the ${SHOW.leagues[last.nl]} League.` : `You stay in the ${SHOW.leagues[last.nl]} League.`}</p>`, buttons: [{ t: 'Great', cls: 'gold' }] });
  if (last.place && last.place <= 3) { SFX.fanfare(last.place === 1 ? 3 : 2); } else SFX.chime(2);
}
/* the bounty board */
function advBounty(body) {
  if (S.level < BOUNTY.lvl && !bountyState().seq) { body.appendChild(el('div', 'panel pad', `<b>The Bounty Board opens at shop level ${BOUNTY.lvl}</b><p class="sub">Collectors will post requests for particular cards, with big rewards for bringing them in time.</p>`)); return; }
  body.appendChild(el('div', 'sub', 'Three collectors want something special. Bring the cards before the time runs out. A new request arrives three hours after one is filled.'));
  for (const b of ensureBounties()) {
    const have = bountyCandidates(b).length, d = el('div', 'bcard panel');
    d.innerHTML = `<img src="${faceURL(b.face, 44)}" alt=""><div class="grow"><b>${esc(b.who)}</b><span>wants <b style="color:${rarityColor(b.r)}">${esc(bountyText(b))}</b></span><span class="sub">${fmtLeft(b.until - NOW())} left · pays ${fmt(b.coins)} coins + a ${PROD[b.pack].name}</span><div class="pb"><i style="width:${Math.min(100, have / b.n * 100)}%"></i></div><span class="sub">You have ${Math.min(have, b.n)} of ${b.n}</span></div>`;
    const go2 = el('button', 'btn ' + (have >= b.n ? 'gold' : 'dis'), have >= b.n ? 'Hand over' : 'Not yet');
    go2.onclick = () => { if (have < b.n) { toast(`You need ${b.n} ${bountyText(b)}.`); return; } pickCards({ title: `For ${b.who}`, sub: `Choose ${b.n} card${b.n > 1 ? 's' : ''} to hand over.`, n: b.n, filter: i => bountyMatches(b, i), pre: bountyCandidates(b).slice(0, b.n).map(i => i.uid), confirm: 'Hand over', onPick: uids => { const r = fulfilBounty(b.id, uids); if (r) { SFX.win(); bodyCoins(16); toast(`Bounty paid: ${fmt(r.coins)} coins + ${PROD[r.pack].name}`, 'coin'); } RENDER.adv(); } }); };
    d.appendChild(go2); body.appendChild(d);
  }
  if (bountyNext() > 0) body.appendChild(el('div', 'panel pad sub', `A new request arrives in ${fmtLeft(bountyNext())}.`));
}
/* the Dragon Pass: progress, the tier track with every reward, and a Claim all */
function advPass(body) {
  const st = passState(), pg = passProgress(), ends = passEnds();
  if (st.last && !st.last.seen) { showModal({ title: `Season ${st.last.season + 1} is over`, html: `<p>You reached tier <b>${st.last.tier}</b> of ${PASS.tiers} with ${fmt(st.last.xp)} pass XP${st.badges['s' + st.last.season] ? ' and earned the season badge' : ''}. A new season starts now, with new rewards.</p>` }); st.last.seen = true; saveNow(); }
  body.appendChild(el('div', 'panel pad passhead', `<div class="grow"><b>Season ${st.season + 1} · Tier ${pg.tier} / ${PASS.tiers}</b><div class="pb"><i style="width:${pg.need ? pg.into / pg.need * 100 : 100}%"></i></div><span class="sub">${pg.need ? `${fmt(pg.into)} / ${fmt(pg.need)} XP to the next tier` : 'Every tier reached!'} · ends in ${fmtLeft(ends)} · every action earns pass XP</span></div>`));
  const n = passClaimable();
  if (n) { const b = el('button', 'btn gold', `Claim ${n} reward${n > 1 ? 's' : ''}`); b.onclick = () => { for (let k = 1; k <= pg.tier; k++) claimPass(k); SFX.win(); RENDER.adv(); }; body.lastChild.appendChild(b); }
  const track = el('div', 'passtrack');
  for (let k = 1; k <= PASS.tiers; k++) { const rw = passReward(k), got = st.claimed[k], ok = k <= pg.tier; track.insertAdjacentHTML('beforeend', `<div class="ptier${got ? ' got' : ok ? ' ready' : ''}${k % 10 === 0 || k === 50 ? ' big' : ''}"><em>${k}</em><span>${esc(rw.text)}</span></div>`); }
  body.appendChild(track);
  requestAnimationFrame(() => { const cur = track.children[Math.max(0, pg.tier - 2)]; if (cur) track.scrollLeft = cur.offsetLeft - 20; });
}
