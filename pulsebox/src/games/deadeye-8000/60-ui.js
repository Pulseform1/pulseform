/* ---------- menus, HUD, results ----------
   Every button carries data-a="action" (and data-v="value"); one click handler runs ACT[action]. The tests check that every
   data-a on every screen has a handler, so there are no dead buttons. */
const UI = { cur: null, arg: null, mapCh: 1, eqTab: 'bl', eqSel: null, shopTab: 'bl', shopSel: null, achTab: 'ach', achF: 'all', lbTab: 'endless', hqSel: 0, modeSub: null, last: null, stack: [] };
const ACT = {};
const ROMAN = n => { const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s; };
const cr$ = n => `<span class="cr">◆ ${fmt(n)}</span>`;
const stars$ = (n, max = 3) => '<span class="stars">' + Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('') + '</span>';
const bar$ = (v, max, col) => `<div class="bar"><i style="width:${cl(v / max * 100, 0, 100)}%;${col ? 'background:' + col : ''}"></i></div>`;
const AV_GLYPH = { Visor: '◉', Owl: '⊛', Fox: '◭', Hawk: '⋀', Bot: '▣', Star: '★', Bolt: 'ϟ', Crown: '♛', Ghost: '◌', Wolf: '▼', Comet: '☄', Skull8: '8', Crystal: '◆', Flame: '♨', Moon: '☾', Eye: '◎' };
function badge$(av, bn, size = 54) { const a = AVATARS.find(x => x.id === av) || AVATARS[0], b = BANNERS.find(x => x.id === bn) || BANNERS[0]; return `<div class="badge" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,${b.a},${b.b});color:${a.c};font-size:${size * .48}px">${AV_GLYPH[a.name] || '◉'}</div>`; }
const titleName = id => (TITLES.find(t => t.id === id) || TITLES[0]).name;
function topbar(title, back = 'home') { return `<div class="top"><button class="ic" data-a="nav" data-v="${back}" aria-label="Back">‹</button><h1>${title}</h1><div class="sp"></div><div class="pill">${cr$(S.credits)}</div></div>`; }
function toast(t, sub, col) { const box = $('toasts'); if (!box) return; const d = document.createElement('div'); d.className = 'toast'; if (col) d.style.borderColor = col; d.innerHTML = `<b>${esc(t)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; box.appendChild(d); setTimeout(() => d.classList.add('out'), 3200); setTimeout(() => d.remove(), 3700); }
function addXP(n) { const before = rankOf(S.xp).i; S.xp += Math.round(n); const after = rankOf(S.xp); if (after.i > before) { toast('RANK UP — ' + after.r.name, 'Keep climbing', '#ffd23f'); SFX('unlock'); return true; } return false; }
const achReady = () => ACH.filter(a => !S.ach[a.id] && a.v(S) >= a.goal).length;
const chReady = () => ['daily', 'weekly'].reduce((n, k) => n + S[k].list.filter((c, i) => !S[k].done[i] && (S[k].prog[i] || 0) >= c.g).length, 0);

/* ---------- screens ---------- */
const SCREENS = {};
const MENU_SCENE = { home: 'home', campaign: 'home', modes: 'home', equip: 'show', shop: 'show', hq: 'hq', ach: 'home', lb: 'home', settings: 'home', profile: 'home' };
function go(name, arg) { if (UI.cur !== name) SFX('click'); UI.cur = name; UI.arg = arg; render(); }
function render() {
  const el = $('scr'); if (!UI.cur) return; el.style.display = ''; el.className = 'panel scr scr-' + UI.cur;
  el.innerHTML = SCREENS[UI.cur](UI.arg); menuScene(MENU_SCENE[UI.cur] || 'home'); (AFTER[UI.cur] || (() => {}))();
}
const AFTER = {};
function closeAllScreens() { const el = $('scr'); el.style.display = 'none'; el.innerHTML = ''; UI.cur = null; closeModal(); MENU.kind = null; }

SCREENS.home = () => {
  const rk = rankOf(S.xp), nx = rk.next, n = Math.min(S.lvl, LEVEL_MAX), L = level(n), done8000 = S.best[8000] && S.best[8000].w;
  const pct = nx ? (S.xp - rk.r.xp) / (nx.xp - rk.r.xp) : 1, ar = achReady(), cr = chReady();
  return `<div class="home">
    <div class="hm-head"><div class="logo">DEADEYE<b>8000</b></div>
      <div class="pcard" data-a="nav" data-v="profile">${badge$(S.eq.av, S.eq.bn, 50)}<div class="pc-t"><b>${esc(S.name)}</b><span>${esc(titleName(S.eq.title))} · ${rk.r.name}</span>${bar$(pct, 1, '#ffd23f')}</div><div class="pill">${cr$(S.credits)}</div></div></div>
    <div class="hm-main">
      <button class="play" data-a="playNext"><span class="pl-k">${done8000 ? 'ALL 8,000 CLEARED' : 'CONTINUE'}</span><b>Level ${fmt(n)}</b><span class="pl-s" style="color:${tierOf(n).c}">${tierOf(n).name} · ${esc(L.title)} · ${esc(WBY[L.world].name)}</span></button>
      <div class="hm-grid">
        <button data-a="nav" data-v="campaign"><i>⌖</i>Campaign</button><button data-a="nav" data-v="modes"><i>✦</i>Game Modes</button>
        <button data-a="nav" data-v="equip"><i>⌁</i>Equipment</button><button data-a="nav" data-v="hq"><i>⌂</i>Headquarters</button>
        <button data-a="nav" data-v="shop"><i>◆</i>Shop</button><button data-a="nav" data-v="ach"><i>✪</i>Achievements${ar ? `<em>${ar}</em>` : ''}</button>
        <button data-a="nav" data-v="lb"><i>≡</i>Leaderboards</button><button data-a="nav" data-v="settings"><i>⚙</i>Settings</button>
      </div>
    </div>
    <div class="chal">${['daily', 'weekly'].map(k => `<div class="ch-box"><h3>${k === 'daily' ? 'Daily' : 'Weekly'} challenges${cr ? '' : ''}</h3>${S[k].list.map((c, i) => { const p = Math.min(c.g, S[k].prog[i] || 0), done = S[k].done[i];
      return `<div class="ch ${done ? 'done' : ''}"><div><b>${esc(c.n)}</b>${bar$(p, c.g)}<span>${fmt(p)} / ${fmt(c.g)} · ${cr$(c.cr)} · ${c.xp} XP</span></div>${done ? '<em>✓</em>' : p >= c.g ? `<button class="sm gold" data-a="claimCh" data-v="${k}:${i}">Claim</button>` : ''}</div>`; }).join('')}</div>`).join('')}</div>
  </div>`;
};
/* campaign map: 80 chapters of 100 levels laid along a winding path */
SCREENS.campaign = () => {
  const ch = UI.mapCh, top = chapterOf(Math.min(S.lvl, LEVEL_MAX)), a = (ch - 1) * 100 + 1, T = tierOf(a + 50);
  let nodes = '', path = [];
  for (let i = 0; i < 100; i++) {
    const n = a + i, row = Math.floor(i / 5), col = row % 2 ? 4 - (i % 5) : i % 5, x = 10 + col * 20, y = 46 + row * 78, open = n <= S.lvl, b = S.best[n] || {}, boss = n % 25 === 0, champ = n % 100 === 0, Lw = open ? WBY[level(n).world] : null;
    path.push(`${x},${y}`);
    nodes += `<button class="node ${open ? '' : 'lock'} ${n === S.lvl ? 'cur' : ''} ${boss ? 'boss' : ''} ${champ ? 'champ' : ''}" style="left:${x}%;top:${y - 26}px;${Lw ? `--w:${Lw.a}` : ''}" data-a="lvl" data-v="${n}">${champ ? '♛' : boss ? '☠' : ''}<b>${n}</b>${open && b.w ? stars$(b.s || 0) : ''}</button>`;
  }
  const chips = Array.from({ length: 80 }, (_, i) => `<button class="chip ${i + 1 === ch ? 'on' : ''} ${i + 1 > top ? 'lock' : ''}" data-a="ch" data-v="${i + 1}">${i + 1}</button>`).join('');
  return `${topbar('Campaign')}
  <div class="chhead"><button class="ic" data-a="chPrev" ${ch <= 1 ? 'disabled' : ''}>‹</button><div><b>Chapter ${ch}</b><span style="color:${T.c}">${T.name} · Levels ${fmt(a)}–${fmt(a + 99)}</span></div><button class="ic" data-a="chNext" ${ch >= 80 ? 'disabled' : ''}>›</button></div>
  <div class="chips" id="chips">${chips}</div>
  <div class="map" id="map"><svg class="mpath" viewBox="0 0 100 ${46 + 19 * 78 + 50}" preserveAspectRatio="none" style="height:${46 + 19 * 78 + 50}px"><polyline points="${path.map(p => { const [x, y] = p.split(','); return x + ',' + y; }).join(' ')}" /></svg>${nodes}</div>`;
};
AFTER.campaign = () => { const c = $('chips'); const on = c && c.querySelector('.on'); if (on) c.scrollLeft = on.offsetLeft - c.clientWidth / 2; const cur = $('map').querySelector('.cur'); if (cur) cur.scrollIntoView({ block: 'center' }); };
function briefing(n) {
  const L = level(n), W = WBY[L.world], b = S.best[n] || {}, M_ = MISSIONS[L.mission];
  const mods = Object.keys(L.mods).map(k => `<span class="tag" title="${esc(MODS[k].d)}">${MODS[k].name}</span>`).join('');
  modal(`<div class="brief" style="--w:${W.a}"><div class="br-n">LEVEL ${fmt(n)} <span style="color:${tierOf(n).c}">${tierOf(n).name}</span></div>
    <h2>${esc(L.title)}</h2><div class="br-w">${esc(W.name)} · ${TIMES.find(t => t.id === L.time).name} · ${WEATHER[L.wx]}</div>
    <p>${L.boss ? esc(L.boss.d) + '. ' : ''}${esc(M_.brief)}${L.ammo ? ` You have <b>${L.ammo}</b> shots.` : ''}${L.time0 ? ` Time limit <b>${L.time0} s</b>.` : ''}</p>
    ${mods ? `<div class="tags">${mods}</div>` : ''}
    ${L.obj.length ? `<div class="objs"><h4>Bonus objectives</h4>${L.obj.map(o => `<div>◇ ${esc(o.text)}</div>`).join('')}</div>` : ''}
    <div class="br-r"><span>Reward ${cr$(L.cr)} · ${L.xp} XP</span>${b.w ? `<span>Best ${stars$(b.s || 0)} ${fmt(b.sc || 0)}</span>` : ''}</div>
    ${L.champ ? `<div class="excl">Win to earn Championship Trophy ${L.champ} and the exclusive <b>${esc(SKINBY['cs' + L.champ].name)}</b> skin.</div>` : ''}
    <div class="row"><button class="btn ghost" data-a="practiceLvl" data-v="${n}">Practice</button><button class="btn" data-a="playLvl" data-v="${n}">PLAY</button></div></div>`);
}
/* modes */
SCREENS.modes = () => `${topbar('Game Modes')}<div class="cards">${MODE_INFO.map(m => { const lock = S.lvl < m.unlock; return `<button class="mcard ${lock ? 'lock' : ''}" data-a="mode" data-v="${m.id}"><i>${m.icon}</i><b>${m.name}</b><span>${lock ? 'Reach level ' + m.unlock : m.d}</span>${!lock && S.recs[m.id] && S.recs[m.id][0] ? `<em>Best ${fmt(S.recs[m.id][0].s)}</em>` : ''}</button>`; }).join('')}</div>`;
function modePicker(id) {
  const m = MODE_INFO.find(x => x.id === id);
  if (S.lvl < m.unlock) { toast('Locked', `Reach campaign level ${m.unlock} to open ${m.name}.`); return; }
  let body = '';
  if (id === 'endless' || id === 'trial') { const ars = ARENAS.filter(a => S.owned.ar.includes(a.id)); body = `<p>${m.d}</p><h4>Arena</h4><div class="list">${[{ id: '', name: 'Random world' }].concat(ars).map(a => `<button class="li" data-a="${id}Go" data-v="${a.id}"><b>${esc(a.name)}</b>${a.w ? `<span>${WBY[a.w].name} · ${a.time}</span>` : '<span>Any world you have unlocked</span>'}</button>`).join('')}</div>${ars.length ? '' : '<p class="dim">Buy arenas in the Shop for themed stages.</p>'}`; }
  if (id === 'arena') { const list = []; for (let n = 25; n < S.lvl && n <= LEVEL_MAX; n += 25) list.push(n); body = `<p>${m.d}</p><div class="list">${list.reverse().map(n => { const L = level(n); return `<button class="li" data-a="arenaGo" data-v="${n}"><b>${esc(L.boss.name)}</b><span>Level ${n} · ${L.boss.cores} cores · ${WBY[L.world].name}</span></button>`; }).join('') || '<p class="dim">Beat a boss in the campaign first.</p>'}</div>`; }
  if (id === 'practice') body = `<p>${m.d}</p><div class="pick"><input type="range" id="prN" min="1" max="${Math.min(S.lvl, LEVEL_MAX)}" value="${Math.min(S.lvl, LEVEL_MAX)}" oninput="this.nextElementSibling.textContent='Level '+this.value"><b>Level ${Math.min(S.lvl, LEVEL_MAX)}</b></div><button class="btn" data-a="practiceGo">Start practice</button>`;
  if (id === 'puzzle') body = `<p>${m.d}</p><div class="pgrid">${Array.from({ length: PUZZLE_COUNT }, (_, i) => { const b = S.best['p' + i] || {}, open = i === 0 || (S.best['p' + (i - 1)] || {}).w; return `<button class="pz ${open ? '' : 'lock'}" data-a="puzzleGo" data-v="${i}"><b>${i + 1}</b>${b.w ? stars$(b.s || 0) : ''}</button>`; }).join('')}</div>`;
  if (id === 'champ') { const list = []; for (let n = 100; n < S.lvl && n <= LEVEL_MAX; n += 100) list.push(n); body = `<p>${m.d}</p><div class="list">${list.reverse().map(n => `<button class="li" data-a="champGo" data-v="${n}"><b>Championship ${n / 100}${S.trophies.includes(n / 100) ? ' ♛' : ''}</b><span>Level ${n} · best ${fmt((S.best[n] || {}).sc || 0)}</span></button>`).join('') || '<p class="dim">Reach level 100 to unlock the first championship.</p>'}</div>`; }
  if (id === 'free') { const ws = worldsAt(S.lvl), sel = (nm, opts) => `<label>${nm}<select id="fp${nm}">${opts}</select></label>`;
    body = `<p>${m.d}</p><div class="form">${sel('World', ws.map(w => `<option value="${w.id}">${w.name}</option>`).join(''))}${sel('Time', TIMES.map(t => `<option value="${t.id}">${t.name}</option>`).join(''))}${sel('Weather', Object.keys(WEATHER).map(k => `<option value="${k}">${WEATHER[k]}</option>`).join(''))}${sel('Mission', '<option value="any">Any</option>' + missionsAt(S.lvl).map(k => `<option value="${k}">${MISSIONS[k].name}</option>`).join(''))}
      <label>Difficulty<input type="range" id="fpD" min="0" max="100" value="25"></label></div><button class="btn" data-a="freeGo">Start</button>`; }
  modal(`<h2>${m.icon} ${m.name}</h2>${body}`);
}
/* equipment showroom */
const CATS = {
  bl: { name: 'Blasters', list: () => BLASTERS }, sc: { name: 'Scopes', list: () => SCOPES }, tr: { name: 'Trails', list: () => TRAILS }, sk: { name: 'Skins', list: () => SKINS.concat(Object.values(SKINBY).filter(s => s.champ)) },
  ch: { name: 'Charms', list: () => CHARMS }, ar: { name: 'Arenas', list: () => ARENAS }, av: { name: 'Avatars', list: () => AVATARS }, bn: { name: 'Banners', list: () => BANNERS },
};
const rarityOf = it => RARITY[it.r || 0] || RARITY[0];
function itemDetail(cat, it, shop) {
  const own = S.owned[cat].includes(it.id), eq = S.eq[cat] === it.id, R_ = rarityOf(it); let s = `<div class="det"><div class="d-h"><b>${esc(it.name)}</b>${cat !== 'ar' && cat !== 'av' && cat !== 'bn' ? `<span style="color:${R_.c}">${R_.name}</span>` : ''}</div>`;
  if (cat === 'bl') { const st = it.st, mast = S.mast[it.id] || 0; s += `<div class="d-sp">${it.sp !== 'none' ? esc(SPECIALS[it.sp]) : 'Standard rounds'}</div><div class="stats">${[['Power', st.pow], ['Velocity', st.vel], ['Stability', st.stab], ['Zoom', st.zoom], ['Fire rate', st.rof]].map(([n, v]) => `<div><span>${n}</span>${bar$(v, 10, R_.c)}<em>${v}</em></div>`).join('')}</div><div class="d-m">Mastery ${Math.min(300, mast)} / 300 hits${mast >= 300 ? ' ✓' : ''}</div>`; }
  if (cat === 'sc') s += `<canvas class="retprev" id="retprev" width="320" height="320"></canvas>`;
  if (cat === 'tr') s += `<div class="trprev" style="background:linear-gradient(90deg,transparent,${it.cols.join(',')})"></div><div class="dim">${it.style} trail</div>`;
  if (cat === 'sk') s += `<div class="dim">${it.champ ? 'Exclusive: won in Championship ' + it.champ : 'Applies to every blaster'}</div>`;
  if (cat === 'ar') s += `<div class="trprev" style="background:linear-gradient(90deg,${WBY[it.w].sky.join(',')})"></div><div class="dim">${WBY[it.w].name} at ${it.time}. Use it in Endless and Time Trial.</div>`;
  if (cat === 'av' || cat === 'bn') s += `<div class="bprev">${badge$(cat === 'av' ? it.id : S.eq.av, cat === 'bn' ? it.id : S.eq.bn, 96)}</div>`;
  const lock = cat === 'bl' && S.lvl < it.lvl, lockAr = cat === 'ar' && S.lvl < WBY[it.w].unlock;
  if (own) s += cat === 'ar' ? '<div class="own">Owned</div>' : eq ? '<div class="own">Equipped</div>' : `<button class="btn" data-a="equip" data-v="${cat}:${it.id}">Equip</button>`;
  else if (it.champ) s += '<div class="dim">Win the championship to unlock.</div>';
  else if (lock) s += `<div class="dim">Unlocks at campaign level ${fmt(it.lvl)}</div>`;
  else if (lockAr) s += `<div class="dim">Unlocks when you reach ${WBY[it.w].name} (level ${WBY[it.w].unlock})</div>`;
  else { const pr = priceOf(cat, it); s += `<button class="btn ${S.credits >= pr ? 'gold' : 'dis'}" data-a="buy" data-v="${cat}:${it.id}">Buy ${cr$(pr)}</button>`; }
  return s + '</div>';
}
const dealOf = () => { const r = rng(hash32('deal' + dayKey())), cat = r.pick(['bl', 'sc', 'tr', 'sk', 'ch']), l = CATS[cat].list().filter(x => x.price > 0 && !x.champ && !(cat === 'bl' && x.lvl > S.lvl)); return l.length ? { cat, id: r.pick(l).id } : null; };
const priceOf = (cat, it) => { const d = dealOf(); return Math.round(it.price * (d && d.cat === cat && d.id === it.id ? .75 : 1)); };
function itemList(cat, sel, shop) {
  const l = CATS[cat].list(), d = dealOf();
  return l.filter(it => !it.champ || (!shop && S.owned[cat].includes(it.id))).map(it => { const own = S.owned[cat].includes(it.id), R_ = rarityOf(it), lock = (cat === 'bl' && S.lvl < it.lvl) || (cat === 'ar' && S.lvl < WBY[it.w].unlock);
    return `<button class="it ${it.id === sel ? 'on' : ''} ${own ? 'own' : ''} ${lock ? 'lock' : ''}" style="--r:${R_.c}" data-a="${shop ? 'shopSel' : 'eqSel'}" data-v="${it.id}"><b>${esc(it.name)}</b><span>${S.eq[cat] === it.id ? 'Equipped' : own ? 'Owned' : lock ? (cat === 'bl' ? 'Lv ' + fmt(it.lvl) : 'Locked') : it.champ ? 'Exclusive' : `◆ ${fmt(priceOf(cat, it))}${d && d.cat === cat && d.id === it.id ? ' <s>DEAL</s>' : ''}`}</span></button>`; }).join('');
}
SCREENS.equip = () => {
  const tabs = ['bl', 'sc', 'tr', 'sk', 'ch', 'av', 'bn'], cat = UI.eqTab, list = CATS[cat].list(), sel = list.find(x => x.id === UI.eqSel) || list.find(x => x.id === S.eq[cat]) || list[0];
  UI.eqSel = sel.id;
  return `${topbar('Equipment')}<div class="stage" id="stage"><div class="st-h">Drag to rotate</div></div><div class="drawer"><div class="tabs">${tabs.map(t => `<button class="${t === cat ? 'on' : ''}" data-a="eqTab" data-v="${t}">${CATS[t].name}</button>`).join('')}</div>
    <div class="dr-body">${itemDetail(cat, sel, false)}<div class="items">${itemList(cat, sel.id, false)}</div></div></div>`;
};
SCREENS.shop = () => {
  const tabs = ['bl', 'sc', 'tr', 'sk', 'ch', 'ar', 'av', 'bn'], cat = UI.shopTab, list = CATS[cat].list().filter(x => !x.champ), sel = list.find(x => x.id === UI.shopSel) || list.find(x => !S.owned[cat].includes(x.id)) || list[0], d = dealOf();
  UI.shopSel = sel.id; const dl = d && CATS[d.cat].list().find(x => x.id === d.id);
  return `${topbar('Shop')}<div class="stage" id="stage">${dl && !S.owned[d.cat].includes(d.id) ? `<button class="deal" data-a="dealGo"><s>DAILY DEAL −25%</s><b>${esc(dl.name)}</b><span>${CATS[d.cat].name}</span></button>` : ''}</div><div class="drawer"><div class="tabs">${tabs.map(t => `<button class="${t === cat ? 'on' : ''}" data-a="shopTab" data-v="${t}">${CATS[t].name}</button>`).join('')}</div>
    <div class="dr-body">${itemDetail(cat, sel, true)}<div class="items">${itemList(cat, sel.id, true)}</div></div></div>`;
};
const AFTER_STAGE = () => { const st = $('stage'); if (st) bindStage(st); const cv = $('retprev'); if (cv) { const g = cv.getContext('2d'); const cat = UI.cur === 'shop' ? UI.shopTab : UI.eqTab, id = UI.cur === 'shop' ? UI.shopSel : UI.eqSel; const sc = SCOPES.find(s => s.id === id); if (sc) { g.fillStyle = '#0b1520'; g.fillRect(0, 0, 320, 320); g.scale(2, 2); drawReticle(g, 80, 80, 70, sc, G.t); } } showroomModel(); };
AFTER.equip = AFTER_STAGE; AFTER.shop = AFTER_STAGE;
/* headquarters */
SCREENS.hq = () => {
  const r = HQ_ROOMS[UI.hqSel], lv = S.hq[r.id], pk = hqPerk(r.id, lv), nx = lv < 5 ? HQ_COST[lv + 1] : 0, perk = t => t.replace('{n}', r.id === 'upgrade' ? pk.n.toFixed(1) : pk.n).replace('{p}', pk.p);
  return `${topbar('Headquarters')}<div class="stage" id="stage"><div class="st-h">Drag to look around</div></div><div class="drawer"><div class="rooms">${HQ_ROOMS.map((q, i) => `<button class="${i === UI.hqSel ? 'on' : ''}" data-a="hqSel" data-v="${i}"><b>${esc(q.name)}</b><span>${'◆'.repeat(S.hq[q.id])}${'◇'.repeat(5 - S.hq[q.id])}</span></button>`).join('')}</div>
    <div class="dr-body"><div class="det"><div class="d-h"><b>${esc(r.name)}</b><span>Level ${lv} / 5</span></div><p class="dim">${esc(r.d)}</p><div class="d-sp">Now: ${esc(perk(r.perk))}</div>
    ${nx ? `<button class="btn ${S.credits >= nx ? 'gold' : 'dis'}" data-a="hqUp" data-v="${r.id}">Upgrade to level ${lv + 1} ${cr$(nx)}</button>` : '<div class="own">Fully upgraded</div>'}
    ${r.id === 'practice' ? `<button class="btn ghost" data-a="hqPractice">Open practice range</button>` : ''}</div>
    <h4>Lighting</h4><div class="sw">${HQ_LIGHTS.map(([id, c, pr]) => `<button class="${S.hq.light === id ? 'on' : ''}" style="--c:${c}" data-a="hqLight" data-v="${id}">${S.hq.ownLight.includes(id) ? '' : `◆${fmt(pr)}`}</button>`).join('')}</div>
    <h4>Furniture</h4><div class="items">${HQ_FURN.map(([id, nm, pr]) => `<button class="it ${S.hq.furn === id ? 'on' : ''}" data-a="hqFurn" data-v="${id}"><b>${nm}</b><span>${S.hq.furn === id ? 'In use' : S.hq.ownFurn.includes(id) ? 'Owned' : (S.hq.decor < HQ_FURN.findIndex(f => f[0] === id) ? 'Needs Lounge Lv ' + HQ_FURN.findIndex(f => f[0] === id) : '◆ ' + fmt(pr))}</span></button>`).join('')}</div></div></div>`;
};
AFTER.hq = () => { bindStage($('stage')); MENU.focus = UI.hqSel; MENU.yaw = 0; };
/* achievements, titles, stats, trophies */
SCREENS.ach = () => {
  const tabs = [['ach', 'Achievements'], ['titles', 'Titles'], ['stats', 'Stats'], ['troph', 'Trophies']], t = UI.achTab;
  let body = '';
  if (t === 'ach') { const fl = UI.achF; const list = ACH.map(a => ({ a, v: Math.min(a.goal, a.v(S)), got: !!S.ach[a.id] })).filter(x => fl === 'all' || (fl === 'ready' ? !x.got && x.v >= x.a.goal : fl === 'done' ? x.got : !x.got && x.v < x.a.goal));
    const wl = 1 + hqPerk('wall', S.hq.wall).p / 100;
    body = `<div class="filt">${[['all', 'All'], ['ready', 'Ready (' + achReady() + ')'], ['prog', 'In progress'], ['done', 'Claimed']].map(([k, n]) => `<button class="${fl === k ? 'on' : ''}" data-a="achF" data-v="${k}">${n}</button>`).join('')}<span>${Object.keys(S.ach).length} / ${ACH.length}</span></div>
      <div class="alist">${list.map(({ a, v, got }) => `<div class="ach ${got ? 'got' : v >= a.goal ? 'ready' : ''}"><div><b>${esc(a.name)}</b><span>${esc(a.d)}</span>${got ? '' : bar$(v, a.goal)}<em>${got ? 'Claimed' : fmt(v) + ' / ' + fmt(a.goal)} · ${cr$(Math.round(a.cr * wl))}${a.title ? ' · Title: ' + esc(titleName(a.title)) : ''}</em></div>${!got && v >= a.goal ? `<button class="sm gold" data-a="claim" data-v="${a.id}">Claim</button>` : got ? '<i>✓</i>' : ''}</div>`).join('') || '<p class="dim">Nothing here yet.</p>'}</div>`; }
  if (t === 'titles') body = `<div class="items">${TITLES.map(x => { const own = S.titles.includes(x.id); return `<button class="it ${S.eq.title === x.id ? 'on' : ''} ${own ? 'own' : 'lock'}" data-a="titleEq" data-v="${x.id}"><b>${esc(x.name)}</b><span>${S.eq.title === x.id ? 'Equipped' : own ? 'Tap to equip' : 'From an achievement'}</span></button>`; }).join('')}</div>`;
  if (t === 'stats') { const st = S.st, acc = st.shots ? Math.round(st.hits / st.shots * 100) : 0, hrs = st.playMs / 3600000;
    const rows = [['Highest level', fmt(Math.min(S.lvl, LEVEL_MAX))], ['Levels cleared', fmt(st.levels)], ['Stars', fmt(st.stars)], ['Shots fired', fmt(st.shots)], ['Hits', fmt(st.hits)], ['Accuracy', acc + '%'], ['Targets destroyed', fmt(st.kills)], ['Robots', fmt(st.robots)], ['Drones', fmt(st.drones)], ['Holograms', fmt(st.holo)], ['Balloons', fmt(st.balloons)], ['Switches', fmt(st.switches)],
      ['Bosses defeated', fmt(st.bossKills)], ['Championships won', fmt(st.champs)], ['Perfect levels', fmt(st.perfect)], ['Weak-spot hits', fmt(st.headshots)], ['Bank shots', fmt(st.ricochets)], ['Longest shot', fmt(st.longShot) + ' m'], ['Best streak', fmt(st.bestStreak)], ['Endless best wave', fmt(st.endlessBest)],
      ['Time Trial best', fmt(st.trialBest)], ['Data cores found', fmt(S.coll.length)], ['Credits earned', fmt(st.credEarned)], ['Credits spent', fmt(st.credSpent)], ['Time played', hrs >= 1 ? hrs.toFixed(1) + ' h' : Math.round(st.playMs / 60000) + ' min'], ['Achievements', Object.keys(S.ach).length + ' / ' + ACH.length]];
    const ms = MKEYS.map(k => [MISSIONS[k].name, fmt(S.mtype[k] || 0)]), ws = WORLDS.map(w => [w.name, fmt(S.env[w.id] || 0)]);
    body = `<div class="stats2">${rows.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><h4>Missions cleared</h4><div class="stats2">${ms.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div><h4>Worlds</h4><div class="stats2">${ws.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>`; }
  if (t === 'troph') { body = `<h4>Championship trophies (${S.trophies.length} / 80)</h4><div class="troph">${Array.from({ length: 80 }, (_, i) => `<div class="tr ${S.trophies.includes(i + 1) ? 'on' : ''}" title="Championship ${i + 1}">♛<span>${i + 1}</span></div>`).join('')}</div>
      <h4>Boss relics</h4><div class="stats2">${BOSS_KINDS.concat([{ id: 'omega', name: 'OMEGA 8000' }]).map(b => `<div><span>${b.name}</span><b>${S.bosses.includes(b.id) ? 'Defeated' : '—'}</b></div>`).join('')}</div>
      <h4>Blaster mastery</h4><div class="stats2">${BLASTERS.filter(b => S.owned.bl.includes(b.id)).map(b => `<div><span>${esc(b.name)}</span><b>${Math.min(300, S.mast[b.id] || 0)} / 300</b></div>`).join('')}</div>`; }
  return `${topbar('Achievements')}<div class="tabs wide">${tabs.map(([k, n]) => `<button class="${k === t ? 'on' : ''}" data-a="achTab" data-v="${k}">${n}</button>`).join('')}</div><div class="pane">${body}</div>`;
};
SCREENS.profile = () => { const rk = rankOf(S.xp); return `${topbar('Profile')}<div class="pane"><div class="prof">${badge$(S.eq.av, S.eq.bn, 96)}<div><b>${esc(S.name)}</b><span>${esc(titleName(S.eq.title))}</span><span>${rk.r.name} · ${fmt(S.xp)} XP${rk.next ? ' · next rank at ' + fmt(rk.next.xp) : ''}</span></div></div>
  <div class="row"><button class="btn ghost" data-a="rename">Change name</button><button class="btn ghost" data-a="nav" data-v="ach" >Titles & stats</button><button class="btn ghost" data-a="eqProfile">Avatar & banner</button></div>
  <h4>Ranks</h4><div class="stats2">${RANKS.map((r, i) => `<div class="${i === rk.i ? 'hi' : ''}"><span>${r.name}</span><b>${i <= rk.i ? '✓' : fmt(r.xp) + ' XP'}</b></div>`).join('')}</div></div>`; };
/* leaderboards: this device only, said plainly */
SCREENS.lb = () => {
  const tabs = [['endless', 'Endless'], ['trial', 'Time Trial'], ['champ', 'Championship'], ['puzzle', 'Puzzle'], ['camp', 'Campaign']], t = UI.lbTab;
  let rows = '';
  if (t === 'camp') { const best = Object.entries(S.best).filter(([k, b]) => /^\d+$/.test(k) && b.sc).sort((a, b) => b[1].sc - a[1].sc).slice(0, 10); rows = best.map(([k, b], i) => `<div class="lr"><i>${i + 1}</i><b>Level ${fmt(+k)}</b><span>${stars$(b.s || 0)}</span><em>${fmt(b.sc)}</em></div>`).join(''); }
  else rows = (S.recs[t] || []).map((r, i) => `<div class="lr"><i>${i + 1}</i><b>${esc(r.n || S.name)}</b><span>${esc(r.l || '')} · ${new Date(r.d).toLocaleDateString()}</span><em>${fmt(r.s)}</em></div>`).join('');
  return `${topbar('Leaderboards')}<div class="tabs wide">${tabs.map(([k, n]) => `<button class="${k === t ? 'on' : ''}" data-a="lbTab" data-v="${k}">${n}</button>`).join('')}</div>
    <div class="pane"><div class="note">These are your best runs <b>on this device</b>. Online leaderboards need a game server, which this build doesn't have, so nothing here is shared or compared with other players.</div>${rows || '<p class="dim">No runs yet. Play this mode to set a record.</p>'}</div>`;
};
SCREENS.settings = () => {
  const s = S.set, ck = (k, n) => `<label class="tg"><span>${n}</span><input type="checkbox" data-set="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`, rg = (k, n, a, b, st) => `<label class="rg"><span>${n}</span><input type="range" data-set="${k}" min="${a}" max="${b}" step="${st}" value="${s[k]}"><em>${Math.round(s[k] * 100)}%</em></label>`;
  return `${topbar('Settings')}<div class="pane"><h4>Graphics</h4><div class="seg">${['low', 'medium', 'high', 'ultra'].map(q => `<button class="${s.q === q ? 'on' : ''}" data-a="setQ" data-v="${q}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div>
    <h4>Sound</h4>${rg('vol', 'Effects', 0, 1, .05)}${rg('music', 'Music', 0, 1, .05)}
    <h4>Controls</h4>${rg('sens', 'Aim sensitivity', .3, 2.5, .05)}${ck('invert', 'Invert vertical aim')}${ck('aimAssist', 'Aim slow-down over targets')}
    <h4>Gameplay</h4>${ck('slowmo', 'Slow-motion final shot')}${ck('shake', 'Screen shake')}${ck('intro', 'Level fly-in')}${ck('fps', 'Show frame rate')}
    <h4>Save</h4><p class="dim">Your progress saves on this device automatically, with a backup copy.</p><div class="row"><button class="btn ghost" data-a="exportSave">Copy save code</button><button class="btn ghost" data-a="importSave">Load save code</button><button class="btn danger" data-a="resetSave">Reset everything</button></div>
    <p class="dim small">Deadeye: 8000 · 8,000 levels · targets are machines and holograms only.</p></div>`;
};
/* ---------- modal ---------- */
function modal(html, cls = '') { const m = $('modal'); m.className = 'modal show ' + cls; m.innerHTML = `<div class="mbox"><button class="ic mx" data-a="closeModal" aria-label="Close">×</button>${html}</div>`; }
function closeModal() { const m = $('modal'); if (m) { m.className = 'modal'; m.innerHTML = ''; } }
function showPause() {
  modal(`<h2>Paused</h2><p class="dim">${esc(PLAY.L.title)}${PLAY.L.n && PLAY.mode === 'campaign' ? ' · Level ' + fmt(PLAY.L.n) : ''}</p>
    <label class="rg"><span>Aim sensitivity</span><input type="range" data-set="sens" min=".3" max="2.5" step=".05" value="${S.set.sens}"><em>${Math.round(S.set.sens * 100)}%</em></label>
    <label class="rg"><span>Effects volume</span><input type="range" data-set="vol" min="0" max="1" step=".05" value="${S.set.vol}"><em>${Math.round(S.set.vol * 100)}%</em></label>
    <div class="col"><button class="btn" data-a="resume">Resume</button><button class="btn ghost" data-a="restart">Restart</button><button class="btn ghost" data-a="quit">Quit</button></div>`, 'pause');
}
/* ---------- HUD ---------- */
function hudShow() {
  const P = PLAY, h = $('hud'); h.style.display = ''; h.className = 'hud' + (TOUCH ? ' touch' : '');
  h.innerHTML = `<div class="h-top"><div class="h-lvl"><b id="hLvl"></b><span id="hMis"></span></div><div class="h-obj" id="hObj"></div><div class="h-sc"><b id="hScore">0</b><button class="hud-btn" data-a="pause" aria-label="Pause">❚❚</button></div></div>
    <div class="h-boss" id="hBoss"></div><div id="hudMsg"></div><div id="hudFlash"></div>
    <div class="h-intro" id="hIntro"><span>${P.mode === 'campaign' ? 'LEVEL ' + fmt(P.L.n) : MODE_INFO.find(m => m.id === P.mode) ? MODE_INFO.find(m => m.id === P.mode).name.toUpperCase() : ''}</span><b>${esc(P.L.title)}</b><p>${esc(MISSIONS[P.L.mission].brief)}</p><em>Tap to skip</em></div>
    <div class="h-hint" id="hHint">${hintText()}</div>
    <div id="cancelBtn" class="h-x">✕ CANCEL</div><div id="fireBtn" class="h-x"><i></i><span>FIRE</span></div><div class="h-fps" id="hFps"></div>`;
  hudUpdate();
}
function hudHide() { const h = $('hud'); if (h) { h.style.display = 'none'; h.innerHTML = ''; } }
function hudUpdate() {
  const P = PLAY; if (!P || !$('hObj')) return; const L = P.L;
  $('hLvl').textContent = P.mode === 'campaign' ? 'LEVEL ' + fmt(L.n) : (MODE_INFO.find(m => m.id === P.mode) || { name: '' }).name.toUpperCase();
  $('hMis').textContent = P.mode === 'campaign' || P.mode === 'arena' || P.mode === 'champ' || P.mode === 'free' || P.mode === 'puzzle' ? L.title : '';
  $('hScore').textContent = fmt(P.score);
  const parts = [];
  if (P.hudExtra) parts.push(P.hudExtra);
  else if (L.mission === 'tourney') parts.push(P.round < 3 ? `ROUND ${P.round + 1}/3 · ${P.roundT < 0 ? 'next in ' + Math.ceil(-P.roundT) : Math.max(0, Math.ceil(L.roundT - P.roundT)) + ' s'} · rival ${fmt(L.rival[Math.min(2, P.round)])}` : 'FINAL');
  else if (L.mission === 'defend') parts.push(`WAVE ${Math.min(L.waves.length, P.spawnI)}/${L.waves.length} · ` + P.gens.map(g => '▮'.repeat(Math.max(0, g.hp)) + '▯'.repeat(g.max - Math.max(0, g.hp))).join(' '));
  else if (L.mission === 'switches') { const n = P.objs.filter(o => o.t.k === 'switch').length; parts.push(`NEXT SWITCH ${Math.min(n, P.nextSwitch + 1)} of ${n}`); }
  else if (!P.boss) { const r = remainingNeeded(); if (r < 99) parts.push(`${r} TARGET${r === 1 ? '' : 'S'} LEFT`); }
  if (P.ammo !== Infinity && L.ammo) parts.push(`${P.ammo} SHOT${P.ammo === 1 ? '' : 'S'}`);
  if (L.time0 && P.mode !== 'practice') parts.push(`<span class="${P.timeLeft < 10 ? 'warn' : ''}">${Math.ceil(P.timeLeft)} s</span>`);
  if (L.mission === 'balloons' && L.escapes !== undefined) parts.push(`ESCAPES ${P.escapes}/${L.escapes}`);
  const ho = $('hObj'), html = parts.join(' · '); if (ho._h !== html) { ho.innerHTML = html; ho._h = html; }
  const hb = $('hBoss'); if (P.boss) { const b = P.boss, html2 = `<b>${esc(b.B.name)}</b><div class="cores">${b.cores.map(c => `<i class="${c.alive ? '' : 'x'}"></i>`).join('')}</div><span>${'♥'.repeat(Math.max(0, P.hp))}${'♡'.repeat(3 - Math.max(0, P.hp))}</span>`; if (hb._h !== html2) { hb.innerHTML = html2; hb._h = html2; hb.style.display = ''; } } else hb.style.display = 'none';
  $('hIntro').classList.toggle('show', P.state === 'intro');
  $('hHint').classList.toggle('show', P.state === 'aim' && P.shots === 0 && (S.st.shots < 12 || L.n <= 2));
  $('hud').classList.toggle('zoom', IN.hold);
  const fb = $('fireBtn'); if (fb) fb.classList.toggle('cool', P.cd > 0);
}
/* ---------- results ---------- */
function grantRewards(res) {
  const P = PLAY, L = P.L, rows = []; let cr = 0, xp = 0; const hq = id => hqPerk(id, S.hq[id]);
  if (P.mode === 'campaign') {
    const b = S.best[L.n] || (S.best[L.n] = {}), first = !b.w;
    if (res.won) {
      const base = first ? L.cr : Math.round(L.cr * .35); rows.push([first ? 'Level cleared' : 'Replay', base]); cr += base;
      const os = b.s || 0; if (res.stars > os) { const v = Math.round(L.cr * .25 * (res.stars - os)); rows.push([`New stars +${res.stars - os}`, v]); cr += v; S.st.stars += res.stars - os; chProgress('stars', res.stars - os); if (!first) S.st.improves++; b.s = res.stars; res.newStars = true; }
      res.objs.forEach(o => { if (o.ok) { const v = Math.round(L.cr * (first ? .2 : .08)); rows.push(['Bonus: ' + o.text, v]); cr += v; } });
      if (res.core && !S.coll.includes(String(L.n))) { S.coll.push(String(L.n)); S.st.collects++; const v = Math.round((250 + L.n * .4) * (1 + hq('cases').p / 100)); rows.push(['Hidden data core', v]); cr += v; }
      if (L.boss && hq('trophy').p) { const v = Math.round(cr * hq('trophy').p / 100); rows.push(['Trophy Room bonus', v]); cr += v; }
      if (hq('control').p) { const v = Math.round(cr * hq('control').p / 100); rows.push(['Mission Control bonus', v]); cr += v; }
      xp = first ? L.xp : Math.round(L.xp * .4);
      if (first) { S.st.levels++; chProgress('levels', 1); S.mtype[L.mission] = (S.mtype[L.mission] || 0) + 1; S.env[L.world] = (S.env[L.world] || 0) + 1; if (L.time === 'night') S.st.nightLvls++; if (L.wx !== 'clear') S.st.weatherLvls++;
        if (L.mission === 'puzzle') S.st.puzzles++; if (L.mission === 'timed') S.st.timed++; if (L.mission === 'ammo') S.st.ammoLvls++; if (L.mission === 'tourney') S.st.tourn++; }
      if (L.mission === 'defend') S.st.gens += P.gens.filter(g => g.hp === g.max).length;
      if (res.acc === 100 && res.shots) { S.st.perfect++; chProgress('perfect', 1); }
      b.w = 1; if (res.score > (b.sc || 0)) { if (b.sc) res.newBest = true; b.sc = res.score; } if (!b.t || res.time < b.t) b.t = res.time; b.acc = Math.max(b.acc || 0, res.acc);
      if (L.n >= S.lvl && S.lvl < LEVEL_MAX) { S.lvl = L.n + 1; res.unlockedNext = true; const nw = WORLDS.find(w => w.unlock === S.lvl); if (nw) res.newWorld = nw; const nm = MKEYS.find(k => MISSIONS[k].unlock === S.lvl); if (nm) res.newMission = nm; }
      if (L.champ && !S.trophies.includes(L.champ)) { S.trophies.push(L.champ); S.st.champs++; const sk = 'cs' + L.champ; if (!S.owned.sk.includes(sk)) S.owned.sk.push(sk); res.champSkin = sk; }
    } else { const v = Math.round(L.cr * .08); rows.push(['Effort pay', v]); cr += v; xp = Math.round(L.xp * .15); }
  } else if (P.mode === 'endless') { const w = P.run.wave - 1; cr = w * 45 + P.run.kills * 4; xp = w * 25; rows.push([`${w} waves cleared`, w * 45], [`${P.run.kills} targets`, P.run.kills * 4]); res.rank = addRecord('endless', res.score, 'Wave ' + (w + 1)); }
  else if (P.mode === 'trial') { cr = Math.round(res.score / 30); xp = P.run.kills * 5; rows.push([`${P.run.kills} targets in 60 s`, cr]); res.rank = addRecord('trial', res.score, P.run.kills + ' targets'); }
  else if (P.mode === 'arena') { if (res.won) { cr = Math.round(L.cr * .5); xp = Math.round(L.xp * .3); S.st.arenaWins++; rows.push(['Boss rematch', cr]); } }
  else if (P.mode === 'puzzle') { const k = 'p' + L.pz, b = S.best[k] || (S.best[k] = {}); if (res.won) { const first = !b.w; if (first) { cr += 300 + L.pz * 25; S.st.puzzleMode++; rows.push(['Puzzle solved', cr]); } const os = b.s || 0; if (res.stars > os) { const v = (res.stars - os) * 80; cr += v; rows.push(['New stars', v]); b.s = res.stars; } b.w = 1; b.sc = Math.max(b.sc || 0, res.score); xp = 60; res.rank = addRecord('puzzle', res.score, 'Puzzle ' + (L.pz + 1)); } }
  else if (P.mode === 'champ') { if (res.won) { cr = Math.round(L.cr * .3); xp = Math.round(L.xp * .3); S.st.champMode++; rows.push(['Championship replay', cr]); const b = S.best[L.n] || (S.best[L.n] = {}); if (res.score > (b.sc || 0)) { b.sc = res.score; res.newBest = true; } res.rank = addRecord('champ', res.score, 'Championship ' + L.champ); } }
  else if (P.mode === 'free') { if (res.won) { cr = Math.round(L.cr * .25); xp = Math.round(L.xp * .25); rows.push(['Free Play clear', cr]); } }
  else if (P.mode === 'practice') rows.push(['Practice: no rewards', 0]);
  addCredits(cr); const up = addXP(xp); save();
  return { rows, cr, xp, up };
}
function showResults(won, why, res) {
  const P = PLAY; if (!P) return; res = res || computeResults(false); res.won = won; UI.lastRes = { won, why, mode: P.mode, n: P.L.n, stars: res.stars, acc: res.acc }; P.state = 'end'; hudHide(); if (document.pointerLockElement) document.exitPointerLock();
  const g = grantRewards(res), L = P.L, practice = P.mode === 'practice', isRun = !!res.run;
  const head = isRun ? (P.mode === 'trial' ? 'TIME!' : 'RUN OVER') : won ? (L.final ? 'DEADEYE' : L.champ && P.mode === 'campaign' ? 'CHAMPION' : 'MISSION COMPLETE') : 'MISSION FAILED';
  const next = P.mode === 'campaign' && won && L.n < LEVEL_MAX;
  const stats = isRun ? [['Score', fmt(res.score)], [P.mode === 'endless' ? 'Wave reached' : 'Targets', P.mode === 'endless' ? res.run.wave : res.run.kills], ['Accuracy', res.acc + '%'], ['Best streak', res.streak]]
    : [['Accuracy', res.acc + '%'], ['Time', res.time + ' s'], ['Hits', `${res.hits} / ${res.shots}`], ['Best streak', res.streak], ['Longest shot', res.longest + ' m'], ['Score', fmt(res.score)]];
  const sc = $('scr'); sc.style.display = ''; sc.className = 'panel scr scr-res'; UI.cur = 'res';
  sc.innerHTML = `<div class="res ${won ? 'win' : 'lose'}"><div class="rs-k">${P.mode === 'campaign' ? 'LEVEL ' + fmt(L.n) : esc(L.title)}</div><h1>${head}</h1>${why ? `<p class="why">${esc(why)}</p>` : ''}
    ${!isRun && won && !practice ? `<div class="bigstars">${[0, 1, 2].map(i => `<i class="${i < res.stars ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</i>`).join('')}</div>` : ''}
    ${res.newBest ? '<div class="nb">NEW BEST SCORE</div>' : ''}${res.rank === 0 ? '<div class="nb">NEW TOP SCORE ON THIS DEVICE</div>' : ''}
    <div class="rgrid">${stats.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
    ${res.objs && res.objs.length && !isRun ? `<div class="robj">${res.objs.map(o => `<div class="${o.ok ? 'ok' : ''}">${o.ok ? '✔' : '✕'} ${esc(o.text)}</div>`).join('')}</div>` : ''}
    <div class="rrows">${g.rows.map(([a, b]) => `<div><span>${esc(a)}</span>${b ? `<b>+${fmt(b)}</b>` : ''}</div>`).join('')}</div>
    <div class="rtot"><span>Credits</span><b id="crCount">0</b><span>XP</span><b>+${fmt(g.xp)}</b></div>
    ${res.champSkin ? `<div class="excl">Trophy won! Exclusive skin unlocked: <b>${esc(SKINBY[res.champSkin].name)}</b></div>` : ''}
    ${res.newWorld ? `<div class="excl">New world unlocked: <b>${esc(res.newWorld.name)}</b></div>` : ''}${res.newMission ? `<div class="excl">New mission type: <b>${esc(MISSIONS[res.newMission].name)}</b></div>` : ''}
    <div class="row">${next ? `<button class="btn" data-a="nextLvl">Next level ›</button>` : ''}<button class="btn ${next ? 'ghost' : ''}" data-a="retry">${won ? 'Play again' : 'Retry'}</button><button class="btn ghost" data-a="leave">${P.mode === 'campaign' ? 'Map' : 'Menu'}</button></div></div>`;
  let c = 0; const tgt = g.cr, step = Math.max(1, Math.ceil(tgt / 40)), iv = setInterval(() => { c = Math.min(tgt, c + step); const el = $('crCount'); if (!el) return clearInterval(iv); el.textContent = '◆ ' + fmt(c); if (c % (step * 4) === 0) SFX('coin'); if (c >= tgt) clearInterval(iv); }, 30);
  if (won && !isRun && !practice) setTimeout(() => { for (let i = 0; i < res.stars; i++) setTimeout(() => SFX('star'), i * 250); }, 300);
  const ar = achReady(); if (ar > (UI.lastAch || 0)) toast(`${ar} achievement${ar > 1 ? 's' : ''} ready to claim`, 'Open Achievements to collect', '#ffd23f'); UI.lastAch = ar;
}
function leavePlay() { FX2.pops = []; FX2.marks = []; LOOP.ovClear = null; const P = PLAY; if (P) { P.proj.forEach(pr => pr.trail.live = false); P.ended = true; } PLAY = null; IN.hold = false; hudHide(); if (G.vm) { G.cam.remove(G.vm); dropDyn(G.vm); G.vm = null; } closeModal(); if (document.pointerLockElement) document.exitPointerLock(); }
function playCampaign(n) { closeAllScreens(); UI.last = { k: 'camp', n }; startLevel(JSON.parse(JSON.stringify(level(n))), 'campaign'); }
function runMode(id, opt) { UI.last = { k: 'mode', id, opt }; startMode(id, opt); }
/* ---------- actions ---------- */
Object.assign(ACT, {
  nav: v => { if (v === 'campaign') UI.mapCh = chapterOf(Math.min(S.lvl, LEVEL_MAX)); go(v); },
  playNext: () => playCampaign(Math.min(S.lvl, LEVEL_MAX)),
  claimCh: v => { const [k, i] = v.split(':'), slot = S[k], c = slot.list[+i]; if (!c || slot.done[i] || (slot.prog[i] || 0) < c.g) return; slot.done[i] = 1; addCredits(c.cr); addXP(c.xp); S.st[k === 'daily' ? 'dailies' : 'weeklies']++; SFX('buy'); toast('Challenge complete', `+${fmt(c.cr)} credits · +${c.xp} XP`, '#ffd23f'); save(); render(); },
  ch: v => { if (+v > chapterOf(Math.min(S.lvl, LEVEL_MAX))) return toast('Chapter locked', 'Clear the chapter before it first.'); UI.mapCh = +v; render(); },
  chPrev: () => { UI.mapCh = Math.max(1, UI.mapCh - 1); render(); }, chNext: () => ACT.ch(UI.mapCh + 1),
  lvl: v => { if (+v > S.lvl) return toast('Locked', 'Clear level ' + fmt(S.lvl) + ' to move on.'); SFX('click'); briefing(+v); },
  playLvl: v => playCampaign(+v),
  practiceLvl: v => { closeAllScreens(); runMode('practice', { n: +v }); },
  mode: v => modePicker(v),
  endlessGo: v => runMode('endless', { arena: v }), trialGo: v => runMode('trial', { arena: v }), arenaGo: v => runMode('arena', { n: +v }),
  practiceGo: () => runMode('practice', { n: +($('prN') || { value: 1 }).value }),
  puzzleGo: v => { const i = +v; if (i > 0 && !(S.best['p' + (i - 1)] || {}).w) return toast('Locked', 'Solve the puzzle before it first.'); runMode('puzzle', { i }); },
  champGo: v => runMode('champ', { n: +v }),
  freeGo: () => runMode('free', { world: $('fpWorld').value, time: $('fpTime').value, wx: $('fpWeather').value, mission: $('fpMission').value, d: +$('fpD').value / 100 }),
  eqTab: v => { UI.eqTab = v; UI.eqSel = null; render(); }, eqSel: v => { UI.eqSel = v; SFX('click'); render(); },
  equip: v => { const [cat, id] = v.split(':'); if (!S.owned[cat].includes(id)) return; S.eq[cat] = id; SFX('click'); save(); render(); },
  eqProfile: () => { UI.eqTab = 'av'; UI.eqSel = null; go('equip'); },
  shopTab: v => { UI.shopTab = v; UI.shopSel = null; render(); }, shopSel: v => { UI.shopSel = v; SFX('click'); render(); },
  dealGo: () => { const d = dealOf(); if (d) { UI.shopTab = d.cat; UI.shopSel = d.id; render(); } },
  buy: v => { const [cat, id] = v.split(':'), it = CATS[cat].list().find(x => x.id === id); if (!it || S.owned[cat].includes(id) || it.champ) return;
    if (cat === 'bl' && S.lvl < it.lvl) return toast('Locked', 'Reach level ' + fmt(it.lvl)); if (cat === 'ar' && S.lvl < WBY[it.w].unlock) return toast('Locked', 'Reach ' + WBY[it.w].name);
    const pr = priceOf(cat, it); if (!spend(pr)) { SFX('wrong'); return toast('Not enough credits', `You need ${fmt(pr - S.credits)} more.`); }
    S.owned[cat].push(id); if (cat !== 'ar') S.eq[cat] = id; SFX('buy'); toast('Purchased', it.name + (cat !== 'ar' ? ' — equipped' : ''), rarityOf(it).c); save(); render(); },
  hqSel: v => { UI.hqSel = +v; render(); },
  hqUp: v => { const lv = S.hq[v]; if (lv >= 5) return; const c = HQ_COST[lv + 1]; if (!spend(c)) { SFX('wrong'); return toast('Not enough credits', `You need ${fmt(c - S.credits)} more.`); } S.hq[v]++; SFX('unlock'); toast('Upgraded', HQ_ROOMS.find(r => r.id === v).name + ' level ' + S.hq[v]); save(); MENU.kind = null; render(); },
  hqLight: v => { const L_ = HQ_LIGHTS.find(l => l[0] === v); if (!S.hq.ownLight.includes(v)) { if (!spend(L_[2])) { SFX('wrong'); return toast('Not enough credits'); } S.hq.ownLight.push(v); SFX('buy'); } S.hq.light = v; save(); MENU.kind = null; render(); },
  hqFurn: v => { const i = HQ_FURN.findIndex(f => f[0] === v); if (!S.hq.ownFurn.includes(v)) { if (S.hq.decor < i) return toast('Locked', 'Upgrade the Lounge to level ' + i); if (!spend(HQ_FURN[i][2])) { SFX('wrong'); return toast('Not enough credits'); } S.hq.ownFurn.push(v); SFX('buy'); } S.hq.furn = v; save(); MENU.kind = null; render(); },
  hqPractice: () => { const n = Math.min(S.lvl, LEVEL_MAX); runMode('practice', { n: Math.max(1, n - rng(Date.now()).i(0, Math.min(n - 1, hqPerk('practice', S.hq.practice).n * 20))) }); },
  achTab: v => { UI.achTab = v; render(); }, achF: v => { UI.achF = v; render(); },
  claim: v => { const a = ACHBY[v]; if (!a || S.ach[v] || a.v(S) < a.goal) return; S.ach[v] = Date.now(); const c = Math.round(a.cr * (1 + hqPerk('wall', S.hq.wall).p / 100)); addCredits(c); if (a.title && !S.titles.includes(a.title)) S.titles.push(a.title); SFX('buy'); toast('Achievement: ' + a.name, `+${fmt(c)} credits${a.title ? ' · title "' + titleName(a.title) + '"' : ''}`, '#ffd23f'); save(); render(); },
  titleEq: v => { if (!S.titles.includes(v)) return toast('Locked', 'Earn it from an achievement.'); S.eq.title = v; save(); render(); },
  lbTab: v => { UI.lbTab = v; render(); },
  setQ: v => { setQuality(v); MENU.kind = null; render(); },
  rename: () => { const n = prompt('Agent name (up to 16 letters)', S.name); if (n && n.trim()) { S.name = n.trim().slice(0, 16); save(); render(); } },
  exportSave: () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); try { navigator.clipboard.writeText(code); toast('Save code copied', 'Keep it somewhere safe.'); } catch (e) { prompt('Copy this save code', code); } },
  importSave: () => { const code = prompt('Paste a save code'); if (!code) return; try { const s = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!s || typeof s !== 'object' || !s.st) throw 0; localStorage.setItem(SAVE_KEY, JSON.stringify({ d: JSON.stringify(s), c: sum32(JSON.stringify(s)) })); loadSave(); save(); toast('Save loaded'); go('home'); } catch (e) { toast('That code did not work', 'Nothing was changed.'); } },
  resetSave: () => modal(`<h2>Reset everything?</h2><p>All levels, credits, blasters and achievements on this device will be erased. This can't be undone.</p><div class="row"><button class="btn ghost" data-a="closeModal">Keep my save</button><button class="btn danger" data-a="resetConfirm">Erase</button></div>`),
  resetConfirm: () => { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_BAK); S = defSave(); rollChallenges('daily'); rollChallenges('weekly'); save(); closeModal(); go('home'); toast('Save reset'); },
  closeModal: () => { if (PLAY && PLAY.state === 'paused') return resumeGame(); closeModal(); },
  pause: () => pauseGame(), resume: () => resumeGame(),
  restart: () => ACT.retry(), quit: () => ACT.leave(),
  nextLvl: () => { const n = PLAY.L.n + 1; leavePlay(); playCampaign(n); },
  retry: () => { const l = UI.last; leavePlay(); closeAllScreens(); if (!l) return go('home'); if (l.k === 'camp') playCampaign(l.n); else runMode(l.id, l.opt); },
  leave: () => { const camp = PLAY && PLAY.mode === 'campaign'; leavePlay(); music('menu'); if (camp) ACT.nav('campaign'); else go(UI.last && UI.last.k === 'mode' ? 'modes' : 'home'); },
});
function bindUI() {
  const ui = $('ui');
  ui.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = ACT[b.dataset.a]; if (f) { e.preventDefault(); audioInit(); f(b.dataset.v, b); } });
  ui.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.set; if (!k) return; const el = e.target; S.set[k] = el.type === 'checkbox' ? el.checked : +el.value; if (el.nextElementSibling && el.nextElementSibling.tagName === 'EM') el.nextElementSibling.textContent = Math.round(S.set[k] * 100) + '%'; audioVol(); saveSoon(); });
  ui.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.set; if (k) { if (k === 'music') { const m = AU.musKind; AU.musKind = null; music(m || 'menu'); } save(); } });
  addEventListener('pointerdown', () => audioInit(), { once: false, passive: true });
  // keyboard on a computer: Esc closes / goes back, Enter presses the main button of a popup
  addEventListener('keydown', e => {
    if (e.repeat || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox')) return;
    const m = $('modal'), open = m && m.classList.contains('show');
    if (PLAY && PLAY.state !== 'paused' && PLAY.state !== 'end') return;
    if (e.code === 'Escape' && !(PLAY && PLAY.state === 'end')) { if (open) { ACT.closeModal(); e.preventDefault(); } else if (!PLAY && UI.cur && UI.cur !== 'home') { go('home'); e.preventDefault(); } }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && open) { const bs = [...m.querySelectorAll('.btn:not(.ghost):not([disabled])')]; const b = bs[bs.length - 1]; if (b) { e.preventDefault(); b.click(); } }
  });
}
/* ---------- the 3D behind the menus ---------- */
const MENU = { kind: null, t: 0, yaw: 0, pitch: 0, drag: null, model: null, modelKey: '', focus: 0, L: null, auto: true };
function bindStage(el) {
  if (!el) return;
  el.addEventListener('pointerdown', e => { MENU.drag = { x: e.clientX, y: e.clientY }; MENU.auto = false; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!MENU.drag) return; MENU.yaw += (e.clientX - MENU.drag.x) * .01; MENU.pitch = cl(MENU.pitch + (e.clientY - MENU.drag.y) * .006, -.5, .6); MENU.drag = { x: e.clientX, y: e.clientY }; });
  const up = () => { MENU.drag = null; setTimeout(() => MENU.auto = true, 2500); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function menuScene(kind) {
  if (MENU.kind === kind) return; MENU.kind = kind; MENU.yaw = 0; MENU.hqA = undefined; MENU.pitch = 0; MENU.model = null; MENU.modelKey = '';
  if (G.vm) { G.cam.remove(G.vm); G.vm = null; }
  if (kind === 'home') {
    const n = Math.min(S.lvl, LEVEL_MAX), L = JSON.parse(JSON.stringify(level(n))); MENU.L = L; buildWorld(L);
    const r = rng(L.seed);
    L.targets.slice(0, 8).forEach(t => { const m = t.k === 'drone' ? droneModel(t, r) : t.k === 'holo' ? holoModel(t, r) : t.k === 'balloon' ? balloonModel(t) : robotModel(t, r); m.position.set(t.x, t.y, t.z); m.rotation.y = Math.atan2(-t.x, -t.z) + PI; G.world.add(m);
      const ph = r.r(0, TAU); anim(m, (o, tt) => { if (t.k === 'drone') { o.position.y = t.y + Math.sin(tt + ph) * .8; o.userData.rotors && o.userData.rotors.forEach(p => p.rotation.y += .6); } else o.rotation.y += Math.sin(tt * .3 + ph) * .002; }); });
    G.cam.fov = 55; G.cam.updateProjectionMatrix();
  }
  if (kind === 'show') {
    clearWorld(); MAT_STD = true; G.r.toneMapping = THREE.ACESFilmicToneMapping; G.scene.background = new THREE.Color('#070b14'); G.scene.fog = new THREE.FogExp2('#070b14', .035); makeEnvMap('#0a1424', '#1c2a40', '#37f0ff'); G.r.toneMappingExposure = 1.1;
    G.sun.color.set('#ffffff'); G.sun.intensity = 1.6; G.sun.position.set(3, 6, 4); G.sun.target.position.set(0, 0, 0); G.hemi.intensity = .5; G.hemi.color.set('#9fd8ff'); G.hemi.groundColor.set('#101820');
    const fl = M('cyl', mat('#141c28', { metalness: .7, roughness: .3 }), 0, -.62, 0, 1.6, .08, 1.6); fl.receiveShadow = true; G.world.add(fl);
    const rg = M('tor', glowMat('#37f0ff', .9), 0, -.57, 0, 1.6, 1.6, .5, PI / 2); G.world.add(rg); anim(rg, (o, t) => o.material.emissiveIntensity = .8 + Math.sin(t * 2) * .3);
    for (let i = 0; i < 3; i++) { const p = new THREE.PointLight(['#37f0ff', '#ff3df0', '#ffd23f'][i], 1.2, 12); p.position.set(Math.cos(i * 2.1) * 3, 1.5, Math.sin(i * 2.1) * 3); G.world.add(p); }
    const back = M('plane', new THREE.MeshBasicMaterial({ map: gridTex('#13324a'), fog: true }), 0, 2, -6, 40, 20); back.material.map.repeat.set(20, 10); G.world.add(back);
    G.cam.fov = 40; G.cam.updateProjectionMatrix(); G.cam.position.set(0, .35, 3.6); G.cam.rotation.set(0, 0, 0); G.cam.lookAt(0, .05, 0);
  }
  if (kind === 'hq') buildHQ();
}
function showroomModel() {
  if (MENU.kind !== 'show') return; const cat = UI.cur === 'shop' ? UI.shopTab : UI.eqTab, id = UI.cur === 'shop' ? UI.shopSel : UI.eqSel;
  let bl = S.eq.bl, sk = S.eq.sk, ch = S.eq.ch; if (cat === 'bl') bl = id; if (cat === 'sk') sk = id; if (cat === 'ch') ch = id;
  const key = bl + sk + ch; if (key === MENU.modelKey) return; MENU.modelKey = key;
  if (MENU.model) { G.world.remove(MENU.model); dropDyn(MENU.model); }
  const m = blasterModel(BBY[bl], sk, ch), len = m.userData.len, piv = new THREE.Group(); m.position.x = -len * .05; piv.add(m); piv.scale.setScalar(2.1 / len); G.world.add(piv); MENU.model = piv;
}
const FURN_COL = { f0: ['#5a6270', '#2a2e36'], f1: ['#7a6a58', '#3a342c'], f2: ['#3a2a20', '#c8a878'], f3: ['#1a1030', '#ff3df0'], f4: ['#e8eef5', '#8aa0b8'], f5: ['#e8b923', '#2a1c10'] };
function buildHQ() {
  clearWorld(); MAT_STD = true; G.r.toneMapping = THREE.ACESFilmicToneMapping; const lc = (HQ_LIGHTS.find(l => l[0] === S.hq.light) || HQ_LIGHTS[0])[1], fc = FURN_COL[S.hq.furn] || FURN_COL.f0;
  G.scene.background = new THREE.Color('#05080e'); G.scene.fog = new THREE.FogExp2('#05080e', .02); makeEnvMap('#0a1018', '#1a2230', lc); G.r.toneMappingExposure = 1.05;
  G.sun.intensity = .6; G.sun.position.set(10, 30, 10); G.sun.target.position.set(0, 0, 0); G.hemi.intensity = .55; G.hemi.color.set(mixCol(lc, '#ffffff', .6)); G.hemi.groundColor.set('#10141c');
  const fl = M('cyl', mat('#1c222c', { metalness: .4, roughness: .5, map: panelTex() }), 0, -.05, 0, 26, .1, 26); fl.material.map.repeat && fl.material.map.repeat.set(8, 8); fl.receiveShadow = true; G.world.add(fl);
  const wall = M('cyl', new THREE.MeshStandardMaterial({ color: '#2a323e', metalness: .5, roughness: .6, side: THREE.BackSide, map: panelTex() }), 0, 5, 0, 26, 10.2, 26); G.world.add(wall);
  G.world.add(M('tor', glowMat(lc, 1.1), 0, 9.6, 0, 24.6, 24.6, 3, PI / 2)); G.world.add(M('tor', glowMat(lc, .7), 0, .12, 0, 24.6, 24.6, 1.5, PI / 2));
  const cl_ = new THREE.PointLight(lc, 1.6, 40); cl_.position.set(0, 8, 0); G.world.add(cl_);
  const holo = M('cyl', new THREE.MeshBasicMaterial({ color: lc, transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 2.5, 0, 2.2, 5, 2.2); G.world.add(holo);
  const globe = M('sph', new THREE.MeshBasicMaterial({ color: lc, wireframe: true }), 0, 2.6, 0, 1.6, 1.6, 1.6); G.world.add(anim(globe, (o, t) => { o.rotation.y = t * .4; }));
  G.world.add(M('cyl', mat(fc[1], { metalness: .6, roughness: .3 }), 0, .3, 0, 2.8, .6, 2.8));
  HQ_ROOMS.forEach((rm, i) => {
    const a = i / 8 * TAU + PI / 8, g = new THREE.Group(), lv = S.hq[rm.id]; g.position.set(Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5); g.rotation.y = a + PI; G.world.add(g);
    g.add(M('cyl', mat('#2a323e', { metalness: .6, roughness: .35 }), 0, .15, 0, 3.4, .3, 3.4)); g.add(M('tor', glowMat(lv ? lc : '#3a4250', lv ? 1.4 : .4), 0, .31, 0, 3.4, 3.4, 1.2, PI / 2));
    for (let k = 0; k < 5; k++) g.add(M('box', k < lv ? glowMat(lc, 2) : mat('#20262f'), -.8 + k * .4, .32, 1.62, .28, .05, .1));
    const B = (c, x, y, z, sx, sy, sz, rx = 0, ry = 0) => { const m = M('box', mat(c, { metalness: .5, roughness: .4 }), x, y, z, sx, sy, sz, rx, ry); m.castShadow = true; g.add(m); return m; };
    switch (rm.id) {
      case 'display': { B('#2a2e36', 0, 1.6, -1.2, 3, 3, .2); const own = S.owned.bl.slice(-Math.min(hqPerk('display', lv).n, 6)); own.forEach((id, k) => { const m = blasterModel(BBY[id], S.eq.sk, null); m.scale.setScalar(.9 / m.userData.len); m.position.set(-.9 + (k % 2) * 1.8 * .5 + (k % 2 ? .5 : 0), .7 + Math.floor(k / 2) * .8, -1); m.rotation.y = 0; g.add(m); }); break; }
      case 'trophy': { const n = Math.min(10, S.trophies.length + S.bosses.length); for (let k = 0; k < Math.max(1, n); k++) { const x = -1 + (k % 5) * .5, z = -.6 + Math.floor(k / 5) * .8; B('#3a4250', x, .5, z, .35, .4, .35); if (k < n) { const cup = M('cyl', mat(k < S.trophies.length ? '#ffd23f' : '#c0c8d8', { metalness: 1, roughness: .2 }), x, .95, z, .2, .35, .2); g.add(cup); g.add(M('sph', mat('#ffd23f', { metalness: 1, roughness: .2 }), x, 1.2, z, .18, .12, .18)); } } break; }
      case 'practice': { for (let k = 0; k <= lv; k++) { const t = { r: .45, k: 'robot' }, m = robotModel(t, rng(k)); m.position.set(-1 + k * .5, .3, -.8 + (k % 2) * .5); g.add(m); } B('#5a4a32', 0, .5, 1, 2.4, .2, .4); break; }
      case 'control': { for (let k = 0; k < lv + 2; k++) { const sc = M('plane', new THREE.MeshBasicMaterial({ map: gridTex(lc), color: '#ffffff' }), -1.2 + k * (2.4 / Math.max(1, lv + 1)), 1.6 + (k % 2) * .5, -1.3, .9, .6); g.add(sc); } B('#2a2e36', 0, .7, -.6, 2.6, .1, .8); break; }
      case 'cases': { const n = Math.min(10, Math.max(2, S.coll.length)); for (let k = 0; k < Math.min(n, 2 + lv * 2); k++) { const x = -1.1 + (k % 4) * .73, z = -.5 + Math.floor(k / 4) * .9; B('#20262f', x, .45, z, .5, .3, .5); g.add(M('box', new THREE.MeshPhysicalMaterial({ color: '#bfe8ff', transparent: true, opacity: .25, roughness: 0 }), x, .9, z, .5, .6, .5)); if (k < S.coll.length) g.add(M('box', glowMat('#5affd2', 2.2), x, .9, z, .2, .2, .2, .6, .6)); } break; }
      case 'decor': { B(fc[0], 0, .55, -.6, 2.4, .5, .8); B(fc[0], 0, 1, -1, 2.4, .9, .2); B(fc[0], -1.1, .75, -.6, .2, .4, .8); B(fc[0], 1.1, .75, -.6, .2, .4, .8); B(fc[1], 0, .45, .6, 1, .1, .6); if (lv >= 2) g.add(M('sph', glowMat(lc, 1.8), 1.2, 1.4, .6, .25, .25, .25)); if (lv >= 4) B('#2a5a2a', -1.2, .7, .7, .3, .8, .3); break; }
      case 'wall': { B('#1a2028', 0, 1.6, -1.3, 3, 2.6, .15); const n = Math.min(30, Object.keys(S.ach).length); for (let k = 0; k < n; k++) g.add(M('box', mat(k % 5 ? '#c0c8d8' : '#ffd23f', { metalness: 1, roughness: .25 }), -1.25 + (k % 6) * .5, .6 + Math.floor(k / 6) * .45 + .3, -1.2, .36, .28, .04)); break; }
      case 'upgrade': { B('#3a414d', 0, .6, -.4, 2.4, .1, 1); B('#2a2e36', -1, .3, -.4, .15, .55, .9); B('#2a2e36', 1, .3, -.4, .15, .55, .9); const m = blasterModel(BBY[S.eq.bl], S.eq.sk, null); m.scale.setScalar(1.3 / m.userData.len); m.position.set(0, .8, -.4); g.add(m); for (let k = 0; k < lv; k++) { const arm = B('#8a94a3', -1 + k * .5, 1.3, -.9, .08, .8, .08, .4); } break; }
    }
  });
  MENU.focus = UI.hqSel; G.cam.fov = 55; G.cam.updateProjectionMatrix();
}
// keep the 3D subject centred in the visible stage (not under the drawer)
function stageOffset() {
  const st = (MENU.kind === 'show' || MENU.kind === 'hq') && UI.cur && $('stage');
  if (!st) { if (G.cam.view && G.cam.view.enabled) { G.cam.clearViewOffset(); } return; }
  const r = st.getBoundingClientRect(), W = G.viewW, H = G.viewH, dx = (r.left + r.width / 2) - W / 2, dy = (r.top + r.height / 2) - H / 2;
  if (!G.cam.view || Math.abs(G.cam.view.offsetX + dx) > .5 || Math.abs(G.cam.view.offsetY + dy) > .5 || G.cam.view.fullWidth !== W || G.cam.view.fullHeight !== H) G.cam.setViewOffset(W, H, -dx, -dy, W, H);
}
function menuStep(dt) {
  MENU.t += dt; const t = MENU.t;
  if (MENU.kind === 'home' && MENU.L) { const L = MENU.L, mid = (L.dist[0] + L.dist[1]) / 2; G.cam.position.set(Math.sin(t * .05) * 6, L.perchH + 3 + Math.sin(t * .11) * 1.5, 8); G.cam.lookAt(Math.sin(t * .07) * mid * .35, L.perchH * .4 + 3, -mid); }
  if (MENU.kind === 'show' && MENU.model) { if (MENU.auto) MENU.yaw += dt * .5; MENU.model.rotation.set(MENU.pitch, MENU.yaw, 0); MENU.model.position.y = Math.sin(t * 1.3) * .03; }
  if (MENU.kind === 'hq') { const tgt = MENU.focus / 8 * TAU + PI / 8; if (MENU.hqA === undefined) MENU.hqA = tgt; let d = tgt - MENU.hqA; d = Math.atan2(Math.sin(d), Math.cos(d)); MENU.hqA += d * Math.min(1, dt * 2.5); if (MENU.auto) MENU.yaw = lp(MENU.yaw, 0, Math.min(1, dt * 1.5));
    const a = MENU.hqA - MENU.yaw * .6; G.cam.position.set(Math.sin(a) * 3.2, 3.6 - MENU.pitch * 2.5, Math.cos(a) * 3.2); G.cam.lookAt(Math.sin(a) * 9.5, .9 + MENU.pitch * 2, Math.cos(a) * 9.5); }
  stageOffset();
}
