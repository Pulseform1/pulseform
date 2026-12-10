  /* ---------- 94 menus: the main menu, settings, the crosshair designer, the armory, the match-end screen ----------
     Same canvas and helpers as the HUD. Every screen is laid out from the visible view and uiScale(), so the phone gets
     large cards and buttons and the desktop gets a compact page. */
  function slider(g, x, y, w, label, val, min, max, set, show) {
    const u = uiScale(), k = cl((val - min) / (max - min), 0, 1), h = tapH(44, 38);
    tx(g, label, x, y + h / 2, 17 * u, BONE, 'left'); const sx = x + w * .42, sw = w * .44;
    zone(sx - 14 * u, y, sw + 28 * u, h, px => { set(min + (max - min) * cl((px - sx) / sw, 0, 1)); saveAll(); }, true);
    rr(g, sx, y + h / 2 - 4 * u, sw, 8 * u, 4 * u, 'rgba(239,233,220,.18)'); rr(g, sx, y + h / 2 - 4 * u, sw * k, 8 * u, 4 * u, YOU);
    g.fillStyle = BONE; g.beginPath(); g.arc(sx + sw * k, y + h / 2, 11 * u, 0, TAU); g.fill(); tx(g, show(val), x + w, y + h / 2, 16 * u, GOLD, 'right');
  }
  function toggle(g, x, y, w, label, on, set, note) {
    const u = uiScale(), h = tapH(44, 38); tx(g, label, x, y + h / 2, 17 * u, BONE, 'left'); if (note) tx(g, note, x + w * .42, y + h / 2, 12 * u, DIM, 'left');
    btn(g, x + w - 96 * u, y + 3 * u, 96 * u, h - 6 * u, on ? 'ON' : 'OFF', () => { set(!on); saveAll(); }, { on, fill: YOU, px: 16 * u });
  }
  function fine(g, x, y, w, label, val, min, max, step, set, show) {
    const u = uiScale(), h = tapH(44, 38), bw = Math.max(h, 42 * u), k = cl((val - min) / (max - min), 0, 1), x0 = x + w * .42, vw = 74 * u;
    const sx = x0 + bw + 14 * u, sw = Math.max(40, x + w - vw - bw - 14 * u - sx), nudge = d => { set(+cl(Math.round((val + d) / step) * step, min, max).toFixed(3)); saveAll(); };
    tx(g, label, x, y + h / 2, 17 * u, BONE, 'left');
    if (sw < 90 * u) {   // too narrow for a usable track (two columns on a phone): just -, the value, +
      btn(g, x + w - bw, y, bw, h, '+', () => nudge(step), { px: 22 * u }); tx(g, show(val), (x0 + x + w) / 2, y + h / 2, 17 * u, GOLD, 'center');
      btn(g, x0, y, bw, h, '-', () => nudge(-step), { px: 22 * u }); return;
    }
    btn(g, x0, y, bw, h, '-', () => nudge(-step), { px: 22 * u });
    zone(sx - 10 * u, y, sw + 20 * u, h, px => { set(+(Math.round((min + (max - min) * cl((px - sx) / sw, 0, 1)) / step) * step).toFixed(3)); saveAll(); }, true);
    rr(g, sx, y + h / 2 - 4 * u, sw, 8 * u, 4 * u, 'rgba(239,233,220,.18)'); rr(g, sx, y + h / 2 - 4 * u, sw * k, 8 * u, 4 * u, YOU);
    g.fillStyle = BONE; g.beginPath(); g.arc(sx + sw * k, y + h / 2, 11 * u, 0, TAU); g.fill();
    btn(g, sx + sw + 14 * u, y, bw, h, '+', () => nudge(step), { px: 22 * u }); tx(g, show(val), x + w, y + h / 2, 17 * u, GOLD, 'right');
  }
  // the aim, control and sound settings, shared by the menu's settings page and the in-match panel (O): a list of rows, each
  // drawn by setRows' layout. `wide` is false when the rows are laid out in two columns, and the side notes are left out.
  function controlRows(page) {
    const R = [], u = uiScale(), h = tapH(44, 38);
    if (isTouch()) {
      R.push((g, x, y, w) => fine(g, x, y, w, 'Look speed', CFG.tsens, .3, 3, .05, v => { CFG.tsens = v; }, v => v.toFixed(2) + 'x'));
      R.push((g, x, y, w) => fine(g, x, y, w, 'Aiming / scoped', CFG.zsens, .3, 1.5, .05, v => { CFG.zsens = v; }, v => 'x' + v.toFixed(2)));
      R.push((g, x, y, w, wide) => toggle(g, x, y, w, 'Aim assist', CFG.assist, v => { CFG.assist = v; }, wide && 'slows and leans your aim near your rival'));
      R.push((g, x, y, w, wide) => toggle(g, x, y, w, 'Auto-fire', CFG.autofire, v => { CFG.autofire = v; }, wide && 'shoots when your crosshair is on them'));
      R.push((g, x, y, w) => { tx(g, 'Button layout', x, y + h / 2, 17 * u, BONE, 'left'); btn(g, x + w * .42, y, w * .58, h, Object.keys(CFG.tlay || {}).length ? 'EDIT  ·  YOURS' : 'EDIT', openTouchEdit, { px: 15 * u }); });
    } else {
      R.push((g, x, y, w) => { tx(g, 'Aim with', x, y + h / 2, 17 * u, BONE, 'left'); choice(g, x + w * .42, y, w * .58, h, [['mouse', 'MOUSE'], ['trackpad', 'TRACKPAD']], CFG.aim, v => { CFG.aim = v; CFG.aimSet = true; if (locked()) { releaseMouse(); grabMouse(); } }); });
      R.push((g, x, y, w) => CFG.aim === 'trackpad' ? fine(g, x, y, w, 'Trackpad speed', CFG.tpsens, .2, 3, .05, v => { CFG.tpsens = v; }, v => v.toFixed(2)) : fine(g, x, y, w, 'Mouse sensitivity', CFG.sens, .05, 3, .01, v => { CFG.sens = v; }, v => v.toFixed(2)));
      R.push((g, x, y, w) => fine(g, x, y, w, 'Aiming / scoped', CFG.zsens, .3, 1.5, .05, v => { CFG.zsens = v; }, v => 'x' + v.toFixed(2)));
      R.push((g, x, y, w) => { tx(g, 'Crouch (' + keyLabel('crouch') + ')', x, y + h / 2, 17 * u, BONE, 'left'); choice(g, x + w * .42, y, w * .58, h, [['hold', 'HOLD'], ['toggle', 'TOGGLE']], CFG.crouch, v => { CFG.crouch = v; keys.crouchT = false; }); });
      R.push((g, x, y, w, wide) => toggle(g, x, y, w, 'Full screen in play', CFG.full, v => { CFG.full = v; if (!v && document.fullscreenElement) try { document.exitFullscreen(); } catch (e) {} }, wide && 'stops Ctrl+W closing the tab'));
    }
    R.push((g, x, y, w) => fine(g, x, y, w, 'Field of view', fovH(), 90, 115, 1, v => { CFG.fov = v; }, v => Math.round(v) + '\u00b0'));
    R.push((g, x, y, w) => fine(g, x, y, w, 'Volume', K.save.mute ? 0 : CFG.vol == null ? 1 : CFG.vol, 0, 1, .05, v => { CFG.vol = v; if (K.save.mute && v > 0) { K.save.mute = false; K.persist(); } }, v => K.save.mute ? 'MUTED' : Math.round(v * 100) + '%'));   // (muted with the hub's sound button: turning it up turns sound back on)
    R.push((g, x, y, w, wide) => { const L = Math.round(reportedLag() * 1000); tx(g, 'Sound sync', x, y + h / 2 - (wide ? 7 * u : 0), 17 * u, BONE, 'left'); if (wide) tx(g, L ? `Bluetooth delay  ·  ${L} ms here` : 'Bluetooth delay', x, y + h / 2 + 11 * u, 10.5 * u, DIM, 'left', 700);
      choice(g, x + w * .42, y, w * .58, h, [['auto', 'AUTO'], [0, 'OFF'], [.15, wide ? '150 MS' : '150'], [.25, wide ? '250 MS' : '250'], [.35, wide ? '350 MS' : '350']], CFG.sync == null ? 'auto' : CFG.sync, v => { CFG.sync = v; }); });
    R.push((g, x, y, w, wide) => toggle(g, x, y, w, FAM.on ? 'Family friendly (on for all)' : 'Family friendly', famOn(), v => { if (FAM.on) { toast('ON FOR EVERYONE: ONLY A CODE TURNS IT OFF'); return; } CFG.family = v; }, wide && 'every gun is a fruit or a vegetable'));
    R.push((g, x, y, w) => { tx(g, 'Codes', x, y + h / 2, 17 * u, BONE, 'left'); btn(g, x + w * .42, y, w * .58, h, 'ENTER A CODE', () => { famCode(); }, { on: true, fill: YOU, px: Math.min(h * .4, 15 * u) }); });
    R.push((g, x, y, w) => { const id = giftId().pid; tx(g, 'Gift ID', x, y + h / 2, 17 * u, BONE, 'left'); tx(g, id, x + w * .42, y + h / 2, 17 * u, GOLD, 'left', 900); btn(g, x + w * .78, y, w * .22, h, 'COPY', () => { try { navigator.clipboard.writeText(id); toast('GIFT ID COPIED: ' + id); } catch (e) { toast('YOUR GIFT ID: ' + id); } }, { px: Math.min(h * .36, 13 * u) }); });
    R.push((g, x, y, w, wide) => toggle(g, x, y, w, 'Show frame rate', !!CFG.fps, v => { CFG.fps = v; }, wide && 'frames a second, top right, while you play'));
    if (page) R.push((g, x, y, w) => { tx(g, 'Picture quality', x, y + h / 2, 17 * u, BONE, 'left'); choice(g, x + w * .42, y, w * .58, h, [['auto', 'AUTO'], ['low', 'FAST'], ['high', 'SHARP']], CFG.quality, v => { if (v !== CFG.quality) toast('PICTURE QUALITY CHANGES ON THE NEXT LOAD'); CFG.quality = v; CFG.qAuto = null; }); });
    return R;
  }
  // lay the rows out from y down: one column if they fit above yMax, otherwise two side by side. Returns the y below them.
  function setRows(g, x, y, w, rows, yMax) {
    const u = uiScale(), row = tapH(44, 38) + 8 * u;
    if (y + rows.length * row <= yMax) { for (const r of rows) { r(g, x, y, w, true); y += row; } return y; }
    const gap = 36 * u, cw = (w - gap) / 2, n = Math.ceil(rows.length / 2);
    rows.forEach((r, i) => r(g, x + (i < n ? 0 : cw + gap), y + (i % n) * row, cw, false));
    return y + n * row;
  }
  // a row of options; when they cannot all sit side by side at a readable size (a narrow column on a phone), one button
  // that steps to the next option on each press instead
  const choice = (g, x, y, w, h, opts, cur, set) => {
    const bw = (w - (opts.length - 1) * 8) / opts.length, px = l => Math.min(h * .36, bw * 1.5 / Math.max(5, l.length));
    g.font = `700 ${fitPx(g, Math.min(...opts.map(o => px(o[1]))))}px ${FONT}`;
    if (opts.length > 2 && opts.some(([, l]) => g.measureText(l).width > bw - 6)) {
      const i = Math.max(0, opts.findIndex(o => o[0] === cur)), l = opts[i][1];
      btn(g, x, y, w, h, '\u2039  ' + l + '  \u203a', () => { set(opts[(i + 1) % opts.length][0]); saveAll(); }, { on: true, fill: YOU, px: Math.min(h * .4, w * 1.6 / Math.max(8, l.length + 6)) }); return;
    }
    opts.forEach(([v, label], i) => btn(g, x + i * (bw + 8), y, bw, h, label, () => { set(v); saveAll(); }, { on: cur === v, fill: YOU, px: px(label) }));
  };

  /* The menus: a bar along the top (PLAY, AGENTS, STORE, LOCKER, CROSSHAIR, CAREER, SETTINGS, and your card: operative, name, rank,
     rating, coins) over whichever page is open. PLAY: pick the mode (STANDARD, two sites; SWIFT, one site), the team size
     and the bots, then the big PLAY button takes you to agent select. Friends go through the party. */
  // the bar along the top: PLAY as a wide tab hanging from the middle, the other pages either side of it, and on the right
  // the daily spin, your card and your coins. (The crosshair has its own button on the Settings page.)
  const MENU_TABS = [['home', 'PLAY'], ['agents', 'AGENTS'], ['store', 'STORE'], ['locker', 'LOCKER'], ['crosshair', 'CROSSHAIR'], ['settings', 'SETTINGS']];
  const NAV_L = [['agents', 'AGENTS'], ['locker', 'LOCKER'], ['career', 'CAREER']], NAV_R = [['pass', 'PASS'], ['store', 'STORE'], ['settings', 'SETTINGS']];
  // a small line icon for each page of the menu
  function navIcon(g, k, cx, cy, s, col) {
    g.save(); g.translate(cx, cy); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = Math.max(1.3, s * .13); g.lineCap = 'round'; g.lineJoin = 'round';
    if (k === 'agents') { g.beginPath(); g.arc(0, -s * .04, s * .5, Math.PI, TAU); g.lineTo(s * .5, s * .4); g.lineTo(-s * .5, s * .4); g.closePath(); g.stroke(); g.fillRect(-s * .32, -s * .06, s * .64, s * .2); }
    else if (k === 'locker') { g.beginPath(); g.moveTo(-s * .58, -s * .32); g.lineTo(s * .58, -s * .32); g.lineTo(s * .58, -s * .04); g.lineTo(-s * .08, -s * .04); g.lineTo(-s * .2, s * .46); g.lineTo(-s * .5, s * .46); g.lineTo(-s * .4, -s * .04); g.lineTo(-s * .58, -s * .04); g.closePath(); g.stroke(); }
    else if (k === 'career') { [[-1, .38], [0, .68], [1, 1]].forEach(([i, hh]) => g.fillRect(i * s * .36 - s * .12, s * .46 - hh * s * .92, s * .24, hh * s * .92)); }
    else if (k === 'pass') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .25 : s * .58; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
    else if (k === 'store') { g.strokeRect(-s * .44, -s * .16, s * .88, s * .62); g.beginPath(); g.arc(0, -s * .16, s * .22, Math.PI, TAU); g.stroke(); }
    else if (k === 'settings') { g.beginPath(); g.arc(0, 0, s * .25, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.moveTo(Math.cos(a) * s * .42, Math.sin(a) * s * .42); g.lineTo(Math.cos(a) * s * .58, Math.sin(a) * s * .58); g.stroke(); } }
    g.restore();
  }
  /* The top bar: the mark and the name, three pages each side of PLAY (an icon and a word, lit when you are on it), then
     the daily spin, your card (your agent in a ring that fills with your level's XP) and your coins. PLAY hangs below the
     bar and says so when you are in a party or searching. It shrinks in steps on narrow screens. */
  function drawTopBar(g, V, u) {
    const h = 56 * u, W = V.x1 - V.x0, x0 = V.x0 + 60 / pxPer() + 20 * u;
    { const bg = g.createLinearGradient(0, V.y0, 0, V.y0 + h); bg.addColorStop(0, 'rgba(22,27,38,.97)'); bg.addColorStop(1, 'rgba(8,10,14,.95)'); g.fillStyle = bg; g.fillRect(V.x0, V.y0, W, h);
      const ln = g.createLinearGradient(V.x0, 0, V.x1, 0); ln.addColorStop(0, 'rgba(244,63,63,0)'); ln.addColorStop(.3, 'rgba(244,63,63,.7)'); ln.addColorStop(.7, 'rgba(57,224,196,.7)'); ln.addColorStop(1, 'rgba(57,224,196,0)'); g.fillStyle = ln; g.fillRect(V.x0, V.y0 + h - 2, W, 2); }
    // the tabs sit between the name and your card, each as wide as its word: when they do not fit, less space round each,
    // then no name (a narrow phone), then the two long words shortened
    const cardX = V.x1 - 352 * u; g.font = `900 ${fitPx(g, 13 * u)}px ${FONT}`;   // (room for the daily spin's wheel beside your card)
    let logo = true, pad = 14 * u, names = MENU_TABS.map(t => t[1]);
    const left = () => logo ? x0 + 148 * u : x0 + 4 * u, room = () => cardX - 8 * u - left(), widths = () => names.map(n => g.measureText(n).width + pad * 2), need = () => widths().reduce((a, b) => a + b, 0);
    if (need() > room()) pad = 7 * u; if (need() > room()) logo = false; if (need() > room()) names = MENU_TABS.map(([k, n]) => ({ crosshair: 'XHAIR', settings: 'SETUP' })[k] || n);
    if (logo) { g.fillStyle = FOE; g.fillRect(x0, V.y0 + 17 * u, 4 * u, 22 * u); tx(g, 'DUELPOINT', x0 + 12 * u, V.y0 + h / 2 + 1, 19 * u, BONE, 'left', 900); }
    g.font = `900 ${fitPx(g, 13 * u)}px ${FONT}`;   // (the tabs' own size again: the name just drawn left a bigger one set)
    const ws = widths(); let x = left() + Math.max(0, Math.min((room() - need()) / 2, 640 - need() / 2 - left()));
    MENU_TABS.forEach(([k], i) => { const tw = ws[i], n = names[i], on = UI.panel === k, hot = zone(x, V.y0, tw, h, () => { if (k === 'agents') openSelect(null); else { if (screen === 'party') screen = 'menu'; UI.panel = k; SH.show = null; UI.returnTo = null; } click(); });   // (in a party you can look round the other tabs and stay in it: PLAY takes you back)
      tx(g, n, x + tw / 2, V.y0 + h / 2 + 1, 13 * u, on ? BONE : hot ? '#d5dbe4' : DIM, 'center', 900); if (on) { g.save(); g.shadowColor = FOE; g.shadowBlur = 12 * u; g.fillStyle = FOE; g.fillRect(x + pad, V.y0 + h - 5 * u, tw - pad * 2, 3 * u); g.restore(); } x += tw; });
    // the daily spin: a little wheel beside your card, with a dot while today's spin is waiting
    { const s = 40 * u, wx = V.x1 - 342 * u, wy = V.y0 + 8 * u, hot = zone(wx, wy, s, s, openWheel), ready = wheelReady(), c = wx + s / 2, cy2 = wy + s / 2, rr2 = s * .38, t2 = K.t || 0;
      rr(g, wx, wy, s, s, 8, hot ? 'rgba(255,214,102,.18)' : 'rgba(255,255,255,.05)', hot || ready ? GOLD : 'rgba(239,233,220,.2)', 1.5);
      const cols = ['#a7b1bd', '#4fa3ff', '#b56bff', '#ffb020', '#ff5ac8', '#c6ff3a']; for (let i = 0; i < 6; i++) { const a0 = t2 * (ready ? .8 : 0) + i * TAU / 6; g.beginPath(); g.moveTo(c, cy2); g.arc(c, cy2, rr2, a0, a0 + TAU / 6); g.closePath(); g.fillStyle = cols[i]; g.fill(); }
      g.fillStyle = INK; g.beginPath(); g.arc(c, cy2, rr2 * .3, 0, TAU); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.moveTo(c, wy + 4 * u); g.lineTo(c - 4 * u, wy - 1 * u); g.lineTo(c + 4 * u, wy - 1 * u); g.closePath(); g.fill();
      if (ready) { g.fillStyle = FOE; g.beginPath(); g.arc(wx + s - 4 * u, wy + 5 * u, 5 * u, 0, TAU); g.fill(); } }
    const px = V.x1 - 290 * u; portraitTile(g, CFG.op, px, V.y0 + 8 * u, 40 * u, 40 * u, { r: 4 });
    // your photo, your name and the operative you play (your rank is on the career page and the play page: click it there for the ladder)
    { const op = OPS[CFG.op] || OPS.vex; tx(g, (MP.name || 'You').toUpperCase(), px + 50 * u, V.y0 + 21 * u, 13 * u, BONE, 'left', 900); const lv = myLevel(), ls = 'LV ' + lv; tx(g, ls, px + 50 * u, V.y0 + 38 * u, 10 * u, lvCol(lv), 'left', 900); const lw = g.measureText(ls).width; tx(g, '·  ' + op.n, px + 56 * u + lw, V.y0 + 38 * u, 10 * u, op.col, 'left', 800); }
    coinTag(g, V.x1 - 22 * u, V.y0 + h / 2, 17 * u, STATS.coins);
    return h;
  }
  function drawMenu(g) {
    if (UI.panel === 'home' && MP.online() && !QUE.found && !M) { screen = 'party'; return drawParty(g); }
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0, u = uiScale();
    if ((UI.panel === 'store' || UI.panel === 'locker') && (SH.show || SH.reveal)) return drawShop(g, V, W, H, u);   // a skin preview takes the whole screen
    g.fillStyle = 'rgba(12,16,22,.5)'; g.fillRect(V.x0, V.y0, W, H);
    const nh = drawTopBar(g, V, u), VN = Object.assign({}, V, { y0: V.y0 + nh });
    if (UI.lastPanel !== UI.panel) { UI.lastPanel = UI.panel; UI.panelT = performance.now(); }
    const fade = smooth(cl((performance.now() - (UI.panelT || 0)) / 220, 0, 1)); g.globalAlpha = .25 + .75 * fade; g.save(); g.translate(0, (1 - fade) * 10 * u); drawPage(g, VN, W, H - nh, u); g.restore(); g.globalAlpha = 1;
    drawRankScale(g, V);
  }
  function drawPage(g, VN, W, H2, u) {
    if (UI.panel === 'store' || UI.panel === 'locker') return drawShop(g, VN, W, H2, u);
    if (UI.panel === 'settings') return drawSettings(g, VN, W, u);
    if (UI.panel === 'crosshair') return drawXhair(g, VN, W, u);
    if (UI.panel === 'keys') return drawKeys(g, VN, W, u);
    if (UI.panel === 'career') UI.panel = 'home';   // (no career page now)
    if (UI.panel === 'pass') UI.panel = 'home';   // (the season pass is gone)
    drawPlay(g, VN, W, H2, u);
  }
  // a little plan for a mode card: the site diamonds with their letters, joined by lanes
  function modeGlyph(g, cx, cy, s, two, col) {
    g.strokeStyle = 'rgba(239,233,220,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - s * 1.6, cy); g.lineTo(cx + s * .4, cy); if (two) { g.moveTo(cx - s * 1.6, cy); g.quadraticCurveTo(cx - s * .2, cy - s * 1.2, cx + s * 1.1, cy - s * .9); g.moveTo(cx - s * 1.6, cy); g.quadraticCurveTo(cx - s * .2, cy + s * 1.2, cx + s * 1.1, cy + s * .9); } g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(cx - s * 1.6, cy, s * .16, 0, TAU); g.fill();
    const dia = (x, y, L) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - s * .45); g.lineTo(x + s * .45, y); g.lineTo(x, y + s * .45); g.lineTo(x - s * .45, y); g.closePath(); g.fill(); if (L) tx(g, L, x, y + 1, s * .42, INK, 'center', 900); };
    if (two) { dia(cx + s * 1.1, cy - s * .9, 'A'); dia(cx + s * 1.1, cy + s * .9, 'B'); } else dia(cx + s * .7, cy, '');
  }
  /* ---- the Play page (the owner's pick, Dec 1: the earlier layout back) ----
     Two big mode cards (Standard, Swift), the match settings in rows, strict teacher mode; on the right your agent,
     friends, the online queue, the range and PLAY. Your rank sits by the queue row (click it for the ladder). */
  function drawPlay(g, V, W, H, u) {
    const x0 = V.x0 + 60 / pxPer() + 20 * u, touch = isTouch(), O = OPS[CFG.op] || OPS.vex, sites = CFG.sites === 1 ? 1 : 2, top = V.y0 + 46 * u;
    { const sh = g.createLinearGradient(V.x0, 0, V.x0 + W * .7, 0); sh.addColorStop(0, 'rgba(7,9,13,.72)'); sh.addColorStop(1, 'rgba(7,9,13,0)'); g.fillStyle = sh; g.fillRect(V.x0, V.y0, W * .7, V.y1 - V.y0); }
    g.fillStyle = FOE; g.fillRect(x0, V.y0 + 19 * u, 3 * u, 14 * u); tx(g, 'CHOOSE A MODE', x0 + 10 * u, V.y0 + 26 * u, 12 * u, BONE, 'left', 900); drawEventRibbon(g, V, u);
    const modes = [{ k: 2, n: 'STANDARD', sub: 'TWO OR THREE SITES', d: 'Big maps, two or three sites, a twist on each.', col: '#ff9a3c', maps: '6 MAPS · 100-105 S ROUNDS' },
      { k: 1, n: 'SWIFT', sub: 'ONE SITE', d: 'One site, three ways in, a twist on each.', col: YOU, maps: '7 MAPS · 80-90 S ROUNDS' }];
    const rw = 330 * u, cw = Math.min(330 * u, (V.x1 - x0 - rw - 70 * u) / 2 - 8 * u), ch = Math.max(96 * u, Math.min(touch ? 210 * u : 250 * u, H * (touch ? .33 : .4), V.y1 - top - (12 * u + 4 * tapH(34) + 3 * 14 * u + 8 * u + tapH(42, 38) + 14 * u)));   // short enough that the four rows and the strict teacher button below fit
    modes.forEach((md, i) => {
      const x = x0 + i * (cw + 16 * u), on = sites === md.k, hot = zone(x, top, cw, ch, () => { CFG.sites = md.k; CFG.lmode = null; saveAll(); click(); });
      g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x, top, cw, ch, 10); else g.rect(x, top, cw, ch); g.clip();
      const gr = g.createLinearGradient(x, top + ch, x + cw, top); gr.addColorStop(0, md.col + (on ? '55' : '22')); gr.addColorStop(1, 'rgba(14,18,26,.94)'); g.fillStyle = 'rgba(14,18,26,.94)'; g.fillRect(x, top, cw, ch); g.fillStyle = gr; g.fillRect(x, top, cw, ch);
      g.strokeStyle = 'rgba(255,255,255,.04)'; g.lineWidth = 1; g.beginPath(); for (let k = -ch; k < cw; k += 12) { g.moveTo(x + k, top + ch); g.lineTo(x + k + ch, top); } g.stroke();
      modeGlyph(g, x + cw * .6, top + ch * .4, Math.min(38 * u, ch * .15), md.k === 2, md.col); g.restore();
      if (on) { const tt = performance.now() / 1000; g.save(); g.shadowColor = md.col; g.shadowBlur = (14 + 6 * Math.sin(tt * 2)) * u; rr(g, x, top, cw, ch, 10, null, md.col, 2); g.restore();
        g.save(); g.beginPath(); if (g.roundRect) g.roundRect(x, top, cw, ch, 10); else g.rect(x, top, cw, ch); g.clip(); const k = (tt * .35) % 1.8 - .4, shx = x + k * cw, sg = g.createLinearGradient(shx - 60 * u, 0, shx + 60 * u, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.1)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(x, top, cw, ch); g.restore(); }
      rr(g, x, top, cw, ch, 10, null, on ? md.col : hot ? 'rgba(239,233,220,.5)' : 'rgba(239,233,220,.14)', on ? 3 : 1.5);
      tx(g, md.sub, x + 18 * u, top + 24 * u, 11 * u, md.col, 'left', 900); tx(g, md.n, x + 16 * u, top + ch - (touch ? 50 : 92) * u, 34 * u, BONE, 'left', 900);
      // on a phone the words come out too big for the card (and ran over the TEAM SIZE row): the name, the sites and the maps say enough
      if (!touch) para(g, md.d, x + 18 * u, top + ch - 62 * u, cw - 36 * u, 12 * u, '#c9cfd8'); tx(g, md.maps, x + 18 * u, top + ch - 16 * u, 10 * u, DIM, 'left', 800);
      if (on && cw >= 300 * u) tx(g, '✓ SELECTED', x + cw - 16 * u, top + 24 * u, 11 * u, md.col, 'right', 900);
    });
    // team size and the bots
    let y = top + ch + 12 * u + tapH(34) / 2; const lw = cw * 2 + 16 * u;
    tx(g, 'TEAM SIZE', x0, y, 12 * u, DIM, 'left', 900); choice(g, x0 + 110 * u, y - tapH(34) / 2, lw - 110 * u, tapH(34), [[5, '5V5'], [4, '4V4'], [3, '3V3'], [2, '2V2'], [1, '1V1 · DUEL']], teamSize(CFG.size), v => { CFG.size = v; saveAll(); }); y += tapH(34) + 14 * u;
    const ranked = CFG.queue === 'ranked';
    { const S = rankedOf(CFG.size), bx = x0 + lw - tapH(34), by0 = y - tapH(34) / 2, hov = zone(bx, by0, tapH(34), tapH(34), () => { UI.rankScale = teamSize(CFG.size); });
      rr(g, bx, by0, tapH(34), tapH(34), 6, hov ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.05)', 'rgba(239,233,220,.22)', 1); tierBadge(g, bx + tapH(34) / 2, y - 2 * u, tapH(34) * .3, S.rv, placed(S)); }   // your rank: click for the ladder
    tx(g, 'QUEUE', x0, y, 12 * u, DIM, 'left', 900); choice(g, x0 + 110 * u, y - tapH(34) / 2, lw - 110 * u - tapH(34) - 8 * u, tapH(34), [['unrated', 'UNRATED'], ['ranked', 'RANKED  ·  ' + (placed(rankedOf(CFG.size)) ? rankLabel(rankedOf(CFG.size).rv).toUpperCase() : rankedOf(CFG.size).n + '/' + PLACE_N)]], CFG.queue, v => { CFG.queue = v; CFG.lmode = null; saveAll(); }); y += tapH(34) + 14 * u;
    if (ranked) { tx(g, 'ROUNDS', x0, y, 12 * u, DIM, 'left', 900); rr(g, x0 + 110 * u, y - tapH(34) / 2, lw - 110 * u, tapH(34), 6, 'rgba(255,214,102,.08)', 'rgba(255,214,102,.35)', 1); tx(g, 'RANKED IS FIRST TO 5  ·  SIDES SWAP AT THE HALF  ·  OVERTIME AT 4–4  ·  BEAT BOTS ABOVE YOUR RANK TO CLIMB FASTER', x0 + 110 * u + (lw - 110 * u) / 2, y, Math.min(11.5 * u, (lw - 110 * u) / 70), GOLD, 'center', 800); }
    else choice(g, x0 + 110 * u, y - tapH(34) / 2, lw - 110 * u, tapH(34), MATCH_LENS.map(w => [w, `FIRST TO ${w}`]), winOf(CFG.win), v => { CFG.win = v; saveAll(); });
    if (!ranked) tx(g, 'ROUNDS', x0, y, 12 * u, DIM, 'left', 900); y += tapH(34) + 14 * u;
    tx(g, 'BOT LEVEL', x0, y, 12 * u, DIM, 'left', 900); choice(g, x0 + 110 * u, y - tapH(34) / 2, lw - 110 * u, tapH(34), [['auto', 'AUTO'], ...DIFF.map((d, i) => [i, d.n.toUpperCase()])], CFG.diff, v => { CFG.diff = v; }); y += tapH(34) + 14 * u;
    // strict teacher mode, under the settings
    teacherBtn(g, x0, y - 4 * u, lw, tapH(42, 38), u, performance.now() / 1000); y += tapH(42, 38) + 10 * u;
    if (!touch && y + 70 * u < V.y1) { tx(g, 'HOW IT PLAYS', x0, y + 6 * u, 11 * u, DIM, 'left', 900); ['Stand still to shoot straight. Sprays climb: pull down.', 'Knife (3): run faster, crouch to slide  ·  Shift: walk  ·  B: armory  ·  F: use  ·  T: drop gun  ·  H: drop charge  ·  Q E X: abilities  ·  J: ping'].reduce((yy, l) => para(g, l, x0, yy, lw, 11.5 * u, '#aeb6c2') + 4 * u, y + 26 * u); }   // wrapped to the left column, clear of PLAY
    // the right column: your operative, friends, practice
    const rx = V.x1 - rw - 30 * u; let ry = top;
    { const h = 120 * u, hot = zone(rx, ry, rw, h, () => openSelect(null)); rr(g, rx, ry, rw, h, 10, 'rgba(14,18,26,.94)', hot ? O.col : 'rgba(239,233,220,.14)', hot ? 2 : 1.5); g.fillStyle = O.col; g.fillRect(rx + 10, ry, rw - 20, 3 * u);
      portraitTile(g, CFG.op, rx + 10 * u, ry + 10 * u, h - 20 * u, h - 20 * u, { r: 6 }); tx(g, 'YOUR OPERATIVE', rx + h + 4 * u, ry + 24 * u, 10 * u, DIM, 'left', 900); tx(g, O.n, rx + h + 2 * u, ry + 54 * u, 28 * u, BONE, 'left', 900);
      tx(g, `${O.q.n} · ${O.e.n}`, rx + h + 4 * u, ry + 80 * u, 12 * u, O.col, 'left', 800); tx(g, hot ? 'CHANGE →' : 'CHANGE', rx + rw - 14 * u, ry + h - 16 * u, 10 * u, hot ? O.col : DIM, 'right', 900); ry += h + 14 * u; }
    // a short screen (a phone on its side): the queue shares the friends card, so PLAY stays on screen
    const tight = ry + (104 + 14 + 96 + 14 + 12 + 72) * u + tapH(42) > V.y1 - 4 * u;
    { const h = 104 * u, bw = tight ? (rw - 40 * u) / 2 : rw - 32 * u; rr(g, rx, ry, rw, h, 10, 'rgba(14,18,26,.94)', 'rgba(239,233,220,.14)', 1.5); g.fillStyle = YOU; g.fillRect(rx + 10, ry, rw - 20, 3 * u); tx(g, 'PLAY WITH FRIENDS', rx + 16 * u, ry + 24 * u, 12 * u, YOU, 'left', 900); tx(g, tight ? 'up to ten' : 'up to ten, your teams, your rules', rx + 16 * u, ry + 44 * u, 11 * u, '#aeb6c2', 'left', 700);
      btn(g, rx + 16 * u, ry + 56 * u, bw, 36 * u, MP.online() ? (tight ? 'PARTY · ' : 'BACK TO YOUR PARTY · ') + MP.code : 'OPEN A PARTY', () => openParty(), { on: true, fill: YOU, solid: true, col: INK, px: 14 * u });
      if (tight) { tx(g, 'FIND A MATCH', rx + rw - 16 * u, ry + 24 * u, 12 * u, GOLD, 'right', 900); tx(g, 'anyone · unrated', rx + rw - 16 * u, ry + 44 * u, 11 * u, '#aeb6c2', 'right', 700); drawQueueMini(g, rx + 24 * u + bw, ry + 56 * u, bw, 36 * u, u); }
      ry += h + 14 * u; }
    if (!tight) ry += drawQueueCard(g, rx, ry, rw, u) + 14 * u;   // the global queue: 1v1 or 2v2 against anyone
    btn(g, rx, ry, (rw - 10 * u) / 2, tapH(42), 'PRACTICE RANGE', () => play({ mode: 'range' }), { px: 13 * u }); btn(g, rx + (rw + 10 * u) / 2, ry, (rw - 10 * u) / 2, tapH(42), 'ARMORY', () => { play({ mode: 'range' }); openArmory(true); }, { px: 13 * u, sub: 'try every gun' });
    // PLAY
    const lvl = (CFG.diff === 'auto' ? (CFG.queue === 'ranked' ? DIFF[botLevelFor(rankStrength(CFG.size))].n : rankName(STATS.rating)) : DIFF[CFG.diff].n) + ' bots', ph = 72 * u, below = ry + tapH(42) + 12 * u, roomy = V.y1 - ph - 64 * u >= below, pyy = roomy ? V.y1 - ph - 64 * u : below, pw = roomy ? rw : rw - 84 * u;   // clear of the sound button in the corner, and of the buttons above
    { const tt = performance.now() / 1000; g.save(); g.shadowColor = 'rgba(244,63,63,.8)'; g.shadowBlur = (18 + 8 * Math.sin(tt * 2.4)) * u; rr(g, rx, pyy, pw, ph, 10, 'rgba(244,63,63,.35)', null); g.restore(); }
    btn(g, rx, pyy, pw, ph, 'PLAY', () => menuPlay(teamSize(CFG.size)), { on: true, fill: FOE, solid: true, col: INK, px: 36 * u, sub: `${CFG.queue === 'ranked' ? 'RANKED' : sites === 2 ? 'STANDARD' : 'SWIFT'} · ${vsLabel(CFG.size)}` + (roomy ? ` · ${lvl}` : '') }); zones[zones.length - 1].prime = true;
    { const tt = performance.now() / 1000; g.save(); g.beginPath(); if (g.roundRect) g.roundRect(rx, pyy, pw, ph, 10); else g.rect(rx, pyy, pw, ph); g.clip(); const k = (tt * .45) % 1.6 - .3, shx = rx + k * pw, sg = g.createLinearGradient(shx - 50 * u, 0, shx + 50 * u, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(rx, pyy, pw, ph); g.restore(); }
    if (!touch && roomy) tx(g, KNAV.on ? 'Arrow keys move · Enter selects · Esc goes back' : 'Enter plays · the arrow keys work here too', rx + pw / 2, pyy - 12 * u, 10 * u, DIM, 'center', 700);
  }
    // strict teacher mode: a bright button under START, framed by fruit with googly eyes, a box you tick to turn it on
  function teacherBtn(g, sx, by2, sw, bh, u, t) {
    { const on = famOn(), hot = zone(sx, by2, sw, bh, () => { if (FAM.on) { toast('ON FOR EVERYONE RIGHT NOW'); return; } CFG.family = !CFG.family; saveAll(); toast(CFG.family ? 'STRICT TEACHER MODE ON' : 'STRICT TEACHER MODE OFF'); });
      const gr2 = g.createLinearGradient(sx, 0, sx + sw, 0); gr2.addColorStop(0, '#2f7a2e'); gr2.addColorStop(.5, on ? '#4fae3a' : '#3a8a32'); gr2.addColorStop(1, '#2f7a2e');
      rr(g, sx, by2, sw, bh, 12 * u, gr2, hot ? '#ffe36a' : '#ffd84a', hot ? 3 : 2);
      const face = (fx, fy, r, col, kind, wob) => { g.save(); g.translate(fx, fy); g.rotate(Math.sin(t * 2 + wob) * .12); g.fillStyle = col; g.beginPath();
          if (kind === 'banana') { g.ellipse(0, 0, r * 1.25, r * .6, -.35, 0, TAU); } else if (kind === 'carrot') { g.moveTo(-r * .7, -r * .8); g.lineTo(r * .7, -r * .8); g.lineTo(0, r * 1.1); g.closePath(); } else g.arc(0, 0, r, 0, TAU);
          g.fill(); if (kind === 'carrot' || kind === 'apple') { g.fillStyle = '#3fae2e'; g.beginPath(); g.ellipse(r * .2, -r * 1.05, r * .35, r * .15, -.5, 0, TAU); g.fill(); }
          for (const ex of [-r * .32, r * .32]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, -r * .15, r * .3, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(ex + Math.sin(t * 3 + wob) * r * .1, -r * .1, r * .14, 0, TAU); g.fill(); }
          g.strokeStyle = '#111'; g.lineWidth = Math.max(1, r * .1); g.beginPath(); g.arc(0, r * .2, r * .32, .2, Math.PI - .2); g.stroke(); g.restore(); };
      const fr = bh * .32, cy3 = by2 + bh / 2; face(sx + fr * 1.4, cy3, fr, '#f6d83c', 'banana', 0); face(sx + fr * 3.7, cy3, fr, '#e8352a', 'apple', 1.3); face(sx + sw - fr * 1.4, cy3, fr, '#f07a1e', 'carrot', 2.1); face(sx + sw - fr * 3.7, cy3, fr, '#8a3fae', 'grape', 3.4);
      const bx = sx + fr * 5.4, bs = bh * .46; rr(g, bx, cy3 - bs / 2, bs, bs, 5 * u, on ? '#ffd84a' : 'rgba(255,255,255,.9)', '#1d1830', 2);
      if (on) { g.strokeStyle = '#1d1830'; g.lineWidth = 3.5 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + bs * .22, cy3); g.lineTo(bx + bs * .43, cy3 + bs * .22); g.lineTo(bx + bs * .8, cy3 - bs * .25); g.stroke(); g.lineCap = 'butt'; }
      const tx0 = bx + bs + 10 * u, tw2 = sx + sw - fr * 5.4 - tx0; tx(g, 'ENABLE STRICT TEACHER MODE', tx0 + tw2 / 2, cy3 + 1, Math.min(17 * u, tw2 / 15), '#fff8d8', 'center', 900); }
  }
  function drawSettings(g, V, W, u) {
    const w = Math.min(W - 80, 760 * u), x = 640 - w / 2; let y = V.y0 + 24 * u;
    tx(g, 'SETTINGS', x, y + 24 * u, 36 * u, BONE, 'left'); btn(g, x + w - 150 * u, y, 150 * u, tapH(46), 'BACK', () => { UI.panel = 'home'; }, { px: 17 * u }); y += tapH(46) + 22 * u;
    y = setRows(g, x, y, w, controlRows(true), V.y1 - tapH(46) - 24 * u);
    btn(g, x, y, Math.min(w, 260 * u), tapH(46), 'CROSSHAIR', () => { UI.panel = 'crosshair'; }, { px: 16 * u, sub: 'shape, colour, presets, codes' });
    if (!isTouch()) btn(g, x + Math.min(w, 260 * u) + 12 * u, y, Math.min(w, 260 * u), tapH(46), 'KEYBINDS', () => { UI.panel = 'keys'; }, { px: 16 * u, sub: 'every key, yours to change' });
  }
  function drawOpts(g) {
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0, u = uiScale();
    g.fillStyle = 'rgba(12,16,22,.86)'; g.fillRect(V.x0, V.y0, W, H); zone(V.x0, V.y0, W, H, () => {});
    if (UI.opts === 'xh') return drawXhair(g, V, W, u);
    if (UI.opts === 'keys') return drawKeys(g, V, W, u);
    const w = Math.min(W - 80, 760 * u), x = 640 - w / 2, row = tapH(44, 38) + 8 * u; let y = V.y0 + 24 * u;
    tx(g, 'SETTINGS', x, y + 24 * u, 36 * u, BONE, 'left'); btn(g, x + w - 150 * u, y, 150 * u, tapH(46), UI.pause ? 'BACK' : 'CLOSE', () => openOpts(false), { on: true, fill: YOU, px: 17 * u, sub: isTouch() ? '' : 'or press Esc' }); y += tapH(46) + 22 * u;
    y = setRows(g, x, y, w, controlRows(false), V.y1 - tapH(46) - 24 * u);
    btn(g, x, y, Math.min(w, 260 * u), tapH(46), 'CROSSHAIR', () => { UI.opts = 'xh'; }, { px: 16 * u });
    if (!isTouch()) btn(g, x + Math.min(w, 260 * u) + 12 * u, y, Math.min(w, 260 * u), tapH(46), 'KEYBINDS', () => { UI.opts = 'keys'; }, { px: 16 * u });
  }
  // the pause menu (Escape, or the pause button on a phone): offline the match waits under it, online it keeps going
  function openPause(on) {
    if (!!UI.pause === !!on) return; UI.pause = !!on; UI.pauseT = performance.now(); UI.opts = false; UI.bindWait = null;
    if (on) { keys = {}; mouse.l = mouse.tap = false; releaseMouse(); } else if (!UI.armory && playing()) grabMouse();
  }
  // leave the match for the lobby (online that means leaving the room: the others see you go, as if you had dropped)
  function leaveMatch() { const net = M && M.online && !M.fromQueue && MP.online(); UI.pause = false; UI.opts = false; if (net) MP.leave(); toMenu(); }
  // leave the match, come out of full screen and go back to the Duelpoint title
  function closeGame() {
    leaveMatch(); kbLock(false);
    try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) {}
    try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
    try { const b = document.getElementById('bMenu'); if (b) b.click(); } catch (e) {}
  }
  function drawPause(g) {
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0, u = uiScale(), k = Math.min(1, (performance.now() - (UI.pauseT || 0)) / 160), e = 1 - (1 - k) * (1 - k);
    g.save(); g.globalAlpha = e; g.fillStyle = 'rgba(12,16,22,.82)'; g.fillRect(V.x0, V.y0, W, H); zone(V.x0, V.y0, W, H, () => {});
    const w = Math.min(W - 60, 380 * u), x = 640 - w / 2, h = tapH(54), gap = 12 * u, y0 = 360 - (h * 4 + gap * 3) / 2 + (1 - e) * 24 * u;
    tx(g, 'PAUSED', 640, y0 - 52 * u, 40 * u, BONE, 'center', 900);
    if (M && M.online) tx(g, 'THE MATCH KEEPS GOING', 640, y0 - 22 * u, 12 * u, GOLD, 'center', 800);
    const rows = [['RESUME', () => openPause(false), { on: true, fill: YOU }], ['SETTINGS', () => { UI.opts = 'main'; }, {}],
      ['LEAVE MATCH', leaveMatch, { col: FOE, edge: FOE }], ['CLOSE GAME', closeGame, {}]];
    rows.forEach(([l, fn, o], i) => btn(g, x, y0 + i * (h + gap), w, h, l, fn, Object.assign({ px: 19 * u }, o)));
    g.restore();
  }
  // keybinds: a button for each action showing its key; click it, then press the key you want (Escape keeps the old one).
  // A key already in use swaps over, so no key ever does two things.
  function drawKeys(g, V, W, u) {
    const w = Math.min(W - 80, 900 * u), x = 640 - w / 2, h = tapH(40, 34); let y = V.y0 + 20 * u;
    tx(g, 'KEYBINDS', x, y + 24 * u, 36 * u, BONE, 'left');
    btn(g, x + w - 150 * u, y, 150 * u, tapH(46), 'BACK', () => { UI.bindWait = null; if (UI.opts) UI.opts = 'main'; else UI.panel = 'settings'; }, { px: 17 * u });
    btn(g, x + w - 320 * u, y, 160 * u, tapH(46), 'RESET ALL', () => { UI.bindWait = null; CFG.binds = {}; keys = {}; saveAll(); toast('KEYS BACK TO THE USUAL'); }, { px: 15 * u, off: !CFG.binds || !Object.keys(CFG.binds).length });
    y += tapH(46) + 10 * u;
    tx(g, UI.bindWait ? 'PRESS THE KEY YOU WANT  \u00b7  ESC TO KEEP THE OLD ONE' : 'Click an action, then press its new key. Mouse buttons and the arrow keys stay as they are.', x, y + 8 * u, 12 * u, UI.bindWait ? GOLD : DIM, 'left', 800); y += 26 * u;
    const cols = W > 900 * u ? 3 : 2, gap = 22 * u, cw = (w - gap * (cols - 1)) / cols, per = Math.ceil(BINDS.length / cols), row = Math.min(h + 6 * u, (V.y1 - 16 * u - y) / per);
    BINDS.forEach(([id, label], i) => {
      const cx = x + Math.floor(i / per) * (cw + gap), cy = y + (i % per) * row, bw = cw * .44, wait = UI.bindWait === id, moved = CFG.binds && CFG.binds[id];
      tx(g, label, cx, cy + Math.min(h, row - 4 * u) / 2, Math.min(15 * u, row * .4), moved ? YOU : BONE, 'left', 700);
      btn(g, cx + cw - bw, cy, bw, Math.min(h, row - 4 * u), wait ? '\u2026' : keyLabel(id), () => { UI.bindWait = wait ? null : id; }, { on: wait, fill: GOLD, px: Math.min(15 * u, row * .38) });
    });
  }
  // the crosshair designer: four sections on the left (shape, colour, dot and outline, outer lines), the live preview,
  // the presets and the share code on the right. Opens from its own tab on the menu, and from Settings in a match (O).
  const XH_TABS = [['shape', 'SHAPE'], ['colour', 'COLOUR'], ['dot', 'DOT & OUTLINE'], ['outer', 'OUTER LINES']];
  const hueHex = h => { const l = .58, a = Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };   // a bright, full colour at hue h
  const hexHue = c => { const r = parseInt(c.slice(1, 3), 16) / 255, gg = parseInt(c.slice(3, 5), 16) / 255, b = parseInt(c.slice(5, 7), 16) / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), d = mx - mn; if (!d) return 0; const h = mx === r ? ((gg - b) / d) % 6 : mx === gg ? (b - r) / d + 2 : (r - gg) / d + 4; return (h * 60 + 360) % 360; };
  function drawXhair(g, V, W, u) {
    const w = Math.min(W - 80, 1060 * u), x = 640 - w / 2, c = CFG.xh, lw = w * .54, px = x + lw + 30 * u, pw = w - lw - 30 * u, rh = tapH(44, 38), row = rh + 8 * u, tab = UI.xhTab || 'shape', set = (k, v) => { c[k] = v; saveAll(); }, num = v => String(Math.round(v));
    let y = V.y0 + 20 * u;
    tx(g, 'CROSSHAIR', x, y + 24 * u, 36 * u, BONE, 'left'); btn(g, x + w - 150 * u, y, 150 * u, tapH(46), 'BACK', () => { if (UI.opts) UI.opts = 'main'; else UI.panel = 'home'; }, { px: 17 * u }); y += tapH(46) + 14 * u;
    // the left: a section at a time
    const sb = tapH(38, 34), tw = (lw - 3 * 6 * u) / 4; XH_TABS.forEach(([k, n], i) => btn(g, x + i * (tw + 6 * u), y, tw, sb, n, () => { UI.xhTab = k; }, { on: tab === k, fill: YOU, px: Math.min(13 * u, tw / 9) }));
    let ly = y + sb + 18 * u; const lines = c.shape === 'cross' || c.shape === 'tee' || c.shape === 'x';
    if (tab === 'shape') {
      tx(g, 'Shape', x, ly + rh / 2, 17 * u, BONE, 'left'); choice(g, x + lw * .2, ly, lw * .8, rh, [['cross', 'CROSS'], ['tee', 'TEE'], ['x', 'X'], ['circle', 'RING'], ['square', 'BOX'], ['chevron', 'CHEVRON'], ['dot', 'DOT']], c.shape, v => { c.shape = v; }); ly += row;
      if (lines || c.shape === 'chevron') { slider(g, x, ly, lw, c.shape === 'chevron' ? 'Width' : 'Length', c.len, 1, 22, v => set('len', Math.round(v)), num); ly += row; }
      if (c.shape !== 'dot') { slider(g, x, ly, lw, c.shape === 'circle' || c.shape === 'square' ? 'Size' : 'Gap', c.gap, 0, 16, v => set('gap', Math.round(v)), num); ly += row; }
      slider(g, x, ly, lw, 'Thickness', c.thick, 1, 8, v => set('thick', Math.round(v)), num); ly += row;
      if (c.shape !== 'dot') { toggle(g, x, ly, lw, 'Opens with error', c.dyn, v => { c.dyn = v; }, isTouch() ? '' : 'shows how accurate you are'); ly += row; }
    } else if (tab === 'colour') {
      tx(g, 'Colour', x, ly + rh / 2, 17 * u, BONE, 'left');
      XH_COLS.forEach((col, i) => { const sw = (lw * .8 - 11 * 5 * u) / 12, bx = x + lw * .2 + i * (sw + 5 * u); zone(bx, ly, sw, rh, () => { set('col', col); click(); }); rr(g, bx, ly + 2, sw, rh - 4, 6, col, c.col === col ? BONE : 'rgba(0,0,0,.4)', c.col === col ? 4 : 2); }); ly += row;
      { // any colour: drag along the rainbow
        tx(g, 'Any colour', x, ly + rh / 2, 17 * u, BONE, 'left'); const sx = x + lw * .42, sw = lw * .44, hy = ly + rh / 2 - 6 * u, h0 = hexHue(c.col);
        zone(sx - 14 * u, ly, sw + 28 * u, rh, px2 => { set('col', hueHex(cl((px2 - sx) / sw, 0, 1) * 359)); }, true);
        const gr = g.createLinearGradient(sx, 0, sx + sw, 0); for (let i = 0; i <= 12; i++) gr.addColorStop(i / 12, hueHex(i * 30 % 360)); rr(g, sx, hy, sw, 12 * u, 6 * u, gr);
        if (!XH_COLS.includes(c.col)) { g.fillStyle = BONE; g.beginPath(); g.arc(sx + sw * h0 / 359, hy + 6 * u, 11 * u, 0, TAU); g.fill(); g.fillStyle = c.col; g.beginPath(); g.arc(sx + sw * h0 / 359, hy + 6 * u, 7 * u, 0, TAU); g.fill(); }
        rr(g, x + lw - 34 * u, ly + rh / 2 - 13 * u, 34 * u, 26 * u, 6, c.col, BONE, 2); ly += row; }
      slider(g, x, ly, lw, 'Opacity', c.alpha == null ? 1 : c.alpha, .2, 1, v => set('alpha', Math.round(v * 20) / 20), v => Math.round(v * 100) + '%'); ly += row;
    } else if (tab === 'dot') {
      if (c.shape !== 'dot') { toggle(g, x, ly, lw, 'Centre dot', c.dot, v => { c.dot = v; }); ly += row; }
      if (c.dot || c.shape === 'dot') { slider(g, x, ly, lw, 'Dot size', c.dotSize || 0, 0, 8, v => set('dotSize', Math.round(v)), v => Math.round(v) ? num(v) : 'AUTO'); ly += row; }
      toggle(g, x, ly, lw, 'Dark outline', c.outline, v => { c.outline = v; }, isTouch() ? '' : 'stands out on bright walls'); ly += row;
      if (c.outline) { slider(g, x, ly, lw, 'Outline', c.oth || 1.5, .5, 3, v => set('oth', Math.round(v * 2) / 2), v => v.toFixed(1)); ly += row; }
    } else {
      if (!lines) { para(g, 'Outer lines need CROSS, TEE or X.', x, ly + 8 * u, lw, 13 * u, '#aeb6c2'); ly += row; }
      else {
        toggle(g, x, ly, lw, 'Outer lines', c.out, v => { c.out = v; }, isTouch() ? '' : 'a second set, further out'); ly += row;
        if (c.out) { slider(g, x, ly, lw, 'Outer length', c.olen || 4, 1, 16, v => set('olen', Math.round(v)), num); ly += row; slider(g, x, ly, lw, 'Outer gap', c.ogap || 0, 0, 20, v => set('ogap', Math.round(v)), num); ly += row; }
      }
    }
    // the right: the preview against light, dark and bright, opening the way it will when you move and shoot
    const pb = tapH(38, 34), ph = Math.max(120 * u, Math.min(250 * u, V.y1 - y - pb * 4 - 96 * u)), err = c.dyn ? (Math.sin(K.t * 2.2) * .5 + .5) * 14 : 0;
    ['#cfd8dc', '#3a4250', '#e8b06a'].forEach((bg, i) => { g.fillStyle = bg; g.fillRect(px + i * pw / 3, y, pw / 3 + 1, ph); });
    g.fillStyle = 'rgba(12,16,22,.5)'; g.fillRect(px, y + ph * .62, pw, ph * .38); [0, 1, 2].forEach(i => drawCrosshair(g, px + pw * (i + .5) / 3, y + ph * .4, i === 1 ? err : 0, Math.max(1, u * .85)));
    tx(g, 'still', px + pw / 6, y + ph - 14 * u, 12 * u, BONE); tx(g, c.dyn ? 'moving' : 'fixed', px + pw / 2, y + ph - 14 * u, 12 * u, BONE); tx(g, 'still', px + pw * 5 / 6, y + ph - 14 * u, 12 * u, BONE);
    let ry = y + ph + 22 * u; tx(g, 'PRESETS', px, ry, 12 * u, DIM, 'left'); ry += 12 * u;
    XH_PRESETS.forEach((p, i) => { const per = 5, bw = (pw - (per - 1) * 6) / per, bx = px + (i % per) * (bw + 6), by = ry + Math.floor(i / per) * (pb + 6); const { n, ...rest } = p, on = xhCode(rest) === xhCode(c);
      btn(g, bx, by, bw, pb, n.toUpperCase(), () => { CFG.xh = Object.assign({}, rest); saveAll(); }, { on, fill: YOU, px: Math.min(12 * u, bw / 6.5) }); });
    ry += Math.ceil(XH_PRESETS.length / 5) * (pb + 6) + 20 * u;
    // share it: the whole crosshair as one short code
    const code = xhCode(c); tx(g, 'SHARE CODE', px, ry, 12 * u, DIM, 'left'); ry += 12 * u;
    rr(g, px, ry, pw, pb, 6, 'rgba(255,255,255,.06)', 'rgba(239,233,220,.2)', 1); tx(g, code, px + pw / 2, ry + pb / 2, Math.min(14 * u, pw / code.length * 1.5), GOLD, 'center', 800); ry += pb + 6;
    const copied = UI.xhCopied && performance.now() - UI.xhCopied < 1500, hb = (pw - 6) / 2;
    btn(g, px, ry, hb, pb, copied ? 'COPIED' : 'COPY CODE', () => { try { navigator.clipboard.writeText(code); } catch (e) {} UI.xhCopied = performance.now(); }, { px: 12 * u });
    btn(g, px + hb + 6, ry, hb, pb, 'USE A CODE', () => { const str = window.prompt('Paste a crosshair code (it starts DPX1-)', ''); if (str == null) return; const n2 = xhFromCode(str); UI.xhMsg = n2 ? 'Crosshair loaded' : 'That isn\'t a crosshair code'; UI.xhMsgT = performance.now(); if (n2) { CFG.xh = n2; saveAll(); } }, { px: 12 * u });
    if (UI.xhMsg && performance.now() - UI.xhMsgT < 2500) tx(g, UI.xhMsg, px + pw / 2, ry + pb + 16 * u, 12 * u, UI.xhMsg[0] === 'C' ? YOU : GOLD, 'center', 800);
  }

  // The armory, laid out the way players of the genre expect: every weapon on one screen, a column per class,
  // shields on the right with the numbers for whatever you are pointing at. Press a gun you own to take it into every round;
  // each round's money buys them; press something you bought this round to sell it back. The smoke grenade sits under the heavy gun.
  const ARMORY_COLS = [[['SIDEARMS', 'Sidearm']], [['SMGS', 'SMG'], ['SHOTGUNS', 'Shotgun']], [['RIFLES', 'Rifle']], [['SNIPERS', 'Sniper'], ['HEAVY', 'Heavy'], ['UTILITY', 'Utility']], [['SHIELDS', 'Shield']]];
  const shopItem = k => GUNS[k] || (k === NADE.k ? NADE : null);
  // the Utility rows: a charge of each of your operative's bought abilities (C and Q) side by side, and the smoke
  const abItems = () => { const op = OPS[me().op]; return ['c', 'q'].map(s2 => ({ k: 'ab' + s2, s2, n: op[s2].n, short: op[s2].n, cost: op[s2].cost, col: op.col, ab: op })); };   // the two bought abilities, C and Q
  const itemsOf = cat => cat === 'Shield' ? ARMOR.map(a => ({ k: a.k, n: a.n, cost: a.cost, col: '#7fc8ff', armor: a })) : cat === 'Utility' ? [NADE, ...abItems()] : Object.values(GUNS).filter(q => q.cat === cat);
  /* THE ARMORY: everything for sale in five columns by class, as it always was. With teammates, a strip of them runs across
     the top (what each has, can spend and has just bought); the box under the shields shows the gun you point at in numbers. */
  function drawArmory(g) {
    const V = K.view, W = V.x1 - V.x0, u = uiScale(), P = me(), x = V.x0 + 20 * u, w = W - 40 * u, y0 = V.y0 + 56 * Math.min(u, 1.15), h = V.y1 - y0 - 10 * u, gap = 7 * Math.min(u, 1.2), range = M.mode === 'range';
    rr(g, x, y0, w, h, 12, 'rgba(12,16,22,.95)', 'rgba(239,233,220,.25)');
    const pad = isTouch() ? 46 / pxPer() : 0; tx(g, 'ARMORY', x + 18 * u + pad, y0 + 24 * u, 24 * u, BONE, 'left'); tx(g, `◈ ${P.credits}`, x + w - 18 * u - pad, y0 + 24 * u, 23 * u, GOLD, 'right');
    { tx(g, range ? 'Everything is free on the range' : `${pistolRound(M.round) ? 'Pistol round · ' : otRound(M.round) ? 'Overtime · ' : ''}Round starts in ${Math.max(0, Math.ceil(M.t))}${lossNext(P)}`, x + w / 2, y0 + 24 * u, 14 * u, DIM); }
    const team = range ? [] : M.fs.filter(q => q.team === P.team && !q.gone).sort((a, b) => (b === P) - (a === P)), att = !range && sideOf(P) === 'att', sth = team.length > 1 ? (isTouch() ? tapH(34, 36) : 50 * u) : 0;
    const by = y0 + 46 * u + (sth ? sth + gap : 0), bh = y0 + h - by - 12 * u, hh = fitPx(g, 12 * u) * 1.7, cw = (w - 28 * u - 4 * gap) / 5, ch = (bh - hh * 3 - 6 * gap) / 5; let focus = null;   // (the fourth column holds five rows under three headings: snipers, heavy, utility)
    /* YOUR TEAM, one tile each above the columns: operative, name, whether they are ready (✓) or still buying, their credits,
       the gun they will carry (in gold with a + if they bought it this round) with its picture, and their shield, bought
       charges and smokes. Attacking, the diamond on a tile hands that teammate the charge. */
    if (sth) team.forEach((q, i) => {
      const tx1 = x + 14 * u + i * (cw + gap), ty1 = y0 + 46 * u, I0 = q.inv0 || {}, g1 = q.guns[1], g2 = q.guns[2], main = g1 || g2, G1 = GUNS[main], fresh = g1 ? g1 !== I0.g1 : g2 !== I0.g2 && g2 !== 'pip', mine = q === P, O2 = OPS[q.op] || OPS.vex;
      rr(g, tx1, ty1, cw, sth, 8, mine ? 'rgba(53,224,200,.08)' : 'rgba(255,255,255,.04)', mine ? 'rgba(53,224,200,.5)' : 'rgba(239,233,220,.16)', 1);
      const ps = sth - 8 * u; portraitTile(g, q.op, tx1 + 4 * u, ty1 + 4 * u, ps, ps, { r: 4, dead: !q.alive });
      const bw2 = att ? Math.min(sth - 12 * u, 34 * u) : 0, rx2 = tx1 + cw - 7 * u - (bw2 ? bw2 + 6 * u : 0), lx = tx1 + ps + 11 * u, y1 = ty1 + sth * .3, y2 = ty1 + sth * .7, np = Math.min(13 * u, sth * .27);
      // the first line: name, ready or not, credits
      g.font = `800 ${fitPx(g, np)}px ${FONT}`; const crw = g.measureText('◈ ' + q.credits).width, tight = rx2 - crw - lx - 30 * u < 60 * u, [nm, npx] = fitName(g, mine ? 'YOU' : q.name.toUpperCase(), tight ? rx2 - lx - 22 * u : rx2 - crw - lx - 30 * u, np);   // (a narrow tile: the credits go down a line, so the name can be read)
      tx(g, nm, lx, y1, npx, mine ? YOU : BONE, 'left', 800); g.font = `800 ${fitPx(g, npx)}px ${FONT}`; const nw = g.measureText(nm).width, rdy = q.ready || !!(q.bot || q.isBot);
      tx(g, rdy ? '✓' : '…', lx + nw + 6 * u, y1, np * .95, rdy ? YOU : DIM, 'left', 900);
      if (!tight) tx(g, '◈ ' + q.credits, rx2, y1, np, GOLD, 'right', 800);
      // the second line: their gun, then shield, charges and smokes as far as there is room; the gun's picture at the right
      const iw = Math.min(att ? 58 * u : 70 * u, cw * .3), ih = iw * 150 / 480, ic = G1 ? gunIcon(main) : null; if (ic) g.drawImage(ic, rx2 - iw, y2 - ih / 2 + 1 * u, iw, ih);
      let cx2 = lx; const cp = Math.min(10.5 * u, sth * .22), lim = rx2 - iw - 4 * u, chip = (s2, col, px2 = cp) => { g.font = `800 ${fitPx(g, px2)}px ${FONT}`; const wd = g.measureText(s2).width; if (cx2 + wd > lim) return; tx(g, s2, cx2, y2, px2, col, 'left', 800); cx2 += wd + 7 * u; };
      if (tight) chip('◈' + q.credits, GOLD);
      if (G1 && lim - cx2 > 34 * u) { const [gn, gpx] = fitName(g, (fresh ? '+' : '') + G1.n.toUpperCase(), lim - cx2, cp * 1.08); tx(g, gn, cx2, y2, gpx, fresh ? GOLD : G1.col, 'left', 800); g.font = `800 ${fitPx(g, gpx)}px ${FONT}`; cx2 += g.measureText(gn).width + 7 * u; }
      chip('⬢' + Math.ceil(q.sh || 0), q.sh > (I0.sh | 0) ? GOLD : q.sh > 0 ? '#7fc8ff' : '#5a6272'); if ((q.ab.c | 0) > 0) chip('C' + (q.ab.c | 0), (q.ab.c | 0) > (I0.c | 0) ? GOLD : O2.col); if ((q.ab.q | 0) > 0) chip('Q' + (q.ab.q | 0), (q.ab.q | 0) > (I0.q | 0) ? GOLD : O2.col); if ((q.smokes | 0) > 0) chip('S' + q.smokes, (q.smokes | 0) > (I0.sm | 0) ? GOLD : NADE.col);
      if (att) { const has = carries(q), bx2 = tx1 + cw - bw2 - 6 * u, by2 = ty1 + (sth - bw2) / 2, can = !has && q.alive && (carries(P) || !carrier() || carrier().bot || carrier().isBot), h2 = zone(bx2, by2, bw2, bw2, () => { if (giveCharge(P, q)) click(); });   // the charge: press to hand it over
        rr(g, bx2, by2, bw2, bw2, 6, has ? 'rgba(255,214,102,.3)' : h2 && can ? 'rgba(255,214,102,.12)' : 'rgba(255,255,255,.035)', has ? GOLD : can ? 'rgba(255,214,102,.45)' : 'rgba(255,255,255,.08)', has ? 2 : 1); tx(g, '◆', bx2 + bw2 / 2, by2 + bw2 / 2, bw2 * .5, has ? GOLD : can ? 'rgba(255,214,102,.6)' : '#3c434e', 'center', 900); }
    });
    const card = (it, cx, cy, cw2 = cw) => {
      const cw = cw2, A = it.armor, AB = it.ab ? it : null, N = it === NADE ? it : null, G = A || N || AB ? null : it, sp = P.spent, lock = false;
      const on = A ? P.sh >= A.sh : AB ? (P.ab[AB.s2] | 0) >= AB.ab[AB.s2].max : N ? (P.smokes || 0) >= NADE.per : P.guns[G.slot] === it.k, mineNow = A ? sp.sh && sp.sh.k === it.k : AB ? sp[AB.k] > 0 : N ? sp.smoke > 0 : sp[G.slot] && sp[G.slot].k === it.k;
      const refund = A ? (sp.sh ? ARMOR.find(a => a.k === sp.sh.k).cost : 0) : N || AB ? 0 : (sp[G.slot] ? GUNS[sp[G.slot].k].cost : 0), can = !on && P.credits + refund >= it.cost;
      const hot = zone(cx, cy, cw, ch, () => { UI.pick = it.k; buy(P, it.k); }); if (hot || (!focus && UI.pick === it.k)) focus = it;
      const canSell = (AB || N) && mineNow; if (canSell) zones[zones.length - 1].alt = () => { UI.pick = it.k; sellBack(P, it.k); };   // (right click sells one back)
      rr(g, cx, cy, cw, ch, 8, on ? 'rgba(53,224,200,.14)' : hot && can ? 'rgba(255,138,61,.18)' : 'rgba(255,255,255,.045)', on ? YOU : hot || UI.pick === it.k ? 'rgba(239,233,220,.6)' : can ? 'rgba(239,233,220,.2)' : 'rgba(255,255,255,.06)');
      const tp = Math.min(15 * u, ch * .2, cw * .075), ty = cy + tp * .95;
      g.font = `700 ${fitPx(g, tp)}px ${FONT}`; const nm = it.short && g.measureText((it.n + '  ◈ 200').toUpperCase()).width > cw - 18 * u ? it.short : it.n;
      const have = (N && P.smokes) || (AB && P.ab[AB.s2]);
      // its name, and its price on the same line, or (a tile too narrow for both) along its foot
      const price = on ? (mineNow ? 'SELL' : AB ? 'FULL' : G && resale(it.k) ? `SELL ◈ ${resale(it.k)}` : 'OWNED') : have ? `${N ? P.smokes : P.ab[AB.s2]} · ◈ ${it.cost}` : it.cost ? `◈ ${it.cost}` : 'FREE', pcol = on ? YOU : can ? GOLD : '#5a6272';
      g.font = `700 ${fitPx(g, tp)}px ${FONT}`; const nmW = g.measureText(nm.toUpperCase()).width; g.font = `700 ${fitPx(g, tp * .85)}px ${FONT}`; const prW = g.measureText(price).width, foot = nmW + prW + 12 * u > cw - 17 * u;
      tx(g, nm.toUpperCase(), cx + 9 * u, ty, tp, can || on || have ? it.col : '#5a6272', 'left');
      if (foot) tx(g, price, cx + cw / 2, cy + ch - tp * .7, tp * .85, pcol, 'center'); else tx(g, price, cx + cw - 8 * u, ty, tp * .85, pcol, 'right');
      if (canSell && !on) { const sw = Math.min(52 * u, cw * .34), sh = Math.min(20 * u, ch * .2), sx = cx + cw - sw - 5 * u, sy = cy + ch - sh - 5 * u, sh2 = zone(sx, sy, sw, sh, () => { UI.pick = it.k; sellBack(P, it.k); });   // a bought one you can hand back, whether or not you filled up
        rr(g, sx, sy, sw, sh, 4, sh2 ? 'rgba(53,224,200,.3)' : 'rgba(12,16,22,.85)', YOU, 1.2); tx(g, 'SELL', sx + sw / 2, sy + sh / 2 + 1, sh * .55, YOU, 'center', 900); }
      g.save(); g.globalAlpha = can || on || have ? 1 : .35; g.beginPath(); g.rect(cx + 2, cy + 2, cw - 4, ch - 4); g.clip(); const iy = cy + tp * 1.7, ih = ch - tp * 1.7 - 3;
      if (G) { const ic = gunIcon(it.k); if (ic) { const dh = Math.min(ih * (G.cat === 'Sidearm' ? 1.12 : 1.05), (cw - 12 * u) * 150 / 480 * (G.cat === 'Sidearm' ? 1.5 : G.cat === 'SMG' || G.cat === 'Shotgun' ? 1.2 : 1)), dw = dh * 480 / 150; g.drawImage(ic, cx + (cw - dw) / 2, iy + (ih - dh) / 2, dw, dh); } }
      else if (AB) { const mx = cx + cw / 2, my = iy + ih / 2, r = Math.max(1, Math.min(ih * .36, cw * .22)), mx2 = AB.ab[AB.s2].max; g.strokeStyle = it.col; g.lineWidth = 3 * u; g.beginPath(); g.arc(mx, my - 4 * u, r, 0, TAU); g.stroke(); abIcon(g, ABICON[me().op + AB.s2] || 'orb', mx, my - 4 * u, r * .62, BONE, it.col);
        rr(g, mx + r * .55, my - 4 * u + r * .35, r * .62, r * .62, 3, it.col); tx(g, AB.s2.toUpperCase(), mx + r * .86, my - 4 * u + r * .66, r * .44, INK, 'center', 900);
        for (let c = 0; c < mx2; c++) { g.fillStyle = c < (P.ab[AB.s2] | 0) ? it.col : 'rgba(255,255,255,.18)'; g.fillRect(mx - mx2 * 7 * u + c * 14 * u + 2 * u, my + r + 2 * u, 10 * u, 6 * u); } }
      else if (N) { const ih2 = ih - tp * 1.1, mx = cx + cw / 2, my = iy + ih2 / 2 + 4 * u, s2 = ih2 / 62; for (let i = 0; i < NADE.per; i++) { const ox = mx + (i - (NADE.per - 1) / 2) * 30 * s2; rr(g, ox - 10 * s2, my - 18 * s2, 20 * s2, 40 * s2, 5 * s2, '#59606b', '#9aa3ad', 1.5); g.fillStyle = NADE.col; g.fillRect(ox - 10 * s2, my - 10 * s2, 20 * s2, 5 * s2); rr(g, ox - 6 * s2, my - 25 * s2, 12 * s2, 8 * s2, 2 * s2, '#3d434b'); g.fillStyle = '#9aa3ad'; g.fillRect(ox + 6 * s2, my - 24 * s2, 3 * s2, 18 * s2); } if (!foot) tx(g, 'CARRY ' + NADE.per, mx, cy + ch - tp * .7, tp * .62, DIM); }
      else { const mx = cx + cw / 2, my = iy + ih / 2, s2 = ih / 80 * (A.sh === 50 ? 1.05 : .85); g.fillStyle = it.col + '33'; g.strokeStyle = it.col; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(mx, my - 32 * s2); g.lineTo(mx + 26 * s2, my - 22 * s2); g.lineTo(mx + 22 * s2, my + 12 * s2); g.lineTo(mx, my + 32 * s2); g.lineTo(mx - 22 * s2, my + 12 * s2); g.lineTo(mx - 26 * s2, my - 22 * s2); g.closePath(); g.fill(); g.stroke(); tx(g, '+' + A.sh, mx, my, 20 * s2, BONE); }
      g.restore();
    };
    let endY = by;
    ARMORY_COLS.forEach((col, ci) => {
      const cx = x + 14 * u + ci * (cw + gap); let y = by;
      for (const [label, cat] of col) { tx(g, label, cx + 2, y + hh / 2, 12 * u, DIM, 'left'); y += hh;
        if (cat === 'Utility') { const its = itemsOf(cat), ab = its.filter(q => q.ab), hw = (cw - gap) / 2; ab.forEach((it, n) => card(it, cx + n * (hw + gap), y, hw)); y += ch + gap; card(NADE, cx, y, cw); y += ch + gap; continue; }   // C and Q side by side, the smoke under them
        for (const it of itemsOf(cat)) { card(it, cx, y); y += ch + gap; } }
      if (ci === 4) endY = y;
    });
    // the right column, under the shields: what you are pointing at, a buy button for a gold-edged one, and the way out
    const dx = x + 14 * u + 4 * (cw + gap), rh = tapH(50);
    const dh = by + bh - endY - rh - gap;
    rr(g, dx, endY, cw, dh, 8, 'rgba(255,255,255,.03)', 'rgba(239,233,220,.12)');
    if (focus) {
      /* What you are pointing at. A gun: what it is for, six bars (damage, fire rate, accuracy, control, range, mobility,
         with a tick on each for the gun you carry in that slot now) and its damage by range. What does not fit a short
         screen is left out from the bottom up, the description first. */
      const F = focus, G = F.armor || F === NADE || F.ab ? null : F, fp = Math.min(13 * u, cw * .062), px3 = dx + 10 * u, rx3 = dx + cw - 9 * u, yEnd = endY + dh - fp * .5; let y = endY + fp * 1.3;
      const cur = G && P.guns[G.slot] && P.guns[G.slot] !== G.k ? GUNS[P.guns[G.slot]] : null;
      g.save(); g.beginPath(); g.rect(dx, endY, cw, dh); g.clip();
      tx(g, F.n.toUpperCase(), px3, y, fp * 1.25, F.col, 'left'); tx(g, cur ? `▏YOUR ${cur.n.toUpperCase()}` : G ? G.cat.toUpperCase() : '', rx3, y, fp * .78, cur ? '#cfd6e2' : DIM, 'right'); y += fp * 1.8;
      const row = (a, b2) => { tx(g, a, px3, y, fp * .9, DIM, 'left'); tx(g, b2, rx3, y, fp * .9, BONE, 'right'); y += fp * 1.45; };
      if (G) {
        const S = gunStats(G), CS = cur ? gunStats(cur) : null, rowH = Math.min(Math.max(fp * 1.42, fitPx(g, fp * .8) * 1.45), Math.max(fitPx(g, fp * .8) * 1.12, (yEnd - y - fp * .3) / 6)), barsH = 6 * rowH,   // (on a short box the six rows close up to fit)
           tabH = Math.max(fp * 5.6, fitPx(g, fp * .8) * 5.6), room = yEnd - y;
        if (room >= barsH + tabH + fp * .9 + paraH(g, F.desc, cw - 19 * u, fp * .95, 1.25)) y = para(g, F.desc, px3, y, cw - 19 * u, fp * .95, '#cfd6e2', 1.25) + fp * .7;   // (the numbers come first: the words are added only when all of it fits)
        const wOf = (t2, px2, wt) => { g.font = `${wt} ${fitPx(g, px2)}px ${FONT}`; return g.measureText(t2).width; }, full = cw - 19 * u, lw2 = Math.max(...S.bars.map(q => wOf(q[0], fp * .8, 800))) + 9 * u, vw0 = Math.max(...S.bars.map(q => wOf(q[2], fp * .76, 700))) + 9 * u, vals = full - lw2 - vw0 >= 44 * u, bw3 = full - lw2 - (vals ? vw0 : 0), bx3 = px3 + lw2, bhh = fp * .5;
        S.bars.forEach(([lab, k, txt], i) => { tx(g, lab, px3, y, fp * .8, DIM, 'left', 800); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx3, y - bhh / 2, bw3, bhh); g.fillStyle = k > .66 ? YOU : k > .33 ? BONE : '#9aa4b0'; g.fillRect(bx3, y - bhh / 2, bw3 * k, bhh);
          if (CS) { g.fillStyle = '#cfd6e2'; g.fillRect(bx3 + bw3 * CS.bars[i][1] - 1 * u, y - bhh, 2 * u, bhh * 2); }
          if (vals) tx(g, txt, rx3, y, fp * .76, BONE, 'right', 700); y += rowH; });
        if (yEnd - y >= tabH) { y += fp * .5; const n = S.bands.length, c0 = px3 + (cw - 19 * u) * .28, cw4 = (cw - 19 * u) * .72 / n;   // damage by range: head, body, legs (150, a full-health rival behind a heavy shield, in gold)
          tx(g, S.pel > 1 ? `×${S.pel} PELLETS` : 'DAMAGE', px3, y, fp * .74, DIM, 'left', 800); S.bands.forEach((b2, i) => tx(g, n === 1 ? 'ANY RANGE' : b2.label, c0 + cw4 * (i + .5), y, fp * .72, '#9aa4b0', 'center', 700)); y += fp * 1.3;
          for (const [lab, key] of [['HEAD', 'head'], ['BODY', 'body'], ['LEGS', 'legs']]) { tx(g, lab, px3, y, fp * .8, DIM, 'left', 800); S.bands.forEach((b2, i) => { const v = b2[key] * S.pel; tx(g, String(b2[key]), c0 + cw4 * (i + .5), y, fp * .95, v >= 150 ? GOLD : v >= 100 ? BONE : '#b6bdc9', 'center', 800); }); y += fp * 1.32; } }
        if (yEnd - y >= fp * 1.6) { y += fp * .35; row('MAGAZINE · RELOAD', `${G.mag} · ${G.rel} s`); }
      } else {
        y = para(g, F.armor ? `Blocks the next ${F.armor.sh} damage.` : F.ab ? `${keyText(F.ab[F.s2].d)} Up to ${F.ab[F.s2].max}; they carry over. ${keyLabel('abe')} (${F.ab.e.n}) is free every round${F.ab.e.rech ? ' and comes back after ' + F.ab.e.rech + ' s' : F.ab.e.kills ? ' and comes back after ' + F.ab.e.kills + ' kills' : ''}; ${keyLabel('abx')} (${F.ab.x.n}) is your ultimate.` : F.desc, px3, y, cw - 19 * u, fp, '#cfd6e2', 1.25) + fp * .3;
        if (F === NADE) { row('CARRY', `UP TO ${NADE.per}`); row('CLOUD', `${NADE.T} S`); }
        if (F.ab) { row('CHARGES', `${P.ab[F.s2] | 0} OF ${F.ab[F.s2].max}`); row('ULTIMATE', `${Math.min(P.ult | 0, ultCost(P))} / ${ultCost(P)} POINTS`); }
        row('PRICE', F.cost ? `◈ ${F.cost}` : 'FREE');
      }
      g.restore();
    } else para(g, `Click to buy, again to sell.  Q (${OPS[P.op].q.n}): buy  ·  E (${OPS[P.op].e.n}): free  ·  X (${OPS[P.op].x.n}): earn.`, dx + 9 * u, endY + 22 * u, cw - 18 * u, Math.min(13 * u, cw * .062), DIM);
    // REBUY: last round's loadout in one press, beside READY
    const rbc = !range && P.lastBuy ? rebuyCost(P) : 0, half = rbc > 0;
    if (half) btn(g, dx, by + bh - rh, cw * .48, rh, 'REBUY', () => { if (!rebuy(P)) click(); }, { px: rh * .3, sub: '◈ ' + rbc, col: P.credits >= rbc ? GOLD : '#5a6272', edge: GOLD });
    btn(g, half ? dx + cw * .52 : dx, by + bh - rh, half ? cw * .48 : cw, rh, range ? 'CLOSE' : 'READY', () => openArmory(false), { on: true, fill: YOU, px: rh * (half ? .32 : .4), sub: isTouch() ? '' : 'or press B' });
  }

  // a coin count: a little gold disc and the number, right-aligned at x
  function coinTag(g, x, y, px, n) {
    const s = String(n); px = fitPx(g, px); g.font = `800 ${px}px ${FONT}`; const w = g.measureText(s).width;   // (the size the words will really be drawn at, so the coin sits clear of them)
    tx(g, s, x, y, px, COIN, 'right', 800);
    const cx = x - w - px * .75; g.fillStyle = COIN; g.beginPath(); g.arc(cx, y, px * .48, 0, TAU); g.fill(); g.strokeStyle = '#8a6210'; g.lineWidth = px * .1; g.beginPath(); g.arc(cx, y, px * .3, 0, TAU); g.stroke();
  }
  function drawOver(g) {
    if (M.prog && !(M.overStage | 0)) return drawLineup(g); if (M.prog && M.overStage === 1) return drawRewards(g);   // (93-after: the line-up, then what the match paid, then this)
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0, u = uiScale(), P = me(), F = foe(), won = M.over.won;
    g.fillStyle = 'rgba(12,16,22,.78)'; g.fillRect(V.x0, V.y0, W, H);
    if (M.prog) btn(g, V.x0 + (isTouch() ? 92 : 24) * u, V.y0 + 20 * u, 130 * u, tapH(36), '‹ REWARDS', () => { M.overStage = 1; M.overT = performance.now() - 5000; }, { px: 13 * u });
    tx(g, won ? 'VICTORY' : 'DEFEAT', 640, V.y0 + 90 * u, 84 * u, won ? YOU : FOE); tx(g, `${M.wins[0]}  –  ${M.wins[1]}`, 640, V.y0 + 170 * u, 44 * u, BONE);
    if (M.over.why === 'left') tx(g, M.fs.length > 2 ? 'The other team left the match' : 'Your rival left the match', 640, V.y0 + 212 * u, 15 * u, DIM);
    else if (M.over.why === 'dropped') tx(g, 'You lost the connection to the room, and could not get back in', 640, V.y0 + 212 * u, 15 * u, DIM);
    const rows = [['Combat score', f => csOf(f)], ['Kills', f => f.stat.k], ['First kills', f => f.stat.fk | 0], ['Headshots', f => f.stat.hs], ['Damage dealt', f => Math.round(f.stat.dmg)], ['Accuracy', f => f.net ? '—' : f.stat.shots ? Math.round(100 * f.stat.hits / f.stat.shots) + '%' : '—']], tw = 560 * u;
    // the MVPs: the best combat score in the match, and the best on the other team
    const best = list => list.filter(f => !f.gone).sort((a, b) => csOf(b) - csOf(a))[0], wT = M.wins[0] >= M.wins[1] ? P.team : 1 - P.team, mvp = best(M.fs.filter(f => f.team === wT)), tmvp = best(M.fs.filter(f => f.team !== wT));
    let ty = V.y0 + 250 * u, cy;
    if (M.fs.length > 2) {   // a team match: everyone, your team first (you at the top), then the rivals, best first; the rows shrink to fit 5v5
      ty = V.y0 + 236 * u; const mine = M.fs.filter(f => f.team === P.team).sort((a, b) => csOf(b) - csOf(a)), theirs = M.fs.filter(f => f.team !== P.team).sort((a, b) => csOf(b) - csOf(a)), n = mine.length + theirs.length;
      const hh = 26 * u, rh = Math.max(18 * u, Math.min(30 * u, (V.y1 - 150 * u - ty - hh - 18 * u) / n)), th = hh + n * rh + 8 * u + 10 * u, x0 = 640 - tw / 2;
      const cols = [['SCORE', f => csOf(f), 250], ['K', f => f.stat.k, 200], ['D', f => f.stat.d, 160], ['FK', f => f.stat.fk | 0, 120], ['DMG', f => Math.round(f.stat.dmg), 40]];
      rr(g, x0, ty, tw, th, 10, GLASS); tx(g, 'SCOREBOARD', x0 + 16 * u, ty + hh / 2 + 3 * u, 11 * u, DIM, 'left', 900); for (const [k, , dx] of cols) tx(g, k, x0 + tw - dx * u, ty + hh / 2 + 3 * u, 11 * u, DIM, 'right', 900);
      let y = ty + hh; const row = (f, col) => { if (f === P) { g.fillStyle = 'rgba(53,224,200,.12)'; g.fillRect(x0 + 4 * u, y + 1, tw - 8 * u, rh - 2); } g.fillStyle = col; g.fillRect(x0 + 4 * u, y + 2, 3 * u, rh - 4);
        portraitTile(g, f.op, x0 + 12 * u, y + 2, rh - 4, rh - 4, { r: 3, dead: !!f.gone }); const [nm2, np2] = fitName(g, f.name.toUpperCase() + (f === P ? (/^you$/i.test(f.name) ? '' : '  (YOU)') : f.bot || f.isBot ? '  · BOT' : ''), tw - 300 * u - rh - (f === mvp || f === tmvp ? 74 * u : 0), Math.min(14 * u, rh * .52)); tx(g, nm2, x0 + 18 * u + rh, y + rh / 2, np2, f === P ? YOU : BONE, 'left', 800);
        if (f === mvp || f === tmvp) { g.font = `800 ${fitPx(g, np2)}px ${FONT}`; const bx = x0 + 24 * u + rh + g.measureText(nm2).width, lab = f === mvp ? 'MVP' : 'TEAM MVP'; rr(g, bx, y + rh * .2, (lab.length * 7.2 + 10) * u, rh * .6, 4, f === mvp ? 'rgba(255,214,102,.25)' : 'rgba(239,233,220,.1)', f === mvp ? GOLD : 'rgba(239,233,220,.4)', 1); tx(g, lab, bx + (lab.length * 7.2 + 10) * u / 2, y + rh / 2, Math.min(10 * u, rh * .38), f === mvp ? GOLD : BONE, 'center', 900); }
        for (const [, fn, dx] of cols) tx(g, String(fn(f)), x0 + tw - dx * u, y + rh / 2, Math.min(16 * u, rh * .58), BONE, 'right', 800); y += rh; };
      mine.forEach(f => row(f, YOU)); y += 8 * u; theirs.forEach(f => row(f, FOE));
      cy = ty + th + 30 * u;
    } else {
      rr(g, 640 - tw / 2, ty, tw, (rows.length + 1) * 34 * u + 14 * u, 10, GLASS);
      tx(g, (mvp === P ? '★ ' : '') + P.name.toUpperCase(), 640 - 70 * u, ty + 26 * u, 15 * u, YOU, 'right'); tx(g, F.name.toUpperCase() + (mvp === F ? ' ★' : ''), 640 + 70 * u, ty + 26 * u, 15 * u, FOE, 'left');
      rows.forEach(([label, fn], i) => { const y = ty + (i + 1) * 34 * u + 26 * u; tx(g, label, 640, y, 13 * u, DIM); tx(g, String(fn(P)), 640 - 110 * u, y, 22 * u, BONE, 'right'); tx(g, String(fn(F)), 640 + 110 * u, y, 22 * u, BONE, 'left'); });
      cy = ty + (rows.length + 1) * 34 * u + 44 * u;
    }
    // what the match paid, and where the adaptive bot goes next
    if (M.rankRes) drawRankResult(g, 640 - 280 * u - 250 * u, V.y0 + 236 * u, 250 * u, u);
    if (UI.rankScale) drawRankScale(g, V);
    if (M.rated) { const r = M.rated; tx(g, `Rating ${r.after} (${r.after >= r.before ? '+' : ''}${r.after - r.before})   ·   next bot: ${rankName(r.after)}`, 640, cy, 15 * u, DIM); }
    // coins: the total counts up, the reasons beside it, and how far it takes you toward the rarest skin
    if (M.pay) { const t = (performance.now() - M.payT) / 1000, shown = Math.round(M.pay.total * smooth(cl(t / 1.4, 0, 1))), px0 = 640 + 280 * u, py0 = V.y0 + 236 * u;
      rr(g, px0, py0, 250 * u, (M.pay.rows.length + 2) * 22 * u + 44 * u, 10, GLASS); tx(g, 'COINS', px0 + 16 * u, py0 + 20 * u, 12 * u, COIN, 'left', 900); coinTag(g, px0 + 234 * u, py0 + 20 * u, 22 * u, '+' + shown);
      M.pay.rows.forEach(([a, b], i) => { const y = py0 + 50 * u + i * 22 * u, a2 = cl((t - .2 - i * .12) / .25, 0, 1); g.save(); g.globalAlpha = a2; tx(g, a, px0 + 16 * u, y, 12 * u, '#c9cfd8', 'left', 700); tx(g, (b >= 0 ? '+' : '') + b, px0 + 234 * u, y, 12 * u, b >= 0 ? BONE : WARN, 'right', 800); g.restore(); });
      const yb = py0 + 50 * u + M.pay.rows.length * 22 * u + 6 * u, frac = cl(M.pay.total / RARITY.mythic.price, 0, 1); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(px0 + 16 * u, yb, 218 * u, 5 * u); g.fillStyle = RARITY.mythic.col; g.fillRect(px0 + 16 * u, yb, 218 * u * frac * smooth(cl(t / 1.4, 0, 1)), 5 * u);
      tx(g, `${Math.round(frac * 100)}% of a Mythic  ·  you have ${STATS.coins}`, px0 + 16 * u, yb + 16 * u, 10 * u, DIM, 'left', 700); }
    const by = Math.min(V.y1 - 80 * u, cy + 40 * u);
    btn(g, 640 - 250 * u, by, 240 * u, tapH(56), M.online ? 'BACK TO THE ROOM' : 'PLAY AGAIN', () => { if (M.online) { toMenu(); openParty(); } else play(soloOpts()); }, { on: true, fill: FOE, px: 19 * u });
    btn(g, 640 + 10 * u, by, 240 * u, tapH(56), 'MENU', toMenu, { px: 19 * u });
  }
