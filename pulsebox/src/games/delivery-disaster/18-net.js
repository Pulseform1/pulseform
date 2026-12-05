// Online play: a WebSocket to the DeliveryRoom Durable Object (delivery-rooms.js) at /api/delivery/ws.
// Each client simulates its own courier, vehicle and the packages it holds or last touched; the room relays states
// ~12 times a second, owns the job list and pays for deliveries. Remote couriers are interpolated 120 ms behind.
const NET = {
  ws: null, active: false, avail: null, status: '', id: null, code: '', room: null, host: false, offset: 0, remotes: new Map(), jobs: new Map(),
  sendT: 0, refillT: 0, pending: new Map(), lastErr: '', connecting: false,
  url() { const q = QS.get('mpserver'); if (q) return q; if (!/^https?:$/.test(location.protocol)) return null; if (location.protocol === 'https:' && !/(^|\.)pulseform\.org$/.test(location.hostname) && /\.workers\.dev$/.test(location.hostname)) return 'wss://box.pulseform.org/api/delivery/ws'; return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/delivery/ws'; },
  serverNow() { return Date.now() + this.offset; },
  remoteList() { return this._list || (this._list = []); },
  async probe(rerender) {
    const u = this.url();
    if (!u) { this.avail = false; this.status = 'This copy of the game is not running on the Pulsebox server.'; if (rerender && UI.screen === 'mp') renderScreen(); return; }
    try { const r = await fetch(u.replace(/^ws/, 'http'), { cache: 'no-store' }); const j = await r.json().catch(() => ({})); this.avail = r.ok && j.ok === true; this.status = this.avail ? '' : 'The multiplayer server did not answer.'; }
    catch (e) { this.avail = false; this.status = 'The multiplayer server could not be reached.'; }
    if (UI.screen === 'mp') renderScreen();
  },
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); },
  connect(q, hello) {
    const u = this.url(); if (!u) return;
    this.close(); this.connecting = true; this.lastErr = ''; if (UI.screen === 'mp') renderScreen();
    let ws;
    try { ws = new WebSocket(u + q); } catch (e) { this.connecting = false; this.lastErr = 'Could not connect.'; renderScreen(); return; }
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify(Object.assign({ t: 'hello', name: S.nm, look: S.look, v: 1 }, hello)));
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } this.on(m); };
    ws.onclose = () => { if (this.ws !== ws) return; const was = this.active; this.reset(); if (was) { toast('Disconnected from the room.', 'bad', '🔌'); if (G.playing) stopPlay(); openScreen('mp'); } else if (UI.screen === 'mp') renderScreen(); };
    ws.onerror = () => { if (this.ws === ws && !this.active) { this.lastErr = 'Could not connect to the multiplayer server.'; } };
  },
  create(mode, dur) { this.connect('?create=1', { mode: mode === 'comp' ? 'comp' : 'coop', dur: dur || (QS.get('mpdur') ? +QS.get('mpdur') : undefined) }); },
  join(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (code.length !== 6) { this.lastErr = 'Room codes have six characters.'; renderScreen(); return; } this.connect('?code=' + code, {}); },
  close() { if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch (e) {} } },
  leave(toMenu) { const playing = G.playing; this.close(); this.reset(); if (playing) stopPlay(); if (toMenu !== false) openScreen('mp'); },
  reset() {
    this.active = false; this.connecting = false; this.id = null; this.room = null; this.code = ''; this.host = false;
    for (const r of this.remotes.values()) this.dropRemote(r);
    this.remotes.clear(); this.jobs.clear(); this.pending.clear(); this._list = [];
  },
  start() { if (this.host) this.send({ t: this.room && this.room.phase === 'ended' ? 'again' : 'start' }); if (this.room && this.room.phase === 'ended') setTimeout(() => this.send({ t: 'start' }), 150); },
  setMode(m) { if (this.host) this.send({ t: 'mode', mode: m }); },
  copy() { const link = location.href.split('?')[0] + '?room=' + this.code + (QS.get('mpserver') ? '&mpserver=' + encodeURIComponent(QS.get('mpserver')) : ''); try { navigator.clipboard.writeText(link); toast('Invite link copied!', 'good', '🔗'); } catch (e) { toast(link, '', '🔗'); } },
  myIdx() { return this.room ? this.room.players.findIndex(p => p.id === this.id) : 0; },
  scoreLine() {
    const r = this.room; if (!r) return '';
    if (r.mode === 'coop') return `🤝 Team ${money(r.team || 0)}`;
    const ps = r.players.slice().sort((a, b) => b.score - a.score), me = ps.find(p => p.id === this.id);
    return `🏁 You ${money(me ? me.score : 0)} · ${ps[0] && ps[0].id !== this.id ? ps[0].name + ' ' + money(ps[0].score) : 'You lead!'}`;
  },
  boardJobs() { return [...this.jobs.values()].filter(j => j.state === 'board'); },
  canGrab(p) { const j = p.job; if (!j || !j.net) return true; if (p.net && p.net.held && p.net.held !== this.id) return false; if (this.room.mode === 'comp' && j.owner !== this.id) return false; return true; },
  hold(p) { if (p.job && p.job.net) { if (p.net) { p.net.remote = false; p.net.sim = this.id; p.net.held = this.id; } this.send({ t: 'grab', id: p.job.id }); } },
  release(p) { if (p.job && p.job.net) this.send({ t: 'release', id: p.job.id }); },
  // ---------- messages from the room ----------
  on(m) {
    switch (m.t) {
      case 'welcome': this.active = true; this.connecting = false; this.id = m.id; this.code = m.code; this.offset = m.now - Date.now(); openScreen('mp'); break;
      case 'error': this.lastErr = m.message; this.connecting = false; toast(m.message, 'bad', '⚠'); if (!this.active) { this.close(); } if (UI.screen === 'mp') renderScreen(); break;
      case 'lobby': {
        const prev = this.room; this.room = m.room; this.host = m.room.host === this.id;
        for (const p of m.room.players) { const r = this.remotes.get(p.id); if (r) { r.name = p.name; r.col = p.col; } }
        if (UI.screen === 'mp' && !G.playing) renderScreen();
        if (prev && prev.players.length !== m.room.players.length && G.playing) { for (const p of m.room.players) if (!prev.players.find(q => q.id === p.id)) toast(`${p.name} joined!`, 'good', '👋'); }
        break;
      }
      case 'start': this.offset = m.now - Date.now(); closeScreenSilently(); this.jobs.clear(); startGame(m.mode); this.room.endsAt = m.endsAt; G.run.limit = 0; break;
      case 'jobs': this.syncJobs(m.list); break;
      case 'pk': { const j = this.jobs.get(m.id); if (j && j.pkg) this.pkgAuth(j, m.held, m.sim); break; }
      case 'deny': {
        const j = this.jobs.get(m.id);
        if (m.why === 'full') toast('You are carrying as many jobs as you can.', 'bad', '📋');
        else if (m.why === 'held' && j && j.pkg && G.player.held === j.pkg) { G.player.held = null; j.pkg.state = 'loose'; j.pkg.net.remote = true; pkgFreeze(j.pkg); toast('Someone else grabbed it first!', 'bad', '✋'); }
        else if (m.why === 'deliver') { const pd = this.pending.get(m.id); if (pd) { this.pending.delete(m.id); toast('That delivery was not accepted.', 'bad', '⚠'); } }
        break;
      }
      case 'paid': {
        const pd = this.pending.get(m.id), mine = m.by === this.id, room = this.room, coop = room && room.mode === 'coop';
        if (room) { room.team = m.team; for (const [id, sc, del] of m.scores) { const p = room.players.find(x => x.id === id); if (p) { p.score = sc; p.del = del; } } }
        const j = this.jobs.get(m.id);
        if (mine && pd) { const pay = Object.assign({}, pd.pay, { total: m.amt }); awardDelivery(pd.job, pd.p, pay, 0); if (coop) { S.lb.coop++; achieve('coop'); } }
        else if (coop) { addMoney(m.amt); addXP(Math.round(8 + m.amt * .12)); if (G.run) { G.run.earned += m.amt; G.run.del++; } const who = room.players.find(p => p.id === m.by); toast(`${who ? who.name : 'A teammate'} delivered! Team +${money(m.amt)}`, 'good', '🤝'); sfx('coin'); if (j && j.pkg && j.pkg.state !== 'gone') { deliveredFx(j, j.pkg); } }
        else { const who = room && room.players.find(p => p.id === m.by); toast(`${who ? who.name : 'A rival'} scored ${money(m.amt)}`, '', '🏁'); }
        this.pending.delete(m.id);
        if (j) this.dropJob(j);
        break;
      }
      case 'snap': {
        const off = m.ts - Date.now(); this.offset = lerp(this.offset, off, .05);
        for (const id in m.pl) if (id !== this.id) this.remoteSnap(id, m.pl[id], m.ts);
        for (const id in m.pk) { const j = this.jobs.get(+id); if (j && j.pkg && j.pkg.net && j.pkg.net.remote) j.pkg.net.tgt = m.pk[id]; }
        break;
      }
      case 'ev': if (G.playing) startEvent(m.id, { dur: m.dur, malf: m.malf, ang: m.ang }); break;
      case 'evEnd': if (G.eventId) endEvent(); break;
      case 'emote': { const r = this.remotes.get(m.id); if (!r) break; if (m.e === 1) r.rig.wave = 1.8; if (m.e === 2) r.rig.dance = 3; if (m.e === 4) sfx('honk', { pos: r.veh ? r.veh.pos : r.pos }); if (m.e === 5 && m.s) worldPop(r.pos.clone().add(V3(0, 3.2, 0)), `${esc(r.name)}: ${esc(m.s)}`, 'stunt', 1.3, 1.5); break; }
      case 'left': { const r = this.remotes.get(m.id); if (r) { toast(`${r.name} left the room.`, '', '👋'); this.dropRemote(r); this.remotes.delete(m.id); } break; }
      case 'end': this.finish(m); break;
    }
  },
  // the room's job list: board jobs, jobs in progress (with their parcels) and gone jobs
  syncJobs(list) {
    const seen = new Set();
    for (const q of list) {
      seen.add(q.id);
      let j = this.jobs.get(q.id);
      const dest = W.dests[q.dest]; if (!dest) continue;
      if (!j) {
        const dist = Math.hypot(dest.x - W.dock.x, dest.z - W.dock.z), ch = CHALLENGES[q.ch] ? q.ch : 'gentle';
        j = { id: q.id, type: q.type, dest, dist, base: q.base, tl: q.tl, cold: q.tl * 1.15, ch, chText: ch === 'special' ? (dest.special || 'Special drop') : CHALLENGES[ch].text, stars: q.stars, state: 'board', t0: 0, pkg: null, owner: null, net: true };
        this.jobs.set(q.id, j);
      }
      j.owner = q.owner;
      if (q.state === 'taken') {
        const mine = this.room.mode === 'coop' || q.owner === this.id;
        if (j.state === 'board') { j.t0 = G.clock - Math.max(0, (this.serverNow() - q.t0) / 1000); j.state = mine ? 'active' : 'other'; if (mine) { G.jobs.push(j); if (q.owner === this.id) G.track = j; } }
        if (!j.pkg) { const p = spawnJobPkg(j); p.net = { remote: q.sim !== this.id, held: q.held, sim: q.sim, tgt: null }; if (p.net.remote) pkgFreeze(p); }
        else this.pkgAuth(j, q.held, q.sim);
      }
    }
    for (const j of [...this.jobs.values()]) if (!seen.has(j.id) && j.state !== 'pending') this.dropJob(j);
    if (UI.screen === 'board') renderScreen();
  },
  dropJob(j) {
    this.jobs.delete(j.id);
    if (j.pkg && j.pkg.state !== 'gone') freePkg(j.pkg);
    G.jobs = G.jobs.filter(x => x !== j); removeCustomer(j);
    if (G.track === j) G.track = activeJobs()[0] || null;
  },
  // who simulates a parcel: us (real physics body) or someone else (we just follow their updates)
  pkgAuth(j, held, sim) {
    const p = j.pkg; if (!p || p.state === 'gone') return;
    const was = p.net.remote; p.net.held = held; p.net.sim = sim; p.net.remote = sim !== this.id;
    if (was && !p.net.remote && p.state === 'loose') pkgLoose(p, p.mesh.position.clone(), V3());
    if (!was && p.net.remote) {
      if (G.player.held === p) G.player.held = null;
      if (p.veh) p.veh.unload(p);
      pkgFreeze(p); p.state = 'loose';
    }
  },
  finish(m) {
    const room = this.room, me = m.scores.find(s => s.id === this.id), coop = m.mode === 'coop';
    if (m.winner === this.id) { S.lb.wins++; achieve('comp'); }
    saveNow();
    const r = G.run;
    if (G.playing) stopPlay();
    const lines = m.scores.map((s, i) => [`${coop ? '' : (i + 1) + '. '}${esc(s.name)}${s.id === this.id ? ' (you)' : ''}`, coop ? `${s.del} delivered` : money(s.score)]);
    openScreen('results', { title: coop ? 'Shift over!' : (m.winner === this.id ? 'You win!' : 'Match over!'), earned: coop ? m.team : (me ? me.score : 0), lines, mp: true, extra: coop ? '<p class="note">Team earnings. Everyone in the room was paid for every delivery.</p>' : '' });
    if (room) room.phase = 'ended';
  },
  // ---------- remote couriers ----------
  remoteSnap(id, st, ts) {
    let r = this.remotes.get(id);
    const info = this.room && this.room.players.find(p => p.id === id);
    if (!r) {
      r = { id, name: info ? info.name : 'Courier', col: info ? info.col : '#ff6fae', buf: [], pos: V3(st.p[0], st.p[1], st.p[2]), yaw: st.p[3], rig: getRig(info && info.look && info.look.o ? Object.assign({ o: 'o_classic', h: 'h_cap', a: 'a_none', sk: 0 }, info.look) : randomLook()), veh: null, vkey: '', driving: false, vspeed: 0, kin: kinBody('capsule', [.55, .42]) };
      this.remotes.set(id, r);
    }
    r.buf.push({ ts, p: st.p, v: st.v }); if (r.buf.length > 30) r.buf.shift();
  },
  dropRemote(r) { if (r.rig) { if (r.rig.root.parent) r.rig.root.parent.remove(r.rig.root); r.rig.root.scale.setScalar(1); freeRig(r.rig); } if (r.veh) { G.scene.remove(r.veh.mdl.group); removeBody(r.veh.kin); } removeBody(r.kin); },
  updateRemotes(dt) {
    const t = this.serverNow() - 120, list = [];
    for (const r of this.remotes.values()) {
      const b = r.buf; if (!b.length) continue;
      let a = b[0], c = b[b.length - 1];
      for (let i = 0; i < b.length - 1; i++) if (b[i].ts <= t && b[i + 1].ts >= t) { a = b[i]; c = b[i + 1]; break; }
      const k = c.ts > a.ts ? clamp((t - a.ts) / (c.ts - a.ts), 0, 1.2) : 1;
      const P = (i, s = a.p, e = c.p) => lerp(s[i], e[i], k);
      r.pos.set(P(0), P(1), P(2)); r.yaw = a.p[3] + angDiff(a.p[3], c.p[3]) * k;
      const anim = c.p[4] | 0, spd = c.p[5] || 0;
      r.driving = anim === 1 && !!c.v;
      // vehicle
      const vv = c.v;
      if (vv) {
        const def = VEHICLES[vv[0] | 0] || VEHICLES[0], paint = COSMETICS.filter(x => x.t === 'paint')[vv[8] | 0], key = def.id + (paint ? paint.id : '');
        if (r.vkey !== key) { if (r.veh) { G.scene.remove(r.veh.mdl.group); removeBody(r.veh.kin); } r.veh = { def, mdl: vehicleModel(def, paint && paint.id), pos: V3(), yaw: 0, kin: kinBody('box', [def.w / 2, Math.min(def.h, 2.2) / 2, def.l / 2]) }; G.scene.add(r.veh.mdl.group); r.vkey = key; }
        const av = a.v || vv, Q = i => lerp(av[i], vv[i], k);
        r.veh.pos.set(Q(1), Q(2), Q(3)); r.veh.yaw = av[4] + angDiff(av[4], vv[4]) * k; r.vspeed = vv[7];
        const g = r.veh.mdl.group; g.position.copy(r.veh.pos); tmpE.set(Q(5), r.veh.yaw, Q(6), 'YXZ'); g.quaternion.setFromEuler(tmpE);
        for (const w of r.veh.mdl.wheels) { w.spin.rotation.x += vv[7] * dt / w.r; }
        kinMove(r.veh.kin, r.veh.pos.x, r.veh.pos.y + Math.min(def.h, 2.2) / 2, r.veh.pos.z, r.veh.yaw);
      } else if (r.veh) { G.scene.remove(r.veh.mdl.group); removeBody(r.veh.kin); r.veh = null; r.vkey = ''; }
      // courier
      const rig = r.rig;
      if (r.driving && r.veh) {
        if (rig.root.parent !== r.veh.mdl.body) { r.veh.mdl.body.add(rig.root); rig.root.scale.setScalar(.85); }
        rig.root.position.copy(r.veh.mdl.seat); rig.root.rotation.set(0, 0, 0);
        animRig(rig, { speed: 0, grounded: true, drive: true }, dt);
        kinMove(r.kin, 0, -200, 0, 0);
      } else {
        if (rig.root.parent !== G.scene) { if (rig.root.parent) rig.root.parent.remove(rig.root); G.scene.add(rig.root); rig.root.scale.setScalar(1); }
        rig.root.position.copy(r.pos); rig.root.rotation.set(anim === 2 ? -1.4 : 0, r.yaw, 0);
        animRig(rig, { speed: anim === 2 ? 0 : spd, grounded: true, carry: anim === 4 }, dt);
        kinMove(r.kin, r.pos.x, r.pos.y + 1, r.pos.z, r.yaw);
      }
      list.push(r);
    }
    this._list = list;
  },
  update(dt) {
    if (!this.active || !G.playing) return;
    this.updateRemotes(dt);
    // our state, about 15 times a second
    this.sendT -= dt;
    if (this.sendT <= 0) {
      this.sendT = 1 / 15;
      const P = G.player, v = G.myVehicle, f2 = n => Math.round(n * 100) / 100;
      const anim = P.state === 'drive' ? 1 : P.state === 'ragdoll' ? 2 : P.state === 'ride' ? 3 : P.held ? 4 : 0;
      const m = { t: 's', p: [f2(P.pos.x), f2(P.pos.y), f2(P.pos.z), f2(P.yaw), anim, f2(P.hspeed || 0)], pk: [] };
      if (v) m.v = [VEHICLES.indexOf(v.def), f2(v.pos.x), f2(v.pos.y), f2(v.pos.z), f2(v.yaw), f2(v.pitch), f2(v.roll), f2(v.speed), Math.max(0, COSMETICS.filter(x => x.t === 'paint').findIndex(x => x.id === (S.paint[v.def.id] || 'p_factory')))];
      for (const p of PK.list) if (p.net && !p.net.remote && p.job && p.job.net && p.state !== 'gone') { const q = p.mesh.position, r = p.mesh.quaternion; m.pk.push([p.job.id, f2(q.x), f2(q.y), f2(q.z), f2(r.x), f2(r.y), f2(r.z), f2(r.w), p.state === 'held' ? 1 : p.state === 'cargo' ? 2 : 0]); }
      this.send(m);
    }
    // the host tops up the shared job board
    this.refillT -= dt;
    if (this.host && this.refillT <= 0) {
      this.refillT = 1.5;
      const open = this.boardJobs().length;
      if (open < 6) { const list = []; for (let i = open; i < 6; i++) { const j = makeJob(); list.push({ dest: W.dests.indexOf(j.dest), type: j.type, base: j.base, tl: j.tl, stars: j.stars, ch: j.ch }); } this.send({ t: 'jobs', list }); }
    }
  },
  screen() {
    const r = this.room;
    if (this.active && r) {
      const players = r.players.map(p => `<div><span class="dot" style="background:${p.col}"></span>${esc(p.name)}${p.id === r.host ? ' · host' : ''}${p.id === this.id ? ' (you)' : ''}</div>`).join('');
      const modeBtns = ['coop', 'comp'].map(m => `<button class="${r.mode === m ? 'on' : ''}" data-act="mpMode" data-m="${m}" ${this.host ? '' : 'disabled'}>${m === 'coop' ? 'Co-op (8 min, shared wallet)' : 'Competitive (5 min, most money wins)'}</button>`).join('');
      const body = `<div class="row" style="justify-content:space-between"><div><div style="font-size:14px">Room code</div><div class="code-big">${esc(r.code)}</div></div><button class="btn sm purple" data-act="mpCopy">Copy invite link</button></div>
        <div class="plist">${players}${r.players.length < 4 ? `<div style="opacity:.6">Waiting for up to ${4 - r.players.length} more…</div>` : ''}</div>
        <div class="field"><label>Mode</label><div class="seg">${modeBtns}</div></div>
        ${r.phase === 'playing' ? '<p class="note">A match is in progress.</p>' : this.host ? '<p class="note">Share the code, then press Start when everyone is in.</p>' : '<p class="note">Waiting for the host to start…</p>'}`;
      return wrap(panel('Multiplayer lobby', body, `<button class="btn ghost" data-act="mpLeave">Leave room</button>${this.host ? `<button class="btn" data-act="mpStart">${r.phase === 'ended' ? 'New round' : 'Start'}</button>` : ''}`, 'narrow'));
    }
    const off = this.avail === false, wait = this.avail === null || this.connecting;
    const body = `${off ? `<p class="note warn"><b>Multiplayer server not available.</b> ${esc(this.status)} Online rooms need the Pulsebox server (box.pulseform.org). Single-player modes work everywhere.</p>` : ''}
      ${this.lastErr ? `<p class="note warn">${esc(this.lastErr)}</p>` : ''}
      <div class="field"><label>Your name</label><input type="text" id="inName" maxlength="16" value="${esc(S.nm)}"></div>
      <div class="row"><button class="btn teal" data-act="mpCreate" data-m="coop" ${off || wait ? 'disabled' : ''}>Create co-op room</button><button class="btn purple" data-act="mpCreate" data-m="comp" ${off || wait ? 'disabled' : ''}>Create competitive room</button></div>
      <div class="field" style="margin-top:14px"><label>Join with a code</label><div class="row"><input type="text" id="inCode" maxlength="6" placeholder="ABC123" style="text-transform:uppercase;width:150px" ${off ? 'disabled' : ''}><button class="btn" data-act="mpJoin" ${off || wait ? 'disabled' : ''}>Join</button></div></div>
      <p class="note">Up to 4 couriers. Co-op shares jobs and one wallet; competitive is a race for the most money. ${wait ? 'Checking the server…' : ''}</p>`;
    return wrap(panel('Multiplayer', body, off ? '<button class="btn ghost" data-act="mpRetry">Check again</button>' : '', 'narrow'));
  }
};
SCREENS.mpAfter = () => { const n = $('#inName'); if (n) n.addEventListener('change', () => { S.nm = n.value.replace(/[<>]/g, '').trim().slice(0, 16) || 'Courier'; saveSoon(); }); };
const myId = () => NET.id || 'me';
function netPkgApply(p, dt) {
  const q = p.net.tgt; if (!q) return;
  p.mesh.position.set(damp(p.mesh.position.x, q[0], 14, dt), damp(p.mesh.position.y, q[1], 14, dt), damp(p.mesh.position.z, q[2], 14, dt));
  tmpQ.set(q[3], q[4], q[5], q[6]); if (tmpQ.lengthSq() > .5) p.mesh.quaternion.slerp(tmpQ.normalize(), 1 - Math.exp(-14 * dt));
  p.mesh.visible = true; p.state = 'loose';
  const ar = p.mesh.getObjectByName('arrow'); if (ar) ar.visible = false;
}
