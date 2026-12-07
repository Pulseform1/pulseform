  /* ===== screens and input ===== */
  let mode = 'menu', tab = 'campaign', btns = [], hov = null, tipT = 0, msgs = [];
  const btn = (x, y, w, h, f, o = {}) => { btns.push({ x, y, w, h, f, o }); return hov && hov[0] >= x && hov[0] <= x + w && hov[1] >= y && hov[1] <= y + h; };
  function toast(s) { msgs.push({ s, t: 0 }); }
  function callEarly() { if (!B || B.state !== 'break' || B.over) return; if (B.wave > 0) { const b = Math.round(150 * B.wave * B.bmul); B.cash += b; toast('+' + fmt(b) + ' for calling it early'); } B.breakT = 0; }
  function button(g, x, y, w, h, label, f, o = {}) {
    const on = btn(x, y, w, h, f, o), dis = o.dis, c = dis ? '#7d8594' : o.col || '#5fbf3f', d = dis ? '#596170' : o.dark || '#3c8a26';
    g.fillStyle = d; rr(g, x, y + 4, w, h, 12); g.fill();
    g.fillStyle = c; rr(g, x, y + (on && !dis ? 2 : 0), w, h, 12); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, x + 4, y + (on && !dis ? 2 : 0) + 3, w - 8, h * .38, 9); g.fill();
    txt(g, label, x + w / 2, y + h / 2 + (on && !dis ? 2 : 0) + 1, o.font || HF(Math.min(26, h * .5)), '#ffffff', 'center', 5, 'rgba(0,0,0,.35)');
  }
  const unitsShown = () => UNITS.filter(d => unitOpen(d));

  /* ---------- battle HUD ---------- */
  function drawHud(g) {
    // top bar
    g.fillStyle = 'rgba(28,32,42,.88)'; g.fillRect(0, 0, W, TOP);
    pill(g, 60, 4, 318, 32, '#3d4352', '#1c2029'); g.fillStyle = '#7ad957'; g.beginPath(); g.arc(78, 20, 12, 0, TAU); g.fill(); g.fillStyle = '#1c2029'; g.fillRect(72, 14, 3, 6); g.fillRect(81, 14, 3, 6);
    txt(g, 'ZOMBIES DEFEATED', 96, 21, HF(19), '#ffffff', 'left', 4); txt(g, fmt(B.kills), 366, 21, HF(22), '#ffffff', 'right', 4);
    pill(g, 388, 4, 160, 32, '#3d4352', '#1c2029'); coinIcon(g, 408, 20, 11); txt(g, fmt(B.cash), 428, 21, HF(22), '#ffe9a0', 'left', 4);
    const wl = B.o.endless ? 'WAVE ' + B.wave : 'WAVE ' + B.wave + '/' + B.waves; pill(g, 558, 4, 150, 32, '#3d4352', '#1c2029'); txt(g, wl, 633, 21, HF(20), '#ffffff', 'center', 4);
    // base health
    const hk = cl(B.baseHp / B.baseMax, 0, 1); pill(g, 718, 4, 220, 32, B.baseHit ? '#7a2a2a' : '#3d4352', '#1c2029');
    g.fillStyle = '#ff5a5a'; g.beginPath(); g.moveTo(737, 27); g.bezierCurveTo(722, 16, 728, 8, 737, 14); g.bezierCurveTo(746, 8, 752, 16, 737, 27); g.fill();
    g.fillStyle = '#1c2029'; rr(g, 754, 13, 140, 14, 7); g.fill(); g.fillStyle = hk > .5 ? '#5fd35a' : hk > .25 ? '#ffc23a' : '#ff4a3a'; rr(g, 754, 13, Math.max(8, 140 * hk), 14, 7); g.fill();
    txt(g, Math.max(0, B.baseHp) + '', 918, 21, HF(18), '#ffffff', 'center', 4);
    pill(g, 948, 4, 110, 32, '#3d4352', '#1c2029'); txt(g, 'SQUAD ' + B.units.length, 1003, 21, HF(17), '#ffffff', 'center', 4);
    if (!K.bot) button(g, 1068, 4, 92, 32, '▶'.repeat(B.speed) + ' ' + B.speed + 'x', () => { B.speed = B.speed % 3 + 1; S.speed = B.speed; persist(); }, { col: '#4a90e2', dark: '#2d5f9e', font: HF(17) });
    if (!K.bot) button(g, 1168, 4, 104, 32, 'QUIT', () => { if (B.over) return; endBattle(false); }, { col: '#d8574a', dark: '#93342b', font: HF(17) });
    if (B.twistName) txt(g, B.twistName, W / 2, TOP + 14, HF(16), '#ffd23f', 'center', 4);

    // break: the next wave timer and a button to call it in early for a bonus
    if (B.state === 'break' && !B.over && !B.sel && B.wave > 0) {
      button(g, W / 2 - 150, TOP + 26, 300, 42, `NEXT WAVE IN ${Math.ceil(B.breakT)} · GO NOW`, callEarly, { col: '#ff8a2a', dark: '#b85a12', font: HF(19) });
    } else if (B.state === 'break' && B.wave === 0 && !B.over && !B.sel) {
      button(g, W / 2 - 120, TOP + 26, 240, 42, `HORDE IN ${Math.ceil(B.breakT)} · START`, () => { B.breakT = 0; }, { col: '#ff8a2a', dark: '#b85a12', font: HF(19) });
    }

    // the bottom bar: soldier cards and abilities
    g.fillStyle = '#2a2f3b'; g.fillRect(0, FIELD_B, W, H - FIELD_B); g.fillStyle = '#1c2029'; g.fillRect(0, FIELD_B, W, 4);
    const list = UNITS.slice(0, 9);
    list.forEach((d, i) => {
      const x = 8 + i * 106, y = FIELD_B + 8, w = 100, h = 108, open = unitOpen(d), price = open ? priceOf(d) : 0, can = open && B.cash >= price, sel = B.sel === d.id;
      const on = btn(x, y, w, h, () => { if (!open) { toast(d.name + ' unlocks at level ' + d.unlock); return; } B.selU = null; B.sel = sel ? null : d.id; if (!can && !sel) toast('Not enough cash'); });
      g.fillStyle = '#121620'; rr(g, x, y + 3, w, h, 12); g.fill();
      g.fillStyle = !open ? '#4a505e' : sel ? '#ffd23f' : can ? '#c8453c' : '#8a5450'; rr(g, x, y, w, h, 12); g.fill();
      g.fillStyle = !open ? '#3a3f4c' : can || sel ? '#e8e2d6' : '#b7aea2'; rr(g, x + 5, y + 5, w - 10, 70, 8); g.fill();
      if (open) { g.save(); rr(g, x + 5, y + 5, w - 10, 70, 8); g.clip(); drawSoldier(g, d, x + w / 2 - 6, y + 46, -Math.PI / 2 + (on ? Math.sin(K.t * 8) * .2 : 0), { s: d.tank ? 1.15 : 1.9 }); g.restore(); }
      else { txt(g, '🔒', x + w / 2, y + 34, BF(26), '#fff'); txt(g, 'LEVEL ' + d.unlock, x + w / 2, y + 62, HF(14), '#cfd5df', 'center', 3); }
      g.fillStyle = 'rgba(0,0,0,.28)'; rr(g, x + 6, y + 80, w - 12, 24, 8); g.fill();
      if (open) { coinIcon(g, x + 20, y + 92, 8); txt(g, fmt(price), x + 60, y + 93, HF(19), can ? '#ffe27a' : '#ffb0a8', 'center', 4); }
      else txt(g, d.name.toUpperCase(), x + w / 2, y + 93, HF(12), '#cfd5df', 'center', 3);
      txt(g, '' + (i + 1), x + 13, y + 14, HF(13), 'rgba(255,255,255,.8)', 'center', 3);
    });
    ABIL.forEach((a, i) => {
      const x = 972 + i * 61, y = FIELD_B + 10, s = 56, st = B.abil[a.id], open = abilityOpen(a), ready = open && st.cd <= 0 && !(a.once && st.used), sel = B.sel === 'ab:' + a.id;
      btn(x, y, s, s + 40, () => tapAbility(a));
      g.fillStyle = '#121620'; g.beginPath(); g.arc(x + s / 2, y + s / 2 + 3, s / 2, 0, TAU); g.fill();
      g.fillStyle = !open ? '#4a505e' : sel ? '#ffd23f' : ready ? '#4a90e2' : '#3a4a66'; g.beginPath(); g.arc(x + s / 2, y + s / 2, s / 2, 0, TAU); g.fill();
      if (open) abilityIcon(g, a.icon, x + s / 2, y + s / 2, ready || sel ? 1 : .5); else txt(g, '🔒', x + s / 2, y + s / 2, BF(20), '#fff');
      if (open && st.cd > 0) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(x + s / 2, y + s / 2); g.arc(x + s / 2, y + s / 2, s / 2, -Math.PI / 2, -Math.PI / 2 + TAU * st.cd / (a.cd * B.cool)); g.fill(); txt(g, Math.ceil(st.cd) + '', x + s / 2, y + s / 2, HF(20), '#fff', 'center', 4); }
      const lab = !open ? 'LV ' + a.unlock : a.id === 'barricade' ? fmt(a.cost * (1 + .25 * B.bars.length)) : a.once && st.used ? 'USED' : a.name.toUpperCase();
      txt(g, lab, x + s / 2, y + s + 14, HF(12), '#e0e4ec', 'center', 3); txt(g, a.key.slice(3), x + s / 2, y + s + 30, BF(11), 'rgba(255,255,255,.45)');
    });
  }
  function abilityIcon(g, ic, x, y, a) {
    g.globalAlpha = a;
    if (ic === 'grenade') { g.fillStyle = '#3e5a2e'; g.beginPath(); g.ellipse(x, y + 3, 12, 14, 0, 0, TAU); g.fill(); g.fillStyle = '#2a3a20'; g.fillRect(x - 12, y, 24, 3); g.fillStyle = '#9aa2ae'; g.fillRect(x - 4, y - 15, 8, 6); g.strokeStyle = '#cfd6df'; g.lineWidth = 2; g.beginPath(); g.arc(x + 8, y - 13, 5, 0, TAU); g.stroke(); }
    else if (ic === 'wall') { g.fillStyle = '#b07a45'; for (let i = 0; i < 3; i++) g.fillRect(x - 14, y - 12 + i * 9, 28, 7); g.strokeStyle = '#5a3a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 12, y - 11); g.lineTo(x + 12, y + 13); g.stroke(); }
    else if (ic === 'freeze') { g.strokeStyle = '#dff6ff'; g.lineWidth = 3.5; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const an = i * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(an) * 15, y - Math.sin(an) * 15); g.lineTo(x + Math.cos(an) * 15, y + Math.sin(an) * 15); g.stroke(); } }
    else if (ic === 'jet') { g.fillStyle = '#dfe4ec'; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x - 10, y - 4); g.lineTo(x - 16, y - 14); g.lineTo(x - 14, y); g.lineTo(x - 16, y + 14); g.lineTo(x - 10, y + 4); g.closePath(); g.fill(); }
    else if (ic === 'nuke') { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill(); g.fillStyle = '#1c2029'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, 14, i * TAU / 3 - .5, i * TAU / 3 + .5); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); g.fillStyle = '#1c2029'; g.beginPath(); g.arc(x, y, 2.5, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  function tapAbility(a) {
    const st = B.abil[a.id]; if (!abilityOpen(a)) { toast(a.name + ' unlocks at level ' + a.unlock); return; }
    if (a.once && st.used) { toast('Already used this battle'); return; }
    if (st.cd > 0) { toast(a.name + ' is recharging'); return; }
    B.selU = null;
    if (a.aim) B.sel = B.sel === 'ab:' + a.id ? null : 'ab:' + a.id; else useAbility(a.id);
  }
  function drawPlacement(g) {
    const s = B.sel; if (!s) return;
    if (UBY[s] || s === 'ab:barricade') {
      g.fillStyle = s === 'ab:barricade' ? 'rgba(255,170,60,.16)' : 'rgba(120,230,90,.16)';
      for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) if (canPlace(cx, cy) && (s !== 'ab:barricade' || cx >= 1)) g.fillRect(cx * CELL + 2, TOP + cy * CELL + 2, CELL - 4, CELL - 4);
      if (hov && hov[1] > TOP && hov[1] < FIELD_B) {
        const cx = Math.floor(hov[0] / CELL), cy = Math.floor((hov[1] - TOP) / CELL), ok = canPlace(cx, cy), [x, y] = cellC(cx, cy);
        g.strokeStyle = ok ? '#7ad957' : '#ff5a4a'; g.lineWidth = 3; g.strokeRect(cx * CELL + 2, TOP + cy * CELL + 2, CELL - 4, CELL - 4);
        if (ok && UBY[s]) { g.globalAlpha = .6; drawSoldier(g, UBY[s], x, y, Math.PI); g.globalAlpha = 1; g.strokeStyle = 'rgba(255,255,255,.6)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.arc(x, y, UBY[s].range, 0, TAU); g.stroke(); g.setLineDash([]); }
      }
      txt(g, UBY[s] ? `Tap a green tile to place your ${UBY[s].name}` : 'Tap a tile to build a barricade', W / 2, FIELD_B - 18, HF(20), '#ffffff', 'center', 5);
    } else if (hov && hov[1] > TOP && hov[1] < FIELD_B) {
      const r = s === 'ab:grenade' ? 88 : 180; g.strokeStyle = '#ff5a4a'; g.lineWidth = 3; g.setLineDash([10, 6]); g.beginPath(); g.arc(hov[0], hov[1], r, 0, TAU); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(hov[0] - 12, hov[1]); g.lineTo(hov[0] + 12, hov[1]); g.moveTo(hov[0], hov[1] - 12); g.lineTo(hov[0], hov[1] + 12); g.stroke();
      txt(g, 'Tap where to strike', W / 2, FIELD_B - 18, HF(20), '#ffffff', 'center', 5);
    }
  }
  function drawUnitPanel(g) {
    const u = B.selU; if (!u || !B.units.includes(u)) { B.selU = null; return; }
    const w = 236, h = 116, x = cl(u.x - w / 2, 6, W - w - 6), y = u.y - u.r - h - 14 > TOP + 4 ? u.y - u.r - h - 14 : Math.min(u.y + u.r + 14, FIELD_B - h - 4);
    btn(x, y, w, h, () => {});
    g.fillStyle = 'rgba(0,0,0,.3)'; rr(g, x + 3, y + 5, w, h, 14); g.fill(); g.fillStyle = '#2a2f3b'; rr(g, x, y, w, h, 14); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.stroke();
    g.font = HF(20); const nm = u.d.name.toUpperCase(), nf = Math.min(20, Math.floor(20 * 128 / Math.max(128, g.measureText(nm).width))); txt(g, nm, x + 14, y + 20, HF(nf), '#ffffff', 'left', 4); txt(g, 'LV ' + u.lv + (u.lv >= MAXLV ? ' MAX' : ''), x + w - 14, y + 20, HF(18), '#ffd23f', 'right', 4);
    txt(g, `${u.kills} kills · ${Math.ceil(u.hp)}/${Math.ceil(u.max)} hp`, x + 14, y + 44, BF(14), '#cfd5df', 'left');
    const c = upCost(u.d, u.lv), can = u.lv < MAXLV && B.cash >= c;
    button(g, x + 10, y + 62, 132, 42, u.lv >= MAXLV ? 'MAXED' : 'UP ' + fmt(c), () => { if (!upgradeUnit(u)) toast(u.lv >= MAXLV ? 'Already max level' : 'Not enough cash'); }, { dis: !can, font: HF(19) });
    button(g, x + 150, y + 62, 76, 42, 'SELL', () => sellUnit(u), { col: '#d8574a', dark: '#93342b', font: HF(18) });
  }
  function drawBanner(g) {
    const m = B.msg; if (!m || m.t > 2.2) return; const k = m.t < .2 ? m.t / .2 : m.t > 1.8 ? 1 - (m.t - 1.8) / .4 : 1;
    g.globalAlpha = k; const y = TOP + GH * CELL * .38;
    g.fillStyle = 'rgba(20,24,32,.55)'; g.fillRect(0, y - 44, W, m.b ? 100 : 76);
    txt(g, m.a, W / 2, y - 6, HF(54 * (.8 + .2 * k)), '#ffffff', 'center', 8); if (m.b) txt(g, m.b, W / 2, y + 38, HF(24), '#ffd23f', 'center', 5);
    g.globalAlpha = 1;
  }
  function drawTip(g) {
    if (K.bot || !B.o.level || B.o.L !== 1 || B.units.length >= 2) return;
    const a = .7 + .3 * Math.sin(K.t * 5);
    g.globalAlpha = a; txt(g, B.units.length ? 'Nice! Place another one. Each kill pays cash.' : 'Tap the RIFLEMAN card, then tap the corridor', W / 2, FIELD_B - 50, HF(26), '#ffd23f', 'center', 6);
    if (!B.units.length && !B.sel) { const x = 8 + 106 + 50, y = FIELD_B - 6 + Math.sin(K.t * 6) * 8; g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x - 14, y - 8); g.lineTo(x + 14, y - 8); g.fill(); }
    g.globalAlpha = 1;
  }
  function drawResults(g) {
    const o = B.over; if (!o) return;
    btns = [];   // nothing under the results screen can be tapped
    if (o.t < .9) return;
    g.fillStyle = 'rgba(14,16,22,.6)'; g.fillRect(0, 0, W, H);
    const w = 560, h = 420, x = W / 2 - w / 2, y = H / 2 - h / 2 - 10;
    g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, x + 6, y + 10, w, h, 24); g.fill(); g.fillStyle = '#2a2f3b'; rr(g, x, y, w, h, 24); g.fill(); g.strokeStyle = o.win ? '#7ad957' : '#d8574a'; g.lineWidth = 5; g.stroke();
    const title = B.o.endless ? 'OVERRUN AT WAVE ' + B.wave : o.win ? 'LINE HELD!' : 'OVERRUN!';
    txt(g, title, W / 2, y + 52, HF(B.o.endless ? 40 : 54), o.win ? '#7ad957' : '#ff6a5a', 'center', 8);
    if (B.o.level || B.o.daily) for (let i = 0; i < 3; i++) { const sx = W / 2 + (i - 1) * 74, sy = y + 120 + (i === 1 ? -8 : 0), on = i < o.stars && o.t > 1.1 + i * .25; g.fillStyle = on ? '#ffd23f' : '#4a505e'; star(g, sx, sy, 32, 14); if (on) { g.strokeStyle = '#a8790e'; g.lineWidth = 3; g.stroke(); } }
    const rows = [['Zombies defeated', fmt(B.kills)], ['Cash earned', fmt(B.earned)], ['Waves survived', survived() + (B.o.endless ? '' : ' / ' + B.waves)]];
    rows.forEach(([a, b], i) => { txt(g, a, x + 70, y + 184 + i * 34, BF(20), '#cfd5df', 'left'); txt(g, b, x + w - 70, y + 184 + i * 34, HF(24), '#ffffff', 'right', 4); });
    medalIcon(g, W / 2 - 70, y + 300, 16); txt(g, '+' + o.medals + (o.medals === 1 ? ' medal' : ' medals'), W / 2 - 46, y + 302, HF(26), '#ffd23f', 'left', 5);
    if (o.best) txt(g, 'NEW BEST!', x + w - 30, y + 26, HF(18), '#ffd23f', 'right', 4);
    const by = y + h - 76, next = B.o.level && o.win && B.o.L < NLEVELS;
    button(g, x + 28, by, 130, 54, 'BASE', () => toMenu(), { col: '#7d8594', dark: '#596170' });
    button(g, x + 170, by, next ? 176 : 362, 54, o.win || B.o.endless ? 'PLAY AGAIN' : 'TRY AGAIN', () => replay(), { col: '#4a90e2', dark: '#2d5f9e', font: HF(next ? 22 : 26) });
    if (next) button(g, x + 358, by, 174, 54, 'NEXT LEVEL', () => startLevel(B.o.L + 1), { font: HF(22) });
  }
  function drawBattle(g) {
    if (!B.floorCv) paintFloor();
    g.fillStyle = B.zone.bg; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
    g.drawImage(B.floorCv, 0, 0);
    drawZombies(g); drawUnits(g); drawFx(g);
    if (!K.bot) { drawPlacement(g); drawHud(g); drawUnitPanel(g); drawTip(g); } else drawHudBot(g);
    drawBanner(g); if (!K.bot) drawResults(g);
  }
  function drawHudBot(g) { g.fillStyle = 'rgba(28,32,42,.88)'; g.fillRect(0, 0, W, TOP); pill(g, 60, 4, 318, 32, '#3d4352', '#1c2029'); txt(g, 'ZOMBIES DEFEATED', 96, 21, HF(19), '#ffffff', 'left', 4); txt(g, fmt(B.kills), 366, 21, HF(22), '#ffffff', 'right', 4); g.fillStyle = '#2a2f3b'; g.fillRect(0, FIELD_B, W, H - FIELD_B); }

  /* ---------- the base: campaign, endless, daily, armory, training, missions ---------- */
  const TABS = [['campaign', 'CAMPAIGN'], ['endless', 'ENDLESS'], ['daily', 'DAILY'], ['armory', 'ARMORY'], ['training', 'TRAINING'], ['missions', 'MISSIONS']];
  function drawMenu(g) {
    dailyInfo();   // roll the daily over at midnight while the menu is open
    const vx = K.view.x0, vy = K.view.y0, vw = K.view.x1 - vx, vh = K.view.y1 - vy;
    const bg = g.createLinearGradient(0, vy, 0, vy + vh); bg.addColorStop(0, '#3a4252'); bg.addColorStop(1, '#1c2029'); g.fillStyle = bg; g.fillRect(vx, vy, vw, vh);
    // a faint march of zombies along the bottom
    for (let i = 0; i < 26; i++) { const x = ((i * 97 - K.t * 30) % (W + 200) + W + 200) % (W + 200) - 100, y = 690 - (i % 3) * 14, sp = zSprite(i % 9 === 0 ? 'brute' : i % 4 === 0 ? 'runner' : 'walker', 8, false); g.globalAlpha = .18; g.drawImage(sp.c, x - sp.s / 2, y - sp.s / 2, sp.s, sp.s); }
    g.globalAlpha = 1;
    txt(g, 'CHOKE POINT', 70, 48, HF(48), '#7ad957', 'left', 8, '#14181f');
    pill(g, W - 330, 22, 180, 44, '#2a2f3b', '#14181f'); medalIcon(g, W - 302, 46, 15); txt(g, S.medals + '', W - 278, 45, HF(26), '#ffd23f', 'left', 5);
    button(g, W - 136, 22, 110, 44, K.save.mute ? 'SOUND OFF' : 'SOUND ON', () => { K.save.mute = !K.save.mute; K.persist(); }, { col: '#4a5263', dark: '#2a2f3b', font: HF(15) });
    TABS.forEach(([id, name], i) => {
      const x = 40 + i * 202, y = 92, on = tab === id;
      const dot = id === 'missions' && S.missions.some(m => mProg(m) >= m.goal) || id === 'daily' && !S.daily.done || id === 'training' && TRAIN.some(t => (S.train[t.id] || 0) < t.max && S.medals >= trainCost(t, S.train[t.id] || 0));
      btn(x, y, 192, 46, () => { tab = id; K.sfx(660, .05, 'triangle', .06); });
      g.fillStyle = on ? '#7ad957' : '#2a2f3b'; rr(g, x, y, 192, 46, 12); g.fill(); txt(g, name, x + 96, y + 24, HF(22), on ? '#14181f' : '#cfd5df', 'center');
      if (dot) { g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(x + 184, y + 6, 8, 0, TAU); g.fill(); }
    });
    const y0 = 160;
    if (tab === 'campaign') drawCampaign(g, y0); else if (tab === 'endless') drawEndless(g, y0); else if (tab === 'daily') drawDaily(g, y0);
    else if (tab === 'armory') drawArmory(g, y0); else if (tab === 'training') drawTraining(g, y0); else drawMissions(g, y0);
  }
  function drawCampaign(g, y0) {
    ZONES.forEach((Z, zi) => {
      const y = y0 + zi * 132; txt(g, Z.name.toUpperCase(), 44, y + 14, HF(20), Z.floor, 'left', 4);
      for (let i = 0; i < 5; i++) {
        const L = zi * 5 + i + 1, x = 44 + i * 240, ty = y + 30, w = 228, h = 92, open = L <= S.cleared + 1, st = S.stars[L] || 0, next = L === S.cleared + 1;
        const on = open && btn(x, ty, w, h, () => startLevel(L));
        g.fillStyle = '#14181f'; rr(g, x, ty + 4, w, h, 14); g.fill();
        g.fillStyle = !open ? '#3a3f4c' : next ? '#ff8a2a' : Z.floor; rr(g, x, ty + (on ? 2 : 0), w, h, 14); g.fill();
        if (open) { g.fillStyle = 'rgba(0,0,0,.07)'; for (let k = 0; k < 6; k++) g.fillRect(x + 8 + k * 36, ty + 8 + (on ? 2 : 0), 18, h - 16); }
        const tc = open ? '#1c2029' : '#7d8594', oy = on ? 2 : 0;
        txt(g, '' + L, x + 34, ty + 46 + oy, HF(40), open ? '#ffffff' : '#596170', 'center', 6, open ? '#1c2029' : 'rgba(0,0,0,0)');
        txt(g, MAPS[LEVEL_MAP[L - 1]].name, x + 66, ty + 26 + oy, HF(18), tc, 'left');
        if (!open) txt(g, '🔒', x + w - 26, ty + 26, BF(18), '#fff');
        for (let s = 0; s < 3; s++) { g.fillStyle = s < st ? '#ffd23f' : open ? 'rgba(0,0,0,.18)' : '#4a505e'; star(g, x + 80 + s * 26, ty + 56 + oy, 11, 5); }
        const nu = UNITS.find(d => d.unlock === L && L > 1) || ABIL.find(a => a.unlock === L && L > 1);
        if (nu && L > S.cleared) { pill(g, x + 150, ty + 46 + oy, 72, 22, '#14181f'); txt(g, 'NEW', x + 186, ty + 58 + oy, HF(13), '#ffd23f', 'center'); }
        if (L % 5 === 0) txt(g, 'BOSS', x + w - 10, ty + 80 + oy, HF(14), '#d8452e', 'right');
      }
    });
  }
  function drawEndless(g, y0) {
    txt(g, 'Endless: hold as long as you can. Every 10th wave brings a boss. Medals for every 3 waves.', 44, y0 + 10, BF(20), '#cfd5df', 'left');
    if (S.cleared < 2) { txt(g, 'Clear level 2 to open Endless.', W / 2, y0 + 200, HF(32), '#ffd23f', 'center', 5); return; }
    const open = new Set([0]); for (let L = 1; L <= S.cleared; L++) open.add(LEVEL_MAP[L - 1]);
    MAPS.forEach((m, i) => {
      const x = 44 + (i % 5) * 240, y = y0 + 40 + Math.floor(i / 5) * 210, w = 228, h = 196, op = open.has(i), on = op && btn(x, y, w, h, () => startEndless(i));
      g.fillStyle = '#14181f'; rr(g, x, y + 4, w, h, 14); g.fill(); g.fillStyle = op ? '#2f3644' : '#262a33'; rr(g, x, y + (on ? 2 : 0), w, h, 14); g.fill();
      mapThumb(g, i, x + 10, y + 10 + (on ? 2 : 0), w - 20, 112, op);
      txt(g, m.name, x + w / 2, y + 144, HF(20), op ? '#ffffff' : '#7d8594', 'center', 4);
      txt(g, op ? 'BEST WAVE ' + (S.endless['m' + i] || 0) : 'Clear its level first', x + w / 2, y + 172, HF(16), op ? '#ffd23f' : '#7d8594', 'center');
    });
  }
  function mapThumb(g, mi, x, y, w, h, op) {
    const cw = w / GW, ch = h / GH; g.fillStyle = op ? '#f4f5f7' : '#4a505e'; g.fillRect(x, y, w, h);
    g.fillStyle = op ? '#9aa0aa' : '#3a3f4c'; for (const [a, b, c, d] of MAPS[mi].rects) g.fillRect(x + a * cw, y + b * ch, c * cw, d * ch);
    if (op) { g.fillStyle = '#7fae6a'; for (let j = 0; j < GH; j++) for (const [a, b, c, d] of MAPS[mi].rects) if (a + c >= GW && j >= b && j < b + d) g.fillRect(x + w - cw * 2, y + j * ch, cw * 2, ch); g.fillStyle = '#ffcc33'; g.fillRect(x, y, 3, h); }
  }
  function dailyInfo() {
    const r = mulberry(dayKey()); const tw = TWISTS[Math.floor(r() * TWISTS.length)], map = Math.floor(r() * MAPS.length);
    if (S.daily.day !== dayKey()) { S.daily.day = dayKey(); S.daily.done = false; }
    return { tw, map, L: cl(S.cleared + 2, 4, 18) };
  }
  function drawDaily(g, y0) {
    const d = dailyInfo();
    g.fillStyle = '#2a2f3b'; rr(g, 140, y0 + 10, 1000, 480, 22); g.fill();
    txt(g, 'DAILY CHALLENGE', W / 2, y0 + 56, HF(40), '#ffd23f', 'center', 6);
    txt(g, d.tw.name.toUpperCase(), W / 2, y0 + 120, HF(48), '#ff8a2a', 'center', 7); txt(g, d.tw.text, W / 2, y0 + 168, BF(22), '#ffffff', 'center');
    mapThumb(g, d.map, W / 2 - 160, y0 + 200, 320, 140, true); txt(g, MAPS[d.map].name + ' · 8 waves', W / 2, y0 + 366, HF(20), '#cfd5df', 'center');
    medalIcon(g, W / 2 - 84, y0 + 408, 15); txt(g, S.daily.done ? 'Done for today. Come back tomorrow!' : 'First win today: +10 medals', W / 2 - 60, y0 + 410, HF(20), '#ffd23f', 'left', 4);
    button(g, W / 2 - 120, y0 + 430, 240, 54, S.daily.done ? 'PLAY AGAIN' : 'PLAY', () => startDaily());
  }
  function drawArmory(g, y0) {
    UNITS.forEach((d, i) => {
      const x = 44 + (i % 3) * 400, y = y0 + Math.floor(i / 3) * 150, w = 388, h = 140, op = S.cleared + 1 >= d.unlock;
      g.fillStyle = op ? '#2f3644' : '#262a33'; rr(g, x, y, w, h, 16); g.fill();
      g.fillStyle = op ? '#e8e2d6' : '#3a3f4c'; rr(g, x + 10, y + 10, 100, 120, 12); g.fill();
      if (op) drawSoldier(g, d, x + 60, y + 72, -Math.PI / 2, { s: d.tank ? 1.3 : 2.2 }); else txt(g, '🔒', x + 60, y + 70, BF(34), '#fff');
      txt(g, d.name.toUpperCase(), x + 124, y + 24, HF(22), op ? '#ffffff' : '#7d8594', 'left', 4);
      if (!op) { txt(g, 'Reach level ' + d.unlock + ' to unlock', x + 124, y + 56, BF(16), '#ffd23f', 'left'); return; }
      wrap(g, d.text, x + 124, y + 50, 250, 18, BF(14), '#cfd5df');
      const dps = d.kind === 'flame' ? d.dmg : d.dmg * (d.pellets || 1) / (d.rate || 1);
      [['DPS', Math.round(dps)], ['RANGE', d.range], ['HP', d.hp], ['COST', fmt(d.cost)]].forEach(([a, b], k) => { txt(g, a, x + 124 + k * 64, y + 106, BF(11), '#8a93a3', 'left'); txt(g, '' + b, x + 124 + k * 64, y + 124, HF(17), '#ffffff', 'left'); });
    });
  }
  function wrap(g, s, x, y, w, lh, font, col) { g.font = font; const words = s.split(' '); let line = ''; for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { txt(g, line, x, y, font, col, 'left'); y += lh; line = wd; } else line = t; } if (line) txt(g, line, x, y, font, col, 'left'); }
  function drawTraining(g, y0) {
    txt(g, 'Spend medals on upgrades that last forever. Earn medals from stars, missions, endless waves, the daily and supply drops.', 44, y0 + 8, BF(18), '#cfd5df', 'left');
    TRAIN.forEach((t, i) => {
      const x = 44 + (i % 2) * 600, y = y0 + 36 + Math.floor(i / 2) * 118, w = 588, h = 106, r = S.train[t.id] || 0, c = trainCost(t, r), max = r >= t.max;
      g.fillStyle = '#2f3644'; rr(g, x, y, w, h, 16); g.fill();
      txt(g, t.name.toUpperCase(), x + 20, y + 26, HF(24), '#ffffff', 'left', 4); txt(g, t.text, x + 20, y + 56, BF(16), '#cfd5df', 'left');
      for (let k = 0; k < t.max; k++) { g.fillStyle = k < r ? '#7ad957' : '#4a505e'; rr(g, x + 20 + k * 30, y + 76, 24, 14, 4); g.fill(); }
      button(g, x + w - 170, y + 26, 150, 54, max ? 'MAXED' : '', () => { if (max) return; if (S.medals < c) { toast('Not enough medals'); return; } S.medals -= c; S.train[t.id] = r + 1; persist(); K.chime(660); }, { dis: max || S.medals < c });
      if (!max) { medalIcon(g, x + w - 132, y + 52, 12); txt(g, '' + c, x + w - 112, y + 53, HF(24), '#ffffff', 'left', 4); }
    });
  }
  function mProg(m) { const T = MISSIONS.find(q => q.t === m.t); return T ? T.stat() - m.base : 0; }
  function ensureMissions() {
    while (S.missions.length < 3) {
      const pool = MISSIONS.filter(q => !S.missions.some(m => m.t === q.t)), T = pick(pool), tier = Math.min(T.goals.length - 1, Math.floor(S.mDone / 3));
      S.missions.push({ t: T.t, goal: T.goals[tier], rw: T.rw[tier], base: T.stat() });
    }
  }
  function drawMissions(g, y0) {
    ensureMissions();
    txt(g, 'Finish missions for medals. New ones arrive as you claim them, and they get bigger.', 44, y0 + 8, BF(18), '#cfd5df', 'left');
    S.missions.forEach((m, i) => {
      const T = MISSIONS.find(q => q.t === m.t), p = Math.min(m.goal, mProg(m)), done = p >= m.goal, x = 140, y = y0 + 40 + i * 130, w = 1000, h = 114;
      g.fillStyle = done ? '#3a5a32' : '#2f3644'; rr(g, x, y, w, h, 16); g.fill();
      txt(g, T.text(m.goal), x + 24, y + 30, HF(26), '#ffffff', 'left', 4);
      g.fillStyle = '#1c2029'; rr(g, x + 24, y + 62, 640, 24, 12); g.fill(); g.fillStyle = done ? '#7ad957' : '#4a90e2'; rr(g, x + 24, y + 62, Math.max(24, 640 * p / m.goal), 24, 12); g.fill();
      txt(g, fmt(p) + ' / ' + fmt(m.goal), x + 344, y + 75, HF(16), '#ffffff', 'center', 4);
      medalIcon(g, x + 712, y + 72, 14); txt(g, '+' + m.rw, x + 734, y + 73, HF(24), '#ffd23f', 'left', 4);
      button(g, x + w - 200, y + 30, 176, 54, done ? 'CLAIM' : 'IN PROGRESS', () => { if (!done) return; S.medals += m.rw; S.missions.splice(i, 1); S.mDone++; ensureMissions(); persist(); K.chime(784, [0, 4, 7, 12]); toast('+' + m.rw + ' medals'); }, { dis: !done, font: HF(done ? 24 : 17) });
    });
    txt(g, `Lifetime: ${fmt(S.kills)} zombies · best battle ${fmt(S.bestRun)} · ${S.stats.bosses} bosses · ${S.stats.wins} wins`, W / 2, y0 + 450, HF(18), '#8a93a3', 'center');
  }
  function drawMsgs(g) {
    const now = performance.now(), fdt = Math.min(.1, (now - (drawMsgs.last || now)) / 1000); drawMsgs.last = now;
    msgs = msgs.filter(m => (m.t += fdt) < 1.8);
    msgs.forEach((m, i) => { const a = m.t > 1.4 ? (1.8 - m.t) / .4 : 1; g.globalAlpha = a; const y = H / 2 + 40 + i * 44; g.font = HF(22); const w = g.measureText(m.s).width + 40; g.fillStyle = 'rgba(20,24,32,.9)'; rr(g, W / 2 - w / 2, y - 18, w, 38, 19); g.fill(); txt(g, m.s, W / 2, y + 1, HF(22), '#ffffff'); g.globalAlpha = 1; });
  }

  /* ---------- starting battles ---------- */
  let lastStart = null;
  function begin(o) { lastStart = o; newBattle(o); mode = 'battle'; B.sel = null; if (o.twistName) B.twistName = o.twistName; tipT = 0; }
  function startLevel(L) { const l = level(L); begin({ level: true, L, map: l.map, zone: l.zone, waves: l.waves, hp: l.hp, count: l.count, boss: l.boss, cash: l.cash }); }
  function startEndless(mi) { begin({ endless: true, L: Math.max(4, Math.min(20, S.cleared)), map: mi, zone: Math.floor(Math.max(0, S.cleared - 1) / 5) % 4, waves: 1e9, hp: 1, count: 1.1, cash: 3000 }); }
  function startDaily() { const d = dailyInfo(), l = level(d.L); begin({ daily: true, day: dayKey(), L: d.L, map: d.map, zone: dayKey() % 4, waves: 8, hp: l.hp, count: l.count, cash: l.cash, boss: false, twist: d.tw, twistName: 'DAILY: ' + d.tw.name.toUpperCase() }); }
  function replay() { if (lastStart) begin(lastStart); }
  function toMenu() { mode = 'menu'; B = null; tab = tab || 'campaign'; }

  /* ---------- input ---------- */
  function tapField(x, y) {
    if (!B || B.over) return;
    if (B.crate && Math.hypot(x - B.crate.x, y - B.crate.y) < 34 && openCrate()) return;
    if (y < TOP || y > FIELD_B) return;
    const s = B.sel, cx = Math.floor(x / CELL), cy = Math.floor((y - TOP) / CELL);
    if (s && UBY[s]) {
      const d = UBY[s];
      if (!canPlace(cx, cy)) { B.sel = null; const hit = B.units.find(q => Math.hypot(q.x - x, q.y - y) < q.r + 10); if (hit) B.selU = hit; return; }
      if (B.cash < priceOf(d)) { toast('Not enough cash'); return; }
      placeUnit(d, cx, cy); if (B.cash < priceOf(d)) B.sel = null; return;
    }
    if (s && s.startsWith('ab:')) {
      const id = s.slice(3);
      if (id === 'barricade') { const c = ABY.barricade.cost * (1 + .25 * B.bars.length); if (B.bars.length >= 6) toast('6 barricades at most'); else if (B.cash < c) toast('Not enough cash'); else if (B.abil.barricade.cd > 0) toast('Barricade ready in ' + Math.ceil(B.abil.barricade.cd) + 's'); else if (!useAbility('barricade', x, y)) B.sel = null; return; }
      useAbility(id, x, y); B.sel = null; return;
    }
    const u = B.units.find(q => Math.hypot(q.x - x, q.y - y) < q.r + 10); B.selU = u && u !== B.selU ? u : null;
  }
