  /* ============================================================================================================
     Menus for the long game: the profile bar and tiles on the title page, and one overlay with Missions, Modes,
     Challenges, Wardrobe, Garage, Districts, Collection, Achievements and Profile. Built from the same data the
     game runs on (12-meta-data.js) and the same save (S), so everything here is live, not a picture.
     ============================================================================================================ */
  const META_CSS = `
svg.ic{width:1em;height:1em;display:inline-block;vertical-align:-.16em;overflow:visible}
.wp-bar{display:flex;align-items:center;gap:10px;width:min(520px,100%);margin:0 auto clamp(8px,1.8vh,14px);background:rgba(16,18,24,.86);border:3px solid #14161c;border-radius:16px;padding:6px 10px;cursor:pointer;box-shadow:0 4px 0 #14161c;text-align:left;color:#fff;font-family:Nunito,sans-serif}
.wp-ring{position:relative;flex:none;width:46px;height:46px}.wp-ring svg{position:absolute;inset:0;transform:rotate(-90deg)}.wp-ring b{position:absolute;inset:0;display:grid;place-items:center;font:400 19px 'Lilita One',sans-serif;color:#ffd23f}
.wp-mid{flex:1;min-width:0}.wp-t{font:400 15px 'Lilita One',sans-serif;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wp-t i{font-style:normal;color:#ffd23f}
.wp-x{height:8px;border-radius:5px;background:#2a2e38;overflow:hidden;margin:4px 0 2px}.wp-x u{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#ff8a3d)}.wp-s{font-weight:800;font-size:10.5px;color:#aab2c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wp-cash{flex:none;font:400 20px 'Lilita One',sans-serif;color:#7ad957}
.wt-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:clamp(10px,2vh,16px)}
.wt-tile{position:relative;background:linear-gradient(#323846,#232730);border:3px solid #14161c;border-radius:14px;box-shadow:0 4px 0 #14161c;color:#fff;padding:6px 2px 5px;cursor:pointer;font:400 13px 'Lilita One',sans-serif;letter-spacing:.03em;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0}
.wt-tile:active{transform:translateY(3px);box-shadow:0 1px 0 #14161c}.wt-tile .ic{font-size:22px;line-height:1.1;filter:drop-shadow(0 2px 0 #14161c)}.wt-tile .lb{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.wt-tile .sb{font:800 9.5px Nunito,sans-serif;color:#aab2c0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.wt-tile .bd{position:absolute;top:-8px;right:-6px;min-width:20px;height:20px;border-radius:10px;background:#ff3b3b;border:2px solid #14161c;font:400 12px 'Lilita One',sans-serif;display:grid;place-items:center;padding:0 4px;animation:wtBd 1s ease-in-out infinite}
@keyframes wtBd{50%{transform:scale(1.15)}}
#wcMeta{position:fixed;inset:0;z-index:50;display:flex;justify-content:center;align-items:stretch;padding:calc(10px + env(safe-area-inset-top)) 10px calc(8px + env(safe-area-inset-bottom));background:radial-gradient(ellipse at 50% 30%,rgba(24,28,44,.9),rgba(8,8,12,.97));font-family:Nunito,sans-serif;color:#fff}
#wcMeta[hidden]{display:none}
.wm-tabs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:8px 0 6px;padding-bottom:4px}.wm-tabs::-webkit-scrollbar{display:none}
.wm-tab{flex:none;background:#2e333e;border:3px solid #14161c;border-radius:11px;color:#cfd5df;font:400 14px 'Lilita One',sans-serif;padding:5px 10px;cursor:pointer;box-shadow:0 3px 0 #14161c;position:relative}
.wm-tab.on{background:#ffd23f;color:#14161c}.wm-tab .bd{position:absolute;top:-7px;right:-5px;background:#ff3b3b;color:#fff;border:2px solid #14161c;border-radius:9px;font-size:11px;padding:0 5px}
.wm-body{flex:1;min-height:0;overflow:auto;padding:2px 2px 18px;-webkit-overflow-scrolling:touch}
.wm-h{font:400 18px 'Lilita One',sans-serif;color:#ffd23f;margin:12px 2px 6px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.wm-h small{font:800 11px Nunito,sans-serif;color:#aab2c0}
.wm-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:9px}
.wm-c{position:relative;background:#262a34;border:3px solid #14161c;border-radius:14px;padding:9px 10px;box-shadow:0 4px 0 #14161c;display:flex;flex-direction:column;gap:5px;min-width:0}
.wm-c.lock{opacity:.55}.wm-c.done{border-color:#3c7a2c}.wm-c.hot{border-color:#ffd23f;box-shadow:0 4px 0 #14161c,0 0 16px rgba(255,210,63,.35)}
.wm-row{display:flex;align-items:center;gap:8px;min-width:0}.wm-n{font:400 16px 'Lilita One',sans-serif;line-height:1.1;min-width:0}.wm-t{font-weight:700;font-size:12px;color:#aab2c0;line-height:1.3}
.wm-chip{flex:none;font:400 11px 'Lilita One',sans-serif;padding:2px 7px;border-radius:7px;background:#14161c;color:var(--c,#ffd23f);letter-spacing:.04em}
.wm-p{height:9px;border-radius:5px;background:#14161c;overflow:hidden}.wm-p u{display:block;height:100%;background:linear-gradient(90deg,var(--c,#ffd23f),#fff3);transition:width .4s}
.wm-rw{font:400 14px 'Lilita One',sans-serif;color:#7ad957;white-space:nowrap}.wm-rw i{font-style:normal;color:#ffd23f;margin-left:6px}
.wm-b{border:3px solid #14161c;border-radius:10px;padding:5px 12px;font:400 15px 'Lilita One',sans-serif;color:#fff;background:#5fbf3f;cursor:pointer;box-shadow:0 3px 0 #14161c;white-space:nowrap}
.wm-b.blue{background:#4a90e2}.wm-b.gray{background:#596170;cursor:default}.wm-b.dark{background:#14161c;color:#7ad957;cursor:default}.wm-b.gold{background:linear-gradient(#ffe27a,#f0a81e);color:#14161c}.wm-b.red{background:#e0453a}
.wm-b.claim{animation:wmPulse .9s ease-in-out infinite}@keyframes wmPulse{50%{transform:scale(1.07)}}
.wm-c.pop{animation:wmPop .6s cubic-bezier(.3,1.6,.5,1)}@keyframes wmPop{30%{transform:scale(1.05);background:#4a4020}}
.wm-coin{position:fixed;z-index:80;width:18px;height:18px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff6b0,#ffd23f 45%,#c8961e);border:2px solid #14161c;pointer-events:none}
.wm-fest{background:linear-gradient(135deg,color-mix(in srgb,var(--c) 30%,#1a1d24),#1a1d24);border:3px solid var(--c);border-radius:14px;padding:9px 12px;margin:6px 0}
.wm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.wm-it{position:relative;background:#262a34;border:3px solid var(--r,#14161c);border-radius:12px;padding:6px 5px;display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;box-shadow:0 3px 0 #14161c;min-width:0}
.wm-it.on{background:#3a3420;outline:3px solid #ffd23f}.wm-it canvas{width:84px;height:84px}.wm-it .nm{font:400 12.5px 'Lilita One',sans-serif;text-align:center;line-height:1.05;max-width:100%}.wm-it .pr{font:800 10.5px Nunito,sans-serif;color:#aab2c0;text-align:center}
.wm-it .rr{position:absolute;top:3px;left:4px;font:400 9px 'Lilita One',sans-serif;color:var(--r);letter-spacing:.05em}.wm-it.lk canvas{filter:grayscale(1) brightness(.6)}
.wm-doll{display:flex;gap:10px;align-items:center;background:#1a1d24;border:3px solid #14161c;border-radius:14px;padding:6px 10px;margin-bottom:4px}
.wm-doll canvas{width:150px;height:170px;flex:none;touch-action:none;cursor:grab;background:radial-gradient(circle at 50% 70%,#3a4050,#1a1d24 70%);border-radius:10px}
.wm-sw{display:flex;flex-wrap:wrap;gap:6px}.wm-sw button{width:34px;height:34px;border-radius:50%;border:3px solid #14161c;cursor:pointer;position:relative;box-shadow:0 2px 0 #14161c}.wm-sw button.on{outline:3px solid #ffd23f}.wm-sw button.lk::after{content:'';position:absolute;inset:0;background:url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Crect%20x%3D%2210%22%20y%3D%221%22%20width%3D%224%22%20height%3D%223%22%20rx%3D%221%22%20fill%3D%22%23cfd5df%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2213.5%22%20r%3D%229%22%20fill%3D%22%23fff%22%2F%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2213.5%22%20r%3D%229%22%20fill%3D%22none%22%20stroke%3D%22%23ff8a3d%22%20stroke-width%3D%222.2%22%2F%3E%3Cpath%20d%3D%22M12%2013.5V8M12%2013.5l3.5%202%22%20stroke%3D%22%2314161c%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E') center/16px no-repeat}
.wm-car{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.wm-car canvas{width:200px;height:96px;background:#f3ead8;border-radius:10px;border:3px solid #14161c}
.wm-sl{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}.wm-sl button{background:#2e333e;border:3px solid #14161c;border-radius:10px;color:#fff;font:400 13px 'Lilita One',sans-serif;padding:4px 9px;cursor:pointer}.wm-sl button.on{background:#ffd23f;color:#14161c}
.wm-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}.wm-st div{background:#1a1d24;border-radius:10px;padding:5px 9px;font-weight:800;font-size:11px;color:#aab2c0}.wm-st b{display:block;font:400 18px 'Lilita One',sans-serif;color:#fff}
.wm-tg{display:flex;align-items:center;justify-content:space-between;background:#1a1d24;border-radius:10px;padding:7px 10px;font-weight:800;font-size:13px;margin-bottom:6px}
.wm-tg button{width:54px;height:28px;border-radius:14px;border:3px solid #14161c;background:#596170;position:relative;cursor:pointer}.wm-tg button::after{content:'';position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}.wm-tg button.on{background:#5fbf3f}.wm-tg button.on::after{left:28px}
.wm-ta{width:100%;min-height:70px;background:#14161c;color:#cfd5df;border:2px solid #3a3f4c;border-radius:10px;font:600 11px monospace;padding:6px;box-sizing:border-box}
.wm-slots{display:flex;flex-wrap:wrap;gap:5px}.wm-slots i{width:24px;height:24px;border-radius:7px;background:#14161c;border:2px solid #3a3f4c;display:grid;place-items:center;font-style:normal;font-size:13px}.wm-slots i.f{background:var(--c);border-color:#14161c}
.wm-road{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}.wm-road div{flex:none;background:#1a1d24;border:2px solid #3a3f4c;border-radius:10px;padding:5px 8px;font-weight:800;font-size:11px;color:#cfd5df;max-width:150px}.wm-road b{display:block;font:400 14px 'Lilita One',sans-serif;color:#ffd23f}
@media (max-width:620px){#wcMeta .ws-title{font-size:27px;-webkit-text-stroke-width:4px}#wcMeta .ws-cash{font-size:18px;padding:3px 10px}#wcMeta .ws-x{font-size:16px;padding:4px 10px}#wcMeta .ws-top{flex-wrap:nowrap;gap:8px}.wt-grid{gap:6px}.wt-tile{font-size:11.5px;padding:5px 1px 4px;border-width:2px;box-shadow:0 3px 0 #14161c}.wt-tile .ic{font-size:19px}.wp-bar{padding:5px 8px;gap:8px}.wp-ring{width:40px;height:40px}.wp-ring b{font-size:17px}.wp-cash{font-size:17px}
  .wc-mode{min-height:clamp(70px,11.5vh,128px)!important}.wc-mode .t{font-size:clamp(20px,3.6vh,30px)!important}.wc-row2{margin-top:8px!important}.wm-list{grid-template-columns:1fr}.wm-doll canvas{width:124px;height:150px}}
@media (max-width:620px) and (max-height:700px){.wt-tile .sb{display:none}.wc-title .wc-w1{font-size:44px}}
`;
  let metaEl = null, metaView = 'mis', metaFrom = 'sTitle', wardSlot = 'hat', garSel = null, achCat = 'all', dollA = .55, metaMsg = '', metaMsgT = 0;
  const META_TABS = [['mis', 'Missions'], ['modes', 'Modes'], ['ch', 'Challenges'], ['style', 'Wardrobe'], ['garage', 'Garage'], ['dist', 'Districts'], ['book', 'Collection'], ['ach', 'Awards'], ['prof', 'Profile']];
  const lvlTitle = () => (S.title || 'Survivor');
  const dur2 = ms => { const m = Math.max(0, Math.floor(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + (m % 60) + 'm' : (m % 60) + 'm'; };
  const lockTxt = c => c.how ? (c.how.startsWith('lvl:') ? 'Reach level ' + c.how.slice(4) : c.how.startsWith('ach:') ? (ACBY[c.how.slice(4)] && ACBY[c.how.slice(4)].secret && !S.ach[c.how.slice(4)] ? 'A secret achievement' : 'Achievement: ' + (ACBY[c.how.slice(4)] || { name: '?' }).name) : c.how === 'season:winter' ? 'Winter season gift' : c.how === 'season:halloween' ? 'Halloween season gift' : 'Special') : c.lvl && S.lvl < c.lvl ? 'Level ' + c.lvl : money(c.price);

  /* ---------- title page: profile bar and tiles ---------- */
  function metaMenu() {
    if ($id('wcTiles')) return;
    const st = document.createElement('style'); st.textContent = META_CSS; document.head.appendChild(st);
    const modes = $id('sTitle').querySelector('.wc-modes');
    modes.insertAdjacentHTML('afterend', '<div class="wt-grid" id="wcTiles"></div>');
    $id('wcTiles').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; K.audio && K.audio(); if (b.dataset.v === 'shop') openShopUI('guns', 'sTitle'); else openMeta(b.dataset.v); });
    $id('wcStats').addEventListener('click', () => openMeta('prof'));
    metaEl = document.createElement('div'); metaEl.id = 'wcMeta'; metaEl.hidden = true; document.body.appendChild(metaEl);
    metaEl.addEventListener('click', e => asMenu(() => metaClick(e)));
    // the shop gets a Style tab that opens the wardrobe, and its garage sells every car you can buy
    if (!SHOP_TABS.some(t => t[0] === 'style')) SHOP_TABS.push(['style', 'Style']);
    setInterval(() => { if (S && $id('sTitle') && !$id('sTitle').hidden && (!metaEl || metaEl.hidden)) profBar(); }, 30000);
  }
  function profBar() {
    const el = $id('wcStats'); if (!el || !$id('wcTiles') || !S) return false;
    const lv = levelOf(S.xp), k = lv.into / lv.need, f = fest(), C = 2 * Math.PI * 20;
    el.className = 'wp-bar'; el.setAttribute('role', 'button');
    el.innerHTML = `<span class="wp-ring"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="#14161c" stroke="#2a2e38" stroke-width="5"/><circle cx="23" cy="23" r="20" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * k).toFixed(1)} ${C.toFixed(1)}"/></svg><b>${lv.L}</b></span>
      <span class="wp-mid"><span class="wp-t">${esc(lvlTitle())} <i>· LV ${lv.L}</i></span><span class="wp-s">${fmt(lv.into)} / ${fmt(lv.need)} XP</span><span class="wp-x"><u style="width:${(k * 100).toFixed(1)}%"></u></span></span>
      <span class="wp-div"></span><span class="wp-cash">${IC('cash')}${money(S.cash)}</span>`;
    const sn = storyNext(), cr = chReady(), d = DBY[S.dist.cur] || DISTS[0], an = ACH.filter(a => S.ach[a.id]).length;
    const nd = DISTS.filter(q => q.lvl <= S.lvl && !S.dist.seen[q.id]).length;
    const T = [['mis', 'radio', 'MISSIONS', sn ? 'Next: ' + sn.name : 'Story done', sn && misAvail(sn) ? '!' : ''], ['ch', 'check', 'CHALLENGES', cr ? cr + ' to claim' : 'Daily · Weekly', cr || ''],
      ['modes', 'flag', 'MODES', 'Blitz · Race · Explore', ''], ['dist', d.ic, 'DISTRICT', d.name, nd || ''],
      ['style', 'cap', 'WARDROBE', S.cos.own.length + ' items', ''], ['garage', 'car', 'GARAGE', S.cars.length + ' cars', ''],
      ['book', 'book', 'COLLECTION', colCount(S) + secCount(S) + ' found', ''], ['ach', 'trophy', 'AWARDS', an + ' / ' + ACH.length, '']];
    // the four big buttons, then a row of smaller ones for everything else
    const B4 = [['mis', 'target', 'MISSIONS', sn && misAvail(sn) ? '!' : ''], ['garage', 'car', 'GARAGE', ''], ['ch', 'trophy', 'REWARDS', cr || ''], ['shop', 'cart', 'SHOP', canShop() ? '!' : '']];
    const B5 = [['modes', 'flag', 'MODES', ''], ['dist', d.ic, 'CITY', nd || ''], ['style', 'cap', 'STYLE', ''], ['book', 'book', 'BOOK', ''], ['ach', 'star', 'AWARDS', '']];
    $id('wcTiles').innerHTML = `<div class="wh-big">${B4.map(([v, ic, lb, bd]) => `<button class="wt-tile wh-b${v === 'shop' ? ' y' : ''}" data-v="${v}"><span class="ic">${IC(ic)}</span><span class="lb">${lb}</span>${bd ? `<span class="bd">${bd}</span>` : ''}</button>`).join('')}</div>
      <div class="wh-sm">${B5.map(([v, ic, lb, bd]) => `<button class="wt-tile wh-s" data-v="${v}"><span class="ic">${IC(ic)}</span><span class="lb">${esc(lb)}</span>${bd ? `<span class="bd">${bd}</span>` : ''}</button>`).join('')}</div>`;
    void T; void an; void f;
    applyQuality();
    return true;
  }
  function applyQuality() {
    if (!X || !S || X.qk === S.set.quality) return; X.qk = S.set.quality;
    const d = devicePixelRatio || 1, q = S.set.quality; X.base = q === 'low' ? Math.min(d, 1) : q === 'high' ? Math.min(d, 2.5) : Math.min(d, X.touch ? 2 : 1.75); X.resize && X.resize();
  }

  /* ---------- the overlay ---------- */
  function openMeta(v, from) {
    if (!metaEl || K.state === 'play') return; chRoll(); asMenu(() => achCheck());
    metaView = v || metaView; metaFrom = from || (K.state === 'over' ? 'sOver' : 'sTitle');
    const f = $id(metaFrom); if (f) f.hidden = true; metaEl.hidden = false; metaMsg = ''; renderMeta(); metaEl.querySelector('.wm-body').scrollTop = 0;
  }
  function closeMeta() { if (!metaEl || metaEl.hidden) return; metaEl.hidden = true; const f = $id(metaFrom); if (f && (K.state === 'title' || K.state === 'over')) f.hidden = false; persist(); menuStats(); }
  function msay(s) { metaMsg = s; metaMsgT = performance.now(); }
  function renderMeta() {
    const keep = metaEl.querySelector('.wm-body'), top = keep ? keep.scrollTop : 0;
    const body = ({ mis: vMissions, modes: vModes, ch: vChallenges, style: vWardrobe, garage: vGarage, dist: vDistricts, book: vBook, ach: vAch, prof: vProfile })[metaView]();
    const cr = chReady();
    metaEl.innerHTML = `<div class="ws-in"><div class="ws-top"><span class="ws-title">${(META_TABS.find(t => t[0] === metaView) || ['', ''])[1].toUpperCase()}</span><span class="ws-cash" id="wmCash">${money(S.cash)}</span><button class="ws-x" data-a="close">BACK</button></div>
      <div class="wm-tabs">${META_TABS.map(([id, n]) => `<button class="wm-tab${id === metaView ? ' on' : ''}" data-a="view:${id}">${n}${id === 'ch' && cr ? `<span class="bd">${cr}</span>` : ''}</button>`).join('')}</div>
      ${metaMsg && performance.now() - metaMsgT < 2600 ? `<div class="ws-msg">${esc(metaMsg)}</div>` : ''}
      <div class="wm-body">${body}</div></div>`;
    metaEl.querySelector('.wm-body').scrollTop = top;
    const on = metaEl.querySelector('.wm-tab.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
    paintCanvases();
  }
  const card = (cls, inner, attr = '') => `<div class="wm-c ${cls}" ${attr}>${inner}</div>`;
  const pbar = (k, c) => `<div class="wm-p" style="--c:${c || '#ffd23f'}"><u style="width:${(Math.max(0, Math.min(1, k)) * 100).toFixed(1)}%"></u></div>`;
  const rew = (cash, xp) => `<span class="wm-rw">${cash ? '+' + money(cash) : ''}${xp ? `<i>+${fmt(xp)} XP</i>` : ''}</span>`;

  /* ---------- missions ---------- */
  function misCard(m, kind, extra) {
    const done = (S.ms.done[m.id] || 0) > 0, ok = misAvail(m), npc = m.npc && NBY[m.npc], dl = npc && DBY[npc.dist], dOk = !dl || dl.lvl <= S.lvl;
    const k = done && kind !== 'job' ? .25 : 1, state = !ok || !dOk ? 'lock' : done ? 'done' : 'hot';
    const why = !dOk ? `Unlocks with ${dl.name} (level ${dl.lvl})` : !ok ? (m.lvl && S.lvl < m.lvl ? 'Reach level ' + m.lvl : kind === 'story' ? 'Finish the mission before it' : 'Finish ' + ((ALLMISS().find(q => q.id === m.after) || {}).name || 'the quest before')) : '';
    const btn = state === 'lock' ? `<span class="wm-chip" style="--c:#aab2c0">${IC('lock')}</span>` : `<button class="wm-b ${done ? 'blue' : ''}" data-a="play:${m.id}">${done ? 'REPLAY' : 'PLAY ' + IC('play')}</button>`;
    return card(state, `<div class="wm-row">${extra || ''}<div style="flex:1;min-width:0"><div class="wm-n">${esc(m.name)}${done ? ' ' + IC('tick') : ''}</div><div class="wm-t">${esc(why || m.txt)}</div></div>${btn}</div>
      <div class="wm-row" style="justify-content:space-between">${rew(Math.round(m.cash * k), Math.round(m.xp * k))}<span class="wm-t">${m.steps.length} step${m.steps.length > 1 ? 's' : ''}${dl ? ' · ' + dl.ic + ' ' + dl.name : ''}${done && kind !== 'job' ? ' · replay pays 25%' : ''}</span></div>`);
  }
  function vMissions() {
    const sd = STORY.filter(m => S.ms.done[m.id] > 0).length;
    let h = `<div class="wm-h">STORY <small>${sd} / ${STORY.length} · plays in Zombie Town, in your district</small></div><div class="wm-list">`;
    h += STORY.map((m, i) => misCard(m, 'story', `<span class="wm-chip">${i + 1}</span>`)).join('') + '</div>';
    h += `<div class="wm-h">SURVIVORS <small>Side quests: each survivor lives in their own district</small></div>`;
    for (const n of NPCS) {
      const qs = SIDEQ.filter(q => q.npc === n.id), dn = qs.filter(q => S.ms.done[q.id] > 0).length, d = DBY[n.dist];
      h += `<div class="wm-h" style="font-size:15px;color:#4da3ff">${esc(n.name)} <small>${IC(d.ic)} ${d.name} · ${dn}/${qs.length} · "${esc(n.line)}"</small></div><div class="wm-list">${qs.map(q => misCard(q, 'side')).join('')}</div>`;
    }
    h += `<div class="wm-h">JOBS <small>Quick jobs: they also pop up as green markers while you free-roam Zombie Town</small></div><div class="wm-list">${JOBS.map(j => misCard(j, 'job', `<span style="font-size:22px">${IC(j.ic)}</span>`)).join('')}</div>`;
    return h;
  }
  function startMission(id) {
    const m = misDef(id); if (!m || !misAvail(m)) return;
    const npc = m.npc && NBY[m.npc]; if (npc && DBY[npc.dist].lvl <= S.lvl) S.dist.cur = npc.dist;
    QUEUED = id; SUB = 'free'; MODE = 'city'; go();
  }
  function go() { persist(); metaEl.hidden = true; const f = $id(metaFrom); if (f) f.hidden = false; kitStart(); }

  /* ---------- modes ---------- */
  function vModes() {
    const d = DBY[S.dist.cur] || DISTS[0], hi = S.hi, lockL = m => m.lvl > S.lvl;
    const mc = (m, inner, btn) => card(lockL(m) ? 'lock' : '', `<div class="wm-row"><span style="font-size:26px">${IC(m.ic || (m.id === 'zombie' ? 'zombie' : 'city'))}</span><div style="flex:1;min-width:0"><div class="wm-n">${m.name}</div><div class="wm-t">${m.sub}</div></div>${lockL(m) ? `<span class="wm-chip" style="--c:#aab2c0">${IC('lock')} LV ${m.lvl}</span>` : btn}</div>${inner}`);
    const best = (v, lab) => `<div class="wm-t">${v ? 'Personal best: <b style="color:#fff">' + fmt(v) + '</b> ' + lab + ' · beat it for a bonus' : 'No score yet: set your first personal best'}</div>`;
    let h = `<div class="wm-h">PLAY <small>${IC(d.ic)} ${d.name}: change district in Districts</small></div><div class="wm-list">`;
    h += mc(MODES[0], best(hi.city, 'mayhem'), `<button class="wm-b" data-a="mode:city">PLAY ${IC('play')}</button>`);
    h += mc(MODES[1], best(hi.zombie, 'mayhem') + (S.zbest ? `<div class="wm-t">Best wave: <b style="color:#fff">${S.zbest}</b></div>` : ''), `<button class="wm-b" data-a="mode:zombie">PLAY ${IC('play')}</button>`);
    h += mc(MODES[2], best(hi.blitz, 'points') + `<div class="wm-t">${BLITZ_T / 60} minutes on the clock. Grab ${IC('clock')} pickups for +10s. Highest mayhem wins.</div>`, `<button class="wm-b" data-a="mode:blitz">PLAY ${IC('play')}</button>`);
    h += mc(MODES[4], `<div class="wm-t">No cops, fewer zombies. Hunt the ${d.item} (${(city && city.dist === d.id ? (city.cols || []).filter(c => S.col.items[d.id + ':' + c.i]).length : Object.keys(S.col.items).filter(k => k.startsWith(d.id + ':')).length)}/10) and the 2 secrets: they show on your radar.</div>`, `<button class="wm-b" data-a="mode:explore">PLAY ${IC('play')}</button>`);
    h += '</div>';
    const m = MODES[3];
    h += `<div class="wm-h">RACING <small>${d.name} tracks · gold, silver and bronze times · ${fest().raceK ? '<b style="color:#4dfcff">Speed Week: double race rewards!</b>' : 'race in your own ride'}</small></div><div class="wm-list">`;
    const rb = hi.race || {};
    for (const tr of raceTracks(d.id)) {
      const b = rb[tr.id], md = b ? ['', IC('bronze'), IC('silver'), IC('gold')][b.m || 0] : '';
      h += card(lockL(m) ? 'lock' : b && b.m === 3 ? 'done' : '', `<div class="wm-row"><span style="font-size:24px">${md || IC('flag')}</span><div style="flex:1;min-width:0"><div class="wm-n">${esc(tr.name)}</div><div class="wm-t">${tr.cps} checkpoints${tr.cones ? ' · cones: +2s each hit' : ''} · ${b ? 'best ' + b.t.toFixed(2) + 's' : 'not raced yet'}</div></div>${lockL(m) ? `<span class="wm-chip" style="--c:#aab2c0">${IC('lock')} LV ${m.lvl}</span>` : `<button class="wm-b" data-a="race:${tr.id}">RACE ${IC('play')}</button>`}</div>`);
    }
    return h + '</div>';
  }

  /* ---------- challenges ---------- */
  function chCard(q, i, list) {
    const r = chRew(q), c = q.fi !== undefined ? fest().col : CH_REW[q.d].c, t = chDef(q), p = t && t.km ? q.p.toFixed(1) : fmt(Math.floor(q.p));
    const btn = q.got ? `<button class="wm-b dark">${IC('tick')} DONE</button>` : q.done ? `<button class="wm-b gold claim" data-a="claim:${list}:${i}">CLAIM</button>` : '';
    return card(q.got ? 'done' : q.done ? 'hot' : '', `<div class="wm-row"><span class="wm-chip" style="--c:${c}">${q.fi !== undefined ? 'EVENT' : CH_REW[q.d].d}</span><div class="wm-n" style="flex:1">${esc(chText(q))}</div>${btn}</div>
      ${pbar(q.p / q.n, c)}<div class="wm-row" style="justify-content:space-between"><span class="wm-t">${p} / ${t && t.km ? q.n : fmt(q.n)}${t && t.max ? ' (best run)' : ''}</span>${rew(r.cash, r.xp)}</div>`, `data-ch="${list}:${i}"`);
  }
  function vChallenges() {
    const ch = S.ch, f = fest();
    let h = `<div class="wm-fest" style="--c:${f.col}"><div class="wm-row"><span style="font-size:30px">${IC(f.ic)}</span><div style="flex:1"><div class="wm-n" style="color:${f.col}">${esc(f.name.toUpperCase())}</div><div class="wm-t">${esc(f.text)} Ends in ${dur2(toMonday())}; the next event is ${esc(FESTS[(FESTS.indexOf(f) + 1) % FESTS.length].name)}. Every event comes back.</div></div></div></div>`;
    h += `<div class="wm-list">${ch.fch.map((q, i) => chCard(q, i, 'fch')).join('')}</div>`;
    h += `<div class="wm-h">DAILY <small>New in ${dur2(toMidnight())} · finished but unclaimed rewards are never lost</small></div><div class="wm-list">${ch.daily.map((q, i) => chCard(q, i, 'daily')).join('')}</div>`;
    h += `<div class="wm-h">WEEKLY <small>New in ${dur2(toMonday())}</small></div><div class="wm-list">${ch.weekly.map((q, i) => chCard(q, i, 'weekly')).join('')}</div>`;
    h += `<div class="wm-t" style="margin-top:10px;text-align:center">Challenges are optional: skip a day and nothing is lost. Done so far: ${S.st.dailies} daily · ${S.st.weeklies} weekly · ${S.st.fests} event</div>`;
    return h;
  }
  function claimFx(btn, cash) {
    const from = btn.getBoundingClientRect(), to = $id('wmCash').getBoundingClientRect(), c0 = S.cash - cash;
    for (let i = 0; i < 10; i++) {
      const el = document.createElement('i'); el.className = 'wm-coin'; document.body.appendChild(el);
      const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, x1 = to.left + to.width / 2, y1 = to.top + to.height / 2, mx = x0 + (Math.random() - .5) * 160, my = y0 - 60 - Math.random() * 80;
      el.animate([{ transform: `translate(${x0}px,${y0}px) scale(.4)` }, { transform: `translate(${mx}px,${my}px) scale(1.1)`, offset: .45 }, { transform: `translate(${x1}px,${y1}px) scale(.6)` }], { duration: 700 + i * 45, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' }).onfinish = () => el.remove();
      el.style.left = el.style.top = '-9px';
    }
    const t0 = performance.now(), el = $id('wmCash'); const roll = now => { const k = Math.min(1, (now - t0 - 500) / 600); if (k > 0) el.textContent = money(Math.round(c0 + cash * k)); if (k < 1) requestAnimationFrame(roll); }; requestAnimationFrame(roll);
    setTimeout(() => SFX('coin'), 500); setTimeout(() => SFX('kaching'), 900);
  }

  /* ---------- wardrobe (with a doll you can spin) ---------- */
  const SAMP = {
    b: [[-.5, -.5, -.5], [.5, -.5, -.5], [-.5, .5, -.5], [.5, .5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [-.5, .5, .5], [.5, .5, .5]],
    s: (() => { const a = []; for (let i = 0; i <= 6; i++) { const th = i / 6 * Math.PI; for (let j = 0; j < 10; j++) { const ph = j / 10 * TAU; a.push([.5 * Math.sin(th) * Math.cos(ph), .5 * Math.cos(th), .5 * Math.sin(th) * Math.sin(ph)]); } } return a; })(),
    c: (() => { const a = []; for (let j = 0; j < 14; j++) { const ph = j / 14 * TAU; a.push([.5 * Math.cos(ph), .5, .5 * Math.sin(ph)], [.5 * Math.cos(ph), -.5, .5 * Math.sin(ph)]); } return a; })(),
    k: (() => { const a = [[0, .5, 0]]; for (let j = 0; j < 14; j++) { const ph = j / 14 * TAU; a.push([.5 * Math.cos(ph), -.5, .5 * Math.sin(ph)]); } return a; })(),
    t: (() => { const a = []; for (let j = 0; j < 24; j++) { const ph = j / 24 * TAU; a.push([.5 * Math.cos(ph), .5 * Math.sin(ph), 0]); } return a; })(),
  };
  function euler(p, rx, ry, rz) {   // three.js 'XYZ' order: R = Rx * Ry * Rz
    let [x, y, z] = p, c, s;
    c = Math.cos(rz); s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c];
    c = Math.cos(ry); s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(rx); s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c];
    return [x, y, z];
  }
  function hull(P) {
    P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  // draw a person (or just one item) in the same part format the 3D game uses, seen from yaw a
  function drawDoll(g, w, h, a, eq, only) {
    const L = { skin: '#e8b48a', hair: '#2b1d14', shirt: '#e0453a', pants: '#2e3a59' }, gc = id => COSBY[eq[id]];
    for (const sl of ['skin', 'outfit']) { const c = gc(sl); if (c) Object.assign(L, c.d); }
    const parts = [];
    const add = (list, base, bias = 0) => { for (const q of list) parts.push({ q, base, bias }); };
    if (!only || only.slot === 'skin' || only.slot === 'outfit') {
      add([['b', 0, 6.5, -3.3, 5.2, 13, 5.2, L.pants], ['b', 0, 6.5, 3.3, 5.2, 13, 5.2, L.pants], ['b', 0, 14.5, 0, 8.5, 6, 12, L.pants], ['b', 0, 22, 0, 9.5, 14, 14, L.shirt],
        ['b', 0, 21.5, -9, 4.2, 12, 4.2, L.shirt], ['b', 0, 21.5, 9, 4.2, 12, 4.2, L.shirt], ['s', 0, 15, -9, 4.6, 4.6, 4.6, L.skin], ['s', 0, 15, 9, 4.6, 4.6, 4.6, L.skin]], [0, 0, 0]);
      if (L.band) add([['b', 4.9, 22, 0, 1.2, 3.2, 14.2, L.band]], [0, 0, 0], .5);
    }
    const H = [0, 36.5, 0];
    if (!only || only.slot === 'skin' || only.slot === 'outfit' || only.slot === 'hat' || only.d.head) {
      add([['s', 0, 0, 0, 15.2, 15.2, 15.2, L.skin], ['s', -1.6, 2.6, 0, 16.2, 11, 16.2, L.hair], ['s', 6.5, .8, -2.7, 1.8, 2.4, 1.8, L.eye || '#14161c'], ['s', 6.5, .8, 2.7, 1.8, 2.4, 1.8, L.eye || '#14161c']], H);
    }
    const hat = only ? (only.slot === 'hat' ? only : null) : gc('hat'), acc = only ? (only.slot === 'acc' ? only : null) : gc('acc');
    if (hat && hat.d.p) add(hat.d.p, H, .3);
    if (acc && acc.d.p) add(acc.d.p, acc.d.head ? H : [0, 0, 0], .3);
    // project: yaw a around the vertical, orthographic
    const ca = Math.cos(a), sa = Math.sin(a), shapes = [];
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const { q, base, bias } of parts) {
      const pts = SAMP[q[0]].map(p => { const r = euler([p[0] * q[4], p[1] * q[5], p[2] * q[6]], q[8] || 0, q[9] || 0, q[10] || 0); return [r[0] + q[1] + base[0], r[1] + q[2] + base[1], r[2] + q[3] + base[2]]; });
      const pr = pts.map(([x, y, z]) => [z * ca - x * sa, -y, x * ca + z * sa]);
      const cz = pr.reduce((n, p) => n + p[2], 0) / pr.length + bias;
      for (const p of pr) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      shapes.push({ q, pr, cz });
    }
    if (!shapes.length) return;
    const sc = Math.min((w - 16) / Math.max(20, x1 - x0), (h - 16) / Math.max(20, y1 - y0), only ? 4 : 6.5), ox = w / 2 - (x0 + x1) / 2 * sc, oy = h / 2 - (y0 + y1) / 2 * sc;
    shapes.sort((A, B) => A.cz - B.cz);
    g.lineJoin = 'round';
    for (const s of shapes) {
      const c = s.q[7];
      if (s.q[0] === 't') { g.beginPath(); s.pr.forEach((p, i) => i ? g.lineTo(ox + p[0] * sc, oy + p[1] * sc) : g.moveTo(ox + p[0] * sc, oy + p[1] * sc)); g.closePath(); g.strokeStyle = '#14161c'; g.lineWidth = Math.max(3, s.q[4] * .2 * sc); g.stroke(); g.strokeStyle = c; g.lineWidth = Math.max(1.5, s.q[4] * .14 * sc); g.stroke(); continue; }
      const hl = hull(s.pr); g.beginPath(); hl.forEach((p, i) => i ? g.lineTo(ox + p[0] * sc, oy + p[1] * sc) : g.moveTo(ox + p[0] * sc, oy + p[1] * sc)); g.closePath();
      const gr = g.createLinearGradient(ox + x0 * sc, 0, ox + x1 * sc, 0); gr.addColorStop(0, shade(c, 1.12)); gr.addColorStop(1, shade(c, .78));
      g.fillStyle = gr; g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 1.6; g.stroke();
    }
  }
  function cosPreview(g, c, w, h) {
    if (c.slot === 'skin' || c.slot === 'outfit') { const eq = Object.assign({}, S.cos.eq, { [c.slot]: c.id, hat: 'hat:none', acc: 'acc:none' }); drawDoll(g, w, h, .55, eq); return; }
    if (c.slot === 'hat' || c.slot === 'acc') { if (!c.d.p || !c.d.p.length) { g.fillStyle = '#596170'; g.font = "400 30px 'Lilita One',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('—', w / 2, h / 2); return; } drawDoll(g, w, h, c.d.p.some(q => q[1] < -3) ? 2.4 : .7, {}, c); return; }
    // trails and kill effects: a burst of their colours
    const cols = c.d.cols || ['#596170'], n = c.d.k === 'ghost' ? 1 : 14, r0 = mulberry(c.id.length * 997);
    if (c.d.k === 'ghost') { g.fillStyle = '#e8f4ff'; g.beginPath(); g.arc(w / 2, h / 2 - 6, 16, Math.PI, 0); g.lineTo(w / 2 + 16, h / 2 + 18); for (let k = 0; k < 4; k++) g.lineTo(w / 2 + 16 - (k + .5) * 8, h / 2 + (k % 2 ? 18 : 10)); g.closePath(); g.fill(); g.fillStyle = '#14161c'; g.fillRect(w / 2 - 7, h / 2 - 8, 4, 6); g.fillRect(w / 2 + 3, h / 2 - 8, 4, 6); return; }
    if (!c.d.cols) { g.strokeStyle = '#596170'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, 14, 0, TAU); g.stroke(); return; }
    for (let i = 0; i < n; i++) {
      const a = r0() * TAU, d = c.slot === 'trail' ? 0 : 6 + r0() * 28, x = c.slot === 'trail' ? 12 + i / n * (w - 24) : w / 2 + Math.cos(a) * d, y = c.slot === 'trail' ? h / 2 + Math.sin(i * 1.3) * 10 : h / 2 + Math.sin(a) * d, s = c.slot === 'trail' ? 3 + i / n * 6 : 3 + r0() * 4;
      g.fillStyle = cols[i % cols.length];
      if (c.d.k === 'stars' || c.d.k === 'bolt') { g.beginPath(); for (let k = 0; k < 8; k++) { const rr2 = k % 2 ? s * .45 : s * 1.3; g.lineTo(x + Math.cos(k / 8 * TAU) * rr2, y + Math.sin(k / 8 * TAU) * rr2); } g.closePath(); g.fill(); }
      else if (c.d.k === 'confetti') { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-s, -s / 2, s * 2, s); g.restore(); }
      else if (c.slot === 'trail' && c.id === 'trail:hearts') { g.beginPath(); g.arc(x - s / 2, y, s / 2, Math.PI, 0); g.arc(x + s / 2, y, s / 2, Math.PI, 0); g.lineTo(x, y + s); g.closePath(); g.fill(); }
      else { g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); if (c.d.k === 'coins') { g.strokeStyle = '#14161c'; g.lineWidth = 1.5; g.stroke(); } }
    }
  }
  function vWardrobe() {
    const items = COSM.filter(c => c.slot === wardSlot), own = id => S.cos.own.includes(id);
    let h = `<div class="wm-doll"><canvas id="wmDoll" width="300" height="340"></canvas><div style="flex:1;min-width:0"><div class="wm-n">${esc(lvlTitle())}</div><div class="wm-t">Drag the survivor to turn them round. What you wear here is what you wear in every run.</div>
      <div class="wm-t" style="margin-top:6px">${SLOTS.map(([sl, n]) => `${n}: <b style="color:#fff">${esc((COSBY[S.cos.eq[sl]] || { name: '-' }).name)}</b>`).join(' · ')}</div><div class="wm-t" style="margin-top:6px">Owned ${S.cos.own.length} / ${COSM.length}</div></div></div>`;
    h += `<div class="wm-sl">${SLOTS.map(([sl, n]) => `<button class="${sl === wardSlot ? 'on' : ''}" data-a="slot:${sl}">${n}</button>`).join('')}</div><div class="wm-grid">`;
    for (const c of items) {
      const o = own(c.id), on = S.cos.eq[c.slot] === c.id, lk = !o && (c.how || (c.lvl && S.lvl < c.lvl)), R0 = RAR[c.rar];
      const btn = on ? '<span class="pr" style="color:#ffd23f">WEARING</span>' : o ? '<span class="pr" style="color:#7ad957">TAP TO WEAR</span>' : `<span class="pr"${!lk && S.cash >= c.price ? ' style="color:#7ad957"' : ''}>${lk ? IC('lock') + ' ' : ''}${esc(lockTxt(c))}</span>`;
      h += `<div class="wm-it${on ? ' on' : ''}${lk ? ' lk' : ''}" style="--r:${R0.c}" data-a="cos:${c.id}"><span class="rr">${R0.n.toUpperCase()}</span><canvas data-cos="${c.id}" width="168" height="168"></canvas><span class="nm">${esc(c.name)}</span>${btn}</div>`;
    }
    return h + '</div>';
  }
  function dollDraw() { const cv = $id('wmDoll'); if (!cv) return; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); drawDoll(g, cv.width, cv.height, dollA, S.cos.eq); }

  /* ---------- garage ---------- */
  function vGarage() {
    const owned = S.cars.slice(); if (!garSel || !CARS[garSel]) garSel = S.ride || owned[0] || null;
    let h = '';
    if (garSel && S.cars.includes(garSel)) {
      const d = CARS[garSel], paint = S.veh.paint[garSel] || d.cols[0], mods = S.veh.mods[garSel] || [], ride = S.ride === garSel;
      let arm = 0, spd = 0; for (const id of mods) { const m = CMODS.find(q => q.id === id); if (m) { arm += m.armor || 0; spd += m.speed || 0; } }
      h += card('hot', `<div class="wm-car"><canvas data-gcar="${garSel}" data-paint="${paint}" width="400" height="192"></canvas><div style="flex:1;min-width:150px"><div class="wm-n" style="font-size:20px">${esc(d.name)}</div>
        <div class="wm-t">${RAR[vehRar(VBY[garSel] || { price: 0 })].n} · ${mods.length} mod${mods.length === 1 ? '' : 's'}</div>${sbar('SPEED', d.maxV * (1 + spd) / 650)}${sbar('ARMOR', d.hp * (1 + arm) / 760)}${sbar('GRIP', d.turn / 3.1)}
        <div style="margin-top:6px">${ride ? '<button class="wm-b dark">YOUR RIDE</button>' : `<button class="wm-b blue" data-a="ride:${garSel}">MAKE IT YOUR RIDE</button>`}</div></div></div>
        <div class="wm-h" style="font-size:14px;margin:6px 0 2px">PAINT <small>Each colour costs its price, on this car</small></div><div class="wm-sw">${PAINTS.map((p, i) => `<button title="${p.n}" class="${p.c === paint ? 'on' : ''}${p.lvl && S.lvl < p.lvl ? ' lk' : ''}" style="background:${p.c}" data-a="paint:${i}"></button>`).join('')}</div>
        <div class="wm-h" style="font-size:14px;margin:8px 0 2px">MODS <small>Bought once per car, on for good</small></div><div class="wm-list" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${CMODS.map(m => { const has = mods.includes(m.id), lk = m.lvl && S.lvl < m.lvl; return `<div class="wm-c${has ? ' done' : lk ? ' lock' : ''}" style="padding:6px 8px"><div class="wm-n" style="font-size:14px">${m.name}</div><div class="wm-t">${m.text}</div>${has ? '<button class="wm-b dark">FITTED</button>' : lk ? `<button class="wm-b gray">${IC('lock')} LV ${m.lvl}</button>` : `<button class="wm-b${S.cash < m.p ? ' gray' : ''}" data-a="mod:${m.id}">${money(m.p)}</button>`}</div>`; }).join('')}</div>
        ${mods.includes('glow') ? `<div class="wm-h" style="font-size:14px;margin:8px 0 2px">UNDERGLOW COLOUR</div><div class="wm-sw">${GLOWS.map((c, i) => `<button class="${(S.veh.glow[garSel] || GLOWS[0]) === c ? 'on' : ''}" style="background:${c}" data-a="glow:${i}"></button>`).join('')}</div>` : ''}`);
    }
    h += `<div class="wm-h">YOUR CARS <small>${owned.length} / ${VEHX.length} · tap one to paint and mod it</small></div><div class="wm-grid">`;
    for (const t of owned) h += `<div class="wm-it${t === garSel ? ' on' : ''}" style="--r:${RAR[vehRar(VBY[t] || { price: 0 })].c}" data-a="gsel:${t}"><span class="rr">${S.ride === t ? 'RIDE' : ''}</span><canvas data-gcar="${t}" data-paint="${S.veh.paint[t] || CARS[t].cols[0]}" width="200" height="120" style="width:100px;height:60px"></canvas><span class="nm">${esc(CARS[t].name)}</span></div>`;
    h += '</div><div class="wm-h">DEALERSHIP <small>Rare cars are never for sale: find them</small></div><div class="wm-grid">';
    for (const v of VEHX) {
      if (S.cars.includes(v.id)) continue; const d = CARS[v.id], R0 = RAR[vehRar(v)], lk = v.rare || (v.lvl && S.lvl > 0 && S.lvl < v.lvl);
      h += `<div class="wm-it${lk ? ' lk' : ''}" style="--r:${R0.c}" ${lk ? '' : `data-a="buycar:${v.id}"`}><span class="rr">${R0.n.toUpperCase()}</span><canvas data-gcar="${v.id}" data-paint="${v.rare ? '#3a3f4c' : d.cols[0]}" width="200" height="120" style="width:100px;height:60px"></canvas><span class="nm">${v.rare ? '???' : esc(d.name)}</span><span class="pr"${!lk && S.cash >= v.price ? ' style="color:#7ad957"' : ''}>${v.rare ? esc(v.rare) : lk ? IC('lock') + ' Level ' + v.lvl : money(v.price)}</span></div>`;
    }
    return h + '</div>';
  }

  /* ---------- districts and the collection book ---------- */
  const dCount = (d, kind) => Object.keys(S.col[kind]).filter(k => k.startsWith(d + ':')).length;
  function vDistricts() {
    let h = `<div class="wm-t" style="margin:4px 2px 8px">Each district is its own city: its own streets, weather, survivor, collectibles, secrets, race tracks and a hidden rare car. Old Town is the original map.</div><div class="wm-list">`;
    for (const d of DISTS) {
      const lk = d.lvl > S.lvl, cur = S.dist.cur === d.id, rare = RARE_AT[d.id], hasR = rare && S.cars.includes(rare), npc = NPCS.find(n => n.dist === d.id);
      h += card(lk ? 'lock' : cur ? 'hot' : '', `<div class="wm-row"><span style="font-size:30px">${IC(d.ic)}</span><div style="flex:1;min-width:0"><div class="wm-n" style="color:${d.col}">${esc(d.name)}${S.dist.seen[d.id] ? '' : lk ? '' : ' <span class="wm-chip" style="--c:#ff3b3b">NEW</span>'}</div><div class="wm-t">${esc(d.text)}</div></div>
        ${lk ? `<span class="wm-chip" style="--c:#aab2c0">${IC('lock')} LV ${d.lvl}</span>` : cur ? '<button class="wm-b dark">HERE</button>' : `<button class="wm-b blue" data-a="dist:${d.id}">GO</button>`}</div>
        <div class="wm-t">${esc(d.item)} ${dCount(d.id, 'items')}/10 · Secrets ${dCount(d.id, 'secrets')}/2${rare ? ' · Rare car ' + (hasR ? IC('tick') : '?') : ''}${npc ? ' · Survivor: ' + esc(npc.name) : ''} · Weather: ${[...new Set(d.weather)].join(', ')}</div>`);
    }
    return h + '</div>';
  }
  function vBook() {
    const tot = colCount(S) + secCount(S), max = DISTS.length * 12, eggs = ACH.filter(a => a.secret), eggN = eggs.filter(a => S.ach[a.id]).length;
    const rares = VEHX.filter(v => v.rare), rN = rares.filter(v => S.cars.includes(v.id)).length;
    let h = `<div class="wm-row" style="gap:6px;flex-wrap:wrap;margin:4px 0 8px"><span class="wm-chip">FOUND ${tot}/${max}</span><span class="wm-chip" style="--c:#ffb020">RARE CARS ${rN}/${rares.length}</span><span class="wm-chip" style="--c:#b45cff">EASTER EGGS ${eggN}/${eggs.length}</span></div><div class="wm-list">`;
    for (const d of DISTS) {
      const lk = d.lvl > S.lvl, nm = SECRET_NAMES[d.id] || SECRET_NAMES.oldtown, rare = RARE_AT[d.id];
      const slots = Array.from({ length: 10 }, (_, i) => `<i class="${S.col.items[d.id + ':' + i] ? 'f' : ''}" style="--c:${d.col}">${S.col.items[d.id + ':' + i] ? '*' : ''}</i>`).join('');
      const secs = nm.map((s, i) => S.col.secrets[d.id + ':' + i] ? `<b style="color:#b45cff">${esc(s[0])}</b>` : '???').join(' · ');
      h += card(lk ? 'lock' : '', `<div class="wm-row"><span style="font-size:24px">${IC(d.ic)}</span><div class="wm-n" style="flex:1">${esc(d.name)}</div><span class="wm-chip" style="--c:${d.col}">${dCount(d.id, 'items') + dCount(d.id, 'secrets')}/12</span></div>
        <div class="wm-t">${esc(d.item)}</div><div class="wm-slots">${slots}</div><div class="wm-t">Secret places: ${secs}</div>${rare ? `<div class="wm-t">Rare vehicle: ${S.cars.includes(rare) ? '<b style="color:#ffb020">' + esc(CARS[rare].name) + '</b>' : '??? (' + esc((VBY[rare] || {}).rare || 'hidden') + ')'}</div>` : ''}`);
    }
    h += '</div><div class="wm-h">EASTER EGGS <small>Strange things to do. Found ones are explained.</small></div><div class="wm-list">';
    for (const a of eggs) { const on = S.ach[a.id]; h += card(on ? 'done' : '', `<div class="wm-row"><span style="font-size:22px">${IC(on ? 'egg' : 'unknown')}</span><div style="flex:1"><div class="wm-n">${on ? esc(a.name) : '???'}</div><div class="wm-t">${on ? esc(a.t) : 'Keep playing, and try strange things'}</div></div>${on ? '' : rew(a.cash, 0)}</div>`); }
    return h + '</div>';
  }

  /* ---------- achievements ---------- */
  function vAch() {
    const n = ACH.filter(a => S.ach[a.id]).length;
    let h = `<div class="wm-row" style="margin:2px 0 6px"><span class="wm-chip">${n} / ${ACH.length} UNLOCKED</span>${pbar(n / ACH.length)}</div>`;
    h += `<div class="wm-sl"><button class="${achCat === 'all' ? 'on' : ''}" data-a="acat:all">All</button>${ACH_CATS.map(([c, nm]) => `<button class="${achCat === c ? 'on' : ''}" data-a="acat:${c}">${nm}</button>`).join('')}</div><div class="wm-list">`;
    const list = ACH.filter(a => achCat === 'all' || a.cat === achCat).sort((a, b) => (!!S.ach[b.id] - !!S.ach[a.id]) || 0);
    for (const a of list) {
      const on = S.ach[a.id], hide = a.secret && !on, v = achV(a), N = achN(a), km = a.km;
      h += card(on ? 'done' : '', `<div class="wm-row"><span style="font-size:22px">${IC(on ? 'trophy' : hide ? 'unknown' : 'diamond')}</span><div style="flex:1;min-width:0"><div class="wm-n">${hide ? 'Secret achievement' : esc(a.name)}</div><div class="wm-t">${hide ? 'Hidden until you find it' : esc(a.t)}${a.title && !hide ? ' · Title: <b style="color:#ffd23f">' + esc(a.title) + '</b>' : ''}</div></div>${rew(a.cash, 0)}</div>
        ${hide ? '' : on ? `<div class="wm-t" style="color:#7ad957">Unlocked ${new Date(on).toLocaleDateString()}</div>` : pbar(v / N) + `<div class="wm-t">${km ? kmOf(v).toFixed(1) + ' / ' + kmOf(N).toFixed(0) + ' km' : fmt(Math.min(v, N)) + ' / ' + fmt(N)}</div>`}`);
    }
    return h + '</div>';
  }

  /* ---------- profile, stats, settings and the save ---------- */
  function vProfile() {
    const lv = levelOf(S.xp), st = S.st, ts = titlesOf(S);
    const road = []; for (let L = lv.L + 1; L <= lv.L + 40 && road.length < 8; L++) {
      const g = []; for (const u of LV_UNLOCK[L] || []) { const [k, id] = u.split(':'); g.push(k === 'mode' ? MODES.find(m => m.id === id).name + ' mode' : DBY[id].name); }
      const ms = MILESTONES[L]; if (ms) g.push(money(ms.cash) + ' + ' + (ms.item.startsWith('car:') ? CARS[ms.item.slice(4)].name : COSBY[ms.item].name));
      for (const c of COSM) if (c.how === 'lvl:' + L && !(ms && ms.item === c.id)) g.push(c.name);
      const t = LVTITLES.find(t => t[0] === L); if (t) g.push('Title: ' + t[1]);
      if (g.length) road.push(`<div><b>LV ${L}</b>${esc(g.join(' · '))}</div>`);
    }
    const S2 = [['Zombies killed', fmt(st.kills)], ['Headshots', fmt(st.heads)], ['Run over', fmt(st.roadkill)], ['Bosses', fmt(st.bosses)], ['Best combo', 'x' + st.combo], ['Set on fire', fmt(st.burn)], ['Blown up', fmt(st.boomkill)],
      ['Missions', fmt(st.missions)], ['Side quests', fmt(st.side)], ['Deliveries', fmt(st.deliveries)], ['Races', fmt(st.races)], ['Gold medals', fmt(st.golds)], ['Cone courses', fmt(st.courses)],
      ['Walked', kmOf(st.walk).toFixed(1) + ' km'], ['Driven', kmOf(st.drive).toFixed(1) + ' km'], ['Play time', dur2(st.playT * 1000)], ['Cars driven', fmt(st.carsIn)], ['Runs', fmt(st.runs)],
      ['Cash earned', money(st.earned)], ['Cash spent', money(st.spent)], ['Challenges', fmt(st.dailies + st.weeklies + st.fests)], ['Collectibles', colCount(S) + ' / ' + DISTS.length * 10], ['Secrets', secCount(S) + ' / ' + DISTS.length * 2], ['Achievements', ACH.filter(a => S.ach[a.id]).length + ' / ' + ACH.length]];
    const hi = S.hi, rec = [['Zombie Town', fmt(hi.city || 0)], ['Endless Waves', fmt(hi.zombie || 0) + (S.zbest ? ' · wave ' + S.zbest : '')], ['Blitz', fmt(hi.blitz || 0)], ['Explore', fmt(hi.explore || 0)], ['Race golds', Object.values(hi.race || {}).filter(r => r.m === 3).length + ' tracks']];
    const tg = (k, n, sub) => `<div class="wm-tg"><span>${n}${sub ? `<br><span class="wm-t">${sub}</span>` : ''}</span><button class="${S.set[k] !== false ? 'on' : ''}" data-a="set:${k}" aria-label="${n}"></button></div>`;
    let h = card('hot', `<div class="wm-row"><span class="wp-ring" style="width:64px;height:64px"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="#14161c" stroke="#2a2e38" stroke-width="5"/><circle cx="23" cy="23" r="20" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 20 * lv.into / lv.need).toFixed(1)} 200"/></svg><b style="font-size:24px">${lv.L}</b></span>
      <div style="flex:1;min-width:0"><div class="wm-n" style="font-size:22px">${esc(lvlTitle())}</div><div class="wm-t">Level ${lv.L} · ${fmt(lv.into)} / ${fmt(lv.need)} XP to level ${lv.L + 1} · ${fmt(S.xp)} XP in all</div>${pbar(lv.into / lv.need)}</div></div>`);
    h += `<div class="wm-h">TITLE <small>${ts.length} earned · levels and achievements give more</small></div><div class="wm-sl">${ts.map(t => `<button class="${t === S.title ? 'on' : ''}" data-a="title:${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="wm-h">COMING UP</div><div class="wm-road">${road.join('') || '<div>Max level reached. Legend.</div>'}</div>`;
    h += `<div class="wm-h">STATS</div><div class="wm-st">${S2.map(([n, v]) => `<div>${n}<b>${v}</b></div>`).join('')}</div>`;
    h += `<div class="wm-h">PERSONAL BESTS</div><div class="wm-st">${rec.map(([n, v]) => `<div>${n}<b>${v}</b></div>`).join('')}</div>`;
    h += `<div class="wm-h">SETTINGS</div>${tg('haptics', 'Vibration', 'Buzz on hits and crashes (phones)')}${tg('shake', 'Screen shake')}${tg('notif', 'Pop-up cards', 'Challenges, achievements and finds (level-ups always show)')}${tg('hints', 'Mission arrow', 'Point the way to your objective')}`;
    h += `<div class="wm-tg"><span>Graphics<br><span class="wm-t">Low is smoother on older phones</span></span><span class="wm-sl" style="margin:0">${['low', 'auto', 'high'].map(q => `<button class="${S.set.quality === q ? 'on' : ''}" data-a="qual:${q}">${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</span></div>`;
    h += `<div class="wm-h">YOUR SAVE</div>${card('', `<div class="wm-t">Progress saves on this device by itself, with a backup copy. To move it to another device, copy your save code there and load it. (Online cloud saves are not switched on yet.)</div>
      <div class="wm-row" style="flex-wrap:wrap"><button class="wm-b blue" data-a="export">COPY SAVE CODE</button><button class="wm-b" data-a="import">LOAD SAVE CODE</button></div><textarea class="wm-ta" id="wmCode" placeholder="Paste a save code here, then LOAD SAVE CODE" spellcheck="false"></textarea>`)}`;
    h += `<div class="wm-t" style="text-align:center;margin-top:12px">No ads. No purchases. Everything is earned by playing.</div>`;
    return h;
  }

  /* ---------- canvases: car pictures, wardrobe items, the doll ---------- */
  function paintCanvases() {
    for (const c of metaEl.querySelectorAll('canvas[data-gcar]')) { const g = c.getContext('2d'), s = c.width / 200; g.scale(s, s); g.translate(100, 60); g.rotate(-.12); const d = CARS[c.dataset.gcar], k = Math.min(2.2, 150 / (d.len || 60)); carIcon(g, c.dataset.gcar, 0, 0, k, c.dataset.paint); }
    for (const c of metaEl.querySelectorAll('canvas[data-cos]')) cosPreview(c.getContext('2d'), COSBY[c.dataset.cos], c.width, c.height);
    const dl = $id('wmDoll'); if (dl) { dollDraw(); let dx = null;
      dl.onpointerdown = e => { dx = e.clientX; dl.setPointerCapture(e.pointerId); };
      dl.onpointermove = e => { if (dx === null) return; dollA += (e.clientX - dx) * .02; dx = e.clientX; dollDraw(); };
      dl.onpointerup = dl.onpointercancel = () => { dx = null; }; }
  }

  /* ---------- taps ---------- */
  function metaClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; K.audio && K.audio();
    const a = b.dataset.a, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), id = i < 0 ? '' : a.slice(i + 1), ok = () => K.chime(659, [0, 4, 7, 12]), no = s => { msay(s); K.sfx(160, .12, 'square', .04); };
    const pay = n => { if (S.cash < n) { no('Not enough cash yet: play a run to earn more!'); return false; } S.cash -= n; S.st.spent += n; return true; };
    if (k === 'close') { closeMeta(); return; }
    if (k === 'view') { metaView = id; metaMsg = ''; K.sfx(800, .04, 'square', .03); renderMeta(); metaEl.querySelector('.wm-body').scrollTop = 0; return; }
    if (k === 'play') { startMission(id); return; }
    if (k === 'mode') { if (id === 'zombie') { MODE = 'zombie'; SUB = 'free'; } else { MODE = 'city'; SUB = id === 'city' ? 'free' : id; } go(); return; }
    if (k === 'race') { MODE = 'city'; SUB = 'race'; RACE_PICK = id; go(); return; }
    if (k === 'claim') { const [l, n] = id.split(':'), q = S.ch[l][+n]; if (q && q.done && !q.got) { const r = chRew(q); payCh(q); persist(); renderMeta(); const el = metaEl.querySelector(`[data-ch="${l}:${n}"]`); if (el) { el.classList.add('pop'); claimFx(el.querySelector('.wm-b') || el, r.cash); } achCheck(); } return; }
    if (k === 'slot') { wardSlot = id; }
    else if (k === 'cos') {
      const c = COSBY[id]; if (!c) return;
      if (S.cos.own.includes(id)) { S.cos.eq[c.slot] = id; msay('Wearing ' + c.name); K.sfx(900, .05, 'square', .04); }
      else if (c.how) { no(lockTxt(c) + ' to get the ' + c.name); }
      else if (c.lvl && S.lvl < c.lvl) { no('The ' + c.name + ' opens at level ' + c.lvl); }
      else if (pay(c.price)) { S.cos.own.push(id); S.cos.eq[c.slot] = id; msay(RAR[c.rar].n + ' ' + c.name + ' is yours!'); ok(); achCheck(); }
    }
    else if (k === 'gsel') { garSel = id; }
    else if (k === 'ride') { S.ride = id; msay('The ' + CARS[id].name + ' is your ride'); K.sfx(900, .05, 'square', .04); }
    else if (k === 'buycar') { const v = VBY[id]; if (v && !v.rare && !S.cars.includes(id)) { if (v.lvl && S.lvl < v.lvl) no('Opens at level ' + v.lvl); else if (pay(v.price)) { S.cars.push(id); S.ride = id; garSel = id; msay('The ' + CARS[id].name + ' is in your garage'); ok(); achCheck(); metaEl.querySelector('.wm-body').scrollTop = 0; } } }
    else if (k === 'paint') { const p = PAINTS[+id]; if (!garSel || !p) return; if ((S.veh.paint[garSel] || CARS[garSel].cols[0]) === p.c) return; if (p.lvl && S.lvl < p.lvl) no(p.n + ' opens at level ' + p.lvl); else if (pay(p.p)) { S.veh.paint[garSel] = p.c; S.st.paints++; msay('Painted ' + p.n); SFX('spray'); achCheck(); } }
    else if (k === 'mod') { const m = CMODS.find(q => q.id === id); if (!garSel || !m) return; const L = S.veh.mods[garSel] || (S.veh.mods[garSel] = []); if (L.includes(id)) return; if (m.lvl && S.lvl < m.lvl) no(m.name + ' opens at level ' + m.lvl); else if (pay(m.p)) { L.push(id); msay(m.name + ' fitted'); ok(); achCheck(); } }
    else if (k === 'glow') { if (garSel) S.veh.glow[garSel] = GLOWS[+id]; }
    else if (k === 'dist') { const d = DBY[id]; if (d && d.lvl <= S.lvl) { S.dist.cur = id; msay('Off to ' + d.name + '!'); ok(); persist(); if (K.state === 'title' && GAME.reset) { GAME.reset(); } } }
    else if (k === 'acat') { achCat = id; }
    else if (k === 'title') { S.title = id; msay('Title: ' + id); }
    else if (k === 'set') { S.set[id] = S.set[id] === false; }
    else if (k === 'qual') { S.set.quality = id; applyQuality(); }
    else if (k === 'export') { const code = CLOUD.pack(), ta = $id('wmCode'); ta.value = code; ta.select(); try { navigator.clipboard.writeText(code).then(() => { msay('Save code copied'); renderMetaMsg(); }, () => {}); } catch (e2) {} msay('Save code ready: copy it from the box'); renderMetaMsg(); return; }
    else if (k === 'import') { const o = CLOUD.unpack($id('wmCode').value); if (!o) { no('That save code is not valid'); renderMetaMsg(); return; } if (!confirm('Load this save? It replaces the progress on this device (level ' + levelOf(o.xp || 0).L + ', ' + money(o.cash || 0) + ').')) return; CLOUD.load(o); msay('Save loaded'); ok(); }
    persist(); renderMeta();
  }
  function renderMetaMsg() { const top = metaEl.querySelector('.ws-msg'); if (top) top.textContent = metaMsg; else { const t = metaEl.querySelector('.wm-tabs'); if (t) t.insertAdjacentHTML('afterend', `<div class="ws-msg">${esc(metaMsg)}</div>`); } }

  /* ---------- in the run: objective card, arrow, timers, radar blips ---------- */
  function misTarget() {
    const M = GS.mis; if (!M || !M.s) return null; const s = M.s, me = GS.pl.car || GS.pl;
    if (M.tgt && (s.k === 'go' || s.k === 'pick' || s.k === 'drop')) return M.tgt;
    if (s.k === 'ring' && M.rings) return M.rings[M.ri] || null;
    if (s.k === 'collect' && M.items && M.items.length) { let b = null, bd = 1e9; for (const it of M.items) { const d = hyp(it.x - me.x, it.y - me.y); if (d < bd) { bd = d; b = it; } } return b; }
    if (s.k === 'boss' && M.boss && !M.boss.dead) return M.boss;
    return null;
  }
  function misLine() {
    const M = GS.mis, s = M.s; if (!s) return ['', ''];
    const t = s.t || (s.k === 'car' ? 'Get in a car' : s.k === 'ring' ? 'Hit every checkpoint' : s.k === 'boss' ? 'Take down the boss' : s.k === 'calm' ? 'Lose the heat' : '');
    const n = s.k === 'kill' || s.k === 'wreck' ? M.k + '/' + s.n : s.k === 'collect' ? M.k + '/' + M.need : s.k === 'ring' ? M.ri + '/' + M.rings.length : s.k === 'heat' ? GS.stars + '/' + s.n + ' stars' : '';
    return [t, n];
  }
  // a little stopwatch drawn on the HUD canvas
  function clockIc(g, x, y, c) { g.save(); g.lineWidth = 2.6; g.strokeStyle = c; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(x, y + 1, 9, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = c; g.fillRect(x - 3, y - 12, 6, 3.4); g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x, y - 5); g.moveTo(x, y + 1); g.lineTo(x + 4, y + 3); g.stroke(); g.restore(); }
  function drawMetaHud(g, u, P, Tp, B, bo) {
    if (K.bot || !GS.sub || GS.pl.dead) return;
    const pos = Tp + (P ? 132 * u : 0) + (bo && !bo.dead ? 130 : 78) * u + (GS.ramp ? 26 * u : 0);
    g.save(); g.translate(W2, pos); g.scale(u, u);
    const panel = (w, h, c) => { g.fillStyle = 'rgba(14,16,22,.8)'; rrect(g, -w / 2, 0, w, h, 14); g.fill(); g.strokeStyle = c || 'rgba(255,210,63,.75)'; g.lineWidth = 2.5; g.stroke(); };
    if (GS.sub === 'blitz') { const t = Math.max(0, GS.blitzT), low = t < 15 && Math.floor(K.t * 4) % 2; panel(150, 40, low ? '#ff3b3b' : '#ff8a3d'); clockIc(g, -44, 21, low ? '#ff6a5a' : '#ffffff'); txt(g, '   ' + Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), 0, 21, HF(26), low ? '#ff6a5a' : '#ffffff', 'center', 5); g.translate(0, 48); }
    const M = GS.mis;
    if (GS.sub === 'race' && GS.race && !M) { txt(g, GS.race.tr.name.toUpperCase(), 0, 14, HF(18), '#4dfcff', 'center', 5); txt(g, 'Gold ' + GS.race.T.gold.toFixed(1) + 's · Silver ' + GS.race.T.silver.toFixed(1) + 's', 0, 38, BF(13), '#ffffff', 'center', 4); }
    if (M) {
      const [t, n] = misLine(), race = M.kind === 'race', time = race ? M.t + M.pen : M.time, w = Math.min(330, 70 + Math.max(t.length * 8.2, 120));
      panel(w, race ? 58 : 48, race ? '#4dfcff' : '#ffd23f');
      txt(g, (race ? M.m.name : M.m.name).toUpperCase(), 0, 13, HF(13), race ? '#4dfcff' : '#ffd23f', 'center', 3);
      txt(g, t + (n ? '  ' + n : ''), 0, 32, BF(14), '#ffffff', 'center', 4);
      if (race) { const T0 = GS.race.T, md = time <= T0.gold ? '#ffd23f' : time <= T0.silver ? '#cfd5df' : time <= T0.bronze ? '#d08a4a' : '#ff6a5a'; txt(g, time.toFixed(1) + 's', 0, 50, HF(16), md, 'center', 4); }
      else if (M.time > 0 && (M.s.time || M.s.k === 'survive')) { const low = M.time < 10 && Math.floor(K.t * 4) % 2; txt(g, Math.ceil(M.time) + 's', w / 2 - 22, 32, HF(16), low ? '#ff6a5a' : '#ffd23f', 'center', 4); }
      // the way there: an arrow turned to match the camera (up = ahead on screen), with the distance
      const tg = misTarget(); if (tg && S.set.hints !== false) {
        const me = GS.pl.car || GS.pl, d = hyp(tg.x - me.x, tg.y - me.y), rot = -Math.PI / 2 - (X ? X.cam.yaw : -Math.PI / 2), a = Math.atan2(tg.y - me.y, tg.x - me.x) + rot, y = (race ? 58 : 48) + 24;
        g.save(); g.translate(0, y); g.rotate(a); g.fillStyle = race ? '#4dfcff' : '#ffd23f'; g.strokeStyle = '#14161c'; g.lineWidth = 3; g.beginPath(); g.moveTo(16, 0); g.lineTo(-9, -11); g.lineTo(-3, 0); g.lineTo(-9, 11); g.closePath(); g.stroke(); g.fill(); g.restore();
        txt(g, Math.round(d / 16) + ' m', 30, y + 1, BF(12), '#ffffff', 'left', 3);
      }
    } else if (GS.sub === 'explore') {
      const d = DBY[GS.dist], n = (city.cols || []).filter(c => S.col.items[GS.dist + ':' + c.i]).length, sN = (city.secrets || []).filter(s => S.col.secrets[GS.dist + ':' + s.i]).length;
      panel(250, 30, '#7ad957'); txt(g, d.item + ' ' + n + '/' + (city.cols || []).length + ' · Secrets ' + sN + '/' + (city.secrets || []).length, 0, 16, BF(13), '#ffffff', 'center', 4);
    }
    g.restore();
  }
  // how much room the objective card takes, so the big banners sit below it
  function metaHudH() {
    if (K.bot || !GS || !GS.sub || GS.pl.dead) return 0; let h = 0;
    if (GS.sub === 'blitz') h += 48;
    if (GS.mis) h += (GS.mis.kind === 'race' ? 58 : 48) + (misTarget() && S.set.hints !== false ? 40 : 0); else if (GS.sub === 'race' && GS.race) h += 46; else if (GS.sub === 'explore') h += 36;
    return h ? h + 20 : 0;
  }
  function metaRadar(dot, blink) {
    if (K.bot || !GS.sub) return;
    const M = GS.mis, tg = M && misTarget();
    if (M && M.rings) for (let i = M.ri + 1; i < Math.min(M.rings.length, M.ri + 3); i++) dot(M.rings[i].x, M.rings[i].y, 'rgba(77,252,255,.55)', 3.5);
    if (M && M.items) for (const it of M.items) dot(it.x, it.y, '#ffd23f', 3.5);
    if (!M) for (const gv of GS.givers || []) if (!gv.gone) dot(gv.x, gv.y, gv.kind === 'story' ? '#ffd23f' : gv.kind === 'side' ? '#4da3ff' : '#7ad957', gv.kind === 'story' ? 6 : 5);
    if (GS.sub === 'explore') { for (const c of city.cols || []) if (!S.col.items[GS.dist + ':' + c.i]) dot(c.x, c.y, '#4dfcff', 3.5); for (const s of city.secrets || []) if (!S.col.secrets[GS.dist + ':' + s.i]) dot(s.x, s.y, blink ? '#b45cff' : '#e0c0ff', 4.5); }
    if (tg) dot(tg.x, tg.y, blink ? '#ffffff' : (M.kind === 'race' ? '#4dfcff' : '#ffd23f'), 6.5);
  }
  // phones kill apps in the background: save the moment the game is hidden
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && S) { try { persist(); } catch (e) {} } });
  addEventListener('pagehide', () => { if (S) { try { persist(); } catch (e) {} } });
