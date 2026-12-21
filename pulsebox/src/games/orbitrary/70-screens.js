  /* ---------- the screens: menu, asking, waiting, the reveal, the results, how it works ---------- */
  let mode = 'menu', run = null, cur = null, btns = [], hoverB = null, mx = -1, my = -1, shipFrom = 0, shipTo = 0, launchT = 9, msg = '';
  const CX = 640;
  function btn(g, label, x, y, w, h, fn, o = {}) { const hot = mx >= x && mx <= x + w && my >= y && my <= y + h; if (hot) hoverB = o.id || label;
    g.save(); if (hot) { g.shadowColor = o.col || '#5ff0ff'; g.shadowBlur = 20; } g.fillStyle = hot ? (o.col || '#5ff0ff') : o.fill || 'rgba(12,20,40,.88)'; rr(g, x, y, w, h, h / 2.6); g.fill(); g.restore();
    g.strokeStyle = o.col || 'rgba(95,240,255,.6)'; g.lineWidth = 2; rr(g, x, y, w, h, h / 2.6); g.stroke();
    g.fillStyle = hot ? '#05060f' : '#fff'; g.font = HF(o.size || 18); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, x + w / 2, y + h / 2 - (o.sub ? 9 : 0));
    if (o.sub) { g.font = BF(14, 700); g.fillStyle = hot ? '#05060f' : '#9fb3c8'; g.fillText(o.sub, x + w / 2, y + h / 2 + 15); } btns.push({ x, y, w, h, fn }); }
  function card(g, x, y, w, h, col) { g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 30; g.fillStyle = 'rgba(8,12,28,.86)'; rr(g, x, y, w, h, 22); g.fill(); g.restore(); g.strokeStyle = col || 'rgba(95,240,255,.35)'; g.lineWidth = 2; rr(g, x, y, w, h, 22); g.stroke(); }
  function wrap(g, s, w) { const out = []; let line = ''; for (const wd of String(s).split(' ')) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; } if (line) out.push(line); return out; }
  function txt(g, s, x, y, font, col, al) { g.font = font; g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  const totalA = r => r ? Math.min(TOP, r.ans.reduce((a, q) => a + Math.log10(q.N || 1) * LIFT, 0)) : 0;
  // starting a launch: today's (picking up where you left off), or a free flight
  function startDaily() { const d = today(), day = SV.days[d]; run = { kind: 'daily', d, pids: dayPrompts(d), ans: day ? day.ans.slice() : [] }; if (run.ans.length >= PER_DAY) { shipA = shipTo = cam = totalA(run); mode = 'results'; return; } shipA = shipTo = cam = totalA(run); nextQ(); }
  function startFree() { run = { kind: 'free', d: '', pids: freePrompts(), ans: [] }; shipA = shipTo = cam = 0; nextQ(); }
  function nextQ() { const i = run.ans.length; if (i >= PER_DAY) return finish(); cur = { pid: run.pids[i], t: ASK_T, live: null, res: null }; mode = 'ask'; showInput(true); }
  async function submit(text) { if (mode !== 'ask') return; showInput(false); const pid = cur.pid, idx = match(pid, text); mode = 'wait'; cur.wait = 0; cur.typed = String(text || '').trim().slice(0, 40);
    let live = null; if (run.kind === 'daily') live = await sendAnswer(run.d, pid, idx >= 0 ? akey(pid, idx) : '');
    if (mode !== 'wait' || !cur || cur.pid !== pid) return;
    const N = idx >= 0 ? odds(pid, idx, live) : 1; cur.live = live; cur.res = { idx, N }; run.ans.push({ p: pid, t: cur.typed, i: idx, N });
    if (run.kind === 'daily') { SV.days[run.d] = { ans: run.ans.slice(), done: run.ans.length >= PER_DAY }; persist(); }
    shipFrom = shipA; shipTo = totalA(run); launchT = 0; mode = 'reveal';
    if (idx < 0) K.sfx(180, .25, 'sawtooth', .06, -60); else { K.sfx(330, .5, 'triangle', .08, 500); K.noise(.6, .08, 300); if (N >= 100) K.chime(523, [0, 4, 7, 12, 16]); } }
  function finish() { const A = totalA(run), N = Math.pow(10, A); mode = 'results'; showInput(false);
    if (run.kind === 'daily') { const d = run.d; SV.days[d] = { ans: run.ans.slice(), done: true }; if (SV.last !== d) { const y = new Date(Date.parse(d) - 864e5).toISOString().slice(0, 10); SV.streak = SV.last === y ? (SV.streak || 0) + 1 : 1; SV.last = d; } }
    else SV.free = Math.max(SV.free || 0, A);
    const was = SV.best || 0; SV.best = Math.max(was, A); persist(); K.score = Math.round(A * 100); if (A > was && A > 0) K.chime(392, [0, 7, 12, 19]);
    if (A >= 9) { for (let i = 0; i < 160; i++) FX.push({ x: SHX, y: yAt(shipA), vx: (R() - .5) * 900, vy: (R() - .5) * 900, t: 0, life: 1.5 + R(), c: ['#ffd76a', '#ff9ad5', '#5ff0ff', '#fff'][i % 4], s: 4 + R() * 4, g: 120, big: 1 }); K.flash('#ffd76a', .5); } }
  function shareText() { const sq = q => q.i < 0 ? '⬛' : q.N >= 1000 ? '🌟' : q.N >= 100 ? '🟨' : q.N >= 10 ? '🟪' : '🟦'; return 'Orbitrary ' + run.d + '\n🚀 ' + oddsTxt(Math.pow(10, totalA(run))) + '\n' + run.ans.map(sq).join('') + '\nbox.pulseform.org'; }
  function copyShare() { const t = shareText(); try { navigator.clipboard.writeText(t).then(() => { msg = 'Copied! Paste it to your friends'; }, () => { msg = t; }); } catch (e) { msg = t; } }
  /* ---------- drawing each screen ---------- */
  function drawMenu(g) {
    txt(g, 'ORBITRARY', CX, 120, HF(76), '#ffffff'); txt(g, 'Rare answers fly higher. Reach 1 in a pulse-billion.', CX, 178, BF(22, 800), '#5ff0ff');
    const d = today(), day = SV.days[d], done = day && day.done, part = day && !day.done ? day.ans.length : 0;
    btn(g, done ? "TODAY'S RESULTS" : part ? 'KEEP LAUNCHING' : "TODAY'S LAUNCH", CX - 210, 250, 420, 86, startDaily, { size: 24, sub: done ? oddsTxt(Math.pow(10, totalA({ ans: day.ans }))) : part ? 'Prompt ' + (part + 1) + ' of ' + PER_DAY : '7 prompts · the same for everyone today', col: '#5ff0ff' });
    btn(g, 'FREE FLIGHT', CX - 210, 352, 420, 70, startFree, { size: 20, sub: 'Random prompts, any time', col: '#c58cff' });
    btn(g, 'HOW IT WORKS', CX - 130, 438, 260, 50, () => { mode = 'how'; }, { size: 14, col: '#ffb43a' });
    const best = SV.best || 0; card(g, CX - 260, 512, 520, 84); txt(g, 'BEST LAUNCH', CX - 130, 540, HF(12), '#9fb3c8'); txt(g, best ? oddsTxt(Math.pow(10, best)) : 'none yet', CX - 130, 570, BF(20), '#ffd76a');
    txt(g, 'DAY STREAK', CX + 130, 540, HF(12), '#9fb3c8'); txt(g, String(SV.streak || 0) + (SV.streak === 1 ? ' day' : ' days'), CX + 130, 570, BF(20), '#ff9ad5'); }
  function drawHow(g) { card(g, CX - 330, 90, 660, 470); txt(g, 'HOW IT WORKS', CX, 130, HF(26), '#fff'); g.font = BF(19, 700); let y = 180;
    for (const line of GAME.how.concat(['Spelling slips are fine. Wrong answers and running out of time give no boost (1 in 1).'])) { for (const l of wrap(g, '• ' + line, 580)) { txt(g, l, CX - 290, y, BF(19, 700), '#dce7f5', 'left'); y += 28; } y += 10; }
    btn(g, 'BACK', CX - 90, 490, 180, 50, () => { mode = 'menu'; }, { size: 16 }); }
  function header(g) { const A = totalA(run); txt(g, (run.kind === 'daily' ? "TODAY'S LAUNCH" : 'FREE FLIGHT') + '  ·  ' + Math.min(run.ans.length + (mode === 'ask' || mode === 'wait' ? 1 : 0), PER_DAY) + ' / ' + PER_DAY, 84, 34, HF(14), '#9fb3c8', 'left'); txt(g, 'Launch so far: ' + oddsTxt(Math.pow(10, A)), 84, 62, BF(20), '#ffd76a', 'left'); }
  function drawAsk(g) { header(g); const P = PIDX[cur.pid].P; card(g, CX - 320, 96, 640, 176);
    txt(g, 'PROMPT ' + (run.ans.length + 1), CX, 126, HF(13), '#5ff0ff'); g.font = HF(34); const L = wrap(g, P.q, 480); L.forEach((l, i) => txt(g, l, CX, 178 + (i - (L.length - 1) / 2) * 42, HF(34), '#fff'));
    // the time left, as a ring
    const k = cl(cur.t / ASK_T, 0, 1), x = CX + 270, y = 126; g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(x, y, 20, 0, TAU); g.stroke(); g.strokeStyle = k < .25 ? '#ff7a5a' : '#5ff0ff'; g.beginPath(); g.arc(x, y, 20, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); txt(g, String(Math.ceil(cur.t)), x, y + 1, HF(13), '#fff');
    txt(g, 'Type an answer, then press Enter to launch', CX, 372, BF(16, 700), 'rgba(220,231,245,.75)'); }
  function drawWait(g) { header(g); card(g, CX - 220, 150, 440, 110); txt(g, 'Counting everyone\'s answers' + '...'.slice(0, 1 + Math.floor(T * 3) % 3), CX, 205, BF(22), '#dce7f5'); }
  function drawReveal(g) { header(g); const P = PIDX[cur.pid].P, r = cur.res, ok = r.idx >= 0; card(g, CX - 340, 86, 680, 330, ok ? (r.N >= 100 ? '#ffd76a' : 'rgba(95,240,255,.5)') : 'rgba(255,122,90,.6)');
    txt(g, P.q, CX, 116, BF(18, 800), '#9fb3c8');
    if (ok) { txt(g, P.a[r.idx][0].toUpperCase(), CX, 162, HF(38), '#fff'); const t = Math.min(1, launchT / 1.2); txt(g, oddsTxt(Math.max(1, Math.pow(r.N, ease(t)))), CX, 214, HF(30), r.N >= 100 ? '#ffd76a' : '#5ff0ff');
      txt(g, r.N >= 1000 ? 'Almost nobody said that!' : r.N >= 100 ? 'A rare one!' : r.N >= 20 ? 'Not many said that' : r.N >= 5 ? 'Quite a few said that' : 'Lots of people said that', CX, 250, BF(18, 800), '#dce7f5'); }
    else { txt(g, cur.typed ? '"' + cur.typed + '"' : 'Out of time', CX, 162, HF(30), '#ff9a7a'); txt(g, cur.typed ? 'Not on our list, so no boost' : 'No answer, no boost', CX, 210, BF(20, 800), '#dce7f5'); }
    const top = popular(cur.pid, cur.live, 3); txt(g, 'MOST SAID', CX - 160, 292, HF(12), '#9fb3c8'); top.forEach(([i, p], k) => txt(g, P.a[i][0] + '  ' + Math.round(p * 100) + '%', CX - 160, 320 + k * 26, BF(17), '#fff'));
    const rare = rareOnes(cur.pid, 3, r.idx); txt(g, 'RARE ONES YOU COULD TRY', CX + 160, 292, HF(12), '#9fb3c8'); rare.forEach((i, k) => txt(g, P.a[i][0], CX + 160, 320 + k * 26, BF(17), '#ffd76a'));
    btn(g, run.ans.length >= PER_DAY ? 'SEE MY LAUNCH' : 'NEXT PROMPT', CX - 150, 440, 300, 60, () => nextQ(), { size: 18 }); txt(g, 'or press Enter', CX, 520, BF(14, 700), 'rgba(220,231,245,.6)'); }
  function drawResults(g) { const A = totalA(run), z = zoneOf(A); card(g, CX - 330, 40, 660, 600, A >= 9 ? '#ffd76a' : 'rgba(95,240,255,.45)');
    txt(g, run.kind === 'daily' ? 'YOUR LAUNCH · ' + run.d : 'FREE FLIGHT', CX, 74, HF(14), '#9fb3c8'); txt(g, oddsTxt(Math.pow(10, A)), CX, 122, HF(A >= 9 ? 34 : 36), A >= 9 ? '#ffd76a' : '#fff'); txt(g, A >= TOP ? 'The rarest launch there is!' : 'You reached: ' + z[1], CX, 164, BF(20), z[2]);
    run.ans.forEach((q, k) => { const y = 206 + k * 44, P = PIDX[q.p].P; g.fillStyle = k % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.06)'; rr(g, CX - 300, y - 19, 600, 38, 10); g.fill();
      txt(g, P.q.length > 28 ? P.q.slice(0, 27) + '…' : P.q, CX - 288, y, BF(15, 700), '#9fb3c8', 'left'); txt(g, q.i >= 0 ? P.a[q.i][0] : (q.t ? 'not on the list' : 'out of time'), CX + 40, y, BF(16), q.i >= 0 ? '#fff' : '#ff9a7a', 'left'); txt(g, q.i >= 0 ? '1 in ' + oddsShort(q.N) : '-', CX + 288, y, HF(14), q.N >= 100 ? '#ffd76a' : '#5ff0ff', 'right'); });
    const by = 206 + PER_DAY * 44 + 10; if (run.kind === 'daily') btn(g, 'SHARE', CX - 300, by, 190, 54, copyShare, { size: 16, col: '#ffd76a' }); btn(g, 'FREE FLIGHT', CX - 95, by, 190, 54, startFree, { size: 16, col: '#c58cff' }); btn(g, 'MENU', CX + 110, by, 190, 54, () => { mode = 'menu'; msg = ''; shipTo = 0; launchT = 0; shipFrom = shipA; }, { size: 16 });
    if (msg) txt(g, msg.split('\n')[0], CX, by + 74, BF(15, 700), '#ffd76a'); }
