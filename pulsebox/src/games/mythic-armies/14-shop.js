/* ---------- my shop: customers with requests, the display case and tip jar, the grading lab, upgrades ---------- */

RENDER.shop = () => {
  customerTick(); jarTick();
  const s = $('#s-shop');
  s.innerHTML = '';
  const bar = el('div', 'bar');
  bar.append(backBtn(), el('h2', 'title', `My Shop${repState().n ? ` <span class="repstars">${'★'.repeat(Math.min(10, repState().n))}</span>` : ''}`), el('span', 'sub', `Decor level ${upL('decor')} · shop level ${S.level} · customers pay ${Math.round((decorBonus() * levelBonus() - 1) * 100)}% extra`));
  { const rb = el('button', 'btn small ' + (canReopen() ? 'gold' : ''), canReopen() ? 'Grand Reopening!' : 'Reputation'); rb.onclick = () => { SFX.click(); reopenPanel(); }; bar.appendChild(rb); }
  s.appendChild(bar);
  const scroller = el('div', 'scroll shopscroll');
  scroller.appendChild(shopScene());
  scroller.appendChild(gradeBand());
  const g = el('div', 'shopg');
  const L = el('div', ''), R = el('div', '');
  L.appendChild(el('h3', 'sec', `Customers (${S.customers.length} / ${customerSlots()})`));
  const cl = el('div', 'q-list'); cl.id = 'custList';
  for (const cu of S.customers) cl.appendChild(customerRow(cu));
  if (!S.customers.length) cl.appendChild(el('div', 'lockbox', `No one in the shop right now. The next customer arrives in about ${Math.max(1, Math.round((S.nextCustomer - NOW()) / 1000))}s. Displayed cards and decor bring better customers.`));
  L.appendChild(cl);
  L.appendChild(el('h3', 'sec', 'Display case'));
  const rate = displayRate();
  const jar = el('div', 'bar');
  jar.innerHTML = `<span class="sub">Tips from visitors admiring your display: <b style="color:var(--gold)">${rate.toFixed(1)} coins/min</b></span><span class="grow"></span>`;
  const jb = el('button', 'btn small gold' + (S.jar.v >= 1 ? '' : ' dis'), `Tip jar ${coinTxt(Math.floor(S.jar.v))}`);
  jb.onclick = () => { const n = collectJar(); if (n) { SFX.coin(); toast(`+${fmt(n)} coins from the tip jar`, 'coin'); RENDER.shop(); } };
  jar.appendChild(jb);
  L.appendChild(jar);
  while (S.display.length < displaySlots()) S.display.push(null);
  const dc = el('div', 'dcase');
  S.display.slice(0, displaySlots()).forEach((uid, i) => {
    const inst = uid && instByUid(uid);
    if (inst) { const d = gcell(inst, { w: 84 }); d.onclick = () => openInspect(inst.uid); dc.appendChild(d); }
    else { const d = el('button', 'dslot', '+ Display<br>a card'); d.onclick = () => pickCards({ title: 'Put a card on display', sub: 'Valuable cards earn more tips and attract VIP customers.', filter: () => true, sort: (a, b) => cardValue(b) - cardValue(a), onPick: ([u]) => { setDisplay(i, u); SFX.soft(); RENDER.shop(); } }); dc.appendChild(d); }
  });
  L.appendChild(dc);
  R.appendChild(upPanel());
  g.append(L, R);
  scroller.appendChild(g);
  s.appendChild(scroller);
};
function customerRow(cu) {
  const w = cu.want, d = el('div', 'cust' + (cu.vip ? ' vip' : ''));
  d.dataset.cid = cu.id;
  const match = S.cards.filter(i => !locked(i.uid) && matches(w, i));
  const need = w.kind === 'bulk' ? w.n : 1;
  const est = match.length >= need ? offerFor(cu, match.slice().sort((a, b) => cardValue(a) - cardValue(b)).slice(0, need)) : 0;
  d.innerHTML = `<img src="${faceURL(cu.face, 52)}" alt=""><div class="bubble"><b>${esc(cu.name)}${cu.vip ? ' <span class="tag" style="color:#ffd070">VIP</span>' : ''}</b>Wants <b style="display:inline;color:#fff2c0">${esc(wantText(w))}</b> · pays <b style="display:inline;color:var(--good)">${w.mult.toFixed(1)}x</b> market + ${fmt(cu.tip)} tip${est ? ` <span class="sub">(about ${fmt(est + cu.tip)})</span>` : ''}<div class="timer"><i style="width:${Math.max(0, (cu.until - NOW()) / (cu.until - cu.arrived) * 100)}%"></i></div></div>`;
  const b = el('button', 'btn small ' + (match.length >= need ? 'gold' : 'dis'), match.length >= need ? 'Offer' : 'No match');
  b.onclick = () => pickCards({ title: `Offer to ${cu.name}`, sub: `They want ${wantText(w)}. They pay ${w.mult.toFixed(1)}x market value plus a ${fmt(cu.tip)} tip.`, n: need, confirm: 'Sell', filter: i => matches(w, i), sort: (a, b) => (ownedCount(b.id) > 1) - (ownedCount(a.id) > 1) || cardValue(a) - cardValue(b), extra: i => `<br><span style="color:var(--good)">pays ${fmt(Math.round(cardValue(i) * w.mult * decorBonus() * levelBonus()))}</span>`, onPick: uids => { const n = serveCustomer(cu.id, uids); if (n) { SFX.buy(); toast(`${cu.name} paid ${fmt(n)} coins!`, 'coin'); RENDER.shop(); checkAchToasts(); } } });
  d.appendChild(b);
  return d;
}
/* the grading lab: five slots side by side, each with its own timer; finished cards stay sealed until revealed */
function gradeBand() {
  const used = S.grading.length, free = gradeSlots() - used, ready = S.grading.filter(j => j.ready).length;
  const band = el('div', 'gband panel');
  band.appendChild(el('div', 'ghead', `<b>Grading lab</b><span class="sub">${used} / ${gradeSlots()} slots in use · ${gradeTime() / 1000}s per card · fee ${Math.round(GRADE_FEE * 100)}% of value</span>`));
  const row = el('div', 'gslots'); row.id = 'gradeSlots';
  { const n = gradeSlots(); row.style.gridTemplateColumns = `repeat(${n <= 5 ? n : GFX.w < 600 ? Math.ceil(n / 2) : n},minmax(0,1fr))`; }
  for (let i = 0; i < gradeSlots(); i++) row.appendChild(gradeSlot(S.grading[i]));
  band.appendChild(row);
  const acts = el('div', 'gacts');
  const gb = el('button', 'btn small teal' + (free ? '' : ' dis'), free > 1 ? `Grade cards (up to ${free})` : free ? 'Grade a card' : 'All slots busy');
  gb.onclick = () => { if (!free) { toast(`All ${gradeSlots()} grading slots are busy.`); return; } gradePicker(free, [], () => RENDER.shop()); };
  acts.appendChild(gb);
  if (ready) { const rb = el('button', 'btn small gold', ready > 1 ? `Reveal all (${ready})` : 'Reveal'); rb.onclick = () => slabReveal(S.grading.filter(j => j.ready).map(j => j.uid), true); acts.appendChild(rb); }
  band.appendChild(acts);
  return band;
}
function gradeSlot(j) {
  const inst = j && instByUid(j.uid);
  if (!inst) { const d = el('button', 'gslot empty', '<b>+</b><span>Empty</span>'); d.onclick = () => { const free = gradeSlots() - S.grading.length; if (free > 0) gradePicker(free, [], () => RENDER.shop()); }; return d; }
  const d = el('div', 'gslot' + (j.ready ? ' ready' : ''));
  d.dataset.uid = j.uid;
  const card = cardEl(Object.assign({}, inst, { grade: 0 }), { w: GFX.w < 440 ? 52 : 70, lite: true });
  d.appendChild(card);
  if (j.ready) { const b = el('button', 'btn small gold', 'Reveal'); b.onclick = () => slabReveal([j.uid], false); d.appendChild(b); card.onclick = b.onclick; }
  else { d.appendChild(el('div', 'gt', gradeLeft(j))); d.appendChild(el('div', 'pbar', `<i style="width:${gradePct(j)}%;background:linear-gradient(90deg,#7af0d8,#fff)"></i>`)); }
  return d;
}
function gradeLeft(j) { const s2 = Math.max(0, Math.ceil((j.end - NOW()) / 1000)); return s2 >= 60 ? `${Math.floor(s2 / 60)}m ${s2 % 60}s` : s2 + 's'; }
function gradePct(j) { return Math.min(100, (NOW() - j.start) / Math.max(1, j.end - j.start) * 100); }
/* choose up to the free slots at once; the total fee shows as cards are picked, before anything is paid */
function gradePicker(free, pre, after) {
  const feeOf = uids => uids.reduce((a, u) => { const i = instByUid(u); return a + (i ? gradeFee(i) : 0); }, 0);
  pickCards({ title: free > 1 ? `Choose up to ${free} cards to grade` : 'Choose a card to grade', sub: `Ungraded cards. Each fee is ${Math.round(GRADE_FEE * 100)}% of the card's value; grading takes ${gradeTime() / 1000}s and the card is locked until you reveal it.`, n: free, upTo: true, pre,
    confirm: 'Grade selected', filter: i => !i.grade, sort: (a, b) => (pre.includes(b.uid) - pre.includes(a.uid)) || cardValue(b) - cardValue(a), empty: 'Every card you own is already graded or busy.',
    extra: i => `<br><span style="color:#7af0d8">fee ${fmt(gradeFee(i))}</span>`,
    summary: uids => { const f = feeOf(uids); return { text: uids.length ? `${uids.length} selected · total fee <b style="color:${f > S.coins ? 'var(--bad,#ff8a8a)' : 'var(--gold)'}">${fmt(f)}</b> · you have ${fmt(S.coins)}` : `Tap up to ${free} card${free > 1 ? 's' : ''}.`, btn: uids.length ? `Grade ${uids.length} · ${fmt(f)} coins` : 'Grade selected' }; },
    onPick: uids => { const f = feeOf(uids); if (f > S.coins) { SFX.error(); toast(`Not enough coins: the fees come to ${fmt(f)}.`); return false; } const n = gradeMany(uids); if (n) { SFX.click(); toast(n > 1 ? `Sent ${n} cards for grading (${gradeTime() / 1000}s each)` : `Sent for grading (${gradeTime() / 1000}s)`); refreshBadges(); } if (after) after(); } });
}
/* the slab reveal: the card sits raw, the clear case drops over it and the grade stamps down. One at a time, or all together */
function slabReveal(uids, all) {
  uids = uids.filter(u => S.grading.some(j => j.uid === u && j.ready));
  if (!uids.length) return;
  let ov = $('#slabfx'); if (ov) ov.remove();
  ov = el('div', ''); ov.id = 'slabfx'; document.body.appendChild(ov);
  const close = () => { ov.remove(); refreshBadges(); checkAchToasts(); if (UI.screen === 'shop' || UI.screen === 'coll') rerender(); };
  const big = all && uids.length > 1 ? (GFX.w < 440 ? 96 : 140) : Math.min(240, Math.round(GFX.w * 0.58));
  const one = (u, holder, delay) => new Promise(res => {
    const inst = instByUid(u), j = S.grading.find(x => x.uid === u);
    const box = el('div', 'scase'); box.style.setProperty('--sw', big + 'px'); box.style.setProperty('--gc', j.grade >= 9 ? '#ffd36a' : j.grade >= 7 ? '#7af0d8' : '#c8d0e0');
    box.appendChild(cardEl(Object.assign({}, inst, { grade: 0 }), { w: big, lite: all && uids.length > 1 }));
    box.appendChild(el('div', 'gstamp', `${j.grade}<em>${gradeWord(j.grade)}</em>`));
    holder.appendChild(box);
    setTimeout(() => { box.classList.add('on'); SFX.soft(); }, delay + 380);
    setTimeout(() => {
      const r = revealGrade(u); if (!r) { res(); return; }
      box.replaceChild(cardEl(r.inst, { w: big, lite: all && uids.length > 1 }), box.firstChild);
      box.classList.add('stamp'); SFX.reveal(r.grade >= 9 ? 3 : r.grade >= 7 ? 2 : 1);
      if (r.grade >= 9) { SFX.coin(); }
      res(r);
    }, delay + 900);
  });
  const head = el('div', 'stitle', all && uids.length > 1 ? `Grading results (${uids.length})` : 'Grading result');
  const stage = el('div', 'sstage'), btns = el('div', 'btns');
  ov.append(head, stage, btns);
  if (all && uids.length > 1) {
    Promise.all(uids.map((u, i) => one(u, stage, i * 320))).then(rs => { const best = rs.filter(Boolean).sort((a, b) => b.grade - a.grade)[0]; if (best) head.textContent = `Best: ${CARD[best.inst.id].name}, grade ${best.grade}`; const b = el('button', 'btn gold', 'Done'); b.onclick = close; btns.appendChild(b); });
    return;
  }
  let k = 0;
  const step = () => {
    stage.innerHTML = ''; btns.innerHTML = '';
    one(uids[k], stage, 0).then(() => {
      k++;
      const left = uids.length - k;
      if (left > 0) { const nb = el('button', 'btn gold', `Next (${left} left)`); nb.onclick = step; const ab = el('button', 'btn', 'Reveal all'); ab.onclick = () => { stage.innerHTML = ''; btns.innerHTML = ''; ov.remove(); slabReveal(uids.slice(k), true); }; btns.append(ab, nb); }
      else { const b = el('button', 'btn gold', 'Done'); b.onclick = close; btns.appendChild(b); }
    });
  };
  step();
}
/* the heartbeat: timers, arrivals and live auction feeds, once a second */
function uiTick() {
  if (document.hidden) { worldTick(); return; }
  const r = worldTick();
  S.lastSeen = NOW();
  { const ub = $('#bdUp'); if (ub) ub.hidden = !affordableUpgrades(); }
  if (r.nc) { SFX.soft(); toast(r.nc > 1 ? `${r.nc} customers arrived at your shop` : `A customer arrived: ${S.customers[S.customers.length - 1].name}`); }
  for (const d of r.au) { SFX.buy(); toast(`Auction sold: ${CARD[d.inst.id].name} for ${fmt(d.net)} coins!`, 'coin'); }
  if (r.ck && r.ck.away) toast(`While you were away your clerk sold ${r.ck.sold} spare card${r.ck.sold > 1 ? 's' : ''} for ${fmt(r.ck.coins)} coins.`, 'coin');
  if (r.gr.length) { SFX.soft(); toast(r.gr.length > 1 ? `${r.gr.length} cards are back from grading. Reveal them in My Shop.` : `${CARD[r.gr[0].inst.id].name} is back from grading. Reveal it in My Shop.`, 'quest'); }
  if (r.nc || r.au.length || r.gr.length || r.ck) { refreshBadges(); checkAchToasts(); if ($('#inspect').hidden && (UI.screen === 'shop' || UI.screen === 'market')) rerender(); }
  if (UI.screen === 'market') for (const a of S.auctions) { const row = document.querySelector(`[data-aid="${a.id}"]`); if (row) updateAuctionRow(row, a); }
  if (UI.screen === 'shop') {
    for (const cu of S.customers) { const row = document.querySelector(`[data-cid="${cu.id}"] .timer i`); if (row) row.style.width = Math.max(0, (cu.until - NOW()) / (cu.until - cu.arrived) * 100) + '%'; }
    for (const j of S.grading) { const d = document.querySelector(`.gslot[data-uid="${j.uid}"]`); if (!d || j.ready) continue; const t = d.querySelector('.gt'), bi = d.querySelector('.pbar i'); if (t) t.textContent = gradeLeft(j); if (bi) bi.style.width = gradePct(j) + '%'; }
  }
  if (UI.screen === 'market' && SC.t - (uiTick.mt || 0) > 90) { uiTick.mt = SC.t; }
}
/* ---------- upgrades: tabs by group; each card shows its level, what it does now and next, the cost and the level needed ---------- */
const UPV = { tab: 'shop' };
function upPanel() {
  const box = el('div', 'uppanel'); box.id = 'upPanel';
  const head = el('div', 'uphead', `<h3 class="sec" style="margin:0">Upgrades</h3><span class="sub">${upTotal()} levels bought · ${affordableUpgrades()} ready to buy</span>`);
  box.appendChild(head);
  const tabs = el('div', 'seg uptabs');
  for (const [id, name] of UP_CATS) {
    const n = UPGRADES.filter(u => u.cat === id && upState(u) === 'can').length;
    const b = el('button', UPV.tab === id ? 'on' : '', `${name}${n ? ` <i class="udot">${n}</i>` : ''}`);
    b.onclick = () => { UPV.tab = id; SFX.soft(); box.replaceWith(upPanel()); };
    tabs.appendChild(b);
  }
  box.appendChild(tabs);
  const list = el('div', 'uplist');
  for (const u of UPGRADES.filter(u => u.cat === UPV.tab)) list.appendChild(upCard(u));
  box.appendChild(list);
  return box;
}
function upCard(u) {
  const l = upL(u.id), mx = upMax(u), st = upState(u), max = st === 'max';
  const d = el('div', 'upc ' + st);
  d.dataset.up = u.id;
  const pips = Array.from({ length: mx }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
  d.innerHTML = `<div class="uhead2"><i class="uic">${u.icon}</i><div class="ut"><b>${u.name}</b><div class="lvls">${pips}</div></div><span class="ulv">${l}/${mx}</span></div>
    <div class="ueff"><div><span class="k">Now</span>${esc(u.eff(l))}</div>${max ? '' : `<div class="nx"><span class="k">Next</span>${esc(u.eff(l + 1))}</div>`}</div>
    <div class="ubot"><span class="sub">${u.info}</span></div>`;
  const b = el('button', 'btn small ' + (st === 'can' ? 'gold' : 'dis'), max ? 'Max' : st === 'locked' ? `Shop level ${u.lvl[l]}` : coinTxt(u.cost[l]));
  b.onclick = () => {
    if (max) return;
    if (st === 'locked') { toast(`Reach shop level ${u.lvl[l]} to buy this.`); return; }
    if (!buyUpgrade(u.id)) { SFX.error(); toast(`You need ${fmt(u.cost[l] - S.coins)} more coins.`); return; }
    SFX.buy(); toast(`${u.name} upgraded to level ${l + 1}!`, 'coin');
    upBurst(d);
    setTimeout(() => { const p = $('#upPanel'); if (p) p.replaceWith(upPanel()); const sc = $('#shopScene'); if (sc) sc.replaceWith(shopScene()); const nc = document.querySelector(`.upc[data-up="${u.id}"]`); if (nc) nc.classList.add('bought'); refreshBadges(); checkAchToasts(); }, 450);
  };
  d.querySelector('.ubot').appendChild(b);
  return d;
}
function upBurst(card) {
  card.classList.add('buying');
  const r = card.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const c = el('i', 'upcoin');
    c.style.left = (r.left + r.width * (0.55 + Math.random() * 0.4)) + 'px'; c.style.top = (r.top + r.height * 0.7) + 'px';
    c.style.setProperty('--dx', ((Math.random() - 0.5) * 160).toFixed(0) + 'px'); c.style.setProperty('--dy', (-60 - Math.random() * 120).toFixed(0) + 'px');
    c.style.animationDelay = (i * 0.025).toFixed(3) + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 1100);
  }
}
/* ---------- the shop itself, drawn from its upgrades: the room grows, staff appear, the sign lights up ---------- */
function shopScene() {
  const wrap = el('div', 'shopscene'); wrap.id = 'shopScene';
  const H = 200, W = Math.max(640, Math.round(H * Math.max(1, (GFX.w - 40)) / 230)), cv = document.createElement('canvas'), k = Math.min(2, window.devicePixelRatio || 1);
  cv.width = W * k; cv.height = H * k;
  const x = cv.getContext('2d'); x.scale(k, k);
  const L = id => upL(id), dec = L('decor'), ex = L('expand'), R = rng(77);
  const wall = mix('#3a3040', '#2a5a5a', Math.min(1, dec / 8)), wall2 = mix('#4a3e52', '#d0a860', Math.min(1, dec / 10));
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dk(wall, 0.25)); g.addColorStop(1, wall); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (dec >= 2) { x.fillStyle = hexA(wall2, 0.12); for (let i = 0; i < W; i += 22) x.fillRect(i, 0, 8, 128); }
  if (dec >= 5) { x.fillStyle = hexA('#ffd36a', 0.5); x.fillRect(0, 34, W, 2); }
  /* floor and rug */
  g = x.createLinearGradient(0, 128, 0, H); g.addColorStop(0, '#5a3a24'); g.addColorStop(1, '#2a1a10'); x.fillStyle = g; x.fillRect(0, 128, W, H - 128);
  x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; for (let i = 0; i < W; i += 40) { x.beginPath(); x.moveTo(i, 128); x.lineTo(i - 30, H); x.stroke(); }
  x.translate(Math.round((W - 640) / 2), 0);
  if (dec >= 3) { x.fillStyle = hexA(dec >= 6 ? '#a02a3a' : '#5a3a7a', 0.85); x.beginPath(); x.ellipse(300, 176, 120, 16, 0, 0, 7); x.fill(); x.strokeStyle = hexA('#ffd36a', 0.6); x.lineWidth = 2; x.stroke(); }
  /* the expansion: an extra wall, a second room through an arch, a gallery upstairs, lights on the roof */
  if (ex >= 1) { x.fillStyle = dk(wall, 0.12); x.fillRect(560, 20, 80, 108); x.fillStyle = '#6a4a2a'; for (let i = 0; i < 3; i++) x.fillRect(566, 46 + i * 26, 68, 4); for (let i = 0; i < 9; i++) { x.fillStyle = hsl(R() * 360, 60, 60); x.fillRect(568 + (i % 3) * 22, 30 + Math.floor(i / 3) * 26, 14, 16); } }
  if (ex >= 2) { x.fillStyle = '#120c18'; x.beginPath(); x.moveTo(470, 128); x.lineTo(470, 64); x.quadraticCurveTo(505, 30, 540, 64); x.lineTo(540, 128); x.fill(); x.fillStyle = hexA('#ffd890', 0.25); x.fillRect(478, 70, 54, 58); x.strokeStyle = '#8a6a3a'; x.lineWidth = 3; x.stroke(); }
  if (ex >= 3) { const o = -Math.round((W - 640) / 2); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(o, 0, W, 22); x.strokeStyle = '#c8a060'; x.lineWidth = 2; x.beginPath(); x.moveTo(o, 22); x.lineTo(o + W, 22); x.stroke(); for (let i = o + 8; i < o + W; i += 14) { x.beginPath(); x.moveTo(i, 22); x.lineTo(i, 10); x.stroke(); } x.beginPath(); x.moveTo(o, 10); x.lineTo(o + W, 10); x.stroke(); }
  if (ex >= 4) for (let i = 0; i < 26; i++) { const px = 10 + i * 24, py = 4 + Math.sin(i * 0.9) * 2; x.fillStyle = ['#ffd36a', '#ff8ad8', '#7af0d8'][i % 3]; x.beginPath(); x.arc(px, py, 2.4, 0, 7); x.fill(); }
  /* the window, the street, the billboard and the neon sign */
  x.fillStyle = '#1a2a4a'; x.fillRect(16, 44, 96, 74); g = x.createLinearGradient(0, 44, 0, 118); g.addColorStop(0, '#3a5a8a'); g.addColorStop(1, '#a0c0e0'); x.fillStyle = g; x.fillRect(20, 48, 88, 66);
  if (L('billboard')) { x.fillStyle = '#2a2a30'; x.fillRect(30, 58, 60, 30); x.fillStyle = ['#ff6fd8', '#ffd36a', '#7af0d8'][L('billboard') % 3]; x.fillRect(33, 61, 54, 24); x.fillStyle = '#fff'; x.font = '900 9px sans-serif'; x.fillText('DRAGONS!', 36, 77); x.fillStyle = '#2a2a30'; x.fillRect(58, 88, 4, 26); }
  x.strokeStyle = '#6a4a2a'; x.lineWidth = 4; x.strokeRect(18, 46, 92, 70); x.beginPath(); x.moveTo(64, 46); x.lineTo(64, 116); x.stroke();
  if (L('sign')) { const sl = L('sign'); x.save(); x.font = '900 18px sans-serif'; x.shadowColor = '#ff6fd8'; x.shadowBlur = 6 + sl * 3; x.fillStyle = mix('#ff9ae8', '#ffffff', sl / 8); x.fillText('CARDS', 30, 36); x.shadowColor = '#7af0d8'; if (sl >= 3) { x.font = '900 9px sans-serif'; x.fillStyle = '#c8fff4'; x.fillText('OPEN', 92, 36); } x.restore(); }
  /* display cases along the back wall, more of them as the case and the room grow */
  const nCase = Math.min(9, displaySlots());
  for (let i = 0; i < nCase; i++) {
    const cx = 128 + i * 38, cy = 70;
    x.fillStyle = '#3a2a1a'; x.fillRect(cx, cy + 40, 32, 18);
    x.fillStyle = hexA('#c8e8ff', 0.18); x.fillRect(cx, cy, 32, 40); x.strokeStyle = hexA('#e8f4ff', 0.6); x.lineWidth = 1; x.strokeRect(cx, cy, 32, 40);
    x.fillStyle = hsl((i * 47) % 360, 55, 55); x.fillRect(cx + 9, cy + 8, 14, 20);
    if (L('sleeves')) { x.fillStyle = hexA('#ffffff', 0.35); x.fillRect(cx + 8, cy + 7, 3, 22); }
  }
  if (displaySlots() > 9) { x.fillStyle = '#ffd36a'; x.font = '800 10px sans-serif'; x.fillText('+' + (displaySlots() - 9), 128 + 9 * 38, 96); }
  /* trophies on a shelf above the cases */
  if (L('trophy')) { x.fillStyle = '#6a4a2a'; x.fillRect(130, 54, 200, 4); const n = Math.min(12, 2 + Object.values(S.ach).filter(v => v === 'claimed').length / 3 + L('trophy') * 2); for (let i = 0; i < n; i++) { const tx = 136 + i * 16; x.fillStyle = i % 4 === 0 ? '#e8e8f0' : '#ffd36a'; x.fillRect(tx + 2, 46, 6, 8); x.beginPath(); x.arc(tx + 5, 44, 5, 0, Math.PI); x.fill(); } }
  /* vault door, club pennant, spotlight beam, charm over the counter, distributor crates */
  if (L('vault')) { x.fillStyle = '#5a5a66'; x.beginPath(); x.arc(440, 96, 22, 0, 7); x.fill(); x.strokeStyle = '#9a9aa8'; x.lineWidth = 3; x.stroke(); x.strokeStyle = '#2a2a30'; x.lineWidth = 2; for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(440, 96); x.lineTo(440 + Math.cos(a) * 14, 96 + Math.sin(a) * 14); x.stroke(); } }
  if (L('club')) { x.fillStyle = '#7a2a8a'; x.beginPath(); x.moveTo(420, 40); x.lineTo(460, 40); x.lineTo(440, 62); x.fill(); x.fillStyle = '#ffd36a'; x.font = '900 8px sans-serif'; x.fillText('CLUB', 429, 49); }
  if (L('spotlight')) { g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, hexA('#fff4c8', 0.35)); g.addColorStop(1, hexA('#fff4c8', 0)); x.fillStyle = g; x.beginPath(); x.moveTo(290, 0); x.lineTo(310, 0); x.lineTo(360, 128); x.lineTo(240, 128); x.fill(); }
  if (L('distributor')) { for (let i = 0; i < Math.min(5, 1 + L('distributor')); i++) { x.fillStyle = i % 2 ? '#8a6a3a' : '#a07a44'; x.fillRect(540 - (i % 3) * 18, 150 - Math.floor(i / 3) * 16, 16, 16); x.strokeStyle = '#4a3a20'; x.strokeRect(540 - (i % 3) * 18, 150 - Math.floor(i / 3) * 16, 16, 16); } }
  /* the counter and the owner */
  x.fillStyle = '#6a4224'; x.fillRect(250, 132, 120, 40); x.fillStyle = '#8a5a30'; x.fillRect(246, 128, 128, 7);
  person(x, 300, 128, '#4a6ab0', '#f0c8a0', 'owner');
  x.fillStyle = '#2a2a30'; x.fillRect(336, 116, 20, 12); x.fillStyle = '#7af0d8'; x.fillRect(339, 118, 14, 4);
  if (L('charm')) { x.strokeStyle = '#c8c8c8'; x.lineWidth = 1; x.beginPath(); x.moveTo(310, 0); x.lineTo(310, 96); x.stroke(); x.fillStyle = '#3ac85a'; for (let a = 0; a < 4; a++) { x.beginPath(); x.arc(310 + Math.cos(a * Math.PI / 2) * 4, 100 + Math.sin(a * Math.PI / 2) * 4, 4, 0, 7); x.fill(); } }
  /* staff */
  if (L('clerk')) person(x, 228, 168, '#2a8a4a', '#d8a880', 'apron');
  if (L('appraiser')) { x.fillStyle = '#5a3a20'; x.fillRect(384, 150, 44, 20); person(x, 420, 168, '#3a3a4a', '#e8c0a0', 'monocle'); }
  if (L('podium') || L('auctioneer')) { x.fillStyle = '#7a2a2a'; x.beginPath(); x.moveTo(176, 174); x.lineTo(184, 140); x.lineTo(208, 140); x.lineTo(216, 174); x.fill(); x.fillStyle = '#ffd36a'; x.fillRect(184, 138, 24, 4); if (L('auctioneer')) person(x, 196, 140, '#1a1a24', '#f0c8a0', 'gavel'); }
  if (L('lab')) { x.fillStyle = '#c8d8e0'; x.fillRect(470, 146, 50, 6); x.fillStyle = '#7a8a90'; x.fillRect(474, 152, 4, 20); x.fillRect(512, 152, 4, 20); x.fillStyle = '#7af0d8'; x.fillRect(486, 138, 8, 8); if (L('grader')) person(x, 500, 146, '#f0f0f4', '#d8a880', 'coat'); }
  if (L('vending')) { x.fillStyle = '#c8303a'; x.fillRect(118, 112, 34, 62); x.fillStyle = '#ffe0a0'; x.fillRect(122, 118, 20, 34); for (let i = 0; i < 6; i++) { x.fillStyle = hsl(i * 60, 70, 55); x.fillRect(124 + (i % 2) * 9, 120 + Math.floor(i / 2) * 11, 7, 9); } x.fillStyle = '#2a2a30'; x.fillRect(122, 158, 26, 8); }
  if (L('lounge')) { x.fillStyle = '#6a3a5a'; x.fillRect(560, 150, 70, 22); x.fillRect(560, 138, 70, 14); x.fillStyle = '#7a4a6a'; x.fillRect(556, 146, 10, 26); x.fillRect(624, 146, 10, 26); x.fillStyle = '#3a3a40'; x.fillRect(600, 122, 18, 16); x.fillStyle = '#e8e8f0'; x.fillRect(604, 132, 6, 6); }
  /* waiting customers */
  for (let i = 0; i < Math.min(S.customers.length, 6); i++) person(x, 60 + i * 30, 176, hsl((i * 83 + 20) % 360, 45, 45), ['#f0c8a0', '#c89070', '#8a5a40'][i % 3], S.customers[i].vip ? 'vip' : '');
  cv.style.width = '100%'; cv.style.height = 'auto';
  wrap.appendChild(cv);
  const lbl = ['', 'New wall', 'Second room', 'Upstairs gallery', 'Rooftop terrace'][ex];
  wrap.appendChild(el('div', 'scap', `${lbl ? lbl + ' · ' : ''}${upTotal()} upgrade levels`));
  return wrap;
}
function person(x, px, py, body, skin, kind) {
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(px, py + 2, 10, 3, 0, 0, 7); x.fill();
  x.fillStyle = body; x.beginPath(); x.moveTo(px - 9, py); x.quadraticCurveTo(px - 10, py - 22, px, py - 24); x.quadraticCurveTo(px + 10, py - 22, px + 9, py); x.fill();
  if (kind === 'apron') { x.fillStyle = '#e8f0e0'; x.fillRect(px - 5, py - 18, 10, 16); }
  if (kind === 'coat') { x.strokeStyle = '#a0a8b0'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py - 22); x.lineTo(px, py); x.stroke(); }
  if (kind === 'vip') { x.fillStyle = '#ffd36a'; x.fillRect(px - 2, py - 20, 4, 4); }
  x.fillStyle = skin; x.beginPath(); x.arc(px, py - 30, 7, 0, 7); x.fill();
  x.fillStyle = '#2a1a10'; x.beginPath(); x.arc(px, py - 33, 7, Math.PI, 0); x.fill();
  if (kind === 'monocle') { x.strokeStyle = '#ffd36a'; x.lineWidth = 1.2; x.beginPath(); x.arc(px + 3, py - 30, 2.6, 0, 7); x.stroke(); }
  if (kind === 'gavel') { x.strokeStyle = '#8a5a30'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 8, py - 18); x.lineTo(px + 16, py - 26); x.stroke(); x.fillStyle = '#6a4224'; x.fillRect(px + 12, py - 32, 9, 6); }
  if (kind === 'vip') { x.fillStyle = '#ffd36a'; x.beginPath(); x.moveTo(px - 6, py - 37); x.lineTo(px - 3, py - 42); x.lineTo(px, py - 38); x.lineTo(px + 3, py - 42); x.lineTo(px + 6, py - 37); x.fill(); }
}
/* ---------- welcome back: what happened while the player was away ---------- */
function welcomeBack() {
  const now = NOW(), away = S.lastSeen ? now - S.lastSeen : 0;
  if (away < 120000) { S.lastSeen = now; return; }
  const c0 = S.coins, j0 = S.jar.v, cust0 = S.customers.length;
  const r = worldTick();
  S.lastSeen = now; save();
  const tips = Math.floor(S.jar.v - j0), vend = Math.min(tips, Math.floor(vendingAt(upL('vault') >= 0 ? upL('vending') : 0, S.level) * JAR.away * Math.min(away, jarHours() * 3600000) / 60000));
  const auc = r.au.reduce((a, d) => a + d.net, 0), ck = r.ck ? r.ck : null, gr = S.grading.filter(j => j.ready).length;
  const h = Math.floor(away / 3600000), m = Math.floor(away % 3600000 / 60000);
  const rows = [];
  rows.push(['Tip jar', S.jar.v >= 1 ? `+${fmt(Math.floor(S.jar.v))} coins waiting` : 'nothing on display yet']);
  if (vend > 0) rows.push(['Vending machine', `+${fmt(vend)} of that`]);
  if (ck) rows.push(['Clerk', `sold ${ck.sold} spare card${ck.sold > 1 ? 's' : ''} for ${fmt(ck.coins)}`]);
  if (r.au.length) rows.push(['Auctions', `${r.au.length} finished · +${fmt(auc)} paid`]);
  if (gr) rows.push(['Grading', `${gr} card${gr > 1 ? 's' : ''} ready to reveal`]);
  if (S.customers.length) rows.push(['Customers', `${S.customers.length} waiting in your shop`]);
  WB.last = { away, tips: Math.floor(S.jar.v), auc, clerk: ck ? ck.coins : 0, grading: gr };
  const box = showModal({ title: 'Welcome back!', html: `<p class="sub">You were away ${h ? h + ' h ' : ''}${m} m. Here is what happened:</p><dl class="kv wb">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p class="sub" style="margin-top:6px">Tips while away: 20% rate. Keep playing for full tips!</p>`,
    buttons: [{ t: 'Later' }, { t: S.jar.v >= 1 ? `Collect ${fmt(Math.floor(S.jar.v))}` : 'OK', cls: 'gold', fn: () => { const n = collectJar(); if (n) { SFX.coin(); bodyCoins(24); bodyPop(`+${fmt(n)} coins`); toast(`+${fmt(n)} coins from the tip jar`, 'coin'); } refreshCurrency(); if (UI.screen === 'hub') rerender(); } }] });
  if (box) box.classList.add('wbox');
  refreshCurrency(); refreshBadges();
}
const WB = { last: null };
/* the hub's tip jar: how full it is, the rates, and how long until it is full */
function jarWidget() {
  jarTick();
  const rate = displayRate(), cap = jarCap(), v = S.jar.v, d = el('div', 'jarw panel');
  if (rate <= 0) { d.innerHTML = '<div class="jbar"><i style="height:0"></i></div><span class="sub">Put cards in your Display Case to earn tips, even while you are away.</span>'; d.onclick = () => go('shop'); return d; }
  const full = Math.min(1, v / cap), mins = v >= cap ? 0 : Math.ceil((cap - v) / rate);
  d.innerHTML = `<div class="jbar"><i style="height:${(full * 100).toFixed(0)}%"></i></div><div class="jt"><b>Tip jar ${fmt(Math.floor(v))}</b><span class="sub">${rate.toFixed(1)}/min now · ${(rate * JAR.away).toFixed(1)}/min while away · ${mins ? `full in ${mins >= 60 ? Math.floor(mins / 60) + ' h ' + (mins % 60) + ' m' : mins + ' m'} of play` : 'full'}</span></div>`;
  const b = el('button', 'btn small gold' + (v >= 1 ? '' : ' dis'), 'Collect');
  b.onclick = e => { e.stopPropagation(); const n = collectJar(); if (n) { SFX.coin(); bodyCoins(16); toast(`+${fmt(n)} coins from the tip jar`, 'coin'); rerender(); } };
  d.appendChild(b);
  return d;
}
