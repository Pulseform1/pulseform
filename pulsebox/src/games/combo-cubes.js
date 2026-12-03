/* Combo Cubes: drag the three pieces onto the 8x8 board. Fill a whole row or column to clear it; clear lines on
   back-to-back drops for a combo, clear the whole board for a bonus. Clearing two or more lines at once earns a SPIN
   that turns a piece 90 degrees. The run ends when none of your pieces fits, even turned with the spins you have.
   On a tall (portrait) screen the board fills the width and the tray sits under it. */
// this game used to be called Block Blast: carry over best score, coins and skins saved under the old name
try { if (!localStorage.getItem('pbx-combo-cubes') && localStorage.getItem('pbx-block-blast')) localStorage.setItem('pbx-combo-cubes', localStorage.getItem('pbx-block-blast')); } catch (e) {}
const GAME = {
  id: 'combo-cubes', title: 'Combo Cubes', tagline: 'Drop the blocks. Clear the lines. Chase the combo!',
  font: 'Chewy', accent: '#ffd23f', accent2: '#4fc3ff', bg: '#16204a', noHud: true,
  how: ['Drag a piece from the tray onto the board. Keys: 1 2 3 to pick, arrows to move, R to spin, Space to drop.', 'Fill a full row or column to blast it away. Several at once scores big, and clearing 2+ lines at once earns a SPIN (up to 3): tap ⟳ on a piece to turn it.', 'Clear lines within 3 drops of each other to keep the combo going (watch the pips). You lose when no piece fits!'],
  skins: [
    { name: 'Classic', price: 0, pal: ['#ff4d5a', '#ff9f1c', '#ffd23f', '#3ddc84', '#29b6f6', '#7c4dff', '#ff5fa2'] },
    { name: 'Candy', price: 80, pal: ['#ff8fab', '#ffb3c6', '#c77dff', '#80ffdb', '#ffd6a5', '#a0c4ff', '#ff70a6'] },
    { name: 'Ocean', price: 180, pal: ['#00b4d8', '#48cae4', '#0077b6', '#90e0ef', '#06d6a0', '#118ab2', '#4cc9f0'] },
    { name: 'Jungle', price: 300, pal: ['#80b918', '#55a630', '#aacc00', '#2b9348', '#ffba08', '#d4a373', '#38b000'] },
    { name: 'Neon', price: 500, pal: ['#ff006e', '#fb5607', '#ffbe0b', '#3aff5a', '#00f5ff', '#8338ec', '#ff00d4'], glow: true },
    { name: 'Gold', price: 800, pal: ['#ffd23f', '#f4b400', '#ffe680', '#e6a700', '#fff1b8', '#d99a00', '#ffcf33'], glow: true },
  ],
};
(() => {
  const N = 8, SPIN_MAX = 3;
  // layout: worked out from the visible area every frame. Wide screens keep the board left and the tray right;
  // tall screens put a big board on top and the three pieces in a row under it
  let CS = 68, GX = 150, GY = 92, TS = .7, tall = false, SLOT = [];
  function layout() {
    const v = K.view, w = v.x1 - v.x0, h = v.y1 - v.y0; tall = h > w * 1.2;
    if (tall) {
      CS = Math.min((w - 60) / N, h * .52 / N); GX = 640 - CS * N / 2; GY = v.y0 + Math.max(230, h * .15);
      const top = GY + CS * N + 30, sh = Math.min(CS * 3.4, v.y1 - top - 30), sw = (w - 40) / 3; TS = Math.min(.7, (sw - 30) / (5 * CS), (sh - 50) / (5 * CS));
      SLOT = [0, 1, 2].map(i => ({ x: 640 + (i - 1) * sw, y: top + sh / 2, hw: sw / 2 - 6, hh: sh / 2 }));
    } else { CS = 68; GX = 150; GY = 92; TS = .7; SLOT = [175, 365, 555].map(y => ({ x: 1010, y, hw: 150, hh: 88 })); }
  }
  // drawing every block from scratch each frame (with a glow on some skins) was slow on phones: each look is drawn
  // once to a small canvas at the screen's real pixel size and then just copied
  const SPR = new Map();
  function sprite(c, glow, px) {
    const key = c + (glow ? 'g' : '') + px; let cv = SPR.get(key); if (cv) return cv;
    if (SPR.size > 160) SPR.clear();
    const pad = glow ? Math.ceil(px * .3) : 1; cv = document.createElement('canvas'); cv.width = cv.height = px + pad * 2;
    const g = cv.getContext('2d'); blockRaw(g, pad, pad, px, c, glow); SPR.set(key, cv); cv.pad = pad; return cv;
  }
  const FONT = '"Chewy", "Arial Black", sans-serif';
  // piece shapes as rows of X / . ; each base shape also appears in its rotations
  const BASE = [['X', 3], ['XX', 5], ['XXX', 5], ['XXXX', 4], ['XXXXX', 2], ['XX/XX', 5], ['XXX/XXX/XXX', 1.5], ['XX/X.', 5], ['XXX/X../X..', 2.5],
    ['XXX/X..', 4], ['XXX/.X.', 4], ['XX./.XX', 3], ['XXX/XXX', 2.5]];
  const SHAPES = [];
  for (const [s, w] of BASE) {
    let cells = []; s.split('/').forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') cells.push([x, y]); }));
    const seen = new Set();
    for (let r = 0; r < 4; r++) {
      const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
      cells = cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
      const key = JSON.stringify(cells);
      if (!seen.has(key)) { seen.add(key); SHAPES.push({ cells, w: Math.max(...cells.map(c => c[0])) + 1, h: Math.max(...cells.map(c => c[1])) + 1, wt: w / 2 }); }
      cells = cells.map(([x, y]) => [-y, x]);
    }
  }
  let board, tray, drag, combo, sinceClear, shown, fx, rings, lastMsg, dead, deadT, kb, botA, botT, cleared, placed, spins, spinFx, danger = 0, dangerA = 0;
  const pal = () => K.skin.pal;
  const fits = (p, gx, gy) => p.cells.every(([x, y]) => { const X = gx + x, Y = gy + y; return X >= 0 && Y >= 0 && X < N && Y < N && board[Y * N + X] < 0; });
  const canPlace = p => { for (let y = 0; y <= N - p.h; y++) for (let x = 0; x <= N - p.w; x++) if (fits(p, x, y)) return true; return false; };
  const turned = cells => { const c = cells.map(([x, y]) => [-y, x]), mx = Math.min(...c.map(q => q[0])), my = Math.min(...c.map(q => q[1])); return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
  const dims = cells => ({ w: Math.max(...cells.map(c => c[0])) + 1, h: Math.max(...cells.map(c => c[1])) + 1 });
  // does it fit somewhere, turned up to as many times as you have spins?
  function canPlaceAny(p) { let c = p.cells; for (let r = 0; r <= Math.min(3, spins); r++) { if (canPlace({ cells: c, ...dims(c) })) return true; c = turned(c); } return false; }
  function spin(i) {
    const p = tray[i]; if (!p || dead) return;
    if (spins <= 0) { K.sfx(180, .08, 'square', .05); lastMsg = { s: 'No spins!', combo: 0, t: .6, gain: 0, small: 1 }; return; }
    const c = turned(p.cells); if (JSON.stringify(c) === JSON.stringify(p.cells)) { K.sfx(300, .05, 'square', .04); return; }   // a square looks the same turned
    p.cells = c; Object.assign(p, dims(c)); spins--; p.spin = 0; K.sfx(700, .07, 'triangle', .08, 300);
    if (kb && kb.i === i) { kb.gx = Math.min(kb.gx, N - p.w); kb.gy = Math.min(kb.gy, N - p.h); }
    checkDead();
  }
  function checkDead() { checkDanger(); if (!tray.some(t => t && canPlaceAny(t))) { dead = true; danger = 0; deadT = 0; K.sfx(200, .6, 'sawtooth', .1, -150); K.shake(10); } }
  function pickShape(bias) {
    const pool = SHAPES.map(s => ({ s, w: s.wt * (bias && s.cells.length > 4 ? .3 : 1) }));
    let r = Math.random() * pool.reduce((a, b) => a + b.w, 0);
    for (const p of pool) { r -= p.w; if (r <= 0) return p.s; } return pool[0].s;
  }
  // a new tray: on a crowded board it tries for three pieces that all fit, with at least one that can clear a line
  function clears(p) { for (let y = 0; y <= N - p.h; y++) for (let x = 0; x <= N - p.w; x++) if (fits(p, x, y)) { const L = linesIf(p, x, y); if (L.rows.length || L.cols.length) return true; } return false; }
  // can all these pieces go down, in some order and some spots (clearing lines as they fill)? A search with a limit;
  // when it runs out of time it says yes, so it never calls a tray hopeless that is not
  function solvable(ps, b0 = board) {
    let nodes = 0;
    const fitB = (b, p, gx, gy) => p.cells.every(([x, y]) => b[(gy + y) * N + gx + x] < 0);
    function go(b, left) {
      if (!left.length) return true; if (++nodes > 5000) return true;
      for (let i = 0; i < left.length; i++) { const p = left[i], rest = left.filter((_, j) => j !== i);
        for (let gy = 0; gy <= N - p.h; gy++) for (let gx = 0; gx <= N - p.w; gx++) if (fitB(b, p, gx, gy)) {
          const nb = b.slice(); p.cells.forEach(([x, y]) => { nb[(gy + y) * N + gx + x] = 0; });
          const full = []; for (let k = 0; k < N; k++) { let rr = true, cc = true; for (let j = 0; j < N; j++) { if (nb[k * N + j] < 0) rr = false; if (nb[j * N + k] < 0) cc = false; } if (rr) for (let j = 0; j < N; j++) full.push(k * N + j); if (cc) for (let j = 0; j < N; j++) full.push(j * N + k); }
          full.forEach(k => { nb[k] = -1; }); if (go(nb, rest)) return true; if (nodes > 5000) return true;
        } }
      return false;
    }
    return go(b0, ps);
  }
  // every shape that fits now: in how many spots, and the most lines it can clear
  function shapeInfo() {
    return SHAPES.map(s => { let n = 0, ml = 0; for (let y = 0; y <= N - s.h; y++) for (let x = 0; x <= N - s.w; x++) if (fits(s, x, y)) { n++; const L = linesIf(s, x, y); ml = Math.max(ml, L.rows.length + L.cols.length); } return { s, n, ml }; }).filter(i => i.n > 0);
  }
  const pickFrom = (list, wt) => { let r = Math.random() * list.reduce((a, b) => a + wt(b), 0); for (const i of list) { r -= wt(i); if (r <= 0) return i.s; } return list[0].s; };
  /* each tray mixes three kinds of piece:
     a HELPER that can clear a line right now (a good chance, better when the board is crowded),
     a TRICKY one that fits only a few spots, or only once something else has made room (more often the longer you last),
     and the rest at random. Then it checks that all three can go down in some order; if not, it tries again. */
  function refill() {
    const used = board.filter(c => c >= 0).length, crowded = used > 34, info = shapeInfo();
    const helpers = info.filter(i => i.ml > 0), tricky = info.filter(i => i.n <= 4 && i.s.cells.length >= 4);
    const pHelp = crowded ? .85 : .6, pTrick = Math.min(.6, .15 + placed / 120);
    const make = s => ({ cells: s.cells, w: s.w, h: s.h, c: K.irand(0, 6), pop: 0 });
    let best = null, bs = -1;
    for (let t = 0; t < 30; t++) {
      const ss = [];
      if (helpers.length && Math.random() < pHelp) ss.push(pickFrom(helpers, i => i.s.wt * (1 + i.ml)));
      if (tricky.length && Math.random() < pTrick) ss.push(pickFrom(tricky, i => i.s.wt));
      while (ss.length < 3) ss.push(pickShape(crowded));
      for (let i = ss.length - 1; i > 0; i--) { const j = K.irand(0, i); [ss[i], ss[j]] = [ss[j], ss[i]]; }
      const tr = ss.map(make);
      if (solvable(tr)) { best = tr; break; }
      const sc = tr.filter(canPlace).length * 2 + (tr.some(clears) ? 3 : 0); if (sc > bs) { bs = sc; best = tr; }
    }
    tray = best;
  }
  // DANGER: 2 when what is left in the tray cannot all go down (without spins), 1 when a piece has 3 spots or fewer
  function checkDanger() {
    const left = tray.filter(t => t); if (!left.length || dead) { danger = 0; return; }
    const spots = left.map(p => { let n = 0; for (let y = 0; y <= N - p.h; y++) for (let x = 0; x <= N - p.w; x++) if (fits(p, x, y)) n++; return n; });
    left.forEach((p, i) => { p.spots = spots[i]; });
    const was = danger; danger = !solvable(left) ? 2 : Math.min(...spots) <= 3 ? 1 : 0;
    if (danger > was && !K.bot) K.sfx(danger === 2 ? 150 : 240, .18, 'sawtooth', .05, -40);
  }
  GAME.drawSkin = (gr, s, r) => { const c = r * .5; [[-1, -1, 0], [0, -1, 2], [-1, 0, 4], [0, 0, 6]].forEach(([x, y, i]) => block(gr, x * c * 1.05, y * c * 1.05, c, s.pal[i], s.glow)); };
  GAME.reset = () => {
    board = new Int8Array(N * N).fill(-1); drag = null; combo = 0; sinceClear = 0; shown = 0; fx = []; rings = []; lastMsg = null; dead = false; deadT = 0; kb = null; botA = null; botT = .8; cleared = 0; placed = 0; spins = 1; spinFx = 0;
    layout(); refill(); checkDanger();
  };
  GAME.test = () => ({ danger, tray: tray.map(t => t && { n: t.cells.length, spots: t.spots }), board: Array.from(board), solvable, refill: () => { refill(); checkDanger(); return tray.map(t => t.cells.length); } });
  GAME.pose = () => {
    const rows = ['..2233..', '.112233.', '0112.44.', '00.5544.', '0665556.', '06655566', '33.4466.', '3344.11.'];
    rows.forEach((r, y) => [...r].forEach((c, x) => { board[y * N + x] = c === '.' ? -1 : +c; }));
    K.score = 2480; shown = 2480; combo = 3;
  };
  // where a piece would land with its middle under (x, y)
  function snap(p, x, y) { const gx = Math.round((x - GX) / CS - p.w / 2), gy = Math.round((y - GY) / CS - p.h / 2); return { gx, gy, ok: fits(p, gx, gy) }; }
  function linesIf(p, gx, gy) {
    const b = board.slice(); p.cells.forEach(([x, y]) => { b[(gy + y) * N + gx + x] = 9; });
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) { let r = true, c = true; for (let j = 0; j < N; j++) { if (b[i * N + j] < 0) r = false; if (b[j * N + i] < 0) c = false; } if (r) rows.push(i); if (c) cols.push(i); }
    return { rows, cols, b };
  }
  function place(i, gx, gy) {
    const p = tray[i]; if (!p || !fits(p, gx, gy)) return false;
    p.cells.forEach(([x, y]) => { board[(gy + y) * N + gx + x] = p.c; fx.push({ k: 'land', x: gx + x, y: gy + y, t: 0 }); });
    tray[i] = null; placed++;
    K.add(p.cells.length);
    K.sfx(260, .08, 'triangle', .14, -60); K.noise(.05, .06, 2000);
    const { rows, cols } = linesIf({ cells: [] }, 0, 0), n = rows.length + cols.length;
    if (n) {
      combo = sinceClear <= 3 ? combo + 1 : 1; sinceClear = 0;
      const gain = n * 10 * n * Math.max(1, combo); K.add(gain); cleared += n;
      const kill = new Set(); rows.forEach(r => { for (let j = 0; j < N; j++) kill.add(r * N + j); }); cols.forEach(c => { for (let j = 0; j < N; j++) kill.add(j * N + c); });
      const cx = GX + CS * N / 2, cy = GY + CS * N / 2;
      kill.forEach(k => { const x = k % N, y = (k / N) | 0, col = pal()[board[k]]; fx.push({ k: 'pop', x, y, c: col, t: -(Math.abs(x - 3.5) + Math.abs(y - 3.5)) * .025 }); board[k] = -1; });
      rows.forEach(r => rings.push({ r: true, i: r, t: 0 })); cols.forEach(c => rings.push({ r: false, i: c, t: 0 }));
      for (let j = 0; j < n; j++) K.coin(1);
      if (n >= 2 && spins < SPIN_MAX) { spins++; spinFx = 1; }
      const msg = n >= 4 ? 'UNBELIEVABLE!' : n === 3 ? 'EXCELLENT!' : n === 2 ? 'GREAT!' : combo > 1 ? 'NICE!' : 'GOOD!';
      lastMsg = { s: msg, combo, t: 0, gain };
      K.shake(4 + n * 3); K.chime(440 + Math.min(combo, 8) * 60, n > 1 ? [0, 4, 7, 12, 16] : [0, 7, 12]);
      if (board.every(c => c < 0)) { K.add(300); lastMsg = { s: 'ALL CLEAR!', combo, t: 0, gain: gain + 300 }; K.flash('#fff', .5); K.chime(784, [0, 4, 7, 12, 16, 19]); K.burst(cx, cy, pal(), 50, 600, { life: 1 }); }
    } else { sinceClear++; if (sinceClear > 3) combo = 0; }
    if (tray.every(t => !t)) { refill(); tray.forEach(t => { t.pop = .001; }); K.sfx(660, .1, 'triangle', .08, 200); }
    checkDead();
    return true;
  }
  const traySlot = i => SLOT[i];
  // the little spin button on each piece in the tray
  const spinBtn = i => { const s = SLOT[i]; return { x: s.x + s.hw - 34, y: s.y - s.hh + 30, r: tall ? 34 : 24 }; };
  function pickAt(x, y) {
    for (let i = 0; i < 3; i++) { const s = traySlot(i); if (tray[i] && Math.abs(x - s.x) < s.hw && Math.abs(y - s.y) < s.hh) return i; }
    return -1;
  }
  GAME.down = (x, y, e) => {
    if (dead) return; layout();
    for (let i = 0; i < 3; i++) { const b = spinBtn(i); if (tray[i] && Math.hypot(x - b.x, y - b.y) < b.r + 10) return spin(i); }
    const i = pickAt(x, y); if (i < 0) return;
    // lift the piece above the finger by about the same distance on any screen (the world is scaled very differently on a phone held upright)
    const v = K.view, wpp = (v.x1 - v.x0) / Math.max(1, innerWidth);
    drag = { i, x, y, lift: e && e.pointerType === 'touch' ? Math.max(110, 90 * wpp) : 30 }; kb = null; K.sfx(520, .05, 'square', .06);
  };
  GAME.move = (x, y) => { if (drag) { drag.x = x; drag.y = y; } };
  GAME.up = () => {
    if (!drag) return; const p = tray[drag.i], s = snap(p, drag.x, drag.y - drag.lift);
    if (s.ok) place(drag.i, s.gx, s.gy); else K.sfx(180, .08, 'square', .05);
    drag = null;
  };
  GAME.key = (c, d) => {
    if (!d || dead) return;
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[c];
    if (n !== undefined && tray[n]) { kb = { i: n, gx: Math.floor((N - tray[n].w) / 2), gy: Math.floor((N - tray[n].h) / 2) }; return; }
    if (!kb) { const i = tray.findIndex(t => t); if (i >= 0 && /Arrow|Space|Enter/.test(c)) kb = { i, gx: 2, gy: 2 }; else return; if (/Space|Enter/.test(c)) return; }
    const p = tray[kb.i]; if (!p) { kb = null; return; }
    if (c === 'ArrowLeft') kb.gx = Math.max(0, kb.gx - 1); if (c === 'ArrowRight') kb.gx = Math.min(N - p.w, kb.gx + 1);
    if (c === 'ArrowUp') kb.gy = Math.max(0, kb.gy - 1); if (c === 'ArrowDown') kb.gy = Math.min(N - p.h, kb.gy + 1);
    if (c === 'KeyR') return spin(kb.i);
    if (c === 'Tab' || c === 'KeyQ') { for (let k = 1; k <= 3; k++) { const j = (kb.i + k) % 3; if (tray[j]) { kb.i = j; kb.gx = Math.min(kb.gx, N - tray[j].w); kb.gy = Math.min(kb.gy, N - tray[j].h); break; } } }
    if (c === 'Space' || c === 'Enter') { if (place(kb.i, kb.gx, kb.gy)) kb = null; else K.sfx(180, .08, 'square', .05); }
  };
  // bot: try every piece and spot; prefer clears, then tight fits that leave the board open
  function botPlan() {
    let best = null;
    tray.forEach((p, i) => {
      if (!p) return;
      for (let gy = 0; gy <= N - p.h; gy++) for (let gx = 0; gx <= N - p.w; gx++) {
        if (!fits(p, gx, gy)) continue;
        const { rows, cols, b } = linesIf(p, gx, gy);
        rows.forEach(r => { for (let j = 0; j < N; j++) b[r * N + j] = -1; }); cols.forEach(c => { for (let j = 0; j < N; j++) b[j * N + c] = -1; });
        let sc = (rows.length + cols.length) * 120 + p.cells.length * 2, holes = 0, touch = 0;
        for (let k = 0; k < N * N; k++) if (b[k] < 0) { const x = k % N, y = (k / N) | 0, nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, c]) => { const X = x + a, Y = y + c; return X < 0 || Y < 0 || X >= N || Y >= N || b[Y * N + X] >= 0; }).length; if (nb >= 3) holes++; }
        p.cells.forEach(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, c]) => { const X = gx + x + a, Y = gy + y + c; if (X < 0 || Y < 0 || X >= N || Y >= N || board[Y * N + X] >= 0) touch++; }));
        sc += touch * 3 - holes * 14 + Math.random() * 4;
        if (!best || sc > best.sc) best = { i, gx, gy, sc };
      }
    });
    return best;
  }
  GAME.bot = dt => {
    if (dead) return;
    if (botA) {
      botA.t += dt / .55; const p = tray[botA.i], k = Math.min(1, botA.t), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const s = traySlot(botA.i), tx = GX + (botA.gx + p.w / 2) * CS, ty = GY + (botA.gy + p.h / 2) * CS + 30;
      drag = { i: botA.i, x: K.lerp(s.x, tx, e), y: K.lerp(s.y, ty, e) - Math.sin(k * Math.PI) * 40, lift: 30 };
      if (k >= 1) { drag = null; place(botA.i, botA.gx, botA.gy); botA = null; botT = .35 + Math.random() * .3; }
      return;
    }
    botT -= dt; if (botT > 0) return;
    const b = botPlan(); if (b) botA = { ...b, t: 0 }; else { const i = tray.findIndex(t => t && canPlaceAny(t)); if (i >= 0) { spin(i); botT = .4; } }
  };
  GAME.update = dt => {
    dangerA += ((danger && !dead ? 1 : 0) - dangerA) * Math.min(1, dt * 6);
    layout(); if (spinFx > 0) spinFx = Math.max(0, spinFx - dt * 1.5);
    shown += (K.score - shown) * Math.min(1, dt * 10); if (Math.abs(K.score - shown) < .5) shown = K.score;
    for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; if (f.k === 'pop' && f.t > 0 && !f.b) { f.b = 1; K.burst(GX + (f.x + .5) * CS, GY + (f.y + .5) * CS, [f.c, '#fff'], 6, 260, { life: .5, size: 9, square: true }); } if (f.t > .45) fx.splice(i, 1); }
    for (let i = rings.length - 1; i >= 0; i--) { rings[i].t += dt; if (rings[i].t > .5) rings.splice(i, 1); }
    if (lastMsg) { lastMsg.t += dt; if (lastMsg.t > 1.3) lastMsg = null; }
    tray.forEach(t => { if (t && t.pop > 0) t.pop = Math.min(1, t.pop + dt * 4); });
    if (dead) { deadT += dt; if (deadT > 1.4 && K.state === 'play' || K.bot && deadT > 1.4) { K.over({ title: 'No more room!', text: `${cleared} lines blasted`, delay: 100 }); deadT = -99; } }
  };

  /* ---------- drawing ---------- */
  function block(g, x, y, s, c, glow, a = 1) {
    const px0 = s * g.getTransform().a, px = px0 > 24 ? Math.ceil(px0 / 8) * 8 : Math.max(4, Math.round(px0)), sp = sprite(c, !!glow, px), k = s / px;   // sizes in steps of 8 pixels, so shrinking pops reuse a few pictures
    g.globalAlpha = a; g.drawImage(sp, x - sp.pad * k, y - sp.pad * k, sp.width * k, sp.height * k); g.globalAlpha = 1;
  }
  const shade = (h, k) => { const n = parseInt(h.slice(1), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  // a glossy candy block: a top-to-bottom gradient, bevelled edges, a shine across the top and a little sparkle
  function blockRaw(g, x, y, s, c, glow, a = 1) {
    g.globalAlpha = a; const r = s * .2, x0 = x + 1, y0 = y + 1, w = s - 2;
    if (glow) { g.shadowColor = c; g.shadowBlur = s * .35; }
    g.fillStyle = shade(c, -.38); g.beginPath(); g.roundRect(x0, y0, w, w, r); g.fill(); g.shadowBlur = 0;
    const gr = g.createLinearGradient(0, y0, 0, y0 + w); gr.addColorStop(0, shade(c, .28)); gr.addColorStop(.5, c); gr.addColorStop(1, shade(c, -.12));
    g.fillStyle = gr; g.beginPath(); g.roundRect(x0 + s * .05, y0 + s * .04, w - s * .1, w - s * .12, r * .8); g.fill();
    const sh = g.createLinearGradient(0, y0 + s * .06, 0, y0 + s * .42); sh.addColorStop(0, 'rgba(255,255,255,.6)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.beginPath(); g.roundRect(x0 + s * .12, y0 + s * .08, w - s * .24, s * .32, r * .6); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = Math.max(1, s * .03); g.beginPath(); g.roundRect(x0 + s * .05, y0 + s * .04, w - s * .1, w - s * .12, r * .8); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x0 + s * .24, y0 + s * .22, s * .055, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = Math.max(1, s * .025); g.beginPath(); g.roundRect(x0, y0, w, w, r); g.stroke();
    g.globalAlpha = 1;
  }
  // the empty board, drawn once per size into its own canvas
  let boardPic = null;
  function boardImage(g) {
    const sc = g.getTransform().a, BW = CS * N, pad = 22, key = Math.round(BW * sc) + ':' + Math.round(sc * 100);
    if (boardPic && boardPic.key === key) return boardPic;
    const cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil((BW + pad * 2) * sc); const b = cv.getContext('2d'); b.scale(sc, sc); b.translate(pad, pad);
    b.shadowColor = 'rgba(0,0,0,.5)'; b.shadowBlur = 18; b.shadowOffsetY = 6;
    const fr = b.createLinearGradient(0, -14, 0, BW + 14); fr.addColorStop(0, '#3a4bb0'); fr.addColorStop(1, '#1a2160'); b.fillStyle = fr; b.beginPath(); b.roundRect(-14, -14, BW + 28, BW + 28, 24); b.fill();
    b.shadowColor = 'transparent'; b.strokeStyle = 'rgba(255,255,255,.18)'; b.lineWidth = 2; b.beginPath(); b.roundRect(-13, -13, BW + 26, BW + 26, 23); b.stroke();
    const inn = b.createLinearGradient(0, 0, 0, BW); inn.addColorStop(0, '#0b1130'); inn.addColorStop(1, '#121a44'); b.fillStyle = inn; b.beginPath(); b.roundRect(-7, -7, BW + 14, BW + 14, 18); b.fill();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x * CS + 3, Y = y * CS + 3, w = CS - 6, rr = CS * .16;
      b.fillStyle = (x + y) % 2 ? '#18225a' : '#1c2763'; b.beginPath(); b.roundRect(X, Y, w, w, rr); b.fill();
      b.fillStyle = 'rgba(0,0,0,.28)'; b.beginPath(); b.roundRect(X, Y, w, w * .18, [rr, rr, 0, 0]); b.fill();
      b.strokeStyle = 'rgba(255,255,255,.05)'; b.lineWidth = 1.5; b.beginPath(); b.roundRect(X + .5, Y + .5, w - 1, w - 1, rr); b.stroke();
    }
    cv.key = key; cv.pad = pad; boardPic = cv; return cv;
  }
  // the backdrop: soft colour clouds drawn small and stretched (cheap, and the stretch blurs them nicely)
  const bgc = document.createElement('canvas'); bgc.width = 192; bgc.height = 108;
  function backdrop(g, v, t) {
    const b = bgc.getContext('2d'), P = pal(), W2 = 192, H2 = 108;
    const gr = b.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#2a1d6e'); gr.addColorStop(.55, '#182a7a'); gr.addColorStop(1, '#0c1238'); b.fillStyle = gr; b.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 4; i++) { const x = W2 * (.5 + .45 * Math.sin(t * .07 + i * 1.9)), y = H2 * (.5 + .4 * Math.cos(t * .05 + i * 2.6)), rg = b.createRadialGradient(x, y, 0, x, y, 70);
      rg.addColorStop(0, P[(i * 2) % P.length] + '55'); rg.addColorStop(1, P[(i * 2) % P.length] + '00'); b.fillStyle = rg; b.fillRect(0, 0, W2, H2); }
    const vg = b.createRadialGradient(W2 / 2, H2 / 2, 30, W2 / 2, H2 / 2, 120); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); b.fillStyle = vg; b.fillRect(0, 0, W2, H2);
    g.imageSmoothingEnabled = true; g.drawImage(bgc, v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  }
  function drawPiece(g, p, x, y, s, a = 1, colorOverride) { p.cells.forEach(([cx, cy]) => block(g, x + cx * s, y + cy * s, s, colorOverride || pal()[p.c], K.skin.glow, a)); }
  GAME.draw = g => {
    layout(); const t = K.t, v = K.view, BW = CS * N;
    backdrop(g, v, t);
    for (let i = 0; i < 16; i++) { const x = (i * 173 + t * (10 + i % 5 * 6)) % 1500 - 100, y = (i * 97) % 760 - 20, s = 20 + (i * 13) % 40; g.save(); g.translate(x, y); g.rotate(t * .2 + i); g.globalAlpha = .1; g.fillStyle = pal()[i % 7]; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * .22); g.fill(); g.restore(); }
    g.globalAlpha = 1;
    // score
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const hy = GY - (tall ? 100 : 58), big = tall ? 1.8 : 1;
    g.font = `${48 * big}px ${FONT}`; g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.35)'; g.strokeText(Math.round(shown), GX + BW / 2, hy); g.save(); g.shadowColor = 'rgba(140,180,255,.9)'; g.shadowBlur = 18; const sg = g.createLinearGradient(0, hy - 24 * big, 0, hy + 24 * big); sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#c9d8ff'); g.fillStyle = sg; g.fillText(Math.round(shown), GX + BW / 2, hy); g.restore();
    g.font = `${24 * big}px ${FONT}`; g.textAlign = 'left'; g.fillStyle = '#ffd23f'; g.fillText('👑 ' + Math.max(K.save.best, K.score), GX, hy);
    // combo, with pips for the drops you have left to keep it alive
    if (combo > 1) { g.textAlign = 'right'; g.fillStyle = '#ff7ad9'; g.fillText('Combo ×' + combo, GX + BW, hy - 10 * big); const left = Math.max(0, 3 - sinceClear); for (let k = 0; k < 3; k++) { g.fillStyle = k < left ? '#ff7ad9' : 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(GX + BW - 8 * big - k * 18 * big, hy + 18 * big, 6 * big, 0, 7); g.fill(); } }
    // spin charges
    g.textAlign = 'left'; g.font = `${22 * big}px ${FONT}`; g.fillStyle = spins ? '#7dfcff' : 'rgba(255,255,255,.3)'; g.save(); if (spinFx > 0) { g.translate(GX, hy + 28 * big); g.scale(1 + spinFx * .4, 1 + spinFx * .4); g.translate(-GX, -(hy + 28 * big)); } g.fillText(`⟳ ${spins}/${SPIN_MAX} spins`, GX, hy + 28 * big); g.restore();
    // board
    if (dangerA > .02) { const dc = danger === 2 ? '255,70,90' : '255,170,40', pu = .55 + .45 * Math.sin(t * (danger === 2 ? 9 : 5));
      g.save(); g.shadowColor = `rgba(${dc},1)`; g.shadowBlur = 30 * pu; g.strokeStyle = `rgba(${dc},${dangerA * (.5 + .5 * pu)})`; g.lineWidth = 6; g.beginPath(); g.roundRect(GX - 14, GY - 14, BW + 28, BW + 28, 22); g.stroke(); g.restore(); }
    { const bp = boardImage(g); g.drawImage(bp, GX - bp.pad, GY - bp.pad, BW + bp.pad * 2, BW + bp.pad * 2); }
    // ghost + preview of lines it would clear
    let ghost = null;
    if (drag && tray[drag.i]) { const s = snap(tray[drag.i], drag.x, drag.y - drag.lift); if (s.ok) ghost = { p: tray[drag.i], ...s }; }
    else if (kb && tray[kb.i]) ghost = { p: tray[kb.i], gx: kb.gx, gy: kb.gy, ok: fits(tray[kb.i], kb.gx, kb.gy) };
    let hl = null;
    if (ghost && ghost.ok) { const L = linesIf(ghost.p, ghost.gx, ghost.gy); if (L.rows.length || L.cols.length) hl = L; }
    const landAt = {}; for (const f of fx) if (f.k === 'land') landAt[f.y * N + f.x] = f;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const c = board[y * N + x]; if (c < 0) continue;
      const lit = hl && (hl.rows.includes(y) || hl.cols.includes(x)), land = landAt[y * N + x];
      const sq = land ? 1 + Math.sin(Math.min(1, land.t / .2) * Math.PI) * .12 : 1, s = CS * sq, o = (CS - s) / 2;
      block(g, GX + x * CS + o, GY + y * CS + o, s, lit ? pal()[ghost.p.c] : pal()[c], K.skin.glow || lit);
      if (lit) { g.fillStyle = `rgba(255,255,255,${.15 + Math.sin(t * 12) * .1})`; g.fillRect(GX + x * CS + 4, GY + y * CS + 4, CS - 8, CS - 8); }
    }
    { const k = (t % 7) / 1.2; if (k < 1) { g.save(); g.beginPath(); g.roundRect(GX, GY, BW, BW, 14); g.clip(); const sx = GX - BW * .5 + k * BW * 2, sw = g.createLinearGradient(sx - 80, 0, sx + 80, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(.5, 'rgba(255,255,255,.12)'); sw.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sw; g.translate(sx, GY + BW / 2); g.rotate(.5); g.fillRect(-80, -BW, 160, BW * 2); g.restore(); } }
    if (ghost) {
      if (ghost.ok) drawPiece(g, ghost.p, GX + ghost.gx * CS, GY + ghost.gy * CS, CS, .38);
      else if (kb) drawPiece(g, ghost.p, GX + ghost.gx * CS, GY + ghost.gy * CS, CS, .3, '#ff4d5a');
      if (hl) for (const r of hl.rows) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(GX, GY + r * CS, BW, CS); }
    }
    for (const f of fx) if (f.k === 'pop' && f.t > -.3) { const k = Math.max(0, f.t) / .45, s = CS * (1 - k) * (1 + (f.t < 0 ? 0 : .3 * (1 - k))); if (s > 1) block(g, GX + (f.x + .5) * CS - s / 2, GY + (f.y + .5) * CS - s / 2, s, f.t < 0 ? f.c : '#fff', true, 1 - k * .5); }
    for (const r of rings) { const k = r.t / .5; g.fillStyle = `rgba(255,255,255,${(1 - k) * .55})`; if (r.r) g.fillRect(GX - 20 * k, GY + r.i * CS + CS * k * .3, BW + 40 * k, CS * (1 - k * .6)); else g.fillRect(GX + r.i * CS + CS * k * .3, GY - 20 * k, CS * (1 - k * .6), BW + 40 * k); }
    // tray
    { const tx = tall ? v.x0 + 14 : SLOT[0].x - 170, ty = tall ? SLOT[0].y - SLOT[0].hh - 10 : 60, tw = tall ? v.x1 - v.x0 - 28 : 340, th = tall ? SLOT[0].hh * 2 + 20 : 610, tg = g.createLinearGradient(0, ty, 0, ty + th);
      tg.addColorStop(0, 'rgba(70,90,200,.32)'); tg.addColorStop(1, 'rgba(10,14,50,.45)'); g.fillStyle = tg; g.beginPath(); g.roundRect(tx, ty, tw, th, 26); g.fill(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.stroke();
      for (let i = 0; i < 3; i++) { const s = SLOT[i]; g.fillStyle = 'rgba(255,255,255,.04)'; g.beginPath(); g.roundRect(s.x - s.hw + 10, s.y - s.hh + 10, s.hw * 2 - 20, s.hh * 2 - 20, 18); g.fill(); } }
    if (dangerA > .02) { const dc = danger === 2 ? '255,70,90' : '255,170,40', pu = .55 + .45 * Math.sin(t * (danger === 2 ? 9 : 5)), tw = tall ? v.x1 - v.x0 - 28 : 340;
      g.save(); g.shadowColor = `rgba(${dc},1)`; g.shadowBlur = 24 * pu; g.strokeStyle = `rgba(${dc},${dangerA * (.45 + .55 * pu)})`; g.lineWidth = 5; g.beginPath();
      if (tall) g.roundRect(v.x0 + 14, SLOT[0].y - SLOT[0].hh - 10, tw, SLOT[0].hh * 2 + 20, 26); else g.roundRect(SLOT[0].x - 170, 60, 340, 610, 26); g.stroke(); g.restore();
      g.globalAlpha = dangerA; g.font = `${tall ? 40 : 26}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.5)'; const lbl = danger === 2 ? '⚠ DANGER! Think first' : 'Tight fit!', ly = tall ? SLOT[0].y + SLOT[0].hh + 44 : 40, lx = tall ? 640 : SLOT[0].x;
      g.strokeText(lbl, lx, ly); g.fillStyle = `rgb(${dc})`; g.fillText(lbl, lx, ly); g.globalAlpha = 1; }
    tray.forEach((p, i) => {
      if (!p || (drag && drag.i === i)) return;
      if (dangerA > .02 && p.spots <= 3) { const s = traySlot(i), dc = danger === 2 ? '255,70,90' : '255,170,40'; g.fillStyle = `rgba(${dc},${.1 + .08 * Math.sin(t * 7)})`; g.beginPath(); g.roundRect(s.x - s.hw + 6, s.y - s.hh + 6, s.hw * 2 - 12, s.hh * 2 - 12, 18); g.fill(); }
      const s = traySlot(i), ok = canPlace(p), pop = p.pop > 0 ? Math.sin(p.pop * Math.PI) * .15 + Math.min(1, p.pop * 2) * 1 : 1, ts = CS * TS * (p.pop > 0 && p.pop < 1 ? pop : 1);
      const kbSel = kb && kb.i === i;
      if (kbSel) { g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.roundRect(s.x - s.hw, s.y - s.hh, s.hw * 2, s.hh * 2, 18); g.stroke(); }
      drawPiece(g, p, s.x - p.w * ts / 2, s.y - p.h * ts / 2, ts, ok ? 1 : canPlaceAny(p) ? .6 : .3);
      if (!K.bot && !tall) { g.font = `18px ${FONT}`; g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillText(i + 1, s.x - 150, s.y - 70); }
      // spin button: lit when you have a spin to use
      const sb = spinBtn(i), on = spins > 0 && JSON.stringify(turned(p.cells)) !== JSON.stringify(p.cells);
      g.fillStyle = on ? 'rgba(125,252,255,.22)' : 'rgba(255,255,255,.06)'; g.beginPath(); g.arc(sb.x, sb.y, sb.r, 0, 7); g.fill(); g.strokeStyle = on ? '#7dfcff' : 'rgba(255,255,255,.15)'; g.lineWidth = 3; g.stroke();
      g.font = `${sb.r * 1.3}px ${FONT}`; g.textAlign = 'center'; g.fillStyle = on ? '#7dfcff' : 'rgba(255,255,255,.25)'; g.fillText('⟳', sb.x, sb.y + 2);
    });
    if (drag && tray[drag.i]) { const p = tray[drag.i]; drawPiece(g, p, drag.x - p.w * CS / 2, drag.y - drag.lift - p.h * CS / 2, CS, .95); }   // the same size as the board's squares
    // praise
    if (lastMsg) {
      const k = lastMsg.t, sc = k < .15 ? k / .15 * 1.2 : k < .3 ? 1.2 - (k - .15) / .15 * .2 : 1, a = k > 1 ? 1 - (k - 1) / .3 : 1;
      g.save(); g.globalAlpha = Math.max(0, a); g.translate(GX + BW / 2, GY + BW / 2 - k * 30); g.scale(sc * (tall ? 1.6 : 1) * (lastMsg.small ? .6 : 1), sc * (tall ? 1.6 : 1) * (lastMsg.small ? .6 : 1)); g.rotate(-.05);
      g.font = `72px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 12; g.strokeStyle = '#3a0d5a'; g.strokeText(lastMsg.s, 0, 0);
      const gr = g.createLinearGradient(0, -36, 0, 36); gr.addColorStop(0, '#fff6a8'); gr.addColorStop(1, '#ff9f1c'); g.fillStyle = gr; g.fillText(lastMsg.s, 0, 0);
      if (!lastMsg.small) { g.font = `38px ${FONT}`; g.lineWidth = 8; g.strokeText('+' + lastMsg.gain + (lastMsg.combo > 1 ? `  combo ×${lastMsg.combo}` : ''), 0, 62); g.fillStyle = '#fff'; g.fillText('+' + lastMsg.gain + (lastMsg.combo > 1 ? `  combo ×${lastMsg.combo}` : ''), 0, 62); }
      g.restore();
    }
    if (dead && deadT > 0) { g.fillStyle = `rgba(10,10,30,${Math.min(.6, deadT)})`; g.fillRect(GX - 8, GY - 8, BW + 16, BW + 16); g.font = `${tall ? 96 : 58}px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('No more room!', GX + BW / 2, GY + BW / 2); }
  };
})();
