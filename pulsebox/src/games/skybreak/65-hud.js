/* ---------- the in-flight HUD: canvas #hudc for everything that moves every frame (reticles, brackets, tapes, radar,
   warnings, hit markers, vignette), DOM for text that changes slowly (score, timer, objective, scoreboard; ≤10 Hz),
   and the touch controls (virtual stick, FIRE / DART / BOOST, throttle slider, CAM, PAUSE) which write TOUCH_IN. */
const HD = { on: false, x: null, txtT: 1, sbT: 0, sbOn: false, touchSeen: false, tc: null, stick: null, thrId: null, w: 1, h: 1, u: 1, lastTop: '', lastObj: '', lastC: '', flashT: 0 };
const HD_COL = { me: '#39d0ff', foe: '#ff4b5c', amber: '#ffb238', blue: '#3d8bff', red: '#ff4b5c', good: '#45e08a', white: '#e8f1ff', gate: '#ffd23f' };
const hdT = () => typeof TOUCH_IN !== 'undefined' && TOUCH_IN ? TOUCH_IN : (window.SB_TOUCH = window.SB_TOUCH || { sx: 0, sy: 0, yaw: 0, thr: -1, fire: false, msl: false, boost: false, active: false });
function hudInit() {
  const h = $('hud'); if (!h) return;
  h.innerHTML = `<div class="hd-top"><div class="hd-score" id="hdScore"></div><div class="hd-timer" id="hdTimer"></div><div class="hd-obj" id="hdObj"></div></div>
    <div class="hd-center" id="hdCenter"></div><div class="hd-sb" id="hdSb"></div>
    <div class="hd-btns"><button class="hd-b" data-hd="pause" aria-label="Pause">${uiIc('pause')}</button><button class="hd-b" data-hd="cam" aria-label="Change camera">${uiIc('eye')}</button></div>
    <div id="tc"></div>`;
  h.querySelectorAll('[data-hd]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); if (b.dataset.hd === 'pause') { if (typeof pauseMatch === 'function') pauseMatch(true); } else if (typeof camToggle === 'function') camToggle(); }));
  addEventListener('touchstart', () => { if (!HD.touchSeen) { HD.touchSeen = true; if (HD.on) hudControls(); } }, { passive: true, capture: true });
}
function hudShow(on) {
  HD.on = !!on; const h = $('hud'); if (!h) return;
  h.classList.toggle('on', HD.on); document.body.classList.toggle('hud-on', HD.on);
  if (on) { if (typeof uiLoading === 'function' && UI.loading) uiLoading(false); if (typeof ubHide === 'function') ubHide(); HD.lastTop = HD.lastObj = HD.lastC = ''; HD.txtT = 1; }
  const c = $('hudc'); if (c) { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); }
  hudControls();
}
// builds or removes the touch controls (scheme 'touch', or a touch seen on this device); gameplay calls it when the scheme flips
function hudControls() {
  const box = $('tc'); if (!box) return;
  const want = HD.on && (S.set.control === 'touch' || HD.touchSeen);
  const T = hdT();
  if (!want) { box.innerHTML = ''; box.className = ''; HD.tc = null; Object.assign(T, { sx: 0, sy: 0, yaw: 0, fire: false, msl: false, boost: false, active: false }); document.body.classList.remove('tc-on'); return; }
  document.body.classList.add('tc-on');
  box.className = 'tc' + (S.set.touchLeft ? ' flip' : '');
  if (HD.tc === box && box.firstChild) { T.active = true; return; }
  box.innerHTML = `<div class="tc-zone"></div><div class="tc-stick"><i></i></div>
    <div class="tc-btns"><button class="tc-b fire" data-k="fire">FIRE</button><button class="tc-b msl" data-k="msl">DART</button><button class="tc-b boost" data-k="boost">BOOST</button></div>
    <div class="tc-thr"><i></i><b></b><span>THR</span></div>`;
  HD.tc = box; T.active = true; if (T.thr == null) T.thr = -1;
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
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); b._id = e.pointerId; b.setPointerCapture(e.pointerId); hdT()[k] = true; b.classList.add('on'); if (k === 'msl') setTimeout(() => { if (b._id == null) hdT().msl = false; }, 120); });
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
const HP1 = {}, HP2 = {};
function hdFoe(me, c) { if (typeof isFoe === 'function') try { return isFoe(me, c); } catch (e) { /* fall through */ } return me.team < 0 || c.team < 0 || me.team !== c.team; }
function hdColOf(me, c, P) { const foe = hdFoe(me, c); if (P.modeDef && P.modeDef.team && c.team >= 0) return foe ? (c.team === 1 ? HD_COL.red : HD_COL.blue) : HD_COL.me; return foe ? HD_COL.foe : HD_COL.me; }
function hdGlow(x, col, w) { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w || 1.6; x.shadowColor = col; x.shadowBlur = 6; }
function hdText(x, s, px, py, col, size, align, bold) { x.font = `${bold === false ? 600 : 700} ${Math.round(size)}px Rajdhani, system-ui, sans-serif`; x.textAlign = align || 'center'; x.fillStyle = col; x.fillText(s, px, py); }
// arrow at the screen edge toward a point that is off screen
function hdEdge(x, pr, col, label, u) {
  let dx = pr.x - HD.w / 2, dy = pr.y - HD.h / 2; if (pr.behind) { dx = -dx; dy = -dy; if (Math.abs(dx) + Math.abs(dy) < 1) dy = 1; }
  const m = 46 * u, a = Math.atan2(dy, dx), sx = (HD.w / 2 - m) / Math.max(1e-3, Math.abs(Math.cos(a))), sy = (HD.h / 2 - m) / Math.max(1e-3, Math.abs(Math.sin(a))), k = Math.min(sx, sy);
  const ex = HD.w / 2 + Math.cos(a) * k, ey = HD.h / 2 + Math.sin(a) * k;
  x.save(); x.translate(ex, ey); x.rotate(a); hdGlow(x, col, 2); x.beginPath(); x.moveTo(10 * u, 0); x.lineTo(-6 * u, -7 * u); x.lineTo(-3 * u, 0); x.lineTo(-6 * u, 7 * u); x.closePath(); x.fill(); x.restore();
  if (label) { x.shadowBlur = 0; hdText(x, label, ex - Math.cos(a) * 22 * u, ey - Math.sin(a) * 22 * u + 4 * u, col, 12 * u); }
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
  const me = P.me, u = HD.u, W = HD.w, H = HD.h;
  HD.txtT += dt; const txt = HD.txtT >= .1; if (txt) HD.txtT = 0;
  if (txt) hdTexts(P, me);
  if (!me || P.paused) return;
  hdVignette(x, P, me);
  if (P.state === 'count' && P.countT > 0) { const n = Math.ceil(P.countT); x.shadowColor = HD_COL.me; x.shadowBlur = 20; hdText(x, n, W / 2, H * .42, '#fff', 96 * u, 'center'); x.shadowBlur = 0; }
  if (!me.alive) return;
  const cx = W / 2, cy = H / 2;
  // gun cross (where the nose points) and, with mouse aim, the aim circle
  hdProj(V1.copy(me.pos).addScaledVector(me.fwd, 1000), HP1);
  if (!HP1.behind) { const gx = HP1.x, gy = HP1.y; hdGlow(x, HD_COL.me, 1.8); x.beginPath(); x.moveTo(gx - 14 * u, gy); x.lineTo(gx - 5 * u, gy); x.moveTo(gx + 5 * u, gy); x.lineTo(gx + 14 * u, gy); x.moveTo(gx, gy + 5 * u); x.lineTo(gx, gy + 11 * u); x.stroke();
    // blaster heat arc around the cross
    const heat = cl(me.heat || 0, 0, 1); if (heat > .02) { x.lineWidth = 3; const hc = me.overheat > 0 ? HD_COL.red : heat > .75 ? HD_COL.amber : HD_COL.me; hdGlow(x, hc, 3); x.beginPath(); x.arc(gx, gy, 22 * u, PI * .75, PI * .75 + heat * PI * 1.5); x.stroke(); }
    // dart pips
    const sp = me.spec || {}, dm = sp.darts || 0; if (dm) { const dn = me.darts || 0, rel = me.dartRel > 1 ? cl(me.dartRel / (sp.dartReload || 1), 0, 1) : cl(me.dartRel || 0, 0, 1); x.shadowBlur = 0; for (let i = 0; i < dm; i++) { const px = gx + (i - (dm - 1) / 2) * 9 * u, py = gy + 30 * u; x.fillStyle = i < dn ? HD_COL.amber : 'rgba(255,178,56,.22)'; x.fillRect(px - 3 * u, py, 6 * u, 3 * u); if (i === dn && dn < dm) { x.fillStyle = HD_COL.amber; x.fillRect(px - 3 * u, py, 6 * u * rel, 3 * u); } } } }
  if (typeof IN !== 'undefined' && IN && IN.aimMode && me.aim) { hdProj(V1.copy(G.cam.position).addScaledVector(me.aim, 1000), HP2); if (!HP2.behind) { hdGlow(x, 'rgba(232,241,255,.85)', 1.4); x.beginPath(); x.arc(HP2.x, HP2.y, 9 * u, 0, TAU); x.stroke(); } }
  // craft markers
  const lockT = me.lock && me.lock.tgt, offs = [];
  for (const o of P.crafts || []) {
    if (o === me || !o.alive || !o.pos) continue;
    const dist = o.pos.distanceTo(me.pos), col = hdColOf(me, o, P), foe = hdFoe(me, o);
    hdProj(o.pos, HP2);
    if (HP2.vis && !HP2.behind) {
      const s = cl(900 / Math.max(dist, 1) * 14, 9, 24) * u; hdGlow(x, col, 1.6);
      x.beginPath(); const L = s * .45;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { x.moveTo(HP2.x + a * s, HP2.y + b * s - b * L); x.lineTo(HP2.x + a * s, HP2.y + b * s); x.lineTo(HP2.x + a * s - a * L, HP2.y + b * s); });
      x.stroke(); x.shadowBlur = 0;
      if (foe && dist < 4000) hdText(x, dist < 1000 ? Math.round(dist) + ' m' : (dist / 1000).toFixed(1) + ' km', HP2.x, HP2.y + s + 13 * u, col, 11 * u);
      if (o === lockT || dist < 900 || !foe) hdText(x, o.name || '', HP2.x, HP2.y - s - 6 * u, col, 12 * u, 'center', false);
    } else if (foe && dist < 3500) offs.push([dist, o, col]);
  }
  offs.sort((a, b) => a[0] - b[0]); offs.slice(0, 5).forEach(([dist, o, col]) => { hdProj(o.pos, HP2); hdEdge(x, HP2, col, '', u); });
  // lock-on reticle and lead indicator
  if (lockT && lockT.alive && lockT.pos) {
    hdProj(lockT.pos, HP2);
    if (!HP2.behind) {
      const k = cl(me.lock.k || 0, 0, 1), locked = !!me.lock.locked, col = locked ? HD_COL.red : HD_COL.amber, r = lp(56, 20, k) * u;
      hdGlow(x, col, 2.2); x.save(); x.translate(HP2.x, HP2.y); x.rotate(locked ? 0 : G.t * 2);
      x.beginPath(); x.moveTo(0, -r); x.lineTo(r, 0); x.lineTo(0, r); x.lineTo(-r, 0); x.closePath(); x.stroke(); x.restore();
      x.shadowBlur = 0; hdText(x, locked ? 'LOCKED' : 'LOCKING', HP2.x, HP2.y - r - 8 * u, col, 12 * u);
    } else hdEdge(x, HP2, HD_COL.amber, 'LOCK', u);
  }
  let tg = lockT && lockT.alive ? lockT : null;
  if (!tg) { let best = 1800; for (const o of P.crafts || []) { if (o === me || !o.alive || !hdFoe(me, o)) continue; const dd = o.pos.distanceTo(me.pos); if (dd < best && V2.subVectors(o.pos, me.pos).normalize().dot(me.fwd) > .8) { best = dd; tg = o; } } }
  if (tg && tg.vel) {
    const dd = tg.pos.distanceTo(me.pos), bs = (P.boltSpd || (typeof BOLT_SPD !== 'undefined' ? BOLT_SPD : 950)) + (me.spd || 0) * .5, tt = dd / bs;
    hdProj(V1.copy(tg.pos).addScaledVector(tg.vel, tt).addScaledVector(me.vel || V3.set(0, 0, 0), -tt * 0), HP2);
    if (HP2.vis && !HP2.behind && dd < 1600) { hdGlow(x, HD_COL.foe, 1.6); x.beginPath(); x.arc(HP2.x, HP2.y, 7 * u, 0, TAU); x.stroke(); x.beginPath(); x.arc(HP2.x, HP2.y, 1.6 * u, 0, TAU); x.fill(); }
  }
  // gates (race / course / lesson)
  if (Array.isArray(P.gates) && P.gates.length && me.gate != null && P.gates[me.gate]) {
    for (let i = 1; i >= 0; i--) {
      const g = P.gates[me.gate + i]; if (!g || !g.p) continue; hdProj(g.p, HP2); const dist = g.p.distanceTo(me.pos);
      if (HP2.vis && !HP2.behind) { const col = i ? 'rgba(255,210,63,.35)' : HD_COL.gate; hdGlow(x, col, i ? 1.4 : 2.4); const r = cl((g.r || 40) * 600 / Math.max(dist, 1), 10, 160) * u; x.beginPath(); x.arc(HP2.x, HP2.y, r, 0, TAU); x.stroke(); x.shadowBlur = 0; if (!i) hdText(x, (g.n != null ? 'GATE ' + (g.n + 1) + ' · ' : '') + Math.round(dist) + ' m', HP2.x, HP2.y - r - 8 * u, HD_COL.gate, 13 * u); }
      else if (!i) hdEdge(x, HP2, HD_COL.gate, Math.round(dist) + ' m', u);
    }
  }
  // capture zones
  if (Array.isArray(P.zones)) P.zones.forEach((z, i) => {
    if (!z || !z.p) return; hdProj(z.p, HP2); const col = z.owner === 0 ? HD_COL.blue : z.owner === 1 ? HD_COL.red : '#cfd8e6', nm = z.name || 'ABCDEFG'[i];
    if (HP2.vis && !HP2.behind) {
      const r = 15 * u; hdGlow(x, col, 2); x.beginPath(); x.arc(HP2.x, HP2.y, r, 0, TAU); x.stroke();
      if (z.prog) { const pc = z.prog > 0 ? HD_COL.red : HD_COL.blue; hdGlow(x, pc, 3.5); x.beginPath(); x.arc(HP2.x, HP2.y, r + 5 * u, -PI / 2, -PI / 2 + Math.abs(z.prog) * TAU); x.stroke(); }
      x.shadowBlur = 0; hdText(x, nm, HP2.x, HP2.y + 5 * u, col, 15 * u); hdText(x, Math.round(z.p.distanceTo(me.pos)) + ' m', HP2.x, HP2.y + r + 16 * u, col, 11 * u);
    } else hdEdge(x, HP2, col, nm, u);
  });
  x.shadowBlur = 0;
  hdGauges(x, P, me, cx, cy, u);
  hdRadar(x, P, me, u);
  hdWarn(x, P, me, u);
  // hit marker
  if (P.hitT != null && G.t - P.hitT < .22) { const k = 1 - (G.t - P.hitT) / .22, s = (P.hitKill ? 16 : 10) * u, col = P.hitKill ? HD_COL.red : '#fff'; hdGlow(x, col, P.hitKill ? 3 : 2); x.globalAlpha = k; x.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { x.moveTo(HP1.x + a * s * .45, HP1.y + b * s * .45); x.lineTo(HP1.x + a * s, HP1.y + b * s); }); x.stroke(); x.globalAlpha = 1; x.shadowBlur = 0; }
}
function hdVignette(x, P, me) {
  const sp = me.spec || {}, hpk = sp.hp ? me.hp / sp.hp : 1, low = me.alive && hpk < .3 ? (.18 + .12 * Math.sin(G.t * 6)) * (1 - hpk / .3) : 0, k = Math.max(cl(P.dmgFlash || 0, 0, 1) * .55, low);
  let flash = 0; if (typeof WORLD !== 'undefined' && WORLD && WORLD.lightning) { const a = G.t - WORLD.lightning; if (a >= 0 && a < .25) flash = (1 - a / .25) * .25; }
  if (k > .01) { const g = x.createRadialGradient(HD.w / 2, HD.h / 2, Math.min(HD.w, HD.h) * .3, HD.w / 2, HD.h / 2, Math.max(HD.w, HD.h) * .72); g.addColorStop(0, 'rgba(255,40,60,0)'); g.addColorStop(1, `rgba(255,30,50,${k})`); x.fillStyle = g; x.fillRect(0, 0, HD.w, HD.h); }
  if (flash > .01) { x.fillStyle = `rgba(230,240,255,${flash})`; x.fillRect(0, 0, HD.w, HD.h); }
  if (me.boosting && me.alive) { x.strokeStyle = 'rgba(200,235,255,.16)'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i < 14; i++) { const a = i * 2.4 + Math.floor(G.t * 20) * 1.7, r0 = Math.max(HD.w, HD.h) * .36, r1 = r0 * 1.5; x.moveTo(HD.w / 2 + Math.cos(a) * r0, HD.h / 2 + Math.sin(a) * r0); x.lineTo(HD.w / 2 + Math.cos(a) * r1, HD.h / 2 + Math.sin(a) * r1); } x.stroke(); }
}
// speed + altitude boxes beside the centre, throttle/boost bars, hull/shield bars
function hdGauges(x, P, me, cx, cy, u) {
  const sp = me.spec || {}, touch = document.body.classList.contains('tc-on'), off = Math.min(HD.w * .3, 230 * u);
  const box = (px, val, lab, col, al) => { const w = 74 * u, h = 30 * u, bx = al === 'right' ? px - w : px; x.fillStyle = 'rgba(6,12,24,.45)'; x.fillRect(bx, cy - h / 2, w, h); hdGlow(x, col, 1.2); x.strokeRect(bx, cy - h / 2, w, h); x.shadowBlur = 0; hdText(x, val, bx + w / 2, cy + 7 * u, '#fff', 20 * u); hdText(x, lab, bx + w / 2, cy + h / 2 + 13 * u, col, 11 * u, 'center', false); };
  const kmh = Math.round((me.spd || 0) * 3.6), agl = Math.round(me.agl != null ? me.agl : me.pos.y);
  box(cx - off, kmh, 'KM/H', me.boosting ? HD_COL.amber : HD_COL.me, 'right');
  box(cx + off, agl, agl < 120 ? 'ALT  LOW' : 'ALT M', agl < 120 ? HD_COL.amber : HD_COL.me, 'left');
  // throttle (left of speed) and boost (right of altitude): vertical bars
  const bh = 64 * u, bw = 6 * u;
  const vbar = (bx, k, col, lab) => { x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(bx, cy - bh / 2, bw, bh); x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 6; x.fillRect(bx, cy + bh / 2 - bh * k, bw, bh * k); x.shadowBlur = 0; hdText(x, lab, bx + bw / 2, cy + bh / 2 + 13 * u, col, 10 * u); };
  vbar(cx - off - 74 * u - 14 * u, cl(me.thr || 0, 0, 1), me.boosting ? HD_COL.amber : HD_COL.me, 'THR');
  vbar(cx + off + 74 * u + 8 * u, cl((me.boost || 0) / (sp.boostCap || 1), 0, 1), HD_COL.amber, 'BST');
  // hull and shield
  const hp = cl((me.hp || 0) / (sp.hp || 1), 0, 1), sh = cl((me.sh || 0) / (sp.sh || 1), 0, 1), w = Math.min(220 * u, HD.w * .34), h = 7 * u;
  const bx = touch ? HD.w / 2 - w / 2 : 22 * u, by = touch ? HD.h - 34 * u : HD.h - 46 * u;
  const hbar = (yy, k, col, lab) => { x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(bx, yy, w, h); x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 8; x.fillRect(bx, yy, w * k, h); x.shadowBlur = 0; hdText(x, lab, bx, yy - 4 * u, col, 11 * u, 'left'); hdText(x, Math.round(k * 100) + '%', bx + w, yy - 4 * u, col, 11 * u, 'right'); };
  hbar(by - 22 * u, sh, '#7fdcff', 'SHIELD'); hbar(by, hp, hp < .3 ? HD_COL.red : HD_COL.good, 'HULL');
}
function hdRadar(x, P, me, u) {
  const touch = document.body.classList.contains('tc-on'), r = Math.min(74 * u, HD.h * .16), rx = touch ? 22 * u + r : HD.w - r - 22 * u, ry = touch ? 70 * u + r : HD.h - r - 26 * u, range = 3200;
  x.fillStyle = 'rgba(6,14,28,.55)'; x.beginPath(); x.arc(rx, ry, r, 0, TAU); x.fill();
  hdGlow(x, 'rgba(57,208,255,.55)', 1.2); x.beginPath(); x.arc(rx, ry, r, 0, TAU); x.stroke(); x.beginPath(); x.arc(rx, ry, r / 2, 0, TAU); x.moveTo(rx, ry - r); x.lineTo(rx, ry + r); x.moveTo(rx - r, ry); x.lineTo(rx + r, ry); x.globalAlpha = .35; x.stroke(); x.globalAlpha = 1; x.shadowBlur = 0;
  const hx = me.fwd.x, hz = me.fwd.z, a = Math.atan2(hx, -hz), ca = Math.cos(a), sa = Math.sin(a);
  const plot = (p, col, size, sq) => { const dx = p.x - me.pos.x, dz = p.z - me.pos.z; let px = dx * ca + dz * sa, py = -(-dx * sa + dz * ca); const dd = Math.hypot(px, py), k = r / range; px *= k; py *= k; if (dd * k > r - 3) { const m = (r - 3) / (dd * k); px *= m; py *= m; } x.fillStyle = col; if (sq) x.fillRect(rx + px - size, ry - py - size, size * 2, size * 2); else { x.beginPath(); x.arc(rx + px, ry - py, size, 0, TAU); x.fill(); } };
  if (Array.isArray(P.zones)) P.zones.forEach(z => z && z.p && plot(z.p, z.owner === 0 ? HD_COL.blue : z.owner === 1 ? HD_COL.red : '#cfd8e6', 4 * u, true));
  if (Array.isArray(P.gates) && me.gate != null && P.gates[me.gate]) plot(P.gates[me.gate].p, HD_COL.gate, 3.5 * u, true);
  for (const o of P.crafts || []) if (o !== me && o.alive && o.pos) plot(o.pos, hdColOf(me, o, P), 2.6 * u);
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(rx, ry - 6 * u); x.lineTo(rx + 4 * u, ry + 4 * u); x.lineTo(rx - 4 * u, ry + 4 * u); x.closePath(); x.fill();
  const deg = Math.round(((a / DEG) % 360 + 360) % 360); hdText(x, String(deg).padStart(3, '0') + '°', rx, ry - r - 6 * u, HD_COL.me, 11 * u);
}
function hdWarn(x, P, me, u) {
  const blink = Math.sin(G.t * 14) > -.2, list = [];
  if (me.incoming > 0) list.push(['MISSILE', HD_COL.red, true]);
  else if (me.lockedBy > 0) list.push(['LOCKED ON', HD_COL.amber, true]);
  if (me.warn === 'ground') list.push(['PULL UP', HD_COL.red, true]);
  else if (me.warn === 'stall') list.push(['STALL', HD_COL.amber, true]);
  if (me.overheat > 0) list.push(['OVERHEAT', HD_COL.amber, false]);
  if (me.invT > 0) list.push(['SPAWN SHIELD', HD_COL.me, false]);
  let y = HD.h * .28;
  for (const [t, col, b] of list) { if (!b || blink) { x.shadowColor = col; x.shadowBlur = 14; hdText(x, t, HD.w / 2, y, col, 24 * u); x.shadowBlur = 0; } y += 28 * u; }
}
// text that changes slowly: score, timer, objective, centre messages, scoreboard (≤10 Hz)
function hdTexts(P, me) {
  const md = P.modeDef || MODEBY[P.mode] || {}, tl = P.timeLeft > 0 ? fmtTime(P.timeLeft) : '', crafts = P.crafts || [];
  let top = '', obj = '';
  const sl = P.cfg && P.cfg.scoreLimit;
  if (md.team && Array.isArray(P.teams)) top = `<span class="tb blue">${fmt(P.teams[0] || 0)}</span><span class="tvs">${sl ? 'to ' + fmt(sl) : 'vs'}</span><span class="tb red">${fmt(P.teams[1] || 0)}</span>`;
  else if (P.mode === 'race' && me) { const laps = P.laps || (P.cfg && P.cfg.laps) || 0; const pos = 1 + crafts.filter(c => c !== me && ((c.lap || 0) > (me.lap || 0) || ((c.lap || 0) === (me.lap || 0) && (c.gate || 0) > (me.gate || 0)))).length; top = `<span class="tl">LAP <b>${Math.min(laps || 1, (me.lap || 0) + 1)}/${laps || '–'}</b></span><span class="tl">POS <b>${me.place || pos}/${crafts.length}</b></span>`; }
  else if (P.mode === 'survival') top = `<span class="tl">WAVE <b>${P.wave || 1}</b></span>${me && me.lives != null ? `<span class="tl">LIVES <b>${me.lives}</b></span>` : ''}`;
  else if (P.mode === 'course' && P.course) top = `<span class="tl">TIME <b>${(+P.course.time || 0).toFixed(1)}</b></span>${P.course.pen ? `<span class="tl warn">+${P.course.pen}s</span>` : ''}`;
  else if (me && md.bots !== false && P.mode !== 'free' && P.mode !== 'tutorial') { const place = 1 + crafts.filter(c => c !== me && (c.score || 0) > (me.score || 0)).length; top = `<span class="tl">SCORE <b>${fmt(me.score || 0)}</b>${sl ? ' / ' + sl : ''}</span><span class="tl">#<b>${place}</b> of ${crafts.length}</span>`; }
  if (P.mode === 'zone' && Array.isArray(P.zones)) obj = P.zones.map((z, i) => `<i class="zn ${z.owner === 0 ? 'blue' : z.owner === 1 ? 'red' : ''}">${esc(z.name || 'ABCDEFG'[i])}</i>`).join('');
  else if ((P.mode === 'race' || P.mode === 'course') && me && P.gates) obj = `Gate ${Math.min((me.gate || 0) + 1, P.gates.length)} / ${P.gates.length}`;
  else if (P.mode === 'course' && P.course && P.course.medals) obj = `Gold ${P.course.medals.gold}s`;
  const tm = $('hdTimer'); if (tm && tm.textContent !== tl) { tm.textContent = tl; tm.classList.toggle('low', P.timeLeft > 0 && P.timeLeft < 30); }
  if (top !== HD.lastTop) { HD.lastTop = top; const e = $('hdScore'); if (e) e.innerHTML = top; }
  if (obj !== HD.lastObj) { HD.lastObj = obj; const e = $('hdObj'); if (e) e.innerHTML = obj; }
  // centre: respawn / out of bounds
  let cmsg = '';
  if (me && !me.alive && P.state === 'play') cmsg = me.respawnT > 0 ? `<b>DOWNED</b><span>Back in the air in ${Math.ceil(me.respawnT)}</span>` : '<b>DOWNED</b>';
  else if (me && me.out) cmsg = `<b class="warn">RETURN TO THE COMBAT AREA</b><span>${Math.max(0, Math.ceil(8 - (me.oobT || 0)))}</span>`;
  if (cmsg !== HD.lastC) { HD.lastC = cmsg; const e = $('hdCenter'); if (e) { e.innerHTML = cmsg; e.classList.toggle('on', !!cmsg); } }
  // scoreboard while the key is held
  const want = typeof IN !== 'undefined' && IN && !!IN.scores, sb = $('hdSb');
  if (sb && (want || HD.sbOn)) {
    HD.sbOn = want; sb.classList.toggle('on', want);
    if (want) { const rows = crafts.slice().sort((a, b) => (b.score || 0) - (a.score || 0)); sb.innerHTML = `<table class="tbl"><tr><th>#</th><th>Pilot</th><th>TD</th><th>Down</th><th>Score</th><th>Ping</th></tr>${rows.map((c, i) => `<tr class="${c.me ? 'me' : ''}"><td>${i + 1}</td><td><i style="background:${c.team === 0 ? '#3d8bff' : c.team === 1 ? '#ff4b5c' : c.me ? '#39d0ff' : '#5d6b80'}"></i>${esc(c.name || '')}${c.bot ? ' <em>BOT</em>' : ''}</td><td>${c.kills || 0}</td><td>${c.deaths || 0}</td><td>${fmt(c.score || 0)}</td><td>${c.remote && c.ping ? Math.round(c.ping) : c.bot ? '—' : ''}</td></tr>`).join('')}</table>`; }
  }
  const tc = $('tc'); if (tc && HD.tc) { const T = hdT(), th = tc.querySelector('.tc-thr'); if (th) { const k = T.thr >= 0 ? T.thr : cl(me && me.thr || 0, 0, 1); th.style.setProperty('--k', k); } tc.classList.toggle('hide', !!P.paused || P.state === 'end'); }
}
