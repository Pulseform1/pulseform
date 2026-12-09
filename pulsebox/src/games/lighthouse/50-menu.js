/* ---------- the title, the map of nights, the shop, and what happens at dawn ---------- */
const SAVE = { night: 1, stars: {}, salv: 0, up: {}, endless: 10, day: '', dayBest: 0 };
try { Object.assign(SAVE, JSON.parse(localStorage.getItem('pbx-lighthouse') || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem('pbx-lighthouse', JSON.stringify(SAVE)); } catch (e) {} };
const today = () => { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };
let daily = false;
function scr(id) { ['sTitle', 'sMap', 'sLobby', 'sResult', 'sHow'].forEach(s => { $(s).hidden = s !== id; }); $('hud').hidden = !!id; $('pause').hidden = true; if (id) { mode = id === 'sResult' ? 'done' : 'menu'; if (document.pointerLockElement) document.exitPointerLock(); } }
function showTitle(msg) { scr('sTitle'); $('tMsg').textContent = msg || ''; if (!N || N.done || msg) { N = newNight(3, 77, [1], {}); N.demo = true; } }
function showMap() { scr('sMap'); mapDraw(); }
function mapDraw() {
  if ($('sMap').hidden) return; const on = MP.online(), can = !on || MP.isHost();
  $('mapSub').textContent = on ? `Room ${MP.code} · ${roster.map(r => r.name).join(', ')} · ` + (can ? 'you pick the night' : 'the host picks the night') : 'Alone in the tower. Pick a night.';
  $('nights').innerHTML = NIGHTS.map((n, i) => { const open = i + 1 <= SAVE.night, st = SAVE.stars[i + 1] || 0; return `<button class="night" data-n="${i + 1}" ${open && can ? '' : 'disabled'}><b>${i + 1}</b><span>${open ? n.n : 'Locked'}</span><i>${open ? '★'.repeat(st) + '☆'.repeat(3 - st) : ''}</i></button>`; }).join('');
  document.querySelectorAll('.night').forEach(b => b.onclick = () => { daily = false; hostNight(+b.dataset.n); });
  $('bEndless').disabled = SAVE.night <= 10 || !can; $('bEndless').textContent = SAVE.night > 10 ? `Endless: night ${SAVE.endless + 1}` : 'Endless (clear night 10)';
  $('bDaily').disabled = !can || SAVE.night < 4; $('bDaily').textContent = SAVE.night < 4 ? "Tonight's storm (clear night 3)" : "Tonight's storm" + (SAVE.day === String(today()) ? ` · best ${SAVE.dayBest}` : '');
  $('salv').textContent = SAVE.salv;
  $('ups').innerHTML = UPS.map(u => { const l = SAVE.up[u.k] || 0, max = u.max || 3, c = UPCOST[l]; return `<button class="up" data-k="${u.k}" ${l >= max || SAVE.salv < c ? 'disabled' : ''}><b>${u.n}</b><span>${u.d}</span><i>${'●'.repeat(l)}${'○'.repeat(max - l)} ${l >= max ? 'full' : c + ' salvage'}</i></button>`; }).join('');
  document.querySelectorAll('.up').forEach(b => b.onclick = () => { const k = b.dataset.k, l = SAVE.up[k] || 0; if (SAVE.salv >= UPCOST[l]) { SAVE.salv -= UPCOST[l]; SAVE.up[k] = l + 1; persist(); tone(660, .2, 'triangle', .1, 300); mapDraw(); } });
}
function lobbyDraw() {
  if ($('sLobby').hidden) return; const on = MP.online(), ps = MP.players();
  $('lobIn').hidden = !on; $('lobOut').hidden = on; if (!on) return;
  $('lobCode').textContent = MP.code; $('lobList').innerHTML = ps.map((p, i) => `<li>${p.name}${p.id === MP.id ? ' (you)' : ''} · ${['lamp room', 'ground floor', 'basement'][i] || ''}</li>`).join('');
  $('bStart').hidden = !MP.isHost(); $('lobWait').hidden = MP.isHost();
}
function beginPlay() {
  scr(null); mode = 'play'; const p = N.pl[ME.id]; ME.floor = p ? p.floor : 2; ME.a = N.lanes[0]; ME.pitch = -.1; ME.x = Math.cos(ME.a) * 2.2; ME.z = Math.sin(ME.a) * 2.2; holdK = null; cur = null; dispS = {}; crD = 135; toasts = []; drawToasts(); outEv = []; shownAng = N.ang = N.want = ME.a;
  const C = NIGHTS[Math.min(N.n, 10) - 1]; $('intro').hidden = false; introT = 6; $('intro').innerHTML = `<h2>${N.n > 10 ? 'Endless · night ' + N.n : 'Night ' + N.n}</h2><h3>${N.n > 10 ? 'It does not sleep' : C.n}</h3><p>${C.tip}</p><p class="role">${N.P === 1 ? 'You are alone: coal comes up by itself.' : 'Your post: ' + ['the basement. Dig coal and send it up the chute.', 'the ground floor. Shovel coal into the dumbwaiter and pull the rope.', 'the lamp room. Take the wheel and keep the lamp fed.'][ME.floor]}</p>`;
  $('pause').hidden = TOUCH; $('pauseMsg').textContent = 'Click to take your post'; $('pings').hidden = !MP.online();
}
function showResult() {
  const d = N.done, C = NIGHTS[Math.min(N.n, 10) - 1]; let earn = 0, stars = 0;
  if (d.win) { stars = N.saved >= N.total ? 3 : N.saved > N.need ? 2 : 1; earn = N.salv + N.hp * 2; if (N.n <= 10 && !daily) { SAVE.stars[N.n] = Math.max(SAVE.stars[N.n] || 0, stars); SAVE.night = Math.max(SAVE.night, N.n + 1); } else if (!daily) SAVE.endless = Math.max(SAVE.endless, N.n); } else earn = Math.floor(N.salv / 2);
  if (daily) { const sc = N.saved * 100 + N.hp * 10 + N.crewUp * 20; if (SAVE.day !== String(today()) || sc > SAVE.dayBest) { SAVE.day = String(today()); SAVE.dayBest = sc; } }
  SAVE.salv += earn; persist(); scr('sResult'); const can = !MP.online() || MP.isHost();
  $('rTitle').textContent = d.win ? (N.n === 10 ? 'The sun is up. It went home.' : 'Dawn') : 'The light went out'; $('rWhy').textContent = d.why;
  $('rStats').innerHTML = `<div>Ships home <b>${N.saved} of ${N.total}</b></div><div>Ships lost <b>${N.lost}</b></div><div>Tower strength left <b>${N.hp}</b></div>${N.crew ? `<div>Sailors rescued <b>${N.crewUp} of ${N.crew}</b></div>` : ''}<div>Salvage earned <b>+${earn}</b></div><div class="stars">${d.win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : ''}</div>`;
  $('bNext').hidden = !d.win || !can || daily || N.n === 10; $('bNext').textContent = N.n >= 10 ? 'Next endless night' : `Night ${N.n + 1}: ${(NIGHTS[N.n] || {}).n || ''}`; $('bRetry').hidden = !can; $('bRetry').textContent = d.win ? 'Play this night again' : 'Try again'; $('rWait').hidden = can;
}
function boot() {
  buildWorld($('cv')); bindInput($('cv')); netSetup();
  const fit = () => { G.ren.setSize(innerWidth, innerHeight, false); G.cam.aspect = innerWidth / innerHeight; G.cam.updateProjectionMatrix(); }; addEventListener('resize', fit); fit(); G.fit = fit;
  $('bSolo').onclick = () => { audio(); if (MP.online()) MP.leave(); ME.id = 1; isHost = true; roster = [{ id: 1, name: ME.name, col: '#ffd23f' }]; showMap(); };
  $('bFriends').onclick = () => { audio(); scr('sLobby'); $('lobName').value = MP.name === 'You' ? '' : MP.name; lobbyDraw(); };
  $('bHow').onclick = () => scr('sHow'); $('bHowBack').onclick = () => showTitle();
  const nm = () => { MP.setName($('lobName').value || 'Keeper'); ME.name = MP.name; };
  $('bCreate').onclick = () => { nm(); MP.create(); }; $('bJoin').onclick = () => { nm(); MP.join($('lobCodeIn').value); };
  $('bStart').onclick = () => MP.start(); $('bLobBack').onclick = () => { MP.leave(); showTitle(); }; $('bMapBack').onclick = () => { if (MP.online()) MP.leave(); showTitle(); };
  $('bEndless').onclick = () => { daily = false; hostNight(SAVE.endless + 1); }; $('bDaily').onclick = () => { daily = true; const d = today(); hostNight(4 + d % 7, d); };
  $('bNext').onclick = () => hostNight(N.n + 1); $('bRetry').onclick = () => hostNight(N.n, daily ? today() : 0); $('bMap').onclick = () => { if (MP.online() && MP.isHost()) MP.send({ t: 'map' }); showMap(); };
  $('bQuit').onclick = () => { if (MP.online()) MP.leave(); N = null; showTitle(); }; $('pause').addEventListener('click', e => { if (e.target.id !== 'bQuit' && mode === 'play') $('cv').requestPointerLock(); });
  showTitle(); if (MP.autoRoom) { scr('sLobby'); MP.show(); }
  let last = performance.now(), fn = 0, fs = 0, scale = 1;
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now;
    if (mode === 'menu' || (mode === 'done' && N)) attract(dt); else frame(dt);
    hud(dt); netFrame(dt);
    fn++; fs += dt; if (fn >= 40) { const fps = fn / fs; fn = fs = 0; const was = scale; if (fps < 36 && scale > .55) scale = Math.max(.55, scale - .1); else if (fps > 56 && scale < 1) scale = Math.min(1, scale + .05); if (scale !== was) { G.ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * scale); fit(); } LH.fps = Math.round(fps); LH.scale = scale; }
  };
  requestAnimationFrame(loop);
}
// behind the menus: the tower from outside, its beam going round
function attract(dt) {
  tNow += dt; if (!N) return; if (N.demo) { N.want = tNow * .35; N.fuel = 80; N.cr.d = 70 + Math.sin(tNow * .1) * 30; N.cr.a = tNow * .35 - 1.2 + Math.sin(tNow * .23) * 1.4; stepNight(N, dt); N.ev.length = 0; N.hp = 8; N.t = 10; N.done = null; }
  const f = ME.floor; ME.floor = 2; G.skip = true; render(dt, {}, false); G.skip = false; ME.floor = f;
  const a = tNow * .06 + 1, cam = G.cam; cam.position.set(Math.cos(a) * 40, 27 + Math.sin(tNow * .1) * 3, Math.sin(a) * 40); cam.lookAt(0, 22, 0); G.amb.intensity = .75; G.floors[2].visible = true; G.out.visible = true; G.lamp.intensity = 1.2; G.ren.render(G.sc, cam);
}
const LH = window.LH = { get N() { return N; }, ME, SAVE, start: (n, seed, fake) => hostNight(n, seed, fake), act: k => doAct(k), hold: k => setHold(k), go: f => goFloor(f), get mode() { return mode; }, fps: 0, scale: 1 };
boot();
