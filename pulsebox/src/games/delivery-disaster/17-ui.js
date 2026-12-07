// Menus: main menu over the live town, mode select, multiplayer lobby, garage, character, shop, leaderboards, settings,
// how to play, pause, the in-game job board and results. Every button routes through ACT by its data-act attribute.
const UI = { screen: null, opts: {}, tab: {}, prev: null };
const ICONS = { play: '▶', mp: '🌐', garage: '🚚', char: '🧢', shop: '🛍', lb: '🏆', set: '⚙', how: '❓' };
function panel(title, body, foot = '', cls = '') { return `<div class="panel ${cls}"><div class="ph"><h2>${title}</h2><button class="x" data-act="back" aria-label="Close">✕</button></div><div class="pb">${body}</div>${foot ? `<div class="pf">${foot}</div>` : ''}</div>`; }
function openScreen(name, opts = {}) {
  UI.prev = UI.screen; UI.screen = name; UI.opts = opts;
  if (G.playing && name) { G.paused = !NET.active || name === 'pause'; if (document.pointerLockElement) document.exitPointerLock(); IN.reset(); }
  renderScreen();
  if (name) sfx('ui');
}
function closeScreen() {
  UI.screen = null; $('#menu').innerHTML = '';
  if (G.playing) { G.paused = false; IN.reset(); }
  else openScreen('main');
  G.menuView = 'fly';
}
function renderScreen() {
  const m = $('#menu'), n = UI.screen;
  G.menuView = n === 'garage' && !G.playing ? 'vehicle' : n === 'char' && !G.playing ? 'char' : 'fly';
  if (!n) { m.innerHTML = ''; return; }
  const f = SCREENS[n]; m.innerHTML = f ? f(UI.opts) : '';
  if (n === 'char' || (n === 'garage' && !G.playing)) m.firstElementChild.classList.add('clear');
  if (SCREENS[n + 'After']) SCREENS[n + 'After']();
}
const wrap = (inner, clear) => `<div class="scr ${clear ? 'clear' : ''}">${inner}</div>`;
const statBar = (label, v) => `<div class="stat"><span>${label}</span><span class="bar"><i style="width:${clamp(v, 0, 1) * 100}%"></i></span></div>`;
const MM_PARCELS = [0, 1, 2, 3, 4, 5, 6].map(i => `<i style="--x:${[8, 22, 37, 55, 68, 81, 93][i]}%;--d:${[11, 14, 9, 13, 10, 15, 12][i]}s;--w:${[-4, -9, -2, -7, -11, -5, -1][i]}s;--s:${[1, .7, 1.2, .8, 1.1, .6, .9][i]}">${['📦', '📦', '📦', '✉️', '📦', '🎁', '📦'][i]}</i>`).join('');
function ddLogo() {
  const jx = [-9, 6, -4, 8, -6, 5, -8, 7], jy = [-7, 5, -10, 4, -6, 9, -4, 6], jr = [-14, 10, -8, 16, -12, 9, -15, 11];
  const word = (t, cls, tilt) => t.split('').map((c, i) => `<span class="lt ${cls}${i}" style="--jx:${jx[i]}px;--jy:${jy[i]}px;--jr:${jr[i]}deg;--t:${tilt[i]}deg;--dl:${i * .05}s"><span class="g" data-c="${c}">${c}</span></span>`).join('');
  return `<div class="dlogo" aria-label="Delivery Disaster">
    <div class="dl-tape"><span>CAUTION ◆ FRAGILE ◆ THIS SIDE UP ◆ CAUTION ◆ FRAGILE ◆ THIS SIDE UP ◆</span></div>
    <div class="dl-box"><div class="dl-w1">${word('DELIVERY', 'a', [-4, 3, -2, 5, -3, 2, -5, 4])}</div><i class="dl-ptape"></i></div>
    <div class="dl-w2">${word('DISASTER', 'b', [-6, 0, 4, 0, -3, 0, 7, 0])}<i class="dl-chip c1"></i><i class="dl-chip c2"></i><i class="dl-chip c3"></i></div>
    <div class="dl-stamp">FRAGILE</div><div class="dl-dust"><i></i><i></i><i></i><i></i></div>
  </div>`;
}
const SCREENS = {
  main() {
    const L = levelOf(S.xp);
    return `<div class="mm"><div class="mm-burst"></div><div class="mm-parcels">${MM_PARCELS}</div>
    <div class="mm-hero">${ddLogo()}<div class="mm-tag">Deliver it. <s>In one piece.</s> Mostly.</div><div class="mm-new"><b>NEW!</b><span>Helicopters<br>Gun bag</span></div></div>
    <div class="mm-list mm-main">
      <button class="btn big" data-act="go" data-s="play"><span class="ic">${ICONS.play}</span>Play</button>
      <button class="btn" data-act="go" data-s="mp"><span class="ic">${ICONS.mp}</span>Multiplayer</button>
      <button class="btn" data-act="go" data-s="garage"><span class="ic">${ICONS.garage}</span>Garage</button>
      <button class="btn" data-act="go" data-s="char"><span class="ic">${ICONS.char}</span>Character</button>
      <button class="btn" data-act="go" data-s="shop"><span class="ic">${ICONS.shop}</span>Shop</button>
      <button class="btn" data-act="go" data-s="lb"><span class="ic">${ICONS.lb}</span>Leaderboards</button>
      <button class="btn" data-act="go" data-s="settings"><span class="ic">${ICONS.set}</span>Settings</button>
      <button class="btn" data-act="go" data-s="howto"><span class="ic">${ICONS.how}</span>How to play</button>
    </div>
    <div class="mm-prof"><span class="pill lvl"><span class="badge">${L.lvl}</span><span class="xpbar"><i style="width:${L.into / L.need * 100}%"></i></span></span><span class="pill money"><i class="coin"></i><b>${fmt(S.m)}</b></span><span class="pill" style="font-size:15px">🏢 ${esc(S.co)}</span></div>
    <div class="mm-foot">Bumbleton Bay · ${Object.keys(S.ach).length}/${ACHIEVEMENTS.length} achievements</div></div>`;
  },
  play() {
    const best = S.lb.ta[0] ? money(S.lb.ta[0][0]) : '—', cbest = S.lb.chaos[0] ? money(S.lb.chaos[0][0]) : '—';
    const card = (id, extra) => `<button class="mode" style="background:${MODES[id].col}" data-act="start" data-m="${id}"><b>${MODES[id].name}</b><span>${MODES[id].desc}</span><em>${extra}</em></button>`;
    return wrap(panel('Choose a mode', `<div class="mode-grid">${card('career', `Level ${lvl()} · ${fmt(S.st.del)} delivered`)}${card('free', 'No timers')}${card('time', 'Best ' + best)}${card('chaos', 'Best ' + cbest)}</div>
      ${DAILY.html()}
      <p class="note">All modes earn money and XP for your company. Walk to the <b>Job Board</b> at the depot to take jobs.</p>`));
  },
  mp: () => NET.screen(),
  garage(o) {
    const sel = UI.tab.veh || S.veh, d = VEH[sel], owned = S.own.veh.includes(sel), L = lvl();
    const cards = VEHICLES.map(v => { const own = S.own.veh.includes(v.id), lock = v.lvl > L; return `<button class="card ${v.id === sel ? 'sel' : ''} ${lock ? 'locked' : ''}" data-act="vsel" data-v="${v.id}">${S.veh === v.id ? '<span class="tag">IN USE</span>' : ''}${v.lux ? '<span class="tag lux">LUXURY</span>' : ''}<h3>${v.name}</h3><span>${own ? 'Owned' : lock ? `🔒 Level ${v.lvl}` : `<span class="price">${money(v.price)}</span>`}</span></button>`; }).join('');
    const paints = COSMETICS.filter(c => c.t === 'paint').map(p => { const own = S.own.cos.includes(p.id), on = (S.paint[sel] || 'p_factory') === p.id; const c = p.c1 || paintOf(d, null).c1; return `<button class="${on ? 'on' : ''}" title="${p.name}${own ? '' : ' (buy in the Shop)'}" data-act="paint" data-p="${p.id}" style="background:${c};${own ? '' : 'opacity:.35'}"></button>`; }).join('');
    const body = `<div class="grid">${cards}</div><div class="note" style="margin-top:12px"><b>${d.name}</b>: ${d.desc}</div>
      ${statBar('Top speed', d.speed / 54)}${statBar('Acceleration', d.accel / 27)}${statBar('Handling', d.turn / 3.1)}${statBar('Storage', (d.cap + up('rack')) / 12)}${statBar('Suspension', d.susp / 1.4)}
      <div class="row" style="margin-top:6px;font-size:14px">Carries ${d.cap + up('rack')} slots${d.big ? ' · fits furniture' : ''} · ${d.open >= 1 ? 'open cargo (spills!)' : d.open < .3 ? 'enclosed cargo' : 'semi-open cargo'}</div>
      <h3 style="margin:12px 0 6px">Paint</h3><div class="color-row">${paints}</div>`;
    const foot = owned ? (S.veh === sel ? `<button class="btn ghost" data-act="back">Done</button>` : `<button class="btn teal" data-act="vuse" data-v="${sel}">${o.inGame ? 'Swap to this vehicle' : 'Use this vehicle'}</button>`) : d.lvl > L ? `<button class="btn" disabled>Reach level ${d.lvl}</button>` : `<button class="btn" data-act="vbuy" data-v="${sel}" ${S.m < d.price ? 'disabled' : ''}>Buy for ${money(d.price)}</button>`;
    return wrap(panel('Garage', body, foot, o.inGame ? '' : 'side'), !o.inGame);
  },
  char() {
    const tab = UI.tab.char || 'outfit', L = lvl();
    const items = COSMETICS.filter(c => c.t === tab).map(c => { const own = S.own.cos.includes(c.id), on = S.look[{ outfit: 'o', hat: 'h', acc: 'a' }[tab]] === c.id; return `<button class="card ${on ? 'sel' : ''} ${own ? '' : 'locked'}" data-act="wear" data-c="${c.id}"><h3 style="font-size:15px">${c.name}</h3><span style="font-size:13px">${own ? (on ? 'Wearing' : 'Owned') : c.lvl > L ? `🔒 Level ${c.lvl}` : `<span class="price">${money(c.price)}</span> · Shop`}</span></button>`; }).join('');
    const skins = SKINS.map((s, i) => `<button class="${S.look.sk === i ? 'on' : ''}" data-act="skin" data-i="${i}" style="background:${s}"></button>`).join('');
    const body = `<div class="field"><label>Your name</label><input type="text" id="inName" maxlength="16" value="${esc(S.nm)}"></div>
      <div class="field"><label>Company name</label><input type="text" id="inCo" maxlength="24" value="${esc(S.co)}"></div>
      <div class="tabs">${['outfit', 'hat', 'acc', 'skin'].map(t => `<button class="tab ${tab === t ? 'on' : ''}" data-act="ctab" data-t="${t}">${{ outfit: 'Outfits', hat: 'Hats', acc: 'Accessories', skin: 'Colour' }[t]}</button>`).join('')}</div>
      ${tab === 'skin' ? `<div class="color-row">${skins}</div>` : `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">${items}</div>`}`;
    return `<div class="scr clear"><div class="cust-wrap">${panel('Character', body, `<button class="btn teal" data-act="back">Done</button>`, 'side')}</div></div>`;
  },
  charAfter() {
    const n = $('#inName'), c = $('#inCo');
    n && n.addEventListener('change', () => { S.nm = n.value.replace(/[<>]/g, '').trim().slice(0, 16) || 'Courier'; saveSoon(); });
    c && c.addEventListener('change', () => { S.co = c.value.replace(/[<>]/g, '').trim().slice(0, 24) || COMPANY_DEFAULT; saveSoon(); W.coSign && W.coSign.draw(); });
  },
  shop() {
    const tab = UI.tab.shop || 'outfit', L = lvl();
    let body;
    if (tab === 'up') body = `<div class="grid">${UPGRADES.map(u => { const l = up(u.id), max = l >= u.cost.length, cost = u.cost[l]; return `<div class="card"><div class="sw" style="background:#fff3d6">${u.icon}</div><h3>${u.name}</h3><span style="font-size:13px">${u.desc}</span><span style="font-size:13px"><b>Now:</b> ${l ? u.fx(l) : 'none'}${max ? '' : ` · <b>Next:</b> ${u.fx(l + 1)}`}</span>${max ? '<button class="btn sm ghost" disabled>Maxed</button>' : `<button class="btn sm" data-act="upbuy" data-u="${u.id}" ${S.m < cost ? 'disabled' : ''}>${money(cost)}</button>`}</div>`; }).join('')}</div>`;
    else body = `<div class="grid">${COSMETICS.filter(c => c.t === tab && c.price > 0).map(c => { const own = S.own.cos.includes(c.id), lock = c.lvl > L; const sw = tab === 'paint' ? `<div class="sw" style="background:linear-gradient(135deg,${c.c1},${c.c2})"></div>` : tab === 'outfit' ? `<div class="sw" style="background:linear-gradient(180deg,${c.c1} 60%,${c.c2} 60%)"></div>` : `<div class="sw" style="background:#fff3d6">${tab === 'hat' ? '🎩' : '✨'}</div>`; return `<div class="card ${lock ? 'locked' : ''}">${sw}<h3 style="font-size:15px">${c.name}</h3>${own ? '<button class="btn sm ghost" disabled>Owned</button>' : lock ? `<button class="btn sm ghost" disabled>🔒 Level ${c.lvl}</button>` : `<button class="btn sm" data-act="cbuy" data-c="${c.id}" ${S.m < c.price ? 'disabled' : ''}>${money(c.price)}</button>`}</div>`; }).join('')}</div>`;
    const tabs = `<div class="tabs">${[['outfit', 'Outfits'], ['hat', 'Hats'], ['acc', 'Accessories'], ['paint', 'Vehicle paints'], ['up', 'Company upgrades']].map(([t, l]) => `<button class="tab ${tab === t ? 'on' : ''}" data-act="stab" data-t="${t}">${l}</button>`).join('')}</div>`;
    return wrap(panel(`Shop <span class="pill money" style="font-size:16px;margin-left:8px"><i class="coin"></i><b>${fmt(S.m)}</b></span>`, tabs + body));
  },
  lb() {
    const tab = UI.tab.lb || 'ta';
    const day = d => new Date(d * 86400000).toLocaleDateString();
    const rows = (list, empty) => list.length ? `<table class="lb"><tr><th>#</th><th>Earned</th><th>Deliveries</th><th>Date</th></tr>${list.map((r, i) => `<tr><td>${i + 1}</td><td><b>${money(r[0])}</b></td><td>${r[2] || 0}</td><td>${day(r[1])}</td></tr>`).join('')}</table>` : `<p class="note">${empty}</p>`;
    let body;
    if (tab === 'ta') body = rows(S.lb.ta, 'No Time Attack runs yet. Five minutes, as much cash as you can!');
    else if (tab === 'chaos') body = rows(S.lb.chaos, 'No Chaos Mode shifts yet. Your best shift is saved when you quit to the menu.');
    else if (tab === 'career') body = `<table class="lb">${[['Company', esc(S.co)], ['Level', lvl()], ['Packages delivered', fmt(S.st.del)], ['Total earned', money(S.st.earned)], ['Best single delivery', money(S.st.best)], ['Times knocked over', fmt(S.st.rag)], ['Rubber ducks bonked', fmt(S.st.ducks)], ['Vehicles owned', `${S.own.veh.length}/${VEHICLES.length}`], ['Cosmetics owned', `${S.own.cos.length - 5}/${COSMETICS.length - 5}`], ['Golden packages', `${goldCount()}/25`], ['Best streak now', S.streak || 0], ['Races won', S.st.rival || 0], ['Stunts', fmt(S.st.stunts || 0)], ['Online wins', S.lb.wins], ['Online co-op deliveries', S.lb.coop]].map(([a, b]) => `<tr><td>${a}</td><td><b>${b}</b></td></tr>`).join('')}</table>`;
    else body = `<div class="grid">${ACHIEVEMENTS.map(a => `<div class="card ${S.ach[a.id] ? 'sel' : 'locked'}"><div class="sw" style="background:${S.ach[a.id] ? '#fff3d6' : '#eee'}">${S.ach[a.id] ? a.icon : '🔒'}</div><h3 style="font-size:15px">${a.name}</h3><span style="font-size:13px">${a.desc}</span></div>`).join('')}</div>`;
    const tabs = `<div class="tabs">${[['ta', 'Time Attack'], ['chaos', 'Chaos Mode'], ['career', 'Career stats'], ['ach', `Achievements ${Object.keys(S.ach).length}/${ACHIEVEMENTS.length}`]].map(([t, l]) => `<button class="tab ${tab === t ? 'on' : ''}" data-act="ltab" data-t="${t}">${l}</button>`).join('')}</div>`;
    return wrap(panel('Leaderboards', tabs + body + '<p class="note">Scores are saved on this device.</p>'));
  },
  settings() {
    const s = S.set, q = s.q;
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${s[key] === v ? 'on' : ''}" data-act="set" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
    const sl = (key, label, min, max, step) => `<div class="field"><label>${label} <span id="v_${key}">${Math.round(s[key] * 100)}%</span></label><input type="range" min="${min}" max="${max}" step="${step}" value="${s[key]}" data-slider="${key}"></div>`;
    const body = `<div class="field"><label>Graphics</label>${seg('q', [['auto', `Auto (${PRESETS[G.autoQ].name})`], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']])}</div>
      ${sl('mv', 'Master volume', 0, 1, .05)}${sl('mu', 'Music', 0, 1, .05)}${sl('sx', 'Sound effects', 0, 1, .05)}${sl('sens', 'Camera sensitivity', .3, 2.5, .05)}
      <div class="field"><label>Invert camera up/down</label>${seg('inv', [[0, 'Off'], [1, 'On']])}</div>
      <div class="field"><label>Day and night cycle</label>${seg('dn', [[1, 'On'], [0, 'Always day']])}</div>
      <div class="field"><label>Police chases</label>${seg('police', [[1, 'On'], [0, 'Off']])}</div>
      <div class="field"><label>Blood</label>${seg('blood', [[1, 'On'], [0, 'Off (confetti)']])}</div>
      <div class="field"><label>Camera shake</label>${seg('shake', [[1, 'On'], [0, 'Off']])}</div>
      <div class="field"><label>Chaos events in Free Roam</label>${seg('frc', [[0, 'Off'], [1, 'On']])}</div>
      <div class="field"><label>Show frame rate</label>${seg('fps', [[0, 'Off'], [1, 'On']])}</div>
      <div class="field"><label>Progress</label><div class="row"><button class="btn sm red" data-act="wipe">Reset all progress</button></div></div>`;
    return wrap(panel('Settings', body, `<button class="btn teal" data-act="back">Done</button>`, 'narrow'));
  },
  settingsAfter() {
    for (const r of $$('[data-slider]')) r.addEventListener('input', () => { const k = r.dataset.slider; S.set[k] = +r.value; $('#v_' + k).textContent = Math.round(S.set[k] * 100) + '%'; audioVolumes(); saveSoon(); });
  },
  howto() {
    const pk = PKG_IDS.map(k => `<li><span class="pk-ic" style="background:${PKG[k].col === '#e9f6ff' ? '#3aa0ff' : PKG[k].col}">${PKG[k].icon}</span> <b>${PKG[k].name}</b> (level ${PKG[k].lvl}): ${PKG[k].tip}</li>`).join('');
    const body = `<div class="howto"><h3>The job</h3><p>You work for <b>${esc(S.co)}</b>. Walk to the <b>Job Board</b> at the depot and take jobs. Each package appears on the yellow loading pad. Pick it up, load it into your vehicle (or carry it), and drop it inside the glowing ring at the customer's door. Pay depends on speed, condition, difficulty and the job's bonus challenge.</p>
      <h3>Keyboard and mouse</h3><div class="keys"><kbd>W A S D</kbd><span>Move / drive (arrow keys work too)</span><kbd>Mouse</kbd><span>Look around (click the game to lock the mouse; scroll to zoom)</span><kbd>Space</kbd><span>Jump · handbrake when driving</span><kbd>Shift</kbd><span>Sprint · nitro when driving</span><kbd>E</kbd><span>Interact: enter or exit a vehicle, job board, garage</span><kbd>F</kbd><span>Pick up, drop, load into or unload from your vehicle</span><kbd>R</kbd><span>Reset a stuck vehicle · call your vehicle · get up</span><kbd>Hold F</kbd><span>Aim and throw the parcel you are carrying</span><kbd>Left click</kbd><span>Shoot (buy guns at Ka-Blam Arms, the red shop across from the depot)</span><kbd>Right click</kbd><span>Hold to aim a gun (punch with your fists)</span><kbd>Q · 1–9</kbd><span>Switch weapon (number keys pick a gun while one is out, 0 puts it away)</span><kbd>G</kbd><span>Hide or draw your gun (cops only react to guns they can see)</span><kbd>I</kbd><span>Gun bag: pick which of your guns to hold</span><kbd>T</kbd><span>Reload</span><kbd>H</kbd><span>Horn</span><kbd>1 2 3</kbd><span>Emotes: wave, dance, flop</span><kbd>P</kbd><span>Photo mode (save a picture)</span><kbd>M</kbd><span>Town map (tap it to drop a pin)</span><kbd>V</kbd><span>Garage: swap vehicle from anywhere</span><kbd>Space · C</kbd><span>Helicopter: fly up · fly down (Shift or Ctrl also go down)</span><kbd>Tab</kbd><span>Switch which job is tracked</span><kbd>Esc</kbd><span>Pause</span></div>
      <h3>Touch (iPad and phones)</h3><p>Left thumb: joystick to move or steer (push up for gas, down to brake). Drag anywhere on the right to look. Buttons: <b>JUMP</b> (brake when driving), <b>RUN</b> (horn when driving), <b>E</b> interact, <b>F</b> pick up, <b>R</b> reset, <b>MAP</b>. The <b>II</b> button pauses.</p>
      <h3>Packages</h3><ul style="list-style:none;padding:0;display:flex;flex-direction:column;gap:6px">${pk}</ul>
      <h3>Vehicles</h3><p>Every vehicle handles differently. Open beds and scooters spill packages on hard bumps; vans and trucks are enclosed. Furniture only fits in big vehicles. Buy more in the Garage, including the SkyHopper helicopter: Space climbs, Shift drops, W/S tilt, A/D turn.</p><h3>Police</h3><p>Cops only come after you if one sees what you did. Patrol cars cruise the roads (dark blue on the map). At four stars helicopters join the chase. Shoot them down and they crash in flames.</p>
      <h3>Side gigs</h3><p>Glowing rings around town start extra money-makers: stand or stop in one for a second. <b>🚕 Taxi Fares</b> (in the depot yard, needs a vehicle): five pickups and drop-offs, faster is better. <b>🏁 Street Race</b> (depot yard): drive through every checkpoint for a gold, silver or bronze payout. <b>🎯 Skeet Shooting</b> (the lot behind Ka-Blam Arms, needs a gun): shoot clay discs out of the sky. <b>🗞 Paper Route</b> (Maplewood Homes): press <b>F</b> near each marked house to toss a newspaper, even from your vehicle.</p>
      <h3>Stunts and the playground</h3><p>In the air, <b>W/S</b> flips, <b>A/D</b> spins and <b>Space + A/D</b> barrel-rolls. Flips, spins, air time, drifts, near misses and ragdoll flights build a combo; keep it going and the bonus is paid in cash. Land wheels-down or you wipe out. Trampolines, boost pads, ramps, the <b>Beach Cannon</b> and the construction <b>Catapult</b> (press E) send you flying, sometimes onto rooftops.</p>
      <h3>Special jobs</h3><p><b>VIP</b> parcels pay big but must stay upright. <b>Routes</b> have three stops. <b>Runaway</b> parcels bolt down Mansion Hill. <b>Race</b> jobs pit you against Turbo Totes. Deliveries at night pay 20% more, clean deliveries build a streak, and there are 3 daily challenges and 25 hidden golden packages.</p>
      <h3>Chaos events</h3><p>Every so often something ridiculous happens: low gravity, a windstorm, runaway shopping carts, giant rubber ducks… Watch the banner and adapt.</p>
      <h3>Modes</h3><p><b>Career</b>: open-ended, grow your company. <b>Free Roam</b>: no clocks. <b>Time Attack</b>: five minutes, best total is saved. <b>Chaos Mode</b>: constant events, pay x1.5. <b>Online</b>: up to 4 couriers in co-op or competitive rooms.</p></div>`;
    return wrap(panel('How to play', body));
  },
  pause() {
    const r = G.run;
    return wrap(panel('Paused', `<div class="mm-list" style="width:100%">
      <button class="btn big" data-act="resume">Resume</button>
      <button class="btn" data-act="go" data-s="garage" data-ig="1">Garage (swap vehicle)</button>
      <button class="btn" data-act="photo">📸 Photo mode</button>
      <button class="btn" data-act="go" data-s="settings">Settings</button>
      <button class="btn" data-act="go" data-s="howto">How to play</button>
      <button class="btn" data-act="quit">${NET.active ? 'Leave room' : 'Quit to menu'}</button></div>
      ${r ? `<p class="note">This shift: ${money(r.earned)} from ${r.del} deliveries.</p>` : ''}${DAILY.html()}`, '', 'narrow'));
  },
  board() {
    const jobs = NET.active ? NET.boardJobs() : G.board, act = activeJobs().length, max = maxJobs();
    const rows = jobs.map(j => { const t = PKG[j.type], D = DISTRICTS[j.dest.dist]; return `<div class="card" style="display:grid;grid-template-columns:44px 1fr auto;gap:4px 12px;align-items:center"><span class="pk-ic" style="width:40px;height:40px;font-size:22px;background:${t.col === '#e9f6ff' ? '#3aa0ff' : t.col}">${t.icon}</span><div>${j.vip ? '<span class="jtag vip">VIP</span>' : ''}${j.rush ? '<span class="jtag run">RUSH</span>' : ''}${j.haul ? '<span class="jtag">LONG HAUL</span>' : ''}${j.route ? '<span class="jtag">ROUTE x3</span>' : ''}${j.runaway ? '<span class="jtag run">RUNAWAY</span>' : ''}${j.race ? '<span class="jtag race">RACE</span>' : ''}<b>${esc(t.name)}</b> → ${esc(j.dest.place)}${j.route ? ' + 2 more' : ''} <span style="color:#7b5cff">${'★'.repeat(j.stars)}</span><br><span style="font-size:13px">${esc(j.dest.who)}, ${esc(j.dest.addr)} · ${esc(D.name)} · ${Math.round(j.dist)}m${MODES[G.mode].jobTimers ? ' · ' + mmss(j.tl) : ''}</span><br><span style="font-size:13px;color:#e86f00">Bonus: ${esc(j.chText)}</span></div><div style="text-align:right"><b style="font-size:20px;color:#2a9d50">~${money(j.base)}</b><br><button class="btn sm teal" data-act="take" data-j="${j.id}" ${act >= max ? 'disabled' : ''}>${j.owner ? 'Taken' : 'Take job'}</button></div></div>`; }).join('');
    const how = `<div class="howrow"><span><b>1</b>Take a job here</span><span><b>2</b>The parcel appears on the loading pad (or straight in your vehicle if it fits)</span><span><b>3</b>Pick up with F, load at the back of your vehicle with F</span><span><b>4</b>Drive to the beam of light and stop by the customer</span></div>`;
    return wrap(panel(`Job Board <span style="font-size:15px;margin-left:8px">${act}/${max} active</span>`, `${how}<div style="display:flex;flex-direction:column;gap:10px">${rows || '<p class="note">No jobs right now.</p>'}</div><p class="note">Pay shown is the base rate. Speed, condition and the bonus challenge change the final amount. Higher levels unlock new package types and neighbourhoods.</p>`, `<button class="btn ghost" data-act="back">Close</button>`));
  },
  results(o) {
    const lines = o.lines.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    return wrap(panel(o.title, `<div class="paycard"><div class="big">${money(o.earned)}</div>${o.record ? '<div class="stars">NEW RECORD!</div>' : ''}<div class="lines">${lines}</div>${o.extra || ''}</div>`, o.mp ? `<button class="btn ghost" data-act="mpLeave">Leave room</button><button class="btn" data-act="go" data-s="mp">Back to lobby</button>` : `<button class="btn ghost" data-act="menu">Menu</button>${o.again ? `<button class="btn" data-act="start" data-m="${o.again}">Play again</button>` : ''}`, 'narrow'));
  },
  confirm(o) { return wrap(panel(o.title, `<p>${o.text}</p>`, `<button class="btn ghost" data-act="back">Cancel</button><button class="btn red" data-act="${o.act}">${o.yes}</button>`, 'narrow')); }
};
const ACT = {
  go: d => openScreen(d.s, { inGame: G.playing, fromPause: UI.screen === 'pause' }),
  back() {
    if (UI.screen === 'char' || UI.screen === 'garage') { if (!G.playing) G.menuView = 'fly'; }
    if (G.playing) { if (UI.screen === 'board' || UI.screen === 'guns') closeScreen(); else if (UI.screen === 'pause') closeScreen(); else if (UI.opts.inGame && UI.screen !== 'garage') openScreen('pause'); else if (UI.screen === 'garage' && UI.opts.fromPause) openScreen('pause'); else closeScreen(); }
    else openScreen(UI.screen === 'lobby' ? 'mp' : 'main');
  },
  start: d => { closeScreenSilently(); startGame(d.m); },
  resume: () => closeScreen(),
  photo: () => photoMode(true),
  quit: () => { if (NET.active) NET.leave(false); endGame(true); },
  menu: () => { endGame(false); },
  take: d => { const j = (NET.active ? NET.boardJobs() : G.board).find(x => x.id === +d.j); if (j && acceptJob(j)) { if (!NET.active) renderScreen(); toast(j.autoLoaded ? `Job taken: ${PKG[j.type].name} to ${j.dest.place}. Loaded straight into your ${G.myVehicle.def.name}!` : `Job taken: ${PKG[j.type].name} to ${j.dest.place}. It's on the loading pad!`, 'good', PKG[j.type].icon); } },
  vsel: d => { UI.tab.veh = d.v; renderScreen(); previewVehicle(d.v); },
  vbuy: d => { const v = VEH[d.v]; if (S.m >= v.price && !S.own.veh.includes(v.id) && v.lvl <= lvl()) { S.m -= v.price; S.own.veh.push(v.id); sfx('coin'); toast(`You bought the ${v.name}!`, 'good', '🚚'); if (S.own.veh.length >= 5) achieve('fleet'); if (v.lux) achieve('baller'); if (VEHICLES.every(x => !x.lux || S.own.veh.includes(x.id))) achieve('supercars'); saveNow(); renderScreen(); } },
  vuse: d => { S.veh = d.v; saveNow(); if (G.playing) { swapVehicle(d.v); closeScreen(); } else { renderScreen(); previewVehicle(d.v); } },
  paint: d => { const sel = UI.tab.veh || S.veh; if (!S.own.cos.includes(d.p)) { toast('Buy this paint in the Shop first.', '', '🎨'); return; } S.paint[sel] = d.p; saveNow(); renderScreen(); previewVehicle(sel); if (G.playing && G.myVehicle && G.myVehicle.def.id === sel) swapVehicle(sel, true); },
  ctab: d => { UI.tab.char = d.t; renderScreen(); },
  wear: d => { const c = COS[d.c]; if (!S.own.cos.includes(c.id)) { UI.tab.shop = c.t; openScreen('shop', UI.opts); return; } S.look[{ outfit: 'o', hat: 'h', acc: 'a' }[c.t]] = c.id; saveNow(); applyLook(); renderScreen(); },
  skin: d => { S.look.sk = +d.i; saveNow(); applyLook(); renderScreen(); },
  stab: d => { UI.tab.shop = d.t; renderScreen(); },
  cbuy: d => { const c = COS[d.c]; if (S.m >= c.price && !S.own.cos.includes(c.id) && c.lvl <= lvl()) { S.m -= c.price; S.own.cos.push(c.id); sfx('coin'); toast(`Bought ${c.name}! Equip it in ${c.t === 'paint' ? 'the Garage' : 'Character'}.`, 'good', '🛍'); if (S.own.cos.length - 5 >= 12) achieve('fashion'); saveNow(); renderScreen(); } },
  upbuy: d => { const u = UPGRADES.find(x => x.id === d.u), l = up(u.id), c = u.cost[l]; if (c && S.m >= c) { S.m -= c; S.up[u.id] = l + 1; sfx('coin'); toast(`${u.name}: ${u.fx(l + 1)}`, 'good', u.icon); saveNow(); renderScreen(); } },
  ltab: d => { UI.tab.lb = d.t; renderScreen(); },
  set: d => { const k = d.k, v = isNaN(+d.v) ? d.v : +d.v; S.set[k] = v; if (k === 'q') applyQuality(v); if (k === 'frc' && G.mode === 'free') { CHAOS.next = 0; } saveNow(); renderScreen(); },
  wipe: () => openScreen('confirm', { title: 'Reset all progress?', text: 'This deletes your money, levels, vehicles, cosmetics, achievements and records on this device. It cannot be undone.', yes: 'Reset everything', act: 'wipeYes' }),
  wipeYes: () => { const set = S.set; S = freshSave(); S.set = set; saveNow(); applyLook(); W.coSign && W.coSign.draw(); toast('Progress reset.', '', '🧹'); openScreen('main'); },
  mpCreate: d => NET.create(d.m), mpJoin: () => NET.join(($('#inCode') || {}).value || ''), mpStart: () => NET.start(), mpLeave: () => NET.leave(true), mpMode: d => NET.setMode(d.m), mpCopy: () => NET.copy(), mpRetry: () => NET.probe(true)
};
function closeScreenSilently() { UI.screen = null; $('#menu').innerHTML = ''; }
function initUI() {
  $('#menu').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    audioInit(); const f = ACT[b.dataset.act]; if (f) f(b.dataset);
  });
  $('#hJobs').addEventListener('click', e => { const el = e.target.closest('[data-j]'); if (!el) return; const j = activeJobs().find(x => x.id === +el.dataset.j); if (j) { G.track = j; HUD.jobsKey = ''; sfx('ui'); } });
  $('#hPause').addEventListener('click', () => { if (G.playing) openScreen('pause'); });
  $('#hMap').addEventListener('click', () => { if (G.playing) toggleMap(true); });
  $('#hMapBtn').addEventListener('click', e => { e.stopPropagation(); if (G.playing) { sfx('ui'); toggleMap(true); } });
  $('#hGarBtn').addEventListener('click', e => { e.stopPropagation(); if (G.playing && !UI.screen) { sfx('ui'); openGarage(); } });
  $('#bigMapClose').addEventListener('click', () => toggleMap(false));
  $('#bigMapC').addEventListener('click', e => { const cv = $('#bigMapC'), r = cv.getBoundingClientRect(), b = parseFloat(getComputedStyle(cv).borderLeftWidth) || 0; const fx = (e.clientX - r.left - b) / (r.width - b * 2), fz = (e.clientY - r.top - b) / (r.height - b * 2); setPin(fx * 600 - 300, fz * 600 - 300); drawBigMap(); });
  bus.on('key', code => {
    if (PHOTO.on) return;
    if (code === 'KeyP' && G.playing && !UI.screen) { photoMode(true); return; }
    if (!G.playing) { if (code === 'Escape' && UI.screen && UI.screen !== 'main') ACT.back(); return; }
    if (code === 'Escape') { if (!$('#bigMap').hidden) toggleMap(false); else if (UI.screen) ACT.back(); else openScreen('pause'); }
    if (code === 'KeyM' && !UI.screen) toggleMap();
    if (code === 'KeyV' && !UI.screen && $('#bigMap').hidden) openGarage();
    if (code === 'Tab' && !UI.screen) { const a = activeJobs(); if (a.length) { G.track = a[(a.indexOf(G.track) + 1) % a.length]; HUD.jobsKey = ''; sfx('ui'); } }
  });
}
function applyLook() {
  if (G.player) setLook(G.player.rig, S.look);
  if (G.preview && G.preview.rig) setLook(G.preview.rig, S.look);
}
// showroom previews for the garage and character screens (on the menu)
function turntable(on) {
  if (!G.turn) {
    const g = new T.Group(); g.position.set(W.show.x, 0, W.show.z);
    const a = new T.Mesh(cylGeo(40), M({ color: 0xffd23f })); a.scale.set(4.6, .3, 4.6); a.position.y = .15; a.receiveShadow = true; g.add(a);
    const b = new T.Mesh(torusGeo(4.6, .16), M({ color: 0xff8a1f })); b.rotation.x = Math.PI / 2; b.position.y = .3; g.add(b);
    G.turn = g;
  }
  if (on && !G.turn.parent) G.scene.add(G.turn); if (!on && G.turn.parent) G.scene.remove(G.turn);
}
function previewVehicle(id) {
  const pv = G.preview || (G.preview = {});
  if (pv.veh) { G.scene.remove(pv.veh.group); pv.veh = null; }
  if (!id) return;
  const m = vehicleModel(VEH[id], S.paint[id]); m.group.position.set(W.show.x, .32, W.show.z); G.scene.add(m.group); pv.veh = m; turntable(true);
}
function previewChar(on) {
  const pv = G.preview || (G.preview = {});
  if (!pv.rig) { pv.rig = makeRig(S.look); pv.rig.root.position.set(W.show.x, .32, W.show.z); }
  if (on) turntable(true);
  if (on && !pv.rig.root.parent) G.scene.add(pv.rig.root);
  if (!on && pv.rig.root.parent) G.scene.remove(pv.rig.root);
}

// the garage opens from anywhere while playing (V or the GARAGE button); a swapped vehicle is delivered next to you
function openGarage() {
  if (!G.playing || PHOTO.on) return;
  if (G.player && G.player.state === 'drive' && G.myVehicle && G.myVehicle.def.fly && !G.myVehicle.grounded) { toast('Land first, then open the garage.', '', '🚁'); return; }
  openScreen('garage', { inGame: true });
}
