  /* ================= DEAD HIGHWAY: THE CONVOY COMMAND CENTER, SOUND AND POLISH (expansion phase 8) =================
     One place for every system: a rail of sections across the top of every panel (vehicle, equipment, platforms, crew,
     workshop, inventory, world map, mileage, bosses, achievements, customization, statistics) and an overview that reads
     each one out live, with a status light where something is ready. The sounds this phase adds: a survivor joining, a
     mileage milestone, snow on the wind, the couplings rattling between platforms, the command center's shutters; and an
     optional vibration setting for the game's haptic taps. */
  // sections: key, name, 3D icon, how it opens
  const DH_CC = [
    ['home', 'Overview', 'gauge', () => dhuCcHome()],
    ['build', 'Cards', 'grid', () => dhuOpen('deck')],
    ['shop', 'Equipment', 'cart', () => dhuOpen('shop')],
    ['expand', 'Platforms', 'deck', () => dhuOpen('expand')],
    ['crew', 'Crew', 'crew', () => dhuOpen('crew')],
    ['craft', 'Workshop', 'forge', () => dhuOpen('craft')],
    ['inv', 'Inventory', 'crate', () => dhuOpen('inv')],
    ['map', 'World Map', 'map', () => dhuOpen('map')],
    ['odo', 'Mileage', 'odo', () => { dhuOpen('records'); dhuRecords('odo'); }],
    ['boss', 'Bosses', 'skull', () => { dhuOpen('journal'); dhuJournal('boss'); }],
    ['ach', 'Achievements', 'trophy', () => { dhuOpen('records'); dhuRecords('ach'); }],
    ['paint', 'Customize', 'shirt', () => dhuOpen('paint')],
    ['stats', 'Statistics', 'chart', () => { dhuOpen('records'); dhuRecords('stats'); }],
  ];
  const DH_CCBY = {}; for (const c of DH_CC) DH_CCBY[c[0]] = c;
  // which section a panel (and its tab) belongs to
  function dhCcKey(v, tab) {
    if (v === 'records') return tab === 'odo' ? 'odo' : tab === 'ach' ? 'ach' : 'stats';
    if (v === 'journal') return tab === 'boss' ? 'boss' : 'crew';
    if (v === 'levels') return 'map';
    if (v === 'deck') return 'build';
    return DH_CCBY[v] ? v : 'home';
  }
  function dhuCc(k) { const c = DH_CCBY[k]; if (!c) return; dhSfx8('tab'); DHU.cc = k; c[3](); dhuCcSync(); }
  function dhuCcRail(k) {
    return `<div class="dh-rail" id="dhRail">${DH_CC.map(([key, n, ic]) => `<button data-cc="${key}" class="${key === k ? 'on' : ''}">${dhuCcIco(ic)}<span>${n}</span>${dhCcReady(key) ? '<i></i>' : ''}</button>`).join('')}</div>`;
  }
  const dhuCcIco = ic => { const u = typeof dhIco3 === 'function' ? dhIco3(ic) : null; return u ? `<img src="${u}" alt="" draggable="false">` : `<em>${IC(ic === 'skull' ? 'skull' : ic === 'chart' ? 'trophy' : 'star')}</em>`; };
  // the rail follows the panel and its tab
  function dhuCcSync(tab) {
    const r = dhuE('dhRail'); if (!r) return; const k = DHU.tab === 'home' ? 'home' : dhCcKey(DHU.tab, tab || (DHU.tab === 'records' ? DHU.rTab : DHU.tab === 'journal' ? DHU.jTab : ''));
    const h = document.querySelector('#dhSheet .dh-sh h2'); if (h && DH_CCBY[k]) h.innerHTML = '<small>CONVOY COMMAND CENTER</small>' + esc(DH_CCBY[k][1].toUpperCase());
    for (const b of r.children) { const on = b.dataset.cc === k; b.classList.toggle('on', on); if (on) { const L = b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2; r.scrollTo ? r.scrollTo({ left: L, behavior: 'smooth' }) : (r.scrollLeft = L); } }
  }
  function dhuCcWire(sh) { const r = sh.querySelector('#dhRail'); if (!r) return; r.onclick = e => { const b = e.target.closest('button[data-cc]'); if (!b) return; e.stopPropagation(); dhuCc(b.dataset.cc); }; setTimeout(() => dhuCcSync(), 30); }
  // something waiting in a section: the light on its button
  function dhCcReady(k) {
    try {
      const d = dhS();
      switch (k) {
        case 'expand': return dhuExpReady(); case 'craft': return dhuCraftReady(); case 'crew': return dhuCrewReady();
        case 'shop': return DH_EQ.some(e => !d.items.some(q => q.id === e.id) && d.gears >= e.c && d.best >= (e.lv || 0) && d.tier >= (e.tier || 0));
        case 'odo': { const nx = DH_ODO.find(q => !d.odo.c[q.mi]); return !!nx && d.st.dist / DH_MILE_U >= nx.mi * .9; }
      }
    } catch (e) {}
    return false;
  }
  // the overview: every system at a glance
  function dhuCcRead(k) {
    const d = dhS(), f1 = typeof dhMiF === 'function' ? dhMiF : v => v.toFixed(1);
    try {
      switch (k) {
        case 'build': { const P = dhUcPool(), n = P.eq.length + P.hu.length; return [`${n} equipment cards`, `${DH_TIERS[d.tier].n} · tier ${d.tier + 1} of ${DH_TIERS.length}`, (d.tier + 1) / DH_TIERS.length]; }
        case 'shop': { const own = new Set(d.items.map(q => q.id)).size; return [`${own} of ${DH_EQ.length} kinds owned`, `${d.items.length} pieces · ${fmt(d.st.ups)} upgrades made`, own / DH_EQ.length]; }
        case 'expand': { const n = dhPlats().length, m = dhPlatMax(); return [`${n} of ${m} platforms`, n ? dhPlats().map(p => DH_PBY[p.t] ? DH_PBY[p.t].sn : p.t).slice(0, 2).join(', ') + (n > 2 ? '…' : '') : 'Nothing hitched yet', m ? n / m : 0]; }
        case 'crew': { const C = d.crew, own = C ? Object.keys(C.own).length : 0, on = typeof dhOnDuty === 'function' ? dhOnDuty().length : 0; return [`${own} recruited · ${on} on duty`, C && C.wait.length ? `${C.wait.length} waiting at the gate` : `${dhCrewSum().found} of ${DH_CREW.length} found`, own / DH_CREW.length]; }
        case 'craft': { const mk = DH_MOD.reduce((s, M) => s + dhMod(M.id), 0); return [`${mk} of ${DH_MOD.length * 5} module marks`, dhuCraftReady() ? 'Something is ready to build' : 'Find more parts to build', mk / (DH_MOD.length * 5)]; }
        case 'inv': { let n = 0, k2 = 0; for (const m of DH_MAT) { const q = d.craft.m[m.id] || 0; n += q; if (q) k2++; } return [`${fmt(n)} parts`, `${k2} of ${DH_MAT.length} kinds · ${fmt(d.gears)} gears`, k2 / DH_MAT.length]; }
        case 'map': { const s = DH_REG.filter(g => d.reg.seen[g.id]).length, c = DH_REG.filter(g => d.reg.done[g.id]).length; return [`${s} of ${DH_REG.length} regions found`, `${c} cleared · best level ${d.best}`, s / DH_REG.length]; }
        case 'odo': { const mi = d.st.dist / DH_MILE_U, nx = DH_ODO.find(q => !d.odo.c[q.mi]); return [`${f1(mi)} lifetime miles`, nx ? `Next reward at ${fmt(nx.mi)} mi` : 'Every reward collected', nx ? mi / nx.mi : 1]; }
        case 'boss': { const n = d.bx ? Object.keys(d.bx.k).length : 0; return [`${n} of ${DH_BOSS15.length} defeated`, `${d.bx ? d.bx.golds : 0} golden zombies`, n / DH_BOSS15.length]; }
        case 'ach': { const n = Object.keys(d.ach).length; return [`${n} of ${DH_ACH.length} unlocked`, `Collection ${dhCollect().pct}%`, n / DH_ACH.length]; }
        case 'paint': { const n = DH_COS.filter(c => d.cown[c.id]).length; return [`${n} of ${DH_COS.length} looks`, d.title ? 'Title: ' + d.title : 'No title worn', n / DH_COS.length]; }
        case 'stats': return [`${fmt(d.st.kills)} zombies`, `${fmt(d.st.waves)} waves · ${Math.floor(d.st.time / 60)} min on the road`, -1];
      }
    } catch (e) {}
    return ['', '', -1];
  }
  function dhuCcHome() {
    DHU.cc = 'home'; dhuOpen('home');
  }
  function dhuCcHomeBody() {
    const body = dhuE('dhBody'), d = dhS(); dhuE('dhTabs').innerHTML = '';
    body.innerHTML = `<div class="dh-cc-hd"><div class="dh-cc-scr"><small>CONVOY</small><b>${esc(d.name || 'The Rolling Fortress')}</b><span>${esc(DH_TIERS[d.tier].n)}${d.title ? ' · ' + esc(d.title) : ''}</span></div><div class="dh-cc-dial"><b>${d.best}</b><small>BEST LEVEL</small></div></div>
      <div class="dh-ccg">${DH_CC.slice(1).map(([k, n, ic], i) => { const [a, b, p] = dhuCcRead(k), rd = dhCcReady(k); return `<button class="dh-ccc${rd ? ' rd' : ''}" data-cc="${k}" style="animation-delay:${i * 28}ms"><span class="led"></span>${dhuCcIco(ic)}<div><h3>${n}</h3><p>${esc(a)}</p><small>${esc(b)}</small>${p >= 0 ? `<u><b style="width:${Math.max(2, Math.min(100, p * 100)).toFixed(1)}%"></b></u>` : ''}</div></button>`; }).join('')}</div>`;
    body.onclick = e => { const b = e.target.closest('button[data-cc]'); if (!b) return; e.stopPropagation(); dhuCc(b.dataset.cc); };
  }

  /* ---------- the new 3D icons ---------- */
  DHICO_M.gauge = b => { dC(b, 0, .1, 0, 1.15, .2, '#2e3238', 0, 0, 24); dC(b, 0, .24, 0, 1, .08, '#e8e0cc', 0, 0, 24); for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.1 + i / 8 * .8); dB(b, Math.cos(a) * .78, .3, -Math.sin(a) * .78, .1, .05, .1, i > 6 ? '#c83a2a' : '#2a2a2e'); } dR(b, .25, .32, -.22, .08, .05, .75, '#c83a2a', 0, -.85, 0); dS(b, 0, .34, 0, .14, '#2a2a2e'); };
  DHICO_ROT.gauge = [1.05, 0];
  DHICO_M.odo = b => { dB(b, 0, .1, 0, 2, .25, 1.1, '#3a3e46'); dB(b, 0, .3, 0, 1.8, .2, .9, '#1c1d21'); for (let i = 0; i < 5; i++) { dB(b, -.68 + i * .34, .45, .1, .28, .14, .5, i === 4 ? '#ffd27a' : '#e8e0cc'); dB(b, -.68 + i * .34, .45, .1, .26, .02, .52, '#9a9a9a'); } };
  DHICO_ROT.odo = [.5, -.25];
  DHICO_M.skull = b => { dS(b, 0, 1, 0, .8, '#e8e0cc', 1, .95, 1, 18); dB(b, 0, .4, .12, .9, .45, .7, '#e8e0cc'); dS(b, -.3, 1.0, .62, .2, '#1c1d21', 1, 1.1, .6); dS(b, .3, 1.0, .62, .2, '#1c1d21', 1, 1.1, .6); for (let i = 0; i < 4; i++) dB(b, -.24 + i * .16, .3, .48, .1, .18, .06, '#c8c0a8'); dK(b, -.5, 1.65, 0, .14, .5, '#ff8a3a', 8); dK(b, .5, 1.65, 0, .14, .5, '#ff8a3a', 8); };
  DHICO_ROT.skull = [.15, -.4];
  DHICO_M.chart = b => { dB(b, 0, .05, 0, 2, .1, 1, '#2e3238'); [[.6, '#5ac84a'], [1.1, '#ffb347'], [.85, '#6a9af0'], [1.5, '#ff6a4a']].forEach(([h, c], i) => dB(b, -.7 + i * .47, .1 + h / 2, 0, .34, h, .5, c)); };
  DHICO_ROT.chart = [.3, -.5];
  DHICO_M.deck = b => { for (let k = 0; k < 2; k++) { const z = k * 1.25 - .6; dB(b, 0, .45, z, 1.5, .14, 1.05, k ? '#7a6a52' : '#8d9096'); for (const x of [-.6, .6]) for (const zz of [-.35, .35]) dC(b, x, .2, z + zz, .2, .16, '#1c1d21', 0, Math.PI / 2, 12); } dB(b, 0, .45, .02, .2, .08, .3, '#4a4e56'); dB(b, .4, .75, -.6, .5, .45, .5, '#c8962a'); dB(b, -.3, .65, .65, .6, .26, .4, '#5a7a4a'); };
  DHICO_ROT.deck = [.45, -.7];

  /* ---------- sounds ---------- */
  function dhSfx8(k) {
    try {
      const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005;
      if (k === 'recruit') { auNoise(.25, .05, 'lowpass', 1200, 300, out, t, .8, true); [0, 4, 7, 12].forEach((s, i) => auRing(523 * Math.pow(2, s / 12), [[1, 1], [2, .35], [3, .12]], .6, .07, out, t + .1 + i * .09)); auTone('triangle', 262, 262, .7, .05, out, t + .1, .03); }
      else if (k === 'odo') { for (let i = 0; i < 6; i++) auNoise(.02, .05, 'highpass', 3000, 4000, out, t + i * .045, 2); [0, 7, 12, 19].forEach((s, i) => auRing(784 * Math.pow(2, s / 12), [[1, 1], [2.01, .4]], .55, .065, out, t + .3 + i * .1)); auTone('sawtooth', 196, 196, .7, .035, out, t + .3, .04); }
      else if (k === 'tab') { auNoise(.09, .05, 'bandpass', 1800, 700, out, t, 2.5); auRing(rr(900, 1100), [[1, 1], [2.7, .3]], .08, .03, out, t + .02); }
      else if (k === 'shutter') { auNoise(.35, .07, 'bandpass', 700, 2400, out, t, 1.4); for (let i = 0; i < 4; i++) auRing(rr(400, 700), [[1, 1], [2.76, .45]], .14, .03, out, t + .05 + i * .07); }
      else if (k === 'clank') { auRing(rr(160, 260), [[1, 1], [2.76, .5], [5.4, .2]], .35, .022, out, t); auNoise(.06, .02, 'bandpass', 1400, 900, out, t, 1.5); }
    } catch (e) {}
  }
  // snow hissing past, and the couplings between platforms clanking more the longer the convoy
  function dhAmb8(dt, run, mix, tun, on) {
    if (!DHAM.snow) return; const t = AU.ctx.currentTime, sn = tun ? 0 : mix('snow');
    DHAM.snow.g.gain.setTargetAtTime(sn * .045 * on, t, 1.5);
    if (!run || DH.pause) return; const n = typeof dhPlats === 'function' ? dhPlats().length : 0;
    if (n && Math.random() < dt * (.35 + n * .18) * Math.min(1, (run.spd || 0) / 8)) dhSfx8('clank');
  }
  const dhBuzzOk = () => !(S && S.dh && S.dh.set && S.dh.set.buzz === false);

  const DH_CCCSS = `
.dh-rail{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;margin:0 -12px 8px;padding:6px 12px 8px;background:linear-gradient(180deg,#3a3f48,#2a2e36 60%,#20232a);border-top:2px solid #0e1014;border-bottom:2px solid #0e1014;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),inset 0 -3px 6px rgba(0,0,0,.35);flex:none;position:relative}
.dh-rail::-webkit-scrollbar{display:none}
.dh-rail button{flex:none;min-width:58px;white-space:nowrap;padding-left:6px!important;padding-right:6px!important;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 2px 5px;border-radius:10px;border:2px solid transparent;background:transparent;color:#aeb6c2;font:800 9.5px/1.05 var(--u-fb);letter-spacing:.02em;text-transform:uppercase;position:relative;transition:background .15s,transform .1s}
.dh-rail button img{width:34px;height:34px;filter:saturate(.55) brightness(.85);transition:filter .15s,transform .15s}.dh-rail button em{font-size:22px;height:34px;display:flex;align-items:center}
.dh-rail button.on{background:linear-gradient(180deg,#ffcf6a,#ff9a2a);border-color:#0e1014;color:#1c1d21;box-shadow:0 3px 0 #0e1014}.dh-rail button.on img{filter:none;transform:scale(1.08)}
.dh-rail button:active{transform:scale(.94)}
.dh-rail button i{position:absolute;top:3px;right:9px;width:9px;height:9px;border-radius:50%;background:#7bff5a;box-shadow:0 0 6px #7bff5a;border:1.5px solid #0e1014;animation:dhLed 1.4s ease-in-out infinite}
@keyframes dhLed{50%{opacity:.35;box-shadow:0 0 1px #7bff5a}}
.dh-sh h2 small{display:block;font:800 9px/1 var(--u-fb);letter-spacing:.18em;color:#ffb347;-webkit-text-stroke:0;margin-bottom:3px}
.dh-sheet.full{background:linear-gradient(180deg,rgba(255,255,255,.025),transparent 120px),repeating-linear-gradient(90deg,rgba(255,255,255,.012) 0 2px,transparent 2px 5px),linear-gradient(#24282f,#15171c)!important}
.dh-body>.dh-list>*,.dh-body>.dh-inv>*,.dh-body>.dh-rcs>*,.dh-body>.dh-sw>*{animation:dhIn .28s ease-out both}
.dh-body>*>*:nth-child(2){animation-delay:.03s}.dh-body>*>*:nth-child(3){animation-delay:.06s}.dh-body>*>*:nth-child(4){animation-delay:.09s}.dh-body>*>*:nth-child(5){animation-delay:.12s}.dh-body>*>*:nth-child(6){animation-delay:.15s}.dh-body>*>*:nth-child(n+7){animation-delay:.18s}
@keyframes dhIn{from{opacity:0;transform:translateY(8px)}}
.dh-cc-hd{display:flex;gap:10px;margin-bottom:10px}
.dh-cc-scr{flex:1;min-width:0;border-radius:12px;padding:9px 11px;background:#0f1a14;border:2px solid #0e1014;box-shadow:inset 0 0 18px rgba(80,255,120,.12),inset 0 2px 6px #000;color:#9bff9a;position:relative;overflow:hidden}
.dh-cc-scr:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px);pointer-events:none}
.dh-cc-scr small{font:800 9px/1 var(--u-fb);letter-spacing:.18em;opacity:.7}.dh-cc-scr b{display:block;font:400 19px/1.15 var(--u-fh);color:#c8ffc0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 8px rgba(120,255,140,.45)}.dh-cc-scr span{font:700 11px/1.2 var(--u-fb)}
.dh-cc-dial{flex:none;width:84px;border-radius:12px;background:radial-gradient(circle at 50% 35%,#3a3f48,#1c1e24);border:2px solid #0e1014;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:inset 0 2px 0 rgba(255,255,255,.12)}
.dh-cc-dial b{font:400 28px/1 var(--u-fh);color:#ffd27a}.dh-cc-dial small{font:800 8px/1 var(--u-fb);letter-spacing:.1em;color:#aeb6c2;margin-top:3px}
.dh-ccg{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
.dh-ccc{position:relative;display:flex;align-items:center;gap:8px;text-align:left;padding:9px 9px 9px 7px;border-radius:13px;border:2px solid #0e1014;color:#eef0f4;background:linear-gradient(180deg,#434a58,#2f3440 55%,#262a33);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 4px 0 #0e1014;animation:dhIn .3s ease-out both;transition:transform .08s}
.dh-ccc:before,.dh-ccc:after{content:'';position:absolute;top:5px;width:5px;height:5px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#9aa3ad,#3a3e46);box-shadow:0 1px 0 rgba(0,0,0,.6)}.dh-ccc:before{left:5px}.dh-ccc:after{right:5px}
.dh-ccc:active{transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 1px 0 #0e1014}
.dh-ccc img{width:44px;height:44px;flex:none}.dh-ccc em{font-size:26px;width:44px;text-align:center}
.dh-ccc div{min-width:0;flex:1}.dh-ccc h3{margin:0;font:400 15px/1.05 var(--u-fh)}.dh-ccc p{margin:2px 0 0;font:800 11px/1.2 var(--u-fb);color:#ffd27a}.dh-ccc small{display:block;font:700 10px/1.25 var(--u-fb);color:#aeb6c2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dh-ccc u{display:block;height:4px;border-radius:2px;background:#1c1e24;margin-top:5px;overflow:hidden}.dh-ccc u b{display:block;height:100%;background:linear-gradient(90deg,#ff9a2a,#ffd27a)}
.dh-ccc .led{position:absolute;right:8px;bottom:8px;width:7px;height:7px;border-radius:50%;background:#3a3e46;border:1.5px solid #0e1014}.dh-ccc.rd .led{background:#7bff5a;box-shadow:0 0 6px #7bff5a;animation:dhLed 1.4s infinite}
.dh-ccc.rd{border-color:#3c9e48}
.dh-cc{border-radius:16px;padding:7px 8px 10px;background:linear-gradient(180deg,#3d434e,#2a2e36);border:2px solid #0e1014;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 4px 0 #0e1014;position:relative}
.dh-cc:before,.dh-cc:after{content:'';position:absolute;top:8px;width:6px;height:6px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#aab2bc,#3a3e46)}.dh-cc:before{left:7px}.dh-cc:after{right:7px}
.dh-cch{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 10px 7px 16px}
.dh-cch b{font:800 10px/1 var(--u-fb);letter-spacing:.1em;white-space:nowrap;color:#ffb347;text-shadow:0 1px 0 #000}
.dh-cch button{border:2px solid #0e1014;border-radius:99px;padding:5px 10px;background:linear-gradient(180deg,#ffcf6a,#ff9a2a);color:#1c1d21;font:800 10px/1 var(--u-fb);letter-spacing:.06em;box-shadow:0 2px 0 #0e1014;display:flex;align-items:center;gap:5px}
.dh-cch button i{width:7px;height:7px;border-radius:50%;background:#1c7a2a;box-shadow:0 0 0 1.5px #0e1014;animation:dhLed 1.4s infinite}
.dh-tile i{animation:dhBadge 1.6s ease-in-out infinite}@keyframes dhBadge{50%{transform:scale(1.18)}}
.dh-tile:active{transform:translateY(3px) scale(.97)!important}`;
  function dhCcCss() { if (document.getElementById('dhCcCss')) return; const s = document.createElement('style'); s.id = 'dhCcCss'; s.textContent = DH_CCCSS; document.head.appendChild(s); }
  try { dhCcCss(); } catch (e) {}
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.cc = { open: k => dhuCc(k || 'home'), list: () => DH_CC.map(c => c[0]), read: k => dhuCcRead(k), ready: k => dhCcReady(k) }; } catch (e) {}
