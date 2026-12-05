// HUD: money, level, timer, job cards, prompts, speedometer, cargo, minimap, big map, 3D navigation markers, toasts and pay cards.
const HUD = { money: -1, shownMoney: 0, lvl: -1, xp: -1, jobsKey: '', promptKey: '', mapT: 0, markers: [], base: null };
function toast(msg, cls = '', icon = '') {
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.innerHTML = (icon ? `<span class="t-ic">${icon}</span>` : '') + `<span>${esc(msg)}</span>`;
  const box = $('#toasts'); box.appendChild(el); while (box.children.length > 4) box.removeChild(box.firstChild);
  setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3550);
}
function achieve(id) {
  if (S.ach[id]) return;
  const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return;
  S.ach[id] = Math.floor(Date.now() / 86400000); saveSoon();
  toast(`Achievement: ${a.name}`, 'ach', a.icon); sfx('ach');
}
function addMoney(n) { S.m = Math.max(0, S.m + Math.round(n)); saveSoon(); }
function addXP(n) {
  const before = lvl(); S.xp += Math.round(n); const after = lvl();
  if (after > before) {
    const bonus = after * 50; S.m += bonus;
    setTimeout(() => { toast(`Level ${after}! +${money(bonus)} bonus`, 'good', '🎉'); sfx('level'); confetti(G.player ? G.player.pos.clone().add(V3(0, 2, 0)) : V3(), 50); }, 900);
    const news = [];
    for (const v of VEHICLES) if (v.lvl === after) news.push(v.name);
    for (const k of PKG_IDS) if (PKG[k].lvl === after) news.push(PKG[k].name + ' jobs');
    for (const k in DISTRICTS) if (DISTRICTS[k].lvl === after) news.push(DISTRICTS[k].name + ' deliveries');
    if (news.length) setTimeout(() => toast('Unlocked: ' + news.join(', '), 'ach', '🔓'), 2200);
    if (after >= 10) achieve('lvl10');
  }
  saveSoon();
}
function showPayCard(job, p, pay, xp) {
  let el = $('#deliverPop'); if (!el) { el = document.createElement('div'); el.id = 'deliverPop'; document.body.appendChild(el); }
  const pct = v => Math.round(v * 100) + '%';
  el.innerHTML = `<div class="dp"><div>Delivered to ${esc(job.dest.who)}!</div><div class="amt">+${money(pay.total)}</div><div class="stars">${'★'.repeat(pay.stars)}${'☆'.repeat(3 - pay.stars)}</div>
  <div class="paycard"><div class="lines"><div><span>Condition ${Math.round(p.cond)}%</span><b>x${pay.condF.toFixed(2)}</b></div>${pay.speedF !== 1 ? `<div><span>Speed</span><b>x${pay.speedF.toFixed(2)}</b></div>` : ''}${pay.heatF !== 1 ? `<div><span>Pizza heat ${pct(p.heat)}</span><b>x${pay.heatF.toFixed(2)}</b></div>` : ''}${pay.myst !== 1 ? `<div><span>${pay.myst > 1 ? 'Mystery jackpot!' : 'Paid in coupons…'}</span><b>x${pay.myst}</b></div>` : ''}${pay.modeM !== 1 ? `<div><span>Chaos pay</span><b>x${pay.modeM}</b></div>` : ''}${pay.tossF > 1 ? `<div><span>Doorstep toss!</span><b>x1.25</b></div>` : ''}${pay.nightF > 1.01 ? `<div><span>Night shift</span><b>x${pay.nightF.toFixed(2)}</b></div>` : ''}<div><span>${esc(job.chText)}</span><b>${pay.chOk ? '+' + pct(pay.ch.bonus) : '✗'}</b></div><div><span>XP</span><b>+${xp}</b></div></div></div></div>`;
  clearTimeout(showPayCard.t); showPayCard.t = setTimeout(() => { const d = el.querySelector('.dp'); if (d) d.classList.add('out'); setTimeout(() => { el.innerHTML = ''; }, 400); }, 3400);
}
// minimap base: drawn once from the surface grid and buildings
function buildMapBase() {
  const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d');
  const img = g.createImageData(300, 300), cols = { 0: [143, 209, 106], 1: [96, 102, 128], 2: [217, 212, 200], 3: [255, 226, 160], 4: [90, 170, 230], 5: [217, 160, 102], 6: [201, 154, 98], 7: [205, 200, 190], 8: [240, 224, 184] };
  for (let i = 0; i < 300 * 300; i++) { const v = W.surf[i], cc = cols[v] || cols[0]; img.data[i * 4] = cc[0]; img.data[i * 4 + 1] = cc[1]; img.data[i * 4 + 2] = cc[2]; img.data[i * 4 + 3] = 255; }
  const t = document.createElement('canvas'); t.width = t.height = 300; t.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, 600, 600);
  for (const b of W.boxes) {
    if (b.kind === 'wall' || b.kind === 'pole' || b.kind === 'tree' || b.kind === 'low') continue;
    if (b.x1 - b.x0 < 2.5 && b.z1 - b.z0 < 2.5) continue;
    const d = districtAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
    g.fillStyle = { downtown: '#8f9cc8', mansion: '#b89ae8', market: '#f0a070', homes: '#e8a090', industry: '#a09888', build: '#d09050', park: '#c8a070', beach: '#f08aa8', warehouse: '#ff8a1f' }[d] || '#c0a090';
    g.fillRect(b.x0 + 300, b.z0 + 300, b.x1 - b.x0, b.z1 - b.z0);
  }
  g.fillStyle = '#7a7f98'; g.fillRect(-232 + 300, 250 - 7.5 + 300, 434, 15);
  g.fillStyle = '#d9a066'; g.fillRect(222 + 300, -4 + 300, 113, 8);
  HUD.base = c;
}
const mapPt = (x, z) => [x + 300, z + 300];
function drawMarkers(g, s, big) {
  const P = G.player, jobs = activeJobs();
  const dot = (x, z, r, fill, stroke = '#fff', lw = 2) => { const [mx, my] = mapPt(x, z); g.beginPath(); g.arc(mx, my, r / s, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = lw / s; g.strokeStyle = stroke; g.stroke(); };
  dot(W.board.x, W.board.z, big ? 7 : 5, '#ff8a1f');
  dot(W.gunshop.x + 6, W.gunshop.z, big ? 6 : 4, '#e0464e');
  // an upright label beside the gun shop's dot (the minimap rotates, so undo its turn)
  { const [mx, my] = mapPt(W.gunshop.x + 6, W.gunshop.z), txt = big ? '🔫 GUN SHOP' : '🔫 GUNS', fs = big ? 22 : 11;
    g.save(); g.translate(mx, my); if (!big) g.rotate(-(CAM.yaw - Math.PI)); g.scale(1 / s, 1 / s);
    g.font = `700 ${fs}px Fredoka, sans-serif`; const w = g.measureText(txt).width + 10, h = fs + 6, ox = big ? 10 : 7;
    g.fillStyle = '#e0464e'; g.beginPath(); g.roundRect ? g.roundRect(ox, -h / 2, w, h, h / 2) : g.rect(ox, -h / 2, w, h); g.fill();
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(txt, ox + 5, 1); g.restore(); }
  if (G.myVehicle) dot(G.myVehicle.pos.x, G.myVehicle.pos.z, big ? 6 : 5, '#3aa0ff');
  if (HUD.pin) { const [mx, my] = mapPt(HUD.pin.x, HUD.pin.z); g.save(); g.translate(mx, my); if (!big) g.rotate(-(CAM.yaw - Math.PI)); g.scale(1 / s, 1 / s); const k = big ? 1.4 : 1;
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-9 * k, -10 * k, -9 * k, -22 * k, 0, -22 * k); g.bezierCurveTo(9 * k, -22 * k, 9 * k, -10 * k, 0, 0); g.fillStyle = '#b04cff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    g.beginPath(); g.arc(0, -15 * k, 3.2 * k, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.restore(); }
  for (const p of PK.list) if (p.state === 'loose' && p.job && p.job.state === 'active') { const [mx, my] = mapPt(p.mesh.position.x, p.mesh.position.z); g.fillStyle = '#c9915a'; g.fillRect(mx - 3 / s, my - 3 / s, 6 / s, 6 / s); }
  for (const j of jobs) dot(j.dest.x, j.dest.z, (G.track === j ? 9 : 6) * (big ? 1.2 : 1), PKG[j.type].col === '#e9f6ff' ? '#3aa0ff' : PKG[j.type].col, G.track === j ? '#1d2347' : '#fff', 3);
  for (const rp of NET.remoteList()) dot(rp.pos.x, rp.pos.z, 6, rp.col || '#ff6fae');
  if (RIVAL.job) dot(RIVAL.pos.x, RIVAL.pos.z, big ? 7 : 6, '#e63946', '#fff', 3);
  for (const h of HELI.cops) if (!h.down) dot(h.pos.x, h.pos.z, big ? 9 : 7, '#ffd23f', '#1d2347', 2);
  for (const c of POL.cars) dot(c.pos.x, c.pos.z, big ? 7 : 6, c.patrol ? '#1d3f8f' : (G.clock * 4 | 0) % 2 ? '#2a6bff' : '#ff2a3a', '#fff', 2);
  gigMarkers(dot, big);
}
function drawMinimap() {
  const cv = $('#miniMap'), g = cv.getContext('2d'), P = G.player; if (!P || !HUD.base) return;
  const W2 = cv.width, s = .75;
  g.save(); g.fillStyle = '#7cc45c'; g.fillRect(0, 0, W2, W2);
  g.translate(W2 / 2, W2 / 2); g.rotate(CAM.yaw - Math.PI); g.scale(s, s);
  const px = P.state === 'drive' ? P.vehicle.pos.x : P.pos.x, pz = P.state === 'drive' ? P.vehicle.pos.z : P.pos.z;
  g.translate(-(px + 300), -(pz + 300));
  g.drawImage(HUD.base, 0, 0);
  drawMarkers(g, s, false);
  g.restore();
  // tracked job clamped to the rim
  if (G.track && G.track.dest) {
    const d = G.track.dest, dx = d.x - px, dz = d.z - pz, th = CAM.yaw - Math.PI;
    let sx = (dx * Math.cos(th) - dz * Math.sin(th)) * s, sy = (dx * Math.sin(th) + dz * Math.cos(th)) * s; const l = Math.hypot(sx, sy), R = W2 / 2 - 10;
    if (l > R) { sx *= R / l; sy *= R / l; g.beginPath(); g.arc(W2 / 2 + sx, W2 / 2 + sy, 7, 0, TAU); g.fillStyle = '#ff8a1f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
  }
  // the map pin clamped to the rim too
  if (HUD.pin) {
    const dx = HUD.pin.x - px, dz = HUD.pin.z - pz, th = CAM.yaw - Math.PI;
    let sx = (dx * Math.cos(th) - dz * Math.sin(th)) * s, sy = (dx * Math.sin(th) + dz * Math.cos(th)) * s; const l = Math.hypot(sx, sy), R = W2 / 2 - 10;
    if (l > R) { sx *= R / l; sy *= R / l; g.beginPath(); g.arc(W2 / 2 + sx, W2 / 2 + sy, 6, 0, TAU); g.fillStyle = '#b04cff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
  }
  g.save(); g.translate(W2 / 2, W2 / 2); g.rotate(CAM.yaw - (P.state === 'drive' ? P.vehicle.yaw : P.yaw));
  g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3); g.lineTo(-7, 7); g.closePath(); g.fillStyle = '#ff8a1f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  const th = CAM.yaw - Math.PI, nb = $('#hMap .north'), Rr = cv.clientWidth / 2 - 9;
  nb.style.left = (cv.clientWidth / 2 + Math.sin(th) * Rr) + 'px'; nb.style.top = (cv.clientWidth / 2 - Math.cos(th) * Rr - 8) + 'px';
}
function drawBigMap() {
  const cv = $('#bigMapC'), g = cv.getContext('2d'), s = cv.width / 600;
  g.save(); g.clearRect(0, 0, cv.width, cv.height); g.scale(s, s); g.drawImage(HUD.base, 0, 0); drawMarkers(g, s, true);
  g.font = '700 13px Fredoka, sans-serif'; g.textAlign = 'center';
  for (const [id, x, z] of [['downtown', -20, -190], ['mansion', -225, -200], ['homes', -160, 60], ['market', 115, 25], ['warehouse', -15, 25], ['park', 30, 140], ['build', -150, 185], ['beach', 245, -40], ['industry', 0, 270]]) {
    const [mx, my] = mapPt(x, z), locked = DISTRICTS[id].lvl > lvl();
    g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.fillStyle = '#1d2347';
    const label = DISTRICTS[id].name + (locked ? ` (Lv ${DISTRICTS[id].lvl})` : '');
    g.strokeText(label, mx, my); g.fillText(label, mx, my);
  }
  const P = G.player, px = P.state === 'drive' ? P.vehicle.pos.x : P.pos.x, pz = P.state === 'drive' ? P.vehicle.pos.z : P.pos.z, [mx, my] = mapPt(px, pz);
  g.translate(mx, my); g.rotate(-(P.state === 'drive' ? P.vehicle.yaw : P.yaw) + Math.PI);
  g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fillStyle = '#ff8a1f'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  g.restore();
  $('.bm-legend').innerHTML = `<span>🟠 You</span><span>🔵 Your vehicle</span><span>📋 Job board</span><span>🔴 Ka-Blam Arms (guns)</span><span>📍 ${HUD.pin ? 'Your pin (tap it to remove)' : 'Tap the map to drop a pin'}</span>${activeJobs().map(j => `<span>${PKG[j.type].icon} ${esc(j.dest.place)}</span>`).join('')}`;
}
// map pin: tap the big map to drop one (tap it again to take it away); a tall beam of light marks it in town
function setPin(x, z) {
  if (HUD.pin && (x === undefined || Math.hypot(HUD.pin.x - x, HUD.pin.z - z) < 14)) { HUD.pin = null; sfx('ui', { p: .8 }); }
  else if (x !== undefined) { HUD.pin = { x: clamp(x, -295, 295), z: clamp(z, -295, 295) }; sfx('pop'); }
  pinBeam();
}
function pinBeam() {
  if (!HUD.beam) {
    const grp = new T.Group(), mat = new T.MeshBasicMaterial({ color: 0xa83dff, transparent: true, opacity: .5, depthWrite: false, side: T.DoubleSide, fog: false });
    const beam = new T.Mesh(new T.CylinderGeometry(.9, .9, 160, 16, 1, true), mat); beam.position.y = 80; grp.add(beam);
    const core = new T.Mesh(new T.CylinderGeometry(.3, .3, 160, 10, 1, true), mat.clone()); core.material.opacity = .85; core.material.color.set(0xe6c4ff); core.position.y = 80; grp.add(core);
    const ring = new T.Mesh(new T.RingGeometry(1.4, 2.2, 32).rotateX(-Math.PI / 2), mat.clone()); ring.position.y = .15; grp.add(ring);
    grp.renderOrder = 3; grp.userData = { beam, core, ring }; HUD.beam = grp; G.scene.add(grp);
  }
  HUD.beam.visible = !!HUD.pin;
  if (HUD.pin) HUD.beam.position.set(HUD.pin.x, groundAt(HUD.pin.x, HUD.pin.z, 80), HUD.pin.z);
}
function pinStep(dt) {
  if (!HUD.pin || !HUD.beam) return;
  const P = G.player, px = P.state === 'drive' ? P.vehicle.pos.x : P.pos.x, pz = P.state === 'drive' ? P.vehicle.pos.z : P.pos.z, d = Math.hypot(HUD.pin.x - px, HUD.pin.z - pz);
  const u = HUD.beam.userData, t = G.clock; u.beam.material.opacity = .45 + Math.sin(t * 3) * .1; u.ring.scale.setScalar(1 + (t * .8 % 1) * 1.5); u.ring.material.opacity = .8 * (1 - t * .8 % 1);
  if (d < 7) { HUD.pin = null; pinBeam(); toast('You reached your pin', 'good', '📍'); sfx('coin', { p: 1.3 }); }
}
function toggleMap(on) {
  const el = $('#bigMap'); on = on === undefined ? el.hidden : on;
  el.hidden = !on; if (on) { drawBigMap(); if (!NET.active) G.paused = true; if (document.pointerLockElement) document.exitPointerLock(); } else if (!$('#menu').children.length) G.paused = false;
}
function speedoDraw(v) {
  const cv = $('#speedo'), g = cv.getContext('2d'), W2 = cv.width, k = clamp(v.speed / (v.def.speed * 1.5), 0, 1);
  g.clearRect(0, 0, W2, W2);
  const a0 = Math.PI * .75, a1 = Math.PI * 2.25;
  g.lineCap = 'round';
  g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2 - 12, a0, a1); g.lineWidth = 14; g.strokeStyle = 'rgba(29,35,71,.55)'; g.stroke();
  g.beginPath(); g.arc(W2 / 2, W2 / 2, W2 / 2 - 12, a0, a0 + (a1 - a0) * k); g.lineWidth = 14; const gr = g.createLinearGradient(0, 0, W2, 0); gr.addColorStop(0, '#22c3b4'); gr.addColorStop(.6, '#ffd23f'); gr.addColorStop(1, '#ff8a1f'); g.strokeStyle = gr; g.stroke();
}
function markerEl(i) {
  while (HUD.markers.length <= i) { const el = document.createElement('div'); el.className = 'marker3d'; el.innerHTML = '<i class="mk"></i><span></span>'; $('#hud').appendChild(el); HUD.markers.push(el); }
  return HUD.markers[i];
}
const projV = V3();
function updateHUD(dt) {
  const P = G.player; if (!P) return;
  { const w = $('#hWanted'), k = POL.stars ? '🚨 ' + '★'.repeat(POL.stars) + '<i>' + '★'.repeat(5 - POL.stars) + '</i>' : ''; if (w.dataset.k !== k) { w.dataset.k = k; w.innerHTML = k; w.hidden = !k; document.body.classList.toggle('wanted', !!k); } }
  if (S.m !== HUD.money) { HUD.money = S.m; }
  HUD.shownMoney = Math.abs(HUD.shownMoney - S.m) < 1 ? S.m : lerp(HUD.shownMoney, S.m, 1 - Math.exp(-6 * dt));
  const mt = fmt(HUD.shownMoney); if ($('#hMoney').textContent !== mt) $('#hMoney').textContent = mt;
  const L = levelOf(S.xp); if (L.lvl !== HUD.lvl || S.xp !== HUD.xp) { HUD.lvl = L.lvl; HUD.xp = S.xp; $('#hLvl').textContent = L.lvl; $('#hXp').style.width = (L.into / L.need * 100) + '%'; }
  // mode and timer
  const r = G.run;
  if (r) {
    const m = MODES[G.mode]; $('#hMode').textContent = (m ? m.name : '').toUpperCase() + (NET.active ? ` · ${NET.code}` : '');
    const left = r.timeLeft;
    const tt = left !== null && left !== undefined ? mmss(left) : r.earned ? `${money(r.earned)} today` : '';
    if ($('#hTimer').textContent !== tt) $('#hTimer').textContent = tt;
    $('#hTimer').classList.toggle('low', left !== null && left !== undefined && left < 30);
  }
  // multiplayer scores
  const mp = $('#hMp');
  if (NET.active && NET.room) { mp.hidden = false; const s = NET.scoreLine(); if (mp.textContent !== s) mp.textContent = s; } else mp.hidden = true;
  // job cards
  const jobs = activeJobs(), key = jobs.map(j => j.id + ':' + (G.track === j) + ':' + (j.pkg ? Math.round(j.pkg.cond / 5) + j.pkg.state : '') + ':' + Math.floor(j.tl ? (j.tl - (G.clock - j.t0)) : 0)).join('|') + (jobs.length ? '' : (P.held ? 'h' : '') + G.board.length);
  if (key !== HUD.jobsKey) {
    HUD.jobsKey = key;
    const timed = MODES[G.mode] && MODES[G.mode].jobTimers;
    let h = jobs.map(j => {
      const p = j.pkg, t = PKG[j.type], left = j.tl - (G.clock - j.t0), dist = Math.round(Math.hypot(j.dest.x - P.pos.x, j.dest.z - P.pos.z));
      const where = p && p.state === 'cargo' ? 'in vehicle' : p && p.state === 'held' ? 'in hands' : 'on the ground';
      const race = RIVAL.job === j ? ` · 🏁 rival ${Math.round(rivalLeft())}m` : j.raceLost ? ' · rival won' : '';
      const extra = race + (t.hot && p ? ` · ${Math.round(p.heat * 100)}% hot` : t.cold && p ? ` · ${Math.max(0, Math.ceil(p.cold))}s cold` : '');
      return `<div class="job ${G.track === j ? 'track' : ''}" data-j="${j.id}"><span class="pk-ic" style="background:${t.col === '#e9f6ff' ? '#3aa0ff' : t.col}">${t.icon}</span><span class="jn">${esc(j.dest.place)}</span><span class="jt ${timed && left < 15 ? 'warn' : ''}">${timed ? (left > 0 ? mmss(left) : 'LATE') : dist + 'm'}</span><span class="jd">${esc(t.name)} · ${where}${extra}${timed ? ' · ' + dist + 'm' : ''}</span><span class="jc"><i style="width:${p ? p.cond : 0}%;background:${p && p.cond < 40 ? '#f0533a' : p && p.cond < 75 ? '#ffd23f' : '#4cc95a'}"></i></span></div>`;
    }).join('');
    if (!jobs.length) h = `<div class="job objective"><span class="pk-ic" style="background:#ff8a1f">📋</span><span class="jn">${P.held ? 'Drop that and grab a job' : 'Go to the Job Board at the depot (E)'}</span></div>`;
    $('#hJobs').innerHTML = h;
  }
  // prompts
  const pk = P.prompts.map(p => p.join(':')).join('|');
  if (pk !== HUD.promptKey) {
    HUD.promptKey = pk;
    $('#hPrompt').innerHTML = P.prompts.map(([k, t]) => `<span class="prompt"><kbd>${IS_TOUCH ? ({ E: 'E', F: 'F', R: 'R' }[k] || k) : k}</kbd>${esc(t)}</span>`).join('');
  }
  // held package
  const held = P.held, hb = $('#hHeld');
  if (held) { hb.hidden = false; $('#hHeldName').textContent = PKG[held.type].icon + ' ' + PKG[held.type].name; const ci = $('#hHeldCond'); ci.style.width = held.cond + '%'; ci.style.background = held.cond < 40 ? '#f0533a' : held.cond < 75 ? '#ffd23f' : '#4cc95a'; } else hb.hidden = true;
  // speedometer and cargo
  const v = P.state === 'drive' ? P.vehicle : null, sp = $('#hSpeed');
  if (v) {
    sp.hidden = false; $('#hKmh').textContent = Math.round(v.speed * 3.6); speedoDraw(v); $('#hNitro').style.width = (v.nitro * 100).toFixed(0) + '%';
    const ck = v.cargo.map(p => p.type).join(',') + v.cap;
    if (sp.dataset.k !== ck) { sp.dataset.k = ck; let h = ''; for (const p of v.cargo) { const t = PKG[p.type]; h += `<span class="full" style="background:${t.col === '#e9f6ff' ? '#3aa0ff' : t.col}">${t.icon}</span>`; if (t.slots > 1) h += `<span class="full" style="background:${t.col}"></span>`; } for (let i = v.used; i < v.cap; i++) h += '<span></span>'; $('#hCargo').innerHTML = h; }
  } else sp.hidden = true;
  // touch labels follow context
  if (IS_TOUCH) { const d = P.state === 'drive', fly = d && P.vehicle && P.vehicle.def.fly; $('#tJump').textContent = fly ? 'UP' : d ? 'BRAKE' : 'JUMP'; $('#tSprint').textContent = fly ? 'DOWN' : d ? 'NITRO' : 'RUN'; $('#tHorn').hidden = !d; $('#tEmote').hidden = d; $('#tHide').textContent = S.hol ? 'DRAW' : 'HIDE'; }
  // minimap
  pinStep(dt); HUD.mapT -= dt; if (HUD.mapT < 0) { HUD.mapT = G.quality.id === 'low' ? .2 : .08; drawMinimap(); }
  // 3D markers: tracked destination, other destinations and your vehicle
  const cam = G.camera, w = innerWidth, h = innerHeight;
  let mi = 0; const arrow = $('#hArrow'); arrow.style.display = 'none';
  const showAt = (x, y, z, label, col, edge) => {
    projV.set(x, y, z).project(cam);
    const behind = projV.z > 1, on = !behind && Math.abs(projV.x) < .95 && Math.abs(projV.y) < .95;
    if (on) { const el = markerEl(mi++); el.style.display = 'block'; el.style.transform = `translate(${(projV.x * .5 + .5) * w}px,${(-projV.y * .5 + .5) * h}px) translate(-50%,-100%)`; el.firstChild.style.background = col; el.lastChild.textContent = label; }
    else if (edge) {
      let ax = projV.x, ay = projV.y; if (behind) { ax = -ax; ay = -ay; }
      const l = Math.max(Math.abs(ax), Math.abs(ay)) || 1; ax /= l; ay /= l;
      const sx = (ax * .44 + .5) * w, sy = (-ay * .4 + .5) * h;
      arrow.style.display = 'block'; arrow.style.transform = `translate(${sx}px,${sy}px)`; arrow.firstChild.style.transform = `rotate(${Math.atan2(ax, ay)}rad)`; $('#hArrowD').textContent = label;
    }
  };
  for (const j of jobs) {
    const d = j.dest, dist = Math.hypot(d.x - P.pos.x, d.z - P.pos.z), tr = G.track === j;
    if (!tr && dist > 220) continue;
    showAt(d.x, d.y + 3.5, d.z, tr ? `${Math.round(dist)}m · ${d.place}` : Math.round(dist) + 'm', PKG[j.type].col === '#e9f6ff' ? '#3aa0ff' : PKG[j.type].col, tr);
  }
  if (HUD.pin) { const dist = Math.hypot(HUD.pin.x - P.pos.x, HUD.pin.z - P.pos.z); showAt(HUD.pin.x, (HUD.beam ? HUD.beam.position.y : 0) + 4, HUD.pin.z, `📍 Pin · ${Math.round(dist)}m`, '#b04cff', false); }
  if (P.state === 'walk') { const dist = Math.hypot(W.gunshop.x - P.pos.x, W.gunshop.z - P.pos.z); if (dist > 6 && dist < 160) showAt(W.gunshop.x + 4, 8, W.gunshop.z, `🔫 Gun shop · ${Math.round(dist)}m`, '#e0464e', false); }
  if (!jobs.length && P.state === 'walk') { const dist = Math.hypot(W.board.x - P.pos.x, W.board.z - P.pos.z); if (dist > 5) showAt(W.board.x, 5, W.board.z, `Job board · ${Math.round(dist)}m`, '#ff8a1f', true); }
  if (G.myVehicle && P.state === 'walk' && (P.held || jobs.some(j => j.pkg && j.pkg.state === 'cargo'))) { const vv = G.myVehicle.pos, dist = Math.hypot(vv.x - P.pos.x, vv.z - P.pos.z); if (dist > 8 && dist < 150) showAt(vv.x, vv.y + G.myVehicle.def.h + 1, vv.z, `${G.myVehicle.def.name} · ${Math.round(dist)}m`, '#3aa0ff', false); }
  for (const rp of NET.remoteList()) { const dd = Math.hypot(rp.pos.x - P.pos.x, rp.pos.z - P.pos.z); if (dd < 120) showAt(rp.pos.x, rp.pos.y + 3, rp.pos.z, rp.name, rp.col, false); }
  for (let i = mi; i < HUD.markers.length; i++) HUD.markers[i].style.display = 'none';
  if (S.set.fps) { const f = $('#hFps'); f.hidden = false; f.textContent = `${Math.round(1 / Math.max(G.avgDt, 1e-3))} fps · ${G.quality.name} · ${G.renderer.info.render.calls} draws`; } else $('#hFps').hidden = true;
}
