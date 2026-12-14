  /* ================= SURVIVOR HEADQUARTERS: life (survivors' day, conversations, activities) ================= */
  // The people who live in the headquarters and the things to do there. Everything here is offline and self-drawn.
  //   survivors   one light state machine per survivor (a few decisions a second): walk (hqNav paths), sit, sleep at night,
  //               tend plants, work, cook, watch TV, shoot hoops, play arcade, swim, chat (speech bubbles over hqScreenOf).
  //               They spend most of their time in their assigned room; only those on the shown floor are drawn (at most 12).
  //   hqTalk      a conversation card: their line, what they do for you, their mission and their service
  //   hqActivity  full-screen mini-games in the menu look: hoops, the four arcade machines, pool, the garden, the stats
  //               wall, the TV news and the jukebox. Bests live in S.hq.act (written only there, then hqSave()).
  // Calls into the other parts (CORE, WORLD, MODELS, UI) are all guarded, so this part runs with any of them missing.
  const HQL = { pan: null, cv: null, g: null, game: null, raf: 0, lt: 0, W: 360, H: 640, sc: 1, dpr: 1, clock: 0, mem: {}, mode0: null, res: false, keys: {}, acc: 0 };
  const hqlNow = () => Date.now() + HQL.clock;
  const hqlDay = () => Math.floor((hqlNow() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const hqlE = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const hqlCl = (v, a, b) => v < a ? a : v > b ? b : v;
  function hqlHQ() { try { return typeof hqS === 'function' ? hqS() : (S && S.hq) || HQL.mem; } catch (e) { return HQL.mem; } }
  // S.hq.act: the only part of the save this file writes (CORE owns the rest)
  function hqlA() {
    const h = hqlHQ(); if (!h.act || typeof h.act !== 'object') h.act = {}; const a = h.act;
    if (!a.arcade || typeof a.arcade !== 'object') a.arcade = {}; if (!Array.isArray(a.garden)) a.garden = [];
    if (!isFinite(a.hoops)) a.hoops = 0; if (!isFinite(a.pool)) a.pool = 0;
    return a;
  }
  function hqlSave() { try { if (typeof hqActSave === 'function') hqActSave(); else if (typeof hqSave === 'function') hqSave(); else if (typeof persist === 'function') persist(); } catch (e) {} }
  const hqlTrack = (ev, n = 1, x) => { try { if (typeof hqTrack === 'function') hqTrack(ev, n, x); } catch (e) {} };
  const hqlToast = (t, ic) => { try { if (typeof hqToast === 'function') hqToast(t, ic); else if (typeof notify === 'function') notify({ kind: 'info', title: t, sub: '', col: '#ffc531' }); } catch (e) {} };
  function hqlXP(n) {   // small activity XP, at most 400 a day from the headquarters
    const a = hqlA(), d = hqlDay(); if (!a.xp || a.xp.d !== d) a.xp = { d, n: 0 }; n = Math.max(0, Math.min(n, 400 - a.xp.n)); if (!n) return 0;
    a.xp.n += n; try { if (typeof asMenu === 'function') asMenu(() => addXP(n)); else addXP(n); } catch (e) {} return n;
  }
  function hqlMat(id, n, src) { try { if (typeof hqMatAdd === 'function') { hqMatAdd(id, n, src || 'survivor'); return true; } } catch (e) {} return false; }
  const hqlMatN = id => (typeof HQ_MBY !== 'undefined' && HQ_MBY[id] ? HQ_MBY[id].n : id);
  // a furniture gift (the claw machine, rare plants): through CORE when it offers a way, otherwise materials instead
  function hqlGive(id, why) { try { if (typeof hqGive === 'function') return hqGive(id, why) !== false; } catch (e) {} return false; }

  /* ---------- sounds: short synthesised blips on the menu-safe path (the HQ runs on the title state) ---------- */
  function hqlSnd(n, v = 1) {
    try {
      if (typeof auUiOut !== 'function') return; const out = auUiOut(); if (!out) return;
      const t = AU.ctx.currentTime + .004, j = .94 + Math.random() * .12; let life = .5;
      switch (n) {
        case 'tap': auTone('sine', 900 * j, 600, .04, .12 * v, out, t); break;
        case 'throw': auNoise(.14, .12 * v, 'bandpass', 600, 1800, out, t, 1.2); break;
        case 'bounce': auTone('sine', 150 * j, 70, .1, .45 * v, out, t, .002); auNoise(.03, .15 * v, 'lowpass', 900, 300, out, t); break;
        case 'rim': auRing(520 * j, [[1, 1], [2.4, .5], [3.9, .3]], .35, .07 * v, out, t); auTone('sine', 200, 120, .05, .2 * v, out, t); break;
        case 'board': auTone('sine', 110, 70, .12, .5 * v, out, t); auNoise(.05, .2 * v, 'bandpass', 800, 500, out, t, 1.5); break;
        case 'swish': auNoise(.3, .16 * v, 'highpass', 2500, 5000, out, t, .7, false, .03); break;
        case 'score': [0, 4, 7].forEach((m, i) => auTone('triangle', 523 * Math.pow(2, m / 12), 523 * Math.pow(2, m / 12), .12, .08 * v, out, t + i * .06)); break;
        case 'big': [0, 4, 7, 12].forEach((m, i) => auTone('square', 523 * Math.pow(2, m / 12), 523 * Math.pow(2, m / 12), .1, .045 * v, out, t + i * .07)); life = 1; break;
        case 'buzz': auTone('sawtooth', 110, 105, .7, .12 * v, out, t, .01); auTone('square', 165, 160, .7, .05 * v, out, t, .01); life = 1; break;
        case 'bonk': auTone('square', 340 * j, 120, .09, .14 * v, out, t); auRing(1600 * j, [[1, 1], [2.7, .4]], .15, .05 * v, out, t + .02); break;
        case 'pop': auTone('sine', 300 * j, 900, .06, .12 * v, out, t); break;
        case 'coin': auRing(1975 * j, [[1, 1], [2.01, .35]], .2, .07 * v, out, t); auRing(2637 * j, [[1, 1]], .3, .07 * v, out, t + .07); break;
        case 'crash': auNoise(.35, .4 * v, 'lowpass', 2400, 200, out, t, .7, true); auTone('sine', 90, 40, .3, .5 * v, out, t); life = .8; break;
        case 'flip': auNoise(.03, .25 * v, 'bandpass', 1400, 900, out, t, 2); auTone('sine', 220, 120, .05, .2 * v, out, t); break;
        case 'bump': auTone('square', 660 * j, 330, .08, .08 * v, out, t); auRing(1320 * j, [[1, 1], [1.5, .5]], .2, .05 * v, out, t); break;
        case 'clack': auNoise(.015, .5 * v, 'bandpass', 3200 * j, 2800, out, t, 3); auRing(2400 * j, [[1, 1], [2.3, .3]], .05, .06 * v, out, t); break;
        case 'cush': auTone('sine', 140, 90, .06, .25 * v, out, t); break;
        case 'pocket': auTone('sine', 200, 80, .18, .4 * v, out, t); auNoise(.12, .15 * v, 'lowpass', 600, 200, out, t + .05, .7, true); break;
        case 'claw': auTone('sawtooth', 90, 95, .5, .03 * v, out, t, .05); break;
        case 'grab': auNoise(.05, .2 * v, 'bandpass', 1500, 900, out, t, 2); auTone('square', 300, 200, .06, .06 * v, out, t); break;
        case 'win': [0, 4, 7, 12, 16].forEach((m, i) => auTone('triangle', 659 * Math.pow(2, m / 12), 659 * Math.pow(2, m / 12), .18, .08 * v, out, t + i * .08)); life = 1.2; break;
        case 'lose': [0, -3, -6].forEach((m, i) => auTone('triangle', 330 * Math.pow(2, m / 12), 320 * Math.pow(2, m / 12), .2, .08 * v, out, t + i * .14)); life = 1; break;
        case 'water': auNoise(.6, .12 * v, 'bandpass', 1800, 3200, out, t, .9, false, .1); break;
        case 'plant': auNoise(.1, .2 * v, 'lowpass', 600, 200, out, t, .7, true); auTone('sine', 440, 660, .1, .05 * v, out, t + .1); break;
        case 'tick': auTone('sine', 1500, 1500, .02, .06 * v, out, t); break;
        case 'eat': for (let i = 0; i < 3; i++) auNoise(.04, .15 * v, 'bandpass', 900 + i * 300, 600, out, t + i * .09, 2); break;
      }
      if (typeof uiVoice === 'function') uiVoice(life);
    } catch (e) {}
  }

  /* ---------- the look (built on the menu tokens in 84-home.js) ---------- */
  const HQL_CSS = `
.hql{position:fixed;inset:0;z-index:62;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 0,#272c38,#0e1014 70%);padding:calc(6px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));touch-action:none;user-select:none;-webkit-user-select:none}
.hql-top{display:flex;align-items:center;gap:8px;min-height:48px}
.hql-x{flex:none;width:46px;height:46px;display:grid;place-items:center;border:var(--u-bd);border-radius:var(--u-r2);background:var(--u-red);box-shadow:var(--u-sh1);color:#fff;font-size:22px;cursor:pointer;padding:0}
.hql-t{flex:1;min-width:0;font:400 var(--u-f4)/1 var(--u-fh);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.hql-t small{display:block;margin-top:3px;font:800 var(--u-f1)/1 var(--u-fb);letter-spacing:.06em;text-transform:uppercase;color:var(--u-sub);-webkit-text-stroke:0}
.hql-chip{flex:none;display:flex;flex-direction:column;align-items:center;min-width:56px;padding:3px 9px;border:var(--u-bd);border-radius:var(--u-r2);background:var(--u-bg1);font:400 var(--u-f4)/1 var(--u-fh);color:#fff;font-variant-numeric:tabular-nums}
.hql-chip i{font:800 9px/1.2 var(--u-fb);font-style:normal;letter-spacing:.08em;color:var(--u-sub)}.hql-chip.g{color:var(--u-gold)}
.hql-cab{position:relative;flex:1;min-height:0;margin-top:6px;display:grid;place-items:center;border:var(--u-bd);border-radius:var(--u-r4);background:var(--cab,#1a1d25);box-shadow:var(--u-sh3),inset 0 0 0 4px rgba(255,255,255,.06);padding:8px;overflow:hidden}
.hql-cab canvas{display:block;border-radius:12px;box-shadow:0 0 0 3px var(--u-ink);touch-action:none}
.hql-hint{min-height:20px;margin-top:6px;text-align:center;font:800 var(--u-f2)/1.3 var(--u-fb);color:var(--u-sub)}
.hql-res{position:absolute;inset:0;display:grid;place-items:center;background:rgba(10,11,15,.72);z-index:3}
.hql-card{width:min(330px,92%);background:var(--u-bg1);border:var(--u-bd);border-radius:var(--u-r4);box-shadow:var(--u-sh3);padding:16px;text-align:center;animation:uIn .25s ease-out}
.hql-card h2{margin:0 0 6px;font:400 var(--u-f6)/1 var(--u-fh);color:#fff;-webkit-text-stroke:5px var(--u-ink);paint-order:stroke fill}
.hql-card .big{font:400 54px/1 var(--u-fh);color:var(--u-gold);-webkit-text-stroke:5px var(--u-ink);paint-order:stroke fill}
.hql-card p{margin:6px 0;font:800 var(--u-f2)/1.35 var(--u-fb);color:var(--u-sub)}.hql-card p b{color:#fff}
.hql-card .nb{display:inline-block;margin:4px 0;padding:4px 10px;border-radius:999px;background:var(--u-gold);color:var(--u-ink);font:400 var(--u-f3)/1 var(--u-fh);animation:uPulse 1s infinite}
.hql-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.hql-body{flex:1;min-height:0;overflow:auto;margin-top:8px;padding:2px 2px 16px;-webkit-overflow-scrolling:touch;touch-action:pan-y}
.hql-dlg{position:fixed;inset:0;z-index:63;display:grid;place-items:end center;background:rgba(10,11,15,.55);padding:12px calc(10px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}
.hql-dlg .hql-card{width:min(440px,100%);max-height:86vh;overflow:auto;text-align:left;padding:14px}
.hql-who{display:flex;gap:12px;align-items:center}.hql-who canvas{flex:none;border-radius:14px;border:var(--u-bd);background:#2e3340}
.hql-who .n{font:400 var(--u-f5)/1 var(--u-fh);color:#fff;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}
.hql-say{position:relative;margin:12px 0 8px;padding:10px 12px;border-radius:14px;background:#fff;color:#14161c;font:800 var(--u-f3)/1.3 var(--u-fb)}
.hql-say:before{content:'';position:absolute;left:22px;top:-9px;border:9px solid transparent;border-top:0;border-bottom-color:#fff}
.hql-sec{margin-top:8px;padding:9px 10px;border:2px solid var(--u-ink);border-radius:var(--u-r2);background:var(--u-bg2)}
.hql-sec h4{margin:0 0 4px;font:400 var(--u-f3)/1.1 var(--u-fh);color:var(--c,var(--u-gold))}.hql-sec div{font:700 var(--u-f2)/1.35 var(--u-fb);color:#dfe3ea}
.hql-sec .u-btn{margin-top:8px}.hql-bar{height:8px;border-radius:4px;background:var(--u-ink);overflow:hidden;margin-top:6px}.hql-bar u{display:block;height:100%;background:var(--u-gold)}
.hql-bub{position:fixed;z-index:30;left:0;top:0;max-width:150px;padding:4px 8px;border:2px solid var(--u-ink);border-radius:10px;background:#fff;color:#14161c;font:800 12px/1.2 Nunito,system-ui,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:translate(-50%,-100%);transition:opacity .25s;box-shadow:0 2px 0 var(--u-ink)}
.hql-bub:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:var(--u-ink)}
.hql-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.hql-plot{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border:var(--u-bd);border-radius:var(--u-r3);background:var(--u-bg2);box-shadow:var(--u-sh1)}
.hql-plot canvas{width:120px;height:110px}.hql-plot b{font:400 var(--u-f3)/1 var(--u-fh)}.hql-plot span{font:700 var(--u-f1)/1.2 var(--u-fb);color:var(--u-sub);text-align:center}
.hql-plot .hql-row{margin-top:2px;gap:6px}.hql-plot .u-btn{padding:6px 10px;font-size:14px}
.hql-seeds{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.hql-scr{position:relative;border:6px solid #23262d;border-radius:18px;background:#06110b;box-shadow:var(--u-sh3),inset 0 0 40px rgba(60,255,140,.08);padding:12px;color:#8dffb0;font:700 13px/1.35 ui-monospace,Menlo,Consolas,monospace;overflow:hidden}
.hql-scr:after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px)}
.hql-scr h3{margin:12px 0 6px;font:400 18px/1 var(--u-fh);letter-spacing:.06em;color:#c8ffd8;text-shadow:0 0 8px rgba(80,255,150,.6)}.hql-scr h3:first-child{margin-top:0}
.hql-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 14px}.hql-st div{display:flex;justify-content:space-between;gap:8px;border-bottom:1px dashed rgba(141,255,176,.18);padding:2px 0}
.hql-st b{color:#fff;text-shadow:0 0 6px rgba(141,255,176,.7)}
.hql-songs{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.hql-song{display:flex;align-items:center;gap:10px;padding:10px 12px;border:var(--u-bd);border-radius:var(--u-r3);background:var(--u-bg2);box-shadow:var(--u-sh1);color:#fff;font:400 var(--u-f3)/1.1 var(--u-fh);cursor:pointer;text-align:left}
.hql-song small{display:block;font:700 var(--u-f1)/1.2 var(--u-fb);color:var(--u-sub)}.hql-song.on{background:var(--u-gold);color:var(--u-ink)}.hql-song.on small{color:#4a3a10}
`;
  function hqlCss() { if (document.getElementById('hqlCss')) return; const s = document.createElement('style'); s.id = 'hqlCss'; s.textContent = HQL_CSS; document.head.appendChild(s); }
  const hqlIC = n => typeof IC === 'function' ? IC(n) : '';

  /* ---------- the activity panel: a cabinet with a canvas, a fixed-step loop, touch, mouse and keys ---------- */
  // A game: { W, H, name, title, sub, cab, hint, init(), step(h) at 120 Hz, draw(g), down/move/up(x, y), key(code, on),
  //   score, over, hud() -> text for the second chip, best (read and written through act()) }
  function hqlClose() {
    if (!HQL.pan) return; cancelAnimationFrame(HQL.raf); HQL.raf = 0;
    try { HQL.game && HQL.game.exit && HQL.game.exit(); } catch (e) {}
    HQL.pan.remove(); HQL.pan = HQL.cv = HQL.g = HQL.game = null; HQL.res = false;
    window.removeEventListener('keydown', hqlKey); window.removeEventListener('keyup', hqlKey); window.removeEventListener('resize', hqlFit);
    try { if (typeof HQ === 'object' && HQ.mode === 'act') { HQ.mode = HQL.mode0 || 'walk'; HQ.dirty = HQ.dirty; } } catch (e) {}
    try { typeof hqlSnd === 'function' && hqlSnd('tap'); typeof SFX === 'function' && SFX('uiback'); } catch (e) {}
  }
  function hqlShell(title, sub, cab) {
    hqlCss(); if (HQL.pan) hqlClose();
    const p = document.createElement('div'); p.className = 'hql u-ui'; p.id = 'hqlPan';
    p.innerHTML = `<div class="hql-top"><button class="hql-x" data-x aria-label="Exit">${hqlIC('close') || 'X'}</button><div class="hql-t">${hqlE(title)}<small>${hqlE(sub || '')}</small></div><div class="hql-chip" id="hqlS0"></div><div class="hql-chip g" id="hqlS1"></div></div>`;
    if (cab) p.style.setProperty('--cab', cab);
    p.querySelector('[data-x]').onclick = hqlClose;
    document.body.appendChild(p); HQL.pan = p;
    try { if (typeof HQ === 'object') { if (HQ.mode !== 'act') HQL.mode0 = HQ.mode; HQ.mode = 'act'; } } catch (e) {}
    return p;
  }
  function hqlGame(G) {
    const p = hqlShell(G.title, G.sub, G.cab);
    const cab = document.createElement('div'); cab.className = 'hql-cab'; const cv = document.createElement('canvas'); cab.appendChild(cv); p.appendChild(cab);
    const hint = document.createElement('div'); hint.className = 'hql-hint'; hint.textContent = G.hint || ''; p.appendChild(hint);
    HQL.cv = cv; HQL.g = cv.getContext('2d'); HQL.game = G; HQL.W = G.W; HQL.H = G.H; HQL.res = false;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / HQL.sc, (e.clientY - r.top) / HQL.sc]; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (q) {} if (!HQL.res && G.down) G.down(...pos(e), e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!HQL.res && G.move) G.move(...pos(e), e.pointerId); });
    const up = e => { if (!HQL.res && G.up) G.up(...pos(e), e.pointerId); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    window.addEventListener('keydown', hqlKey); window.addEventListener('keyup', hqlKey); window.addEventListener('resize', hqlFit);
    hqlFit(); G.init(); hqlHud(true); HQL.lt = performance.now(); HQL.acc = 0;
    const loop = now => { HQL.raf = requestAnimationFrame(loop); hqlFrame(Math.min(.05, (now - HQL.lt) / 1000)); HQL.lt = now; };
    HQL.raf = requestAnimationFrame(loop);
    try { typeof SFX === 'function' && SFX('ui'); } catch (e) {}
    return G;
  }
  function hqlKey(e) {
    const G = HQL.game; if (!G) return; if (e.key === 'Escape' && e.type === 'keydown') { hqlClose(); return; }
    if (G.key && !HQL.res) { if (G.key(e.code, e.type === 'keydown', e.repeat) !== false) e.preventDefault(); }
  }
  function hqlFit() {
    const cv = HQL.cv; if (!cv) return; const cab = cv.parentElement, r = cab.getBoundingClientRect();
    const sc = Math.max(.2, Math.min((r.width - 16) / HQL.W, (r.height - 16) / HQL.H)); HQL.sc = sc; HQL.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = Math.round(HQL.W * sc) + 'px'; cv.style.height = Math.round(HQL.H * sc) + 'px';
    cv.width = Math.round(HQL.W * sc * HQL.dpr); cv.height = Math.round(HQL.H * sc * HQL.dpr);
  }
  // one frame: fixed 120 Hz steps, then draw (also called by the test hooks to fast-forward)
  function hqlFrame(dt, noDraw) {
    const G = HQL.game; if (!G) return; HQL.fdt = dt;
    if (!HQL.res) { HQL.acc += dt; let n = 0; while (HQL.acc >= 1 / 120 && n < 12) { HQL.acc -= 1 / 120; n++; G.step(1 / 120); if (G.over) break; } if (n >= 12) HQL.acc = 0; }
    if (!noDraw && HQL.g) { const g = HQL.g, k = HQL.sc * HQL.dpr; g.setTransform(k, 0, 0, k, 0, 0); G.draw(g); }
    hqlHud(); if (G.over && !HQL.res) hqlResult(G);
  }
  function hqlHud(force) {
    const G = HQL.game; if (!G) return; const a = `${G.score | 0}`, b = G.hud ? G.hud() : '';
    if (force || a !== HQL.h0 || b !== HQL.h1) { HQL.h0 = a; HQL.h1 = b; const s0 = document.getElementById('hqlS0'), s1 = document.getElementById('hqlS1');
      if (s0) s0.innerHTML = `${hqlE(a)}<i>${hqlE(G.sLabel || 'SCORE')}</i>`; if (s1) s1.innerHTML = `${hqlE(b)}<i>${hqlE(G.hLabel || 'BEST')}</i>`; }
  }
  // the end of a round: best, rewards, play again
  function hqlResult(G) {
    HQL.res = true; const r = G.result ? G.result() : { score: G.score }; const a = hqlA();
    const old = G.getBest ? G.getBest() : 0, better = G.lowBest ? r.score > 0 && (!old || r.score < old) : r.score > old;
    if (better && r.score > 0 && G.setBest) G.setBest(r.score);
    let xp = r.noXp ? 0 : hqlXP(Math.round(Math.min(30, 4 + (r.xp != null ? r.xp : r.score / 4)) + (better ? 10 : 0)));
    if (better && r.score > 0 && !r.noMat && Math.random() < .5) { const m = ['wood', 'scrap', 'fabric', 'elec'][Math.floor(Math.random() * 4)]; if (hqlMat(m, 1, 'mission')) r.lines = (r.lines || []).concat(`+1 ${hqlMatN(m)}`); }
    if (G.ev) hqlTrack(G.ev, 1, { score: r.score, id: G.name }); if (G.ev2 && r.ev2) hqlTrack(G.ev2, r.ev2);
    hqlSave(); hqlSnd(better ? 'win' : 'buzz');
    const el = document.createElement('div'); el.className = 'hql-res';
    el.innerHTML = `<div class="hql-card"><h2>${hqlE(r.title || 'TIME!')}</h2><div class="big">${hqlE(r.show || r.score)}</div>${better && r.score > 0 ? '<div class="nb">NEW BEST!</div>' : `<p>Best: <b>${hqlE(G.getBest ? G.getBest() : 0)}</b></p>`}
      ${(r.lines || []).map(l => `<p>${hqlE(l)}</p>`).join('')}${xp ? `<p><b style="color:#a6ea5c">+${xp} XP</b></p>` : ''}
      <div class="hql-row"><button class="u-btn" data-q>EXIT</button><button class="u-btn pri" data-r>${hqlE(r.again || 'PLAY AGAIN')}</button></div></div>`;
    el.querySelector('[data-q]').onclick = hqlClose;
    el.querySelector('[data-r]').onclick = () => { el.remove(); HQL.res = false; G.init(); hqlHud(true); hqlSnd('tap'); };
    HQL.cv.parentElement.appendChild(el);
  }
  // floating score pops, shared by the games
  const hqlPop = (G, x, y, s, c = '#ffd23f', big) => G.pops.push({ x, y, s, c, t: 0, big });
  function hqlPops(g, G, dt) {
    for (let i = G.pops.length - 1; i >= 0; i--) { const p = G.pops[i]; if (dt) p.t += dt; if (p.t > 1.1) { G.pops.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, 2.2 - p.t * 2); hqlTxt(g, p.s, p.x, p.y - p.t * 40, p.big ? 30 : 20, p.c); g.globalAlpha = 1; }
  }
  function hqlTxt(g, s, x, y, sz, col, al = 'center', st = 5) {
    g.font = `${sz}px 'Lilita One','Arial Black',sans-serif`; g.textAlign = al; g.textBaseline = 'middle';
    if (st) { g.lineJoin = 'round'; g.lineWidth = st; g.strokeStyle = '#0e1014'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y);
  }
  function hqlRR(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const hqlBestA = k => ({ getBest: () => hqlA().arcade[k] || 0, setBest: v => { hqlA().arcade[k] = v; } });

  /* ================= HOOPS: swipe up to shoot, real arcs, rim and backboard bounces, a 45-second round ================= */
  function hqlHoops() {
    const RIM = { y: 3.05, z: 6, r: .23 }, BR = .12, BD = { z: 6.4, w: .9, y0: 2.88, y1: 3.95 }, C = { y: 1.75, z: -1.7, f: 860, hz: 380 }, X0 = 0, Y0 = 1.15, Z0 = 1;
    const G = { W: 360, H: 640, name: 'hoops', title: 'Hoops', sub: 'Swipe up to shoot · 45 seconds', cab: '#3a2a1c', hint: 'Swipe up from the ball. Longer swipe = more power. Make three in a row for fire!', ev: 'hoops', pops: [] };
    G.getBest = () => hqlA().hoops || 0; G.setBest = v => { hqlA().hoops = v; };
    G.hud = () => G.time > 0 ? Math.ceil(G.time) + 's' : '0s'; G.hLabel = 'TIME';
    const P = (x, y, z) => { const k = C.f / Math.max(.3, z - C.z); return [180 + x * k, C.hz - (y - C.y) * k, k]; };
    const nb = () => { G.b = { x: X0, y: Y0, z: Z0, vx: 0, vy: 0, vz: 0, st: 'ready', t: 0, rim: 0, sc: 0, bo: 0, rot: 0 }; };
    G.init = () => { Object.assign(G, { score: 0, time: 45, streak: 0, made: 0, shots: 0, over: false, hx: 0, t: 0, net: 0, pops: [], sw: null, best: G.getBest(), fire: 0 }); nb(); };
    // a shot from a swipe: up length L (px) and sideways drift; power is forgiving near the sweet spot
    G.shoot = (L, dx) => {
      const b = G.b; if (b.st !== 'ready') return false;
      let e = hqlCl((L - 220) / 220, -1, 1.3); if (Math.abs(e) < .14) e *= .45;
      const s = 8.43 * (1 + .21 * e), vz = s * .616, vy = s * .788, T = (RIM.z - Z0) / vz;
      const aim = hqlCl(dx / Math.max(60, L), -.8, .8) * 4.2, tx = aim * .7 + G.hx * .3 + (Math.abs(aim - G.hx) < .35 ? (G.hx - aim) * .6 : 0);
      Object.assign(b, { vx: tx / T, vy, vz, st: 'fly', t: 0 }); G.shots++; hqlSnd('throw'); return true;
    };
    const miss = () => { if (!G.b.sc) { G.streak = 0; G.fire = 0; } G.b.st = 'gone'; G.b.t = 0; };
    G.step = h => {
      G.t += h; if (G.time > 0) { G.time -= h; if (G.time <= 0) { G.time = 0; if (G.b.st !== 'fly') G.over = true; } } else if (G.b.st !== 'fly') G.over = true;
      if (G.score >= 14) G.hx = Math.sin(G.t * (G.score >= 40 ? 1.3 : .8)) * (G.score >= 40 ? .75 : .5);
      G.net = Math.max(0, G.net - h * 1.5);
      const b = G.b; b.t += h;
      if (b.st === 'gone' && b.t > .45) nb();
      if (b.st !== 'fly') return;
      const py = b.y, pz = b.z; b.vy -= 9.8 * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.rot += b.vz * h * 3;
      // the rim: a circle; the ball bounces off the nearest point of it
      const dx = b.x - G.hx, dz = b.z - RIM.z, hd = Math.hypot(dx, dz) || 1e-6, px = G.hx + dx / hd * RIM.r, pz2 = RIM.z + dz / hd * RIM.r;
      let nx = b.x - px, ny = b.y - RIM.y, nz = b.z - pz2; const d = Math.hypot(nx, ny, nz);
      if (d < BR + .012) { nx /= d; ny /= d; nz /= d; const vn = b.vx * nx + b.vy * ny + b.vz * nz;
        if (vn < 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; b.vz -= 1.55 * vn * nz; b.vx *= .92; b.vz *= .92; if (!b.rimT || b.t - b.rimT > .08) hqlSnd('rim', Math.min(1, -vn / 3)); b.rimT = b.t; b.rim++; }
        const k = BR + .012 - d; b.x += nx * k; b.y += ny * k; b.z += nz * k; }
      // the backboard
      if (b.vz > 0 && b.z + BR > BD.z && pz + BR <= BD.z + .02 && Math.abs(b.x - G.hx) < BD.w && b.y > BD.y0 && b.y < BD.y1) { b.z = BD.z - BR; b.vz *= -.55; b.vx *= .8; b.bank = 1; hqlSnd('board'); }
      // through the hoop, from above
      if (!b.sc && py > RIM.y && b.y <= RIM.y && Math.hypot(b.x - G.hx, b.z - RIM.z) < RIM.r - .02) {
        b.sc = 1; G.made++; G.streak++; const sw = !b.rim && !b.bank; let pts = 2 + (G.streak >= 3 ? 1 : 0) + (G.streak >= 6 ? 1 : 0) + (sw ? 1 : 0); if (G.time <= 10 && G.time > 0) pts *= 2;
        G.score += pts; G.net = 1; G.fire = G.streak >= 3 ? 1 : 0; const [sx, sy] = P(G.hx, RIM.y, RIM.z);
        hqlPop(G, sx, sy - 40, '+' + pts, G.fire ? '#ff7a2a' : '#ffd23f', true); if (sw) hqlPop(G, sx, sy - 80, 'SWISH!', '#8fd8ff'); else if (b.bank) hqlPop(G, sx, sy - 80, 'BANK!', '#c8a0ff');
        if (G.streak >= 3) hqlPop(G, sx, sy + 40, 'STREAK x' + G.streak, '#ff7a2a'); hqlSnd(sw ? 'swish' : 'score'); if (G.streak === 3) hqlSnd('big');
      }
      if (b.sc && b.y < RIM.y && b.y > RIM.y - .45 && Math.hypot(b.x - G.hx, b.z - RIM.z) < RIM.r) { b.vx *= .96; b.vz *= .96; b.vy *= .985; }
      if (b.y < BR) { b.y = BR; if (b.vy < -1) hqlSnd('bounce', Math.min(1, -b.vy / 6)); b.vy = -b.vy * .58; b.vx *= .8; b.vz *= .8; b.bo++; if (b.bo >= 2 || b.sc) miss(); }
      if (b.t > 3.6 || b.z > 9 || b.z < -1) miss();
    };
    G.down = (x, y) => { if (G.b.st === 'ready') G.sw = { x, y, t: G.t, pts: [[x, y, G.t]] }; };
    G.move = (x, y) => { if (G.sw) { G.sw.pts.push([x, y, G.t]); if (G.sw.pts.length > 30) G.sw.pts.shift(); } };
    G.up = (x, y) => { const s = G.sw; G.sw = null; if (!s || G.time <= 0) return; const L = s.y - y; if (L > 35) G.shoot(L, x - s.x); };
    G.key = (c, on) => { if (on && c === 'Space') G.shoot(220, G.hx * 52); };
    G.draw = g => {
      const W = 360, H = 640, b = G.b;
      // the gym: wall, light strips, wooden floor in perspective, the key
      let gr = g.createLinearGradient(0, 0, 0, C.hz); gr.addColorStop(0, '#26324a'); gr.addColorStop(1, '#3d4d68'); g.fillStyle = gr; g.fillRect(0, 0, W, C.hz + 2);
      g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 6; i++) g.fillRect(i * 64 + 10, 0, 30, C.hz);
      g.fillStyle = '#ffe9a8'; for (let i = 0; i < 3; i++) { hqlRR(g, 40 + i * 110, 14, 60, 8, 4); g.fill(); }
      const fl = P(0, 0, 9)[1]; gr = g.createLinearGradient(0, fl, 0, H); gr.addColorStop(0, '#a8703f'); gr.addColorStop(1, '#d49a5c'); g.fillStyle = gr; g.fillRect(0, fl, W, H - fl);
      g.strokeStyle = 'rgba(80,45,20,.35)'; g.lineWidth = 1; for (let i = -8; i <= 8; i++) { const a = P(i * .5, 0, 9), c = P(i * .5, 0, -1.2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); }
      g.strokeStyle = '#f4f0e6'; g.lineWidth = 3; const ln = pts => { g.beginPath(); pts.forEach((q, i) => { const s = P(q[0], 0, q[1]); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.stroke(); };
      ln([[-.9, 6.6], [-.9, 3.4], [.9, 3.4], [.9, 6.6]]); { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, s = P(Math.cos(a) * .9, 0, 3.4 - Math.sin(a) * .9); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); } g.stroke(); }
      g.fillStyle = 'rgba(200,40,40,.35)'; { const a = P(-.9, 0, 6.6), c = P(.9, 0, 3.4); g.fillRect(a[0], a[1], c[0] - a[0], c[1] - a[1]); }
      // the pole and the backboard
      const hx = G.hx, bt = P(hx, BD.y1, BD.z), bb = P(hx, BD.y0, BD.z), bk = bt[2];
      g.fillStyle = '#2a2e38'; { const p0 = P(hx, 0, BD.z + .9), p1 = P(hx, BD.y0, BD.z + .9); g.fillRect(p0[0] - 5, p1[1], 10, p0[1] - p1[1]); }
      g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#0e1014'; g.lineWidth = 3; hqlRR(g, bt[0] - BD.w * bk, bt[1], BD.w * 2 * bk, bb[1] - bt[1], 4); g.fill(); g.stroke();
      g.strokeStyle = '#e8383d'; g.lineWidth = 3; { const a = P(hx - .3, RIM.y + .45, BD.z), c = P(hx + .3, RIM.y + .02, BD.z); g.strokeRect(a[0], a[1], c[0] - a[0], c[1] - a[1]); }
      // rim and net: the back half first, the ball, then the front half
      const ring = (y, r, back, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = (back ? 0 : Math.PI) + Math.PI * i / 20, s = P(hx + Math.cos(a) * r, y, RIM.z + Math.sin(a) * r); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); } g.stroke(); };
      const net = back => { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; const sway = Math.sin(G.t * 30) * G.net * .05;
        for (let i = 0; i < 12; i++) { const a = Math.PI * 2 * i / 12, z = Math.sin(a); if ((z > 0) !== back) continue; const s0 = P(hx + Math.cos(a) * RIM.r, RIM.y, RIM.z + z * RIM.r), s1 = P(hx + Math.cos(a + .5) * RIM.r * .55 + sway, RIM.y - .42 + G.net * .08, RIM.z + Math.sin(a + .5) * RIM.r * .55);
          g.beginPath(); g.moveTo(s0[0], s0[1]); g.lineTo(s1[0], s1[1]); g.stroke(); }
        for (const yy of [.14, .28]) ring(RIM.y - yy, RIM.r * (1 - yy * 1.4), back, 'rgba(255,255,255,.7)', 1.2); };
      const ball = () => {
        const [sx, sy, k] = P(b.x, b.y, b.z), r = BR * k, sh = P(b.x, 0, b.z);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(sh[0], sh[1], r * .9, r * .3, 0, 0, Math.PI * 2); g.fill();
        if (G.fire) { g.fillStyle = 'rgba(255,120,30,.5)'; g.beginPath(); g.arc(sx, sy + r * .3, r * 1.45, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,210,60,.55)'; g.beginPath(); g.arc(sx, sy + r * .4, r * 1.15, 0, Math.PI * 2); g.fill(); }
        g.save(); g.translate(sx, sy); g.rotate(b.rot); g.fillStyle = '#f07a24'; g.strokeStyle = '#0e1014'; g.lineWidth = Math.max(2, r * .12); g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
        g.lineWidth = Math.max(1, r * .07); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.beginPath(); g.arc(-r * 1.25, 0, r * .85, -.9, .9); g.stroke(); g.beginPath(); g.arc(r * 1.25, 0, r * .85, Math.PI - .9, Math.PI + .9); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(-r * .35, -r * .4, r * .3, 0, Math.PI * 2); g.fill(); g.restore();
      };
      const behind = b.z > RIM.z;
      net(true); ring(RIM.y, RIM.r, true, '#e8541c', 4);
      if (behind) ball();
      net(false); ring(RIM.y, RIM.r, false, '#ff6a2a', 5);
      if (!behind) ball();
      // swipe trail and the first-shot hint
      if (G.sw && G.sw.pts.length > 1) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); G.sw.pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }
      if (!G.shots && b.st === 'ready') { const k = (G.t * .8) % 1, y = 600 - k * 170; g.globalAlpha = 1 - k; g.fillStyle = '#fff'; g.beginPath(); g.arc(180, y, 14, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; hqlTxt(g, 'SWIPE UP', 180, 430, 26, '#fff'); }
      if (G.time <= 10 && G.time > 0) hqlTxt(g, 'DOUBLE POINTS!', 180, 70, 22, '#ff7a2a');
      if (G.streak >= 2) hqlTxt(g, 'STREAK ' + G.streak, 180, 104, 18, G.fire ? '#ff7a2a' : '#fff');
      hqlPops(g, G, HQL.fdt);
    };
    return G;
  }

  /* ================= THE API ================= */
  const HQL_GAMES = { hoops: hqlHoops };
  function hqActivity(kind, spot) {
    try {
      hqlCss(); const mk = HQL_GAMES[kind];
      if (mk) return hqlGame(mk(spot));
      return null;
    } catch (e) { console.error('[HQ life] activity', kind, e); hqlClose(); return null; }
  }
  // test helpers (only with ?hqtest in the address)
  if (/hqtest/.test(location.search)) window.HQLIFE = {
    act: (k, s) => { hqActivity(k, s); return !!HQL.game; }, game: () => HQL.game, close: hqlClose, a: () => hqlA(),
    run: (sec, draw) => { for (let t = 0; t < sec; t += 1 / 60) hqlFrame(1 / 60, !draw); hqlFrame(0); return HQL.game && { score: HQL.game.score, over: HQL.game.over }; },
    clock: ms => { HQL.clock += ms; return HQL.clock; }, res: () => HQL.res,
  };
