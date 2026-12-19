  /* ================= SANDBOX HEADQUARTERS: the debris sweep (the transition in and out) =================
     hqOpen() and hqClose() (92-hq-core.js) run through hqTrans(): wreckage from the street (rusty corrugated sheet, broken
     concrete with rebar, hazard-striped steel, torn black-and-yellow tape, a shot-up DEAD END sign, bricks, nuts, cans and
     a few puffs of ash) slams in diagonally from the bottom and piles up until the screen is buried (~0.5 s), the switch
     happens behind it (held ~0.2 s, or until the headquarters has built its first frame), then the pile shakes loose from
     the top and falls away down the screen (~0.5 s). One full-screen 2D canvas over everything, ~50 drawImage calls a
     frame from a dozen textures painted once (no image files), only transforms; a dark backing that follows the pile so
     no gap ever shows the scene changing. Taps and keys are swallowed while it runs and a second press does nothing.
     Reduced motion: a short dark crossfade. Sound: a whoosh, metal rattles and a slam on the menu sound path (auUiOut:
     the SFX volume and mute), skipped when the headquarters' own "Headquarters sounds" setting is off. */
  const HQX = { on: false, cv: null, cx: null, tex: null, ts: 0, W: 0, H: 0, dpr: 1, P: null, raf: 0, ph: '', dir: '', fn: null, t0: 0, sw: 0, fr: 0, tr: 0, red: false, end: 0, k: .38, c: 100, n: 0 };
  const HQX_COVER = 500, HQX_HOLD = 200, HQX_WAIT = 1600, HQX_INK = '#14161c';
  const hqxR = (a, b) => a + Math.random() * (b - a);
  const hqxPick = a => a[Math.random() * a.length | 0];
  const hqxRed = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const hqxOutBack = p => { const s = 1.15, q = p - 1; return 1 + (s + 1) * q * q * q + s * q * q; };

  /* ---------- the textures: painted once, in the game's chunky outlined style ---------- */
  function hqxPath(c, pts) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
  // a broken slab: a rectangle whose edges are chipped and whose corners are knocked off
  function hqxSlab(rx, ry, bite, seg = 3) {
    const C = [[-rx, -ry], [rx, -ry], [rx, ry], [-rx, ry]], pts = [];
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = C[i], [x1, y1] = C[(i + 1) % 4], k = 2 + (Math.random() * seg | 0), L = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / L, ny = -(x1 - x0) / L;
      for (let j = 0; j < k; j++) {
        const t = j / k + (j ? hqxR(-.12, .12) / k : 0); let x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        if (j) { const d = hqxR(-bite, bite * .35); x += nx * d; y += ny * d; }
        else if (Math.random() < .5) { const [px, py] = C[(i + 3) % 4], cut = hqxR(.08, .22); pts.push([x + (px - x) * cut, y + (py - y) * cut]); x += (x1 - x0) * cut; y += (y1 - y0) * cut; }
        pts.push([x, y]);
      }
    }
    return pts;
  }
  function hqxCanvas(w, h) { const cv = document.createElement('canvas'); cv.width = Math.max(2, Math.round(w)); cv.height = Math.max(2, Math.round(h)); return cv; }
  // body: a baked drop shadow, the fill, details clipped inside, a light rim top-left, a dark rim bottom-right, the ink outline
  function hqxBody(c, pts, s, fill, detail, lw = .04) {
    c.save(); c.translate(s * .035, s * .05); hqxPath(c, pts); c.fillStyle = 'rgba(5,6,9,.6)'; c.fill(); c.restore();
    hqxPath(c, pts); c.fillStyle = fill; c.fill();
    c.save(); hqxPath(c, pts); c.clip(); detail(c);
    c.lineJoin = 'round'; c.lineWidth = s * .05;
    c.save(); c.translate(s * .022, s * .022); hqxPath(c, pts); c.strokeStyle = 'rgba(255,240,220,.22)'; c.stroke(); c.restore();
    c.save(); c.translate(-s * .022, -s * .022); hqxPath(c, pts); c.strokeStyle = 'rgba(0,0,0,.32)'; c.stroke(); c.restore();
    c.restore();
    hqxPath(c, pts); c.lineJoin = 'round'; c.lineWidth = s * lw; c.strokeStyle = HQX_INK; c.stroke();
  }
  const hqxLin = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  function hqxSpeck(c, s, n, cols) { for (let i = 0; i < n; i++) { c.fillStyle = hqxPick(cols); const r = hqxR(.004, .014) * s; c.fillRect(hqxR(-.5, .5) * s, hqxR(-.5, .5) * s, r, r); } }
  function hqxCrack(c, s, x, y, a, len) {
    const pts = [[x, y]]; let px = x, py = y;
    for (let i = 0; i < 4; i++) { a += hqxR(-.6, .6); px += Math.cos(a) * len / 4; py += Math.sin(a) * len / 4; pts.push([px, py]); }
    const line = (col, w, o) => { c.beginPath(); pts.forEach(([X, Y], i) => i ? c.lineTo(X + o, Y + o) : c.moveTo(X + o, Y + o)); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
    line('rgba(255,255,255,.18)', s * .016, s * .008); line('#24262c', s * .014, 0);
    if (Math.random() < .7) { const [bx, by] = pts[2], b = a + hqxR(.7, 1.3) * (Math.random() < .5 ? 1 : -1); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(b) * len * .3, by + Math.sin(b) * len * .3); c.stroke(); }
  }
  function hqxRivet(c, x, y, r) { c.fillStyle = '#2a1f18'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = 'rgba(255,220,180,.45)'; c.beginPath(); c.arc(x - r * .3, y - r * .3, r * .4, 0, 7); c.fill(); }
  function hqxConcrete(s) {
    const cv = hqxCanvas(s, s), c = cv.getContext('2d'); c.translate(s / 2, s / 2);
    const rx = s * hqxR(.36, .42), ry = s * hqxR(.3, .4), pts = hqxSlab(rx, ry, s * .07), tone = hqxPick([['#a39e94', '#77736b', '#55524d'], ['#9a9890', '#6f6d68', '#4d4b48'], ['#a8a091', '#7d7466', '#585046']]);
    // rebar sticking out (drawn under the slab so it seems to come from inside)
    for (let i = 0, n = Math.random() < .75 ? 1 + (Math.random() * 2 | 0) : 0; i < n; i++) {
      const a = hqxR(0, 6.28), x0 = Math.cos(a) * rx * .6, y0 = Math.sin(a) * ry * .6, L = s * hqxR(.12, .2), b = a + hqxR(-.4, .4), x1 = Math.cos(a) * rx + Math.cos(b) * L, y1 = Math.sin(a) * ry + Math.sin(b) * L;
      c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(Math.cos(a) * rx * 1.05, Math.sin(a) * ry * 1.05, x1, y1);
      c.strokeStyle = HQX_INK; c.lineWidth = s * .042; c.stroke(); c.strokeStyle = '#8a4a22'; c.lineWidth = s * .02; c.stroke();
    }
    hqxBody(c, pts, s, hqxLin(c, -rx, -ry, rx, ry, tone), () => {
      hqxSpeck(c, s, 140, ['rgba(0,0,0,.22)', 'rgba(255,255,255,.18)', 'rgba(60,50,40,.3)']);
      // pitted holes, grime streaks, a stencil-paint remnant now and then
      for (let i = 0; i < 4; i++) { const x = hqxR(-rx, rx) * .8, y = hqxR(-ry, ry) * .8, r = s * hqxR(.012, .028); c.fillStyle = 'rgba(20,20,24,.55)'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(30,26,22,.18)'; for (let i = 0; i < 3; i++) c.fillRect(hqxR(-rx, rx), -ry, s * hqxR(.02, .05), ry * 2);
      if (Math.random() < .35) { c.fillStyle = hqxPick(['rgba(255,197,49,.75)', 'rgba(199,38,47,.6)', 'rgba(230,230,230,.55)']); c.save(); c.rotate(hqxR(-.3, .3)); c.fillRect(-rx, hqxR(-ry, ry * .4), rx * 2, s * .07); c.restore(); }
      for (let i = 0, n = 1 + (Math.random() * 2 | 0); i < n; i++) hqxCrack(c, s, hqxR(-rx, rx) * .9, hqxPick([-ry, ry]), Math.random() < .5 ? 1.4 : -1.6, s * hqxR(.3, .5));
    });
    return cv;
  }
  function hqxMetal(s) {
    const cv = hqxCanvas(s, s), c = cv.getContext('2d'); c.translate(s / 2, s / 2);
    const rx = s * hqxR(.37, .43), ry = s * hqxR(.27, .36), pts = hqxSlab(rx, ry, s * .045, 4), ang = hqxR(-.25, .25);
    const tone = hqxPick([['#c47a3a', '#9a5427', '#6b3519'], ['#b86e33', '#8a4a22', '#5a2e17'], ['#a8683a', '#7e4a2a', '#4f2d1a']]);
    hqxBody(c, pts, s, hqxLin(c, -rx, -ry, rx, ry, tone), () => {
      // corrugation: light and dark ridges
      c.save(); c.rotate(ang); const p = s * .075;
      for (let x = -s; x < s; x += p) { c.fillStyle = 'rgba(255,215,160,.2)'; c.fillRect(x, -s, p * .34, s * 2); c.fillStyle = 'rgba(40,16,6,.3)'; c.fillRect(x + p * .5, -s, p * .3, s * 2); }
      c.restore();
      // faded old paint on part of the sheet
      if (Math.random() < .55) { c.fillStyle = hqxPick(['rgba(79,94,66,.7)', 'rgba(60,110,138,.6)', 'rgba(220,220,214,.5)']); c.beginPath(); c.ellipse(hqxR(-rx, rx) * .5, hqxR(-ry, ry) * .5, rx * hqxR(.5, .9), ry * hqxR(.4, .8), hqxR(0, 3), 0, 7); c.fill(); }
      // rust blooms
      for (let i = 0; i < 6; i++) { const x = hqxR(-rx, rx), y = hqxR(-ry, ry), r = s * hqxR(.04, .11), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, Math.random() < .5 ? 'rgba(70,30,12,.6)' : 'rgba(225,120,50,.45)'); g.addColorStop(1, 'rgba(70,30,12,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
      hqxSpeck(c, s, 90, ['rgba(40,16,6,.35)', 'rgba(255,190,120,.3)']);
      // scratches, a dent, a row of rivets
      c.strokeStyle = 'rgba(255,230,200,.35)'; c.lineWidth = s * .006; for (let i = 0; i < 5; i++) { const x = hqxR(-rx, rx), y = hqxR(-ry, ry); c.beginPath(); c.moveTo(x, y); c.lineTo(x + hqxR(-.15, .15) * s, y + hqxR(-.05, .05) * s); c.stroke(); }
      const dx = hqxR(-rx, rx) * .5, dy = hqxR(-ry, ry) * .5, dg = c.createRadialGradient(dx - s * .02, dy - s * .02, 0, dx, dy, s * .12); dg.addColorStop(0, 'rgba(0,0,0,.35)'); dg.addColorStop(.6, 'rgba(0,0,0,.08)'); dg.addColorStop(1, 'rgba(255,220,180,.0)'); c.fillStyle = dg; c.beginPath(); c.arc(dx, dy, s * .12, 0, 7); c.fill();
      const ry2 = Math.random() < .5 ? -ry * .78 : ry * .78; for (let x = -rx * .8; x <= rx * .8; x += s * .11) hqxRivet(c, x, ry2, s * .018);
    });
    return cv;
  }
  function hqxStripes(c, s, w, a = .785) { c.save(); c.rotate(a); c.fillStyle = HQX_INK; for (let x = -s * 1.5; x < s * 1.5; x += w * 2) c.fillRect(x, -s * 1.5, w, s * 3); c.restore(); }
  function hqxHazard(s) {
    const cv = hqxCanvas(s, s), c = cv.getContext('2d'); c.translate(s / 2, s / 2);
    const rx = s * hqxR(.36, .42), ry = s * hqxR(.24, .32), pts = hqxSlab(rx, ry, s * .05, 3);
    hqxBody(c, pts, s, '#ffc531', () => {
      hqxStripes(c, s, s * .085, Math.random() < .5 ? .785 : -.785);
      // worn through to steel: chips and scrapes
      for (let i = 0; i < 9; i++) { const x = hqxR(-rx, rx), y = hqxR(-ry, ry), r = s * hqxR(.015, .05); c.fillStyle = hqxPick(['#6c7484', '#7d8696', '#525a68']); hqxPath(c, Array.from({ length: 6 }, (_, k) => [x + Math.cos(k * 1.05) * r * hqxR(.5, 1.2), y + Math.sin(k * 1.05) * r * hqxR(.5, 1.2)])); c.fill(); }
      c.strokeStyle = 'rgba(210,215,225,.5)'; c.lineWidth = s * .007; for (let i = 0; i < 7; i++) { const x = hqxR(-rx, rx), y = hqxR(-ry, ry); c.beginPath(); c.moveTo(x, y); c.lineTo(x + hqxR(.05, .2) * s, y + hqxR(-.04, .04) * s); c.stroke(); }
      const g = c.createLinearGradient(0, -ry, 0, ry); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(30,20,10,.35)'); c.fillStyle = g; c.fillRect(-s, -s, s * 2, s * 2);
      hqxSpeck(c, s, 60, ['rgba(40,30,20,.35)']);
      for (const [x, y] of [[-rx * .8, -ry * .65], [rx * .8, -ry * .65], [-rx * .8, ry * .65], [rx * .8, ry * .65]]) if (Math.random() < .8) hqxRivet(c, x, y, s * .022);
    });
    return cv;
  }
  // torn hazard tape: a long wavy strip with ripped ends
  function hqxTape(s) {
    const w = s * 2.4, h = s * .42, cv = hqxCanvas(w, h), c = cv.getContext('2d'); c.translate(w / 2, h / 2);
    const hw = w * .47, hh = h * .27, top = [], bot = [], ph = hqxR(0, 6), A = hh * .25, N = 18, wav = x => Math.sin(x / hw * 3 + ph) * A;
    for (let i = 0; i <= N; i++) { const x = -hw * .92 + i / N * hw * 1.84; top.push([x, -hh + wav(x)]); }
    for (let i = N; i >= 0; i--) { const x = -hw * .92 + i / N * hw * 1.84; bot.push([x, hh + wav(x)]); }
    const tear = (x0, dir) => { const out = []; for (let i = 0; i <= 5; i++) { const y = -hh + i / 5 * hh * 2; out.push([x0 + dir * (i % 2 ? hqxR(.02, .07) : hqxR(-.01, .03)) * hw, y + wav(x0)]); } return out; };
    const pts = [...top, ...tear(hw * .92, 1), ...bot, ...tear(-hw * .92, -1).reverse()];
    hqxBody(c, pts, h * 1.4, '#ffc531', () => {
      c.save(); c.rotate(.6); c.fillStyle = HQX_INK; for (let x = -w; x < w; x += h * .62) c.fillRect(x, -w, h * .3, w * 2); c.restore();
      c.fillStyle = 'rgba(255,255,255,.28)'; for (let i = 0; i < N; i++) { const x = -hw * .92 + i / N * hw * 1.84; c.fillRect(x, -hh + wav(x) + h * .04, hw * 1.84 / N + 1, h * .035); }
      for (let i = 0; i < 3; i++) { const x = hqxR(-hw, hw) * .8, g = c.createLinearGradient(x - h * .3, 0, x + h * .3, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.32)'); g.addColorStop(1, 'rgba(255,255,255,.12)'); c.fillStyle = g; c.fillRect(x - h * .3, -h, h * .6, h * 2); }
      hqxSpeck(c, w, 80, ['rgba(40,30,20,.3)']);
    }, .05);
    return cv;
  }
  function hqxSign(s) {
    const cv = hqxCanvas(s, s), c = cv.getContext('2d'); c.translate(s / 2, s / 2); c.rotate(hqxR(-.25, .25));
    const r = s * .4, pts = [[0, -r], [r * .55, -r * .45], [r * .7, -r * .48], [r * .62, -r * .2], [r, 0], [0, r], [-r, 0]];
    hqxBody(c, pts, s, '#ffc531', () => {
      c.lineJoin = 'round'; c.lineWidth = s * .03; c.strokeStyle = HQX_INK; hqxPath(c, [[0, -r * .82], [r * .82, 0], [0, r * .82], [-r * .82, 0]]); c.stroke();
      c.fillStyle = HQX_INK; c.font = `400 ${Math.round(s * .16)}px 'Lilita One','Arial Black',sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('DEAD', 0, -s * .075); c.fillText('END', 0, s * .1);
      for (let i = 0; i < 4; i++) { const x = hqxR(-.5, .5) * r, y = hqxR(-.5, .5) * r, q = s * .02; const g = c.createLinearGradient(x, y, x, y + s * .2); g.addColorStop(0, 'rgba(120,55,20,.6)'); g.addColorStop(1, 'rgba(120,55,20,0)'); c.fillStyle = g; c.fillRect(x - q * .6, y, q * 1.2, s * .2); c.fillStyle = '#e0960f'; c.beginPath(); c.arc(x, y, q * 1.6, 0, 7); c.fill(); c.fillStyle = HQX_INK; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
      const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(60,30,10,.4)'); c.fillStyle = g; c.fillRect(-s, -s, s * 2, s * 2);
      hqxSpeck(c, s, 70, ['rgba(80,40,10,.35)', 'rgba(255,255,255,.2)']);
    });
    return cv;
  }
  function hqxSmall(s, kind) {
    const cv = hqxCanvas(s, s), c = cv.getContext('2d'); c.translate(s / 2, s / 2);
    if (kind === 0) hqxBody(c, hqxSlab(s * .36, s * .18, s * .04, 2), s, hqxLin(c, 0, -s * .2, 0, s * .2, ['#c0603c', '#9b4a2f', '#6e321f']), () => { hqxSpeck(c, s, 40, ['rgba(255,220,200,.3)', 'rgba(0,0,0,.3)']); c.fillStyle = 'rgba(40,20,10,.4)'; c.fillRect(-s * .1, -s, s * .03, s * 2); }, .06);
    else if (kind === 1) { const p = Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.047 + .5) * s * .3, Math.sin(k * 1.047 + .5) * s * .3]); hqxBody(c, p, s, hqxLin(c, -s * .3, -s * .3, s * .3, s * .3, ['#b8bec8', '#7d8696', '#4b515c']), () => { c.fillStyle = HQX_INK; c.beginPath(); c.arc(0, 0, s * .12, 0, 7); c.fill(); c.fillStyle = 'rgba(160,80,30,.5)'; c.beginPath(); c.arc(s * .1, s * .1, s * .08, 0, 7); c.fill(); }, .06); }
    else if (kind === 2) hqxBody(c, [[-s * .28, -s * .2], [-s * .05, -s * .26], [s * .1, -s * .14], [s * .3, -s * .22], [s * .26, s * .18], [s * .04, s * .1], [-s * .12, s * .22], [-s * .3, s * .14]], s, '#c7262f', () => { c.fillStyle = '#dfe3ea'; c.fillRect(-s * .5, -s * .04, s, s * .08); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-s * .05, -s, s * .06, s * 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-s * .5, -s * .16, s, s * .04); }, .06);
    else { c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .38, s * .1); c.quadraticCurveTo(0, -s * .3, s * .38, -s * .05); c.strokeStyle = 'rgba(5,6,9,.6)'; c.lineWidth = s * .12; c.save(); c.translate(s * .03, s * .05); c.stroke(); c.restore(); c.strokeStyle = HQX_INK; c.stroke(); c.strokeStyle = '#9a5427'; c.lineWidth = s * .06; c.stroke(); }
    return cv;
  }
  function hqxAsh(s) {
    const cv = hqxCanvas(s, s), c = cv.getContext('2d');
    for (let i = 0; i < 7; i++) { const x = s / 2 + hqxR(-.18, .18) * s, y = s / 2 + hqxR(-.18, .18) * s, r = s * hqxR(.16, .3), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(88,84,80,.34)'); g.addColorStop(.6, 'rgba(96,92,88,.14)'); g.addColorStop(1, 'rgba(96,92,88,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }
    for (let i = 0; i < 14; i++) { c.fillStyle = Math.random() < .3 ? 'rgba(255,140,60,.8)' : 'rgba(30,28,28,.7)'; const r = s * hqxR(.006, .014); c.fillRect(hqxR(.15, .85) * s, hqxR(.15, .85) * s, r, r); }
    return cv;
  }
  function hqxTexBuild() {
    const dpr = Math.min(devicePixelRatio || 1, 2), cell = Math.max(84, Math.min(190, Math.min(innerWidth, innerHeight) / 3.1));
    const s = Math.round(Math.max(150, Math.min(400, cell * 1.5 * dpr)));
    if (HQX.tex && Math.abs(HQX.ts - s) < s * .3) return true;
    try {
      const T = { slab: [], metal: [], haz: [], tape: [], small: [], sign: null, ash: null };
      for (let i = 0; i < 3; i++) { T.slab.push(hqxConcrete(s)); T.metal.push(hqxMetal(s)); }
      for (let i = 0; i < 2; i++) { T.haz.push(hqxHazard(s)); T.tape.push(hqxTape(s)); }
      for (let k = 0; k < 4; k++) T.small.push(hqxSmall(Math.round(s * .4), k));
      T.sign = hqxSign(s); T.ash = hqxAsh(Math.round(s * .6));
      HQX.tex = T; HQX.ts = s; return true;
    } catch (e) { console.error('[HQ] transition textures', e); return false; }
  }
  // paint them when the phone is idle after loading, so the first press does not pay for it
  setTimeout(() => { const go = () => { if (!HQX.on) hqxTexBuild(); }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 }); else go(); }, 4500);

  /* ---------- the overlay ---------- */
  function hqxEl() {
    if (HQX.cv) return true;
    try {
      const cv = document.createElement('canvas'); cv.id = 'wcHqT'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:fixed;left:-8px;top:-8px;width:calc(100vw + 16px);height:calc(100vh + 16px);z-index:2147482900;display:none;pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;contain:strict;transform:translateZ(0)';
      const c = cv.getContext('2d', { alpha: true }); if (!c) return false;
      const stop = e => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
      for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'click', 'dblclick', 'contextmenu', 'touchstart', 'touchmove', 'touchend', 'wheel', 'mousedown', 'mouseup']) cv.addEventListener(ev, stop, { passive: false });
      document.body.appendChild(cv); HQX.cv = cv; HQX.cx = c; return true;
    } catch (e) { return false; }
  }
  function hqxKey(e) { if (HQX.on) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }
  function hqxSize() {
    const cv = HQX.cv, r = cv.getBoundingClientRect(), W = Math.max(1, r.width || innerWidth + 16), H = Math.max(1, r.height || innerHeight + 16);
    let dpr = Math.min(devicePixelRatio || 1, 2); while (dpr > 1 && W * H * dpr * dpr > 4.2e6) dpr -= .25;
    const bw = Math.round(W * dpr), bh = Math.round(H * dpr); if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    HQX.W = W; HQX.H = H; HQX.dpr = bw / W;
  }
  // where every piece lands and how it flies in and falls away. u: 0 at the bottom-left, 1 at the top-right (the sweep axis)
  function hqxLayout() {
    const W = HQX.W, H = HQX.H, T = HQX.tex, k = HQX.k, D = H + W * k, U = (x, y) => Math.max(0, Math.min(1, ((H - y) + x * k) / D));
    const c = HQX.c = Math.max(84, Math.min(190, Math.min(W, H) / 3.1)), P = [], up = Math.hypot(.45, 1);
    const mk = (o) => {
      const u = U(o.x, o.y), ux = .45 / up + hqxR(-.12, .12), uy = -1 / up;
      o.u = u; o.st = u * 255 + hqxR(0, 30) + (o.lat || 0); o.du = o.du || hqxR(160, 205); o.L = o.L || hqxR(.32, .5) * H + c; o.dx = ux; o.dy = uy; o.r0 = hqxR(-1, 1) * (o.spin || .9);
      o.rs = (1 - u) * 200 + hqxR(0, 30) + (o.rlat || 0); o.rdu = hqxR(250, 300); o.rL = H * hqxR(.55, .8) + c; o.rdx = hqxR(.2, .55); o.rdy = 1; o.rsp = hqxR(-1.4, 1.4); o.ph = hqxR(0, 6.28);
      o.a = o.a === undefined ? 1 : o.a; P.push(o); return o;
    };
    const cols = Math.ceil(W / c) + 1, rows = Math.ceil(H / (c * .9)) + 1, base = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
      const roll = Math.random(), set = roll < .4 ? T.slab : roll < .87 ? T.metal : T.haz, s = c * hqxR(1.3, 1.62);
      base.push(mk({ cv: hqxPick(set), x: (i + (r % 2 ? .5 : 0)) * c - c * .2 + hqxR(-.22, .22) * c, y: H + c * .15 - r * c * .9 + hqxR(-.18, .18) * c, w: s, h: s, rot: hqxR(-.5, .5) + (Math.random() < .3 ? Math.PI : 0) }));
    }
    P.sort((a, b) => a.st - b.st);
    const top = [];
    // tape strips lying along the sweep, the sign, small junk flying faster, ash puffs riding the front
    for (const fu of [.22, .55, .86]) {
      const L = Math.hypot(W, W * k) * hqxR(1.02, 1.2), x = W * hqxR(.35, .65), y = H - (fu * D - x * k) + hqxR(-.05, .05) * c;
      top.push({ cv: hqxPick(T.tape), x, y, w: L, h: Math.min(c * .62, L * .2), rot: Math.atan(k) + hqxR(-.14, .14) + (Math.random() < .5 ? Math.PI : 0), lat: 50, du: 200, spin: .25, L: H * .5 + c, rlat: -20 });
    }
    for (let i = 0; i < 9; i++) { const s = c * hqxR(.42, .62); top.push({ cv: hqxPick(T.small), x: hqxR(0, W), y: hqxR(0, H), w: s, h: s, rot: hqxR(0, 6.28), lat: 20, du: hqxR(130, 170), spin: 3.5, L: H * .7 + c }); }
    { const x = W * hqxR(.3, .7), y = H * hqxR(.35, .6); top.push({ cv: T.sign, x, y, w: c * 1.35, h: c * 1.35, rot: hqxR(-.4, .4), lat: 40, du: 210, spin: 1.3 }); }
    for (const o of top) mk(o);
    const ash = [];
    for (let i = 0; i < 5; i++) { const s = c * hqxR(1.6, 2.3); ash.push({ x: hqxR(0, W), y: hqxR(0, H), w: s, ph: hqxR(0, 6.28) }); }
    for (const o of ash) { o.u = U(o.x, o.y); o.st = o.u * 255 + 60; o.rs = (1 - o.u) * 200 + 40; }
    HQX.P = { base, top, ash, U };
  }

  /* ---------- drawing a frame ---------- */
  // the dark backing behind the pile: everything below the line u = v (it trails the landed pieces, so it is never seen as a fade)
  function hqxBacking(c, v) {
    const W = HQX.W, H = HQX.H, k = HQX.k, D = H + W * k; if (v <= 0) return;
    c.fillStyle = HQX.bg;
    if (v >= 1) { c.fillRect(-4, -4, W + 8, H + 8); return; }
    const yL = H - v * D, yR = H + W * k - v * D; c.beginPath(); c.moveTo(-4, H + 4); c.lineTo(W + 4, H + 4); c.lineTo(W + 4, yR + 4 * k); c.lineTo(-4, yL - 4 * k); c.closePath(); c.fill();
  }
  function hqxPiece(c, o, x, y, rot, a) {
    const d = HQX.dpr, co = Math.cos(rot) * d, si = Math.sin(rot) * d;
    c.globalAlpha = a; c.setTransform(co, si, -si, co, x * d, y * d); c.drawImage(o.cv, -o.w / 2, -o.h / 2, o.w, o.h);
  }
  function hqxFrame(ph, t, now) {
    const c = HQX.cx, d = HQX.dpr, W = HQX.W, H = HQX.H, P = HQX.P;
    c.setTransform(d, 0, 0, d, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    if (HQX.red) {   // reduced motion: a short dark crossfade (with the tape across it, so it is still ours)
      const a = ph === 'cover' ? Math.min(1, t / 160) : ph === 'hold' ? 1 : Math.max(0, 1 - t / 220);
      c.globalAlpha = a; c.fillStyle = HQX.bg; c.fillRect(-4, -4, W + 8, H + 8);
      const tp = HQX.tex.tape[0], tw = Math.min(W * 1.2, 900), th = tw * .175; c.drawImage(tp, (W - tw) / 2, H * .5 - th / 2, tw, th); c.globalAlpha = 1; return;
    }
    // the slam at full cover shakes the pile a little (never the backing, so the edges stay covered)
    const sh = ph === 'hold' ? Math.max(0, 1 - (now - HQX.sw) / 180) : ph === 'cover' && t > 440 ? (t - 440) / 60 : 0, sx = sh ? Math.sin(now * .09) * 3.2 * sh : 0, sy = sh ? Math.cos(now * .11) * 2.6 * sh : 0;
    hqxBacking(c, ph === 'cover' ? (t - 245) / 255 : ph === 'hold' ? 2 : 1 - (t - 30) / 200);
    const fall = [], draw = (o, isTop) => {
      if (ph === 'cover') {
        const p = (t - o.st) / o.du; if (p <= 0) return;
        const e = p >= 1 ? 1 : hqxOutBack(p), m = 1 - e;
        hqxPiece(c, o, o.x - o.dx * o.L * m + sx, o.y - o.dy * o.L * m + sy, o.rot + o.r0 * m, p < .07 ? p / .07 : 1);
      } else if (ph === 'hold') {
        const j = Math.sin(now * .045 + o.ph) * .012 * (isTop ? 1.6 : 1);
        hqxPiece(c, o, o.x + sx, o.y + sy + Math.sin(now * .03 + o.ph) * .8, o.rot + j, 1);
      } else {
        const q = (t - o.rs) / o.rdu; if (q >= 1) return;
        if (q <= 0) { hqxPiece(c, o, o.x, o.y, o.rot + (q > -.25 ? Math.sin(now * .09 + o.ph) * .05 : 0), 1); return; }   // shaking loose just before it goes
        fall.push(o);
      }
    };
    for (const o of P.base) draw(o, false);
    for (const o of P.top) draw(o, true);
    for (const o of fall) {   // falling pieces tumble down over the rest of the pile
      const q = (t - o.rs) / o.rdu, e = q * q * (1.6 - .6 * q), lift = Math.sin(Math.min(1, q * 4) * Math.PI) * o.h * .06;
      hqxPiece(c, o, o.x + o.rdx * o.rL * e, o.y + o.rdy * o.rL * e - lift, o.rot + o.rsp * e, q > .55 ? Math.max(0, 1 - (q - .55) / .45) : 1);
    }
    // ash riding the front
    for (const o of P.ash) {
      const st = ph === 'cover' ? o.st : o.rs, tt = ph === 'hold' ? -1 : t, p = (tt - st) / 420; if (p <= 0 || p >= 1) continue;
      const dir = ph === 'cover' ? -1 : 1, s = o.w * (.8 + p * .5), x = o.x + p * 50 * (ph === 'cover' ? 1 : .6), y = o.y + dir * p * 70;
      c.globalAlpha = Math.sin(p * Math.PI) * .6; c.setTransform(d, 0, 0, d, x * d, y * d); c.drawImage(HQX.tex.ash, -s / 2, -s / 2, s, s);
    }
    c.globalAlpha = 1;
  }

  /* ---------- running it ---------- */
  function hqxReadyIn() { try { if (!HQ.on) return true; if (typeof HQW === 'undefined' || !HQW || HQW.wait) return true; return !HQW.on || !HQW.buildAll; } catch (e) { return true; } }
  function hqxTick(now) {
    HQX.raf = 0; if (!HQX.on) return;
    try {
      if (HQX.ph === 'cover') {
        const t = now - HQX.t0, dur = HQX.red ? 160 : HQX_COVER;
        if (t < dur) hqxFrame('cover', t, now);
        else {
          HQX.ph = 'hold'; HQX.sw = now; HQX.fr = 0; hqxFrame('hold', 0, now);
          const fn = HQX.fn; HQX.fn = null; try { if (fn) fn(); } catch (e) { console.error('[HQ] transition switch', e); }
        }
      } else if (HQX.ph === 'hold') {
        HQX.fr++; hqxFrame('hold', 0, now);
        const held = now - HQX.sw, ready = HQX.fr >= 2 && held >= (HQX.red ? 100 : HQX_HOLD) && (HQX.dir !== 'in' || hqxReadyIn());
        if (ready || held > HQX_WAIT) { HQX.ph = 'reveal'; HQX.tr = now; hqxSfx('reveal'); }
      } else if (HQX.ph === 'reveal') {
        const t = now - HQX.tr; if (t >= (HQX.red ? 220 : HQX.end)) { hqxDone(); return; }
        hqxFrame('reveal', t, now);
      }
    } catch (e) { console.error('[HQ] transition', e); if (HQX.fn) { const fn = HQX.fn; HQX.fn = null; try { fn(); } catch (q) {} } hqxDone(); return; }
    HQX.raf = requestAnimationFrame(hqxTick);
  }
  function hqxDone() {
    HQX.on = false; HQX.ph = ''; HQX.fn = null; if (HQX.raf) cancelAnimationFrame(HQX.raf); HQX.raf = 0;
    try { HQX.cx.setTransform(1, 0, 0, 1, 0, 0); HQX.cx.clearRect(0, 0, HQX.cv.width, HQX.cv.height); } catch (e) {}
    if (HQX.cv) HQX.cv.style.display = 'none';
    removeEventListener('keydown', hqxKey, true); removeEventListener('keyup', hqxKey, true);
    HQX.n++;
  }
  // dir 'in' or 'out'; fn does the switch while the screen is buried. A press while one is running is ignored (returns true).
  function hqTrans(dir, fn) {
    if (HQX.on) return true;
    if (!hqxEl() || !hqxTexBuild()) { fn(); return true; }
    HQX.on = true; HQX.dir = dir; HQX.fn = fn; HQX.red = hqxRed(); HQX.ph = 'cover'; HQX.cv.style.display = 'block';
    hqxSize(); HQX.bg = hqxLin(HQX.cx, 0, 0, HQX.W * .3, HQX.H, ['#1b1c21', '#121317', '#0c0d10']);
    if (!HQX.red) { hqxLayout(); let e = 0; for (const o of HQX.P.base.concat(HQX.P.top)) e = Math.max(e, o.rs + o.rdu); HQX.end = Math.min(620, e + 10); }
    addEventListener('keydown', hqxKey, true); addEventListener('keyup', hqxKey, true);
    hqxSfx('cover'); HQX.t0 = performance.now(); HQX.raf = requestAnimationFrame(hqxTick);
    return true;
  }
  const hqTransBusy = () => HQX.on ? HQX.ph : '';   // the phase while one runs (cover, hold, reveal), '' otherwise

  /* ---------- the sound: a whoosh, metal rattling and a slam (menu path, SFX volume, mute, HQ sound setting) ---------- */
  function hqxSfx(k) {
    try {
      if (typeof auUiOut !== 'function') return;
      try { const st = S && S.hq && S.hq.set; if (st && st.sfx === false) return; } catch (e) {}
      const out = auUiOut(); if (!out) return; const t = AU.ctx.currentTime + .01, R = hqxR;
      const rattle = (n, t0, t1, v) => { for (let i = 0; i < n; i++) { const tt = t + R(t0, t1), f = R(700, 2400); auRing(f, [[1, 1], [2.76, .45], [5.4, .18]], R(.05, .13), v * R(.6, 1), out, tt); auNoise(.018, v * 1.6, 'highpass', 3200, 3200, out, tt, .7); } };
      if (HQX.red) { auNoise(k === 'cover' ? .26 : .3, .07, 'bandpass', k === 'cover' ? 500 : 1400, k === 'cover' ? 1400 : 500, out, t, 1, false, .08); uiVoice(.5); return; }
      if (k === 'cover') {
        auNoise(.4, .22, 'bandpass', 300, 2600, out, t, 1.1, false, .16);          // the whoosh rising
        auNoise(.46, .14, 'lowpass', 220, 900, out, t, .7, true, .2);              // the rumble of the pile
        rattle(7, .05, .44, .03);
        const ts = t + .47;                                                       // the slam when it buries the screen
        auTone('sine', 125, 44, .28, .24, out, ts, .004); auNoise(.3, .15, 'lowpass', 1200, 160, out, ts, .7, true, .004);
        auRing(R(360, 440), [[1, 1], [2.41, .4], [3.95, .2]], .42, .04, out, ts + .01);
      } else {
        auNoise(.44, .15, 'bandpass', 2300, 280, out, t, 1.1, false, .05);         // the whoosh falling
        rattle(6, .0, .36, .026);
        auNoise(.14, .05, 'bandpass', 1600, 700, out, t + .34, 1.2, false, .01);
      }
      uiVoice(1.1);
    } catch (e) {}
  }
