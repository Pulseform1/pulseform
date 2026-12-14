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
  const hqlMatN = id => (HQ_MBY[id] ? HQ_MBY[id].n : id);
  // a furniture gift (the claw machine, rare plants): through CORE when it offers a way, otherwise materials instead
  function hqlGive(id, why) { try { if (typeof hqGive === 'function') return hqGive(id, why) !== false; } catch (e) {} return false; }

  /* ---------- sounds: short synthesised blips on the menu-safe path (the HQ runs on the title state) ---------- */
  function hqlSnd(n, v = 1) {
    try {
      if (typeof auUiOut !== 'function') return; const out = auUiOut(); if (!out) return;
      const t = AU.ctx.currentTime + .004, j = .94 + R() * .12; let life = .5;
      switch (n) {
        case 'tap': auTone('sine', 900 * j, 600, .04, .12 * v, out, t); break;
        case 'throw': auNoise(.14, .12 * v, 'bandpass', 600, 1800, out, t, 1.2); break;
        case 'bounce': auTone('sine', 150 * j, 70, .1, .45 * v, out, t, .002); auNoise(.03, .15 * v, 'lowpass', 900, 300, out, t); break;
        case 'rim': auRing(520 * j, [[1, 1], [2.4, .5], [3.9, .3]], .35, .07 * v, out, t); auTone('sine', 200, 120, .05, .2 * v, out, t); break;
        case 'swish': auNoise(.3, .16 * v, 'highpass', 2500, 5000, out, t, .7, false, .03); break;
        case 'score': [0, 4, 7].forEach((m, i) => auTone('triangle', 523 * Math.pow(2, m / 12), 523 * Math.pow(2, m / 12), .12, .08 * v, out, t + i * .06)); break;
        case 'buzz': auTone('sawtooth', 110, 105, .7, .12 * v, out, t, .01); auTone('square', 165, 160, .7, .05 * v, out, t, .01); life = 1; break;
        case 'bonk': auTone('square', 340 * j, 120, .09, .14 * v, out, t); auRing(1600 * j, [[1, 1], [2.7, .4]], .15, .05 * v, out, t + .02); break;
        case 'pop': auTone('sine', 300 * j, 900, .06, .12 * v, out, t); break;
        case 'coin': auRing(1975 * j, [[1, 1], [2.01, .35]], .2, .07 * v, out, t); auRing(2637 * j, [[1, 1]], .3, .07 * v, out, t + .07); break;
        case 'crash': auNoise(.35, .4 * v, 'lowpass', 2400, 200, out, t, .7, true); auTone('sine', 90, 40, .3, .5 * v, out, t); life = .8; break;
        case 'flip': auNoise(.03, .25 * v, 'bandpass', 1400, 900, out, t, 2); auTone('sine', 220, 120, .05, .2 * v, out, t); break;
        case 'bump': auTone('square', 660 * j, 330, .08, .08 * v, out, t); auRing(1320 * j, [[1, 1], [1.5, .5]], .2, .05 * v, out, t); break;
        case 'clack': auNoise(.015, .5 * v, 'bandpass', 3200 * j, 2800, out, t, 3); auRing(2400 * j, [[1, 1], [2.3, .3]], .05, .06 * v, out, t); break;
        case 'pocket': auTone('sine', 200, 80, .18, .4 * v, out, t); auNoise(.12, .15 * v, 'lowpass', 600, 200, out, t + .05, .7, true); break;
        case 'claw': auTone('sawtooth', 90, 95, .5, .03 * v, out, t, .05); break;
        case 'win': [0, 4, 7, 12, 16].forEach((m, i) => auTone('triangle', 659 * Math.pow(2, m / 12), 659 * Math.pow(2, m / 12), .18, .08 * v, out, t + i * .08)); life = 1.2; break;
        case 'lose': [0, -3, -6].forEach((m, i) => auTone('triangle', 330 * Math.pow(2, m / 12), 320 * Math.pow(2, m / 12), .2, .08 * v, out, t + i * .14)); life = 1; break;
        case 'water': auNoise(.6, .12 * v, 'bandpass', 1800, 3200, out, t, .9, false, .1); break;
        case 'plant': auNoise(.1, .2 * v, 'lowpass', 600, 200, out, t, .7, true); auTone('sine', 440, 660, .1, .05 * v, out, t + .1); break;
      }
      if (typeof uiVoice === 'function') uiVoice(life);
    } catch (e) {}
  }

  /* ---------- the look (built on the menu tokens in 84-home.js) ---------- */
  const HQL_CSS = `.hql{position:fixed;inset:0;z-index:62;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 0,#272c38,#0e1014 70%);padding:calc(6px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));touch-action:none;user-select:none;-webkit-user-select:none}.hql-top{display:flex;align-items:center;gap:8px;min-height:48px}.hql-x{flex:none;width:46px;height:46px;display:grid;place-items:center;border:var(--u-bd);border-radius:var(--u-r2);background:var(--u-red);box-shadow:var(--u-sh1);color:#fff;font-size:22px;cursor:pointer;padding:0}.hql-t{flex:1;min-width:0;font:400 var(--u-f4)/1 var(--u-fh);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}.hql-t small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow:hidden;margin-top:3px;font:800 var(--u-f1)/1.15 var(--u-fb);letter-spacing:.06em;text-transform:uppercase;color:var(--u-sub);-webkit-text-stroke:0}.hql-chip{flex:none;display:flex;flex-direction:column;align-items:center;min-width:56px;padding:3px 9px;border:var(--u-bd);border-radius:var(--u-r2);background:var(--u-bg1);font:400 var(--u-f4)/1 var(--u-fh);color:#fff;font-variant-numeric:tabular-nums}.hql-chip i{font:800 9px/1.2 var(--u-fb);font-style:normal;letter-spacing:.08em;color:var(--u-sub)}.hql-chip.g{color:var(--u-gold)}.hql-cab{position:relative;flex:1;min-height:0;margin-top:6px;display:grid;place-items:center;border:var(--u-bd);border-radius:var(--u-r4);background:var(--cab,#1a1d25);box-shadow:var(--u-sh3),inset 0 0 0 4px rgba(255,255,255,.06);padding:8px;overflow:hidden}.hql-cab canvas{display:block;border-radius:12px;box-shadow:0 0 0 3px var(--u-ink);touch-action:none}.hql-hint{min-height:20px;margin-top:6px;text-align:center;font:800 var(--u-f2)/1.3 var(--u-fb);color:var(--u-sub)}.hql-res{position:absolute;inset:0;display:grid;place-items:center;background:rgba(10,11,15,.72);z-index:3}.hql-card{width:min(330px,92%);background:var(--u-bg1);border:var(--u-bd);border-radius:var(--u-r4);box-shadow:var(--u-sh3);padding:16px;text-align:center;animation:uIn .25s ease-out}.hql-card h2{margin:0 0 6px;font:400 var(--u-f6)/1 var(--u-fh);color:#fff;-webkit-text-stroke:5px var(--u-ink);paint-order:stroke fill}.hql-card .hql-big{font:400 54px/1 var(--u-fh);color:var(--u-gold);-webkit-text-stroke:5px var(--u-ink);paint-order:stroke fill}.hql-card p{margin:6px 0;font:800 var(--u-f2)/1.35 var(--u-fb);color:var(--u-sub)}.hql-card p b{color:#fff}.hql-card .nb{display:inline-block;margin:4px 0;padding:4px 10px;border-radius:999px;background:var(--u-gold);color:var(--u-ink);font:400 var(--u-f3)/1 var(--u-fh);animation:uPulse 1s infinite}.hql-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}.hql-body{flex:1;min-height:0;overflow:auto;margin-top:8px;padding:2px 2px 16px;-webkit-overflow-scrolling:touch;touch-action:pan-y}.hql-dlg{position:fixed;inset:0;z-index:63;display:grid;place-items:end center;background:rgba(10,11,15,.55);padding:12px calc(10px + env(safe-area-inset-right)) calc(12px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left))}.hql-dlg .hql-card{width:min(440px,100%);max-height:86vh;overflow:auto;text-align:left;padding:14px}.hql-who{display:flex;gap:12px;align-items:center}.hql-who canvas{flex:none;border-radius:14px;border:var(--u-bd);background:#2e3340}.hql-who .n{font:400 var(--u-f5)/1 var(--u-fh);color:#fff;-webkit-text-stroke:4px var(--u-ink);paint-order:stroke fill}.hql-say{position:relative;margin:12px 0 8px;padding:10px 12px;border-radius:14px;background:#fff;color:#14161c;font:800 var(--u-f3)/1.3 var(--u-fb)}.hql-say:before{content:'';position:absolute;left:22px;top:-9px;border:9px solid transparent;border-top:0;border-bottom-color:#fff}.hql-sec{margin-top:8px;padding:9px 10px;border:2px solid var(--u-ink);border-radius:var(--u-r2);background:var(--u-bg2)}.hql-sec h4{margin:0 0 4px;font:400 var(--u-f3)/1.1 var(--u-fh);color:var(--c,var(--u-gold))}.hql-sec div{font:700 var(--u-f2)/1.35 var(--u-fb);color:#dfe3ea}.hql-sec .u-btn{margin-top:8px}.hql-bar{height:8px;border-radius:4px;background:var(--u-ink);overflow:hidden;margin-top:6px}.hql-bar u{display:block;height:100%;background:var(--u-gold)}.hql-bub{position:fixed;z-index:30;left:0;top:0;max-width:150px;padding:4px 8px;border:2px solid var(--u-ink);border-radius:10px;background:#fff;color:#14161c;font:800 12px/1.2 Nunito,system-ui,sans-serif;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:translate(-50%,-100%);transition:opacity .25s;box-shadow:0 2px 0 var(--u-ink)}.hql-bub:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:var(--u-ink)}.hql-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.hql-plot{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px;border:var(--u-bd);border-radius:var(--u-r3);background:var(--u-bg2);box-shadow:var(--u-sh1)}.hql-plot canvas{width:120px;height:110px}.hql-plot b{font:400 var(--u-f3)/1 var(--u-fh)}.hql-plot span{font:700 var(--u-f1)/1.2 var(--u-fb);color:var(--u-sub);text-align:center}.hql-plot .hql-row{margin-top:2px;gap:6px}.hql-plot .u-btn{padding:6px 10px;font-size:14px}.hql-seeds{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.hql-scr{position:relative;border:6px solid #23262d;border-radius:18px;background:#06110b;box-shadow:var(--u-sh3),inset 0 0 40px rgba(60,255,140,.08);padding:12px;color:#8dffb0;font:700 13px/1.35 ui-monospace,Menlo,Consolas,monospace;overflow:hidden}.hql-scr:after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 3px)}.hql-scr h3{margin:12px 0 6px;font:400 18px/1 var(--u-fh);letter-spacing:.06em;color:#c8ffd8;text-shadow:0 0 8px rgba(80,255,150,.6)}.hql-scr h3:first-child{margin-top:0}.hql-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 14px}.hql-st div{display:flex;justify-content:space-between;gap:8px;border-bottom:1px dashed rgba(141,255,176,.18);padding:2px 0}.hql-st b{color:#fff;text-shadow:0 0 6px rgba(141,255,176,.7)}.hql-songs{display:flex;flex-direction:column;gap:8px;margin-top:10px}.hql-song{display:flex;align-items:center;gap:10px;padding:10px 12px;border:var(--u-bd);border-radius:var(--u-r3);background:var(--u-bg2);box-shadow:var(--u-sh1);color:#fff;font:400 var(--u-f3)/1.1 var(--u-fh);cursor:pointer;text-align:left}.hql-song small{display:block;font:700 var(--u-f1)/1.2 var(--u-fb);color:var(--u-sub)}.hql-song.on{background:var(--u-gold);color:var(--u-ink)}.hql-song.on small{color:#4a3a10}`;
  function hqlCss() { if (document.getElementById('hqlCss')) return; const s = document.createElement('style'); s.id = 'hqlCss'; s.textContent = HQL_CSS; document.head.appendChild(s); }
  const hqlIC = n => IC(n);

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
  function hqlShell(title, sub, cab, nc) {
    hqlCss(); if (HQL.pan) hqlClose();
    const p = document.createElement('div'); p.className = 'hql u-ui'; p.id = 'hqlPan';
    p.innerHTML = `<div class="hql-top"><button class="hql-x" data-x aria-label="Exit">${hqlIC('close') || 'X'}</button><div class="hql-t">${hqlE(title)}<small>${hqlE(sub || '')}</small></div>${nc ? '' : '<div class="hql-chip" id="hqlS0"></div><div class="hql-chip g" id="hqlS1"></div>'}</div>`;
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
    const cv = HQL.cv; if (!cv) return; const cab = cv.parentElement;
    const sc = Math.max(.2, Math.min((cab.clientWidth - 20) / HQL.W, (cab.clientHeight - 20) / HQL.H)); HQL.sc = sc; HQL.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = Math.round(HQL.W * sc) + 'px'; cv.style.height = Math.round(HQL.H * sc) + 'px';
    cv.width = Math.round(HQL.W * sc * HQL.dpr); cv.height = Math.round(HQL.H * sc * HQL.dpr);
  }
  // one frame: fixed 120 Hz steps, then draw (also called by the test hooks to fast-forward)
  function hqlFrame(dt, noDraw) {
    const G = HQL.game; if (!G) return; HQL.fdt = dt; if (G.pops && !HQL.res) for (const p of G.pops) p.t += dt;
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
    if (better && r.score > 0 && !r.noMat && R() < .5) { const m = ['wood', 'scrap', 'fabric', 'elec'][Math.floor(R() * 4)]; if (hqlMat(m, 1, 'mission')) r.lines = (r.lines || []).concat(`+1 ${hqlMatN(m)}`); }
    if (G.ev) hqlTrack(G.ev, 1, { score: r.score, id: G.name }); if (G.ev2 && r.ev2) hqlTrack(G.ev2, r.ev2);
    hqlSave(); hqlSnd(better ? 'win' : 'buzz');
    const el = document.createElement('div'); el.className = 'hql-res';
    el.innerHTML = `<div class="hql-card"><h2>${hqlE(r.title || 'TIME!')}</h2><div class="hql-big">${hqlE(r.show || r.score)}</div>${better && r.score > 0 ? '<div class="nb">NEW BEST!</div>' : `<p>Best: <b>${hqlE(G.getBest ? G.getBest() : 0)}</b></p>`}
      ${(r.lines || []).map(l => `<p>${hqlE(l)}</p>`).join('')}${xp ? `<p><b style="color:#a6ea5c">+${xp} XP</b></p>` : ''}
      <div class="hql-row"><button class="u-btn" data-q>EXIT</button><button class="u-btn pri" data-r>${hqlE(r.again || 'PLAY AGAIN')}</button></div></div>`;
    el.querySelector('[data-q]').onclick = hqlClose;
    el.querySelector('[data-r]').onclick = () => { el.remove(); HQL.res = false; G.init(); hqlHud(true); hqlSnd('tap'); };
    HQL.cv.parentElement.appendChild(el);
  }
  // floating score pops, shared by the games
  const hqlPop = (G, x, y, s, c = '#ffd23f', big) => G.pops.push({ x, y, s, c, t: 0, big });
  function hqlPops(g, G, dt) {
    for (let i = G.pops.length - 1; i >= 0; i--) { const p = G.pops[i]; if (p.t > 1.1) { G.pops.splice(i, 1); continue; }
      g.globalAlpha = Math.min(1, 2.2 - p.t * 2); hqlTxt(g, p.s, p.x, p.y - p.t * 40, p.big ? 30 : 20, p.c); g.globalAlpha = 1; }
  }
  function hqlTxt(g, s, x, y, sz, col, al = 'center', st = 5) {
    g.font = `${sz}px 'Lilita One','Arial Black',sans-serif`; g.textAlign = al; g.textBaseline = 'middle';
    if (st) { g.lineJoin = 'round'; g.lineWidth = st; g.strokeStyle = '#0e1014'; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y);
  }
  const hqlO = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); }, hqlK = (g, w) => { g.strokeStyle = '#0e1014'; g.lineWidth = w; };
  function hqlRR(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const hqlBestA = k => ({ getBest: () => hqlA().arcade[k] || 0, setBest: v => { hqlA().arcade[k] = v; } });

  /* ================= HOOPS: swipe up to shoot, real arcs, rim and backboard bounces, a 45-second round ================= */
  function hqlHoops() {
    const RIM = { y: 3.05, z: 6, r: .23 }, BR = .12, BD = { z: 6.4, w: .9, y0: 2.88, y1: 3.95 }, C = { y: 1.75, z: -1.7, f: 860, hz: 380 }, X0 = 0, Y0 = 1.15, Z0 = 1;
    const G = { W: 360, H: 640, name: 'hoops', title: 'Hoops', sub: '45-second shootout', cab: '#3a2a1c', hint: 'Swipe up from the ball. Longer swipe = more power. Make three in a row for fire!', ev: 'hoops', pops: [] };
    G.getBest = () => hqlA().hoops || 0; G.setBest = v => { hqlA().hoops = v; };
    G.hud = () => G.time > 0 ? Math.ceil(G.time) + 's' : '0s'; G.hLabel = 'TIME';
    const P = (x, y, z) => { const k = C.f / Math.max(.3, z - C.z); return [180 + x * k, C.hz - (y - C.y) * k, k]; };
    const nb = () => { G.b = { x: X0, y: Y0, z: Z0, vx: 0, vy: 0, vz: 0, st: 'ready', t: 0, rim: 0, sc: 0, bo: 0, rot: 0 }; };
    G.init = () => { Object.assign(G, { score: 0, time: 45, streak: 0, made: 0, shots: 0, over: false, hx: 0, t: 0, net: 0, pops: [], sw: null, best: G.getBest(), fire: 0 }); nb(); };
    // a shot from a swipe: up length L (px) and sideways drift; power is forgiving near the sweet spot
    G.shoot = (L, dx) => {
      const b = G.b; if (b.st !== 'ready') return false;
      const e = cl((L - 220) / 220, -1, 1.3), ae = Math.abs(e), k = ae < .25 ? .012 * e / .25 : Math.sign(e) * (.012 + (ae - .25) * .22);
      const s = 8.638 * (1 + k + (R() - .5) * .004), vz = s * .4695, vy = s * .8829, T = (RIM.z + .05 - Z0) / vz;
      const fx = G.hxAt(G.t + T), aim = cl(dx / Math.max(60, L), -.8, .8) * 4.2; let err = aim - fx; if (Math.abs(err) < .3) err *= .2; const tx = fx + err;
      Object.assign(b, { vx: tx / T, vy, vz, st: 'fly', t: 0 }); G.shots++; hqlSnd('throw'); return true;
    };
    G.hxAt = t => G.score >= 14 ? Math.sin(t * (G.score >= 40 ? .7 : .45)) * (G.score >= 40 ? .6 : .45) : 0;
    const miss = () => { if (!G.b.sc) { G.streak = 0; G.fire = 0; } G.b.st = 'gone'; G.b.t = 0; };
    G.step = h => {
      G.t += h; if (G.time > 0) { G.time -= h; if (G.time <= 0) { G.time = 0; if (G.b.st !== 'fly') G.over = true; } } else if (G.b.st !== 'fly') G.over = true;
      G.hx = G.hxAt(G.t);
      G.net = Math.max(0, G.net - h * 1.5);
      const b = G.b; b.t += h;
      if (b.st === 'gone' && b.t > .45) nb();
      if (b.st !== 'fly') return;
      const py = b.y, pz = b.z; b.vy -= 9.8 * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.rot += b.vz * h * 3;
      // the rim: a circle; the ball bounces off the nearest point of it
      const dx = b.x - G.hx, dz = b.z - RIM.z, hd = hyp(dx, dz) || 1e-6, px = G.hx + dx / hd * RIM.r, pz2 = RIM.z + dz / hd * RIM.r;
      let nx = b.x - px, ny = b.y - RIM.y, nz = b.z - pz2; const d = hyp(nx, ny, nz);
      if (d < BR + .012) { nx /= d; ny /= d; nz /= d; const vn = b.vx * nx + b.vy * ny + b.vz * nz;
        if (vn < 0) { b.vx -= 1.55 * vn * nx; b.vy -= 1.55 * vn * ny; b.vz -= 1.55 * vn * nz; b.vx *= .92; b.vz *= .92; if (!b.rimT || b.t - b.rimT > .08) hqlSnd('rim', Math.min(1, -vn / 3)); b.rimT = b.t; b.rim++; }
        const k = BR + .012 - d; b.x += nx * k; b.y += ny * k; b.z += nz * k; }
      // the backboard
      if (b.vz > 0 && b.z + BR > BD.z && pz + BR <= BD.z + .02 && Math.abs(b.x - G.hx) < BD.w && b.y > BD.y0 && b.y < BD.y1) { b.z = BD.z - BR; b.vz *= -.55; b.vx *= .8; b.bank = 1; hqlSnd('bounce'); }
      // through the hoop, from above
      if (!b.sc && py > RIM.y && b.y <= RIM.y && hyp(b.x - G.hx, b.z - RIM.z) < RIM.r - .02) {
        b.sc = 1; G.made++; G.streak++; const sw = !b.rim && !b.bank; let pts = 2 + (G.streak >= 3 ? 1 : 0) + (G.streak >= 6 ? 1 : 0) + (sw ? 1 : 0); if (G.time <= 10 && G.time > 0) pts *= 2;
        G.score += pts; G.net = 1; G.fire = G.streak >= 3 ? 1 : 0; const [sx, sy] = P(G.hx, RIM.y, RIM.z);
        hqlPop(G, sx, sy - 40, '+' + pts, G.fire ? '#ff7a2a' : '#ffd23f', true); if (sw) hqlPop(G, sx, sy - 80, 'SWISH!', '#8fd8ff'); else if (b.bank) hqlPop(G, sx, sy - 80, 'BANK!', '#c8a0ff');
        if (G.streak >= 3) hqlPop(G, sx, sy + 40, 'STREAK x' + G.streak, '#ff7a2a'); hqlSnd(sw ? 'swish' : 'score'); if (G.streak === 3) hqlSnd('win');
      }
      if (b.sc && b.y < RIM.y && b.y > RIM.y - .45 && hyp(b.x - G.hx, b.z - RIM.z) < RIM.r) { b.vx *= .96; b.vz *= .96; b.vy *= .985; }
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
      const fl = P(0, 0, 9)[1]; let gr = g.createLinearGradient(0, 0, 0, fl); gr.addColorStop(0, '#26324a'); gr.addColorStop(1, '#46587a'); g.fillStyle = gr; g.fillRect(0, 0, W, fl + 2);
      g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 6; i++) g.fillRect(i * 64 + 10, 0, 30, fl); g.fillStyle = '#2c3446'; g.fillRect(0, fl - 26, W, 26);
      g.fillStyle = '#ffe9a8'; for (let i = 0; i < 3; i++) { hqlRR(g, 40 + i * 110, 14, 60, 8, 4); g.fill(); }
      gr = g.createLinearGradient(0, fl, 0, H); gr.addColorStop(0, '#a8703f'); gr.addColorStop(1, '#d49a5c'); g.fillStyle = gr; g.fillRect(0, fl, W, H - fl);
      g.strokeStyle = 'rgba(80,45,20,.35)'; g.lineWidth = 1; for (let i = -8; i <= 8; i++) { const a = P(i * .5, 0, 9), c = P(i * .5, 0, -1.2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); }
      g.strokeStyle = '#f4f0e6'; g.lineWidth = 3; const ln = pts => { g.beginPath(); pts.forEach((q, i) => { const s = P(q[0], 0, q[1]); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.stroke(); };
      ln([[-.9, 6.6], [-.9, 3.4], [.9, 3.4], [.9, 6.6]]); { g.beginPath(); for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, s = P(Math.cos(a) * .9, 0, 3.4 - Math.sin(a) * .9); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); } g.stroke(); }
      g.fillStyle = 'rgba(200,40,40,.35)'; { const a = P(-.9, 0, 6.6), c = P(.9, 0, 3.4); g.fillRect(a[0], a[1], c[0] - a[0], c[1] - a[1]); }
      // the pole and the backboard
      const hx = G.hx, bt = P(hx, BD.y1, BD.z), bb = P(hx, BD.y0, BD.z), bk = bt[2];
      g.fillStyle = '#2a2e38'; { const p0 = P(hx, 0, BD.z + .9), p1 = P(hx, BD.y0, BD.z + .9); g.fillRect(p0[0] - 5, p1[1], 10, p0[1] - p1[1]); }
      g.fillStyle = 'rgba(255,255,255,.92)'; hqlK(g, 3); hqlRR(g, bt[0] - BD.w * bk, bt[1], BD.w * 2 * bk, bb[1] - bt[1], 4); g.fill(); g.stroke();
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

  /* ================= ARCADE: Zombie Smash (bonk the zombies popping out of graves; never the survivors) ================= */
  function hqlSmash() {
    const G = Object.assign({ W: 360, H: 640, name: 'arcade_zombie', title: 'Zombie Smash', sub: 'Arcade · 45 seconds', cab: '#3b2a5a', hint: 'Tap the zombies as they pop up. Gold ones are worth 5. Never bonk a survivor!', ev: 'arcade', pops: [] }, hqlBestA('arcade_zombie'));
    const HO = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) HO.push({ x: 70 + c * 110, y: 290 + r * 128 });
    G.hud = () => Math.ceil(Math.max(0, G.time)) + 's'; G.hLabel = 'TIME';
    G.init = () => { Object.assign(G, { score: 0, time: 45, combo: 0, over: false, t: 0, next: .6, pops: [], ham: null, hits: 0 }); HO.forEach(h => { h.k = null; }); };
    const spawn = () => {
      const free = HO.filter(h => !h.k); if (!free.length) return; const h = free[Math.floor(R() * free.length)], q = R(), el = 45 - G.time;
      h.k = q < .08 ? 'gold' : q < .22 ? 'pal' : q < .34 && el > 10 ? 'brute' : 'z'; h.hp = h.k === 'brute' ? 2 : 1; h.p = 0; h.st = 'up'; h.life = Math.max(.6, 1.35 - el * .016) * (h.k === 'gold' ? .7 : 1); h.hit = 0; h.v = R();
    };
    G.step = dt => {
      G.t += dt; G.time -= dt; if (G.time <= 0) { G.time = 0; G.over = true; return; }
      if ((G.next -= dt) <= 0) { spawn(); if (G.time < 30 && R() < .35) spawn(); G.next = Math.max(.32, .85 - (45 - G.time) * .012) * (.7 + R() * .6); }
      for (const h of HO) { if (!h.k) continue;
        if (h.st === 'up') { h.p = Math.min(1, h.p + dt * 7); h.life -= dt; if (h.life <= 0) { h.st = 'down'; if (h.k !== 'pal') G.combo = 0; } }
        else { h.p -= dt * (h.st === 'bonk' ? 3 : 6); if (h.p <= 0) h.k = null; } if (h.hit > 0) h.hit -= dt; }
      if (G.ham) { G.ham.t += dt; if (G.ham.t > .18) G.ham = null; }
    };
    G.down = (x, y) => {
      G.ham = { x, y, t: 0 }; let got = null;
      for (const h of HO) if (h.k && h.st === 'up' && h.p > .35 && Math.abs(x - h.x) < 48 && y > h.y - 95 && y < h.y + 22) got = h;
      if (!got) { G.combo = 0; hqlSnd('tap', .5); return; }
      if (got.k === 'pal') { G.score = Math.max(0, G.score - 3); G.combo = 0; got.st = 'down'; hqlPop(G, got.x, got.y - 80, 'OUCH! -3', '#ff5a4a'); hqlSnd('lose', .6); return; }
      got.hp--; got.hit = .15; hqlSnd('bonk');
      if (got.hp > 0) { hqlPop(G, got.x, got.y - 90, 'CLONK', '#cfd5df'); return; }
      G.combo++; G.hits++; const pts = (got.k === 'gold' ? 5 : got.k === 'brute' ? 3 : 1) * (1 + Math.floor(G.combo / 5)); G.score += pts; got.st = 'bonk';
      hqlPop(G, got.x, got.y - 90, '+' + pts, got.k === 'gold' ? '#ffc531' : '#fff', got.k === 'gold'); if (G.combo % 5 === 0) { hqlPop(G, 180, 230, 'COMBO x' + (1 + G.combo / 5), '#ff7a2a', true); hqlSnd('win'); }
    };
    const zomb = (g, h) => {
      const k = h.k, s = k === 'brute' ? 1.18 : 1, up = (1 - Math.pow(1 - Math.max(0, h.p), 3)) * 80, x = h.x, y = h.y + 8 - up, sk = k === 'gold' ? '#ffd23f' : k === 'pal' ? '#f0c8a0' : k === 'brute' ? '#6fa04a' : '#8fc46a';
      g.save(); g.beginPath(); g.rect(x - 60, h.y - 140, 120, 148); g.clip(); g.translate(x, y); g.scale(s, s); if (h.hit > 0) g.translate((R() - .5) * 6, 0);
      g.lineWidth = 3; g.strokeStyle = '#0e1014';
      const arm = (sx) => { g.fillStyle = k === 'pal' ? '#4da3ff' : '#5a6a8a'; g.save(); g.translate(sx * 24, 24); g.rotate(sx * (-.5 + Math.sin(G.t * 8 + h.v * 6) * .2)); hqlRR(g, -7, -34, 14, 38, 6); g.fill(); g.stroke(); g.fillStyle = sk; g.beginPath(); g.arc(0, -36, 8, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore(); };
      arm(-1); arm(1);
      g.fillStyle = k === 'pal' ? '#4da3ff' : k === 'gold' ? '#e0960f' : '#6a5a8a'; hqlRR(g, -26, 18, 52, 40, 10); g.fill(); g.stroke();
      g.fillStyle = sk; g.beginPath(); g.ellipse(0, -6, 28, 30, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      if (k === 'pal') { g.fillStyle = '#ffc531'; g.beginPath(); g.ellipse(0, -26, 30, 14, 0, Math.PI, 0); g.fill(); g.stroke(); hqlTxt(g, '!', 0, -60, 22, '#fff', 'center', 4);
        g.fillStyle = '#14161c'; hqlO(g, -10, -6, 3.5); g.arc(10, -6, 3.5, 0, 7); g.fill(); g.beginPath(); g.arc(0, 6, 8, .2, Math.PI - .2); g.stroke(); }
      else {
        g.fillStyle = k === 'brute' ? '#5a5f68' : '#3a2c22'; g.beginPath(); if (k === 'brute') { g.ellipse(0, -22, 30, 16, 0, Math.PI, 0); g.fill(); g.stroke(); } else { g.moveTo(-26, -14); for (let i = 0; i <= 6; i++) g.lineTo(-26 + i * 8.6, -30 - (i % 2) * 8); g.lineTo(26, -14); g.fill(); }
        const dz = h.st === 'bonk';
        if (dz) { g.strokeStyle = '#14161c'; g.lineWidth = 3; for (const ex of [-10, 10]) { g.beginPath(); g.moveTo(ex - 5, -9); g.lineTo(ex + 5, -1); g.moveTo(ex + 5, -9); g.lineTo(ex - 5, -1); g.stroke(); }
          for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2.1; hqlTxt(g, '*', Math.cos(a) * 26, -40 + Math.sin(a) * 6, 18, '#ffd23f', 'center', 3); } }
        else { g.fillStyle = '#fff'; hqlO(g, -10, -6, 8); g.arc(11, -4, 6, 0, 7); g.fill(); g.lineWidth = 2; g.stroke(); g.fillStyle = '#14161c'; hqlO(g, -9, -5, 3); g.arc(12, -3, 2.5, 0, 7); g.fill(); }
        g.strokeStyle = '#2a3a1a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, 12); g.lineTo(12, 10); g.stroke(); for (let i = -8; i <= 8; i += 6) { g.beginPath(); g.moveTo(i, 7); g.lineTo(i + 1, 15); g.stroke(); }
        if (k === 'gold') { g.fillStyle = 'rgba(255,255,255,.6)'; hqlO(g, -12, -22, 5); g.fill(); }
      }
      g.restore();
    };
    G.draw = g => {
      let gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#1d1640'); gr.addColorStop(.45, '#4a2f6e'); gr.addColorStop(.46, '#2d4a2a'); gr.addColorStop(1, '#1d331b'); g.fillStyle = gr; g.fillRect(0, 0, 360, 640);
      g.fillStyle = '#fff6c8'; hqlO(g, 280, 90, 38); g.fill(); g.fillStyle = '#e8dca0'; hqlO(g, 268, 80, 7); g.arc(292, 104, 5, 0, 7); g.fill();
      g.fillStyle = '#152a14'; g.beginPath(); g.moveTo(0, 300); for (let x = 0; x <= 360; x += 30) g.lineTo(x, 280 - Math.sin(x * .03) * 22); g.lineTo(360, 300); g.fill();
      g.fillStyle = '#0e1014'; g.fillRect(50, 210, 4, 80); g.beginPath(); g.moveTo(52, 210); g.lineTo(30, 190); g.lineTo(36, 186); g.lineTo(52, 200); g.lineTo(70, 180); g.lineTo(76, 186); g.fill();
      hqlTxt(g, 'ZOMBIE SMASH', 160, 60, 38, '#8fc46a', 'center', 7);
      for (const h of HO) {   // row by row: stone, hole, the zombie, the mound in front
        g.fillStyle = '#8a8f9a'; hqlK(g, 3); hqlRR(g, h.x - 22, h.y - 86, 44, 52, 18); g.fill(); g.stroke(); hqlTxt(g, 'RIP', h.x, h.y - 64, 13, '#4a4f5a', 'center', 0);
        g.fillStyle = '#100c08'; g.beginPath(); g.ellipse(h.x, h.y + 6, 44, 14, 0, 0, 7); g.fill();
        if (h.k) zomb(g, h);
        g.fillStyle = '#5a3d24'; hqlK(g, 3); g.beginPath(); g.ellipse(h.x, h.y + 14, 50, 14, 0, 0, Math.PI); g.lineTo(h.x - 50, h.y + 14); g.fill(); g.stroke();
      }
      if (G.ham) { const a = Math.min(1, G.ham.t / .08); g.save(); g.translate(G.ham.x + 30, G.ham.y - 30); g.rotate(-1.1 + a * 1.1); g.fillStyle = '#b07a45'; hqlK(g, 3); g.fillRect(-4, -4, 8, 56); g.strokeRect(-4, -4, 8, 56); g.fillStyle = '#e8383d'; hqlRR(g, -26, -22, 52, 26, 6); g.fill(); g.stroke(); g.restore(); }
      if (G.combo >= 3) hqlTxt(g, 'COMBO ' + G.combo, 180, 200, 20, '#ffd23f');
      if (G.t < 2.5) hqlTxt(g, 'TAP THE ZOMBIES!', 180, 250, 26, '#fff');
      hqlPops(g, G);
    };
    G.holes = () => HO; G.result = () => ({ score: G.score, lines: [`${G.hits} zombies bonked`] });
    return G;
  }

  /* ================= ARCADE: Road Rage (swipe or tap to change lanes; dodge the wrecks, grab the coins) ================= */
  function hqlRacer() {
    const LX = [110, 180, 250], CC = ['#e8383d', '#4da3ff', '#ffd23f', '#7ad957', '#b45cff', '#ff8a3d', '#cfd5df'];
    const G = Object.assign({ W: 360, H: 640, name: 'arcade_racer', title: 'Road Rage', sub: 'Arcade · dodge the traffic', cab: '#5a1f22', hint: 'Swipe left or right (or tap a side, or use the arrow keys) to change lanes.', ev: 'arcade', pops: [] }, hqlBestA('arcade_racer'));
    G.hud = () => '♥'.repeat(Math.max(0, G.hp)); G.hLabel = 'LIVES';
    G.init = () => { Object.assign(G, { score: 0, over: false, t: 0, lane: 1, px: LX[1], sp: 260, dist: 0, hp: 3, inv: 0, objs: [], next: 1, coins: 0, scroll: 0, sw: null, pops: [], deadT: 0 }); };
    G.go = d => { if (G.hp <= 0) return; const l = cl(G.lane + d, 0, 2); if (l !== G.lane) { G.lane = l; hqlSnd('tap'); } };
    G.step = dt => {
      G.t += dt; if (G.hp <= 0) { G.deadT += dt; if (G.deadT > 1.2) G.over = true; return; }
      G.sp = Math.min(640, 260 + G.t * 7); G.dist += G.sp * dt; G.scroll = (G.scroll + G.sp * dt) % 80; G.score = Math.floor(G.dist / 40) + G.coins * 10;
      G.px += (LX[G.lane] - G.px) * Math.min(1, dt * 14); if (G.inv > 0) G.inv -= dt;
      if ((G.next -= dt) <= 0) {
        const q = R(), lane = Math.floor(R() * 3);
        if (q < .62) G.objs.push({ k: R() < .25 ? 'truck' : 'car', lane, y: -80, c: CC[Math.floor(R() * CC.length)], v: .35 + R() * .3 });
        else if (q < .9) for (let i = 0; i < 4; i++) G.objs.push({ k: 'coin', lane, y: -40 - i * 46, v: 0 });
        else G.objs.push({ k: 'barrel', lane, y: -40, v: 0 });
        if (G.t > 25 && R() < .3) G.objs.push({ k: 'car', lane: (lane + 1 + Math.floor(R() * 2)) % 3, y: -160, c: CC[Math.floor(R() * CC.length)], v: .4 });
        G.next = Math.max(.42, 1.1 - G.t * .012) * (.75 + R() * .5);
      }
      for (let i = G.objs.length - 1; i >= 0; i--) {
        const o = G.objs[i]; o.y += G.sp * (1 - o.v) * dt; if (o.y > 720) { G.objs.splice(i, 1); continue; }
        const len = o.k === 'truck' ? 92 : o.k === 'car' ? 58 : 26, x = LX[o.lane];
        if (Math.abs(x - G.px) < (o.k === 'coin' ? 30 : 38) && Math.abs(o.y - 540) < len / 2 + 26) {
          if (o.k === 'coin') { G.coins++; G.objs.splice(i, 1); hqlSnd('coin', .6); hqlPop(G, x, 500, '+10', '#ffc531'); }
          else if (G.inv <= 0) { G.hp--; G.inv = 1.6; hqlSnd('crash'); hqlPop(G, G.px, 480, G.hp > 0 ? 'CRASH!' : 'WRECKED!', '#ff5a4a', true); o.y += 30; }
        }
      }
    };
    G.down = (x, y) => { G.sw = { x, y }; };
    G.up = (x, y) => { const s = G.sw; G.sw = null; if (!s) return; const dx = x - s.x; if (Math.abs(dx) > 28) G.go(dx > 0 ? 1 : -1); else G.go(x < 180 ? -1 : 1); };
    G.key = (c, on) => { if (!on) return; if (c === 'ArrowLeft' || c === 'KeyA') G.go(-1); else if (c === 'ArrowRight' || c === 'KeyD') G.go(1); else return false; };
    const car = (g, x, y, c, len, truck, me) => {
      g.save(); g.translate(x, y); hqlK(g, 3); g.fillStyle = 'rgba(0,0,0,.3)'; hqlRR(g, -20, -len / 2 + 6, 44, len, 10); g.fill();
      g.fillStyle = c; hqlRR(g, -22, -len / 2, 44, len, 10); g.fill(); g.stroke();
      if (truck) { g.fillStyle = '#d9dee6'; hqlRR(g, -20, -len / 2 + 30, 40, len - 34, 4); g.fill(); g.stroke(); g.fillStyle = '#8fd8ff'; hqlRR(g, -16, -len / 2 + 8, 32, 14, 4); g.fill(); g.stroke(); }
      else { g.fillStyle = '#8fd8ff'; hqlRR(g, -16, me ? -len / 2 + 10 : len / 2 - 22, 32, 12, 4); g.fill(); g.stroke(); g.fillStyle = 'rgba(0,0,0,.18)'; hqlRR(g, -16, -8, 32, 20, 5); g.fill(); g.fillStyle = '#8fd8ff'; hqlRR(g, -16, me ? len / 2 - 18 : -len / 2 + 8, 32, 9, 3); g.fill(); g.stroke(); }
      g.fillStyle = me ? '#fff6c8' : '#ff5a4a'; g.fillRect(-18, me ? -len / 2 - 2 : len / 2 - 4, 8, 5); g.fillRect(10, me ? -len / 2 - 2 : len / 2 - 4, 8, 5);
      g.restore();
    };
    G.draw = g => {
      g.fillStyle = '#5a7a3a'; g.fillRect(0, 0, 360, 640); g.fillStyle = '#8a8f9a'; g.fillRect(52, 0, 256, 640);
      g.fillStyle = '#3a3e48'; g.fillRect(70, 0, 220, 640);
      for (let y = -80 + G.scroll; y < 680; y += 80) { g.fillStyle = '#f4f0e6'; g.fillRect(143, y, 4, 40); g.fillRect(213, y, 4, 40); g.fillStyle = '#4a4f5a'; g.fillRect(52, y + 30, 18, 4); g.fillRect(290, y + 30, 18, 4); }
      for (let i = 0; i < 6; i++) { const y = ((i * 140 + G.scroll * 1.75) % 840) - 100, side = i % 2; g.fillStyle = '#2f5a24'; hqlO(g, side ? 334 : 26, y, 20); g.fill(); hqlK(g, 3); g.stroke(); g.fillStyle = '#3f7a2e'; hqlO(g, side ? 330 : 22, y - 4, 10); g.fill(); }
      for (const o of G.objs) { const x = LX[o.lane];
        if (o.k === 'coin') { g.fillStyle = '#ffc531'; hqlK(g, 3); g.beginPath(); g.ellipse(x, o.y, 11 * Math.abs(Math.cos(G.t * 5)) + 3, 12, 0, 0, 7); g.fill(); g.stroke(); }
        else if (o.k === 'barrel') { g.fillStyle = '#e85d0c'; hqlK(g, 3); hqlO(g, x, o.y, 15); g.fill(); g.stroke(); g.strokeStyle = '#ffd23f'; hqlO(g, x, o.y, 8); g.stroke(); }
        else car(g, x, o.y, o.c, o.k === 'truck' ? 92 : 58, o.k === 'truck'); }
      if (G.hp > 0 || G.deadT < .8) if (!(G.inv > 0 && Math.floor(G.t * 12) % 2)) car(g, G.px, 540, '#ffc531', 60, false, true);
      hqlTxt(g, Math.floor(G.dist / 40) + ' m', 180, 30, 20, '#fff'); hqlTxt(g, Math.round(G.sp / 4) + ' km/h', 180, 56, 14, '#cfd5df', 'center', 4);
      if (G.t < 2.5) hqlTxt(g, 'SWIPE TO STEER', 180, 300, 28, '#fff');
      hqlPops(g, G);
    };
    G.result = () => ({ title: 'WRECKED!', score: G.score, lines: [`${Math.floor(G.dist / 40)} m driven · ${G.coins} coins`] });
    return G;
  }

  /* ================= ARCADE: the claw machine (five free tries a day; prizes are materials, rarely a small decoration) ================= */
  function hqlClaw() {
    const FL = 470, TOP = 92, CH = { x0: 22, x1: 92 };
    const POOL = typeof HQ_FURN !== 'undefined' ? HQ_FURN.filter(f => f.p && f.r <= 1 && f.w * f.d <= 2 && ['decor', 'plant', 'light', 'outdoor', 'seat'].includes(f.c) && f.at !== 'out').map(f => f.id) : [];
    const PC = ['#e8383d', '#4da3ff', '#ffd23f', '#7ad957', '#b45cff', '#ff8a3d', '#4dfcff', '#ff4dd2'];
    const G = { W: 360, H: 640, name: 'claw_machine', title: 'Claw Machine', sub: 'Arcade · 5 free tries a day', cab: '#2a4a6a', hint: 'Tap when the claw is right above a prize. Boxes hold decorations, capsules hold materials.', ev: 'arcade', pops: [], sLabel: 'TRIES', hLabel: 'WON TODAY' };
    G.getBest = () => (hqlA().arcade.claw_machine || 0); G.setBest = v => { hqlA().arcade.claw_machine = v; };
    const day = () => { const a = hqlA(); if (!a.claw || a.claw.d !== hqlDay()) a.claw = { d: hqlDay(), n: 5, won: 0 }; return a.claw; };
    G.hud = () => '' + day().won;
    G.init = () => {
      Object.assign(G, { over: false, t: 0, cx: 220, dir: 1, st: 'move', cy: TOP, open: 1, held: null, pops: [], msg: '' });
      G.pr = []; const n = 13; for (let i = 0; i < n; i++) { const box = R() < .3; G.pr.push({ x: 120 + (i % 7) * 31 + (R() - .5) * 8, y: FL - 18 - Math.floor(i / 7) * 30, r: box ? 17 : 15, box, c: PC[i % PC.length], c2: PC[(i * 3 + 1) % PC.length], vy: 0 }); }
      G.score = day().n;
    };
    G.drop = () => { if (G.st !== 'move' || day().n <= 0) return false; day().n--; G.score = day().n; hqlSave(); G.st = 'down'; hqlSnd('claw'); return true; };
    const settle = () => { for (const p of G.pr) if (p !== G.held) { let floor = FL - p.r; for (const q of G.pr) if (q !== p && q !== G.held && Math.abs(q.x - p.x) < p.r + q.r - 6 && q.y > p.y) floor = Math.min(floor, q.y - q.r - p.r + 4); if (p.y < floor) { p.vy += 900 / 120; p.y = Math.min(floor, p.y + p.vy / 120); } else { p.y = floor; p.vy = 0; } } };
    G.step = dt => {
      G.t += dt; settle();
      if (G.st === 'move') { G.cx += G.dir * (95 + (5 - day().n) * 12) * dt; if (G.cx > 330) G.dir = -1; if (G.cx < 118) G.dir = 1; }
      else if (G.st === 'down') { G.cy += 170 * dt; let stop = FL - 26; for (const p of G.pr) if (Math.abs(p.x - G.cx) < p.r) stop = Math.min(stop, p.y - p.r - 18); if (G.cy >= stop) { G.cy = stop; G.st = 'grab'; G.gt = 0; hqlSnd('flip'); } }
      else if (G.st === 'grab') { G.gt += dt; G.open = Math.max(0, 1 - G.gt * 2.5);
        if (G.gt > .45) { let best = null, bd = 1e9; for (const p of G.pr) { const d = Math.abs(p.x - G.cx); if (d < bd && p.y - p.r - 18 - G.cy < 14) { bd = d; best = p; } }
          if (best && bd < (best.box ? 10 : 15)) { G.held = best; G.hold = (1 - bd / (best.box ? 10 : 15)) * (best.box ? .62 : .92) + .05; } G.st = 'up'; } }
      else if (G.st === 'up') { G.cy -= 150 * dt; if (G.held) { G.held.x = G.cx; G.held.y = G.cy + 18 + G.held.r; if (R() < (1 - G.hold) * 1.4 * dt) { G.held.vy = 0; G.held = null; hqlSnd('bounce', .4); hqlPop(G, G.cx, G.cy + 60, 'SO CLOSE!', '#ff8a3d'); } }
        if (G.cy <= TOP) { G.cy = TOP; G.st = G.held ? 'carry' : 'back'; } }
      else if (G.st === 'carry') { G.cx -= 120 * dt; if (G.held) { G.held.x = G.cx; if (R() < (1 - G.hold) * .9 * dt) { G.held = null; hqlSnd('bounce', .4); hqlPop(G, G.cx, 200, 'DROPPED!', '#ff8a3d'); } }
        if (G.cx <= (CH.x0 + CH.x1) / 2) { G.open = 1; if (G.held) { const p = G.held; G.held = null; G.pr.splice(G.pr.indexOf(p), 1); win(p); } G.st = 'back'; } }
      else if (G.st === 'back') { G.open = Math.min(1, G.open + dt * 3); if (G.cx < 220) G.cx += 140 * dt; else { G.st = 'move'; G.dir = 1; } }
    };
    function win(p) {
      const c = day(); c.won++; let txt;
      if (p.box && POOL.length) { const id = POOL[Math.floor(R() * POOL.length)], f = HQ_FBY[id]; if (hqlGive(id, 'claw')) txt = f.n + '!'; else { hqlMat('fabric', 2, 'survivor'); hqlMat('wood', 2, 'survivor'); txt = '+2 Fabric +2 Wood'; } hqlSnd('win'); }
      else { const m = ['wood', 'scrap', 'glass', 'fabric', 'elec', 'mech'][Math.floor(R() * 6)], n = 1 + Math.floor(R() * 2); hqlMat(m, n, 'survivor'); txt = `+${n} ${hqlMatN(m)}`; hqlSnd('score'); }
      G.last = txt; hqlPop(G, 180, 200, 'YOU WON!', '#ffc531', true); hqlPop(G, 180, 240, txt, '#fff'); hqlXP(5); hqlTrack('arcade', 1, { id: 'claw_machine', score: 1 }); hqlSave();
      if (G.pr.length < 6) G.pr.push({ x: 140 + R() * 170, y: 100, r: 15, box: R() < .3, c: PC[Math.floor(R() * 8)], c2: PC[Math.floor(R() * 8)], vy: 0 });
    }
    G.down = () => { if (!G.drop() && day().n <= 0) hqlPop(G, 180, 300, 'NO TRIES LEFT', '#ff5a4a'); };
    G.key = (c, on) => { if (on && (c === 'Space' || c === 'Enter')) G.down(); else return false; };
    const prize = (g, p) => { hqlK(g, 3);
      if (p.box) { g.fillStyle = p.c; hqlRR(g, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2, 4); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(p.x - 3, p.y - p.r, 6, p.r * 2); g.fillRect(p.x - p.r, p.y - 3, p.r * 2, 6); g.beginPath(); g.ellipse(p.x - 6, p.y - p.r - 3, 6, 4, -.5, 0, 7); g.ellipse(p.x + 6, p.y - p.r - 3, 6, 4, .5, 0, 7); g.fill(); g.stroke(); }
      else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, Math.PI, 0); g.fill(); g.fillStyle = p.c2; g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI); g.fill(); hqlO(g, p.x, p.y, p.r); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; hqlO(g, p.x - 5, p.y - 6, 4); g.fill(); } };
    G.draw = g => {
      g.fillStyle = '#16243a'; g.fillRect(0, 0, 360, 640);
      hqlRR(g, 10, 10, 340, 60, 14); g.fillStyle = '#ff4dd2'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#0e1014'; g.stroke(); hqlTxt(g, 'CLAW-O-MATIC', 180, 41, 32, '#fff', 'center', 6);
      for (let i = 0; i < 14; i++) { g.fillStyle = (Math.floor(G.t * 4) + i) % 2 ? '#ffd23f' : '#fff6c8'; hqlO(g, 22 + i * 24, 76, 4); g.fill(); }
      g.fillStyle = '#20344f'; g.fillRect(14, 84, 332, FL - 84 + 6); g.fillStyle = '#2b4466'; g.fillRect(14, FL - 10, 332, 16);
      g.fillStyle = '#0e1014'; g.fillRect(CH.x0, FL - 60, CH.x1 - CH.x0, 66); g.fillStyle = '#ffd23f'; g.fillRect(CH.x0, FL - 64, CH.x1 - CH.x0, 6); hqlTxt(g, 'PRIZE', (CH.x0 + CH.x1) / 2, FL - 30, 14, '#ffd23f', 'center', 3);
      for (const p of G.pr) if (p !== G.held) prize(g, p);
      g.fillStyle = '#8f98a6'; g.fillRect(14, TOP - 14, 332, 8);
      g.strokeStyle = '#cfd5df'; g.lineWidth = 3; g.beginPath(); g.moveTo(G.cx, TOP - 8); g.lineTo(G.cx, G.cy); g.stroke();
      g.fillStyle = '#cfd5df'; hqlK(g, 3); hqlRR(g, G.cx - 14, G.cy - 6, 28, 14, 4); g.fill(); g.stroke();
      if (G.held) prize(g, G.held);
      const o = G.open; g.strokeStyle = '#cfd5df'; g.lineWidth = 5; g.lineCap = 'round';
      for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(G.cx + s * 8, G.cy + 8); g.quadraticCurveTo(G.cx + s * (10 + o * 16) + (s ? 0 : 0), G.cy + 22, G.cx + s * (4 + o * 12), G.cy + 34 - (s ? 0 : 4)); g.stroke(); }
      g.lineCap = 'butt';
      g.fillStyle = 'rgba(180,230,255,.08)'; g.fillRect(14, 84, 332, FL - 84); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(40, 84); g.lineTo(80, 84); g.lineTo(30, FL); g.lineTo(14, FL); g.fill();
      // the control panel
      g.fillStyle = '#2a3a52'; g.fillRect(0, FL + 14, 360, 640 - FL); hqlK(g, 4); g.strokeRect(0, FL + 14, 360, 4);
      const c = day(), live = G.st === 'move' && c.n > 0; g.fillStyle = live ? (Math.floor(G.t * 3) % 2 ? '#e8383d' : '#ff5a5a') : '#5a2a2a'; hqlO(g, 180, 560, 42); g.fill(); g.lineWidth = 4; g.stroke(); hqlTxt(g, 'DROP', 180, 560, 24, '#fff');
      hqlTxt(g, `TRIES ${c.n}/5`, 70, 560, 18, c.n ? '#ffd23f' : '#ff5a4a'); hqlTxt(g, c.n ? 'FREE' : 'TOMORROW', 290, 560, 16, '#cfd5df');
      if (!c.n && G.st === 'move') hqlTxt(g, 'Come back tomorrow for 5 more tries', 180, 300, 16, '#fff');
      hqlPops(g, G);
    };
    return G;
  }

  /* ================= ARCADE: pinball (two flippers, bumpers, slingshots, rollover lanes, three balls) ================= */
  function hqlPinball() {
    const R = 9, GR = 760, WALLS = [], BUMP = [{ x: 120, y: 236, r: 22 }, { x: 222, y: 236, r: 22 }, { x: 171, y: 306, r: 22 }], ROLL = [{ x: 124, y: 162 }, { x: 171, y: 150 }, { x: 218, y: 162 }];
    const seg = (x1, y1, x2, y2, k = 0, kind = 'w') => WALLS.push({ x1, y1, x2, y2, k, kind });
    seg(20, 640, 20, 150); for (let i = 0; i < 12; i++) { const a0 = Math.PI + Math.PI * i / 12, a1 = Math.PI + Math.PI * (i + 1) / 12; seg(180 + Math.cos(a0) * 160, 150 + Math.sin(a0) * 130, 180 + Math.cos(a1) * 160, 150 + Math.sin(a1) * 130); }
    seg(340, 150, 340, 640); seg(312, 640, 312, 230);
    seg(20, 470, 98, 548); seg(312, 470, 236, 548);              // the outlane guides down to the flippers
    seg(54, 400, 54, 456); seg(54, 456, 92, 492); seg(92, 492, 54, 400, 520, 'sling');   // the slingshots (their faces kick)
    seg(278, 400, 278, 456); seg(278, 456, 240, 492); seg(240, 492, 278, 400, 520, 'sling');
    seg(150, 110, 150, 135); seg(195, 110, 195, 135);           // lane guides at the top
    const FLP = [{ px: 100, py: 550, s: 1, a: .52, w: 0, on: 0 }, { px: 232, py: 550, s: -1, a: .52, w: 0, on: 0 }], FL = 60, AR = .52, AU = -.42;
    const G = Object.assign({ W: 360, H: 640, name: 'pinball', title: 'Pinball', sub: 'Arcade · three balls', cab: '#1d2a5a', hint: 'Tap the left or right half for the flippers (or Z / M, the arrow keys). Hold and release to launch.', ev: 'arcade', pops: [] }, hqlBestA('pinball'));
    G.hud = () => 'BALL ' + Math.min(3, G.ball); G.hLabel = 'LEFT';
    const newBall = () => { G.b = { x: 326, y: 600, vx: 0, vy: 0 }; G.lane = true; G.pull = 0; G.charging = false; };
    G.init = () => { Object.assign(G, { score: 0, over: false, t: 0, ball: 1, lit: [0, 0, 0], mult: 1, pops: [], flash: {}, still: 0, ptr: {} }); FLP.forEach(f => { f.a = AR; f.on = 0; f.w = 0; }); newBall(); };
    G.launch = p => { if (!G.lane) return; G.b.vy = -(1050 + 650 * cl(p, 0, 1)); G.b.vx = 0; G.lane = false; hqlSnd('throw'); };
    G.flip = (i, on) => { const f = FLP[i]; if (on && !f.on) hqlSnd('flip'); f.on = on ? 1 : 0; };
    const hitSeg = (b, s) => {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L2 = dx * dx + dy * dy, t = cl(((b.x - s.x1) * dx + (b.y - s.y1) * dy) / L2, 0, 1), cx = s.x1 + dx * t, cy = s.y1 + dy * t;
      let nx = b.x - cx, ny = b.y - cy; const d = hyp(nx, ny); if (d >= R || d < 1e-6) return; nx /= d; ny /= d; b.x = cx + nx * R; b.y = cy + ny * R;
      const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.45 * vn * nx; b.vy -= 1.45 * vn * ny; if (s.k) { b.vx += nx * s.k; b.vy += ny * s.k; G.score += 10 * G.mult; hqlSnd('bump', .6); G.flash[s.x1] = .15; } }
    };
    const hitFlip = (b, f) => {
      const ex = f.px + Math.cos(f.a) * FL * f.s, ey = f.py + Math.sin(f.a) * FL, dx = ex - f.px, dy = ey - f.py, t = cl(((b.x - f.px) * dx + (b.y - f.py) * dy) / (FL * FL), 0, 1);
      const cx = f.px + dx * t, cy = f.py + dy * t, rad = 8 - 3 * t; let nx = b.x - cx, ny = b.y - cy; const d = hyp(nx, ny); if (d >= R + rad || d < 1e-6) return;
      nx /= d; ny /= d; b.x = cx + nx * (R + rad); b.y = cy + ny * (R + rad);
      const r = t * FL, svy = Math.cos(f.a) * f.w * r, sx = -f.s * Math.sin(f.a) * f.w * r,   // the flipper's surface speed where the ball touches it
      rvx = b.vx - sx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
      if (vn < 0) { b.vx = sx + rvx - 1.3 * vn * nx; b.vy = svy + rvy - 1.3 * vn * ny; if (Math.abs(f.w) > 2) G.flipHit = (G.flipHit || 0) + 1; }
    };
    G.step = dt => {
      G.t += dt; for (const k in G.flash) if ((G.flash[k] -= dt) <= 0) delete G.flash[k];
      for (const f of FLP) { const tgt = f.on ? AU : AR, pa = f.a, sp = 22; f.a = tgt < f.a ? Math.max(tgt, f.a - sp * dt) : Math.min(tgt, f.a + sp * dt * .6); f.w = (f.a - pa) / dt; }
      const b = G.b;
      if (G.lane) { if (G.charging) G.pull = Math.min(1, G.pull + dt * 1.2); b.x = 326; b.y = 600 + G.pull * 22; return; }
      const n = 4, h = dt / n;
      for (let i = 0; i < n; i++) {
        b.vy += GR * h; const sp = hyp(b.vx, b.vy); if (sp > 1500) { b.vx *= 1500 / sp; b.vy *= 1500 / sp; }
        b.x += b.vx * h; b.y += b.vy * h;
        for (const s of WALLS) hitSeg(b, s); for (const f of FLP) hitFlip(b, f);
        for (const q of BUMP) { let nx = b.x - q.x, ny = b.y - q.y; const d = hyp(nx, ny); if (d < R + q.r) { nx /= d; ny /= d; b.x = q.x + nx * (R + q.r); b.y = q.y + ny * (R + q.r); const vn = b.vx * nx + b.vy * ny; b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.vx += nx * 300; b.vy += ny * 300; q.f = .18; G.score += 100 * G.mult; G.bumps = (G.bumps || 0) + 1; hqlSnd('bump'); hqlPop(G, q.x, q.y - 30, '+' + 100 * G.mult, '#4dfcff'); } }
      }
      for (const q of BUMP) if (q.f > 0) q.f -= dt;
      ROLL.forEach((r, i) => { if (!G.lit[i] && hyp(b.x - r.x, b.y - r.y) < 16) { G.lit[i] = 1; G.score += 250 * G.mult; hqlSnd('pop'); if (G.lit.every(Boolean)) { G.lit = [0, 0, 0]; G.mult = Math.min(5, G.mult + 1); G.score += 2000; hqlPop(G, 180, 200, 'MULTIPLIER x' + G.mult, '#ffd23f', true); hqlSnd('win'); } } });
      if (b.x > 312 && b.y > 560 && Math.abs(b.vy) < 60 && Math.abs(b.vx) < 60) { newBall(); return; }   // rolled back into the launch lane
      if (hyp(b.vx, b.vy) < 12) { G.still += dt; if (G.still > 2.5) { b.vy = -300; b.vx = (R() - .5) * 300; G.still = 0; } } else G.still = 0;
      if (b.y > 660) { G.ball++; hqlSnd('lose', .7); if (G.ball > 3) { G.over = true; return; } hqlPop(G, 180, 400, 'BALL ' + G.ball, '#fff', true); G.mult = 1; newBall(); }
    };
    G.down = (x, y, id) => { if (G.lane) { G.charging = true; G.ptr[id] = 'L'; return; } const i = x < 180 ? 0 : 1; G.ptr[id] = i; G.flip(i, true); };
    G.up = (x, y, id) => { const p = G.ptr[id]; delete G.ptr[id]; if (p === 'L') { if (G.charging) G.launch(G.pull); G.charging = false; return; } if (p === 0 || p === 1) { if (!Object.values(G.ptr).includes(p)) G.flip(p, false); } };
    G.key = (c, on, rep) => { if (rep) return; if (c === 'KeyZ' || c === 'ArrowLeft' || c === 'ShiftLeft') G.flip(0, on); else if (c === 'KeyM' || c === 'Slash' || c === 'ArrowRight' || c === 'ShiftRight') G.flip(1, on); else if (c === 'Space' || c === 'ArrowDown' || c === 'Enter') { if (on) G.charging = G.lane; else if (G.charging) { G.launch(G.pull); G.charging = false; } } else return false; };
    G.draw = g => {
      let gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#16205a'); gr.addColorStop(1, '#0b1030'); g.fillStyle = gr; g.fillRect(0, 0, 360, 640);
      g.save(); g.globalAlpha = .18; g.fillStyle = '#4dfcff'; for (let i = 0; i < 9; i++) g.fillRect(40 + i * 30, 590 - (i * 37 % 90) - 40, 22, 90 + (i * 37 % 90)); g.restore();   // the city skyline art
      hqlTxt(g, 'DEAD END', 171, 400, 34, 'rgba(255,77,210,.5)', 'center', 0); hqlTxt(g, 'PINBALL', 171, 432, 22, 'rgba(77,252,255,.45)', 'center', 0);
      g.lineCap = 'round';
      for (const s of WALLS) { g.strokeStyle = s.kind === 'sling' ? (G.flash[s.x1] ? '#fff' : '#ff4dd2') : '#7f8cff'; g.lineWidth = s.kind === 'sling' ? 6 : 5; g.beginPath(); g.moveTo(s.x1, s.y1); g.lineTo(s.x2, s.y2); g.stroke(); }
      g.fillStyle = 'rgba(255,77,210,.25)'; for (const tr of [[54, 400, 54, 456, 92, 492], [278, 400, 278, 456, 240, 492]]) { g.beginPath(); g.moveTo(tr[0], tr[1]); g.lineTo(tr[2], tr[3]); g.lineTo(tr[4], tr[5]); g.fill(); }
      for (const q of BUMP) { const on = q.f > 0; g.fillStyle = on ? '#fff' : '#ff4dd2'; hqlK(g, 3); hqlO(g, q.x, q.y, q.r + (on ? 3 : 0)); g.fill(); g.stroke(); g.fillStyle = on ? '#ffd23f' : '#4dfcff'; hqlO(g, q.x, q.y, q.r * .55); g.fill(); g.stroke(); }
      ROLL.forEach((r, i) => { g.fillStyle = G.lit[i] ? '#ffd23f' : '#2a3570'; hqlK(g, 2); hqlO(g, r.x, r.y, 9); g.fill(); g.stroke(); });
      hqlTxt(g, 'x' + G.mult, 171, 196, 18, G.mult > 1 ? '#ffd23f' : '#7f8cff', 'center', 4);
      for (const f of FLP) { const ex = f.px + Math.cos(f.a) * FL * f.s, ey = f.py + Math.sin(f.a) * FL; hqlK(g, 19); g.beginPath(); g.moveTo(f.px, f.py); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = '#ffd23f'; g.lineWidth = 13; g.stroke(); g.fillStyle = '#e0960f'; hqlO(g, f.px, f.py, 5); g.fill(); }
      g.fillStyle = '#3a3f60'; g.fillRect(314, 612 + G.pull * 22, 24, 30); hqlK(g, 2); g.strokeRect(314, 612 + G.pull * 22, 24, 30);
      const b = G.b; g.fillStyle = '#e8eef4'; hqlK(g, 2.5); hqlO(g, b.x, b.y, R); g.fill(); g.stroke(); g.fillStyle = '#fff'; hqlO(g, b.x - 3, b.y - 3, 3); g.fill();
      g.lineCap = 'butt';
      if (G.lane) hqlTxt(g, G.charging ? 'RELEASE!' : 'HOLD TO LAUNCH', 171, 520, 20, '#fff');
      hqlPops(g, G);
    };
    G.result = () => ({ title: 'GAME OVER', score: G.score });
    return G;
  }

  /* ================= POOL: top-down, real ball physics. Solo (clear the rack in as few shots as you can) or against a survivor ================= */
  function hqlPool() {
    const X0 = 30, X1 = 330, Y0 = 44, Y1 = 596, BR = 9.5, PK = [[X0 - 3, Y0 - 3, 17], [X1 + 3, Y0 - 3, 17], [X0 - 6, 320, 15], [X1 + 6, 320, 15], [X0 - 3, Y1 + 3, 17], [X1 + 3, Y1 + 3, 17]];
    const COL = ['#f4f4f4', '#ffd23f', '#2f6fe0', '#e8383d', '#7a3fc0', '#ff8a3d', '#2fa04a', '#8a2a2a', '#14161c', '#ffd23f'];
    const G = { W: 360, H: 640, name: 'pool', title: 'Pool', sub: 'Solo or against a survivor', cab: '#3a2414', hint: 'Drag anywhere and pull back like a slingshot: the line shows the shot. Let go to shoot.', ev: 'pool', pops: [] };
    const opp = () => { try { const l = typeof hqSurvivors === 'function' ? hqSurvivors() : []; return l.length ? l[Math.floor(hqlDay() % l.length)] : null; } catch (e) { return null; } };
    G.getBest = () => G.mode === 'vs' ? hqlA().pool || 0 : hqlA().poolSolo || 0; G.setBest = v => { if (G.mode !== 'vs') hqlA().poolSolo = v; };
    G.hud = () => !G.mode ? '' : G.mode === 'solo' ? '' + G.balls.filter(b => b.n && !b.in).length : (G.turn ? (G.opp ? G.opp.n.split(' ')[0] : 'AI') : 'YOU');
    G.init = () => {
      Object.assign(G, { over: false, t: 0, mode: null, opp: opp(), turn: 0, pot: [0, 0], shots: 0, score: 0, moving: false, aim: null, dir: [0, -1], pw: 0, pops: [], think: 0, potNow: 0, scr: false, first: null });
      G.sLabel = 'SHOTS'; G.hLabel = 'LEFT'; G.lowBest = true; G.balls = [];
      G.balls.push({ n: 0, x: 180, y: 470, vx: 0, vy: 0, in: false });
      const rows = [[1], [2, 3], [4, 9, 5], [6, 7], [8]]; rows.forEach((r, k) => r.forEach((n, i) => G.balls.push({ n, x: 180 + (i - (r.length - 1) / 2) * (BR * 2 + .4), y: 210 - k * BR * 1.74, vx: 0, vy: 0, in: false })));
    };
    G.start = m => { G.mode = m; if (m === 'vs') { G.sLabel = 'YOU : ' + (G.opp ? G.opp.n.split(' ')[0].toUpperCase() : 'AI'); G.hLabel = 'TURN'; G.lowBest = false; } hqlSnd('tap'); hqlHud(true); };
    const cue = () => G.balls[0];
    G.shoot = (dx, dy, p) => {
      if (G.moving || !G.mode || G.over) return false; const L = hyp(dx, dy) || 1, sp = 160 + 1300 * cl(p, 0, 1), c = cue();
      c.vx = dx / L * sp; c.vy = dy / L * sp; G.moving = true; G.potNow = 0; G.scr = false; G.first = null; if (!G.turn) G.shots++; hqlSnd('clack', .5 + p * .5); return true;
    };
    const stepPhys = h => {
      const B = G.balls; let any = false;
      for (const b of B) { if (b.in) continue; const sp = hyp(b.vx, b.vy); if (sp < 4) { b.vx = b.vy = 0; continue; } any = true; const k = Math.max(0, sp - 110 * h) / sp * (1 - .22 * h); b.vx *= k; b.vy *= k; b.x += b.vx * h; b.y += b.vy * h; }
      for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.in) continue;
        for (let j = i + 1; j < B.length; j++) { const b = B[j]; if (b.in) continue; let nx = a.x - b.x, ny = a.y - b.y; const d = hyp(nx, ny); if (d >= BR * 2 || d < 1e-6) continue;
          nx /= d; ny /= d; const o = (BR * 2 - d) / 2; a.x += nx * o; a.y += ny * o; b.x -= nx * o; b.y -= ny * o;
          const vr = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vr < 0) { const J = -.98 * vr; a.vx += J * nx; a.vy += J * ny; b.vx -= J * nx; b.vy -= J * ny; if (-vr > 30) hqlSnd('clack', Math.min(1, -vr / 600)); if (!G.first && (a.n === 0 || b.n === 0)) G.first = a.n === 0 ? b.n : a.n; G.hits = (G.hits || 0) + 1; } } }
      for (const b of B) { if (b.in) continue;
        for (const [px, py, pr] of PK) if (hyp(b.x - px, b.y - py) < pr) { b.in = true; b.vx = b.vy = 0; hqlSnd('pocket'); if (b.n === 0) G.scr = true; else { G.potNow += b.n === 9 && G.mode === 'vs' ? 2 : 1; G.pot[G.turn] += b.n === 9 && G.mode === 'vs' ? 2 : 1; hqlPop(G, px < 180 ? px + 40 : px - 40, py, b.n === 9 && G.mode === 'vs' ? '+2' : 'IN!', '#ffd23f'); } break; }
        if (b.in) continue;
        const nearC = b.y < Y0 + 24 || b.y > Y1 - 24, nearS = Math.abs(b.y - 320) < 18, nearX = b.x < X0 + 24 || b.x > X1 - 24;
        if (b.x < X0 + BR && !(nearC || nearS)) { b.x = X0 + BR; b.vx = Math.abs(b.vx) * .78; hqlSnd('bounce', .4); }
        if (b.x > X1 - BR && !(nearC || nearS)) { b.x = X1 - BR; b.vx = -Math.abs(b.vx) * .78; hqlSnd('bounce', .4); }
        if (b.y < Y0 + BR && !nearX) { b.y = Y0 + BR; b.vy = Math.abs(b.vy) * .78; hqlSnd('bounce', .4); }
        if (b.y > Y1 - BR && !nearX) { b.y = Y1 - BR; b.vy = -Math.abs(b.vy) * .78; hqlSnd('bounce', .4); }
        if (b.x < X0 - 22 || b.x > X1 + 22 || b.y < Y0 - 22 || b.y > Y1 + 22) { b.x = cl(b.x, X0 + BR, X1 - BR); b.y = cl(b.y, Y0 + BR, Y1 - BR); b.vx *= -.5; b.vy *= -.5; }
      }
      return any;
    };
    const settle = () => {   // everything stopped: whose turn, scratches, the end
      G.moving = false; const c = cue();
      if (G.scr) { if (G.mode === 'solo') { G.shots++; hqlPop(G, 180, 320, 'SCRATCH +1', '#ff5a4a', true); } else hqlPop(G, 180, 320, 'SCRATCH!', '#ff5a4a', true); c.in = false; c.x = 180; c.y = 470; c.vx = c.vy = 0;
        for (let k = 0; k < 20 && G.balls.some(b => b !== c && !b.in && hyp(b.x - c.x, b.y - c.y) < BR * 2.2); k++) c.y += 12; }
      const left = G.balls.filter(b => b.n && !b.in).length;
      G.score = G.mode === 'solo' ? G.shots : G.pot[0]; if (!left) { G.over = true; return; }
      if (G.mode === 'vs' && (G.scr || !G.potNow)) { G.turn = 1 - G.turn; G.think = 0; if (G.turn) G.aiPlan = null; }
      G.score = G.mode === 'solo' ? G.shots : G.pot[0]; hqlHud(true);
    };
    // the survivor's shot: the best cut into a pocket with a clear path, aimed with a little human error
    const clear = (ax, ay, bx, by, skip) => { for (const o of G.balls) { if (o.in || skip.includes(o)) continue; const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = cl(((o.x - ax) * dx + (o.y - ay) * dy) / L2, 0, 1); if (hyp(o.x - ax - dx * t, o.y - ay - dy * t) < BR * 2) return false; } return true; };
    const plan = () => {
      const c = cue(); let best = null;
      for (const b of G.balls) { if (!b.n || b.in) continue;
        for (const [px, py] of PK) { const tx = px - b.x, ty = py - b.y, tl = hyp(tx, ty), gx = b.x - tx / tl * BR * 2, gy = b.y - ty / tl * BR * 2, ax = gx - c.x, ay = gy - c.y, al = hyp(ax, ay);
          const cut = Math.acos(cl((ax * tx + ay * ty) / (al * tl), -1, 1)); if (cut > 1.25) continue;
          if (!clear(c.x, c.y, gx, gy, [c, b]) || !clear(b.x, b.y, px, py, [b])) continue;
          const sc = Math.cos(cut) * 400 / (al + tl * 1.3); if (!best || sc > best.sc) best = { sc, dx: ax, dy: ay, p: cl((al + tl * 1.6) / 900 + .18, .25, .95) }; } }
      if (!best) { const t = G.balls.filter(b => b.n && !b.in).sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y))[0]; best = { dx: t.x - c.x, dy: t.y - c.y, p: .6 }; }
      const e = (R() - .5) * .07, ca = Math.cos(e), sa = Math.sin(e); return { dx: best.dx * ca - best.dy * sa, dy: best.dx * sa + best.dy * ca, p: best.p };
    };
    G.step = dt => {
      G.t += dt;
      if (G.moving) { let any = false; for (let i = 0; i < 4; i++) any = stepPhys(dt / 4) || any; if (!any) settle(); return; }
      if (G.mode === 'vs' && G.turn === 1 && !G.over) { if (!G.aiPlan) G.aiPlan = plan(); G.think += dt; const L = hyp(G.aiPlan.dx, G.aiPlan.dy); G.dir = [G.aiPlan.dx / L, G.aiPlan.dy / L]; G.pw = G.aiPlan.p * Math.min(1, G.think / 1.2);
        if (G.think > 1.6) { G.shoot(G.aiPlan.dx, G.aiPlan.dy, G.aiPlan.p); G.aiPlan = null; G.pw = 0; } }
    };
    G.plan = plan; G.settled = () => !G.moving;
    const myTurn = () => G.mode && !G.moving && !G.over && !(G.mode === 'vs' && G.turn === 1);
    G.down = (x, y) => {
      if (!G.mode) { if (y > 250 && y < 320) G.start('solo'); else if (G.opp && y > 340 && y < 410) G.start('vs'); return; }
      if (myTurn()) G.aim = { x, y };
    };
    G.move = (x, y) => { if (!G.aim) return; const dx = G.aim.x - x, dy = G.aim.y - y, L = hyp(dx, dy); if (L > 6) { G.dir = [dx / L, dy / L]; G.pw = cl((L - 10) / 170, 0, 1); } };
    G.up = (x, y) => { if (!G.aim) return; G.move(x, y); G.aim = null; if (G.pw > .02) G.shoot(G.dir[0], G.dir[1], G.pw); G.pw = 0; };
    const ray = () => {   // where the cue ball meets the first ball along the aim, for the guide
      const c = cue(), [dx, dy] = G.dir; let tb = 1e9, hit = null;
      for (const b of G.balls) { if (b.in || !b.n) continue; const ox = b.x - c.x, oy = b.y - c.y, t = ox * dx + oy * dy, d2 = ox * ox + oy * oy - t * t; if (t > 0 && d2 < 4 * BR * BR) { const tt = t - Math.sqrt(4 * BR * BR - d2); if (tt < tb) { tb = tt; hit = b; } } }
      const tw = Math.min(dx > 0 ? (X1 - BR - c.x) / dx : dx < 0 ? (X0 + BR - c.x) / dx : 1e9, dy > 0 ? (Y1 - BR - c.y) / dy : dy < 0 ? (Y0 + BR - c.y) / dy : 1e9);
      return hit && tb < tw ? { t: tb, b: hit } : { t: tw, b: null };
    };
    G.draw = g => {
      g.fillStyle = '#2a1a10'; g.fillRect(0, 0, 360, 640);
      g.fillStyle = '#7a4a26'; hqlK(g, 4); hqlRR(g, 6, 18, 348, 604, 22); g.fill(); g.stroke();
      const gr = g.createRadialGradient(180, 320, 40, 180, 320, 360); gr.addColorStop(0, '#2f9a5a'); gr.addColorStop(1, '#1d6a3c'); g.fillStyle = gr; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
      g.fillStyle = '#f4e6c8'; for (let i = 1; i < 4; i++) { hqlO(g, X0 + (X1 - X0) * i / 4, 30, 2.5); g.arc(X0 + (X1 - X0) * i / 4, 610, 2.5, 0, 7); g.fill(); } for (const yy of [138, 232, 408, 502]) { hqlO(g, 17, yy, 2.5); g.arc(343, yy, 2.5, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X0, 470); g.lineTo(X1, 470); g.stroke(); hqlO(g, 180, 210, 2); g.stroke();
      for (const [px, py, pr] of PK) { g.fillStyle = '#0a0a0c'; hqlO(g, px, py, pr); g.fill(); g.strokeStyle = '#4a2a14'; g.lineWidth = 3; g.stroke(); }
      if (G.mode && !G.moving && !G.over && cue() && !cue().in) {   // the guide
        const c = cue(), [dx, dy] = G.dir, r = ray(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + dx * r.t, c.y + dy * r.t); g.stroke(); g.setLineDash([]);
        hqlO(g, c.x + dx * r.t, c.y + dy * r.t, BR); g.stroke();
        if (r.b) { const gx = c.x + dx * r.t, gy = c.y + dy * r.t, nx = r.b.x - gx, ny = r.b.y - gy, L = hyp(nx, ny); g.strokeStyle = 'rgba(255,230,120,.8)'; g.beginPath(); g.moveTo(r.b.x, r.b.y); g.lineTo(r.b.x + nx / L * 70, r.b.y + ny / L * 70); g.stroke(); }
        const k = 14 + G.pw * 70; g.strokeStyle = '#d9b07a'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(c.x - dx * (k), c.y - dy * k); g.lineTo(c.x - dx * (k + 190), c.y - dy * (k + 190)); g.stroke();
        g.strokeStyle = '#2a1a10'; g.lineWidth = 6; g.beginPath(); g.moveTo(c.x - dx * (k + 150), c.y - dy * (k + 150)); g.lineTo(c.x - dx * (k + 190), c.y - dy * (k + 190)); g.stroke(); g.lineCap = 'butt';
        if (G.pw > 0) { g.fillStyle = '#0e1014'; hqlRR(g, 336, 200, 14, 240, 6); g.fill(); g.fillStyle = G.pw > .8 ? '#ff5a4a' : '#ffd23f'; hqlRR(g, 338, 438 - G.pw * 236, 10, G.pw * 236, 4); g.fill(); }
      }
      for (const b of G.balls) { if (b.in) continue; g.fillStyle = 'rgba(0,0,0,.3)'; hqlO(g, b.x + 2, b.y + 3, BR); g.fill();
        g.fillStyle = b.n === 9 ? '#fff' : COL[b.n]; hqlK(g, 2); hqlO(g, b.x, b.y, BR); g.fill();
        if (b.n === 9) { g.save(); g.clip(); g.fillStyle = COL[9]; g.fillRect(b.x - BR, b.y - 4.5, BR * 2, 9); g.restore(); } hqlO(g, b.x, b.y, BR); g.stroke();
        if (b.n) { g.fillStyle = '#fff'; hqlO(g, b.x, b.y, 4.6); g.fill(); g.fillStyle = '#14161c'; g.font = '800 7px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.n, b.x, b.y + .5); }
        g.fillStyle = 'rgba(255,255,255,.55)'; hqlO(g, b.x - 3, b.y - 3, 2.2); g.fill(); }
      if (!G.mode) { g.fillStyle = 'rgba(10,11,15,.7)'; g.fillRect(0, 0, 360, 640); hqlTxt(g, 'POOL', 180, 170, 46, '#fff', 'center', 7);
        const bt = (y, t, s, on) => { g.fillStyle = on ? '#ffc531' : '#3a4050'; hqlK(g, 4); hqlRR(g, 50, y, 260, 70, 16); g.fill(); g.stroke(); hqlTxt(g, t, 180, y + 28, 24, on ? '#0e1014' : '#6c7484', 'center', 0); g.font = "800 12px Nunito,sans-serif"; g.fillStyle = on ? '#3a2a08' : '#6c7484'; g.fillText(s, 180, y + 52); };
        const sb = hqlA().poolSolo; bt(250, 'SOLO TRICK SHOT', sb ? `Clear the table · best ${sb} shots` : 'Clear the table in as few shots as you can', 1);
        bt(340, G.opp ? 'VS ' + G.opp.n.toUpperCase() : 'VS A SURVIVOR', G.opp ? `Most balls wins · ${hqlA().pool || 0} wins so far` : 'Rescue a survivor to get a rival', !!G.opp); }
      else if (G.mode === 'vs') hqlTxt(g, G.turn ? (G.opp ? G.opp.n.split(' ')[0] : 'Rival') + "'s shot" : 'Your shot', 180, 630, 14, G.turn ? '#ff8a3d' : '#a6ea5c', 'center', 3);
      hqlPops(g, G);
    };
    G.result = () => {
      if (G.mode === 'solo') return { title: 'TABLE CLEARED!', score: G.shots, show: G.shots + ' shots', lines: ['Fewer shots is better'], xp: 22 - Math.min(18, G.shots) };
      const win = G.pot[0] > G.pot[1], n = G.opp ? G.opp.n.split(' ')[0] : 'Your rival'; if (win) hqlA().pool = (hqlA().pool || 0) + 1;
      return { title: win ? 'YOU WIN!' : G.pot[0] === G.pot[1] ? 'A DRAW' : n.toUpperCase() + ' WINS', score: hqlA().pool || 0, show: G.pot[0] + ' : ' + G.pot[1], lines: [`${hqlA().pool || 0} wins against the crew`], xp: win ? 20 : 8, noMat: !win };
    };
    return G;
  }

  /* ================= THE GARDEN: plant, water, harvest (real time; the gardener doubles the speed) ================= */
  const HQL_PLANTS = typeof HQ_PLANTS !== 'undefined' ? HQ_PLANTS : [{ id: 'herbs', n: 'Herbs', c: '#5fbf5a', grow: 300, give: { fabric: 1 } }];
  const hqlSlots = () => { try { return typeof HQ_GARDEN === 'function' ? HQ_GARDEN(typeof hqTier === 'function' ? hqTier() : 1) : 2; } catch (e) { return 2; } };
  const hqlGrowK = () => { try { return typeof hqGrowK === 'function' ? hqGrowK() : 1; } catch (e) { return 1; } };
  const hqlPlantLock = (p, i) => { const t = typeof hqTier === 'function' ? hqTier() : 1, need = [1, 1, 3, 4, 5, 6][i] || 6; return t < need ? need : 0; };
  // the garden as it stands, for the panel and for WORLD (hqGarden(): [{ slot, plant, c, k 0..1, ready }])
  function hqGarden() {
    const a = hqlA(), n = hqlSlots(), now = hqlNow(), gk = hqlGrowK();
    return a.garden.filter(q => q && q.slot < n && HQL_PLANTS.some(p => p.id === q.plant)).map(q => { const p = HQL_PLANTS.find(z => z.id === q.plant), k = Math.min(1, ((now - q.t) / 1000 * gk + (q.w || 0) * p.grow * .12) / p.grow); return { slot: q.slot, plant: q.plant, c: p.c, k, ready: k >= 1, wn: q.w || 0, left: Math.max(0, Math.ceil((1 - k) * p.grow / gk)) }; });
  }
  const hqlGardenSync = () => { try { if (typeof hqWorldGarden === 'function') hqWorldGarden(hqGarden()); } catch (e) {} };
  function hqlPlant(slot, id) {
    const a = hqlA(), i = HQL_PLANTS.findIndex(p => p.id === id); if (i < 0 || hqlPlantLock(HQL_PLANTS[i], i) || slot >= hqlSlots() || a.garden.some(q => q.slot === slot)) return false;
    a.garden.push({ slot, plant: id, t: hqlNow(), w: 0 }); hqlTrack('garden'); hqlSnd('plant'); hqlSave(); hqlGardenSync(); return true;
  }
  function hqlWater(slot) { const q = hqlA().garden.find(z => z.slot === slot); if (!q || (q.w || 0) >= 3) return false; q.w = (q.w || 0) + 1; hqlSnd('water'); hqlSave(); hqlGardenSync(); return true; }
  function hqlHarvest(slot) {
    const a = hqlA(), g = hqGarden().find(z => z.slot === slot); if (!g || !g.ready) return null; const p = HQL_PLANTS.find(z => z.id === g.plant), out = [];
    a.garden = a.garden.filter(q => q.slot !== slot);
    for (const m in p.give) { hqlMat(m, p.give[m], 'garden'); out.push(`+${p.give[m]} ${hqlMatN(m)}`); }
    const xp = hqlXP(Math.round(6 + Math.min(30, p.grow / 120))); if (xp) out.push(`+${xp} XP`);
    if (p.grow >= 1500 && R() < .15 && typeof HQ_FURN !== 'undefined') { const pool = HQ_FURN.filter(f => f.c === 'plant' && f.p), f = pool[Math.floor(R() * pool.length)]; if (f && hqlGive(f.id, 'grown in your garden')) out.push(f.n + '!'); }
    hqlTrack('harvest'); hqlSnd('score'); hqlSave(); hqlGardenSync(); return out;
  }
  function hqlDrawPlant(cv, g0) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H); g.save(); g.scale(W / 120, H / 110);
    g.fillStyle = '#5a3d24'; hqlK(g, 3); g.beginPath(); g.moveTo(22, 78); g.lineTo(98, 78); g.lineTo(90, 106); g.lineTo(30, 106); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3a2614'; g.fillRect(24, 76, 72, 6);
    if (g0) { const k = g0.k, h = 8 + k * 54, sway = Math.sin(Date.now() / 600 + g0.slot) * 2 * k;
      g.strokeStyle = '#3f8a2e'; g.lineWidth = 3 + k * 2; g.beginPath(); g.moveTo(60, 78); g.quadraticCurveTo(60 + sway, 78 - h * .6, 60 + sway * 2, 78 - h); g.stroke();
      g.fillStyle = '#5fbf5a'; for (let i = 0; i < Math.floor(1 + k * 5); i++) { const y = 74 - i * h / 6, s = i % 2 ? 1 : -1; g.beginPath(); g.ellipse(60 + s * 9 + sway * (i / 5), y, 9 * (.5 + k * .5), 4.5, s * -.5, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#0e1014'; g.stroke(); }
      if (k > .55) { g.fillStyle = g0.c; const n = g0.plant === 'sunflower' || g0.plant === 'glowshroom' ? 1 : 3; for (let i = 0; i < n; i++) { const r = (n === 1 ? 13 : 6) * Math.min(1, (k - .5) * 2.2); hqlO(g, 60 + sway * 2 + (n === 1 ? 0 : (i - 1) * 13), 78 - h + (n === 1 ? 0 : 10 + (i % 2) * 8), r); g.fill(); g.lineWidth = 2; g.stroke(); }
        if (g0.plant === 'sunflower') { g.fillStyle = '#5a3d24'; hqlO(g, 60 + sway * 2, 78 - h, 5); g.fill(); } }
      if (g0.ready) { g.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) { const a = Date.now() / 400 + i * 1.6; hqlO(g, 60 + Math.cos(a) * 30, 40 + Math.sin(a) * 18, 2.5); g.fill(); } } }
    g.restore();
  }
  function hqlGardenPanel() {
    const p = hqlShell('Garden', 'Plants grow in real time, even while you are away', '#203a20'); const body = document.createElement('div'); body.className = 'hql-body'; p.appendChild(body);
    const s0 = document.getElementById('hqlS0'), s1 = document.getElementById('hqlS1'); if (s0) s0.remove(); if (s1) s1.innerHTML = (hqlGrowK() > 1 ? 'x2' : 'x1') + '<i>GROWTH</i>';
    let msg = '';
    const draw = () => {
      const n = hqlSlots(), gd = hqGarden(), fmtT = s => s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm' : s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s + 's';
      let h = `<div class="hql-hint" style="margin:0 0 8px">${msg ? `<b style="color:#ffc531">${hqlE(msg)}</b>` : hqlGrowK() > 1 ? 'Your gardener makes everything grow twice as fast.' : `${n} planters${n < 6 ? ' · the greenhouse (tier 5) adds more' : ''} · water up to three times to speed things up`}</div><div class="hql-grid">`;
      for (let i = 0; i < n; i++) { const q = gd.find(z => z.slot === i), pl = q && HQL_PLANTS.find(z => z.id === q.plant);
        h += `<div class="hql-plot"><canvas width="240" height="220" data-pl="${i}"></canvas>`;
        if (!q) h += `<b>Empty planter</b><span>Pick a seed</span><div class="hql-seeds">${HQL_PLANTS.map((s, j) => { const lk = hqlPlantLock(s, j); return `<button class="u-btn${lk ? ' off' : ''}" data-plant="${i}:${s.id}" ${lk ? 'disabled' : ''} style="padding:5px 8px;font-size:13px"><span style="display:inline-block;width:10px;height:10px;border-radius:5px;background:${s.c};border:2px solid #0e1014"></span>${hqlE(s.n)}<small style="font:700 10px Nunito;color:#a3abb9">${lk ? 'T' + lk : fmtT(Math.round(s.grow / hqlGrowK()))}</small></button>`; }).join('')}</div>`;
        else h += `<b>${hqlE(pl.n)}</b><span>${q.ready ? 'Ready to harvest! ' + Object.keys(pl.give).map(m => '+' + pl.give[m] + ' ' + hqlMatN(m)).join(' ') : 'Ready in ' + fmtT(q.left)}</span><div class="hql-bar" style="width:100%"><u style="width:${(q.k * 100).toFixed(1)}%;background:${q.ready ? '#a6ea5c' : '#ffc531'}"></u></div>
          <div class="hql-row">${q.ready ? `<button class="u-btn ok" data-harv="${i}">HARVEST</button>` : `<button class="u-btn${q.wn >= 3 ? ' off' : ''}" data-water="${i}" ${q.wn >= 3 ? 'disabled' : ''}>WATER ${q.wn}/3</button>`}</div>`;
        h += '</div>'; }
      body.innerHTML = h + '</div>'; paint();
    };
    const paint = () => { const gd = hqGarden(); body.querySelectorAll('canvas[data-pl]').forEach(c => hqlDrawPlant(c, gd.find(z => z.slot === +c.dataset.pl))); };
    body.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.plant) { const [s, id] = d.plant.split(':'); if (hqlPlant(+s, id)) msg = 'Planted!'; }
      else if (d.water) { if (hqlWater(+d.water)) msg = 'Watered: it grows a little faster'; }
      else if (d.harv) { const r = hqlHarvest(+d.harv); if (r) msg = 'Harvested: ' + r.join(' · '); }
      draw(); };
    draw(); let tk = 0; HQL.tick = setInterval(() => { if (!HQL.pan || !body.isConnected) { clearInterval(HQL.tick); return; } if (++tk % 10 === 0) draw(); else paint(); }, 100);
    HQL.gardenDraw = draw; return p;
  }

  /* ================= THE STATS WALL: a wall screen of everything you have done ================= */
  function hqlStats() {
    const p = hqlShell('Stats Board', 'Your survival, in numbers', '#14201a', 1), body = document.createElement('div'); body.className = 'hql-body'; p.appendChild(body);
    const f = n => fmt(n || 0), $ = n => money(n || 0), km = v => ((v || 0) / 16000).toFixed(1) + ' km';
    const st = (S && S.st) || {}, h = hqlHQ(), a = hqlA(), ach = S ? ACH.filter(q => S.ach && S.ach[q.id]).length + ' / ' + ACH.length : '-';
    const sum = o => Object.values(o || {}).reduce((x, y) => x + (+y || 0), 0), td = typeof HQ_TIERS !== 'undefined' ? HQ_TIERS[(h.tier || 1) - 1] : null;
    const sv = h.surv ? Object.keys(h.surv).length : 0, misN = h.mis ? Object.keys(h.mis).length : 0, arc = a.arcade || {};
    const sec = (t, rows) => `<h3>${t}</h3><div class="hql-st">${rows.map(([k, v]) => `<div><span>${hqlE(k)}</span><b>${hqlE(v)}</b></div>`).join('')}</div>`;
    body.innerHTML = `<div class="hql-scr">${sec('SURVIVOR', [['Level', S ? S.lvl : 1], ['Total XP', f(S && S.xp)], ['Title', (S && S.title) || 'Survivor'], ['Cash', $(S && S.cash)], ['Achievements', ach], ['Runs', f(st.runs)], ['Play time', ((st.playT || 0) / 3600).toFixed(1) + ' h']])}
      ${sec('COMBAT', [['Zombies killed', f(st.kills)], ['Headshots', f(st.heads)], ['Run over', f(st.roadkill)], ['Bosses', f(st.bosses)], ['Best combo', 'x' + (st.combo || 0)], ['Best mayhem', f(S && S.best)], ['Highest wave', (S && S.zbest) || 0]])}
      ${sec('ON THE ROAD', [['Walked', km(st.walk)], ['Driven', km(st.drive)], ['Cars driven', f(st.carsIn)], ['Cars owned', S && S.cars ? S.cars.length : 0], ['Cash earned', $(st.earned)], ['Cash spent', $(st.spent)]])}
      ${sec('HEADQUARTERS', [['Tier', (h.tier || 1) + (td ? ' · ' + td.n : '')], ['Rooms open', typeof hqRoomsOpen === 'function' ? hqRoomsOpen().length : '-'], ['Decorations placed', (h.placed || []).length], ['Furniture owned', sum(h.own)], ['Survivors', sv + ' / ' + (typeof HQ_SURV !== 'undefined' ? HQ_SURV.length : 10)], ['Materials found', f(h.prog && h.prog.mats)], ['Materials in stock', f(sum(h.mats))], ['Crafted', f(h.stat && h.stat.crafted)], ['Spent on the HQ', $(h.stat && h.stat.spent)], ['HQ missions done', misN + ' / ' + (typeof HQ_MIS !== 'undefined' ? HQ_MIS.length : '-')]])}
      ${sec('ACTIVITY BESTS', [['Hoops', a.hoops || 0], ['Zombie Smash', arc.arcade_zombie || 0], ['Road Rage', arc.arcade_racer || 0], ['Pinball', f(arc.pinball)], ['Claw prizes today', a.claw && a.claw.d === hqlDay() ? a.claw.won : 0], ['Pool wins', a.pool || 0], ['Pool: fewest shots', a.poolSolo || '-'], ['Harvests', f(h.prog && h.prog.harvest)]])}</div>`;
    hqlTrack('stats'); return p;
  }

  /* ================= TV: the Dead End News, a looping broadcast of the dead city ================= */
  function hqlTV() {
    const HL = ['Local man finds working toaster, declares holiday', 'Zombies still not great at stairs, experts say', 'Traffic on Dead End Blvd: abandoned, as usual', 'Survivor community reports record bean harvest', 'Weather: cloudy with a chance of the undead', 'Garage sales booming: everything is free now', 'Pigeons: thriving. Experts: unsurprised', 'Reminder: double-tap is not just for photos'];
    const CH = ['NEWS', 'CITY CAM', 'WEATHER'];
    const G = { W: 360, H: 300, name: 'tv', title: 'TV', sub: 'Dead End News · tap to change channel', cab: '#1c1c22', hint: 'Tap the screen to change channel.', pops: [], sLabel: 'CHANNEL', hLabel: 'SHOW', score: 1 };
    G.getBest = () => 0; G.hud = () => CH[G.ch]; G.init = () => { G.t = 0; G.ch = 0; G.ct = 0; G.over = false; G.score = 1; hqlTrack('tv'); };
    G.step = dt => { G.t += dt; G.ct += dt; if (G.ct > 12) { G.ch = (G.ch + 1) % 3; G.ct = 0; G.score = G.ch + 1; } };
    G.down = () => { G.ch = (G.ch + 1) % 3; G.ct = 0; G.score = G.ch + 1; hqlSnd('tap'); };
    const zed = (g, x, y, s, t) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(t * 3) * .08); g.fillStyle = '#2a3a2a'; g.fillRect(-6, -30, 12, 22); hqlO(g, 0, -36, 7); g.fill(); g.fillRect(-4, -8, 3, 10 + Math.sin(t * 6) * 2); g.fillRect(1, -8, 3, 10 - Math.sin(t * 6) * 2); g.fillRect(4, -28, 14, 3); g.fillRect(4, -23, 13, 3); g.restore(); };
    G.draw = g => {
      const t = G.t; g.fillStyle = '#000'; g.fillRect(0, 0, 360, 300);
      if (G.ch === 0) {
        let gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#16305a'); gr.addColorStop(1, '#0a1630'); g.fillStyle = gr; g.fillRect(0, 0, 360, 300);
        g.fillStyle = '#20406e'; g.fillRect(200, 30, 140, 100); g.strokeStyle = '#4da3ff'; g.lineWidth = 3; g.strokeRect(200, 30, 140, 100);
        g.fillStyle = '#c86a3a'; g.fillRect(200, 90, 140, 40); for (let i = 0; i < 6; i++) { g.fillStyle = '#0e1014'; g.fillRect(208 + i * 22, 60 + (i * 13) % 30, 16, 70 - (i * 13) % 30); }
        hqlTxt(g, 'BREAKING', 270, 46, 13, '#fff', 'center', 3);
        g.fillStyle = '#2e3e63'; g.beginPath(); g.moveTo(62, 186); g.quadraticCurveTo(64, 140, 110, 140); g.quadraticCurveTo(156, 140, 158, 186); g.fill(); hqlK(g, 3); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(98, 141); g.lineTo(110, 160); g.lineTo(122, 141); g.fill(); g.fillStyle = '#e8383d'; g.fillRect(107, 146, 6, 30);
        g.fillStyle = '#e8b48a'; hqlO(g, 110, 110, 30); g.fill(); hqlK(g, 3); g.stroke(); g.fillStyle = '#3a2a1a'; g.beginPath(); g.arc(110, 98, 30, Math.PI, 0); g.fill();
        g.fillStyle = '#14161c'; hqlO(g, 100, 110, 3); g.arc(120, 110, 3, 0, 7); g.fill(); g.beginPath(); g.ellipse(110, 124, 7, 2 + Math.abs(Math.sin(t * 9)) * 4, 0, 0, 7); g.fill();
        g.fillStyle = '#5a3d24'; g.fillRect(30, 180, 300, 40); g.fillStyle = '#4da3ff'; g.fillRect(30, 180, 300, 6); hqlTxt(g, 'DEN', 180, 202, 18, '#ffd23f', 'center', 3);
        g.fillStyle = '#e8383d'; g.fillRect(14, 14, 60, 22); hqlTxt(g, 'LIVE', 44, 25, 15, '#fff', 'center', 0);
      } else if (G.ch === 1) {
        const gr = g.createLinearGradient(0, 0, 0, 220); gr.addColorStop(0, '#2a1a3a'); gr.addColorStop(1, '#c8643a'); g.fillStyle = gr; g.fillRect(0, 0, 360, 230);
        g.fillStyle = '#ffd08a'; hqlO(g, 270, 170, 30); g.fill();
        for (let i = 0; i < 9; i++) { const x = i * 42 - 10, h = 70 + (i * 37) % 80; g.fillStyle = '#1a1420'; g.fillRect(x, 230 - h, 36, h); g.fillStyle = 'rgba(255,210,120,.5)'; for (let w = 0; w < 6; w++) if ((i + w) % 3) g.fillRect(x + 6 + (w % 2) * 14, 240 - h + Math.floor(w / 2) * 16, 7, 7); }
        g.fillStyle = '#2a2a30'; g.fillRect(0, 226, 360, 40);
        for (let i = 0; i < 4; i++) zed(g, ((t * 12 + i * 95) % 420) - 30, 258, .9, t + i);
        const hx = ((t * 40) % 520) - 80; g.fillStyle = '#14161c'; g.fillRect(hx, 50, 40, 12); g.fillRect(hx + 36, 54, 22, 4); g.fillRect(hx + 10, 44, 3, 6); g.fillRect(hx - 10 + Math.sin(t * 40) * 20, 42, 50, 2);
        g.fillStyle = 'rgba(255,255,255,.08)'; for (let y = 0; y < 300; y += 4) g.fillRect(0, y, 360, 1); hqlTxt(g, 'CAM 3 · DOWNTOWN', 90, 22, 13, '#fff', 'center', 3); hqlTxt(g, new Date().toTimeString().slice(0, 8), 310, 22, 13, '#fff', 'center', 3);
      } else {
        g.fillStyle = '#2a6aa8'; g.fillRect(0, 0, 360, 300); g.fillStyle = '#5fae5a'; g.beginPath(); g.moveTo(40, 60); g.lineTo(220, 40); g.lineTo(300, 120); g.lineTo(250, 230); g.lineTo(80, 220); g.lineTo(30, 140); g.fill(); hqlK(g, 3); g.stroke();
        const ic = (x, y, k) => { if (k === 0) { g.fillStyle = '#ffd23f'; hqlO(g, x, y, 14); g.fill(); g.stroke(); } else { g.fillStyle = '#e8eef4'; hqlO(g, x - 8, y, 10); g.arc(x + 6, y - 4, 12, 0, 7); g.arc(x + 14, y + 3, 8, 0, 7); g.fill(); g.stroke(); if (k === 2) { g.strokeStyle = '#4da3ff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 8 + i * 8, y + 14 + ((t * 30 + i * 5) % 10)); g.lineTo(x - 11 + i * 8, y + 22 + ((t * 30 + i * 5) % 10)); g.stroke(); } g.strokeStyle = '#0e1014'; } } };
        ic(100, 100, 0); ic(200, 80, 1); ic(170, 170, 2); hqlTxt(g, '21°', 100, 132, 18, '#fff'); hqlTxt(g, '17°', 205, 110, 18, '#fff'); hqlTxt(g, '14°', 170, 205, 18, '#fff');
        hqlTxt(g, 'CHANCE OF ZOMBIES: 100%', 180, 252, 18, '#ffd23f', 'center', 4);
      }
      g.fillStyle = '#e8383d'; g.fillRect(0, 270, 360, 30); g.fillStyle = '#0e1014'; g.fillRect(0, 270, 70, 30); hqlTxt(g, 'DEN', 35, 285, 16, '#ffd23f', 'center', 0);
      g.save(); g.beginPath(); g.rect(72, 270, 288, 30); g.clip(); const s = HL.join('   •   '), w = s.length * 7.4; g.font = "800 14px Nunito,sans-serif"; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(s, 360 - (t * 60) % (w + 300), 286); g.restore();
    };
    return G;
  }

  /* ================= MUSIC: the jukebox (the game's own song, three synthesised tunes, or off) ================= */
  const HQL_SONGS = [
    { id: 'radio', n: 'Hero of the Game', s: 'The house radio: the game\'s own song' },
    { id: 'groove', n: 'Rust Belt Groove', s: 'Funky bass and a lazy beat', bpm: 96, ch: [45, 48, 50, 43], q: 'K.h.S.h.K.K.S.h.', b: [0, -1, 12, 0, -1, 7, 10, 12], m: [12, -1, 15, 17, -1, 15, 12, -1, 10, 12, -1, -1, 7, -1, 10, -1] },
    { id: 'neon', n: 'Neon Nights', s: 'Synthwave for the generator room', bpm: 112, ch: [50, 46, 48, 45], q: 'KhShKhSh', b: [0, 0, 12, 0, 0, 12, 0, 7], m: [7, -1, 12, -1, 14, 12, 7, -1, 5, -1, 7, -1, 3, -1, 2, -1], arp: 1 },
    { id: 'waltz', n: 'Campfire Waltz', s: 'Bells under the stars', bpm: 132, ch: [48, 53, 55, 48], q: 'K.h.h.', b: [0, -1, -1, -1, 7, -1], m: [16, -1, 19, 17, -1, 16, 14, -1, 12, -1, -1, -1], w: 1 },
    { id: 'off', n: 'Silence', s: 'Music off' },
  ];
  const HQLM = { id: '', out: null, iv: 0, nb: 0, bi: 0 };
  const hqlMtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function hqlDuck(on) { try { if (typeof MU !== 'object' || !MU.menu) return; const c = K.ac; if (on) { MU.menu.gain.cancelScheduledValues(c.currentTime); MU.menu.gain.setTargetAtTime(0, c.currentTime, .3); } else MU.lvl = -1; } catch (e) {} }
  function hqlMusic(id, quiet) {
    const sg = HQL_SONGS.find(s => s.id === id) || HQL_SONGS[0]; HQLM.id = sg.id; const a = hqlA(); a.music = sg.id; if (!quiet) { hqlSave(); hqlTrack('music'); }
    clearInterval(HQLM.iv); HQLM.iv = 0; hqlDuck(sg.id !== 'radio');
    if (!sg.bpm) return sg;
    try { const c = K.ac || (K.audio && K.audio()); if (!c) return sg; if (!HQLM.out) { HQLM.out = c.createGain(); HQLM.out.connect(c.destination); }
      HQLM.nb = c.currentTime + .1; HQLM.bi = 0; HQLM.iv = setInterval(() => hqlMuTick(c, sg), 100); hqlMuTick(c, sg); } catch (e) {}
    return sg;
  }
  function hqlMuTick(c, sg) {
    try {
      const v = (K.save && K.save.mute) || document.hidden ? 0 : (typeof auV === 'function' ? auV('vMus') : .55) * .8; HQLM.out.gain.setTargetAtTime(v, c.currentTime, .1);
      if (c.state !== 'running') return; if (HQLM.nb < c.currentTime) HQLM.nb = c.currentTime + .05;
      const e = 60 / sg.bpm / 2, bar = sg.w ? 6 : 8;
      while (HQLM.nb < c.currentTime + .35) {
        const i = HQLM.bi, t = HQLM.nb, ci = Math.floor(i / bar) % 4, r = sg.ch[ci], st = i % bar, d = sg.q[st % sg.q.length], o = HQLM.out;
        if (d === 'K') muKick(c, o, t, .5); if (d === 'S') muSnare(c, o, t, .18, AU.white); if (d === 'h') muHat(c, o, t, .06, AU.white, false);
        const bn = sg.b[st % sg.b.length]; if (bn >= 0) muPluck(c, o, hqlMtof(r - 12 + bn), t, .32, 900);
        if (sg.arp) { const ar = [0, 3, 7, 12, 15, 12, 7, 3]; muPluck(c, o, hqlMtof(r + 12 + ar[st % 8] + (ci === 3 ? 1 : 0)), t, .1, 2600); }
        if (sg.w && (st === 2 || st === 4)) for (const k of [4, 7]) muBell(c, o, hqlMtof(r + 12 + k), t, .5, .05);
        const mn = sg.m[(i % (bar * 2))]; if (mn >= 0) { if (sg.w) muBell(c, o, hqlMtof(r + mn + 12), t, .9, .1); else if (typeof muLead === 'function') muLead(c, o, hqlMtof(r + mn + 12), t, e * 1.6, .045, 1800); }
        HQLM.nb += e; HQLM.bi++;
      }
    } catch (e) {}
  }
  const hqlMusicStop = () => { clearInterval(HQLM.iv); HQLM.iv = 0; HQLM.id = ''; hqlDuck(false); };
  function hqlMusicNext() { const i = HQL_SONGS.findIndex(s => s.id === (HQLM.id || hqlA().music || 'radio')); return hqlMusic(HQL_SONGS[(i + 1) % (HQL_SONGS.length - 1)].id); }
  function hqlMusicPanel() {
    const p = hqlShell('Jukebox', 'Pick a song for the whole headquarters', '#3a1a3a', 1), body = document.createElement('div'); body.className = 'hql-body'; p.appendChild(body);
    const draw = () => { const cur = HQLM.id || hqlA().music || 'radio'; body.innerHTML = `<div class="hql-songs">${HQL_SONGS.map(s => `<button class="hql-song${s.id === cur ? ' on' : ''}" data-song="${s.id}">${hqlIC(s.id === 'off' ? 'mute' : 'music')}<span>${hqlE(s.n)}<small>${hqlE(s.s)}</small></span></button>`).join('')}</div>`; };
    body.onclick = e => { const b = e.target.closest('[data-song]'); if (!b) return; hqlMusic(b.dataset.song); hqlSnd('tap'); draw(); };
    draw(); return p;
  }

  /* ================= CONVERSATIONS ================= */
  function hqlFace(look, sz = 72) {
    const cv = document.createElement('canvas'); cv.width = cv.height = sz * 2; const g = cv.getContext('2d'); g.scale(sz / 36, sz / 36); const L = look || {};
    g.fillStyle = L.top || '#4da3ff'; hqlK(g, 2.5); g.beginPath(); g.moveTo(6, 72); g.quadraticCurveTo(36, 38, 66, 72); g.fill(); g.stroke();
    g.fillStyle = L.skin || '#e8b48a'; hqlO(g, 36, 34, 16); g.fill(); g.stroke();
    const hs = L.hairStyle || 'short'; g.fillStyle = L.hair || '#3a2a1a';
    if (hs !== 'bald') { g.beginPath(); if (hs === 'afro') g.arc(36, 26, 19, Math.PI * .9, Math.PI * 2.1); else if (hs === 'mohawk') { g.rect(32, 8, 8, 16); } else if (hs === 'long') { g.arc(36, 30, 18, Math.PI, 0); g.rect(18, 30, 6, 20); g.rect(48, 30, 6, 20); } else g.arc(36, 30, 17, Math.PI * 1.05, Math.PI * 1.95); g.fill(); if (hs === 'bun' || hs === 'pony') { hqlO(g, hs === 'bun' ? 36 : 54, hs === 'bun' ? 13 : 26, 6); g.fill(); } }
    if (L.hat) { g.fillStyle = L.hat; g.beginPath(); g.ellipse(36, 20, 18, 7, 0, Math.PI, 0); g.fill(); g.stroke(); g.fillRect(18, 19, 36, 4); }
    g.fillStyle = '#14161c'; hqlO(g, 30, 35, 2); g.arc(42, 35, 2, 0, 7); g.fill(); g.lineWidth = 2; g.beginPath(); g.arc(36, 40, 5, .3, Math.PI - .3); g.stroke();
    cv.style.width = cv.style.height = sz + 'px'; return cv;
  }
  function hqlTalkClose() { const d = document.getElementById('hqlDlg'); if (d) d.remove(); }
  function hqTalk(id) {
    try {
      hqlCss(); hqlTalkClose(); const all = typeof hqSurvivors === 'function' ? hqSurvivors() : [], s = all.find(q => q.id === id) || (HQ_SBY[id] && Object.assign({ rescued: true, bonus: HQ_SBY[id].bonus.txt }, HQ_SBY[id]));
      if (!s) return false; const D = typeof HQ_SBY !== 'undefined' ? HQ_SBY[id] || {} : {}, lines = s.lines || D.lines || ['Good to see you.'];
      const d = document.createElement('div'); d.className = 'hql-dlg u-ui'; d.id = 'hqlDlg'; document.body.appendChild(d);
      let line = lines[Math.floor(R() * lines.length)], note = '';
      const draw = () => {
        const ms = (typeof hqMissions === 'function' ? hqMissions(true) : []).find(m => m.id === (s.mis || D.mis)), r = ms && ms.rew;
        const rw = r ? [r.cash ? (money(r.cash)) : '', r.xp ? r.xp + ' XP' : '', ...Object.keys(r.mats || {}).map(k => r.mats[k] + ' ' + hqlMatN(k)), r.item && HQ_FBY[r.item] ? HQ_FBY[r.item].n : '', r.cos && COSBY[r.cos] ? COSBY[r.cos].name + ' (cosmetic)' : ''].filter(Boolean).join(' · ') : '';
        let mis = '';
        if (ms) mis = `<div class="hql-sec" style="--c:#4da3ff"><h4>${hqlE(ms.n)}</h4><div>${hqlE(ms.t)}</div>${ms.done ? '' : `<div class="hql-bar"><u style="width:${(ms.prog / ms.need * 100).toFixed(1)}%"></u></div><div>${ms.prog} / ${ms.need}</div>`}<div style="color:#ffc531">Reward: ${hqlE(rw)}</div>
          ${ms.got ? '<button class="u-btn done" disabled>DONE</button>' : ms.done ? '<button class="u-btn pri claim" data-t="claim">CLAIM</button>' : ''}</div>`;
        let svc = '', role = s.role || D.role;
        if (role === 'merchant') { const dl = typeof hqDeal === 'function' ? hqDeal() : null, f = dl && HQ_FBY[dl.id], c = f && typeof hqCost === 'function' ? hqCost('buy', dl.id) : null, ok = c && typeof hqCan === 'function' && hqCan(c).ok;
          svc = f ? `<h4>Today's deal</h4><div><b>${hqlE(f.n)}</b>: ${Math.round(dl.off * 100)}% off · <s>${money(f.p)}</s> <b style="color:#ffc531">${money(c.cash)}</b><br>A new deal every day.</div><button class="u-btn ${ok ? 'pri' : 'off'}" data-t="deal" ${ok ? '' : 'disabled'}>BUY</button>` : '<h4>Deals</h4><div>Nothing for sale right now.</div>'; }
        else if (role === 'mechanic') svc = `<h4>The garage</h4><div>Paint jobs, mods and upgrades for your cars.</div><button class="u-btn pri" data-t="garage">CUSTOMIZE CARS</button>`;
        else if (role === 'engineer') svc = `<h4>Crafting</h4><div>Build furniture from your materials at the workbench${S && typeof hqHas === 'function' && hqHas('tech') ? ' (electronics 25% cheaper)' : ''}.</div><button class="u-btn pri" data-t="craft">OPEN CRAFTING</button>`;
        else if (role === 'gardener') svc = `<h4>The garden</h4><div>Everything grows twice as fast while I'm here.</div><button class="u-btn pri" data-t="garden">OPEN THE GARDEN</button>`;
        else if (role === 'cook') { const rd = typeof hqMealReady === 'function' && hqMealReady(); svc = `<h4>Daily meal</h4><div>${rd ? 'A hot plate for you. Bonus XP!' : 'You ate today. Come back tomorrow.'}</div><button class="u-btn ${rd ? 'pri' : 'off'}" data-t="meal" ${rd ? '' : 'disabled'}>${rd ? 'EAT' : 'TOMORROW'}</button>`; }
        else if (role === 'dj') { const cur = HQL_SONGS.find(q => q.id === (HQLM.id || hqlA().music || 'radio')); svc = `<h4>The jukebox</h4><div>Now playing: <b>${hqlE(cur ? cur.n : '')}</b></div><button class="u-btn pri" data-t="song">NEXT SONG</button>`; }
        else svc = `<h4>Always on</h4><div>${hqlE(s.bonus || (D.bonus && D.bonus.txt) || '')}. Nothing to do: it just works.</div>`;
        d.innerHTML = `<div class="hql-card"><div class="hql-who"><span data-face></span><div style="flex:1;min-width:0"><div class="n">${hqlE(s.n)}</div><span class="u-chip">${hqlE(role === 'dj' ? 'DJ' : (role || '').replace(/^./, c => c.toUpperCase()))}</span><div style="margin-top:4px;font:700 12px/1.3 Nunito,sans-serif;color:#a3abb9">${hqlE(s.pers || D.pers || '')}</div></div><button class="hql-x" data-t="x" style="width:40px;height:40px;background:#2e3340">${hqlIC('close') || 'X'}</button></div>
          <div class="hql-say">${hqlE(line)}</div>${note ? `<div class="hql-hint" style="color:#a6ea5c">${hqlE(note)}</div>` : ''}
          <div class="hql-sec" style="--c:#a6ea5c"><h4>What I do for you</h4><div>${hqlE(s.bonus || (D.bonus && D.bonus.txt) || '')}</div></div>${mis}<div class="hql-sec">${svc}</div>
          <div class="hql-row"><button class="u-btn" data-t="more">TALK MORE</button><button class="u-btn pri" data-t="x">BYE</button></div></div>`;
        d.querySelector('[data-face]').appendChild(hqlFace(s.look || D.look, 64));
      };
      d.onclick = e => {
        if (e.target === d) { hqlTalkClose(); return; } const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; hqlSnd('tap');
        if (t === 'x') { hqlTalkClose(); return; }
        if (t === 'more') line = lines[(lines.indexOf(line) + 1) % lines.length];
        else if (t === 'claim') { const ms = s.mis || D.mis; if (typeof hqClaim === 'function' && hqClaim(ms)) { note = 'Mission reward claimed!'; hqlSnd('win'); } }
        else if (t === 'deal') { const dl = hqDeal(); if (dl && typeof hqBuy === 'function' && hqBuy(dl.id, 'cash')) { note = 'Bought! It is in your storage.'; hqlSnd('coin'); } }
        else if (t === 'garage') { hqlTalkClose(); try { if (typeof openMeta === 'function') openMeta('garage', 'hqlNone'); } catch (q) {} return; }
        else if (t === 'craft') { hqlTalkClose(); try { if (typeof hqPanel === 'function') hqPanel('build', { pay: 'craft' }); } catch (q) {} return; }
        else if (t === 'garden') { hqlTalkClose(); hqActivity('garden'); return; }
        else if (t === 'meal') { const xp = typeof hqMeal === 'function' ? hqMeal() : 0; if (xp) { note = `Delicious! +${xp} XP`; hqlSnd('coin'); } }
        else if (t === 'song') { const sg = hqlMusicNext(); note = 'Now playing: ' + sg.n; }
        draw();
      };
      draw(); hqlTrack('talk'); const pp = HQLF.ppl.find(q => q.id === id); if (pp) { pp.talkT = 4; pp.st = 'talk'; } return true;
    } catch (e) { console.error('[HQ life] talk', e); return false; }
  }

  /* ================= THE SURVIVORS' DAY ================= */
  // Each rescued survivor is a person (hqPerson) in WORLD's scene. A decision a few times a second at most: pick something
  // to do (weighted by role, time of day and their room), walk there along hqNav, do it for a while. Only those on the
  // shown floor are drawn and animated (at most 12); the rest just keep their timers.
  const HQLF = { on: false, ppl: [], grp: null, scene: null, t: 0, used: {}, bub: [] };
  const HQL_DO = { seat: 'sit', bed: 'sleep', plant: 'water', work: 'work', cook: 'work', tv: 'idle', hoop: 'wave', arcade: 'work', pool: 'swim', wander: 'idle', music: 'dance' };
  const HQL_ROLEW = { mechanic: { work: 5 }, engineer: { work: 5, arcade: 1 }, gardener: { plant: 6 }, cook: { cook: 6 }, dj: { music: 4, arcade: 2, tv: 1 }, medic: { seat: 2, work: 1 }, guard: { wander: 4 }, scavenger: { wander: 3, work: 1 }, collector: { seat: 2, tv: 2 }, merchant: { seat: 2, cook: 1 } };
  const HQL_CHAT = ['Nice day for it.', 'Did you hear that?', 'Beans again?', 'I miss pizza.', 'Who left the lights on?', 'Good run today!', 'Ha! No way.', 'Same old, same old.', 'Pass the wrench?', 'Love what you did with the place.', 'Quiet out there.', 'You hungry?'];
  function hqLifeScene(sc) { HQLF.scene = sc || null; if (HQLF.grp && sc && HQLF.grp.parent !== sc) sc.add(HQLF.grp); }
  const hqlSc = () => { if (HQLF.scene) return HQLF.scene; try { if (typeof hqWorldScene === 'function') return hqWorldScene(); if (typeof HQW === 'object' && HQW) return HQW.sc || null; } catch (e) {} return null; };
  const hqlSpots = k => { try { return typeof hqSpots === 'function' ? hqSpots(k) || [] : []; } catch (e) { return []; } };
  const hqlFloor = () => { try { if (typeof HQW === 'object' && HQW && HQW.sc) return HQW.f | 0; if (typeof hqAvatar === 'object') return hqAvatar.f | 0; } catch (e) {} return typeof HQ === 'object' ? HQ.floor | 0 : 0; };
  const hqlNight = () => { try { if (typeof hqwNight === 'function') return hqwNight() > .5; } catch (e) {} const h = new Date(hqlNow()).getHours(); return h >= 23 || h < 6; };
  const hqlRoomOf = sp => { if (sp.room) return sp.room; try { return typeof hqRoomAt === 'function' ? hqRoomAt(sp.x / HQ_CELL, sp.z / HQ_CELL, sp.f || 0) : null; } catch (e) { return null; } };
  function hqLifeEnter() {
    HQLF.on = true; HQLF.t = 0; HQLF.used = {}; hqlCss(); hqlRoster();
    const m = hqlA().music; if (m && m !== 'radio') hqlMusic(m, true);
    hqlGardenSync();
  }
  function hqLifeExit() {
    HQLF.on = false; hqlClose(); hqlTalkClose(); hqlMusicStop();
    for (const p of HQLF.ppl) { if (p.bub) p.bub.remove(); hqlUnrig(p); } HQLF.ppl = []; if (HQLF.grp && HQLF.grp.parent) HQLF.grp.parent.remove(HQLF.grp); HQLF.grp = null;
  }
  // (re)build the roster from CORE: one person per rescued survivor
  function hqlRoster() {
    const list = (typeof hqSurvivors === 'function' ? hqSurvivors() : []).filter(s => s.rescued), keep = [];
    for (const s of list) { let p = HQLF.ppl.find(q => q.id === s.id); if (!p) p = { id: s.id, s, x: 0, z: 0, f: 0, a: 0, st: 'idle', tm: R() * 2, path: null, spot: null, rig: null, anim: 'idle', placed: false, talkT: 0 }; p.s = s; keep.push(p); }
    for (const p of HQLF.ppl) if (!keep.includes(p)) { hqlUnrig(p); if (p.bub) p.bub.remove(); }
    HQLF.ppl = keep;
  }
  function hqlUnrig(p) { if (!p.rig) return; try { if (p.wn && typeof hqWorldRemove === 'function') hqWorldRemove(p.rig.g); else if (p.rig.g.parent) p.rig.g.parent.remove(p.rig.g); } catch (e) {} try { const sk = new Set(); p.rig.g.traverse(o => { if (o.isSkinnedMesh && o.skeleton) sk.add(o.skeleton); }); for (const k of sk) k.dispose(); } catch (e) {} p.rig = p.wn = null; }   // the bone texture goes too (FIX)
  function hqlPick(p) {   // what to do next
    const role = p.s.role, w = Object.assign({ seat: 2, tv: 1.2, hoop: .7, arcade: .7, pool: .5, wander: 1.2, chat: 1.4, music: .4 }, HQL_ROLEW[role] || {});
    if (hqlNight()) { if (hqlSpots('bed').some(q => !HQLF.used[q.x + ',' + q.z + ',' + (q.f || 0)])) return 'bed'; w.hoop = w.arcade = w.music = w.pool = 0; w.seat += 3; w.tv += 2; }
    let tot = 0; for (const k in w) tot += w[k]; let r = R() * tot; for (const k in w) { r -= w[k]; if (r <= 0) return k; } return 'seat';
  }
  function hqlGo(p, kind) {
    if (kind === 'chat') { const o = HQLF.ppl.find(q => q !== p && q.f === p.f && (q.st === 'do' || q.st === 'idle') && !q.with && hyp(q.x - p.x, q.z - p.z) < HQ_CELL * 10); if (o) { p.with = o; o.with = p; hqlWalk(p, o.x + HQ_CELL * 1.2, o.z, o.f, { kind: 'chat' }); return; } kind = 'wander'; }
    let sp = null;
    if (kind === 'wander') { const all = ['seat', 'work', 'tv', 'plant', 'cook'].flatMap(hqlSpots).filter(q => (q.f || 0) === p.f); const mine = all.filter(q => hqlRoomOf(q) === p.s.room); const pool = mine.length && R() < .7 ? mine : all; for (let k = 0; k < 6 && pool.length; k++) { const b = pool[Math.floor(R() * pool.length)], x = b.x + (R() - .5) * HQ_CELL * 7, z = b.z + (R() - .5) * HQ_CELL * 7; if (k < 5 && HQLF.ppl.some(q => q !== p && hyp(q.x - x, q.z - z) < HQ_CELL * 1.6)) continue; sp = { x, z, f: b.f || 0, a: R() * 6.3, wander: 1 }; break; } }
    else { const all = hqlSpots(kind).filter(q => !HQLF.used[q.x + ',' + q.z + ',' + (q.f || 0)]), mine = all.filter(q => hqlRoomOf(q) === p.s.room); const pool = mine.length && R() < .75 ? mine : all.filter(q => (q.f || 0) === p.f).length ? all.filter(q => (q.f || 0) === p.f) : all; sp = pool[Math.floor(R() * pool.length)]; }
    if (!sp) { if (kind !== 'wander' && R() < .7) return hqlGo(p, 'wander'); p.st = 'idle'; p.tm = 2 + R() * 3; p.anim = 'idle'; return; }
    if (p.spotKey) delete HQLF.used[p.spotKey]; p.spotKey = sp.wander ? null : sp.x + ',' + sp.z + ',' + (sp.f || 0); if (p.spotKey) HQLF.used[p.spotKey] = p.id;
    hqlWalk(p, sp.x, sp.z, sp.f || 0, { kind, sp });
  }
  function hqlWalk(p, x, z, f, job) {
    p.job = job; p.st = 'walk'; p.anim = 'walk'; let path = null;
    if (f === p.f) try { if (typeof hqNav === 'function') { const r = hqNav([p.x / HQ_CELL, p.z / HQ_CELL], [x / HQ_CELL, z / HQ_CELL], f); if (r && r.length) path = r.map(c => [c[0] * HQ_CELL, c[1] * HQ_CELL]); } } catch (e) {}
    const wd = job.sp && job.sp.wander; if (wd && f === p.f && p.vis && typeof hqNav === 'function' && !path) { p.st = 'idle'; p.anim = 'idle'; p.tm = 1 + R() * 2; return; }
    if (!path) path = [[x, z]]; else if (!wd) path.push([x, z]);
    if (f !== p.f || !p.vis) { p.x = x; p.z = z; p.f = f; path = []; }   // another floor or not drawn: just be there
    p.path = path; p.pi = 0;
  }
  function hqlArrive(p) {
    const j = p.job || {}, sp = j.sp; p.st = 'do'; p.anim = j.kind === 'chat' ? 'talk' : HQL_DO[j.kind] || 'idle';
    if (sp && !sp.wander) { p.x = sp.x; p.z = sp.z; if (isFinite(sp.a)) p.a = sp.a; if (j.kind === 'pool') { p.x += Math.sin(p.a) * HQ_CELL * 1.6; p.z += Math.cos(p.a) * HQ_CELL * 1.6; } }
    if (j.kind === 'chat' && p.with) { p.a = Math.atan2(p.with.x - p.x, p.with.z - p.z); p.with.a = p.a + Math.PI; p.with.anim = 'talk'; p.with.st = 'do'; p.with.tm = 8; p.chatI = 0; p.chatT = 0; }
    p.tm = j.kind === 'bed' ? 40 + R() * 40 : j.kind === 'chat' ? 8 : (j.kind === 'wander' ? 3 : 10) + R() * 14;
  }
  function hqlSay(p, txt, sec) { p.say = txt; p.sayT = sec || 2.6; }
  // the per-frame tick (called by WORLD's hqWorldStep): cheap for everyone, animation only for those drawn
  function hqLifeStep(dt) {
    if (!HQLF.on || !(dt > 0)) return; dt = Math.min(dt, .1); HQLF.t += dt;
    if (!HQLF.ppl.length && HQLF.t % 3 < dt) hqlRoster();
    const sc = hqlSc(), fl = hqlFloor(); let drawn = 0;
    if (sc && !HQLF.grp && typeof THREE === 'object') { HQLF.grp = new THREE.Group(); HQLF.grp.name = 'hqLife'; }
    if (sc && HQLF.grp && HQLF.grp.parent !== sc) sc.add(HQLF.grp);
    for (const p of HQLF.ppl) {
      if (!p.placed) { const all = hqlSpots('seat').concat(hqlSpots('work')), mine = all.filter(q => hqlRoomOf(q) === p.s.room), b = (mine.length ? mine : all)[Math.floor(R() * Math.max(1, (mine.length ? mine : all).length))]; if (b) { p.x = b.x + HQ_CELL; p.z = b.z + HQ_CELL; p.f = b.f || 0; } p.placed = true; }
      p.vis = p.f === fl && drawn < 12 && !!HQLF.grp; if (p.vis) drawn++;
      if (p.talkT > 0) { p.talkT -= dt; p.anim = 'talk'; if (typeof hqAvatar === 'object' && hqAvatar) p.a = Math.atan2(hqAvatar.x - p.x, hqAvatar.z - p.z); }
      else if (p.st === 'walk') {
        const q = p.path[p.pi]; if (!q) hqlArrive(p);
        else { const dx = q[0] - p.x, dz = q[1] - p.z, d = hyp(dx, dz), s = 30 * dt; if (d <= s) { p.x = q[0]; p.z = q[1]; p.pi++; } else { p.x += dx / d * s; p.z += dz / d * s; p.a = Math.atan2(dx, dz); } }
      } else if ((p.tm -= dt) <= 0) { if (p.with) { const o = p.with; p.with = null; if (o.with === p) { o.with = null; o.tm = Math.min(o.tm, 1); } } hqlGo(p, hqlPick(p)); }
      if (p.st === 'do' && p.with && p.job && p.job.kind === 'chat' && (p.chatT -= dt) <= 0) { const sp = p.chatI++ % 2 ? p.with : p; hqlSay(sp, (sp.s.lines && R() < .4 ? sp.s.lines[Math.floor(R() * sp.s.lines.length)] : HQL_CHAT[Math.floor(R() * HQL_CHAT.length)]), 2.4); p.chatT = 2.6; }
      if (p.anim === 'sleep' && p.vis && (!p.sayT || p.sayT <= 0) && R() < dt * .2) hqlSay(p, 'Zzz...', 2.5);
      if (p.sayT > 0) p.sayT -= dt;
      hqlDraw(p, dt);
    }
    hqlBubbles();
  }
  function hqlDraw(p, dt) {
    if (!p.vis) { if (p.rig) p.rig.g.visible = false; return; }
    if (!p.rig) { try { if (typeof hqPerson !== 'function') return; p.rig = hqPerson(p.s.look || {}); p.rig.g.userData.npc = p.id; p.rig.g.traverse(o => { o.userData.npc = p.id; }); if (typeof hqWorldAdd === 'function') p.wn = hqWorldAdd(p.rig.g, { npc: p.id, f: p.f }); if (!p.wn) HQLF.grp.add(p.rig.g); } catch (e) { p.rig = null; return; } }
    const g = p.rig.g; g.visible = true; if (p.wn) p.wn.f = p.f; g.position.set(p.x, p.f * HQ_FH, p.z); g.rotation.y = p.a;   // MODELS' poses seat, lay down and float the body
    try { p.rig.pose(p.anim, HQLF.t + p.id.length, dt); } catch (e) {}
  }
  function hqlBubbles() {
    for (const p of HQLF.ppl) {
      const on = p.vis && p.sayT > 0 && typeof hqScreenOf === 'function';
      if (!on) { if (p.bub) p.bub.style.opacity = 0; continue; }
      if (!p.bub) { p.bub = document.createElement('div'); p.bub.className = 'hql-bub'; document.body.appendChild(p.bub); }
      if (p.bub.textContent !== p.say) p.bub.textContent = p.say;
      let s = null; try { s = hqScreenOf(p.x, p.f * HQ_FH + 44, p.z); } catch (e) {}
      if (!s) { p.bub.style.opacity = 0; continue; } const x = Array.isArray(s) ? s[0] : s.x, y = Array.isArray(s) ? s[1] : s.y;
      p.bub.style.opacity = HQL.pan ? 0 : 1; p.bub.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`;
    }
  }
  // for WORLD: who is near a point (taps, the talk prompt), and everyone's position
  function hqLifeAt(x, z, f, r = HQ_CELL * 1.5) { let b = null, bd = r; for (const p of HQLF.ppl) { if (p.f !== (f || 0)) continue; const d = hyp(p.x - x, p.z - z); if (d < bd) { bd = d; b = p.id; } } return b; }
  function hqLifePeople() { return HQLF.ppl.map(p => ({ id: p.id, n: p.s.n, x: p.x, z: p.z, f: p.f, a: p.a, anim: p.anim, vis: !!p.vis, g: p.rig ? p.rig.g : null })); }
  if (typeof hqOn === 'function') { hqOn('rescue', () => hqlRoster()); hqOn('assign', d => { const p = HQLF.ppl.find(q => d && q.id === d.id); if (p) { p.s.room = d.room; p.tm = 0; } }); }

  /* ================= THE API ================= */
  const HQL_GAMES = { hoops: hqlHoops, arcade_zombie: hqlSmash, arcade_racer: hqlRacer, claw_machine: hqlClaw, pinball: hqlPinball, pool: hqlPool, tv: hqlTV };
  const HQL_PANELS = { garden: hqlGardenPanel, stats: hqlStats, music: hqlMusicPanel };
  const HQL_ARC = ['arcade_zombie', 'arcade_racer', 'claw_machine', 'pinball'];
  // kind: 'hoops' | 'arcade' | 'pool' | 'garden' | 'stats' | 'tv' | 'music', an arcade machine id, or a furniture id;
  // spot: { u } a placed object (or { id }) to tell which machine
  function hqActivity(kind, spot) {
    try {
      hqlCss(); hqlTalkClose(); if (kind && typeof kind === 'object') { spot = spot || kind; kind = kind.kind || kind.fn || kind.id; }
      const id = spot && (spot.id || (spot.u !== undefined && (hqlHQ().placed || []).find(q => q.u === spot.u) || {}).id);
      const f = (HQ_FBY[kind] || HQ_FBY[id]);
      if (f && !HQL_GAMES[kind] && !HQL_PANELS[kind]) kind = HQL_ARC.includes(f.id) ? f.id : { arcade: 'arcade', pool: 'pool', hoop: 'hoops', tv: 'tv', music: 'music', plant: 'garden', craft: 'craft' }[f.fn] || kind;
      if (kind === 'arcade') { if (HQL_ARC.includes(id)) kind = id; else { const own = HQL_ARC.filter(q => (hqlHQ().own || {})[q] > 0); if (own.length === 1) kind = own[0]; else return hqlArcadeMenu(own.length ? own : HQL_ARC); } }
      if (kind === 'craft') { if (typeof hqPanel === 'function') hqPanel('build', { pay: 'craft' }); return null; }
      if (HQL_GAMES[kind]) return hqlGame(HQL_GAMES[kind](spot));
      if (HQL_PANELS[kind]) return HQL_PANELS[kind](spot);
      hqlToast('Nothing to do here yet', 'game'); return null;
    } catch (e) { console.error('[HQ life] activity', kind, e); hqlClose(); return null; }
  }
  function hqlArcadeMenu(list) {
    const p = hqlShell('Arcade', 'Pick a machine', '#2a1f3d', 1), body = document.createElement('div'); body.className = 'hql-body'; p.appendChild(body);
    body.innerHTML = `<div class="hql-songs">${list.map(id => `<button class="hql-song" data-g="${id}">${hqlIC('star')}<span>${hqlE(typeof HQ_FBY !== 'undefined' ? HQ_FBY[id].n.replace('Arcade: ', '') : id)}<small>Best: ${hqlA().arcade[id] || 0}</small></span></button>`).join('')}</div>`;
    body.onclick = e => { const b = e.target.closest('[data-g]'); if (b) hqActivity(b.dataset.g); };
    return p;
  }
  // test helpers (only with ?hqtest in the address)
  if (/hqtest/.test(location.search)) window.HQLIFE = {
    act: (k, s) => { hqActivity(k, s); return !!(HQL.game || HQL.pan); }, game: () => HQL.game, close: hqlClose, a: () => hqlA(), talk: hqTalk,
    run: (sec, draw) => { for (let t = 0; t < sec; t += 1 / 60) hqlFrame(1 / 60, !draw); hqlFrame(0); return HQL.game && { score: HQL.game.score, over: HQL.game.over }; },
    clock: ms => { HQL.clock += ms; if (HQL.gardenDraw) HQL.gardenDraw(); return HQL.clock; }, res: () => HQL.res, garden: hqGarden, plant: hqlPlant, water: hqlWater, harvest: hqlHarvest,
    music: hqlMusic, mu: () => HQLM.id, ppl: () => HQLF.ppl, people: hqLifePeople, step: hqLifeStep, enter: hqLifeEnter, exit: hqLifeExit, roster: hqlRoster,
    scene: hqLifeScene, spots: hqlSpots, env: () => ({ sc: !!hqlSc(), grp: !!HQLF.grp, f: hqlFloor(), scr: typeof hqScreenOf, step: typeof hqWorldStep, add: typeof hqWorldAdd, spots: ['seat', 'bed', 'work', 'plant', 'tv', 'cook', 'hoop', 'arcade', 'pool', 'music'].map(k => k + hqlSpots(k).length).join(' ') }),
    perf: (n = 600) => { const t0 = performance.now(); for (let i = 0; i < n; i++) hqLifeStep(1 / 60); return (performance.now() - t0) / n; },
  };
