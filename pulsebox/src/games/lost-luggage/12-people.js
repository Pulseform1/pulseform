  /* ---------- people ----------
     Storybook portraits: a big simple shape, dot eyes, clear eyebrows, and hands on the counter that say how it is going.
     Drawn in a box 300 wide and 380 tall, standing on y = 380. mood: calm worry joy sad cross */
  function face(g, f, mood, t, talk) {
    const was = G; G = g; const K0 = f.kid ? .82 : 1, sk = f.sk, sd = mix(sk, '#7a3a34', .28), hl = mix(sk, '#fff0d8', .3), hr = f.hr, hd = mix(hr, '#0c0a18', .35), top = f.top, td = mix(top, '#141026', .3), tl = mix(top, '#fff2d2', .2);
    g.save(); g.translate(150, 380); g.scale(K0, K0); g.translate(-150, -380);
    const br = Math.sin(t * 1.7) * 1.6, sway = mood === 'worry' ? Math.sin(t * 9) * .8 : 0, cy = 184 + br + (mood === 'sad' ? 6 : 0), W0 = f.sh === 'long' ? 50 : f.sh === 'square' ? 58 : 60, H0 = f.sh === 'long' ? 70 : f.sh === 'square' ? 60 : 60, cx = 150 + sway;
    // hair behind
    const hs = f.hs; if (hs === 'long') { P(`M${cx - W0 - 12} ${cy - 20}q-8 90 -4 132h${2 * W0 + 32}q6 -50 -4 -132Z`, hd); }
    if (hs === 'braid') { for (let i = 0; i < 5; i++) E(cx + W0 + 2 - i * 1.5, cy + 24 + i * 22, 13 - i, 14, i % 2 ? hr : hd); } if (hs === 'braids') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) E(cx + s * (W0 + 4), cy + 26 + i * 20, 12 - i, 13, i % 2 ? hr : hd);
    if (hs === 'puffs') for (const s of [-1, 1]) E(cx + s * (W0 + 2), cy - 38, 27, 27, hd); if (hs === 'big') E(cx, cy - 18, W0 + 34, H0 + 24, hd); if (hs === 'wild') for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; E(cx + Math.cos(a) * (W0 + 12), cy - 8 + Math.sin(a) * (H0 + 8), 20, 20, i % 2 ? hr : hd); } if (hs === 'bob') B(cx, cy + 4, 2 * W0 + 32, 2 * H0 + 6, 44, hd); if (hs === 'curly') for (let i = 0; i < 11; i++) { const a = Math.PI * .86 + i * Math.PI * 1.28 / 10; E(cx + Math.cos(a) * (W0 + 8), cy - 6 + Math.sin(a) * (H0 + 6), 19, 19, i % 2 ? hr : hd); }
    if (hs === 'bun') E(cx, cy - H0 - 20, 24, 21, hd); if (hs === 'sharp') P(`M${cx - W0 - 8} ${cy - 30}v64l14 -6h${2 * W0 - 12}l14 6v-64Z`, hd); if (hs === 'tight') E(cx + 4, cy - 10, W0 + 8, H0 + 5, hd);
    // body
    P(`M34 384q0 -98 74 -112 42 -8 84 0 74 14 74 112Z`, td); P(`M40 384q2 -92 72 -106 38 -8 76 0 66 12 70 88 -34 -40 -66 -48 -60 40 -100 6 -34 16 -52 60Z`, top); P('M60 330q10 -36 44 -46', 'rgba(0,0,0,0)'); L('M58 336q10 -32 40 -44', tl, 6);
    const kd = hash(f.top + f.hs + f.sh) % 5; G.save(); G.beginPath(); G.clip(new Path2D('M40 384q2 -92 72 -106 38 -8 76 0 66 12 70 106Z'));
    if (kd === 0) for (let i = 0; i < 6; i++) L(`M30 ${300 + i * 17}q120 -26 240 0`, i % 2 ? tl : td, 5); if (kd === 1) for (let i = 0; i < 26; i++) E(52 + (i * 37) % 200, 290 + (i * 23) % 90, 3.4, 3.4, tl); if (kd === 2) { P('M112 276L150 384H60L84 288Z', mix(top, '#141026', .14)); P('M188 276L150 384H240L216 288Z', mix(top, '#141026', .14)); P('M116 278L150 350 138 286ZM184 278L150 350 162 286Z', tl); } if (kd === 3) { L('M150 300V384', td, 3); for (let i = 0; i < 4; i++) E(150, 312 + i * 19, 4, 4, '#f0d79c'); } if (kd === 4) { B(205, 330, 34, 30, 4, td); L('M190 322h30', tl, 3); }
    G.restore();
    B(cx, cy + H0 + 12, 42, 42, 14, sd); P(`M${cx - 30} 272q30 30 60 0l8 8q-38 38 -76 0Z`, f.tie || f.bow ? '#f6efe0' : tl);
    if (f.tie) { P('M144 292h14l8 58 -15 20 -15 -20Z', f.tie); P('M140 282h22l-6 14h-10Z', mix(f.tie, '#141026', .25)); } if (f.bow) { P('M150 292l-26 -12v24ZM150 292l26 -12v24Z', C.rust); E(150, 292, 6, 6, '#8a3a2c'); }
    if (f.scarf) { B(cx, 284, 104, 26, 13, f.scarf, -.03); B(cx + 34, 326, 26, 78, 7, mix(f.scarf, '#141026', .12), .06); for (let i = 0; i < 4; i++) L(`M${cx + 24} ${304 + i * 16}h22`, mix(f.scarf, '#fff', .35), 3); }
    // head
    const ears = !['bob', 'long', 'curly'].includes(hs); if (ears) for (const s of [-1, 1]) { E(cx + s * (W0 + 1), cy + 4, 10, 13, sd); } if (f.ear) for (const s of [-1, 1]) E(cx + s * (W0 + 2), cy + 24, 5.5, 5.5, f.ear);
    if (f.sh === 'square') B(cx, cy, W0 * 2, H0 * 2 + 8, 40, sk); else if (f.sh === 'long') B(cx, cy, W0 * 2, H0 * 2, 48, sk); else E(cx, cy, W0, H0 + 2, sk);
    g.save(); g.beginPath(); if (f.sh === 'square') g.roundRect(cx - W0, cy - H0 - 4, W0 * 2, H0 * 2 + 8, 40); else if (f.sh === 'long') g.roundRect(cx - W0, cy - H0, W0 * 2, H0 * 2, 48); else g.ellipse(cx, cy, W0, H0 + 2, 0, 0, TAU); g.clip();
    g.globalAlpha = .55; E(cx + W0 * .95, cy + 14, W0 * .5, H0 * 1.3, sd); g.globalAlpha = .5; E(cx - W0 * .5, cy - 14, W0 * .4, H0 * .5, hl); g.globalAlpha = 1;
    E(cx - W0 * .52, cy + 24, 12, 8, mix(sk, '#e8604a', .3)); E(cx + W0 * .52, cy + 24, 12, 8, mix(sk, '#e8604a', .3));
    g.restore();
    // hair in front
    const cap = d => P(d, hr); const T0 = cy - H0 - 6;
    if (hs === 'short' || hs === 'chef') cap(`M${cx - W0 - 4} ${cy - 22}q0 -52 ${W0 + 4} -54 ${W0 + 6} 4 ${W0 + 4} 54 -10 -20 -26 -24 -44 8 -74 -2 -14 6 -8 26Z`); if (hs === 'swept') cap(`M${cx - W0 - 4} ${cy - 14}q-4 -60 ${W0 + 10} -62 ${W0} 4 ${W0} 58 -10 -26 -40 -34 -30 24 -80 38Z`); if (hs === 'side') cap(`M${cx - W0 - 4} ${cy - 16}q-2 -58 ${W0} -60 ${W0 + 10} 2 ${W0 + 8} 60 -8 -18 -14 -30 -50 6 -78 -10 -8 18 -20 40Z`);
    if (hs === 'mop') { cap(`M${cx - W0 - 6} ${cy}q-6 -72 ${W0 + 6} -74 ${W0 + 12} 2 ${W0 + 6} 74 -6 -16 -10 -22 l-14 8 -10 -12 -14 12 -14 -12 -14 12 -12 -10 -14 14Z`); } if (hs === 'fringe') cap(`M${cx - W0 - 6} ${cy + 6}q-4 -76 ${W0 + 6} -78 ${W0 + 10} 2 ${W0 + 6} 78l-8 -30q-52 -14 -104 0Z`);
    if (['long', 'braid', 'braids', 'bun', 'big', 'puffs'].includes(hs)) cap(`M${cx - W0 - 6} ${cy + 2}q-4 -76 ${W0 + 6} -78 ${W0 + 10} 2 ${W0 + 6} 78 -8 -44 -58 -52 -48 10 -58 52Z`); if (hs === 'bob') cap(`M${cx - W0 - 4} ${cy + 4}q-4 -78 ${W0 + 4} -80 ${W0 + 8} 2 ${W0 + 4} 80l-6 -34q-60 8 -84 -14 -18 18 -30 48Z`); if (hs === 'curly') for (let i = 0; i < 6; i++) E(cx - W0 + 8 + i * (W0 * 2 - 16) / 5, cy - H0 + 10 - (i % 2) * 5, 17, 15, i % 2 ? hr : hd);
    if (hs === 'wild') for (let i = 0; i < 6; i++) E(cx - W0 + 6 + i * (W0 * 2 - 12) / 5, cy - H0 + 6, 16, 13, i % 2 ? hd : hr); if (hs === 'fade') { cap(`M${cx - W0} ${cy - 24}q2 -46 ${W0} -48 ${W0 - 2} 2 ${W0} 48 -14 -18 -${W0} -18t-${W0} 18Z`); } if (hs === 'tight') cap(`M${cx - W0 - 4} ${cy - 18}q2 -56 ${W0 + 4} -58 ${W0 + 4} 2 ${W0 + 4} 58 -20 -30 -${W0 + 4} -30t-${W0 + 4} 30Z`); if (hs === 'sharp') cap(`M${cx - W0 - 6} ${cy + 26}q-4 -100 ${W0 + 6} -102 ${W0 + 10} 2 ${W0 + 6} 102l-10 -58q-60 -4 -78 -22 -14 40 -24 80Z`); if (hs === 'bald') { E(cx - W0 + 2, cy - 4, 9, 20, hr); E(cx + W0 - 2, cy - 4, 9, 20, hr); }
    // brows and eyes
    const bl = Math.sin(t * .9 + (f.v || 0) * 3) > .985 || (t * .31 + hash(f.top) % 7) % 4 < .03, ey = cy + 2, ex = W0 * .4, bc = f.old && hs !== 'bald' ? mix(hr, '#6b625a', .35) : mix(hr, '#1a1420', .3), by = ey - 21 + (mood === 'worry' ? -3 : mood === 'cross' ? 4 : mood === 'joy' ? -4 : 0), tilt = mood === 'worry' || mood === 'sad' ? -6 : mood === 'cross' ? 7 : 0;
    for (const s of [-1, 1]) { L(`M${cx + s * (ex + 10)} ${by - tilt * .4}q${-s * 9} -5 ${-s * 19} ${tilt}`, bc, 5.4); if (bl) L(`M${cx + s * ex - 6} ${ey}h12`, '#241a20', 3.4); else if (mood === 'joy') L(`M${cx + s * ex - 7} ${ey + 2}q7 -9 14 0`, '#241a20', 4); else { E(cx + s * ex, ey, 5, 6.2, '#241a20'); E(cx + s * ex + 1.6, ey - 2, 1.6, 1.8, '#fff6e4'); } }
    if (f.old) { for (const s of [-1, 1]) L(`M${cx + s * (ex - 6)} ${ey + 13}q${s * 7} 4 ${s * 15} 0`, sd, 2.2); }
    if (f.gl) { G.strokeStyle = '#4a3a34'; G.lineWidth = 3.4; for (const s of [-1, 1]) { G.beginPath(); G.arc(cx + s * ex, ey, 15.5, 0, TAU); G.stroke(); G.fillStyle = 'rgba(220,240,240,.16)'; G.fill(); } L(`M${cx - ex + 15} ${ey - 2}q${ex - 15} -7 ${2 * (ex - 15)} 0`, '#4a3a34', 3.2); }
    // nose, mouth, beard
    L(`M${cx - 2} ${ey + 8}q-9 14 5 15`, sd, 4); const my = ey + 36, op = talk ? Math.abs(Math.sin(t * 13)) * 7 + 1 : 0;
    if (f.bd === 'full' || f.bd === 'beard') { P(`M${cx - W0 + 2} ${cy + 10}q4 ${H0 + 22} ${W0 - 2} ${H0 + (f.bd === 'full' ? 26 : 8)} ${W0 - 6} 0 ${W0 - 2} -${H0 + (f.bd === 'full' ? 26 : 8)} -12 18 -26 14 -30 -12 -60 2 -16 2 -28 -16Z`, hr); }
    if (f.bd === 'neat') P(`M${cx - 26} ${my - 9}q26 -14 52 0 6 22 -8 38 -18 12 -36 0 -14 -16 -8 -38Z`, hr);
    if (op > 2) { E(cx, my + 2, 10, op, '#6a2a2c'); E(cx, my + 2 + op * .5, 6, op * .4, '#c4665c'); } else if (mood === 'joy') { P(`M${cx - 15} ${my - 4}q15 5 30 0 -2 17 -15 17t-15 -17Z`, '#7a2f30'); B(cx, my - 1, 22, 5, 2, '#fff6e4'); } else L(`M${cx - 12} ${my + (mood === 'sad' || mood === 'worry' ? 5 : 0)}q12 ${mood === 'sad' ? -9 : mood === 'worry' ? -5 : mood === 'cross' ? -2 : 7} 24 0`, f.bd && f.bd !== 'tash' ? '#f0d2bc' : mix(sd, '#5a1f20', .5), 3.8);
    if (f.bd === 'tash') P(`M${cx} ${my - 13}q-18 -9 -32 7 16 7 32 -1 16 8 32 1 -14 -16 -32 -7Z`, hr);
    // hats and goggles
    if (f.hat === 'chef') { B(cx, T0 + 6, W0 * 1.86, 26, 5, '#e9e4d6'); for (const [x, y, r] of [[-34, -26, 28], [0, -38, 34], [34, -26, 28]]) E(cx + x, T0 + y, r, r * .9, '#fbf8f0'); B(cx, T0 - 6, W0 * 1.7, 20, 2, '#fbf8f0'); } if (f.hat === 'flat') { P(`M${cx - W0 - 12} ${T0 + 22}q4 -42 ${W0 + 12} -42 ${W0 + 14} 2 ${W0 + 20} 42Z`, '#8a7a5a'); B(cx + 6, T0 + 22, W0 * 2 + 34, 11, 5, '#6a5c42'); }
    if (f.cap) { const cc = f.cap === 2 ? '#1e2a44' : mix(top, '#141026', .25); P(`M${cx - W0 - 14} ${T0 + 8}q-2 -44 ${W0 + 14} -46 ${W0 + 16} 2 ${W0 + 14} 46Z`, cc); B(cx, T0 + 12, W0 * 2 + 6, 17, 4, mix(cc, '#05060c', .35)); P(`M${cx - W0} ${T0 + 20}q${W0} -8 ${W0 * 2} 0 -8 16 -${W0} 16t-${W0} -16Z`, '#10141f'); E(cx, T0 - 8, 8, 8, '#e8c35a'); if (f.cap === 2) L(`M${cx - W0 + 4} ${T0 + 11}h${W0 * 2 - 8}`, '#e8c35a', 3.4); }
    if (f.goggles) { B(cx, T0 + 12, W0 * 2 + 4, 10, 3, '#4a3a34'); for (const s of [-1, 1]) { E(cx + s * 21, T0 + 10, 18, 15, '#d8b26a'); E(cx + s * 21, T0 + 10, 12.5, 10, '#8fd0d0'); E(cx + s * 21 - 4, T0 + 7, 3, 2.4, '#fff'); } }
    // hands on the counter
    const tap = mood === 'worry' ? Math.abs(Math.sin(t * 7)) * 7 : 0; for (const s of [-1, 1]) { const hx = mood === 'worry' ? 150 + s * 20 : mood === 'cross' ? 150 + s * 58 : 150 + s * 66, hy = 366 - (s > 0 ? tap : 0); B(hx + s * 12, hy + 6, 44, 30, 14, td, s * .3); E(hx, hy, 17, 13, sk); for (let i = 0; i < 3; i++) L(`M${hx - 8 + i * 7} ${hy + 2}v7`, sd, 2.2); }
    g.restore(); G = was;
  }
  // a still head for the notebook and the talk box
  function mug(f, px, mood) { const key = 'mug' + JSON.stringify(f) + px + (mood || ''); let c = PICS.get(key); if (c) return c; c = mk(px); const g = c.getContext('2d'); g.fillStyle = mix(f.top, '#143543', .62); g.beginPath(); g.arc(px / 2, px / 2, px / 2, 0, TAU); g.fill(); g.save(); g.clip(); const s = px / 210; g.scale(s, s); g.translate(-45, f.kid ? -128 : -70); face(g, f, mood || 'calm', .6, 0); g.restore(); paint(g, px, px); PICS.set(key, c); return c; }
