  /* ================= DEAD HIGHWAY: the 3D world =================
     Its own scene, built the first time the mode opens (nothing here loads in the other modes): an endless highway made
     of procedural strips (each prop's spot along the road is hashed from its index, so the road recycles itself forever
     with no state), ten environments that recolour and restock it, weather, the fortress (rebuilt from the save whenever
     it changes: deck, hull, wheels, cab, plow, flag, smokestacks, lights and every piece of equipment), the zombies (the
     city's own bodies, drawn into our pools) and the effects. Units: one construction cell is DH_CS (2) units; a zombie
     is about 2.5 tall. The fortress stays near the origin facing -z and the road slides under it. */
  const DHW = { on: false, init: false, sc: null, cam: null, M: {}, G: {}, fort: null, fortV: -1, env: null, envK: '', strips: [], fx: [], pools: {}, wx: null, cam0: null, t: 0, lastR: 0, sky: null };
  const DH_RW = 30;              // half the width of the road, wall to wall
  const DH_VIEW0 = -330, DH_VIEW1 = 70;   // the stretch of road that exists (ahead, behind)
  const dhHash = (k, s) => { let h = (k | 0) * 374761393 + (s | 0) * 668265263; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const dhMix = (a, b, t) => { const A = col(a), B = col(b); return '#' + new THREE.Color(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t).getHexString(); };

  /* ---------- tiny geometry helpers into a GB (75-gfx.js): boxes, cylinders, spheres, rings ---------- */
  const dB = (b, cx, cy, cz, w, h, d, c, top) => b.box(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2, c, top ? { top } : null);
  function dR(b, cx, cy, cz, w, h, d, c, rx, ry, rz) { const g = new THREE.BoxGeometry(w, h, d); b.geo(g, M4(cx, cy, cz, rx || 0, ry || 0, rz || 0), c); g.dispose(); }
  function dC(b, x, y, z, r, h, c, rx, rz, seg, r2, ry) { const g = new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg || 10); b.geo(g, M4(x, y, z, rx || 0, ry || 0, rz || 0), c); g.dispose(); }
  function dS(b, x, y, z, r, c, sx, sy, sz, seg) { const g = new THREE.SphereGeometry(r, seg || 8, Math.max(4, (seg || 8) * .7 | 0)); b.geo(g, M4(x, y, z, 0, 0, 0, sx || 1, sy || 1, sz || 1), c); g.dispose(); }
  function dT(b, x, y, z, R, t, c, rx, ry, seg, arc) { const g = new THREE.TorusGeometry(R, t, 6, seg || 14, arc || TAU); b.geo(g, M4(x, y, z, rx || 0, ry || 0, 0), c); g.dispose(); }
  function dK(b, x, y, z, r, h, c, seg, ry) { const g = new THREE.ConeGeometry(r, h, seg || 8); b.geo(g, M4(x, y, z, 0, ry || 0, 0), c); g.dispose(); }

  /* ---------- materials and textures ---------- */
  function dhwMats() {
    const M = DHW.M;
    M.v = toon(0xffffff, { vertexColors: true });
    M.road = lam(0xffffff, { map: dhwRoadTex() });
    M.ground = lam(0x5d5a4e);
    M.deck = toon(0xffffff, { map: null, vertexColors: true });
    M.bulb = basic(0xffffff, { vertexColors: true });
    M.glow = basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: false });
    M.add = basic(0xffffff, { transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending });
    M.puff = toon(0xffffff);
    M.metal = toon(0x9aa3ad);
    // the fortress and its equipment: lit metal with a sheen (the road and the world stay painted)
    M.hull = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, shininess: 26, specular: 0x2c2c2c });
    M.ol = outlineMat(.06);
    M.flag = toon(0xffffff, { side: THREE.DoubleSide, map: dhwFlagTex(), alphaTest: .5 });
    M.dome = basic(0x7fd0ff, { transparent: true, opacity: .0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    M.win = basic(0xffd27a);
  }
  /* the road surface: one long picture (DH_RL of road) made of stretches of different age, so the road never looks
     like the same bit over and over: old cracked asphalt, fresh black overlay, concrete slabs with joints, patched and
     potholed lengths, skid marks, oil, painted arrows and worn-away lane lines */
  const DH_RL = 240;
  function dhwRoadTex() {
    let sd = 91; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, RR = (a, b) => a + R() * (b - a);
    const t = canvasTex(256, 2048, (g, w, h) => {
      const lane = w / 6, sec = [];
      for (let y = 0; y < h;) { const L = Math.round(RR(170, 420)); sec.push({ y, h: Math.min(L, h - y), k: ['old', 'fresh', 'slab', 'patchy', 'old', 'worn'][Math.floor(R() * 6)] }); y += L; }
      sec[sec.length - 1].k = sec[0].k === 'slab' ? 'old' : sec[sec.length - 1].k;
      for (const S of sec) {
        const base = S.k === 'fresh' ? 112 : S.k === 'slab' ? 158 : S.k === 'worn' ? 150 : 138;
        g.fillStyle = `rgb(${base},${base},${base + 4})`; g.fillRect(0, S.y, w, S.h);
        // grain
        for (let i = 0; i < S.h * 4; i++) { const v = base - 30 + Math.random() * 60 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.3)`; g.fillRect(Math.random() * w, S.y + Math.random() * S.h, 2, 2); }
        // big soft stains (wear in the wheel tracks, tar bleeding)
        for (let i = 0; i < S.h / 40; i++) { g.fillStyle = `rgba(40,40,44,${RR(.06, .18)})`; g.beginPath(); g.ellipse(RR(0, w), S.y + RR(0, S.h), RR(8, 26), RR(20, 60), 0, 0, TAU); g.fill(); }
        if (S.k === 'slab') {   // concrete: joints across every slab and along the lanes, the odd cracked or sunken slab
          g.strokeStyle = 'rgba(60,60,64,.7)'; g.lineWidth = 2;
          for (let y = S.y; y < S.y + S.h; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
            for (let l = 0; l < 6; l++) if (R() < .14) { g.fillStyle = `rgba(70,70,74,${RR(.15, .35)})`; g.fillRect(l * lane + 1, y + 1, lane - 2, Math.min(51, S.y + S.h - y - 1)); } }
          for (let l = 1; l < 6; l++) { g.beginPath(); g.moveTo(l * lane, S.y); g.lineTo(l * lane, S.y + S.h); g.stroke(); }
        }
        if (S.k === 'patchy' || S.k === 'old') for (let i = 0; i < (S.k === 'patchy' ? S.h / 50 : S.h / 160); i++) {   // patches of newer asphalt
          const pw = lane * RR(.8, 2.4), ph = RR(20, 70), px = Math.floor(R() * 6) * lane + RR(-6, 6), py = S.y + RR(0, S.h - ph);
          g.fillStyle = `rgba(70,70,74,${RR(.55, .8)})`; g.fillRect(px, py, pw, ph); g.strokeStyle = 'rgba(30,30,34,.6)'; g.lineWidth = 1.5; g.strokeRect(px, py, pw, ph);
        }
        // potholes: a dark hole with a lighter broken rim
        for (let i = 0; i < (S.k === 'patchy' || S.k === 'worn' ? S.h / 70 : S.h / 220); i++) { const x = RR(10, w - 10), y = S.y + RR(10, S.h - 10), r = RR(5, 13);
          g.fillStyle = 'rgba(190,190,194,.5)'; g.beginPath(); g.ellipse(x, y, r + 3, r * 1.3 + 3, RR(0, 3), 0, TAU); g.fill();
          g.fillStyle = 'rgba(30,30,34,.9)'; g.beginPath(); g.ellipse(x, y, r, r * 1.3, RR(0, 3), 0, TAU); g.fill(); g.fillStyle = 'rgba(70,90,110,.5)'; g.beginPath(); g.ellipse(x - 1, y - 1, r * .5, r * .6, 0, 0, TAU); g.fill(); }
        // cracks (alligator cracking on the old and worn lengths)
        g.strokeStyle = 'rgba(25,25,28,.75)'; g.lineWidth = 1.5;
        for (let i = 0; i < (S.k === 'fresh' ? S.h / 160 : S.k === 'worn' || S.k === 'old' ? S.h / 18 : S.h / 40); i++) { let x = RR(0, w), y = S.y + RR(0, S.h); g.beginPath(); g.moveTo(x, y);
          for (let k = 0; k < 7; k++) { x += (R() - .5) * 30; y += R() * 22; g.lineTo(x, y); } g.stroke();
          if (S.k !== 'fresh' && R() < .4) { g.fillStyle = 'rgba(80,120,50,.75)'; for (let k = 0; k < 5; k++) g.fillRect(x + (R() - .5) * 8, y + (R() - .5) * 8, 2, 4); } }
        // skid marks and oil
        for (let i = 0; i < S.h / 260; i++) { const x = RR(20, w - 40), y = S.y + RR(0, S.h - 120), bend = RR(-30, 30); g.strokeStyle = 'rgba(20,20,22,.45)'; g.lineWidth = 4;
          for (const o of [0, 14]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + bend * .3, y + 60, x + o + bend, y + 120); g.stroke(); } }
        for (let i = 0; i < S.h / 300; i++) { const x = RR(20, w - 20), y = S.y + RR(10, S.h - 10); g.fillStyle = 'rgba(20,18,26,.55)'; g.beginPath(); g.ellipse(x, y, RR(6, 14), RR(10, 22), RR(0, 3), 0, TAU); g.fill();
          g.fillStyle = 'rgba(120,90,160,.18)'; g.beginPath(); g.ellipse(x - 2, y - 3, 4, 7, 0, 0, TAU); g.fill(); }
        // the lines: solid edges, dashes between the lanes; worn stretches lose most of their paint
        const fade = S.k === 'worn' ? .25 : S.k === 'fresh' ? 1 : .8;
        g.fillStyle = `rgba(235,225,190,${.85 * fade})`; g.fillRect(8, S.y, 5, S.h); g.fillRect(w - 13, S.y, 5, S.h);
        for (let l = 1; l < 6; l++) { const x = l * lane - 2; for (let y = S.y - (S.y % 64); y < S.y + S.h; y += 64) if (y >= S.y && R() > (S.k === 'worn' ? .5 : .12)) { g.fillStyle = `rgba(240,240,235,${(.45 + R() * .4) * fade})`; g.fillRect(x, y, 4, Math.min(34, S.y + S.h - y)); } }
        // a painted arrow in a lane now and then
        if (R() < .5 && S.h > 200) { const x = (Math.floor(R() * 6) + .5) * lane, y = S.y + RR(40, S.h - 80); g.fillStyle = `rgba(240,240,232,${.7 * fade})`;
          g.fillRect(x - 3, y + 14, 6, 34); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 11, y + 16); g.lineTo(x - 11, y + 16); g.closePath(); g.fill(); }
        // a soft seam where one stretch meets the next
        g.fillStyle = 'rgba(40,40,44,.35)'; g.fillRect(0, S.y, w, 3);
      }
    }, true);
    t.repeat.set(1, 3); return t;
  }
  // a ragged flag: torn edge cut out with alpha
  function dhwFlagTex() {
    return canvasTex(128, 80, (g, w, h) => {
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * .85, 0);
      for (let y = 0; y <= h; y += 8) g.lineTo(w * (.72 + Math.random() * .28), y);
      g.lineTo(0, h); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(20 + Math.random() * 80, Math.random() * h, 2 + Math.random() * 4, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 22, w, 6);
    });
  }
  const DH_DECKTEX = {};
  // the deck: one picture covers a 2×2-cell steel panel and repeats seamlessly across the deck (world-placed, so panels
  // run across cells instead of every cell being its own framed tile): tread or planks or grating, welded seams with a
  // bevel, rivets along them, scuffs and scratches where boots go, grime in the corners and a little rust round the rivets
  /* soft spots and edge shading drawn as a few flat, stepped layers instead of canvas gradients: Safari dithers faint
     gradients with coloured noise, which showed up as rainbow speckles on the deck on iPhones */
  function dhSoft(g, x, y, r, rgb, a) { for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${rgb},${(a * .32).toFixed(3)})`; g.beginPath(); g.arc(x, y, r * (1 - i * .22), 0, TAU); g.fill(); } }
  function dhEdge(g, w, h, d, rgb, a) { for (let i = 0; i < 6; i++) { const k = d * (1 - i / 6); g.fillStyle = `rgba(${rgb},${(a / 6).toFixed(3)})`; g.fillRect(0, 0, w, k); g.fillRect(0, h - k, w, k); g.fillRect(0, 0, k, h); g.fillRect(w - k, 0, k, h); } }
  function dhwDeckTex(kind) {
    if (DH_DECKTEX[kind]) return DH_DECKTEX[kind];
    return DH_DECKTEX[kind] = canvasTex(256, 256, (g, w, h) => {
      let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
      const base = { plate: '#868b92', wood: '#86663f', grate: '#4c5056', brass: '#b28c3c', conc: '#97948c', map: '#c8b88a', snow: '#e8eef6', stone: '#76727a' }[kind] || '#868b92', metal = kind === 'plate' || kind === 'brass' || kind === 'grate';
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      // a soft mottle so the panel is never one flat colour
      for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, r = 10 + R() * 30; dhSoft(g, x, y, r, R() < .5 ? '255,255,255' : '0,0,0', R() < .5 ? .05 : .06); }
      if (kind === 'plate' || kind === 'brass') {   // diamond tread: each raised bar lit on one side, shadowed on the other
        for (let y = 8; y < h; y += 16) for (let x = ((y / 16) & 1) * 10 + 5; x < w; x += 20) for (const [a, k] of [[.78, 1], [-.78, 0]]) { if (((x / 20 | 0) + (y / 16 | 0) + k) & 1) continue;
          g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-5, 0, 10, 2.4); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-5, -1.6, 10, 2); g.restore(); } }
      else if (kind === 'wood') { for (let x = 0; x < w; x += 32) { g.fillStyle = `rgba(${R() < .5 ? '255,235,200' : '40,25,10'},${.04 + R() * .08})`; g.fillRect(x, 0, 32, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(x + 2, 0, 1, h); }
        g.strokeStyle = 'rgba(50,30,12,.18)'; g.lineWidth = 1; for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R() * 4 - 2, y + 12, x + R() * 2 - 1, y + 26 + R() * 20); g.stroke(); }
        for (let x = 16; x < w; x += 32) for (const y of [10, 118, 138, 246]) { g.fillStyle = '#3a3a3e'; g.beginPath(); g.arc(x, y, 2.2, 0, TAU); g.fill(); } }
      else if (kind === 'grate') { for (let i = 0; i <= w; i += 16) { g.fillStyle = 'rgba(15,16,18,.65)'; g.fillRect(i + 3, 0, 10, h); } for (let i = 0; i <= h; i += 16) { g.fillStyle = 'rgba(170,176,184,.55)'; g.fillRect(0, i, w, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i + 3, w, 1.5); }
        for (let i = 0; i <= w; i += 16) { g.fillStyle = 'rgba(190,196,204,.5)'; g.fillRect(i, 0, 3, h); } }
      else if (kind === 'map') { g.strokeStyle = 'rgba(90,70,40,.35)'; g.lineWidth = 1.5; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
        g.strokeStyle = '#b83a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 180); g.bezierCurveTo(70, 120, 150, 230, 256, 150); g.stroke(); g.strokeStyle = '#3a6a9a'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 0); g.bezierCurveTo(90, 90, 40, 160, 120, 256); g.stroke(); }
      else if (kind === 'snow') { for (let i = 0; i < 40; i++) dhSoft(g, R() * w, R() * h, 8 + R() * 26, '120,160,210', .2);
        for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.4 + R() * .6})`; g.fillRect(R() * w, R() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(110,140,180,.25)'; g.lineWidth = 7; g.beginPath(); g.moveTo(60, 0); g.lineTo(70, h); g.moveTo(190, 0); g.lineTo(180, h); g.stroke(); }
      else if (kind === 'stone') { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = c * 64 + (r & 1) * 32, y = r * 64, sh = R() * .14 - .07; g.fillStyle = sh > 0 ? `rgba(255,255,255,${sh})` : `rgba(0,0,0,${-sh})`; g.fillRect(x + 3, y + 3, 58, 58); if (x + 64 > w) g.fillRect(x - w + 3, y + 3, 58, 58);
          g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, y + 3, 58, 2); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 3, y + 59, 58, 2); }
        g.fillStyle = 'rgba(20,18,22,.7)'; for (let r = 0; r <= 4; r++) g.fillRect(0, r * 64 - 2, w, 4); for (let r = 0; r < 4; r++) for (let c = 0; c <= 4; c++) g.fillRect(c * 64 + (r & 1) * 32 - 2, r * 64, 4, 64);
        g.strokeStyle = 'rgba(200,160,60,.35)'; g.lineWidth = 2; g.strokeRect(96, 96, 64, 64); }
      else { for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(0,0,0,${R() * .15})`; g.fillRect(R() * w, R() * h, 1.5, 1.5); } g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 127, w, 2); g.fillRect(127, 0, 2, h); }
      // scuffs and scratches (bright where the paint is worn to bare metal)
      for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, a = R() * TAU, L = 6 + R() * 26; g.strokeStyle = metal ? `rgba(225,230,236,${.12 + R() * .18})` : `rgba(255,240,215,${.08 + R() * .1})`; g.lineWidth = R() < .7 ? 1 : 1.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
      // grime toward the panel's edges, the darkest in the corners
      dhEdge(g, w, h, 22, '25,20,15', .3);
      // rust: soft orange-brown blooms, kept off the edges so the panel repeats cleanly
      if (kind !== 'map' && kind !== 'snow' && kind !== 'stone') for (let i = 0; i < 5; i++) { const x = 20 + R() * (w - 40), y = 20 + R() * (h - 40), r = 6 + R() * 14; dhSoft(g, x, y, r, '130,66,28', .34); }
      // the welded seam round the panel: a dark groove with a lit lip on one side (drawn at both edges so it repeats)
      if (kind !== 'map') { g.fillStyle = 'rgba(18,18,22,.75)'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(w - 2, 0, 2, h);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(2, 2, w - 4, 1.5); g.fillRect(2, 2, 1.5, h - 4); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(2, h - 3.5, w - 4, 1.5); g.fillRect(w - 3.5, 2, 1.5, h - 4); }
      // rivets along the seams
      if (metal || kind === 'conc') for (let i = 12; i < w; i += 30) for (const [x, y] of [[i, 8], [i, h - 8], [8, i], [w - 8, i]]) { g.fillStyle = '#2c2f35'; g.beginPath(); g.arc(x, y, 3.1, 0, TAU); g.fill(); g.fillStyle = '#7d838b'; g.beginPath(); g.arc(x - .3, y - .3, 2.3, 0, TAU); g.fill(); g.fillStyle = '#e6e9ee'; g.beginPath(); g.arc(x - .9, y - .9, .9, 0, TAU); g.fill();
        if (R() < .3) dhSoft(g, x, y + 3, 7, '130,64,26', .36); }
    }, true);
  }

  function dhLampBase(b) { dB(b, 0, .25, 0, .8, .5, .8, '#9a978e'); dB(b, 0, .53, 0, .66, .06, .66, '#aeaba2'); for (const [x, z] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) dC(b, x, .6, z, .05, .1, '#4e535a', 0, 0, 6); dB(b, .1, .2, .41, .5, .25, .02, '#7a776f'); }
  /* ---------- the props (each one built once, drawn as instances) ---------- */
  const DH_PROP = {
    wall(b) { dB(b, 0, 2.6, 0, .9, 5.2, 8, '#c9c6bd', '#d8d5cc'); dB(b, -.55, .45, 0, .3, .9, 8, '#b5b2a9'); for (const z of [-4, 0]) dB(b, 0, 2.6, z, 1, 5.4, .12, '#a5a29a'); dB(b, -.48, 3.8, 0, .06, .4, 7.6, '#8c8a83'); },
    wallB(b) { dB(b, 0, 1.4, -2.3, .9, 2.8, 3.4, '#c9c6bd', '#d8d5cc'); dB(b, 0, 2.6, 2.3, .9, 5.2, 3.4, '#c9c6bd', '#d8d5cc'); dB(b, 0, .4, 0, 1.4, .8, 2.4, '#a8a59c');
      for (let i = 0; i < 4; i++) dR(b, 0, 3 + i * .3, -.5 + i * .4, .08, 1.6, .08, '#7a4a2a', .5 - i * .25, 0, .3); dR(b, .6, .3, -1, 1.2, .6, .9, '#b5b2a9', .3, .6, .2); },
    barrier(b) { dB(b, 0, .25, 0, 1.3, .5, 3.6, '#b9b4a8'); dB(b, 0, .75, 0, .8, .5, 3.6, '#c5c0b3'); dB(b, 0, 1.1, 0, .5, .25, 3.6, '#cbc6b9'); for (const z of [-1.2, 0, 1.2]) dB(b, 0, .75, z, .82, .14, .5, '#c8642a'); },
    // a street lamp: a concrete footing with bolts, a tapered steel pole with collars and an access hatch, a curved arm
    // and a cobra-head lamp with a lit glass lens (its light at x 1.9, y 7.75: the night glow and the pool sit there)
    lamp(b) { dhLampBase(b); dC(b, 0, 3.9, 0, .2, 7.2, '#7a8088', 0, 0, 10, .12); for (const y of [.75, 3.2, 7.45]) dC(b, 0, y, 0, y > 7 ? .16 : .24, .16, '#4e535a', 0, 0, 10);
      dB(b, .2, 1.6, 0, .04, .5, .22, '#4e535a'); dB(b, .23, 1.6, 0, .02, .36, .14, '#7a6a5a');
      dT(b, .55, 7.45, 0, .55, .075, '#7a8088', 0, Math.PI, 10, Math.PI / 2); dR(b, .98, 8, 0, .9, .14, .14, '#7a8088');
      dS(b, 1.95, 7.88, 0, .5, '#4a4f56', 1.5, .5, .8, 10); dB(b, 1.55, 7.9, 0, .4, .16, .3, '#3a3d44'); dS(b, 2, 7.72, 0, .38, '#fff2c8', 1.35, .28, .7, 10); dB(b, 2.55, 7.86, 0, .12, .1, .2, '#3a3d44'); dC(b, 1.95, 8.15, 0, .06, .1, '#c8302a', 0, 0, 6); },
    // a broken one: bent over, the head hanging by its wires, the glass gone
    lampB(b) { dhLampBase(b); dC(b, 0, 2.1, 0, .2, 3.8, '#6a7078', 0, 0, 10, .15); dC(b, 0, .75, 0, .24, .16, '#4e535a', 0, 0, 10); dB(b, .2, 1.6, 0, .04, .5, .22, '#4e535a');
      dR(b, .55, 4.55, 0, .15, 1.6, .15, '#6a7078', 0, 0, -.62); dR(b, 1.35, 5.05, 0, .13, 1.1, .13, '#6a7078', 0, 0, -1.25); dS(b, 1.95, 4.95, 0, .45, '#4a4f56', 1.4, .5, .8, 10); dS(b, 2, 4.82, 0, .34, '#2a2c30', 1.2, .25, .65, 8);
      dC(b, 1.9, 4.35, .08, .02, 1.1, '#1c1d21', .2, 0, 4); dC(b, 2.05, 4.45, -.06, .02, .9, '#1c1d21', -.15, 0, 4); dR(b, -.3, .08, .5, .5, .06, .3, '#e8e4da', 0, .5, 0); dR(b, .4, .05, -.5, .3, .05, .25, '#c8c4b8', 0, 1.2, 0); },
    gantry(b) { for (const x of [-DH_RW - .5, DH_RW + .5]) { dB(b, x, 5, 0, .5, 10, .5, '#6b7078'); } dB(b, 0, 9.6, 0, DH_RW * 2 + 2, .4, .4, '#6b7078'); dB(b, 0, 9.1, 0, DH_RW * 2 + 2, .2, .2, '#6b7078');
      dB(b, -9, 9.4, .3, 9, 3, .2, '#2f6b44'); dB(b, 7, 9.2, .3, 7, 2.6, .2, '#2f6b44'); for (const x of [-12, -9, -6]) dB(b, x, 9.6, .42, 1.6, .3, .05, '#e8efe8'); dB(b, 7, 9.3, .42, 4, .4, .05, '#e8efe8'); dR(b, 9.5, 8.2, .3, 2.5, 1.2, .2, '#2f6b44', 0, 0, .4); },
    car(b) { dB(b, 0, .75, 0, 1.9, .8, 4.2, '#d0d0d0'); dB(b, 0, 1.45, .3, 1.7, .65, 2.2, '#d0d0d0'); dB(b, 0, 1.45, -.85, 1.6, .55, .08, '#2a3038'); dB(b, 0, 1.45, 1.42, 1.6, .55, .08, '#2a3038');
      for (const x of [-.86, .86]) for (const z of [-1.35, 1.35]) dC(b, x, .35, z, .36, .3, '#1c1d21', 0, Math.PI / 2, 8); dB(b, 0, .55, -2.12, 1.7, .25, .08, '#9aa3ad'); dB(b, 0, .55, 2.12, 1.7, .25, .08, '#9aa3ad'); },
    carB(b) { dR(b, 0, .8, 0, 1.9, .8, 4.2, '#d0d0d0', 0, 0, .25); dR(b, 0, 1.4, .3, 1.7, .6, 2.2, '#d0d0d0', 0, 0, .25); dC(b, -.7, .35, 1.3, .36, .3, '#1c1d21', 0, Math.PI / 2, 8); dC(b, .9, .45, -1.3, .36, .3, '#1c1d21', 0, Math.PI / 2, 8); },
    bus(b) { dB(b, 0, 1.9, 0, 2.5, 2.8, 10, '#d0d0d0'); for (let z = -4; z <= 4; z += 1.3) for (const x of [-1.26, 1.26]) dB(b, x, 2.4, z, .06, .9, 1, '#2a3038'); for (const x of [-1.1, 1.1]) for (const z of [-3.4, 3.4]) dC(b, x, .5, z, .5, .4, '#1c1d21', 0, Math.PI / 2, 8); },
    pine(b) { dC(b, 0, 1.2, 0, .3, 2.4, '#5a3e2a', 0, 0, 6); dK(b, 0, 3.6, 0, 2.2, 3.2, '#2f5a32', 7); dK(b, 0, 5.4, 0, 1.6, 2.8, '#376a3a', 7); dK(b, 0, 7, 0, 1, 2.2, '#3f7a42', 7); },
    snowpine(b) { dC(b, 0, 1.2, 0, .3, 2.4, '#5a3e2a', 0, 0, 6); dK(b, 0, 3.6, 0, 2.2, 3.2, '#2f5a42', 7); dK(b, 0, 4.4, 0, 1.7, 1.4, '#eef3f7', 7); dK(b, 0, 5.4, 0, 1.6, 2.8, '#376a4a', 7); dK(b, 0, 6.3, 0, 1.1, 1.2, '#eef3f7', 7); dK(b, 0, 7.2, 0, .8, 1.6, '#f4f8fb', 7); },
    dead(b) { dC(b, 0, 2.5, 0, .22, 5, '#4a3a2e', 0, 0, 6, .35); dR(b, .8, 4, 0, .14, 2.4, .14, '#4a3a2e', 0, 0, -.8); dR(b, -.7, 3.4, .3, .12, 2, .12, '#4a3a2e', .3, 0, .9); dR(b, .3, 5.2, -.4, .1, 1.6, .1, '#4a3a2e', -.6, 0, -.3); },
    cactus(b) { dC(b, 0, 1.8, 0, .45, 3.6, '#4f8a3e', 0, 0, 8); dC(b, .9, 2.2, 0, .3, 1.4, '#4f8a3e', 0, 0, 8); dC(b, .55, 1.6, 0, .25, .8, '#4f8a3e', 0, Math.PI / 2, 8); dC(b, -.8, 2.8, 0, .28, 1.2, '#4f8a3e', 0, 0, 8); dC(b, -.5, 2.3, 0, .22, .7, '#4f8a3e', 0, Math.PI / 2, 8); },
    jungle(b) { dC(b, 0, 2, 0, .35, 4, '#5a4a32', 0, 0, 6); dS(b, 0, 4.6, 0, 2.1, '#4a8a3a', 1, .8, 1); dS(b, 1.2, 3.8, .4, 1.4, '#5a9a42', 1, .8, 1); dS(b, -1.1, 4, -.3, 1.5, '#3f7a34', 1, .8, 1); },
    scrub(b) { dS(b, 0, .4, 0, .9, '#7a7a4a', 1, .6, 1, 6); dS(b, .7, .3, .3, .6, '#8a8a52', 1, .6, 1, 6); },
    rock(b) { dS(b, 0, .6, 0, 1.4, '#8a8478', 1.2, .7, 1, 5); dS(b, 1, .4, .6, .8, '#7a756a', 1, .7, 1, 5); },
    factory(b) { dB(b, 0, 6, 0, 16, 12, 12, '#8a8478', '#6a655c'); dB(b, -3, 13, 0, 8, 2, 10, '#7a756a'); dC(b, 5, 14, 3, 1.2, 16, '#6a5a4a', 0, 0, 8); dC(b, 5, 22.4, 3, 1.4, .8, '#4a3a2e', 0, 0, 8);
      for (let x = -6; x <= 6; x += 3) dB(b, x, 8, 6.02, 1.8, 2.4, .1, '#2a2a2e'); dB(b, -8.1, 3, 0, .2, 5, 4, '#4a4d52'); },
    tank(b) { dC(b, 0, 4, 0, 4, 8, '#9a958a', 0, 0, 14); dK(b, 0, 8.8, 0, 4.2, 1.6, '#8a8578', 14); for (let i = 0; i < 6; i++) dB(b, Math.cos(i) * 4.1, 4, Math.sin(i) * 4.1, .2, 8, .2, '#6a655c'); dR(b, 3.5, 5, 0, .15, 9, .15, '#5a5d62', 0, 0, .35); },
    pylon(b) { for (const s of [-1, 1]) { dR(b, s * 1.2, 9, 0, .3, 18, .3, '#7a7f86', 0, 0, s * .07); } for (let y = 3; y < 17; y += 3) dB(b, 0, y, 0, 2.6 - y * .06, .15, .15, '#7a7f86'); dB(b, 0, 16, 0, 8, .3, .3, '#7a7f86'); dB(b, 0, 13, 0, 6, .3, .3, '#7a7f86'); },
    tower(b) { dB(b, 0, 14, 0, 12, 28, 12, '#8a8680', '#6a6660'); for (let y = 3; y < 27; y += 3.2) for (let x = -4; x <= 4; x += 2.6) if (dhHash(x * 7, y * 13) > .3) dB(b, x, y, 6.03, 1.4, 1.8, .1, dhHash(x, y) > .85 ? '#ffcf70' : '#2a2a30');
      dR(b, 3, 28.5, 2, 6, 3, 6, '#8a8680', .3, .4, .2); dB(b, -4, 29, -3, .3, 4, .3, '#5a4a3a'); },
    mesa(b) { dB(b, 0, 7, 0, 28, 14, 18, '#b4784a', '#c8905a'); dB(b, 6, 15, 2, 12, 4, 10, '#a86a42', '#c8905a'); dB(b, -10, 3, 9, 6, 6, 4, '#a86a42'); },
    cliff(b) { dB(b, 0, 9, 0, 30, 18, 14, '#7a776c', '#5a7a4a'); dB(b, -6, 19, -2, 14, 4, 8, '#6a675c', '#5a7a4a'); dR(b, 8, 5, 6, 8, 10, 4, '#6f6c62', .2, .3, 0); },
    shack(b) { dB(b, 0, 1.6, 0, 5, 3.2, 4, '#7a5a3e'); dR(b, 0, 3.6, 0, 5.8, .2, 4.8, '#8a8f96', 0, 0, .12); dB(b, 1, 1.2, 2.01, 1, 2.2, .1, '#3a2a1e'); dB(b, -1.4, 2, 2.01, 1, .8, .1, '#2a2a30'); },
    cabin(b) { for (let y = .3; y < 3; y += .55) dC(b, 0, y, 0, .25, 5, '#7a5a3e', 0, Math.PI / 2, 6); dR(b, 0, 3.6, 0, 5.4, .2, 4.2, '#5a3e2a', 0, 0, .3); dB(b, 0, 1.5, 0, 4.6, 3, 3.6, '#6a4a32'); dB(b, 1.6, 4.4, 0, .6, 1.6, .6, '#5a5a5a'); },
    log(b) { dC(b, 0, .4, 0, .4, 5, '#6a4a32', 0, Math.PI / 2, 8); dC(b, .3, 1.1, .2, .35, 4, '#5a3e2a', 0, Math.PI / 2, 8); },
    bones(b) { dS(b, 0, .6, 0, .7, '#e8dfc8', 1.2, 1, 1, 6); for (let i = 0; i < 4; i++) dR(b, -.6 + i * .4, .4, .4, .12, .12, 1.4, '#e8dfc8', 0, .3, 0); },
    crate(b) { dB(b, 0, .7, 0, 1.4, 1.4, 1.4, '#8a6a44'); dB(b, 0, .7, .71, 1.42, .2, .02, '#5a4a32'); dB(b, 1.4, .5, .4, 1, 1, 1, '#7a5a3a'); },
    pipe(b) { dC(b, 0, 1.2, 0, 1.1, 6, '#7a6a5a', 0, Math.PI / 2, 10); dT(b, 0, 1.2, 3, 1.15, .15, '#5a4a3a', 0, 0, 12); },
    plow(b) { dB(b, 0, 1.4, 0, 2.6, 2.2, 6, '#c8a030'); dB(b, 0, 2.9, .5, 2.4, .9, 2, '#c8a030'); dR(b, 0, .6, -3.4, 2.8, 1.2, .3, '#9a9a9a', .4, 0, 0); for (const z of [-2, 2]) dC(b, 0, .5, z, .55, 2.6, '#1c1d21', 0, Math.PI / 2, 8); },
    statue(b) { dB(b, 0, 1, 0, 4, 2, 4, '#9a978f'); dC(b, 0, 4, 0, .8, 4, '#7a9a8a', 0, 0, 8); dS(b, 0, 6.6, 0, .8, '#7a9a8a'); dR(b, .9, 6.4, 0, .25, 3, .25, '#7a9a8a', 0, 0, -.5); dK(b, 1.7, 8, 0, .5, 1, '#e8c040', 6); },
    booth(b) { dB(b, 0, 1.5, 0, 2.4, 3, 2.4, '#d8d4c8'); dB(b, 0, 3.15, 0, 3, .3, 3, '#c8462a'); dB(b, 0, 1.9, 1.21, 1.8, 1, .05, '#2a3038'); dC(b, 1.5, 1, -1, .12, 2, '#d8d4c8', 0, 0, 6); dR(b, 4.5, 1.9, -1, 6, .2, .2, '#e8e0d0', 0, 0, .05); for (let i = 0; i < 4; i++) dB(b, 2.5 + i * 1.5, 1.9, -1, .6, .22, .22, '#c8462a'); },
    arch(b) { for (const x of [-DH_RW - 1, DH_RW + 1]) dB(b, x, 6, 0, 2, 12, 3, '#6a6a70'); dB(b, 0, 12.4, 0, DH_RW * 2 + 4, 1.2, 3, '#5a5a60'); dB(b, 0, 11.6, 0, DH_RW * 2, .3, .6, '#4a4a50'); for (const x of [-16, 0, 16]) dB(b, x, 11.4, 0, 2.6, .2, .5, '#fff2c0'); },
    bboard(b) { for (const x of [-3, 3]) dB(b, x, 4, 0, .5, 8, .5, '#5a5d62'); dB(b, 0, 9.5, 0, 12, 5, .4, '#3a3d44'); dB(b, 0, 9.5, .22, 11.4, 4.4, .06, '#e8dcc0'); dB(b, -2.6, 10.2, .26, 5, 2.2, .05, '#c8462a'); dB(b, 2.8, 8.6, .26, 4.6, 1, .05, '#2a5a8a');
      dB(b, 3.2, 10.6, .26, 3.4, .5, .05, '#3a3d44'); dB(b, 0, 7.1, .5, 12, .15, 1, '#5a5d62'); dR(b, 4.8, 10.5, .3, 2, .3, .05, '#8a4a2a', 0, 0, .5); },
    semi(b) { dB(b, 0, 2.3, 0, 2.6, 3.2, 10, '#c8c4b8'); dB(b, 0, .7, 0, 2.2, .4, 10, '#3a3d44'); dR(b, 2.2, 1.7, -6.4, 2.5, 2.4, 2.6, '#8a3a2a', 0, .7, 0); dR(b, 2.4, 2.9, -6.6, 2.2, .1, 1.4, '#2a3038', 0, .7, 0);
      for (const z of [-3.6, 3, 4.2]) for (const x of [-1.2, 1.2]) dC(b, x, .5, z, .5, .4, '#1c1d21', 0, Math.PI / 2, 8); dB(b, 0, 2.3, -5.02, 2.6, 3.2, .05, '#9a968c'); },
    wtower(b) { for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) dR(b, x * .8, 7, z * .8, .3, 14, .3, '#6a6f76', z * .04, 0, -x * .04); dC(b, 0, 16.5, 0, 4, 5, '#a8b0b8', 0, 0, 14); dK(b, 0, 20, 0, 4.2, 2, '#8a929a', 14); dC(b, 0, 13.8, 0, 4.3, .3, '#5a5f66', 0, 0, 14); dB(b, 0, 16.5, 4.02, 4, 1.2, .05, '#c8462a'); },
    // the Old Railway Road: track beside the road, old boxcars on it, a signal now and then
    track(b) { for (let z = -4; z < 4; z += 1.3) dB(b, 0, .1, z, 3.4, .2, .5, '#5a4a3a'); for (const x of [-.8, .8]) dB(b, x, .28, 0, .14, .16, 8, '#9aa0a8'); dB(b, 0, .02, 0, 4.4, .04, 8, '#7a6e5c'); },
    boxcar(b) { dB(b, 0, 2.6, 0, 3, 3.4, 12, '#8a3a2a'); dB(b, 0, 4.35, 0, 3.1, .15, 12.1, '#5a2a1e'); for (let z = -5.4; z <= 5.4; z += .9) dB(b, 1.52, 2.6, z, .05, 3.2, .2, '#7a3224'); dB(b, 1.54, 2.4, 0, .06, 2.8, 3, '#6a2a1e');
      dB(b, 0, .75, 0, 2.6, .5, 11, '#2a2a2e'); for (const z of [-4, 4]) for (const x of [-.8, .8]) dC(b, x, .55, z, .5, .25, '#3a3d44', 0, Math.PI / 2, 10); },
    signal(b) { dC(b, 0, 3, 0, .14, 6, '#3a3d44', 0, 0, 6); dB(b, 0, 6.2, 0, .7, 1.8, .5, '#1c1d21'); dS(b, -.36, 6.7, 0, .2, '#ff3a2a'); dS(b, -.36, 5.9, 0, .2, '#3a6a3a'); dR(b, 0, 4.4, 0, .1, 2.6, .1, '#e8e4d8', .8, 0, 0); },
    gas(b) { dB(b, 0, 6, 0, 16, .8, 10, '#e8e0d0'); dB(b, 0, 6.6, 0, 16.2, .4, 10.2, '#c8462a'); for (const x of [-5, 5]) dB(b, x, 3, 0, .7, 6, .7, '#d8d4c8'); for (const x of [-3, 3]) { dB(b, x, 1, 0, 1, 2, .7, '#c8462a'); dB(b, x, 1.6, .36, .7, .5, .02, '#2a3038'); }
      dB(b, 0, 2.2, -9, 12, 4.4, 5, '#d8d4c8'); dB(b, 0, 4.6, -9, 12.4, .4, 5.4, '#c8462a'); dB(b, 0, 1.8, -6.48, 6, 2.4, .05, '#2a3038'); dB(b, 9, 7, 3, .5, 14, .5, '#5a5d62'); dB(b, 9, 13, 3, 3.6, 3, .5, '#c8462a'); dB(b, 9, 13, 3.27, 3, 2.4, .05, '#e8e0d0'); },
    mast(b) { for (let y = 0; y < 34; y += 4) { const w = 2 - y * .045; for (const [x, z] of [[-w, -w], [w, -w], [-w, w], [w, w]]) dB(b, x, y + 2, z, .2, 4.1, .2, y % 8 ? '#c8462a' : '#e8e4da'); dB(b, 0, y + 4, 0, w * 2, .15, w * 2, '#8a8f96'); } dC(b, 0, 37, 0, .1, 4, '#5a5d62'); dS(b, 0, 39, 0, .3, '#ff4040'); },
    bridge(b) { dB(b, 0, 11, 0, DH_RW * 2 + 50, 1.6, 8, '#a8a49a', '#8a867c'); for (const x of [-DH_RW - 3, DH_RW + 3]) { dB(b, x, 5, -2.5, 1.6, 10, 1.6, '#9a968c'); dB(b, x, 5, 2.5, 1.6, 10, 1.6, '#9a968c'); }
      for (let x = -DH_RW - 20; x < DH_RW + 20; x += 3) dB(b, x, 12.3, 3.8, .2, 1, .2, '#7a7f86'); dB(b, 0, 12.8, 3.8, DH_RW * 2 + 44, .15, .15, '#7a7f86'); dR(b, 6, 10, 0, 8, 1.4, 7, '#a8a49a', 0, 0, -.25); },
    // wall styles (each area has its own): steel guardrail, chain-link fence, wooden ranch fence; and their broken pieces
    rail(b) { for (const z of [-4, 0]) { dB(b, .25, .55, z, .22, 1.1, .22, '#6f747c'); dB(b, .05, .8, z, .3, .3, .25, '#5f646c'); } dB(b, -.08, .82, 0, .12, .38, 8, '#b8bec6'); dB(b, -.15, .82, 0, .04, .1, 8, '#8c929a');
      dB(b, -.08, .64, 0, .13, .05, 8, '#9aa0a8'); dB(b, -.08, 1.0, 0, .13, .05, 8, '#d0d6de'); for (const z of [-2.6, 1.4]) dB(b, -.16, .86, z, .03, .14, .3, '#ffd04a'); },
    railB(b) { dB(b, .25, .55, -4, .22, 1.1, .22, '#6f747c'); dR(b, .3, .25, 0, .22, 1.1, .22, '#6f747c', 0, 0, 1.2); dR(b, -.6, .62, -1.4, .12, .38, 5.4, '#b0b6be', 0, .32, .25); dR(b, .6, .3, 2.6, .12, .38, 3, '#a4aab2', .2, -.4, 1.3); },
    fence(b) { for (const z of [-4, 0]) dC(b, 0, 1.7, z, .08, 3.4, '#7a8088', 0, 0, 6); dB(b, 0, 3.35, 0, .1, .1, 8, '#8a9098'); dB(b, 0, .2, 0, .32, .4, 8, '#8a8a84');
      for (let z = -3.6; z <= 3.7; z += .8) { dR(b, 0, 1.8, z, .03, 4.4, .03, '#a4aab2', .72, 0, 0); dR(b, 0, 1.8, z, .03, 4.4, .03, '#9aa0a8', -.72, 0, 0); }
      for (const y of [3.55, 3.75]) dB(b, -.12, y, 0, .04, .04, 8, '#5a5f66'); for (let z = -3.5; z < 4; z += 1) dB(b, -.12, 3.65, z, .05, .3, .05, '#5a5f66'); },
    fenceB(b) { dC(b, 0, 1.7, -4, .08, 3.4, '#7a8088', 0, 0, 6); dR(b, .5, .6, 0, .08, 3.4, .08, '#7a8088', 0, 0, 1.2); dB(b, 0, .2, 0, .32, .4, 8, '#8a8a84');
      for (let z = -3.4; z <= 3.4; z += .8) { dR(b, -1.2, .7, z, .03, 3.2, .03, '#a4aab2', .7, 0, 1.15); dR(b, -1.2, .7, z, .03, 3.2, .03, '#9aa0a8', -.7, 0, 1.15); } },
    wood(b) { for (const z of [-4, 0]) { dB(b, 0, 1, z, .32, 2, .32, '#6a4a32'); dB(b, 0, 2.05, z, .36, .12, .36, '#5a3e2a'); } for (const y of [.55, 1.15, 1.75]) dB(b, -.2, y, 0, .1, .26, 8, y > 1 ? '#8a6a48' : '#7a5a3e'); },
    woodB(b) { dB(b, 0, 1, -4, .32, 2, .32, '#6a4a32'); dR(b, 0, .7, 0, .32, 1.6, .32, '#6a4a32', 0, 0, .5); dB(b, -.2, .55, 0, .1, .26, 8, '#7a5a3e'); dR(b, -.4, .9, -1.8, .1, .26, 4.4, '#8a6a48', .3, 0, 0); dR(b, -1.2, .14, 1.5, .26, .1, 4, '#8a6a48', 0, .4, 0); },
    // on the road: drifts (sand, snow, leaves), scattered junk, a shell crater
    drift(b) { dS(b, 0, 0, 0, 1.8, '#ffffff', 1.5, .12, 1, 12); dS(b, 1.5, 0, .9, 1.2, '#f4f4f4', 1.3, .1, 1, 10); dS(b, -1.3, 0, -1, 1, '#fafafa', 1.2, .09, 1, 10); },
    debris(b) { dT(b, 0, .2, 0, .4, .17, '#1c1d21', Math.PI / 2, 0, 10); dR(b, 2, .06, 1, 2.4, .12, .3, '#8a6a44', 0, .6, 0); dR(b, -1.6, .06, -1.2, 1.8, .12, .25, '#7a5a3a', 0, -.3, 0);
      dR(b, 1, .2, -1.6, .5, .4, .5, '#6a6f76', .2, .5, 0); dR(b, -.6, .05, 1.8, .9, .1, .7, '#9aa3ad', 0, 1, 0); dB(b, -2.4, .15, .6, .4, .3, .3, '#c8462a'); },
    crater(b) { dC(b, 0, .02, 0, 3, .04, '#1a1a1c', 0, 0, 14); dC(b, 0, .04, 0, 1.9, .04, '#0e0e10', 0, 0, 12);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3; dR(b, Math.cos(a) * 3.2, .15, Math.sin(a) * 3.2, .9, .35, .6, i & 1 ? '#6a6a6e' : '#55565a', .3, a, .2); } },
    // on the shoulder: road works, a sandbag post, a pile-up, a dead camp
    cones(b) { for (let i = 0; i < 5; i++) { const z = -6 + i * 3; dK(b, 0, .4, z, .3, .8, '#ff7a1a', 8); dB(b, 0, .03, z, .6, .06, .6, '#2a2a2e'); dC(b, 0, .5, z, .2, .1, '#f4f4f0', 0, 0, 8); }
      dB(b, .4, .9, 8, .1, 1.8, .1, '#5a5d62'); dR(b, .4, 1.9, 8, .1, 1.2, 1.2, '#ff9a1a', 0, 0, 0); dB(b, .34, 1.9, 8, .02, .3, .8, '#2a2a2e'); },
    bags(b) { for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) dS(b, 0, .25 + r * .42, -2.4 + i * .95 + r * .48, .5, r & 1 ? '#a8946a' : '#9a8660', 1.1, .55, 1, 6);
      dR(b, -.3, 1.6, 0, .12, .12, 2.4, '#3a3d34', 0, 0, .3); dC(b, .9, 1.4, 2.8, .1, 2.8, '#5a4a3a', 0, 0, 6); dR(b, .9, 2.6, 3.4, .04, .9, 1.2, '#c8462a', 0, 0, 0); },
    pile(b) { DH_PROP.carB(b); dR(b, .6, 1.9, .8, 1.9, .8, 4.2, '#9a9a9a', .3, .6, 3.0); dR(b, -1.6, .8, 3.6, 1.9, .8, 4.2, '#b0b0b0', 0, 1.3, .2); dS(b, 0, .1, 1, 2.4, '#2a2a2c', 1.4, .06, 1.2, 8); },
    camp(b) { dR(b, 0, 1, 0, 2.6, .08, 3, '#5a6a3a', 0, 0, .75); dR(b, -1.5, 1, 0, 2.6, .08, 3, '#4f5f34', 0, 0, -.75); dC(b, 2.4, .5, 1.6, .45, 1, '#8a3a2a', 0, 0, 10); dC(b, 2.4, 1.02, 1.6, .38, .06, '#ffb030', 0, 0, 10);
      dR(b, 1.2, .1, -2, 2, .1, .9, '#7a6a8a', 0, .3, 0); dB(b, -.6, .2, 2.4, .8, .4, .6, '#6a5040'); },
    // over the road: a broken sign gantry, a rail bridge, a footbridge, a collapsed overpass (it fell off to the side)
    gantryB(b) { for (const x of [-DH_RW - .5, DH_RW + .5]) dB(b, x, 5, 0, .5, 10, .5, '#6b7078'); dB(b, -DH_RW / 2, 9.6, 0, DH_RW + 2, .4, .4, '#6b7078'); dR(b, DH_RW / 2 + 1, 7.4, 0, DH_RW - 2, .4, .4, '#6b7078', 0, 0, .16);
      dR(b, -9, 8.2, .3, 9, 3, .2, '#2f6b44', 0, 0, .25); dR(b, 9, 5.4, .4, 7, 2.6, .2, '#2f6b44', .2, 0, -.5); },
    railbr(b) { dB(b, 0, 12, 0, DH_RW * 2 + 50, 1.2, 7, '#5a4e46', '#4a4038'); for (const z of [-1.2, 1.2]) dB(b, 0, 12.75, z, DH_RW * 2 + 50, .25, .25, '#9aa0a8');
      for (const z of [-3.3, 3.3]) { dB(b, 0, 16.6, z, DH_RW * 2 + 40, .5, .5, '#8a4a2a'); for (let x = -DH_RW - 18; x < DH_RW + 18; x += 6) { dR(b, x + 1.5, 14.6, z, .35, 5.2, .35, '#8a4a2a', 0, 0, .6); dB(b, x, 14.6, z, .4, 4.2, .4, '#7a3e22'); } }
      for (const x of [-DH_RW - 4, DH_RW + 4]) dB(b, x, 5.7, 0, 3, 11.4, 6, '#7a756a'); },
    footbr(b) { dB(b, 0, 9.2, 0, DH_RW * 2 + 16, .5, 3, '#b8b4aa'); for (const z of [-1.4, 1.4]) { dB(b, 0, 10.4, z, DH_RW * 2 + 16, .12, .12, '#3a6fa8'); for (let x = -DH_RW - 6; x < DH_RW + 7; x += 2) dB(b, x, 9.9, z, .08, 1, .08, '#3a6fa8'); }
      for (const x of [-DH_RW - 4, DH_RW + 4]) { dB(b, x, 4.6, 0, 1, 9.2, 1, '#9a968c'); dR(b, x + Math.sign(x) * 4, 4.6, 0, 1.6, .4, 11, '#b8b4aa', .9, Math.PI / 2, 0); } },
    brokenOver(b) { dB(b, -DH_RW / 2 - 14, 11, 0, DH_RW + 22, 1.6, 8, '#a8a49a', '#8a867c'); dB(b, -DH_RW - 3, 5, 0, 2, 10, 6, '#9a968c'); dB(b, -2, 5, 0, 2, 10, 6, '#9a968c');
      dR(b, DH_RW + 12, 5.4, 0, 22, 1.6, 8, '#a8a49a', 0, 0, -.5); dB(b, DH_RW + 24, 5, 0, 2, 10, 6, '#9a968c'); for (const x of [DH_RW + 2, DH_RW + 4]) dR(b, x, .6, rr(-2, 2), 2, 1.2, 1.6, '#8a867c', .3, .5, .2);
      for (let i = 0; i < 5; i++) dR(b, 2 + i * .6, 10.4 - i * .4, -2 + i * .8, .1, 2, .1, '#7a4a2a', .3, 0, .5); },
    // far off: low hills on the skyline
    hill(b) { dS(b, 0, 0, 0, 16, '#ffffff', 1.6, .45, 1, 9); dS(b, 14, 0, 6, 11, '#f2f2f2', 1.2, .5, 1, 8); },
  };

  // the strips: one per prop line. side -1/1 or 0 (across the road); x: how far out; every: spacing; p: how often a spot is filled
  function dhwStrips(env) {
    const P = env.props, S = [], tun = env.tunnel;
    const wk = env.wallK || 'wall', wt = wk === 'wall' ? env.wall : null;
    S.push({ k: wk, side: 1, x: DH_RW + 1.2, every: 8, p: tun ? 1 : .93, alt: wk + 'B', altP: .14, tint: wt, nv: 1, wl: 1 });
    S.push({ k: wk, side: -1, x: DH_RW + 1.2, every: 8, p: tun ? 1 : .93, alt: wk + 'B', altP: .14, tint: wt, off: 3, nv: 1, wl: 1 });
    S.push({ k: 'lamp', side: 1, x: DH_RW - .6, every: 36, p: .8, alt: 'lampB', altP: .35, flip: 1, nv: 1 });
    S.push({ k: 'lamp', side: -1, x: DH_RW - .6, every: 36, p: .8, alt: 'lampB', altP: .35, off: 18, nv: 1 });
    S.push({ k: 'barrier', side: 1, x: DH_RW - 2.4, every: 22, p: .35, jit: 1.5, rot: .4, tint: '#b9b4a8' });
    S.push({ k: 'barrier', side: -1, x: DH_RW - 2.4, every: 26, p: .35, jit: 1.5, rot: .4, off: 9 });
    S.push({ k: 'car', side: 1, x: DH_RW - 4.5, every: 30, p: (P.car || 1) * .16, alt: 'carB', altP: .4, jit: 1.5, rot: 1, rust: 1 });
    S.push({ k: 'car', side: -1, x: DH_RW - 4.5, every: 34, p: (P.car || 1) * .16, alt: 'carB', altP: .4, jit: 1.5, rot: 1, rust: 1, off: 13 });
    S.push({ k: 'scrub', side: 0, x: 0, every: 9, p: env.veg === 'none' ? 0 : .45, jit: DH_RW - 3, small: 1, tint: env.veg === 'snowpine' ? '#d8e0e4' : null });
    // on the road and its shoulders (these come and go in clusters, see dhwStripStep)
    const drT = env.id === 'desert' ? '#c8a070' : env.wx === 'snow' || DHW.sea === 'winter' ? '#eef3f8' : env.veg === 'pine' || env.veg === 'jungle' ? '#6a5a2a' : env.wx === 'ash' ? '#7a7672' : null;
    if (drT && !env.tunnel) S.push({ k: 'drift', side: 0, x: 0, every: 24, p: .45, jit: DH_RW - 3, rot: 1.5, tint: drT });
    S.push({ k: 'debris', side: 0, x: 0, every: 31, p: .45, jit: DH_RW - 4, rot: 3, off: 11 });
    S.push({ k: 'crater', side: 0, x: 0, every: 97, p: env.id === 'metro' || env.id === 'storm' || env.id === 'ind' ? .6 : .25, jit: DH_RW - 7, rot: 3, off: 40 });
    for (const side of [-1, 1]) {
      S.push({ k: 'cones', side, x: DH_RW - 3, every: 140, p: .4, off: side > 0 ? 30 : 100 });
      S.push({ k: 'bags', side, x: DH_RW - 3.2, every: 190, p: env.id === 'metro' || env.id === 'ind' || env.id === 'storm' ? .55 : .25, off: side > 0 ? 150 : 60 });
      S.push({ k: 'pile', side, x: DH_RW - 5, every: 170, p: .35, rot: .3, off: side > 0 ? 90 : 10, rust: 1 });
      if (!env.tunnel) S.push({ k: 'camp', side, x: DH_RW + 8, every: 240, p: .4, jit: 3, rot: .6, off: side > 0 ? 200 : 45 });
      if (!env.tunnel) S.push({ k: 'hill', side, x: DH_RW + 70, every: 60, p: .75, jit: 10, far: 40, off: side > 0 ? 0 : 30, tint: env.id === 'desert' ? '#b4784a' : env.wx === 'snow' ? '#e8eef4' : dhMix(env.ground, '#000000', .12) });
    }
    if (tun) S.push({ k: 'arch', side: 0, x: 0, every: 12, p: 1, nv: 1 });
    else {
      S.push({ k: 'gantry', side: 0, x: 0, every: 160, p: .8, off: 60, alt: 'gantryB', altP: .3, nv: 1 });
      S.push({ k: 'bridge', side: 0, x: 0, every: 400, p: .7, off: 210, alt: 'railbr', altP: .45, nv: 1 });
      S.push({ k: 'footbr', side: 0, x: 0, every: 330, p: .45, off: 125, nv: 1 });
      S.push({ k: 'brokenOver', side: 0, x: 0, every: 530, p: .5, off: 335, nv: 1 });
      const veg = { pine: 'pine', snowpine: 'snowpine', dead: 'dead', cactus: 'cactus', jungle: 'jungle', scrub: 'scrub' }[env.veg];
      for (const side of [-1, 1]) {
        if (veg) S.push({ k: veg, side, x: DH_RW + 6, every: 7, p: P.pine || P.snowpine || P.dead || P.jungle ? .7 : .35, jit: 4, far: 14 });
        if (veg) S.push({ k: veg, side, x: DH_RW + 22, every: 9, p: .55, jit: 8, far: 30 });
        S.push({ k: 'rock', side, x: DH_RW + 10, every: 21, p: P.rock ? .7 : .25, jit: 6, far: 12 });
        for (const k of ['factory', 'tank', 'pylon', 'tower', 'mesa', 'cliff', 'shack', 'cabin', 'statue', 'bones', 'crate', 'pipe', 'log']) if (P[k]) S.push({ k, side, x: DH_RW + ({ factory: 26, tank: 18, pylon: 14, tower: 36, mesa: 44, cliff: 30, shack: 12, cabin: 14, statue: 12, bones: 6, crate: 5, pipe: 6, log: 6 })[k], every: ({ factory: 70, tank: 50, pylon: 60, tower: 55, mesa: 90, cliff: 50, shack: 48, cabin: 60, statue: 400, bones: 40, crate: 26, pipe: 40, log: 30 })[k], p: Math.min(.95, .25 * P[k]), jit: 8, far: 30, off: side > 0 ? 7 : 31 });
        S.push({ k: 'booth', side, x: DH_RW - 2, every: 500, p: .9, off: side > 0 ? 120 : 380 });
        S.push({ k: 'bboard', side, x: DH_RW + 9, every: 150, p: .6, jit: 3, off: side > 0 ? 40 : 115 });
        S.push({ k: 'semi', side, x: DH_RW - 6, every: 230, p: .45, jit: 1, rot: .5, off: side > 0 ? 75 : 190, tint: env.wall });
        S.push({ k: 'wtower', side, x: DH_RW + 30, every: 360, p: env.tunnel ? 0 : .5, far: 20, off: side > 0 ? 160 : 330 });
        if (side > 0) S.push({ k: 'gas', side, x: DH_RW + 14, every: 700, p: .75, off: 300 });
        if (env.rail) { S.push({ k: 'track', side, x: DH_RW + 8, every: 8, p: 1, nv: 1, off: side > 0 ? 0 : 4 }); S.push({ k: 'boxcar', side, x: DH_RW + 8, every: 60, p: .55, off: side > 0 ? 20 : 50, flip: 1 }); S.push({ k: 'signal', side, x: DH_RW + 5, every: 140, p: .7, off: side > 0 ? 70 : 0 }); }
        if (side < 0) S.push({ k: 'mast', side, x: DH_RW + 40, every: 420, p: .6, far: 20, off: 90 });
      }
    }
    return S;
  }
  // a set of strips for one stretch of road in one environment (its own instanced meshes)
  function dhwStripSet(env) {
    const set = { env, strips: [], carCols: ['#8a4a2a', '#6a6f76', '#5a6a4a', '#7a2a24', '#4a5a7a', '#9a8a6a', '#3a3d44'].map(c => dhMix(c, env.fog, .15)) };
    for (const st0 of dhwStrips(env)) {
      const st = Object.assign({}, st0);
      const mk = k => { let g = DHW.G[k]; if (!g) { const b = new GB(); DH_PROP[k](b); g = DHW.G[k] = b.build(); }
        const n = Math.ceil((DH_VIEW1 - DH_VIEW0) / st.every) + 2, m = new THREE.InstancedMesh(g, DHW.M.v, n); m.count = 0; m.frustumCulled = false;
        m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); DHW.sc.add(m); return m; };
      st.m = mk(st.k); if (st.alt) st.m2 = mk(st.alt); set.strips.push(st);
    }
    return set;
  }
  function dhwSetDrop(set) { if (!set) return; for (const st of set.strips) { DHW.sc.remove(st.m); if (st.m2) DHW.sc.remove(st.m2); } }
  let Dm4, Dq, Dv, Ds, De, Dc;   // scratch maths objects (made in dhwInit: three.js loads after this code runs)
  /* places every strip's visible props for the distance travelled (z of a prop = its spot ahead + the distance).
     The road ahead can hold two environments: set A for the spots before the boundary Db, set B from Db on. */
  function dhwStripStep(dist) {
    const Z = DHW.zone; if (!Z) return; const sea = DHW.sea;
    for (const [set, lo, hi] of [[Z.A, -1e12, Z.B ? Z.Db : 1e12], [Z.B, Z.Db, 1e12]]) {
      if (!set) continue; const env = set.env;
      for (let si = 0; si < set.strips.length; si++) {
        const st = set.strips[si], ev = st.every, off = st.off || 0;
        const k0 = Math.max(Math.ceil((dist - DH_VIEW1 - off) / ev), Math.ceil((lo - off) / ev)), k1 = Math.min(Math.floor((dist - DH_VIEW0 - off) / ev), Math.ceil((hi - off) / ev) - 1);
        let n = 0, n2 = 0;
        for (let k = k0; k <= k1; k++) {
          let pk = st.p; if (!st.nv) { const u = k * ev / 150 + si * 7.31, i0 = Math.floor(u), f = u - i0, ff = f * f * (3 - 2 * f), nz = dhHash(i0, 400 + si) * (1 - ff) + dhHash(i0 + 1, 400 + si) * ff; pk = Math.min(1, st.p * (.15 + nz * 1.7)); }
          const h = dhHash(k, si + 1); if (h > pk) continue;
          if (st.nv && st.k !== 'arch' && DHW.bcam > .4 && DH.run && DH.run.boss) continue;   // nothing overhead in the way of a boss's entrance (97k)
          if (st.wl && DHW.roamGaps && dhwRoamGap(st.side, k * ev + off)) continue;
          const z = -(k * ev + off) + dist, alt = st.m2 && dhHash(k, si + 77) < st.altP, M = alt ? st.m2 : st.m;
          if ((alt ? n2 : n) >= M.instanceMatrix.count) continue;
          let x = st.side ? st.side * (st.x + (st.jit ? (dhHash(k, si + 5) - .5) * st.jit * 2 : 0)) : (st.jit ? (dhHash(k, si + 5) - .5) * st.jit * 2 : 0);
          if (st.far) x += st.side * dhHash(k, si + 9) * st.far;
          let ry = st.side < 0 ? Math.PI : 0; if (st.rot) ry += (dhHash(k, si + 11) - .5) * st.rot * 2; if (st.flip && st.side > 0) ry = Math.PI;
          const sc = st.small ? .6 + dhHash(k, si + 3) * .7 : st.far ? .8 + dhHash(k, si + 3) * .5 : 1;
          De.set(0, ry, 0); Dq.setFromEuler(De); Dm4.compose(Dv.set(x, 0, z), Dq, Ds.set(sc, sc, sc));
          const i = alt ? n2++ : n++; M.setMatrixAt(i, Dm4);
          if (st.k === 'lamp' && !alt && DHW.lamps) DHW.lamps.push(x + Math.cos(ry) * 1.9, z - Math.sin(ry) * 1.9, k * 2 + (st.side > 0 ? 1 : 0));
          // the colour: the environment's tint, rust on old cars, snow or autumn on the green
          if (st.rust) Dc.set(set.carCols[Math.floor(dhHash(k, si + 21) * set.carCols.length)]);
          else if (st.tint) Dc.set(st.tint); else Dc.setRGB(1, 1, 1);
          if (sea === 'winter' && !env.tunnel && st.k !== 'drift') Dc.lerp(col('#ffffff'), .15); else if (sea === 'fall' && (st.k === 'pine' || st.k === 'jungle' || st.k === 'scrub')) Dc.multiply(col('#ffb070'));
          M.setColorAt(i, Dc);
        }
        for (const [M, c] of [[st.m, n], [st.m2, n2]]) if (M) { M.count = c; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; }
      }
    }
  }

  /* ---------- the environment: sky, fog, ground, road, weather ----------
     The road is cut into stretches: every DH_ZL of distance a new environment begins (a sign gantry announces it), and the
     sky, fog, ground and light blend across as the fortress passes the line. */
  const DH_ZL = 470;
  function dhwLook(env) {
    const sea = DHW.sea, sky = col(env.sky).clone(); if (sea === 'winter' && !env.tunnel) sky.lerp(col('#dfe8f0'), .12);
    let wx = env.wx; if (!env.tunnel) { if (sea === 'winter' && wx !== 'rain') wx = 'snow'; else if (sea === 'fall' && (wx === 'dust' || wx === 'wind')) wx = 'leaf'; else if (sea === 'spring' && wx === 'wind') wx = 'pollen'; }
    return { env, sky, fog: col(env.fog).clone(), ground: col(env.tunnel ? '#202024' : sea === 'winter' ? dhMix(env.ground, '#eef2f6', .3) : sea === 'fall' ? dhMix(env.ground, '#8a5a2a', .25) : env.ground).clone(),
      road: col(env.road).clone().multiplyScalar(1.6), hg: col(env.ground).clone(), hc: col(env.tunnel ? '#9aa0b0' : '#ffffff').clone(), light: env.light, fogK: env.fogK || 1, wx };
  }
  const DHL = {};
  function dhwLookMix(A, B, f) {
    if (!DHL.sky) for (const k of ['sky', 'fog', 'ground', 'road', 'hg', 'hc']) DHL[k] = new THREE.Color();
    for (const k of ['sky', 'fog', 'ground', 'road', 'hg', 'hc']) DHL[k].copy(A[k]).lerp(B ? B[k] : A[k], B ? f : 0);
    const L = B ? A.light + (B.light - A.light) * f : A.light, fk = B ? A.fogK + (B.fogK - A.fogK) * f : A.fogK;
    (DHW.skyC || (DHW.skyC = new THREE.Color())).copy(DHL.sky); DHW.sc.fog.color.copy(DHL.fog);
    DHW.M.ground.color.copy(DHL.ground); DHW.M.road.color.copy(DHL.road); DHW.fogK = fk; DHW.lightK = L;
    DHW.hemi.intensity = .55 * L; DHW.sun.intensity = .62 * L; DHW.hemi.color.copy(DHL.hc); DHW.hemi.groundColor.copy(DHL.hg);
    const cur = B && f >= .5 ? B : A, wq = DHW.ovWx || DHW.wxP || cur.wx; DHW.env = cur.env; if (DHW.wxK !== wq) { DHW.wxK = wq; dhwWxSet(wq); }
  }
  // the next place along the road, from the level's region (never the same twice in a row when the region has more, never two tunnels running)
  function dhEnvNext(L, zi, prev) {
    const P = dhRegPool(L), pk = prev.key || prev.id; let i = Math.floor(dhHash(L * 131 + zi * 17, 29) * P.length);
    for (let n = 0; n < P.length; n++) { const e = P[(i + n) % P.length]; if ((e.key || e.id) !== pk && !(e.tunnel && prev.tunnel)) return e; }
    return P[0];
  }
  // a single environment (the garage, or the start of a level): the road ahead is all one place until the next stretch
  function dhwEnv(env, L) {
    if (!DHW.init) return; DHW.sea = (() => { try { return seaB(); } catch (e) { return 'summer'; } })();
    const Z0 = DHW.zone; if (Z0) { dhwSetDrop(Z0.A); dhwSetDrop(Z0.B); }
    DHW.zone = { A: dhwStripSet(env), LA: dhwLook(env), B: null, LB: null, Db: 1e12, zi: 0, L: L || 0 }; DHW.wxK = '';
    dhwLookMix(DHW.zone.LA, null, 0); dhwSign(null); DHW.envK = env.key || env.id;
  }
  // a level starts: its first environment now, the next one DH_ZL down the road
  function dhwZoneRun(env, L) { dhwEnv(env, L); dhwZoneNext(DH_ZL); }
  function dhwZoneNext(Db) {
    const Z = DHW.zone;
    // a fork in the road: the land past it is decided by the route taken (see 97f)
    if (dhForkWant(Z)) { Z.zi++; Z.B = null; Z.LB = null; Z.Db = Db + 120; dhwSign(null); Z.fork = dhForkMake(Z, Z.Db); return; }
    Z.fork = null; const nx = dhEnvNext(Z.L, ++Z.zi, Z.A.env); Z.B = dhwStripSet(nx); Z.LB = dhwLook(nx); Z.Db = Db; dhwSign(nx);
  }
  // every frame: blend toward the next place as its line comes up; once the old place is out of sight, roll on
  function dhwZoneStep(dist) {
    const Z = DHW.zone; if (!Z) return;
    if (!Z.B && Z.fork && !DH.run) Z.fork = null;
    if (!Z.B) { dhwLookMix(Z.LA, null, 0); DHW.ceil.visible = !!Z.A.env.tunnel; DHW.ceilZ = null; if (DHW.sign) DHW.sign.visible = false; return; }
    const f = Math.max(0, Math.min(1, (dist - (Z.Db - 90)) / 160)), fs = f * f * (3 - 2 * f);
    dhwLookMix(Z.LA, Z.LB, fs);
    if (f >= .5 && !Z.told) { Z.told = 1; const d = dhS(); if (d && !d.envs[Z.B.env.id]) { d.envs[Z.B.env.id] = 1; dhAchCheck(); } if (DH.run && typeof dhuBanner === 'function') dhuBanner(Z.B.env.n, 'Now entering', 'env'); }
    // the tunnel's roof starts (or stops) at the line
    const zb = -Z.Db + dist, tA = Z.A.env.tunnel, tB = Z.B.env.tunnel; DHW.ceil.visible = !!(tA || tB); DHW.ceilZ = tB ? zb - 350 : zb + 350;
    if (DHW.sign) { DHW.sign.position.z = zb; DHW.sign.visible = zb > DH_VIEW0 - 20 && zb < DH_VIEW1 && !(DHW.bcam > .4 && DH.run && DH.run.boss); }
    if (dist > Z.Db + DH_VIEW1 + 30) {   // the old stretch is all behind the camera now
      dhwSetDrop(Z.A); Z.A = Z.B; Z.LA = Z.LB; Z.B = null; Z.LB = null; Z.told = 0; DHW.envK = Z.A.env.key || Z.A.env.id; dhwZoneNext(Math.max(Z.Db + DH_ZL, dhRouteEnd(Z.Db)));
    }
  }
  // the gantry over the road at the line, with the next place's name on a green highway sign
  function dhwSign(env) {
    if (!DHW.sign) { const b = new GB(); for (const x of [-DH_RW - 1, DH_RW + 1]) { dB(b, x, 7, 0, .7, 14, .7, '#7a7f86'); dB(b, x, .3, 0, 1.6, .6, 1.6, '#5a5d62'); } dB(b, 0, 13.4, 0, DH_RW * 2 + 3, .5, .5, '#7a7f86'); dB(b, 0, 12.4, 0, DH_RW * 2 + 3, .3, .3, '#6a6f76');
      DHW.sign = new THREE.Group(); DHW.sign.add(new THREE.Mesh(b.build(), DHW.M.v)); DHW.signTex = document.createElement('canvas'); DHW.signTex.width = 1024; DHW.signTex.height = 256;
      const tx = new THREE.CanvasTexture(DHW.signTex); DHW.signMat = basic(0xffffff, { map: tx }); const pl = new THREE.Mesh(new THREE.PlaneGeometry(34, 8.5), DHW.signMat); pl.position.set(0, 9.4, .32); DHW.sign.add(pl);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(34.4, 8.9, .4), toon(0x1f5f3a)); bk.position.set(0, 9.4, .05); DHW.sign.add(bk); DHW.sign.visible = false; DHW.sc.add(DHW.sign); }
    if (!env) { DHW.sign.visible = false; return; }
    const g = DHW.signTex.getContext('2d'); g.fillStyle = '#1f6a3e'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = '#f2f2ea'; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
    g.fillStyle = '#f2f2ea'; g.textAlign = 'center'; g.font = '700 46px Nunito, sans-serif'; g.fillText('NOW ENTERING', 512, 86);
    let fs = 92; g.font = `400 ${fs}px 'Lilita One', sans-serif`; while (g.measureText(env.n.toUpperCase()).width > 940 && fs > 40) { fs -= 4; g.font = `400 ${fs}px 'Lilita One', sans-serif`; } g.fillText(env.n.toUpperCase(), 512, 196);
    DHW.signMat.map.needsUpdate = true;
  }
  const DH_WX = { dust: ['#c8b08a', .35, [-6, -1, 2], 0], snow: ['#ffffff', .4, [-1, -4, 3], 1], rain: ['#9ab8d8', .22, [-1, -40, 8], 0], leaf: ['#d8782a', .45, [-3, -2, 3], 1], ash: ['#b8b4ae', .3, [-1, -1.5, 2], 1],
    pollen: ['#f8e87a', .25, [0, .3, 1], 1], drip: ['#8ab0d0', .2, [0, -14, 0], 0], fog: ['#e8ece4', 1.6, [-1, 0, 1], 0], wind: ['#c8c0b0', .25, [-12, 0, 4], 0], storm: ['#a8c0dc', .24, [-5, -48, 10], 0] };
  function dhwWxSet(k) {
    const W = DH_WX[k] || DH_WX.dust, P = DHW.wx; P.material.color.set(W[0]); P.material.size = W[1]; P.material.opacity = k === 'fog' ? .3 : .85; DHW.wxV = W[2]; DHW.wxW = W[3]; DHW.isSnow = k === 'snow'; P.visible = !DHW.isSnow; if (DHW.snowM) DHW.snowM.visible = DHW.isSnow;
    DHW.isRain = k === 'rain' || k === 'storm'; if (DHW.rainL) { DHW.rainL.material.color.set(W[0]); DHW.rainL.material.opacity = k === 'storm' ? .7 : .55; }
  }
  function dhwWxStep(dt) {
    const P = DHW.wx, a = P.geometry.attributes.position, v = DHW.wxV, n = Math.min(a.count, DHW.wxN || a.count), sp = DH.run ? DH.run.spd : 0, cz = DHW.camT.z;
    P.geometry.setDrawRange(0, n); if (DHW.snowM) DHW.snowM.count = n;
    // rain falls as streaks (full weather effects), as drops otherwise
    const lines = DHW.isRain && DHW.wxLines && DHW.rainL; if (DHW.rainL) DHW.rainL.visible = !!lines; if (DHW.isRain) P.visible = !lines;
    for (let i = 0; i < n; i++) {
      let x = a.getX(i) + v[0] * dt + (DHW.wxW ? Math.sin(DHW.t * 1.3 + i) * dt * 1.2 : 0), y = a.getY(i) + v[1] * dt, z = a.getZ(i) + (v[2] + sp) * dt;
      if (y < 0 || y > 40 || z > cz + 40 || z < cz - 120 || x < -60 || x > 60) { x = (Math.random() - .5) * 110; y = 2 + Math.random() * 30; z = cz - 110 + Math.random() * 140; }
      a.setXYZ(i, x, y, z);
    }
    a.needsUpdate = true;
    if (lines) { const L = DHW.rainL.geometry.attributes.position, k = .045; for (let i = 0; i < n; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i); L.setXYZ(i * 2, x, y, z); L.setXYZ(i * 2 + 1, x - v[0] * k, y - v[1] * k, z - (v[2] + sp) * k); } L.needsUpdate = true; DHW.rainL.geometry.setDrawRange(0, n * 2); }
    if (DHW.isSnow && DHW.snowM) { const M = DHW.snowM, t = DHW.t;
      for (let i = 0; i < n; i++) { const h = (i * .6180339) % 1; Dm4.makeRotationFromEuler(De.set(t * (.3 + h * .5) + i, t * (.25 + h * .4) + i * .3, i * .7)); Dm4.scale(Dv.setScalar(.12 + h * h * .2)); Dm4.setPosition(a.getX(i), a.getY(i), a.getZ(i)); M.setMatrixAt(i, Dm4); }
      M.instanceMatrix.needsUpdate = true; }
  }

  /* ---------- the fortress ---------- */
  // Rebuilt whenever the save changes (DH.ver): one merged hull (deck slabs, skirts, rails, plow, cab, deco, every piece's
  // base), a textured deck top, instanced wheels, the turning heads of the equipment, the flag, lights and windows.
  function dhwFortBuild() {
    const d = dhS(), deck = dhDeckNow(), e = d.exp, CS = DH_CS, SK = dhSkNow(), cos = c => SK && c in SK.cos ? SK.cos[c] : dhCos(c).v, paint = cos('paint'), rustK = cos('rust'), mark = cos('mark');
    const old = DHSK.shoot ? null : DHW.fort; if (old) { DHW.sc.remove(old.g); old.g.traverse(o => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); }); for (const m of [old.hlM, old.hlPM, old.hlGM]) if (m) m.dispose(); }
    let seed = 7; const sr = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const wr = 1 + .2 * e.wheel, Yd = wr * 1.15 + .7, b = new GB(), top = new GB(), F = { g: new THREE.Group(), heads: [], wheels: [], ex: [], lights: [], yd: Yd, wr, bulbs: [], sparks: [] };
    const P = dhPlats(), paintOf = s => SK ? paint : s && P[s - 1] && P[s - 1].c && DH_CBY[P[s - 1].c] ? DH_CBY[P[s - 1].c].v : paint;   // a platform can have its own paint (97i)
    const plate = (pt = paint) => sr() < rustK * .7 ? dhMix(pt, '#7a3a1a', .35 + sr() * .45) : dhMix(pt, '#ffffff', (sr() - .5) * .12);
    const dark = '#3a3d44', steel = '#6b7078', rail = '#4a4d54';
    // which cells are deck, per section; the cab's cells count as deck for the hull
    const has = (s, x, z) => deck.cells.has(deck.key(s, x, z));
    const zOf = (s, z) => dhRow(deck, s, z) * CS;
    let minZ = 1e9, maxZ = -1e9; const segs = [];
    for (const [key, t] of deck.cells) {
      const [s, x, z] = key.split(':').map(Number), x0 = x * CS, z0 = zOf(s, z), x1 = x0 + CS, z1 = z0 + CS; minZ = Math.min(minZ, z0); maxZ = Math.max(maxZ, z1);
      const low = t === 'side' || t === 'front' ? .15 : 0, y1 = Yd - low, pt = paintOf(s);
      b.box(x0, y1 - .7, z0, x1, y1, z1, dhMix(pt, '#222', .35));
      if (t !== 'cab') { const u0 = x / 2, u1 = (x + 1) / 2, v0 = z0 / CS / 2, v1 = z1 / CS / 2; top.quad([x0, y1 + .01, z0], [x0, y1 + .01, z1], [x1, y1 + .01, z1], [x1, y1 + .01, z0], col('#ffffff'), [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]); }
      // skirts and rails on every outside edge
      const edges = [[x - 1, z, x0, z0, x0, z1], [x + 1, z, x1, z0, x1, z1], [x, z - 1, x0, z0, x1, z0], [x, z + 1, x0, z1, x1, z1]];
      for (const [nx, nz, ax, az, bx2, bz] of edges) {
        if (has(s, nx, nz)) continue;
        const front = nz < z && s === 0 && z === deck.rows0, drop = .45 + .1 * e.armor + (t === 'side' ? -.2 : 0), th = .22 + .02 * e.armor;
        const ox = nx < x ? -th : nx > x ? th : 0, oz = nz < z ? -th : nz > z ? th : 0;
        let pc = plate(pt); if (mark === 'haz' || mark === 'hazgold') pc = ((x + z) & 1) ? '#1c1d21' : mark === 'hazgold' ? '#e8b830' : '#e8c020'; else if (mark === 'check') pc = ((x + z) & 1) ? '#1c1d21' : '#e8e4da'; else if (mark === 'chev' && (front || nz > z)) pc = ((x + z) & 1) ? '#c8302a' : '#e8e4da';
        segs.push({ k: nx !== x ? 'side' : nz > z ? 'rear' : 'front', mx: (ax + bx2) / 2 + ox, mz: (az + bz) / 2 + oz, ux: ax === bx2 ? 0 : 1, uz: az === bz ? 0 : 1, nx: Math.sign(ox), nz: Math.sign(oz), y1, yb: y1 - .7 - drop, cab: t === 'cab', fr: front, th });
        if (SK && SK.skirt) pc = SK.skirt(pc, x, z, sr, front);
        b.box(Math.min(ax, bx2 + ox), y1 - .7 - drop, Math.min(az, bz + oz), Math.max(ax, bx2) + Math.max(0, ox), y1 + .05, Math.max(az, bz) + Math.max(0, oz), pc);
        if (e.armor) { const mx = (ax + bx2) / 2 + ox * 1.6, mz = (az + bz) / 2 + oz * 1.6; for (const k of [-.55, .55]) dB(b, mx + (ax === bx2 ? 0 : k), y1 - .35, mz + (az === bz ? 0 : k), .14, .14, .14, '#9a9fa6'); if (sr() < e.armor / 12) dB(b, mx, y1 - .5 - drop * .4, mz, ax === bx2 ? .14 : 1.4, .9, az === bz ? .14 : 1.4, plate()); }
        if (t !== 'cab' && !front && !SK.edge) { const px = ax + ox * .4, pz = az + oz * .4; dB(b, px, y1 + .45, pz, .1, .9, .1, rail); dB(b, (ax + bx2) / 2 + ox * .4, y1 + .88, (az + bz) / 2 + oz * .4, ax === bx2 ? .08 : CS, .08, az === bz ? .08 : CS, rail); F.bulbs.push([(ax + bx2) / 2 + ox * .4, y1 + .95, (az + bz) / 2 + oz * .4]); }
      }
    }
    // the chassis under each section, axles and wheels
    const secs = [{ x0: -deck.W / 2 * CS, x1: deck.W / 2 * CS, z0: 0, z1: deck.L * CS, wz: [] }];
    for (let z = 1.5; z < deck.L - .5; z += 2.6) secs[0].wz.push(z * CS);
    for (const sc of deck.secs) { const z0 = sc.z0 * CS, wz = []; for (let z = 1.5; z < sc.L - .5; z += sc.L > 8 ? 2.6 : 3) wz.push(z0 + z * CS); secs.push({ x0: -sc.W / 2 * CS, x1: sc.W / 2 * CS, z0, z1: z0 + sc.L * CS, wz }); }
    for (const sc of secs) {
      dB(b, 0, Yd - 1.05, (sc.z0 + sc.z1) / 2, (sc.x1 - sc.x0) * .55, .5, sc.z1 - sc.z0 - .4, dark);
      for (const wz of sc.wz) { dB(b, 0, wr, wz, sc.x1 - sc.x0 + .2, .35, .35, '#2a2c30'); for (const sx of [sc.x0 - .35, sc.x1 + .35]) F.wheels.push([sx, wr, wz, sx < 0 ? -1 : 1]); }
    }
    // the plow: a wedge of hazard-striped steel at the very front, teeth on it from the second front level
    { const zf = deck.rows0 * CS, w = (deck.F ? deck.Wf : deck.W) * CS + .4, dep = 1.3 + .45 * e.front, hh = Yd - .1;
      for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(w / 2 + .3, hh, .35); b.geo(g, M4(s * w / 4, hh / 2 + .15, zf - dep / 2, -.25, s * .42, 0), mark === 'haz' || mark === 'hazgold' ? '#d8b020' : dhMix(paint, '#555', .3)); g.dispose(); }
      for (let i = 0; i < 6; i++) dB(b, -w / 2 + .5 + i * (w - 1) / 5, hh * .55, zf - dep * (1 - Math.abs(i - 2.5) / 2.5 * .45) - .25, .3, hh * .8, .3, i & 1 ? '#1c1d21' : '#c8b030');
      if (e.front >= 2) for (let i = 0; i < 4 + e.front; i++) { const x = -w / 2 + .6 + i * (w - 1.2) / (3 + e.front); dK(b, x, .9, zf - dep * (1 - Math.abs(x) / w * .9) - .7, .22, 1.1, '#c8ccd2', 5); const g = new THREE.ConeGeometry(.2, 1.1, 5); b.geo(g, M4(x, .9, zf - dep * (1 - Math.abs(x) / w * .9) - .6, -Math.PI / 2, 0, 0), '#c8ccd2'); g.dispose(); } }
    // the cab
    const cabS = cos('cab'), lvC = Math.min(6, e.cabin + Math.floor(d.tier / 3)), cH = 2.3 + .75 * lvC, cx0 = -2, cx1 = 2, cz0 = 0, cz1 = 4, cy0 = Yd;
    const win = new GB(), wc = '#ffd27a', glass = '#24303c', tall = new GB();
    const C = { Yd, cy0, cH, deck, CS, sr, RX: deck.W / 2 * CS, LZ: deck.L * CS, minZ, maxZ, F, paint, segs, frontFree: minZ >= -.01, hdz: 0 };   // what a skin builds with (97q)
    if (SK.cab) SK.cab(b, win, tall, C); else
    if (cabS === 'bunker') { dB(b, 0, cy0 + cH * .4, 2.1, 4.2, cH * .8, 3.8, dhMix(paint, '#333', .25)); dR(b, 0, cy0 + cH * .55, .2, 4.2, cH * .7, 1.2, dhMix(paint, '#333', .3), -.5); dB(win, 0, cy0 + cH * .6, -.15, 3.2, .25, .1, wc); for (let i = 0; i < 6; i++) dS(b, -1.6 + i * .64, cy0 + cH * .8 + .2, 3.5, .38, '#b8a878', 1, .6, 1, 6); }
    else if (cabS === 'cathedral') { dB(b, 0, cy0 + cH / 2, 2, 4, cH, 4, '#8a8478'); dK(b, 0, cy0 + cH + 1.4, 2, 3, 2.8, '#5a4a3e', 4, Math.PI / 4); dC(b, 0, cy0 + cH + 3.6, 2, .08, 1.6, '#c8a030', 0, 0, 4); dB(b, 0, cy0 + cH + 4, 2, .7, .1, .1, '#c8a030'); dS(win, 0, cy0 + cH * .7, -.02, .75, wc, 1, 1, .1, 10); dB(win, 0, cy0 + cH * .35, -.02, 2.6, .9, .1, wc); }
    else if (cabS === 'throne') { dB(b, 0, cy0 + cH / 2, 2, 4.2, cH, 4.2, dhMix(paint, '#6a4a2a', .3)); for (let i = 0; i < 5; i++) dK(b, -1.8 + i * .9, cy0 + cH + .5, .2, .28, 1, '#e8b830', 5); dB(b, 0, cy0 + cH, 2, 4.4, .25, 4.4, '#e8b830'); dB(win, 0, cy0 + cH * .55, -.12, 3.4, cH * .45, .1, wc); }
    else if (cabS === 'shack') { dB(b, 0, cy0 + cH / 2, 2, 4, cH, 4, '#7a5a3e'); for (let y = .4; y < cH; y += .5) dB(b, 0, cy0 + y, -.02, 4.02, .06, .04, '#5a3e2a'); dR(b, 0, cy0 + cH + .3, 2, 4.8, .15, 4.8, '#9aa0a8', .2); dC(b, 1.4, cy0 + cH + 1, 3.2, .2, 1.8, '#3a3a3e'); dB(win, -.8, cy0 + cH * .6, -.04, 1.4, .9, .1, wc); }
    else { dB(b, 0, cy0 + cH / 2, 2, 4, cH, 4, dhMix(paint, '#ffffff', .08)); dB(b, 0, cy0 + cH + .1, 2, 4.3, .2, 4.3, dark); dB(b, 0, cy0 + cH * .6, -.06, 3.4, cH * .32, .1, glass); dB(win, 0, cy0 + cH * .6, -.08, 3.2, cH * .26, .06, '#ffe8b0'); for (const s of [-1, 1]) dB(win, s * 2.02, cy0 + cH * .6, 1.6, .08, cH * .26, 1.4, wc); }
    if (!SK.cab) for (let f = 1; f < lvC; f++) dB(b, 0, cy0 + cH * f / lvC, 2, 4.1, .12, 4.1, dark);
    { const zf = deck.rows0 * CS, w = (deck.F ? deck.Wf : deck.W) * CS + .4, dep = 1.3 + .45 * e.front; F.saws = []; dhwHullDeco(b, win, F.g, F.saws, segs, { zf, w, dep, hh: Yd - .1 }, d.hull); }
    if (deck.secs.length) dhwPlatDeco(b, win, F, deck, Yd, paintOf); else F.pa = null;   // the convoy's platforms (97i)
    dhSkBuild(SK, b, win, tall, C);   // the skin's rails and edge dressing, on every outside edge (97q)
    // headlights, the emblem, smokestacks
    const hc = cos('head');
    for (const s of [-1, 1]) for (let i = 0; i < 1 + (e.front >= 1 ? 1 : 0); i++) { const hx = s * (1.2 + i * .9), hy = Yd + .35, hz = C.hdz; dC(b, hx, hy, hz - .15 - i * .05, .32, .3, dark, Math.PI / 2, 0, 10); dS(win, hx, hy, hz - .3, .25, hc, 1, 1, .4, 8); F.lights.push([hx, hy, hz - .3]); (F.hlP = F.hlP || []).push([hx, hy, hz - .36]); }
    const ems = cos('emb'); if (ems) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), basic(0xffffff, { map: dhwEmbTex(ems), transparent: true })); m.position.set(0, cy0 + cH - .75, -.12); m.rotation.y = Math.PI; F.g.add(m); }
    const nStacks = SK.stacks ? 0 : 2 + (e.deco >= 3 ? 2 : 0); if (SK.stacks) SK.stacks(b, C);
    for (let i = 0; i < nStacks; i++) { const sx = (i % 2 ? 1 : -1) * (1.5 - Math.floor(i / 2) * .6), sz = 3.7, sh = cH + 1.6 + Math.floor(i / 2) * .6; dC(b, sx, cy0 + sh / 2, sz, .22, sh, '#4a4040', 0, 0, 8); dC(b, sx, cy0 + sh, sz, .3, .3, '#2a2626', 0, 0, 8); F.ex.push([sx, cy0 + sh + .2, sz]); }
    // industrial dressing, one more thing per level
    const D = SK.id === 'survivor' ? e.deco : 0, RX = deck.W / 2 * CS, LZ = deck.L * CS;
    if (D >= 1) { dC(b, -1.6, cy0 + cH + 1.5, 3.4, .05, 3, '#2a2a2e', 0, 0, 4); dS(win, -1.6, cy0 + cH + 3, 3.4, .1, '#ff4040'); }
    if (D >= 2) for (const s of [-1, 1]) dC(b, s * (RX + .45), Yd - 1, LZ / 2, .2, LZ * .8, '#6a5a4a', Math.PI / 2, 0, 8);
    if (D >= 4) { dC(b, 1.3, cy0 + cH + .5, 1, .45, .6, '#3a3d44', Math.PI / 2.5, 0, 10); dS(win, 1.3, cy0 + cH + .7, .7, .3, '#fff6d0', 1, 1, .4); }
    if (D >= 5) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) dC(b, s * (RX + .6), Yd + .1, LZ - 1 - i * 1.3, .55, 1.4, '#5a6a5a', 0, 0, 10);
    if (D >= 6) { dB(b, RX - 1, Yd + 2.2, LZ - 1, .4, 4.4, .4, '#c8a030'); dR(b, RX - 2.6, Yd + 4.3, LZ - 1, 3.6, .3, .3, '#c8a030', 0, 0, .25); dC(b, RX - 4.2, Yd + 3.2, LZ - 1, .03, 1.6, '#2a2a2e'); dB(b, RX - 4.2, Yd + 2.3, LZ - 1, .5, .4, .5, '#6a6f76'); }
    if (D >= 7) { dC(b, .4, cy0 + cH + .9, 3.2, .06, 1.2, '#5a5d62'); dS(b, .4, cy0 + cH + 1.6, 3.2, .7, '#c8ccd2', 1, .35, 1, 10); }
    if (D >= 8) for (let i = 0; i < Math.round(deck.W * .9); i++) dS(b, -deck.W + 1 + i * 2.2, Yd + .25, deck.rows0 * CS - .2, .5, '#b8a878', 1.1, .55, .8, 6);
    if (D >= 9) for (const s of [-1, 1]) dT(b, s * (RX + .5), Yd - .6, LZ * .3, .7, .28, '#1c1d21', 0, Math.PI / 2, 10);
    if (D >= 10) for (const s of [-1, 1]) { dC(b, s * 1.6, cy0 + cH + .5, 2.2, .2, .6, '#3a3d44'); F.lights.push([s * 1.6, cy0 + cH + .95, 2.2, 'beacon']); dS(win, s * 1.6, cy0 + cH + .95, 2.2, .26, '#ffa020'); }
    // the flag at the back
    const fh = cH + 2.5, fx = RX - .4, fz = Math.max(4.5, LZ - .6);
    dC(b, fx, Yd + fh / 2, fz, .07, fh, '#3a3d44', 0, 0, 6); dS(b, fx, Yd + fh + .1, fz, .14, '#c8a030');
    const flagC = cos('flag');
    if (flagC) { const fg = new THREE.PlaneGeometry(2.2, 1.3, 8, 3); fg.translate(1.1, 0, 0); const fm = new THREE.Mesh(fg, DHW.M.flag.clone()); fm.material.color.set(flagC); fm.position.set(fx, Yd + fh - .7, fz); fm.rotation.y = Math.PI / 2; F.g.add(fm); F.flag = fm; F.flag0 = Float32Array.from(fg.attributes.position.array); }
    // the equipment: each piece's base merged into the hull; its head turns on its own
    for (const it of d.items) {
      if (!it.on) continue; const q = DH_QBY[it.id], [w, l] = dhFoot(q, it.r), x = (it.x + w / 2) * CS, z = (dhRow(deck, it.s, it.z) + l / 2) * CS, ry = -it.r * Math.PI / 2;
      const em = dhEqModel(it.id, it.lv); const base = new THREE.Matrix4().compose(new THREE.Vector3(x, Yd, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1));
      dhwMergeInto(b, em.base, base); em.base.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      if (em.head) { const hg = em.head; hg.position.set(x, Yd + em.hy, z); hg.rotation.y = ry; hg.userData.ry0 = ry; F.g.add(hg); F.heads.push({ u: it.u, g: hg, spin: em.spin, yaw: ry, ry0: ry, x, z, y: Yd + em.hy, tip: em.tip, q, it }); }
      else F.heads.push({ u: it.u, g: null, x, z, y: Yd + em.hy, q, it, yaw: ry, ry0: ry, tip: em.tip });
      if (em.glow) { dS(win, x, Yd + em.glow[1], z, em.glow[0], em.glow[2]); }
    }
    dhConvHeads(F);
    const hull = new THREE.Mesh(b.build(), DHW.M.hull); F.g.add(hull); const ol = new THREE.Mesh(hull.geometry, DHW.M.ol); ol.userData.keep = 1; F.g.add(ol);
    const dm = DHW.M.deck.clone(); dm.vertexColors = false; dm.map = dhwDeckTex(cos('deck')); dm.color.set(SK.deckTint || dhMix('#ffffff', paint, .15)).multiplyScalar(.9); const dt2 = new THREE.Mesh(top.build(), dm); F.g.add(dt2);
    if (win.p.length) { F.win = new THREE.Mesh(win.build(), basic(0xffffff, { vertexColors: true })); F.g.add(F.win); }
    if (tall.p.length) { F.tall = new THREE.Mesh(tall.build(), dhSkTallMat()); F.g.add(F.tall); }   // a skin's tall tower: see-through on the road (97q)
    F.skTop = C.tallTop || 0; dhSkFx(F, SK, C);
    // wheels: one instanced mesh, turned every frame
    if (!DHW.G.wheel || DHW.wheelK !== cos('wheel') + (dhS().cos.wheel === 'wheel_spike' ? 's' : '')) {
      const wb = new GB(); dC(wb, 0, 0, 0, 1, .9, '#1c1d21', 0, Math.PI / 2, 14); dC(wb, .02, 0, 0, .55, .95, cos('wheel'), 0, Math.PI / 2, 10); for (let i = 0; i < 8; i++) dB(wb, 0, Math.cos(i / 8 * TAU) * .93, Math.sin(i / 8 * TAU) * .93, .95, .18, .3, '#2a2b30');
      if (dhS().cos.wheel === 'wheel_spike') { const g = new THREE.ConeGeometry(.12, .5, 5); wb.geo(g, M4(.6, 0, 0, 0, 0, -Math.PI / 2), '#c8ccd2'); g.dispose(); }
      DHW.G.wheel = wb.build(); DHW.wheelK = cos('wheel') + (dhS().cos.wheel === 'wheel_spike' ? 's' : '');
    }
    F.wm = new THREE.InstancedMesh(SK.tire ? dhSkWheel(SK) : DHW.G.wheel, DHW.M.v, F.wheels.length); F.wm.userData.keep = 1; F.wm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(F.wheels.length * 3).fill(1), 3); /* every M.v instanced mesh carries colours: r128 shares one program across them */ F.wm.frustumCulled = false; F.g.add(F.wm);
    // the string lights along the rails
    const lt = cos('lt'); if (lt && F.bulbs.length) { const g = new THREE.SphereGeometry(.12, 6, 4), m = new THREE.InstancedMesh(g, basic(0xffffff), F.bulbs.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(F.bulbs.length * 3), 3);
      F.bulbs.forEach((p, i) => m.setMatrixAt(i, Dm4.makeTranslation(p[0], p[1], p[2]))); m.frustumCulled = false; F.g.add(m); F.lt = m; F.ltC = lt; }
    // the headlight pools on the road, the shield bubble and the blob shadow
    // headlights: a beam from each lamp, fanning out along the road and fading with distance (strong at night, faint by
    // day), a pool of light just ahead of the plow, and glare on the lamps themselves
    { F.hl = new THREE.Group(); F.g.add(F.hl); const z0 = Math.min(-.4, minZ) - .3, bm = basic(0xffffff, { map: dhwBeamTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      bm.color.set(hc).lerp(Dc.set('#ffffff'), .35); F.hlM = bm; const bg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -.5); F.hlB = [];
      const lp = F.hlP || [[-1.2, Yd, -.3], [1.2, Yd, -.3]], xs = [Math.min(...lp.map(p => p[0])), Math.max(...lp.map(p => p[0]))];
      for (const x of xs) { const m = new THREE.Mesh(bg, bm); m.position.set(x, .16, z0); m.rotation.y = x < 0 ? .13 : -.13; m.renderOrder = 2; F.hl.add(m); F.hlB.push(m); }
      const pm = DHW.M.glow.clone(); pm.color.set(hc).multiplyScalar(.6); F.hlPM = pm; const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm); pool.scale.set(Math.max(6, xs[1] - xs[0] + 5), 1, 7); pool.position.set(0, .15, z0 - 3); F.hl.add(pool);
      const gm = new THREE.SpriteMaterial({ map: X.glowTex, color: new THREE.Color(hc).lerp(Dc.set('#ffffff'), .5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); F.hlGM = gm;
      for (const p of lp) { const sp = new THREE.Sprite(gm); sp.position.set(p[0], p[1], p[2] - .1); sp.scale.setScalar(1.5); F.hl.add(sp); } }
    F.sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0x000000, { map: X.shadowTex, transparent: true, depthWrite: false, opacity: .55 })); F.sh.scale.set(deck.half * CS * 2 + 4, 1, maxZ - minZ + 5); F.sh.position.set(0, .04, (minZ + maxZ) / 2); F.g.add(F.sh);
    F.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), DHW.M.dome); F.dome.scale.set(deck.half * CS + 2, 5 + lvC * .4, (maxZ - minZ) / 2 + 2); F.dome.position.set(0, Yd, (minZ + maxZ) / 2); F.dome.visible = false; F.g.add(F.dome);
    F.minZ = minZ; F.maxZ = maxZ; F.len = maxZ - minZ; F.len0 = (deck.L + deck.R - deck.rows0) * CS; F.half = deck.half * CS; F.cabH = cH; F.top = cy0 + cH;
    if (DHSK.shoot) return F;   // a picture of a skin for its card (97q): not put on the road
    DHW.sc.add(F.g); DHW.fort = F; DHW.fortV = DH.ver; dhpFortBuilt(F, deck, zOf);
  }
  // a headlight beam on the road: narrow and bright at the lamp, wide and faint at the far end, soft at the edges
  let DHW_BEAM = null;
  function dhwBeamTex() {
    if (DHW_BEAM) return DHW_BEAM; const W = 64, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H);
    for (let j = 0; j < H; j++) { const t = 1 - j / (H - 1), half = .3 + .7 * Math.pow(t, .65), fall = Math.pow(1 - t, 1.15) * (t < .03 ? .4 + t / .05 : 1);
      for (let i = 0; i < W; i++) { const u = Math.abs(i / (W - 1) - .5) * 2 / half, e = u >= 1 ? 0 : Math.pow(1 - u * u, 1.5), a = Math.round(255 * fall * e), o = (j * W + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = a; } }
    x.putImageData(im, 0, 0); return (DHW_BEAM = new THREE.CanvasTexture(c));
  }
  /* ---------- hull add-ons on the outside of the hull ----------
     segs: every outside edge of the hull (k: side, rear or front; m: its middle, u: along it, n: outward; y1 the deck top,
     yb the skirt's bottom). pl: the plow. H: id -> level. Static parts go into the hull's merged geometry (b) or the lit one
     (win); the saws are their own meshes (g), so they can spin. */
  function dhwHullDeco(b, win, g, saws, segs, pl, H) {
    const has = id => H && H[id] ? H[id] : 0, steel = '#9aa0a8', dark = '#3a3d44', rust = '#8a4a2a';
    // a cone pointing along (nx, nz) (or straight up)
    const spike = (x, y, z, nx, nz, r, h, c) => { const gm = new THREE.ConeGeometry(r, h, 5); b.geo(gm, M4(x + nx * h / 2, y, z + nz * h / 2, nz ? nz * Math.PI / 2 : 0, 0, nx ? -nx * Math.PI / 2 : 0), c); gm.dispose(); };
    for (const S of segs) {
      if (S.k === 'front') continue;
      const L = DH_CS, at = (t, out, y) => [S.mx + S.ux * t + S.nx * out, y, S.mz + S.uz * t + S.nz * out], ry = S.ux ? Math.PI / 2 : 0, side = S.k === 'side';
      if (side) {
        const lw = has('wire'); if (lw) {
          for (const t of [-L / 2 + .1, L / 2 - .1]) { const [x, y, z] = at(t, .35, S.y1 + .45); dB(b, x, y, z, .1, 1.1, .1, '#5a4a3a'); }
          const rows = lw >= 3 ? 2 : 1; for (let rI = 0; rI < rows; rI++) for (let i = 0; i < 5 + (lw >= 5 ? 2 : 0); i++) { const n = 5 + (lw >= 5 ? 2 : 0), [x, y, z] = at(-L / 2 + (i + .5) * L / n, .38 + rI * .12, S.y1 + .7 - rI * .55); dT(b, x, y, z, .26 + lw * .02, .035, i & 1 ? '#8a8f96' : '#a8acb2', 0, ry + .5, 8); }
          for (let i = 0; i < 4 + lw; i++) { const [x, y, z] = at(-L / 2 + (i + .5) * L / (4 + lw), .38, S.y1 + .95); dB(b, x, y, z, .12, .04, .12, '#c8ccd2'); } }
        const ls = has('spikes'); if (ls) for (let i = 0; i < 2 + (ls >= 3 ? 1 : 0) + (ls >= 5 ? 1 : 0); i++) { const n = 2 + (ls >= 3 ? 1 : 0) + (ls >= 5 ? 1 : 0), [x, y, z] = at(-L / 2 + (i + .5) * L / n, .1, (S.y1 + S.yb) / 2); spike(x, y, z, S.nx, S.nz, .13 + ls * .015, .7 + ls * .1, ls >= 4 ? '#d8dde4' : '#a8acb2'); dB(b, x, y, z, .3, .3, .3, dark); }
        const lg = has('grease'); if (lg) { const [x, y, z] = at(0, .2, S.yb + .25); dC(b, x, y, z, .14, .35, '#2a2b30', S.uz ? 0 : Math.PI / 2, S.ux ? 0 : Math.PI / 2, 6); const [x2, , z2] = at(0, .9, 0); dB(b, x2, .04, z2, S.ux ? 1.4 : .9, .03, S.uz ? 1.4 : .9, '#1a1a1c'); if (lg >= 3) { const [x3, y3, z3] = at(.5, .25, S.y1 - .1); dC(b, x3, y3, z3, .18, .5, '#c8a030', 0, 0, 8); } }
        const lsw = has('saws'); if (lsw) { const [x, y, z] = at(0, .28, S.yb + .15); const m = new THREE.Mesh(dhwSawGeo(), DHW.M.hull); m.position.set(x, y, z); m.rotation.set(0, S.nx ? 0 : Math.PI / 2, 0); m.scale.setScalar(.85 + lsw * .07); m.userData.keep = 1; g.add(m); saws.push(m); dB(b, x - S.nx * .1, y + .2, z - S.nz * .1, S.ux ? .5 : .25, .5, S.uz ? .5 : .25, dark); }
        const lk = has('shock'); if (lk) { for (const t of [-L / 2 + .15, L / 2 - .15]) { const [x, y, z] = at(t, .55, S.y1 + .55); dB(b, x, y, z, .1, 1.1, .1, '#3a3020'); for (let j = 0; j < 2 + (lk >= 3 ? 1 : 0); j++) dC(b, x, S.y1 + .3 + j * .35, z, .09, .12, '#e8e0cc', 0, 0, 6); }
          for (let j = 0; j < 2 + (lk >= 3 ? 1 : 0); j++) { const [x, , z] = at(0, .55, 0); dB(win, x, S.y1 + .3 + j * .35, z, S.ux ? L : .05, .05, S.uz ? L : .05, '#7fe8ff'); } }
        const ll = has('lamps'); if (ll && ((S.mx * 7 + S.mz * 3) | 0) % 2 === 0) { const [x, y, z] = at(0, .3, S.y1 + .9); dB(b, x, y - .4, z, .12, .8, .12, dark); dB(b, x, y, z, S.ux ? .7 : .3, .4, S.uz ? .7 : .3, '#2a2b30'); const [x2, y2, z2] = at(0, .47, S.y1 + .9); dB(win, x2, y2, z2, S.ux ? .55 : .04, .28, S.uz ? .55 : .04, '#fff6d0'); }
      } else {
        const lt = has('tail'); if (lt) for (let i = 0; i < 2 + (lt >= 3 ? 1 : 0); i++) { const n = 2 + (lt >= 3 ? 1 : 0); for (const yy of lt >= 5 ? [S.y1 - .2, S.yb + .3] : [(S.y1 + S.yb) / 2]) { const [x, y, z] = at(-L / 2 + (i + .5) * L / n, .05, yy); spike(x, y, z, S.nx, S.nz, .14, .8 + lt * .1, '#c8ccd2'); } }
        const lw = has('wire'); if (lw >= 2) for (let i = 0; i < 4; i++) { const [x, y, z] = at(-L / 2 + (i + .5) * L / 4, .35, S.y1 + .6); dT(b, x, y, z, .24, .035, '#8a8f96', 0, ry + .5, 8); }
      }
    }
    // the mine dropper: a hopper at the back, in the middle of the rearmost edge
    const lm = has('mines'); if (lm) { const R = segs.filter(S => S.k === 'rear'); if (R.length) { const S = R.reduce((a, c) => c.mz > a.mz || (c.mz === a.mz && Math.abs(c.mx) < Math.abs(a.mx)) ? c : a); dB(b, S.mx, S.y1 - .1, S.mz + .5, 1.4, 1, 1, '#4a5a3a'); dR(b, S.mx, S.yb + .1, S.mz + .9, .7, .15, .9, dark, .5); for (let i = 0; i < Math.min(5, lm + 1); i++) dS(b, S.mx - .5 + i * .25, S.y1 + .45, S.mz + .5, .14, i & 1 ? '#e83a2a' : '#3a3d44', 1, .5, 1, 6); } }
    // on the plow
    const { zf, w, dep, hh } = pl, zt = zf - dep;
    const lr = has('ramsp'); if (lr) for (let i = 0; i < 3 + lr; i++) { const x = -w / 2 + .5 + i * (w - 1) / (2 + lr), zz = zf - dep * (1 - Math.abs(x) / w * .9) - .1; spike(x, hh * .45, zz, 0, -1, .2 + lr * .02, 1.1 + lr * .15, '#d8dde4'); }
    const lc = has('catch'); if (lc) { for (let i = 0; i < 7 + lc; i++) { const x = -w / 2 + .3 + i * (w - .6) / (6 + lc); dR(b, x, hh * .4, zt - .9 + Math.abs(x) / w * 1.2, .12, hh * .8, .12, '#c83a2a', -.45); } dR(b, 0, hh * .75, zt - .6, w * .95, .14, .14, '#c83a2a'); dR(b, 0, .35, zt - 1.2, w * .8, .14, .14, '#c83a2a'); }
    const lb = has('blade'); if (lb) { const gm = new THREE.BoxGeometry(w + .6, hh * .75, .25); b.geo(gm, M4(0, hh * .4, zt - 1.5, -.35, 0, 0), '#b8bec6'); gm.dispose(); dR(b, 0, .15, zt - 1.75, w + .7, .08, .35, '#e8ecf0'); for (const sx of [-1, 1]) dR(b, sx * w * .3, hh * .45, zt - .8, .3, .3, 1.6, dark, -.2); }
  }
  // a saw blade (its axis along x: it faces outward on a flank)
  function dhwSawGeo() {
    if (DHW.G.saw) return DHW.G.saw; const sb = new GB(); dC(sb, 0, 0, 0, .55, .06, '#c8ccd2', 0, Math.PI / 2, 16); dC(sb, 0, 0, 0, .14, .12, '#3a3d44', 0, Math.PI / 2, 8);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; dR(sb, 0, Math.cos(a) * .58, Math.sin(a) * .58, .05, .14, .14, '#e8ecf0', a); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; dR(sb, .04, Math.cos(a) * .3, Math.sin(a) * .3, .02, .08, .25, '#8a4a2a', a); }
    DHW.G.saw = sb.build(); DHW.G.saw.userData = { keep: 1 }; return DHW.G.saw;
  }
  // a picture of a hull add-on for the shop: a short piece of skirt (or the plow) wearing it
  const DHHPIC = new Map();
  function dhHullPic(id, lv) {
    const k = id + ':' + (lv || 1); if (DHHPIC.has(k)) return DHHPIC.get(k);
    if (typeof g3Ok !== 'function' || !g3Ok()) return null; if (!G3.scene) g3Setup();
    const h = DH_HBY[id], b = new GB(), win = new GB(), grp = new THREE.Group(), saws = [], H = { [id]: lv || 1 }, y1 = 2.2, yb = .8;
    if (h.spot === 'front') { for (const s of [-1, 1]) { const gm = new THREE.BoxGeometry(2.6, 2, .35); b.geo(gm, M4(s * 1.3, 1.15, -1, -.25, s * .42, 0), '#d8b020'); gm.dispose(); } dB(b, 0, 1.6, 1.5, 5, 1.4, 3, '#6b7078'); dhwHullDeco(b, win, grp, saws, [], { zf: 0, w: 5, dep: 1.3, hh: 2.1 }, H); grp.rotation.set(.45, Math.PI - .8, 0); }
    else if (h.spot === 'rear') { dB(b, 0, 1.6, 0, 4, 1.2, 1.4, '#4a4f58'); dB(b, 0, 1.5, .8, 4, 1.6, .25, '#6b7078'); const segs = [-1, 1].map(t => ({ k: 'rear', mx: t, mz: 1.0, ux: 1, uz: 0, nx: 0, nz: 1, y1, yb })); dhwHullDeco(b, win, grp, saws, segs, { zf: -9, w: 0, dep: 0, hh: 0 }, H); grp.rotation.set(.4, -.7, 0); }
    else { dB(b, 0, 1.6, 0, 1.4, 1.2, 4, '#4a4f58'); dB(b, .8, 1.5, 0, .25, 1.6, 4, '#6b7078'); const segs = [-1, 1].map(t => ({ k: 'side', mx: 1.0, mz: t, ux: 0, uz: 1, nx: 1, nz: 0, y1, yb })); dhwHullDeco(b, win, grp, saws, segs, { zf: -9, w: 0, dep: 0, hh: 0 }, H); grp.rotation.set(.3, -.85, 0); }
    const geos = [b.build()]; grp.add(new THREE.Mesh(geos[0], DHW.M.hull)); if (win.p.length) { geos.push(win.build()); grp.add(new THREE.Mesh(geos[1], basic(0xffffff, { vertexColors: true }))); }
    let c = null; try { c = g3Shoot(grp, geos, 200, 150, .84); } catch (e) { c = null; }
    const url = c ? c.toDataURL() : null; if (url) DHHPIC.set(k, url); return url;
  }
  // a piece's base group into the merged hull (its meshes' geometry moved by its transform)
  function dhwMergeInto(b, grp, m) {
    grp.updateMatrixWorld(true);
    grp.traverse(o => { if (!o.isMesh) return; const mm = new THREE.Matrix4().multiplyMatrices(m, o.matrixWorld); b.geo(o.geometry, mm, '#' + (o.userData.c || o.material.color.getHexString())); });
  }
  // the cab emblem, drawn
  function dhwEmbTex(k) {
    return canvasTex(64, 64, (g, w) => {
      g.translate(32, 32); g.fillStyle = '#e8e0cc'; g.strokeStyle = '#1c1d21'; g.lineWidth = 4;
      const P = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke(); g.fill(); };
      if (k === 'skull') { g.beginPath(); g.arc(0, -4, 20, 0, TAU); g.stroke(); g.fill(); g.fillRect(-11, 10, 22, 12); g.strokeRect(-11, 10, 22, 12); g.fillStyle = '#1c1d21'; g.beginPath(); g.arc(-8, -4, 6, 0, TAU); g.arc(8, -4, 6, 0, TAU); g.fill(); }
      else if (k === 'gear') { g.fillStyle = '#c8a030'; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU); g.fillRect(-5, -28, 10, 12); g.strokeRect(-5, -28, 10, 12); g.restore(); } g.beginPath(); g.arc(0, 0, 19, 0, TAU); g.stroke(); g.fill(); g.fillStyle = '#1c1d21'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); }
      else if (k === 'eagle') { g.fillStyle = '#d8c070'; P([[-28, -6], [-6, -2], [0, -14], [6, -2], [28, -6], [10, 10], [0, 24], [-10, 10]]); }
      else if (k === 'crown') { g.fillStyle = '#e8b830'; P([[-24, 18], [-26, -14], [-12, 2], [0, -22], [12, 2], [26, -14], [24, 18]]); }
      else if (k === 'sun') { g.fillStyle = '#ffb030'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * TAU); P([[-4, -16], [0, -29], [4, -16]]); g.restore(); } g.beginPath(); g.arc(0, 0, 15, 0, TAU); g.stroke(); g.fill(); }
      else if (k === 'star') { g.fillStyle = '#e8e0cc'; const p = []; for (let i = 0; i < 10; i++) { const r = i & 1 ? 11 : 27, a = i / 10 * TAU - Math.PI / 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } P(p); }
      else if (k === 'bolt') { g.fillStyle = '#ffd23f'; P([[6, -28], [-16, 4], [-2, 4], [-8, 28], [16, -6], [2, -6]]); }
      else if (k === 'odo') { g.fillStyle = '#e8e0cc'; g.beginPath(); g.arc(0, 6, 25, Math.PI, 0); g.closePath(); g.stroke(); g.fill(); g.strokeStyle = '#1c1d21'; g.lineWidth = 3; for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * 17, 6 + Math.sin(a) * 17); g.lineTo(Math.cos(a) * 23, 6 + Math.sin(a) * 23); g.stroke(); } g.strokeStyle = '#c83a2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 6); g.lineTo(13, -12); g.stroke(); g.fillStyle = '#1c1d21'; g.beginPath(); g.arc(0, 6, 4, 0, TAU); g.fill(); g.fillRect(-12, 14, 24, 9); g.fillStyle = '#ffd27a'; g.fillRect(-9, 16, 18, 5); }
      else if (k === 'compass') { g.fillStyle = '#d8c8a0'; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.stroke(); g.fill(); g.fillStyle = '#c83a2a'; P([[0, -22], [7, 0], [-7, 0]]); g.fillStyle = '#e8ecf0'; P([[0, 22], [7, 0], [-7, 0]]); g.fillStyle = '#1c1d21'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); }
    });
  }

  /* ---------- the equipment models (also their shop pictures) ---------- */
  // returns { base: Group (merged into the hull), head: Group or null (turns to aim), spin: a part of the head that spins,
  // hy: the head's height, tip: the muzzle in the head's space, glow: [r, y, colour] a lit bulb }
  const DHQM = new Map();
  function dhEqModel(id, lv) {
    const q = DH_QBY[id], base = new THREE.Group(), head = new THREE.Group(), w = q.w * DH_CS, l = q.l * DH_CS, k = (c, m) => { const me = new THREE.Mesh(m, dhwMat(c)); me.userData.c = c.replace('#', ''); return me; };
    let par = base; const P = (g, c, x, y, z, rx, ry, rz) => { const m = k(c, g); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); par.add(m); return m; };
    const box = (W, H, D, c, x, y, z, rx, ry, rz) => P(new THREE.BoxGeometry(W, H, D), c, x, y, z, rx, ry, rz);
    const cyl = (r, h, c, x, y, z, rx, ry, rz, r2, seg) => P(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg || 10), c, x, y, z, rx, ry, rz);
    const sph = (r, c, x, y, z, sx, sy, sz) => { const m = P(new THREE.SphereGeometry(r, 10, 7), c, x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); return m; };
    const tor = (R, t, c, x, y, z, rx, ry, arc) => P(new THREE.TorusGeometry(R, t, 6, 14, arc || TAU), c, x, y, z, rx, ry);
    const rust = '#8a4a2a', steel = '#7d848c', dark = '#3a3d44', brass = '#c8a030', ylw = '#d8b020', red = '#b83a2a';
    let hy = .5, tip = [0, 0, -1], spin = null, glow = null, hasHead = true;
    const footing = () => { box(w * .86, .3, l * .86, dark, 0, .15, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.18, .12, .18, '#9a9fa6', sx * w * .36, .33, sz * l * .36); };
    footing();
    switch (id) {
      case 'plink': cyl(.5, .5, steel, 0, .55, 0); hy = .85; par = head; cyl(.35, .5, rust, 0, 0, 0); cyl(.09, 1.3, '#4a4d52', 0, .1, -.65, Math.PI / 2); if (lv >= 3) cyl(.09, 1.3, '#4a4d52', .22, .1, -.6, Math.PI / 2); tip = [0, .1, -1.3]; if (lv >= 2) box(.8, .5, .1, steel, 0, .1, -.25); break;
      case 'plate': for (let i = 0; i < 2 + lv; i++) box(1.5 - i * .1, .22, 1.5 - i * .1, i & 1 ? rust : steel, 0, .4 + i * .22, 0, 0, i * .2, 0); hasHead = false; hy = .4 + (2 + lv) * .22; break;
      case 'patch': box(.8, .5, .8, ylw, 0, .55, 0); hy = .85; par = head; cyl(.1, 1, '#4a4d52', 0, .45, 0, 0, 0, .6); cyl(.08, .8, '#4a4d52', -.5, .95, 0, 0, 0, -1); sph(.14, '#ffb030', -.85, .8, 0); tip = [-.85, .8, 0]; spin = null; break;
      case 'bolt': cyl(.55, .4, dark, 0, .5, 0); hy = .9; par = head; box(.3, .3, 1.8, '#6a4a32', 0, 0, -.2); for (const s of [-1, 1]) box(.9, .12, .12, steel, s * .45, 0, -.9, 0, s * .4); box(.06, .06, 1.6, '#c8ccd2', 0, .18, -.5); if (lv >= 3) box(.8, .4, .1, steel, 0, .1, .4); tip = [0, .18, -1.4]; break;
      case 'spout': cyl(.62, l * .7, rust, 0, .85, .2, Math.PI / 2, 0, 0, .62, 12); for (let i = 0; i < 3; i++) tor(.65, .06, dark, 0, .85, -.6 + i * .7, 0, 0); hy = .85; par = head; cyl(.22, 1.2, dark, 0, 0, -1.6, Math.PI / 2, 0, 0, .34); tip = [0, 0, -2.3]; glow = [.15, .85, '#ff7a20']; break;
      case 'magnet': cyl(.12, 1.5, steel, 0, 1, 0); hy = 1.9; par = head; tor(.55, .2, red, 0, 0, 0, 0, 0, Math.PI); box(.4, .4, .4, '#e8e8e8', .55, -.1, 0); box(.4, .4, .4, '#e8e8e8', -.55, -.1, 0); spin = head; tip = [0, 0, 0]; break;
      case 'rattle': box(w * .7, 1.2, l * .7, dark, 0, .9, 0); for (const s of [-1, 1]) box(.2, 1.2, l * .7, ylw, s * w * .36, .9, 0); hy = 1.9; par = head; cyl(.7, .5, steel, 0, 0, 0); box(.9, .7, 1, '#4a4d52', 0, .2, .2);
        { const sg = new THREE.Group(); sg.position.set(0, .2, -.9); head.add(sg); par = sg; for (let i = 0; i < 6; i++) cyl(.08, 1.8, '#2a2b30', Math.cos(i / 6 * TAU) * .22, Math.sin(i / 6 * TAU) * .22, -.4, Math.PI / 2); cyl(.32, .2, steel, 0, 0, .3, Math.PI / 2); spin = sg; } tip = [0, .2, -2.2]; break;
      case 'thump': cyl(1.2, .4, dark, 0, .5, 0, 0, 0, 0, 1.3, 12); for (let i = 0; i < 3 + Math.min(2, lv - 1); i++) tor(.85 - i * .05, .14, i & 1 ? brass : '#b06a2a', 0, .85 + i * .3, 0, Math.PI / 2); hy = 2.2; par = head; sph(.6, '#9ad0ff', 0, 0, 0); hasHead = true; spin = head; glow = [.3, 2.2, '#9ad0ff']; tip = [0, 0, 0]; break;
      case 'dome': cyl(1.3, .4, dark, 0, .5, 0, 0, 0, 0, 1.4, 12); for (let i = 0; i < 4; i++) tor(1.1, .05, '#8ab8d8', 0, 1.4, 0, 0, i / 4 * Math.PI, Math.PI); tor(1.1, .07, '#8ab8d8', 0, .7, 0, Math.PI / 2, 0); hy = 1.6; hasHead = false; glow = [.25, 1.5, '#7fd0ff']; break;
      case 'rocket': box(w * .8, .5, l * .7, dark, 0, .55, 0); hy = 1.1; par = head; { const n = lv >= 3 ? 6 : 4; for (let i = 0; i < n; i++) cyl(.17, 1.5, i & 1 ? '#5a6a4a' : '#6a7a5a', (i % (n / 2) - (n / 2 - 1) / 2) * .4, .15 + Math.floor(i / (n / 2)) * .38, 0, Math.PI / 2 - .35); } box(1.8, .1, 1, steel, 0, -.15, .2); tip = [0, .6, -1]; break;
      case 'wasp': box(w * .75, 1.1, l * .75, '#c8a030', 0, .85, 0); for (let i = 0; i < 6; i++) box(.3, .3, .05, '#3a2a1e', -.8 + (i % 3) * .8, .7 + Math.floor(i / 3) * .4, -l * .38); box(w * .8, .15, l * .8, dark, 0, 1.45, 0); hasHead = false; hy = 1.5; break;
      case 'grind': box(w * .7, .9, l * .7, dark, 0, .75, 0); hy = 1.6; par = head; cyl(.8, .6, ylw, 0, 0, 0); box(1.2, .9, 1.4, '#4a4d52', 0, .3, .3); box(.25, .5, .9, steel, .75, .3, .3);
        { const sg = new THREE.Group(); sg.position.set(0, .35, -1); head.add(sg); par = sg; for (let i = 0; i < 6; i++) cyl(.11, 2.4, '#2a2b30', Math.cos(i / 6 * TAU) * .3, Math.sin(i / 6 * TAU) * .3, -.6, Math.PI / 2); for (const zz of [-1.4, -.2]) tor(.38, .06, steel, 0, 0, zz); spin = sg; } tip = [0, .35, -2.9]; break;
      case 'mortar': cyl(1, .5, dark, 0, .5, 0, 0, 0, 0, 1.15, 12); hy = 1; par = head; sph(.8, '#4a4d52', 0, .3, 0, 1, .9, 1); cyl(.42, 1.4, '#3a3d44', 0, .9, -.4, -.7, 0, 0, .5); tor(.45, .08, brass, 0, 1.4, -.82, Math.PI / 2 - .7); tip = [0, 1.5, -.9]; break;
      case 'arc': cyl(1, .5, dark, 0, .5, 0, 0, 0, 0, 1.1, 12); cyl(.3, 2, '#6a5a4a', 0, 1.6, 0); for (let i = 0; i < 4; i++) tor(.45 - i * .04, .07, brass, 0, 1 + i * .4, 0, Math.PI / 2); hy = 3; par = head; sph(.55, '#bfe8ff', 0, 0, 0); hasHead = true; glow = [.35, 3, '#bfe8ff']; tip = [0, 0, 0]; break;
      case 'dragon': cyl(1, l * .8, '#5a3a2a', 0, 1.1, .3, Math.PI / 2, 0, 0, 1, 12); for (let i = 0; i < 4; i++) tor(1.03, .08, brass, 0, 1.1, -1 + i * .8, 0, 0); cyl(.25, 1.2, dark, .5, 2.4, 1); hy = 1.1; par = head;
        box(.8, .7, 1.4, '#4a6a3a', 0, .1, -1.9); box(.75, .2, .9, '#4a6a3a', 0, -.3, -2.2, .3); for (const s of [-1, 1]) { P(new THREE.ConeGeometry(.12, .6, 5), '#e8e0cc', s * .3, .55, -1.6, -.4); sph(.1, '#ffd030', s * .28, .3, -2.4); } tip = [0, 0, -2.8]; glow = [.2, 1.1, '#ff7a20']; break;
      case 'bay': box(w * .8, 1.6, l * .5, '#6a6f76', 0, 1.1, l * .2); P(new THREE.BoxGeometry(w * .84, .15, l * .56), rust, 0, 1.95, l * .2, .1); box(.25, 2.4, .25, ylw, -w * .3, 1.5, -l * .25); hy = 2.7; par = head; box(2.2, .2, .2, ylw, .9, 0, 0); cyl(.03, 1, '#2a2a2e', 1.8, -.5, 0); sph(.16, '#ffb030', 1.8, -1, 0); tip = [1.8, -1, 0]; spin = head; break;
      case 'sun': cyl(.4, 2.4, dark, 0, 1.4, 0); for (const a of [0, 2.1, 4.2]) box(.15, 1.6, .15, steel, Math.cos(a) * .9, .8, Math.sin(a) * .9, Math.sin(a) * .4, 0, -Math.cos(a) * .4); hy = 2.8; par = head;
        { const m = P(new THREE.SphereGeometry(2.4, 18, 8, 0, TAU, 0, .7), '#e8eef4', 0, 0, .9, -Math.PI / 2); m.material = dhwMat('#e8eef4', THREE.DoubleSide); } cyl(.08, 1.6, steel, 0, 0, -.6, Math.PI / 2); sph(.3, '#fff2a0', 0, 0, -1.5); tip = [0, 0, -1.5]; glow = [.3, 2.8, '#fff2a0']; break;
      case 'storm': cyl(.5, 4, '#6a5a4a', 0, 2.2, 0, 0, 0, 0, .8, 8); cyl(.04, 1.5, '#c8ccd2', 0, 4.9, 0); sph(.2, '#bfe8ff', 0, 5.7, 0); hy = 4; par = head;
        { const sg = new THREE.Group(); sg.position.set(0, 0, -.6); head.add(sg); par = sg; sph(.35, dark, 0, 0, 0); for (let i = 0; i < 4; i++) box(.35, 2.6, .08, '#d8d0bc', Math.cos(i / 4 * TAU) * 1.3, Math.sin(i / 4 * TAU) * 1.3, 0, 0, 0, i / 4 * TAU - Math.PI / 2); spin = sg; } glow = [.25, 5.7, '#bfe8ff']; tip = [0, 1.7, 0]; break;
      // ---- the second wave of salvage ----
      case 'nail': cyl(.45, .45, '#5a6a7a', 0, .55, 0); hy = .85; par = head; box(.55, .4, .7, '#e8b020', 0, 0, 0); box(.2, .2, .6, '#2a2b30', 0, 0, -.6); box(.15, .5, .3, '#2a2b30', 0, -.3, .15); tip = [0, 0, -.95]; break;
      case 'twin': cyl(.5, .45, dark, 0, .55, 0); hy = .9; par = head; box(.8, .45, .6, '#6a7a5a', 0, 0, .1); for (const sx of [-.2, .2]) cyl(.11, 1.4, '#4a4d52', sx, .05, -.6, Math.PI / 2); for (const sx of [-.2, .2]) tor(.12, .04, brass, sx, .05, -1.25); tip = [0, .05, -1.35]; break;
      case 'buck': cyl(.42, .5, dark, 0, .5, 0); hy = .95; par = head; cyl(.38, .8, '#2a5a8a', 0, 0, .05, Math.PI / 2, 0, 0, .38, 12); tor(.39, .05, '#c8ccd2', 0, 0, -.2); tor(.39, .05, '#c8ccd2', 0, 0, .3); cyl(.2, .4, '#2a2b30', 0, 0, -.55, Math.PI / 2, 0, 0, .3); tip = [0, 0, -.8]; break;
      case 'harpoon': box(w * .7, .35, l * .7, dark, 0, .45, 0); hy = .95; par = head; box(.5, .5, 1.2, '#6a4a32', 0, 0, .4); cyl(.09, 2.4, '#c8ccd2', 0, .15, -.9, Math.PI / 2); P(new THREE.ConeGeometry(.2, .5, 4), '#e8ecf0', 0, .15, -2.2, -Math.PI / 2); for (const sx of [-1, 1]) box(.06, .3, .3, '#e8ecf0', sx * .15, .15, -1.85); tor(.35, .06, '#c8a030', 0, 0, .9, Math.PI / 2); tip = [0, .15, -2.4]; break;
      case 'tom': box(w * .6, .4, l * .5, dark, 0, .5, .3); hy = 1; par = head; box(.45, .45, 1.1, '#5a4a32', 0, 0, .6); cyl(.07, 3, '#2a2b30', 0, .1, -1.2, Math.PI / 2); cyl(.13, .3, '#2a2b30', 0, .1, -2.65, Math.PI / 2); cyl(.1, .6, '#4a4d52', 0, .4, .2, Math.PI / 2); for (const sx of [-1, 1]) box(.05, .5, .05, steel, sx * .2, -.4, -1.3, 0, 0, sx * .4); tip = [0, .1, -2.8]; break;
      case 'cannon': cyl(1.1, .5, dark, 0, .5, 0, 0, 0, 0, 1.2, 12); hy = 1.3; par = head; sph(.75, '#4a5a4a', 0, 0, .2, 1, .8, 1.1); cyl(.4, 2, '#3a3d44', 0, .1, -1.1, Math.PI / 2, 0, 0, .48, 12); tor(.45, .1, brass, 0, .1, -2.05); for (const sx of [-1, 1]) cyl(.35, .15, '#6a4a32', sx * .8, -.3, .2, 0, 0, Math.PI / 2, .35, 10); tip = [0, .1, -2.2]; break;
      case 'buzz': box(.8, .5, .8, '#d84a2a', 0, .55, 0); hy = 1; par = head; box(.5, .4, .5, '#3a3d44', 0, 0, .2); { const sg = new THREE.Group(); sg.position.set(0, 0, -.3); head.add(sg); par = sg; for (let i = 0; i < 3; i++) cyl(.06, .9, '#2a2b30', Math.cos(i / 3 * TAU) * .12, Math.sin(i / 3 * TAU) * .12, -.3, Math.PI / 2); spin = sg; } tip = [0, 0, -1]; break;
      case 'chain': box(w * .8, .5, l * .7, '#6a7078', 0, .7, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(.15, .1, '#2a2b30', sx * w * .3, .25, sz * .5, 0, 0, Math.PI / 2, .15, 8); hy = 1.3; par = head; box(.7, .6, .8, '#3a3d44', 0, 0, .2); { const sg = new THREE.Group(); sg.position.set(0, .05, -.3); head.add(sg); par = sg; for (let i = 0; i < 4; i++) cyl(.07, 1.4, '#2a2b30', Math.cos(i / 4 * TAU) * .17, Math.sin(i / 4 * TAU) * .17, -.6, Math.PI / 2); tor(.25, .05, '#d8a020', 0, 0, -.2); spin = sg; } tip = [0, .05, -1.4]; break;
      case 'whirl': box(w * .75, 1, l * .75, '#4a5060', 0, .8, 0); hy = 1.8; par = head; cyl(.9, .5, '#d8a020', 0, 0, 0); box(1.6, .7, 1, '#3a3d44', 0, .3, .3);
        for (const sx of [-.55, .55]) for (const sy of [0, .55]) { const sg = new THREE.Group(); sg.position.set(sx, .05 + sy, -.4); head.add(sg); par = sg; for (let i = 0; i < 4; i++) cyl(.06, 1.6, '#2a2b30', Math.cos(i / 4 * TAU) * .13, Math.sin(i / 4 * TAU) * .13, -.7, Math.PI / 2); if (!spin) spin = sg; else (head.userData.spins = head.userData.spins || []).push(sg); par = head; } tip = [0, .3, -2.2]; break;
      case 'torch': cyl(.4, .5, '#3a5a8a', 0, .55, 0); sph(.3, '#c83a2a', .25, .5, .25, 1, 1.4, 1); hy = .95; par = head; box(.3, .3, .6, '#4a4d52', 0, 0, 0); cyl(.08, .7, '#c8a030', 0, 0, -.6, Math.PI / 2, 0, 0, .12); tip = [0, 0, -1]; glow = [.12, .95, '#5ab0ff']; break;
      case 'tar': box(w * .8, .9, l * .7, '#1c1d21', 0, .75, .1); for (const sx of [-1, 1]) cyl(.4, .15, '#2a2b30', sx * w * .35, .35, 0, 0, 0, Math.PI / 2, .4, 10); hy = 1.25; par = head; box(.5, .4, .6, '#3a3d44', 0, 0, 0); cyl(.18, 1.2, '#2a2b30', 0, 0, -.8, Math.PI / 2, 0, 0, .28); tip = [0, 0, -1.5]; glow = [.15, 1.25, '#ff8a20']; break;
      case 'inferno': cyl(1.3, 1.6, '#5a2a1a', 0, 1.2, 0, 0, 0, 0, 1.3, 14); for (let i = 0; i < 3; i++) tor(1.33, .08, '#2a2b30', 0, .6 + i * .55, 0, Math.PI / 2); for (const a of [0, 2.1, 4.2]) cyl(.2, 1, dark, Math.cos(a) * .8, 2.4, Math.sin(a) * .8); hy = 1.4; par = head; box(1, .9, 1.4, '#4a2a1a', 0, .2, -.9); cyl(.35, 1.2, '#2a2b30', 0, .2, -2, Math.PI / 2, 0, 0, .5, 10); tip = [0, .2, -2.6]; glow = [.4, 2.1, '#ff6a20']; break;
      case 'horn': cyl(.45, .5, dark, 0, .55, 0); hy = .95; par = head; cyl(.12, .6, '#c8a030', 0, 0, .1, Math.PI / 2); cyl(.45, .9, '#c8a030', 0, 0, -.55, Math.PI / 2, 0, 0, .1, 12); hasHead = true; tip = [0, 0, -1]; break;
      case 'quake': box(w * .8, .6, l * .8, '#3a3d44', 0, .5, 0); for (const sx of [-1, 1]) box(.3, 3, .3, '#d8b020', sx * 1.1, 2, 0); box(2.6, .35, .5, '#d8b020', 0, 3.5, 0); hy = 2.4; par = head; box(1.2, 1, 1.2, '#4a4d52', 0, 0, 0); cyl(.12, 1.2, '#c8ccd2', 0, .9, 0); hasHead = true; spin = null; tip = [0, -.5, 0]; break;
      case 'umb': cyl(.35, .4, dark, 0, .5, 0); cyl(.05, 1.6, '#c8ccd2', 0, 1.4, 0); { const m = P(new THREE.ConeGeometry(.9, .45, 8, 1, true), '#e84a3a', 0, 2.2, 0); m.material = dhwMat('#e84a3a', THREE.DoubleSide); } box(.4, .3, .3, '#3a3d44', 0, .85, 0); hasHead = false; hy = 2.2; glow = [.3, 1.9, '#7fd0ff']; break;
      case 'aegis': cyl(1.2, .4, dark, 0, .45, 0, 0, 0, 0, 1.3, 12); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; cyl(.5, .08, i & 1 ? '#c8ccd2' : '#a8b0bc', Math.cos(a) * 1, 1.5 + Math.sin(i * 2) * .2, Math.sin(a) * 1, Math.PI / 2, 0, 0, .5, 12).rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); } cyl(.25, 2.4, '#4a4d52', 0, 1.5, 0); sph(.35, '#7fd0ff', 0, 2.8, 0); hasHead = false; hy = 2.8; glow = [.4, 2.8, '#7fd0ff']; break;
      case 'tape': box(.7, .4, .7, '#5a6a7a', 0, .5, 0); hy = .9; par = head; cyl(.32, .25, '#b8b8b0', 0, .05, 0, Math.PI / 2, 0, 0, .32, 14); cyl(.14, .27, '#5a4a3a', 0, .05, 0, Math.PI / 2, 0, 0, .14, 8); box(.04, .2, .5, '#b8b8b0', 0, -.1, -.45); tip = [0, -.1, -.6]; break;
      case 'crane': box(w * .8, .5, l * .7, '#c8a030', 0, .55, 0); cyl(.3, 1, dark, -w * .25, 1.2, 0); hy = 1.8; par = head; box(2.6, .25, .25, '#d8b020', .8, 0, 0); box(.25, .25, .8, '#d8b020', -.4, 0, .3); cyl(.03, 1.1, '#2a2a2e', 2, -.55, 0); box(.3, .25, .3, '#3a3d44', 2, -1.1, 0); sph(.12, '#ffb030', 2, -1.3, 0); tip = [2, -1.3, 0]; spin = head; break;
      case 'sifter': box(.8, .5, .8, '#6a5a3a', 0, .5, 0); for (let i = 0; i < 4; i++) box(.75, .04, .05, '#c8ccd2', 0, .78, -.3 + i * .2); hasHead = false; hy = .8; for (let i = 0; i < 3; i++) cyl(.08, .05, '#d8b040', -.2 + i * .2, .82, .1, 0, 0, 0, .08, 8); break;
      case 'vault': box(w * .8, 1.6, l * .8, '#6a7078', 0, 1.1, 0); cyl(.75, .2, '#b8bec6', 0, 1.1, -l * .4 - .05, Math.PI / 2, 0, 0, .75, 16); for (let i = 0; i < 4; i++) box(1.2, .1, .1, '#d8b040', 0, 1.1, -l * .4 - .18, 0, 0, i * Math.PI / 4); sph(.2, '#d8b040', 0, 1.1, -l * .4 - .2); box(w * .85, .2, l * .85, '#4a4d52', 0, 1.95, 0); hasHead = false; hy = 2; break;
      case 'gnat': box(.8, .2, .8, '#3a3d44', 0, .4, 0); box(.7, .02, .7, '#e8c020', 0, .51, 0); hasHead = false; hy = .5; box(.3, .12, .3, '#c8a030', 0, .62, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.3, .02, .06, '#2a2a2e', sx * .22, .7, sz * .22); break;
      case 'hornet': box(w * .85, .3, l * .85, '#3a3d44', 0, .45, 0); box(w * .8, .02, .2, '#e8c020', 0, .61, 0); box(.2, .02, l * .8, '#e8c020', 0, .61, 0); box(1, 1.4, 1, '#c8a030', w * .25, 1.2, l * .25); box(.9, .3, .1, '#3a2a1e', w * .25, 1.5, l * .25 - .5); hasHead = false; hy = 1.9;
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1]]) { box(.4, .15, .4, '#e8b020', sx * w * .22, .7, sz * l * .22); } break;
      case 'tesla': cyl(.4, .4, dark, 0, .45, 0); cyl(.12, 1.4, '#6a5a4a', 0, 1.3, 0); for (let i = 0; i < 3; i++) tor(.3 - i * .05, .05, brass, 0, .9 + i * .3, 0, Math.PI / 2); hy = 2.2; par = head; P(new THREE.ConeGeometry(.15, .6, 6), '#bfe8ff', 0, 0, 0); hasHead = true; glow = [.25, 2.2, '#bfe8ff']; tip = [0, .2, 0]; break;
      case 'frost': box(w * .8, 1, l * .7, '#e8ecf0', 0, .8, .1); for (let i = 0; i < 4; i++) box(w * .82, .06, .06, '#8ab8d8', 0, .5 + i * .2, -l * .35); hy = 1.3; par = head; cyl(.55, .3, '#4a8ab8', 0, 0, -.2, Math.PI / 2, 0, 0, .55, 14); { const sg = new THREE.Group(); sg.position.set(0, 0, -.4); head.add(sg); par = sg; for (let i = 0; i < 4; i++) box(.18, .9, .04, '#cfefff', 0, 0, 0, 0, 0, i / 4 * Math.PI); spin = sg; } tip = [0, 0, -.6]; glow = [.25, 1.3, '#9ad8ff']; break;
      case 'sandbag': for (let i = 0; i < 3 + (lv >= 3 ? 1 : 0); i++) sph(.45, i & 1 ? '#a8946a' : '#b8a47a', (i % 2 - .5) * .45, .45 + Math.floor(i / 2) * .3, 0, 1, .55, 1.4); hasHead = false; hy = 1; break;
      case 'bulk': box(w * .85, 1.6, l * .85, '#5a6068', 0, 1.1, 0); for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) box(.12, .12, .12, '#c8ccd2', sx * w * .43, .5 + i * .4, -l * .3 + (i & 1) * l * .6); box(w * .9, .2, l * .9, '#3a3d44', 0, 1.95, 0); box(w * .3, .3, l * .3, rust, 0, 2.2, 0); hasHead = false; hy = 2.1; break;
      case 'rail': box(w * .8, .5, l * .8, dark, 0, .5, 0); cyl(.6, .6, '#5a5f66', 0, 1, .5); hy = 1.6; par = head; box(1.1, .7, 1.6, '#3a4458', 0, 0, .8);
        for (const sx of [-.3, .3]) box(.18, .3, 4.2, '#c8ccd2', sx, 0, -1.6); for (let i = 0; i < 6; i++) tor(.42, .07, '#5ad0ff', 0, 0, -.3 - i * .6); box(.15, .15, 4, '#2a2b30', 0, 0, -1.6); tip = [0, 0, -3.7]; glow = [.4, 1.6, '#5ad0ff']; break;
      default: { const o = dhEqModelX(id, lv, { box, cyl, sph, tor, head, w, l, setPar: p => { par = p; } }); hy = o.hy; tip = o.tip || tip; spin = o.spin || null; glow = o.glow || null; if (o.noHead) hasHead = false; break; }   // the crafted pieces (97h)
    }
    // the detail that makes them read as real machines: a turret ring and bearing bolts, muzzle brakes, ammo feeds, hoses,
    // hazard stripes and grime on the base plate, rivets on big housings
    { const sc = Math.min(w, l) / DH_CS, gun = hasHead && (q.k === 'bolt' || q.k === 'rocket' || q.k === 'flame') && id !== 'quake';
      par = base;
      if (hasHead) { cyl(.36 + .18 * sc, .14, '#2a2b30', 0, hy - .32, 0, 0, 0, 0, .42 + .2 * sc, 14); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cyl(.035, .05, '#c8ccd2', Math.cos(a) * (.4 + .19 * sc), hy - .24, Math.sin(a) * (.4 + .19 * sc), 0, 0, 0, .035, 5); } }
      for (let i = 0; i < 6; i++) box(w * .12, .02, .12, i & 1 ? '#1c1d21' : '#e8c020', -w * .33 + i * w * .132, .31, -l * .42);
      for (let i = 0; i < 2; i++) box(.18 + .25 * ((i * 7 + w) % 3) / 3, .015, .12 + .2 * ((i * 5 + l) % 3) / 3, i ? '#4a3a2a' : '#5a3a22', (i ? -1 : 1) * w * .22, .312, (i ? .1 : -.05) * l);
      if (gun) {
        par = head; const [tx, ty, tz] = tip;
        if (q.k === 'bolt' && tz < -.6) { cyl(.11 + .04 * sc, .3, '#2a2b30', tx, ty, tz + .1, Math.PI / 2, 0, 0, .11 + .04 * sc, 8); for (const s2 of [-1, 1]) box(.04, .1, .14, '#0e0e10', tx + s2 * (.12 + .04 * sc), ty, tz + .08); }
        if (q.k === 'bolt' && !q.multi) { const ax = .42 + .3 * sc; box(.3 + .1 * sc, .32 + .1 * sc, .46 + .15 * sc, '#4a5a3a', ax, -.05, .28); box(.32 + .1 * sc, .05, .48 + .15 * sc, '#3a4a2e', ax, .13 + .05 * sc, .28); box(.12, .04, .2, '#e8e4da', ax + .16 + .05 * sc, -.05, .28);
          for (let i = 0; i < 4; i++) box(.07, .1, .07, '#c8a030', ax - .2 - i * .09, .05 - i * .02, .2 - i * .06); }
        if (q.k === 'flame') { cyl(.05, .9, '#1c1d21', .28, -.1, .35, 0, 0, Math.PI / 2.4); cyl(.18, .5, '#8a2a22', .38, -.15, .55, Math.PI / 2, 0, 0, .18, 10); box(.3, .04, .04, '#e8c020', .38, -.15, .3); }
        if (q.k === 'rocket') for (const s2 of [-1, 1]) box(.06, .3, .6, '#3a3d44', s2 * .55 * Math.max(1, sc), .2, .1);
        cyl(.04, .7, '#1c1d21', -.3, -.2, .3, Math.PI / 2.6, 0, 0, .04, 5);
      }
      par = base;
    }
    par = base;
    // the level shows: a collar from 2, side plates from 3, brass trim from 4, a lit bulb and an aerial at 5, and pips for every level
    if (lv >= 2) box(w * .9, .12, l * .9, steel, 0, .36, 0);
    if (lv >= 3) for (const s of [-1, 1]) box(.12, .4, l * .7, rust, s * w * .45, .55, 0);
    if (lv >= 4) for (const s of [-1, 1]) box(w * .9, .08, .08, brass, 0, .42, s * l * .45);
    if (lv >= 5) { cyl(.03, 1.2, '#2a2a2e', w * .38, .9, l * .38); glow = glow || [.12, 1.5, '#ff4040']; sph(.12, '#ff4040', w * .38, 1.5, l * .38); }
    for (let i = 0; i < lv; i++) box(.12, .06, .12, i < 4 ? '#9bff5a' : '#ffd23f', -w * .3 + i * .2, .32, l * .44);
    return { base, head: hasHead ? head : null, hy, tip, spin, glow };
  }
  function dhwMat(c, side) {
    const k = c + (side || ''); let m = DHQM.get(k); if (m) return m;
    const C = col(c), hsl = {}; C.getHSL(hsl); const metal = hsl.s < .25 || (hsl.h > .1 && hsl.h < .17 && hsl.s > .4);   // greys and brass shine; paint less
    m = new THREE.MeshPhongMaterial(Object.assign({ color: C.getHex(), shininess: metal ? 58 : 24, specular: metal ? 0x5a5a5a : 0x262626 }, side ? { side } : {})); DHQM.set(k, m); return m;
  }
  // a picture of a piece for the shop (rendered by the shop's own 3D picture maker, cached)
  const DHPIC = new Map();
  function dhEqPic(id, lv) {
    const k = id + ':' + (lv || 1); if (DHPIC.has(k)) return DHPIC.get(k);
    if (typeof g3Ok !== 'function' || !g3Ok()) return null;
    if (!G3.scene) g3Setup();
    const m = dhEqModel(id, lv || 1), grp = new THREE.Group(); grp.add(m.base); if (m.head) { m.head.position.y = m.hy; grp.add(m.head); }
    grp.rotation.set(.55, -.75, 0); let c = null;
    try { c = g3Shoot(grp, [], 200, 150, .84); } catch (e) { c = null; }
    grp.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    const url = c ? c.toDataURL() : null; if (url) DHPIC.set(k, url); return url;
  }

  /* ---------- the menu buttons' icons, as small lit 3-D models (rendered once, kept as pictures) ---------- */
  const DHICO = new Map();
  const DHICO_M = {
    grid(b) { const C = [['#ffc531', -.55, .55, .5], ['#3fd2ff', .55, .55, .5], ['#59d35a', -.55, -.55, .5], ['#ff7a3a', .55, -.55, .85]];
      for (const [c, x, z, h] of C) { dB(b, x, h / 2, z, .95, h, .95, dhMix(c, '#000', .35)); dB(b, x, h + .03, z, .95, .06, .95, c); dB(b, x, h - .06, z, .99, .1, .99, dhMix(c, '#fff', .25)); } },
    cart(b) { const R = '#e8453a', S = '#c8ccd2', D = '#2a2d33';
      dC(b, 0, .95, 0, .62, .8, R, 0, 0, 4, .9, Math.PI / 4); dC(b, 0, 1.36, 0, .9, .07, dhMix(R, '#fff', .3), 0, 0, 4, .93, Math.PI / 4);
      for (const x of [-.36, 0, .36]) dR(b, x, .97, .65, .05, .74, .04, dhMix(R, '#000', .3), .32);
      dR(b, 0, .42, 0, 1.3, .08, .9, S); dR(b, .78, 1.05, 0, .08, 1.3, .08, S, 0, 0, -.35); dR(b, 1.0, 1.68, 0, .1, .1, 1.1, D);
      for (const x of [-.45, .45]) for (const z of [-.38, .38]) { dC(b, x, .2, z, .2, .14, D, Math.PI / 2, 0, 12); dC(b, x, .2, z + Math.sign(z) * .08, .09, .04, S, Math.PI / 2, 0, 10); } },
    garage(b) { const W = '#7d8896', R = '#b8483a', D = '#e8b830';
      dB(b, 0, .6, 0, 2.1, 1.2, 1.6, W); dC(b, 0, 1.45, 0, 1.3, 2.3, R, 0, Math.PI / 2, 3, undefined, 0);
      dB(b, 0, .5, .81, 1.3, 1.0, .06, '#4a525e'); for (let i = 0; i < 5; i++) dB(b, 0, .1 + i * .2, .85, 1.26, .05, .03, '#8e99a8');
      dB(b, 0, 1.06, .84, 1.4, .1, .05, D); for (const x of [-.75, .75]) dB(b, x, .5, .84, .1, 1, .05, D);
      dB(b, 1.0, .25, .95, .5, .5, .1, '#59d35a'); dB(b, 1.0, .25, .95, .16, .5, .14, '#fff'); dB(b, 1.0, .25, .95, .5, .16, .14, '#fff'); },
    shirt(b) { const P = '#9a5cf0', S = '#c8ccd2';
      dC(b, 0, .55, 0, .62, 1.1, '#5a6270', 0, 0, 18); dC(b, 0, .55, 0, .63, .55, P, 0, 0, 18); dT(b, 0, 1.1, 0, .6, .05, S, Math.PI / 2, 0, 20);
      dC(b, 0, 1.11, 0, .57, .03, dhMix(P, '#fff', .15), 0, 0, 18); dS(b, .32, .86, .5, .13, P, 1, 1.6, 1); dS(b, -.2, .74, .56, .1, P, 1, 2, 1);
      dT(b, 0, 1.1, 0, .66, .035, '#3a3d44', 0, 0, 16, Math.PI); dR(b, .5, 1.55, -.1, .14, .7, .32, '#d9a066', 0, 0, -.5); dR(b, .3, 1.2, -.1, .2, .2, .36, '#c8ccd2', 0, 0, -.5); dR(b, .2, 1.05, -.1, .16, .16, .34, P, 0, 0, -.5); },
    flag(b) { dC(b, -.9, 1.1, 0, .07, 2.2, '#c8ccd2', 0, 0, 10); dS(b, -.9, 2.24, 0, .12, '#ffc531'); dC(b, -.9, .06, 0, .35, .12, '#3a3d44', 0, 0, 14);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = -.78 + i * .28, z = Math.sin(i * .9) * .12; dR(b, x, 2.0 - j * .26, z, .28, .26, .05, (i + j) % 2 ? '#1c1e24' : '#f4f4f0', 0, -Math.cos(i * .9) * .11, 0); } },
    trophy(b) { const G = '#f0b429', Gd = '#b8801a';
      dB(b, 0, .14, 0, 1.0, .28, .8, '#3a2a22'); dB(b, 0, .33, 0, .7, .12, .55, '#4a362c'); dB(b, 0, .2, .41, .5, .1, .02, G);
      dC(b, 0, .55, 0, .12, .35, Gd, 0, 0, 10, .08); dC(b, 0, .8, 0, .1, .18, G, 0, 0, 14, .32);
      dC(b, 0, 1.35, 0, .32, .9, G, 0, 0, 18, .62); dT(b, 0, 1.8, 0, .6, .045, dhMix(G, '#fff', .35), Math.PI / 2, 0, 20);
      for (const s of [-1, 1]) dT(b, s * .62, 1.42, 0, .22, .06, G, 0, 0, 12, Math.PI * 1.2); dS(b, -.18, 1.45, .45, .07, '#fff8d0', 1, 2.2, .5); },
    wrench(b) { const S = '#b8c0ca', D = '#7a828c';
      dR(b, 0, 0, 0, .3, 2.0, .16, S, 0, 0, 0); dR(b, 0, 0, .09, .14, 1.4, .04, D);
      dT(b, 0, 1.15, 0, .3, .12, S, 0, 0, 14, Math.PI * 1.5); dT(b, 0, -1.15, 0, .26, .1, S, 0, 0, 14, Math.PI * 1.5);
      dR(b, 0, -.55, 0, .36, .4, .2, '#e8453a'); },
    check(b) { dC(b, 0, 0, 0, 1.0, .22, '#2f8a3a', Math.PI / 2, 0, 24); dT(b, 0, 0, .1, 1.0, .07, '#9be27a', 0, 0, 24);
      dR(b, -.32, -.08, .22, .22, .65, .22, '#ffffff', 0, 0, .75); dR(b, .2, .12, .22, .22, 1.1, .22, '#ffffff', 0, 0, -.65); },
    // the Death Wheel's slice pictures
    wcash(b) { const G = '#4fae3e', L = '#a6e88a';
      for (let i = 0; i < 4; i++) { const y = .1 + i * .17, r = (i % 2 ? .12 : -.1); dR(b, -.25, y, 0, 1.7, .14, .9, i === 3 ? G : dhMix(G, '#000', .15), 0, r, 0); }
      dR(b, -.25, .71, 0, 1.0, .02, .5, L, 0, -.1, 0); dC(b, -.25, .73, 0, .2, .02, '#2f7a2a', 0, 0, 14); dR(b, -.25, .72, 0, .2, .02, .92, '#e8d9a0', 0, -.1, 0);
      for (let i = 0; i < 4; i++) { dC(b, .85, .08 + i * .15, .35, .38, .13, '#d89a1a', 0, 0, 20); dC(b, .85, .15 + i * .15, .35, .32, .02, '#ffd23f', 0, 0, 20); }
      dC(b, 1.15, .35, -.25, .38, .13, '#ffd23f', Math.PI / 2 - .3, .2, 20); },
    wjack(b) { const G = '#f2a414', Gd = '#a8680a';
      dC(b, 0, .3, 0, .9, .6, G, 0, 0, 24); dC(b, 0, .62, 0, .92, .06, dhMix(G, '#fff', .35), 0, 0, 24); dC(b, 0, .02, 0, .94, .08, Gd, 0, 0, 24);
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.PI / 2, x = Math.cos(a) * .72, z = Math.sin(a) * .72; dK(b, x, 1.0, z, .34, .85, G, 8); dS(b, x, 1.47, z, .16, '#fff3a6'); }
      const gem = [['#e8453a', 0], ['#3fa0ff', 1.25], ['#59d35a', -1.25]]; for (const [c, a] of gem) dS(b, Math.sin(a) * .9, .32, Math.cos(a) * .9, .15, c, 1, 1.2, .6); },
    witem(b) { const W = '#f4f0e6', R = '#d8402e';
      dR(b, -.45, -.5, -.2, .14, 1.4, .14, '#8a5a34', 0, 0, .3); dR(b, .45, -.5, -.2, .14, 1.4, .14, '#8a5a34', 0, 0, -.3);
      dC(b, 0, .25, 0, 1.0, .2, '#2a2d33', Math.PI / 2, 0, 28); [[.95, W], [.74, R], [.53, W], [.32, R], [.13, '#ffd23f']].forEach(([r, c], k) => dC(b, 0, .25, .1 + k * .015, r, .02, c, Math.PI / 2, 0, 28));
      dC(b, .25, .5, .55, .035, 1.0, '#6a4a2a', Math.PI / 2 - .5, -.45, 6); dK(b, .1, .3, .2, .07, .2, '#c8ccd2', 5); dR(b, .42, .78, .95, .02, .18, .22, '#e8453a', -.5, 0, -.45); },
    wgun(b) { const P = '#b49cff', Pd = '#6a48c8', D = '#2a2d33';
      dR(b, .15, .55, 0, 1.9, .42, .38, P); dR(b, .15, .79, 0, 1.7, .06, .3, dhMix(P, '#fff', .35)); for (let i = 0; i < 5; i++) dR(b, -.55 + i * .09, .55, .2, .04, .3, .02, Pd);
      dC(b, 1.2, .55, 0, .1, .3, D, 0, Math.PI / 2, 10); dR(b, -.45, -.1, 0, .46, 1.0, .34, Pd, 0, 0, -.25); dR(b, -.45, -.1, .18, .3, .8, .02, '#4a2f9a', 0, 0, -.25);
      dT(b, .12, .12, 0, .2, .05, D, 0, 0, 10, Math.PI); dR(b, .1, .2, 0, .06, .22, .08, D); dR(b, .6, .3, 0, .5, .1, .3, D); },
    wzom(b) { const G = '#7fa35a', Gd = '#4f7a34';
      dS(b, 0, .2, 0, .9, G, 1, 1.05, .9, 14); dS(b, -.05, .55, .1, .6, dhMix(G, '#fff', .15), 1.2, .6, 1, 12);
      for (const x of [-.34, .34]) { dS(b, x, .2, .68, .22, '#1c1e24', 1, 1, .5); dS(b, x, .2, .78, .09, '#ff4a3a'); }
      dR(b, 0, -.48, .45, .9, .35, .5, Gd); for (let i = 0; i < 5; i++) dR(b, -.3 + i * .15, -.36, .72, .08, .14, .04, '#efe6cc');
      dR(b, .45, .75, .55, .5, .05, .05, '#2a2d33', 0, 0, .3); for (let i = 0; i < 3; i++) dR(b, .32 + i * .12, .78 - i * .04, .56, .03, .18, .04, '#2a2d33', 0, 0, .3); dS(b, -.6, -.05, .35, .15, '#5a1a14', 1, 1.5, .5); },
  };
  const DHICO_ROT = { grid: [.6, -.6], cart: [.35, -.5], garage: [.35, -.55], shirt: [.4, -.4], flag: [.15, -.35], trophy: [.2, -.3], wrench: [.4, -.5, -.6], check: [.25, -.35], wcash: [.55, -.45], wjack: [.25, -.2], witem: [.05, -.35], wgun: [.15, -.35, .1], wzom: [.1, -.25] };
  function dhIco3(n) {
    if (DHICO.has(n)) return DHICO.get(n);
    if (!DHICO_M[n] || typeof g3Ok !== 'function' || !g3Ok()) return null; if (!G3.scene) g3Setup();
    const b = new GB(); DHICO_M[n](b); const geo = b.build();
    if (!DHW.icoM) DHW.icoM = new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, shininess: 40, specular: 0x444444 });
    const grp = new THREE.Group(), r = DHICO_ROT[n] || [.4, -.5]; grp.add(new THREE.Mesh(geo, DHW.icoM)); grp.rotation.set(r[0], r[1], r[2] || 0);
    let c = null; try { c = g3Shoot(grp, [geo], 128, 128, .92); } catch (e) { c = null; }
    const url = c ? c.toDataURL() : null; if (url) DHICO.set(n, url); return url;
  }

  // the same piece seen straight from above, its front up, framed to its footprint (for the builder's overhead view)
  const DHTOP = new Map();
  function dhEqTop(id, lv) {
    const k = id + ':' + (lv || 1); if (DHTOP.has(k)) return DHTOP.get(k);
    if (typeof g3Ok !== 'function' || !g3Ok()) return null; if (!G3.scene) g3Setup();
    const q = DH_QBY[id], m = dhEqModel(id, lv || 1), grp = new THREE.Group(); grp.add(m.base); if (m.head) { m.head.position.y = m.hy; grp.add(m.head); }
    grp.rotation.set(Math.PI / 2, 0, 0);
    const w = q.w * DH_CS, l = q.l * DH_CS, mg = .3 * DH_CS; let c = null;
    try { c = g3Shoot(grp, [], Math.round(q.w * 56 + 34), Math.round(q.l * 56 + 34), [-w / 2 - mg, -l / 2 - mg, w / 2 + mg, l / 2 + mg]); } catch (e) { c = null; }
    grp.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    if (c) DHTOP.set(k, c); return c;
  }

  /* ---------- effects: pooled instanced particles, beams, rings and lightning ---------- */
  function dhwPools() {
    const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); DHW.sc.add(m); return { m, max: n, list: [] }; };
    const gearG = (() => { const b = new GB(); dC(b, 0, 0, 0, .3, .12, '#d8b040', Math.PI / 2, 0, 10); for (let i = 0; i < 8; i++) dB(b, Math.cos(i / 8 * TAU) * .34, Math.sin(i / 8 * TAU) * .34, 0, .13, .13, .12, '#d8b040'); dC(b, 0, 0, 0, .1, .14, '#5a4a2a', Math.PI / 2, 0, 6); return b.build(); })();
    DHW.pools = {
      puff: mk(new THREE.IcosahedronGeometry(1, 1), toon(0xffffff), 240),
      smoke: mk(new THREE.IcosahedronGeometry(1, 1), toon(0xffffff, { transparent: true, opacity: .5, depthWrite: false }), 160),   // exhaust: soft and see-through, swells then thins away
      shad: mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0x000000, { map: X.shadowTex, transparent: true, opacity: .42, depthWrite: false }), 220),   // a soft contact shadow under each zombie
      fire: mk(new THREE.IcosahedronGeometry(1, 0), basic(0xffffff, { transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }), 260),
      spark: mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffffff), 200),
      gear: mk(gearG, toon(0xffffff, { vertexColors: true, emissive: 0x3a2a08 }), 90),
      bolt: mk(new THREE.BoxGeometry(.18, .18, 1.4), basic(0xffffff), 160),
      rock: mk(new THREE.CylinderGeometry(.18, .18, 1, 8).rotateX(Math.PI / 2), toon(0xffffff), 60),
      ball: mk(new THREE.SphereGeometry(.4, 8, 6), toon(0xffffff), 40),
      glow: mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), DHW.M.glow, 80),
      gem: mk(new THREE.OctahedronGeometry(1, 0).scale(.62, 1, .62), new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x7a1048, specular: 0xffffff, shininess: 90, flatShading: true }), 90),
      drone: mk((() => { const b = new GB(); dB(b, 0, 0, 0, .5, .25, .5, '#c8a030'); for (const s of [-1, 1]) for (const t of [-1, 1]) dB(b, s * .4, .15, t * .4, .4, .03, .08, '#2a2a2e'); return b.build(); })(), toon(0xffffff, { vertexColors: true }), 40),
    };
    // rings (shockwaves) and beams: a few meshes each with their own opacity
    DHW.rings = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), basic(0xffffff, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.visible = false; DHW.sc.add(m); DHW.rings.push({ m, t: 1, T: 1 }); }
    DHW.beams = []; for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), basic(0xfff2a0, { transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); m.visible = false; DHW.sc.add(m); DHW.beams.push(m); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(600 * 3), 3)); lg.setDrawRange(0, 0);
    DHW.zap = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xbfe8ff, transparent: true, blending: THREE.AdditiveBlending })); DHW.zap.frustumCulled = false; DHW.sc.add(DHW.zap); DHW.zaps = [];
  }
  // a particle: pool, position, velocity, life, size from s0 to s1, gravity g, colour c, spin
  function dhFx(pool, x, y, z, vx, vy, vz, T, s0, s1, c, g, sx) {
    const P = DHW.pools[pool]; if (!P || P.list.length >= P.max) return null;
    const o = { x, y, z, vx, vy, vz, t: 0, T, s0, s1, c: col(c || '#ffffff'), g: g || 0, r: Math.random() * 6, sx: sx || 0, look: null }; P.list.push(o); return o;
  }
  function dhPuff(x, y, z, n, c, s) { for (let i = 0; i < n; i++) dhFx('puff', x + rr(-.5, .5), y + rr(0, .6), z + rr(-.5, .5), rr(-2, 2), rr(1, 3), rr(-2, 2), rr(.5, .9), (s || .5) * rr(.7, 1.2), (s || .5) * 1.8, c || '#b8a88a', -1); }
  function dhSparks(x, y, z, n, c) { for (let i = 0; i < n; i++) dhFx('spark', x, y, z, rr(-6, 6), rr(2, 8), rr(-6, 6), rr(.2, .45), .12, .04, c || '#ffd27a', 18); }
  function dhFire(x, y, z, vx, vy, vz, s, c) { return dhFx('fire', x, y, z, vx, vy, vz, rr(.3, .5), s * .6, s * 1.6, c || (Math.random() < .5 ? '#ff8a2a' : '#ffd040'), -2); }
  // a shot leaves a turret: it kicks back, a flash at the muzzle, smoke, and (guns) a brass casing flying out the side
  function dhMuzzle(H, big, noCase) {
    H.kick = 1; const p = H.tw; if (!p) return; const sp = DH.run ? DH.run.spd : 0, a = H.yaw || 0, fx = -Math.sin(a), fz = -Math.cos(a);
    for (let i = 0; i < 2; i++) dhFx('fire', p[0] + fx * .2, p[1], p[2] + fz * .2, fx * rr(4, 9) * big, rr(-.5, 1), fz * rr(4, 9) * big + sp, rr(.05, .09), .55 * big, .12, i ? '#fff2b0' : '#ffb040', 0);
    if (Math.random() < .35) dhFx('puff', p[0], p[1], p[2], fx * 2 + rr(-.5, .5), rr(.8, 1.6), fz * 2 + sp * .8, rr(.5, .8), .15 * big, .5 * big, '#c8c4bc', -.4);
    if (!noCase && H.g && Math.random() < .55) { const sx = Math.cos(a), sz = -Math.sin(a); dhFx('spark', H.g.position.x + (DH.run ? DH.run.F.x : 0), H.y + .1, H.z, sx * rr(3, 5), rr(3, 5), sz * rr(3, 5) + sp, .55, .09, .09, '#d8b040', 16); }
  }
  function dhRing(x, z, r, c, T) { const R = DHW.rings.find(q => q.t >= q.T); if (!R) return; R.t = 0; R.T = T || .5; R.r = r; R.m.position.set(x, .3, z); R.m.material.color.set(c || '#9ad0ff'); R.m.visible = true; }
  function dhZap(pts, T) { DHW.zaps.push({ pts, t: 0, T: T || .18 }); }
  function dhwFxStep(dt) {
    const sp = DH.run ? DH.run.spd : 0;
    for (const k in DHW.pools) {
      const P = DHW.pools[k], L = P.list; let n = 0;
      for (let i = L.length - 1; i >= 0; i--) {
        const o = L[i]; if (o.once) { if (o.done) { L[i] = L[L.length - 1]; L.pop(); } else o.done = 1; continue; }
        o.t += dt; if (o.t >= o.T) { L[i] = L[L.length - 1]; L.pop(); continue; }
        if (o.fol) { const f = o.fol(o, dt); if (f === false) { L[i] = L[L.length - 1]; L.pop(); continue; } }
        else { o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += (o.vz + (o.world ? sp : 0)) * dt; if (o.y < 0 && o.g > 0) { o.y = 0; o.vy *= -.3; o.vx *= .6; o.vz *= .6; } }
      }
      for (const o of L) {
        if (n >= P.max) break; const k2 = o.t / o.T, s = o.s0 + (o.s1 - o.s0) * k2; o.r += dt * (o.sx || 3);
        if (k === 'bolt' || k === 'rock') { Dq.setFromUnitVectors(Dv.set(0, 0, 1), Ds.set(o.vx, o.vy, o.vz).normalize()); Dm4.compose(Dv.set(o.x, o.y, o.z), Dq, Ds.set(1, 1, 1)); }
        else { if (o.e) De.set(o.e[0], o.e[1], o.e[2]); else De.set(o.r, o.r * .7, 0); Dq.setFromEuler(De); const ss = k === 'glow' || k === 'shad' ? s : Math.max(.001, s * (k === 'smoke' ? (k2 < .15 ? k2 / .15 : k2 > .55 ? (1 - k2) / .45 : 1) : k === 'fire' || k === 'puff' ? (k2 < .2 ? k2 / .2 : k2 > .7 ? .4 + .6 * (1 - k2) / .3 : 1) : 1)); Dm4.compose(Dv.set(o.x, o.y, o.z), Dq, Ds.set(ss, ss, ss)); }
        P.m.setMatrixAt(n, Dm4); P.m.setColorAt(n, k === 'fire' ? Dc.copy(o.c).multiplyScalar(1 - k2 * .7) : o.c); n++;
      }
      P.m.count = n; P.m.visible = n > 0; if (n) { P.m.instanceMatrix.needsUpdate = true; P.m.instanceColor.needsUpdate = true; }
    }
    for (const R of DHW.rings) { if (R.t >= R.T) { R.m.visible = false; continue; } R.t += dt; const k = Math.min(1, R.t / R.T); R.m.scale.setScalar(.5 + R.r * k); R.m.material.opacity = 1 - k; R.m.position.z += sp * dt * 0; }
    const pa = DHW.zap.geometry.attributes.position; let zi = 0;
    for (let i = DHW.zaps.length - 1; i >= 0; i--) { const Z = DHW.zaps[i]; Z.t += dt; if (Z.t > Z.T) { DHW.zaps.splice(i, 1); continue; }
      for (let j = 0; j + 1 < Z.pts.length && zi < 590; j++) { const a = Z.pts[j], b2 = Z.pts[j + 1], segs = 4; let px = a[0], py = a[1], pz = a[2];
        for (let s = 1; s <= segs && zi < 590; s++) { const t = s / segs, j2 = s === segs ? 0 : .6, nx = a[0] + (b2[0] - a[0]) * t + rr(-j2, j2), ny = a[1] + (b2[1] - a[1]) * t + rr(-j2, j2), nz = a[2] + (b2[2] - a[2]) * t + rr(-j2, j2);
          pa.setXYZ(zi++, px, py, pz); pa.setXYZ(zi++, nx, ny, nz); px = nx; py = ny; pz = nz; } } }
    DHW.zap.geometry.setDrawRange(0, zi); pa.needsUpdate = true; DHW.zap.visible = zi > 0;
  }

  /* ---------- the zombies: the city's bodies in our pools (a group at 1/20 scale: the city's units are 20 to ours) ---------- */
  function dhwZDraw(dt) {
    const run = DH.run; if (!DHW.zp) { DHW.zp = hqtZPools(false, 160); if (!DHW.zp) return; DHW.zg = new THREE.Group(); DHW.zg.scale.setScalar(1 / 20); DHW.sc.add(DHW.zg); for (const k of DHW.zp._real) { DHW.zg.add(DHW.zp[k].m); if (DHW.zp[k].ol) DHW.zg.add(DHW.zp[k].ol); } }
    const P = DHW.zp; for (const k of P._real) P[k].n = 0;
    const sv = I, sR = RDT; RDT = Math.min(.1, dt);
    try {
      I = P;
      if (run) for (const z of run.zs) {
        const p = z.p; p.x = z.x * 20; p.y = z.z * 20; p.a = z.a; p.moving = !z.die; p.ph = z.ph; p.flash = z.fl; p.burn = 0; p.lunge = z.cling ? .3 : 0;
        if (z.die && z.boss) { dhwBossDraw(z, dt); continue; }
        if (z.die) { // down: tipped back and sunk into a puff of dust (nothing graphic)
          const k2 = Math.min(1, z.die / .5); mB.makeRotationY(-z.a); mA.makeRotationZ(-k2 * 1.2); mB.multiply(mA); mB.setPosition(p.x, -k2 * 30 * z.sc, p.y); if (z.sc !== 1) mB.scale(vA.set(z.sc, z.sc, z.sc));
          const o = PO; o.flash = 0; o.lean = 0; o.headX = 0; o.headZ = 0; o.twist = 0; o.roll = 0; o.armTw = 0; arm2(o.arm, 0, 0, Math.PI / 2 + .3, 0, 0, Math.PI / 2 + .3); legPose(o, 0, 0, 2); bodyParts(BM.copy(mB), p.look, o); continue;
        }
        { const k = (z.boss ? 3.4 * (z.bsc || 1) : 1.5) * z.sc, o = dhFx('shad', z.x, .06, z.z, 0, 0, 0, 1, k, k); if (o) { o.once = 1; o.e = [0, 0, 0]; } }
        if (z.boss) { dhwBossDraw(z, dt); continue; }
        p.big = z.sc; drawPerson3(p); if (z.gold) dhwGoldDraw(z, dt);
        if (z.gem) {   // a gem zombie: a pink glow under it, crystals growing out of its back, a big gem spinning over its head
          const sc = z.sc, gk = 4 * sc * (1 + Math.sin(DHW.t * 5 + z.ph) * .15), o = dhFx('glow', z.x, .08, z.z, 0, 0, 0, 1, gk, gk, '#ff4dd2'); if (o) o.once = 1;
          const ca = Math.cos(z.a), sa = Math.sin(z.a), bob = Math.sin(DHW.t * 3 + z.ph) * .15;
          const g = dhFx('gem', z.x, 3.7 * sc + bob, z.z, 0, 0, 0, 1, .7 * sc, .7 * sc, '#ff3d8a'); if (g) { g.once = 1; g.e = [0, DHW.t * 2.4 + z.ph, 0]; }
          for (let j = 0; j < 4; j++) { const sd = j < 2 ? (j ? 1 : -1) : (j === 2 ? .35 : -.35), up = j < 2 ? 1.85 : 1.35, bk = j < 2 ? .2 : .32, px = z.x - ca * bk * sc - sa * sd * .42 * sc, pz = z.z - sa * bk * sc + ca * sd * .42 * sc;
            const s2 = dhFx('gem', px, up * sc, pz, 0, 0, 0, 1, (j < 2 ? .34 : .26) * sc, (j < 2 ? .34 : .26) * sc, j & 1 ? '#ff6ab0' : '#c86aff'); if (s2) { s2.once = 1; s2.e = [sa * sd * .6 - ca * .3, -z.a, -ca * sd * .6 - sa * .3]; } }
          if (Math.random() < dt * 10) dhFx('spark', z.x + rr(-.6, .6), rr(.6, 2.6) * sc, z.z + rr(-.6, .6), 0, rr(1, 2.5), 0, rr(.4, .7), .12, .02, Math.random() < .5 ? '#ffb8f0' : '#ff4dd2');
        }
        if (z.red || z.boss) { const k = (z.boss ? 4 : 2.6) * z.sc * (1 + Math.sin(DHW.t * 6 + z.ph) * .12), o = dhFx('glow', z.x, .08, z.z, 0, 0, 0, 1, k, k, z.red ? '#ff3a22' : '#ffb020'); if (o) o.once = 1;
          if (z.red && Math.random() < dt * 12) dhFx('fire', z.x + rr(-.5, .5), rr(.5, 2.2) * z.sc, z.z + rr(-.5, .5), 0, rr(1.5, 3), 0, rr(.4, .7), .12, .02, '#ff4a2a', -1); }
      }
    } catch (e) { console.error('[DH] zombies', e); } finally { I = sv; RDT = sR; }
    dhwBossTidy();
    for (const k of P._real) flush(P[k]);
  }

  /* ---------- obstacles on the road: wrecked cars and barriers to steer around (or plough through) ---------- */
  function dhwObsDraw() {
    const run = DH.run; if (!DHW.obsM) { DHW.obsM = {}; for (const k of ['car', 'carB', 'barrier', 'bus']) { let g = DHW.G[k]; if (!g) { const b = new GB(); DH_PROP[k](b); g = DHW.G[k] = b.build(); } const m = new THREE.InstancedMesh(g, DHW.M.v, 24); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(72).fill(1), 3); DHW.sc.add(m); DHW.obsM[k] = m; } }
    const n = { car: 0, carB: 0, barrier: 0, bus: 0 };
    if (run) for (const o of run.obs) { const m = DHW.obsM[o.k]; if (!m || n[o.k] >= 24) continue; De.set(o.tilt || 0, o.ry, o.roll || 0); Dq.setFromEuler(De); Dm4.compose(Dv.set(o.x, o.y || 0, o.z), Dq, Ds.set(1, 1, 1)); m.setMatrixAt(n[o.k], Dm4); m.setColorAt(n[o.k], col(o.c)); n[o.k]++; }
    for (const k in DHW.obsM) { const m = DHW.obsM[k]; m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }

  /* ---------- the fortress, every frame: where it is, wheels, heads, flag, lights, smoke, damage ---------- */
  function dhwFortFrame(dt) {
    const F = DHW.fort; if (!F) return; const run = DH.run, d = dhS(), t = DHW.t;
    const fx = run ? run.F.x : 0, roll = run ? -run.F.vx * .012 : 0, bob = run ? Math.sin(t * 9) * .03 * Math.min(1, run.spd / 10) : 0;
    F.g.position.set(fx, bob + (DH.ph === 'garage' ? 0 : 0), 0); F.g.rotation.set(Math.sin(t * 7.3) * .003 * (run ? 1 : 0), run ? -run.F.vx * .006 : 0, roll);
    // wheels roll with the road
    F.wa = (F.wa || 0) + (run ? run.spd : DH.ph === 'garage' ? 0 : 0) * dt / F.wr;
    if (F.saws) for (const m of F.saws) m.rotation.x += (run ? 14 : 2) * dt;
    F.wheels.forEach((w, i) => { De.set(-F.wa, 0, 0); Dq.setFromEuler(De); Dm4.compose(Dv.set(w[0], w[1], w[2]), Dq, Ds.set(w[3], F.wr, F.wr)); F.wm.setMatrixAt(i, Dm4); }); F.wm.instanceMatrix.needsUpdate = true;
    // the heads turn smoothly toward their aim; spinners spin
    for (const H of F.heads) {
      if (!H.g) continue; const k = H.q.k;
      if (k === 'gear' || k === 'pulse' || k === 'arc' || k === 'repair') { H.yaw += dt * (k === 'repair' ? 1.2 : 2); H.g.rotation.y = H.yaw; continue; }   // these just turn
      // aiming: straight at the target, any direction; idle: a slow look all the way round
      if (H.aim === undefined) { H.idle = (H.idle === undefined ? H.yaw : H.idle) + dt * (H.x >= 0 ? .45 : -.45); H.yaw += angD(H.yaw, H.idle) * Math.min(1, dt * 2); }
      else { H.idle = undefined; H.yaw += angD(H.yaw, H.aim) * Math.min(1, dt * 9); }
      H.g.rotation.y = H.yaw;
      // the recoil: kicked back along the barrel, eased home
      H.kick = Math.max(0, (H.kick || 0) - dt * 9); const kb = H.kick * H.kick * .3; H.g.position.set(H.x + Math.sin(H.yaw) * kb, H.y, H.z + Math.cos(H.yaw) * kb);
      if (H.tip) { H.g.updateMatrixWorld(true); Dv.set(H.tip[0], H.tip[1], H.tip[2]).applyMatrix4(H.g.matrixWorld); H.tw = H.tw || [0, 0, 0]; H.tw[0] = Dv.x; H.tw[1] = Dv.y; H.tw[2] = Dv.z; }
      if (H.spin && H.spin !== H.g) { H.sv = (H.sv || 0) + ((H.firing ? 1 : .05) - (H.sv || 0)) * Math.min(1, dt * 3); H.spin.rotation.z += H.sv * dt * 22; if (H.g && H.g.userData.spins) for (const sg of H.g.userData.spins) sg.rotation.z = -H.spin.rotation.z; }
    }
    dhwPlatAnim(F, dt, run);   // the platforms' machinery (97i)
    // the flag waves
    if (F.flag) { const a = F.flag.geometry.attributes.position, A = F.flag0, w = run ? 1.6 : .7; for (let i = 0; i < a.count; i++) { const x = A[i * 3]; a.setZ(i, Math.sin(x * 2.6 - t * 7 * w) * .22 * x * w + Math.sin(x * 5 + t * 11) * .04 * x); } a.needsUpdate = true; F.flag.rotation.y = Math.PI / 2 + (run ? .35 : .1); }
    // lights: string-light chase or rainbow, flicker when the hull is hurt, beacons turn
    const cond = run ? run.F.hp / run.F.max : 1, flick = cond < .5 ? (Math.random() < (.5 - cond) * .6 ? .25 : 1) : 1;
    if (F.win) F.win.material.color.setScalar(flick);
    if (F.lt) { const n = F.bulbs.length, rb = F.ltC === 'rainbow', au = F.ltC === 'aurora'; for (let i = 0; i < n; i++) { if (rb) Dc.setHSL((i / 12 + t * .2) % 1, .9, .6); else if (au) Dc.setHSL(.36 + .2 * Math.sin(i * .45 + t * .9), .85, .6); else Dc.set(F.ltC); Dc.multiplyScalar((.55 + .45 * Math.sin(t * 4 + i * .9)) * flick); F.lt.setColorAt(i, Dc); } F.lt.instanceColor.needsUpdate = true; }
    { const nk = DHX.nightK || 0, dark = DHW.env && (DHW.env.light < .9 || DHW.env.tunnel) ? 1 : 0, k = Math.max(dark * .85, Math.min(1, nk * 1.5)), on = flick * (.1 + .9 * k);
      if (F.hlM) { F.hlM.opacity = on * .9; F.hlPM.opacity = on * .55; F.hlGM.opacity = flick * (.15 + .85 * k); const L = 18 + 12 * k, W = 9 + 4 * k; for (const m of F.hlB) m.scale.set(W, 1, L); } }
    // smoke from the stacks (its colour is a cosmetic), sparks and smoke when damaged
    if ((F.exT = (F.exT || 0) - dt) <= 0) { F.exT = run ? .07 : .16; const exc = dhCos('ex').v;
      for (const e of F.ex) { const c = exc === 'rainbow' ? '#' + Dc.setHSL((t * .3) % 1, .8, .6).getHexString() : exc; const o = dhFx(exc === '#ffb030' ? 'spark' : 'smoke', fx + e[0], e[1], e[2], rr(-.3, .3), rr(2.5, 3.5), rr(-.3, .3) + (run ? 4 : 0), rr(.8, 1.2), exc === '#ffb030' ? .14 : .22, exc === '#ffb030' ? .05 : .75, c, exc === '#ffb030' ? 3 : -.5); } }
    if (run && cond < .5 && Math.random() < (.5 - cond) * dt * 14) { const p = [fx + rr(-F.half, F.half), F.yd + rr(0, 1), rr(F.minZ, F.maxZ)]; dhSparks(p[0], p[1], p[2], 5); if (cond < .3) dhPuff(p[0], p[1], p[2], 2, '#3a3a3e', .5); if (cond < .15) dhFire(p[0], p[1], p[2], 0, 3, 3, .6); }
    // the shield bubble: shows while charged, flashes on a hit
    dhpFortFrame(F, dt); dhSkFrame(F, dt);
    if (run && run.F.shMax > 0) { const k = run.F.sh / run.F.shMax; F.dome.visible = k > .02; F.dome.material.opacity = .05 + .05 * k + (run.F.shHit || 0) * .25; } else F.dome.visible = false;
  }

  /* ---------- the camera ---------- */
  function dhwCam(dt) {
    const F = DHW.fort, cam = DHW.cam, a = innerWidth / innerHeight; if (!F) return;
    if (DHW.aspect !== a) { DHW.aspect = a; cam.aspect = a; cam.fov = a < 1 ? 2 * Math.atan(Math.tan(27 * Math.PI / 180) / Math.pow(a, .62)) * 180 / Math.PI : 52; cam.updateProjectionMatrix(); }
    const run = DH.run, size = Math.max(F.len, F.half * 2.4, 16), mode = DH.ph, T = DHW.camT, P = DHW.camP;
    let tx, ty, tz, px, py, pz;
    // the garage and the builder can look at one section (97i) and zoom; the whole convoy otherwise
    const fo = mode !== 'run' && !run ? dhCamFocus(F, dhDeckNow()) : null, zm = mode === 'garage' && !run ? DHW.zoom : 1, fz = fo ? fo.z : (F.minZ + F.maxZ) / 2, fs = fo ? fo.size : size;
    if (mode === 'build') { tx = 0; ty = F.yd; tz = fz; const D = fs * (a < 1 ? 1.25 : .95) + 6; px = 0; py = F.yd + D * .95; pz = tz + D * .3; }
    else if (mode === 'garage' || mode === 'shop' || !run) { const ang = DHW.t * .09 + .7, D = (fs * (mode === 'garage' && a < 1 ? .92 : 1.05) + 10) * zm; tx = 0; ty = F.yd + 1; tz = fz; px = Math.sin(ang) * D; py = F.yd + D * .45; pz = tz + Math.cos(ang) * D; }
    else { // a long convoy: the camera pulls back, but less than the convoy grows, and keeps the front in view
      const rs = Math.min(size, Math.max(F.len0 + 18, F.half * 2.4, 16)), fx = run.F.x, D = rs * 1.05 + 16, por = a < 1 ? 1 : .8, pan = dhRoamCam(); tx = fx * .8 + pan; ty = 0; tz = F.minZ - rs * .12 - 9 * por; px = fx * .65 + run.F.vx * .3 + pan * .7; py = D * .92 * por + F.yd; pz = Math.min(F.maxZ, F.minZ + rs) + D * .42 * por; }
    // a boss's entrance (97k): the camera swings round low in front of it while it climbs out of the road and roars
    if (run && DHW.bcam > .4 && run.boss && !run.boss.die) { const z = run.boss, h = DHW.boss ? DHW.boss.h : 9, sw = Math.sin(Math.min(1, (3.4 - DHW.bcam) / 3) * 1.4); const H2 = h * (z.bsc || 1); tx = z.x; ty = H2 * .3; tz = z.z; px = z.x + 12 - sw * 20; py = H2 * .45 + 2; pz = z.z + H2 * 2.3 + 8; }
    const k = DHW.camSnap ? 1 : 1 - Math.exp(-dt * (mode === 'build' ? 6 : 3)); DHW.camSnap = false;
    T.x += (tx - T.x) * k; T.y += (ty - T.y) * k; T.z += (tz - T.z) * k; P.x += (px - P.x) * k; P.y += (py - P.y) * k; P.z += (pz - P.z) * k;
    let sx = 0, sy = 0; if (DHW.shake > 0) { DHW.shake = Math.max(0, DHW.shake - dt * 3); if (dhS().set.shake) { sx = (Math.random() - .5) * DHW.shake; sy = (Math.random() - .5) * DHW.shake; } }
    cam.position.set(P.x + sx, P.y + sy, P.z); cam.lookAt(T.x, T.y, T.z);
    // the garage on a tall screen: the panel covers the lower half, so the picture is shifted up to put the fortress in the open
    if (mode === 'garage' && a < 1) { const W = innerWidth, H = innerHeight, v = cam.view; if (!v || !v.enabled || v.offsetY !== Math.round(H * .2) || v.fullHeight !== H) cam.setViewOffset(W, H, 0, Math.round(H * .2), W, H); }
    else if (cam.view && cam.view.enabled) cam.clearViewOffset();
    const far = Math.max(200, P.y * 3 + 160) * (DHW.fogK || 1); DHW.sc.fog.near = Math.max(20, far * .35); DHW.sc.fog.far = far; cam.far = far + 50; cam.updateProjectionMatrix();
    DHW.ground.position.z = T.z - 100; DHW.road.position.z = T.z - 100; DHW.ceil.position.z = DHW.ceilZ != null ? DHW.ceilZ : T.z - 100;
    DHW.sun.position.set(T.x - 40, 90, T.z + 30); DHW.sun.target.position.set(T.x, 0, T.z);
  }

  /* ---------- build the scene (first open only) ---------- */
  function dhwInit() {
    if (DHW.init) return; DHW.init = true; Dm4 = new THREE.Matrix4(); Dq = new THREE.Quaternion(); Dv = new THREE.Vector3(); Ds = new THREE.Vector3(); De = new THREE.Euler(); Dc = new THREE.Color(); dhwMats();
    const sc = DHW.sc = new THREE.Scene(); sc.fog = new THREE.Fog(0x888888, 60, 260);
    DHW.cam = new THREE.PerspectiveCamera(50, 1, .5, 600); DHW.camT = new THREE.Vector3(0, 0, -10); DHW.camP = new THREE.Vector3(0, 30, 30);
    DHW.hemi = new THREE.HemisphereLight(0xffffff, 0x5d5a4e, .55); sc.add(DHW.hemi);
    DHW.sun = new THREE.DirectionalLight(0xfff2dc, .62); sc.add(DHW.sun); sc.add(DHW.sun.target);
    DHW.ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), DHW.M.ground); DHW.ground.position.y = -.05; sc.add(DHW.ground);
    DHW.road = new THREE.Mesh(new THREE.PlaneGeometry(DH_RW * 2, 700).rotateX(-Math.PI / 2), DHW.M.road); sc.add(DHW.road);
    DHW.M.road.map.repeat.set(1, 700 / DH_RL);
    DHW.ceil = new THREE.Mesh(new THREE.PlaneGeometry(DH_RW * 2 + 6, 700).rotateX(Math.PI / 2), lam(0x2a2a2e)); DHW.ceil.position.y = 13; DHW.ceil.visible = false; sc.add(DHW.ceil);
    const g = new THREE.BufferGeometry(), N = 420, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = (Math.random() - .5) * 110; a[i * 3 + 1] = Math.random() * 30; a[i * 3 + 2] = -110 + Math.random() * 140; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); DHW.wx = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .35, transparent: true, depthWrite: false, alphaTest: .05,
      map: canvasTex(32, 32, (c, w) => { const r = c.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); }) })); DHW.wx.frustumCulled = false; sc.add(DHW.wx);
    // snow is drawn as real tumbling flakes (lit, six-armed), the other weathers as soft dots
    DHW.snowM = new THREE.InstancedMesh(flakeGeo(), lam(0xffffff, { vertexColors: true, emissive: 0x7a8698 }), N); DHW.snowM.frustumCulled = false; DHW.snowM.visible = false; sc.add(DHW.snowM);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    DHW.rainL = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xa8c0dc, transparent: true, opacity: .55, depthWrite: false })); DHW.rainL.frustumCulled = false; DHW.rainL.visible = false; sc.add(DHW.rainL);
    dhwPools();
  }
  function dhWorldEnter() {
    if (typeof THREE !== 'object' || !X || !X.renderer) { DHW.wait = true; return; }
    dhwInit(); DHW.on = true; DHW.dist = 0; DHW.aspect = 0; DHW.camSnap = true;
    const d = dhS(); dhwEnv(dhEnvOf(Math.max(1, d.cur))); dhwFortBuild();
  }
  function dhWorldExit() {
    DHW.on = false; for (const k in DHW.pools) DHW.pools[k].list.length = 0; DHW.zaps.length = 0; dhxAmbStop();
    if (DHW.zp) for (const k of DHW.zp._real) { DHW.zp[k].n = 0; flush(DHW.zp[k]); }
  }
  function dhWorldSetEnv(env) { if (DHW.init && (DHW.envK !== (env.key || env.id) || (DHW.zone && DHW.zone.B))) dhwEnv(env); }
  function dhWorldRunEnv(env, L) { if (DHW.init) dhwZoneRun(env, L); }
  // a frame: rebuild the fortress if it changed, move everything, draw (skipped behind a full-screen panel)
  function dhRender(dt) {
    if (!DH.on) return; if (!DHW.on) { if (DHW.wait && typeof THREE === 'object' && X && X.renderer) { DHW.wait = false; dhWorldEnter(); } return; }
    const now = performance.now(); if (X.cap30 && (DHW.odd = !DHW.odd)) return;
    dt = DHW.lastR ? Math.min(.1, (now - DHW.lastR) / 1000) : .016; DHW.lastR = now; DHW.t += dt;
    if (DHW.fortV !== DH.ver) dhwFortBuild();
    const run = DH.run, dist = run ? run.dist : DHW.dist;
    DHW.M.road.map.offset.y = (dist / DH_RL) % 1;
    dhwZoneStep(dist); dhwRoamLook(); dhxStep(dt); dhwRoamDraw(); dhwStripStep(dist); dhwFortFrame(dt); dhwCam(dt); dhwWxStep(dt); dhwZDraw(dt); dhwFxStep(dt); dhwObsDraw();
    if (DH.cover) return;   // a full-screen panel hides the road: nothing to draw
    if (DHSK.open) dhSkView(dt);   // the skin garage (97q)
    const r = X.renderer; r.render(DHW.sc, DHW.cam);
    // the city's resolution rule, lightly: slow frames lower it, fast frames raise it again
    const ms = dt * 1000; DHW.ms = DHW.ms ? DHW.ms * .95 + ms * .05 : 16;
    if (DHW.ms > 24 && X.dyn > X.minDyn && DHW.t - (DHW.adj || 0) > 3) { X.dyn = Math.max(X.minDyn, X.dyn - .1); DHW.adj = DHW.t; if (X.resize) X.resize(); }
    else if (DHW.ms < 17 && X.dyn < 1 && DHW.t - (DHW.adj || 0) > 10) { X.dyn = Math.min(1, X.dyn + .08); DHW.adj = DHW.t; if (X.resize) X.resize(); }
  }
  // the screen position of a world point (for the flying gears and floating numbers)
  function dhScreen(x, y, z) { Dv.set(x, y, z).project(DHW.cam); return [(Dv.x + 1) / 2 * innerWidth, (1 - Dv.y) / 2 * innerHeight, Dv.z < 1]; }
