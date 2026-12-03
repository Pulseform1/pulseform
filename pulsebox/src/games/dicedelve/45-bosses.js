  /* ---------- the bosses: each its own big drawing, crunched to pixel art like everything else ---------- */
  // Drawn in stage pixels, feet at (0, 0), facing left (towards the hero), up to about 96 pixels tall (nearly 400 on
  // screen). Each has a slow 4-frame breath or sway, glowing eyes and a heart of light, and sheds particles as it waits.
  const BOSSH = { boneking: 96, mother: 90, golem: 94, wyrm: 92, crown: 96 };
  const BW = 176, BH = 128;
  function bossArt(x, e, fr) {
    const k = e.k, br = [0, 1, 2, 1][fr], fl = fr % 2;
    if (k === 'boneking') {
      // a tattered royal cloak behind everything
      const cl2 = x.createLinearGradient(0, -78, 0, 0); cl2.addColorStop(0, '#4a1460'); cl2.addColorStop(1, '#14061c'); x.fillStyle = cl2;
      x.beginPath(); x.moveTo(-26, -74 + br); x.lineTo(28, -74 + br); x.lineTo(40, -30); for (let i = 0; i <= 10; i++) x.lineTo(40 - i * 8.4, -4 - ((i + fr) % 2 ? 7 : 0) - (i % 3) * 2); x.lineTo(-30, -40); x.closePath(); x.fill();
      sk(x, [[28, -74 + br], [40, -30], [42, -6]], '#c8a030', 1.6);
      // legs, pelvis and spine
      for (const s of [-1, 1]) { sk(x, [[s * 9, -36], [s * 13, -19], [s * 12, -3]], '#d8ccb0', 5); ell(x, s * 13, -19, 3.4, 3.4, '#efe6d0'); rb(x, s * 12 - (s < 0 ? 8 : 0), -4, 10, 4, '#d8ccb0', 2); }
      rb(x, -15, -42, 30, 8, '#e8dcc0', 4); for (let i = 0; i < 6; i++) ell(x, 0, -44 - i * 5 + br * .3, 4, 2.6, i % 2 ? '#d8ccb0' : '#efe6d0');
      // the ribcage, with a burning soul inside
      ell(x, 0, -60 + br, 11 + fl, 12 + fl, fl ? '#b83af0' : '#8a1ad0'); ell(x, 0, -60 + br, 6, 7, '#f0b0ff'); ell(x, 0, -61 + br, 2.5, 3, '#ffffff');
      for (let i = 0; i < 5; i++) { const yy = -70 + i * 4.6 + br; x.strokeStyle = '#efe6d0'; x.lineWidth = 2.6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, yy); x.quadraticCurveTo(s * 20, yy - 3, s * 17, yy + 7); x.stroke(); } }
      // spiked iron pauldrons
      for (const s of [-1, 1]) { ell(x, s * 25, -74 + br, 10, 7, '#3a3448'); ell(x, s * 25, -76 + br, 7, 4, '#5a546a'); for (let i = 0; i < 3; i++) fp(x, [[s * (19 + i * 5), -79 + br], [s * (21 + i * 5), -91 + br + i * 2], [s * (23 + i * 5), -79 + br]], '#8a849a'); }
      // the back arm hangs, claws open
      sk(x, [[28, -72 + br], [34, -52], [32, -34]], '#d8ccb0', 4); for (let i = 0; i < 3; i++) sk(x, [[32, -34], [30 + i * 3, -27]], '#efe6d0', 1.6);
      // the front arm raises a great serrated bone cleaver
      sk(x, [[-24, -72 + br], [-40, -82 + br], [-46, -96 + br]], '#e8dcc0', 4.4); ell(x, -46, -97 + br, 4, 4, '#efe6d0');
      x.save(); x.translate(-46, -97 + br); x.rotate(-.22 - fr * .02); fp(x, [[0, -3], [52, -10], [58, -4], [56, 3], [0, 4]], '#d8d0bc'); for (let i = 0; i < 7; i++) fp(x, [[8 + i * 7, -9 + i * -.9], [11 + i * 7, -14 + i * -.9], [14 + i * 7, -10 + i * -.9]], '#d8d0bc'); fp(x, [[4, 1], [54, -2], [55, 2], [4, 4]], '#8a6a4a'); rb(x, -8, -2, 10, 4, '#5a3a2a', 1); rb(x, -1, -7, 3, 14, '#c8a030', 1); x.restore();
      // the skull: cracked, sockets ablaze, a broken crown
      ell(x, -2, -90 + br, 14, 13, '#efe6d0'); rb(x, -13, -84 + br, 22, 9, '#e8dcc0', 3); sk(x, [[4, -101 + br], [1, -94 + br], [5, -90 + br]], '#8a7a68', 1.2);
      for (const ex of [-9, 2]) { ell(x, ex, -90 + br, 4.4, 4, '#120a18'); ell(x, ex, -90 + br, 2.2, 2, '#ff3a2a'); dt2(x, ex - .5, -91 + br, '#ffe0a0', 2, 1); fp(x, [[ex - 2, -93 + br], [ex + (fl ? 1 : -1), -101 + br], [ex + 2, -93 + br]], '#ff6a2a'); }
      fp(x, [[-5, -85 + br], [-3, -81 + br], [-7, -81 + br]], '#120a18');
      rb(x, -13, -78 + br + fl, 22, 5, '#d8ccb0', 2); for (let i = 0; i < 6; i++) { rb(x, -12 + i * 3.6, -80 + br, 2.4, 4 + fl, '#ffffff'); }
      fp(x, [[-16, -99 + br], [-16, -108 + br], [-10, -102 + br], [-5, -113 + br], [0, -103 + br], [5, -110 + br], [9, -101 + br], [11, -97 + br], [-14, -95 + br]], '#ffd23f'); dt2(x, -6, -105 + br, '#ff2a3a', 3, 3); dt2(x, 3, -104 + br, '#7ad8ff', 2, 2);
    }
    else if (k === 'mother') {
      // roots crawling over the floor
      for (let i = 0; i < 9; i++) { const a = -1 + i * .25, l = 34 + (i % 3) * 10; sk(x, [[a * 10, -8], [Math.sin(a) * l, -3 - (i % 2) * 3], [Math.sin(a) * (l + 12) + (fl ? 2 : -2), -1]], '#1a4a38', 3 - (i % 2)); }
      // the bloated stalk with its maw
      const sg = x.createLinearGradient(-30, -70, 30, 0); sg.addColorStop(0, '#e8e0b8'); sg.addColorStop(1, '#8a8460'); ell(x, 0, -32 - br * .5, 30 + br * .6, 30, sg);
      for (let i = 0; i < 5; i++) sk(x, [[-20 + i * 10, -56], [-24 + i * 11, -36], [-18 + i * 9, -12]], '#5a9a6a', 1);
      ell(x, -9, -30, 17, 12 + fl, '#1a0610'); ell(x, -9, -28, 11, 6 + fl, '#3aff9a');
      for (let i = 0; i < 7; i++) { fp(x, [[-24 + i * 4.6, -41 - fl * .5], [-22 + i * 4.6, -34], [-20 + i * 4.6, -41 - fl * .5]], '#fff8e0'); fp(x, [[-23 + i * 4.6, -19 + fl * .5], [-21 + i * 4.6, -25], [-19 + i * 4.6, -19 + fl * .5]], '#fff8e0'); }
      sk(x, [[-12, -18], [-13, -10 + fl * 2]], '#3aff9a', 1.4);
      // eyes on stalks, rolling to watch you
      for (let i = 0; i < 5; i++) { const bx = -26 + i * 13, by = -62 - (i % 2) * 8 + br, tx2 = bx - 4 + Math.sin(fr + i) * 2, ty2 = by - 14 - (i % 3) * 3; sk(x, [[bx, by + 4], [(bx + tx2) / 2 + 3, (by + ty2) / 2], [tx2, ty2]], '#b8b088', 2.4); ell(x, tx2, ty2, 4.2, 4.2, '#f8f0f0'); ell(x, tx2 - 1.4, ty2, 2, 2.4, i === fr ? '#ff2a3a' : '#c81a2a'); dt2(x, tx2 - 2, ty2 - 2, '#ffffff'); }
      // the vast cap, gills glowing beneath
      x.fillStyle = vg(x, -102, -60, '#3ab88a', .35, -.45); x.beginPath(); x.ellipse(0, -66 + br, 56, 34, 0, Math.PI, 0); x.lineTo(56, -62 + br); for (let i = 0; i <= 14; i++) x.lineTo(56 - i * 8, -62 + br + (i % 2 ? 5 : 1)); x.closePath(); x.fill();
      ell(x, 0, -64 + br, 50, 4, '#0e3a2a'); for (let i = 0; i < 16; i++) sk(x, [[-46 + i * 6.2, -66 + br], [-44 + i * 6, -62 + br]], fl ? '#5affd0' : '#b0ffe8', 1);
      for (const [sx2, sy2, r] of [[-30, -84, 6], [-10, -94, 5], [14, -90, 7], [34, -78, 5], [0, -78, 4], [-40, -72, 3.5], [44, -70, 3]]) { ell(x, sx2, sy2 + br, r, r * .8, '#f4ecd8'); ell(x, sx2 + 1, sy2 + br + 1, r * .5, r * .4, '#cfc4a8'); }
      for (let i = 0; i < 6; i++) { const dx = -50 + i * 20; dt2(x, dx, -58 + br + ((i + fr) % 3) * 2, '#5affd0', 1, 2 + (i % 2)); }
    }
    else if (k === 'golem') {
      const rock = '#3e2c2a', rock2 = '#5c4238', hot = fl ? '#ffd23f' : '#ff9a2a';
      for (const s of [-1, 1]) { rb(x, s < 0 ? -30 : 10, -34, 20, 34, s < 0 ? rock2 : rock, 4); sk(x, [[s * 20, -30], [s * 18, -18], [s * 22, -6]], hot, 1.3); rb(x, s < 0 ? -33 : 8, -6, 26, 6, '#2a1c1a', 2); }
      // the boulder chest around a cracked molten core
      ell(x, 0, -60 + br * .5, 40, 30, vg(x, -90, -30, rock2, .15, -.35)); for (const [a, b, c, d] of [[-30, -74, -20, -58], [18, -82, 30, -66], [-14, -40, 6, -36], [26, -50, 36, -44]]) sk(x, [[a, b], [c, d]], '#2a1c1a', 1.4);
      ell(x, -4, -60 + br * .5, 12 + fl, 14 + fl, '#ff6a2a'); ell(x, -4, -60 + br * .5, 7, 9, '#ffd23f'); ell(x, -4, -61 + br * .5, 3, 4, '#ffffff');
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4; sk(x, [[-4 + Math.cos(a) * 12, -60 + Math.sin(a) * 14], [-4 + Math.cos(a) * (24 + (i % 3) * 5), -60 + Math.sin(a) * (22 + (i % 2) * 5)]], hot, 1.4); }
      // shoulders like hills, smoking vents
      for (const s of [-1, 1]) { ell(x, s * 38, -80 + br, 17, 14, s < 0 ? rock2 : rock); ell(x, s * 38, -88 + br, 5, 2.5, '#1a0e0c'); ell(x, s * 38, -88 + br, 3, 1.4, hot); for (let i = 0; i < 3; i++) dt2(x, s * 36 + i * 3 - 3, -92 + br - i * 2 - fl, '#ff6a2a'); }
      // the head sunk between them: furnace eyes and a grill of a mouth
      ell(x, -6, -92 + br, 13, 10, rock2); rb(x, -16, -97 + br, 8, 3, hot, 1); rb(x, -4, -97 + br, 8, 3, hot, 1); dt2(x, -14, -97 + br, '#ffffff', 3, 1); dt2(x, -2, -97 + br, '#ffffff', 3, 1); rb(x, -14, -89 + br, 14, 4, '#1a0e0c', 1); for (let i = 0; i < 4; i++) dt2(x, -13 + i * 3.6, -89 + br, hot, 2, 4);
      // arms of stacked boulders, fists to the floor
      for (const [s, c2] of [[1, rock], [-1, rock2]]) { const sx2 = s * 44, A = [[sx2, -78 + br], [sx2 + s * 9, -54 + br * .6], [sx2 + s * 13, -28]];
        sk(x, A, '#1e1412', 19); sk(x, A, c2, 14); sk(x, [[sx2 - s * 3, -74 + br], [sx2 + s * 6, -54 + br * .6], [sx2 + s * 9, -34]], shade(c2, .25), 3); sk(x, [[sx2 + s * 4, -66 + br], [sx2 + s * 9, -58], [sx2 + s * 8, -48]], hot, 1.3); ell(x, sx2 + s * 9, -54 + br * .6, 8, 6, shade(c2, -.15));
        ell(x, sx2 + s * 13, -14 + fl, 17, 14, '#1e1412'); ell(x, sx2 + s * 13, -15 + fl, 15, 12, c2); for (let i = 0; i < 4; i++) { ell(x, sx2 + s * 13 - 9 + i * 6, -25 + fl, 3.4, 3, shade(c2, .2)); dt2(x, sx2 + s * 13 - 7 + i * 6, -23 + fl, hot, 2, 2); } }
      for (let i = 0; i < 5; i++) dt2(x, -26 + i * 13, -40 + ((i + fr) % 4) * 4, '#ff6a2a', 2, 3);
    }
    else if (k === 'wyrm') {
      const ice = '#9ad8ff', deep = '#3a6a9a', belly = '#e8f8ff';
      // torn ice wings
      for (const [s, c2] of [[1, '#2a4a78'], [.7, '#3a6aa0']]) { fp(x, [[14, -50], [22 + s * 20, -104 + fl * 3], [44 + s * 30, -96 + fl * 2], [62 + s * 14, -70], [50, -60], [40, -66], [30, -52]], c2); for (const [a, b] of [[22 + s * 20, -104 + fl * 3], [44 + s * 30, -96 + fl * 2], [62 + s * 14, -70]]) sk(x, [[16, -52], [a, b]], '#c8ecff', 1.4); }
      // the coils, belly plates, icicle spikes
      for (let i = 0; i < 8; i++) { const a = i / 7, cx2 = 46 - i * 6 + Math.sin(a * 6 + fr * .3) * 4, cy2 = -12 - Math.sin(a * 3.2) * 10, r = 15 - i * .6; ell(x, cx2, cy2, r, r * .8, vg(x, cy2 - r, cy2 + r, ice, .25, -.45)); fp(x, [[cx2 - 3, cy2 - r * .7], [cx2, cy2 - r - 7], [cx2 + 3, cy2 - r * .7]], belly); }
      sk(x, [[58, -10], [70, -6], [76, -14], [72, -22 - fl * 2]], deep, 5);
      // the neck rears up, the head with its jaws open
      x.strokeStyle = '#1a3a5a'; x.lineWidth = 22; x.beginPath(); x.moveTo(8, -24); x.bezierCurveTo(0, -56, -8, -74, -30, -82 + br); x.stroke(); x.strokeStyle = vg(x, -90, -20, ice, .2, -.3); x.lineWidth = 18; x.beginPath(); x.moveTo(8, -24); x.bezierCurveTo(0, -56, -8, -74, -30, -82 + br); x.stroke();
      x.strokeStyle = belly; x.lineWidth = 5; x.beginPath(); x.moveTo(1, -24); x.bezierCurveTo(-8, -52, -14, -68, -30, -74 + br); x.stroke();
      for (let i = 0; i < 6; i++) fp(x, [[10 - i * 5, -34 - i * 8], [16 - i * 5, -44 - i * 9], [13 - i * 5, -31 - i * 8]], belly);
      ell(x, -40, -88 + br, 22, 14, '#1a3a5a'); ell(x, -40, -88 + br, 20, 12, ice); fp(x, [[-50, -96 + br], [-82, -88 + br], [-82, -82 + br], [-50, -80 + br]], ice); fp(x, [[-46, -98 + br], [-64, -95 + br], [-50, -92 + br]], '#5a8ab8');
      fp(x, [[-50, -79 + br], [-80, -74 + br + fl * 4], [-78, -66 + br + fl * 4], [-44, -72 + br]], deep); fp(x, [[-52, -78 + br], [-74, -73 + br + fl * 4], [-60, -75 + br]], '#ff6a7a');
      for (let i = 0; i < 6; i++) { fp(x, [[-80 + i * 5, -82 + br], [-78 + i * 5, -76 + br], [-76 + i * 5, -82 + br]], '#ffffff'); fp(x, [[-78 + i * 5, -70 + br + fl * 4], [-76 + i * 5, -76 + br + fl * 4], [-74 + i * 5, -70 + br + fl * 4]], '#ffffff'); }
      ell(x, -76, -89 + br, 2, 1.4, '#0a1a2a');
      for (const [a, b, c2, d] of [[-34, -94, -14, -112], [-28, -92, -4, -104], [-40, -95, -30, -114]]) fp(x, [[a, b + br], [c2, d + br], [a + 6, b + br + 2]], '#f0fbff');
      fp(x, [[-56, -96 + br], [-38, -99 + br], [-40, -94 + br], [-54, -93 + br]], '#1a3a5a'); ell(x, -47, -92 + br, 5, 3.4, '#0a1a2a'); ell(x, -48, -92 + br, 3.2, 2.2, '#7affff'); dt2(x, -49, -93 + br, '#ffffff', 2, 1);
    }
    else if (k === 'crown') {
      const hv = -6 - br, wc = FT[e.wk || 'atk'].c;
      // spectral arms behind, reaching
      for (let i = 0; i < 4; i++) { const s = i < 2 ? -1 : 1, j = i % 2, sx2 = s * 22, sy2 = -70 + j * 12 + hv, ex = s * (52 + j * 10) + Math.sin(fr * 1.6 + i) * 3, ey = -84 + j * 26 + hv + Math.cos(fr + i) * 3; sk(x, [[sx2, sy2], [(sx2 + ex) / 2, sy2 - 10], [ex, ey]], 'rgba(208,168,255,.8)', 3); for (let f = 0; f < 4; f++) sk(x, [[ex, ey], [ex + s * (4 + f), ey - 6 + f * 4]], '#efe0ff', 1.2); }
      // the robe of nothing, hemmed with runes
      const rg = x.createLinearGradient(0, -86, 0, 0); rg.addColorStop(0, '#3a1460'); rg.addColorStop(1, '#0a0614'); x.fillStyle = rg;
      x.beginPath(); x.moveTo(-24, -84 + hv); x.lineTo(24, -84 + hv); x.lineTo(42, -10 + hv); for (let i = 0; i <= 12; i++) x.lineTo(42 - i * 7, hv + ((i + fr) % 2 ? -14 : -2)); x.closePath(); x.fill();
      for (let i = 0; i < 11; i++) dt2(x, -38 + i * 7, -14 + hv - (i % 2) * 3, (i + fr) % 3 ? '#b07aff' : '#ffffff', 2);
      // an eye opening in its chest
      ell(x, 0, -48 + hv, 5, 10, '#120418'); ell(x, 0, -48 + hv, 3, 7 * (fr === 3 ? .3 : 1), '#ffd0ff'); ell(x, 0, -48 + hv, 1.6, 2.4 * (fr === 3 ? .3 : 1), '#3a0a4a');
      // the hood, its darkness, two cold eyes and the gem of its weak spot
      fp(x, [[-22, -84 + hv], [-14, -110 + hv], [0, -116 + hv], [14, -110 + hv], [22, -84 + hv]], '#2a0e46'); ell(x, -2, -92 + hv, 12, 12, '#04020a');
      dt2(x, -8, -94 + hv, '#ffffff', 3, 2); dt2(x, 2, -94 + hv, '#ffffff', 3, 2);
      ell(x, -2, -104 + hv, 4.6, 4.6, '#04020a'); ell(x, -2, -104 + hv, 3.4, 3.4, wc); dt2(x, -3, -105 + hv, '#ffffff', 1, 1);
      // the crown floats above, too big for any head
      fp(x, [[-22, -118 + hv], [-24, -134 + hv], [-14, -124 + hv], [-6, -140 + hv], [0, -126 + hv], [8, -140 + hv], [14, -124 + hv], [24, -134 + hv], [22, -118 + hv]], '#ffd23f'); rb(x, -22, -120 + hv, 44, 4, '#c88a1a'); for (const gx of [-16, -2, 12]) dt2(x, gx, -124 + hv, gx === -2 ? wc : '#ff3a3a', 3, 3);
    }
  }
  // each boss is drawn smaller or larger so it stands its BOSSH tall
  const BOSSK = { boneking: .86, mother: .98, golem: .9, wyrm: .82, crown: .7 };
  function bossSprite(e, white, fr, dn, pz = 'idle') {
    return sprite(`B|${e.k}|${fr}|${white ? 1 : 0}|${dn}|${e.wk || ''}|${pz}`, BW, BH, x => { x.translate(BW / 2, BH - 3); if (dn) { x.translate(10, 4); x.rotate(.28); } else if (pz !== 'idle' && pz !== 'land') { const m = MP[pz]; x.rotate(m[0] * .4); x.scale(1 + (m[1] - 1) * .4, 1 + (m[2] - 1) * .4); } x.scale(BOSSK[e.k], BOSSK[e.k]); bossArt(x, e, fr); }, { white });
  }
  // the dread around a boss: a slow pulse of light in its colour, and what it sheds into the air
  const BAURA = { boneking: '#b83af0', mother: '#3affb0', golem: '#ff6a2a', wyrm: '#7ad8ff', crown: '#b07aff' };
  function bossAura(e, sx, sy) { const c = BAURA[e.k] || '#ffffff', p2 = .45 + .2 * Math.sin(t * 2.2); glow(sx, sy - 48, 60, c, p2, 50); glow(sx, sy - 2, 46, c, p2 * .6, 5); }
  function bossShed(e, dt) {
    if (e.dead || R() > dt * 14) return; const c = mc(e), w = 160;
    if (e.k === 'boneking') part({ x: c.x + (R() - .5) * w, y: c.y + 60, vx: (R() - .5) * 20, vy: -40 - R() * 40, c: pick(['#b83af0', '#f0b0ff']), k: 'sq', max: 1.4, g: -10, s: R() < .3 ? 2 : 1 });
    else if (e.k === 'mother') part({ x: c.x + (R() - .5) * w * 1.4, y: c.y - 70, vx: (R() - .5) * 30, vy: 20 + R() * 20, c: pick(['#5affd0', '#c8fff0']), k: 'sq', max: 1.6, g: -4 });
    else if (e.k === 'golem') part({ x: c.x + (R() - .5) * w, y: c.y - 120, vx: (R() - .5) * 30, vy: -60 - R() * 60, k: R() < .6 ? 'flame' : 'sq', c: '#4a3a3a', max: 1, g: -20, s: 2 });
    else if (e.k === 'wyrm') part({ x: c.x - 250, y: c.y - 110 + (R() - .5) * 20, vx: -120 - R() * 100, vy: (R() - .5) * 30, c: pick(['#ffffff', '#9ad8ff']), k: R() < .4 ? 'shard' : 'sq', max: .8, g: 20 });
    else if (e.k === 'crown') part({ x: c.x + (R() - .5) * w * 1.5, y: c.y + (R() - .5) * 200, vx: 0, vy: -20, c: pick(['#b07aff', '#ffffff', '#3a1460']), k: R() < .3 ? 'star' : 'sq', max: 1.2, g: 0 });
  }
