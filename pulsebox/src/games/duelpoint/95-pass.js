  /* ---------- 95 the PASS page: the season's track, the challenges, and your card ----------
     The rules are in 26-progress; this draws them. The track is two rows of tiles (free above, premium below), a column
     per tier, paged with the arrows and opening on the tier you are at. Under it: today's and this week's challenges, and
     your card as others see it in a lobby (banner, title, level), with a button to the locker's PLAYER CARD page to change them. */
  const PS = { off: null, toast: null };   // off: the first tier on screen (null: follow your tier); toast: { t0, got } after unlocking premium
  // a card banner: its two colours behind a card, with slanted bars in its accent
  function bannerBg(g, x, y, w, h, key, r = 8) {
    const B = BANNERS[key] || BANNERS.plain; g.save(); rr(g, x, y, w, h, r, null, null); g.clip();
    const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, B[0]); gr.addColorStop(1, B[1]); g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (key !== 'plain' && BANNERS[key]) { g.globalAlpha *= .2; g.fillStyle = B[2]; for (let i = 0; i < 4; i++) { const bx = x + w * (.5 + i * .14); g.beginPath(); g.moveTo(bx, y + h); g.lineTo(bx + h * .6, y); g.lineTo(bx + h * .6 + w * .05, y); g.lineTo(bx + w * .05, y + h); g.closePath(); g.fill(); } }
    g.restore();
  }
  // a level, in a pill; its colour steps up at 10, 25 and 50. Returns how wide it came out
  const lvCol = lv => lv >= 50 ? GOLD : lv >= 25 ? '#b48aff' : lv >= 10 ? YOU : '#c9cfd8';
  function lvChip(g, x, y, lv, px, align = 'left') {
    const s = 'LV ' + lv; px = fitPx(g, px); g.font = `900 ${px}px ${FONT}`; const w = g.measureText(s).width + px * 1.1, h = px * 1.7, x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, col = lvCol(lv);
    rr(g, x0, y - h / 2, w, h, h / 2, 'rgba(8,10,14,.78)', col, 1.5); tx(g, s, x0 + w / 2, y + px * .04, px, col, 'center', 900); return w;
  }
  const bannerName = k => k[0].toUpperCase() + k.slice(1);
  // what a reward is, drawn small: a tile for the track, and for the list on the rewards screen. st: 'got' | 'next' | 'far' | 'lock'
  function rewardTile(g, rw, x, y, w, h, u, st, o = {}) {
    const sk = rw.t === 'skin' ? skinOfId(rw.id) : null, col = sk ? sk.R.col : rw.t === 'coins' ? COIN : rw.t === 'spin' ? GOLD : rw.t === 'title' ? BONE : (BANNERS[rw.k] || BANNERS.plain)[2], got = st === 'got', cx = x + w / 2, iy = y + h * .4, t = K.t || 0;
    // skins glow in their rarity's colour (a Mythic through every colour), brighter on the next tier
    if (sk && st !== 'lock') { const gc = sk.L.r === 'mythic' || sk.L.r === 'paragon' ? `hsl(${(t * 60) % 360},90%,65%)` : col; g.save(); g.shadowColor = gc; g.shadowBlur = (st === 'next' ? 18 : got ? 6 : 10) * u; rr(g, x, y, w, h, 6, 'rgba(12,16,22,.9)'); g.restore(); }
    rr(g, x, y, w, h, 6, got ? 'rgba(26,32,44,.96)' : st === 'next' ? 'rgba(18,22,30,.94)' : 'rgba(12,16,22,.86)', got ? col : st === 'next' ? 'rgba(239,233,220,.4)' : 'rgba(239,233,220,.12)', got || st === 'next' ? 1.5 : 1);
    g.save(); g.globalAlpha *= got ? 1 : st === 'lock' ? .45 : st === 'next' ? .95 : .7; rr(g, x, y, w, h, 6, null, null); g.clip();
    if (sk) { const gr = g.createLinearGradient(x, y + h, x, y); gr.addColorStop(0, sk.R.col + '44'); gr.addColorStop(.7, sk.R.col + '00'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      const ic = gunIcon(sk.k, rw.id); if (ic) { const iw = w - 8 * u, ih = Math.min(h * .5, iw * ic.height / ic.width), iw2 = ih * ic.width / ic.height; g.drawImage(ic, cx - iw2 / 2, iy - ih / 2, iw2, ih); } g.fillStyle = col; g.fillRect(x, y + h - 3 * u, w, 3 * u); }
    else if (rw.t === 'coins') { const r = h * .17; g.fillStyle = COIN; g.beginPath(); g.arc(cx, iy, r, 0, TAU); g.fill(); g.strokeStyle = '#8a6210'; g.lineWidth = r * .2; g.beginPath(); g.arc(cx, iy, r * .62, 0, TAU); g.stroke(); }
    else if (rw.t === 'spin') { const r = h * .2, cols = ['#a7b1bd', '#4fa3ff', '#b56bff', '#ffb020', '#ff5ac8', '#c6ff3a']; for (let i = 0; i < 6; i++) { const a0 = t * .5 + i * TAU / 6; g.beginPath(); g.moveTo(cx, iy); g.arc(cx, iy, r, a0, a0 + TAU / 6); g.closePath(); g.fillStyle = cols[i]; g.fill(); } g.fillStyle = INK; g.beginPath(); g.arc(cx, iy, r * .3, 0, TAU); g.fill(); }
    else if (rw.t === 'banner') bannerBg(g, x + w * .14, iy - h * .16, w * .72, h * .32, rw.k, 4);
    else { g.strokeStyle = 'rgba(239,233,220,.5)'; g.lineWidth = 1.5; const bw = w * .7, bh = h * .26; g.strokeRect(cx - bw / 2, iy - bh / 2, bw, bh); g.fillStyle = 'rgba(239,233,220,.08)'; g.fillRect(cx - bw / 2, iy - bh / 2, bw, bh); fitTx(g, rw.s.toUpperCase(), cx, iy + 1, 10 * u, BONE, 'center', 900, bw - 6 * u); }
    const lab = rw.t === 'coins' ? String(rw.n) : sk ? skinName(rw.id) : rw.t === 'spin' ? 'Bonus spin' : rw.t === 'title' ? 'Title' : bannerName(rw.k) + ' banner';
    fitTx(g, lab, cx, y + h - Math.max(11 * u, h * .14), Math.min(11 * u, h * .14), col, 'center', 800, w - 8 * u);
    if (sk && h > 78 * u) fitTx(g, sk.R.n.toUpperCase(), cx, y + 10 * u, 8.5 * u, col, 'center', 900, w - 8 * u);
    g.restore();
    if (got) { const r = 8 * u, bx = x + w - r - 3 * u, by = y + r + 3 * u; g.fillStyle = YOU; g.beginPath(); g.arc(bx, by, r, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(bx - r * .45, by); g.lineTo(bx - r * .1, by + r * .38); g.lineTo(bx + r * .5, by - r * .35); g.stroke(); }
    // the next tier: a sheen runs across it; a milestone (every fifth tier): a gold frame; just earned: a NEW ribbon
    if (st === 'next') { g.save(); rr(g, x, y, w, h, 6, null, null); g.clip(); const k = ((t * .45) % 1.6) - .3, sx = x + k * w * 1.6 - w * .3, gr = g.createLinearGradient(sx, y, sx + w * .35, y + h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.restore(); }
    if (o.mile) rr(g, x + 1.5 * u, y + 1.5 * u, w - 3 * u, h - 3 * u, 5, null, 'rgba(255,200,90,.75)', 1.5 * u);
    if (o.fresh) { const rw2 = 34 * u, rh2 = 13 * u; g.save(); g.shadowColor = GOLD; g.shadowBlur = 8 * u * (.5 + .5 * Math.sin(t * 6)); rr(g, x + 4 * u, y + 4 * u, rw2, rh2, 6.5 * u, GOLD); g.restore(); tx(g, 'NEW!', x + 4 * u + rw2 / 2, y + 4 * u + rh2 / 2 + .5 * u, 8.5 * u, INK, 'center', 900); }
    if (st === 'lock') { const bx = x + w - 11 * u, by = y + 12 * u, s = 5 * u; g.strokeStyle = GOLD; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(bx, by - s * .5, s * .55, Math.PI, 0); g.stroke(); g.fillStyle = GOLD; g.fillRect(bx - s * .9, by - s * .5, s * 1.8, s * 1.4); }
  }
  // "5H 12M", "3D 4H", "42M"
  const timeLeft = ms => { const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return d ? `${d}D ${h}H` : h ? `${h}H ${m % 60}M` : `${m}M`; };
  const midnightIn = () => { const d = new Date(); d.setHours(24, 0, 0, 0); return d.getTime() - Date.now(); };
  const mondayIn = () => { const d = new Date(); d.setHours(24, 0, 0, 0); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d.getTime() - Date.now(); };
  // a challenge's row: the words, how far, a bar, what it pays
  function challengeRow(g, c, x, y, w, h, u, from) {
    const done = c.done || c.at >= c.n, col = done ? YOU : c.weekly ? '#b48aff' : GOLD, k = cl((from != null ? from : c.at) / c.n, 0, 1), count = `${Math.round(k * c.n).toLocaleString('en-US')} / ${c.n.toLocaleString('en-US')}`;
    rr(g, x, y, w, h, 6, done ? 'rgba(53,224,200,.08)' : 'rgba(12,16,22,.82)', done ? 'rgba(53,224,200,.5)' : 'rgba(239,233,220,.12)', 1); g.fillStyle = col; g.fillRect(x, y, 3 * u, h);
    if (h * scrPx(g) < 31) {   // a short row (a phone): one line of words, the count and the XP beside them, the bar along the bottom edge
      const px = Math.min(11.5 * u, h * .46), cy = y + h * .44, xp = done ? '✓ DONE' : `+${c.xp} XP`; g.font = `900 ${fitPx(g, px)}px ${FONT}`; const xw = g.measureText(xp).width, cw2 = g.measureText(count).width;
      g.font = `800 ${fitPx(g, px)}px ${FONT}`; const fits = g.measureText(c.words).width <= w - 36 * u - xw - cw2;   // (the count gives way to the words: the bar says the same)
      tx(g, xp, x + w - 8 * u, cy, px, col, 'right', 900); if (fits) tx(g, count, x + w - 16 * u - xw, cy, px, DIM, 'right', 800); fitTx(g, c.words, x + 10 * u, cy, px, done ? '#c9cfd8' : BONE, 'left', 800, w - 26 * u - xw - (fits ? cw2 + 10 * u : 0));
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + 3 * u, y + h - 3 * u, w - 3 * u, 3 * u); g.fillStyle = col; g.fillRect(x + 3 * u, y + h - 3 * u, (w - 3 * u) * k, 3 * u); return; }
    const px = Math.min(12 * u, h * .36), rw2 = 74 * u; fitTx(g, c.words, x + 12 * u, y + h * .36, px, done ? '#c9cfd8' : BONE, 'left', 800, w - rw2 - 20 * u);
    tx(g, done ? '✓ DONE' : `+${c.xp} XP`, x + w - 10 * u, y + h * .36, Math.min(11 * u, h * .32), col, 'right', 900);
    const bx = x + 12 * u, bw = w - 24 * u - 64 * u, by = y + h * .72; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx, by - 2 * u, bw, 4 * u); g.fillStyle = col; g.fillRect(bx, by - 2 * u, bw * k, 4 * u);
    tx(g, count, x + w - 10 * u, by, Math.min(10 * u, h * .28), DIM, 'right', 800);
  }
  // a player's card, as a lobby shows it: banner, picture, name, title, level
  function playerCard(g, x, y, w, h, u, o) {
    bannerBg(g, x, y, w, h, o.banner, 8); rr(g, x, y, w, h, 8, null, o.edge || 'rgba(239,233,220,.3)', 1.5);
    portraitTile(g, o.op, x + 6 * u, y + 6 * u, h - 12 * u, h - 12 * u, { r: 5 }); const nx = x + h + 2 * u, B = BANNERS[o.banner] || BANNERS.plain;
    fitTx(g, String(o.name).toUpperCase(), nx, y + h * .32, Math.min(16 * u, h * .28), BONE, 'left', 900, w - h - 70 * u);
    fitTx(g, o.title ? o.title.toUpperCase() : (OPS[o.op] || OPS.vex).n, nx, y + h * .66, Math.min(11 * u, h * .2), o.title ? B[2] : (OPS[o.op] || OPS.vex).col, 'left', 800, w - h - 70 * u);
    if (o.lv) lvChip(g, x + w - 10 * u, y + h / 2, o.lv, Math.min(12 * u, h * .22), 'right');
  }
  function drawPass(g, V, W, u) {
    const x0 = V.x0 + 60 / pxPer() + 20 * u, x1 = V.x1 - 24 * u, S = seasonNow(), p = myPass(), tier = passTier(), R = passRewards(p.s), full = tier >= PASS_TIERS, into = p.xp % PASS_XP, top = V.y0 + 14 * u, t = performance.now() / 1000, nb = bonusTiers();
    // a visit: the tiers earned since the last one are NEW (marked until you leave the page)
    if (performance.now() - (PS.last || 0) > 600) { PS.seen0 = p.seen | 0; if ((p.seen | 0) < tier + nb) { PS.fresh = { t0: performance.now(), n: tier + nb - (p.seen | 0) }; p.seen = tier + nb; saveAll(); } } PS.last = performance.now();
    // the grand prize: the season's Mythic (premium tier 30), large, in its own glowing card at the top right
    const prize = R[PASS_TIERS - 1].p, psk = skinOfId(prize.id), pw = Math.min(300 * u, (x1 - x0) * .3), ph = 74 * u, px0 = x1 - pw, hue = `hsl(${(t * 60) % 360},90%,65%)`;
    g.save(); g.shadowColor = hue; g.shadowBlur = 18 * u; rr(g, px0, top, pw, ph, 10, 'rgba(14,10,22,.95)', hue, 2); g.restore();
    { g.save(); rr(g, px0, top, pw, ph, 10, null, null); g.clip(); const gr = g.createLinearGradient(px0, top + ph, px0 + pw, top); gr.addColorStop(0, (psk ? psk.R.col : GOLD) + '55'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px0, top, pw, ph);
      for (let i = 0; i < 6; i++) { const a = t * .7 + i * TAU / 6; g.globalAlpha = .07; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(px0 + pw * .32, top + ph * .5); g.arc(px0 + pw * .32, top + ph * .5, pw * .5, a, a + .25); g.fill(); } g.globalAlpha = 1;
      const ic = psk && gunIcon(psk.k, prize.id); if (ic) { const ih = ph * .5, iw = Math.min(pw * .56, ih * ic.width / ic.height), ih2 = iw * ic.height / ic.width; g.drawImage(ic, px0 + pw * .32 - iw / 2, top + ph * .46 - ih2 / 2 + Math.sin(t * 2) * 2 * u, iw, ih2); }
      g.restore(); }
    tx(g, 'GRAND PRIZE  ·  TIER 30', px0 + pw * .66, top + 12 * u, 9 * u, hue, 'center', 900); fitTx(g, psk ? skinName(prize.id).toUpperCase() : 'MYTHIC SKIN', px0 + pw * .66, top + 28 * u, 13 * u, BONE, 'center', 900, pw * .62);
    if (p.prem) tx(g, '★ PREMIUM UNLOCKED', px0 + pw * .66, top + 49 * u, 10 * u, GOLD, 'center', 900);
    else { const can = (STATS.coins | 0) >= PASS_PRICE; btn(g, px0 + pw * .38, top + 38 * u, pw * .56, 22 * u, can ? `UNLOCK · ${PASS_PRICE}` : `PREMIUM · ${PASS_PRICE}`, () => { const got = buyPremium(); if (got) { PS.toast = { t0: performance.now(), got }; saveAll(true); emit('passUp'); } }, { on: can, fill: GOLD, off: !can, px: 10 * u }); }
    tx(g, (STATS.coins | 0).toLocaleString('en-US') + ' coins', px0 + pw * .66, top + 67 * u, 9 * u, DIM, 'center', 800);
    // the season, and how long it has left
    tx(g, `SEASON ${S.n}`, x0, top + 18 * u, 30 * u, BONE, 'left', 900); g.font = `900 ${fitPx(g, 30 * u)}px ${FONT}`; const sw = g.measureText(`SEASON ${S.n}`).width;
    tx(g, S.name.toUpperCase(), x0 + sw + 14 * u, top + 20 * u, 16 * u, GOLD, 'left', 900); g.font = `900 ${fitPx(g, 16 * u)}px ${FONT}`; tx(g, 'ENDS IN ' + timeLeft(S.left), x0 + sw + 28 * u + g.measureText(S.name.toUpperCase()).width, top + 21 * u, 11 * u, DIM, 'left', 900);
    // today's boosts: the streak, the first win, the daily sweep, the reroll
    { const B = STATS.bonus || {}, day = localDay(), streakOn = B.sd === day || B.sd === day - 1, sn = streakOn ? B.sn | 0 : 0, pct = Math.min(25, Math.max(0, (sn + (B.sd === day ? 0 : 1) - 1) * 5)), dl = myChallenges().filter(c => !c.weekly), dn = dl.filter(c => c.done).length;
      const chips = [[`🔥 ${sn ? sn + '-DAY STREAK' : 'START A STREAK'}  ·  +${pct}% XP`, sn ? '#ff9a3d' : DIM], [B.fw === day ? '✓ FIRST WIN DONE' : '★ FIRST WIN TODAY: +500 XP', B.fw === day ? YOU : GOLD], [B.sw === day ? '✓ DAILY SWEEP DONE' : `DAILY SWEEP ${dn}/3: +750 XP`, B.sw === day ? YOU : '#b48aff']];
      let cx = x0; for (const [s2, c] of chips) { g.font = `900 ${fitPx(g, 10 * u)}px ${FONT}`; const w2 = g.measureText(s2).width + 18 * u; if (cx + w2 > px0 - 12 * u) break; rr(g, cx, top + 40 * u, w2, 20 * u, 10 * u, 'rgba(8,10,14,.78)', c, 1.2); tx(g, s2, cx + w2 / 2, top + 50.5 * u, 10 * u, c, 'center', 900); cx += w2 + 6 * u; } }
    // your tier: a big number, and the bar to the next (past 30: the bonus tiers)
    const yb = top + 90 * u, barX = x0 + 112 * u, barW = px0 - 16 * u - barX - 96 * u, pulse = .5 + .5 * Math.sin(t * 4);
    tx(g, full ? (nb ? `30 +${nb}` : '30') : String(tier), x0, yb - 1 * u, 22 * u, GOLD, 'left', 900); tx(g, full ? 'BONUS' : 'TIER', x0 + 62 * u, yb, 10 * u, DIM, 'left', 900);
    g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, barX, yb - 5 * u, barW, 10 * u, 5 * u, 'rgba(255,255,255,.1)'); { const gr = g.createLinearGradient(barX, 0, barX + barW, 0); gr.addColorStop(0, '#ffb020'); gr.addColorStop(1, '#ffe27a'); rr(g, barX, yb - 5 * u, Math.max(10 * u, barW * into / PASS_XP), 10 * u, 5 * u, gr); }
    g.fillStyle = `rgba(255,255,255,${(.25 + .35 * pulse).toFixed(2)})`; g.fillRect(barX + barW * into / PASS_XP - 1.5 * u, yb - 7 * u, 3 * u, 14 * u);
    tx(g, `${into} / ${PASS_XP} XP`, barX + barW + 10 * u, yb, 11 * u, DIM, 'left', 800);
    // the track
    const yt = yb + 16 * u, avail = V.y1 - 10 * u - yt, botH = cl(avail * .34, 124 * u, 190 * u), hd = 22 * u, th = cl((avail - botH - 14 * u - hd - 6 * u) / 2, 48 * u, 116 * u), gut = 62 * u, gap = 6 * u;
    const colW = cl(th * 1.2, 92 * u, 136 * u), n = Math.max(2, Math.min(PASS_TIERS, Math.floor((x1 - x0 - gut + gap) / (colW + gap)))), cw = (x1 - x0 - gut + gap) / n - gap;
    if (PS.off == null) PS.off = Math.floor(Math.min(tier, PASS_TIERS - 1) / n) * n; PS.off = cl(PS.off, 0, Math.max(0, PASS_TIERS - n));
    btn(g, x0, yt, 28 * u, hd, '‹', () => { PS.off = Math.max(0, PS.off - n); }, { px: 15 * u, off: PS.off <= 0 }); btn(g, x0 + 30 * u, yt, 28 * u, hd, '›', () => { PS.off = Math.min(PASS_TIERS - n, PS.off + n); }, { px: 15 * u, off: PS.off >= PASS_TIERS - n });
    tx(g, 'FREE', x0 + gut / 2 - 3 * u, yt + hd + 6 * u + th / 2, 10 * u, BONE, 'center', 900); tx(g, 'PREMIUM', x0 + gut / 2 - 3 * u, yt + hd + 12 * u + th * 1.5, 9 * u, GOLD, 'center', 900);
    for (let i = 0; i < n; i++) { const tt = PS.off + i + 1; if (tt > PASS_TIERS) break; const x = x0 + gut + i * (cw + gap), reached = tt <= tier, next = tt === tier + 1, mile = tt % 5 === 0;
      // the tier's node on a line that fills as you go; milestones (every fifth) are stars, the next tier pulses
      const ly = yt + hd - 4 * u; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x - gap / 2, ly, cw + gap, 3 * u); g.fillStyle = GOLD; g.fillRect(x - gap / 2, ly, (cw + gap) * (reached ? 1 : next ? into / PASS_XP : 0), 3 * u);
      if (next) { g.save(); g.shadowColor = GOLD; g.shadowBlur = 10 * u * pulse; rr(g, x + cw / 2 - 15 * u, yt + 1 * u, 30 * u, hd - 7 * u, 7 * u, 'rgba(255,176,32,.25)', GOLD, 1.5); g.restore(); }
      tx(g, (mile ? '★ ' : '') + tt, x + cw / 2, yt + hd / 2 - 3 * u, 12 * u, reached ? GOLD : next ? BONE : mile ? '#d8c08a' : DIM, 'center', 900);
      const yf = yt + hd + 6 * u, yp = yt + hd + 12 * u + th, fresh = tt > (PS.seen0 | 0) && reached;
      rewardTile(g, R[tt - 1].f, x, yf, cw, th, u, tt <= p.f ? 'got' : next ? 'next' : 'far', { mile, fresh });
      rewardTile(g, R[tt - 1].p, x, yp, cw, th, u, !p.prem ? 'lock' : tt <= p.p ? 'got' : next ? 'next' : 'far', { mile, fresh: fresh && p.prem });
      for (const [rw, yy] of [[R[tt - 1].f, yf], [R[tt - 1].p, yp]]) if (rw.t === 'skin') zone(x, yy, cw, th, () => { UI.returnTo = 'pass'; UI.panel = 'store'; SH.show = rw.id; click(); }); }
    // new since last time
    if (PS.fresh) { const e = (performance.now() - PS.fresh.t0) / 1000; if (e > 6) PS.fresh = null; else { const a = smooth(cl(e / .25, 0, 1)) * smooth(cl((6 - e) / .5, 0, 1)), w = 250 * u, h = 24 * u, x = px0 - 12 * u - w, y = top + 6 * u; g.save(); g.globalAlpha = a; g.shadowColor = GOLD; g.shadowBlur = 20 * u; rr(g, x, y, w, h, 20 * u, 'rgba(24,18,6,.96)', GOLD, 2); g.restore(); g.save(); g.globalAlpha = a; tx(g, `★ ${PS.fresh.n} NEW REWARD${PS.fresh.n === 1 ? '' : 'S'} UNLOCKED`, x + w / 2, y + h / 2, 11 * u, GOLD, 'center', 900); g.restore(); } }
    // under it: today's challenges, this week's, and your card
    const y2 = yt + hd + 12 * u + th * 2 + 14 * u, bh = V.y1 - 10 * u - y2, cg = 14 * u, colw = (x1 - x0 - cg * 2) / 3, list = myChallenges(), rh = cl((bh - 20 * u) / 3 - 5 * u, 26 * u, 46 * u);
    [['DAILY CHALLENGES', (rerollLeft() ? '↻ 1 REROLL · ' : '') + 'NEW IN ' + timeLeft(midnightIn()), list.filter(c => !c.weekly), GOLD], ['WEEKLY CHALLENGES', 'NEW IN ' + timeLeft(mondayIn()), list.filter(c => c.weekly), '#b48aff']].forEach(([head, when, cs, col], k) => {
      const x = x0 + k * (colw + cg); g.font = `800 ${fitPx(g, 9.5 * u)}px ${FONT}`; const ww = g.measureText(when).width; fitTx(g, head, x, y2 + 8 * u, 11 * u, col, 'left', 900, Math.max(colw * .3, colw - ww - 14 * u)); tx(g, when, x + colw, y2 + 8 * u, 9.5 * u, DIM, 'right', 800);
      cs.forEach((c, i) => { const yy = y2 + 20 * u + i * (rh + 5 * u); challengeRow(g, c, x, yy, colw - (!c.weekly && !c.done && rerollLeft() ? 30 * u : 0), rh, u);
        if (!c.weekly && !c.done && rerollLeft()) btn(g, x + colw - 26 * u, yy, 26 * u, rh, '↻', () => { if (rerollDaily(i)) { saveAll(); click(); } }, { px: 14 * u }); });   // (one reroll a day, for a daily you have not finished)
    });
    // your card
    { const x = x0 + 2 * (colw + cg), L = levelOf(STATS.xp | 0), c = myCard(), chh = cl(bh - 20 * u - 30 * u - tapH(26), 40 * u, 66 * u);
      tx(g, 'YOUR CARD', x, y2 + 8 * u, 11 * u, DIM, 'left', 900); tx(g, `${L.into} / ${L.need} XP TO LEVEL ${L.l + 1}`, x + colw, y2 + 8 * u, 9.5 * u, DIM, 'right', 800);
      playerCard(g, x, y2 + 20 * u, colw, chh, u, { name: MP.name || 'You', op: CFG.op, lv: c.lv, title: c.title, banner: c.banner });
      const ly = y2 + 20 * u + chh + 8 * u; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, ly, colw, 5 * u); g.fillStyle = lvCol(L.l); g.fillRect(x, ly, colw * L.into / L.need, 5 * u);
      const ts = ['', ...(STATS.titles || [])], bs = ['plain', ...(STATS.banners || []).filter(k => BANNERS[k] && k !== 'plain')], by2 = ly + 12 * u, bw2 = (colw - 8 * u) / 2, bh2 = Math.max(tapH(26), 0);
      if (by2 + bh2 <= V.y1 - 4 * u) {
        btn(g, x, by2, colw, bh2, 'CHANGE TITLE & BANNER  ›', () => { UI.panel = 'locker'; SH.lview = 'card'; }, { px: 11 * u }); } }
    // premium, just unlocked: what it handed over
    if (PS.toast) { const t = (performance.now() - PS.toast.t0) / 1000, got = PS.toast.got; if (t > 5) PS.toast = null; else { const a = smooth(cl(t / .25, 0, 1)) * smooth(cl((5 - t) / .4, 0, 1)), w = Math.min(560 * u, x1 - x0), h = 64 * u, x = 640 - w / 2, y = V.y0 + 90 * u; g.save(); g.globalAlpha = a;
      rr(g, x, y, w, h, 10, 'rgba(20,16,6,.97)', GOLD, 2); tx(g, 'PREMIUM UNLOCKED', 640, y + 22 * u, 18 * u, GOLD, 'center', 900); fitTx(g, got.length ? `${got.length} reward${got.length === 1 ? '' : 's'} from the tiers you have passed: ` + got.slice(0, 4).map(q => rewardName(q.rw)).join(', ') + (got.length > 4 ? ' …' : '') : 'Its rewards arrive as you climb the tiers.', 640, y + 46 * u, 11 * u, BONE, 'center', 700, w - 24 * u); g.restore(); } }
  }
