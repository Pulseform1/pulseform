// Menus and screens (HTML over the canvas). Every button here works; there are no placeholders.
const ui = $('#ui');
function setScreen(n) {
  G.screen = n;
  document.body.dataset.screen = n;
  showCtl();
  if (n === 'menu') { G.match = null; G.mg = null; menuScene(); MUSIC.play('menu'); }
  if (n === 'lobby') { menuScene(); MUSIC.play('menu'); }
  renderScreen();
}
let UIS = { tab: 'outfit', modeSel: 'mayhem', lb: 'mayhem', help: 'controls', ch: 'daily' };
function renderScreen() {
  const n = G.screen;
  if (n === 'game') { ui.innerHTML = ''; return; }
  const fk = navKey(document.activeElement);
  const f = SCREENS[n]; ui.innerHTML = f ? f() : '';
  ui.querySelectorAll('canvas[data-look]').forEach(cv => portrait(cv, JSON.parse(cv.dataset.look), cv.dataset.col, cv.dataset.pose || 'idle'));
  if (SCREENS[n + 'After']) SCREENS[n + 'After']();
  if (kbNav) navFocus(ui, fk);
}
// a character drawn into a small canvas (menus, lobby, summary)
const _pp = makePlayer({});
function portrait(cv, look, col, pose = 'idle', t = 0) {
  const c = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1), w = cv.width = cv.clientWidth * d || 80 * d, h = cv.height = cv.clientHeight * d || 100 * d;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  const s = h / 110; c.setTransform(s, 0, 0, s, w / 2, h * .92);
  c.fillStyle = 'rgba(20,10,50,.25)'; c.beginPath(); c.ellipse(0, 0, 24, 8, 0, 0, TAU); c.fill();
  const p = _pp; p.x = 0; p.y = 0; p.z = 0; p.look = look; p.col = col; p.face = Math.PI / 4 + Math.sin(t) * .3; p.onGround = true;
  Object.assign(p.anim, { walk: 0, phase: 0, squash: Math.sin(t * 3) * .03, mood: pose === 'cheer' ? 'cheer' : pose === 'sad' ? 'sad' : 'happy', pose: pose === 'idle' ? null : pose, spin: 0, lean: 0 });
  c.save(); c.translate(0, 0); drawChar(c, p, { scale: 1.25 }); c.restore();
}
const btn = (act, label, cls = '', extra = '') => `<button class="btn ${cls}" data-a="${act}" ${extra}>${label}</button>`;
const lookAttr = (look, col, pose) => `data-look='${esc(JSON.stringify(look))}' data-col="${esc(col)}" ${pose ? `data-pose="${pose}"` : ''}`;
function profileChip() { const L = levelOf(S.xp); return `<div class="chip prof"><canvas class="mini" ${lookAttr(S.look, BODY_COLS[S.look.col])}></canvas><div><b>${esc(S.nm)}</b><span class="lvl">LV ${L.lvl}</span><span class="xpb"><i style="width:${L.into / L.need * 100}%"></i></span></div></div><div class="chip bucks"><i class="buck"></i>${fmt(S.bucks)}</div>`; }
// the title: MALL on a neon sign with chasing bulbs, MAYHEM in bouncy letters that a runaway shopping cart bowls through
// every few seconds, a price tag on the M, a CHAOS sale sticker and the tagline printed on a receipt
const CART_SVG = '<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M3 7h8l6 23h33" fill="none" stroke="#1e1740" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 12h44l-7 18H18z" fill="#3d8bff" stroke="#1e1740" stroke-width="4" stroke-linejoin="round"/><path d="M27 13l2 16M40 13l-1 16" stroke="#1e1740" stroke-width="2.5" opacity=".5"/><rect x="24" y="2" width="11" height="11" rx="2" fill="#ff5fa2" stroke="#1e1740" stroke-width="3" transform="rotate(-12 29 7)"/><rect x="38" y="4" width="9" height="9" rx="2" fill="#ffd23f" stroke="#1e1740" stroke-width="3" transform="rotate(10 42 8)"/><circle cx="22" cy="40" r="5" fill="#ffd23f" stroke="#1e1740" stroke-width="3"/><circle cx="46" cy="40" r="5" fill="#ffd23f" stroke="#1e1740" stroke-width="3"/></svg>';
const LOGO = `<div class="logo"><div class="lg-sign"><div class="lg1">${'MALL'.split('').map((c, i) => `<span class="n${i}">${c}</span>`).join('')}</div></div><div class="lg2">${'MAYHEM'.split('').map((c, i) => `<span class="lt" style="--i:${i}"><b>${c}</b>${i ? '' : '<i class="lg-ptag">$0.99</i>'}</span>`).join('')}<div class="lg-cart"><div class="lg-cw">${CART_SVG}</div><i class="lg-dust"></i></div></div><div class="lg-burst"><b>100%</b><small>CHAOS</small></div><div class="lg-tag"><span>Shop. Drop. Chaos.</span></div></div>`;
const SCREENS = {
  boot: () => '',
  menu() {
    rollChallenges();
    const done = S.ch.list.filter(id => S.ch.done[id]).length;
    return `<div class="menu"><div class="mtop">${profileChip()}</div>
      <div class="mmain">${LOGO}
        <div class="mbtns">
          ${btn('playNow', '<span class="ic">▶</span>Play Now<small>Mayhem Mode vs bots</small>', 'big pink')}
          ${btn('friends', '<span class="ic">👥</span>Play With Friends<small>Rooms for up to 8</small>', 'big blue')}
          <div class="mgrid">
            ${btn('modes', '🎮 Game Modes')}${btn('custom', '👕 Customize')}
            ${btn('challenges', `📅 Challenges${done < 3 ? `<em>${3 - done}</em>` : ''}`)}${btn('lb', '🏆 Leaderboards')}
            ${btn('settings', '⚙️ Settings')}${btn('howto', '❓ How to Play')}
          </div>
        </div></div>
      <div class="mfoot">15 minigames · 12 chaos events · ${Object.keys(S.secrets).length}/${SECRETS.length} secrets found</div></div>`;
  },
  modes() {
    const sel = UIS.modeSel, m = MODES[sel];
    const opts = sel === 'party' || sel === 'mayhem' || sel === 'team' ? `<div class="opts"><label>Players <select id="oPl">${[4, 6, 8].map(n => `<option ${(S.set.players || 6) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${sel !== 'mayhem' ? `<label>Rounds <select id="oRd">${[3, 5, 8].map(n => `<option ${(S.set.rounds || 5) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
      <label>Bots <select id="oSk">${[['chill', 'Chill'], ['normal', 'Normal'], ['ruthless', 'Ruthless']].map(([v, n]) => `<option value="${v}" ${(S.set.bots || 'normal') === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>` : '';
    const extra = sel === 'daily' ? `<p class="note">Today's best: <b>${S.daily.day === dayKey() ? fmt(S.daily.best) : 0}</b>. Everyone gets the same five rounds and the same rivals today.</p>` : sel === 'endless' ? `<p class="note">Best: <b>${fmt(S.st.endlessbest || 0)}</b></p>` : '';
    return panel('Game Modes', `<div class="modes">${Object.entries(MODES).map(([k, v]) => `<button class="mode ${k === sel ? 'on' : ''}" data-a="msel" data-m="${k}"><span class="mi">${v.icon}</span><b>${v.name}</b></button>`).join('')}</div>
      <div class="mdesc"><h3>${m.icon} ${m.name}</h3><p>${m.desc}</p>${opts}${extra}</div>`, btn('startMode', `Start ${m.name}`, 'big pink'));
  },
  friends() {
    return panel('Play With Friends', `<div class="fr">
      <button class="frc" data-a="quick"><span class="mi">⚡</span><b>Quick Play</b><small>Join a public room with other players</small></button>
      <button class="frc" data-a="host"><span class="mi">🏠</span><b>Create a Room</b><small>Get a code and share it with friends</small></button>
      <div class="frc join"><span class="mi">🔑</span><b>Join a Room</b><div class="row"><input id="jCode" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters"><button class="btn pink" data-a="join">Join</button></div></div>
      </div><p class="note">Up to 8 players per room. Empty seats can be filled with bots. ${NET.status === 'connecting' ? '<b>Connecting…</b>' : ''}</p>`);
  },
  lobby() {
    if (!G.online) return panel('Room', '<p>Not connected.</p>');
    const host = NET.id === NET.hostId, l = NET.lobby || {};
    const ppl = [{ id: NET.id, name: S.nm, look: S.look, col: BODY_COLS[S.look.col] }].concat([...NET.peers.values()].map(p => ({ id: p.id, name: p.name || 'Player', look: p.look || { outfit: 'o_tee', hat: 'h_none' }, col: p.col || '#888' })));
    const seats = ppl.map(p => `<div class="seat"><canvas class="pc" ${lookAttr(p.look, p.col, 'cheer')}></canvas><b>${esc(p.name)}${p.id === NET.hostId ? ' 👑' : ''}${p.id === NET.id ? ' (you)' : ''}</b></div>`).join('') + Array.from({ length: Math.min(l.bots | 0, 8 - ppl.length) }, () => `<div class="seat bot"><div class="pc botc">🤖</div><b>Bot</b></div>`).join('');
    const ctl = host ? `<div class="opts"><label>Mode <select id="lMode">${['party', 'mayhem', 'team', 'free'].map(k => `<option value="${k}" ${l.mode === k ? 'selected' : ''}>${MODES[k].name}</option>`).join('')}</select></label>
      <label>Bots <select id="lBots">${[0, 1, 2, 3, 4, 5, 6, 7].map(n => `<option ${(l.bots | 0) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      ${l.mode !== 'mayhem' && l.mode !== 'free' ? `<label>Rounds <select id="lRd">${[3, 5, 8].map(n => `<option ${(l.rounds || 5) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}</div>` : `<p class="note">Waiting for the host to start… Mode: <b>${MODES[l.mode] ? MODES[l.mode].name : '…'}</b></p>`;
    return panel(`Room <span class="code">${NET.code}</span>${NET.pub ? ' <small>public</small>' : ''}`, `<div class="seats">${seats}</div>${ctl}
      <div class="qc">${CHATS.slice(0, 6).map((c, i) => `<button class="chipb" data-a="chat" data-i="${i}">${c}</button>`).join('')}</div>
      <p class="note">${NET.pub ? 'Public room: anyone using Quick Play can join.' : 'Share the code: friends open Mall Mayhem, tap Play With Friends, and enter it.'}</p>`,
      `${btn('leave', 'Leave', 'ghost')}${host ? btn('lstart', NET.inMatch ? 'Match running…' : 'Start match', 'big pink', NET.inMatch ? 'disabled' : '') : ''}`, 'wide');
  },
  custom() {
    const tab = UIS.tab, L = levelOf(S.xp).lvl;
    const tabs = [['outfit', 'Outfits'], ['hat', 'Hats'], ['acc', 'Extras'], ['trail', 'Trails'], ['victory', 'Victory'], ['col', 'Colour'], ['skin', 'Skin']];
    let body = '';
    if (tab === 'col') body = `<div class="swatches">${BODY_COLS.map((c, i) => `<button class="sw ${S.look.col === i ? 'on' : ''}" style="background:${c}" data-a="setcol" data-i="${i}"></button>`).join('')}</div>`;
    else if (tab === 'skin') body = `<div class="swatches">${SKINS.map((c, i) => `<button class="sw ${S.look.skin === i ? 'on' : ''}" style="background:${c}" data-a="setskin" data-i="${i}"></button>`).join('')}</div>`;
    else body = `<div class="items">${COSMETICS.filter(c => c.t === tab && (!c.secret || S.own.includes(c.id))).map(c => {
      const own = S.own.includes(c.id), on = S.look[tab] === c.id, lock = c.lvl && c.lvl > L && !own;
      const prev = Object.assign({}, S.look, { [tab]: c.id });
      return `<button class="item ${on ? 'on' : ''} ${lock ? 'lock' : ''}" data-a="cos" data-id="${c.id}">${tab === 'trail' || tab === 'victory' ? `<span class="ti">${{ t_none: '∅', t_dust: '💨', t_sparkle: '✨', t_bubbles: '🫧', t_receipts: '🧾', t_notes: '🎵', t_fire: '🔥', t_rainbow: '🌈', v_jump: '🦘', v_spin: '🌀', v_flex: '💪', v_flip: '🤸', v_cash: '💸', v_worm: '🐛' }[c.id] || '★'}</span>` : `<canvas class="ic2" ${lookAttr(prev, BODY_COLS[S.look.col])}></canvas>`}<b>${c.name}</b><span>${on ? 'Wearing' : own ? 'Owned' : lock ? `🔒 Level ${c.lvl}` : `<i class="buck"></i>${fmt(c.price)}`}</span></button>`;
    }).join('')}</div>`;
    return panel('Customize', `<div class="cust"><div class="cprev"><canvas id="cPrev" ${lookAttr(S.look, BODY_COLS[S.look.col], 'cheer')}></canvas><input id="cName" maxlength="14" value="${esc(S.nm)}" aria-label="Your name"><div class="chip bucks"><i class="buck"></i>${fmt(S.bucks)}</div></div>
      <div class="cside"><div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${tab === k ? 'on' : ''}" data-a="ctab" data-t="${k}">${n}</button>`).join('')}</div>${body}<p class="note">Earn Mall Bucks by playing. Everything here is cosmetic: nothing changes how fast or strong you are.</p></div></div>`, '', 'wide');
  },
  customAfter() { const n = $('#cName'); if (n) n.addEventListener('change', () => { S.nm = cleanName(n.value); n.value = S.nm; saveSoon(); }); const cvp = $('#cPrev'); if (cvp) { const tick = () => { if (G.screen !== 'custom' || !document.body.contains(cvp)) return; portrait(cvp, S.look, BODY_COLS[S.look.col], 'idle', G.t); requestAnimationFrame(tick); }; tick(); } },
  challenges() {
    rollChallenges();
    const t = UIS.ch;
    const row = (set, list, all) => list.map(id => { const c = all.find(x => x.id === id); if (!c) return ''; const pr = Math.min(c.n, set.prog[id] || 0), d = set.done[id]; return `<div class="chal ${d ? 'done' : ''}"><div><b>${c.t}</b><span class="rw">+${c.xp} XP · <i class="buck"></i>${c.c}</span></div><div class="pb"><i style="width:${pr / c.n * 100}%"></i></div><span class="pn">${d ? '✔' : `${fmt(pr)}/${fmt(c.n)}`}</span></div>`; }).join('');
    let body = '';
    if (t === 'daily') body = `<h3>Today</h3>${row(S.ch, S.ch.list, CHALLENGES)}<h3>This week</h3>${row(S.wk, S.wk.list, WEEKLY)}<p class="note">New daily challenges at midnight; weekly ones every Monday.</p>`;
    else if (t === 'ach') body = `<div class="achs">${ACHIEVEMENTS.map(a => `<div class="ach ${S.ach[a.id] ? 'got' : ''}"><b>${S.ach[a.id] ? '🏆' : '🔒'} ${a.name}</b><span>${a.d}</span></div>`).join('')}</div>`;
    else if (t === 'secrets') body = `<div class="achs">${SECRETS.map(s => `<div class="ach ${S.secrets[s.id] ? 'got' : ''}"><b>${S.secrets[s.id] ? '🔍 ' + s.name : '❔ ???'}</b><span>${S.secrets[s.id] ? 'Found!' : 'Hint: ' + s.hint}</span></div>`).join('')}</div><p class="note">Find them in Free Roam (or between rounds in Mayhem Mode). All eight unlock a secret hat.</p>`;
    else { const st = S.st; body = `<div class="stats">${[['Matches', st.matches], ['Wins', st.wins], ['Minigames won', st.mgwins], ['Mayhem Points', st.points], ['Coins', st.coins], ['Golden deals', st.golds], ['Chaos events', st.events], ['Jumps', st.jumps], ['Cart metres', st.cartm], ['Online matches', st.online], ['Daily Challenges', st.dailies], ['Best Endless', st.endlessbest]].map(([k, v]) => `<div><span>${k}</span><b>${fmt(v || 0)}</b></div>`).join('')}</div>`; }
    return panel('Challenges & Progress', `<div class="tabs">${[['daily', 'Challenges'], ['ach', `Achievements ${Object.keys(S.ach).length}/${ACHIEVEMENTS.length}`], ['secrets', `Secrets ${Object.keys(S.secrets).length}/${SECRETS.length}`], ['stats', 'Stats']].map(([k, n]) => `<button class="tab ${t === k ? 'on' : ''}" data-a="chtab" data-t="${k}">${n}</button>`).join('')}</div>${body}`, '', 'wide');
  },
  lb() {
    const k = UIS.lb, L = S.lb[k] || [];
    return panel('Leaderboards', `<div class="tabs">${[['mayhem', 'Mayhem'], ['party', 'Party'], ['daily', 'Daily'], ['endless', 'Endless']].map(([kk, n]) => `<button class="tab ${k === kk ? 'on' : ''}" data-a="lbtab" data-t="${kk}">${n}</button>`).join('')}</div>
      <div class="lbl">${L.length ? L.map((e, i) => `<div class="lbr ${i < 3 ? 'top' + (i + 1) : ''}"><span class="rk">${i + 1}</span><b>${esc(S.nm)}</b><span>${e.d}${e.w ? ' · 🏆 won' : ''}</span><em>${fmt(e.s)}</em></div>`).join('') : '<p class="note">No scores yet. Play a match to set one!</p>'}</div>
      <p class="note">Your best scores on this device. ${k === 'daily' ? `Today's best: <b>${S.daily.day === dayKey() ? fmt(S.daily.best) : 0}</b>.` : ''}</p>`);
  },
  settings() {
    const s = S.set;
    return panel('Settings', `<div class="set">
      <label>Music <input type="range" id="sMus" min="0" max="1" step=".05" value="${s.mus}"></label>
      <label>Sound effects <input type="range" id="sSfx" min="0" max="1" step=".05" value="${s.sfx}"></label>
      <label>Graphics <select id="sQ">${[['auto', 'Auto'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low (Chromebooks)']].map(([v, n]) => `<option value="${v}" ${s.quality === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Screen shake <select id="sSh">${[['1', 'On'], ['.5', 'Gentle'], ['0', 'Off']].map(([v, n]) => `<option value="${v}" ${String(s.shake) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Names over heads <select id="sNm"><option value="1" ${s.names ? 'selected' : ''}>On</option><option value="0" ${!s.names ? 'selected' : ''}>Off</option></select></label>
      <label>Your name <input id="sName" maxlength="14" value="${esc(S.nm)}"></label>
      </div><p class="note">Saved on this device. <button class="link" data-a="reset">Reset all progress</button></p>`);
  },
  settingsAfter() {
    const on = (id, f) => { const e = $(id); if (e) e.addEventListener('input', () => { f(e.value); saveSoon(); }); };
    on('#sMus', v => { S.set.mus = +v; AU.vol.mus = +v; AU.setVol(); });
    on('#sSfx', v => { S.set.sfx = +v; AU.vol.sfx = +v; AU.setVol(); sfx('ui'); });
    on('#sQ', v => { S.set.quality = v; applyQuality(); });
    on('#sSh', v => { S.set.shake = +v; });
    on('#sNm', v => { S.set.names = +v; });
    on('#sName', v => { S.nm = cleanName(v); });
  },
  howto() {
    const t = UIS.help;
    let body = '';
    if (t === 'controls') body = `<div class="ctl"><div><h3>Keyboard</h3><p><kbd>WASD</kbd>/<kbd>Arrows</kbd> move · <kbd>Space</kbd> jump · <kbd>Shift</kbd> sprint · <kbd>E</kbd> grab, use and shove · <kbd>1</kbd>–<kbd>6</kbd> quick chat · <kbd>Esc</kbd> pause. Menus: <kbd>Arrows</kbd> pick, <kbd>Enter</kbd> press, <kbd>Esc</kbd> back</p></div><div><h3>Mouse</h3><p>Hold the <b>left button</b> to walk toward the pointer (point far away to run). <b>Right-click</b> to jump. Click the <b>JUMP</b>, <b>GRAB</b> and <b>RUN</b> buttons that appear in the corner.</p></div><div><h3>Touch</h3><p>Drag anywhere on the left to move. <b>JUMP</b>, <b>GRAB</b> and <b>RUN</b> are on the right. The GRAB button changes name to match what it does in each minigame.</p></div><div><h3>The E button</h3><p>It does what makes sense: grab a cart, pick up an item, tag a player, play an arcade machine. When there's nothing to use, it's a shove that bonks people over.</p></div></div>`;
    else if (t === 'modes') body = Object.values(MODES).map(m => `<div class="hm"><b>${m.icon} ${m.name}</b><span>${m.desc}</span></div>`).join('') + `<div class="hm"><b>🎯 Mayhem Points</b><span>Win rounds for big points (500 for 1st). Coins, golden deals and chaos give more. Most points when the mall closes wins.</span></div>`;
    else if (t === 'games') body = `<div class="mglist">${MG_LIST.map(d => `<div class="hm"><b>${esc(d.name)}</b><span>${esc(d.blurb)} <i>${esc(d.how)}</i></span></div>`).join('')}</div>`;
    else body = `<div class="mglist">${Object.values(EVENTS).map(e => `<div class="hm"><b style="color:${e.col}">${e.name}</b><span>${e.desc}</span></div>`).join('')}</div>`;
    return panel('How to Play', `<div class="tabs">${[['controls', 'Controls'], ['modes', 'Modes & points'], ['games', 'Minigames'], ['events', 'Chaos events']].map(([k, n]) => `<button class="tab ${t === k ? 'on' : ''}" data-a="htab" data-t="${k}">${n}</button>`).join('')}</div>${body}`, '', 'wide');
  },
  summary() { return summaryHtml(G.lastSummary); }
};
function panel(title, body, foot = '', cls = '') { return `<div class="scr"><div class="panel ${cls}"><div class="ph"><h2>${title}</h2><button class="x" data-a="back" aria-label="Close">✕</button></div><div class="pb">${body}</div>${foot ? `<div class="pf">${foot}</div>` : ''}</div></div>`; }
function renderLobby() { if (G.screen === 'lobby') renderScreen(); }
function applyQuality() {
  const q = S.set.quality; G.quality = q === 'auto' ? (G.autoQ || 'high') : q; resize();
}
// one click handler for every button
ui.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  AU.init(); const a = b.dataset.a;
  sfx(a === 'back' || a === 'leave' ? 'uiback' : 'ui');
  switch (a) {
    case 'back': setScreen(G.online && G.screen !== 'lobby' && G.screen !== 'friends' ? 'lobby' : 'menu'); break;
    case 'playNow': startMatch('mayhem', {}); break;
    case 'friends': setScreen('friends'); break;
    case 'modes': setScreen('modes'); break;
    case 'custom': setScreen('custom'); break;
    case 'challenges': setScreen('challenges'); break;
    case 'lb': setScreen('lb'); break;
    case 'settings': setScreen('settings'); break;
    case 'howto': setScreen('howto'); break;
    case 'msel': UIS.modeSel = b.dataset.m; renderScreen(); break;
    case 'startMode': {
      const pl = $('#oPl'), rd = $('#oRd'), sk = $('#oSk');
      if (pl) S.set.players = +pl.value; if (rd) S.set.rounds = +rd.value; if (sk) S.set.bots = sk.value; saveSoon();
      startMatch(UIS.modeSel, {}); break;
    }
    case 'quick': quickPlay(); break;
    case 'host': NET.pub = false; hostRoom(); break;
    case 'join': joinRoom(($('#jCode') || {}).value); break;
    case 'leave': leaveRoom(); setScreen('menu'); break;
    case 'lstart': readLobby(); netSend({ t: 'lobby', l: NET.lobby }); hostStartMatch(); break;
    case 'chat': sendChat(+b.dataset.i); break;
    case 'ctab': UIS.tab = b.dataset.t; renderScreen(); break;
    case 'chtab': UIS.ch = b.dataset.t; renderScreen(); break;
    case 'lbtab': UIS.lb = b.dataset.t; renderScreen(); break;
    case 'htab': UIS.help = b.dataset.t; renderScreen(); break;
    case 'setcol': S.look.col = +b.dataset.i; saveSoon(); renderScreen(); break;
    case 'setskin': S.look.skin = +b.dataset.i; saveSoon(); renderScreen(); break;
    case 'cos': {
      const c = COS[b.dataset.id]; if (!c) break;
      if (S.own.includes(c.id)) { S.look[c.t] = c.id; sfx('pop'); }
      else if (c.lvl && c.lvl > levelOf(S.xp).lvl) { toast(`Reach level ${c.lvl} to unlock ${c.name}.`); }
      else if (S.bucks < c.price) { toast(`You need ${fmt(c.price - S.bucks)} more bucks.`); sfx('miss'); }
      else { S.bucks -= c.price; S.own.push(c.id); S.look[c.t] = c.id; stat('spent', c.price); sfx('gem'); toast(`Bought ${c.name}!`, 'good'); checkAch(); }
      saveSoon(); renderScreen(); break;
    }
    case 'reset': if (confirm('Reset all Mall Mayhem progress on this device?')) { S = freshSave(); save(); setScreen('menu'); } break;
    case 'rematch': if (G.online) { if (NET.id === NET.hostId) hostStartMatch(); else toast('Asked the host for a rematch!'), netSend({ t: 'chat', i: 7 }); } else startMatch(G.lastSummary.mode === 'practice' ? 'party' : G.lastSummary.mode, {}); break;
    case 'toMenu': if (G.online) { if (NET.id === NET.hostId) netSend({ t: 'toLobby' }); setScreen('lobby'); } else setScreen('menu'); break;
    case 'resume': togglePause(false); break;
    case 'quit': togglePause(false); if (G.online) { leaveRoom(); } G.match = null; G.mg = null; setScreen('menu'); break;
    case 'pset': togglePause(false); setScreen('settings'); break;
  }
});
ui.addEventListener('change', e => { if (e.target.closest('.opts') && G.screen === 'lobby' && NET.id === NET.hostId) { readLobby(); netSend({ t: 'lobby', l: NET.lobby }); renderScreen(); } });
ui.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'jCode') joinRoom(e.target.value); });
function readLobby() { const l = NET.lobby || (NET.lobby = {}); const m = $('#lMode'), b = $('#lBots'), r = $('#lRd'); if (m) l.mode = m.value; if (b) l.bots = +b.value; if (r) l.rounds = +r.value; }
function setNetStatus(t) { if (G.screen === 'friends') renderScreen(); }
// toasts and banners
function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
}
function banner(title, sub, col = '#ff5fa2') {
  const b = document.createElement('div'); b.className = 'banner'; b.style.setProperty('--c', col);
  b.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; document.body.appendChild(b);
  setTimeout(() => b.classList.add('out'), 2400); setTimeout(() => b.remove(), 2900);
}
function eventBanner(def) { banner(def.name, def.desc, def.col); shake(.25); }
function tip(id) { if (S.tips[id]) return; S.tips[id] = 1; saveSoon(); const T = { roam: 'Tip: stand on a glowing pad and press E (or GRAB) to practise that minigame.', first: 'Tip: E (or GRAB) is a shove when there is nothing to grab. Bonk away!' }; if (T[id]) setTimeout(() => toast(T[id]), 2500); }
// minigame intro card, results card, pause
function showIntro(d) {
  hideIntro();
  const st = STORES[d.store] || STORES.food, M = G.match, n = M ? M.plan.filter(x => x.mg).length : 1, k = M ? M.plan.slice(0, M.i).filter(x => x.mg).length : 1;
  const el = document.createElement('div'); el.id = 'mgIntro'; el.style.setProperty('--c', st.sign);
  el.innerHTML = `<div class="mi-in"><div class="mi-top"><span class="mi-store">${esc(st.name)}</span><span class="mi-round">${G.s.final ? 'FINAL ROUND' : M && M.mode !== 'practice' ? `ROUND ${k} OF ${n}` : 'PRACTICE'}</span></div><h1>${esc(d.name)}</h1><p>${esc(d.blurb)}</p><div class="mi-how">${esc(d.how)}</div>${G.match && G.match.teams && d.teams ? '<div class="mi-team">Team round: points add up for your team!</div>' : ''}<div class="mi-bar"><i></i></div></div>`;
  document.body.appendChild(el); sfx('fanfare');
  $('#bAct').textContent = d.actLabel || 'GRAB';
}
function hideIntro() { const e = $('#mgIntro'); if (e) e.remove(); }
function showResults(res) {
  hideResults();
  const el = document.createElement('div'); el.id = 'mgRes';
  const T = G.match && G.match.teams;
  const rows = res.slice().sort((a, b) => a.place - b.place || b.pts - a.pts).map(r => { const p = netPlayer(r.id); if (!p) return ''; return `<div class="rr ${p.local ? 'me' : ''}"><span class="pl">${T ? (r.place === 1 ? '🏆' : '·') : ['🥇', '🥈', '🥉'][r.place - 1] || r.place}</span><i style="background:${T ? TEAM_COLS[p.team] : p.col}"></i><b>${esc(p.name)}</b><span class="rs">${Math.round(p.rs)}</span><em>+${r.pts}</em></div>`; }).join('');
  const tw = T && G.s.teamWin != null ? `<div class="tw" style="--c:${G.s.teamWin < 0 ? '#fff' : TEAM_COLS[G.s.teamWin]}">${G.s.teamWin < 0 ? 'DRAW!' : TEAM_NAMES[G.s.teamWin] + ' WINS THE ROUND!'}</div>` : '';
  el.innerHTML = `<div class="rs-in"><h2>${esc(G.mg ? G.mg.name : '')}</h2>${tw}<div class="rrs">${rows}</div></div>`;
  document.body.appendChild(el);
  const me = G.me && res.find(r => r.id === G.me.id);
  if (me) { if ((T && G.s.teamWin === G.me.team) || (!T && me.place === 1)) { sfx('win'); setMood(G.me, 'cheer', 3); setPose(G.me, 'cheer', 3); confetti(G.me.x, G.me.y, 2, 50); } else if (me.place > 3) { sfx('lose'); setMood(G.me, 'sad', 3); } else sfx('ding'); }
}
function hideResults() { const e = $('#mgRes'); if (e) e.remove(); }
bus.on('roundDone', res => showResults(res));
bus.on('go', () => { sfx('go'); tip('first'); });
function togglePause(on) {
  G.paused = on == null ? !G.paused : on;
  let el = $('#pause');
  if (!G.paused) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'pause'; document.body.appendChild(el); }
  el.innerHTML = `<div class="panel narrow"><div class="ph"><h2>${G.online ? 'Menu' : 'Paused'}</h2></div><div class="pb"><div class="mbtns">${btn('resume', 'Resume', 'big pink')}${btn('pset', 'Settings')}${btn('quit', G.online ? 'Leave room' : 'Quit to menu', 'ghost')}</div>${G.online ? '<p class="note">Online games keep running while this is open.</p>' : ''}</div></div>`;
  if (kbNav) navFocus(el);
  el.onclick = e => { const b = e.target.closest('[data-a]'); if (b) ui.dispatchEvent(new MouseEvent('click', { bubbles: true })) || null; };
}
// pause menu buttons live outside #ui, so route them here
document.addEventListener('click', e => { const b = e.target.closest('#pause [data-a]'); if (!b) return; sfx('ui'); const a = b.dataset.a; if (a === 'resume') togglePause(false); else if (a === 'pset') { togglePause(false); G.match = G.match; setScreen('settings'); } else if (a === 'quit') { togglePause(false); if (G.online) leaveRoom(true); G.match = null; G.mg = null; hideIntro(); hideResults(); setScreen('menu'); } });

// keyboard-only menus: arrow keys move between buttons, Enter or Space presses, Esc goes back, Left/Right change a dropdown
let kbNav = false;
addEventListener('mousedown', () => { if (kbNav) { kbNav = false; document.body.classList.remove('kb'); } }, true);
const navKey = el => el && el.dataset ? [el.dataset.a, el.dataset.t, el.dataset.m, el.dataset.i, el.dataset.id, el.id].join('|') : '';
function navLayer() { const p = $('#pause'); if (p) return p; return G.screen === 'game' ? null : ui; }
function navItems(root) { return [...root.querySelectorAll('button:not([disabled]),select,input')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }); }
function navFocus(root, key) {
  const items = navItems(root); if (!items.length) return;
  const el = (key && items.find(e => navKey(e) === key)) || root.querySelector('.btn.big:not([disabled])') || items.find(e => e.dataset.a !== 'back') || items[0];
  el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest' });
}
addEventListener('keydown', e => {
  const root = navLayer(); if (!root) return;
  const k = e.key, act = document.activeElement, inRoot = act && act !== root && root.contains(act);
  const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }, d = D[k];
  if (k === 'Escape') {
    if (G.screen === 'game') return;
    const x = root.querySelector('[data-a="back"]'); if (x) { e.preventDefault(); x.click(); }
    return;
  }
  if (k === 'Tab') { kbNav = true; document.body.classList.add('kb'); return; }
  if ((k === 'Enter' || k === ' ') && !inRoot) { e.preventDefault(); kbNav = true; document.body.classList.add('kb'); navFocus(root); return; }
  if (!d) return;
  if (inRoot && act.tagName === 'INPUT' && d[0]) return;
  if (inRoot && act.tagName === 'SELECT' && d[0]) {
    e.preventDefault(); const i = clamp(act.selectedIndex + d[0], 0, act.options.length - 1);
    if (i !== act.selectedIndex) { act.selectedIndex = i; act.dispatchEvent(new Event('input', { bubbles: true })); act.dispatchEvent(new Event('change', { bubbles: true })); sfx('tick'); }
    return;
  }
  e.preventDefault(); kbNav = true; document.body.classList.add('kb');
  if (!inRoot) { navFocus(root); return; }
  const a = act.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best = null, bs = 1e9;
  for (const el of navItems(root)) {
    if (el === act) continue;
    const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay, along = dx * d[0] + dy * d[1];
    if (along <= 4) continue;
    const sc = along + Math.abs(dx * d[1] + dy * d[0]) * 2.5; if (sc < bs) { bs = sc; best = el; }
  }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest' }); sfx('tick'); }
});
