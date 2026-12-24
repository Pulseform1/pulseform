  /* ================= DEAD HIGHWAY: MILEAGE, TITLES, THE COLLECTION, MORE ACHIEVEMENTS (expansion phase 7) =================
     Lifetime mileage: the odometer (d.st.dist) only turns while a level is being driven (not paused, not in the garage),
     and each of its 15 milestones pays a guaranteed reward once, the moment it is passed (an older save collects every
     milestone it has already passed). The distances are set for real play: at cruising speed a mile is about 80 seconds
     of driving. Titles: earned from level milestones, mileage, the collection and some achievements; the player wears
     one. The collection: everything there is to find, in one place, with rewards at 25, 50, 75 and 100 percent. */
  const DH_ODO = [
    { mi: 1, n: 'First Mile', g: 300 },
    { mi: 5, n: 'Shakedown Run', m: { scrap: 25, bolts: 20, panel: 6 } },
    { mi: 10, n: 'Ten on the Clock', g: 1500 },
    { mi: 25, n: 'Road Badge', cos: ['emb_odo'] },
    { mi: 50, n: 'Deep Salvage', m: { circ: 6, batt: 6, alloy: 4 } },
    { mi: 100, n: 'Century Run', cos: ['flag_odo'], g: 2500 },
    { mi: 175, n: 'Road-Worn', cos: ['paint_odo'] },
    { mi: 250, n: 'Hitchhiker', crew: 1 },
    { mi: 400, n: 'Northern Lights', cos: ['lt_odo'] },
    { mi: 600, n: 'Map Maker', cos: ['deck_odo'] },
    { mi: 850, n: 'Wayfarer', t: 'Wasteland Wayfarer', g: 10000 },
    { mi: 1200, n: 'Night Rider', cos: ['wheel_odo', 'head_odo'] },
    { mi: 1750, n: 'Explorer', cos: ['emb_compass', 'flag_explorer'], m: { legend: 3 } },
    { mi: 2500, n: 'Legend of the Road', t: 'Wasteland Legend', g: 25000 },
    { mi: 3500, n: 'The Long Road Home', cos: ['paint_mythic', 'wheel_mythic', 'flag_mythic', 'ex_mythic'], t: 'Keeper of the Road', g: 50000 },
  ];
  // the collection's own rewards: at a share of everything found
  const DH_COLL = [
    { p: 25, cos: ['flag_coll'], g: 5000 },
    { p: 50, cos: ['head_coll'], g: 15000 },
    { p: 75, cos: ['paint_coll'], t: 'Grand Collector', g: 40000 },
    { p: 100, cos: ['wheel_coll'], t: 'The Completionist', g: 100000 },
  ];
  {
    const add = (cat, id, n, v, how) => { const c = { cat, id, n, v, how }; DH_COS.push(c); DH_CBY[id] = c; };
    add('emb', 'emb_odo', 'Odometer', 'odo', { odo: 25 }); add('flag', 'flag_odo', 'Long Road Banner', '#c89a3a', { odo: 100 }); add('paint', 'paint_odo', 'Road-Worn Copper', '#9a5a34', { odo: 175 });
    add('lt', 'lt_odo', 'Northern Lights', 'aurora', { odo: 400 }); add('deck', 'deck_odo', 'Road Atlas Plate', 'map', { odo: 600 });
    add('wheel', 'wheel_odo', 'Obsidian Hubs', '#2c2832', { odo: 1200 }); add('head', 'head_odo', 'Comet Beams', '#8af0ff', { odo: 1200 });
    add('emb', 'emb_compass', 'Explorer Compass', 'compass', { odo: 1750 }); add('flag', 'flag_explorer', 'Explorer Standard', '#2a6a8a', { odo: 1750 });
    add('paint', 'paint_mythic', 'Mythic Brass', '#c8a860', { odo: 3500 }); add('wheel', 'wheel_mythic', 'Mythic Rims', '#f0d878', { odo: 3500 }); add('flag', 'flag_mythic', 'Homecoming Banner', '#f2ead2', { odo: 3500 }); add('ex', 'ex_mythic', 'Starlight Exhaust', 'rainbow', { odo: 3500 });
    add('flag', 'flag_coll', "Collector's Pennant", '#7a5ac8', { coll: 25 }); add('head', 'head_coll', 'Curio Lamps', '#ffc8ee', { coll: 50 }); add('paint', 'paint_coll', 'Collector Plum', '#5a3a6a', { coll: 75 }); add('wheel', 'wheel_coll', 'Trophy Rims', '#f0c040', { coll: 100 });
  }
  // achievements that also give a title (their own name) or a look
  const DH_ACH_T = { regs_4: 1, bossk_2: 1, crew_5: 1, platcmd_1: 1, craftleg_1: 1, gold_4: 1, mon_1: 1, gears_8: 1, kills_10: 1, route_3: 1, plat_5: 1, lvl_14: 1 };
  {
    const A = (stat, key, steps, names, gear, txt, extra) => steps.forEach((n, i) => { const a = Object.assign({ id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], d: txt(n) }, extra && extra[i]); DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('odo', 'odo', [3, 8, 15], ['Odometer Watcher', 'Mile Muncher', 'The Long Road Home'], [500, 3000, 20000], n => n === 15 ? 'Collect every mileage reward' : `Collect ${n} mileage rewards`);
    A('cosOwn', 'cosown', [20, 50, 90, 130], ['Dress Up', 'Fashion Convoy', 'Wardrobe on Wheels', 'Showroom'], [300, 1200, 4000, 10000], n => `Own ${n} looks for the fortress`, [null, null, null, { t: 'Style Icon' }]);
    A('titles', 'titles', [3, 8, 15], ['Name Dropper', 'Well Known', 'Legend in Name'], [400, 2000, 8000], n => `Earn ${n} titles`);
    A('coll', 'coll', [10, 25, 50, 75], ['Collector', 'Curator', 'Keeper of Records', 'Museum on Wheels'], [500, 2500, 10000, 30000], n => `Reach ${n}% in the collection`);
    A('dist', 'distx', [25, 100, 250], ['Weekend Drive', 'Tank of Gas', 'Road Trip'], [120, 500, 1100], n => `Drive ${fmt(n)} miles`);
    for (const id in DH_ACH_T) if (DH_ABY[id]) DH_ABY[id].t = DH_ABY[id].n;
  }
  // every title, and where it comes from
  const DH_TITLES = [], DH_TBY = {};
  {
    const T = (t, how) => { if (!DH_TBY[t]) { const o = { t, how }; DH_TITLES.push(o); DH_TBY[t] = o; } };
    for (const m of DH_MILE) if (m.t) T(m.t, 'Level ' + m.L + ' milestone');
    for (const o of DH_ODO) if (o.t) T(o.t, fmt(o.mi) + ' lifetime miles');
    for (const a of DH_ACH) if (a.t) T(a.t, 'Achievement: ' + a.n);
    for (const c of DH_COLL) if (c.t) T(c.t, 'Collection ' + c.p + '%');
  }
  const dhTitleOk = t => typeof t === 'string' && !!DH_TBY[t];
  // the save: mileage and collection rewards collected; the titles owned (an older save gets the ones it has already earned)
  function dhOdoFix(v) { const o = { c: {}, k: {} }; if (dhO(v)) { if (dhO(v.c)) for (const k in v.c) if (DH_ODO.some(q => '' + q.mi === k)) o.c[k] = 1; if (dhO(v.k)) for (const k in v.k) if (DH_COLL.some(q => '' + q.p === k)) o.k[k] = 1; } return o; }
  function dhTitleFix(v, o) {
    const t = {}; if (dhO(v)) for (const k in v) if (DH_TBY[k]) t[k] = 1;
    for (const m of DH_MILE) if (m.t && o.mile[m.L]) t[m.t] = 1;
    for (const a of DH_ACH) if (a.t && o.ach[a.id]) t[a.t] = 1;
    for (const q of DH_ODO) if (q.t && o.odo.c[q.mi]) t[q.t] = 1;
    for (const q of DH_COLL) if (q.t && o.odo.k[q.p]) t[q.t] = 1;
    return t;
  }
  const dhLifeMi = () => { const d = dhS(); return d ? d.st.dist / DH_MILE_U : 0; };
  function dhOdoTxt(q) {
    const p = []; if (q.g) p.push(fmt(q.g) + ' gears'); if (q.m) p.push(Object.keys(q.m).map(k => q.m[k] + ' ' + DH_MBY[k].sn).join(', '));
    if (q.cos) p.push(q.cos.map(id => DH_CBY[id].n + ' (' + DH_CCATS.find(x => x[0] === DH_CBY[id].cat)[1].toLowerCase() + ')').join(', '));
    if (q.crew) p.push('a rare survivor joins the journal'); if (q.t) p.push('Title: ' + q.t); return p.join(' · ');
  }
  // a reward paid: gears, parts, looks, a title (worn if none is), a survivor
  function dhPay8(q, where, out) {
    const d = dhS(); if (q.g) dhGearAdd(q.g); if (q.m) dhMatAdd(q.m);
    if (q.cos) for (const id of q.cos) if (DH_CBY[id]) d.cown[id] = 1;
    if (q.t) { d.tt[q.t] = 1; if (!d.title) d.title = q.t; }
    if (q.crew && !DH_NOMETA) { const c = dhCrewFind(where, null, null, 'rare'); if (c) out.push('Survivor: ' + c.n + ' will meet you at the garage'); else { dhGearAdd(10000); out.push('Every survivor already found: 10,000 gears instead'); } }
  }
  // passes every mileage milestone reached and every collection milestone, once each
  function dhOdoCheck() {
    const d = dhS(); if (!d || !d.odo) return []; const mi = d.st.dist / DH_MILE_U, got = [];
    for (const q of DH_ODO) { if (d.odo.c[q.mi] || mi < q.mi) continue; d.odo.c[q.mi] = 1; const ex = []; dhPay8(q, 'Mileage reward: ' + fmt(q.mi) + ' miles', ex); got.push({ k: 'odo', q, ex }); }
    const P = dhCollect().pct; for (const q of DH_COLL) { if (d.odo.k[q.p] || P < q.p) continue; d.odo.k[q.p] = 1; dhPay8(q, 'Collection', []); got.push({ k: 'coll', q, ex: [] }); }
    if (got.length) { DH.ver++; dhSave(); if (DHU.el) { if (got.length > 2) dhuToast(got.length + ' rewards collected: see Records', 'star'); else for (const o of got) dhuToast(o.k === 'odo' ? `${fmt(o.q.mi)} miles: ${dhOdoTxt(o.q)}` : `Collection ${o.q.p}%: ${dhOdoTxt(o.q)}`, 'star'); for (const o of got) for (const t of o.ex) dhuToast(t, 'star'); } try { if (got.some(o => o.k === 'odo')) dhSfx8('odo'); else dhSfx('up'); dhBuzz(40); } catch (e) {} }
    return got;
  }
  // checked about once a second while driving
  const DHO = { t: 0 };
  function dhOdoStep(dt) { DHO.t -= dt; if (DHO.t > 0) return; DHO.t = 1; const d = dhS(); if (!d || !d.odo) return; const nx = DH_ODO.find(q => !d.odo.c[q.mi]); if (nx && d.st.dist / DH_MILE_U >= nx.mi) dhOdoCheck(); }
  // the collection: each part's share counts the same
  function dhCollect() {
    const d = dhS(), parts = []; if (!d) return { parts, pct: 0 };
    const P = (n, have, of, ic) => parts.push({ n, have: Math.min(have, of), of, ic });
    if (typeof dhCrewSum === 'function' && d.crew) P('Survivors discovered', dhCrewSum().found, DH_CREW.length, 'user');
    P('Bosses defeated', d.bx ? Object.keys(d.bx.k).length : 0, DH_BOSS15.length, 'skull');
    P('Regions discovered', d.reg && d.reg.seen ? DH_REG.filter(g => d.reg.seen[g.id]).length : 0, DH_REG.length, 'flag');
    P('Looks owned', DH_COS.filter(c => d.cown[c.id]).length, DH_COS.length, 'shirt');
    P('Titles earned', DH_TITLES.filter(t => d.tt && d.tt[t.t]).length, DH_TITLES.length, 'star');
    P('Mileage rewards', d.odo ? Object.keys(d.odo.c).length : 0, DH_ODO.length, 'crown');
    P('Achievements', Object.keys(d.ach).length, DH_ACH.length, 'trophy');
    const pct = Math.floor(parts.reduce((s, p) => s + p.have / p.of, 0) / parts.length * 100 + 1e-9); return { parts, pct };
  }
  function dhStatOf8(k) {
    const d = dhS(); if (!d) return 0;
    switch (k) { case 'odo': return d.odo ? Object.keys(d.odo.c).length : 0; case 'cosOwn': return DH_COS.filter(c => d.cown[c.id]).length; case 'titles': return d.tt ? Object.keys(d.tt).length : 0; case 'coll': return dhCollect().pct; }
    return 0;
  }
  function dhCosWhy8(h) { return h.odo ? 'Mileage reward: ' + fmt(h.odo) + ' lifetime miles' : h.coll ? 'Collection ' + h.coll + '% complete' : ''; }

  /* ---------- the screens ---------- */
  // mileage: the lifetime odometer, this journey, every milestone (collected, next, still ahead)
  function dhuOdo(body) {
    const d = dhS(), mi = dhLifeMi(), run = DH.run, nx = DH_ODO.find(q => !d.odo.c[q.mi]), done = Object.keys(d.odo.c).length;
    const prev = nx ? (DH_ODO[DH_ODO.indexOf(nx) - 1] || { mi: 0 }).mi : 0, k = nx ? Math.min(1, (mi - prev) / (nx.mi - prev)) : 1;
    const f1 = dhMiF;
    let h = `<div class="dh-odo"><div class="dh-odo-n"><small>LIFETIME MILEAGE</small><b>${f1(mi)}</b><span>miles</span></div><div class="dh-odo-r">${run ? `<p>This journey: <b>${(run.dist / DH_MILE_U).toFixed(2)} mi</b></p>` : ''}<p>${done} of ${DH_ODO.length} rewards collected</p>
      ${nx ? `<p>Next at <b>${fmt(nx.mi)} mi</b>: ${esc(nx.n)}</p><div class="dh-prog"><b style="width:${(k * 100).toFixed(1)}%"></b></div><p class="sm">${f1(Math.max(0, nx.mi - mi))} miles to go</p>` : '<p><b style="color:#9bff5a">Every mileage reward collected</b></p>'}</div></div>
      <p class="dh-sub" style="margin:6px 0 8px">Miles count only while you are driving a level: not while paused or in the garage.</p><div class="dh-list">`;
    for (const q of DH_ODO) { const got = d.odo.c[q.mi], isN = q === nx;
      h += `<div class="dh-li dh-ms${got ? ' done' : ''}${isN ? ' nx' : ''}"><div class="dh-msign"><b>${fmt(q.mi)}</b><small>MI</small></div><div class="tx"><h3>${got ? IC('check') + ' ' : ''}${esc(q.n)}</h3><p>${esc(dhOdoTxt(q))}</p>${isN ? `<div class="dh-prog"><b style="width:${(k * 100).toFixed(1)}%"></b></div>` : ''}</div><span class="dh-tag ${got ? 'own' : ''}">${got ? 'COLLECTED' : isN ? 'NEXT' : f1(q.mi - mi) + ' MI TO GO'}</span></div>`; }
    body.innerHTML = h + '</div>';
  }
  // the collection: every part, the overall share, its rewards
  function dhuColl(body) {
    const d = dhS(), C = dhCollect();
    let h = `<div class="dh-cv-hd"><div><h3>Collection: ${C.pct}%</h3><p>Everything there is to find on the highway</p></div><div class="dh-jbar"><b style="width:${C.pct}%"></b></div></div><div class="dh-list">`;
    for (const p of C.parts) h += `<div class="dh-li"><span class="dh-cic">${IC(p.ic)}</span><div class="tx"><h3>${esc(p.n)} <span class="dh-tag ${p.have >= p.of ? 'own' : ''}">${p.have}/${p.of}</span></h3><div class="dh-prog"><b style="width:${(p.have / p.of * 100).toFixed(1)}%"></b></div></div></div>`;
    h += `</div><h4 class="dh-h4">Collection rewards</h4><div class="dh-list">`;
    for (const q of DH_COLL) { const got = d.odo.k[q.p]; h += `<div class="dh-li${got ? ' done' : ''}"><div class="dh-msign c"><b>${q.p}</b><small>%</small></div><div class="tx"><h3>${got ? IC('check') + ' ' : ''}${q.p}% complete</h3><p>${esc(dhOdoTxt(q))}</p></div><span class="dh-tag ${got ? 'own' : ''}">${got ? 'COLLECTED' : 'LOCKED'}</span></div>`; }
    body.innerHTML = h + '</div>';
  }
  // achievements: sorted, filtered, with every reward they give
  function dhuAch8(body, f) {
    const d = dhS(); f = f || DHU.aF || 'todo'; DHU.aF = f; const n = Object.keys(d.ach).length;
    const L = DH_ACH.filter(a => f === 'all' || (f === 'done') === !!d.ach[a.id]).map(a => ({ a, k: Math.min(1, dhStatOf(a.stat) / a.need) })).sort((x, y) => f === 'todo' ? y.k - x.k : 0);
    const rw = a => [dhuG(a.g), a.m ? Object.keys(a.m).map(k => a.m[k] + ' ' + esc(DH_MBY[k].sn)).join(', ') : '', a.t ? 'Title: ' + esc(a.t) : ''].filter(Boolean).join(' · ');
    body.innerHTML = `<div class="dh-afl"><span class="dh-sub">${n} of ${DH_ACH.length} unlocked</span><div class="dh-seg">${[['todo', 'To do'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => `<button data-f="${k}" class="${k === f ? 'on' : ''}">${l}</button>`).join('')}</div></div><div class="dh-list">${L.map(({ a, k }) => { const done = d.ach[a.id];
      return `<div class="dh-li${done ? ' done' : ''}"><div class="tx"><h3>${done ? IC('check') + ' ' : ''}${esc(a.n)}</h3><p>${esc(a.d)} · ${rw(a)}</p>${done ? '' : `<div class="dh-prog"><b style="width:${(k * 100).toFixed(1)}%"></b></div>`}</div></div>`; }).join('') || '<p class="dh-sub">Nothing here yet.</p>'}</div>`;
    for (const b of body.querySelectorAll('.dh-seg button')) dhuClick(b, () => dhuAch8(body, b.dataset.f));
  }
  // titles: the ones earned (tap to wear), and where the rest come from
  function dhuTitlesHtml() {
    const d = dhS(), own = DH_TITLES.filter(t => d.tt[t.t]), not = DH_TITLES.filter(t => !d.tt[t.t]);
    return `<h4 class="dh-h4">Titles · ${own.length} of ${DH_TITLES.length}</h4><div class="dh-tts">${own.map(t => `<button class="dh-tt${d.title === t.t ? ' on' : ''}" data-t="${esc(t.t)}">${esc(t.t)}</button>`).join('') || '<p class="dh-sub">No titles yet.</p>'}${own.length ? `<button class="dh-tt off${d.title ? '' : ' on'}" data-t="">No title</button>` : ''}</div>
      <div class="dh-list">${not.map(t => `<div class="dh-li lk"><div class="tx"><h3>${IC('lock')} ${esc(t.t)}</h3><p>${esc(t.how)}</p></div></div>`).join('')}</div>`;
  }
  function dhuTitlesWire(body, again) { for (const b of body.querySelectorAll('.dh-tt')) dhuClick(b, () => { const d = dhS(), t = b.dataset.t; if (t && !d.tt[t]) return; d.title = t; dhSave(); dhSfx('ui'); again(); }); }
  const dhMiF = v => v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : fmt(Math.floor(v));
  const dhuHudMi = r => `${(r.dist / DH_MILE_U).toFixed(2)} mi<small>${dhMiF(dhLifeMi())} lifetime</small>`;
  const DH_OCSS = `.dh-dist small{display:block;font-size:11px;opacity:.8;text-align:right;margin-top:3px}
.dh-odo{display:flex;gap:12px;align-items:stretch;border:var(--u-bd);border-radius:16px;padding:12px;background:linear-gradient(180deg,#2e333e,#22262f)}
.dh-odo-n{flex:none;width:108px;border-radius:12px;background:#111317;border:2px solid #4a505c;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 4px;box-shadow:inset 0 2px 8px #000}
.dh-odo-n small{font:800 9px/1 var(--u-fb);letter-spacing:.08em;color:#9aa3b2}.dh-odo-n b{font:400 28px/1.1 var(--u-fh);color:#ffd27a;text-shadow:0 0 10px #ffb34766}.dh-odo-n span{font:700 11px/1 var(--u-fb);color:#cfd5df}
.dh-odo-r{flex:1;min-width:0}.dh-odo-r p{margin:0 0 4px;font:700 12px/1.3 var(--u-fb);color:#dfe4ec}.dh-odo-r p.sm{font-size:11px;color:var(--u-sub);margin-top:4px}
.dh-msign{flex:none;width:46px;height:46px;border-radius:8px;background:#1e6a3a;border:2px solid #e8f0e8;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;box-shadow:0 2px 0 #0008}
.dh-msign b{font:400 15px/1 var(--u-fh)}.dh-msign small{font:800 8px/1 var(--u-fb);margin-top:2px}.dh-msign.c{background:#4a3a7a}
.dh-ms:not(.done):not(.nx){opacity:.62}.dh-ms:not(.done):not(.nx) .dh-msign{background:#3a3f4a}.dh-ms.nx{border-color:#ffb347}
.dh-cic{flex:none;width:34px;height:34px;border-radius:10px;background:#1b1e25;display:flex;align-items:center;justify-content:center}.dh-cic svg{width:20px;height:20px}
.dh-h4{margin:14px 0 6px;font:400 16px/1 var(--u-fh);color:#ffd27a}
.dh-afl{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.dh-seg{display:flex;gap:4px}.dh-seg button{border:2px solid var(--u-ink);border-radius:99px;padding:5px 10px;background:var(--u-bg3);color:#cfd5df;font:800 11px/1 var(--u-fb)}.dh-seg button.on{background:#7be06a;color:var(--u-ink)}
.dh-tts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}.dh-tt{border:2px solid var(--u-ink);border-radius:10px;padding:7px 10px;background:#2e333e;color:#eef0f4;font:400 13px/1 var(--u-fh)}.dh-tt.on{background:#ffb347;color:var(--u-ink)}.dh-tt.off{background:#20232a;color:#9aa3b2}
.dh-li.lk{opacity:.6}`;
  function dhOdoCss() { if (document.getElementById('dhOdoCss')) return; const s = document.createElement('style'); s.id = 'dhOdoCss'; s.textContent = DH_OCSS; document.head.appendChild(s); }
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.odo = { list: () => DH_ODO, check: () => dhOdoCheck().length, coll: () => dhCollect(), titles: () => DH_TITLES.length, ach: () => DH_ACH.length, addMi: m => { const d = dhS(); d.st.dist += m * DH_MILE_U; return d.st.dist / DH_MILE_U; } }; } catch (e) {}
  try { dhOdoCss(); } catch (e) {}
