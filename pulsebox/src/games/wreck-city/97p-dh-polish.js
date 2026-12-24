  /* ==========================================================================
     Dead Highway polish: equipment bolting on and the deck growing (animated, with their own sounds), and a common
     industrial look for the in-level screens (pause, level end, boss entrance, buttons, the upgrade bar)
     ========================================================================== */
  const DHPO = { run: null, cells: null, us: null, lv: null, bounce: 0 };

  // called after every rebuild of the fortress: what is new since the last one in the same level gets a show
  function dhpFortBuilt(F, deck, zOf) {
    const CS = DH_CS, cells = new Map();
    for (const key of deck.cells.keys()) { const [s, x, z] = key.split(':').map(Number), z0 = zOf(s, z); cells.set(x + ',' + Math.round(z0 / CS), [(x + .5) * CS, z0 + CS / 2]); }
    const us = new Set(), lv = new Map(); for (const H of F.heads) if (H.u != null) { us.add(H.u); lv.set(H.u, H.it ? H.it.lv : 0); }
    const r = DH.run, live = r && typeof DHUC !== 'undefined' && DHUC.on && !DHUC.sim && DHPO.run === r && DHPO.cells;
    if (live) {
      const fx = r.F.x, add = [...cells.keys()].filter(k => !DHPO.cells.has(k)); let nNew = 0, nUp = 0;
      for (const H of F.heads) {
        if (H.u == null) continue;
        if (!DHPO.us.has(H.u)) { H.pop = 0; nNew++; dhPuff(fx + H.x, F.yd + .2, H.z, 5, '#c8bca4', .45); dhRing(fx + H.x, H.z, 3, '#ffd27a', .45); }
        else if ((DHPO.lv.get(H.u) || 0) < lv.get(H.u)) { H.pop = .5; nUp++; dhSparks(fx + H.x, F.yd + 1, H.z, 8, '#9be8ff'); }
      }
      if (add.length) {   // the deck grew: the truck dips on its springs and the new plates spark as they are welded on
        DHPO.bounce = 1; const n = Math.min(14, add.length);
        for (let i = 0; i < n; i++) { const c = cells.get(add[Math.floor(i * add.length / n)]); dhSparks(fx + c[0], F.yd + .1, c[1], 4, '#ffd27a'); dhPuff(fx + c[0], F.yd, c[1], 1, '#b8ad96', .5); }
        dhpSfx('grow');
      } else if (nNew || nUp) DHPO.bounce = Math.max(DHPO.bounce, .4);
      if (nNew) setTimeout(() => dhpSfx('install'), 90); else if (nUp) dhpSfx('lvup');
    }
    DHPO.run = r || null; DHPO.cells = cells; DHPO.us = us; DHPO.lv = lv;
  }

  // every frame: new equipment drops onto its mount and settles with a little overshoot; the truck bounces on its springs
  function dhpFortFrame(F, dt) {
    for (const H of F.heads) {
      if (H.pop === undefined || !H.g) continue;
      H.pop = Math.min(1, H.pop + dt / .5); const t = H.pop, u = t - 1, s = 1 + 2.7 * u * u * u + 1.7 * u * u;
      H.g.scale.setScalar(Math.max(.01, s)); H.g.position.y = H.y + Math.max(0, 1 - t * 1.7) * 2.2;
      if (t >= 1) { H.pop = undefined; H.g.scale.setScalar(1); H.g.position.y = H.y; }
    }
    if (DHPO.bounce > 0) { DHPO.bounce = Math.max(0, DHPO.bounce - dt * 1.4); const k = DHPO.bounce, w = Math.sin((1 - k) * 18); F.g.position.y -= w * .26 * k; F.g.scale.y = 1 + w * .02 * k; }
    else if (F.g.scale.y !== 1) F.g.scale.y = 1;
  }

  // a ratchet and a clank for equipment going on; a heavy weld and thump for the deck growing; a chime for a level-up
  function dhpSfx(k) {
    try { const out = dhOut(); if (!out) return; const t = AU.ctx.currentTime + .005;
      if (k === 'install') { auNoise(.07, .12, 'bandpass', 2800, 1200, out, t, 1.4); [0, .06, .12].forEach((d, i) => auTone('square', 210 - i * 25, 110, .04, .045, out, t + .05 + d)); auRing(1250, [[1, 1], [2.76, .4]], .4, .05, out, t + .2); }
      else if (k === 'grow') { auNoise(.4, .1, 'lowpass', 1100, 180, out, t, .9, true); auTone('sawtooth', 72, 44, .32, .06, out, t); auRing(430, [[1, 1], [2.4, .5], [3.9, .2]], .55, .05, out, t + .12); auRing(560, [[1, 1], [2.4, .4]], .45, .04, out, t + .26); }
      else if (k === 'lvup') [0, 5, 9].forEach((s, i) => auTone('triangle', 660 * Math.pow(2, s / 12), 660 * Math.pow(2, s / 12) * 1.01, .1, .04, out, t + i * .05));
    } catch (e) {}
  }

  // the screens: one industrial style (riveted steel panels, a hazard stripe, a soft blur over the road behind)
  const DHP_CSS = `
#dhUI .dh-hud{transition:opacity .35s,transform .35s}
#dhUI:has(.dh-bint:not(.out)) .dh-hud,#dhUI:has(.dh-bint:not(.out)) .dh-dist{opacity:0;transform:translateY(-14px)}
#dhUI .dh-sky,#dhUI .dh-sup,#dhUI .dh-dist{transition:opacity .3s}
#dhUI:has(.dh-bint:not(.out)) .dh-sky,#dhUI:has(.dh-bint:not(.out)) .dh-sup,#dhUI:has(.dh-end) .dh-sky,#dhUI:has(.dh-end) .dh-dist,#dhUI:has(.dh-end) .dh-sup,#dhUI:has(.dh-dlg) .dh-sky,#dhUI:has(.dh-dlg) .dh-dist{opacity:0;pointer-events:none}
#dhUI button{transition:transform .08s ease-out,filter .12s}
#dhUI button:not(.uc-card):not(:disabled):active{transform:translateY(2px) scale(.96);filter:brightness(.9)}
#dhUI .dh-go{position:relative;overflow:hidden}
#dhUI .dh-go::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.38),transparent);transform:skewX(-18deg);animation:dhpShine 3.4s ease-in-out infinite;pointer-events:none}
@keyframes dhpShine{0%,60%{left:-60%}100%{left:130%}}
#dhUI .dh-dlg,#dhUI .dh-end{-webkit-backdrop-filter:blur(3px) saturate(.85);backdrop-filter:blur(3px) saturate(.85)}
#dhUI .dh-dlg>div,#dhUI .dh-end .card{position:relative;overflow:hidden;padding-top:20px;
 background:radial-gradient(circle at 11px 11px,#a4adb8 0 2.6px,#262a32 3.2px,transparent 4.2px),radial-gradient(circle at calc(100% - 11px) 11px,#a4adb8 0 2.6px,#262a32 3.2px,transparent 4.2px),
 radial-gradient(circle at 11px calc(100% - 11px),#a4adb8 0 2.6px,#262a32 3.2px,transparent 4.2px),radial-gradient(circle at calc(100% - 11px) calc(100% - 11px),#a4adb8 0 2.6px,#262a32 3.2px,transparent 4.2px),
 linear-gradient(180deg,#343a46,#252a33 38%,#1c1f26);
 box-shadow:inset 0 2px 0 rgba(255,255,255,.13),inset 0 -3px 0 rgba(0,0,0,.35),0 6px 0 #0e1014,0 16px 32px rgba(0,0,0,.6);animation:dhpIn .3s cubic-bezier(.2,1.4,.4,1) both}
#dhUI .dh-dlg>div::before,#dhUI .dh-end .card::before{content:"";position:absolute;left:0;right:0;top:0;height:8px;background:repeating-linear-gradient(-45deg,#ffc531 0 9px,#1c1e24 9px 18px);box-shadow:0 2px 0 rgba(0,0,0,.4)}
#dhUI .dh-end.fail .card::before{background:repeating-linear-gradient(-45deg,#ff5a4a 0 9px,#1c1e24 9px 18px)}
#dhUI .dh-dlg h3{font-size:28px;letter-spacing:.05em;text-shadow:0 3px 0 #0e1014}
#dhUI .dh-end h1{animation:dhpH .5s cubic-bezier(.2,1.6,.4,1) both}
#dhUI .dh-end .card{animation-delay:.12s}#dhUI .dh-end>.dh-go,#dhUI .dh-end>.dh-row{animation:dhpIn .3s .22s cubic-bezier(.2,1.4,.4,1) both}
#dhUI .dh-end .ln{padding:3px 2px;border-bottom:1px solid rgba(255,255,255,.06)}#dhUI .dh-end .ln:last-of-type{border-bottom:0}
@keyframes dhpIn{from{opacity:0;transform:scale(.9) translateY(14px)}}
@keyframes dhpH{from{opacity:0;transform:scale(.6)}}
#dhUI .dh-xp b::after{content:"";position:absolute;left:2px;right:2px;top:1px;height:38%;border-radius:99px;background:linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.08))}
#dhUI .dh-xp b::before{content:"";position:absolute;top:0;bottom:0;right:0;width:10px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55));border-radius:99px}
.uc-dim{-webkit-backdrop-filter:blur(3px) saturate(.8);backdrop-filter:blur(3px) saturate(.8)}
.uc-ban-p>span,.uc-ban-p>b{position:relative;z-index:1}
.uc-ban-p::after{content:"";position:absolute;inset:0;pointer-events:none;
 background:radial-gradient(circle at 9% 28%,rgba(150,74,30,.45) 0 4%,rgba(150,74,30,.18) 7%,transparent 11%),radial-gradient(circle at 91% 74%,rgba(150,74,30,.4) 0 3%,rgba(150,74,30,.15) 6%,transparent 10%),
 radial-gradient(circle at 63% 8%,rgba(150,74,30,.3) 0 2%,transparent 6%),radial-gradient(ellipse at 30% 100%,rgba(0,0,0,.3),transparent 40%),
 repeating-linear-gradient(97deg,transparent 0 29px,rgba(255,255,255,.07) 29px 30px,transparent 30px 71px),repeating-linear-gradient(-12deg,transparent 0 41px,rgba(0,0,0,.14) 41px 42px,transparent 42px 90px)}
`;
  try { if (typeof document !== 'undefined' && !document.getElementById('dhpCss')) { const s = document.createElement('style'); s.id = 'dhpCss'; s.textContent = DHP_CSS; document.head.appendChild(s); } } catch (e) {}
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.fail = () => { if (DH.run) dhFortDown(); }; } catch (e) {}
