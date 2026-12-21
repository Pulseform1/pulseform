  /* ---------- the screens ---------- */
  // Layout: the meters across the top, the room and the visitor on the left, the card (who, what they say, your two
  // answers) in a tall panel on the right.
  let T = 0, hoverFx = null, bookTab = 'pages', bookPage = 0, introI = 0, prevMode = 'play';
  const VX = 66, VY = 176, PX = 712, PY = 132, PW = 556, PH = 576;
  const charOf = c => CHARS[c.who] || CHARS.stranger;
  // the meters as shown: they ease towards the real values (so a change is seen, not just a jump)
  const dispM = { cash: 50, team: 50, tech: 50, hype: 50, backers: 50, planet: 50 }, bump = {};
  // the meters sit in two rows of three big bars across the top
  const meterX = i => 424 + (i % 3) * 228, meterY = i => 10 + Math.floor(i / 3) * 52;
  // the orbs that fly from an answer into each meter it changed
  const orbs = [];
  function sendOrbs(x, y) { if (!cur || !cur.delta) return;
    let up = 0, dn = 0; for (const k in cur.delta) { if (cur.delta[k] > 0) up += cur.delta[k]; else dn -= cur.delta[k]; }
    if (dn >= 20) K.flash('#ff2a1a', .22); else if (up >= 16) K.flash('#c6ff3d', .14);
    MK.forEach((k, i) => { const d = cur.delta[k]; if (!d) return; burstAt(66, 128, d > 0 ? [METERS[i].c, '#ffffff'] : ['#5a5468', '#3a3448'], Math.min(26, 6 + Math.abs(d)), d > 0 ? 50 : 26); });
    MK.forEach((k, i) => { const d = cur.delta[k]; if (!d) return; orbs.push({ x, y, tx: meterX(i) + 120, ty: meterY(i) + 22, t: -i * .06, k, d, c: METERS[i].c }); }); }
  function stepOrbs(dt) { for (let i = orbs.length - 1; i >= 0; i--) { const o = orbs[i]; o.t += dt; if (o.t >= .55) { orbs.splice(i, 1); bump[o.k] = 1; pop(o.tx, o.ty + 40, (o.d > 0 ? '+' : '') + o.d, o.d > 0 ? LIME : RED, 16); K.sfx(o.d > 0 ? 880 : 220, .05, o.d > 0 ? 'triangle' : 'square', .04); } } for (const k in bump) bump[k] = Math.max(0, bump[k] - dt * 3); }
  function drawOrbs(g) { for (const o of orbs) { if (o.t < 0) continue; const q = ease(o.t / .55), x = lp(o.x, o.tx, q), y = lp(o.y, o.ty, q) - Math.sin(q * Math.PI) * 120, r = sn(10 + Math.min(10, Math.abs(o.d) / 2));
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(sn(x - r / 2) + 4, sn(y - r / 2) + 4, r, r); g.fillStyle = o.d > 0 ? o.c : RED; g.fillRect(sn(x - r / 2), sn(y - r / 2), r, r); g.fillStyle = '#ffffff'; g.fillRect(sn(x - r / 2), sn(y - r / 2), 4, 4);
    for (let k = 1; k < 4; k++) { const q2 = ease(Math.max(0, o.t - k * .04) / .55), x2 = lp(o.x, o.tx, q2), y2 = lp(o.y, o.ty, q2) - Math.sin(q2 * Math.PI) * 120; g.globalAlpha = .5 - k * .12; g.fillStyle = o.c; g.fillRect(sn(x2 - 4), sn(y2 - 4), 8, 8); } g.globalAlpha = 1; } }
  // where the visitor stands (walking in from the left, and back out)
  function visitorX() { if (!cur) return null; if (cur.ph === 'in') return lp(-40, VX, ease(cur.t / .6)); if (cur.ph === 'out') return lp(VX, -40, ease(cur.t / .5)); return VX; }
  function drawScene(g) {
    stage();
    const era = run ? run.era : 0, f = run ? Object.assign({}, run.f, { lampLit: !!run.f.lamp, hype: dispM.hype, year: ERAS[era].yr + Math.floor(run.turn / 52), power: era === 5 ? .3 + .7 * run.turn / ERAS[5].len : 0 }) : {};
    room(era, T, f);
    drawBuilds(T);
    if ((mode === 'play' || mode === 'book' || mode === 'shop') && cur) { const x = visitorX(); SHD(x, VY, 24, 4, .55); person(x, VY, lookOf(cur.c.who), T, { walk: cur.ph === 'in' || cur.ph === 'out', talk: cur.ph === 'ask' && cur.typed < (cur.c.text || '').length + 30 }); }
    if (mode === 'play' && cur && cur.c.ev && cur.ph !== 'out') drawEv(cur.c.ev, T);
    fxDraw();
    stageOut(g);
    // colour grade per era, a soft vignette and faint scanlines over the scene
    const v = K.view, grade = ['rgba(255,150,60,.06)', 'rgba(60,120,255,.05)', 'rgba(60,90,140,.08)', 'rgba(255,255,255,0)', 'rgba(60,40,160,.1)', 'rgba(120,255,60,.05)'][era];
    g.fillStyle = grade; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const vg = g.createRadialGradient(340, 420, 200, 340, 420, 900); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let y = Math.floor(v.y0 / 8) * 8; y < v.y1; y += 8) g.fillRect(v.x0, y, v.x1 - v.x0, 2);
    // danger: the screen edges pulse red when a meter is close to the edge
    if (run && mode === 'play') { let worst = 100; for (const k of MK) worst = Math.min(worst, run.m[k], 100 - run.m[k]); if (worst < 14) { const a = (14 - worst) / 14 * (.25 + .2 * Math.sin(T * 6)); const rg = g.createRadialGradient(640, 360, 300, 640, 360, 820); rg.addColorStop(0, 'rgba(255,40,40,0)'); rg.addColorStop(1, 'rgba(255,40,40,' + a + ')'); g.fillStyle = rg; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); } }
  }
  // the meters: big glass bars of coloured liquid with a wobbling edge
  function drawMeters(g) {
    METERS.forEach((q, i) => {
      const b = bump[q.k] || 0, x = meterX(i) + Math.round(Math.sin(T * 70) * b * 2) * 2, y = meterY(i), v = dispM[q.k], real = run.m[q.k], danger = real < 16 || real > 84, blink = danger && Math.sin(T * 8) > 0;
      const bx = x + 40, bw = 176, bh = 42;
      // the icon in its own little socket
      box(g, x, y, 36, bh, { fill: '#0a0812', edge: blink ? RED : shade(q.c, -.35), sh: false, hi: false });
      icon(g, q.k, x + 6, y + 9 - Math.round(b * 5), 3, blink ? RED : q.c);
      box(g, bx, y, bw, bh, { fill: '#0a0812', edge: blink ? RED : '#3a3058', sh: false, hi: false });
      const iw = bw - 12, ih = bh - 12, ix = bx + 6, iy = y + 6, fw = Math.round(iw * v / 100);
      // the dark empty part shows faint stripes so the bar reads even when low
      g.fillStyle = shade(q.c, -.8); g.fillRect(ix, iy, iw, ih);
      g.fillStyle = 'rgba(255,255,255,.04)'; for (let k = 0; k < iw; k += 16) g.fillRect(ix + k, iy, 8, ih);
      // the liquid: dark base, bright body, a light top band and a wobbling edge
      g.fillStyle = shade(q.c, -.35); g.fillRect(ix, iy, fw, ih);
      g.fillStyle = q.c; g.fillRect(ix, iy, fw, ih - 8);
      g.fillStyle = shade(q.c, .4); g.fillRect(ix, iy, fw, 4);
      if (fw > 4) for (let k = 0; k < ih; k += 4) { const wx = Math.round(Math.sin(T * 5 + k * .45 + i) * 2 * (1 + b * 2)); g.fillStyle = shade(q.c, .5); g.fillRect(ix + fw - 2 + wx, iy + k, 4, 4); }
      // little bubbles rising through the liquid
      for (let k = 0; k < 3; k++) { const bxk = ix + ((k * 53 + i * 31 + T * 30) % Math.max(8, fw - 6)); if (fw > 12) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(Math.round(bxk / 2) * 2, iy + ih - 6 - ((T * 18 + k * 9) % (ih - 6)), 2, 2); } }
      // glass shine
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(ix, iy + 2, iw, 2);
      // the two danger marks
      g.fillStyle = 'rgba(255,80,80,.75)'; g.fillRect(ix + Math.round(iw * .16), iy - 2, 2, ih + 4); g.fillRect(ix + Math.round(iw * .84), iy - 2, 2, ih + 4);
      // the meter's name inside the bar, with a dark outline so it reads on any fill
      const lab = q.n.toUpperCase(), lx = ix + 8, ly = iy + ih / 2 + 1;
      for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) tx(g, lab, lx + ox, ly + oy, HF(10), '#0a0812', 'left', 0);
      tx(g, lab, lx, ly, HF(10), blink ? '#ffd0d0' : '#ffffff', 'left', 1);
    });
  }
  function drawTop(g) {
    const E = ERAS[run.era];
    g.fillStyle = 'rgba(10,8,18,.88)'; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 116); g.fillStyle = '#3a3058'; g.fillRect(K.view.x0, 116, K.view.x1 - K.view.x0, 4); g.fillStyle = 'rgba(198,255,61,.25)'; g.fillRect(K.view.x0, 116, (K.view.x1 - K.view.x0) * Math.min(1, run.turn / E.len), 4);
    tx(g, E.n.toUpperCase(), 128, 32, HF(15), LIME); tx(g, when(), 128, 60, BF(22), TXT);
    const G = E.goal, gk = Object.keys(G), left = Math.max(0, E.len - run.turn), met = goalMet();
    const goalS = gk.length < 6 ? gk.map(k => METERS.find(q => q.k === k).n + ' ' + Math.round(run.m[k]) + '/' + G[k]).join(', ') : 'all six ' + G.cash + '+';
    tx(g, (left ? left + ' wks · ' : 'Reach it! · ') + 'Goal: ' + goalS + (met ? ' ✔' : ''), 128, 90, BF(18), met ? LIME : AMB);
    drawStrip(g);
    // the era badge
    box(g, 64, 18, 52, 52, { fill: P2, edge: LIME, sh: false }); tx(g, String(run.era + 1), 90, 46, HF(18), LIME, 'center');
    drawMeters(g);
    tx(g, money(run.nw), 1256, 34, HF(15), '#ffd23f', 'right'); tx(g, 'net worth', 1256, 58, BF(16), MUT, 'right');
    btn(g, '📖 ' + pagesN() + '/24', 1120, 70, 136, 38, () => { prevMode = mode; mode = 'book'; bookTab = 'pages'; K.sfx(660, .05, 'triangle', .05); }, { col: P2, ink: TXT, font: BF(20), id: 'book' });
  }
  // the era's weeks as a strip under the top bar, with markers for what's coming: builds, the crisis, the rival, the boss
  function drawStrip(g) {
    const E = ERAS[run.era], S = run.sp, x0 = K.view.x0, W = K.view.x1 - x0, at = t => x0 + W * Math.min(1, t / E.len);
    g.fillStyle = '#3a3058'; g.fillRect(x0, 116, W, 8); g.fillStyle = goalMet() ? LIME : AMB; g.fillRect(x0, 116, Math.round((at(run.turn) - x0) / 4) * 4, 8);
    if (!S) return;
    const mk = (t, ic, c, done) => { if (t == null) return; const x = Math.min(K.view.x1 - 30, sn(at(t)) - 12); box(g, x, 106, 24, 24, { fill: done ? P2 : c, edge: OUT, sh: false, hi: false }); pix(g, STRIP[ic], x + 4, 110, 2, done ? MUT : INK); };
    mk(S.b[0], 'b', AMB, S.done.b0); mk(S.b[1], 'b', AMB, S.done.b1); mk(S.c, 'c', RED, S.done.c); mk(S.r, 'r', '#a98bff', S.done.r); mk(E.len, 's', '#ffd23f', false);
  }
  const STRIP = { b: ['###.....', '####....', '.####...', '..####..', '...##...', '....##..', '.....##.', '......##'], c: ['...##...', '...##...', '...##...', '...##...', '...##...', '........', '...##...', '...##...'],
    r: ['.######.', '########', '##.##.##', '########', '.######.', '..#..#..', '..####..', '........'], s: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##', '........'] };
  // the left side: the workshop, your gadgets, the rival, the daily challenge
  function drawSide(g) {
    let y = run.sched.length ? 192 : 140;
    const np = PKEYS.reduce((n, k) => n + (run.parts[k] || 0), 0), canAny = GKEYS.some(canMake);
    btn(g, '🔧 Workshop · ' + np + ' part' + (np === 1 ? '' : 's') + (canAny ? ' ★' : ''), 20, y, 300, 44, () => { mode = 'shop'; K.sfx(660, .05, 'triangle', .05); }, { font: BF(21), col: canAny ? AMB : P2, ink: canAny ? INK : TXT, id: 'shop' });
    y += 54;
    const ask = !!(cur && cur.ph === 'ask');
    let i = 0; for (const k of GKEYS) { if (!run.gad[k]) continue; const bx = 20 + (i % 2) * 152, by = y + Math.floor(i / 2) * 50;
      const hv = btn(g, '', bx, by, 146, 44, () => useGad(k), { col: ask ? P2 : P1, off: !ask, id: 'g' + k }); gadIcon(g, k, bx + 10, by + 6 + (hv ? -4 : 0), 4); tx(g, GADS[k].n.split(' ')[0] + (run.gad[k] > 1 ? ' ×' + run.gad[k] : ''), bx + 50, by + 22 + (hv ? -4 : 0), BF(19), ask ? TXT : MUT, 'left', 0);
      if (hv) { box(g, 20, by + 50, 300, 52, { fill: P0, edge: GADS[k].c, sh: false }); txw(g, GADS[k].d, 30, by + 66, 280, BF(17), TXT, 20, 'left', 0, 2); } i++; }
    if (i) y += Math.ceil(i / 2) * 50 + 4;
    if (run.peek > 0) { tx(g, '🔮 Seeing the future: ' + run.peek + ' more', 24, y + 12, BF(19), '#c78bff'); y += 30; }
    if (run.shield) { tx(g, '🛡 Bubble Shield is up', 24, y + 12, BF(19), '#7ad8ff'); y += 30; }
    // the rival, once he has shown up
    if (run.proof || run.rage || run.used.rv_0 || run.era > 0) {
      box(g, 20, y, 300, 56, { fill: 'rgba(20,12,24,.9)', edge: '#a98bff', sh: false });
      tx(g, 'RIVAL: V. CRANE', 34, y + 18, HF(9), '#c8b0ff'); tx(g, 'proof', 214, y + 18, BF(16), MUT);
      for (let k = 0; k < 3; k++) { g.fillStyle = k < run.proof ? '#ffd23f' : '#3a3058'; g.fillRect(262 + k * 16, y + 12, 12, 12); }
      g.fillStyle = '#2a1a2a'; g.fillRect(34, y + 34, 272, 10); g.fillStyle = run.rage > 60 ? RED : '#ff8a5c'; g.fillRect(34, y + 34, Math.round(272 * run.rage / 100 / 4) * 4, 10); tx(g, 'anger', 300, y + 39, BF(14), MUT, 'right');
      y += 66;
    }
    if (run.daily) { box(g, 20, y, 300, 40, { fill: '#3a3010', edge: '#ffd23f', sh: false }); tx(g, '📅 DAILY CHALLENGE · ' + run.daily.slice(5), 34, y + 20, BF(19), '#ffd23f'); }
  }
  function drawCard(g) {
    if (!cur) return;
    const c = cur.c, ch = charOf(c), slide = cur.ph === 'in' ? 1 - ease(cur.t / .55) : cur.ph === 'out' ? ease(cur.t / .45) : 0, x = PX + Math.round(slide * 600 / 4) * 4, y = PY, w = PW, h = PH;
    const edge = c.crisis ? RED : c.rival ? '#a98bff' : c.boss ? '#ffd23f' : c.sp === 'build' ? AMB : c.gold ? '#ffd23f' : c.back ? '#39d0ff' : c.gamble ? AMB : EDGE;
    box(g, x, y, w, h, { edge, fill: P1 });
    // the name plate
    box(g, x + 16, y + 16, w - 32, 64, { fill: c.crisis ? '#3a1418' : c.boss ? '#3a3010' : P2, edge, sh: false });
    tx(g, ch.name.toUpperCase(), x + 36, y + 40, HF(14), c.crisis ? RED : c.boss ? '#ffd23f' : LIME);
    tx(g, ch.role, x + 36, y + 64, BF(18), DIM);
    const tag = c.rival && c.boss ? 'SHOWDOWN' : c.rival ? 'RIVAL' : c.boss ? '★ BIG DECISION' : c.crisis ? '! CRISIS' : c.sp === 'build' ? 'BUILD' : c.gold ? 'GOLDEN' : c.back ? '✉ BACK WITH NEWS' : c.gamble ? '? GAMBLE' : '';
    if (tag) tx(g, tag, x + w - 36, y + 48, HF(10), edge, 'right');
    if (cur.clock && cur.ph === 'ask') { const f = cl(cur.clock / 9, 0, 1); g.fillStyle = '#3a1418'; g.fillRect(x + 16, y + 86, w - 32, 12); g.fillStyle = f < .35 && Math.sin(T * 16) > 0 ? '#ffffff' : RED; g.fillRect(x + 16, y + 86, Math.round((w - 32) * f / 4) * 4, 12); tx(g, Math.ceil(cur.clock) + 's', x + w - 36, y + 68, HF(13), Math.sin(T * 12) > 0 || cur.clock > 3 ? RED : '#ffffff', 'right'); }
    // a little speech tail pointing at the visitor
    g.fillStyle = edge; for (let k = 0; k < 4; k++) g.fillRect(x - 4 - k * 8, y + 150 + k * 4, 8, 16 - k * 4);
    // the words (a follow-up shows what happened)
    const words = c.res && cur.out ? (cur.out.text || c.text) : c.text, shown = words.slice(0, Math.floor(cur.typed));
    if (c.res && cur.out) { box(g, x + 16, y + 92, w - 32, 36, { fill: cur.out.win ? '#1e3a10' : '#3a1418', edge: cur.out.win ? LIME : RED, sh: false }); tx(g, cur.out.win ? '✔ IT WORKED' : '✘ IT WENT WRONG', x + w / 2, y + 112, HF(12), cur.out.win ? LIME : RED, 'center'); }
    txw(g, shown, x + 32, y + (c.res ? 158 : 116), w - 64, BF(cur.fav ? 26 : 29), TXT, cur.fav ? 32 : 36, 'left', 1, cur.fav ? 6 : 7);
    if (cur.ph === 'ask' && cur.typed < words.length && Math.sin(T * 10) > 0) { g.fillStyle = LIME; g.fillRect(x + w - 48, y + 356, 12, 4); }
    hoverFx = null;
    const ay = y + 368;
    if (cur.ph === 'ask') {
      if (cur.typed < words.length) { btns.push({ x: 0, y: 120, w: 1280, h: 600, fn: () => { cur.typed = 999; } }); return; }
      if (c.res) { btn(g, 'CONTINUE', x + 16, ay + 70, w - 32, 96, () => { choose('res'); sendOrbs(x + w / 2, ay + 110); }, { size: 18, id: 'go' }); return; }
      const three = !!cur.fav, BH = three ? 72 : 92, Y0 = three ? y + 332 : ay, GAP = three ? 6 : 12, rows = [['yes', Y0, LIME, '1'], ['no', Y0 + BH + GAP, AMB, '2']];
      if (three) rows.push(['fav', Y0 + (BH + GAP) * 2, '#c78bff', '3']);
      rows.forEach(([k, by, col, key]) => {
        const A = k === 'fav' ? cur.fav : c[k]; if (!A) return; const bx = x + 16, bw = w - 32, bh = BH;
        const hv = btn(g, '', bx, by, bw, bh, () => { choose(k); sendOrbs(bx + bw / 2, by + bh / 2); }, { col, id: k });
        const dy = hv ? -U : 0;
        const cy2 = by + bh / 2; box(g, bx + 14, cy2 - 22 + dy, 40, 44, { fill: shade(col, -.5), edge: shade(col, -.7), sh: false, hi: false }); tx(g, key, bx + 34, cy2 + dy, HF(14), col, 'center', 0);
        // the answer gives no hint of which meters it will move: you find out after you choose
        // the Crystal Ball shows which meters an answer moves (up or down)
        let hint = []; if (run.peek > 0) { const F = A.fx || (A.win ? null : {}) || {}; if (A.win || A.duel) hint = null; else hint = MK.filter(m => F[m]).map(m => [m, F[m]]); }
        const lab = A.label || (k === 'yes' ? 'Yes' : 'No'), room2 = bw - 140 - (hint ? hint.length * 34 : 30);
        let fs = three ? 26 : 30; g.font = BF(fs); while (fs > 16 && g.measureText(lab).width > room2) { fs -= 2; g.font = BF(fs); }
        tx(g, lab, bx + 70, cy2 + dy, BF(fs), INK, 'left', 0);
        if (run.peek > 0) { let hx = bx + bw - 76; if (!hint) tx(g, '?', hx + 10, cy2 + dy, HF(16), INK, 'center', 0); else for (const [m, d] of hint.slice().reverse()) { icon(g, m, hx, cy2 - 16 + dy, 2, METERS[MK.indexOf(m)].c); tx(g, d > 0 ? '▲' : '▼', hx + 8, cy2 + 12 + dy, BF(14), d > 0 ? '#1e5a10' : '#8a1a10', 'center', 0); hx -= 34; } }
        // a pixel arrow on the right that nudges forward when hovered
        const ax2 = bx + bw - 44 + (hv ? 4 + Math.round(Math.sin(T * 8) * 2) : 0), ay2 = cy2 - 14 + dy;
        g.fillStyle = shade(col, -.55); for (let r = 0; r < 7; r++) { const w2 = (r < 4 ? r : 6 - r) + 1; g.fillRect(ax2, ay2 + r * 4, w2 * 4, 4); }
      });
    } else if (cur.ph === 'note') {
      const msg = cur.note || (c.res ? '' : 'Done.'), pg = cur.page;
      box(g, x + 16, ay, w - 32, 196, { fill: P0, edge: pg ? '#ffd23f' : cur.gambleWon === false ? RED : cur.gambleWon ? LIME : EDGE });
      if (pg) { tx(g, '📖 NOTEBOOK PAGE ' + pg + ' FOUND!', x + w / 2, ay + 44, HF(13), '#ffd23f', 'center'); txw(g, '"' + PAGES[pg].t + '"', x + 40, ay + 88, w - 80, BF(26), TXT, 30, 'center'); tx(g, 'Read it in the notebook (top right).', x + w / 2, ay + 156, BF(20), DIM, 'center'); }
      else {
        let ny = ay + 44;
        const head = cur.late ? ['TOO SLOW!', RED] : cur.built ? ['NEW: ' + BUILDS[cur.built].n.toUpperCase() + '!', AMB] : cur.saved ? ['SECOND WIND! ' + cur.saved.toUpperCase() + ' BOUNCED BACK', LIME] : cur.shielded ? ['THE SHIELD BLOCKED THE BAD STUFF', '#7ad8ff'] : cur.gambleWon === true && c.rival ? ['CRANE IS BEATEN!', '#ffd23f'] : null;
        if (head) { tx(g, head[0], x + 40, ny - 8, HF(12), head[1]); ny += 26; }
        txw(g, msg || '…', x + 40, ny, w - 80, BF(head ? 25 : 28), TXT, head ? 30 : 34, 'left', 1, head ? 3 : 4);
        if (cur.part) { partIcon(g, cur.part, x + 40, ay + 150, 6); tx(g, '+1 ' + PARTS[cur.part].n + ' for the workshop', x + 76, ay + 164, BF(19), PARTS[cur.part].c); }
      }
      if (Math.sin(T * 4) > 0) tx(g, 'click to continue ▸', x + w - 40, ay + 176, BF(18), MUT, 'right');
      // the visitor's face says how it went
      if (cur.delta && !cur.page) { let up = 0, dn = 0; for (const k in cur.delta) { if (cur.delta[k] > 0) up += cur.delta[k]; else dn -= cur.delta[k]; } const mood = cur.built || up > dn + 2 ? ['♥', LIME] : dn > up + 2 ? ['!#', RED] : ['…', DIM], bob = Math.round(Math.sin(T * 5) * 2) * 2, k2 = ease(Math.min(1, cur.t * 4));
        const hy = (cur.c.who && lookOf(cur.c.who).age === 'kid' ? 400 : 336) + bob; g.globalAlpha = k2; box(g, 300, hy, 64, 52, { fill: '#f6f1ff', edge: mood[1] }); g.fillStyle = mood[1]; g.fillRect(304, hy + 48, 8, 8); g.fillRect(296, hy + 56, 8, 8); tx(g, mood[0], 332, hy + 26, HF(16), mood[1] === DIM ? MUT : mood[1], 'center', 0); g.globalAlpha = 1; }
      btns.push({ x: 0, y: 120, w: 1280, h: 600, fn: afterNote });
    }
  }
  function drawBottom(g) {
    const n = run.sched.length; if (!n) return;
    box(g, 20, 132, 300, 48, { fill: 'rgba(10,8,18,.85)', edge: '#39d0ff' });
    for (let i = 0; i < Math.min(n, 5); i++) { const ex = 36 + i * 14, ey = 144 + Math.round(Math.sin(T * 2 + i) * 2); g.fillStyle = '#e8e0c8'; g.fillRect(ex, ey, 20, 16); g.fillStyle = '#b8a888'; g.fillRect(ex, ey, 20, 4); g.fillStyle = '#c8283a'; g.fillRect(ex + 8, ey + 6, 4, 4); }
    tx(g, n + (n === 1 ? ' story' : ' stories') + ' coming back', 64 + Math.min(n, 5) * 14, 156, BF(20), '#39d0ff');
  }
  // between eras: the screen goes dark, the year is stamped, the new name drops in letter by letter, a tower grows
  function drawEra(g) {
    const E = ERAS[run.era], v = K.view, q = modeT;
    g.fillStyle = 'rgba(6,4,12,' + Math.min(.88, .2 + q) + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    // the company's building, taller each era
    const floors = [2, 4, 7, 11, 16, 20][run.era], grow = Math.min(floors, Math.floor(q * 8));
    const BX = 1100; for (let i = 0; i < grow; i++) { const fy = 692 - i * 26, fw = 150 - Math.max(0, i - floors + 4) * 10; g.fillStyle = i === grow - 1 && grow < floors ? LIME : '#2c2445'; g.fillRect(sn(BX - fw / 2), fy, sn(fw), 22); for (let k = 0; k < fw / 24 - 1; k++) { g.fillStyle = ((k + i) % 3) ? '#ffe680' : '#3a3058'; g.fillRect(sn(BX - fw / 2 + 12 + k * 24), fy + 7, 8, 8); } }
    if (grow >= floors && run.era === 5) { g.fillStyle = LIME; g.fillRect(BX - 12, 692 - floors * 26 - 14, 24, 16); }
    const stamp = Math.min(1, q * 3);
    g.save(); g.translate(640, 150); g.scale(2 - stamp, 2 - stamp); g.globalAlpha = stamp; tx(g, 'YEAR ' + E.yr, 0, 0, HF(24), DIM, 'center'); g.restore(); g.globalAlpha = 1;
    const name = E.n.toUpperCase();
    g.font = HF(44); let lx = 640 - g.measureText(name).width / 2;
    [...name].forEach((chh, i) => { const k = cl((q - .4 - i * .07) / .3, 0, 1); if (k > 0) { g.globalAlpha = k; tx(g, chh, lx, 230 - (1 - back(k)) * 60, HF(44), LIME, 'left', 2); } g.font = HF(44); lx += g.measureText(chh).width; });
    g.globalAlpha = 1;
    if (q > 1.6) { const a = Math.min(1, (q - 1.6) * 2); g.globalAlpha = a; txw(g, E.tip, 240, 300, 800, BF(30), TXT, 36, 'center'); tx(g, 'Net worth ' + money(run.nw), 640, 376, HF(15), '#ffd23f', 'center'); tx(g, 'Choices now hit ' + Math.round((E.k / ERAS[0].k - 1) * 100) + '% harder · ' + E.len + ' weeks · Goal: ' + Object.keys(E.goal).map(k => METERS.find(m => m.k === k).n + ' ' + E.goal[k] + '+').join(', '), 640, 416, BF(22), AMB, 'center'); g.globalAlpha = 1; }
    if (q > 2.4) btn(g, 'OPEN THE DOORS', 440, 450, 400, 72, () => { mode = 'play'; cur = null; K.sfx(660, .1, 'triangle', .06); }, { size: 15, id: 'era' });
  }
  function drawEnd(g) {
    const I = endInfo, E = I.E, v = K.view;
    g.fillStyle = 'rgba(6,4,12,.82)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const col = E.best ? '#ffd23f' : E.bad ? RED : LIME;
    box(g, 160, 60, 960, 600, { fill: P1, edge: col });
    tx(g, I.story && !E.bad ? 'AN ENDING' : 'THE END', 640, 104, HF(14), DIM, 'center');
    const ttl = E.t.toUpperCase(), shown = ttl.slice(0, Math.floor(modeT * 20));
    tx(g, shown, 640, 156, HF(30), col, 'center', 2);
    if (modeT > .8) { g.globalAlpha = Math.min(1, (modeT - .8) * 2); if (I.daily) txw(g, E.s, 200, 220, 540, BF(26), TXT, 32, 'center', 1, 5); else txw(g, E.s, 220, 220, 840, BF(29), TXT, 36, 'center'); g.globalAlpha = 1; }
    tx(g, ERAS[I.era].n + ' · ' + I.total + ' decisions · ' + money(I.nw) + (I.pages ? ' · ' + I.pages + ' new pages' : ''), I.daily ? 470 : 640, 432, BF(22), DIM, 'center');
    const seen = Object.keys(SV.endings).length;
    tx(g, (I.first ? '★ NEW ENDING! ' : '') + seen + ' of ' + Object.keys(ENDINGS).length + ' endings found   ·   +' + I.sparks + ' SPARKS', 640, 470, HF(12), I.first ? '#ffd23f' : MUT, 'center');
    if (modeT < 1.4) return;
    if (I.daily) {
      box(g, 760, 210, 330, 250, { fill: P0, edge: '#ffd23f', sh: false }); drawLB(g, 780, 236, 290);
      btn(g, 'TRY TODAY AGAIN', 200, 512, 420, 76, () => { startDaily(); }, { size: 13, col: '#ffd23f', id: 'dagain' });
      btn(g, 'BACK TO MY COMPANY', 660, 512, 420, 76, () => { backToMain(); }, { size: 13, id: 'dback' });
      btn(g, 'UNLOCKS · ' + SV.sparks + ' Sparks', 440, 600, 400, 48, () => { prevMode = 'end'; mode = 'book'; bookTab = 'unl'; }, { font: BF(22), col: P2, ink: TXT, id: 'unl2' });
      return;
    }
    const canRetry = !I.story && SV.check && SV.check.era === I.era;
    if (canRetry) { btn(g, 'TRY ' + ERAS[I.era].n.toUpperCase() + ' AGAIN', 200, 512, 460, 76, () => { retryEra(); }, { size: 13, id: 'retry' }); btn(g, 'START OVER', 680, 512, 400, 76, () => { newRun(); mode = 'play'; }, { size: 14, col: AMB, id: 'new' }); }
    else btn(g, 'START A NEW COMPANY', 380, 512, 520, 76, () => { newRun(); mode = 'play'; }, { size: 15, id: 'new' });
    btn(g, '📖 NOTEBOOK', 200, 600, 280, 48, () => { prevMode = 'end'; mode = 'book'; bookTab = 'pages'; }, { font: BF(22), col: P2, ink: TXT, id: 'book2' });
    btn(g, 'UNLOCKS · ' + SV.sparks + ' Sparks', 500, 600, 280, 48, () => { prevMode = 'end'; mode = 'book'; bookTab = 'unl'; }, { font: BF(22), col: SV.sparks >= 5 ? AMB : P2, ink: SV.sparks >= 5 ? INK : TXT, id: 'unl2' });
    btn(g, '📅 DAILY CHALLENGE', 800, 600, 280, 48, () => { startDaily(); }, { font: BF(22), col: '#ffd23f', ink: INK, id: 'daily2' });
  }
  function drawBook(g) {
    const v = K.view; g.fillStyle = 'rgba(6,4,12,.9)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    box(g, 60, 30, 1160, 660, { fill: '#2a2216', edge: '#6a5030' });
    btn(g, 'NOTEBOOK ' + pagesN() + '/24', 90, 52, 280, 52, () => { bookTab = 'pages'; }, { size: 11, col: bookTab === 'pages' ? '#ffd23f' : P2, ink: bookTab === 'pages' ? INK : TXT, id: 'tp' });
    btn(g, 'ENDINGS ' + Object.keys(SV.endings).length + '/' + Object.keys(ENDINGS).length, 384, 52, 280, 52, () => { bookTab = 'ends'; }, { size: 11, col: bookTab === 'ends' ? '#ffd23f' : P2, ink: bookTab === 'ends' ? INK : TXT, id: 'te' });
    btn(g, 'UNLOCKS', 678, 52, 220, 52, () => { bookTab = 'unl'; }, { size: 11, col: bookTab === 'unl' ? '#ffd23f' : P2, ink: bookTab === 'unl' ? INK : TXT, id: 'tu' });
    btn(g, 'CLOSE', 1050, 52, 140, 52, () => { mode = prevMode === 'book' ? 'play' : prevMode; }, { size: 12, col: AMB, id: 'close' });
    if (bookTab === 'pages') {
      for (let i = 1; i <= 24; i++) { const has = SV.pages.includes(i), cx = 90 + ((i - 1) % 8) * 100, cy = 128 + Math.floor((i - 1) / 8) * 92, sel = bookPage === i;
        btn(g, has ? String(i) : '?', cx, cy, 88, 80, () => { if (has) { bookPage = i; K.sfx(520, .05, 'triangle', .05); } }, { size: 16, col: sel ? '#ffd23f' : has ? '#e8dcc0' : '#4a3e2e', ink: has ? INK : '#7a6a54', id: 'pg' + i, off: !has }); }
      box(g, 900, 128, 290, 536, { fill: '#e8dcc0', edge: '#8a7050' });
      const P = PAGES[bookPage];
      if (P && SV.pages.includes(bookPage)) { tx(g, 'PAGE ' + bookPage, 924, 162, HF(11), '#8a6a40', 'left', 0); txw(g, P.t, 924, 198, 246, BF(26), '#3a2a14', 30, 'left', 0, 3); txw(g, P.s, 924, 300, 246, BF(22), '#3a2a14', 27, 'left', 0, 13); }
      else txw(g, 'Pages of Grandma Nell\'s notebook turn up as you play: in the garage, the shop, the factory and beyond. Pick a found page to read it.', 924, 170, 246, BF(22), '#5a4a30', 27, 'left', 0);
      tx(g, 'Pages you find are kept for good, even if your company fails.', 90, 432, BF(22), '#c8b890');
    } else if (bookTab === 'unl') {
      tx(g, SV.sparks + ' SPARKS', 90, 136, HF(16), '#ffd23f'); tx(g, 'Every run earns Sparks: more for going further, pages and new endings.', 360, 136, BF(20), '#c8b890');
      UNL.forEach((U, i) => { const x = 90 + (i % 3) * 370, y = 170 + Math.floor(i / 3) * 166, own = SV.un.includes(U.k), on = U.look ? !!SV.looks[U.k] : own;
        box(g, x, y, 350, 150, { fill: own ? '#3a3020' : '#2a2216', edge: own ? '#ffd23f' : '#6a5030', sh: false });
        tx(g, U.n, x + 18, y + 28, HF(12), own ? '#ffd23f' : '#e8dcc0'); txw(g, U.d, x + 18, y + 60, 314, BF(20), '#e8dcc0', 24, 'left', 0, 2);
        if (!own) btn(g, U.cost + ' SPARKS', x + 18, y + 98, 190, 40, () => { if (SV.sparks >= U.cost) { SV.sparks -= U.cost; SV.un.push(U.k); if (U.look) SV.looks[U.k] = 1; K.chime(660, [0, 4, 7, 12, 16]); persist(); } }, { size: 12, off: SV.sparks < U.cost, col: '#ffd23f', id: 'u' + U.k });
        else if (U.look) btn(g, on ? 'ON' : 'OFF', x + 18, y + 98, 110, 40, () => { SV.looks[U.k] = on ? 0 : 1; persist(); }, { size: 12, col: on ? LIME : P2, ink: on ? INK : TXT, id: 'l' + U.k });
        else tx(g, '✔ Yours' + (['dot', 'bram', 'kit', 'crystal', 'gold', 'wind'].includes(U.k) ? ' (from your next company)' : ''), x + 18, y + 118, BF(19), LIME); });
      tx(g, 'Unlocks never change the Daily Challenge, so it stays fair for everyone.', 90, 668, BF(19), '#a89870');
    } else {
      Object.keys(ENDINGS).forEach((id, i) => { const E = ENDINGS[id], has = SV.endings[id], cx = 90 + (i % 2) * 560, cy = 126 + Math.floor(i / 2) * 54;
        tx(g, has ? (E.best ? '★ ' : E.bad ? '✘ ' : '✔ ') + E.t : '???', cx, cy + 14, BF(26), has ? (E.best ? '#ffd23f' : E.bad ? '#ff9a8a' : LIME) : '#6a5a40');
        if (has) tx(g, '×' + has, cx + 520, cy + 14, BF(20), '#c8b890', 'right'); });
    }
  }
  const INTRO = [
    'Brightwater. A river city stuck in the Dimming: for thirty years the lights keep going out, and the power company keeps raising its prices.',
    'Your grandmother, Dr. Nell Marrow, was a scientist. Thirty years ago, she vanished.',
    'She left you her garage on Tinker Lane, a dead lamp in the window, and a notebook with most of its pages missing.',
    'Somewhere in that notebook is a way to build a star in a jar. Let\'s start small. Let\'s start a business.',
  ];
  function drawIntro(g) {
    const v = K.view; g.fillStyle = 'rgba(6,4,12,.62)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const s = INTRO[introI], shown = s.slice(0, Math.floor(modeT * 45));
    box(g, 200, 240, 880, 220, { fill: P1, edge: '#ffd23f' });
    txw(g, shown, 240, 290, 800, BF(32), TXT, 40, 'left', 1, 5);
    tx(g, (introI + 1) + ' / ' + INTRO.length, 1040, 440, HF(11), MUT, 'right');
    if (introI === 0) { tx(g, 'FUSION', 640, 110, HF(50), LIME, 'center', 2); tx(g, 'OR BUST', 640, 176, HF(38), AMB, 'center', 2); }
    btns.push({ x: 0, y: 0, w: 1280, h: 720, fn: () => { if (shown.length < s.length) { modeT = 99; return; } introI++; modeT = 0; K.sfx(520, .05, 'triangle', .05); if (introI >= INTRO.length) { SV.seen = true; mode = 'play'; persist(); } } });
    tx(g, introI === INTRO.length - 1 ? 'Click to open the garage door' : 'Click to continue', 640, 510, BF(24), DIM, 'center');
  }
