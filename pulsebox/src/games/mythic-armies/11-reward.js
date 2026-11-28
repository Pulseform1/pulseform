/* ---------- the rewarding side of opening: a live value counter, collection and XP bars that jump as cards land,
   NEW stamps, the corner peel, lucky bonuses, the end-of-pack grade and podium, coin showers, and the box finale.
   Nothing here shows anything about a card before its face is visible. ---------- */
let LVQ = null;
const RW = {};
function isFast() { return !!(S.settings && S.settings.fast); }
function packPaid(item) { if (!item) return 0; if (item.paid != null) return item.paid; return item.src === 'shop' ? (prodOf(item.prod) || {}).price || 0 : 0; }
function gradeOf(v, paid) { if (!paid) return v >= 2000 ? 'S' : v >= 600 ? 'A' : v >= 150 ? 'B' : 'C'; const q = v / paid; return q >= 1.5 ? 'S' : q >= 0.8 ? 'A' : q >= 0.35 ? 'B' : 'C'; }
const GRADE_COL = { S: '#ffd36a', A: '#7af0d8', B: '#c8d0ff', C: '#a8a0b8' };
/* the HUD across the top of the reveal */
function rewardStart(O, item, res, pre) {
  const s = $('#s-open'); if (!s) return;
  const fresh = res.reveal.filter(r => r.isNew).length + (res.lucky && res.lucky.kind === 'card' && res.lucky.rv.isNew ? 1 : 0);
  Object.assign(RW, { O, item, res, val: 0, shownVal: 0, paid: packPaid(item), seen: Object.keys(S.seen).length - fresh, lv: pre ? pre.lv : S.level, xp: pre ? pre.xp : S.xp, lvq: O.lvq || [], done: {} });
  const h = el('div', 'rw-hud'); h.id = 'rwHud';
  h.innerHTML = `<div class="rw-val"><span>Pack value</span><b id="rwVal">0</b><em>${RW.paid ? 'paid ' + fmt(RW.paid) : 'free pack'}</em></div>
    <div class="rw-bars"><div class="rw-bar"><span>Collection</span><i><b id="rwColl"></b></i><em id="rwCollT"></em></div><div class="rw-bar xp"><span id="rwLv"></span><i><b id="rwXp"></b></i><em id="rwXpT"></em></div></div>`;
  s.appendChild(h);
  rewardBars(true);
}
function rewardBars(instant) {
  const c = $('#rwColl'), ct = $('#rwCollT'), x = $('#rwXp'), lv = $('#rwLv'), xt = $('#rwXpT');
  if (!c) return;
  const pc = RW.seen / CARDS.length * 100;
  c.style.width = pc.toFixed(2) + '%'; ct.textContent = `${fmt(RW.seen)} · ${pc.toFixed(1)}%`;
  if (lv.dataset.l !== String(RW.lv)) { lv.dataset.l = RW.lv; lvDefs(); lv.innerHTML = lvEmblem(RW.lv, 'sm'); } x.style.width = Math.min(100, RW.xp / xpNeed(RW.lv) * 100).toFixed(1) + '%'; xt.textContent = `${RW.xp}/${xpNeed(RW.lv)} XP`;
  if (instant) { c.parentNode.classList.remove('jump'); return; }
}
function rewardXp(n) {
  RW.xp += n;
  while (RW.xp >= xpNeed(RW.lv)) {
    RW.xp -= xpNeed(RW.lv); RW.lv++;
    const q = RW.lvq.shift(); if (q) { levelUpFx(q[0], q[1]); SFX.win(); }
    const b = $('#rwLv'); if (b) { b.parentNode.classList.remove('jump'); void b.offsetWidth; b.parentNode.classList.add('jump'); }
  }
  rewardBars();
}
function countTo(elm, from, to, ms) {
  if (!elm) return;
  const t0 = performance.now();
  const step = () => { const k = Math.min(1, (performance.now() - t0) / ms), v = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); elm.textContent = fmt(v); if (k < 1 && elm.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function popText(text, cls, anchor, dy) {
  const s = $('#s-open'); if (!s) return;
  const r = anchor ? anchor.getBoundingClientRect() : { left: GFX.w / 2, top: GFX.h / 2, width: 0, height: 0 };
  const p = el('div', 'rw-pop ' + (cls || ''), text);
  p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height * 0.3 + (dy || 0)) + 'px';
  s.appendChild(p); setTimeout(() => p.remove(), 1300);
}
/* called once each card's face is showing */
function rewardCard(O, cur) {
  const rv = cur.rv, live = instByUid(rv.inst.uid), v = live ? cardValue(live) : rv.v;
  if (RW.done[rv.inst.uid]) return;
  RW.done[rv.inst.uid] = 1;
  const from = RW.val; RW.val += v;
  countTo($('#rwVal'), from, RW.val, isFast() ? 150 : 600);
  popText('+' + fmt(v), 'val', cur.front, 0);
  SFX.thump(); SFX.arp(O.ci);
  if (rv.isNew) {
    RW.seen++;
    const stamp = el('div', 'rw-new', 'NEW!');
    cur.front.appendChild(stamp);
    setTimeout(() => { SFX.thunk(); vibrate(12); const b = stamp.getBoundingClientRect(); for (let i = 0; i < 8; i++) { const d = el('i', 'rw-dust'); d.style.left = (b.left + b.width * Math.random()) + 'px'; d.style.top = (b.top + b.height * 0.8) + 'px'; d.style.setProperty('--dx', ((Math.random() - 0.5) * 70).toFixed(0) + 'px'); $('#s-open').appendChild(d); setTimeout(() => d.remove(), 700); } }, isFast() ? 60 : 260);
    if (rv.bonus) setTimeout(() => popText(`+${rv.bonus} discovery bonus`, 'disc', cur.front, 34), 300);
    const cb = $('#rwColl'); if (cb) { cb.parentNode.classList.remove('jump'); void cb.offsetWidth; cb.parentNode.classList.add('jump'); }
    rewardXp(2 + Math.min(5, rv.r) * 3);
  } else rewardBars();
}
/* the end of a pack: pack XP lands, any level-ups still owed play, and the grade is worked out */
function rewardFinish(O) {
  const P = prodOf(O.item.prod) || {};
  rewardXp(O.res.sleeve ? 4 : (O.item.prod === 'limited' ? 20 : P.xp || 0));
  while (RW.lvq.length) { const q = RW.lvq.shift(); levelUpFx(q[0], q[1]); }
  const coins = O.res.lucky && O.res.lucky.kind === 'coins' ? O.res.lucky.coins : 0;
  return { value: RW.val + coins, paid: RW.paid, grade: gradeOf(RW.val + coins, RW.paid) };
}
/* coins fall across the screen; the count is capped so a Chromebook keeps its frame rate */
function coinShower(n) {
  const s = $('#s-open') || document.body;
  n = Math.min(n || 24, REDUCED ? 8 : 36);
  for (let i = 0; i < n; i++) {
    const c = el('i', 'rw-coin');
    c.style.left = (Math.random() * 100) + '%'; c.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's'; c.style.animationDuration = (1 + Math.random() * 0.7).toFixed(2) + 's';
    c.style.setProperty('--sp', ((Math.random() - 0.5) * 720).toFixed(0) + 'deg');
    s.appendChild(c); setTimeout(() => c.remove(), 2600);
  }
  SFX.cash(8);
}
/* ---------- the corner peel: drag a card's corner to squeeze it over slowly; a tap still flips at once ---------- */
function enablePeel(O, cur) {
  const fl = cur.fl, back = fl.querySelector('.mc-back'), w = parseFloat(fl.style.width), h = parseFloat(fl.style.height);
  let st = null;
  const col = rarityColor(cur.rv.r), big = cur.rv.r >= 4;
  const geo = (K, d, D) => {
    const pts = [[0, 0], [w, 0], [w, h], [0, h]], f = X => (X[0] - K[0]) * d[0] + (X[1] - K[1]) * d[1] - D / 2;
    const keep = [], flap = [];
    for (let i = 0; i < 4; i++) {
      const a = pts[i], b = pts[(i + 1) % 4], fa = f(a), fb = f(b);
      if (fa >= 0) keep.push(a); else flap.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; keep.push(q); flap.push(q); }
    }
    const refl = flap.map(X => { const k = -2 * f(X); return [X[0] + k * d[0], X[1] + k * d[1]]; });
    return { keep, refl };
  };
  const poly = ps => 'polygon(' + ps.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',') + ')';
  const draw = D => {
    const g = geo(st.K, st.d, D);
    back.style.clipPath = g.keep.length > 2 ? poly(g.keep) : 'polygon(0 0,0 0,0 0)';
    st.flap.style.clipPath = g.refl.length > 2 ? poly(g.refl) : 'polygon(0 0,0 0,0 0)';
    const p = Math.min(1, D / 2 / st.L);
    st.p = p;
    if (st.glow) { st.glow.style.opacity = (Math.min(1, p * 1.6) * (big ? 1 : 0.35)).toFixed(3); st.glow.style.background = `radial-gradient(circle at ${st.K[0]}px ${st.K[1]}px, ${hexA(big ? col : '#ffffff', 0.85)}, ${hexA(big ? col : '#ffffff', 0)} ${Math.round(40 + D * 0.9)}px)`; }
    if (p - (st.lastTick || 0) > 0.08) { st.lastTick = p; SFX.tick(p * 10); if (big && p > 0.25) vibrate(6); }
  };
  const start = e => {
    if (O.state !== 'reveal' || isFast()) return;
    const r = fl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * w, y = (e.clientY - r.top) / r.height * h;
    const K = [x < w / 2 ? 0 : w, y < h / 2 ? 0 : h], c = [w / 2 - K[0], h / 2 - K[1]], m = Math.hypot(c[0], c[1]), d = [c[0] / m, c[1] / m];
    st = { x0: e.clientX, y0: e.clientY, K, d, L: Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(X => (X[0] - K[0]) * d[0] + (X[1] - K[1]) * d[1])), on: false, sc: w / r.width, D: 0 };
  };
  const move = e => {
    if (!st || (O.state !== 'reveal' && O.state !== 'peeling')) return;
    const dx = (e.clientX - st.x0) * st.sc, dy = (e.clientY - st.y0) * st.sc, D = Math.max(0, dx * st.d[0] + dy * st.d[1]);
    if (!st.on) {
      if (Math.hypot(dx, dy) < 10) return;
      st.on = true; cur.slot._peeled = true; O.state = 'peeling';
      fl.classList.add('peeling');
      const wrap = el('div', 'peelwrap'); st.flap = el('div', 'peelflap'); wrap.appendChild(st.flap); fl.appendChild(wrap); st.wrap = wrap;
      st.glow = el('div', 'peelglow'); fl.appendChild(st.glow);
      { const f = flipFeel(cur.rv.r); if (f.lv) shakeCard(fl, f.amp * 0.6, true); }
      const hh = $('#openHint'); if (hh) hh.style.opacity = 0;
      SFX.slide();
    }
    st.D = Math.min(D, st.L * 2); draw(st.D); ART.hold = performance.now() + 300;
  };
  const end = () => {
    if (!st) return;
    const s0 = st; st = null;
    if (!s0.on) return;
    const done = s0.p >= 0.3, D0 = s0.D, D1 = done ? s0.L * 2.02 : 0;
    const t0 = performance.now(), ms = done ? 260 : 220;
    st = s0;
    const anim = () => {
      const k = Math.min(1, (performance.now() - t0) / ms); draw(D0 + (D1 - D0) * easeOut(k));
      if (k < 1) { requestAnimationFrame(anim); return; }
      st = null;
      shakeCard(fl, 0, false);
      if (done) { s0.wrap.remove(); s0.glow.remove(); back.style.visibility = 'hidden'; peelDone(O, cur); }
      else { s0.wrap.remove(); s0.glow.remove(); back.style.clipPath = ''; fl.classList.remove('peeling'); O.state = 'reveal'; const hh = $('#openHint'); if (hh) hh.style.opacity = 1; }
    };
    requestAnimationFrame(anim);
  };
  cur.slot.addEventListener('pointerdown', start);
  cur.slot.addEventListener('pointermove', move);
  cur.slot.addEventListener('pointerup', end);
  cur.slot.addEventListener('pointercancel', end);
  cur.peelTo = p => { const r = fl.getBoundingClientRect(); start({ clientX: r.right - 4, clientY: r.bottom - 4 }); move({ clientX: r.right - 4 - p * r.width, clientY: r.bottom - 4 - p * r.height }); return st && st.p; };
  cur.peelEnd = end;
}
/* ---------- the box finale after "Open all": tally, discoveries, a podium for the top three, and a grade ---------- */
async function boxFinale(O, box, list, paid, seen0) {
  const total = list.reduce((a, rv) => a + (instByUid(rv.inst.uid) ? cardValue(rv.inst) : rv.v), 0), nNew = list.filter(rv => rv.isNew).length;
  const grade = gradeOf(total, paid), profit = total - paid;
  const top = list.slice().sort((a, b) => rRank(b.r) - rRank(a.r) || b.v - a.v).slice(0, 3);
  const f = el('div', 'rw-finale');
  f.innerHTML = `<div class="rw-tally"><div><span>Total value</span><b id="fnVal">0</b></div><div><span>${profit >= 0 ? 'Profit' : 'Paid'}</span><b id="fnProfit" class="${profit >= 0 ? 'up' : ''}">0</b></div><div><span>New cards</span><b id="fnNew">0</b></div><div class="grade g${grade}"><span>Box grade</span><b>${grade}</b></div></div>
    <div class="rw-bar wide"><span>Collection</span><i><b id="fnColl" style="width:${(seen0 / CARDS.length * 100).toFixed(2)}%"></b></i><em id="fnCollT">${(seen0 / CARDS.length * 100).toFixed(1)}%</em></div>
    <div class="rw-podium" id="fnPod"></div>`;
  box.insertBefore(f, box.querySelector('#sumInfo'));
  const fast = isFast();
  countTo(f.querySelector('#fnVal'), 0, total, fast ? 200 : 1400);
  countTo(f.querySelector('#fnProfit'), 0, profit >= 0 ? profit : paid, fast ? 200 : 1400);
  countTo(f.querySelector('#fnNew'), 0, nNew, fast ? 200 : 1200);
  SFX.cash(10);
  await wait(fast ? 220 : 1000);
  const pc = Object.keys(S.seen).length / CARDS.length * 100, cb = f.querySelector('#fnColl');
  cb.style.width = pc.toFixed(2) + '%'; cb.parentNode.classList.add('jump'); f.querySelector('#fnCollT').textContent = pc.toFixed(1) + '%';
  if (profit > 0) coinShower(fast ? 10 : 30);
  if (fast) return;
  const pod = f.querySelector('#fnPod'), place = [1, 0, 2], names = ['gold', 'silver', 'bronze'];
  for (const k of [2, 1, 0]) {
    const rv = top[k]; if (!rv) continue;
    const d = el('div', 'pod ' + names[k]);
    d.style.order = place[k];
    const card = cardEl(rv.inst, { w: GFX.w < 440 ? 64 : 92, lite: true }); card.onclick = () => openInspect(rv.inst.uid);
    d.append(card, el('div', 'step', `<b>${k + 1}</b>`));
    pod.appendChild(d);
    SFX.chime(Math.min(5, 1 + (2 - k))); await wait(380);
  }
  SFX.win();
}
/* ---------- Sell all: everything from this pack (or this box) at today's market price ---------- */
function sellAllButton(btns, box, rvs, after) {
  const live = () => rvs.map(rv => instByUid(rv.inst.uid)).filter(Boolean);
  const free = () => live().filter(i => !locked(i.uid));
  const b = el('button', 'btn pink sellall');
  const label = () => { const f = free(); b.textContent = f.length ? `Sell all (${fmt(f.reduce((a, i) => a + salePrice(i), 0))} coins)` : 'Nothing left to sell'; b.classList.toggle('dis', !f.length); };
  label();
  const iv = setInterval(() => { if (!b.isConnected) { clearInterval(iv); return; } label(); }, 1000);
  const doSell = keep => {
    const kept = live().filter(i => locked(i.uid)), sold = [];
    let got = 0;
    for (const i of free()) { if (keep && keep(i)) continue; const v = sellCard(i.uid); if (v) { got += v; sold.push(i.uid); } }
    if (!sold.length) { toast('Nothing was sold.'); return; }
    SFX.coin(); coinShower(Math.min(36, 10 + sold.length * 2)); popText(`+${fmt(got)} coins`, 'val');
    for (const uid of sold) { const d = box.querySelector(`.sum-card[data-uid="${uid}"]`); if (d) { d.classList.add('sold'); d.appendChild(el('span', 'soldstamp', 'SOLD')); } }
    if (kept.length) toast(`${kept.length} card${kept.length > 1 ? 's are' : ' is'} in use (display, auction or grading) and stayed in your collection.`);
    const pr = box.querySelector('.profit');
    if (pr) { const paid = RW.paid || 0, net = got - paid; pr.className = 'profit' + (paid && net > 0 ? ' up' : ''); pr.innerHTML = `${paid ? (net > 0 ? `PROFIT +${fmt(net)}!` : `Sold for ${fmt(got)}`) : `Sold for ${fmt(got)}`}<small>coins received${paid ? ' · price ' + fmt(paid) : ''}</small>`; }
    clearInterval(iv);
    for (const x of [...btns.children]) if (!x.classList.contains('keepbtn')) x.remove();
    if (after) after(got, sold);
    refreshBadges();
  };
  b.onclick = () => {
    const f = free(); if (!f.length) return;
    const special = f.filter(i => CARD[i.id].r >= 4 || rvs.some(rv => rv.inst.uid === i.uid && rv.isNew));
    if (!special.length) { doSell(null); return; }
    const isSpecial = i => special.includes(i);
    showModal({ title: 'Sell everything?', html: `<p>This includes ${special.length} card${special.length > 1 ? 's' : ''} you may want to keep:</p><ul class="selllist">${special.map(i => { const c = CARD[i.id], nw = rvs.some(rv => rv.inst.uid === i.uid && rv.isNew); return `<li><b style="color:${rarityColor(c.r)}">${RAR[c.r].name}</b> ${esc(c.name)}${nw ? ' <span class="newb" style="margin:0">NEW</span>' : ''} · ${fmt(salePrice(i))}</li>`; }).join('')}</ul>`,
      buttons: [{ t: 'Cancel' }, { t: 'Keep the new and rare ones, sell the rest', cls: 'teal', fn: () => doSell(isSpecial) }, { t: 'Sell everything', cls: 'gold', fn: () => doSell(null) }] });
  };
  btns.insertBefore(b, btns.firstChild);
  return b;
}
function autoSellDups(rvs) {
  if (!(S.settings && S.settings.autoSell)) return 0;
  let got = 0, n = 0;
  for (const rv of rvs) { if (rv.isNew) continue; const i = instByUid(rv.inst.uid); if (!i || locked(i.uid) || CARD[i.id].r >= 4) continue; got += sellCard(i.uid); n++; }
  if (n) { coinShower(12); toast(`Auto-sold ${n} duplicate${n > 1 ? 's' : ''} for ${fmt(got)} coins`, 'coin'); }
  return n;
}
