/* ---------- the head-up display: canvas #hudc for the symbology that moves every frame (speed and altitude tapes, heading
   tape, pitch ladder, flight path marker, landing guidance, markers, radar), DOM for text that changes slowly (objective, timer,
   score popups, key hints, scoreboard; ≤10 Hz), and the touch controls (stick, throttle slider, FIRE / MSL / BOOST / BRAKE /
   GEAR / HOVER, CAM, PAUSE) which write TOUCH_IN. Colours follow a real HUD: green symbology, white text, amber cautions. */
const HD = { on: false, x: null, txtT: 1, sbT: 0, sbOn: false, touchSeen: false, tc: null, stick: null, thrId: null, w: 1, h: 1, u: 1, lastTop: '', lastObj: '', lastC: '', lastHint: '', lastPop: '', lastBtn: '' };
const HD_COL = { hud: '#86f7a4', hud2: 'rgba(134,247,164,.55)', me: '#86f7a4', foe: '#ffb648', amber: '#ffb648', blue: '#7fb6ff', red: '#ff6a5c', good: '#86f7a4', white: '#f2f5f7', gate: '#f2b544', mark: '#ffb648' };
const hdT = () => typeof TOUCH_IN !== 'undefined' && TOUCH_IN ? TOUCH_IN : (window.SB_TOUCH = window.SB_TOUCH || { sx: 0, sy: 0, yaw: 0, thr: -1, fire: false, msl: false, boost: false, brake: false, gear: false, hover: false, active: false });
function hudInit() {
  const h = $('hud'); if (!h) return;
  h.innerHTML = `<div class="hd-top"><div class="hd-score" id="hdScore"></div><div class="hd-timer" id="hdTimer"></div><div class="hd-obj" id="hdObj"></div></div>
    <div class="hd-center" id="hdCenter"></div><div class="hd-pops" id="hdPops"></div><div class="hd-sb" id="hdSb"></div><div class="hd-hint" id="hdHint"></div>
    <div class="hd-btns"><button class="hd-b" data-hd="pause" aria-label="Pause">${uiIc('pause')}</button><button class="hd-b" data-hd="cam" aria-label="Change camera">${uiIc('eye')}</button></div>
    <div id="tc"></div>`;
  h.querySelectorAll('[data-hd]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (b.dataset.hd === 'pause') { if (typeof pauseMatch === 'function') pauseMatch(true); } else if (typeof camToggle === 'function') camToggle(); }));
  addEventListener('touchstart', () => { if (!HD.touchSeen) { HD.touchSeen = true; if (HD.on) hudControls(); } }, { passive: true, capture: true });
}
function hudShow(on) {
  HD.on = !!on; const h = $('hud'); if (!h) return;
  h.classList.toggle('on', HD.on); document.body.classList.toggle('hud-on', HD.on);
  if (on) { if (typeof uiLoading === 'function' && UI.loading) uiLoading(false); if (typeof ubHide === 'function') ubHide(); HD.lastTop = HD.lastObj = HD.lastC = HD.lastHint = HD.lastPop = HD.lastBtn = null; /* null, not '': an empty new value must still clear the previous match's text */ HD.txtT = 1; }
  const c = $('hudc'); if (c) { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); }
  HD.tc = null; hudControls();
}
// builds or removes the touch controls (scheme 'touch', or a touch seen on this device); gameplay calls it when the scheme flips
function hudControls() {
  const box = $('tc'); if (!box) return;
  const want = HD.on && (S.set.control === 'touch' || HD.touchSeen);
  const T = hdT();
  if (!want) { box.innerHTML = ''; box.className = ''; HD.tc = null; Object.assign(T, { sx: 0, sy: 0, yaw: 0, fire: false, msl: false, boost: false, brake: false, gear: false, hover: false, active: false }); document.body.classList.remove('tc-on'); return; }
  document.body.classList.add('tc-on');
  box.className = 'tc' + (S.set.touchLeft ? ' flip' : '');
  if (HD.tc === box && box.firstChild) { T.active = true; return; }
  box.innerHTML = `<div class="tc-zone"></div><div class="tc-stick"><i></i></div>
    <div class="tc-btns"><button class="tc-b fire" data-k="fire">FIRE</button><button class="tc-b msl" data-k="msl">MSL</button><button class="tc-b boost" data-k="boost">BOOST</button>
      <button class="tc-b brake" data-k="brake">BRAKE</button><button class="tc-b gear" data-k="gear">GEAR</button><button class="tc-b hover" data-k="hover">HOVER</button></div>
    <div class="tc-thr"><i></i><b></b><span>THR</span></div>`;
  HD.tc = box; T.active = true; if (T.thr == null) T.thr = -1; HD.lastBtn = '';
  const zone = box.querySelector('.tc-zone'), stick = box.querySelector('.tc-stick'), knob = stick.firstChild;
  const R = () => Math.max(44, Math.min(70, Math.min(innerWidth, innerHeight) * .13));
  const rest = () => { stick.classList.remove('on'); knob.style.transform = ''; };
  zone.addEventListener('pointerdown', e => {
    if (HD.stick) return; e.preventDefault(); const r = R();
    const x = cl(e.clientX, r + 8, innerWidth - r - 8), y = cl(e.clientY, r + 8, innerHeight - r - 8);
    HD.stick = { id: e.pointerId, x, y }; zone.setPointerCapture(e.pointerId);
    stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.style.setProperty('--r', r + 'px'); stick.classList.add('on'); hdStickMove(e, knob);
  });
  zone.addEventListener('pointermove', e => { if (HD.stick && e.pointerId === HD.stick.id) hdStickMove(e, knob); });
  const end = e => { if (HD.stick && e.pointerId === HD.stick.id) { HD.stick = null; const t = hdT(); t.sx = 0; t.sy = 0; rest(); } };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
  box.querySelectorAll('.tc-b').forEach(b => {
    const k = b.dataset.k, off = e => { if (b._id !== e.pointerId) return; b._id = null; hdT()[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b._id = e.pointerId; b.setPointerCapture(e.pointerId); hdT()[k] = true; b.classList.add('on'); if (k === 'msl' || k === 'gear' || k === 'hover') setTimeout(() => { if (b._id == null) hdT()[k] = false; }, 120); });
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  const th = box.querySelector('.tc-thr'), set = e => { const r = th.getBoundingClientRect(), k = cl(1 - (e.clientY - r.top) / r.height, 0, 1); hdT().thr = Math.round(k * 20) / 20; };
  th.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HD.thrId = e.pointerId; th.setPointerCapture(e.pointerId); set(e); th.classList.add('on'); });
  th.addEventListener('pointermove', e => { if (e.pointerId === HD.thrId) set(e); });
  const tend = e => { if (e.pointerId === HD.thrId) { HD.thrId = null; th.classList.remove('on'); } };
  th.addEventListener('pointerup', tend); th.addEventListener('pointercancel', tend);
  box.addEventListener('contextmenu', e => e.preventDefault());
}
function hdStickMove(e, knob) {
  const s = HD.stick, r = parseFloat(knob.parentNode.style.getPropertyValue('--r')) || 60;
  let dx = e.clientX - s.x, dy = e.clientY - s.y; const d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  const dz = v => Math.abs(v) < .06 ? 0 : (v - Math.sign(v) * .06) / .94, T = hdT();
  // x rolls; pulling the thumb down (toward you) raises the nose: sy positive
  T.sx = dz(dx / r); T.sy = dz(dy / r);
}

/* ---------- per-frame drawing ---------- */
function hdProj(p, out) {
  V4.copy(p).project(G.cam);
  out.z = V4.z; out.x = (V4.x + 1) / 2 * HD.w; out.y = (1 - V4.y) / 2 * HD.h; out.vis = V4.z < 1 && V4.z > -1 && out.x > -40 && out.x < HD.w + 40 && out.y > -40 && out.y < HD.h + 40;
  out.behind = V4.z > 1; return out;
}
// a direction (from the camera) on the screen
function hdDir(d, out) { return hdProj(V3.copy(G.cam.position).addScaledVector(d, 1000), out); }
const HP1 = {}, HP2 = {}, HP3 = {};
function hdFoe(me, c) { if (typeof isFoe === 'function') try { return isFoe(me, c); } catch (e) { /* fall through */ } return me.team < 0 || c.team < 0 || me.team !== c.team; }
function hdColOf(me, c, P) { const foe = hdFoe(me, c); if (P.modeDef && P.modeDef.team && c.team >= 0) return foe ? HD_COL.red : HD_COL.blue; return foe ? (c.drone ? HD_COL.amber : HD_COL.red) : HD_COL.white; }
function hdLine(x, col, w) { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w || 1.6; x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 2; }
function hdText(x, s, px, py, col, size, align, weight) { x.font = `${weight || 600} ${Math.round(size)}px 'Barlow Condensed', 'Barlow', system-ui, sans-serif`; x.textAlign = align || 'center'; x.fillStyle = col; x.fillText(s, px, py); }
// arrow at the screen edge toward a point that is off screen
function hdEdge(x, pr, col, label, u) {
  let dx = pr.x - HD.w / 2, dy = pr.y - HD.h / 2; if (pr.behind) { dx = -dx; dy = -dy; if (Math.abs(dx) + Math.abs(dy) < 1) dy = 1; }
  const m = 46 * u, a = Math.atan2(dy, dx), sx = (HD.w / 2 - m) / Math.max(1e-3, Math.abs(Math.cos(a))), sy = (HD.h / 2 - m) / Math.max(1e-3, Math.abs(Math.sin(a))), k = Math.min(sx, sy);
  const ex = HD.w / 2 + Math.cos(a) * k, ey = HD.h / 2 + Math.sin(a) * k;
  x.save(); x.translate(ex, ey); x.rotate(a); hdLine(x, col, 2); x.beginPath(); x.moveTo(11 * u, 0); x.lineTo(-6 * u, -8 * u); x.lineTo(-2 * u, 0); x.lineTo(-6 * u, 8 * u); x.closePath(); x.fill(); x.restore();
  if (label) hdText(x, label, ex - Math.cos(a) * 24 * u, ey - Math.sin(a) * 24 * u + 4 * u, col, 13 * u);
}
function hudStep(dt) {
  const P = uiPlay(); uiFpsStep(dt);
  const c = $('hudc'); if (!c) return;
  const x = HD.x || (HD.x = c.getContext('2d')), d = G.hudDpr || 1;
  HD.w = c.width / d; HD.h = c.height / d; HD.u = cl(Math.min(HD.w, HD.h) / 720, .62, 1.4);
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
  if (!P || !HD.on) return;
  if (UB.jets.length) ubHide();
  if (UI.loading && P.state !== 'load') uiLoading(false);
  x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = 'round'; x.lineJoin = 'round';
  const me = P.me, u = HD.u;
  HD.txtT += dt; const txt = HD.txtT >= .1; if (txt) HD.txtT = 0;
  if (txt) hdTexts(P, me);
  if (!me || P.paused) return;
  hdVignette(x, P, me);
  if (!me.alive) return;
  const fp = typeof CAM !== 'undefined' && CAM.mode === 'cockpit';
  /* in the cockpit the head-up display glass already shows the pitch ladder, flight path marker and speed/altitude: don't draw a second set over the screen */
  if (!fp) hdAttitude(x, P, me, u, fp);
  hdMarkers(x, P, me, u);
  hdLanding(x, P, me, u);
  x.shadowBlur = 0;
  if (!fp) hdTapes(x, P, me, u);
  hdStatus(x, P, me, u);
  hdRadar(x, P, me, u);
  hdWarn(x, P, me, u);
  // hit marker
  if (P.hitT != null && G.t - P.hitT < .22) { const k = 1 - (G.t - P.hitT) / .22, s = (P.hitKill ? 16 : 10) * u, col = P.hitKill ? HD_COL.amber : HD_COL.white; hdLine(x, col, P.hitKill ? 3 : 2); x.globalAlpha = k; x.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { x.moveTo(HP1.x + a * s * .45, HP1.y + b * s * .45); x.lineTo(HP1.x + a * s, HP1.y + b * s); }); x.stroke(); x.globalAlpha = 1; }
  x.shadowBlur = 0;
}
// boresight (where the nose points), flight path marker (where the aircraft goes), horizon and a short pitch ladder
function hdAttitude(x, P, me, u, fp) {
  const col = HD_COL.hud;
  hdDir(me.fwd, HP1);
  if (!HP1.behind) {
    const gx = HP1.x, gy = HP1.y; hdLine(x, col, 1.6);
    // the "W" waterline symbol
    x.beginPath(); x.moveTo(gx - 16 * u, gy); x.lineTo(gx - 8 * u, gy); x.lineTo(gx - 4 * u, gy + 5 * u); x.lineTo(gx, gy); x.lineTo(gx + 4 * u, gy + 5 * u); x.lineTo(gx + 8 * u, gy); x.lineTo(gx + 16 * u, gy); x.stroke();
    // cannon heat arc and missile pips, only when the weapons are live
    if (me.armed && !P.noGuns) {
      const heat = cl(me.heat || 0, 0, 1); if (heat > .02) { const hc = me.overheat > 0 ? HD_COL.red : heat > .75 ? HD_COL.amber : HD_COL.hud2; hdLine(x, hc, 2.4); x.beginPath(); x.arc(gx, gy, 24 * u, PI * .75, PI * .75 + heat * PI * 1.5); x.stroke(); }
      const sp = me.spec || {}, dm = P.noDarts ? 0 : sp.darts || 0; if (dm) { const dn = me.darts || 0, rel = cl((me.dartRel || 0) / (sp.dartReload || 1), 0, 1); x.shadowBlur = 0; for (let i = 0; i < dm; i++) { const px = gx + (i - (dm - 1) / 2) * 9 * u, py = gy + 32 * u; x.fillStyle = i < dn ? col : 'rgba(134,247,164,.2)'; x.fillRect(px - 3 * u, py, 6 * u, 3 * u); if (i === dn && dn < dm) { x.fillStyle = col; x.fillRect(px - 3 * u, py, 6 * u * rel, 3 * u); } } }
    }
  }
  // flight path marker: a small circle with wings and a tail, where the velocity points
  if (me.vel && me.vel.lengthSq() > 4) {
    hdDir(V2.copy(me.vel).normalize(), HP3);
    if (HP3.vis && !HP3.behind) { const r = 6 * u; hdLine(x, col, 1.6); x.beginPath(); x.arc(HP3.x, HP3.y, r, 0, TAU); x.moveTo(HP3.x - r, HP3.y); x.lineTo(HP3.x - r - 10 * u, HP3.y); x.moveTo(HP3.x + r, HP3.y); x.lineTo(HP3.x + r + 10 * u, HP3.y); x.moveTo(HP3.x, HP3.y - r); x.lineTo(HP3.x, HP3.y - r - 6 * u); x.stroke(); }
  }
  // mouse aim circle
  if (typeof IN !== 'undefined' && IN && IN.aimMode && me.aim && !me.ground && !me.hoverOn) { hdDir(me.aim, HP2); if (!HP2.behind) { hdLine(x, 'rgba(242,245,247,.8)', 1.4); x.beginPath(); x.arc(HP2.x, HP2.y, 9 * u, 0, TAU); x.stroke(); } }
  // pitch ladder: the horizon and lines every 10 degrees around the current pitch, drawn along the horizon's tilt
  const hdg = Math.atan2(-me.fwd.x, -me.fwd.z), pitch = Math.asin(cl(me.fwd.y, -1, 1));
  const p0 = Math.round(pitch / (10 * DEG)) * 10;
  x.save(); x.beginPath(); x.rect(HD.w * .2, HD.h * .12, HD.w * .6, HD.h * .72); x.clip();
  for (let k = p0 - 20; k <= p0 + 20; k += 10) {
    if (k < -90 || k > 90) continue;
    const a = k * DEG, dirx = -Math.sin(hdg) * Math.cos(a), diry = Math.sin(a), dirz = -Math.cos(hdg) * Math.cos(a);
    hdDir(V2.set(dirx, diry, dirz), HP2); if (HP2.behind || !HP2.vis) continue;
    const rx = Math.cos(hdg), rz = -Math.sin(hdg);
    hdDir(V2.set(dirx + rx * .02, diry, dirz + rz * .02).normalize(), HP3);
    let ux = HP3.x - HP2.x, uy = HP3.y - HP2.y; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
    const w = (k === 0 ? 150 : 52) * u, gap = (k === 0 ? 30 : 22) * u;
    hdLine(x, k === 0 ? col : HD_COL.hud2, k === 0 ? 1.6 : 1.2);
    if (k < 0) x.setLineDash([6 * u, 5 * u]);
    x.beginPath(); x.moveTo(HP2.x - ux * w, HP2.y - uy * w); x.lineTo(HP2.x - ux * gap, HP2.y - uy * gap); x.moveTo(HP2.x + ux * gap, HP2.y + uy * gap); x.lineTo(HP2.x + ux * w, HP2.y + uy * w); x.stroke(); x.setLineDash([]);
    if (k !== 0) { x.shadowBlur = 0; hdText(x, String(Math.abs(k)), HP2.x + ux * (w + 12 * u), HP2.y + uy * (w + 12 * u) + 4 * u, HD_COL.hud2, 11 * u); }
  }
  x.restore();
  void fp;
}
function hdMarkers(x, P, me, u) {
  const lockT = me.lock && me.lock.tgt, offs = [];
  for (const o of P.crafts || []) {
    if (o === me || !o.alive || !o.pos) continue;
    const dist = o.pos.distanceTo(me.pos), col = hdColOf(me, o, P), foe = hdFoe(me, o);
    hdProj(o.pos, HP2);
    if (HP2.vis && !HP2.behind) {
      const s = cl(900 / Math.max(dist, 1) * 14, 8, 22) * u; hdLine(x, col, 1.5);
      x.beginPath(); const L = s * .45;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { x.moveTo(HP2.x + a * s, HP2.y + b * s - b * L); x.lineTo(HP2.x + a * s, HP2.y + b * s); x.lineTo(HP2.x + a * s - a * L, HP2.y + b * s); });
      x.stroke();
      if (foe && dist < 4000) hdText(x, dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km', HP2.x, HP2.y + s + 13 * u, col, 12 * u);
      if (o === lockT || dist < 900 || !foe) hdText(x, o.name || '', HP2.x, HP2.y - s - 6 * u, col, 12 * u, 'center', 500);
    } else if (foe && dist < 3500) offs.push([dist, o, col]);
  }
  offs.sort((a, b) => a[0] - b[0]); offs.slice(0, 5).forEach(([dist, o, col]) => { hdProj(o.pos, HP2); hdEdge(x, HP2, col, '', u); });
  // missile lock-on box and the cannon lead circle
  if (lockT && lockT.alive && lockT.pos) {
    hdProj(lockT.pos, HP2);
    if (!HP2.behind) {
      const k = cl(me.lock.k || 0, 0, 1), locked = !!me.lock.locked, col = locked ? HD_COL.red : HD_COL.amber, r = lp(50, 18, k) * u;
      hdLine(x, col, 2); x.beginPath(); x.arc(HP2.x, HP2.y, r, 0, TAU); if (locked) { x.moveTo(HP2.x - r - 6 * u, HP2.y); x.lineTo(HP2.x - r + 4 * u, HP2.y); x.moveTo(HP2.x + r + 6 * u, HP2.y); x.lineTo(HP2.x + r - 4 * u, HP2.y); } x.stroke();
      hdText(x, locked ? 'LOCK' : 'LOCKING', HP2.x, HP2.y - r - 8 * u, col, 13 * u, 'center', 700);
    } else hdEdge(x, HP2, HD_COL.amber, 'LOCK', u);
  }
  if (me.armed && !P.noGuns) {
    let tg = lockT && lockT.alive ? lockT : null;
    if (!tg) { let best = 1800; for (const o of P.crafts || []) { if (o === me || !o.alive || !hdFoe(me, o)) continue; const dd = o.pos.distanceTo(me.pos); if (dd < best && V2.subVectors(o.pos, me.pos).normalize().dot(me.fwd) > .8) { best = dd; tg = o; } } }
    if (tg && tg.vel) { const dd = tg.pos.distanceTo(me.pos), tt = dd / (900 + (me.spd || 0)); hdProj(V1.copy(tg.pos).addScaledVector(tg.vel, tt), HP2); if (HP2.vis && !HP2.behind && dd < 1600) { hdLine(x, HD_COL.hud, 1.4); x.beginPath(); x.arc(HP2.x, HP2.y, 8 * u, 0, TAU); x.stroke(); x.beginPath(); x.arc(HP2.x, HP2.y, 1.6 * u, 0, TAU); x.fill(); } }
  }
  // gates (race / course / stunt / lesson)
  if (Array.isArray(P.gates) && P.gates.length && P.mode !== 'stunt') {
    const gi = P.tutorial ? (P.tut && P.tut.gk === 'app' ? P.tut.app : P.tut ? P.tut.rings : 0) : me.gate;
    if (gi != null && P.gates[gi]) for (let i = 1; i >= 0; i--) {
      const g = P.gates[gi + i]; if (!g || !g.p) continue; hdProj(g.p, HP2); const dist = g.p.distanceTo(me.pos);
      if (HP2.vis && !HP2.behind) { const col = i ? 'rgba(242,181,68,.4)' : HD_COL.gate; hdLine(x, col, i ? 1.2 : 2); const r = cl((g.r || 40) * 600 / Math.max(dist, 1), 10, 160) * u; x.beginPath(); x.arc(HP2.x, HP2.y, r, 0, TAU); x.stroke(); if (!i) hdText(x, 'GATE ' + (gi + 1) + ' · ' + Math.round(dist) + ' m', HP2.x, HP2.y - r - 8 * u, HD_COL.gate, 13 * u); }
      else if (!i) hdEdge(x, HP2, HD_COL.gate, Math.round(dist) + ' m', u);
    }
  }
  // the mode's target: a rescue site, home base, a runway
  const T = P.target;
  if (T && T.p) {
    const dist = Math.hypot(T.p.x - me.pos.x, T.p.z - me.pos.z), lab = (T.label || '') + ' · ' + (dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km');
    hdProj(V1.set(T.p.x, T.p.y + 4, T.p.z), HP2);
    if (HP2.vis && !HP2.behind) { const s = 11 * u; hdLine(x, HD_COL.mark, 2); x.beginPath(); x.moveTo(HP2.x, HP2.y - s); x.lineTo(HP2.x + s, HP2.y); x.lineTo(HP2.x, HP2.y + s); x.lineTo(HP2.x - s, HP2.y); x.closePath(); x.stroke(); hdText(x, lab, HP2.x, HP2.y - s - 8 * u, HD_COL.mark, 13 * u, 'center', 700); }
    else hdEdge(x, HP2, HD_COL.mark, T.label || '', u);
  }
}
// landing guidance: on approach to a runway (gear down, or the Landing Challenge) a glide-path and centreline scale and the runway outline
function hdLanding(x, P, me, u) {
  if (me.ground || me.hoverOn || typeof GW === 'undefined' || !GW.rw || !GW.rw.length) return;
  let rw = P.target && P.target.rw;
  if (!rw && me.gearDown) { const n = gmNearRw(me.pos); if (n) { const l = gmRwLocal(n, me.pos); if (l.along < -n.len / 2 + 200 && l.along > -n.len / 2 - 7000 && Math.abs(l.lat) < 800) rw = n; } }
  if (!rw) return;
  gmRwFrame(rw);
  const l = gmRwLocal(rw, me.pos), aimA = gmRwLocal(rw, rw._aim).along, dist = aimA - l.along;
  if (dist < -rw.len) return;
  // runway outline
  const hl = rw.len / 2, hw = rw.w / 2, pts = [[-hl, -hw], [-hl, hw], [hl, hw], [hl, -hw]].map(([a, b]) => { const p = V1.copy(rw.p).addScaledVector(rw._d, a).addScaledVector(rw._r, b); hdProj(p, HP2); return [HP2.x, HP2.y, HP2.behind]; });
  if (!pts.some(p => p[2]) && dist > 150) { hdLine(x, HD_COL.hud2, 1.4); x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke(); }
  if (dist < 30) return;
  // deviations: glide path (3 degrees to the aim point) in metres, centreline in metres
  const want = rw._aim.y + Math.tan(3 * DEG) * dist + (me.gearY || 2), gs = me.pos.y - want, loc = l.lat;
  const cx = HD.w / 2, cy = HD.h / 2, sx = cx + Math.min(HD.w * .26, 250 * u), sh = 110 * u, sw = 140 * u, by = cy + Math.min(HD.h * .3, 170 * u);
  hdLine(x, HD_COL.hud, 1.4);
  // glide path scale (right): dots every 1 unit, diamond shows where the path is (above = fly up)
  for (let i = -2; i <= 2; i++) { x.beginPath(); x.arc(sx, cy + i * sh / 4, i ? 2.4 * u : 0, 0, TAU); x.stroke(); }
  x.beginPath(); x.moveTo(sx - 9 * u, cy); x.lineTo(sx + 9 * u, cy); x.stroke();
  const gk = cl(gs / Math.max(8, dist * .012), -2.2, 2.2), gy = cy + gk * sh / 4;
  x.fillStyle = Math.abs(gk) < .6 ? HD_COL.hud : HD_COL.amber; x.beginPath(); x.moveTo(sx, gy - 7 * u); x.lineTo(sx + 6 * u, gy); x.lineTo(sx, gy + 7 * u); x.lineTo(sx - 6 * u, gy); x.closePath(); x.fill();
  hdText(x, 'GS', sx, cy - sh / 2 - 10 * u, HD_COL.hud2, 11 * u);
  // centreline scale (below)
  for (let i = -2; i <= 2; i++) { x.beginPath(); x.arc(cx + i * sw / 4, by, i ? 2.4 * u : 0, 0, TAU); x.stroke(); }
  x.beginPath(); x.moveTo(cx, by - 9 * u); x.lineTo(cx, by + 9 * u); x.stroke();
  const lk = cl(-loc / Math.max(6, dist * .02), -2.2, 2.2), lx = cx + lk * sw / 4;
  x.fillStyle = Math.abs(lk) < .6 ? HD_COL.hud : HD_COL.amber; x.beginPath(); x.moveTo(lx - 7 * u, by); x.lineTo(lx, by - 6 * u); x.lineTo(lx + 7 * u, by); x.lineTo(lx, by + 6 * u); x.closePath(); x.fill();
  const head = Math.abs(tutAng(Math.atan2(me.fwd.x, me.fwd.z) - Math.atan2(rw._d.x, rw._d.z))) / DEG;
  hdText(x, (rw.name || 'RWY').toUpperCase() + ' · ' + (dist > 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m') + (head > 25 ? ' · TURN TO ALIGN' : ''), cx, by + 24 * u, HD_COL.hud, 13 * u, 'center', 600);
  const va = gmVapp(me) * 3.6, sk = me.spd * 3.6 - va, vs = -(me.vs || 0);
  const note = !me.gearDown ? 'GEAR' : gk > .8 ? 'HIGH' : gk < -.8 ? 'LOW' : sk > va * .18 ? 'FAST' : sk < -va * .12 ? 'SLOW' : vs > me.spec.sinkHard * 1.4 && dist < 1500 ? 'SINK RATE' : '';
  if (note) hdText(x, note, cx, by + 42 * u, HD_COL.amber, 15 * u, 'center', 700);
}
// speed tape (left), altitude tape (right), heading tape (top)
function hdTapes(x, P, me, u) {
  const cx = HD.w / 2, cy = HD.h / 2, col = HD_COL.hud, off = Math.min(HD.w * .32, 250 * u), th = Math.min(HD.h * .36, 220 * u);
  const kmh = (me.spd || 0) * 3.6, alt = me.pos.y, agl = me.agl != null ? Math.max(0, me.agl) : alt;
  const tape = (px, v, step, label, right, k) => {
    const half = th / 2, ppu = half / (step * 2.5);
    hdLine(x, HD_COL.hud2, 1.2); x.beginPath(); x.moveTo(px, cy - half); x.lineTo(px, cy + half); x.stroke();
    x.save(); x.beginPath(); x.rect(px - 70 * u, cy - half, 140 * u, th); x.clip();
    const v0 = Math.floor((v - step * 3) / step) * step;
    for (let t = v0; t <= v + step * 3; t += step / 2) {
      const y = cy - (t - v) * ppu, major = Math.abs(t / step - Math.round(t / step)) < 1e-6; if (t < 0 && k) continue;
      hdLine(x, HD_COL.hud2, 1.2); x.beginPath(); x.moveTo(px, y); x.lineTo(px + (right ? 1 : -1) * (major ? 10 : 5) * u, y); x.stroke();
      if (major) { x.shadowBlur = 0; hdText(x, String(Math.round(t)), px + (right ? 14 : -14) * u, y + 4 * u, HD_COL.hud2, 12 * u, right ? 'left' : 'right'); }
    }
    x.restore();
    const bw = 62 * u, bh = 24 * u, bx = right ? px + 6 * u : px - 6 * u - bw;
    x.fillStyle = 'rgba(8,12,10,.55)'; x.fillRect(bx, cy - bh / 2, bw, bh); hdLine(x, col, 1.4); x.strokeRect(bx, cy - bh / 2, bw, bh);
    hdText(x, String(Math.round(v)), bx + bw / 2, cy + 6.5 * u, HD_COL.white, 18 * u, 'center', 700);
    hdText(x, label, bx + bw / 2, cy - bh / 2 - 6 * u, col, 11 * u, 'center', 600);
  };
  tape(cx - off, kmh, 50, me.boosting ? 'KM/H  BOOST' : 'KM/H', false, true);
  tape(cx + off, alt, 100, 'ALT M', true, false);
  // radar altitude and vertical speed under the altitude box, G and ground speed under the speed box
  const vs = me.vs || 0;
  hdText(x, 'R ' + (agl < 1000 ? Math.round(agl) : (agl / 1000).toFixed(1) + 'k'), cx + off + 6 * u, cy + th / 2 + 16 * u, agl < 60 && !me.ground ? HD_COL.amber : col, 13 * u, 'left', 600);
  hdText(x, 'VS ' + (vs >= 0 ? '+' : '') + vs.toFixed(1), cx + off + 6 * u, cy + th / 2 + 32 * u, vs < -(me.spec.sinkHard || 3) * 1.5 && agl < 150 ? HD_COL.amber : col, 13 * u, 'left', 600);
  hdText(x, 'G ' + (me.gl || 1).toFixed(1), cx - off - 6 * u, cy + th / 2 + 16 * u, col, 13 * u, 'right', 600);
  hdText(x, 'THR ' + Math.round((me.thr || 0) * 100) + '%', cx - off - 6 * u, cy + th / 2 + 32 * u, col, 13 * u, 'right', 600);
  // heading tape
  const hdg = ((Math.atan2(me.fwd.x, -me.fwd.z) / DEG) % 360 + 360) % 360, ty = Math.max(66 * u, HD.h * .1) + (document.body.classList.contains('tc-on') ? 18 * u : 0), tw = Math.min(HD.w * .4, 300 * u), ppd = tw / 60;
  x.save(); x.beginPath(); x.rect(cx - tw / 2, ty - 20 * u, tw, 40 * u); x.clip();
  for (let dgr = Math.floor((hdg - 32) / 5) * 5; dgr <= hdg + 32; dgr += 5) {
    const px = cx + (dgr - hdg) * ppd, n = ((dgr % 360) + 360) % 360, major = n % 10 === 0;
    hdLine(x, HD_COL.hud2, 1.2); x.beginPath(); x.moveTo(px, ty); x.lineTo(px, ty + (major ? 8 : 4) * u); x.stroke();
    if (n % 30 === 0) { x.shadowBlur = 0; hdText(x, n === 0 ? 'N' : n === 90 ? 'E' : n === 180 ? 'S' : n === 270 ? 'W' : String(n / 10).padStart(2, '0'), px, ty - 4 * u, HD_COL.hud2, 12 * u); }
  }
  x.restore();
  hdLine(x, col, 1.4); x.beginPath(); x.moveTo(cx, ty + 10 * u); x.lineTo(cx - 5 * u, ty + 17 * u); x.lineTo(cx + 5 * u, ty + 17 * u); x.closePath(); x.stroke();
  hdText(x, String(Math.round(hdg)).padStart(3, '0'), cx, ty + 31 * u, HD_COL.white, 13 * u, 'center', 700);
}
// systems: gear, flaps, brakes, hover, boost, hull (combat), weapons
function hdStatus(x, P, me, u) {
  const touch = document.body.classList.contains('tc-on'), sp = me.spec || {};
  const bx = touch ? HD.w / 2 - 150 * u : 22 * u, by = touch ? HD.h - (HD.h > HD.w ? 210 : 30) * u : HD.h - 30 * u;
  const items = [];
  const gearTxt = me.gear > .98 ? 'GEAR DN' : me.gear < .02 ? 'GEAR UP' : 'GEAR ···', gearCol = me.gear > .98 ? HD_COL.hud : me.gear < .02 ? 'rgba(242,245,247,.6)' : HD_COL.amber;
  items.push([gearTxt, gearCol]);
  if (me.flaps > .05) items.push(['FLAPS', HD_COL.hud]);
  if (me.ground && (me.brakeK || me.thr < .03)) items.push([me.brakeK ? 'BRAKES' : 'PARK', HD_COL.amber]);
  if (sp.hover) items.push([me.hoverOn ? 'HOVER ' + Math.round((me.thr || 0) * 100) + '%' : 'HOVER OFF', me.hoverOn ? HD_COL.amber : 'rgba(242,245,247,.6)']);
  if (P.modeDef.armed || P.mode === 'drones') { const hp = cl((me.hp || 0) / (sp.hp || 1), 0, 1); items.push(['HULL ' + Math.round(hp * 100) + '%', hp < .3 ? HD_COL.red : HD_COL.hud]); if (me.armed && !P.noDarts) items.push(['MSL ' + (me.darts || 0), HD_COL.hud]); }
  let px = bx; x.shadowBlur = 0;
  for (const [t, c] of items) { x.font = `600 ${Math.round(13 * u)}px 'Barlow Condensed', system-ui, sans-serif`; const w = x.measureText(t).width + 14 * u; x.fillStyle = 'rgba(8,12,10,.45)'; x.fillRect(px, by - 16 * u, w, 22 * u); x.strokeStyle = c; x.lineWidth = 1.2; x.strokeRect(px, by - 16 * u, w, 22 * u); hdText(x, t, px + w / 2, by, c, 13 * u, 'center', 600); px += w + 6 * u; }
  // boost tank
  const k = cl((me.boost || 0) / (sp.boostCap || 1), 0, 1), w = 90 * u; x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(px, by - 6 * u, w, 4 * u); x.fillStyle = me.boosting ? HD_COL.amber : HD_COL.hud; x.fillRect(px, by - 6 * u, w * k, 4 * u); hdText(x, 'BOOST', px + w / 2, by - 10 * u, HD_COL.hud2, 10 * u);
}
function hdRadar(x, P, me, u) {
  const touch = document.body.classList.contains('tc-on'), r = Math.min(70 * u, HD.h * .15), rx = touch ? 22 * u + r : HD.w - r - 22 * u, ry = touch ? 64 + r : HD.h - r - 26 * u, range = P.target ? 6000 : 3500;
  x.shadowBlur = 0; x.fillStyle = 'rgba(8,12,10,.5)'; x.beginPath(); x.arc(rx, ry, r, 0, TAU); x.fill();
  hdLine(x, HD_COL.hud2, 1); x.beginPath(); x.arc(rx, ry, r, 0, TAU); x.stroke(); x.globalAlpha = .4; x.beginPath(); x.arc(rx, ry, r / 2, 0, TAU); x.moveTo(rx, ry - r); x.lineTo(rx, ry + r); x.moveTo(rx - r, ry); x.lineTo(rx + r, ry); x.stroke(); x.globalAlpha = 1; x.shadowBlur = 0;
  const a = Math.atan2(me.fwd.x, -me.fwd.z), ca = Math.cos(a), sa = Math.sin(a), k = r / range;
  const loc = (p, o) => { const dx = p.x - me.pos.x, dz = p.z - me.pos.z; o[0] = (dx * ca + dz * sa) * k; o[1] = (-dx * sa + dz * ca) * k; const d = Math.hypot(o[0], o[1]); if (d > r - 3) { o[0] *= (r - 3) / d; o[1] *= (r - 3) / d; } return o; };
  const o = [0, 0], o2 = [0, 0];
  x.save(); x.beginPath(); x.arc(rx, ry, r - 1, 0, TAU); x.clip();
  if (typeof GW !== 'undefined') for (const rw of GW.rw) { gmRwFrame(rw); const a1 = V1.copy(rw.p).addScaledVector(rw._d, -rw.len / 2), a2 = V2.copy(rw.p).addScaledVector(rw._d, rw.len / 2); const dx1 = a1.x - me.pos.x, dz1 = a1.z - me.pos.z, dx2 = a2.x - me.pos.x, dz2 = a2.z - me.pos.z; x.strokeStyle = 'rgba(242,245,247,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(rx + (dx1 * ca + dz1 * sa) * k, ry + (-dx1 * sa + dz1 * ca) * k); x.lineTo(rx + (dx2 * ca + dz2 * sa) * k, ry + (-dx2 * sa + dz2 * ca) * k); x.stroke(); }
  x.restore();
  if (P.target && P.target.p) { loc(P.target.p, o); x.fillStyle = HD_COL.mark; x.beginPath(); x.moveTo(rx + o[0], ry + o[1] - 5 * u); x.lineTo(rx + o[0] + 5 * u, ry + o[1]); x.lineTo(rx + o[0], ry + o[1] + 5 * u); x.lineTo(rx + o[0] - 5 * u, ry + o[1]); x.fill(); }
  if (Array.isArray(P.gates) && P.gates.length) { const gi = P.tutorial && P.tut ? (P.tut.gk === 'app' ? P.tut.app : P.tut.rings) : me.gate; const g = P.gates[gi]; if (g && P.mode !== 'stunt') { loc(g.p, o); x.fillStyle = HD_COL.gate; x.fillRect(rx + o[0] - 3 * u, ry + o[1] - 3 * u, 6 * u, 6 * u); } }
  for (const c of P.crafts || []) if (c !== me && c.alive && c.pos) { loc(c.pos, o); x.fillStyle = hdColOf(me, c, P); x.beginPath(); x.arc(rx + o[0], ry + o[1], 2.6 * u, 0, TAU); x.fill(); }
  void o2;
  x.fillStyle = HD_COL.white; x.beginPath(); x.moveTo(rx, ry - 6 * u); x.lineTo(rx + 4 * u, ry + 4 * u); x.lineTo(rx - 4 * u, ry + 4 * u); x.closePath(); x.fill();
  hdText(x, (range / 1000).toFixed(1) + ' km', rx, ry + r + 13 * u, HD_COL.hud2, 10 * u);
}
function hdWarn(x, P, me, u) {
  const blink = Math.sin(G.t * 12) > -.2, list = [];
  if (me.incoming > 0) list.push(['MISSILE', HD_COL.red, true]);
  else if (me.lockedBy > 0) list.push(['LOCKED ON', HD_COL.amber, true]);
  if (me.warn === 'ground') list.push(['PULL UP', HD_COL.red, true]);
  else if (me.warn === 'gear') list.push(['TOO LOW · GEAR', HD_COL.amber, true]);
  else if (me.warn === 'sink') list.push(['SINK RATE', HD_COL.amber, true]);
  else if (me.warn === 'stall') list.push(['STALL', HD_COL.amber, true]);
  if (me.overheat > 0) list.push(['CANNON HOT', HD_COL.amber, false]);
  let y = HD.h * .3;
  for (const [t, col, b] of list) { if (!b || blink) hdText(x, t, HD.w / 2, y, col, 24 * u, 'center', 700); y += 28 * u; }
}
function hdVignette(x, P, me) {
  const sp = me.spec || {}, hpk = sp.hp ? me.hp / sp.hp : 1, low = me.alive && hpk < .3 && P.modeDef.armed ? (.14 + .08 * Math.sin(G.t * 6)) * (1 - hpk / .3) : 0, k = Math.max(cl(P.dmgFlash || 0, 0, 1) * .45, low);
  let flash = 0; if (typeof WORLD !== 'undefined' && WORLD && WORLD.lightning) { const a = G.t - WORLD.lightning; if (a >= 0 && a < .25) flash = (1 - a / .25) * .25; }
  if (k > .01) { const g = x.createRadialGradient(HD.w / 2, HD.h / 2, Math.min(HD.w, HD.h) * .3, HD.w / 2, HD.h / 2, Math.max(HD.w, HD.h) * .72); g.addColorStop(0, 'rgba(120,30,20,0)'); g.addColorStop(1, `rgba(120,30,20,${k})`); x.fillStyle = g; x.fillRect(0, 0, HD.w, HD.h); }
  if (flash > .01) { x.fillStyle = `rgba(230,240,255,${flash})`; x.fillRect(0, 0, HD.w, HD.h); }
}
// context hints for keys and touch (what to press right now)
function hdHint(P, me) {
  if (!S.set.hints || !me || !me.alive || P.state !== 'play') return '';
  const t = document.body.classList.contains('tc-on'), K = a => typeof keyOf === 'function' ? keyOf(a) : a, sp = me.spec;
  if (me.ground) {
    if (me.hoverOn) return t ? 'Throttle above half to lift off · HOVER to leave hover mode' : 'Throttle up (' + K('throttleUp') + ') to lift off vertically · ' + K('hover') + ' leaves hover mode';
    if (me.spd < 3 && me.thr < .1) return t ? 'Slide THR up to roll · stick steers' + (sp.hover ? ' · HOVER for a vertical takeoff' : '') : 'Hold ' + K('throttleUp') + ' to throttle up · ' + K('yawLeft') + '/' + K('yawRight') + ' or ' + K('rollLeft') + '/' + K('rollRight') + ' steer' + (sp.hover ? ' · ' + K('hover') + ' hover' : '');
    if (me.spd > sp.vrot * .8 && me.thr > .3) return t ? 'Rotate: pull the stick down to lift off' : 'Rotate: pull back (' + K('pitchUp') + ') to lift off';
    if (me.thr < .2 && me.spd > 3) return t ? 'BRAKE to stop' : 'Hold ' + K('brake') + ' to brake';
    return '';
  }
  if (me.hoverOn) return t ? 'THR half = hold height · stick slides and turns · HOVER to fly on the wings' : 'Throttle 50% holds height · ' + K('pitchDown') + '/' + K('pitchUp') + '/' + K('rollLeft') + '/' + K('rollRight') + ' slide · ' + K('yawLeft') + '/' + K('yawRight') + ' turn · ' + K('hover') + ' to fly on the wings';
  if (me.gearDown && me.gear > .9 && (me.agl ?? 999) > 60 && G.t - (me.takeoffT || -99) < 25) return t ? 'GEAR to raise the landing gear' : K('gear') + ' raises the landing gear';
  if (me.gearDown && gmNearLanding(me) && (me.agl ?? 999) < 400) return t ? 'Throttle back, keep it gentle, BRAKE after touchdown' : 'Throttle back (' + K('throttleDown') + '), gentle touchdown, then hold ' + K('brake');
  if (P.t > 12 && P.t < 19 && !S.seen.viewTip) { if (P.t > 18.5) { S.seen.viewTip = 1; saveSoon(); } return t ? 'Tap 1ST / 3RD (top left) to switch between cockpit and chase view' : 'Press ' + K('camera') + ' to switch between first person (cockpit) and third person (chase)'; }
  if (P.mode === 'drones' && me.armed && P.t < 30) return t ? 'FIRE: cannon · hold a drone in the circle to lock, then MSL' : K('fire') + ': cannon · keep a drone near the nose to lock, then ' + K('missile') + ': missile';
  if (P.mode === 'stunt' && P.t < 20) return t ? 'Pull through a full loop, or roll all the way round' : 'Hold ' + K('pitchUp') + ' for a loop, ' + K('rollLeft') + ' or ' + K('rollRight') + ' for a roll';
  return '';
}
// text that changes slowly: score, timer, objective, centre messages, popups, hints, scoreboard (≤10 Hz)
function hdTexts(P, me) {
  const md = P.modeDef || MODEBY[P.mode] || {}, tl = P.timeLeft > 0 ? fmtTime(P.timeLeft) : '', crafts = P.crafts || [];
  let top = '', obj = '';
  const sl = P.cfg && P.cfg.scoreLimit;
  if (md.team && Array.isArray(P.teams)) top = `<span class="tb blue">${fmt(P.teams[0] || 0)}</span><span class="tvs">${sl ? 'to ' + fmt(sl) : 'vs'}</span><span class="tb red">${fmt(P.teams[1] || 0)}</span>`;
  else if (P.mode === 'race' && me) { const laps = P.laps || (P.cfg && P.cfg.laps) || 0; const pos = 1 + crafts.filter(c => c !== me && ((c.lap || 0) > (me.lap || 0) || ((c.lap || 0) === (me.lap || 0) && (c.gate || 0) > (me.gate || 0)))).length; top = `<span class="tl">LAP <b>${Math.min(laps || 1, (me.lap || 0) + 1)}/${laps || '–'}</b></span><span class="tl">POS <b>${pos}/${crafts.length}</b></span>`; }
  else if ((P.mode === 'course' || P.mode === 'canyon') && P.course) top = `<span class="tl">TIME <b>${(+P.course.time || 0).toFixed(1)}</b></span>${P.course.pen ? `<span class="tl warn">+${P.course.pen}s</span>` : ''}`;
  else if (P.obj) top = `<span class="tl"><b>${esc(P.obj.t)}</b></span>`;
  else if (me && (P.mode === 'combat')) { const place = 1 + crafts.filter(c => c !== me && (c.score || 0) > (me.score || 0)).length; top = `<span class="tl">SCORE <b>${fmt(me.score || 0)}</b>${sl ? ' / ' + sl : ''}</span><span class="tl">#<b>${place}</b> of ${crafts.length}</span>`; }
  if (P.obj && P.obj.s) obj = esc(P.obj.s) + (P.obj.k >= 0 ? `<i class="hd-prog"><b style="width:${Math.round(cl(P.obj.k, 0, 1) * 100)}%"></b></i>` : '');
  else if ((P.mode === 'race' || P.mode === 'course' || P.mode === 'canyon') && me && P.gates) obj = `Gate ${Math.min((me.gate || 0) + 1, P.gates.length)} / ${P.gates.length}`;
  const tm = $('hdTimer'); if (tm && tm.textContent !== tl) { tm.textContent = tl; tm.classList.toggle('low', P.timeLeft > 0 && P.timeLeft < 30); }
  if (top !== HD.lastTop) { HD.lastTop = top; const e = $('hdScore'); if (e) e.innerHTML = top; }
  if (obj !== HD.lastObj) { HD.lastObj = obj; const e = $('hdObj'); if (e) e.innerHTML = obj; }
  // centre: respawn / out of bounds
  let cmsg = '';
  if (me && !me.alive && P.state === 'play') cmsg = me.respawnT > 0 && (!P.md.canRespawn || P.md.canRespawn(me)) ? `<b>${me.drone ? 'DOWN' : 'CRASHED'}</b><span>Back in the air in ${Math.ceil(me.respawnT)}</span>` : '<b>CRASHED</b>';
  else if (me && me.out) cmsg = `<b class="warn">TURN BACK: LEAVING THE AREA</b><span>${Math.max(0, Math.ceil(8 - (me.oobT || 0)))}</span>`;
  if (cmsg !== HD.lastC) { HD.lastC = cmsg; const e = $('hdCenter'); if (e) { e.innerHTML = cmsg; e.classList.toggle('on', !!cmsg); } }
  // score popups (stunts, rescues, landings, drones)
  const pops = (P.pops || []).map(p => `<div class="pp" style="--a:${cl(1 - (P.t - p.at) / 2.4, 0, 1)}"><b>${esc(p.t)}</b>${p.pts ? `<span>${p.pts > 0 ? '+' : ''}${fmt(p.pts)}</span>` : ''}${p.x ? `<small>${esc(p.x)}</small>` : ''}</div>`).join('');
  if (pops !== HD.lastPop) { HD.lastPop = pops; const e = $('hdPops'); if (e) e.innerHTML = pops; }
  /* no hint while a big centre message (wave, crash, airborne...) is up: on phones they land on top of each other */
  const bmEl = $('bigmsg'), hint = bmEl && bmEl.classList.contains('in') ? '' : hdHint(P, me);
  if (hint !== HD.lastHint) { HD.lastHint = hint; const e = $('hdHint'); if (e) { e.textContent = hint; e.classList.toggle('on', !!hint); } }
  // scoreboard while the key is held
  const want = typeof IN !== 'undefined' && IN && !!IN.scores, sb = $('hdSb');
  if (sb && (want || HD.sbOn)) {
    HD.sbOn = want; sb.classList.toggle('on', want);
    if (want) { const rows = crafts.filter(c => !c.drone || P.online).slice().sort((a, b) => (b.score || 0) - (a.score || 0)); sb.innerHTML = `<table class="tbl"><tr><th>#</th><th>Pilot</th><th>Hits</th><th>Down</th><th>Score</th><th>Ping</th></tr>${rows.map((c, i) => `<tr class="${c.me ? 'me' : ''}"><td>${i + 1}</td><td><i style="background:${c.team === 0 ? '#7fb6ff' : c.team === 1 ? '#ff8f7a' : c.me ? '#f2b544' : '#6b7480'}"></i>${esc(c.name || '')}${c.bot ? ' <em>' + (c.drone ? 'DRONE' : 'AI') + '</em>' : ''}</td><td>${c.kills || 0}</td><td>${c.deaths || 0}</td><td>${fmt(c.score || 0)}</td><td>${c.remote && c.ping ? Math.round(c.ping) : c.bot ? '—' : ''}</td></tr>`).join('')}</table>`; }
  }
  const tc = $('tc');
  if (tc && HD.tc) {
    const T = hdT(), th = tc.querySelector('.tc-thr'); if (th) { const k = T.thr >= 0 ? T.thr : cl(me && me.thr || 0, 0, 1); th.style.setProperty('--k', k); }
    tc.classList.toggle('hide', !!P.paused || P.state === 'end');
    // only the buttons that make sense right now
    const armed = !!(me && me.armed && !P.noGuns), msl = armed && !P.noDarts, hov = !!(me && me.spec && me.spec.hover);
    const key = [armed, msl, hov, me && me.ground].join();
    if (key !== HD.lastBtn) { HD.lastBtn = key; tc.classList.toggle('armed', armed); tc.classList.toggle('mslon', msl); tc.classList.toggle('hov', hov); tc.classList.toggle('gnd', !!(me && me.ground)); }
  }
}
