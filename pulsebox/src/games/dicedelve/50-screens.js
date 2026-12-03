  /* ---------- the HUD ---------- */
  function hud(g, inRun) {
    const H = hero(), b = bust();
    box(g, 60, 10, 424, 76, { fill: P0 }); notch(g, 72, 18, 72, 60, INK); g.fillStyle = '#2a2040'; g.fillRect(76, 22, 64, 52); g.imageSmoothingEnabled = false; g.drawImage(b, 74, 18, b.width * 2, b.height * 2);
    tx(g, `LV ${S.lv}`, 156, 32, HF(12), CY, 'left', -2); bar(g, 156, 46, 60, 12, S.xp / xpNeed(S.lv), CY);
    icon(g, 'hp', 238, 47, 2); const f = S.hp / H.max, inc = mode === 'combat' && C ? incoming() : 0; bar(g, 256, 30, 212, 34, f, f < .3 ? '#ff4a4a' : f < .6 ? '#ffc23a' : '#5cf28a', '#2a1830', hpShow / H.max, inc / H.max); if (inc > 0) tx(g, `INCOMING -${inc}`, 362, 76, HF(8), Math.floor(t * 3) % 2 ? '#ff5a6a' : '#ffb0b8', 'center', 2); tx(g, `${Math.max(0, S.hp)}/${H.max}`, 362, 48, HF(14), '#ffffff', 'center', 2);
    const mid = inRun ? `FLOOR ${run.f}` : `DAY ${S.day}`, sub = inRun ? bioOf(run.f).n.toUpperCase() : 'THE TOWN';
    slabO(g, 506, 14, 290, 44, P0, .3, AMB); tx(g, mid, 664, 37, HF(18), HI, 'center', -2); tx(g, sub, 664, 72, HF(10), DIM, 'center', 2);
    if (inRun && !isBoss(run.f)) for (let i = 0; i < 3; i++) { const x = 616 + i * 40 + 48, y = 86; notch(g, sn(x - 10), y, 20, 12, INK); g.fillStyle = i < run.room ? HI : i === run.room ? '#ffffff' : '#3a3050'; g.fillRect(sn(x - 10) + U, y + U, 12, 4); }
    box(g, 996, 10, 272, 76, { fill: P0 }); icon(g, 'coin', 1030, 44, 3); tx(g, String(inRun ? run.gold : S.gold), 1060, 38, HF(24), FT.coin.c, 'left', 3); tx(g, inRun ? 'CARRIED' : 'BANKED', 1060, 68, HF(10), DIM, 'left'); tx(g, `BEST ${S.deep || '-'}`, 1252, 68, HF(10), DIM, 'right');
  }
  // the hero's troubles and comforts, under the plate
  // relics: gold-framed badges; tap one to be reminded what it does
  function relicBadge(g, k, x, y, s) { x = sn(x); y = sn(y); notch(g, x - s / 2, y - s / 2, s, s, INK); notch(g, x - s / 2 + U, y - s / 2 + U, s - U * 2, s - U * 2, HI); notch(g, x - s / 2 + U * 2, y - s / 2 + U * 2, s - U * 4, s - U * 4, '#3a2c18'); icon(g, RELICS[k].ic, x, y, s >= 80 ? 6 : 2); }
  function relicRow(g, y) { if (!run || !run.relics || !run.relics.length) return; run.relics.forEach((k, i) => { const x = 1240 - i * 44; relicBadge(g, k, x, y, 40); btns.push({ x: x - 20, y: y - 20, w: 40, h: 40, fn: () => say(`${RELICS[k].n}: ${RELICS[k].d}`, '#ffd23f') }); }); }
  function drawRelic(g) {
    drawBack(g); panelBox(g, 'CHOOSE A RELIC', 'A relic bends the rules for the rest of this trip. It is lost when you go home or fall.', { edge: HI }); const n = relics.length, w = 300, gap = 30, x0 = 640 - (n * w + (n - 1) * gap) / 2;
    relics.forEach((k, i) => { const kk = cl((t - relicT - .1 - i * .14) / .25, 0, 1); if (kk <= 0) return; const x = x0 + i * (w + gap), y = 190 + sn((1 - kk) * (1 - kk) * 420), N = RELICS[k].n.toUpperCase();
      box(g, x, y, w, 340, { fill: P1, edge: HI }); relicBadge(g, k, x + w / 2, y + 90, 104); tx(g, N, x + w / 2, y + 180, fit(g, N, HF, 18, w - 30), HI, 'center', 2); tx(g, RELICS[k].d, x + w / 2, y + 218, fit(g, RELICS[k].d, BF, 20, w - 24), TXT);
      btns.push({ x, y, w, h: 250, fn: () => takeRelic(k) }); btn(g, x + 40, y + 256, w - 80, 60, 'TAKE', () => takeRelic(k), { col: '#5cf28a', px: 20 }); });
  }
  function chips(g) {
    const L = []; if (C.pblk > 0) L.push(['blk', C.pblk]); if (C.ppsn > 0) L.push(['psn', C.ppsn]); if (C.curse) L.push(['skull', C.curse]); if (C.frozen) L.push(['frost', C.frozen]);
    L.forEach(([k, v], i) => { const x = 60 + i * 84, y = 94; box(g, x, y, 76, 40, { fill: P0, edge: k === 'blk' ? FT.blk.c : k === 'psn' ? FT.psn.c : k === 'frost' ? FT.frost.c : '#c07aff', sh: false }); icon(g, k, x + 22, y + 20, 2, k === 'skull' ? '#d8b0ff' : undefined); tx(g, String(v), x + 52, y + 22, HF(14), '#ffffff', 'center', 2); });
  }
  /* ---------- combat ---------- */
  let BARE = false;
  function drawCombat(g) {
    stage(); p.drawImage(dungeonBack(run.f), pox, poy); dungeonLive(run.f);
    const L = C.en.slice().sort((a, b) => a.y - b.y); let done = false;
    for (const e of L) { if (!done && e.y > HY) { drawHero(HX + hxOff, HY); done = true; } drawMon(e); } if (!done) drawHero(HX + hxOff, HY);
    drawPX(); vignette(); stageOut(g); drawImpact(g);
    if (BARE) return;
    for (const e of C.en) if (!e.dead) monUI(g, e);
    hud(g, true); chips(g); tray(g); relicRow(g, 160);
    if (C && C.phase === 'roll') btn(g, 1164, 96, 100, 40, C.runAsk && t - C.runAsk < 3 ? 'SURE?' : 'RUN', flee, { col: '#5a5068', tc: '#ffffff', px: 12 });
    if (C.phase === 'rush') { const y = 196, bob = Math.floor(t * 3) % 2 * 4; slabO(g, 300, y - 50 + bob, 680, 100, '#3a0e1a', .3, HI); tx(g, 'EVERY FOE IS DOWN!', 660, y - 16 + bob, HF(28), HI, 'center', 4); tx(g, 'ALL-IN RUSH hits them all, or roll ONE MORE time', 660, y + 26 + bob, BF(22), '#ffffff', 'center', -2); }
  }
  function monUI(g, e) {
    const cx = sn(e.x), top = e.y - mh(e), multi = alive().length > 1, me = target() === e;
    btns.push({ x: e.x - 76 * e.sz, y: top - 70, w: 152 * e.sz, h: e.y - top + 150, fn: () => { const i = C.en.indexOf(e); if (i >= 0 && C.tgt !== i) { C.tgt = i; K.sfx(500, .04, 'square', .04); } } });
    const iy = e.boss ? 210 : sn(Math.max(150, top - 34)); intentBubble(g, e, e.boss ? cx - 200 : cx, iy);
    if (multi && me && C.phase !== 'enemy') { const by = iy - 44 + (Math.floor(t * 4) % 2) * 4; poly(g, [[cx - 16, by - 12], [cx + 16, by - 12], [cx, by + 6]], INK, U); poly(g, [[cx - 10, by - 8], [cx + 10, by - 8], [cx, by + 2]], HI, U); }
    let y = sn(e.y + 6); const bw = e.boss ? 236 : 148;
    tx(g, e.n, cx, y + 8, fit(g, e.n, BF, e.boss ? 22 : 18, 196), e.boss ? HI : e.elite ? '#ff8ac0' : TXT, 'center', -2);
    y += 20; bar(g, cx - bw / 2, y, bw, 20, e.hp / e.max, e.boss ? '#ff5a6a' : '#ff7a5a', '#2a1830', (e.hs == null ? e.hp : e.hs) / e.max); tx(g, `${Math.max(0, Math.ceil(e.hp))}/${e.max}`, cx, y + 11, HF(10), '#ffffff', 'center', 2);
    if (e.blk > 0) { icon(g, 'blk', cx - bw / 2 - 18, y + 10, 2); tx(g, String(e.blk), cx - bw / 2 - 18, y + 12, HF(10), '#ffffff', 'center', 2); }
    let rx = cx + bw / 2 + 18; if (e.psn > 0) { icon(g, 'psn', rx, y + 10, 2); tx(g, String(e.psn), rx, y + 13, HF(10), '#ffffff', 'center', 2); rx += 28; } if (e.chill) icon(g, 'frost', rx, y + 10, 2);
    y += 26; affRow(g, e, cx, y + 16);
    if (e.boss) for (let i = 0; i < 3; i++) { const x = cx + 104 + i * 16, yy = y + 10; notch(g, x, yy, 12, 12, INK); g.fillStyle = i < e.crack ? '#ffb43a' : '#3a3050'; g.fillRect(x + U, yy + U, 4, 4); }
  }
  function intentBubble(g, e, cx, y) {
    if (!e.mv) return; const k = e.mv[0], v = mvVal(e, e.mv), lab = e.down ? '' : k === 'multi' ? `${v}x${e.mv[2]}` : ['atk', 'blk', 'psn', 'burn', 'heal', 'drain', 'explode', 'buff'].includes(k) ? String(v) : '';
    const col = e.down ? '#ff9a3a' : INTC[k] || '#ffffff', w = e.down ? 112 : lab ? 112 : 60, h = 48, x = sn(cx - w / 2), hot = e.big && !e.down && Math.floor(t * 6) % 2;
    poly(g, [[cx - 12, y + 16], [cx + 12, y + 16], [cx, y + 36]], INK, U); poly(g, [[cx - 6, y + 16], [cx + 6, y + 16], [cx, y + 28]], col, U);
    box(g, x, y - h / 2, w, h, { fill: P0, edge: hot ? '#ffffff' : col });
    if (e.down) { tx(g, 'DOWN', cx, y + 2, HF(16), col, 'center', 2); return; }
    icon(g, k, lab ? x + 28 : cx, y, 3, INTC[k]); if (lab) tx(g, lab, x + w - 12, y + 2, HF(lab.length > 3 ? 12 : 16), e.big ? '#ff9a9a' : e.chill && DMG.includes(k) ? FT.frost.c : '#ffffff', 'right', 2);
    if (e.big) tx(g, 'BIG HIT!', cx, y - 36, HF(10), '#ff8a8a', 'center', 2);
  }
  // the monster's five elements: W weak, R resists, N nothing, ? not tried yet
  function affRow(g, e, cx, y) {
    const sp = 36, x0 = cx - 2 * sp;
    EL.forEach((el, i) => { const x = sn(x0 + i * sp), a = known(e, el), fl = kFlash[e.k + el] != null && t - kFlash[e.k + el] < 1.4;
      notch(g, x - 16, y - 16, 32, 32, fl && Math.floor(t * 10) % 2 ? '#ffffff' : INK); g.fillStyle = a === 'w' ? '#5a1420' : '#1e1630'; g.fillRect(x - 12, y - 12, 24, 24);
      if (a === undefined) { tx(g, '?', x + 2, y + 2, HF(12), MUT, 'center'); return; }
      icon(g, el, x, y, 2, a === 'n' || a === '-' ? '#5a5068' : undefined);
      const tag = a === 'w' ? ['W', '#ffe23a', '#e8302a'] : a === 'r' ? ['R', '#e8f0ff', '#4a6a9a'] : a === 'n' ? ['N', '#e8e0f0', '#4a4458'] : null;
      if (tag) { g.fillStyle = INK; g.fillRect(x + 4, y + 4, 16, 16); g.fillStyle = tag[2]; g.fillRect(x + 6, y + 6, 12, 12); tx(g, tag[0], x + 12, y + 13, HF(8), tag[1]); } });
  }
  function tray(g) {
    const v = K.view, ty = 560, rz = C.phase === 'rush', rolling = C.phase === 'roll';
    box(g, 12, ty, 1256, Math.max(152, Math.min(v.y1 - 4, 900) - ty), { fill: P0 });
    if (rolling && C.dice.some(c => c.spin > 0)) tx(g, 'ROLLING...', 640, ty + 22, HF(12), DIM, 'center', 2); else if (rolling) preview(g, 640, ty + 22); else if (rz) tx(g, 'EVERY FOE IS DOWN!', 640, ty + 22, HF(14), HI, 'center', 2); else tx(g, C.phase === 'enemy' ? 'ENEMY TURN' : '', 640, ty + 22, HF(12), MUT, 'center');
    const n = C.dice.length, s = 96, gap = 22, w = n * s + (n - 1) * gap, x0 = 640 - w / 2 + s / 2, e = target();
    C.dice.forEach((c, i) => { const x = x0 + i * (s + gap), y = ty + 100, F = c.d.f[c.fi], a = rolling && e && !c.cursed && EL.includes(F.t) ? known(e, F.t) : null;
      const mv = c.spin > 0; drawDie(g, c.d, c.fi, x, y, s, { c, lock: c.lock, cursed: c.cursed && !mv, hint: mv ? null : a, dim: C.phase === 'enemy' });
      if (rolling) btns.push({ x: x - s / 2, y: y - s / 2 - 10, w: s, h: s + 18, fn: () => { if (c.cursed) return; c.lock = !c.lock; K.sfx(c.lock ? 700 : 500, .04, 'square', .04); } }); });
    if (rz) { btn(g, 36, ty + 34, 236, 108, 'ONE MORE', more, { col: CY, sub: 'roll again', slant: .18 }); btn(g, 984, ty + 34, 228, 108, 'ALL-IN RUSH', rush, { col: HI, sub: `${rushDmg()} to every foe`, slant: .18, hot: 1, px: 18 }); }
    else { btn(g, 36, ty + 34, 236, 108, 'REROLL', reroll, { col: CY, sub: rolling ? `${C.rr} left · tap to lock` : ' ', slant: .18, dis: !rolling || C.rr <= 0, why: rolling ? 'No rerolls left' : '' }); btn(g, 984, ty + 34, 228, 108, 'ATTACK', attack, { col: '#ff6a4a', sub: rolling ? 'or press space' : ' ', slant: .18, dis: !rolling, hot: rolling }); }
  }
  // what the dice will do, with what each element will do to the target
  function preview(g, cx, y) {
    const { T, combo } = totals(), e = target(), items = [];
    for (const k of [...EL, 'blk', 'hp', 'coin']) if (T[k]) { let tag = null; if (e && EL.includes(k)) { const a = known(e, k); tag = a === 'w' ? ['WEAK!', '#ffe23a'] : a === 'r' ? ['HALF', '#9ab4d0'] : a === 'n' ? ['NULL', '#8a8098'] : a === undefined ? ['?', DIM] : null; } items.push({ k, v: String(T[k]), tag }); }
    if (!items.length) { tx(g, 'nothing yet: reroll!', cx, y, BF(20), MUT); return; }
    g.font = HF(16); let W2 = 0; for (const it of items) { it.w = 26 + g.measureText(it.v).width + (it.tag ? 10 : 0); if (it.tag) { g.font = HF(10); it.w += g.measureText(it.tag[0]).width; g.font = HF(16); } W2 += it.w + 22; }
    const cs = combo.join(' · '); if (cs) { g.font = BF(18); W2 += g.measureText(cs).width + 10; }
    let x = Math.max(300, cx - W2 / 2);
    for (const it of items) { icon(g, it.k, x + 10, y, 2); g.font = HF(16); tx(g, it.v, x + 24, y + 2, HF(16), FT[it.k].c, 'left', 2); let xx = x + 24 + g.measureText(it.v).width + 8;
      if (it.tag && (it.tag[0] !== 'WEAK!' || Math.floor(t * 4) % 2 || true)) { const wk = it.tag[0] === 'WEAK!'; tx(g, it.tag[0], xx, y + 2, HF(10), wk && Math.floor(t * 5) % 2 ? '#ffffff' : it.tag[1], 'left', 2); }
      x += it.w + 22; }
    if (cs) tx(g, cs, x, y + 1, BF(18), HI, 'left', -2);
  }
  /* ---------- dice and cards ---------- */
  // A twenty-sided die seen face-on: a hexagon outline, ten facets lit from the top left in the die's element colour,
  // and the rolled face (its picture and number) on the front triangle. rot turns the whole die; sq squashes it on landing.
  function d20(g, cx, cy, s, o) {
    const R = s / 2, rot = o.rot || 0, sq = o.sq || 1, P = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3 + rot; return [cx + Math.cos(a) * r * (2 - sq), cy + Math.sin(a) * r * sq]; };
    const V = [0, 1, 2, 3, 4, 5].map(i => P(i, R)), T = [0, 2, 4].map(i => P(i, R * .66)), body = o.cursed ? '#3a2448' : shade(FT[dieEl(o.d)].c, -.42), u = 2;
    poly(g, [0, 1, 2, 3, 4, 5].map(i => P(i, R + 6)), INK, u); poly(g, [0, 1, 2, 3, 4, 5].map(i => P(i, R + 3)), o.lock ? HI : o.nat ? '#fff6a8' : RARC[o.d.r], u);
    const F = [[V[0], V[1], T[0]], [V[1], T[1], T[0]], [V[1], V[2], T[1]], [V[2], V[3], T[1]], [V[3], T[2], T[1]], [V[3], V[4], T[2]], [V[4], V[5], T[2]], [V[5], T[0], T[2]], [V[5], V[0], T[0]]];
    for (const f of F) { const mx = (f[0][0] + f[1][0] + f[2][0]) / 3 - cx, my = (f[0][1] + f[1][1] + f[2][1]) / 3 - cy, l = Math.cos(Math.atan2(my, mx) + 2.36); poly(g, f, shade(body, l > 0 ? l * .5 : l * .45), u); }
    poly(g, T, o.cursed ? '#4a3058' : o.nat ? '#ffe9a0' : '#f4ecdc', u);
    g.strokeStyle = 'rgba(12,8,18,.75)'; g.lineWidth = 2; g.beginPath(); for (const f of F) { g.moveTo(f[0][0], f[0][1]); g.lineTo(f[1][0], f[1][1]); g.lineTo(f[2][0], f[2][1]); g.closePath(); } g.stroke();
    const ps = s >= 80 ? 2 : 1, F2 = o.F;
    if (o.cursed) icon(g, 'skull', cx, cy - 2, ps, '#d8b0ff');
    else if (F2) { icon(g, F2.t, cx, cy - (s >= 60 ? 7 : 4), ps); if (F2.t !== 'x') tx(g, F2.t === 'crit' ? 'x2' : String(o.nat && F2.t !== 'crit' ? F2.v * 2 : F2.v), cx, cy + (s >= 60 ? 13 : 8), HF(s >= 80 ? 12 : 8), o.nat ? '#c83a1a' : INK, 'center', 0); }
    if (o.side && s >= 60) { const f = F[1], mx = (f[0][0] + f[1][0] + f[2][0]) / 3, my = (f[0][1] + f[1][1] + f[2][1]) / 3; tx(g, String(o.side), mx + 2, my, HF(8), o.side >= 20 || o.nat ? HI : '#ffffff', 'center', 2); }
    if (o.lock && !o.cursed) icon(g, 'lock', cx + R * .62, cy - R * .72, 2);
  }
  // a die's face drawn once into its own canvas (at the screen's pixel scale), for the cover art
  const DFC = new Map();
  function faceCV(g, d, fi, s) { const k = Math.max(1, Math.min(3, g.getTransform().a)), F = d.f[fi] || d.f[0], key = d.n + '|' + d.r + '|' + fi + '|' + F.t + F.v + '|' + s + '|' + k.toFixed(2); let cv = DFC.get(key);
    if (!cv) { if (DFC.size > 200) DFC.delete(DFC.keys().next().value); cv = document.createElement('canvas'); cv.width = Math.ceil(s * 1.2 * k); cv.height = Math.ceil(s * 1.2 * k); const x = cv.getContext('2d'); x.scale(k, k); x.imageSmoothingEnabled = false; d20(x, s * .6, s * .6, s, { d, F, side: fi + 15 }); DFC.set(key, cv); } return cv; }
  function drawDie(g, d, fi, x, y, s, o = {}) {
    const c = o.c, m = c && dieMotion(c);
    if (!m) { const gl = c && c.glow && t - c.glow < 1.4, hop = gl && t - c.glow < .3 ? U * 3 : 0; if (gl && Math.floor((t - c.glow) * 10) % 2) poly(g, [0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI / 2 + i * Math.PI / 3; return [x + Math.cos(a) * (s / 2 + 12), y - hop - (o.lock ? U * 2 : 0) + Math.sin(a) * (s / 2 + 12)]; }), FT[d.f[fi].t].c, 2);
      return drawDie0(g, d, fi, x, y - hop, s, Object.assign({ side: c && c.side, nat: c && c.nat }, o)); }
    const h = m.h, x2 = x + m.dx, sq = h < 10 && m.f < .94 ? 1 - .16 * (1 - h / 10) : 1, j = Math.floor(m.a), fc = faceSeq(c, j);
    // the shadow stays on the tray and shrinks as the die flies up
    const sw = s * (1 - Math.min(.5, h / 320)); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(sn(x2 - sw * .4), sn(y + s * .42), sn(sw * .8), U * 2);
    // tumbling: it spins as it flies, slowing to a stop; the faces flick past as it turns over
    d20(g, x2, y - h, s, { d, F: d.f[fc], side: 1 + ((fc * 7 + j * 3 + c.sd) % 20), rot: (1 - m.f) * (1 - m.f) * (c.thr ? 9 : 5) * (c.sd % 2 ? 1 : -1), sq });
    c.px = x2; c.py = y;
  }
  function drawDie0(g, d, fi, x, y, s, o = {}) {
    const F = d.f[fi] || d.f[0], lift = o.lock ? U * 2 : 0, Y = y - lift;
    if (!o.flat) { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(sn(x - s * .4), sn(y + s * .42), sn(s * .8), U * 2); }
    d20(g, x, Y, s, { d, F, side: o.side, lock: o.lock, cursed: o.cursed, nat: o.nat });
    if (o.nat && !o.cursed) tx(g, 'NAT 20', x, Y + s / 2 + 6, HF(8), HI, 'center', 2);
    if (o.hint && o.hint !== '-') { const tg = o.hint === 'w' ? ['WEAK', '#ffe23a', '#c8202a'] : o.hint === 'r' ? ['HALF', '#e8f0ff', '#4a5a8a'] : ['NULL', '#e8e0f0', '#3a3448']; const bw = 56, bx = sn(x - bw / 2), by = Y - s / 2 - 22 - (o.hint === 'w' && Math.floor(t * 4) % 2 ? U : 0); notch(g, bx, by, bw, 20, INK); g.fillStyle = tg[2]; g.fillRect(bx + U, by + U, bw - U * 2, 12); tx(g, tg[0], x, by + 11, HF(8), tg[1]); }
    if (o.dim) poly(g, [0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI / 2 + i * Math.PI / 3; return [x + Math.cos(a) * (s / 2 + 6), Y + Math.sin(a) * (s / 2 + 6)]; }), 'rgba(12,8,18,.5)', 2);
  }
  function faceStrip(g, d, x, y, w) {
    const fs = sn(Math.min(44, w / 6 - 4)), gap = (w - fs * 6) / 5, ps = fs >= 36 ? 2 : 1;
    d.f.forEach((f, i) => { const X = sn(x + i * (fs + gap)), Y = sn(y - fs / 2); notch(g, X, Y, fs, fs, INK); notch(g, X + U, Y + U, fs - U * 2, fs - U * 2, '#efe6d6');
      if (f.t === 'x') { icon(g, 'x', X + fs / 2, Y + fs / 2, ps); return; } icon(g, f.t, X + fs * .38, Y + fs * .4, ps); tx(g, f.t === 'crit' ? 'x2' : String(f.v), X + fs - U, Y + fs - U * 2.5, HF(fs >= 36 ? 12 : 8), INK, 'right'); });
  }
  function dieRow(g, d, x, y, w, h, o = {}) {
    box(g, x, y, w, h, { fill: o.sel ? '#3a2c18' : P1, edge: o.sel ? HI : RARC[d.r], sh: false });
    const best = d.f.reduce((a, f, i) => f.v > d.f[a].v ? i : a, 0); drawDie(g, d, best, x + 34, y + h / 2, 44);
    tx(g, d.n, x + 66, y + h / 2 - 10, fit(g, d.n, BF, 20, w - 340), RARC[d.r], 'left', -2); tx(g, `${FT[dieEl(d)].n}${d.h ? ' · honed ' + d.h : ''}`, x + 66, y + h / 2 + 13, BF(16), DIM, 'left');
    faceStrip(g, d, x + w - 268, y + h / 2, 256); if (o.fn) btns.push({ x, y, w, h, fn: o.fn });
  }
  function dieCard(g, d, x, y, w, h, o = {}) {
    box(g, x, y, w, h, { fill: o.sel ? '#3a2c18' : P1, edge: o.sel ? HI : RARC[d.r] });
    const best = d.f.reduce((a, f, i) => f.v > d.f[a].v ? i : a, 0);
    drawDie(g, d, best, x + 46, y + 50, 60); tx(g, d.n, x + 86, y + 32, fit(g, d.n, BF, 22, w - 100), RARC[d.r], 'left', -2); tx(g, `${KINDS[d.k].n} die · ${FT[dieEl(d)].n}${d.h ? ' · honed ' + d.h : ''}`, x + 86, y + 58, fit(g, 'x'.repeat(26), BF, 16, w - 100), DIM, 'left');
    faceStrip(g, d, x + 16, y + h - 34, w - 32); if (o.fn) btns.push({ x, y, w, h, fn: o.fn });
  }
  function armCard(g, A, x, y, w, h, o = {}) {
    box(g, x, y, w, h, { fill: o.sel ? '#3a2c18' : P1, edge: A ? RARC[A.r] : '#3a3050', sh: false }); const sl = o.slot || (A && A.slot) || '';
    icon(g, sl || 'body', x + 30, y + h / 2, 3, A ? RARC[A.r] : '#3a3050'); tx(g, sl.toUpperCase(), x + 60, y + 18, HF(8), MUT, 'left');
    if (!A) { tx(g, 'empty', x + 60, y + h / 2 + 6, BF(18), MUT, 'left'); return; }
    tx(g, A.n, x + 60, y + 38, fit(g, A.n, BF, 20, w - 72), RARC[A.r], 'left', -2); tx(g, statLines(A).join(' · '), x + 60, y + 64, fit(g, statLines(A).join(' · '), BF, 16, w - 72), TXT, 'left');
    if (o.fn) btns.push({ x, y, w, h, fn: o.fn });
  }
  function panelBox(g, title, sub, o = {}) {
    const v = K.view; g.fillStyle = 'rgba(6,4,10,.72)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    box(g, 120, 84, 1040, 600, { fill: P1, edge: o.edge || AMB }); slabO(g, 150, 70, Math.max(300, (g.font = HF(24), g.measureText(title).width) + 70), 52, P0, .3, o.edge || AMB); tx(g, title, 186, 97, HF(24), HI, 'left', -2);
    if (sub) tx(g, sub, 640, 150, fit(g, sub, BF, 20, 980), DIM, 'center');
  }
  /* ---------- the map: pick a door ---------- */
  function doorSpots() { const n = doors.length, w = doors[0] === 'boss' ? 300 : 220, gap = 64, x0 = 640 - (n * w + (n - 1) * gap) / 2; return doors.map((k, i) => ({ k, x: x0 + i * (w + gap), y: 188, w, h: 300 })); }
  function doorArt(D, B) {
    const X = Math.round(D.x / U), Y = Math.round(D.y / U), W = Math.round(D.w / U), H2 = Math.round(D.h / U), cx = X + W / 2, r = Math.floor(W / 2), c = D.k === 'boss' ? '#ff3a4a' : ROOMS[D.k].c;
    archF(cx, Y - 4, r + 4, Y + H2, shade(B.wall, .3)); for (let a = 0; a <= 10; a++) { const an = Math.PI + a / 10 * Math.PI; PL(cx + Math.cos(an) * (r + 1), Y + r + Math.sin(an) * (r + 1), cx + Math.cos(an) * (r + 4), Y + r + Math.sin(an) * (r + 4), shade(B.wall, -.2)); }
    for (let y = Y + r + 4; y < Y + H2; y += 6) { PR(cx - r - 4, y, 4, 1, shade(B.wall, -.2)); PR(cx + r + 1, y, 4, 1, shade(B.wall, -.2)); }
    archF(cx, Y, r, Y + H2, '#07050b'); glow(cx, Y + H2 * .55, W * .42, c, .9, H2 * .42); glow(cx, Y + H2 + 3, W * .7, c, .55, 5);
    const bob = Math.floor(t * 2.5 + D.x) % 2; sIcon(D.k === 'boss' ? 'crown' : ROOMS[D.k].ic, cx, Y + H2 * .52 + bob, D.k === 'boss' ? 4 : 3, D.k === 'boss' ? undefined : c);
    if (D.k === 'boss') { for (const s of [-1, 1]) for (let i = 0; i < 9; i++) PR(cx + s * (r - 3) - 1, Y + 8 + i * 4, 3, 2, i % 2 ? '#6a6474' : '#8a8494'); PD(cx, Y + 4, 4, '#e8e0cc'); PR(cx - 2, Y + 3, 1, 2, '#120a18'); PR(cx + 1, Y + 3, 1, 2, '#120a18'); }
  }
  function drawMap(g) {
    const B = bioOf(run.f), D = doorSpots();
    stage(); p.drawImage(dungeonBack(run.f), pox, poy); dungeonLive(run.f); for (const d of D) doorArt(d, B); drawPX(); vignette(); stageOut(g);
    hud(g, true); relicRow(g, 186);
    const title = isBoss(run.f) ? `FLOOR ${run.f}: THE GUARDIAN` : `ROOM ${run.room + 1} OF 3`; slabO(g, 340, 112, 400, 44, P0, .3, isBoss(run.f) ? '#ff5a6a' : EDGE); tx(g, title, 560, 135, HF(16), '#ffffff', 'center', -2);
    { const a0 = Math.floor((run.f - 1) / 5) * 5; box(g, 776, 110, 300, 50, { fill: P0, sh: false }); tx(g, 'TO BOSS', 836, 136, HF(8), DIM, 'center'); for (let i = 1; i <= 5; i++) { const f = a0 + i, x = 870 + i * 32; if (i === 5) icon(g, 'crown', x, 135, 2, f === run.f ? undefined : '#ff8a8a'); else { notch(g, x - 10, 127, 20, 16, f === run.f ? '#ffffff' : INK); g.fillStyle = f < run.f ? B.light : f === run.f ? HI : '#2a2040'; g.fillRect(x - 6, 131, 12, 8); } } }
    for (const d of D) { const R0 = d.k === 'boss' ? { n: MON[B.boss].n, c: '#ff5a6a', d: "the floor's guardian" } : ROOMS[d.k], cx = d.x + d.w / 2;
      box(g, cx - 120, d.y + d.h + 10, 240, 74, { fill: P0, edge: R0.c }); tx(g, R0.n.toUpperCase(), cx, d.y + d.h + 36, fit(g, R0.n.toUpperCase(), HF, 18, 220), R0.c, 'center', 2); tx(g, R0.d, cx, d.y + d.h + 62, BF(18), DIM);
      btns.push({ x: d.x - 10, y: d.y - 20, w: d.w + 20, h: d.h + 110, fn: () => openDoor(d.k) }); }
    tx(g, 'Pick a door. HP does not refill between rooms: only sleep heals fully.', 640, 694, BF(18), DIM, 'center', -2);
  }
  /* ---------- rooms without a fight ---------- */
  const drawBack = g => { stage(); p.drawImage(dungeonBack(run.f), pox, poy); dungeonLive(run.f); drawPX(); vignette(); stageOut(g); hud(g, true); };
  function drawEvent(g) {
    drawBack(g); const E = event;
    if (E.k === 'camp') { panelBox(g, 'A CAMPFIRE', 'The fire crackles. One choice before you move on.', { edge: '#ff9a3a' }); const h = Math.round(hero().max * .35);
      btn(g, 170, 230, 300, 130, 'REST', () => { healHero(h); K.chime(523, [0, 4, 7]); event = null; nextRoom(); }, { col: '#5cf28a', sub: `heal ${h} HP`, px: 24, ic: 'hp' });
      tx(g, 'or HONE a die: +1 on its weakest face, free', 820, 196, BF(20), DIM);
      S.dice.forEach((d, i) => dieRow(g, d, 520, 214 + i * 88, 600, 80, { fn: () => { let lo = -1; d.f.forEach((f, j) => { if (f.t !== 'x' && f.t !== 'crit' && (lo < 0 || f.v < d.f[lo].v)) lo = j; }); if (lo >= 0) d.f[lo].v++; d.h++; K.chime(880, [0, 7]); say(`${d.n} honed by the fire`, '#ffd23f'); event = null; save(); nextRoom(); } })); }
    else if (E.k === 'shrine') { panelBox(g, 'A SHRINE', 'Take one blessing for the rest of this trip.', { edge: '#c07aff' }); E.opts.forEach(([k, v, d], i) => btn(g, 210 + i * 450, 300, 400, 150, d.toUpperCase(), () => { if (k === 'heal') S.hp = hero().max; else { run.bl[k] += v; if (k === 'hp') S.hp += v; } K.chime(659, [0, 4, 7, 12]); event = null; nextRoom(); }, { col: '#c07aff', px: 16 })); }
    else if (E.k === 'idol') { panelBox(g, 'A GOLDEN IDOL', 'It hums. Gold spills from its eyes... for a price.', { edge: HI }); const g2 = 30 + run.f * 9;
      btn(g, 250, 300, 360, 140, 'TAKE THE GOLD', () => { S.hp = Math.max(1, S.hp - 6); gain(g2); K.shake(4); say(`It bites! -6 HP, +${g2} gold`, '#ffd23f'); event = null; nextRoom(); }, { col: HI, sub: `-6 HP, +${g2} gold`, px: 18 });
      btn(g, 670, 300, 360, 140, 'LEAVE IT', () => { event = null; nextRoom(); }, { col: '#5a5068', tc: '#ffffff', px: 18 }); }
    else { panelBox(g, E.k === 'treasure' ? 'TREASURE' : 'A FOUNTAIN', E.txt, { edge: E.k === 'treasure' ? HI : CY }); icon(g, E.k === 'treasure' ? 'chest' : 'hp', 640, 290, 8, E.k === 'treasure' ? undefined : CY); btn(g, 490, 420, 300, 100, 'ONWARD', () => { event = null; nextRoom(); }, { col: AMB, px: 24 }); }
  }
  function drawLoot(g) {
    drawBack(g); panelBox(g, 'CHOOSE YOUR REWARD', 'Dice go into your slots or your bag. Armour is worn at once (the old piece is sold).', { edge: HI });
    const n = loot.length, w = 320, gap = 24, x0 = 640 - (n * w + (n - 1) * gap) / 2;
    loot.forEach((L, i) => { const k = cl((t - lootT - .1 - i * .14) / .25, 0, 1), x = x0 + i * (w + gap), y = 196 + sn((1 - k) * (1 - k) * 420); if (k <= 0) return;
      if (L.die) { dieCard(g, L.die, x, y, w, 170, { fn: () => takeLoot(L) }); tx(g, 'NEW WEAPON DIE', x + w / 2, y + 190, HF(10), MUT); }
      else { const old = S.armor[L.arm.slot]; armCard(g, L.arm, x, y, w, 170, { fn: () => takeLoot(L) }); tx(g, old ? 'replaces: ' + statLines(old).join(', ') : 'empty slot: a pure upgrade', x + w / 2, y + 190, fit(g, 'replaces: ' + (old ? statLines(old).join(', ') : ''), BF, 16, w), old ? DIM : '#5cf28a'); }
      btn(g, x + 40, y + 214, w - 80, 64, 'TAKE', () => takeLoot(L), { col: '#5cf28a', px: 20 }); });
    const sk = Math.round(12 + run.f * 4); btn(g, 520, 572, 240, 64, `SKIP +${sk}G`, () => { gain(sk); nextRoom(); }, { col: '#5a5068', tc: '#ffffff', px: 16 });
  }
  function drawStairs(g) {
    drawBack(g); const nb = isBoss(run.f + 1), B = bioOf(run.f + 1), H = hero();
    panelBox(g, isBoss(run.f) ? `${bioOf(run.f).n.toUpperCase()} IS CLEAR!` : `FLOOR ${run.f} CLEARED`, `You carry ${run.gold} gold. Falling costs half of it.`, { edge: HI });
    tx(g, `HP ${S.hp} / ${H.max}`, 640, 200, HF(20), S.hp < H.max * .35 ? '#ff6a5a' : '#5cf28a', 'center', 2);
    btn(g, 200, 250, 400, 170, 'DELVE DEEPER', deeper, { col: '#ff6a4a', sub: nb ? `floor ${run.f + 1}: ${MON[B.boss].n} waits` : `floor ${run.f + 1}${bioOf(run.f + 1) !== bioOf(run.f) ? ': ' + B.n : ''}`, px: 22, slant: .15 });
    btn(g, 680, 250, 400, 170, 'HEAD HOME', goHome, { col: HI, sub: `bank ${run.gold} gold, sleep, upgrade`, px: 22, slant: .15 });
    if (nb) tx(g, 'A boss is next. Make sure your HP and dice are ready.', 640, 470, BF(20), '#ffb36a', 'center', -2);
    if (isBoss(run.f)) tx(g, `Checkpoint: next time you can start from floor ${run.f + 1}.`, 640, 504, BF(20), CY, 'center', -2);
    journey(g, 200, 610, 880, run.f + 1);
  }
  function drawDead(g) {
    stage(); p.drawImage(dungeonBack(run.f), pox, poy); dungeonLive(run.f); if (C) C.en.forEach(e => drawMon(e)); drawHero(HX, HY); drawPX(); PDR(pox, poy, pw, ph, '#3a0010', 8); vignette(); stageOut(g);
    tx(g, 'YOU FELL', 640, 230, HF(64), '#ff5a4a', 'center', 6); tx(g, `on floor ${run.f}. A kind stranger drags you back to the inn.`, 640, 310, BF(24), TXT, 'center', -2);
    tx(g, `You keep ${Math.floor(run.gold / 2)} of ${run.gold} gold. All your dice and armour are safe.`, 640, 350, BF(24), HI, 'center', -2);
    btn(g, 480, 420, 320, 100, 'WAKE UP', wake, { col: AMB, px: 24 });
  }
  /* ---------- the journey: all 25 floors of the dungeon, where you have been, the bosses beaten, where you stand ---------- */
  function journey(g, x, y, w, cur) {
    const base = S.bosses >= 5 ? loopOf(Math.max(1, cur || S.deep)) * 25 : 0, pw2 = w / 25, bs = Math.floor(base / 5);
    for (let a = 0; a < 5; a++) { const B = BIO[a], ax = x + a * 5 * pw2; tx(g, B.n.toUpperCase(), ax + pw2 * 2.5, y + 28, HF(8), S.deep >= base + a * 5 + 1 ? shade(B.light, .2) : MUT, 'center', 2); }
    for (let i = 0; i < 25; i++) { const f = base + i + 1, B = bioOf(f), px2 = sn(x + i * pw2 + pw2 / 2), boss = isBoss(f), been = f <= S.deep, beat = boss && S.bosses >= f / 5, here = f === cur;
      if (boss) { icon(g, 'crown', px2, y, 2, beat ? undefined : been ? '#ff8a8a' : '#4e3c72'); if (beat) tx(g, 'OK', px2, y - 22, HF(8), '#5cf28a', 'center', 2); }
      else { notch(g, px2 - 10, y - 8, 20, 16, INK); g.fillStyle = been ? B.light : shade(B.light, -.62); g.fillRect(px2 - 6, y - 4, 12, 8); if ((f - 1) % 5 === 0 && (f - 1) / 5 <= S.bosses) { g.fillStyle = '#ffffff'; g.fillRect(px2 - 8, y - 22, 4, 14); g.fillStyle = '#5cf28a'; g.fillRect(px2 - 4, y - 22, 8, 6); } }
      if (here) { const by = y - 30 - (Math.floor(t * 4) % 2) * 4; poly(g, [[px2 - 12, by - 8], [px2 + 12, by - 8], [px2, by + 6]], INK, U); poly(g, [[px2 - 8, by - 4], [px2 + 8, by - 4], [px2, by + 2]], HI, U); } }
  }
  // what beating the next boss gives you
  const nextReward = () => S.bosses >= 5 ? 'Each loop is harder, with better loot.' : `Beat it: ${FORGE[S.bosses + 1] ? FORGE[S.bosses + 1].n + ' dice at the forge, ' : ''}a checkpoint at floor ${(S.bosses + 1) * 5 + 1}, better armour in town.`;
  /* ---------- the town ---------- */
  const SPOT = { inn: [176, 'INN', 40, 180, 260, 320], forge: [436, 'FORGE', 320, 170, 240, 330], armory: [676, 'ARMOURY', 566, 250, 224, 250], board: [888, 'BOUNTIES', 800, 330, 168, 170], gate: [1116, 'THE DUNGEON', 950, 210, 330, 290] };
  function drawTown(g) {
    stage(); p.drawImage(townBack(), pox, poy); townLive(); drawPX(); stageOut(g);
    const H = hero(), claim = S.bounties.some(b => b.at >= b.n && !b.claimed);
    for (const k in SPOT) { const [cx, lab, bx, by, bw, bh] = SPOT[k], hot = panel === k, col = k === 'gate' ? '#ff6a6a' : HI; g.font = HF(14); const w = g.measureText(lab).width + 36;
      slabO(g, cx - w / 2, 488, w, 32, P0, .25, hot ? '#ffffff' : col); tx(g, lab, cx + 4, 505, HF(14), col, 'center', -2);
      btns.push({ x: bx, y: by, w: bw, h: bh + 30, fn: () => { panel = k; sel = null; K.sfx(k === 'gate' ? 200 : 500, .08, k === 'gate' ? 'sawtooth' : 'triangle', .05); } });
      const hint = (k === 'board' && claim) || (k === 'inn' && S.hp < H.max) || (k === 'gate' && S.hp >= H.max); if (hint && !panel) { const yy = by - 4 + (Math.floor(t * 3) % 2) * 6; tx(g, k === 'board' ? '!' : k === 'inn' ? 'Zz' : 'GO', cx, yy, HF(16), col, 'center', 3); } }
    hud(g, false);
    const goal = S.bosses < 5 ? `NEXT: BEAT ${MON[BIO[S.bosses].boss].n.toUpperCase()} ON FLOOR ${(S.bosses + 1) * 5}` : `NEXT: GO DEEPER THAN FLOOR ${S.deep}`;
    box(g, 150, 548, 980, 164, { fill: P0, edge: AMB }); journey(g, 200, 592, 880, 0); tx(g, goal, 640, 650, fit(g, goal, HF, 14, 900), HI, 'center', -2); tx(g, nextReward(), 640, 676, fit(g, nextReward(), BF, 18, 920), '#5cf28a'); tx(g, S.hp < H.max ? 'Sleep at the INN to heal first.' : 'Tap a building. The dungeon gate is on the right.', 640, 698, BF(16), DIM);
    if (panel === 'inn') drawInn(g); else if (panel === 'forge') drawForge(g); else if (panel === 'armory') drawArmory(g); else if (panel === 'board') drawBoard(g); else if (panel === 'gate') drawGate(g);
    if (panel) btn(g, 1092, 92, 56, 52, 'X', () => { panel = null; sel = null; }, { col: '#5a5068', tc: '#ffffff', px: 20 });
  }
  function drawInn(g) {
    panelBox(g, 'THE SLEEPING DICE INN', 'A warm bed heals you fully. The shops restock while you sleep.', { edge: CY }); const H = hero();
    box(g, 150, 180, 360, 340, { fill: '#1a1430', edge: EDGE, sh: false }); const hs = heroSprite('idle', false); g.imageSmoothingEnabled = false; g.drawImage(hs, 330 - 38 * U * 1.25, 470 - 66 * U * 1.25, hs.width * U * 1.25, hs.height * U * 1.25);
    tx(g, `HP ${S.hp} / ${H.max}`, 330, 500, HF(16), S.hp < H.max ? '#ff8a6a' : '#5cf28a', 'center', 2);
    const L = [`Level ${S.lv} (${S.xp} / ${xpNeed(S.lv)} XP)`, `Max HP ${H.max}`, `Rerolls each turn: ${H.rr}`, `Block each turn: ${H.blk}`];
    if (H.regen) L.push(`Heal each turn: ${H.regen}`); if (H.thorns) L.push(`Thorns: ${H.thorns}`); if (H.gold) L.push(`Gold found: +${H.gold}%`); if (H.steal) L.push(`Lifesteal: ${H.steal}%`);
    L.forEach((s, i) => tx(g, s, 550, 200 + i * 30, BF(22), TXT, 'left', -2));
    const ws = Object.values(S.know || {}).reduce((a, k) => a + Object.values(k).filter(v => v === 'w').length, 0);
    tx(g, `Monsters met: ${Object.keys(S.seen).length} / ${Object.keys(MON).length}`, 550, 210 + L.length * 30, BF(20), CY, 'left', -2); tx(g, `Weak spots found: ${ws}`, 550, 240 + L.length * 30, BF(20), '#ffe23a', 'left', -2);
    btn(g, 740, 520, 360, 120, 'SLEEP', sleep, { col: CY, sub: S.hp < H.max ? 'heal fully · new day · new stock' : 'a new day: new stock and bounties', px: 28, ic: 'moon', ips: 3 });
  }
  function drawForge(g) {
    panelBox(g, 'THE FORGE', 'Your weapons are dice. Roll new ones, hone them, and pick which to carry.', { edge: '#ff9a3a' });
    tx(g, `YOUR DICE (${S.dice.length}/${S.slots})`, 140, 182, HF(12), HI, 'left', -2);
    const pickD = (where, i) => () => { const me = { where, i }; if (sel && sel.where === where && sel.i === i) { sel = null; return; } if (sel && sel.where !== where) { swap(sel, me); sel = null; return; } sel = me; K.sfx(600, .04, 'square', .04); };
    for (let i = 0; i < S.slots; i++) { const y = 196 + i * 66, d = S.dice[i]; if (d) dieRow(g, d, 136, y, 648, 60, { sel: sel && sel.where === 'dice' && sel.i === i, fn: pickD('dice', i) });
      else { box(g, 136, y, 648, 60, { fill: P0, edge: '#3a3050', sh: false }); tx(g, 'empty slot', 460, y + 31, BF(18), MUT); btns.push({ x: 136, y, w: 648, h: 60, fn: () => { if (sel && sel.where === 'bag') { swap(sel, { where: 'dice', i: S.dice.length }); sel = null; } } }); } }
    const by = 196 + S.slots * 66 + 6; tx(g, `BAG (${S.bag.length}/8)`, 140, by + 8, HF(12), DIM, 'left', -2);
    S.bag.forEach((d, i) => { const x = 136 + (i % 4) * 164, y = by + 20 + Math.floor(i / 4) * 62, on = sel && sel.where === 'bag' && sel.i === i; box(g, x, y, 156, 56, { fill: on ? '#3a2c18' : P1, edge: on ? HI : RARC[d.r], sh: false });
      const best = d.f.reduce((a, f, j) => f.v > d.f[a].v ? j : a, 0); drawDie(g, d, best, x + 26, y + 28, 36); tx(g, KINDS[d.k].n, x + 50, y + 20, BF(18), RARC[d.r], 'left'); tx(g, MAT[Math.min(d.q, MAT.length - 1)] + (d.r ? ' ' + RAR[d.r] : ''), x + 50, y + 40, fit(g, 'Starsteel Mythic', BF, 14, 100), DIM, 'left'); btns.push({ x, y, w: 156, h: 56, fn: pickD('bag', i) }); });
    if (!S.bag.length) tx(g, 'empty: dice you find or roll with full slots land here', 140, by + 40, BF(16), MUT, 'left');
    tx(g, 'Tap a die, then one in the other list, to swap them.', 140, 668, BF(16), MUT, 'left');
    const rx = 812, fel = S.fel || 'any'; tx(g, 'ROLL A NEW DIE', rx, 182, HF(12), HI, 'left', -2); tx(g, fel === 'any' ? 'any kind' : FT[fel].n + ' only (+50%)', rx + 330, 182, BF(16), fel === 'any' ? MUT : FT[fel].c, 'right');
    ['any', ...EL].forEach((k, i) => { const x = rx + i * 56, y = 198, on = fel === k; notch(g, x, y, 50, 42, on ? HI : INK); g.fillStyle = on ? '#3a2c18' : P0; g.fillRect(x + U, y + U, 42, 34); if (k === 'any') tx(g, 'ANY', x + 25, y + 22, HF(8), on ? HI : DIM); else icon(g, k, x + 25, y + 21, 2); btns.push({ x, y, w: 50, h: 42, fn: () => { S.fel = k; K.sfx(600, .04, 'square', .04); } }); });
    FORGE.forEach((T, i) => { const ok = S.bosses >= T.q, c = fcost(T); btn(g, rx, 250 + i * 54, 330, 48, ok ? `${T.n.toUpperCase()} ${c}G` : `${T.n.toUpperCase()}: LOCKED`, () => forgeRoll(T), { col: ok ? (S.gold >= c ? AMB : '#8a6a4a') : '#3a3248', dis: !ok, why: `Beat ${MON[BIO[Math.max(0, T.q - 1)].boss].n} to unlock ${T.n}`, px: 14 }); });
    const sd = sel && (sel.where === 'dice' ? S.dice[sel.i] : S.bag[sel.i]);
    if (sd) { const hc = honeCost(sd), sv = Math.round(25 + sd.q * 40 + sd.r * 30); btn(g, rx, 528, 160, 64, `HONE ${hc}G`, () => hone(sd), { col: HI, sub: '+1 weakest face', dis: sd.h >= 6, why: 'Fully honed', px: 12 });
      btn(g, rx + 170, 528, 160, 64, `SCRAP +${sv}G`, () => { if (sel.where === 'dice' && S.dice.length <= 1) return say('Keep at least one die', '#ff8a8a'); S.gold += sv; (sel.where === 'dice' ? S.dice : S.bag).splice(sel.i, 1); sel = null; K.sfx(200, .1, 'square', .05); save(); }, { col: '#c86a5a', tc: '#ffffff', sub: 'sell it', px: 12 }); }
    else tx(g, 'tap a die to hone or scrap it', rx + 165, 560, BF(18), MUT);
    if (S.slots < 5) { const c = S.slots === 3 ? 500 : 2500; btn(g, rx, 604, 330, 64, `NEW SLOT ${c}G`, () => { if (S.gold < c) return say('Not enough gold', '#ff8a8a'); S.gold -= c; S.slots++; K.chime(523, [0, 4, 7, 12]); save(); }, { col: CY, sub: 'roll one more die every turn', px: 14 }); }
    if (rolled) { const a = Math.min(1, (3 - rolled.t) * 2), d = rolled.d; g.globalAlpha = a; const v = K.view; g.fillStyle = 'rgba(6,4,10,.6)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      box(g, 340, 210, 600, 260, { fill: P0, edge: RARC[d.r] }); tx(g, d.r >= 2 ? `${RAR[d.r].toUpperCase()} ROLL!` : 'YOU ROLLED', 640, 246, HF(24), RARC[d.r], 'center', 3); dieCard(g, d, 370, 276, 540, 170); g.globalAlpha = 1; }
  }
  function drawArmory(g) {
    panelBox(g, 'THE ARMOURY', 'Buying wears it at once; your old piece is sold back for 30%. New stock every morning.', { edge: '#9ab4d0' });
    tx(g, 'WEARING', 140, 184, HF(12), HI, 'left', -2); SLOTS.forEach((sl, i) => armCard(g, S.armor[sl], 136, 198 + i * 114, 420, 104, { slot: sl }));
    tx(g, 'FOR SALE', 580, 184, HF(12), HI, 'left', -2);
    S.stock.forEach((A, i) => { const y = 198 + i * 114; armCard(g, A, 576, y, 400, 104); btn(g, 988, y + 16, 152, 72, `${A.price}G`, () => { if (S.gold < A.price) return say('Not enough gold', '#ff8a8a'); S.gold -= A.price; const old = S.armor[A.slot]; if (old) S.gold += Math.round(old.price * .3); S.armor[A.slot] = A; S.stock.splice(i, 1); const H = hero(); S.hp = Math.min(S.hp + (A.s.hp || 0), H.max); K.chime(659, [0, 4, 7]); uiBurst(1064, y + 52, [RARC[A.r], '#ffffff'], 16); save(); }, { col: S.gold >= A.price ? '#5cf28a' : '#8a6a4a', sub: 'buy & wear', px: 16 }); });
    if (!S.stock.length) tx(g, 'Sold out. Sleep at the inn for new stock.', 860, 300, BF(20), MUT);
  }
  function drawBoard(g) {
    panelBox(g, 'BOUNTY BOARD', 'Jobs from the townsfolk. Finish them in the dungeon, then claim your gold here.', { edge: HI });
    S.bounties.forEach((b, i) => { const y = 190 + i * 140, done = b.at >= b.n; box(g, 160, y, 960, 124, { fill: done ? '#3a2c18' : P1, edge: done ? HI : EDGE, sh: false });
      tx(g, b.txt, 192, y + 36, fit(g, b.txt, HF, 18, 620), done ? HI : '#ffffff', 'left', -2); bar(g, 192, y + 66, 460, 24, b.at / b.n, done ? HI : CY); tx(g, `${Math.min(b.at, b.n)} / ${b.n}`, 672, y + 79, HF(12), DIM, 'left');
      btn(g, 880, y + 26, 210, 72, done ? `CLAIM ${b.rw}G` : `${b.rw}G`, () => { if (!done) return; S.gold += b.rw; b.claimed = true; K.chime(523, [0, 4, 7, 12]); uiBurst(985, y + 62, ['#ffd23f', '#ffffff'], 30); S.bounties = S.bounties.filter(q => !q.claimed); save(); }, { col: done ? HI : '#3a3248', tc: done ? INK : '#8a8098', px: 14, hot: done }); });
    if (!S.bounties.length) tx(g, 'All done! New jobs go up when you sleep.', 640, 340, BF(22), MUT);
  }
  function drawGate(g) {
    panelBox(g, 'THE DUNGEON GATE', 'Start from the top, or from a checkpoint below a boss you have beaten.', { edge: '#ff6a6a' }); const H = hero();
    if (S.hp < H.max * .5) tx(g, `You have ${S.hp} of ${H.max} HP. Sleep at the inn first?`, 640, 186, BF(20), '#ff8a6a', 'center', -2);
    for (let i = 0; i <= Math.min(S.bosses, 9); i++) { const f = i * 5 + 1, B = bioOf(f), x = 170 + (i % 3) * 320, y = 214 + Math.floor(i / 3) * 140;
      btn(g, x, y, 300, 120, `FLOOR ${f}`, () => enter(f), { col: shade(B.light, -.1), sub: B.n + (loopOf(f) ? ` (+${loopOf(f)})` : ''), px: 22, slant: .12 }); }
  }
