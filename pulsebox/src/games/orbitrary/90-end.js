  /* ---------- the answer box: a real text box over the game (so phones get their keyboard), under the prompt ---------- */
  let inp = null, sideOk = false;
  function makeInput() { if (inp) return inp; inp = document.createElement('input'); inp.id = 'orbIn'; inp.type = 'text'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 40; inp.placeholder = 'Type your answer';
    inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('enterkeyhint', 'go'); inp.setAttribute('aria-label', 'Your answer');
    Object.assign(inp.style, { position: 'fixed', zIndex: 20, display: 'none', boxSizing: 'border-box', padding: '0 26px', borderRadius: '999px', border: '2px solid rgba(95,240,255,.85)', background: 'linear-gradient(180deg, rgba(26,32,72,.94), rgba(8,10,28,.96))', color: '#fff', font: '900 22px Nunito, system-ui, sans-serif', letterSpacing: '.02em', outline: 'none', boxShadow: '0 0 0 4px rgba(95,240,255,.12), 0 0 34px rgba(95,240,255,.35), inset 0 1px 0 rgba(255,255,255,.25)', textAlign: 'center', caretColor: '#5ff0ff' });
    if (!document.getElementById('orbCss')) { const st = document.createElement('style'); st.id = 'orbCss'; st.textContent = '#orbIn::placeholder{color:rgba(190,210,240,.45)}#orbIn:focus{border-color:#9ff7ff}'; document.head.appendChild(st); }
    // the box keeps its keys (so typing "p" doesn't pause the game); Enter launches, Escape still pauses
    inp.addEventListener('keydown', e => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); submit(inp.value); } });
    inp.addEventListener('keyup', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    document.body.appendChild(inp); return inp; }
  function showInput(on) { const i = makeInput(); if (on && !K.bot) { i.value = ''; i.style.display = 'block'; placeInput(); setTimeout(() => { try { i.focus(); } catch (e) {} }, 30); } else { i.style.display = 'none'; try { i.blur(); } catch (e) {} } }
  // after a miss: keep the box open with the old answer picked out, so typing replaces it (or a slip can be fixed)
  function retryInput(shake) { if (!inp || K.bot) return; try { inp.focus(); inp.select(); if (shake && inp.animate) inp.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }], 260); } catch (e) {} }
  const small = () => { const cv = document.querySelector('canvas'), V = K.view; return !!cv && cv.getBoundingClientRect().height / (V.y1 - V.y0) < .75; };
  function placeInput() { if (!inp || inp.style.display === 'none') return; const cv = document.querySelector('canvas'); if (!cv) return; const r = cv.getBoundingClientRect(), V = K.view, sx = r.width / (V.x1 - V.x0), sy = r.height / (V.y1 - V.y0), w = Math.min(520 * sx, r.width * .9), h = Math.max(46, 62 * sy);
    Object.assign(inp.style, { left: (r.left + (CX - V.x0) * sx - w / 2) + 'px', top: (r.top + (308 - V.y0) * sy) + 'px', width: w + 'px', height: h + 'px', fontSize: Math.max(18, Math.round(26 * sy)) + 'px' }); }
  /* ---------- the kit hooks ---------- */
  GAME.reset = () => { loadSave(); mode = K.bot ? 'bot' : 'menu'; modeT = 0; run = null; cur = null; cam = shipA = shipTo = shipFrom = 0; launchT = 9; FX.length = 0; msg = ''; showInput(false); };
  GAME.update = dt => { T += dt; modeT += dt; bakeStep(K.bot ? 3 : 1);
    if (mode === 'bot') { shipA = (T * .28) % 9.6; thrust = .8; }
    else { if (launchT < 9) { launchT += dt; const k = ease(launchT / 1.8); shipA = lp(shipFrom, shipTo, k); thrust = launchT < 1.8 && shipTo > shipFrom ? 1 - k * .6 : Math.max(0, thrust - dt); } else thrust = Math.max(.12, thrust - dt * 2); }
    cam = lp(cam, shipA, Math.min(1, dt * 3)); shipFx(dt);
    if (mode === 'ask') { cur.t -= dt; cur.missT += dt; if (cur.t <= 0) submit(inp ? inp.value : '', true); placeInput(); }
    if (mode === 'wait') { cur.wait += dt; } };
  GAME.draw = g => { btns = []; hoverB = null; drawSpace(g); drawFx(g); drawShip(g, SHX, yAt(shipA)); drawGauge(g, SV ? SV.best : 0);
    if (mode === 'menu') drawMenu(g); else if (mode === 'how') drawHow(g); else if (mode === 'ask') drawAsk(g); else if (mode === 'wait') drawWait(g); else if (mode === 'reveal') drawReveal(g); else if (mode === 'results') drawResults(g);
    else if (mode === 'bot') { txt(g, zoneOf(shipA)[1], CX, 640, HF(18), zoneOf(shipA)[2]); }
    // phones held upright: everything is tiny, so ask to turn it (a tap plays on anyway)
    const v = K.view; if (mode !== 'bot' && !sideOk && v.y1 - v.y0 > (v.x1 - v.x0) * 1.15) { g.fillStyle = 'rgba(3,5,14,.86)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); txt(g, '↻', CX, 220, HF(150), '#5ff0ff'); txt(g, 'TURN YOUR PHONE', CX, 400, HF(64), '#fff'); txt(g, 'SIDEWAYS', CX, 480, HF(64), '#fff'); txt(g, 'Tap to play anyway', CX, 580, BF(44), '#9fb3c8'); btns = [{ x: v.x0, y: v.y0, w: v.x1 - v.x0, h: v.y1 - v.y0, fn: () => { sideOk = true; if (mode === 'ask') showInput(true); } }]; if (inp && inp.style.display !== 'none') showInput(false); } };
  GAME.down = (x, y) => { mx = x; my = y; for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { K.sfx(620, .05, 'triangle', .05); b.fn(); return; } } if (mode === 'ask' && inp) inp.focus(); };
  GAME.move = (x, y) => { mx = x; my = y; };
  GAME.key = (code, down) => { if (!down) return; if ((code === 'Enter' || code === 'Space' || code === 'NumpadEnter') && mode === 'reveal' && launchT > .4) nextQ(); else if (code === 'Enter' && mode === 'menu') startDaily(); };
  GAME.esc = () => { if (mode === 'how') { setMode('menu'); return true; } if (mode === 'results') { setMode('menu'); shipFrom = shipA; shipTo = 0; launchT = 0; return true; } return false; };
  GAME.onPause = () => showInput(false);
  GAME.bot = () => {};
  GAME.pose = () => {};
  // the cover: the ship rising past Saturn toward the galaxy
  function coverArt(g) { bakeStep(99); cam = 8.2; shipA = 8.2; thrust = 1; T = 3; mode = 'bot'; FX.length = 0; drawSpace(g); drawShip(g, 455, yAt(shipA) + 40, 1.7); txt(g, 'ORBITRARY', 640, 110, HF(80), '#ffffff'); txt(g, '1 IN A PULSE-BILLION', 640, 180, HF(30), '#ffd76a'); }
  GAME.test = { bakeAll: () => { const t0 = performance.now(); bakeStep(99); return Math.round(performance.now() - t0); }, get mode() { return mode; }, get run() { return run; }, get cur() { return cur; }, get SV() { return SV; }, PROMPTS, PIDX, match, odds, oddsTxt, dayPrompts, today, startDaily, startFree, submit, nextQ, finish, cover: coverArt, setMode: m => { mode = m; }, get shipA() { return shipA; }, forceA: a => { shipA = shipTo = shipFrom = cam = a; launchT = 9; } };
  // keep the box in place when the window changes size
  addEventListener('resize', () => placeInput());
})();
