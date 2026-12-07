// In-game HUD (HTML, rebuilt only when its text changes), the match summary screen and the menu backdrop.
const hudEl = $('#hud');
let hudKey = '', hudT = 0, chatOpen = false;
const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; };
function hudUpdate(dt) {
  cdTick(dt);
  hudT -= dt; if (hudT > 0) return; hudT = .1;
  if (G.screen !== 'game' || !G.level) { if (hudKey) { hudEl.innerHTML = ''; hudKey = ''; } return; }
  const M = G.match, s = G.s || {}, me = G.me, inMg = !!G.mg;
  const parts = [];
  // top left: live scoreboard
  const useRs = inMg && s.phase !== 'intro';
  if (M && M.teams) {
    const ts = inMg ? [0, 1].map(t => G.players.filter(p => p.team === t).reduce((a, p) => a + p.rs, 0)) : M.teamScore;
    parts.push(`<div class="sb teams">${[0, 1].map(t => `<div class="sbr" style="--c:${TEAM_COLS[t]}"><i></i><b>${TEAM_NAMES[t]}</b><em>${fmt(ts[t])}</em></div>`).join('')}${inMg ? '' : '<small>rounds won</small>'}</div>`);
  } else if (M && M.mode !== 'endless' && M.mode !== 'free') {
    const order = G.players.slice().sort((a, b) => useRs ? b.rs - a.rs : b.score - a.score);
    parts.push(`<div class="sb">${order.map((p, i) => `<div class="sbr ${p.local ? 'me' : ''} ${p.out ? 'out' : ''}" style="--c:${p.col}"><span>${i + 1}</span><i></i><b>${esc(p.name)}</b><em>${fmt(useRs ? p.rs : p.score)}</em></div>`).join('')}<small>${useRs ? (G.mg.scoreLabel || 'this round') : 'Mayhem Points'}</small></div>`);
  }
  // top centre: clocks
  let clock = '';
  if (M && M.mode === 'endless' && G.endless) { const E = G.endless; clock = `<div class="clk end"><span class="hearts">${'<i class="hrt"></i>'.repeat(Math.max(0, E.hearts))}${'<i class="hrt off"></i>'.repeat(Math.max(0, 3 - E.hearts))}</span><b>${mmss(E.t)}</b><small>Level ${E.lvl + 1} · ${fmt(E.score)} pts</small></div>`; }
  else if (inMg) { const tl = s.phase === 'play' ? s.time : s.phase === 'count' || s.phase === 'intro' ? G.mg.dur : 0; clock = `<div class="clk ${s.phase === 'play' && tl <= 10 ? 'hot' : ''}"><b>${G.mg.noTimer ? '' : mmss(tl)}</b><small>${esc(G.mg.name)}</small></div>`; }
  else if (G.roam === 'mayhem') clock = `<div class="clk"><b>${mmss(M ? M.clock : 0)}</b><small>Next challenge in ${Math.max(0, Math.ceil(G.roamT || 0))}</small></div>`;
  else if (G.roam === 'free') clock = `<div class="clk"><b>Free Roam</b><small>Secrets ${Object.keys(S.secrets).length}/${SECRETS.length} · <i class="buck"></i>${fmt(S.bucks)}</small></div>`;
  if (M && M.mode === 'mayhem' && inMg) clock += `<div class="clk2">Mall closes in ${mmss(M.clock)}</div>`;
  if (G.events.length) clock += `<div class="evs">${G.events.map(e => `<span style="--c:${e.def.col}">${esc(e.def.name)} <b>${Math.max(0, Math.ceil(e.left))}</b></span>`).join('')}</div>`;
  if (G.doubleT > 0) clock += '<div class="evs"><span style="--c:#ffd23f">DOUBLE POINTS</span></div>';
  parts.push(`<div class="tc">${clock}</div>`);
  // top right: menu and chat
  parts.push(`<div class="tr"><button class="hbtn" data-h="chat" aria-label="Quick chat">💬</button><button class="hbtn" data-h="pause" aria-label="Menu">II</button></div>`);
  if (chatOpen) parts.push(`<div class="qcm">${CHATS.map((c, i) => `<button class="chipb" data-h="say" data-i="${i}">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}${esc(c)}</button>`).join('')}</div>`);
  // bottom: what E does right now, or spectating
  let prompt = '';
  if (me && me.out && inMg && s.phase === 'play') { const sp = G.spectate && !G.spectate.out ? G.spectate : null; prompt = `<div class="spec">You're out! Spectating <b>${sp ? esc(sp.name) : 'the action'}</b><button class="hbtn sm" data-h="spec">Next ▸</button></div>`; }
  else if (G.roam && me && !me.out) {
    let l = '';
    if (me.hold && me.hold.k === 'cart') l = 'Let go of the cart';
    else if (ROAM.padNear) l = `Practise ${MGS[ROAM.padNear.mg] ? MGS[ROAM.padNear.mg].name : ''}`;
    else if (ROAM.cartNear) l = 'Grab the cart';
    else if (ROAM.spotNear) l = ROAM.spotNear.label;
    if (l) prompt = `<div class="prm"><kbd>${G.touch ? 'GRAB' : 'E'}</kbd>${esc(l)}</div>`;
  } else if (inMg && G.mg.prompt && me && !me.out && s.phase === 'play') { const l = G.mg.prompt(G, me); if (l) prompt = `<div class="prm"><kbd>${G.touch ? esc(G.mg.actLabel || 'GRAB') : 'E'}</kbd>${esc(l)}</div>`; }
  if (G.spectator) prompt = `<div class="spec">Watching this round. You'll join the next one!</div>`;
  parts.push(prompt);
  const html = parts.join('');
  if (html !== hudKey) { hudKey = html; hudEl.innerHTML = html; }
  if (G.touch) { const b = $('#bAct'); const lbl = G.roam ? 'GRAB' : (G.mg && G.mg.actLabel) || 'GRAB'; if (b.textContent !== lbl) b.textContent = lbl; }
}
// the big countdown before each round (3-2-1-GO) and before the next challenge in Mayhem Mode (5..1).
// It lives in its own element so HUD redraws never restart its animations.
const cdEl = document.createElement('div'); cdEl.id = 'cd'; document.body.appendChild(cdEl);
const CD_COLS = ['#3fe0b0', '#ffd23f', '#ff9a2e', '#ff5fa2', '#3d8bff', '#8a5cff'];
let cdKey = '', cdGoT = 0;
function cdShow(key, txt, col, top, sub, go) {
  cdKey = key; cdEl.style.setProperty('--c', col);
  cdEl.innerHTML = `<div class="cd-bg"></div><div class="cd-rays"></div>${go ? '' : '<div class="cd-ring"></div>'}<div class="cd-wave"></div><div class="cd-wave w2"></div><div class="cd-txt"><div class="cd-top">${esc(top)}</div><div class="cd-num ${go ? 'go' : ''}">${esc(txt)}</div>${sub ? `<div class="cd-sub">${esc(sub)}</div>` : ''}</div>`;
  cdEl.className = 'on' + (go ? ' go' : '');
}
function cdHide() { if (!cdKey) return; cdKey = ''; cdEl.className = ''; cdEl.innerHTML = ''; }
function cdTick(dt) {
  if (cdKey === 'go') { cdGoT -= dt; if (cdGoT <= 0 || G.screen !== 'game') cdHide(); return; }
  const s = G.s || {};
  let n = 0, kind = '', top = '', sub = '';
  if (G.screen === 'game' && G.mg && s.phase === 'count') { n = Math.max(1, Math.ceil(s.t)); kind = 'r'; top = 'GET READY!'; sub = G.mg.name; }
  else if (G.screen === 'game' && G.roam === 'mayhem' && G.match && G.roamT > 0 && G.roamT <= 5) { n = Math.ceil(G.roamT); kind = 'm'; top = 'NEXT CHALLENGE IN'; sub = 'Grab what you can!'; }
  if (!n) { cdHide(); return; }
  const key = kind + n; if (key === cdKey) return;
  cdShow(key, String(n), CD_COLS[Math.min(n, 5)], top, sub);
  sfx('beep', { p: n === 1 ? 1.5 : n === 2 ? 1.25 : 1 }); sfx('bonk', { p: .6 + (5 - n) * .08 });
  shake(.12 + (n === 1 ? .1 : 0));
}
bus.on('go', () => { cdShow('go', 'GO!', '#3fe0b0', '', '', true); cdGoT = .95; sfx('cheer'); shake(.35); });
hudEl.addEventListener('click', e => {
  const b = e.target.closest('[data-h]'); if (!b) return; AU.init();
  const h = b.dataset.h;
  if (h === 'pause') togglePause(true);
  else if (h === 'chat') { chatOpen = !chatOpen; hudT = 0; sfx('ui'); }
  else if (h === 'say') { sendChat(+b.dataset.i); chatOpen = false; hudT = 0; }
  else if (h === 'spec') nextSpectate();
});
function nextSpectate() {
  const alive_ = G.players.filter(p => !p.out && !p.local); if (!alive_.length) return;
  const i = alive_.indexOf(G.spectate); G.spectate = alive_[(i + 1) % alive_.length]; hudT = 0;
}
bus.on('key', (code, e) => {
  if (G.screen !== 'game') return;
  if (code === 'Escape' || code === 'KeyP') { togglePause(); return; }
  if (G.paused) return;
  const n = /^Digit(\d)$/.exec(code); if (n && +n[1] >= 1 && +n[1] <= 9) { sendChat(+n[1] - 1); chatOpen = false; hudT = 0; }
  if (code === 'KeyT') { chatOpen = !chatOpen; hudT = 0; }
  if (code === 'KeyQ' && G.me && G.me.out) nextSpectate();
});
// ---- the end-of-match summary: podium, awards, highlights, rewards ----
function showSummary(sum) {
  hideIntro(); hideResults(); togglePause(false);
  MUSIC.play(sum.won ? 'win' : 'menu');
  setScreen('summary');
  // podium characters dance
  const tick = () => { if (G.screen !== 'summary') return; $$('#ui canvas[data-look]').forEach((cv, i) => portrait(cv, JSON.parse(cv.dataset.look), cv.dataset.col, cv.dataset.pose || 'idle', G.t + i)); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  if (sum.won) { sfx('win'); setTimeout(() => sfx('fanfare'), 500); } else sfx('ding');
}
function summaryHtml(sum) {
  if (!sum) return panel('Match over', '<p>No match.</p>', btn('toMenu', 'Menu', 'big pink'));
  const T = sum.teamScore && sum.teamWin != null && sum.order.some(o => o.team >= 0);
  const top = sum.order.slice(0, 3);
  const podOrder = [top[1], top[0], top[2]].filter(Boolean);
  const vic = id => { const o = sum.order.find(x => x.id === id); return o && o.local ? (S.look.victory || 'v_jump').slice(2) : 'cheer'; };
  const title = sum.mode === 'endless' ? `You survived! ${fmt(sum.order[0] ? sum.order[0].score : 0)} points` : T ? (sum.teamWin < 0 ? "It's a draw!" : `${TEAM_NAMES[sum.teamWin]} wins!`) : sum.won ? 'YOU WIN!' : `You came ${ord(sum.place)}`;
  const pod = sum.mode === 'endless' ? '' : `<div class="podium">${podOrder.map(o => { const pl = sum.order.indexOf(o) + 1; return `<div class="pod p${pl}"><canvas ${lookAttr(o.look || {}, o.col, pl === 1 ? vic(o.id) : pl === 2 ? 'cheer' : 'idle')}></canvas><b>${esc(o.name)}</b><div class="step"><span>${pl}</span><em>${fmt(o.score)}</em></div></div>`; }).join('')}</div>`;
  const rest = sum.mode === 'endless' ? '' : `<div class="rest">${sum.order.map((o, i) => `<div class="rr ${o.local ? 'me' : ''}"><span class="pl">${i + 1}</span><i style="background:${T ? TEAM_COLS[o.team] : o.col}"></i><b>${esc(o.name)}</b><span class="hl">${esc(o.hl || '')}</span><em>${fmt(o.score)}</em></div>`).join('')}</div>`;
  const aw = sum.awards && sum.awards.length ? `<h3>Awards</h3><div class="awards">${sum.awards.map((a, i) => `<div class="aw" style="--c:${a.col || '#ff5fa2'};--d:${i * .15}s"><canvas class="mini" ${lookAttr(a.look || {}, a.col || '#888')}></canvas><div><b>${esc(a.name)}</b><span>${esc(a.who)}</span><small>${esc(a.line)}</small></div></div>`).join('')}</div>` : '';
  const rw = sum.xp ? `<div class="rewards"><span>+${fmt(sum.xp)} XP</span><span><i class="buck"></i>+${fmt(sum.bucks)}</span>${sum.rank === 1 ? '<span class="pb">New personal best!</span>' : ''}${sum.dailyBest ? '<span class="pb">Best today!</span>' : ''}</div>` : '';
  const L = levelOf(S.xp);
  const en = sum.endless ? `<div class="stats en"><div><span>Survived</span><b>${mmss(sum.endless.t)}</b></div><div><span>Chaos level</span><b>${sum.endless.lvl}</b></div><div><span>Coins</span><b>${sum.endless.coins}</b></div><div><span>Best ever</span><b>${fmt(S.st.endlessbest || 0)}</b></div></div>` : '';
  return `<div class="scr sum"><div class="panel wide"><div class="ph"><h2 class="${sum.won ? 'win' : ''}">${esc(title)}</h2></div><div class="pb">${pod}${en}${rw}<div class="xpline">Level ${L.lvl}<span class="xpb"><i style="width:${L.into / L.need * 100}%"></i></span></div>${aw}${rest}</div>
    <div class="pf">${btn('toMenu', G.online ? 'Back to room' : 'Menu', 'ghost')}${sum.mode !== 'daily' && sum.mode !== 'endless' ? btn('rematch', G.online && NET.id !== NET.hostId ? 'Ask for rematch' : 'Rematch', 'big pink') : sum.mode === 'endless' ? btn('rematch', 'Try again', 'big pink') : ''}</div></div></div>`;
}
const ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
// behind the menus: a slow fly-over of the mall with a few shoppers wandering about
function menuScene() {
  if (!MALL) MALL = buildMall(1);
  G.level = MALL; G.mg = null; G.roam = false; G.ents = []; G.events = []; G.dark = 0; G.grav = 1; G.slip = false; G.flood = false; G.conveyor = null; G.endless = null; G.s = { phase: 'play' }; G.spectator = false;
  if (!G.online) G.host = true;
  G.players = []; G.me = null;
  for (let i = 0; i < 6; i++) { const sp = MALL.spawns[i % MALL.spawns.length]; const p = makePlayer({ id: 200 + i, name: BOT_NAMES[i], bot: true, look: BOT_LOOKS(), col: PLAYER_COLS[i] }); p.x = sp[0] + R() * 4; p.y = sp[1] + R() * 4; p.stats = { shoves: 0, shoved: 0, falls: 0, golds: 0, jumps: 0, coins: 0, mgwins: 0 }; G.players.push(p); }
  G.menuCam = { a: R() * TAU };
  G.camFocus = null; G.camFixed = [MALL.w * .4, MALL.h * .5]; G.camSnap = true;
}
