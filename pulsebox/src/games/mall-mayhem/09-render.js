// The frame: background, floor, shadows, then every box piece, entity and player sorted back to front, then effects.
const ENTDRAW = {};
const _draw = [];
let darkCv = null, darkCx = null;
function drawScene() {
  const c = cx, L = G.level;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const bg = c.createLinearGradient(0, 0, 0, V.h); bg.addColorStop(0, L ? L.bg[0] : '#2a1e5c'); bg.addColorStop(1, L ? L.bg[1] : '#4b2f8f');
  c.fillStyle = bg; c.fillRect(0, 0, V.w, V.h);
  if (!L) return;
  if (L.drawBg) { L.drawBg(c); }
  camApply(c);
  const vt = visibleTiles(4);
  drawFloor(c, L, vt);
  if (L.drawFloorExtra) L.drawFloorExtra(c, vt);
  if (G.mg && G.mg.drawFloor) G.mg.drawFloor(G, c);
  for (const e of G.events) if (e.def.drawFloor) e.def.drawFloor(e, c);
  // shadows: boxes cast a soft shadow toward the lower right, people and things get a round one
  c.fillStyle = 'rgba(30,15,70,.14)'; c.beginPath();
  const st = ++G.frameStamp, list = _draw, mx = 60 * V.k; list.length = 0;
  for (let ty = Math.max(0, vt.y0); ty <= Math.min(L.h - 1, vt.y1); ty++) for (let tx = Math.max(0, vt.x0); tx <= Math.min(L.w - 1, vt.x1); tx++) {
    for (const s of L.segGrid[tx + ty * L.w]) {
      if (s.stamp === st) continue; s.stamp = st;
      const scx = isoX(s.x + s.w / 2, s.y + s.d / 2) * V.k + V.ox, scy = isoY(s.x + s.w / 2, s.y + s.d / 2) * V.k + V.oy;
      if (scx < -mx || scx > V.w + mx || scy < -mx || scy > V.h + mx + (s.b.z + s.b.h) * ZPX * V.k) continue;
      list.push(s);
      const b = s.b; if (b.z === 0 && b.h > .3 && !b.noShadow && (s.faces & 6)) { const o = Math.min(b.h, 2.2) * .35; pQuad(c, s.x + o, s.y + o, 0, s.w, s.d); }
    }
  }
  c.fill();
  for (const b of L.dyn) list.push({ dyn: b, key: b.x + b.w / 2 + b.y + b.d / 2 + b.z * .02 });
  for (const e of G.ents) {
    if (e.hidden) continue;
    if (e.sh) { const [gz] = e.gz != null ? [e.gz] : groundAt(L, e.x, e.y, e.z + .1, .1); if (gz > -50) shadow(c, e.x, e.y, gz, e.sh * clamp(1 - (e.z - gz) * .08, .4, 1)); }
    list.push({ ent: e, key: e.key != null ? e.key : e.x + e.y + (e.z > .3 ? .5 : 0) });
  }
  for (const p of G.players) {
    if (p.out && !p.ghostDraw) continue;
    const [gz] = groundAt(L, p.x, p.y, p.z + .1, .1);
    if (gz > -50) shadow(c, p.x, p.y, gz, .42 * clamp(1 - (p.z - gz) * .09, .35, 1), .3);
    if (p.team >= 0 && G.match && G.match.teams) { c.strokeStyle = TEAM_COLS[p.team]; c.lineWidth = 2.5; ellipse(c, p.x, p.y, gz > -50 ? gz : p.z, .48, .48); c.stroke(); }
    else if (p.local) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; ellipse(c, p.x, p.y, gz > -50 ? gz : p.z, .48, .48); c.stroke(); }
    list.push({ pl: p, key: p.x + p.y + (p.z > .15 ? .6 : 0) + .01 });
  }
  list.sort((a, b) => a.key - b.key);
  for (const it of list) {
    if (it.b) drawSeg(c, it);
    else if (it.dyn) drawDyn(c, it.dyn);
    else if (it.ent) { const f = ENTDRAW[it.ent.k]; if (f) f(c, it.ent); }
    else if (it.pl) { const p = it.pl; if (p.spawnT > 0 && (G.frame >> 2) % 2) continue; drawChar(c, p); if (p.frozen) drawIce(c, p); if (G.mg && G.mg.drawPlayer) G.mg.drawPlayer(G, c, p); }
  }
  // see-through outline so you never lose yourself behind a shelf
  if (G.me && !G.me.out) { c.globalAlpha = .28; drawChar(c, G.me); c.globalAlpha = 1; }
  if (G.mg && G.mg.drawTop) G.mg.drawTop(G, c);
  for (const e of G.events) if (e.def.drawTop) e.def.drawTop(e, c);
  drawFx(c);
  // names and chat bubbles
  for (const p of G.players) {
    if (p.out) continue;
    if (p.say) drawBubble(c, p, p.say.txt);
    else if (S.set.names && (!p.local || G.players.length > 1)) floatText(c, p.local ? 'YOU' : p.name, p.x, p.y, p.z + 2.35, p.local ? 12 : 11, p.local ? '#fff' : shade(p.col, .55));
  }
  // blackout: darkness with pools of light around every player
  if (G.dark > 0) drawDark(c);
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (FX.flash > 0) { c.globalAlpha = FX.flash; c.fillStyle = FX.flashCol; c.fillRect(0, 0, V.w, V.h); c.globalAlpha = 1; }
  // vignette
  if (G.quality !== 'low') { const v = c.createRadialGradient(V.w / 2, V.h / 2, V.h * .45, V.w / 2, V.h / 2, V.h * .95); v.addColorStop(0, 'rgba(20,10,50,0)'); v.addColorStop(1, 'rgba(20,10,50,.38)'); c.fillStyle = v; c.fillRect(0, 0, V.w, V.h); }
  c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  if (G.mg && G.mg.hud) G.mg.hud(G, c);
  for (const e of G.events) if (e.def.hud) e.def.hud(e, c);
}
function drawIce(c, p) {
  c.globalAlpha = .55; isoBox(c, p.x - .45, p.y - .45, p.z, .9, .9, 1.55, '#9fe4ff', 7, 'rgba(220,250,255,.9)'); c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(isoX(p.x, p.y + .45) - 4, isoY(p.x, p.y + .45, p.z + 1.2)); c.lineTo(isoX(p.x, p.y + .45) + 2, isoY(p.x, p.y + .45, p.z + .7)); c.stroke();
}
function drawDark(c) {
  if (!darkCv) { darkCv = document.createElement('canvas'); darkCx = darkCv.getContext('2d'); }
  const sc = .5; if (darkCv.width !== (V.w * sc | 0)) { darkCv.width = V.w * sc | 0; darkCv.height = V.h * sc | 0; }
  const d = darkCx; d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over';
  d.fillStyle = `rgba(8,4,26,${.93 * G.dark})`; d.fillRect(0, 0, darkCv.width, darkCv.height);
  d.globalCompositeOperation = 'destination-out';
  const k = V.k * sc;
  const hole = (x, y, z, r, a = 1) => { const sx = isoX(x, y) * k + V.ox * sc, sy = isoY(x, y, z) * k + V.oy * sc, rr = r * IW * k; const g = d.createRadialGradient(sx, sy, rr * .15, sx, sy, rr); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(sx, sy, rr, 0, TAU); d.fill(); };
  for (const p of G.players) if (!p.out) { hole(p.x, p.y, 1, p.local ? 4.2 : 2.6); hole(p.x + Math.cos(p.face) * 3, p.y + Math.sin(p.face) * 3, .2, 3.2, .8); }
  for (const l of G.level.lights) hole(l[0], l[1], l[2] || 1, l[3] || 3, .9);
  for (const e of G.ents) if (e.glow) hole(e.x, e.y, e.z + .5, e.glow, 1);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(darkCv, 0, 0, V.w, V.h);
  camApply(c);
}
// the camera follows the local player (or the action when spectating), leading a little in the direction of travel
function updateCamera(dt) {
  const cam = G.cam; let tx, ty, tz = 0;
  const focus = G.camFocus || (G.me && !G.me.out ? G.me : G.spectate || G.players.find(p => !p.out));
  if (G.camFixed) { tx = G.camFixed[0]; ty = G.camFixed[1]; }
  else if (focus) { tx = focus.x + focus.vx * .18; ty = focus.y + focus.vy * .18; tz = Math.max(0, focus.z * .6); }
  else if (G.level) { tx = G.level.w / 2; ty = G.level.h / 2; }
  else return;
  if (G.camSnap) { cam.x = tx; cam.y = ty; cam.z = tz; G.camSnap = false; }
  cam.x = damp(cam.x, tx, 5, dt); cam.y = damp(cam.y, ty, 5, dt); cam.z = damp(cam.z, tz, 3, dt);
}
