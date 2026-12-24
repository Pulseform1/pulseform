  /* ---------- the screens: menu, asking, waiting, the reveal, the results, how it works ---------- */
  let mode = 'menu', run = null, cur = null, btns = [], hoverB = null, mx = -1, my = -1, shipFrom = 0, shipTo = 0, launchT = 9, msg = '', modeT = 0;
  const CX = 640;
  // how rare an answer is, as a tier with a colour
  const TIERS = [[2000, 'MYTHIC', '#ff7ad9'], [500, 'LEGENDARY', '#ffd76a'], [100, 'EPIC', '#b58cff'], [20, 'RARE', '#5ff0ff'], [5, 'UNCOMMON', '#6fe08a'], [0, 'COMMON', '#9fb3c8']];
  const tier = N => TIERS.find(t => N >= t[0]);
  const rgba = (c, a) => 'rgba(' + hex(c).join(',') + ',' + a + ')';
  /* ---------- the parts every screen is made of ---------- */
  function panel(g, x, y, w, h, acc, r) { acc = acc || '#5ff0ff'; r = r || 24;
    g.save(); g.shadowColor = rgba(acc, .28); g.shadowBlur = 46; const fg = g.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, 'rgba(22,28,64,.84)'); fg.addColorStop(1, 'rgba(7,9,26,.92)'); g.fillStyle = fg; rr(g, x, y, w, h, r); g.fill(); g.restore();
    const sg = g.createLinearGradient(x, y, x + w, y + h); sg.addColorStop(0, rgba(acc, .85)); sg.addColorStop(.45, 'rgba(255,255,255,.10)'); sg.addColorStop(1, rgba(acc, .35)); g.strokeStyle = sg; g.lineWidth = 1.6; rr(g, x + .8, y + .8, w - 1.6, h - 1.6, r); g.stroke();
    const sh = g.createLinearGradient(x, 0, x + w, 0); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.35)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(x + r, y + 1.5, w - r * 2, 1); }
  function chip(g, s, x, y, col, o = {}) { g.font = HF(o.size || 11); const w = g.measureText(s).width + 26, h = o.h || 24; g.fillStyle = rgba(col, o.solid ? .95 : .14); rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill(); g.strokeStyle = rgba(col, .7); g.lineWidth = 1.2; rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.stroke(); txt(g, s, x, y + 1, HF(o.size || 11), o.solid ? '#07091a' : col); return w; }
  function gtxt(g, s, x, y, font, c1, c2, glow) { g.save(); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(s).width; const gr = g.createLinearGradient(x - w / 2, y - 20, x + w / 2, y + 20); gr.addColorStop(0, c1); gr.addColorStop(1, c2); if (glow) { g.shadowColor = glow; g.shadowBlur = 26; } g.fillStyle = gr; g.fillText(s, x, y); g.restore(); }
  function btn(g, label, x, y, w, h, fn, o = {}) { const hot = mx >= x && mx <= x + w && my >= y && my <= y + h, c1 = o.col || '#5ff0ff', c2 = o.col2 || '#9b7bff', lift = hot ? -2 : 0; if (hot) hoverB = o.id || label;
    g.save(); g.shadowColor = rgba(c1, hot ? .7 : o.primary ? .35 : 0); g.shadowBlur = hot ? 30 : 18;
    if (o.primary) { const bg = g.createLinearGradient(x, y, x + w, y + h); bg.addColorStop(0, c1); bg.addColorStop(1, c2); g.fillStyle = bg; } else { const bg = g.createLinearGradient(0, y, 0, y + h); bg.addColorStop(0, hot ? rgba(c1, .26) : 'rgba(24,30,66,.82)'); bg.addColorStop(1, hot ? rgba(c1, .14) : 'rgba(10,12,32,.9)'); g.fillStyle = bg; }
    rr(g, x, y + lift, w, h, o.r || h / 2); g.fill(); g.restore();
    if (!o.primary) { g.strokeStyle = rgba(c1, hot ? .95 : .55); g.lineWidth = 1.6; rr(g, x + .8, y + .8 + lift, w - 1.6, h - 1.6, o.r || h / 2); g.stroke(); } else { g.fillStyle = 'rgba(255,255,255,.28)'; rr(g, x + 12, y + 3 + lift, w - 24, h * .32, h * .16); g.fill(); }
    const tc = o.primary ? '#07091a' : '#ffffff'; txt(g, label, x + w / 2, y + h / 2 - (o.sub ? 10 : 0) + lift, HF(o.size || 17), tc);
    if (o.sub) txt(g, o.sub, x + w / 2, y + h / 2 + 15 + lift, BF(14, 800), o.primary ? 'rgba(7,9,26,.72)' : '#9fb3c8'); btns.push({ x, y, w, h, fn }); }
  function wrap(g, s, w) { const out = []; let line = ''; for (const wd of String(s).split(' ')) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; }
  function txt(g, s, x, y, font, col, al) { g.font = font; g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  const totalA = r => r ? Math.min(TOP, r.ans.reduce((a, q) => a + Math.log10(q.N || 1) * LIFT, 0)) : 0;
  const pop = () => cl(ease(modeT / .35), 0, 1);
  function setMode(m) { mode = m; modeT = 0; }
  // starting a launch: today's (picking up where you left off), or a free flight
  function startDaily() { const d = today(), day = SV.days[d]; run = { kind: 'daily', d, pids: dayPrompts(d), ans: day ? day.ans.slice() : [] }; if (run.ans.length >= PER_DAY) { shipA = shipTo = cam = totalA(run); setMode('results'); return; } shipA = shipTo = cam = totalA(run); nextQ(); }
  function startFree() { run = { kind: 'free', d: '', pids: freePrompts(), ans: [] }; shipA = shipTo = cam = 0; msg = ''; nextQ(); }
  function nextQ() { const i = run.ans.length; if (i >= PER_DAY) return finish(); cur = { pid: run.pids[i], t: ASK_T, live: null, res: null, miss: '', missT: 9, tries: 0 }; setMode('ask'); showInput(true); }
  // an answer that isn't on the list doesn't end the prompt: it says so and you type another one while the clock runs (out: the
  // time is up, so this is the last word). The first miss close to the end tops the clock up a little
  async function submit(text, out) { if (mode !== 'ask') return; const pid = cur.pid, idx = match(pid, text), said = String(text || '').trim().slice(0, 40);
    if (idx < 0 && !out) { if (!key(said)) { retryInput(); return; } cur.miss = said; cur.missT = 0; cur.tries++; if (cur.tries === 1 && cur.t < 8) cur.t = 8; K.sfx(200, .16, 'triangle', .08, -50); retryInput(1); return; }
    showInput(false); setMode('wait'); cur.wait = 0; cur.typed = idx < 0 ? '' : said;
    let live = null; if (run.kind === 'daily') live = await sendAnswer(run.d, pid, idx >= 0 ? akey(pid, idx) : '');
    if (mode !== 'wait' || !cur || cur.pid !== pid) return;
    const N = idx >= 0 ? odds(pid, idx, live) : 1; cur.live = live; cur.res = { idx, N }; run.ans.push({ p: pid, t: cur.typed, i: idx, N });
    if (run.kind === 'daily') { SV.days[run.d] = { ans: run.ans.slice(), done: run.ans.length >= PER_DAY }; persist(); }
    shipFrom = shipA; shipTo = totalA(run); launchT = 0; setMode('reveal');
    if (idx < 0) K.sfx(180, .25, 'sawtooth', .06, -60); else { K.sfx(330, .5, 'triangle', .08, 500); K.noise(.6, .08, 300); if (N >= 100) K.chime(523, [0, 4, 7, 12, 16]); } }
  function finish() { const A = totalA(run); setMode('results'); showInput(false);
    if (run.kind === 'daily') { const d = run.d; SV.days[d] = { ans: run.ans.slice(), done: true }; if (SV.last !== d) { const y = new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10); SV.streak = SV.last === y ? (SV.streak || 0) + 1 : 1; SV.last = d; } }
    else SV.free = Math.max(SV.free || 0, A);
    const was = SV.best || 0; SV.best = Math.max(was, A); persist(); K.score = Math.round(A * 100); if (A > was && A > 0) K.chime(392, [0, 7, 12, 19]);
    if (A >= TOP) { for (let i = 0; i < 180; i++) FX.push({ x: SHX, y: yAt(shipA), vx: (R() - .5) * 900, vy: (R() - .5) * 900, t: 0, life: 1.5 + R(), c: ['#ffd76a', '#ff7ad9', '#5ff0ff', '#fff'][i % 4], s: 4 + R() * 4, g: 120, big: 1 }); K.flash('#ffd76a', .5); } }
  function shareText() { const sq = q => q.i < 0 ? '⬛' : q.N >= 500 ? '🌟' : q.N >= 100 ? '🟪' : q.N >= 20 ? '🟦' : '🟩'; return 'Orbitrary ' + run.d + '\n🚀 ' + oddsTxt(Math.pow(10, totalA(run))) + '\n' + run.ans.map(sq).join('') + '\nbox.pulseform.org'; }
  function copyShare() { const t = shareText(); try { navigator.clipboard.writeText(t).then(() => { msg = 'Copied! Paste it to your friends'; }, () => { msg = 'Could not copy on this device'; }); } catch (e) { msg = 'Could not copy on this device'; } }
  /* ---------- the menu ---------- */
  function drawMenu(g) { const p = pop();
    // the logo with a little moon going round it
    g.save(); g.globalAlpha = p; g.strokeStyle = 'rgba(155,123,255,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(CX, 118, 330, 46, -.06, 0, TAU); g.stroke(); const oa = T * .9; const ox = CX + Math.cos(oa) * 330, oy = 118 + Math.sin(oa) * 46 - Math.cos(oa) * 330 * Math.sin(-.06); glowDot(g, ox, oy, 26, 'rgba(255,215,106,.9)', 1); g.fillStyle = '#ffd76a'; g.beginPath(); g.arc(ox, oy, 6, 0, TAU); g.fill();
    gtxt(g, 'ORBITRARY', CX, 116, HF(88), '#ffffff', '#8fe9ff', 'rgba(95,240,255,.55)'); g.restore();
    { g.font = BF(22, 800); const a = 'Rare answers fly higher.  ', b = 'Reach 1 in a pulse-billion.', wa = g.measureText(a).width; g.font = BF(22, 900); const wb = g.measureText(b).width, x0 = CX - (wa + wb) / 2; g.save(); g.shadowColor = 'rgba(0,0,20,.8)'; g.shadowBlur = 10; txt(g, a, x0, 186, BF(22, 800), '#eef4ff', 'left'); txt(g, b, x0 + wa, 186, BF(22, 900), '#ffd76a', 'left'); g.restore(); }
    const d = today(), day = SV.days[d], done = day && day.done, part = day && !day.done ? day.ans.length : 0;
    btn(g, done ? "TODAY'S RESULTS" : part ? 'KEEP LAUNCHING' : "TODAY'S LAUNCH", CX - 260, 232, 520, 96, startDaily, { primary: 1, size: 26, sub: done ? 'You got ' + oddsTxt(Math.pow(10, totalA({ ans: day.ans }))) : part ? 'Prompt ' + (part + 1) + ' of ' + PER_DAY + ' is waiting' : '7 prompts · the same for everyone today', r: 28 });
    btn(g, 'FREE FLIGHT', CX - 260, 344, 255, 62, startFree, { size: 16, sub: 'Random prompts', col: '#b58cff' });
    btn(g, 'HOW IT WORKS', CX + 5, 344, 255, 62, () => setMode('how'), { size: 16, sub: 'The rules', col: '#ffb43a' });
    const best = SV.best || 0, tday = done ? totalA({ ans: day.ans }) : 0, stats = [['BEST LAUNCH', best ? oddsTxt(Math.pow(10, best)) : 'none yet', '#ffd76a'], ['DAY STREAK', String(SV.streak || 0) + (SV.streak === 1 ? ' day' : ' days'), '#ff7ad9'], ['TODAY', done ? zoneOf(tday)[1].split(':')[0] : part ? part + ' of 7 done' : 'not launched', '#5ff0ff']];
    stats.forEach(([k, v, c], i) => { const x = CX - 260 + i * 177, w = 166; panel(g, x, 426, w, 84, c, 18); txt(g, k, x + w / 2, 452, HF(10), rgba(c, .9)); g.font = BF(19); let s = v; while (g.measureText(s).width > w - 16 && s.length > 4) s = s.slice(0, -2); if (s !== v) s = s.trimEnd() + '…'; txt(g, s, x + w / 2, 482, BF(19), '#ffffff'); }); }
  function drawHow(g) { panel(g, CX - 340, 70, 680, 540, '#ffb43a'); txt(g, 'HOW IT WORKS', CX, 116, HF(28), '#fff');
    const steps = GAME.how.concat(['Spelling slips are fine. If an answer is not on our list, try another until time runs out.']); let y = 168;
    steps.forEach((s, i) => { g.font = BF(18, 700); const L = wrap(g, s, 520); glowDot(g, CX - 276, y + 2, 22, 'rgba(255,180,58,.35)', 1); g.fillStyle = '#ffb43a'; g.beginPath(); g.arc(CX - 276, y + 2, 14, 0, TAU); g.fill(); txt(g, String(i + 1), CX - 276, y + 3, HF(13), '#07091a'); L.forEach((l, k) => txt(g, l, CX - 248, y + k * 25, BF(18, 700), '#dce7f5', 'left')); y += L.length * 25 + 20; });
    const tr = TIERS.slice().reverse(); tr.forEach((t, i) => chip(g, t[1], CX - 250 + i * 100, 512, t[2], { size: 10 })); txt(g, 'Rarity: common up to mythic', CX, 486, BF(14, 800), '#9fb3c8');
    btn(g, 'BACK', CX - 90, 540, 180, 50, () => setMode('menu'), { size: 15 }); }
  /* ---------- playing ---------- */
  function header(g) { const A = totalA(run), n = run.ans.length; chip(g, run.kind === 'daily' ? "TODAY'S LAUNCH" : 'FREE FLIGHT', 160, 34, run.kind === 'daily' ? '#5ff0ff' : '#b58cff');
    txt(g, 'LAUNCH SO FAR', 84, 66, HF(10), '#9fb3c8', 'left'); txt(g, oddsTxt(Math.pow(10, A)), 84, 88, BF(20, 900), '#ffd76a', 'left');
    for (let i = 0; i < PER_DAY; i++) { const x = CX - 6 * 22 + i * 44, y = 40, q = run.ans[i], now = i === n && (mode === 'ask' || mode === 'wait');
      if (q) { const c = q.i < 0 ? '#5a6278' : tier(q.N)[2]; glowDot(g, x, y, 20, rgba(c, .5), q.i < 0 ? 0 : 1); g.fillStyle = c; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); }
      else { g.strokeStyle = now ? '#ffffff' : 'rgba(255,255,255,.3)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, now ? 9 + Math.sin(T * 6) * 1.5 : 7, 0, TAU); g.stroke(); } } }
  function drawAsk(g) { header(g); const P = PIDX[cur.pid].P, p = pop(), y0 = 92 + (1 - p) * 30; g.save(); g.globalAlpha = p; panel(g, CX - 340, y0, 680, 196, '#5ff0ff');
    chip(g, 'PROMPT ' + (run.ans.length + 1) + ' OF ' + PER_DAY, CX, y0 + 30, '#5ff0ff'); g.font = HF(36); const L = wrap(g, P.q, 580); L.forEach((l, i) => gtxt(g, l, CX, y0 + 100 + (i - (L.length - 1) / 2) * 44, HF(L.length > 2 ? 30 : 36), '#ffffff', '#d6f6ff', 'rgba(95,240,255,.35)'));
    const k = cl(cur.t / ASK_T, 0, 1), bx = CX - 300, by = y0 + 172, low = cur.t < 6; g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, bx, by, 600, 8, 4); g.fill(); const tg = g.createLinearGradient(bx, 0, bx + 600, 0); tg.addColorStop(0, low ? '#ff7a5a' : '#5ff0ff'); tg.addColorStop(1, low ? '#ffb43a' : '#9b7bff'); g.fillStyle = tg; rr(g, bx, by, Math.max(8, 600 * k), 8, 4); g.fill();
    txt(g, Math.ceil(cur.t) + 's', bx + 600, by - 14, HF(12), low && Math.sin(T * 10) > 0 ? '#ff7a5a' : '#9fb3c8', 'right'); g.restore();
    // small screens: the keyboard covers what is under the box, so the note goes inside the card
    if (cur.miss && small()) { g.font = BF(22, 900); let m = cur.miss; const end = '" isn\'t on our list. Try again!'; while (g.measureText('"' + m + end).width > 530 && m.length > 3) m = m.slice(0, -1); txt(g, '"' + (m === cur.miss ? m : m.trimEnd() + '…') + end, CX - 300, 92 + 152, BF(22, 900), '#ffb79c', 'left'); }
    else if (cur.miss) { const wob = cur.missT < .4 ? Math.sin(cur.missT * 50) * 8 * (1 - cur.missT / .4) : 0; g.font = BF(19, 900); let m = cur.miss; while (g.measureText('"' + m + '" isn\'t on our list').width > 460 && m.length > 4) m = m.slice(0, -1); const s = '"' + (m === cur.miss ? m : m.trimEnd() + '…') + '" isn\'t on our list', w = Math.max(g.measureText(s).width, 260) + 56; g.save(); g.translate(wob, 0); g.fillStyle = 'rgba(40,14,22,.9)'; rr(g, CX - w / 2, 384, w, 68, 20); g.fill(); g.strokeStyle = 'rgba(255,154,122,.8)'; g.lineWidth = 1.6; g.stroke(); txt(g, s, CX, 406, BF(19, 900), '#ffb79c'); txt(g, 'Try again! Type a different answer', CX, 432, BF(16, 800), '#ffffff'); g.restore(); }
    else txt(g, 'Type an answer · press Enter to launch', CX, 398, BF(16, 800), 'rgba(220,231,245,.7)'); }
  function drawWait(g) { header(g); panel(g, CX - 220, 150, 440, 120, '#9b7bff'); g.strokeStyle = '#5ff0ff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(CX, 192, 16, T * 6, T * 6 + 4.2); g.stroke(); g.lineCap = 'butt'; txt(g, 'Counting everyone\'s answers', CX, 238, BF(20, 800), '#dce7f5'); }
  function drawReveal(g) { header(g); const P = PIDX[cur.pid].P, r = cur.res, ok = r.idx >= 0, tr = ok ? tier(r.N) : [0, 'NO BOOST', '#ff7a5a'], p = pop(), y0 = 80 + (1 - p) * 26;
    g.save(); g.globalAlpha = p; panel(g, CX - 360, y0, 720, 352, tr[2]); txt(g, P.q, CX, y0 + 30, BF(17, 800), '#9fb3c8');
    if (ok) { gtxt(g, P.a[r.idx][0].toUpperCase(), CX, y0 + 76, HF(P.a[r.idx][0].length > 16 ? 30 : 40), '#ffffff', '#cfefff', rgba(tr[2], .45)); chip(g, tr[1], CX, y0 + 116, tr[2], { size: 12, h: 26, solid: r.N >= 100 });
      const t = Math.min(1, launchT / 1.2); gtxt(g, oddsTxt(Math.max(1, Math.pow(r.N, ease(t)))), CX, y0 + 158, HF(32), tr[2], '#ffffff', rgba(tr[2], .6));
      txt(g, r.N >= 2000 ? 'Almost nobody said that!' : r.N >= 500 ? 'Hardly anyone said that!' : r.N >= 100 ? 'A rare one!' : r.N >= 20 ? 'Not many said that' : r.N >= 5 ? 'Quite a few said that' : 'Lots of people said that', CX, y0 + 192, BF(17, 800), '#dce7f5'); }
    else { gtxt(g, cur.typed ? '"' + cur.typed + '"' : 'OUT OF TIME', CX, y0 + 84, HF(32), '#ff9a7a', '#ffd0b0'); txt(g, cur.typed ? 'Not on our list, so no boost' : 'No answer, no boost', CX, y0 + 132, BF(19, 800), '#dce7f5'); }
    const sep = g.createLinearGradient(CX - 320, 0, CX + 320, 0); sep.addColorStop(0, 'rgba(255,255,255,0)'); sep.addColorStop(.5, 'rgba(255,255,255,.18)'); sep.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sep; g.fillRect(CX - 320, y0 + 218, 640, 1);
    const top = popular(cur.pid, cur.live, 3), mx2 = top.length ? top[0][1] : 1; txt(g, 'MOST SAID', CX - 320, y0 + 244, HF(11), '#9fb3c8', 'left');
    top.forEach(([i, pr], k) => { const y = y0 + 272 + k * 26, w = 170 * pr / mx2; g.fillStyle = 'rgba(255,255,255,.07)'; rr(g, CX - 200, y - 7, 170, 14, 7); g.fill(); const bg = g.createLinearGradient(CX - 200, 0, CX - 30, 0); bg.addColorStop(0, '#5ff0ff'); bg.addColorStop(1, '#9b7bff'); g.fillStyle = bg; rr(g, CX - 200, y - 7, Math.max(10, w), 14, 7); g.fill();
      let nm = P.a[i][0]; g.font = BF(15, 800); while (g.measureText(nm).width > 112 && nm.length > 4) nm = nm.slice(0, -1); txt(g, nm === P.a[i][0] ? nm : nm + '…', CX - 320, y, BF(15, 800), '#fff', 'left'); txt(g, Math.round(pr * 100) + '%', CX - 22, y, BF(15, 900), '#cfe6ff', 'left'); });
    txt(g, 'RARE PICKS YOU COULD TRY', CX + 180, y0 + 244, HF(11), '#9fb3c8'); rareOnes(cur.pid, 3, r.idx).forEach((i, k) => chip(g, P.a[i][0].toUpperCase(), CX + 180, y0 + 274 + k * 28, '#ffd76a', { size: 10, h: 22 })); g.restore();
    btn(g, run.ans.length >= PER_DAY ? 'SEE MY LAUNCH' : 'NEXT PROMPT', CX - 160, 452, 320, 62, () => nextQ(), { primary: 1, size: 18 }); txt(g, 'or press Enter', CX, 532, BF(14, 800), 'rgba(220,231,245,.55)'); }
  function drawResults(g) { const A = totalA(run), z = zoneOf(A), top = A >= TOP, acc = top ? '#ffd76a' : z[2], p = pop(); g.save(); g.globalAlpha = p; panel(g, CX - 350, 26, 700, 630, acc);
    chip(g, run.kind === 'daily' ? 'YOUR LAUNCH · ' + run.d : 'FREE FLIGHT', CX, 56, acc); gtxt(g, oddsTxt(Math.pow(10, A)), CX, 104, HF(top ? 34 : 38), '#ffd76a', '#fff3c8', 'rgba(255,215,106,.5)');
    { const s = top ? 'The rarest launch there is!' : 'You reached ' + z[1]; g.font = BF(20, 900); const w = g.measureText(s).width; glowDot(g, CX - w / 2 - 18, 146, 14, rgba(z[2], .9), 1); g.fillStyle = z[2]; g.beginPath(); g.arc(CX - w / 2 - 18, 146, 4, 0, TAU); g.fill(); txt(g, s, CX, 146, BF(20, 900), z[2]); }
    run.ans.forEach((q, k) => { const y = 192 + k * 48, P = PIDX[q.p].P, ok = q.i >= 0, tr = ok ? tier(q.N) : [0, 'MISS', '#ff7a5a'];
      g.fillStyle = k % 2 ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.065)'; rr(g, CX - 320, y - 21, 640, 42, 12); g.fill(); g.fillStyle = tr[2]; rr(g, CX - 320, y - 21, 5, 42, 2.5); g.fill();
      g.font = BF(14, 800); let qs = P.q; while (g.measureText(qs).width > 200 && qs.length > 6) qs = qs.slice(0, -1); txt(g, qs === P.q ? qs : qs.trimEnd() + '…', CX - 302, y, BF(14, 800), '#9fb3c8', 'left');
      g.font = BF(17, 900); let an = ok ? P.a[q.i][0] : (q.t ? 'not on the list' : 'out of time'); while (g.measureText(an).width > 160 && an.length > 4) an = an.slice(0, -1); txt(g, an, CX - 80, y, BF(17, 900), ok ? '#fff' : '#ff9a7a', 'left');
      chip(g, tr[1], CX + 160, y, tr[2], { size: 9, h: 20 }); txt(g, ok ? '1 in ' + oddsShort(q.N) : '-', CX + 306, y, HF(13), tr[2], 'right'); });
    g.restore(); const by = 192 + PER_DAY * 48 - 4;
    if (run.kind === 'daily') btn(g, 'SHARE', CX - 320, by, 200, 56, copyShare, { primary: 1, size: 16, col: '#ffd76a', col2: '#ff7ad9' }); btn(g, 'FREE FLIGHT', CX - 100, by, 200, 56, startFree, { size: 15, col: '#b58cff' }); btn(g, 'MENU', CX + 120, by, 200, 56, () => { setMode('menu'); msg = ''; shipTo = 0; launchT = 0; shipFrom = shipA; }, { size: 15 });
    if (msg) txt(g, msg, CX, by + 76, BF(15, 800), '#ffd76a'); }
