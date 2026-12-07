// COOKING COMPETITION: two food-court kitchens. Grab, chop, cook, plate and serve the orders on the ticket rail.
// Held things are short codes in p.hold: b bun, M/m meat (raw/chopped), p patty, x burnt, L/l lettuce, T/t tomato, 'P...' a plate.
{
  const CK_DISH = [{ n: 'Burger', r: 'bp', pts: 10, life: 42 }, { n: 'Salad', r: 'lt', pts: 10, life: 38 }, { n: 'Deluxe', r: 'blp', pts: 16, life: 50 }, { n: 'Mega', r: 'blpt', pts: 22, life: 60 }];
  const CK_COOK = 4, CK_BURN = 7, CK_CHOPS = 4, CK_KW = 14;
  const ckBase = h => h === 'b' ? 'b' : 'Mmpx'.includes(h) ? 'p' : 'Ll'.includes(h) ? 'l' : 'Tt'.includes(h) ? 't' : '';
  const ckSort = s => s.split('').sort().join('');
  const ckRail = (G, p) => G.match && G.match.teams && p.team >= 0 ? p.team : 0;
  const ckKit = p => p.x < CK_KW - .5 ? 0 : 1;
  const ckSt = G => G.ents.filter(e => e.k === 'ckst');
  // the station a player is working at: nearest one in reach, favouring the one in front of them
  function ckNear(G, p) {
    let best = null, bd = 1.45;
    for (const e of G.ents) {
      if (e.k !== 'ckst') continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
      if (d > 1.45) continue;
      const s = d - ((dx * Math.cos(p.face) + dy * Math.sin(p.face)) / (d || 1)) * .35;
      if (s < bd) { bd = s; best = e; }
    }
    return best;
  }
  // ---- drawing food (plain 2D, centred on x,y; s = scale) ----
  function ckItem(c, h, x, y, s = 1) {
    if (!h) return;
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(30,23,64,.55)';
    const E = (ex, ey, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + ex * s, y + ey * s, rx * s, ry * s, 0, 0, TAU); c.fill(); c.stroke(); };
    if (h[0] === 'P') {
      E(0, 4, 14, 6, '#ffffff'); c.fillStyle = '#e4e0f4'; c.beginPath(); c.ellipse(x, y + 4 * s, 9 * s, 3.6 * s, 0, 0, TAU); c.fill();
      const inn = h.slice(1);
      if (inn.includes('b')) {
        let yy = 2;
        E(0, yy, 10, 3.5, '#e8a85a'); yy -= 3;
        if (inn.includes('p')) { E(0, yy, 10.5, 3.4, '#7a4423'); yy -= 3; }
        if (inn.includes('l')) { E(0, yy, 11.5, 2.6, '#5ccf4f'); yy -= 2.5; }
        if (inn.includes('t')) { E(0, yy, 9.5, 2.4, '#f0533a'); yy -= 2.5; }
        c.fillStyle = '#f0b565'; c.beginPath(); c.ellipse(x, y + (yy + 1) * s, 10 * s, 7 * s, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = '#fff6d8'; for (let k = 0; k < 3; k++) c.fillRect(x + (-5 + k * 4) * s, y + (yy - 3 + (k % 2)) * s, 1.6 * s, 1 * s);
      } else {
        let k = 0;
        for (const ch of inn) { ckItem(c, ch, x + (k - (inn.length - 1) / 2) * 8 * s, y + 1 * s, s * .6); k++; }
      }
      return;
    }
    switch (h) {
      case 'b': c.fillStyle = '#f0b565'; c.beginPath(); c.ellipse(x, y + 3 * s, 10 * s, 8 * s, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); E(0, 3, 10, 2.5, '#e8a85a'); c.fillStyle = '#fff6d8'; for (let k = 0; k < 3; k++) c.fillRect(x + (-5 + k * 4) * s, y + (-2 + (k % 2)) * s, 1.6 * s, 1 * s); break;
      case 'M': E(0, 0, 10, 6, '#ff8fa3'); c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x - 5 * s, y - 1 * s); c.quadraticCurveTo(x, y + 3 * s, x + 6 * s, y - 2 * s); c.stroke(); break;
      case 'm': E(-5, 1, 4, 3, '#ff8fa3'); E(4, 2, 4, 3, '#ff8fa3'); E(0, -3, 4, 3, '#ff9fb2'); break;
      case 'p': E(0, 0, 10, 5, '#7a4423'); c.strokeStyle = '#4a2410'; c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(x + (k * 4 - 2) * s, y - 2 * s); c.lineTo(x + (k * 4 + 2) * s, y + 2 * s); } c.stroke(); break;
      case 'x': E(0, 0, 10, 5, '#2b2430'); c.fillStyle = 'rgba(120,120,130,.6)'; c.beginPath(); c.arc(x + 2 * s, y - 8 * s - Math.sin(G.t * 4) * 2, 4 * s, 0, TAU); c.fill(); break;
      case 'L': E(0, 0, 9, 8, '#5ccf4f'); E(-2, -2, 4, 4, '#8fe67a'); break;
      case 'l': E(-5, 1, 4.5, 2.6, '#5ccf4f'); E(4, 2, 4.5, 2.6, '#7fdc5f'); E(0, -2, 4.5, 2.6, '#4fbf43'); break;
      case 'T': E(0, 0, 8, 7.5, '#f0533a'); c.fillStyle = '#3fae4a'; c.beginPath(); c.ellipse(x, y - 7 * s, 4 * s, 1.6 * s, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - 3 * s, y - 2 * s, 1.8 * s, 0, TAU); c.fill(); break;
      case 't': E(-4, 1, 5, 3.4, '#f0533a'); E(4, 0, 5, 3.4, '#f0533a'); c.fillStyle = '#ffb3a0'; c.beginPath(); c.ellipse(x - 4 * s, y + 1 * s, 2.6 * s, 1.6 * s, 0, 0, TAU); c.ellipse(x + 4 * s, y, 2.6 * s, 1.6 * s, 0, 0, TAU); c.fill(); break;
    }
  }
  const CK_LBL = { b: 'BUN', M: 'MEAT', L: 'LETTUCE', T: 'TOMATO' };
  ENTDRAW.ckst = (c, e) => {
    const x = isoX(e.x, e.y), y = isoY(e.x, e.y, 1.02), t = mgTime();
    if (e.t === 'c') { ckItem(c, e.it, x, y - 6, 1.05); return; }
    if (e.t === 'r') { c.fillStyle = '#5a5f7a'; c.beginPath(); c.ellipse(x, y - 2, 12, 6, 0, 0, TAU); c.fill(); c.fillStyle = '#2b2640'; c.beginPath(); c.ellipse(x, y - 2, 8, 3.6, 0, 0, TAU); c.fill(); return; }
    if (e.t === 's') { const b = Math.sin(G.t * 3) * 2; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, y - 6 + b, 7, Math.PI, 0); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 1.5; c.stroke(); c.fillRect(x - 9, y - 6 + b, 18, 2.5); floatText(c, 'SERVE', e.x, e.y, 1.9 + b * .01, 13, '#fff', '#b35a00'); return; }
    if (e.t === 'b') { c.fillStyle = '#e9c48f'; c.beginPath(); pQuad(c, e.x - .38, e.y - .3, 1.02, .76, .6); c.fill(); c.strokeStyle = '#a7783f'; c.lineWidth = 1; c.stroke(); }
    if (e.t === 'p') { ckItem(c, 'P' + (e.it || ''), x, y - 3, 1); }
    else if (e.it) ckItem(c, e.it, x, y - 5, .95);
    if (e.t === 'b' && e.it && e.it === e.it.toUpperCase()) {
      for (let k = 0; k < CK_CHOPS; k++) { c.fillStyle = k < (e.n || 0) ? '#ffd23f' : 'rgba(30,23,64,.45)'; c.beginPath(); c.arc(x - 12 + k * 8, y - 20, 3, 0, TAU); c.fill(); }
    }
    if (e.t === 'o') {
      if (e.it === 'm' || e.it === 'p') {
        const el = t - e.c0, cook = e.it === 'm';
        const f = cook ? clamp(el / CK_COOK, 0, 1) : clamp((el - CK_COOK) / CK_BURN, 0, 1);
        c.lineWidth = 4; c.strokeStyle = 'rgba(30,23,64,.5)'; c.beginPath(); c.arc(x, y - 24, 9, 0, TAU); c.stroke();
        c.strokeStyle = cook ? '#3fe0b0' : (f > .6 && (G.t * 8 | 0) % 2 ? '#ffffff' : '#ff7a1f');
        c.beginPath(); c.arc(x, y - 24, 9, -Math.PI / 2, -Math.PI / 2 + TAU * (cook ? f : 1 - f)); c.stroke();
        if (Math.random() < .12) smoke(e.x, e.y, 1.3, 1, cook ? '#ffffff' : '#c9c2e0');
      }
      if (e.it === 'x' && Math.random() < .2) smoke(e.x, e.y, 1.3, 1, '#6a6478');
    }
  };
  function ckBuild(L) {
    const W = CK_KW * 2, H = 16;
    arena(L, 0, 0, W, H, 'check', '#ffe7c4', { stripe: '#ff9a2e', wallH: 2 });
    // the divider between the kitchens
    L.box({ x: CK_KW - .5, y: 0, w: 1, d: H, h: 1.1, col: '#ffcf9a', kind: 'wall', stripe: '#ff9a2e' });
    L.stations = [];
    for (let k = 0; k < 2; k++) {
      const kx = k * CK_KW + (k ? .5 : 0), st = (t, x, y, it) => L.stations.push({ t, x: kx + x + .5, y: y + .5, it: it || '', kt: k });
      // back counter: crates, stoves, trash
      ['b', 'M', 'L', 'T'].forEach((it, i) => { L.box({ x: kx + 1 + i, y: 0, w: 1, d: 1, h: 1, col: ['#e0a466', '#d98a7a', '#8fcf6a', '#e7765a'][i], kind: 'crate' }); st('c', 1 + i, 0, it); });
      L.box({ x: kx + 5, y: 0, w: 2, d: 1, h: 1, col: '#c9c2e0', kind: 'counter' });
      for (const sx of [7, 8]) { L.box({ x: kx + sx, y: 0, w: 1, d: 1, h: 1, col: '#c3c8d8', kind: 'stove', on: 1 }); st('o', sx, 0); }
      L.box({ x: kx + 9, y: 0, w: 2, d: 1, h: 1, col: '#c9c2e0', kind: 'counter' });
      L.box({ x: kx + 11, y: 0, w: 1, d: 1, h: .8, col: '#6c7a99' }); st('r', 11, 0);
      // the island: chopping boards and plates
      L.box({ x: kx + 3, y: 7, w: 1, d: 1, h: 1, col: '#ffb877', kind: 'counter' });
      for (const sx of [4, 5]) { L.box({ x: kx + sx, y: 7, w: 1, d: 1, h: 1, col: '#ffb877', kind: 'counter' }); st('b', sx, 7); }
      L.box({ x: kx + 6, y: 7, w: 1, d: 1, h: 1, col: '#ffb877', kind: 'counter' });
      for (const sx of [7, 8]) { L.box({ x: kx + sx, y: 7, w: 1, d: 1, h: 1, col: '#9fd8f0', kind: 'counter' }); st('p', sx, 7); }
      L.box({ x: kx + 9, y: 7, w: 1, d: 1, h: 1, col: '#ffb877', kind: 'counter' });
      // the serving hatch at the front
      L.box({ x: kx + 5, y: 13, w: 3, d: 1, h: 1, col: '#ff9a2e', kind: 'counter' }); st('s', 6, 13);
      L.box({ x: kx + 1, y: 13, w: 1, d: 1, h: 1, col: '#c9c2e0', kind: 'plant' });
      L.box({ x: kx + 11, y: 13, w: 1, d: 1, h: 1, col: '#c9c2e0', kind: 'plant' });
    }
    for (let i = 0; i < 8; i++) { const k = i % 2, j = i >> 1; L.spawns.push([k * CK_KW + (k ? .5 : 0) + 3.5 + (j % 2) * 5, 4 + (j >> 1) * 6]); }
  }
  function ckNewOrder(G, r) {
    const late = mgTime() > 35, pool = late ? [0, 1, 2, 2, 3] : [0, 1, 0, 1, 2];
    const d = pool[(R() * pool.length) | 0];
    G.s.ck[r].push([d, r2(mgTime()), CK_DISH[d].life]);
  }
  // bot helpers: where to stand for a station and how to get round the island
  function ckGoto(G, p, e) {
    const isl = e.y > 6 && e.y < 9, ay = e.y < 2 ? 1.55 : e.y > 12 ? 12.3 : (p.y < 7.5 ? 6.3 : 8.7);
    const kx = e.kt * CK_KW + (e.kt ? .5 : 0);
    let tx = e.x, ty = isl ? ay : ay;
    if (!isl && (p.y - 7.5) * (ty - 7.5) < 0 && p.x > kx + 2.4 && p.x < kx + 10.6) { tx = p.x < kx + 6.5 ? kx + 2 : kx + 11; ty = 7.5; }
    return [tx, ty];
  }
  function ckPlan(G, p) {
    const k = ckKit(p), rail = G.s.ck[ckRail(G, p)] || [], S_ = ckSt(G).filter(e => e.kt === k), h = p.hold || '';
    const by = t => S_.filter(e => e.t === t), near = l => { let b = null, bd = 1e9; for (const e of l) { const d = dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; b = e; } } return b; };
    const recipes = rail.map(o => CK_DISH[o[0]].r);
    const fits = c => recipes.some(r => c.split('').every(ch => r.includes(ch)));
    if (h[0] === 'P') { const c = h.slice(1); if (recipes.includes(c)) return by('s')[0]; const ep = by('p').find(e => !e.it); if (c && fits(c) && ep) return ep; return by('r')[0]; }
    if (h === 'x') return by('r')[0];
    if ('MLT'.includes(h) && h) return near(by('b').filter(e => !e.it)) || by('b')[0];
    if (h === 'm') return near(by('o').filter(e => !e.it)) || by('o')[0];
    if (h) {
      const pl = by('p').filter(e => !(e.it || '').includes(h) && fits(ckSort((e.it || '') + h)));
      pl.sort((a, b) => (b.it || '').length - (a.it || '').length);
      return pl[0] || by('r')[0];
    }
    // stations other bots are already heading for
    const cl = new Set(); for (const q of G.players) if (q !== p && q.bot && q.bot_.ckE && !q.hold) cl.add(q.bot_.ckE);
    const free = e => !cl.has(e);
    const done = by('p').find(e => e.it && recipes.includes(e.it) && free(e)); if (done) return done;
    const st = by('o').find(e => (e.it === 'p' || e.it === 'x') && free(e)); if (st) return st;
    const bd = by('b').find(e => e.it && free(e)); if (bd) return bd;
    // what is missing for the oldest orders that nobody is already working on?
    const prog = {};
    for (const e of cl) if (e.t === 'c') { const b = ckBase(e.it); prog[b] = (prog[b] || 0) + 1; }
    for (const q of G.players) if (q.hold && !q.out && ckKit(q) === k) { if (q.hold[0] === 'P') continue; const b = ckBase(q.hold); prog[b] = (prog[b] || 0) + 1; }
    for (const e of S_) if ((e.t === 'b' || e.t === 'o') && e.it) { const b = ckBase(e.it); prog[b] = (prog[b] || 0) + 1; }
    const plates = by('p');
    for (const o of rail) {
      const r = CK_DISH[o[0]].r;
      let bestP = null; for (const e of plates) if ((e.it || '').split('').every(ch => r.includes(ch)) && (!bestP || (e.it || '').length > (bestP.it || '').length)) bestP = e;
      const have = bestP ? bestP.it || '' : '';
      for (const ch of r) { if (have.includes(ch)) continue; if (prog[ch] > 0) { prog[ch]--; continue; } return by('c').find(e => ckBase(e.it) === ch); }
    }
    return null;
  }
  defMG({
    id: 'cooking', name: 'Kitchen Kerfuffle', store: 'food',
    blurb: 'Two kitchens, one hungry food court. Cook fast, serve faster!',
    how: 'E: grab from crates, chop at boards (tap E), cook on stoves, stack on plates, serve at the hatch.',
    dur: 90, teams: true, shove: false, noJump: true, events: ['slippery', 'double'],
    size: [CK_KW * 2, 16], bg: ['#5a2a1a', '#a8542a'], actLabel: 'COOK', scoreLabel: 'tips',
    build(L) { ckBuild(L); },
    init(G, r) {
      const L = G.level;
      for (const s of L.stations) addEnt({ k: 'ckst', t: s.t, x: s.x, y: s.y, it: s.it, kt: s.kt, n: 0, c0: 0, key: s.x + s.y + .55 });
      const teams = G.match && G.match.teams;
      G.s.ck = teams ? [[], []] : [[]]; G.s._nx = [3, 3];
      G.s.ckm = 0;
      if (teams) { const n = [0, 0]; for (const p of G.players) { const k = p.team === 1 ? 1 : 0, j = n[k]++; setPos(p, k * CK_KW + (k ? .5 : 0) + 3.5 + (j % 3) * 3, 4 + (j / 3 | 0) * 6); } }
      if (G.host) for (let i = 0; i < G.s.ck.length; i++) { ckNewOrder(G, i); ckNewOrder(G, i); }
    },
    update(G, dt) {
      const t = mgTime(), s = G.s, teams = s.ck.length > 1;
      for (const e of G.ents) if (e.k === 'ckst' && e.t === 'o') {
        if (e.it === 'm' && t - e.c0 >= CK_COOK) { e.it = 'p'; G.netDirty = true; sfxAt('ding', e.x, e.y, { v: .4 }); }
        else if (e.it === 'p' && t - e.c0 >= CK_COOK + CK_BURN) { e.it = 'x'; G.netDirty = true; smoke(e.x, e.y, 1.2, 12, '#4a4458'); sfxAt('sizzle', e.x, e.y); pop(e.x, e.y, 2, 'BURNT!', '#ff9a2e', 14); }
      }
      const n = G.players.length;
      for (let i = 0; i < s.ck.length; i++) {
        const rail = s.ck[i], cap = teams ? 3 + (n > 5 ? 1 : 0) : clamp(2 + Math.floor(n / 2), 3, 6);
        for (let j = rail.length - 1; j >= 0; j--) if (t > rail[j][1] + rail[j][2]) { rail.splice(j, 1); s.ckm++; G.netDirty = true; const sv = G.ents.find(e => e.k === 'ckst' && e.t === 's' && e.kt === (teams ? i : (s.ckm % 2))); if (sv) pop(sv.x, sv.y, 2.4, 'ORDER MISSED', '#ff9a2e', 15); if (G.me && ckRail(G, G.me) === i) sfx('buzz'); }
        s._nx[i] -= dt;
        if ((s._nx[i] <= 0 && rail.length < cap) || rail.length === 0) { ckNewOrder(G, i); s._nx[i] = Math.max(4, 9 - n * .5) + R() * 2; G.netDirty = true; if (G.me && ckRail(G, G.me) === i) sfx('tick'); }
      }
    },
    tick(G, dt) {
      // stove flames on every machine
      if (G.quality === 'low') return;
      for (const e of G.ents) if (e.k === 'ckst' && e.t === 'o' && e.it === 'm' && Math.random() < .15) burst(e.x, e.y, 1.05, 1, { type: 'smoke', col: ['#ffd23f', '#ff9a2e'], speed: .3, up: 1.5, life: .35, size: 3, g: -.1 });
    },
    action(G, p) {
      const e = ckNear(G, p), h = p.hold || '';
      if (!e) return true;
      const say = (txt, col = '#fff') => pop(p.x, p.y, 2.2, txt, col, 13);
      const snd = n => { if (p.local) sfx(n); else sfxAt(n, p.x, p.y, { v: .5 }); };
      G.netDirty = true;
      if (e.t === 'c') { if (!h) { p.hold = e.it; snd('pop'); } else say('Hands full!'); return true; }
      if (e.t === 'r') { if (h) { p.hold = null; smoke(e.x, e.y, 1, 6, '#c9c2e0'); snd('whoosh'); } return true; }
      if (e.t === 'b') {
        if (!e.it && 'MLT'.includes(h) && h) { e.it = h; e.n = 0; p.hold = null; snd('land'); }
        else if (e.it && !h) {
          if (e.it === e.it.toUpperCase()) { e.n++; snd('chop'); sparks(e.x, e.y, 1.1, 4, '#fff'); setPose(p, 'push', .2); if (e.n >= CK_CHOPS) { e.it = e.it.toLowerCase(); snd('ding'); } }
          else { p.hold = e.it; e.it = ''; e.n = 0; snd('pop'); }
        } else if (h && !'MLT'.includes(h)) say('Only raw food gets chopped');
        else say('Board busy!');
        return true;
      }
      if (e.t === 'o') {
        if (!e.it && h === 'm') { e.it = 'm'; e.c0 = mgTime(); p.hold = null; snd('sizzle'); }
        else if (!e.it && h) say(h === 'M' ? 'Chop it first!' : 'Only chopped meat cooks');
        else if (e.it === 'm') say('Still cooking…');
        else if (e.it && !h) { p.hold = e.it; e.it = ''; snd('pop'); }
        return true;
      }
      if (e.t === 'p') {
        const c = e.it || '';
        if (h && h.length === 1 && 'blpt'.includes(h)) { if (c.includes(h)) say('Already has that!'); else { e.it = ckSort(c + h); p.hold = null; snd('pop'); } }
        else if (h && h[0] === 'P') { if (!c) { e.it = h.slice(1); p.hold = null; snd('land'); } else say('Plate already here'); }
        else if (!h) { p.hold = 'P' + c; e.it = ''; snd('pop'); }
        else say(h === 'M' || h === 'L' || h === 'T' ? 'Chop it first!' : h === 'm' ? 'Cook it first!' : 'Yuck, bin it!');
        return true;
      }
      if (e.t === 's') {
        if (!h || h[0] !== 'P') { say('Bring a plate!'); return true; }
        const c = h.slice(1), rail = G.s.ck[G.s.ck.length > 1 ? ckRail(G, p) : 0], t = mgTime();
        const i = rail.findIndex(o => CK_DISH[o[0]].r === c);
        if (i < 0) { say('Nobody ordered that!', '#ff9a2e'); snd('buzz'); return true; }
        const o = rail[i], d = CK_DISH[o[0]], left = clamp((o[1] + o[2] - t) / o[2], 0, 1);
        rail.splice(i, 1); p.hold = null;
        const pts = d.pts + Math.round(left * 8);
        addScore(p, pts, left > .6 ? 'SPEEDY!' : d.n, '#ffd23f');
        confetti(e.x, e.y, 1.5, 18); setMood(p, 'cheer', 1.2); setPose(p, 'cheer', .8);
        if (p.local) { sfx('coin'); sfx('cheer'); } else sfxAt('coin', e.x, e.y);
        if (rail.length < 2) G.s._nx[G.s.ck.indexOf(rail)] = Math.min(G.s._nx[G.s.ck.indexOf(rail)], 1.2);
        return true;
      }
      return true;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill || .7;
      B.ckT = (B.ckT || 0) - dt; B.ckP = (B.ckP || 0) - dt;
      if (B.ckT <= 0 || !B.ckE || !G.ents.includes(B.ckE)) { B.ckE = ckPlan(G, p); B.ckT = .35 + (1 - sk) * .5; }
      const e = B.ckE;
      if (!e) return botSeek(G, p, (ckKit(p) ? CK_KW + .5 : 0) + 6.5, 4.5, { arrive: 2, sprint: false });
      const [tx, ty] = ckGoto(G, p, e), d = dist(p.x, p.y, e.x, e.y);
      if (d < 1.3) {
        p.face = Math.atan2(e.y - p.y, e.x - p.x);
        let act = false;
        if (B.ckP <= 0 && !(e.t === 'o' && e.it === 'm' && !p.hold)) { act = true; B.ckP = .22 + (1 - sk) * .45 + R() * .15; B.ckT = Math.min(B.ckT, .05); }
        return { mx: 0, my: 0, act };
      }
      return botSeek(G, p, tx, ty, { sprint: d > 5 && p.stamina > .5 });
    },
    prompt(G, me) {
      const e = ckNear(G, me), h = me.hold || '';
      if (!e) return h ? (h[0] === 'P' ? 'Carrying a plate: take it to SERVE' : '') : '';
      switch (e.t) {
        case 'c': return h ? 'Hands full' : 'Grab ' + CK_LBL[e.it].toLowerCase();
        case 'r': return h ? 'Bin it' : '';
        case 'b': return !e.it ? ('MLT'.includes(h) && h ? 'Put it on the board' : 'Chopping board') : e.it === e.it.toUpperCase() ? (h ? 'Board busy' : `Chop! (${e.n || 0}/${CK_CHOPS})`) : h ? 'Board busy' : 'Pick up';
        case 'o': return !e.it ? (h === 'm' ? 'Cook it' : 'Stove (chopped meat only)') : e.it === 'm' ? 'Cooking…' : h ? 'Stove busy' : e.it === 'x' ? 'Take the burnt one' : 'Take the patty';
        case 'p': return h && h.length === 1 ? 'Add to plate' : h && h[0] === 'P' ? (e.it ? 'Plate here already' : 'Put plate down') : !h ? 'Pick up plate' : '';
        case 's': return h[0] === 'P' ? 'Serve!' : 'Bring a finished plate here';
      }
      return '';
    },
    // the local player is redrawn as a see-through ghost after this hook, so their held food goes in drawTop instead
    drawPlayer(G, c, p) {
      if (!p.hold || p === G.me) return;
      const x = isoX(p.x, p.y), y = isoY(p.x, p.y, p.z + 1.92);
      ckItem(c, p.hold, x, y, .95);
    },
    drawTop(G, c) {
      const p = G.me; if (!p || !p.hold || p.out) return;
      ckItem(c, p.hold, isoX(p.x, p.y), isoY(p.x, p.y, p.z + 1.92), .95);
    },
    drawFloor(G, c) {
      // a warm tile rug in front of each serving hatch
      for (let k = 0; k < 2; k++) { const kx = k * CK_KW + (k ? .5 : 0); c.fillStyle = 'rgba(255,154,46,.25)'; c.beginPath(); pQuad(c, kx + 5, 11.6, .01, 3, 1.4); c.fill(); }
    },
    hud(G, c) {
      const s = G.s; if (!s.ck || s.phase === 'intro') return;
      const me = G.me, r = me && s.ck.length > 1 ? ckRail(G, me) : 0, rail = s.ck[r] || [], t = mgTime();
      const W = 66, H = 76, y0 = 78;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = "800 12px 'Baloo 2', sans-serif"; c.fillStyle = '#fff'; c.fillText(s.ck.length > 1 ? 'YOUR ORDERS' : 'ORDERS', V.W - 14 - W / 2, y0 - 8);
      rail.forEach((o, i) => {
        const d = CK_DISH[o[0]], x = V.W - 14 - (i + 1) * (W + 6) + 6, left = clamp((o[1] + o[2] - t) / o[2], 0, 1);
        const wob = left < .25 ? Math.sin(G.t * 20) * 1.5 : 0;
        c.fillStyle = 'rgba(30,23,64,.35)'; rrect(c, x + 2, y0 + 3, W, H, 8); c.fill();
        c.fillStyle = '#fff8ec'; rrect(c, x + wob, y0, W, H, 8); c.fill();
        c.fillStyle = '#ff9a2e'; c.fillRect(x + wob + 6, y0, W - 12, 4);
        c.fillStyle = PAL.ink; c.font = "800 12px 'Baloo 2', sans-serif"; c.fillText(d.n, x + wob + W / 2, y0 + 14);
        ckItem(c, 'P' + d.r, x + wob + W / 2, y0 + 38, 1.25);
        c.fillStyle = 'rgba(30,23,64,.15)'; c.fillRect(x + 6, y0 + H - 12, W - 12, 6);
        c.fillStyle = left > .5 ? '#3fd18c' : left > .25 ? '#ffd23f' : '#f0533a'; c.fillRect(x + 6, y0 + H - 12, (W - 12) * left, 6);
      });
    }
  });
}
