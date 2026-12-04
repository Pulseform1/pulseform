// DANCE DEPARTMENT (clothing store): a rhythm game on personal dance pads. Arrows scroll up the right side of the
// screen; when one reaches the line, stand on that arrow of your pad and press E. The host judges every press against
// the shared beat clock (mgTime), so it is the same chart and the same clock for everyone.
{
  const DN_BPM = 112, DN_SPB = 60 / DN_BPM, DN_T0 = 1.6;
  // lanes in screen directions: left, down, up, right. Pad cell (x, y) of each lane on the 3x3 pad.
  const DN_COLS = ['#ff5fa2', '#3d8bff', '#3fe0b0', '#ffd23f'];
  const DN_CELL = [[0, 2], [2, 2], [0, 0], [2, 0]];
  const DN_ROT = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
  const DN_GRADE = ['MISS', 'OK', 'GREAT', 'PERFECT', 'WRONG STEP', 'OFF BEAT'];
  const DN_GCOL = ['#9aa0c0', '#ffd23f', '#3fe0b0', '#ff5fa2', '#ff9a2e', '#9aa0c0'];
  const DN = { chart: [], pads: [], lastBeat: -1, flash: [0, 0, 0, 0], hit: new Set() };
  // pad origins for n players, centred in the 20x14 room
  function dnPads(n) {
    const out = [], cols = Math.min(4, n), rows = Math.ceil(n / 4);
    for (let i = 0; i < n; i++) { const r = (i / 4) | 0, k = i % 4, inRow = r < rows - 1 ? 4 : n - r * 4, ox = 10 - (Math.min(cols, inRow) * 4 - 1) / 2; out.push([Math.round(ox + k * 4), Math.round(7 - (rows * 4 - 1) / 2 + r * 4)]); }
    return out;
  }
  function dnChart(r, dur) {
    const out = []; let lane = r.int(4), b = 0;
    while (true) {
      const t = DN_T0 + b * DN_SPB; if (t > dur - 1.5) break;
      const sec = t < 14 ? 0 : t < 32 ? 1 : t < 46 ? 2 : 3;
      const step = sec === 0 ? 2 : 1;
      if (sec === 0 || b % 8 !== 7 || sec === 3) {
        lane = r() < .3 ? lane : (lane + 1 + r.int(3)) % 4;
        out.push({ t, l: lane });
        // quick double steps later on
        if (sec >= 2 && r() < (sec === 3 ? .35 : .2)) { lane = r() < .5 ? lane : (lane + (r() < .5 ? 1 : 3)) % 4; out.push({ t: t + DN_SPB / 2, l: lane }); }
      }
      b += step;
    }
    return out;
  }
  // which pad cell a player stands on (-1 off the pad)
  function dnCell(p, pad) {
    const cx = Math.floor(p.x - pad[0]), cy = Math.floor(p.y - pad[1]);
    if (cx < 0 || cy < 0 || cx > 2 || cy > 2 || p.z > .6) return -1;
    for (let l = 0; l < 4; l++) if (DN_CELL[l][0] === cx && DN_CELL[l][1] === cy) return l;
    return 4;
  }
  function dnState(id) { return G.s.dn[id] || (G.s.dn[id] = { c: 0, g: -1, n: -1, t: 0, b: 0 }); }
  function dnJudge(G, p, k, g) {
    const st = dnState(p.id); st.n = k; st.g = g; st.t = +mgTime().toFixed(2);
    if (g >= 1 && g <= 3) {
      st.c++; st.b = Math.max(st.b, st.c);
      const pts = g + (st.c >= 8 ? 1 : 0) + (st.c >= 20 ? 1 : 0);
      addScore(p, pts, false);
      if (p.bot) { setPose(p, g === 3 ? R.pick(['cheer', 'flex', 'up']) : 'up', .32); if (g === 3) setMood(p, 'grin', .5); }
    } else { st.c = 0; if (p.bot) setMood(p, 'shock', .5); }
    G.netDirty = true;
  }
  defMG({
    id: 'dance', name: 'Dance Department', store: 'clothing',
    blurb: 'The fitting rooms are a disco now. Show the mall your moves!',
    how: 'When an arrow hits the line, stand on that arrow of YOUR pad and press E. Perfect timing and long combos score big.',
    dur: 60, teams: true, shove: false, noJump: true, events: ['double'],
    size: [20, 14], bg: ['#120b2e', '#5a2a8c'], actLabel: 'STEP', scoreLabel: 'points',
    build(L, r, G) {
      L.fill(0, 0, 20, 14, 'dance'); L.fill(1, 1, 18, 12, 'arcade');
      const n = Math.max(2, G.players.length), pads = dnPads(n);
      for (const p of pads) L.spawns.push([p[0] + 1.5, p[1] + 1.5]);
      L.box({ x: 0, y: 0, w: 20, d: .4, h: 2.4, col: '#2a2152', kind: 'wall', stripe: '#ff5fa2' });
      L.box({ x: 0, y: .4, w: .4, d: 13.6, h: 2.4, col: '#2a2152', kind: 'wall', stripe: '#3fe0b0' });
      for (let i = 0; i < 3; i++) L.box({ x: 1.5 + i * 6.5, y: .4, w: 2.4, d: .15, z: .7, h: 1.4, kind: 'screen', solid: 0, noShadow: 1 });
      for (const y of [2.5, 10.5]) L.box({ x: .4, y, w: .7, d: .9, h: 1.7, col: '#1b1530', kind: 'plain' });
      L.box({ x: 7, y: .45, w: 6, d: .3, z: 2.45, h: .9, col: '#a46cff', kind: 'sign', text: 'DANCE DEPT', solid: 0, noShadow: 1 });
    },
    init(G, r) {
      DN.chart = dnChart(r, this.dur); DN.pads = dnPads(Math.max(2, G.players.length)); DN.lastBeat = -1; DN.hit.clear(); DN.seenT = -1;
      G.s.dn = {};
      G.s.pd = {}; G.players.forEach((p, i) => { G.s.pd[p.id] = i; });
    },
    update(G, dt) {
      const t = mgTime();
      // anything that slid past the line unhit is a miss
      for (const p of G.players) {
        if (p.out) continue;
        const st = dnState(p.id), lag = p.remote ? .12 : 0;
        let k = st.n + 1;
        while (k < DN.chart.length && DN.chart[k].t + .32 + lag < t) { dnJudge(G, p, k, 0); k++; }
      }
    },
    tick(G, dt) {
      const s = G.s;
      if (s.phase === 'play') {
        if (MUSIC.on) MUSIC.stop();
        const t = mgTime(), hb = Math.floor((t - DN_T0) / (DN_SPB / 2));
        if (hb !== DN.lastBeat && t > DN_T0 - .05 && hb >= 0) { DN.lastBeat = hb; dnBeat(hb); }
      } else if (s.phase === 'done' && !MUSIC.on) MUSIC.play('play');
      for (let i = 0; i < 4; i++) DN.flash[i] = Math.max(0, DN.flash[i] - dt * 4);
      const me = G.me;
      if (me && !me.out && s.dn) {
        if (me.input.actP && s.phase === 'play') { const pad = DN.pads[s.pd[me.id]], l = pad ? dnCell(me, pad) : -1; if (l >= 0 && l < 4) DN.flash[l] = 1; }
        const st = s.dn[me.id];
        if (st && st.t !== DN.seenT) {
          DN.seenT = st.t;
          if (st.g >= 1 && st.g <= 3) { DN.hit.add(st.n); setPose(me, st.g === 3 ? ['cheer', 'flex', 'up'][st.n % 3] : 'up', .32); const ch = Math.floor(st.n / 4) % 4; sfx('note', { f: 440 * Math.pow(2, ([0, 3, 7, 12][DN.chart[st.n] ? DN.chart[st.n].l : 0] + [0, 8, 3, 10][ch]) / 12) }); if (st.c && st.c % 10 === 0) { sfx('gem'); confetti(me.x, me.y, 1.5, 20); } }
          else if (st.g === 0 || st.g >= 4) { if (st.g >= 4) sfx('miss'); setMood(me, 'shock', .4); }
        }
      }
    },
    action(G, p) {
      const t = mgTime(), st = dnState(p.id), pad = DN.pads[G.s.pd[p.id]];
      if (!pad) return true;
      // remote presses arrive a little late: shift their window
      const lag = p.remote ? .1 : 0, tt = t - lag;
      let k = -1, bd = .34;
      for (let i = Math.max(0, st.n + 1); i < DN.chart.length; i++) { const d = Math.abs(DN.chart[i].t - tt); if (DN.chart[i].t - tt > .5) break; if (d < bd) { bd = d; k = i; } }
      if (k < 0) { if (G.mgT - st.t > .25) { st.g = 5; st.c = 0; st.t = +t.toFixed(2); G.netDirty = true; } return true; }
      const l = dnCell(p, pad);
      // notes skipped before this one are misses
      for (let i = st.n + 1; i < k; i++) dnJudge(G, p, i, 0);
      if (l !== DN.chart[k].l) { dnJudge(G, p, k, 4); return true; }
      dnJudge(G, p, k, bd <= .085 + lag * .3 ? 3 : bd <= .17 + lag * .3 ? 2 : 1);
      return true;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill || .7, t = mgTime(), st = dnState(p.id), pad = DN.pads[G.s.pd[p.id]];
      if (!pad) return { mx: 0, my: 0 };
      const k = st.n + 1, note = DN.chart[k];
      if (!note) return { mx: 0, my: 0 };
      // decide once per note how well this one goes
      if (B.dk !== k) { B.dk = k; B.err = (R() + R() + R() - 1.5) * (.05 + (1 - sk) * .34); B.skip = R() < .02 + (1 - sk) * .16; B.wrong = R() < (1 - sk) * .1 ? (note.l + 1 + R.int(3)) % 4 : -1; B.react = .25 + (1 - sk) * .35; }
      const lane = B.wrong >= 0 ? B.wrong : note.l, cell = DN_CELL[lane];
      let o = { mx: 0, my: 0 };
      if (note.t - t < B.react + .3) {
        const tx = pad[0] + cell[0] + .5, ty = pad[1] + cell[1] + .5, d = dist(p.x, p.y, tx, ty);
        if (d > .18) { o = botSeek(G, p, tx, ty, { arrive: .7 }); o.sprint = false; }
      } else if (dist(p.x, p.y, pad[0] + 1.5, pad[1] + 1.5) > 1.6) o = botSeek(G, p, pad[0] + 1.5, pad[1] + 1.5, { arrive: .6 });
      if (!B.skip && t >= note.t + B.err && B.pk !== k) { B.pk = k; o.act = true; }
      o.jump = false;
      return o;
    },
    prompt(G, me) {
      const pad = DN.pads[G.s.pd[me.id]]; if (!pad) return '';
      const l = dnCell(me, pad);
      return l < 0 ? 'Get back on your dance pad!' : '';
    },
    drawFloor(G, c) {
      const t = mgTime(), s = G.s, play = s.phase === 'play';
      // which lanes light up next (the same chart on every pad)
      const glow = [0, 0, 0, 0];
      if (play) for (const n of DN.chart) { const d = n.t - t; if (d > .6) break; if (d > -.15) glow[n.l] = Math.max(glow[n.l], 1 - Math.abs(d) / .6); }
      G.players.forEach(p => {
        const i = s.pd ? s.pd[p.id] : -1, pad = DN.pads[i]; if (!pad) return;
        const [ox, oy] = pad, col = G.match && G.match.teams && p.team >= 0 ? TEAM_COLS[p.team] : p.col;
        c.fillStyle = 'rgba(10,6,30,.85)'; c.beginPath(); pQuad(c, ox - .1, oy - .1, .01, 3.2, 3.2); c.fill();
        c.strokeStyle = col; c.lineWidth = 3; c.stroke();
        const st = s.dn && s.dn[p.id], hit = st && st.g >= 1 && st.g <= 3 && t - st.t < .25 && DN.chart[st.n] ? DN.chart[st.n].l : -1;
        for (let l = 0; l < 4; l++) {
          const [cx_, cy_] = DN_CELL[l], a = Math.max(glow[l] * .7, l === hit ? 1 : 0);
          c.fillStyle = a > .05 ? rgba(DN_COLS[l], .25 + a * .7) : 'rgba(60,45,120,.9)';
          c.beginPath(); pQuad(c, ox + cx_ + .06, oy + cy_ + .06, .02, .88, .88); c.fill();
          dnArrow(c, isoX(ox + cx_ + .5, oy + cy_ + .5), isoY(ox + cx_ + .5, oy + cy_ + .5, .02), l, 9, a > .05 ? '#fff' : DN_COLS[l]);
        }
        c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); pQuad(c, ox + 1.06, oy + 1.06, .02, .88, .88); c.fill();
      });
    },
    drawTop(G, c) {
      // a disco ball over the floor and its sweeping lights
      const x = isoX(10, 7), y = isoY(10, 7, 4.6), t = G.t;
      c.strokeStyle = 'rgba(200,200,230,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 200); c.lineTo(x, y - 16); c.stroke();
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) { const a = t * .7 + k * TAU / 4, fx = 10 + Math.cos(a) * 6, fy = 7 + Math.sin(a) * 4.5; c.fillStyle = rgba(DN_COLS[k], .07); c.beginPath(); c.moveTo(x, y); c.lineTo(isoX(fx - .9, fy), isoY(fx - .9, fy)); c.lineTo(isoX(fx + .9, fy), isoY(fx + .9, fy)); c.closePath(); c.fill(); }
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = '#c9cbe0'; c.beginPath(); c.arc(x, y, 16, 0, TAU); c.fill();
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t, b = (i % 3) * .5; c.fillStyle = (i + ((t * 4) | 0)) % 3 ? '#ffffff' : DN_COLS[i % 4]; c.fillRect(x + Math.cos(a) * 9 * Math.cos(b) - 2, y + Math.sin(b * 2 - .5) * 9 - 2, 4, 4); }
    },
    hud(G, c) {
      const s = G.s; if (s.phase !== 'play' && s.phase !== 'count') return;
      const t = mgTime(), lw = Math.min(46, V.W * .07), x0 = V.W - lw * 4 - 22, y0 = 120, yb = V.H - 30, spd = 230;
      c.fillStyle = 'rgba(20,12,50,.55)'; rrect(c, x0 - 8, y0 - 34, lw * 4 + 16, yb - y0 + 40, 14); c.fill();
      // beat pulse on the receptors
      const ph = ((t - DN_T0) / DN_SPB) % 1, pulse = s.phase === 'play' && t > DN_T0 - .1 ? Math.max(0, 1 - (ph < 0 ? ph + 1 : ph) * 4) : 0;
      for (let l = 0; l < 4; l++) {
        const x = x0 + lw * (l + .5);
        c.globalAlpha = .55 + pulse * .3 + DN.flash[l] * .45; dnArrow(c, x, y0, l, lw * .36 * (1 + DN.flash[l] * .2), null, DN_COLS[l]); c.globalAlpha = 1;
      }
      if (s.phase === 'play') for (let i = 0; i < DN.chart.length; i++) {
        const n = DN.chart[i], y = y0 + (n.t - t) * spd; if (y > yb) break; if (y < y0 - 30 || DN.hit.has(i)) continue;
        c.globalAlpha = y < y0 - 4 ? .35 : 1; dnArrow(c, x0 + lw * (n.l + .5), y, n.l, lw * .36, DN_COLS[n.l]); c.globalAlpha = 1;
      }
      const me = G.me, st = me && s.dn && s.dn[me.id];
      if (st && st.g >= 0 && t - st.t < .8) {
        const k = (t - st.t) / .8;
        c.globalAlpha = 1 - k * k; c.font = `900 ${20 + (1 - k) * 6}px 'Lilita One', 'Baloo 2', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 5; c.strokeStyle = PAL.ink; c.strokeText(DN_GRADE[st.g], x0 + lw * 2, y0 + 60); c.fillStyle = DN_GCOL[st.g]; c.fillText(DN_GRADE[st.g], x0 + lw * 2, y0 + 60); c.globalAlpha = 1;
      }
      if (st && st.c >= 3) { c.font = "900 15px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.fillStyle = st.c >= 20 ? '#ff5fa2' : st.c >= 8 ? '#3fe0b0' : '#fff'; c.fillText(`COMBO ${st.c}${st.c >= 20 ? ' +2' : st.c >= 8 ? ' +1' : ''}`, x0 + lw * 2, y0 + 90); }
    }
  });
  // an arrow pointing left/down/up/right on screen, filled or outlined
  function dnArrow(c, x, y, l, r, fill, stroke) {
    c.save(); c.translate(x, y); c.rotate(DN_ROT[l]); if (r < 12) c.scale(1, .6);
    c.beginPath(); c.moveTo(r, 0); c.lineTo(0, -r); c.lineTo(0, -r * .45); c.lineTo(-r, -r * .45); c.lineTo(-r, r * .45); c.lineTo(0, r * .45); c.lineTo(0, r); c.closePath();
    c.restore();
    if (fill) { c.fillStyle = fill; c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 2; c.stroke(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
  }
  // the dance floor beat, made locally from the shared clock: kick, snare, hats, bass and a little arpeggio
  function dnBeat(hb) {
    if (!AU.ctx) return;
    const out = AU.musGain, beat = hb >> 1, half = hb & 1, bar = (beat >> 2) % 4, chord = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]][bar];
    const hz = n => 440 * Math.pow(2, (57 + n - 69) / 12);
    if (!half) {
      AU.tone(140, .18, { type: 'sine', v: .6, slide: 45, out });
      if (beat % 2) AU.noise(.12, { v: .3, f: 1800, q: .6, out });
      AU.tone(hz(chord[0] - 24 + (beat % 4 === 3 ? 7 : 0)), DN_SPB * .9, { type: 'triangle', v: .4, out });
      if (beat % 4 === 0) chord.forEach(n => AU.tone(hz(n), DN_SPB * 3.6, { type: 'sawtooth', v: .025, out, a: .05 }));
    }
    AU.noise(.03, { v: half ? .09 : .05, f: 8000, q: 1, type: 'highpass', out });
    AU.tone(hz(chord[hb % 3] + 12), DN_SPB * .4, { type: 'square', v: .05, out });
  }
}
