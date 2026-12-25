/* PULSE WEDNESDAY: plays one game in a canvas (browser only). Runs the simulation at a fixed 60 steps a second (it
   catches up after a stall instead of slowing down, so a hidden tab can't buy extra time), records every input change
   for the server's replay, and adds sound, particles and screen shake on top.
     PW.play(host, key, seed, { onEnd({ log, ticks, score, stats }), countdown: 3, sound: true }) -> { stop() } */
(function (G) {
  const PW = G.PW = G.PW || {};
  /* ---------- sound: tiny synthesised blips, no files ---------- */
  let AC = null;
  const ac = () => { try { if (!AC) AC = new (G.AudioContext || G.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; };
  function tone(freq, dur, type = 'sine', vol = .18, slide = 0) {
    const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  const SFX = {
    pop: () => { tone(660, .09, 'triangle', .2, 1.8); tone(990, .07, 'sine', .08, 1.5); },
    good: () => { tone(523, .1, 'triangle', .18); setTimeout(() => tone(784, .14, 'triangle', .18), 70); },
    bad: () => tone(160, .22, 'sawtooth', .14, .6),
    boom: () => { tone(110, .35, 'sawtooth', .2, .3); tone(70, .4, 'square', .1, .4); },
    go: () => tone(880, .12, 'square', .12),
    tick: () => tone(1200, .03, 'square', .05),
    score: () => tone(740, .08, 'triangle', .16, 1.3),
    jump: () => tone(420, .12, 'square', .08, 1.9),
    hit: () => tone(300, .06, 'square', .12, .7),
    whoosh: () => tone(900, .18, 'sine', .07, .3),
    end: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .2, 'triangle', .16), i * 110)); },
    count: () => tone(600, .12, 'square', .12), countGo: () => tone(1000, .25, 'square', .14),
  };
  PW.audio = ac;
  PW.sfx = (name, on = true) => { if (on && SFX[name]) try { SFX[name](); } catch (e) {} };
  const COLORS = { pop: '#ffd23f', good: '#3dff8b', bad: '#ff4d5e', boom: '#ffb020', score: '#c6ff3d', hit: '#29e0ff', jump: '#c6ff3d' };

  PW.play = function (host, key, seed, o = {}) {
    const V = PW.variant(key); if (!V) throw new Error('unknown game ' + key);
    const game = V.g.make(V.vid, PW.rng(seed), PW.P, String(seed)), maxTicks = Math.ceil(V.v.limit * PW.HZ) + 2, three = !!(V.g.three && game.mount3d);
    const cv = document.createElement('canvas'); cv.className = 'pw-canvas'; cv.setAttribute('aria-label', V.g.name + ': ' + V.v.name); cv.tabIndex = 0;
    host.innerHTML = '';
    /* 3D games: the game draws its world in WebGL underneath, and this canvas becomes a see-through layer on top for the
       heads-up display, the countdown and the touch input (which then spans the whole screen, not a square) */
    let view3d = null;
    if (three) { host.style.position = host.style.position || 'relative'; view3d = game.mount3d(host, { still: !!o.still }); cv.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:none;outline:none;background:transparent'; }
    else cv.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none;border-radius:inherit;background:#0b1020';
    host.appendChild(cv);
    const g = cv.getContext('2d');
    let dpr = 1, side = 600, ox = 0, oy = 0;
    function fit() { const r = host.getBoundingClientRect(); dpr = Math.min(2, G.devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); side = Math.min(cv.width, cv.height); ox = (cv.width - side) / 2; oy = (cv.height - side) / 2; }
    let sx3 = 1000, sy3 = 1000;   /* 3D: input spans the whole layer */
    fit(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { fit(); if (o.still) draw(0); }) : null; if (ro) ro.observe(host); else G.addEventListener('resize', fit);

    /* ---------- input: the state now, and the log of changes ---------- */
    const cur = { down: 0, x: 500, y: 500, k: 0 }, log = []; let tick = 0, started = false, finished = false;
    /* an entry [tick, down, x, y, keys] takes effect before that step runs. A press and release inside the same step would
       cancel out, so a release that lands in the step of its press waits for the next step (deferred). */
    const rec = () => { const last = log[log.length - 1], e = [tick, cur.down, cur.x, cur.y, cur.k]; if (last && last[0] === tick) log[log.length - 1] = e; else log.push(e); };
    const deferred = [];
    const sameStep = () => { const last = log[log.length - 1]; return last && last[0] === tick; };
    const pt = e => { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * dpr, sy = (e.clientY - r.top) * dpr;
      if (three) return [Math.max(0, Math.min(1000, Math.round(sx / cv.width * 1000))), Math.max(0, Math.min(1000, Math.round(sy / cv.height * 1000)))];
      return [Math.max(-50, Math.min(1050, Math.round((sx - ox) / side * 1000))), Math.max(-50, Math.min(1050, Math.round((sy - oy) / side * 1000)))]; };
    const down = e => { if (!started || finished) return; e.preventDefault(); cv.focus(); ac(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} [cur.x, cur.y] = pt(e); cur.down = 1; rec(); };
    const move = e => { if (!started || finished) return; const [x, y] = pt(e); if (x === cur.x && y === cur.y) return; cur.x = x; cur.y = y; if (cur.down || e.pointerType === 'mouse') { if (deferred.length) return; rec(); } };
    const up = e => { if (!started || finished || !cur.down) return; const [x, y] = pt(e);
      const go = () => { cur.down = 0; cur.x = x; cur.y = y; rec(); }; if (sameStep() || deferred.length) deferred.push(go); else go(); };
    const KEYS = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, ArrowDown: 8, KeyS: 8, Space: 16, Enter: 16 };
    const kd = e => { const b = KEYS[e.code]; if (!b || !started || finished) return; e.preventDefault(); ac(); if (cur.k & b) return; cur.k |= b; rec(); };
    const ku = e => { const b = KEYS[e.code]; if (!b || !started || finished) return; e.preventDefault(); if (!(cur.k & b)) return;
      const go = () => { cur.k &= ~b; rec(); }; if (sameStep() || deferred.length) deferred.push(go); else go(); };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    G.addEventListener('keydown', kd); G.addEventListener('keyup', ku);
    const noMenu = e => e.preventDefault(); cv.addEventListener('contextmenu', noMenu);

    /* ---------- effects ---------- */
    const parts = []; let shake = 0;
    const fx = { t: 0, hit(x, y, col = '#c6ff3d', n = 14) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = 4 + Math.random() * 10; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 3, life: 30 + Math.random() * 20, col, r: 5 + Math.random() * 7 }); } }, shake(n) { shake = Math.max(shake, n); } };

    /* ---------- the loop ---------- */
    const stepper = PW.inputStepper(log); let acc = 0, last = 0, raf = 0, stopped = false, endAt = 0, count = o.countdown == null ? 3 : o.countdown, countT = 0;
    function frame(now) {
      if (stopped) return; raf = requestAnimationFrame(frame);
      if (!last) last = now; let dt = Math.min(now - last, 60000); last = now; fx.t += dt / 1000;
      if (!started) { countT += dt; const left = count - Math.floor(countT / 1000);
        if (left !== frame.lastLeft) { frame.lastLeft = left; PW.sfx(left > 0 ? 'count' : 'countGo', o.sound !== false); }
        if (left <= 0) { started = true; acc = 0; } draw(left > 0 ? left : 0); return; }
      if (!game.done) {
        acc += dt;
        while (acc >= 1000 / 60 && !game.done && tick < maxTicks) {
          while (deferred.length && !sameStep()) deferred.shift()();
          game.step(stepper(tick)); tick++; acc -= 1000 / 60;
          for (const e of game.events) { PW.sfx(e.t, o.sound !== false); if (e.x != null) fx.hit(e.x, e.y, COLORS[e.t] || '#fff', e.t === 'boom' ? 26 : 14); if (e.t === 'boom' || e.t === 'bad' || e.t === 'crash') fx.shake(e.t === 'boom' || e.t === 'crash' ? 18 : 8); }
          game.events.length = 0;
        }
        if (tick >= maxTicks) game.done = true;
        if (game.done) { endAt = now; PW.sfx('end', o.sound !== false); finish(); }
      }
      draw(0);
    }
    function draw(countLeft) {
      if (three) { draw3(countLeft); return; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05070d'; g.fillRect(0, 0, cv.width, cv.height);
      const sx = shake ? (Math.random() - .5) * shake : 0, sy = shake ? (Math.random() - .5) * shake : 0; shake *= .86; if (shake < .5) shake = 0;
      g.setTransform(side / 1000, 0, 0, side / 1000, ox + sx * side / 1000, oy + sy * side / 1000);
      g.save(); g.beginPath(); g.rect(0, 0, 1000, 1000); g.clip();
      try { game.draw(g, fx); } catch (e) { console.error(e); }
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.vy += .5; p.vx *= .97; p.life--; if (p.life <= 0) { parts.splice(i, 1); continue; }
        g.globalAlpha = Math.min(1, p.life / 20); g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.r * Math.min(1, p.life / 25), 0, 6.283); g.fill(); }
      g.globalAlpha = 1;
      if (countLeft > 0) { g.fillStyle = 'rgba(5,7,13,.55)'; g.fillRect(0, 0, 1000, 1000); const k = 1 + (countT % 1000) / 1000 * .4;
        g.save(); g.translate(500, 500); g.scale(k, k); PW.D.title(g, String(countLeft), 0, 0, 260, '#c6ff3d'); g.restore(); PW.D.text(g, 'Get ready', 500, 720, 44, '#fff'); }
      else if (!started && !o.still) { PW.D.title(g, 'GO!', 500, 500, 220, '#c6ff3d'); }
      g.restore();
    }
    function draw3(countLeft) {
      try { view3d.render(fx, started && !game.done && !stopped); } catch (e) { console.error(e); }
      const w = cv.width / dpr, h = cv.height / dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      if (o.still) return;
      try { game.drawHud(g, w, h, fx); } catch (e) { console.error(e); }
      if (countLeft > 0) { const k = Math.min(w, h) / 1000; g.save(); g.translate(w / 2, h / 2); g.scale(k, k); const z = 1 + (countT % 1000) / 1000 * .4; g.save(); g.scale(z, z); PW.D.title(g, String(countLeft), 0, -40, 260, '#c6ff3d'); g.restore(); PW.D.text(g, 'Get ready', 0, 160, 44, '#fff'); g.restore(); }
    }
    function finish() { if (finished) return; finished = true;
      const out = { log: log.slice(), ticks: tick, score: Math.round(game.score), stats: game.stats || {}, finished: tick < maxTicks || V.v.kind === 'score' };
      setTimeout(() => o.onEnd && o.onEnd(out), 900); }
    raf = requestAnimationFrame(frame);
    if (o.still) { started = false; cancelAnimationFrame(raf); fx.t = 1; draw(0); }   /* a still picture of the start, for the instructions */
    return { stop() { stopped = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (view3d) { try { view3d.dispose(); } catch (e) {} view3d = null; } G.removeEventListener('keydown', kd); G.removeEventListener('keyup', ku); }, game, canvas: cv };
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
