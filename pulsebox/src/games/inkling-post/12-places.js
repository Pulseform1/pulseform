  /* ---------- the districts. Each: a deep night colour, a tune, four waves, the boss's letter, and a painting ---------- */
  // wave: n creatures, lo-hi letters in a word, fams the families it draws on, kinds of creature, live how many at once
  const PLACES = [
    { id: 'harbour', n: 'The Harbour', sub: 'A letter to a brother at sea', night: [.03, .06, .17], key: 0, fams: ['sea', 'sky', 'fire', 'beasts', 'heart'],
      waves: [
        { n: 12, lo: 3, hi: 4, live: 2, kinds: ['env'], fams: ['sea', 'sky'], note: 'The letters have come loose. Type their words.' },
        { n: 20, lo: 3, hi: 6, live: 3, kinds: ['env', 'bird'], fams: ['sea', 'sky', 'beasts'], note: 'Longer words burst wider, and catch the others.' },
        { n: 26, lo: 4, hi: 7, live: 4, kinds: ['env', 'bird', 'parcel'], fams: ['sea', 'fire', 'beasts', 'storm'], note: 'Two different families close together will blend.' },
        { n: 32, lo: 4, hi: 11, live: 5, kinds: ['env', 'bird', 'parcel', 'gold'], note: 'The whole harbour is waking up.' },
      ],
      boss: { n: 'The Letter to Tom', to: 'To Tom, wherever the sea has put you', lines: ['dear tom your boat still floats', 'i painted it blue again this spring', 'i said i hoped you never came back', 'it was the worst thing i ever said', 'the sea was rough and i was afraid', 'i light the harbour lantern every night', 'come home little brother i am sorry'] },
      end: 'Three weeks later, a small blue boat came round the lighthouse.', paint: paintHarbour },
  ];
  // coming next, shown on the map as blank paper
  const LATER = ['The Garden', 'The Railway', 'The School', 'The Observatory', 'The Theatre', 'The Mountain', 'Your Street'];

  /* the paintings are drawn once, on a canvas a little larger than the screen (x -240 to 1520, y -140 to 860) */
  const PW = 1760, PH = 1000;
  function rngOf(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  // a loose wash: a shape filled many times, a little different each time, the way watercolour builds up
  function wash(g, pts, col, a, r, n = 7, wob = 9) { for (let i = 0; i < n; i++) { g.fillStyle = css(col.map(v => cl(v + (r() - .5) * .07, 0, 1)), a); g.beginPath(); pts.forEach(([x, y], k) => { const X = x + (r() - .5) * wob, Y = y + (r() - .5) * wob; k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); g.fill(); } }
  function paintHarbour() {
    const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d'), r = rngOf(77); g.translate(240, 140);
    // the sky: a warm evening into deep blue, with clouds lit from below
    const sk = g.createLinearGradient(0, -140, 0, 430); [[0, '#2f5fae'], [.3, '#5a8fd0'], [.55, '#a9bfe0'], [.74, '#ffc9a0'], [.9, '#ffb07a'], [1, '#ffd9a0']].forEach(([k, v]) => sk.addColorStop(k, v)); g.fillStyle = sk; g.fillRect(-240, -140, PW, 580);
    const sun = g.createRadialGradient(905, 392, 6, 905, 392, 330); sun.addColorStop(0, 'rgba(255,250,215,1)'); sun.addColorStop(.12, 'rgba(255,232,160,.95)'); sun.addColorStop(.4, 'rgba(255,186,120,.4)'); sun.addColorStop(1, 'rgba(255,170,120,0)'); g.fillStyle = sun; g.fillRect(-240, -140, PW, 580);
    for (let i = 0; i < 26; i++) { const x = -220 + r() * 1700, y = -90 + r() * 350, w = 80 + r() * 200; for (let k = 0; k < 22; k++) { const t = r() * 2 - 1, X = x + t * w, Y = y + (r() - .5) * 26 * (1 - t * t), q = (1 - Math.abs(t)) * (18 + r() * 34) + 6; g.fillStyle = r() < .5 ? css([1, .9 - y / 1500, .82 + r() * .12], .09) : css([.62, .6, .82], .06); g.beginPath(); g.ellipse(X, Y, q * 1.7, q * .7, 0, 0, TAU); g.fill(); } }
    // far hills, softer the further they are
    [[330, '#8fa3cf', 60, .16], [362, '#6d88b8', 46, .2], [392, '#4d7196', 34, .26]].forEach(([y, col, h, a], j) => { const pts = [[-240, 440]]; for (let x = -240; x <= 1520; x += 40) pts.push([x, y - h * (.5 + .5 * Math.sin(x * .006 * (j + 1) + j * 2.2)) - r() * 10 - (x < 420 ? (420 - x) * .1 : 0)]); pts.push([1520, 440]); wash(g, pts, hex(col), a, r, 9, 10); });
    // the sea with the sun's road on it
    const se = g.createLinearGradient(0, 420, 0, 860); [[0, '#ffcf9c'], [.08, '#7fb6cf'], [.35, '#2f86b0'], [.7, '#1a5f93'], [1, '#123f70']].forEach(([k, v]) => se.addColorStop(k, v)); g.fillStyle = se; g.fillRect(-240, 420, PW, 440);
    for (let i = 0; i < 1500; i++) { const k = Math.pow(r(), 1.5), y = 424 + k * 430, x = -240 + r() * PW, w = 8 + k * 90 * r(); g.strokeStyle = r() < .5 ? `rgba(190,240,245,${.08 + r() * .22})` : `rgba(10,50,110,${.05 + r() * .16})`; g.lineWidth = .8 + k * 3.2 * r(); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 2 - k * 7, x + w, y); g.stroke(); }
    for (let i = 0; i < 420; i++) { const k = r(), y = 424 + k * 300, w = 12 + k * 46; g.strokeStyle = `rgba(255,${225 + r() * 30 | 0},${160 + r() * 60 | 0},${.5 * (1 - k * .8)})`; g.lineWidth = 1 + k * 3; const x = 905 + (r() - .5) * (40 + k * 230); g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke(); }
    // the headland and the lighthouse
    wash(g, [[1090, 436], [1130, 398], [1190, 372], [1260, 352], [1360, 344], [1520, 330], [1520, 520], [1330, 500], [1220, 470], [1130, 456]], hex('#3f6d58'), .3, r, 9, 9); wash(g, [[1090, 440], [1180, 428], [1300, 446], [1520, 452], [1520, 540], [1330, 520], [1200, 482]], hex('#6d5a52'), .3, r, 8, 10);
    for (let i = 0; i < 260; i++) { const x = 1150 + r() * 370, y = 350 + r() * 90 + (1500 - x) * .06; g.fillStyle = css([.25 + r() * .3, .5 + r() * .25, .3 + r() * .1], .35); g.beginPath(); g.ellipse(x, y, 4 + r() * 12, 3 + r() * 6, 0, 0, TAU); g.fill(); }
    { const X = 1240, B = 366, H = 226; g.save(); const lg = g.createLinearGradient(X - 32, 0, X + 32, 0); lg.addColorStop(0, '#fff6e6'); lg.addColorStop(.55, '#f3ddcb'); lg.addColorStop(1, '#b89aa0'); g.fillStyle = lg; g.beginPath(); g.moveTo(X - 31, B); g.lineTo(X - 19, B - H); g.lineTo(X + 19, B - H); g.lineTo(X + 31, B); g.fill(); g.save(); g.clip(); g.fillStyle = '#d9563f'; for (const k of [0, 2, 4]) { g.beginPath(); g.moveTo(X - 40, B - k * 46 - 6); g.lineTo(X + 40, B - k * 46 - 18); g.lineTo(X + 40, B - k * 46 - 58); g.lineTo(X - 40, B - k * 46 - 46); g.fill(); } g.fillStyle = 'rgba(60,30,70,.22)'; g.fillRect(X + 6, B - H, 40, H); g.restore();
      g.fillStyle = '#3b4468'; g.fillRect(X - 27, B - H - 7, 54, 8); g.fillStyle = '#ffe9a0'; g.fillRect(X - 13, B - H - 35, 26, 29); g.fillStyle = '#3b4468'; g.fillRect(X - 1.5, B - H - 35, 3, 29); g.fillStyle = '#b8402f'; g.beginPath(); g.moveTo(X - 21, B - H - 34); g.quadraticCurveTo(X, B - H - 68, X + 21, B - H - 34); g.fill(); const gl = g.createRadialGradient(X, B - H - 20, 4, X, B - H - 20, 120); gl.addColorStop(0, 'rgba(255,240,170,.9)'); gl.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = gl; g.fillRect(X - 120, B - H - 140, 240, 240); g.fillStyle = '#4b5a86'; for (const y of [60, 120, 176]) { rr(g, X - 5, B - y - 8, 10, 15, 5); g.fill(); } g.restore(); }
    // the harbour town on the left: a crowd of small bright houses climbing the hill
    wash(g, [[-240, 470], [-240, 250], [-60, 268], [90, 306], [220, 352], [330, 404], [392, 448]], hex('#56795f'), .3, r, 9, 10);
    const cols = ['#f4a26b', '#f7cf7a', '#e87f6d', '#8fc6c9', '#f6e3c8', '#b7a3d6', '#f3b6b0', '#7fa9d4']; const hs = []; for (let i = 0; i < 46; i++) { const x = -235 + r() * 560, k = r(); hs.push([x, 292 + (x + 240) * .27 + k * (150 - (x + 240) * .2), 34 + r() * 24]); } hs.sort((a, b) => a[1] - b[1]);
    for (const [x, y, w] of hs) { const h = w * (1 + r() * .5), col = pickR(cols, r); g.fillStyle = col; g.fillRect(x, y - h, w, h); g.fillStyle = 'rgba(50,30,80,.2)'; g.fillRect(x + w * .66, y - h, w * .34, h); g.fillStyle = r() < .5 ? '#a5503f' : '#6b5478'; g.beginPath(); g.moveTo(x - 4, y - h + 1); g.lineTo(x + w / 2, y - h - w * .5); g.lineTo(x + w + 4, y - h + 1); g.fill(); for (let q = 0; q < 2; q++) for (let v = 0; v < Math.floor(h / 22); v++) { g.fillStyle = r() < .6 ? '#ffe7a0' : '#4c5a80'; g.fillRect(x + w * (.18 + q * .42), y - h + 9 + v * 20, w * .19, 10); } }
    // the quay, its posts, and boats at rest
    g.fillStyle = '#8d7566'; g.beginPath(); g.moveTo(-240, 470); g.lineTo(400, 456); g.lineTo(470, 476); g.lineTo(440, 500); g.lineTo(-240, 540); g.fill(); g.fillStyle = 'rgba(50,30,60,.35)'; g.beginPath(); g.moveTo(-240, 512); g.lineTo(456, 482); g.lineTo(440, 508); g.lineTo(-240, 556); g.fill(); for (let x = -220; x < 440; x += 44) { g.fillStyle = '#594544'; g.fillRect(x, 500 - x * .05, 8, 46); }
    const boat = (x, y, s, hull, sail, sail2) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = 'rgba(10,40,80,.3)'; g.beginPath(); g.ellipse(0, 18, 74, 10, 0, 0, TAU); g.fill(); g.fillStyle = hull; g.beginPath(); g.moveTo(-68, -12); g.quadraticCurveTo(0, 8, 74, -18); g.quadraticCurveTo(56, 22, 34, 22); g.lineTo(-40, 22); g.quadraticCurveTo(-60, 14, -68, -12); g.fill(); g.strokeStyle = '#fff3dc'; g.lineWidth = 3; g.beginPath(); g.moveTo(-66, -8); g.quadraticCurveTo(0, 12, 71, -13); g.stroke(); g.strokeStyle = '#5b4038'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -134); g.stroke(); g.fillStyle = sail; g.beginPath(); g.moveTo(5, -130); g.quadraticCurveTo(62, -70, 60, -20); g.lineTo(5, -14); g.fill(); g.fillStyle = sail2; g.beginPath(); g.moveTo(-5, -118); g.quadraticCurveTo(-36, -60, -48, -22); g.lineTo(-5, -14); g.fill(); g.restore(); };
    boat(640, 462, .42, '#3b5a86', '#fff4e0', '#ffd9b0'); boat(1010, 470, .5, '#7a4a5e', '#ffe3c2', '#f7b08a'); boat(330, 560, .95, '#d9603f', '#fff1d8', '#ffc98a'); boat(1080, 640, 1.35, '#2f6fae', '#fffaf0', '#cfe9ff'); boat(120, 660, 1.1, '#3f8f7a', '#ffeecb', '#f9b98a');
    // gulls, and the near water's light
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3.4; for (const [x, y, s] of [[520, 180, 1], [580, 150, .7], [700, 210, .8], [470, 236, .6], [800, 120, .9], [990, 190, .7]]) { g.beginPath(); g.moveTo(x - 20 * s, y - 5 * s); g.quadraticCurveTo(x - 9 * s, y - 13 * s, x, y); g.quadraticCurveTo(x + 9 * s, y - 13 * s, x + 20 * s, y - 5 * s); g.stroke(); }
    for (let i = 0; i < 260; i++) { const x = -240 + r() * PW, y = 640 + r() * 220; g.fillStyle = `rgba(210,250,255,${.1 + r() * .3})`; g.beginPath(); g.ellipse(x, y, 5 + r() * 22, 1.5 + r() * 2.5, 0, 0, TAU); g.fill(); }
    return c;
  }
  const pickR = (a, r) => a[Math.floor(r() * a.length)];
