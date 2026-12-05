  /* ---------- 93 Vex's map: where Veil's smoke goes, and where Nightwalk takes him ----------
     E (Veil) or X (Nightwalk) opens the map over the fight, which carries on underneath. Click (or tap) a spot: Veil's
     must be within VEIL_R of Vex, Nightwalk's can be anywhere open. PLACE SMOKE / GO HERE (or the same key again) uses it;
     CANCEL (or Escape) closes the map and spends nothing. With the mouse held by the game, a cursor of our own moves over
     it, as in the armory. */
  const VEIL_R = 30;
  function openVexMap(f, k) {
    if (UI.vmap && UI.vmap.k === k) { closeVexMap(); return true; }
    if (abBlocked(f, k) || !hasAb(f, k) || pkWait(f, k)) { emit('abNo', f, k); if (f === me() && pkWait(f, k)) say('READY AGAIN IN ' + Math.ceil(pkWait(f, k)) + ' s', DIM); return false; }
    unready(f); UI.vmap = { k, pick: null, t: performance.now(), bad: 0 }; mouse.l = mouse.tap = false; keys.fire = false;
    if (locked()) ptr = { x: 640, y: 360 }; emit('vexMap', f, k); return true;
  }
  function closeVexMap() { UI.vmap = null; }
  // a spot on the map: inside the range, and on open ground (a wall cell moves to the nearest open one)
  function vexPick(x, z) {
    const V = UI.vmap, P = me(); if (!V) return;
    if (V.k === 'e' && Math.hypot(x - P.x, z - P.z) > VEIL_R) { V.bad = performance.now(); click(false); return; }
    const [ci, cj] = nearestNav(x, z); if (Math.floor(x / CS) !== ci || Math.floor(z / CS) !== cj) { x = (ci + .5) * CS; z = (cj + .5) * CS; }
    if (V.k === 'x') { x = (ci + .5) * CS; z = (cj + .5) * CS; }   // (Nightwalk lands in the middle of a walkable cell)
    V.pick = { x, z, t: performance.now() }; click(true);
  }
  function vexMapPlace() {
    const V = UI.vmap, P = me(); if (!V || !V.pick) return false;
    const k = V.k; P.vpick = { x: V.pick.x, z: V.pick.z }; closeVexMap(); const ok = ability(P, k, false); P.vpick = null; return ok;
  }
  function drawVexMap(g) {
    const V0 = UI.vmap, P = me(); if (!V0) return;
    if (!P.alive || !M || M.over || (abBlocked(P, V0.k) && !V0.pick) || !hasAb(P, V0.k)) { closeVexMap(); return; }
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0, u = uiScale(), now = performance.now(), op = OPS.vex, col = op.col, k0 = sm(cl((now - V0.t) / 180, 0, 1));
    g.save(); g.globalAlpha = k0; g.fillStyle = 'rgba(8,6,16,.8)'; g.fillRect(V.x0, V.y0, W, H); zone(V.x0, V.y0, W, H, () => {});
    // the map, as big as fits between the title and the buttons
    const top = V.y0 + 70 * u, bot = V.y1 - tapH(54) - 30 * u, mh0 = Math.max(80, bot - top), mw0 = Math.min(W - 60, mh0 * MW / MH), mh = mw0 * MH / MW, mw = mw0, k = mw / MW;
    const mx = 640 - mw / 2, my = top + (mh0 - mh) / 2 + (1 - k0) * 14 * u, at = (x, z) => [mx + x * k, my + z * k];
    tx(g, V0.k === 'e' ? 'VEIL  ·  PICK WHERE THE SMOKE GOES' : 'NIGHTWALK  ·  PICK WHERE TO GO', 640, V.y0 + 30 * u, 22 * u, BONE, 'center', 900);
    tx(g, V0.k === 'e' ? `${P.ab.e | 0} LEFT  ·  WITHIN ${VEIL_R} M` : 'YOU ARRIVE AS A SHADE FOR 4 S: SHOT, YOU ARE SENT BACK', 640, V.y0 + 54 * u, 12 * u, col, 'center', 800);
    g.fillStyle = '#0d0b16'; g.fillRect(mx, my, mw, mh); g.drawImage(miniMap(), mx, my, mw, mh); g.strokeStyle = 'rgba(239,233,220,.35)'; g.lineWidth = 1.5; g.strokeRect(mx, my, mw, mh);
    // Veil: outside the range is shaded, the edge of it drawn
    if (V0.k === 'e') { const [px, pz] = at(P.x, P.z), r = VEIL_R * k; g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.arc(px, pz, r, 0, TAU, true); g.fillStyle = 'rgba(6,4,12,.55)'; g.fill('evenodd');
      g.setLineDash([6 * u, 5 * u]); g.lineDashOffset = -now / 60; g.strokeStyle = col; g.lineWidth = 2 * u; g.beginPath(); g.arc(px, pz, r, 0, TAU); g.stroke(); g.restore(); }
    for (const S of SITES) siteLabel(g, S, mx, my, k, 16 * u);
    for (const s of M.smokes) { const [sx, sz] = at(s.x, s.z); g.fillStyle = 'rgba(200,190,230,.35)'; g.beginPath(); g.arc(sx, sz, Math.max(3, (s.R || 3.8) * k), 0, TAU); g.fill(); }
    for (const q of M.fs) if (q !== P && q.alive && q.team === P.team) { const [qx, qz] = at(q.x, q.z); g.fillStyle = YOU; g.beginPath(); g.arc(qx, qz, 4 * u, 0, TAU); g.fill(); }
    for (const q of M.fs) if (q.alive && q.team !== P.team && (q.reveal > 0 || canSee(P, q))) { const [qx, qz] = at(q.x, q.z); g.fillStyle = FOE; g.beginPath(); g.arc(qx, qz, 4.5 * u, 0, TAU); g.fill(); }
    { const [px, pz] = at(P.x, P.z); g.save(); g.translate(px, pz); g.rotate(-P.yaw); g.fillStyle = 'rgba(143,107,255,.25)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34 * u, -Math.PI / 2 - .6, -Math.PI / 2 + .6); g.fill();
      g.fillStyle = YOU; g.beginPath(); g.moveTo(0, -8 * u); g.lineTo(5 * u, 5 * u); g.lineTo(-5 * u, 5 * u); g.closePath(); g.fill(); g.restore(); }
    // what goes where: under the cursor (a mouse), and the spot picked (pulsing)
    const mark = (x, z, a, pulse) => { const [cx, cz] = at(x, z);
      if (V0.k === 'e') { const r = 3.8 * k * (1 + (pulse ? .06 * Math.sin(now / 120) : 0)); g.globalAlpha = k0 * a * .45; g.fillStyle = '#b9a6ff'; g.beginPath(); g.arc(cx, cz, r, 0, TAU); g.fill(); g.globalAlpha = k0 * a; g.strokeStyle = col; g.lineWidth = 2 * u; g.beginPath(); g.arc(cx, cz, r, 0, TAU); g.stroke(); }
      else { const r = 9 * u; g.globalAlpha = k0 * a; g.strokeStyle = col; g.lineWidth = 2.5 * u; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx, cz, r * (1 + i * .45) * (pulse ? 1 + .08 * Math.sin(now / 140 + i) : 1), now / 400 + i, now / 400 + i + 4.2); g.stroke(); } g.fillStyle = '#1a0f2a'; g.beginPath(); g.arc(cx, cz, r * .6, 0, TAU); g.fill(); }
      g.globalAlpha = k0; };
    const hot = zone(mx, my, mw, mh, (x, y) => vexPick((x - mx) / k, (y - my) / k));
    if (hot && !isTouch()) { const wx = (ptr.x - mx) / k, wz = (ptr.y - my) / k, far = V0.k === 'e' && Math.hypot(wx - P.x, wz - P.z) > VEIL_R; if (!far) mark(wx, wz, .5, false); else { g.strokeStyle = WARN; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(ptr.x - 6 * u, ptr.y - 6 * u); g.lineTo(ptr.x + 6 * u, ptr.y + 6 * u); g.moveTo(ptr.x + 6 * u, ptr.y - 6 * u); g.lineTo(ptr.x - 6 * u, ptr.y + 6 * u); g.stroke(); } }
    if (V0.pick) mark(V0.pick.x, V0.pick.z, 1, true);
    if (now - V0.bad < 900) tx(g, 'OUT OF RANGE', 640, my + mh + 12 * u, 13 * u, WARN, 'center', 900);
    // the buttons
    const bw = Math.min(260 * u, (W - 80) / 2), bh = tapH(54), by = V.y1 - bh - 16 * u, key = V0.k.toUpperCase();
    btn(g, 640 - bw - 8 * u, by, bw, bh, V0.k === 'e' ? 'PLACE SMOKE' : 'GO HERE', vexMapPlace, { on: !!V0.pick, fill: col, px: 18 * u, off: !V0.pick, sub: isTouch() ? '' : 'or ' + key + ' again' });
    btn(g, 640 + 8 * u, by, bw, bh, 'CANCEL', closeVexMap, { px: 18 * u, sub: isTouch() ? '' : 'or Esc' });
    g.restore();
  }
