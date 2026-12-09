  /* ================= the developer performance dashboard (hidden) ================= */
  // Turned on only by ?perf in the page address (or GAME.test.perfOn()). The app build never passes it, so players
  // never see it. Every number is measured: frame times from the real loop, draw calls and triangles from the
  // renderer, entity and particle counts from the game state, memory from the browser where it reports it.
  const PERF = { on: false, el: null, cpuU: 0, cpuD: 0, cpuUA: 0, cpuDA: 0, last: 0, n: 0, t: 0, fps: 0, avg: 0, sumN: 0, sumT: 0, worst: 0, hitch: 0 };
  function perfCounts() {
    const G = GS || {}, n = a => (a ? a.length : 0);
    return {
      peds: G.peds ? G.peds.filter(p => !p.dead).length : 0, cars: n(G.cars), corpses: n(G.corpses), gibs: n(G.gibs),
      particles: n(G.drops) + n(G.smoke) + n(G.fire) + n(G.sparks) + n(G.tracers) + n(G.spurts) + n(G.booms) + (typeof D3s !== 'undefined' ? n(D3s.ch) + n(D3s.papers) : 0),
      decals: n(G.pools) + n(G.prints) + n(G.bloodAt),
    };
  }
  function perfStats() {
    const R = X && X.renderer, inf = R && R.info, mem = performance.memory;
    return Object.assign({ fps: PERF.fps, avg: PERF.avg, worst: Math.round(PERF.worst * 10) / 10, hitches: PERF.hitch, cpuUpdate: +PERF.cpuUA.toFixed(2), cpuDraw: +PERF.cpuDA.toFixed(2),
      calls: inf ? inf.render.calls : 0, tris: inf ? inf.render.triangles : 0, geos: inf ? inf.memory.geometries : 0, texs: inf ? inf.memory.textures : 0, progs: inf && inf.programs ? inf.programs.length : 0,
      heapMB: mem ? Math.round(mem.usedJSHeapSize / 1048576) : null, scene: X ? X.scene.children.length : 0,
      quality: X ? (X.auto ? 'auto:' : '') + (X.qk || '?') : '-', res: X ? +(X.base * X.dyn).toFixed(2) : 0, cap30: !!(X && X.cap30), state: K.state, load: LOAD.m }, perfCounts());
  }
  function perfFrame(now) {
    if (PERF.last) {
      const dt = now - PERF.last; PERF.n++; PERF.t += dt; PERF.sumN++; PERF.sumT += dt; PERF.worst = Math.max(PERF.worst, dt); if (dt > 50) PERF.hitch++;
      if (PERF.t >= 500) { PERF.fps = Math.round(PERF.n * 1000 / PERF.t); PERF.n = 0; PERF.t = 0; PERF.avg = Math.round(PERF.sumN * 1000 / PERF.sumT); if (PERF.on) perfDraw(); }
    }
    PERF.last = now;
  }
  function perfReset() { PERF.sumN = 0; PERF.sumT = 0; PERF.worst = 0; PERF.hitch = 0; }
  function perfDraw() {
    if (!PERF.el) { PERF.el = document.createElement('pre'); PERF.el.id = 'wcPerf'; PERF.el.style.cssText = 'position:fixed;z-index:99;right:max(6px,env(safe-area-inset-right));top:max(70px,env(safe-area-inset-top));margin:0;padding:6px 8px;background:rgba(0,0,0,.72);color:#8fff9a;font:11px/1.35 ui-monospace,Menlo,monospace;pointer-events:none;border-radius:6px;white-space:pre'; document.body.appendChild(PERF.el); }
    const s = perfStats(), L = s.load, lt = (a, b) => (L[a] && L[b] ? (L[b] - L[a]) + ' ms' : '-');
    PERF.el.textContent = `FPS ${s.fps}  avg ${s.avg}  worst ${s.worst} ms  hitches ${s.hitches}\nCPU update ${s.cpuUpdate} ms  draw ${s.cpuDraw} ms\ncalls ${s.calls}  tris ${(s.tris / 1000).toFixed(1)}k\nzombies ${s.peds}  cars ${s.cars}  bodies ${s.corpses}  gibs ${s.gibs}\nparticles ${s.particles}  decals ${s.decals}\ngeo ${s.geos}  tex ${s.texs}  prog ${s.progs}  objs ${s.scene}\nheap ${s.heapMB === null ? 'n/a' : s.heapMB + ' MB'}\nquality ${s.quality}  res x${s.res}${s.cap30 ? '  30fps' : ''}\nload: engine ${lt('start', 'engine')}  city ${lt('engine', 'city')}  ready ${lt('start', 'ready')}`;
  }
  function perfWrap() {
    const up = GAME.update, dr = GAME.draw;
    GAME.update = dt => { const t = performance.now(); up(dt); PERF.cpuU = performance.now() - t; PERF.cpuUA = PERF.cpuUA * .9 + PERF.cpuU * .1; };
    GAME.draw = g => { const t = performance.now(); perfFrame(t); dr(g); PERF.cpuD = performance.now() - t; PERF.cpuDA = PERF.cpuDA * .9 + PERF.cpuD * .1; };
    PERF.on = /[?&]perf\b/.test(location.search) && !window.Capacitor;
  }
