  /* ================= real-life seasons: the town follows the calendar on the player's device ================= */
  // Northern Hemisphere (default): Dec-Feb winter (December adds Christmas), Mar-May spring, Jun-Aug summer, Sep-Nov fall
  // (October adds Halloween). Settings > Southern Hemisphere moves the seasons by six months; the holiday decorations stay
  // on their real months (a summer Christmas in the south). Nothing here goes online or needs a permission: the date is
  // read on launch, when the app comes back to the front, and every minute on the title screen, and a new season is only
  // ever applied between runs (on the title screen or when a run starts), never in the middle of one.
  // One shared map: the season only changes colours (ground, grass, roofs, leaves, light), adds a few merged meshes per
  // 1024px block (snow caps, icicles, trees, lights, flowers, vines, leaf piles, pumpkins...) through addStatic3, and
  // draws camera-following particles (snow, petals, leaves, pollen) whose counts follow the graphics quality.
  // Developer preview (never in the app: needs a browser and no window.Capacitor): ?season=winter|christmas|spring|
  // summer|fall|halloween|auto, or the picker on the ?perf dashboard. GAME.test.sea has the hooks for tests.

  /* ---------- the calendar (pure) ---------- */
  // seasonOf(date, southern) -> { id, base, fest, south }. base: winter | spring | summer | fall. fest: '' | christmas | halloween.
  // id is the look: christmas and halloween when the holiday falls in its own season, else the base season.
  function seasonOf(date, southern) {
    const m = date.getMonth(), mm = southern ? (m + 6) % 12 : m;
    const base = mm === 11 || mm <= 1 ? 'winter' : mm <= 4 ? 'spring' : mm <= 7 ? 'summer' : 'fall';
    const fest = m === 11 ? 'christmas' : m === 9 ? 'halloween' : '';
    const id = fest && base === (fest === 'christmas' ? 'winter' : 'fall') ? fest : base;
    return { id, base, fest, south: !!southern };
  }
  function seaLookOf(id) {
    const a = { winter: ['winter', ''], christmas: ['winter', 'christmas'], spring: ['spring', ''], summer: ['summer', ''], fall: ['fall', ''], autumn: ['fall', ''], halloween: ['fall', 'halloween'] }[id];
    return a ? { id: id === 'autumn' ? 'fall' : id, base: a[0], fest: a[1], south: false, dev: true } : null;
  }
  // the developer override: only in a browser (the phone app has window.Capacitor), from ?season= or the perf picker
  function seaDevParam() {
    try { if (window.Capacitor) return ''; const m = /[?&]season=(\w+)/.exec(location.search); return m && (m[1] === 'auto' || seaLookOf(m[1])) ? m[1] : ''; } catch (e) { return ''; }
  }
  // the year a season run started (a northern winter that began in December belongs to that December's year)
  function seaYear(d, L) {
    const s = (({ winter: 11, spring: 2, summer: 5, fall: 8 })[L.base] + (L.south ? 6 : 0)) % 12;
    return d.getFullYear() - (d.getMonth() < s && d.getMonth() + 12 - s < 3 ? 1 : 0);
  }

  /* ---------- state ---------- */
  const SEA = { L: null, q: '', dev: '', pending: false, el: null };
  const SEA_INFO = {
    winter: { n: 'Winter', ic: 'snow', c: '#bfe6ff', item: 'Snowman', items: 'Snowmen', txt: 'Snow on the rooftops, ice on the roads.' },
    christmas: { n: 'Christmas', ic: 'sxtree', c: '#ff4d5a', item: 'Snowman', items: 'Snowmen', txt: 'The lights are still on. Nobody is home.' },
    spring: { n: 'Spring', ic: 'sflower', c: '#ff8ac0', item: 'Wild Flower', items: 'Wild Flowers', txt: 'Nature is taking the town back.' },
    summer: { n: 'Summer', ic: 'ssun', c: '#ffc531', item: 'Beach Ball', items: 'Beach Balls', txt: 'Hot, bright and overgrown.' },
    fall: { n: 'Fall', ic: 'sleaf', c: '#ff8a3d', item: 'Pumpkin', items: 'Pumpkins', txt: 'Golden light and falling leaves.' },
    halloween: { n: 'Halloween', ic: 'spump', c: '#ff7a1a', item: 'Pumpkin', items: 'Pumpkins', txt: 'The dead feel right at home.' },
  };
  Object.assign(ICS, {
    sflower: '<g stroke="#14161c" stroke-width="1.4"><circle cx="12" cy="6.5" r="4" fill="#ff8ac0"/><circle cx="17.2" cy="10.3" r="4" fill="#ff8ac0"/><circle cx="15.2" cy="16.4" r="4" fill="#ff8ac0"/><circle cx="8.8" cy="16.4" r="4" fill="#ff8ac0"/><circle cx="6.8" cy="10.3" r="4" fill="#ff8ac0"/><circle cx="12" cy="12" r="3.2" fill="#ffd23f"/></g>',
    ssun: '<g stroke="#ffc531" stroke-width="2.4" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g><circle cx="12" cy="12" r="5.6" fill="#ffd23f" stroke="#e0960f" stroke-width="1.4"/>',
    sleaf: '<path d="M4 20C4 9 11 3 21 3c0 10-6 17-17 17z" fill="#ff8a3d" stroke="#14161c" stroke-width="1.4"/><path d="M4 20L15 9" stroke="#a8431a" stroke-width="1.6"/>',
    spump: '<path d="M12 6c5-2 10 1 10 7s-5 9-10 9-10-3-10-9 5-9 10-7z" fill="#ff7a1a" stroke="#14161c" stroke-width="1.4"/><path d="M12 6V2.5l2-1" stroke="#3e7d4a" stroke-width="2"/><path d="M7 11l2.4 1.6L7 14zM17 11l-2.4 1.6L17 14zM8 17h8l-1.5 1.6h-5z" fill="#ffd23f"/>',
    sxtree: '<path d="M12 1.5l4 6h-2l4 6h-2.4l4.4 6.5H4l4.4-6.5H6l4-6H8z" fill="#3a8a4a" stroke="#14161c" stroke-width="1.4" stroke-linejoin="round"/><rect x="10.5" y="20" width="3" height="3" fill="#7a5233"/><circle cx="10" cy="12" r="1.3" fill="#ff3b3b"/><circle cx="14" cy="16" r="1.3" fill="#ffd23f"/><circle cx="13" cy="8.5" r="1.1" fill="#4da3ff"/>',
  });
  // the look in force (applied), and what the calendar says now
  function seaCompute() {
    const d = SEA.dev || seaDevParam(); if (d && d !== 'auto') return seaLookOf(d);
    return seasonOf(new Date(), !!(S && S.set && S.set.south));
  }
  function seaLook() { return SEA.L || (SEA.L = seaCompute()); }
  const seaB = () => seaLook().base, seaF = () => seaLook().fest;
  // how strongly each district takes the season (Snowy City is always under snow; the desert only gets a hint of it)
  const SEA_DK = { oldtown: 1, downtown: 1, industrial: .9, beach: .8, desert: .45, snow: 0, future: .6 };
  const seaK = () => (city && SEA_DK[city.dist] !== undefined ? SEA_DK[city.dist] : 1);
  const seaVB = () => (city && city.dist === 'snow' ? 'winter' : seaB());   // the season the 3D extras dress for
  const seaKey = L => L.base + '-' + (L.dev ? new Date().getFullYear() : seaYear(new Date(), L)) + (L.south ? 's' : '');
  // decoration density: from the graphics setting (Low and the battery saver get fewer decorations, never a different look)
  function seaDens() {
    const s = (S && S.set) || {}; if (s.saver || s.quality === 'low') return 'low'; if (s.quality === 'high') return 'high'; if (s.quality === 'medium') return 'med';
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), weak = !ios && ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)); return weak ? 'low' : 'med';   // iPhones under-report their cores
  }
  const seaDK = () => ({ low: .45, med: .8, high: 1 })[SEA.q || seaDens()];
  // particle counts: Low and battery saver about a third, Medium two thirds, High all
  const seaPK = () => (!X || !X.q ? .7 : X.saver ? .35 : X.q.dust >= 100 ? 1 : X.q.dust > 0 ? .7 : .4);

  // apply the calendar's season now (only called between runs). Returns true when the town was redressed.
  function seaSync(force) {
    const L = seaCompute(), q = seaDens(), old = SEA.L;
    if (!force && old && old.base === L.base && old.fest === L.fest && SEA.q === q) { SEA.L = L; SEA.pending = false; return false; }
    SEA.L = L; SEA.q = q; SEA.pending = false;
    if (city) { TH = themeOf(city.dist); city.th = TH; groundCache.clear(); mini = null; city.sea = null; if (X && X.cityG) rebuildCity(); }
    seaHome(); return true;
  }
  // the date may have moved on while the app was in the background (or past midnight on the title screen)
  function seaCheck() {
    if (!S) return; const L = seaCompute(), o = SEA.L; if (o && o.base === L.base && o.fest === L.fest) return;
    if (K.state === 'title' && !(typeof menuCover === 'function' && menuCover())) seaSync(); else SEA.pending = true;
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') seaCheck(); });
  setInterval(() => { if (document.visibilityState === 'visible') seaCheck(); }, 60000);
  // GAME.reset (the title demo and every new run): the only place a new season goes in
  function seaGate() { seaSync(); seaChRoll(); seaHome(); seaPicker(); }

  /* ---------- the season's palette: ground, grass, roofs, leaves, sky and light (colours only; the layout never changes) ---------- */
  function seaTheme(o, id) {
    const b = seaB(), f = seaF(), k = SEA_DK[id] === undefined ? 1 : SEA_DK[id]; o = Object.assign({}, o);
    if (!k) return o;
    const m = (a, c, t) => (a === undefined ? a : mixC(a, c, t * k)), all = (a, c, t) => (a || []).map(v => m(v, c, t));
    if (b === 'winter') {
      Object.assign(o, { grass: m(o.grass, '#e4ebf2', .94), grassDot: 'rgba(150,176,206,.3)', flowers: false, walk: m(o.walk, '#dce3ea', .5), curb: m(o.curb, '#c4ccd8', .45), lot: m(o.lot, '#7e8796', .22), gas: m(o.gas, '#b8c0cc', .3), road: m(o.road, '#596170', .22), bld: m(o.bld, '#9aa2ae', .3), plaza: all(o.plaza, '#e0e7ee', .6), line: m(o.line, '#d8dee6', .35) });
      if (k > .4) o.drift = 'rgba(242,246,251,.94)';
      o.sky = m(o.sky, 0xa4b2c4, .75); o.hemi = m(o.hemi, 0xdfe8ff, .6); o.sun = m(o.sun, 0xd8e4ff, .65); o.fogN *= .92; o.fogF *= .94; o.hemiK = 1.08; o.sunK = .88;
      o.mini = Object.assign({}, o.mini, { grass: [214, 222, 232], walk: [196, 204, 214] });
    } else if (b === 'spring') {
      Object.assign(o, { grass: m(o.grass, '#6fbf4e', .8), grassDot: 'rgba(30,120,40,.22)', flowers: true, walk: m(o.walk, '#c4c8c0', .15), road: m(o.road, '#3c4454', .35), lot: m(o.lot, '#4c5462', .3), plaza: all(o.plaza, '#cfd0c2', .2) });
      o.sky = m(o.sky, 0xb2cad0, .7); o.hemi = m(o.hemi, 0xeefcee, .55); o.sun = m(o.sun, 0xfff4e4, .55); o.hemiK = 1.12; o.sunK = 1; o.fogN *= 1.04; o.fogF *= 1.04;
      o.mini = Object.assign({}, o.mini, { grass: [100, 175, 80] });
    } else if (b === 'summer') {
      Object.assign(o, { grass: m(o.grass, '#86b542', .75), grassDot: 'rgba(150,140,50,.24)', flowers: true, walk: m(o.walk, '#ddd4bc', .3), road: m(o.road, '#5e5c5e', .22), curb: m(o.curb, '#c8bea4', .25), plaza: all(o.plaza, '#e8d8b0', .3) });
      o.sky = m(o.sky, 0xc8d0b2, .75); o.hemi = m(o.hemi, 0xfff6dc, .55); o.sun = m(o.sun, 0xffe6a8, .75); o.hemiK = 1.06; o.sunK = 1.3; o.fogN *= 1.12; o.fogF *= 1.08;
      o.mini = Object.assign({}, o.mini, { grass: [128, 170, 70] });
    } else {
      const hw = f === 'halloween';
      Object.assign(o, { grass: m(o.grass, hw ? '#8a7a44' : '#a08c48', .82), grassDot: 'rgba(150,70,20,.3)', flowers: false, walk: m(o.walk, '#c8bca4', .22), plaza: all(o.plaza, '#d0b890', .25), lot: m(o.lot, '#5e5a58', .15) });
      o.sky = m(o.sky, hw ? 0x857590 : 0xc8ae88, .65); o.hemi = m(o.hemi, hw ? 0xcab8e0 : 0xffe6c4, .5); o.sun = m(o.sun, hw ? 0xffa868 : 0xffc070, .75); o.hemiK = hw ? .86 : 1; o.sunK = hw ? .78 : 1.08; if (hw) { o.fogN *= .82; o.fogF *= .86; }
      o.mini = Object.assign({}, o.mini, { grass: [150, 130, 72] });
    }
    return o;
  }
  // Old Town's round trees become snowy pines in winter; summer trees grow thicker
  const seaTreeKind = tk => (seaVB() === 'winter' && tk === 'round' && seaK() > .4 ? 'pine' : tk);
  const seaTreeR = () => (seaVB() === 'summer' ? 1.14 : 1);
  const SEA_LEAF = { winter: ['#2a5842', '#33684c', '#2c5e48', '#386e50'], spring: ['#5fae48', '#6cbc50', '#58a444', '#74c456'], summer: ['#3c9636', '#2f8630', '#46a43e', '#368e34'], fall: ['#e07a24', '#c8452a', '#e8b030', '#9a5a2a', '#d8962a', '#b83a26'] };
  const SEA_BLOSSOM = ['#f4a8c6', '#fbe6ee', '#f7c4d8', '#ffffff'];
  function seaLeaf(t) {
    const b = seaVB(); if (!seaK() || city.dist === 'snow' || !(TH.tree === 'round' || (b === 'winter' && TH.tree === 'pine'))) return t.c;
    const h = th(t.x | 0, t.y | 0), P = SEA_LEAF[b];
    if (b === 'spring' && h < .42) return SEA_BLOSSOM[Math.floor(h * 97) % 4];
    return P[Math.floor(h * 1000) % P.length];
  }
  const seaSnowTree = () => city.dist === 'snow' || (seaVB() === 'winter' && seaK() > .4);
  const seaRoof = hex => (seaVB() === 'winter' && seaK() > .4 && city.dist !== 'snow' ? mixC(hex, '#eef3f8', .86) : hex);

  /* ---------- the painted ground: puddles, flowers, dry grass, fallen leaves, slush ---------- */
  function seaGround(g, cx, cy) {
    const b = seaVB(), k = seaK(); if (!k || city.dist === 'snow') return;
    const tx0 = cx * CH / T, ty0 = cy * CH / T, n = CH / T, LF = SEA_LEAF.fall;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const tx = tx0 + i, ty = ty0 + j, t = tAt(tx, ty), x = i * T, y = j * T, h = th(tx * 3 + 11, ty * 5 + 7), h2 = th(tx + 91, ty * 7 + 3);
      if (t === WATER || t === BLD) continue;
      if (b === 'winter') {
        if ((t === LOT || t === PLAZA || t === GAS) && h < .55) { g.fillStyle = 'rgba(240,245,250,.75)'; g.beginPath(); g.ellipse(x + h2 * T, y + h * T, 14 + h * 16, 8 + h2 * 10, h * 3, 0, TAU); g.fill(); }
        if (t === ROAD && h < .25) { g.strokeStyle = 'rgba(230,236,244,.35)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 18, y); g.lineTo(x + 18 + (h2 - .5) * 8, y + T); g.moveTo(x + 44, y); g.lineTo(x + 44 + (h2 - .5) * 8, y + T); g.stroke(); }
      } else if (b === 'spring') {
        if ((t === ROAD || t === WALK || t === LOT || t === PLAZA) && h < .16) {   // puddles after the rain
          const px = x + 10 + h2 * 40, py = y + 12 + h * 160 % 40;
          g.fillStyle = 'rgba(70,96,124,.55)'; g.beginPath(); g.ellipse(px, py, 11 + h2 * 9, 6 + h * 18, h2 * 2, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(200,226,255,.55)'; g.lineWidth = 2; g.beginPath(); g.ellipse(px - 2, py - 1, 6 + h2 * 5, 2.5, h2 * 2, 3.6, 5.2); g.stroke();
        }
        if (t === GRASS) for (let q = 0; q < 5; q++) { const u = th(tx * 13 + q, ty * 3 + q * 7), v = th(tx * 5 + q * 3, ty * 11 + q); if (u > .55) continue; g.fillStyle = ['#ffe36a', '#ff8ac0', '#ffffff', '#b98aff', '#ff6a6a'][Math.floor(v * 50) % 5]; g.beginPath(); g.arc(x + u * 110 % T, y + v * T, 2.6, 0, TAU); g.fill(); }
        if (t === WALK && h > .6) {   // weeds in the cracks, some in flower
          g.fillStyle = 'rgba(70,140,60,.65)'; for (let q = 0; q < 4; q++) g.fillRect(x + h2 * 40 + q * 5, y + h * 50, 2, 6 + q % 2 * 3);
          if (h > .78) { g.fillStyle = ['#ffe36a', '#ff8ac0', '#ffffff'][Math.floor(h2 * 30) % 3]; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(x + h2 * 40 + q * 6 + 1, y + h * 50 - 2 + q % 2 * 3, 2.4, 0, TAU); g.fill(); } }
        }
        if ((t === WALK || t === PLAZA) && h2 < .45) for (let q = 0; q < 4; q++) {   // blossom petals blown along the pavements
          const u = th(tx * 7 + q * 13, ty * 3 + q), v = th(tx * 3 + q, ty * 9 + q * 5);
          g.fillStyle = q % 3 ? 'rgba(255,190,214,.9)' : 'rgba(255,245,250,.9)'; g.beginPath(); g.ellipse(x + u * T, y + v * T, 2.6, 1.6, u * 6, 0, TAU); g.fill();
        }
      } else if (b === 'summer') {
        if (t === GRASS && h < .45) { g.fillStyle = 'rgba(205,186,96,.38)'; g.beginPath(); g.ellipse(x + h2 * T, y + h * T * 2 % T, 12 + h * 18, 8 + h2 * 9, h * 4, 0, TAU); g.fill(); }
        if ((t === WALK || t === LOT) && h > .72) { g.strokeStyle = 'rgba(60,120,40,.75)'; g.lineWidth = 2; g.beginPath(); for (let q = 0; q < 6; q++) { const bx = x + h2 * 44 + q * 3; g.moveTo(bx, y + 40 + h * 10); g.lineTo(bx + (q - 3), y + 30 + h * 10 - q % 3 * 3); } g.stroke(); }
      } else {
        // fallen leaves everywhere: thick on the grass, scattered on the pavements, blown to the kerb on the roads
        const cnt = t === GRASS ? 9 : t === WALK || t === PLAZA ? 6 : t === ROAD ? 2 : 3;
        for (let q = 0; q < cnt; q++) {
          const u = th(tx * 7 + q * 13, ty * 3 + q), v = th(tx * 3 + q, ty * 9 + q * 5); let lx = x + u * T, ly = y + v * T;
          if (t === ROAD) { const d = rdir[ty * MW + tx]; if (d === 1) ly = y + (v < .5 ? v * 12 : T - (1 - v) * 12); else if (d === 2) lx = x + (u < .5 ? u * 12 : T - (1 - u) * 12); }
          g.fillStyle = LF[Math.floor(u * 97 + v * 13) % LF.length]; g.globalAlpha = .9; g.beginPath(); g.ellipse(lx, ly, 3.4, 1.9, u * 6, 0, TAU); g.fill();
        }
        g.globalAlpha = 1;
      }
    }
  }

  /* ---------- where the seasonal things go (decided once per district and season, from the district's seed) ---------- */
  function seaPlace() {
    const L = seaLook(), r = mulberry((city.seed ^ 0x5ea5011) >>> 0), P = { k: L.base + L.fest + city.dist, grass: [], walk: [], cols: [], strings: [], glows: [], center: null };
    const far = (a, x, y, d) => { for (const q of a) if (Math.abs(q.x - x) < d && Math.abs(q.y - y) < d && hyp(q.x - x, q.y - y) < d) return false; return true; };
    const road4 = (tx, ty) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tAt(tx + dx, ty + dy) === ROAD) return Math.atan2(dy, dx); return null; };
    for (let k = 0; k < 9000; k++) {
      const tx = 4 + Math.floor(r() * (MW - 8)), ty = 4 + Math.floor(r() * (MH - 8)), t = tAt(tx, ty), x = tx * T + 14 + r() * 36, y = ty * T + 14 + r() * 36, h = r();
      if (t === GRASS && P.grass.length < 170 && far(P.grass, x, y, 150)) P.grass.push({ x, y, a: h * TAU, h });
      else if (t === WALK && P.walk.length < 280 && far(P.walk, x, y, 150)) { const a = road4(tx, ty); P.walk.push({ x: a === null ? x : tx * T + 32 - Math.cos(a) * 12, y: a === null ? y : ty * T + 32 - Math.sin(a) * 12, a: a === null ? h * TAU : a, h }); }
    }
    // the hidden collectibles of this season: 8 a district, somewhere else every season
    const r2 = mulberry((city.seed * 31 + { winter: 1, spring: 2, summer: 3, fall: 4 }[L.base] * 7919) >>> 0);
    for (let k = 0; k < 4000 && P.cols.length < 8; k++) {
      const tx = 5 + Math.floor(r2() * (MW - 10)), ty = 5 + Math.floor(r2() * (MH - 10)), t = tAt(tx, ty);
      if ((t === GRASS || t === PLAZA || (k > 1500 && t === WALK)) && far(P.cols, tx * T, ty * T, 760)) P.cols.push({ i: P.cols.length, x: tx * T + 32, y: ty * T + 32 });
    }
    // the town centre: the plaza (or park) nearest the middle of the map, clear of fountains
    let best = null, bd = 1e9;
    for (let ty = 8; ty < MH - 8; ty++) for (let tx = 8; tx < MW - 8; tx++) {
      const t = tAt(tx, ty); if (t !== PLAZA && t !== GRASS) continue; let ok = true;
      for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) { const q = tAt(tx + i, ty + j); if (q !== PLAZA && q !== GRASS) { ok = false; break; } }
      if (!ok) continue; const x = tx * T + 32, y = ty * T + 32; if (city.props.some(p => p.k === 'fountain' && hyp(p.x - x, p.y - y) < 130)) continue;
      const d = hyp(tx - MW / 2, ty - MH / 2) - (t === PLAZA ? 6 : 0); if (d < bd) { bd = d; best = { x, y }; }
    }
    P.center = best || { x: WPX / 2, y: WPY / 2 };
    // strings of lights over the streets, between the pavements on either side
    const xs = city.xs || [], ys = city.ys || [];
    for (const x of xs) for (let i = 0; i + 1 < ys.length; i++) { const ym = Math.floor((ys[i] + 2 + ys[i + 1] - 1) / 2); if (tAt(x - 1, ym) === WALK && tAt(x + 2, ym) === WALK && r() < .55) P.strings.push({ x0: x * T - 22, y0: ym * T + 32, x1: (x + 2) * T + 22, y1: ym * T + 32, x: x * T + T, y: ym * T + 32 }); }
    for (const y of ys) for (let i = 0; i + 1 < xs.length; i++) { const xm = Math.floor((xs[i] + 2 + xs[i + 1] - 1) / 2); if (tAt(xm, y - 1) === WALK && tAt(xm, y + 2) === WALK && r() < .55) P.strings.push({ x0: xm * T + 32, y0: y * T - 22, x1: xm * T + 32, y1: (y + 2) * T + 22, x: xm * T + 32, y: y * T + T }); }
    city.sea = P; return P;
  }
  const seaCity = () => { const L = seaLook(); return city.sea && city.sea.k === L.base + L.fest + city.dist ? city.sea : seaPlace(); };

  /* ---------- the static decorations: merged meshes per 1024px block ---------- */
  // Every static seasonal mesh goes into the scene through addStatic3 (bx, by: its 1024px block), one place the
  // endless-map code can redirect.
  // addStatic3(obj, bx, by) lives in 75-gfx.js: it puts the mesh in its block of the endless map
  let SG = null; const SEA_M = {};
  function seaGeo() {
    if (SG) return SG; const ni = g => (g.index ? g.toNonIndexed() : g);
    SG = { ice: ni(new THREE.ConeGeometry(1, 1, 3, 1, true).rotateX(Math.PI)), cone: ni(new THREE.ConeGeometry(1, 1, 8)), blade: ni(new THREE.ConeGeometry(1, 1, 3, 1, true)), sph: ni(new THREE.SphereGeometry(1, 7, 5)), sphL: ni(new THREE.SphereGeometry(1, 5, 4)),
      oct: ni(new THREE.OctahedronGeometry(1, 0)), ico: ni(new THREE.IcosahedronGeometry(1, 0)), cyl: ni(new THREE.CylinderGeometry(1, 1, 1, 8)), box: ni(new THREE.BoxGeometry(1, 1, 1)), tor: ni(new THREE.TorusGeometry(1, .34, 4, 10)), half: ni(new THREE.CylinderGeometry(1, 1, 1, 8, 1, false, 0, Math.PI)) };
    return SG;
  }
  // a local frame: position, turn (yaw about y, then tilt about z) and scale
  const _e = { q: null, e: null, v: null, s: null, up: null };
  function frm(x, y, z, yaw, tilt, s) { if (!_e.q) { _e.q = new THREE.Quaternion(); _e.e = new THREE.Euler(); _e.v = new THREE.Vector3(); _e.s = new THREE.Vector3(); _e.up = new THREE.Vector3(0, 1, 0); } return new THREE.Matrix4().compose(_e.v.set(x, y, z), _e.q.setFromEuler(_e.e.set(0, yaw || 0, tilt || 0, 'YZX')), _e.s.set(s || 1, s || 1, s || 1)); }
  const loc3 = (B, x, y, z, sx, sy, sz, rx, ry, rz) => new THREE.Matrix4().multiplyMatrices(B, M4(x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz));
  // a thin rod from a to b (wires, branches, cobweb threads)
  function rod(g, a, b, r, hex) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < .01) return;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(L));
    g.geo(SG.box, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(r, L, r)), hex);
  }
  function seaMats() {
    if (SEA_M.A) return SEA_M;
    SEA_M.A = addCut(basic(0xffffff, { vertexColors: true })); SEA_M.B = addCut(basic(0xffffff, { vertexColors: true })); SEA_M.F = addCut(basic(0xffffff, { vertexColors: true }));
    return SEA_M;
  }
  const BULB = ['#ff3b3b', '#ffd23f', '#4dff7a', '#4da3ff', '#ff8ad8'];
  // called from buildDecor (76-world.js) while the district's static city is built
  function seaBuild3() {
    if (!city || !X) return; seaGeo(); seaMats();
    const P = seaCity(), L = seaLook(), b = seaVB(), f = L.fest, k = seaK(), dk = seaDK(), D = city.dec || { wrecks: [], fences: [] };
    const SOL = new Map(), GA = new Map(), GB2 = new Map(), GF = new Map(), at = (m, x, z) => { const key = Math.floor(x / 1024) + ',' + Math.floor(z / 1024); let g = m.get(key); if (!g) m.set(key, g = new GB()); return g; };
    const hb = (o, n) => th(((o.x | 0) + n * 131) | 0, ((o.y | 0) + n * 71) | 0), cnt = (a, n) => a.slice(0, Math.round(n * dk));
    const grass = P.grass.slice(), walk = P.walk.slice(); let gi = 0, wi = 0; const nextG = () => grass[gi++ % Math.max(1, grass.length)], nextW = () => walk[wi++ % Math.max(1, walk.length)];
    P.glows = [];
    const blds = city.bld.filter(q => !q.cc && q.lm !== 'park');
    // ---- winter (and Christmas): snow caps, icicles, snowy wrecks and fences, drifts, snowmen
    if (b === 'winter' && k > .4) {
      const SN = '#f2f6fb', step = { low: 30, med: 22, high: 17 }[SEA.q] || 22;
      for (const B of blds) {
        const g = at(SOL, B.x + B.w / 2, B.y + B.h / 2), h = B.h3, ph = h + 9;
        if (city.dist !== 'snow') {
          g.box(B.x - 1, ph, B.y - 1, B.x + B.w + 1, ph + 2.6, B.y + 6, SN, { nobot: true }); g.box(B.x - 1, ph, B.y + B.h - 6, B.x + B.w + 1, ph + 2.6, B.y + B.h + 1, SN, { nobot: true });
          g.box(B.x - 1, ph, B.y + 6, B.x + 6, ph + 2.6, B.y + B.h - 6, SN, { nobot: true }); g.box(B.x + B.w - 6, ph, B.y + 6, B.x + B.w + 1, ph + 2.6, B.y + B.h - 6, SN, { nobot: true });
          g.box(B.x + 8, h + 3, B.y + 8, B.x + B.w - 8, h + 4.6, B.y + B.h - 8, '#e8eef6', { nobot: true });   // on top of the roof (h + 3), never level with it
        }
        if (hb(B, 1) > .2 + (1 - dk) * .35) for (const F of faces(B)) for (let a = F.a0 + 6 + hb(B, 2) * 8; a < F.a1 - 6; a += step) {
          const u = th(a | 0, (F.c | 0) + F.s), len = 5 + u * 12; if (u < .25) continue; const o = F.c + F.n * 1.6;
          g.geo(SG.ice, F.ax ? M4(a, h - 2 - len / 2, o, 0, 0, 0, 1.5, len, 1.5) : M4(o, h - 2 - len / 2, a, 0, 0, 0, 1.5, len, 1.5), '#d6ecfb');
        }
      }
      // wrecks under snow, frosted fences, drifts against the walls
      for (const w of D.wrecks) { if (w.flip || w.kind === 'dig') continue; const H = w.kind === 'van' || w.kind === 'amb' ? 28 : w.kind === 'box' ? 34 : 20, Lw = w.kind === 'van' || w.kind === 'amb' ? 60 : w.kind === 'box' ? 76 : 56, m = frameM(w.x, 0, w.y, w.a);
        const g = at(SOL, w.x, w.y); g.geo(SG.box, loc3(m, 0, H + 1.4, 0, Lw * .78, 3.2, 22), SN); g.geo(SG.ico, loc3(m, Lw * .35, 15, 0, 12, 4, 13), SN); }
      for (const fe of D.fences) { const g = at(SOL, fe.x, fe.y); if (fe.ax) g.box(fe.x - 30, 11.5, fe.y - 2, fe.x + 30, 13.6, fe.y + 2, '#e6f2ff'); else g.box(fe.x - 2, 11.5, fe.y - 30, fe.x + 2, 13.6, fe.y + 30, '#e6f2ff'); }
      for (const p of cnt(walk, 140)) { const g = at(SOL, p.x, p.y); g.geo(SG.ico, M4(p.x + Math.cos(p.a) * 14, 0, p.y + Math.sin(p.a) * 14, 0, p.a, 0, 22 + p.h * 10, 6 + p.h * 3, 12), SN); }
      for (let n = 0; n < Math.round((f === 'christmas' ? 16 : 10) * dk); n++) { const p = nextG(); if (p) snowman(at(SOL, p.x, p.y), p.x, p.y, p.a, .9 + p.h * .3, p.h < .25); }
    }
    // ---- Christmas: decorated trees, the giant tree in the town centre, lights over the streets and on the roofs, presents, wreaths, candy canes
    if (f === 'christmas') {
      const c = P.center; xmasTree(at(SOL, c.x, c.y), at(GA, c.x, c.y), at(GB2, c.x, c.y), c.x, c.y, 4.6, 0, 0, 70); P.glows.push({ x: c.x, y: c.y, r: 360, c: [1, .75, .4], k: 'x' });
      for (let n = 0; n < 9; n++) { const a = n / 9 * TAU + .3, d = 78 + (n % 3) * 14; present(at(SOL, c.x, c.y), c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, a, 1.2 + (n % 2) * .5, n); }
      for (const p of cnt(walk.slice(0, 60), 42)) { const tip = p.h < .2, s = .85 + p.h * .5; xmasTree(at(SOL, p.x, p.y), at(GA, p.x, p.y), at(GB2, p.x, p.y), p.x, p.y, s, p.a, tip ? 1.35 : 0, tip ? 0 : 10); if (!tip) P.glows.push({ x: p.x, y: p.y, r: 90, c: [.9, .6, .3], k: 'x' }); for (let q = 0; q < 2 + (p.h * 3 | 0); q++) present(at(SOL, p.x, p.y), p.x + Math.cos(p.a + q * 2.1) * 20, p.y + Math.sin(p.a + q * 2.1) * 20, p.a + q, .8 + q * .1, q + (p.h * 9 | 0)); }
      for (const p of cnt(walk.slice(60, 110), 40)) candyCane(at(SOL, p.x, p.y), p.x, p.y, p.a);
      for (const p of cnt(walk.slice(110, 160), 40)) for (let q = 0; q < 3; q++) present(at(SOL, p.x, p.y), p.x + q * 13 - 13, p.y + (q % 2) * 9, p.a + q * .7, .9, q * 3 + (p.h * 7 | 0), q === 1 && p.h < .5);
      for (const s of cnt(P.strings, P.strings.length)) lightString(at(SOL, s.x, s.y), at(GA, s.x, s.y), at(GB2, s.x, s.y), s, BULB);
      for (const B of blds) {
        const u = hb(B, 5), cx = B.x + B.w / 2, cz = B.y + B.h / 2;
        if (u < .3 * dk + .05) { const ga = at(GA, cx, cz), gb = at(GB2, cx, cz), ph = B.h3 + 11.5; let n = 0; for (const F of faces(B)) for (let a = F.a0; a < F.a1; a += 18) { const o = F.c + F.n * 3; (n % 2 ? gb : ga).geo(SG.oct, F.ax ? M4(a, ph, o, 0, 0, 0, 2.2, 2.6, 2.2) : M4(o, ph, a, 0, 0, 0, 2.2, 2.6, 2.2), BULB[n++ % 5]); } }
        if (u > .55) wreath(at(SOL, cx, cz), faces(B)[Math.floor(hb(B, 6) * 4)], B, hb(B, 7));
      }
    }
    // ---- spring: flower beds and planters, blossoms, vines climbing the walls, fresh weeds
    if (b === 'spring' && k) {
      for (const p of cnt(grass, 130)) flowers(at(SOL, p.x, p.y), p.x, p.y, 7 + (p.h * 6 | 0), 26, p.h);
      for (const p of cnt(walk, 90)) { const g = at(SOL, p.x, p.y), m = frm(p.x, 0, p.y, p.a); g.geo(SG.box, loc3(m, 0, 5, 0, 30, 10, 14), '#8a6a52'); g.geo(SG.box, loc3(m, 0, 10.2, 0, 28, 1, 12), '#4a3426'); flowers(g, p.x, p.y, 5, 10, p.h, 10); }
      for (const B of blds) { const u = hb(B, 3); if (u > .5 * dk) continue; const g = at(SOL, B.x + B.w / 2, B.y + B.h / 2), F = faces(B); for (let v = 0; v < 1 + (u < .2 ? 1 : 0); v++) vine(g, F[Math.floor(hb(B, 4 + v) * 4)], B, hb(B, 8 + v), true); }
      for (const B of blds) { if (hb(B, 9) > .4 * dk) continue; const F = faces(B)[Math.floor(hb(B, 10) * 4)], g = at(SOL, B.x + B.w / 2, B.y + B.h / 2); for (let a = F.a0 + 8; a < F.a1 - 8; a += 26) bush(g, F, a, 1, th(a | 0, F.c | 0), true); }
    }
    // ---- summer: overgrown grass along the walls and kerbs, thick bushes, abandoned beach umbrellas
    if (b === 'summer' && k) {
      const step = { low: 40, med: 30, high: 24 }[SEA.q] || 30;
      for (const B of blds) {
        const u = hb(B, 3), g = at(SOL, B.x + B.w / 2, B.y + B.h / 2); if (u > .75 * dk + .1) continue;
        for (const F of faces(B)) for (let a = F.a0 + 6 + u * 10; a < F.a1 - 6; a += step) { const h = th(a | 0, F.c | 0); if (h < .3) continue; tuft(g, F.ax ? a : F.c + F.n * 5, F.ax ? F.c + F.n * 5 : a, 1.1 + h * .9, h); }
        if (u < .35) { const F = faces(B)[Math.floor(hb(B, 4) * 4)]; bush(g, F, F.a0 + 10, 1.3, u, false); bush(g, F, F.a1 - 10, 1.1, u + .3, false); }
        if (u < .25) vine(g, faces(B)[Math.floor(hb(B, 11) * 4)], B, u, false);
      }
      for (const p of cnt(grass, 150)) { const g = at(SOL, p.x, p.y); for (let q = 0; q < 5; q++) tuft(g, p.x + Math.cos(q * 1.3 + p.a) * (8 + q * 5), p.y + Math.sin(q * 1.3 + p.a) * (8 + q * 5), 1.4 + (q % 3) * .4, (p.h + q * .17) % 1); }
      for (const p of cnt(walk, 36)) umbrella(at(SOL, p.x, p.y), p.x, p.y, p.a, p.h);
    }
    // ---- fall (and Halloween): leaf piles on the pavements, parks and roofs, hay bales
    if (b === 'fall' && k) {
      const LF = SEA_LEAF.fall;
      for (const p of cnt(walk.concat(grass), 220)) { const g = at(SOL, p.x, p.y); for (let q = 0; q < 3; q++) g.geo(SG.ico, M4(p.x + q * 9 - 9, 0, p.y + (q % 2) * 8, 0, p.a + q, 0, 11 + q * 3, 3.6 + q, 9 + q * 2), LF[(q + (p.h * 9 | 0)) % LF.length]); }
      for (const B of blds) { if (hb(B, 12) > .6 * dk + .1) continue; const g = at(SOL, B.x + B.w / 2, B.y + B.h / 2); for (let q = 0; q < 3; q++) { const u = hb(B, 13 + q), v = hb(B, 16 + q), x = B.x + 12 + u * (B.w - 40), z = B.y + 12 + v * (B.h - 40); g.box(x, B.h3 + 3, z, x + 14 + v * 14, B.h3 + 4.4, z + 10 + u * 12, LF[(q * 2 + (u * 9 | 0)) % LF.length], { nobot: true }); } }
      for (const p of cnt(grass.slice(120), 18)) { const g = at(SOL, p.x, p.y); for (let q = 0; q < 2; q++) g.geo(SG.cyl, M4(p.x + q * 20, 9, p.y, Math.PI / 2, p.a, 0, 9, 18, 9), q ? '#d8b05a' : '#c8a04a'); }
    }
    // ---- Halloween: pumpkins and jack-o'-lanterns, scarecrows, gravestones, cobwebs, orange and purple lights
    if (f === 'halloween') {
      for (const p of cnt(walk, 110)) { const n = 1 + (p.h * 3 | 0); for (let q = 0; q < n; q++) { const x = p.x + Math.cos(p.a + Math.PI / 2) * (q - (n - 1) / 2) * 17, y = p.y + Math.sin(p.a + Math.PI / 2) * (q - (n - 1) / 2) * 17, lit = q !== 1; pumpkin(at(SOL, x, y), at(GF, x, y), x, y, p.a, .85 + ((q + p.h * 5) % 3) * .2, lit); if (lit) P.glows.push({ x, y, r: 70, c: [1, .55, .12], k: 'p' }); } }
      for (const p of cnt(grass.slice(0, 20), 20)) scarecrow(at(SOL, p.x, p.y), p.x, p.y, p.a);
      for (const p of cnt(grass.slice(20, 70), 44)) { const g = at(SOL, p.x, p.y); for (let q = 0; q < 3; q++) grave(g, p.x + q * 26 - 26, p.y + (q % 2) * 10, p.a, (p.h + q * .3) % 1); }
      for (const B of blds) if (hb(B, 20) < .32 * dk + .05) cobweb(at(SOL, B.x + B.w / 2, B.y + B.h / 2), faces(B)[Math.floor(hb(B, 21) * 4)], hb(B, 22));
      for (const s of cnt(P.strings, P.strings.length * .5)) lightString(at(SOL, s.x, s.y), at(GA, s.x, s.y), at(GB2, s.x, s.y), s, ['#ff7a1a', '#b45cff', '#ff7a1a', '#7cff3a']);
    }
    const flushM = (m, mat, tag) => { for (const [key, g] of m) if (g.p.length) { const [bx, by] = key.split(',').map(Number), mesh = new THREE.Mesh(g.build(), mat); mesh.userData.sea = tag; addStatic3(mesh, bx, by); } m.clear(); };
    flushM(SOL, X.vtoon, 'decor'); flushM(GA, SEA_M.A, 'lightsA'); flushM(GB2, SEA_M.B, 'lightsB'); flushM(GF, SEA_M.F, 'faces');
  }

  /* ---------- the decoration shapes (all low-poly, merged into the block meshes) ---------- */
  function snowman(g, x, z, yaw, s, broken) {
    const B = frm(x, 0, z, yaw, broken ? .25 : 0, s), W = '#f4f8fc';
    g.geo(SG.sph, loc3(B, 0, 8, 0, 9.5, 8.5, 9.5), W); g.geo(SG.sph, loc3(B, 0, 20, 0, 6.8, 6.4, 6.8), W);
    const hx = broken ? 14 : 0, hy = broken ? 4.5 : 29.5, hz = broken ? 6 : 0;
    g.geo(SG.sph, loc3(B, hx, hy, hz, 4.8, 4.8, 4.8), W); g.geo(SG.cone, loc3(B, hx + 5.6, hy, hz, 1.2, 5, 1.2, 0, 0, -Math.PI / 2), '#ff8a00');
    for (const e of [-1.8, 1.8]) g.geo(SG.box, loc3(B, hx + 4.2, hy + 1.6, hz + e, .8, 1.2, 1.2), '#14161c');
    if (!broken) { g.geo(SG.cyl, loc3(B, 0, 34.4, 0, 6.2, 1.2, 6.2), '#1c1e24'); g.geo(SG.cyl, loc3(B, 0, 38, 0, 4, 6, 4), '#1c1e24'); }
    g.geo(SG.tor, loc3(B, 0, 25, 0, 5.6, 5.6, 5.6, Math.PI / 2), broken ? '#5a6a8a' : '#d8303a');
    for (const sd of [-1, 1]) rod(g, [x + Math.sin(yaw) * sd * 6 * s, 21 * s, z + Math.cos(yaw) * sd * 6 * s], [x + Math.sin(yaw) * sd * 16 * s, 28 * s, z + Math.cos(yaw) * sd * 16 * s], 1, '#5a3a22');
  }
  function xmasTree(g, ga, gb, x, z, s, yaw, tilt, nb) {
    const B = frm(x, tilt ? 3 : 0, z, yaw, tilt, s);
    g.geo(SG.cyl, loc3(B, 0, 4, 0, 3, 8, 3), '#6a4428');
    for (let k = 0; k < 3; k++) g.geo(SG.cone, loc3(B, 0, 14 + k * 11, 0, 14 - k * 3.6, 17, 14 - k * 3.6), k % 2 ? '#2f7a44' : '#2a6a3c');
    for (let k = 0; k < 3; k++) g.geo(SG.cone, loc3(B, 0, 19 + k * 11, 0, 7 - k * 1.6, 5, 7 - k * 1.6), '#eef4f8');   // a dusting of snow on each tier
    (tilt ? g : ga).geo(SG.oct, loc3(B, 0, 46, 0, 3.6, 4.4, 1.4), '#ffd23f');
    for (let i = 0; i < nb; i++) {   // baubles and lights round the tree, in a spiral
      const u = i / Math.max(1, nb), a = i * 2.4, y = 7 + u * 34, r = (15 - u * 12) * .95;
      (tilt ? g : i % 2 ? gb : ga).geo(SG.oct, loc3(B, Math.cos(a) * r, y, Math.sin(a) * r, 1.5, 1.7, 1.5), BULB[i % 5]);
    }
  }
  function present(g, x, z, yaw, s, n, open) {
    const C = [['#e0263a', '#ffd23f'], ['#2f8a4a', '#ffffff'], ['#2c64c9', '#ffd23f'], ['#ffd23f', '#e0263a'], ['#b45cff', '#ffffff'], ['#f0f0f4', '#e0263a']][n % 6], w = (8 + (n * 37 % 7)) * s, h = (6 + (n * 53 % 6)) * s;
    const B = frm(x, 0, z, yaw, n % 5 === 4 ? .18 : 0);
    g.geo(SG.box, loc3(B, 0, h / 2, 0, w, h, w * .9), C[0]); g.geo(SG.box, loc3(B, 0, h / 2, 0, w + .4, h + .3, 1.6), C[1]); g.geo(SG.box, loc3(B, 0, h / 2, 0, 1.6, h + .3, w * .9 + .4), C[1]);
    if (open) g.geo(SG.box, loc3(B, w * .7, 1, 0, w + 1, 1.6, w * .9 + 1, 0, 0, .3), C[0]); else g.geo(SG.oct, loc3(B, 0, h + 1.2, 0, 2.4, 1.6, 2.4), C[1]);
  }
  function candyCane(g, x, z, yaw) {
    const B = frm(x, 0, z, yaw);
    for (let k = 0; k < 6; k++) g.geo(SG.cyl, loc3(B, 0, 2.5 + k * 5, 0, 2, 5, 2), k % 2 ? '#ffffff' : '#e0263a');
    for (let k = 0; k < 4; k++) { const a = k / 3 * Math.PI, cx = Math.cos(a) * 4.5 - 4.5, cy = 30 + Math.sin(a) * 4.5; g.geo(SG.cyl, loc3(B, -cx - 9, cy, 0, 2, 4, 2, 0, 0, a), k % 2 ? '#ffffff' : '#e0263a'); }
  }
  function wreath(g, F, B, u) {
    const a = F.a0 + 16 + u * (F.a1 - F.a0 - 32), o = F.c + F.n * 1.6, y = 22 + (u * 5 | 0) * 2, rot = F.ax ? 0 : Math.PI / 2;
    const m = F.ax ? M4(a, y, o, 0, rot, 0) : M4(o, y, a, 0, rot, 0);
    g.geo(SG.tor, new THREE.Matrix4().multiplyMatrices(m, M4(0, 0, 0, 0, 0, 0, 7, 7, 7)), '#2f7a3e');
    g.geo(SG.box, new THREE.Matrix4().multiplyMatrices(m, M4(0, -6, 1, 0, 0, 0, 6, 3, 2)), '#e0263a');
    for (let k = 0; k < 4; k++) g.geo(SG.oct, new THREE.Matrix4().multiplyMatrices(m, M4(Math.cos(k * 1.6) * 7, Math.sin(k * 1.6) * 7, 1.5, 0, 0, 0, 1.3, 1.3, 1.3)), '#ff3b3b');
  }
  function lightString(g, ga, gb, s, C) {
    const n = 7, sag = 16, top = 62, pt = t => [s.x0 + (s.x1 - s.x0) * t, top - sag * 4 * t * (1 - t), s.y0 + (s.y1 - s.y0) * t];
    for (const e of [[s.x0, s.y0], [s.x1, s.y1]]) g.geo(SG.cyl, M4(e[0], top / 2 + 2, e[1], 0, 0, 0, 1.8, top + 4, 1.8), '#3a3d44');
    for (let i = 0; i < n; i++) rod(g, pt(i / n), pt((i + 1) / n), .7, '#24262c');
    const nb = Math.round(hyp(s.x1 - s.x0, s.y1 - s.y0) / 13);
    for (let i = 1; i < nb; i++) { const p = pt(i / nb); (i % 2 ? gb : ga).geo(SG.oct, M4(p[0], p[1] - 2.6, p[2], 0, 0, 0, 1.9, 2.6, 1.9), C[i % C.length]); }
  }
  function flowers(g, x, z, n, spread, h, y0) {
    const C = ['#ff8ac0', '#ffe36a', '#ffffff', '#b98aff', '#ff5a5a', '#ffb347'];
    for (let q = 0; q < n; q++) {
      const a = q * 2.4 + h * 6, d = (q / n) * spread, fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, ht = (y0 || 0) + 5 + (q * 7 % 5);
      g.geo(SG.blade, M4(fx, (y0 || 0) + (ht - (y0 || 0)) / 2, fz, 0, a, 0, 1.6, ht - (y0 || 0), 1.6), '#4f9a3a');
      g.geo(SG.sphL, M4(fx, ht + .8, fz, 0, 0, 0, 3.2, 1.6, 3.2), C[(q + (h * 10 | 0)) % C.length]); g.geo(SG.oct, M4(fx, ht + 1.8, fz, 0, 0, 0, 1.2, 1, 1.2), '#ffd23f');
    }
  }
  function vine(g, F, B, u, bloom) {
    const a0 = F.a0 + 10 + u * (F.a1 - F.a0 - 20), top = Math.min(B.h3 - 6, 40 + u * B.h3 * .8), C = ['#4f8a3a', '#5d9a44', '#3e7a32'];
    for (let y = 0, k = 0; y < top; y += 7, k++) { const a = a0 + Math.sin(y * .09 + u * 9) * 6; fbox(g, F, a, 7 + th(k, a | 0) * 6, y, y + 8.5, 0, 1.4 + (k % 2) * .6, C[k % 3]); if (bloom && k % 4 === 2) fbox(g, F, a + 3, 2.6, y + 3, y + 5.6, 1.8, 2.6, '#ff8ac0'); }
  }
  function bush(g, F, a, s, h, bloom) {
    const o = F.c + F.n * 7, x = F.ax ? a : o, z = F.ax ? o : a;
    for (let q = 0; q < 3; q++) g.geo(SG.ico, M4(x + (q - 1) * 6 * s, 5 * s + q % 2 * 2, z + (q % 2) * 3, 0, h * 6 + q, 0, 8 * s, 7 * s, 8 * s), q % 2 ? '#3f8a36' : '#4c9a40');
    if (bloom) for (let q = 0; q < 4; q++) g.geo(SG.oct, M4(x + (q - 1.5) * 5 * s, 10 * s, z + (q % 2 ? 4 : -2), 0, 0, 0, 1.6, 1.6, 1.6), ['#ff8ac0', '#ffffff', '#ffe36a'][q % 3]);
  }
  function tuft(g, x, z, s, h) {
    for (let q = 0; q < 2; q++) g.geo(SG.blade, M4(x + (q - .5) * 3, 6 * s, z + q * 1.5, (q - .5) * .4, h * 6 + q, 0, 2.2 * s, 12 * s * (.7 + h * .6), 2.2 * s), q ? '#5a9a34' : '#6aac3c');
  }
  function umbrella(g, x, z, yaw, h) {
    const B = frm(x, 0, z, yaw, h < .3 ? 1.2 : 0), C = ['#ff4d4d', '#4da3ff', '#ffd23f', '#3cc8a0'][h * 40 % 4 | 0];
    g.geo(SG.cyl, loc3(B, 0, 18, 0, 1, 36, 1), '#e8e8ee'); g.geo(SG.cone, loc3(B, 0, 38, 0, 22, 8, 22), C);
    const C2 = frm(x + Math.cos(yaw) * 26, 0, z + Math.sin(yaw) * 26, yaw); g.geo(SG.box, loc3(C2, 0, 3, 0, 26, 2, 11, 0, 0, .12), '#f0e0b0'); g.geo(SG.box, loc3(C2, 18, 6, 0, 10, 10, 9), '#2c64c9');
  }
  function pumpkin(g, gf, x, z, yaw, s, lit) {
    const B = frm(x, 0, z, yaw, 0, s);
    g.geo(SG.sph, loc3(B, 0, 7, 0, 10, 7.6, 10), '#e8761c'); g.geo(SG.sph, loc3(B, 0, 7.1, 0, 7.4, 7.9, 10.4), '#d8641a');
    g.geo(SG.cyl, loc3(B, 0, 15.6, 0, 1.4, 4, 1.4, .2), '#4a6a2a');
    if (lit) { for (const e of [-3.4, 3.4]) gf.geo(SG.box, loc3(B, 9.2, 9.6, e, 1.4, 2.6, 2.8, 0, 0, 0), '#ffb020'); gf.geo(SG.box, loc3(B, 9.3, 4.6, 0, 1.4, 1.8, 8.4), '#ffb020'); }
  }
  function scarecrow(g, x, z, yaw) {
    const B = frm(x, 0, z, yaw, .08);
    g.geo(SG.box, loc3(B, 0, 22, 0, 2.6, 44, 2.6), '#6a4a2a'); g.geo(SG.box, loc3(B, 0, 34, 0, 2, 2, 40), '#6a4a2a');
    g.geo(SG.box, loc3(B, 0, 30, 0, 9, 13, 15), '#b8582a'); g.geo(SG.box, loc3(B, 0, 30.2, 0, 9.4, 1.6, 15.4), '#6a2a18'); g.geo(SG.box, loc3(B, 0, 18, 0, 8, 12, 12), '#4a5a8a');
    g.geo(SG.sph, loc3(B, 0, 42, 0, 6, 6.4, 6), '#d8c090'); g.geo(SG.cyl, loc3(B, 0, 47, 0, 11, 1, 11), '#c8a050'); g.geo(SG.cone, loc3(B, 0, 51, 0, 6, 8, 6), '#c8a050');
    for (const sd of [-1, 1]) g.geo(SG.blade, loc3(B, 0, 33, sd * 21, 3, 6, 3, sd * 1.4), '#e8c860');
  }
  function grave(g, x, z, yaw, h) {
    const B = frm(x, 0, z, yaw, (h - .5) * .3), c = h < .5 ? '#8a8f99' : '#7a7f88';
    if (h < .7) { g.geo(SG.box, loc3(B, 0, 8, 0, 3.4, 16, 12), c); g.geo(SG.half, loc3(B, 0, 16, 0, 6, 3.4, 6, Math.PI / 2, 0, Math.PI / 2), c); }
    else { g.geo(SG.box, loc3(B, 0, 10, 0, 2.6, 20, 2.6), c); g.geo(SG.box, loc3(B, 0, 14, 0, 2.6, 2.6, 11), c); }
    g.geo(SG.ico, loc3(B, -10, 0, 0, 12, 2.4, 7), '#5a4630');
  }
  function cobweb(g, F, u) {
    const corner = u < .5, a0 = corner ? F.a0 + 1 : F.a1 - 1, dir = corner ? 1 : -1, y0 = 44, R = 24, o = F.c + F.n * .9;
    const P3 = (du, y) => (F.ax ? [a0 + du * dir, y, o] : [o, y, a0 + du * dir]), W = '#e4e6ee', pts = [];
    for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; pts.push(t); rod(g, P3(0, y0), P3(Math.cos(t) * R, y0 - Math.sin(t) * R), .45, W); }
    for (const rr0 of [8, 15, 22]) for (let i = 0; i < 4; i++) rod(g, P3(Math.cos(pts[i]) * rr0, y0 - Math.sin(pts[i]) * rr0), P3(Math.cos(pts[i + 1]) * rr0, y0 - Math.sin(pts[i + 1]) * rr0), .4, W);
    const sp = P3(9, y0 - 10); g.geo(SG.sphL, M4(sp[0], sp[1], sp[2], 0, 0, 0, 1.8, 1.8, 1.8), '#14161c');
  }

  /* ---------- every frame: particles that follow the camera, collectibles, glows, snow on parked cars, heat shimmer ---------- */
  let SP = null;
  function seaInit3() {
    if (SP) return SP; seaGeo(); const sc = X.scene;
    const mk = (geo, mat, max, colored, order) => { const m = new THREE.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false; if (colored) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); if (order) m.renderOrder = order; m.userData.d3 = 'pool'; sc.add(m); return { m, n: 0, max, ol: null }; };
    const model = f => { const g = new GB(); f(g); return g.build(); };
    SP = {
      flake: mk(new THREE.OctahedronGeometry(1, 0), basic(0xffffff), 260, true),
      snow: mk(flakeGeo(), lam(0xffffff, { vertexColors: true, emissive: 0x7a8698 }), 220, true),
      leaf: mk(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { side: THREE.DoubleSide }), 240, true),
      glow: mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 80, true, 3),
      heat: mk(new THREE.PlaneGeometry(1, 1), basic(0xfff0d0, { transparent: true, opacity: .07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 14, false, 5),
      cap: mk(new THREE.BoxGeometry(1, 1, 1), toon(0xf4f8fc), 48, false),
      winter: mk(model(g => snowman(g, 0, 0, 0, 1, false)), X.vtoon, 10, false),
      spring: mk(model(g => { g.geo(SG.cyl, M4(0, 4, 0, 0, 0, 0, 6, 8, 6), '#c0603a'); g.geo(SG.cyl, M4(0, 8.4, 0, 0, 0, 0, 6.4, 1.4, 6.4), '#a04a2a'); g.geo(SG.cyl, M4(0, 15, 0, 0, 0, 0, .9, 13, .9), '#3e7d2a');
        for (let k = 0; k < 6; k++) g.geo(SG.sph, M4(Math.cos(k * 1.05) * 4.6, 22, Math.sin(k * 1.05) * 4.6, 0, -k * 1.05, 0, 3.6, 1.4, 2.4), '#ff6fae'); g.geo(SG.sph, M4(0, 22.4, 0, 0, 0, 0, 2.6, 2, 2.6), '#ffd23f'); g.geo(SG.sph, M4(3, 13, 0, 0, 0, .6, 3.4, .8, 1.6), '#4f9a3a'); }), X.vtoon, 10, false),
      summer: mk(model(g => { for (let k = 0; k < 6; k++) g.geo(new THREE.SphereGeometry(8, 3, 8, k / 6 * TAU, TAU / 6), M4(0, 8.4, 0), ['#ff3b3b', '#ffffff', '#ffd23f', '#ffffff', '#2c64c9', '#ffffff'][k]); g.geo(SG.cyl, M4(0, 16.3, 0, 0, 0, 0, 1.6, .6, 1.6), '#ffffff'); }), X.vtoon, 10, false),
      fall: mk(model(g => { g.geo(SG.sph, M4(0, 8, 0, 0, 0, 0, 11, 8.6, 11), '#ff7a1a'); g.geo(SG.sph, M4(0, 8.1, 0, 0, 0, 0, 8, 8.9, 11.4), '#e8641a'); g.geo(SG.cyl, M4(0, 17.6, 0, .25, 0, 0, 1.6, 5, 1.6), '#4a6a2a'); g.geo(SG.sph, M4(2.6, 17, 2, 0, 0, .5, 3.6, .7, 2.2), '#4f8a3a'); }), X.vtoon, 10, false),
    };
    return SP;
  }
  const _c3 = { c: null };
  function drawSea3(fx, fy, R2) {
    if (!X || !GS || !city) return; const P0 = seaInit3(); for (const k in P0) P0[k].n = 0;
    const P = seaCity(), L = seaLook(), b = seaVB(), t = K.t, night = X.night || 0, pk = seaPK(), C = X.cam, cx = C.x + Math.cos(C.yaw) * 260, cy = C.y + Math.sin(C.yaw) * 260;
    const c3 = _c3.c || (_c3.c = new THREE.Color()), near = (x, y, m) => Math.abs(x - fx) < R2 + m && Math.abs(y - fy) < R2 + m;
    // the lights blink in two sets; jack-o'-lanterns flicker
    if (SEA_M.A) { const on = Math.floor(t * 1.7) % 2; SEA_M.A.color.setScalar(on ? 1 : .42); SEA_M.B.color.setScalar(on ? .42 : 1); SEA_M.F.color.setScalar(.75 + .25 * Math.sin(t * 11) * Math.sin(t * 3.7)); }
    // particles: snow flurries, spring petals, summer pollen (fireflies at night), fall leaves
    const wx = GS.wx || 'clear', k = seaK() || (city.dist === 'snow' ? 1 : 0);
    if (k) {
      let n = 0, kind = '';
      if (b === 'winter' && wx !== 'snow') { n = 200; kind = 'snow'; } else if (b === 'spring') { n = wx === 'rain' ? 30 : 70; kind = 'petal'; } else if (b === 'summer') { n = night > .5 ? 46 : 40; kind = night > .5 ? 'fly' : 'pollen'; } else if (b === 'fall') { n = 120; kind = 'leaf'; }
      n = Math.round(n * pk);
      for (let i = 0; i < n; i++) {
        const h1 = th(i, 7), h2 = th(i, 19), h3 = th(i, 31), sp = kind === 'leaf' ? 34 : kind === 'petal' ? 26 : kind === 'snow' ? 46 : 8, H = 320, y = kind === 'fly' ? 8 + h3 * 50 + Math.sin(t * 1.3 + i) * 10 : H - ((t * sp * (.7 + h3 * .6) + h3 * H) % H);
        const drift = kind === 'snow' ? Math.sin(t * .8 + i) * 12 : (t * (kind === 'leaf' ? 40 : 22) + h1 * 1400) % 1400 - 700, x = cx + (h1 - .5) * (kind === 'snow' ? 1100 : 1400) + (kind === 'snow' || kind === 'fly' ? drift : drift * .3), z = cy + (h2 - .5) * (kind === 'snow' ? 1100 : 1400) + (kind === 'fly' ? Math.cos(t * .9 + i) * 14 : 0);
        if (kind === 'snow') { const sz = 3.4 + h2 * h2 * 5, fx2 = Math.sin(t * 2.1 + i * 1.3) * 3.5, fz2 = Math.cos(t * (.5 + h1 * .4) + i * .7) * 10; mA.makeRotationFromEuler(eA.set(t * (.3 + h1 * .5) + i, t * (.25 + h2 * .4) + i * .3, h3 * 3)); mA.scale(vB.setScalar(sz)); mA.setPosition(x + fx2, y, z + fz2); put(P0.snow, mA, col('#ffffff')); }
        else if (kind === 'pollen' || kind === 'fly') { const s = kind === 'fly' ? 1.6 : 1; mA.makeScale(s, s, s); mA.setPosition(x, kind === 'pollen' ? 20 + h3 * 120 + Math.sin(t + i) * 8 : y, z); put(P0.flake, mA, kind === 'fly' ? c3.setRGB(.8 * (.6 + .4 * Math.sin(t * 3 + i * 1.7)), 1, .3) : col('#fff8e0')); }
        else { mA.makeRotationFromEuler(eA.set(t * (1.5 + h2 * 2) + i, t * (1 + h1) + i * .7, h3 * 3)); mA.scale(vB.set(kind === 'leaf' ? 5.4 : 3.4, kind === 'leaf' ? 3.6 : 2.6, 1)); mA.setPosition(x, y, z); put(P0.leaf, mA, col(kind === 'leaf' ? SEA_LEAF.fall[i % 6] : SEA_BLOSSOM[i % 3])); }
      }
      // heat haze on a hot day (High graphics only): faint shimmering sheets far down the street
      if (b === 'summer' && pk >= 1 && night < .3 && wx === 'clear') for (let i = 0; i < 10; i++) { const a = C.yaw + (i - 4.5) * .16, d = 700 + th(i, 3) * 500; mA.makeRotationY(-a + Math.PI / 2); mA.scale(vB.set(160 + Math.sin(t * 2.3 + i) * 40, 24 + Math.sin(t * 3.1 + i * 2) * 8, 1)); mA.setPosition(C.x + Math.cos(a) * d, 12 + Math.sin(t * 1.7 + i) * 3, C.y + Math.sin(a) * d); put(P0.heat, mA); }
    }
    // night glows: the big tree, the lit trees, the jack-o'-lanterns
    for (const g of P.glows) { if (!near(g.x, g.y, 300)) continue; const kk = (g.k === 'p' ? .35 + night * .65 : .3 + night * .7) * (g.k === 'p' ? .85 + .15 * Math.sin(t * 9 + g.x) : 1); mA.makeScale(g.r, 1, g.r); mA.setPosition(g.x, 1.2, g.y); put(P0.glow, mA, c3.setRGB(g.c[0] * kk, g.c[1] * kk, g.c[2] * kk)); }
    // the season's hidden collectibles (only in a real run, and only the ones not found yet this season)
    if (!K.bot && S && S.sea) {
      const me = GS.pl.car || GS.pl, pool = P0[L.base], yk = seaKey(L) + ':' + city.dist + ':';
      for (const c of P.cols) { if (S.sea.found[yk + c.i] || hyp(c.x - me.x, c.y - me.y) > 900) continue; mA.makeRotationY(t * 1.2 + c.i); mA.scale(vB.setScalar(1.15)); mA.setPosition(c.x, Math.abs(Math.sin(t * 2.4 + c.i)) * 4, c.y); put(pool, mA); const gr = 46 + Math.sin(t * 5) * 6; mA.makeScale(gr, 1, gr); mA.setPosition(c.x, 1.3, c.y); put(P0.glow, mA, col(SEA_INFO[L.fest || L.base].c)); }
    }
    // snow on the roofs and bonnets of cars nobody has moved
    if (b === 'winter' && k) for (const c of GS.cars) {
      if (c.dead || !near(c.x, c.y, 0)) continue; if (Math.abs(c.v || 0) > 30 || c.driver || c === GS.pl.car) c.seaMoved = true; if (c.seaMoved) continue;
      const G = CV.geo[c.type]; if (G && G.art && c.d.art) { artSnow(c, G, P0.cap); continue; }   // a rig: its cab and its trailer (77c-cars-art.js)
      if (!G || c.d.buggy || c.d.hover || G.cap === false) continue; const ca = Math.cos(c.a), sa = Math.sin(c.a);
      const q = G.cap, ql = q ? q.l : c.d.len * (c.d.box ? .6 : .42), qx = q ? q.x : -(c.d.box ? c.d.len * .18 : c.d.len * .08), qy = q ? q.y : G.h + 1.2;   // q: a big-garage car's own roof (77b-cars-x.js)
      mA.makeRotationY(-c.a); mA.scale(vB.set(ql, 2.6, c.d.wid * .82)); mA.setPosition(c.x + ca * qx, qy, c.y + sa * qx); put(P0.cap, mA);
      const hd = c.d.mA && c.d.mA.hood, hx = hd ? hd[0] : c.d.len * .34;
      mA.makeRotationY(-c.a); mA.scale(vB.set(hd ? Math.min(14, c.d.len * .26) : c.d.len * .26, 2, c.d.wid * .8)); mA.setPosition(c.x + ca * hx, hd ? hd[1] + 1 : 15 + (G.lift || 0), c.y + sa * hx); put(P0.cap, mA);
    }
    for (const kk in P0) flush(P0[kk]);
  }

  /* ---------- weather and light ---------- */
  // the weather a run starts with: the district's list, nudged by the season (winter snows, spring showers,
  // summer thunderstorms, misty fall). The title demo shows falling snow in winter and clear skies otherwise.
  function seaWx(wl) {
    const b = seaVB(), d = city && city.dist;
    if (K.bot) return b === 'winter' && d !== 'desert' ? 'snow' : 'clear';
    let L0 = wl.slice();
    if (b === 'winter' && d !== 'desert') L0 = L0.map(w => (w === 'rain' ? 'snow' : w)).concat(['snow', 'snow']);
    else if (b === 'spring') L0 = L0.concat(['rain', 'clear']);
    else if (b === 'summer') L0 = L0.filter(w => w !== 'fog' && w !== 'snow').concat(['clear', 'clear', 'rain']);
    else if (b === 'fall') L0 = L0.concat(['clear', 'clear']);
    return L0[Math.floor(Math.random() * L0.length)];
  }
  // rain and snow density: spring showers are light, summer storms heavy; fewer on lower graphics
  const seaWxN = wx => (wx === 'rain' ? (seaVB() === 'spring' ? .5 : seaVB() === 'summer' ? 1.15 : 1) : 1) * Math.max(.45, seaPK());
  const seaAKey = () => { const b = seaB(); return b + seaF() + (b === 'fall' && seaMorning() ? 'm' : ''); };
  const seaMorning = () => !!(GS && GS.tod !== undefined && GS.mode !== 'zombie' && (((GS.tod % 1) + 1) % 1) < .37);
  // the sky after the time of day and weather: fall mornings are misty, Halloween nights purple
  function seaSky(sky, nf) {
    if (!seaK()) return 1; const b = seaB(), f = seaF();
    if (f === 'halloween') sky.lerp(col(0x3c2a4e), .18 + nf * .35);
    if (b === 'fall' && seaMorning()) { sky.lerp(col(0xd8d0c4), .2); return GS && GS.wx === 'fog' ? 1 : .84; }   // a light morning mist, never on top of a foggy day
    if (b === 'winter' && f === 'christmas' && nf > .4) sky.lerp(col(0x1a2440), .2);
    return f === 'halloween' ? .9 : 1;
  }

  /* ---------- the save: seasonal progress (kept for good; old saves get it filled in) ---------- */
  function seaFix(s) {
    if (!s.sea || typeof s.sea !== 'object' || Array.isArray(s.sea)) s.sea = {};
    const o = s.sea; if (!o.found || typeof o.found !== 'object') o.found = {}; if (!o.n || typeof o.n !== 'object') o.n = {};
    if (!Array.isArray(o.paints)) o.paints = []; if (!o.ch || typeof o.ch !== 'object' || !Array.isArray(o.ch.list)) o.ch = { key: '', list: [] };
    if (typeof s.set.south !== 'boolean') s.set.south = false;
  }
  // the seasonal challenges: three per season (four in summer), plus one for each holiday. Each pays cash and XP and
  // gives a seasonal reward that stays yours forever (already have it from last year: extra cash instead).
  const SEA_CH = {
    winter: [{ ev: 'sea_col', n: 6, t: 'Find 6 hidden snowmen', rew: 'outfit:parka' }, { ev: 'kill', n: 300, t: 'Put down 300 zombies in the snow', rew: 'hat:earmuffs' }, { ev: 'wreck', n: 25, t: 'Wreck 25 cars on the icy roads', rew: 'trail:snow' }],
    christmas: [{ ev: 'boss', n: 3, t: 'Defeat 3 bosses before Christmas is over', rew: 'outfit:elf' }],
    spring: [{ ev: 'sea_col', n: 6, t: 'Pick 6 hidden wild flowers', rew: 'paint:blossom' }, { ev: 'drive', n: 8, km: true, t: 'Drive 8 km in the spring rain', rew: 'paint:mint' }, { ev: 'head', n: 60, t: 'Get 60 headshots in the spring rain', rew: 'hat:flowers' }],
    summer: [{ ev: 'sea_col', n: 6, t: 'Find 6 lost beach balls', rew: 'paint:tropic' }, { ev: 'roadkill', n: 60, t: 'Run over 60 zombies in the heat', rew: 'paint:hibiscus' }, { ev: 'boomkill', n: 50, t: 'Blow up 50 zombies this summer', rew: 'outfit:aloha' }, { ev: 'kill', n: 250, t: 'Put down 250 zombies this summer', rew: 'hat:sunhat' }],
    fall: [{ ev: 'sea_col', n: 6, t: 'Find 6 hidden pumpkins', rew: 'outfit:scarecrow' }, { ev: 'kill', n: 300, t: 'Put down 300 zombies among the leaves', rew: 'hat:witch' }, { ev: 'burn', n: 50, t: 'Set 50 zombies on fire among the leaves', rew: 'outfit:bones' }],
    halloween: [{ ev: 'head', n: 80, t: 'Get 80 headshots on Halloween', rew: 'outfit:vampire' }],
  };
  const SEA_REW = { cash: 2500, xp: 300 };
  const seaChDef = q => (SEA_CH[q.s] || [])[q.i];
  function seaChRoll() {
    if (!S || !S.sea) return; const L = seaLook(), key = seaKey(L), ch = S.sea.ch;
    if (ch.key !== key) { ch.key = key; ch.list = SEA_CH[L.base].map((c, i) => ({ s: L.base, i, p: 0, done: false })); }
    if (L.fest && !ch.list.some(q => q.s === L.fest)) for (let i = 0; i < SEA_CH[L.fest].length; i++) ch.list.push({ s: L.fest, i, p: 0, done: false });
  }
  const seaRewName = id => (id.startsWith('paint:') ? (PAINTS.find(p => p.sea === id) || { n: '?' }).n + ' paint' : COSBY[id] ? COSBY[id].name : id);
  const seaOwns = id => (id.startsWith('paint:') ? S.sea.paints.includes(id) : S.cos.own.includes(id));
  function seaTrack(ev, n) {
    if (!S || !S.sea || K.bot) return; seaChRoll(); const L = seaLook();
    for (const q of S.sea.ch.list) {
      const d = seaChDef(q); if (!d || q.done || d.ev !== ev || (q.s !== L.base && q.s !== L.fest)) continue;
      q.p += d.km ? n / 16000 : n; if (q.p < d.n) continue; q.p = d.n; q.done = true;
      hqEarn('sea', S.sea.ch.key + ':' + q.s + q.i);   /* HQ */ // Red Gems for a seasonal challenge
      const had = seaOwns(d.rew), cash = SEA_REW.cash + (had ? 3000 : 0); S.cash += cash; S.st.earned += cash; addXP(SEA_REW.xp);
      if (!had) { if (d.rew.startsWith('paint:')) S.sea.paints.push(d.rew); else grant(d.rew); }
      notify({ kind: 'coll', title: SEA_INFO[q.s].n.toUpperCase() + ' CHALLENGE DONE', sub: d.t + (had ? '' : ' · ' + seaRewName(d.rew) + ' is yours for good'), cash, col: SEA_INFO[q.s].c, unlock: !had }); SFX('bell', { f: 659, n: 3 });
    }
  }
  // the seasonal gifts just for playing (the Santa hat in December, the Pumpkin Head in October)
  function seaGift() {
    const L = seaLook();
    for (const c of COSM) if ((c.how === 'season:' + L.base || (L.fest && c.how === 'season:' + L.fest)) && !S.cos.own.includes(c.id)) { grant(c.id); notify({ kind: 'coll', title: 'SEASONAL GIFT', sub: RAR[c.rar].n + ' ' + c.name + ' is in your wardrobe', col: '#ff6fa8', unlock: true }); }
  }
  // the seasonal job, offered on the board and as a marker in Zombie Town
  const SEA_MIS = {
    winter: { id: 's_presents', sea: 'winter', name: 'Lost Presents', ic: 'gift', kind: 'collect', txt: 'Somebody dropped a sack of presents all over town. Get them back.', steps: [{ k: 'collect', n: 6, time: 150, t: 'Find the presents' }], cash: 1600, xp: 260 },
    spring: { id: 's_seeds', sea: 'spring', name: 'Seed Run', ic: 'bag', kind: 'collect', txt: 'The greenhouse survivors need seeds before the rain washes them away.', steps: [{ k: 'collect', n: 6, time: 140, t: 'Find the seed packets' }], cash: 1600, xp: 260 },
    summer: { id: 's_icecream', sea: 'summer', name: 'Ice Cream Run', ic: 'flag', kind: 'race', txt: 'The freezer is failing. Get the ice cream across town before it melts.', steps: [{ k: 'car' }, { k: 'ring', n: 7, time: 75, t: 'Beat the melt' }], cash: 1800, xp: 280 },
    fall: { id: 's_harvest', sea: 'fall', name: 'Harvest Sweep', ic: 'skull', kind: 'combat', txt: 'The dead are in the pumpkin patch. Clear them out and save the harvest.', steps: [{ k: 'go', at: 'near', t: 'Get to the pumpkin patch' }, { k: 'kill', n: 20, t: 'Kill 20 zombies' }, { k: 'collect', n: 5, time: 120, t: 'Save the pumpkins' }], cash: 1800, xp: 300 },
  };
  const seaMissions = () => [SEA_MIS[seaB()]];
  function seaGiver() { const m = SEA_MIS[seaB()]; if (m && GS && GS.givers && !GS.givers.some(g => g.id === m.id)) GS.givers.push(Object.assign({ id: m.id, kind: 'job' }, misPlace('mid'))); }
  // finding one of the season's collectibles (from metaStep, every frame of a real run)
  function seaStep() {
    if (K.bot || !S || !S.sea || !city || !GS || GS.pl.dead) return; const P = seaCity(), L = seaLook(), me = GS.pl.car || GS.pl, yk = seaKey(L) + ':' + city.dist + ':';
    for (const c of P.cols) {
      if (S.sea.found[yk + c.i] || Math.abs(c.x - me.x) > 80 || Math.abs(c.y - me.y) > 80 || hyp(c.x - me.x, c.y - me.y) > (GS.pl.car ? 62 : 38)) continue;
      S.sea.found[yk + c.i] = Date.now(); S.sea.n[L.base] = (S.sea.n[L.base] || 0) + 1;
      hqEarn('seacol');   /* HQ */
      const n = P.cols.filter(q => S.sea.found[yk + q.i]).length, I0 = SEA_INFO[L.base], v = n === P.cols.length ? 2500 : 400;
      S.cash += v; GS.cashRun += v; addXP(n === P.cols.length ? 300 : 70);
      notify({ kind: 'coll', title: I0.item.toUpperCase() + ' FOUND', sub: n + ' of ' + P.cols.length + ' in ' + DBY[city.dist].name + (n === P.cols.length ? ' · all of them!' : ' this ' + I0.n.toLowerCase()), cash: v, col: SEA_INFO[L.fest || L.base].c });
      SFX('kaching'); K.flash(SEA_INFO[L.base].c, .12); seaTrack('sea_col', 1); persist();
    }
  }

  /* ---------- the menus: the seasonal section of Missions, the reward lock text, seasonal paints ---------- */
  function seaColText() {
    if (!S || !S.sea || !city) return ''; const L = seaLook(), P = seaCity(), yk = seaKey(L) + ':' + city.dist + ':';
    return SEA_INFO[L.base].items + ' found: ' + P.cols.filter(q => S.sea.found[yk + q.i]).length + ' / ' + P.cols.length + ' in ' + DBY[city.dist].name;
  }
  function seaMisUI() {
    if (!S || !S.sea) return ''; seaChRoll(); const L = seaLook(), I0 = SEA_INFO[L.id] || SEA_INFO[L.base], m = SEA_MIS[L.base];
    let h = `<div class="u-h" id="wmSea">${IC(I0.ic)} ${esc(I0.n)} <small>${esc(I0.txt)} ${esc(seaColText())}</small></div><div class="wm-list">`;
    for (const q of S.sea.ch.list) {
      const d = seaChDef(q); if (!d) continue; const live = q.s === L.base || q.s === L.fest, c = SEA_INFO[q.s].c, own = seaOwns(d.rew);
      h += card(q.done ? 'done' : live ? '' : 'lock', `<div class="wm-row"><span class="wm-chip" style="--c:${c}">${esc(SEA_INFO[q.s].n.toUpperCase())}</span><div class="wm-n wm-f">${esc(d.t)}</div>${q.done ? `<button class="wm-b dark">${IC('tick')} DONE</button>` : ''}</div>
        <div class="wm-row">${pbar(q.p / d.n, c)}<span class="wm-t" style="flex:none">${d.km ? q.p.toFixed(1) : fmt(Math.floor(q.p))} / ${d.n}${live ? '' : ' · ended'}</span></div><div class="wm-row" style="justify-content:space-between">${rew(SEA_REW.cash, SEA_REW.xp)}<span class="wm-t">${IC('gift')} ${esc(seaRewName(d.rew))}${own ? ' (owned)' : ''}</span></div>`);
    }
    return h + '</div>';
  }
  const seaLockTxt = how => { const s = how.split(':')[1]; return (SEA_INFO[s] ? SEA_INFO[s].n : 'Seasonal') + (how.startsWith('season:') ? ' season gift' : ' challenge reward'); };
  const seaPaintLock = p => (p.sea && S && S.sea && !S.sea.paints.includes(p.sea) ? (SEA_INFO[(Object.entries(SEA_CH).find(([, l]) => l.some(c => c.rew === p.sea)) || ['spring'])[0]].n + ' challenge reward') : '');
  // a tropical design on a car: hibiscus flowers and leaves down both sides (from the seasonal paints)
  function seaDesign(Tm, d, dz, lift, type) {
    const L = d.len, hw = d.wid / 2 + .15, y = 9 + lift, low = type === 'sports' || d.low ? -2.5 : 0;
    // big flat flowers on the hood and the roof, the side you see from above
    const flat = (x, z, yy, s, c) => { Tm.box(x - 4.2 * s, yy, z - 1.6 * s, x + 4.2 * s, yy + .5, z + 1.6 * s, c, { nobot: true }); Tm.box(x - 1.6 * s, yy, z - 4.2 * s, x + 1.6 * s, yy + .5, z + 4.2 * s, c, { nobot: true }); Tm.box(x - 3 * s, yy + .02, z - 3 * s, x + 3 * s, yy + .48, z + 3 * s, c, { nobot: true }); Tm.box(x - 1.2 * s, yy + .1, z - 1.2 * s, x + 1.2 * s, yy + .7, z + 1.2 * s, '#ffd23f', { nobot: true }); };
    const A = d.mA;   // a big-garage car (77b-cars-x.js): its own hood, roof and sides
    if (A) { flat(A.hood[0], -hw * .2, A.hood[1] + .02, 1.1, dz[0]); flat(A.tx, hw * .1, A.top + .04, Math.min(1.4, A.tl / 16), dz[1]); }
    else if (!d.buggy) {
      const hy = 14 + low * .4 + lift + .02; flat(L * .3, -hw * .34, hy, 1.2, dz[0]); flat(L * .42, hw * .4, hy, .85, dz[1]);
      if (d.box) flat(-L * .2, 0, 36 + lift + .02, 1.4, dz[1]); else flat(-L * .06, hw * .1, (d.box ? 0 : 23) + low + lift + 2.52, 1.15, dz[1]);
    }
    const hw0 = hw; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      const hw = A && A.sz ? A.sz + .15 : hw0, x = A ? A.fx + 4 + k * Math.min(L * .28, 14) : -L * .3 + k * L * .28, y = A ? A.fy - 4 : 9 + lift; Tm.box(x - 4, y - 1.4, s * hw - .3, x + 4, y + 1.4, s * hw + .3, dz[2]);
      Tm.box(x - 1.8, y - 3, s * hw - .4, x + 1.8, y + 3, s * hw + .4, dz[k % 2]); Tm.box(x - 3, y - 1.8, s * hw - .45, x + 3, y + 1.8, s * hw + .45, dz[k % 2]); Tm.box(x - .9, y - .9, s * hw - .5, x + .9, y + .9, s * hw + .5, '#ffd23f');
    }
  }

  /* ---------- the title screen and the loading screen ---------- */
  // a falling flake over the menus: most are little lit balls of snow (a highlight, a shaded edge, a soft glow),
  // every third an ice crystal turning in 3D; the biggest are the nearest, so they blur and fall faster
  function seaFlake(i) {
    return '<b class="sfb" style="animation-duration:' + (2.4 + (i * .53) % 2.6).toFixed(1) + 's;animation-delay:-' + ((i * .71) % 3).toFixed(1) + 's"></b>';
    // (the old six-armed crystal, no longer used)
    return '<svg class="sfx" viewBox="-12 -12 24 24" style="animation-duration:' + (4 + (i * .37) % 4).toFixed(1) + 's"><g stroke="#fff" stroke-width="1.7" stroke-linecap="round" fill="none">' +
      [0, 60, 120].map(a => `<g transform="rotate(${a})"><path d="M0 -10V10M-3 -7L0 -4L3 -7M-3 7L0 4L3 7"/></g>`).join('') + '</g><circle r="1.9" fill="#eaf4ff"/></svg>';
  }
  function seaFlakeCss() {
    return `.sfb{display:block;width:100%;height:100%;border-radius:46% 54% 50% 50%;background:radial-gradient(circle at 40% 36%,#fff 0 20%,rgba(255,255,255,.95) 34%,rgba(238,245,255,.7) 52%,rgba(214,230,250,.28) 64%,rgba(214,230,250,0) 72%);animation:sfSw 3s ease-in-out infinite alternate}
@keyframes sfSw{0%{transform:translateX(-7px) rotate(-20deg)}100%{transform:translateX(7px) rotate(25deg)}}@media (prefers-reduced-motion:reduce){.sfb{animation:none}}
.sfx{display:block;width:100%;height:100%;overflow:visible;animation:sfSpin 5s linear infinite;filter:drop-shadow(0 1px 1px rgba(30,60,100,.55)) drop-shadow(0 0 3px rgba(255,255,255,.6))}
@keyframes sfSpin{to{transform:rotate3d(1,.7,.25,360deg)}}@media (prefers-reduced-motion:reduce){.sfx{animation:none}}`;
  }
  // its size, blur and fall time from how near it is (h: 0..1)
  function seaFlakeSt(h) { const s = 4 + Math.pow(h, 2.2) * 18; return { s, st: `filter:${s > 12 ? 'blur(' + ((s - 12) * .2).toFixed(1) + 'px)' : 'none'};opacity:${(.6 + h * .4).toFixed(2)}` }; }
  const SEA_CSS = `#wcSea{display:inline-flex;align-items:center;gap:8px;margin:-2px auto 0;padding:5px 12px 5px 6px;background:rgba(17,19,24,.82);border:3px solid var(--u-ink);border-radius:999px;box-shadow:var(--u-sh1);font:400 14px var(--u-fh);color:#fff;cursor:pointer;letter-spacing:.04em}
#wcSea .ic{width:22px;height:22px}#wcSea b{font-weight:400;color:var(--sc)}#wcSea small{font:800 11.5px var(--u-fb);color:var(--u-sub);letter-spacing:0}
.sea-d{position:absolute;pointer-events:none;z-index:3}.sea-cap{left:2%;right:2%;top:-.16em;height:.3em;background:radial-gradient(circle at 10% 100%,#fff 38%,transparent 40%) 0 0/1.1em 100% repeat-x,linear-gradient(#f4f8fc,#f4f8fc) 0 75%/100% 40% no-repeat;filter:drop-shadow(0 2px 0 var(--u-ink));border-radius:.2em}
.sea-str{left:-4%;right:-4%;top:46%;height:16px}.sea-str i{position:absolute;top:0;width:9px;height:12px;border-radius:50% 50% 45% 45%;border:2px solid var(--u-ink);animation:seaBl 1.2s steps(1) infinite}.sea-str i:nth-child(2n){animation-delay:-.6s}
@keyframes seaBl{50%{filter:brightness(.45)}}
.sea-side{bottom:-4px;width:46px;height:46px}.sea-side.l{left:-40px}.sea-side.r{right:-40px}.sea-side svg{width:100%;height:100%}
#wcSeaFx{position:fixed;inset:0;pointer-events:none;z-index:1;overflow:hidden}#wcSeaFx i{position:absolute;top:-30px;display:block;animation:seaFall linear infinite}
@keyframes seaFall{to{transform:translate(var(--dx),110vh) rotate(var(--r))}}
@media (prefers-reduced-motion:reduce){#wcSeaFx{display:none}.sea-str i{animation:none}}` + seaFlakeCss();
  const SEA_SVG = {
    tree: '<svg viewBox="0 0 40 48"><path d="M20 2l9 13h-5l9 13h-6l10 14H3l10-14H7l9-13h-5z" fill="#2f7a44" stroke="#14161c" stroke-width="3" stroke-linejoin="round"/><rect x="17" y="42" width="6" height="6" fill="#6a4428" stroke="#14161c" stroke-width="2"/><circle cx="15" cy="22" r="2.4" fill="#ff3b3b"/><circle cx="25" cy="32" r="2.4" fill="#ffd23f"/><circle cx="22" cy="16" r="2" fill="#4da3ff"/><path d="M20 0l2 3h-4z" fill="#ffd23f"/></svg>',
    gift: '<svg viewBox="0 0 40 40"><rect x="5" y="14" width="30" height="24" rx="3" fill="#e0263a" stroke="#14161c" stroke-width="3"/><rect x="17" y="14" width="6" height="24" fill="#ffd23f"/><path d="M20 14c-6-10-14-4-8 0M20 14c6-10 14-4 8 0" fill="none" stroke="#ffd23f" stroke-width="3"/></svg>',
    pump: '<svg viewBox="0 0 40 36"><ellipse cx="20" cy="21" rx="18" ry="13" fill="#ff7a1a" stroke="#14161c" stroke-width="3"/><path d="M20 8V2l4-1" stroke="#3e7d4a" stroke-width="3"/><path d="M11 17l4 3-4 3zM29 17l-4 3 4 3zM12 26h16l-3 3h-10z" fill="#ffd23f"/></svg>',
    flower: '<svg viewBox="0 0 40 44"><path d="M20 22v20" stroke="#3e7d2a" stroke-width="4"/><path d="M20 34c-8-6-14-2-14 2 6 2 10 0 14-2z" fill="#5d9a44" stroke="#14161c" stroke-width="2"/><g stroke="#14161c" stroke-width="2"><circle cx="20" cy="9" r="7" fill="#ff8ac0"/><circle cx="29" cy="16" r="7" fill="#ff8ac0"/><circle cx="25" cy="26" r="7" fill="#ff8ac0"/><circle cx="15" cy="26" r="7" fill="#ff8ac0"/><circle cx="11" cy="16" r="7" fill="#ff8ac0"/><circle cx="20" cy="18" r="5" fill="#ffd23f"/></g></svg>',
    sun: '<svg viewBox="0 0 40 40"><g stroke="#ffc531" stroke-width="4" stroke-linecap="round"><path d="M20 2v6M20 32v6M2 20h6M32 20h6M7 7l4 4M29 29l4 4M7 33l4-4M29 11l4-4"/></g><circle cx="20" cy="20" r="9" fill="#ffd23f" stroke="#14161c" stroke-width="3"/></svg>',
    leaf: '<svg viewBox="0 0 40 40"><path d="M6 34C6 16 17 6 34 6c0 17-10 28-28 28z" fill="#ff8a3d" stroke="#14161c" stroke-width="3"/><path d="M6 34L24 16" stroke="#a8431a" stroke-width="2.4"/></svg>',
  };
  function seaHome() {
    const t = document.getElementById('wcTitle'), head = t && t.parentElement; if (!t || !S) return;
    if (!document.getElementById('wcSeaCss')) { const st = document.createElement('style'); st.id = 'wcSeaCss'; st.textContent = SEA_CSS; document.head.appendChild(st); }
    const L = seaLook(), I0 = SEA_INFO[L.id] || SEA_INFO[L.base], key = L.base + L.fest;
    let chip = document.getElementById('wcSea');
    // the chip opens Missions straight at the season's challenges (below the 15 dailies)
    if (!chip) { chip = document.createElement('button'); chip.id = 'wcSea'; chip.type = 'button'; chip.setAttribute('aria-label', 'Seasonal challenges'); t.insertAdjacentElement('afterend', chip); chip.addEventListener('click', e => { e.stopPropagation(); K.audio && K.audio(); openCat('mis', 'sTitle'); const b = document.querySelector('#wcMeta .u-body'), h = document.getElementById('wmSea'); if (b && h) b.scrollTop += h.getBoundingClientRect().top - b.getBoundingClientRect().top - 6; }); }
    seaChRoll(); const done = S.sea.ch.list.filter(q => q.done).length;
    chip.style.setProperty('--sc', I0.c); chip.innerHTML = `${IC(I0.ic)}<b>${esc(I0.n.toUpperCase())}</b><small>${done} / ${S.sea.ch.list.length} challenges</small>`;
    if (t.dataset.sea === key) return; t.dataset.sea = key;
    for (const e of t.querySelectorAll('.sea-d')) e.remove();
    const w1 = t.querySelector('.wc-w1'), road = t.querySelector('.wc-road'), add = (par, cls, html) => { if (!par) return; const d = document.createElement('i'); d.className = 'sea-d ' + cls; d.innerHTML = html || ''; par.appendChild(d); if (getComputedStyle(par).position === 'static') par.style.position = 'relative'; };
    if (L.base === 'winter') add(w1, 'sea-cap');
    if (L.fest === 'christmas') { add(road, 'sea-str', Array.from({ length: 14 }, (_, i) => `<i style="left:${4 + i * 7}%;background:${BULB[i % 5]};top:${Math.abs(7 - i) * .9}px"></i>`).join('')); }   // the logo has its own tree and present: no extra ones beside it
    else if (L.fest === 'halloween') { add(t, 'sea-side l', SEA_SVG.pump); add(t, 'sea-side r', SEA_SVG.pump); }
    else if (L.base === 'spring') { add(t, 'sea-side l', SEA_SVG.flower); add(t, 'sea-side r', SEA_SVG.flower); }
    else if (L.base === 'summer') add(t, 'sea-side r', SEA_SVG.sun);
    else if (L.base === 'fall') { add(t, 'sea-side l', SEA_SVG.leaf); }
    // a few flakes, petals or leaves drifting over the menu (CSS only)
    let fx = document.getElementById('wcSeaFx'); if (!fx) { fx = document.createElement('div'); fx.id = 'wcSeaFx'; const st = document.getElementById('sTitle'); (st || document.body).prepend(fx); }
    const kind = L.base === 'winter' ? 'snow' : L.base === 'spring' ? 'petal' : L.base === 'fall' ? 'leaf' : '';
    fx.innerHTML = kind ? Array.from({ length: kind === 'snow' ? 26 : 14 }, (_, i) => { const h = th(i, 5), s = kind === 'snow' ? seaFlakeSt(h).s : 9 + h * 6, c = kind === 'snow' ? '#fff' : kind === 'petal' ? SEA_BLOSSOM[i % 3] : SEA_LEAF.fall[i % 6];
      return `<i style="left:${(i * 7.3 + h * 6) % 100}%;width:${s}px;height:${kind === 'snow' ? s : s * .62}px;${kind === 'snow' ? seaFlakeSt(h).st + ';' : 'background:' + c + ';border-radius:60% 0;opacity:.9;'}--dx:${(h - .5) * 160}px;--r:${kind === 'snow' ? 0 : 540 + h * 360}deg;animation-duration:${kind === 'snow' ? (15 - h * 8).toFixed(1) : 11 + h * 8}s;animation-delay:-${(h * 17).toFixed(1)}s">${kind === 'snow' ? seaFlake(i) : ''}</i>`; }).join('') : '';
  }
  // the loading screen dresses for the season too (runs before the save is read: the hemisphere comes from the stored save)
  function seaLoading(el) {
    let south = false; try { const o = JSON.parse(localStorage.getItem('pbx-wreck-city') || '{}'); south = !!(o.wc && o.wc.set && o.wc.set.south); } catch (e) {}
    const d = seaDevParam(), L = d && d !== 'auto' ? seaLookOf(d) : seasonOf(new Date(), south), b = L.base, f = L.fest, O = '#14161c';
    // (this runs before the rest of this file has, so it keeps its own copies of the colours and the art)
    const SEA_SVG_L = {
      tree: '<svg viewBox="0 0 40 48"><path d="M20 2l9 13h-5l9 13h-6l10 14H3l10-14H7l9-13h-5z" fill="#2f7a44" stroke="#14161c" stroke-width="3" stroke-linejoin="round"/><rect x="17" y="42" width="6" height="6" fill="#6a4428" stroke="#14161c" stroke-width="2"/><circle cx="15" cy="22" r="2.4" fill="#ff3b3b"/><circle cx="25" cy="32" r="2.4" fill="#ffd23f"/><circle cx="22" cy="16" r="2" fill="#4da3ff"/></svg>',
      pump: '<svg viewBox="0 0 40 36"><ellipse cx="20" cy="21" rx="18" ry="13" fill="#ff7a1a" stroke="#14161c" stroke-width="3"/><path d="M20 8V2l4-1" stroke="#3e7d4a" stroke-width="3"/><path d="M11 17l4 3-4 3zM29 17l-4 3 4 3zM12 26h16l-3 3h-10z" fill="#ffd23f"/></svg>',
      flower: '<svg viewBox="0 0 40 44"><path d="M20 22v20" stroke="#3e7d2a" stroke-width="4"/><g stroke="#14161c" stroke-width="2"><circle cx="20" cy="9" r="7" fill="#ff8ac0"/><circle cx="29" cy="16" r="7" fill="#ff8ac0"/><circle cx="25" cy="26" r="7" fill="#ff8ac0"/><circle cx="15" cy="26" r="7" fill="#ff8ac0"/><circle cx="11" cy="16" r="7" fill="#ff8ac0"/><circle cx="20" cy="18" r="5" fill="#ffd23f"/></g></svg>' };
    const css = { winter: '#wcLoad .wl-scene{background:linear-gradient(180deg,#0e1428 0%,#1c2a48 26%,#3a4c72 46%,#7a8cb0 62%,#b8c4dc calc(100% - var(--st) - 6vh),#d8e0ee calc(100% - var(--st) - 2vh))}#wcLoad .wl-walk{background:#e8eef6;box-shadow:inset 0 -3px 0 #b8c4d4}#wcLoad .wl-road0{background:linear-gradient(180deg,#3a4050,#1c2030 70%)}#wcLoad .wl-sun{opacity:.35}#wcLoad .wl-cl{filter:saturate(.7) brightness(1.08)}',
      spring: '#wcLoad .wl-scene{background:linear-gradient(180deg,#1a2a3a 0%,#3a5a6a 26%,#7a9a8a 46%,#d8a0b0 62%,#f0c0b8 calc(100% - var(--st) - 6vh),#f4d4b8 calc(100% - var(--st) - 2vh))}#wcLoad .wl-walk{background:#4f7f3b;box-shadow:inset 0 -3px 0 #3a6a2a}',
      summer: '#wcLoad .wl-scene{background:linear-gradient(180deg,#2a3a5a 0%,#4a6a8a 24%,#a8a080 44%,#f0b060 60%,#ffd080 calc(100% - var(--st) - 6vh),#ffe0a0 calc(100% - var(--st) - 2vh))}#wcLoad .wl-sun{transform:translateY(20%) scale(1.25);filter:brightness(1.15)}#wcLoad .wl-walk{background:#6a8a3a}',
      fall: f === 'halloween' ? '#wcLoad .wl-scene{background:linear-gradient(180deg,#0c0614 0%,#24103a 26%,#4a1a4a 44%,#8a3040 60%,#d0602a calc(100% - var(--st) - 6vh),#e8802a calc(100% - var(--st) - 2vh))}#wcLoad .wl-fog{filter:hue-rotate(60deg) saturate(1.4)}' : '#wcLoad .wl-scene{background:linear-gradient(180deg,#1c1424 0%,#3a2a3a 24%,#7a4a3a 44%,#c8783a 60%,#e8a048 calc(100% - var(--st) - 6vh),#f0b860 calc(100% - var(--st) - 2vh))}#wcLoad .wl-walk{background:#8a5a2a}' }[b];
    const kind = b === 'winter' ? 'snow' : b === 'spring' ? 'petal' : b === 'fall' ? 'leaf' : '';
    let fx = kind ? Array.from({ length: kind === 'snow' ? 30 : 22 }, (_, i) => { const h = ((i * 0.6180339) % 1), s = kind === 'snow' ? seaFlakeSt(h).s : 8 + h * 6, c = kind === 'snow' ? '#fff' : kind === 'petal' ? ['#f4a8c6', '#fbe6ee', '#f7c4d8'][i % 3] : ['#e07a24', '#c8452a', '#e8b030', '#9a5a2a'][i % 4];
      return `<i class="sea-lf" style="left:${(i * 4.7 + h * 9) % 100}%;width:${s}px;height:${kind === 'snow' ? s : s * .6}px;${kind === 'snow' ? seaFlakeSt(h).st + ';' : 'background:' + c + ';border-radius:60% 0;'}--dx:${(h - .5) * 140}px;--r:${kind === 'snow' ? 0 : 600}deg;animation-duration:${kind === 'snow' ? (13 - h * 7).toFixed(1) : 7 + h * 7}s;animation-delay:-${(h * 12).toFixed(1)}s">${kind === 'snow' ? seaFlake(i) : ''}</i>`; }).join('') : '';
    if (f === 'halloween') fx += `<i class="sea-pr" style="left:30vw;width:min(9vw,6vh)">${SEA_SVG_L.pump}</i><i class="sea-pr" style="right:28vw;width:min(7vw,5vh)">${SEA_SVG_L.pump}</i>`;
    if (b === 'spring') fx += `<i class="sea-pr" style="left:34vw;width:min(6vw,5vh)">${SEA_SVG_L.flower}</i><i class="sea-pr" style="right:30vw;width:min(5vw,4vh)">${SEA_SVG_L.flower}</i>`;
    const st = document.createElement('style');
    st.textContent = css + seaFlakeCss() + `#wcLoad .sea-lf{position:absolute;top:-20px;animation:wlSeaFall linear infinite;z-index:2}@keyframes wlSeaFall{to{transform:translate(var(--dx),105vh) rotate(var(--r))}}
#wcLoad .sea-pr{bottom:calc(var(--st) + 1.4vh);width:min(10vw,8vh);z-index:1}#wcLoad .sea-pr svg{display:block;width:100%}`;
    el.appendChild(st); const sc = el.querySelector('.wl-scene'); if (sc && fx) sc.insertAdjacentHTML('beforeend', fx);
  }
  /* ---------- developer preview: the season picker on the ?perf dashboard (never in the app) ---------- */
  function seaPicker() {
    if (SEA.el || window.Capacitor || typeof PERF === 'undefined' || !PERF.on) return;
    const s = document.createElement('select'); s.id = 'wcSeaDev'; s.title = 'Season preview (developer)';
    s.style.cssText = 'position:fixed;z-index:99;right:max(6px,env(safe-area-inset-right));bottom:max(6px,env(safe-area-inset-bottom));font:12px ui-monospace,Menlo,monospace;background:#111;color:#8fff9a;border:1px solid #3a3;border-radius:5px;padding:2px';
    s.innerHTML = ['auto', 'winter', 'christmas', 'spring', 'summer', 'fall', 'halloween'].map(v => `<option value="${v}">season: ${v}</option>`).join('');
    s.value = SEA.dev || seaDevParam() || 'auto';
    s.onchange = () => { SEA.dev = s.value; if (K.state === 'title') seaSync(); else SEA.pending = true; };
    document.body.appendChild(s); SEA.el = s;
  }
  function seaTestHooks() {
    return { of: (y, m, d, south) => seasonOf(new Date(y, m - 1, d, 12), south), year: (y, m, d, south) => { const D = new Date(y, m - 1, d, 12); return seaYear(D, seasonOf(D, south)); },
      set: id => { SEA.dev = id || ''; return seaSync(true); }, look: () => Object.assign({}, seaLook()), place: () => seaCity(), check: () => seaCheck(), pending: () => SEA.pending,
      tris: () => { let n = 0; if (X && X.cityG) X.cityG.traverse(o => { if (o.userData.sea && o.geometry) n += o.geometry.attributes.position.count / 3; }); return n; } };
  }
