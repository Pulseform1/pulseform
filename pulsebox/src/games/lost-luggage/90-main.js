  /* ---------- the kit's hooks ---------- */
  const TEST = GAME.test = {};
  let mode = 'story';
  function begin() {
    const k = ++RUN; load(); UI.hidden = false; UI.innerHTML = ''; UI.classList.toggle('big', !!S.big); CS = null; RM.on = 0; onKey = null; Object.assign(V, { mode: 'talk', people: [], dawn: 0, dark: 0, rain: 0, glow: 0 }); SND.layer(0);
    const m = mode; Promise.resolve().then(() => m === 'endless' ? endless() : m === 'daily' ? daily() : story()).catch(e => { if (k === RUN) console.error(e); }); mode = 'story';
  }
  GAME.reset = () => { if (K.bot) { RUN++; UI.hidden = true; UI.innerHTML = ''; CS = null; RM.on = 0; onKey = null; Object.assign(V, { mode: 'title', people: [], dawn: 0, dark: 0, rain: 0 }); titleSync(); return; } begin(); };
  GAME.update = dt => { V.t += dt; V.enter = Math.min(1, V.enter + dt * 3); V.talk = Math.max(0, V.talk - dt); V.glow = Math.max(0, (V.glow || 0) - dt); if (V.moodT > 0) V.moodT -= dt; if (K.state !== 'play') return; if (V.mode === 'rush') rushStep(dt); else if (V.mode === 'sort') sortStep(dt); else if (V.mode === 'room') roomStep(dt); else if (V.mode === 'ride') rideStep(dt); SND.music(); };
  // who stands where: behind the counter, the one speaking in front
  function people(g, x, y, w, h, base) {
    const n = V.people.length; if (!n) return; const s = Math.min(h / 400, w / (n > 1 ? 330 : 300)); const order = V.people.map((_, i) => i).sort((a, b) => (a === V.front) - (b === V.front));
    for (const i of order) { const p = V.people[i]; if (!p.face) continue; const fr = i === V.front, off = n > 1 ? (fr ? 0 : (i < V.front ? -1 : 1) * (n > 2 ? .85 : .78)) : 0, k = fr ? s : s * .8, e = ease(V.enter); if (fr) { const hx = x + w / 2 + off * 150 * s, hy = base - 230 * k, q = g.createRadialGradient(hx, hy, 10, hx, hy, 260 * k); q.addColorStop(0, `rgba(255,200,130,${.3 * e})`); q.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = q; g.fillRect(hx - 270 * k, hy - 270 * k, 540 * k, 540 * k); } g.save(); g.translate(x + w / 2 + off * 150 * s, base + (1 - e) * 60); g.globalAlpha = e; g.scale(k, k); g.translate(-150, -378); face(g, p.face, fr ? V.mood : 'calm', V.t + i * 2.3, fr && V.talk > 0); g.restore(); if (!fr && !V.dawn) { } }
  }
  function scene(g, w, h) {
    const m = V.mode, t = V.t, up = h > w;
    if (m === 'scan') scanDraw(g, w, h, t); else if (m === 'rush') rushDraw(g, w, h, t); else if (m === 'sort') sortDraw(g, w, h, t); else if (m === 'room') roomDraw(g, w, h, t); else if (m === 'ride') rideDraw(g, w, h, t);
    else if (m === 'case') {
      // the person stands over their own words: find where the words are
      const r = CS && CS.who && CS.who.getBoundingClientRect(), bub = CS && CS.who && CS.who.querySelector('.ll-tabs').getBoundingClientRect(), px = r ? r.left : 0, pw = r ? r.width : w, base = bub ? bub.top + 2 : h * .5, top0 = 54; hall(g, 0, 0, w, h, t, { dark: V.dark, rain: V.rain, dawn: V.dawn, fx: up ? 460 : 720, fy: up ? 470 : 480 });
      if (V.glow) { const q = g.createRadialGradient(px + pw / 2, base - 120, 10, px + pw / 2, base - 120, 340); q.addColorStop(0, `rgba(255,196,110,${.35 * V.glow})`); q.addColorStop(1, 'rgba(255,196,110,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
      people(g, px, top0, pw, base - top0, base); const y0 = Math.floor((base - 8) * dpr), W1 = g.canvas.width; kept(g, 'desk', [W1, g.canvas.height, base | 0].join(), W1, Math.max(1, g.canvas.height - y0), q => { q.setTransform(dpr, 0, 0, dpr, 0, -y0); counter(q, 0, base, w, h - base, 0); }, y0);
    } else {
      const base = m === 'hub' ? h * .74 : h * (up ? .7 : .8); hall(g, 0, 0, w, h, t, { dark: V.dark, rain: V.rain, dawn: V.dawn, fx: m === 'hub' ? (up ? 460 : 800) : up ? 560 : 800 });
      if (m === 'talk') people(g, w * .5 - 200, 60, 400, base - 60, base); const lx = w * (up || m === 'title' ? .84 : .1), got = m === 'hub' && !up ? storyCases().filter(c => (S.res[c.id] || {}).right) : [], grey = m === 'title' || S.th.includes('tagg') && m === 'hub' && !up, y0 = Math.max(0, Math.floor((base - Math.min(300, h * .4)) * dpr)), W1 = g.canvas.width, H1 = g.canvas.height;
      // the counter, the lamp and its light, the suitcase, and the keepsakes on the shelf
      kept(g, 'front', [m, W1, H1, got.length, grey].join(), W1, H1 - y0, g => { g.setTransform(dpr, 0, 0, dpr, 0, -y0); g.imageSmoothingQuality = 'high'; counter(g, 0, base, w, h - base, 0); const ls = Math.min(150, h * .22); g.drawImage(pic('lamp', 256), lx - ls / 2, base - ls * .82, ls, ls);
        if (grey) { const cs = m === 'title' ? Math.min(210, h * .3, w * .32) : Math.min(150, h * .22); g.drawImage(pic('grey', 256), m === 'title' ? w * .13 - cs / 2 + (up ? 30 : 0) : w * .24 - cs / 2, base - cs * .78, cs, cs); } const q = Math.min(54, w * .06); got.forEach((c, i) => g.drawImage(pic(c.keep[0], 96), w * .05 + (i % 9) * q, base + 26 + Math.floor(i / 9) * q * .95, q * .92, q * .92));
        const e = g.createRadialGradient(lx, base - 40, 8, lx, base - 40, 300); e.addColorStop(0, 'rgba(255,200,120,.26)'); e.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = e; g.fillRect(0, 0, w, h); }, y0);
    }
  }
  /* The desk and the hall change slowly, so they are painted 30 times a second into their own picture and copied across.
     Slow computers also get fewer pixels, a step at a time, before anything is taken out of the picture. */
  const STILL = { c: null, at: 0, key: '' }, PACE = { n: 0, s: 0, last: 0, step: 0 };
  function pace() { const now = performance.now(), d = now - PACE.last; PACE.last = now; if (d > 400 || document.hidden) return; PACE.s += d; if (++PACE.n < 80) return; const a = PACE.s / PACE.n; PACE.n = PACE.s = 0; PACE.avg = a; if (a > 27 && PACE.step < (RM.on || V.mode === 'sort' || V.mode === 'rush' || V.mode === 'ride' ? 3 : 1)) { PACE.step++; GAME.maxDpr = [2, 1, .8, .62][PACE.step] * Math.min(1, devicePixelRatio || 1); dispatchEvent(new Event('resize')); } }
  GAME.draw = g => {
    pace(); const w = innerWidth, h = innerHeight, live = ['scan', 'rush', 'sort', 'room', 'ride'].includes(V.mode); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low';
    if (live) { g.setTransform(dpr, 0, 0, dpr, 0, 0); scene(g, w, h); g.restore(); return; }
    const W1 = g.canvas.width, H1 = g.canvas.height, now = performance.now(), key = W1 + 'x' + H1 + V.mode; if (!STILL.c || STILL.c.width !== W1 || STILL.c.height !== H1) { STILL.c = mk(W1, H1); STILL.c.getContext('2d', { alpha: false }); STILL.at = 0; }
    if (key !== STILL.key || now - STILL.at > 31) { STILL.key = key; STILL.at = now; const q = STILL.c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.fillStyle = GAME.bg; q.fillRect(0, 0, W1, H1); q.setTransform(dpr, 0, 0, dpr, 0, 0); q.imageSmoothingQuality = 'medium'; q.save(); scene(q, w, h); q.restore(); } g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(STILL.c, 0, 0); g.restore();
  };
  GAME.down = (x, y, e) => { const a = e.clientX, b = e.clientY; if (V.mode === 'scan') scanTap(a, b); else if (V.mode === 'rush') rushTap(a, b); else if (V.mode === 'sort') sortTap(a, b); else if (V.mode === 'room') roomTap(a, b); else if (V.mode === 'ride') rideHop(); else if (onKey && V.mode === 'talk') onKey(); };
  GAME.key = (c, d) => {
    if (RM.on) { if (c === 'ArrowLeft' || c === 'KeyA') { RM.keys.l = d; RM.tx = null; } if (c === 'ArrowRight' || c === 'KeyD') { RM.keys.r = d; RM.tx = null; } if (d && !RM.busy && (c === 'KeyE' || c === 'ArrowUp' || c === 'KeyW')) { useNow(); return; } }
    if (V.mode === 'ride') { if (c === 'ArrowDown' || c === 'KeyS') RD.key.d = d; if (d && (c === 'ArrowUp' || c === 'KeyW')) rideHop(); }
    if (V.mode === 'sort' && d) { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c); if (i >= 0) flip('abcd'[i]); }
    // the kit keeps Space for itself, so a focused button is pressed here; Enter presses it on its own
    if (d && (c === 'Space' || c === 'Enter')) { const a = document.activeElement, b = a && a.tagName === 'BUTTON' && UI.contains(a) && a.offsetParent !== null; if (b) { if (c === 'Space') a.click(); return; } if (onKey) onKey(); }
  };
  GAME.esc = () => { const d = [...UI.querySelectorAll('.ll-dim')].pop(); if (d && d.body && d.body.querySelector('.ll-x')) { d.close(); return true; } if (CS && CS.sel) { setSel(null); return true; } return false; };
  /* the title screen: carry on, start again, and what opens after the story */
  let T1 = null;
  function titleSync() { if (!T1) return; load(); const started = S.night > 1 || S.done.length || S.stage !== 'open'; T1.play.textContent = S.over ? 'Play the story again' : started ? `Carry on: night ${S.night}` : 'Start the first night'; T1.end.disabled = !S.over; T1.end.textContent = S.over ? (S.best ? `Endless Nights (${S.best})` : 'Endless Nights') : 'Endless Nights: finish the story'; T1.day.textContent = S.day === dayNo() && S.dayStars >= 0 ? 'Bag of the Day: done' : 'Bag of the Day'; T1.big.textContent = 'Text: ' + (S.big ? 'large' : 'normal'); T1.slow.textContent = 'Rush parts: ' + (S.slow ? 'gentle' : 'normal'); T1.again.hidden = !(started && !S.over); }
  (async () => {
    await null; const card = document.querySelector('#sTitle .card'), play = document.getElementById('bPlay'); card.querySelector('.stats').hidden = true; const x = el('ll-extra'); play.after(x); const mkb = (t, fn) => { const b = el('', t, 'button'); b.onclick = fn; x.appendChild(b); return b; };
    const go = m => () => { mode = m; play.click(); }; T1 = { play, day: mkb('', go('daily')), end: mkb('', go('endless')), big: mkb('', () => { S.big ^= 1; keep(); titleSync(); }), slow: mkb('', () => { S.slow ^= 1; keep(); titleSync(); }) };
    let sure = 0; T1.again = mkb('Start again from night one', () => { if (!sure) { sure = 1; T1.again.textContent = 'Sure? This clears the story'; setTimeout(() => { sure = 0; T1.again.textContent = 'Start again from night one'; }, 3000); return; } sure = 0; T1.again.textContent = 'Start again from night one'; Object.assign(S, FRESH(), { early: undefined, late2: [] }); keep(); titleSync(); }); T1.again.style.gridColumn = '1/-1';
    play.addEventListener('click', () => { if (mode === 'story' && S.over) { Object.assign(S, FRESH(), { early: undefined, late2: [] }); keep(); } }, { capture: true });
    titleSync();
  })();
  Object.defineProperties(TEST, Object.getOwnPropertyDescriptors({ S, V, UI, CASES, NIGHTS, ROOMS, TRIPS, DIALS, RM, RD, RS, ST, SC, SND, makeCase, check, newRun, tie, looked, look, ask, keep, load, spots, enter, use, get CS() { return CS; }, get onKey() { return onKey; }, tap, attempt, scBox, scPos, scanTap, flag, flip, dayNo, pic, face, FOLK, inspect, notebook, judge, hall, PACE, go: m => { mode = m; document.getElementById('bPlay').click(); } }));
})();
