  /* ============================================================================================================
     Menus for the long game: the profile bar on the title page, and one overlay for every menu page. Pages are
     grouped in categories, and the tab bar only shows the pages of the category you opened:
       Missions (Story, Daily, Weekly), Garage (My Cars, Dealer), Rewards (Rewards, Awards, Collection, Stats),
       Shop (Guns, Upgrades, Items, Style), Play (Modes, Districts) and Settings (Settings, How to Play).
     The gun shop (85-menu.js, #wcShop) draws the same header and tab bar, so Shop and Garage feel like one place.
     Built from the same data the game runs on (12-meta-data.js) and the same save (S), so everything is live.
     ============================================================================================================ */
  const META_CSS = `
#wcMeta .u-in.narrow{width:min(640px,100%)}
.wm-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px}
.wm-c{position:relative;display:flex;flex-direction:column;gap:7px;min-width:0;padding:10px 12px;background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh1)}
.wm-c.lock{opacity:.6}.wm-c.done{border-color:#2f6a2a}.wm-c.hot{border-color:var(--u-gold)}
.wm-c.pop{animation:uReveal .6s cubic-bezier(.2,1.5,.4,1)}
.wm-row{display:flex;align-items:center;gap:10px;min-width:0}
.wm-f{flex:1;min-width:0}
.wm-n{font:400 var(--u-f3)/1.12 var(--u-fh);color:#fff;min-width:0;overflow-wrap:anywhere}
.wm-t{font:700 12px/1.38 var(--u-fb);color:var(--u-sub)}
.wm-t b{color:#fff;font-weight:800}
.wm-ic{flex:none;width:40px;height:40px;display:grid;place-items:center;border-radius:var(--u-r2);background:var(--u-bg1);border:2px solid var(--u-ink);font-size:24px}
.wm-ic.n{font:400 18px var(--u-fh);color:var(--u-gold)}
.wm-chip{display:inline-flex;align-items:center;gap:4px;flex:none;font:400 var(--u-f1)/1 var(--u-fh);letter-spacing:.04em;padding:4px 8px;border-radius:999px;background:var(--u-ink);color:var(--c,var(--u-gold));white-space:nowrap}
.wm-p{height:8px;border-radius:4px;background:var(--u-ink);box-shadow:inset 0 0 0 1px var(--u-line);overflow:hidden;flex:1}.wm-p u{display:block;height:100%;border-radius:4px;background:var(--c,var(--u-gold));transition:width .6s ease-out}
.wm-rw{display:inline-flex;align-items:center;gap:8px;font:400 var(--u-f2)/1 var(--u-fh);white-space:nowrap}.wm-rw .c{color:var(--u-gold)}.wm-rw .x{color:#8fd0ff}
.wm-b{display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:none;border:var(--u-bd);border-radius:var(--u-r2);padding:7px 13px;font:400 15px/1 var(--u-fh);color:#fff;background:var(--u-bg3);box-shadow:var(--u-sh1);cursor:pointer;white-space:nowrap}
.wm-b:active{box-shadow:0 1px 0 var(--u-ink)!important}
.wm-b.pri,.wm-b.gold{background:var(--u-gold);color:var(--u-ink);box-shadow:var(--u-sh1),inset 0 -3px 0 rgba(0,0,0,.14)}
.wm-b.gray{background:var(--u-bg2);color:var(--u-dim);cursor:default}
.wm-b.dark{background:transparent;border-color:var(--u-line);color:var(--u-lime);box-shadow:none;cursor:default}
.wm-b.red{background:var(--u-red)}
.wm-b.claim{animation:uPulse 1.1s ease-in-out infinite}
.wm-fest{display:flex;align-items:center;gap:12px;padding:10px 12px;margin:2px 0 10px;border:var(--u-bd);border-left:6px solid var(--c);border-radius:var(--u-r3);background:var(--u-bg2);box-shadow:var(--u-sh1)}
.wm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.wm-it{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;padding:6px 5px 7px;background:var(--u-bg2);border:3px solid var(--u-ink);border-top:4px solid var(--r,var(--u-ink));border-radius:var(--u-r2);box-shadow:var(--u-sh1);cursor:pointer}
.wm-it.on{border-color:var(--u-gold);background:#2f2a1c}.wm-it canvas{width:84px;height:84px}
.wm-it .nm{font:400 12.5px/1.05 var(--u-fh);text-align:center;max-width:100%;overflow-wrap:anywhere}
.wm-it .pr{font:800 10.5px/1.2 var(--u-fb);color:var(--u-sub);text-align:center}.wm-it .pr.ok{color:var(--u-gold)}.wm-it .pr.own{color:var(--u-lime)}.wm-it .pr.on{color:#fff}
.wm-it .rr{position:absolute;top:3px;left:5px;font:400 9px var(--u-fh);color:var(--r);letter-spacing:.05em}.wm-it.lk canvas{filter:grayscale(1) brightness(.55)}
.wm-doll{display:flex;gap:12px;align-items:center;padding:8px 10px;margin-bottom:6px;background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh1)}
.wm-doll canvas{width:140px;height:160px;flex:none;touch-action:none;cursor:grab;background:radial-gradient(circle at 50% 70%,#3a4050,#191c23 70%);border-radius:var(--u-r2)}
.wm-sw{display:flex;flex-wrap:wrap;gap:7px}.wm-sw button{width:34px;height:34px;border-radius:50%;border:3px solid var(--u-ink);cursor:pointer;position:relative;box-shadow:0 2px 0 var(--u-ink)}.wm-sw button.on{outline:3px solid var(--u-gold);outline-offset:1px}.wm-sw button.lk{opacity:.45}
.wm-car{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.wm-car canvas{width:200px;height:96px;max-width:100%;background:#d4d9e1;border-radius:var(--u-r2);border:3px solid var(--u-ink)}
.wm-sl{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}.wm-sl button{background:var(--u-bg3);border:3px solid var(--u-ink);border-radius:999px;color:#fff;font:400 13px/1 var(--u-fh);padding:6px 11px;cursor:pointer;box-shadow:0 2px 0 var(--u-ink)}.wm-sl button.on{background:var(--u-gold);color:var(--u-ink)}
.wm-seg{display:flex;gap:4px;padding:4px;background:var(--u-bg1);border:var(--u-bd);border-radius:var(--u-r2)}.wm-seg button{flex:1;min-width:0;border:0;border-radius:8px;padding:8px 4px;background:transparent;color:var(--u-sub);font:400 14px/1 var(--u-fh);cursor:pointer}.wm-seg button.on{background:var(--u-gold);color:var(--u-ink)}
.wm-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}.wm-st div{background:var(--u-bg2);border:2px solid var(--u-ink);border-radius:var(--u-r2);padding:6px 10px;font:700 11px/1.3 var(--u-fb);color:var(--u-sub)}.wm-st b{display:block;font:400 18px/1.2 var(--u-fh);color:#fff}
.wm-set{background:var(--u-bg2);border:var(--u-bd);border-radius:var(--u-r3);box-shadow:var(--u-sh1);padding:2px 12px}
.wm-tg{display:flex;align-items:center;gap:12px;min-height:52px;padding:7px 0;border-bottom:2px solid var(--u-bg1)}.wm-tg:last-child{border-bottom:0}
.wm-tg .ic{font-size:22px}.wm-tg>span:nth-child(2){flex:1;min-width:0;font:400 15px/1.2 var(--u-fh)}.wm-tg .wm-t{display:block;font-size:11.5px}
.wm-tg button.sw{flex:none;width:54px;height:30px;border-radius:15px;border:3px solid var(--u-ink);background:var(--u-bg4);position:relative;cursor:pointer;padding:0}.wm-tg button.sw::after{content:'';position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}.wm-tg button.sw.on{background:var(--u-green)}.wm-tg button.sw.on::after{left:26px}
.wm-vol{flex:none;width:min(46%,220px);display:flex;align-items:center;gap:8px}.wm-vol output{width:38px;text-align:right;font:400 13px var(--u-fh);color:var(--u-sub)}
.wm-vol input{flex:1;min-width:0;height:26px;margin:0;background:transparent;-webkit-appearance:none;appearance:none;touch-action:pan-x;cursor:pointer;--p:50%}
.wm-vol input::-webkit-slider-runnable-track{height:10px;border-radius:5px;border:2px solid var(--u-ink);background:linear-gradient(90deg,var(--u-gold) var(--p),var(--u-bg1) var(--p))}
.wm-vol input::-moz-range-track{height:6px;border-radius:5px;border:2px solid var(--u-ink);background:linear-gradient(90deg,var(--u-gold) var(--p),var(--u-bg1) var(--p))}
.wm-vol input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-8px;border-radius:50%;background:#fff;border:3px solid var(--u-ink)}
.wm-vol input::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid var(--u-ink)}
.wm-ta{width:100%;min-height:64px;margin:4px 0 8px;background:var(--u-bg1);color:var(--u-sub);border:2px solid var(--u-line);border-radius:var(--u-r2);font:600 11px monospace;padding:6px;box-sizing:border-box;user-select:text;-webkit-user-select:text}
.wm-slots{display:flex;flex-wrap:wrap;gap:5px}.wm-slots i{width:22px;height:22px;border-radius:6px;background:var(--u-ink);border:2px solid var(--u-line)}.wm-slots i.f{background:var(--c);border-color:var(--u-ink)}
.wm-road{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}.wm-road div{flex:none;background:var(--u-bg2);border:2px solid var(--u-ink);border-radius:var(--u-r2);padding:6px 9px;font:700 11px/1.3 var(--u-fb);color:var(--u-sub);max-width:160px}.wm-road b{display:block;font:400 14px var(--u-fh);color:var(--u-gold)}
.wm-how{display:flex;gap:12px;align-items:flex-start}.wm-how p{margin:0;font:700 14px/1.45 var(--u-fb);color:#dfe3ea}.wm-how p b{display:block;font:400 17px/1.2 var(--u-fh);color:#fff;margin-bottom:3px}
.wm-empty{text-align:center;align-items:center;padding:18px 12px}.wm-empty>.ic{font-size:40px}
.wm-foot{text-align:center;margin-top:14px}
@media (max-width:520px){.wm-list{grid-template-columns:1fr}.u-tab svg{display:none}.u-tab{font-size:15px;padding:8px 2px}.u-title{font-size:23px}.u-cash{font-size:18px}.wm-doll canvas{width:120px;height:140px}.wm-vol{width:46%}}
@media (max-width:360px){.u-tab{font-size:13.5px}}
@media (orientation:landscape) and (max-height:560px){.u-tabs{margin:8px 0 6px}.u-head{min-height:40px}.u-back{width:40px;height:40px}}
`;
  let barShown = null, metaEl = null, metaView = 'mis', metaFrom = 'sTitle', metaCat = 'mis', wardSlot = 'hat', garSel = null, achCat = 'all', dollA = .55, metaMsg = '', metaMsgT = 0, metaReveal = '', metaCashDelay = 0;
  // the categories: [kind, id, label, icon]; kind 'v' is a page of this overlay, 's' a tab of the shop overlay
  const CATS = {
    mis: { t: 'MISSIONS', tabs: [['v', 'mis', 'Daily', 'cal'], ['v', 'wk', 'Weekly', 'star']] },
    garage: { t: 'GARAGE', tabs: [['v', 'garage', 'My Cars', 'car'], ['s', 'garage', 'Dealer', 'cart']] },
    rewards: { t: 'REWARDS', tabs: [['v', 'claim', 'Rewards', 'gift'], ['v', 'ach', 'Awards', 'trophy'], ['v', 'book', 'Collection', 'book'], ['v', 'prof', 'Stats', 'chart']] },
    shop: { t: 'SHOP', tabs: [['s', 'guns', 'Guns', 'gun'], ['s', 'up', 'Upgrades', 'bolt'], ['s', 'items', 'Items', 'bag'], ['v', 'style', 'Style', 'shirt']] },
    play: { t: 'ZOMBIE TOWN', tabs: [['v', 'modes', 'Modes', 'grid'], ['v', 'dist', 'Districts', 'pin']] },
    set: { t: 'SETTINGS', tabs: [['v', 'set', 'Settings', 'gear'], ['v', 'how', 'How to Play', 'help']] },
  };
  const catOf = (k, id) => Object.keys(CATS).find(c => CATS[c].tabs.some(t => t[0] === k && t[1] === id)) || 'rewards';
  const lvlTitle = () => (S.title || 'Survivor');
  const dur2 = ms => { const m = Math.max(0, Math.floor(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? d + 'd ' + h + 'h' : h ? h + 'h ' + (m % 60) + 'm' : (m % 60) + 'm'; };
  const lockTxt = c => c.how ? (c.how.startsWith('lvl:') ? 'Reach level ' + c.how.slice(4) : c.how.startsWith('ach:') ? (ACBY[c.how.slice(4)] && ACBY[c.how.slice(4)].secret && !S.ach[c.how.slice(4)] ? 'A secret achievement' : 'Achievement: ' + (ACBY[c.how.slice(4)] || { name: '?' }).name) : c.how.startsWith('sea') ? seaLockTxt(c.how) : 'Special') : c.lvl && S.lvl < c.lvl ? 'Level ' + c.lvl : money(c.price);
  const unclaimed = l => l.filter(q => q.done && !q.got).length;
  function tabBadge(k, id) {
    if (k !== 'v' || !S) return 0;
    if (id === 'ch') return unclaimed(S.ch.daily); if (id === 'wk') return unclaimed(S.ch.weekly) + unclaimed(S.ch.fch);
    if (id === 'claim') return chReady() + (wheelReady() ? 1 : 0);
    if (id === 'dist') return DISTS.filter(q => q.lvl <= S.lvl && !S.dist.seen[q.id]).length;
    return 0;
  }
  // the header and tab bar every overlay shares
  const uiHead = (cat, cashId) => `<div class="u-head"><button class="u-back" data-a="close" aria-label="Back">${IC('back')}</button><span class="u-title">${CATS[cat].t}</span>${cat === 'set' ? '' : cashPill(cashId)}</div>`;
  const uiTabs = (cat, k, id) => CATS[cat].tabs.length < 2 ? '' : `<div class="u-tabs" role="tablist">${CATS[cat].tabs.map(([tk, tid, n, ic]) => { const bd = tabBadge(tk, tid); return `<button class="u-tab${tk === k && tid === id ? ' on' : ''}" role="tab" data-a="${tk === 'v' ? 'view' : 'tab'}:${tid}">${IC(ic)}<span>${n}</span>${bd ? `<span class="u-bd">${bd}</span>` : ''}</button>`; }).join('')}</div>`;
  // the four big buttons on the home screen
  function openCat(v, from) {
    if (v === 'shop') openShopUI('guns', from);
    else openMeta(v === 'rewards' ? 'claim' : v === 'garage' ? 'garage' : v === 'mis' ? 'mis' : v, from);
  }

  /* ---------- title page: the profile bar ---------- */
  function metaMenu() {
    if (metaEl) return;
    const st = document.createElement('style'); st.textContent = META_CSS; document.head.appendChild(st);
    metaEl = document.createElement('div'); metaEl.id = 'wcMeta'; metaEl.className = 'u-scrim u-ui'; metaEl.hidden = true; document.body.appendChild(metaEl);
    metaEl.addEventListener('click', e => asMenu(() => metaClick(e)));
    // the volume sliders write the settings live
    metaEl.addEventListener('input', e => {
      const t = e.target; if (!t.dataset || !t.dataset.vol || !S) return;
      S.set[t.dataset.vol] = Math.round(+t.value) / 100; t.style.setProperty('--p', t.value + '%');
      const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.dataset.vol === 'zoom' ? zoomTxt(+t.value / 100) : t.value + '%';
      typeof auVol === 'function' && auVol();
    });
    metaEl.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.vol) { persist(); if (t.dataset.vol === 'vSfx') SFX('ui'); } });
    setInterval(() => { if (S && $id('sTitle') && !$id('sTitle').hidden && (!metaEl || metaEl.hidden)) profBar(); }, 30000);
  }
  function profBar() {
    const el = $id('wcStats'); if (!el || !S) return false;
    const lv = levelOf(S.xp), k = lv.into / lv.need, C = 2 * Math.PI * 20;
    // the bar fills from what it showed last time (XP earned in a run fills in when you come back)
    const p = barShown === null || barShown > S.xp ? null : levelOf(barShown), k0 = !p || reduced() ? k : p.L < lv.L ? 0 : p.into / p.need; barShown = S.xp;
    el.innerHTML = `<span class="wp-ring"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="#0e1014" stroke="#2e3340" stroke-width="5"/><circle cx="23" cy="23" r="20" fill="none" stroke="#ffc531" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C * k0).toFixed(1)} ${C.toFixed(1)}"/></svg><b>${lv.L}</b></span>
      <span class="wp-mid"><span class="wp-t">${esc(lvlTitle())} <i>LEVEL ${lv.L}</i></span><span class="wp-x"><u style="width:${(k0 * 100).toFixed(1)}%"></u></span><span class="wp-s">${fmt(lv.into)} / ${fmt(lv.need)} XP</span></span>
      ${cashPill('wpCash')}`;
    rollCash($id('wpCash'));
    if (k0 !== k) requestAnimationFrame(() => requestAnimationFrame(() => { const u = el.querySelector('.wp-x u'), c = el.querySelectorAll('.wp-ring circle')[1]; if (u) u.style.width = (k * 100).toFixed(1) + '%'; if (c) c.style.strokeDasharray = (C * k).toFixed(1) + ' ' + C.toFixed(1); }));
    applyQuality();
    return true;
  }
  // graphics quality lives in the 3D code (gfxQuality, 75-gfx.js): 'low' | 'medium' | 'high' | 'auto'
  function applyQuality() {
    typeof gfxQuality === 'function' && gfxQuality(S.set.quality);
  }

  /* ---------- the overlay ---------- */
  function openMeta(v, from, quiet) {
    if (!metaEl || K.state === 'play') return; asMenu(() => { chRoll(); achCheck(); });   // as a menu tap: rolled-over rewards pay their XP on the title screen too
    metaView = v || metaView; metaCat = catOf('v', metaView); metaFrom = from || (K.state === 'over' ? 'sOver' : 'sTitle');
    const f = $id(metaFrom); if (f) f.hidden = true; metaEl.hidden = false; metaMsg = ''; renderMeta(); metaEl.querySelector('.u-body').scrollTop = 0;
    if (!quiet) { metaEl.classList.add('enter'); setTimeout(() => metaEl.classList.remove('enter'), 300); SFX('ui'); }
  }
  function closeMeta() { if (!metaEl || metaEl.hidden) return; metaEl.hidden = true; const f = $id(metaFrom); if (f && (K.state === 'title' || K.state === 'over')) f.hidden = false; SFX('uiback'); persist(); menuStats(); }
  function msay(s) { metaMsg = s; metaMsgT = performance.now(); }
  const VIEWS = () => ({ mis: vDaily, ch: vDaily, wk: vWeekly, modes: vModes, style: vWardrobe, garage: vGarage, dist: vDistricts, book: vBook, ach: vAch, prof: vProfile, claim: vClaim, set: vSettings, how: vHow });
  function renderMeta() {
    const keep = metaEl.querySelector('.u-body'), top = keep ? keep.scrollTop : 0;
    const fn = VIEWS()[metaView] || vClaim, body = fn(), hot = metaMsg && performance.now() - metaMsgT < 2600;
    metaEl.innerHTML = `<div class="u-in${metaCat === 'set' ? ' narrow' : ''}">${uiHead(metaCat, 'wmCash')}${uiTabs(metaCat, 'v', metaView)}
      ${hot ? `<div class="u-msg hot">${esc(metaMsg)}</div>` : ''}<div class="u-body">${body}</div></div>`;
    metaEl.querySelector('.u-body').scrollTop = top;
    paintCanvases();
    rollCash($id('wmCash'), metaCashDelay); metaCashDelay = 0;
    if (metaReveal) { const el = metaEl.querySelector(`[data-a="${metaReveal}"]`); if (el) el.classList.add('u-reveal'); metaReveal = ''; }
  }
  const card = (cls, inner, attr = '') => `<div class="wm-c ${cls}" ${attr}>${inner}</div>`;
  const pbar = (k, c) => `<div class="wm-p" style="--c:${c || '#ffc531'}"><u style="width:${(Math.max(0, Math.min(1, k)) * 100).toFixed(1)}%"></u></div>`;
  const rew = (cash, xp) => `<span class="wm-rw">${cash ? `<span class="c">+${money(cash)}</span>` : ''}${xp ? `<span class="x">+${fmt(xp)} XP</span>` : ''}</span>`;
  const ict = (n, cls) => `<span class="wm-ic${cls ? ' ' + cls : ''}">${IC(n)}</span>`;

  /* ---------- missions ---------- */
  function misCard(m, kind, extra) {
    const done = (S.ms.done[m.id] || 0) > 0, ok = misAvail(m), npc = m.npc && NBY[m.npc], dl = npc && DBY[npc.dist], dOk = !dl || dl.lvl <= S.lvl;
    const k = done && kind !== 'job' ? .25 : 1, state = !ok || !dOk ? 'lock' : done ? 'done' : 'hot';
    const why = !dOk ? `Unlocks with ${dl.name} (level ${dl.lvl})` : !ok ? (m.lvl && S.lvl < m.lvl ? 'Reach level ' + m.lvl : kind === 'story' ? 'Finish the mission before it' : 'Finish ' + ((ALLMISS().find(q => q.id === m.after) || {}).name || 'the quest before')) : '';
    const btn = state === 'lock' ? `<span class="wm-chip" style="--c:#a3abb9">${IC('lock')}</span>` : `<button class="wm-b ${done ? '' : 'pri'}" data-a="play:${m.id}">${done ? 'REPLAY' : 'PLAY ' + IC('play')}</button>`;
    return card(state, `<div class="wm-row">${extra || ''}<div class="wm-f"><div class="wm-n">${esc(m.name)}${done ? ' ' + IC('tick') : ''}</div><div class="wm-t">${esc(why || m.txt)}</div></div>${btn}</div>
      <div class="wm-row" style="justify-content:space-between;flex-wrap:wrap;gap:4px 10px">${rew(Math.round(m.cash * k), Math.round(m.xp * k))}<span class="wm-t">${m.steps.length} step${m.steps.length > 1 ? 's' : ''}${dl ? ' · ' + esc(dl.name) : ''}${done && kind !== 'job' ? ' · replay pays 25%' : ''}</span></div>`);
  }
  function vMissions() {
    const sd = STORY.filter(m => S.ms.done[m.id] > 0).length;
    let h = seaMisUI() + `<div class="u-h">Story <small>${sd} / ${STORY.length} done · plays in Zombie Town, in your district</small></div><div class="wm-list">`;
    h += STORY.map((m, i) => misCard(m, 'story', `<span class="wm-ic n">${i + 1}</span>`)).join('') + '</div>';
    h += `<div class="u-h">Survivors <small>Side quests: each survivor lives in their own district</small></div>`;
    for (const n of NPCS) {
      const qs = SIDEQ.filter(q => q.npc === n.id), dn = qs.filter(q => S.ms.done[q.id] > 0).length, d = DBY[n.dist];
      h += `<div class="u-h" style="font-size:16px;margin-top:10px">${IC(d.ic)} ${esc(n.name)} <small>${esc(d.name)} · ${dn}/${qs.length} · "${esc(n.line)}"</small></div><div class="wm-list">${qs.map(q => misCard(q, 'side')).join('')}</div>`;
    }
    h += `<div class="u-h">Jobs <small>Quick jobs: they also pop up as green markers while you free-roam Zombie Town</small></div><div class="wm-list">${JOBS.map(j => misCard(j, 'job', ict(j.ic))).join('')}</div>`;
    return h;
  }
  function startMission(id) {
    const m = misDef(id); if (!m || !misAvail(m)) return;
    const npc = m.npc && NBY[m.npc]; if (npc && DBY[npc.dist].lvl <= S.lvl) S.dist.cur = npc.dist;
    QUEUED = id; SUB = 'free'; MODE = 'city'; go();
  }
  function go() { persist(); metaEl.hidden = true; const f = $id(metaFrom); if (f) f.hidden = false; kitStart(); }

  /* ---------- modes and districts (opened from the Zombie Town card) ---------- */
  function vModes() {
    const d = DBY[S.dist.cur] || DISTS[0], hi = S.hi, lockL = m => m.lvl > S.lvl;
    const mc = (m, inner, btn) => card(lockL(m) ? 'lock' : '', `<div class="wm-row">${ict(m.ic || (m.id === 'zombie' ? 'zombie' : 'city'))}<div class="wm-f"><div class="wm-n">${m.name}</div><div class="wm-t">${m.sub}</div></div>${lockL(m) ? `<span class="wm-chip" style="--c:#a3abb9">${IC('lock')} LV ${m.lvl}</span>` : btn}</div>${inner}`);
    const best = (v, lab) => `<div class="wm-t">${v ? 'Personal best: <b>' + fmt(v) + '</b> ' + lab + ' · beat it for a bonus' : 'No score yet: set your first personal best'}</div>`;
    const pb = id => `<button class="wm-b pri" data-a="mode:${id}">PLAY ${IC('play')}</button>`;
    let h = `<div class="u-h">Play <small>${esc(d.name)} · change it in Districts</small></div><div class="wm-list">`;
    h += mc(MODES[0], best(hi.city, 'mayhem'), pb('city'));
    h += mc(MODES[1], best(hi.zombie, 'mayhem') + (S.zbest ? `<div class="wm-t">Highest wave: <b>${S.zbest}</b></div>` : ''), pb('zombie'));
    h += mc(MODES[2], best(hi.blitz, 'points') + `<div class="wm-t">${BLITZ_T / 60} minutes on the clock. Grab ${IC('clock')} pickups for +10s. Highest mayhem wins.</div>`, pb('blitz'));
    h += mc(MODES[4], `<div class="wm-t">No cops, fewer zombies. Hunt the ${esc(d.item)} (${(city && city.dist === d.id ? (city.cols || []).filter(c => S.col.items[d.id + ':' + c.i]).length : Object.keys(S.col.items).filter(k => k.startsWith(d.id + ':')).length)}/10) and the 2 secrets: they show on your radar.</div>`, pb('explore'));
    h += '</div>';
    const m = MODES[3];
    h += `<div class="u-h">Racing <small>${esc(d.name)} tracks · gold, silver and bronze times · ${fest().raceK ? '<b style="color:#4dfcff">Speed Week: double race rewards!</b>' : 'race in your own ride'}</small></div><div class="wm-list">`;
    const rb = hi.race || {};
    for (const tr of raceTracks(d.id)) {
      const b = rb[tr.id], md = b ? ['', 'bronze', 'silver', 'gold'][b.m || 0] : '';
      h += card(lockL(m) ? 'lock' : b && b.m === 3 ? 'done' : '', `<div class="wm-row">${ict(md || 'flag')}<div class="wm-f"><div class="wm-n">${esc(tr.name)}</div><div class="wm-t">${tr.cps} checkpoints${tr.cones ? ' · cones: +2s each hit' : ''} · ${b ? 'best ' + b.t.toFixed(2) + 's' : 'not raced yet'}</div></div>${lockL(m) ? `<span class="wm-chip" style="--c:#a3abb9">${IC('lock')} LV ${m.lvl}</span>` : `<button class="wm-b pri" data-a="race:${tr.id}">RACE ${IC('play')}</button>`}</div>`);
    }
    return h + '</div>';
  }
  const dCount = (d, kind) => Object.keys(S.col[kind]).filter(k => k.startsWith(d + ':')).length;
  function vDistricts() {
    let h = `<div class="wm-t" style="margin:2px 2px 10px">Each district is its own city: its own streets, weather, collectibles, secrets, race tracks and a hidden rare car. Old Town is the original map.</div><div class="wm-list">`;
    for (const d of DISTS) {
      const lk = d.lvl > S.lvl, cur = S.dist.cur === d.id, rare = RARE_AT[d.id], hasR = rare && S.cars.includes(rare), npc = NPCS.find(n => n.dist === d.id);
      h += card(lk ? 'lock' : cur ? 'hot' : '', `<div class="wm-row">${ict(d.ic)}<div class="wm-f"><div class="wm-n" style="color:${d.col}">${esc(d.name)}${S.dist.seen[d.id] || lk ? '' : ' <span class="wm-chip" style="--c:#ff5a5a">NEW</span>'}</div><div class="wm-t">${esc(d.text)}</div></div>
        ${lk ? `<span class="wm-chip" style="--c:#a3abb9">${IC('lock')} LV ${d.lvl}</span>` : cur ? `<button class="wm-b dark">${IC('tick')} HERE</button>` : `<button class="wm-b pri" data-a="dist:${d.id}">GO</button>`}</div>
        <div class="wm-t">${esc(d.item)} ${dCount(d.id, 'items')}/10 · Secrets ${dCount(d.id, 'secrets')}/2${rare ? ' · Rare car ' + (hasR ? IC('tick') : '?') : ''} · Weather: ${[...new Set(d.weather)].join(', ')}</div>`);
    }
    return h + '</div>';
  }

  /* ---------- challenges (Missions > Daily and Weekly) ---------- */
  function chCard(q, i, list) {
    const r = chRew(q), c = q.fi !== undefined ? fest().col : CH_REW[q.d].c, t = chDef(q), p = t && t.km ? q.p.toFixed(1) : fmt(Math.floor(q.p));
    const btn = q.got ? `<button class="wm-b dark">${IC('tick')} DONE</button>` : q.done ? `<button class="wm-b gold claim" data-a="claim:${list}:${i}">CLAIM</button>` : '';
    return card(q.got ? 'done' : q.done ? 'hot' : '', `<div class="wm-row"><span class="wm-chip" style="--c:${c}">${q.fi !== undefined ? 'EVENT' : CH_REW[q.d].d}</span><div class="wm-n wm-f">${esc(chText(q))}</div>${btn}</div>
      <div class="wm-row">${pbar(q.p / q.n, c)}<span class="wm-t" style="flex:none">${p} / ${t && t.km ? q.n : fmt(q.n)}${t && t.max ? ' (best run)' : ''}</span></div><div class="wm-row" style="justify-content:flex-end">${rew(r.cash, r.xp)}</div>`, `data-ch="${list}:${i}"`);
  }
  function vDaily() {
    const dn = S.ch.daily.filter(q => q.done).length;
    let h = `<div class="u-h">Today's missions <small>${dn} / ${S.ch.daily.length} done · 15 new ones in ${dur2(toMidnight())} · finished but unclaimed rewards are never lost</small></div><div class="wm-list">${S.ch.daily.map((q, i) => chCard(q, i, 'daily')).join('')}</div>`;
    h += seaMisUI();
    h += `<div class="wm-t wm-foot">Missions count in any mode, any district. Skip a day and nothing is lost. Done so far: ${S.st.dailies} daily · ${S.st.weeklies} weekly · ${S.st.fests} event</div>`;
    return h;
  }
  function vWeekly() {
    const f = fest();
    let h = `<div class="wm-fest" style="--c:${f.col}">${ict(f.ic)}<div class="wm-f"><div class="wm-n" style="color:${f.col}">${esc(f.name.toUpperCase())}</div><div class="wm-t">${esc(f.text)} Ends in ${dur2(toMonday())}; the next event is ${esc(FESTS[(FESTS.indexOf(f) + 1) % FESTS.length].name)}. Every event comes back.</div></div></div>`;
    h += `<div class="wm-list">${S.ch.fch.map((q, i) => chCard(q, i, 'fch')).join('')}</div>`;
    h += `<div class="u-h">Weekly <small>New in ${dur2(toMonday())}</small></div><div class="wm-list">${S.ch.weekly.map((q, i) => chCard(q, i, 'weekly')).join('')}</div>`;
    return h;
  }

  /* ---------- rewards waiting: the Death Wheel and challenge rewards to claim ---------- */
  function vClaim() {
    const ready = wheelReady(), L = [];
    for (const list of ['daily', 'weekly', 'fch']) S.ch[list].forEach((q, i) => { if (q.done && !q.got) L.push(chCard(q, i, list)); });
    let h = card(ready ? 'hot' : '', `<div class="wm-row">${ict('wheel')}<div class="wm-f"><div class="wm-n">Death Wheel</div><div class="wm-t">${ready ? 'Your free spin is ready: cash, a decoy, a free gun... or nothing.' : 'Next free spin in ' + wheelLeft()}</div></div><button class="wm-b ${ready ? 'pri claim' : ''}" data-a="wheel">${ready ? 'SPIN' : 'OPEN'}</button></div>`);
    h += `<div class="u-h">Ready to claim <small>${L.length ? L.length + ' reward' + (L.length > 1 ? 's' : '') : 'Finish challenges in Missions to earn more'}</small>${L.length > 1 ? `<button class="wm-b pri" style="margin-left:auto" data-a="claimall">CLAIM ALL</button>` : ''}</div>`;
    h += L.length ? `<div class="wm-list">${L.join('')}</div>` : card('wm-empty', `<span class="ic">${IC('gift')}</span><div class="wm-n">Nothing to claim right now</div><div class="wm-t">Daily and weekly challenges pay cash and XP. Achievements and level rewards are paid the moment you earn them.</div><div><button class="wm-b" data-a="view:ch">SEE CHALLENGES ${IC('chevR')}</button></div>`);
    const lv = levelOf(S.xp), road = levelRoad(lv.L, 4);
    if (road.length) h += `<div class="u-h">Level rewards <small>${fmt(lv.need - lv.into)} XP to level ${lv.L + 1}</small></div><div class="wm-road">${road.join('')}</div>`;
    return h;
  }
  function levelRoad(L0, max) {
    const road = []; for (let L = L0 + 1; L <= L0 + 40 && road.length < max; L++) {
      const g = []; for (const u of LV_UNLOCK[L] || []) { const [k, id] = u.split(':'); g.push(k === 'mode' ? MODES.find(m => m.id === id).name + ' mode' : DBY[id].name); }
      const ms = MILESTONES[L]; if (ms) g.push(money(ms.cash) + ' + ' + (ms.item.startsWith('car:') ? CARS[ms.item.slice(4)].name : COSBY[ms.item].name));
      for (const c of COSM) if (c.how === 'lvl:' + L && !(ms && ms.item === c.id)) g.push(c.name);
      const t = LVTITLES.find(t => t[0] === L); if (t) g.push('Title: ' + t[1]);
      if (g.length) road.push(`<div><b>LV ${L}</b>${esc(g.join(' · '))}</div>`);
    }
    return road;
  }
  function claimOne(l, n) { const q = S.ch[l] && S.ch[l][+n]; if (!q || !q.done || q.got) return 0; const c = chRew(q).cash; payCh(q); return c; }
  function claimFx(from, cash) {
    if (cash) { SFX('cash'); metaCashDelay = 450; }
    renderMeta(); if (cash) flyCoins(from, $id('wmCash'), 8);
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
    let h = `<div class="wm-doll"><canvas id="wmDoll" width="300" height="340"></canvas><div class="wm-f"><div class="wm-n" style="font-size:19px">${esc(lvlTitle())}</div><div class="wm-t">Drag the survivor to turn them round. What you wear here is what you wear in every run.</div>
      <div class="wm-t" style="margin-top:6px">${SLOTS.map(([sl, n]) => `${n}: <b>${esc((COSBY[S.cos.eq[sl]] || { name: '-' }).name)}</b>`).join(' · ')}</div><div class="wm-t" style="margin-top:6px">Owned <b>${S.cos.own.length} / ${COSM.length}</b></div></div></div>`;
    h += `<div class="wm-sl">${SLOTS.map(([sl, n]) => `<button class="${sl === wardSlot ? 'on' : ''}" data-a="slot:${sl}">${n}</button>`).join('')}</div><div class="wm-grid" style="margin-top:6px">`;
    for (const c of items) {
      const o = own(c.id), on = S.cos.eq[c.slot] === c.id, lk = !o && (c.how || (c.lvl && S.lvl < c.lvl)), R0 = RAR[c.rar];
      const btn = on ? '<span class="pr on">WEARING</span>' : o ? '<span class="pr own">TAP TO WEAR</span>' : `<span class="pr${!lk && S.cash >= c.price ? ' ok' : ''}">${lk ? IC('lock') + ' ' : ''}${esc(lockTxt(c))}</span>`;
      h += `<div class="wm-it${on ? ' on' : ''}${lk ? ' lk' : ''}" style="--r:${R0.c}" data-a="cos:${c.id}"><span class="rr">${R0.n.toUpperCase()}</span><canvas data-cos="${c.id}" width="168" height="168"></canvas><span class="nm">${esc(c.name)}</span>${btn}</div>`;
    }
    return h + '</div>';
  }
  function dollDraw() { const cv = $id('wmDoll'); if (!cv) return; const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); drawDoll(g, cv.width, cv.height, dollA, S.cos.eq); }

  /* ---------- garage: your cars, paint and mods (cars are bought in the Dealer tab) ---------- */
  function vGarage() {
    const owned = S.cars.slice(); if (!garSel || !CARS[garSel] || !S.cars.includes(garSel)) garSel = S.ride || owned[0] || null;
    let h = '';
    if (garSel && S.cars.includes(garSel)) {
      const d = CARS[garSel], paint = S.veh.paint[garSel] || d.cols[0], mods = S.veh.mods[garSel] || [], ride = S.ride === garSel;
      let arm = 0, spd = 0; for (const id of mods) { const m = CMODS.find(q => q.id === id); if (m) { arm += m.armor || 0; spd += m.speed || 0; } }
      h += card('', `<div class="wm-car"><canvas data-gcar="${garSel}" data-paint="${paint}" width="400" height="192"></canvas><div class="wm-f" style="min-width:150px;display:flex;flex-direction:column;gap:5px"><div class="wm-n" style="font-size:20px">${esc(d.name)}</div>
        <div class="wm-t">${RAR[vehRar(VBY[garSel] || { price: 0 })].n} · ${mods.length} mod${mods.length === 1 ? '' : 's'}</div>${sbar('SPEED', d.maxV * (1 + spd) / 650)}${sbar('ARMOR', d.hp * (1 + arm) / 760)}${sbar('GRIP', d.turn / 3.1)}
        <div style="margin-top:4px">${ride ? `<button class="wm-b dark">${IC('tick')} YOUR RIDE</button>` : `<button class="wm-b pri" data-a="ride:${garSel}">MAKE IT YOUR RIDE</button>`}</div></div></div>
        <div class="u-h" style="font-size:16px;margin:6px 0 2px">Paint <small>Each colour costs its price, on this car</small></div><div class="wm-sw">${PAINTS.map((p, i) => `<button title="${p.n}${seaPaintLock(p) ? ' (' + seaPaintLock(p) + ')' : p.lvl && S.lvl < p.lvl ? ' (level ' + p.lvl + ')' : ' · ' + money(p.p)}" aria-label="${p.n}" class="${p.c === paint ? 'on' : ''}${(p.lvl && S.lvl < p.lvl) || seaPaintLock(p) ? ' lk' : ''}" style="background:${p.dz ? `linear-gradient(135deg,${p.c} 45%,${p.dz[1]} 46% 62%,${p.c} 63%)` : p.c}" data-a="paint:${i}"></button>`).join('')}</div>
        <div class="u-h" style="font-size:16px;margin:8px 0 2px">Mods <small>Bought once per car, on for good</small></div><div class="wm-list" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${CMODS.map(m => { const has = mods.includes(m.id), lk = m.lvl && S.lvl < m.lvl; return `<div class="wm-c${has ? ' done' : lk ? ' lock' : ''}" style="padding:8px" data-k="mod:${m.id}"><div class="wm-n" style="font-size:14px">${m.name}</div><div class="wm-t">${m.text}</div>${has ? `<button class="wm-b dark">${IC('tick')} FITTED</button>` : lk ? `<button class="wm-b gray">${IC('lock')} LV ${m.lvl}</button>` : `<button class="wm-b ${S.cash < m.p ? 'gray' : 'pri'}" data-a="mod:${m.id}">${IC('coin')} ${money(m.p)}</button>`}</div>`; }).join('')}</div>
        ${mods.includes('glow') ? `<div class="u-h" style="font-size:16px;margin:8px 0 2px">Underglow colour</div><div class="wm-sw">${GLOWS.map((c, i) => `<button class="${(S.veh.glow[garSel] || GLOWS[0]) === c ? 'on' : ''}" style="background:${c}" data-a="glow:${i}"></button>`).join('')}</div>` : ''}`);
    }
    h += `<div class="u-h">Your cars <small>${owned.length} / ${VEHX.length} · tap one to paint and mod it</small><button class="wm-b" style="margin-left:auto" data-a="tab:garage">${IC('cart')} DEALER</button></div><div class="wm-grid">`;
    for (const t of owned) h += `<div class="wm-it${t === garSel ? ' on' : ''}" style="--r:${RAR[vehRar(VBY[t] || { price: 0 })].c}" data-a="gsel:${t}"><span class="rr">${S.ride === t ? 'RIDE' : ''}</span><canvas data-gcar="${t}" data-paint="${S.veh.paint[t] || CARS[t].cols[0]}" width="200" height="120" style="width:100px;height:60px"></canvas><span class="nm">${esc(CARS[t].name)}</span></div>`;
    if (!owned.length) h += `<div class="wm-t" style="grid-column:1/-1">No cars yet. Buy one in the Dealer, or find a rare one hidden in the districts.</div>`;
    return h + '</div>';
  }

  /* ---------- the collection book ---------- */
  function vBook() {
    const tot = colCount(S) + secCount(S), max = DISTS.length * 12, eggs = ACH.filter(a => a.secret), eggN = eggs.filter(a => S.ach[a.id]).length;
    const rares = VEHX.filter(v => v.rare), rN = rares.filter(v => S.cars.includes(v.id)).length;
    let h = `<div class="wm-row" style="gap:6px;flex-wrap:wrap;margin:2px 0 10px"><span class="wm-chip">FOUND ${tot}/${max}</span><span class="wm-chip" style="--c:#ffb020">RARE CARS ${rN}/${rares.length}</span><span class="wm-chip" style="--c:#b98cff">EASTER EGGS ${eggN}/${eggs.length}</span></div><div class="wm-list">`;
    for (const d of DISTS) {
      const lk = d.lvl > S.lvl, nm = SECRET_NAMES[d.id] || SECRET_NAMES.oldtown, rare = RARE_AT[d.id];
      const slots = Array.from({ length: 10 }, (_, i) => `<i class="${S.col.items[d.id + ':' + i] ? 'f' : ''}" style="--c:${d.col}"></i>`).join('');
      const secs = nm.map((s, i) => S.col.secrets[d.id + ':' + i] ? `<b style="color:#b98cff">${esc(s[0])}</b>` : '???').join(' · ');
      h += card(lk ? 'lock' : '', `<div class="wm-row">${ict(d.ic)}<div class="wm-n wm-f">${esc(d.name)}</div><span class="wm-chip" style="--c:${d.col}">${dCount(d.id, 'items') + dCount(d.id, 'secrets')}/12</span></div>
        <div class="wm-t">${esc(d.item)}</div><div class="wm-slots">${slots}</div><div class="wm-t">Secret places: ${secs}</div>${rare ? `<div class="wm-t">Rare vehicle: ${S.cars.includes(rare) ? '<b style="color:#ffb020">' + esc(CARS[rare].name) + '</b>' : '??? (' + esc((VBY[rare] || {}).rare || 'hidden') + ')'}</div>` : ''}`);
    }
    h += '</div><div class="u-h">Easter eggs <small>Strange things to do. Found ones are explained.</small></div><div class="wm-list">';
    for (const a of eggs) { const on = S.ach[a.id]; h += card(on ? 'done' : '', `<div class="wm-row">${ict(on ? 'egg' : 'unknown')}<div class="wm-f"><div class="wm-n">${on ? esc(a.name) : '???'}</div><div class="wm-t">${on ? esc(a.t) : 'Keep playing, and try strange things'}</div></div>${on ? '' : rew(a.cash, 0)}</div>`); }
    return h + '</div>';
  }

  /* ---------- achievements ---------- */
  function vAch() {
    const n = ACH.filter(a => S.ach[a.id]).length;
    let h = `<div class="wm-row" style="margin:2px 0 8px"><span class="wm-chip">${n} / ${ACH.length} UNLOCKED</span>${pbar(n / ACH.length)}</div>`;
    h += `<div class="wm-sl"><button class="${achCat === 'all' ? 'on' : ''}" data-a="acat:all">All</button>${ACH_CATS.map(([c, nm]) => `<button class="${achCat === c ? 'on' : ''}" data-a="acat:${c}">${nm}</button>`).join('')}</div><div class="wm-list" style="margin-top:6px">`;
    const list = ACH.filter(a => achCat === 'all' || a.cat === achCat).sort((a, b) => (!!S.ach[b.id] - !!S.ach[a.id]) || 0);
    for (const a of list) {
      const on = S.ach[a.id], hide = a.secret && !on, v = achV(a), N = achN(a), km = a.km;
      h += card(on ? 'done' : '', `<div class="wm-row">${ict(on ? 'trophy' : hide ? 'unknown' : 'diamond')}<div class="wm-f"><div class="wm-n">${hide ? 'Secret achievement' : esc(a.name)}</div><div class="wm-t">${hide ? 'Hidden until you find it' : esc(a.t)}${a.title && !hide ? ' · Title: <b style="color:#ffc531">' + esc(a.title) + '</b>' : ''}</div></div>${rew(a.cash, 0)}</div>
        ${hide ? '' : on ? `<div class="wm-t" style="color:#a6ea5c">Unlocked ${new Date(on).toLocaleDateString()}</div>` : `<div class="wm-row">${pbar(v / N)}<span class="wm-t" style="flex:none">${km ? kmOf(v).toFixed(1) + ' / ' + kmOf(N).toFixed(0) + ' km' : fmt(Math.min(v, N)) + ' / ' + fmt(N)}</span></div>`}`);
    }
    return h + '</div>';
  }

  /* ---------- profile and stats (Rewards > Stats) ---------- */
  function vProfile() {
    const lv = levelOf(S.xp), st = S.st, ts = titlesOf(S), road = levelRoad(lv.L, 8);
    const S2 = [['Zombies killed', fmt(st.kills)], ['Headshots', fmt(st.heads)], ['Run over', fmt(st.roadkill)], ['Bosses', fmt(st.bosses)], ['Best combo', 'x' + st.combo], ['Set on fire', fmt(st.burn)], ['Blown up', fmt(st.boomkill)],
      ['Daily missions', fmt(st.dailies)], ['Weekly missions', fmt(st.weeklies)], ['Races', fmt(st.races)], ['Gold medals', fmt(st.golds)], ['Cone courses', fmt(st.courses)],
      ['Walked', kmOf(st.walk).toFixed(1) + ' km'], ['Driven', kmOf(st.drive).toFixed(1) + ' km'], ['Play time', dur2(st.playT * 1000)], ['Cars driven', fmt(st.carsIn)], ['Runs', fmt(st.runs)],
      ['Cash earned', money(st.earned)], ['Cash spent', money(st.spent)], ['Challenges', fmt(st.dailies + st.weeklies + st.fests)], ['Collectibles', colCount(S) + ' / ' + DISTS.length * 10], ['Secrets', secCount(S) + ' / ' + DISTS.length * 2], ['Achievements', ACH.filter(a => S.ach[a.id]).length + ' / ' + ACH.length]];
    const hi = S.hi, rec = [['Zombie Town', fmt(hi.city || 0)], ['Endless Waves', fmt(hi.zombie || 0) + (S.zbest ? ' · wave ' + S.zbest : '')], ['Blitz', fmt(hi.blitz || 0)], ['Explore', fmt(hi.explore || 0)], ['Race golds', Object.values(hi.race || {}).filter(r => r.m === 3).length + ' tracks']];
    let h = card('hot', `<div class="wm-row"><span class="wp-ring" style="width:64px;height:64px"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="#0e1014" stroke="#2e3340" stroke-width="5"/><circle cx="23" cy="23" r="20" fill="none" stroke="#ffc531" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 20 * lv.into / lv.need).toFixed(1)} 200"/></svg><b style="font-size:24px">${lv.L}</b></span>
      <div class="wm-f" style="display:flex;flex-direction:column;gap:5px"><div class="wm-n" style="font-size:22px">${esc(lvlTitle())}</div><div class="wm-t">Level ${lv.L} · ${fmt(lv.into)} / ${fmt(lv.need)} XP to level ${lv.L + 1} · ${fmt(S.xp)} XP in all</div>${pbar(lv.into / lv.need)}</div></div>`);
    h += `<div class="u-h">Title <small>${ts.length} earned · levels and achievements give more</small></div><div class="wm-sl">${ts.map(t => `<button class="${t === S.title ? 'on' : ''}" data-a="title:${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
    h += `<div class="u-h">Coming up</div><div class="wm-road">${road.join('') || '<div>Max level reached. Legend.</div>'}</div>`;
    h += `<div class="u-h">Personal bests</div><div class="wm-st">${rec.map(([n, v]) => `<div>${n}<b>${v}</b></div>`).join('')}</div>`;
    h += `<div class="u-h">Stats</div><div class="wm-st">${S2.map(([n, v]) => `<div>${n}<b>${v}</b></div>`).join('')}</div>`;
    return h;
  }

  /* ---------- settings and how to play (the gear on the home screen) ---------- */
  function vSettings() {
    const vol = (k, ic, n, d) => { const v = Math.round((isFinite(S.set[k]) ? S.set[k] : d) * 100); return `<div class="wm-tg"><span class="ic">${IC(ic)}</span><span>${n}</span><span class="wm-vol"><input type="range" min="0" max="100" step="1" value="${v}" data-vol="${k}" style="--p:${v}%" aria-label="${n} volume"><output>${v}%</output></span></div>`; };
    const tg = (k, ic, n, sub, on) => `<div class="wm-tg"><span class="ic">${IC(ic)}</span><span>${n}${sub ? `<span class="wm-t">${sub}</span>` : ''}</span><button class="sw${on === undefined ? (S.set[k] !== false ? ' on' : '') : on ? ' on' : ''}" data-a="${k === 'mute' ? 'mute' : 'set:' + k}" aria-label="${n}" role="switch" aria-checked="${on === undefined ? S.set[k] !== false : !!on}"></button></div>`;
    let h = `<div class="u-h">Sound</div><div class="wm-set">${tg('mute', 'sound', 'Sound', 'All game sound on or off', !(K.save && K.save.mute))}${vol('vMus', 'music', 'Music', .55)}${vol('vSfx', 'sound', 'Sound effects', 1)}${vol('vAmb', 'wind', 'Ambience', .8)}</div>`;
    h += `<div class="u-h">Theme music <small>The song on the menus · tap one to hear it</small></div><div class="wm-seg" style="flex-wrap:wrap">${SONG_LIST.map(([q, n]) => `<button class="${(S.set.song || 'rising') === q ? 'on' : ''}" data-a="song:${q}">${n}</button>`).join('')}</div>`;
    const zv = Math.round(camZoomV() * 100);
    h += `<div class="u-h">Camera</div><div class="wm-set"><div class="wm-tg"><span class="ic">${IC('zoom')}</span><span>Camera zoom<span class="wm-t">Left: closer to you · Right: see more of the town</span></span><span class="wm-vol"><input type="range" min="0" max="100" step="1" value="${zv}" data-vol="zoom" style="--p:${zv}%" aria-label="Camera zoom"><output>${zoomTxt(zv / 100)}</output></span></div></div>`;
    h += `<div class="u-h">Gameplay</div><div class="wm-set">${tg('haptics', 'vibrate', 'Vibration', 'Buzz on hits and crashes (phones)')}${tg('shake', 'shake', 'Screen shake')}${tg('notif', 'cards', 'Pop-up cards', 'Challenges, achievements and finds (level-ups always show)')}${tg('hints', 'arrow', 'Mission arrow', 'Point the way to your objective')}</div>`;
    h += `<div class="u-h">Graphics <small>Low is smoother on older phones · Auto picks for your device</small></div><div class="wm-seg">${[['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['auto', 'Auto']].map(([q, n]) => `<button class="${S.set.quality === q ? 'on' : ''}" data-a="qual:${q}">${n}</button>`).join('')}</div>`;
    h += `<div class="wm-set">${tg('saver', 'bolt', 'Battery saver', 'Steady 30 fps and lighter effects: cooler and longer-lasting', !!S.set.saver)}${tg('south', 'compass', 'Southern Hemisphere', 'Seasons follow your calendar there: summer in December. The town changes on the next run', !!S.set.south)}</div>`;
    h += `<div class="u-h">Blood Effects <small>Low: mild cartoon blood that fades quickly · Off: no blood at all</small></div><div class="wm-seg">${[['off', 'Off'], ['low', 'Low']].map(([q, n]) => `<button class="${(S.set.blood || 'low') === q ? 'on' : ''}" data-a="blood:${q}">${n}</button>`).join('')}</div>`;
    h += `<div class="u-h">Your save</div>${card('', `<div class="wm-row" style="align-items:flex-start">${ict('save')}<div class="wm-t wm-f">Progress saves on this device by itself, with a backup copy. To move it to another device, copy your save code there and load it. (Online cloud saves are not switched on yet.)</div></div>
      <textarea class="wm-ta" id="wmCode" placeholder="Paste a save code here, then LOAD SAVE CODE" spellcheck="false"></textarea><div class="wm-row" style="flex-wrap:wrap;gap:8px"><button class="wm-b" data-a="export">COPY SAVE CODE</button><button class="wm-b" data-a="import">LOAD SAVE CODE</button></div>`)}`;
    h += `<div class="wm-t wm-foot">No ads. No purchases. Everything is earned by playing.</div>`;
    return h;
  }
  const HOW_IC = ['grid', 'cart', 'gun', 'car', 'bag', 'wheel', 'skull'], HOW_H = ['Two modes', 'The shop', 'Move and shoot', 'Drive', 'Health and items', 'Death Wheel', 'Combos, cops and bosses'];
  function vHow() {
    const named = GAME.how.length === HOW_H.length;
    return `<div class="wm-list" style="grid-template-columns:1fr">${GAME.how.map((t, i) => card('', `<div class="wm-how">${ict(HOW_IC[i] || 'star')}<p>${named ? `<b>${HOW_H[i]}</b>` : ''}${esc(t)}</p></div>`)).join('')}</div>`;
  }

  /* ---------- taps ---------- */
  function metaClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; K.audio && K.audio();
    const a = b.dataset.a, i = a.indexOf(':'), k = i < 0 ? a : a.slice(0, i), id = i < 0 ? '' : a.slice(i + 1), ok = () => K.chime(659, [0, 4, 7, 12]), no = s => { msay(s); K.sfx(160, .12, 'square', .04); };
    const pay = n => { if (S.cash < n) { no('Not enough cash yet: play a run to earn more!'); return false; } S.cash -= n; S.st.spent += n; return true; };
    if (k === 'close') { closeMeta(); return; }
    if (k === 'view') { metaView = id; metaCat = catOf('v', id); metaMsg = ''; SFX('ui'); renderMeta(); metaEl.querySelector('.u-body').scrollTop = 0; return; }
    // a tab of the shop overlay (Guns, Upgrades, Items, Dealer): hand over to it
    if (k === 'tab') { metaEl.hidden = true; SFX('ui'); persist(); openShopUI(id, metaFrom, true); return; }
    if (k === 'play') { startMission(id); return; }
    if (k === 'mode') { if (id === 'zombie') { MODE = 'zombie'; SUB = 'free'; } else { MODE = 'city'; SUB = id === 'city' ? 'free' : id; } go(); return; }
    if (k === 'race') { MODE = 'city'; SUB = 'race'; RACE_PICK = id; go(); return; }
    if (k === 'wheel') { persist(); openWheel(); return; }
    if (k === 'claim') { const [l, n] = id.split(':'), r0 = b.getBoundingClientRect(), c = claimOne(l, n); { persist(); claimFx(r0, c); const el = metaEl.querySelector(`[data-ch="${l}:${n}"]`); if (el) el.classList.add('pop'); achCheck(); } return; }
    if (k === 'claimall') { const r0 = b.getBoundingClientRect(); let c = 0; for (const l of ['daily', 'weekly', 'fch']) S.ch[l].forEach((q, n) => { c += claimOne(l, n); }); persist(); claimFx(r0, c); achCheck(); return; }
    if (k === 'slot') { wardSlot = id; }
    else if (k === 'cos') {
      const c = COSBY[id]; if (!c) return;
      if (S.cos.own.includes(id)) { S.cos.eq[c.slot] = id; msay('Wearing ' + c.name); K.sfx(900, .05, 'square', .04); }
      else if (c.how) { no(lockTxt(c) + ' to get the ' + c.name); }
      else if (c.lvl && S.lvl < c.lvl) { no('The ' + c.name + ' opens at level ' + c.lvl); }
      else if (pay(c.price)) { S.cos.own.push(id); S.cos.eq[c.slot] = id; msay(RAR[c.rar].n + ' ' + c.name + ' is yours!'); metaReveal = 'cos:' + id; SFX('unlock'); ok(); achCheck(); }
    }
    else if (k === 'gsel') { garSel = id; }
    else if (k === 'ride') { S.ride = id; msay('The ' + CARS[id].name + ' is your ride'); K.sfx(900, .05, 'square', .04); }
    else if (k === 'buycar') { const v = VBY[id]; if (v && !v.rare && !S.cars.includes(id)) { if (v.gems) no('Buy the ' + CARS[id].name + ' with Red Gems in the shop'); else if (v.lvl && S.lvl < v.lvl) no('Opens at level ' + v.lvl); else if (pay(v.price)) { S.cars.push(id); S.ride = id; garSel = id; msay('The ' + CARS[id].name + ' is in your garage'); SFX('unlock'); ok(); achCheck(); metaEl.querySelector('.u-body').scrollTop = 0; } } }
    else if (k === 'paint') { const p = PAINTS[+id]; if (!garSel || !p) return; if ((S.veh.paint[garSel] || CARS[garSel].cols[0]) === p.c) return; if (seaPaintLock(p)) no('The ' + p.n + ' is a ' + seaPaintLock(p)); else if (p.lvl && S.lvl < p.lvl) no(p.n + ' opens at level ' + p.lvl); else if (pay(p.p)) { S.veh.paint[garSel] = p.c; S.st.paints++; msay('Painted ' + p.n); SFX('spray'); achCheck(); } }
    else if (k === 'mod') { const m = CMODS.find(q => q.id === id); if (!garSel || !m) return; const L = S.veh.mods[garSel] || (S.veh.mods[garSel] = []); if (L.includes(id)) return; if (m.lvl && S.lvl < m.lvl) no(m.name + ' opens at level ' + m.lvl); else if (pay(m.p)) { L.push(id); msay(m.name + ' fitted'); SFX('unlock'); ok(); achCheck(); } }
    else if (k === 'glow') { if (garSel) S.veh.glow[garSel] = GLOWS[+id]; }
    else if (k === 'dist') { const d = DBY[id]; if (d && d.lvl <= S.lvl) { S.dist.cur = id; msay('Off to ' + d.name + '!'); ok(); persist(); if (K.state === 'title' && GAME.reset) { GAME.reset(); } } }
    else if (k === 'acat') { achCat = id; }
    else if (k === 'title') { S.title = id; msay('Title: ' + id); }
    else if (k === 'set' && id === 'saver') { S.set.saver = !S.set.saver; applyQuality(); SFX('ui'); }
    else if (k === 'set' && id === 'south') { S.set.south = !S.set.south; SFX('ui'); seaCheck(); }
    else if (k === 'set') { S.set[id] = S.set[id] === false; SFX('ui'); }
    else if (k === 'mute') { const mb = $id('bMute'); if (mb) mb.click(); }
    else if (k === 'qual') { S.set.quality = id; applyQuality(); SFX('ui'); }
    else if (k === 'song') { if (SONGS[id] || id === 'rising') { S.set.song = id; SFX('ui'); } }
    else if (k === 'blood') { S.set.blood = id === 'off' ? 'off' : 'low'; SFX('ui'); if (GS && S.set.blood === 'off') { GS.drops.length = 0; GS.pools.length = 0; } }
    else if (k === 'export') { const code = CLOUD.pack(), ta = $id('wmCode'); ta.value = code; ta.select(); try { navigator.clipboard.writeText(code).then(() => { msay('Save code copied'); renderMetaMsg(); }, () => {}); } catch (e2) {} msay('Save code ready: copy it from the box'); renderMetaMsg(); return; }
    else if (k === 'import') { const o = CLOUD.unpack($id('wmCode').value); if (!o) { no('That save code is not valid'); renderMetaMsg(); return; } if (!confirm('Load this save? It replaces the progress on this device (level ' + levelOf(o.xp || 0).L + ', ' + money(o.cash || 0) + ').')) return; CLOUD.load(o); cashShown = null; msay('Save loaded'); ok(); }
    persist(); renderMeta();
  }
  function renderMetaMsg() { const top = metaEl.querySelector('.u-msg'); if (top) { top.textContent = metaMsg; top.classList.add('hot'); } else { const t = metaEl.querySelector('.u-tabs') || metaEl.querySelector('.u-head'); if (t) t.insertAdjacentHTML('afterend', `<div class="u-msg hot">${esc(metaMsg)}</div>`); } }

  /* ---------- canvases: car pictures, wardrobe items, the doll ---------- */
  function paintCanvases() {
    for (const c of metaEl.querySelectorAll('canvas[data-gcar]')) { if (car3dDraw(c, c.dataset.gcar, c.dataset.paint)) continue; const g = c.getContext('2d'), s = c.width / 200; g.scale(s, s); g.translate(100, 60); g.rotate(-.12); const d = CARS[c.dataset.gcar], k = Math.min(2.2, 150 / (d.len || 60)); carIcon(g, c.dataset.gcar, 0, 0, k, c.dataset.paint); }
    for (const c of metaEl.querySelectorAll('canvas[data-cos]')) cosPreview(c.getContext('2d'), COSBY[c.dataset.cos], c.width, c.height);
    const dl = $id('wmDoll'); if (dl) { dollDraw(); let dx = null;
      dl.onpointerdown = e => { dx = e.clientX; dl.setPointerCapture(e.pointerId); };
      dl.onpointermove = e => { if (dx === null) return; dollA += (e.clientX - dx) * .02; dx = e.clientX; dollDraw(); };
      dl.onpointerup = dl.onpointercancel = () => { dx = null; }; }
  }
  /* ---------- in the run: objective card, arrow, timers, radar blips ---------- */
  function misTarget() {
    const M = GS.mis; if (!M || !M.s) return null; const s = M.s, me = GS.pl.car || GS.pl;
    if (M.tgt && s.k === 'go') return M.tgt;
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
      const [t, n] = misLine(), race = M.kind === 'race', time = race ? M.t + M.pen : M.time, line = t + (n ? '  ' + n : '');
      // the line is measured, and room kept on the right for the countdown, so a long step never runs under it
      const timed = !race && M.time > 0 && (M.s.time || M.s.k === 'survive'), tr = timed ? 50 : 0;
      g.font = BF(14); const tw = g.measureText(line).width || 1, w = Math.min(330, Math.max(190, tw + 36 + tr)), fs = Math.min(14, 14 * (w - 30 - tr) / tw);
      panel(w, race ? 58 : 48, race ? '#4dfcff' : '#ffd23f');
      txt(g, (race ? M.m.name : M.m.name).toUpperCase(), 0, 13, HF(13), race ? '#4dfcff' : '#ffd23f', 'center', 3);
      txt(g, line, -tr / 2, 32, BF(fs), '#ffffff', 'center', 4);
      if (race) { const T0 = GS.race.T, md = time <= T0.gold ? '#ffd23f' : time <= T0.silver ? '#cfd5df' : time <= T0.bronze ? '#d08a4a' : '#ff6a5a'; txt(g, time.toFixed(1) + 's', 0, 50, HF(16), md, 'center', 4); }
      else if (timed) { const low = M.time < 10 && Math.floor(K.t * 4) % 2; txt(g, Math.ceil(M.time) + 's', w / 2 - 24, 32, HF(16), low ? '#ff6a5a' : '#ffd23f', 'center', 4); }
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
    hqRadar(dot, blink);   /* HQ */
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
