  /* ================= the abandoned city in 3D: decay on the buildings, landmarks, junk, lights and the air ================= */
  // Static things (vines, boards, broken windows, wrecks, rubble, fences, aid stations, signs) are merged into a few
  // meshes per 1024px block of the map, like the buildings, so they cost a handful of draw calls and are culled with
  // the camera. Things that move or react (trash cans, crates, barricades, street signs, streetlights, signals, papers,
  // birds, dust, supply drops) are instances of a few shared shapes, drawn only near the camera.

  /* ---------- graphics settings: Low, Medium, High, Auto ---------- */
  // Low: sharpness 1x, 30 fps, no dust or cloud shadows. Medium: up to 1.5x. High: up to 2.5x with everything.
  // Auto: guesses from the device, then lowers the sharpness when frames run slow, and drops to a steady 30 fps if
  // even the lowest sharpness cannot hold 60.
  // gore: how many fallen bodies stay (in 3D; past it the farthest from the camera is cleared), flying body parts and
  // blood drops (looks only: kills, cash and difficulty are the same at every level)
  const QL = { low: { pr: 1, min: .7, dust: 0, papers: 8, cloud: false, cap: true, far: 1500, gore: { bodies: 160, gibs: 120, drops: 350 } }, medium: { pr: 1.5, min: .6, dust: 50, papers: 16, cloud: true, cap: false, far: 2100, gore: { bodies: 260, gibs: 180, drops: 550 } },
    high: { pr: 2.5, min: .65, dust: 110, papers: 24, cloud: true, cap: false, far: 2600, gore: { bodies: 400, gibs: 220, drops: 700 } } };
  function gfxQuality(q) {
    if (!X) return; q = QL[q] || q === 'auto' ? q : 'auto'; X.qk = q;
    // iPhones and iPads report few CPU cores to web pages whatever they really have, which used to mark every one as
    // weak and run it at a low, grainy resolution: only memory (where the browser tells) or a 2-core CPU elsewhere counts
    const d = devicePixelRatio || 1, ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const weak = !ios && ((navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2));
    // Auto keeps the picture sharp: on a phone it starts at 2x and never goes below 1.5x (1.2x on weak phones); when
    // frames run slow it first drops the cloud shadows and the floating dust, and only then the resolution
    let L = q === 'auto' ? Object.assign({}, weak ? QL.low : QL.medium, { cap: false, pr: weak ? 1.5 : X.touch ? 2 : 1.75, min: weak ? .8 : .75 }) : QL[q];
    // Battery saver (Settings): a steady 30 fps, fewer pixels and the lighter effects, whatever the level. Only the
    // picture changes: the game plays exactly the same.
    const saver = !!(S && S.set && S.set.saver); X.saver = saver;
    if (saver) L = Object.assign({}, L, { cap: true, pr: Math.min(L.pr, 1.25), dust: Math.min(L.dust, QL.low.dust), papers: Math.min(L.papers, QL.low.papers), cloud: false, gore: QL.medium.gore });
    X.q = L; X.lite = 0; X.auto = q === 'auto'; X.cap30 = L.cap; X.base = Math.min(d, L.pr); X.minDyn = L.min; X.dyn = 1; X.slowAt = 0; X.lastAdj = -99; X.dropT = -99;
    if (X.cloud) X.cloud.visible = L.cloud;
    X.resize && X.resize();
  }

  /* ---------- shared bits ---------- */
  let D3 = null, UBOX = null;
  const LEAF = ['#4b6632', '#58743a', '#3e5a2c', '#66843f'], LEAF2 = ['#6e8e46', '#7a9a4c'];
  const darker = (hex, k) => grime(hex, 0, k);
  // the four outside walls of a building: s 0 north, 1 east, 2 south, 3 west; ax true when the wall runs along x
  function faces(b) { const x0 = b.x + 3, x1 = b.x + b.w - 3, z0 = b.y + 3, z1 = b.y + b.h - 3; return [{ s: 0, ax: true, c: z0, n: -1, a0: x0, a1: x1 }, { s: 1, ax: false, c: x1, n: 1, a0: z0, a1: z1 }, { s: 2, ax: true, c: z1, n: 1, a0: x0, a1: x1 }, { s: 3, ax: false, c: x0, n: -1, a0: z0, a1: z1 }]; }
  // a box stuck on a wall: wa wide along it, y0..y1 high, o0..o1 out from it
  function fbox(gb, f, a, wa, y0, y1, o0, o1, hex, top) {
    const lo = f.n < 0 ? f.c - o1 : f.c + o0, hi = f.n < 0 ? f.c - o0 : f.c + o1;
    if (f.ax) gb.box(a - wa / 2, y0, lo, a + wa / 2, y1, hi, hex, { nobot: true, top }); else gb.box(lo, y0, a - wa / 2, hi, y1, a + wa / 2, hex, { nobot: true, top });
  }
  // a flat picture (sign, poster) on a wall, from the sign sheet
  function fquad(gb, f, a, w, y0, y1, out, cell) {
    const ts = f.s === 0 || f.s === 1 ? -1 : 1, A = a - ts * w / 2, B = a + ts * w / 2, o = f.c + f.n * out;
    const P = (u, y) => f.ax ? [u, y, o] : [o, y, u], [u0, v0, u1, v1] = cell, wc = col('#ffffff');
    gb.quad(P(A, y0), P(B, y0), P(B, y1), P(A, y1), wc, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }
  const faceAt = (s, x, z) => ({ s, ax: s % 2 === 0, c: s % 2 === 0 ? z : x, n: s === 0 || s === 3 ? -1 : 1 });
  // a box in a local frame (base matrix m): centre l, size s, optional turn about x
  const _bm = [];
  function lbox(gb, m, lx, ly, lz, sx, sy, sz, hex, rx, ry) {
    const t = _bm[0] || (_bm[0] = new THREE.Matrix4()), u = _bm[1] || (_bm[1] = new THREE.Matrix4());
    if (rx || ry) t.makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, 0)); else t.identity(); t.scale(new THREE.Vector3(sx, sy, sz)); t.setPosition(lx, ly, lz);
    gb.geo(UBOX, u.multiplyMatrices(m, t), hex);
  }
  const frameM = (x, y, z, a, flipH) => { const m = new THREE.Matrix4().makeRotationY(-a); if (flipH !== undefined) m.multiply(new THREE.Matrix4().makeRotationX(Math.PI)); m.setPosition(x, y + (flipH || 0), z); return m; };

  /* ---------- the sign sheet: shop and landmark signs, warnings, posters ---------- */
  const SIGNS = ['HOSPITAL', 'POLICE', 'MARKET', 'DINER', 'APARTMENTS', 'PARKING', 'GAS', 'SHELTER', 'QUARANTINE', 'KEEP OUT', 'EVACUATE', 'AID STATION'];
  const SIGN_ST = { HOSPITAL: ['#e8e4da', '#c42a2a'], POLICE: ['#1e3358', '#ffffff'], MARKET: ['#2f6a3e', '#f2ead0'], DINER: ['#b8342e', '#ffe9b0'], APARTMENTS: ['#4a3a30', '#e8d8b8'], PARKING: ['#1e4a8a', '#ffffff'],
    GAS: ['#c43a2a', '#ffffff'], SHELTER: ['#4a5a30', '#f0e8c8'], QUARANTINE: ['#e8c030', '#1a1a1a'], 'KEEP OUT': ['#e8e4da', '#c42a2a'], EVACUATE: ['#2a6a3a', '#ffffff'], 'AID STATION': ['#f0ece2', '#c42a2a'] };
  const sCell = i => { const cx = (i % 2) * 256, cy = Math.floor(i / 2) * 64; return [cx / 512 + .002, 1 - (cy + 64) / 512 + .002, (cx + 256) / 512 - .002, 1 - cy / 512 - .002]; };
  const pCell = i => { const cx = i * 64; return [cx / 512 + .002, 1 - 480 / 512 + .002, (cx + 64) / 512 - .002, 1 - 384 / 512 - .002]; };
  function signSheet() {
    if (X.signTex) return X.signTex;
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
    const F = s => `${s}px 'Lilita One', 'Arial Black', sans-serif`;
    SIGNS.forEach((name, i) => {
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 64, [bg, fg] = SIGN_ST[name];
      g.fillStyle = '#1c1e22'; g.fillRect(x, y, 256, 64); g.fillStyle = bg; g.fillRect(x + 5, y + 5, 246, 54);
      if (name === 'QUARANTINE') { g.save(); g.beginPath(); g.rect(x + 5, y + 5, 246, 54); g.clip(); g.fillStyle = '#1a1a1a'; for (let k = -2; k < 14; k++) { g.beginPath(); g.moveTo(x + k * 22, y + 64); g.lineTo(x + k * 22 + 11, y + 64); g.lineTo(x + k * 22 + 33, y); g.lineTo(x + k * 22 + 22, y); g.fill(); } g.fillStyle = bg; g.fillRect(x + 22, y + 14, 212, 36); g.restore(); }
      let tx = x + 128;
      if (name === 'HOSPITAL' || name === 'AID STATION') { g.fillStyle = fg; g.fillRect(x + 18, y + 26, 28, 12); g.fillRect(x + 26, y + 18, 12, 28); tx += 18; }
      if (name === 'PARKING') { g.fillStyle = '#fff'; g.fillRect(x + 14, y + 12, 40, 40); g.fillStyle = bg; g.font = F(38); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('P', x + 34, y + 34); tx += 26; }
      g.font = F(name.length > 9 ? 30 : 38); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; g.fillText(name, tx, y + 34);
      // weathered: grime, rust drips and a crack
      g.fillStyle = 'rgba(40,30,20,.22)'; for (let k = 0; k < 40; k++) { const u = th(i * 13 + k, 3), v = th(k, i * 7 + 1); g.fillRect(x + 5 + u * 246, y + 5 + v * 54, 2 + u * 5, 2 + v * 3); }
      g.fillStyle = 'rgba(110,60,30,.35)'; for (let k = 0; k < 4; k++) { const u = th(i, k * 9 + 2); g.fillRect(x + 10 + u * 230, y + 5, 3, 10 + u * 30); }
      g.strokeStyle = 'rgba(20,20,20,.5)'; g.lineWidth = 2; g.beginPath(); const sx = x + 40 + th(i, 77) * 170; g.moveTo(sx, y + 5); g.lineTo(sx + 8, y + 22); g.lineTo(sx - 4, y + 36); g.stroke();
    });
    // posters: missing person, evacuate, curfew, a faded ad, the evacuation map, quarantine notice, a torn sheet, a band gig
    const PO = [['#efe8d6', 'MISSING', '#1a1a1a'], ['#c8342e', 'EVACUATE', '#fff'], ['#1a1a1a', 'CURFEW', '#e8c030'], ['#4a7ab8', 'SALE', '#fff'], ['#e8e0c8', 'ROUTE B', '#2a5a3a'], ['#e8c030', 'NO ENTRY', '#1a1a1a'], ['#d8d0bc', '', '#555'], ['#6a3a8a', 'LIVE', '#ffd23f']];
    PO.forEach(([bg, t, fg], i) => {
      const x = i * 64, y = 384; g.fillStyle = bg; g.fillRect(x + 3, y + 3, 58, 90);
      if (i === 0) { g.fillStyle = '#555'; g.beginPath(); g.arc(x + 32, y + 40, 13, 0, TAU); g.fill(); g.fillRect(x + 16, y + 54, 32, 16); }
      if (i === 4) { g.strokeStyle = '#2a5a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, y + 80); g.lineTo(x + 30, y + 50); g.lineTo(x + 50, y + 60); g.lineTo(x + 54, y + 30); g.stroke(); }
      if (i === 6) { g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 6; k++) g.fillRect(x + 10, y + 16 + k * 11, 44 - k * 3, 4); g.clearRect(x + 40, y + 60, 24, 36); }
      g.font = F(t.length > 6 ? 13 : 16); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; if (t) g.fillText(t, x + 32, i === 0 ? y + 18 : y + 22);
      if (i !== 0 && i !== 4 && i !== 6) { g.fillStyle = fg; g.globalAlpha = .45; for (let k = 0; k < 4; k++) g.fillRect(x + 12, y + 44 + k * 10, 40, 3); g.globalAlpha = 1; }
      g.fillStyle = 'rgba(60,45,30,.25)'; for (let k = 0; k < 18; k++) g.fillRect(x + 3 + th(i, k) * 54, y + 3 + th(k, i + 9) * 84, 3, 3);
    });
    const t = new THREE.CanvasTexture(c); t.anisotropy = Math.min(8, X.renderer.capabilities.getMaxAnisotropy());
    X.signTex = t; X.signMat = addCut(new THREE.MeshLambertMaterial({ color: 0xffffff, map: t, vertexColors: true, side: THREE.DoubleSide }));
    return t;
  }
  function signGB(x, z) { const k = Math.floor(x / 1024) + ',' + Math.floor(z / 1024); let g = X._sg.get(k); if (!g) X._sg.set(k, g = new GB()); return g; }
  function propGB(x, z) { const k = Math.floor(x / 1024) + ',' + Math.floor(z / 1024); let g = X._pg.get(k); if (!g) X._pg.set(k, g = new GB()); return g; }

  /* ---------- decay on a building (added to the building's own merged mesh) ---------- */
  function decayBuilding(gb, b) {
    if (!city.dec) return;
    const r = mulberry(((b.ds || 0) * 4294967296) >>> 0 ^ 0x9e37), h = b.h3, F = faces(b), dk = b.dk || 0, wall = b.glass ? '#8fb3cb' : b.wall;
    const dkW = darker(wall, .58), floors = b.lm === 'park' ? 0 : Math.max(0, Math.floor((h - 12) / 36)), seen = new Set();
    const winOK = (f, c, fl) => c - 12 >= f.a0 + 2 && c + 12 <= f.a1 - 2 && 12 + 36 * fl + 30 <= h - 3;
    const lights = city.dec.win;
    if (dk >= 1 && b.lm !== 'park') {
      // grime streaks running down from the roof
      for (let n = 0; n < 2 + dk * 2; n++) { const f = F[Math.floor(r() * 4)], a = f.a0 + 8 + r() * (f.a1 - f.a0 - 16), len = 16 + r() * 46; fbox(gb, f, a, 3 + r() * 4, h - len, h - 1, 0, .5, dkW); }
      // broken and boarded windows, more of them low down
      for (const f of F) for (let fl = 0; fl < floors; fl++) for (let c = Math.ceil((f.a0 - 16) / 32) * 32 + 16; c < f.a1; c += 32) {
        if (!winOK(f, c, fl)) continue; const y = 12 + 36 * fl + 18, k = r();
        const pB = [0, .06, .13, .22][dk], pBo = (fl < 2 ? [0, .07, .13, .2] : [0, .02, .04, .07])[dk];
        if (k < pB) { fbox(gb, f, c, 23, y - 11.5, y + 11.5, 0, .35, '#14161a'); fbox(gb, f, c - 7, 6, y + 4, y + 11, .35, .6, '#6f8296'); fbox(gb, f, c + 8, 5, y - 11, y - 5, .35, .6, '#5f7286'); seen.add(f.s + ':' + c + ':' + fl); }
        else if (k < pB + pBo) { const w1 = r() < .5 ? '#8a6a44' : '#7a5c3a'; fbox(gb, f, c, 27, y - 9, y - 4, .3, 1.7, w1); fbox(gb, f, c + (r() - .5) * 3, 26, y - 1.5, y + 3.5, .3, 1.7, '#9a7a50'); fbox(gb, f, c, 27, y + 6, y + 10, .3, 1.7, w1); seen.add(f.s + ':' + c + ':' + fl); }
      }
      // vines climbing the walls, ivy round a window, greenery spilling over the roof edge
      const strips = dk * 2 + (r() < .5 ? 1 : 0);
      for (let n = 0; n < strips; n++) {
        const f = F[Math.floor(r() * 4)], span = f.a1 - f.a0; if (span < 40) continue;
        const a = Math.round((f.a0 + 14 + r() * (span - 28)) / 32) * 32, H = Math.min(h + 2, h * (dk === 3 ? .7 + r() * .4 : .25 + r() * .55)), ph = r() * 9, c1 = LEAF[Math.floor(r() * 4)];
        if (a < f.a0 + 6 || a > f.a1 - 6) continue;
        for (let y = 0; y < H; y += 7) {
          const w = 4 + (Math.sin(y * .09 + ph) * .5 + .5) * 6, ax = a + Math.sin(y * .05 + ph) * 3;
          fbox(gb, f, ax, w, y, y + 7.5, 0, 1.6, y % 14 ? c1 : LEAF[(n + 1) % 4]);
          if ((y / 7) % 2 === 1) fbox(gb, f, ax + ((y / 7) % 4 === 1 ? 1 : -1) * (w / 2 + 2.5), 5, y + 1, y + 6, 0, 3, LEAF2[n % 2]);
        }
        if (H >= h - 2) { fbox(gb, f, a, 16, h - 4, h + 5, -1, 5.5, c1); fbox(gb, f, a + 6, 7, h + 3, h + 8, 1, 6, LEAF2[0]); }
        const fl = Math.floor((H - 30) / 36); if (fl >= 0 && fl < floors) { const c = a + (r() < .5 ? -16 : 16), y = 12 + 36 * fl + 18; if (winOK(f, c, fl)) { fbox(gb, f, c, 28, y + 11, y + 15, 0, 1.8, c1); fbox(gb, f, c + (c > a ? 13 : -13), 4, y - 6, y + 13, 0, 1.8, c1); } }
      }
      // cracks, a chipped corner, moss on the roof
      if (dk >= 2) {
        for (let n = 0; n < dk; n++) { const f = F[Math.floor(r() * 4)], a = f.a0 + 10 + r() * (f.a1 - f.a0 - 20); let y = 14 + r() * (h - 40), x = a; for (let s = 0; s < 4; s++) { const nx = x + (r() - .5) * 10; fbox(gb, f, (x + nx) / 2, Math.abs(nx - x) + 1.6, y, y + 7, 0, .45, '#26282c'); x = nx; y += 6; } }
        const f = F[Math.floor(r() * 4)], end = r() < .5 ? f.a0 : f.a1; for (let n = 0; n < 4; n++) fbox(gb, f, end + (end === f.a0 ? 1 : -1) * (3 + r() * 10), 4 + r() * 6, h - 10 - r() * 20, h - 2 - r() * 6, 0, 1.6 + r() * 2, n % 2 ? '#8a5040' : '#9a8a78');
        for (let n = 0; n < dk + 1; n++) { const px = b.x + 14 + r() * (b.w - 50), pz = b.y + 14 + r() * (b.h - 50), sx = 12 + r() * 26, sz = 10 + r() * 22; gb.box(px, h + 3, pz, px + sx, h + 4.2, pz + sz, LEAF[n % 4], { nobot: true }); if (r() < .6) gb.geo(new THREE.IcosahedronGeometry(1, 0), M4(px + sx / 2, h + 6.5, pz + sz / 2, 0, r() * 3, 0, 7 + r() * 5, 5, 7 + r() * 5), LEAF2[n % 2]); }
        if (dk === 3 && r() < .6) { const f2 = F[Math.floor(r() * 4)]; fbox(gb, f2, f2.a0 + 10 + r() * (f2.a1 - f2.a0 - 20), 10 + r() * 6, 2, 10 + r() * 8, 0, .5, '#4a1e1e'); }
      }
    }
    // landmarks: what makes each one recognisable from the street
    const fr = b.fr, lmF = fr ? F[fr.s] : null, la = fr ? fr.m * T : 0;
    if (b.lm && lmF) {
      const sg = signGB(b.x + b.w / 2, b.y + b.h / 2);
      fquad(sg, lmF, la, 68, 40, 57, 2.4, sCell(SIGNS.indexOf(LM_INFO[b.lm].name))); fbox(gb, lmF, la, 72, 38.5, 58.5, 0, 2.2, '#1c1e22');
      if (b.lm === 'hosp') {
        const cx = b.x + b.w / 2, cz = b.y + b.h / 2; gb.box(cx - 30, h, cz - 9, cx + 30, h + 3, cz + 9, '#c42a2a', { nobot: true }); gb.box(cx - 9, h, cz - 30, cx + 9, h + 3, cz + 30, '#c42a2a', { nobot: true });
        fbox(gb, lmF, la, 60, 34, 37, 0, 20, '#d8d4ca', '#bcb8ae'); for (const s of [-1, 1]) fbox(gb, lmF, la + s * 27, 3, 0, 34, 17, 20, '#9a9a98');
        for (const f of F) fbox(gb, f, (f.a0 + f.a1) / 2, f.a1 - f.a0 - 2, 46, 50, 0, .6, '#c42a2a');
      } else if (b.lm === 'police') {
        for (const f of F) fbox(gb, f, (f.a0 + f.a1) / 2, f.a1 - f.a0 - 2, 46, 50, 0, .6, '#2a5aa8');
        fbox(gb, lmF, la, 40, 0, 34, 0, 1.2, '#2a2d34'); for (let s = -2; s <= 2; s++) fbox(gb, lmF, la + s * 12, 11, 0, 9, 4, 16, '#a89a72', '#b8aa82');   // sandbags
      } else if (b.lm === 'market' || b.lm === 'diner') {
        const c1 = b.lm === 'market' ? '#3a7a4a' : '#b8342e';
        for (let k = -3; k < 3; k++) { const o = 10, y = 34; const m = lmF.ax ? M4(la + k * 14 + 7, y, lmF.c + lmF.n * o, lmF.n * .35, 0, 0) : M4(lmF.c + lmF.n * o, y, la + k * 14 + 7, 0, 0, -lmF.n * .35); gb.geo(new THREE.BoxGeometry(lmF.ax ? 14 : 22, 2.5, lmF.ax ? 22 : 14), m, k % 2 ? '#d8d0bc' : c1); }
        fbox(gb, lmF, la, 76, 6, 30, 0, .5, '#121418'); for (let k = 0; k < 4; k++) fbox(gb, lmF, la - 30 + k * 19, 5, 6 + (k % 2) * 8, 16 + (k % 2) * 10, .5, .8, '#7a8c9a');
      } else if (b.lm === 'apts') {
        for (let fl = 1; fl < floors; fl++) for (let c = Math.ceil((lmF.a0 - 16) / 32) * 32 + 16; c < lmF.a1; c += 64) { if (!winOK(lmF, c, fl)) continue; const y = 12 + 36 * fl; fbox(gb, lmF, c, 28, y, y + 2.5, 0, 10, '#8a8a86'); fbox(gb, lmF, c, 28, y + 2.5, y + 11, 9, 10, '#2e3136'); }
      }
    }
    // lit windows: warm where survivors hold out, a flickering one left on in the wrecks
    if (b.lit && floors) { let n = b.lit === 1 ? 4 + Math.floor(r() * 8) : 1 + Math.floor(r() * 3);
      for (let k = 0; k < 40 && n > 0; k++) { const f = F[Math.floor(r() * 4)], fl = Math.floor(r() * floors), c = Math.round((f.a0 + r() * (f.a1 - f.a0) - 16) / 32) * 32 + 16; if (!winOK(f, c, fl) || seen.has(f.s + ':' + c + ':' + fl)) continue; seen.add(f.s + ':' + c + ':' + fl); n--;
        const y = 12 + 36 * fl + 18, o = f.c + f.n * .7; lights.push({ x: f.ax ? c : o, y, z: f.ax ? o : c, ry: f.ax ? 0 : Math.PI / 2, fl: b.lit === 2 || r() < .12, ph: r() * 40, warm: b.lit === 1 }); } }
  }
  // a building with one corner fallen in: the walls stand around an L, the corner is a heap down to the lower floors
  function addCollapsed(gb, b) {
    const r = mulberry(((b.ds || 0) * 4294967296) >>> 0 ^ 0x51ab), h = b.h3, x0 = b.x + 3, z0 = b.y + 3, x1 = b.x + b.w - 3, z1 = b.y + b.h - 3, wall = b.wall;
    const dk = darker(wall, .62), rdk = darker(b.roof, .8), hl = 12 + 36 * Math.max(1, Math.floor(b.floors * (.25 + r() * .2)));
    const west = b.cc === 1 || b.cc === 4, north = b.cc === 1 || b.cc === 2, mx = x0 + (x1 - x0) * (west ? .46 + r() * .1 : .44 - r() * .1), mz = z0 + (z1 - z0) * (north ? .46 + r() * .1 : .44 - r() * .1);
    gb.box(x0 - 2, 0, z0 - 2, x1 + 2, 12, z1 + 2, dk, { nobot: true });
    gb.box(x0, 12, z0, x1, hl, z1, wall, { win: true, v0: 12, top: '#6e6862', nobot: true });
    const A = north ? [x0, mz, x1, z1] : [x0, z0, x1, mz], Bq = west ? (north ? [mx, z0, x1, mz] : [mx, mz, x1, z1]) : (north ? [x0, z0, mx, mz] : [x0, mz, mx, z1]);
    for (const [ax0, az0, ax1, az1] of [A, Bq]) { gb.box(ax0, hl, az0, ax1, h, az1, wall, { win: true, v0: 12, top: b.roof, nobot: true }); gb.box(ax0 - 3, h - 2, az0 - 3, ax1 + 3, h + 3, az1 + 3, dk, { nobot: true, top: rdk }); }
    // the fallen corner: jagged broken floors, a heap of rubble, bent rebar
    const qx0 = west ? x0 : mx, qx1 = west ? mx : x1, qz0 = north ? z0 : mz, qz1 = north ? mz : z1;
    for (let n = 0; n < 14; n++) { const px = qx0 + r() * (qx1 - qx0), pz = qz0 + r() * (qz1 - qz0), s = 6 + r() * 16, up = hl + r() * Math.min(40, h - hl) * (1 - Math.hypot((px - (west ? mx : mx)) / (qx1 - qx0), 0) * .5); gb.box(px - s, hl - 2, pz - s, px + s * .8, up, pz + s * .7, n % 3 ? '#8a847a' : darker(wall, .8), { nobot: true }); }
    for (let fl = Math.ceil((hl - 12) / 36) + 1; 12 + 36 * fl < h - 10; fl++) { const y = 12 + 36 * fl, ext = 6 + r() * 14; if (west) gb.box(mx - ext, y - 2, qz0 + 4, mx, y + 2, qz1 - 4, '#8a8a86', { nobot: true }); else gb.box(mx, y - 2, qz0 + 4, mx + ext, y + 2, qz1 - 4, '#8a8a86', { nobot: true }); for (let k = 0; k < 3; k++) { const z = qz0 + 8 + k * (qz1 - qz0 - 16) / 2; gb.box(mx - .8 + (west ? -ext - 4 : ext + 4) * .5, y - .8, z - .8, mx + .8 + (west ? -ext - 4 : ext + 4) * .5, y + .8, z + .8, '#3a2a22'); } }
    // the heap spills onto the street
    const sx = west ? x0 - 2 : x1 + 2, sz = north ? z0 - 2 : z1 + 2;
    for (let n = 0; n < 10; n++) { const px = sx + (west ? -1 : 1) * r() * 34 - (west ? 0 : 0), pz = sz + (north ? -1 : 1) * r() * 34, s = 3 + r() * 7; gb.box(px - s, 0, pz - s, px + s, 2 + r() * 9, pz + s, n % 2 ? '#8a847a' : '#7e4a3a', { nobot: true }); }
  }
  // a multi-storey car park: open decks on columns, low walls, a dark core so you never see through
  function addGarage(gb, b) {
    const x0 = b.x + 3, z0 = b.y + 3, x1 = b.x + b.w - 3, z1 = b.y + b.h - 3, n = b.floors, con = '#8e8e8a', dk = '#6e6f72';
    gb.box(x0 + 14, 0, z0 + 14, x1 - 14, n * 30 + 2, z1 - 14, '#1d1f24', { nobot: true, top: '#5a5c60' });
    gb.box(x0 - 2, 0, z0 - 2, x1 + 2, 4, z1 + 2, dk, { nobot: true });
    for (let k = 1; k <= n; k++) { const y = k * 30; gb.box(x0, y - 4, z0, x1, y, z1, con, { nobot: true, top: k === n ? '#5e6064' : con }); gb.box(x0, y, z0, x1, y + 9, z0 + 3, con, { nobot: true }); gb.box(x0, y, z1 - 3, x1, y + 9, z1, con, { nobot: true }); gb.box(x0, y, z0, x0 + 3, y + 9, z1, con, { nobot: true }); gb.box(x1 - 3, y, z0, x1, y + 9, z1, con, { nobot: true }); }
    for (let x = x0; x <= x1 + 1; x += Math.max(48, (x1 - x0) / Math.round((x1 - x0) / 64))) for (const z of [z0, z1 - 6]) gb.box(Math.min(x, x1 - 6), 0, z, Math.min(x, x1 - 6) + 6, n * 30, z + 6, dk, { nobot: true });
    for (let z = z0; z <= z1 + 1; z += Math.max(48, (z1 - z0) / Math.round((z1 - z0) / 64))) for (const x of [x0, x1 - 6]) gb.box(x, 0, Math.min(z, z1 - 6), x + 6, n * 30, Math.min(z, z1 - 6) + 6, dk, { nobot: true });
    // a couple of cars left on the top deck
    const r = mulberry(((b.ds || 0) * 4294967296) >>> 0 ^ 0x6a6a); for (let k = 0; k < 2; k++) { const cx = x0 + 30 + r() * (x1 - x0 - 60), cz = z0 + 30 + r() * (z1 - z0 - 60), c = ['#6a5848', '#7a5038', '#566060'][k]; gb.box(cx - 26, n * 30, cz - 12, cx + 26, n * 30 + 10, cz + 12, c, { nobot: true }); gb.box(cx - 14, n * 30 + 10, cz - 10, cx + 10, n * 30 + 18, cz + 10, '#26292e', { nobot: true }); }
    // ceiling lights along the open sides (some still flicker)
    const F = faces(b); for (let k = 1; k <= n; k++) for (const f of F) for (let a = f.a0 + 40; a < f.a1 - 30; a += 90) city.dec.win.push({ x: f.ax ? a : f.c + f.n * .7, y: k * 30 - 9, z: f.ax ? f.c + f.n * .7 : a, ry: f.ax ? 0 : Math.PI / 2, fl: (a + k) % 3 === 0, ph: a * .1, warm: false, w: 14, h: 3 });
  }

  /* ---------- the static street: wrecks, rubble, fences, aid stations, zones, posters ---------- */
  const RUST = ['#7a5038', '#6a5848', '#5e4a3c', '#80603e', '#566060', '#6e4a40'];
  function addWreck(gb, w, r) {
    const k = w.kind, flip = w.flip, L = k === 'van' || k === 'amb' ? 60 : k === 'box' ? 76 : 56, H = k === 'van' || k === 'amb' ? 28 : k === 'box' ? 34 : 20;
    const m = frameM(w.x, 0, w.y, w.a, flip ? H + 2 : undefined), c = k === 'cop' ? '#2a2c32' : k === 'amb' ? '#d8d6cc' : RUST[Math.floor(r() * RUST.length)];
    if (k === 'dig') {
      for (const s of [-15, 15]) lbox(gb, m, 0, 5, s, 52, 10, 10, '#2a2a2a');
      lbox(gb, m, -4, 18, 0, 40, 14, 30, '#a07a2a'); lbox(gb, m, -10, 32, -6, 18, 16, 16, '#8a6a2a'); lbox(gb, m, -10, 33, -6, 19, 9, 17, '#2a3038');
      lbox(gb, m, 22, 34, 6, 40, 6, 6, '#a07a2a', 0, 0); lbox(gb, m, 42, 20, 6, 6, 30, 6, '#a07a2a'); lbox(gb, m, 46, 6, 6, 12, 10, 14, '#5a5048'); return;
    }
    const rust = darker(c, .7);
    lbox(gb, m, 0, 9, 0, L, 10, 26, c);                                       // the body
    if (k === 'van' || k === 'amb' || k === 'box') lbox(gb, m, -6, 9 + H / 2, 0, L - 14, H - 6, 25, k === 'box' ? '#8a8478' : c); else lbox(gb, m, -3, 18, 0, 28, 9, 22, '#25282d');
    if (k === 'sedan' || k === 'cop') lbox(gb, m, -3, 22.6, 0, 26, 1.2, 21, k === 'cop' ? '#e8e6e0' : c);
    lbox(gb, m, L / 2 - 10, 14.4, -6, 14, .6, 10, rust); lbox(gb, m, -L / 2 + 8, 9, 12.6, 12, 6, .6, rust);   // rust patches
    if (k === 'cop') { lbox(gb, m, 0, 9, 13.2, L - 6, 4, .5, '#e8e6e0'); lbox(gb, m, 0, 9, -13.2, L - 6, 4, .5, '#e8e6e0'); lbox(gb, m, -3, 24.5, 0, 6, 2.4, 16, '#2a2a2a'); }
    if (k === 'amb') { lbox(gb, m, -4, 18, 12.8, L - 18, 4, .6, '#c42a2a'); lbox(gb, m, -4, 18, -12.8, L - 18, 4, .6, '#c42a2a'); }
    if (r() < .6 || flip) for (const sx of [-1, 1]) for (const sz of [-1, 1]) gb.geo(new THREE.CylinderGeometry(5.4, 5.4, 4, 10), new THREE.Matrix4().multiplyMatrices(m, M4(sx * (L / 2 - 12), 5, sz * 12, Math.PI / 2, 0, 0)), '#1e1f22');
    else for (const sx of [-1, 1]) for (const sz of [-1, 1]) lbox(gb, m, sx * (L / 2 - 12), 2, sz * 10, 6, 4, 6, '#8a5040');   // on bricks
    if ((k === 'cop' || k === 'amb') && !flip) D3s.emer.push({ x: w.x, y: w.y, a: w.a, z: (k === 'amb' ? H + 9 : 25.5), cop: k === 'cop', ph: r() * 3, on: r() < .75 });
  }
  function buildDecay3(sc) {
    const D = city.dec; if (!D) return;
    UBOX = UBOX || new THREE.BoxGeometry(1, 1, 1).toNonIndexed(); signSheet();
    const r = mulberry((city.seed ^ 0x3dd3) >>> 0); D3s.emer = [];
    for (const w of D.wrecks) addWreck(propGB(w.x, w.y), w, r);
    // rubble piles at the foot of the wrecked buildings
    for (const q of D.rub) { const g = propGB(q.x, q.y); g.geo(new THREE.IcosahedronGeometry(1, 0), M4(q.x, 0, q.y, 0, r() * 3, 0, 18 * q.s, 7 * q.s, 14 * q.s), '#847c70'); for (let n = 0; n < 6; n++) { const s = 2 + r() * 4; const px = q.x + (r() - .5) * 40 * q.s, pz = q.y + (r() - .5) * 40 * q.s; g.box(px - s, 0, pz - s * .6, px + s, 2 + r() * 4, pz + s * .6, n % 2 ? '#7e4a3a' : '#9a948a', { nobot: true }); } }
    // damaged wooden fences along the parks
    for (const f of D.fences) { const g = propGB(f.x, f.y), lean = f.s < .3 ? (f.s - .15) * 2.4 : 0; for (let k = 0; k < 6; k++) { if (th(f.x + k, f.y) < .22) continue; const u = -27 + k * 11, hgt = 16 + th(k, f.x) * 6 - (th(f.y, k) < .2 ? 8 : 0); const m = f.ax ? M4(f.x + u, hgt / 2, f.y, 0, 0, lean) : M4(f.x, hgt / 2, f.y + u, lean, 0, 0); g.geo(UBOX, m.multiply(new THREE.Matrix4().makeScale(f.ax ? 8 : 2, hgt, f.ax ? 2 : 8)), k % 2 ? '#7a5c3c' : '#6a4e32'); }
      if (f.ax) g.box(f.x - 30, 9, f.y - 1.4, f.x + 30, 11.5, f.y + 1.4, '#5a4028'); else g.box(f.x - 1.4, 9, f.y - 30, f.x + 1.4, 11.5, f.y + 30, '#5a4028'); }
    // weeds pushing up through the pavement
    for (const t of D.tufts) { const g = propGB(t.x, t.y); for (let n = 0; n < 3; n++) g.geo(new THREE.ConeGeometry(2.6 * t.s, 9 * t.s, 4), M4(t.x + (n - 1) * 4, 4.5 * t.s, t.y + (n % 2) * 3, (n - 1) * .3, n, 0), n % 2 ? LEAF[1] : LEAF[3]); }
    // empty emergency supply stations and the shelters
    for (const a of D.aid) {
      const g = propGB(a.x, a.y), sg = signGB(a.x, a.y), m = frameM(a.x, 0, a.y, a.a);
      if (a.big) {
        for (const s of [-1, 1]) { const tm = new THREE.Matrix4().multiplyMatrices(m, M4(0, 0, s * 44, 0, 0, 0)); gb3tent(g, tm); }
        for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) lbox(g, m, k * 13, 4.5, s * 78, 12, 9, 9, '#a89a72');
        lbox(g, m, 60, 20, 0, 3, 40, 3, '#5a5048'); lbox(g, m, 60, 36, 0, 2, 16, 62, '#1c1e22'); fquad(sg, faceAt(a.a > 1 ? 2 : 1, a.x + (a.a > 1 ? 0 : 61.6), a.y + (a.a > 1 ? 61.6 : 0)), a.a > 1 ? a.x : a.y, 60, 29, 43, .1, sCell(SIGNS.indexOf('SHELTER')));
      } else {
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) lbox(g, m, sx * 22, 20, sz * 17, 2, 40, 2, '#8a8a86');
        lbox(g, m, 0, 41, 0, 50, 3, 40, '#e6e2d6'); lbox(g, m, 0, 42.8, 0, 22, .8, 6, '#c42a2a'); lbox(g, m, 0, 42.8, 0, 6, .8, 22, '#c42a2a');
        lbox(g, m, 0, 11, -6, 34, 2, 14, '#7a6a52'); for (const s of [-1, 1]) lbox(g, m, s * 15, 5, -6, 2, 10, 12, '#5a5048');
        for (let k = 0; k < 3; k++) lbox(g, m, -14 + k * 13, 5, 12, 11, 10 - k * 2, 11, k % 2 ? '#8a6a44' : '#9a7a50', 0, k * .4);
        g.geo(new THREE.CylinderGeometry(3.5, 3.5, 9, 8), new THREE.Matrix4().multiplyMatrices(m, M4(14, 16.5, -4)), '#3a7ab8');
      }
    }
    // the zones: a construction site, an underground car park entrance
    for (const z of D.zones) {
      const g = propGB(z.x + 96, z.y + 96), sg = signGB(z.x + 96, z.y + 96);
      if (z.k === 'build') {
        const ox = z.x + 110, oz = z.y + 70;
        for (const sx of [0, 70]) for (const sz of [0, 70]) g.box(ox + sx - 3, 0, oz + sz - 3, ox + sx + 3, 86, oz + sz + 3, '#7a5a48', { nobot: true });
        for (const y of [42, 84]) { g.box(ox - 3, y - 3, oz - 3, ox + 73, y + 2, oz + 3, '#6a4a3a', { nobot: true }); g.box(ox - 3, y - 3, oz + 67, ox + 73, y + 2, oz + 73, '#6a4a3a', { nobot: true }); g.box(ox - 3, y - 3, oz - 3, ox + 3, y + 2, oz + 73, '#6a4a3a', { nobot: true }); g.box(ox + 67, y - 3, oz - 3, ox + 73, y + 2, oz + 73, '#6a4a3a', { nobot: true }); }
        g.box(ox, 40, oz, ox + 70, 42, oz + 70, '#8a8a86', { nobot: true });
        for (let k = 0; k < 3; k++) g.box(z.x + 20 + k * 16, 0, z.y + 160, z.x + 34 + k * 16, 10, z.y + 176, k % 2 ? '#8a4a38' : '#9a5a44', { nobot: true });
        g.box(z.x + 170, 0, z.y + 160, z.x + 184, 30, z.y + 174, '#2f6ab0', { nobot: true, top: '#2a5a98' });
        for (let k = 0; k < 7; k++) { if (k === 3) continue; const x = z.x + 4 + k * 28; g.box(x, 0, z.y + 2, x + 24, 16, z.y + 5, k % 2 ? '#e07a2a' : '#e8e4da', { nobot: true }); g.box(x, 0, z.y + 187, x + 24, 16, z.y + 190, k % 2 ? '#e8e4da' : '#e07a2a', { nobot: true }); }
        fquad(sg, faceAt(0, z.x, z.y + 1.5), z.x + 96, 50, 18, 30, 0, sCell(SIGNS.indexOf('KEEP OUT')));
      } else if (z.k === 'ramp') {
        const x0 = z.x + T, x1 = z.x + 2 * T;
        for (const x of [x0, x1 - 6]) g.box(x, 0, z.y, x + 6, 10, z.y + 3 * T, '#8e8e8a', { nobot: true });
        g.box(x0, 40, z.y + 4, x1, 48, z.y + 12, '#7e7f82', { nobot: true }); for (const x of [x0, x1 - 6]) g.box(x, 10, z.y + 4, x + 6, 40, z.y + 12, '#7e7f82', { nobot: true });
        fquad(sg, faceAt(0, z.x, z.y + 3.6), x0 + 32, 52, 40.5, 47.5, 0, sCell(SIGNS.indexOf('PARKING')));
      } else if (z.k === 'shelter') { /* the shelter's tents are in D.aid (big) */ }
    }
    // posters and warning signs pasted on the worn street fronts
    for (const p of D.posters) { const b = p.b, f = faces(b)[p.s], a = p.m * T; if (a < f.a0 + 10 || a > f.a1 - 10) continue; const sg = signGB(b.x + b.w / 2, b.y + b.h / 2); if (p.v < 8) fquad(sg, f, a, 13, p.y, p.y + 19, .9 + p.v * .01, pCell(p.v)); else fquad(sg, f, a, 30, p.y, p.y + 8, .9, sCell(8 + (p.v - 8))); }
    // gas stations: a canopy over the pumps, with its sign
    for (const p of city.props) if (p.k === 'pump' && !p.cano) { const sib = city.props.filter(q => q.k === 'pump' && Math.abs(q.y - p.y) < 2 && Math.abs(q.x - p.x) < 260); for (const q of sib) q.cano = true; const x0 = Math.min(...sib.map(q => q.x)) - 30, x1 = Math.max(...sib.map(q => q.x)) + 30, g = propGB(p.x, p.y); g.box(x0, 58, p.y - 30, x1, 64, p.y + 30, '#d8d4ca', { nobot: true, top: '#a8a49a' }); g.box(x0, 54, p.y - 31, x1, 58, p.y + 31, '#b8342e', { nobot: true }); for (const x of [x0 + 6, x1 - 12]) g.box(x, 0, p.y - 3, x + 6, 54, p.y + 3, '#9a9a98', { nobot: true }); fquad(signGB(p.x, p.y), faceAt(2, 0, p.y + 31.3), (x0 + x1) / 2, 40, 54.5, 63.5, 0, sCell(SIGNS.indexOf('GAS'))); }
    // flush: one prop mesh and one sign mesh per block
    const toBlk = (k, m) => { const [bx, by] = k.split(',').map(Number); addStatic3(m, bx, by); };
    for (const [k, g] of X._pg) if (g.p.length) { const m = new THREE.Mesh(g.build(), X.vtoon); m.userData.d3 = 'prop'; toBlk(k, m); }
    for (const [k, g] of X._sg) if (g.p.length) { const m = new THREE.Mesh(g.build(), X.signMat); m.userData.d3 = 'sign'; toBlk(k, m); }
    X._pg.clear(); X._sg.clear();
    // the lit windows, all in one instanced mesh (their colours change for the flicker and the night)
    const W = D.win; X.winM = null;
    if (W.length) {
      const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), W.length); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(W.length * 3), 3);
      // the windows are drawn from the copy of the map nearest the camera, like the blocks they are on
      const mm = new THREE.Matrix4(), sv = new THREE.Vector3(), by = new Map(), place = (i, ox, oy) => { const w = W[i]; mm.makeRotationY(w.ry); mm.scale(sv.set(w.w || 21, w.h || 21, 1)); mm.setPosition(w.x + ox, w.y, w.z + oy); m.setMatrixAt(i, mm); };
      W.forEach((w, i) => { place(i, 0, 0); m.setColorAt(i, col('#ffc870')); const g = blkG(w.x, w.z); if (!by.has(g)) by.set(g, []); by.get(g).push(i); });
      X.blkMoved = g => { const a = by.get(g); if (!a) return; for (const i of a) place(i, g.userData.ox, g.userData.oy); m.instanceMatrix.needsUpdate = true; };
      m.frustumCulled = false; sc.add(m); X.winM = m;
    }
  }
  function gb3tent(g, m) {   // an army tent: a long triangular roof on the ground
    g.geo(new THREE.CylinderGeometry(22, 22, 60, 3, 1), new THREE.Matrix4().multiplyMatrices(m, M4(0, 11, 0, 0, 0, Math.PI / 2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)), '#5a6a3a');
    lbox(g, m, 30.5, 10, 0, 1, 18, 14, '#2a2e22');
  }

  /* ---------- the moving and reacting things ---------- */
  const D3s = { emer: [], papers: [], birds: [], ch: [], flock: null, birdT: 12, lt: 0, ltT: 30, thunder: [], evT: 0, ev: null, px: 0, py: 0 };
  function initDecay3() {
    const sc = X.scene, mk = (geo, mat, max, order) => { const m = new THREE.InstancedMesh(geo, mat, max); m.count = 0; m.frustumCulled = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); if (order) m.renderOrder = order; m.userData.d3 = 'pool'; sc.add(m); return { m, n: 0, max, ol: null }; };
    D3 = {
      bx: mk(new THREE.BoxGeometry(1, 1, 1), toon(0xffffff), 1600), cy: mk(new THREE.CylinderGeometry(.5, .5, 1, 10), toon(0xffffff), 300), sp: mk(new THREE.SphereGeometry(.5, 8, 6), toon(0xffffff), 160),
      bulb: mk(new THREE.SphereGeometry(1, 8, 6), basic(0xffffff), 400), glow: mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 220, 3),
      paper: mk(new THREE.PlaneGeometry(1, 1), basic(0xffffff, { side: THREE.DoubleSide }), 40), dust: mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffffff, { transparent: true, opacity: .45, depthWrite: false }), 140, 6),
      chute: mk(new THREE.SphereGeometry(1, 10, 5, 0, TAU, 0, Math.PI / 2), toon(0xffffff, { side: THREE.DoubleSide }), 6),
    };
    // cloud shadows drifting over the streets
    const ct = canvasTex(256, 256, g => { g.clearRect(0, 0, 256, 256); for (let k = 0; k < 14; k++) { const x = th(k, 3) * 256, y = th(3, k) * 256, rad = 40 + th(k, k) * 60; for (const [dx, dy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } } }, true);
    ct.repeat.set(3, 3);
    X.cloud = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), basic(0x000000, { map: ct, transparent: true, opacity: .42, depthWrite: false }));
    X.cloud.renderOrder = 2; X.cloud.position.y = 1.4; sc.add(X.cloud);
    X.swU = X.swU || { value: 0 };
    gfxQuality(S && S.set ? S.set.quality : 'auto');
  }
  // swaying leaves: the tree tops lean with the wind (a few lines in the vertex shader)
  function sway(m) {
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    X.swU = X.swU || { value: 0 };
    m.onBeforeCompile = (sh, rr0) => { if (prev) prev.call(m, sh, rr0); sh.uniforms.uSw = X.swU; sh.vertexShader = 'uniform float uSw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  float swk = sin(uSw * 1.7 + instanceMatrix[3][0] * 0.013 + instanceMatrix[3][2] * 0.017) + 0.4 * sin(uSw * 3.1 + instanceMatrix[3][2] * 0.02);
  transformed.x += swk * 0.05 * (position.y + 1.0); transformed.z += swk * 0.035 * (position.y + 1.0);
#endif`); };
    m.customProgramCacheKey = () => 'sw' + pk; return m;
  }
  const reset3 = P => { P.n = 0; };
  const _q = { a: null, b: null, c: null, e: null, v: null, cc: null };
  function q3() { if (!_q.a) { _q.a = new THREE.Matrix4(); _q.b = new THREE.Matrix4(); _q.c = new THREE.Matrix4(); _q.e = new THREE.Euler(); _q.v = new THREE.Vector3(); _q.cc = new THREE.Color(); } return _q; }
  // the frame of a thing that can tip over: at (x, z, y), falling toward map angle fd by angle tilt, facing map angle a
  function base3(x, z, y, fd, tilt, a) { const Q = q3(); Q.a.makeRotationY(-fd); if (tilt) { Q.b.makeRotationZ(-tilt); Q.a.multiply(Q.b); } Q.b.makeRotationY(-(a - fd)); Q.a.multiply(Q.b); Q.a.setPosition(x, z, y); return Q.a; }
  function part3(P, base, lx, ly, lz, sx, sy, sz, hex, rx) { const Q = q3(); if (rx) Q.b.makeRotationX(rx); else Q.b.identity(); Q.b.scale(Q.v.set(sx, sy, sz)); Q.b.setPosition(lx, ly, lz); Q.c.multiplyMatrices(base, Q.b); put(P, Q.c, typeof hex === 'string' ? col(hex) : hex); }
  const lampOn = (l, t) => l.down ? 0 : l.st === 0 ? 1 : l.st === 2 ? 0 : (Math.sin(t * 13 + l.ph) > -.2 && Math.sin(t * 2.3 + l.ph * 3) > -.75 ? 1 : (Math.sin(t * 40) > 0 ? .25 : 0));
  const JT = {
    can: [['cy', 0, 8.5, 0, 13, 17, 13, '#68705f'], ['cy', 0, 17.4, 0, 14, 1.6, 14, '#4e554a'], ['bx', 0, 10, 6.4, 4, 4, .6, '#8a5a3a']],
    bag: [['sp', 0, 5, 0, 15, 10, 12, '#1d1f24'], ['sp', 1, 10, 0, 5, 4, 5, '#1d1f24']],
    brick: [['bx', 0, 1.6, 0, 7, 3.2, 3.6, '#8a4a38']],
    crate: [['bx', 0, 10, 0, 20, 20, 20, '#9a6a3a'], ['bx', 0, 4, 0, 20.6, 2.6, 20.6, '#6a4422'], ['bx', 0, 16, 0, 20.6, 2.6, 20.6, '#6a4422']],
    cache: [['bx', 0, 9, 0, 22, 18, 16, '#56603e'], ['bx', 0, 9, 0, 22.6, 3, 16.6, '#c8a43a'], ['bx', 0, 18.4, 0, 20, 1, 14, '#4a5236']],
    drop: [['bx', 0, 11, 0, 24, 22, 24, '#3d5a78'], ['bx', 0, 11, 0, 24.6, 4, 24.6, '#e08a2a'], ['bx', 0, 11, 0, 4, 22.6, 24.6, '#e08a2a']],
    barr: [['bx', 0, 22, 0, 4, 5, 34, '#e8e4da'], ['bx', 0, 22, -9, 4.4, 5.4, 6, '#e07a2a'], ['bx', 0, 22, 9, 4.4, 5.4, 6, '#e07a2a'], ['bx', 0, 11, -13, 9, 22, 3, '#4e4840'], ['bx', 0, 11, 13, 9, 22, 3, '#4e4840']],
  };
  const SIGNV = [[1.2, 13, 13, '#b8302a', Math.PI / 4], [1.2, 5.5, 24, '#2f6a44', 0], [1.2, 12, 12, '#d8a82a', Math.PI / 4], [1.2, 6, 20, '#e8e8e4', 0]];
  function drawDecay3(fx, fy, R2, dt) {
    const D = city.dec; if (!D || !D3) return; for (const k in D3) reset3(D3[k]);
    const t = K.t, night = X.night || 0, near = (x, y, m = 0) => Math.abs(x - fx) < R2 + m && Math.abs(y - fy) < R2 + m, q = X.q || QL.medium;
    const glowK = .35 + night * .65;
    // junk
    for (const j of D.junk) {
      if (j.dead || !near(j.x, j.y)) continue; const parts = JT[j.k];
      if (j.k === 'sign') {
        const tilt = Math.min(Math.PI / 2, (j.fallA || 0) + (j.tilt || 0) + (j.bend || 0) * .5), B = base3(j.x, 0, j.y, j.fd === undefined ? j.a + 1.2 : j.fd, tilt, j.a), v = SIGNV[j.v || 0];
        part3(D3.bx, B, 0, 23, 0, 2.4, 46, 2.4, '#8a9098'); part3(D3.bx, B, 1.6, 44, 0, v[0], v[1], v[2], v[3], v[4]);
        if (j.v === 1) part3(D3.bx, B, 1.6, 50, 0, v[0], 5, 20, '#2f6a44', 0);
        continue;
      }
      if (!parts) continue;
      const tip = j.k === 'barr' || j.k === 'can' ? (j.tipA || 0) : 0, lift = j.k === 'can' ? Math.sin(tip) * 7 : 0;
      const B = base3(j.x, (j.z || 0) + lift, j.y, j.fd || j.a, tip, j.a);
      for (const p of parts) part3(D3[p[0]], B, p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
      if (j.k === 'drop' && j.z > 2) { part3(D3.chute, B, 0, 70, 0, 40, 26, 40, '#e8e4da'); part3(D3.bx, B, 0, 44, 0, .6, 46, .6, '#d8d4c8'); }
      if ((j.k === 'drop' || j.k === 'cache') && j.tmp && !j.dead && j.z < 2) beam(j.x, j.y, j.k === 'drop' ? '#ff9a3a' : '#7ad957', 260, 18);
    }
    // streetlights and signals
    for (const l of D.lamps) {
      if (!near(l.x, l.y, 100)) continue; const fa = l.fallA || 0, B = base3(l.x, 0, l.y, l.fd === undefined ? l.a : l.fd, fa, l.a);
      if (l.k === 'lamp') {
        part3(D3.bx, B, 0, 29, 0, 3.2, 58, 3.2, '#4a5250'); part3(D3.bx, B, 10, 57, 0, 20, 2.4, 2.4, '#4a5250'); part3(D3.bx, B, 19, 55.5, 0, 10, 3.5, 6, '#33373a');
        const on = lampOn(l, t); part3(D3.bulb, B, 19, 53.4, 0, 3.4, 1.4, 2.6, on > .5 ? '#ffe0a0' : on > 0 ? '#a08a60' : '#4a4a46');
        if (on > 0 && !fa) { const gx = l.x + Math.cos(l.a) * 19, gy = l.y + Math.sin(l.a) * 19, k = on * glowK, s = 90 + night * 40; mA.makeScale(s, 1, s); mA.setPosition(gx, 1, gy); put(D3.glow, mA, q3().cc.setRGB(1 * k, .78 * k, .45 * k)); }
      } else {
        part3(D3.bx, B, 0, 25, 0, 3, 50, 3, '#4a5250'); part3(D3.bx, B, 13, 48, 0, 26, 2.4, 2.4, '#4a5250'); part3(D3.bx, B, 24, 42, 0, 5, 16, 5, '#24272b');
        const blink = l.st === 1 ? (Math.sin(t * 5 + l.ph) > 0 ? 1 : 0) : l.st === 3 ? (Math.sin(t * 9 + l.ph) > .3 && Math.sin(t * 2.1 + l.ph) > -.4 ? 1 : 0) : 0;
        for (const s of [-1, 1]) { part3(D3.bulb, B, 24, 47, s * 2.7, 1.6, 1.6, 1.2, l.st === 3 && blink && !fa ? '#ff3a2a' : '#3a1a18'); part3(D3.bulb, B, 24, 42, s * 2.7, 1.6, 1.6, 1.2, l.st === 1 && blink && !fa ? '#ffb020' : '#3a2a14'); part3(D3.bulb, B, 24, 37, s * 2.7, 1.6, 1.6, 1.2, '#14301c'); }
        if (blink && !fa) { mA.makeScale(46, 1, 46); mA.setPosition(l.x + Math.cos(l.a) * 24, 1, l.y + Math.sin(l.a) * 24); put(D3.glow, mA, l.st === 3 ? col('#5a1008') : col('#5a3a08')); }
      }
    }
    // emergency lights still flashing on abandoned police cars and ambulances
    for (const e of D3s.emer) {
      if (!e.on || !near(e.x, e.y)) continue; const ph = (t * 3 + e.ph) % 2, red = ph < 1, fx2 = Math.cos(e.a), fy2 = Math.sin(e.a), sx = -fy2 * 4, sy = fx2 * 4;
      for (const s of [-1, 1]) { const lit = (s < 0) === red; mA.makeScale(2.6, 2.2, 2.6); mA.setPosition(e.x - 3 * fx2 + s * sx, e.z, e.y - 3 * fy2 + s * sy); put(D3.bulb, mA, lit ? (s < 0 ? col('#ff2a2a') : col(e.cop ? '#2a6aff' : '#ff2a2a')) : col('#2a1a1a')); }
      const k = .5 + glowK * .5; mA.makeScale(120, 1, 120); mA.setPosition(e.x, 1.1, e.y); put(D3.glow, mA, red ? q3().cc.setRGB(.55 * k, .06 * k, .05 * k) : e.cop ? q3().cc.setRGB(.05 * k, .14 * k, .6 * k) : q3().cc.setRGB(.4 * k, .05 * k, .04 * k));
    }
    // window lights: brighter at night; the flickering ones stutter
    if (X.winM) { const W = D.win, c = q3().cc, base = .55 + night * .45; for (let i = 0; i < W.length; i++) { const w = W[i]; let k = base; if (w.fl) k *= Math.sin(t * 17 + w.ph) > -.3 && Math.sin(t * 1.3 + w.ph) > -.6 ? 1 : .15; if (w.warm) c.setRGB(1 * k, .78 * k, .42 * k); else c.setRGB(.78 * k, .9 * k, 1 * k); X.winM.setColorAt(i, c); } X.winM.instanceColor.needsUpdate = true; }
    // papers blowing down the street
    for (const p of D3s.papers) { mA.makeRotationFromEuler(eA.set(p.rx, p.a, p.rz)); mA.scale(vB.set(7, 9, 1)); mA.setPosition(p.x, p.z + .6, p.y); put(D3.paper, mA, col(p.c)); }
    // birds crossing high over the town
    const F = D3s.flock; if (F) for (const b of F.b) { const x = F.x + b.ox, y = F.y + b.oy, z = F.z + b.oz, fl = Math.sin(t * 13 + b.ph) * .7, Bm = base3(x, z, y, F.a, 0, F.a); part3(D3.bx, Bm, 0, 0, 0, 7, 2.2, 2.6, '#1c1d22'); for (const s of [-1, 1]) part3(D3.bx, Bm, 0, Math.sin(fl) * 3 * s * s, s * 5, 4, .5, 9, '#24252a', s * fl); }
    // dust in the air
    if (q.dust && !(X.lite >= 2)) { const C = X.cam, cx = C.x + Math.cos(C.yaw) * 200, cy = C.y + Math.sin(C.yaw) * 200; for (let i = 0; i < q.dust; i++) { const h1 = th(i, 41), h2 = th(i, 53), h3 = th(i, 67); let x = cx + (((h1 * 1000 + t * (14 + h3 * 10)) % 1000) - 500), z = cy + (((h2 * 1000 + t * 6) % 1000) - 500); mA.makeScale(1.3, 1.3, 1.3); mA.setPosition(x, 10 + h3 * 80 + Math.sin(t * .7 + i) * 6, z); put(D3.dust, mA, col('#e0d4b8')); } }
    // bits of a smashed crate
    for (const c of D3s.ch) { mA.makeRotationFromEuler(eA.set(c.a, c.a * .7, 0)); mA.scale(vB.set(c.s, c.s * .3, c.s * .5)); mA.setPosition(c.x, c.z, c.y); put(D3.bx, mA, col(c.c)); }
    for (const k in D3) flush(D3[k]);
  }

  /* ---------- the step: contacts, physics, papers, birds, lightning, events ---------- */
  function stepDecay3(dt) {
    const D = city.dec; if (!D || !GS || !X) return;
    X.swU.value += dt * (GS.wx === 'rain' || GS.wx === 'sand' ? 1.7 : 1);
    const pl = GS.pl, me = pl.car || pl, sdt = Math.max(dt, .001);
    const pvx = (pl.x - D3s.px) / sdt, pvy = (pl.y - D3s.py) / sdt; D3s.px = pl.x; D3s.py = pl.y;
    if (dt > 0) {
      // you on foot: crates are solid, light junk gets kicked along
      if (!pl.car && !pl.dead) junkNear(pl.x, pl.y, 80, j => touchJ(j, pl, 11, Math.abs(pvx) > 2000 ? 0 : pvx, Math.abs(pvy) > 2000 ? 0 : pvy, false));
      // cars: smash crates, knock over bins, signs and streetlights
      for (const c of GS.cars) {
        if (c.dead || Math.abs(c.x - me.x) > 1400 || Math.abs(c.y - me.y) > 1400) continue; const vx = Math.cos(c.a) * c.v, vy = Math.sin(c.a) * c.v;
        if (Math.abs(c.v) < 25) continue;
        const ccs = carCircles(c, CCA); TJ.vx = vx; TJ.vy = vy;   // (one shared callback and reused circles: no garbage per car per frame)
        for (const cc of ccs) { TJ.e.x = cc[0]; TJ.e.y = cc[1]; TJ.r = cc[2]; junkNear(cc[0], cc[1], 70, tjCar); }
        for (const l of D.lamps) if (!l.down && Math.abs(l.x - c.x) < 60 && Math.abs(l.y - c.y) < 60 && carCircles(c, CCA).some(cc => hyp(cc[0] - l.x, cc[1] - l.y) < cc[2] + 3) && Math.abs(c.v) > 70) { l.down = 1; l.fd = Math.atan2(vy, vx); if (c === pl.car) { SFX('sign', { x: l.x, y: l.y }); K.shake && K.shake(3); } }
      }
      // moving junk: slide, spin, bounce off walls, settle
      for (const j of D.junk) {
        if (j.fallT !== undefined && j.fallA < Math.PI / 2) j.fallA = Math.min(Math.PI / 2, j.fallA + dt * 4);
        if ((j.k === 'can' || j.k === 'barr') && j.tip && (j.tipA || 0) < Math.PI / 2) j.tipA = Math.min(Math.PI / 2, (j.tipA || 0) + dt * 7);
        if (j.k === 'drop' && j.z > 0) { j.z = Math.max(0, j.z - dt * 70); j.x += Math.sin(K.t * .8) * dt * 6; if (j.z === 0) { SFX('supply', { x: j.x, y: j.y }); K.shake && K.shake(2); } junkRebucket(j); continue; }
        if (!j.mv) continue;
        j.x += j.vx * dt; j.y += j.vy * dt; j.a += (j.va || 0) * dt;
        if (j.z > 0 || j.vz) { j.vz -= 900 * dt; j.z = (j.z || 0) + j.vz * dt; if (j.z <= 0) { j.z = 0; j.vz = Math.abs(j.vz) > 60 ? -j.vz * .3 : 0; } }
        const f = Math.exp(-dt * (j.k === 'brick' ? 5 : 3)); j.vx *= f; j.vy *= f; j.va = (j.va || 0) * f;
        if (collideCircle(j, j.r)) { j.vx *= -.4; j.vy *= -.4; }
        if (hyp(j.vx, j.vy) < 6 && !j.z && !j.vz) j.mv = false;
        junkRebucket(j);
      }
      for (const l of D.lamps) if (l.down && (l.fallA || 0) < Math.PI / 2) l.fallA = Math.min(Math.PI / 2, (l.fallA || 0) + dt * 3.2);
      for (let i = D3s.ch.length - 1; i >= 0; i--) { const c = D3s.ch[i]; c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vz -= 700 * dt; c.z += c.vz * dt; c.a += dt * 8; if (c.z < 1) { c.z = 1; c.vz = 0; c.vx *= .8; c.vy *= .8; } if (c.t > 4) D3s.ch.splice(i, 1); }
    }
    stepPapers(dt); stepBirds(dt); stepLightning(dt); if (dt > 0) stepEvents(dt);
  }
  const TJ = { e: { x: 0, y: 0 }, r: 0, vx: 0, vy: 0 }, tjCar = j => touchJ(j, TJ.e, TJ.r, TJ.vx, TJ.vy, true);
  function touchJ(j, e, r, vx, vy, isCar) {
    if (j.dead) return; const dx = j.x - e.x, dy = j.y - e.y, d = hyp(dx, dy), m = r + j.r; if (d >= m) return;
    const sp = hyp(vx, vy), nx = d > .01 ? dx / d : 1, ny = d > .01 ? dy / d : 0;
    if (j.k === 'crate' || j.k === 'cache' || j.k === 'drop') {
      if (j.k === 'drop' && j.z > 2) return;
      if (isCar && sp > 80) { breakJ(j, vx, vy); return; }
      if (!isCar) { e.x = j.x - nx * m; e.y = j.y - ny * m; }
      return;
    }
    if (j.k === 'sign') { if (isCar && sp > 70 && !j.fallT) { j.fallT = 0; j.fallA = 0; j.fd = Math.atan2(vy, vx); if (GS.pl.car && hyp(GS.pl.car.x - j.x, GS.pl.car.y - j.y) < 120) SFX('sign', { x: j.x, y: j.y }); } return; }
    const push = isCar ? Math.max(sp * 1.15, 180) : Math.max(70, sp * 1.3);
    j.x = e.x + nx * m; j.y = e.y + ny * m; j.vx = nx * push + vx * .35; j.vy = ny * push + vy * .35; j.va = (Math.random() - .5) * (isCar ? 14 : 6); j.mv = true;
    if (isCar) { j.vz = 120 + sp * .3; j.z = j.z || .1; }
    if ((isCar || sp > 140) && (j.k === 'can' || j.k === 'barr') && !j.tip) { j.tip = 1; j.fd = Math.atan2(j.vy, j.vx); }
    if (hyp(GS.pl.x - j.x, GS.pl.y - j.y) < 500 || (GS.pl.car && hyp(GS.pl.car.x - j.x, GS.pl.car.y - j.y) < 500)) SFX(j.k === 'brick' ? 'debris' : j.k === 'barr' ? 'crate' : 'can', { x: j.x, y: j.y, v: isCar ? 1 : .6 });
  }
  function breakJ(j, vx = 0, vy = 0) {
    if (j.dead) return; j.dead = true; SFX('crate', { x: j.x, y: j.y });
    const cols = JT[j.k].map(p => p[7]);
    for (let n = 0; n < 9 && D3s.ch.length < 90; n++) { const a = Math.random() * TAU, s = 40 + Math.random() * 140; D3s.ch.push({ x: j.x, y: j.y, z: 8 + Math.random() * 10, vx: Math.cos(a) * s + vx * .3, vy: Math.sin(a) * s + vy * .3, vz: 120 + Math.random() * 200, a: Math.random() * 6, s: 5 + Math.random() * 6, c: cols[n % cols.length], t: 0 }); }
    if (K.bot) return;
    if (j.k === 'drop') { for (let n = 0; n < 4; n++) dropCash(j.x, j.y, ri(70, 160)); GS.pickups.push({ k: 'health', x: j.x + 14, y: j.y + 8, v: 0, t: 0 }); toastMsg('Supply crate opened!'); }
    else if (j.k === 'cache') { for (let n = 0; n < 2; n++) dropCash(j.x, j.y, ri(40, 110)); if (Math.random() < .3) GS.pickups.push({ k: 'health', x: j.x + 10, y: j.y, v: 0, t: 0 }); }
    else if (Math.random() < .3) dropCash(j.x, j.y, ri(8, 30));
  }
  // your bullets nick the junk they pass: crates splinter, bins jump, signs bend
  function junkShot(x0, y0, x1, y1, dmg, a) {
    const D = city.dec; if (!D || !D.jg) return; const len = hyp(x1 - x0, y1 - y0); if (len < 1) return; const dx = (x1 - x0) / len, dy = (y1 - y0) / len, seen = new Set();
    for (let s = 0; s <= len; s += 56) junkNear(x0 + dx * s, y0 + dy * s, 40, j => {
      if (seen.has(j) || j.dead) return; seen.add(j); const t = (j.x - x0) * dx + (j.y - y0) * dy; if (t < 0 || t > len) return; if (Math.abs((j.y - y0) * dx - (j.x - x0) * dy) > j.r + 3) return;
      if (j.k === 'crate' || j.k === 'cache' || (j.k === 'drop' && !j.z)) { j.hp -= dmg; if (j.hp <= 0) breakJ(j, dx * 200, dy * 200); }
      else if (j.k === 'sign') { if (!j.fallT) { j.bend = Math.min(1.2, (j.bend || 0) + .3); j.fd = a; if (j.bend >= 1.2) { j.fallT = 0; j.fallA = 0; } SFX('sign', { x: j.x, y: j.y, v: .5 }); } }
      else if (j.k !== 'drop') { j.vx = dx * 240; j.vy = dy * 240; j.vz = 140; j.z = .1; j.va = 8; j.mv = true; if (j.k === 'can' && !j.tip) { j.tip = 1; j.fd = a; } SFX(j.k === 'brick' ? 'debris' : 'can', { x: j.x, y: j.y, v: .6 }); }
    });
  }
  function junkBlast(x, y, r) {
    const D = city.dec; if (!D || !D.jg) return;
    junkNear(x, y, r, j => { const d = hyp(j.x - x, j.y - y); if (d > r || j.dead) return; const k = 1 - d / r, a = Math.atan2(j.y - y, j.x - x);
      if (j.k === 'crate' || j.k === 'cache' || j.k === 'drop') { breakJ(j, Math.cos(a) * 300 * k, Math.sin(a) * 300 * k); return; }
      if (j.k === 'sign') { if (!j.fallT) { j.fallT = 0; j.fallA = 0; j.fd = a; } return; }
      j.vx = Math.cos(a) * 520 * k; j.vy = Math.sin(a) * 520 * k; j.vz = 260 * k + 60; j.z = .1; j.va = 12; j.mv = true; if (!j.tip && (j.k === 'can' || j.k === 'barr')) { j.tip = 1; j.fd = a; } });
    for (const l of D.lamps) if (!l.down && hyp(l.x - x, l.y - y) < r * .6) { l.down = 1; l.fd = Math.atan2(l.y - y, l.x - x); }
  }
  function stepPapers(dt) {
    const q = X.q || QL.medium, n = q.papers, P = D3s.papers, C = X.cam, cx = C.x + Math.cos(C.yaw) * 260, cy = C.y + Math.sin(C.yaw) * 260;
    const wa = 2.2 + Math.sin(K.t * .05) * .6, gust = .5 + .5 * Math.max(0, Math.sin(K.t * .7) + Math.sin(K.t * 1.9) * .5), ws = (30 + gust * 70) * (GS.wx === 'rain' ? .6 : 1);
    while (P.length < n) { const a = Math.random() * TAU, d = Math.random() * 700; P.push({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, z: 0, vz: 0, a: Math.random() * 6, rx: -Math.PI / 2, rz: 0, ph: Math.random() * 9, c: ['#e8e2d0', '#d8d0bc', '#f0ece2', '#c8c0aa'][P.length % 4] }); }
    if (P.length > n) P.length = n;
    for (const p of P) {
      const k = .6 + .4 * Math.sin(K.t * 1.3 + p.ph); p.x += Math.cos(wa) * ws * k * dt; p.y += Math.sin(wa) * ws * k * dt;
      if (gust > .8 && p.z === 0 && Math.random() < dt * 1.5) p.vz = 60 + Math.random() * 60;
      p.vz -= 120 * dt; p.z = Math.max(0, p.z + p.vz * dt); if (p.z === 0) p.vz = 0;
      p.a += dt * (p.z > 0 ? 3 : .6) * k; p.rx = -Math.PI / 2 + (p.z > 0 ? Math.sin(K.t * 6 + p.ph) * .9 : 0); p.rz = p.z > 0 ? Math.cos(K.t * 5 + p.ph) * .6 : 0;
      if (solidT(tileAt(p.x, p.y))) { p.x -= Math.cos(wa) * 40; p.y -= Math.sin(wa) * 40; }
      if (hyp(p.x - cx, p.y - cy) > 900) { const a = wa + Math.PI + (Math.random() - .5) * 1.6, d = 650 + Math.random() * 200; p.x = cx + Math.cos(a) * d; p.y = cy + Math.sin(a) * d; p.z = 0; }
    }
  }
  function stepBirds(dt) {
    const night = X.night || 0;
    if (!D3s.flock) { D3s.birdT -= dt; if (D3s.birdT <= 0 && night < .5 && GS.mode !== 'zombie') { D3s.birdT = 18 + Math.random() * 30; const C = X.cam, a = Math.random() * TAU, n = 4 + Math.floor(Math.random() * 5); D3s.flock = { x: C.x - Math.cos(a) * 1300, y: C.y - Math.sin(a) * 1300, z: 230 + Math.random() * 60, a, t: 0, b: Array.from({ length: n }, (_, i) => ({ ox: -i * 14 + Math.random() * 10, oy: (i % 2 ? 1 : -1) * i * 11, oz: Math.random() * 18, ph: Math.random() * 6 })) }; } return; }
    const F = D3s.flock; F.t += dt; F.x += Math.cos(F.a) * 170 * dt; F.y += Math.sin(F.a) * 170 * dt; F.a += Math.sin(F.t * .6) * .1 * dt; if (F.t > 18) D3s.flock = null;
  }
  // lightning far off: the sky and the streets flash, the thunder follows (closer = sooner and louder)
  function stepLightning(dt) {
    if (X.atmos !== X._ak) { X._ak = X.atmos; X._hb = X.hemi.intensity; X._fog = X.scene.fog.color.clone(); }
    const stormy = GS.wx === 'rain' || GS.wx === 'fog' || GS.mode === 'zombie';
    D3s.ltT -= dt; if (D3s.ltT <= 0 && !K.bot) { D3s.ltT = stormy ? 18 + Math.random() * 35 : 60 + Math.random() * 90; D3s.lt = 1; D3s.lt2 = .12 + Math.random() * .1; const k = Math.random(); D3s.thunder.push({ t: .4 + (1 - k) * 2.6, k }); }
    for (let i = D3s.thunder.length - 1; i >= 0; i--) if ((D3s.thunder[i].t -= dt) <= 0) { SFX('thunder', { k: D3s.thunder[i].k }); D3s.thunder.splice(i, 1); }
    if (D3s.lt2 > 0) { D3s.lt2 -= dt; if (D3s.lt2 <= 0) D3s.lt = Math.max(D3s.lt, .8); }
    const L = D3s.lt; if (L > 0 || X._lton) {
      D3s.lt = Math.max(0, L - dt * 3.2); const k = D3s.lt * D3s.lt;
      X.hemi.intensity = X._hb + k * .9; const c = q3().cc.copy(X._fog).lerp(col('#d8dcf0'), k * .55); X.scene.fog.color.copy(c); X.renderer.setClearColor(c);
      X._lton = D3s.lt > 0;
    }
  }
  // world events in free roam: a supply drop lands near you, or a flare marks a survivors' stash further off
  function stepEvents(dt) {
    if (K.bot || K.state !== 'play' || GS.mode !== 'city' || (GS.sub && GS.sub !== 'free') || GS.pl.dead) return;
    if (!GS.evT) GS.evT = 45 + Math.random() * 40;
    if ((GS.evT -= dt) > 0) return; GS.evT = 100 + Math.random() * 80;
    const me = GS.pl.car || GS.pl, drop = (GS.evN = (GS.evN || 0) + 1) % 2 === 1;
    for (let k = 0; k < 300; k++) {
      const a = Math.random() * TAU, d = drop ? 260 + Math.random() * 340 : 900 + Math.random() * 700, x = me.x + Math.cos(a) * d, y = me.y + Math.sin(a) * d, t = tileAt(x, y);
      if (!(t === GRASS || t === PLAZA || t === LOT || t === WALK) || solidT(tileAt(x + 30, y)) || solidT(tileAt(x - 30, y)) || solidT(tileAt(x, y + 30)) || solidT(tileAt(x, y - 30))) continue;
      const D = city.dec, add = (kk, xx, yy, o) => { const j = Object.assign({ k: kk, x: xx, y: yy, x0: xx, y0: yy, a: Math.random() * TAU, a0: 0, r: 12, hp: 20, tmp: true }, o); D.junk.push(j); j.bk = null; junkRebucket(j); };
      if (drop) { add('drop', x, y, { z: 420, hp: 18 }); toastMsg('Supply drop incoming! Smash the crate for cash and a medkit'); }
      else { for (let q = 0; q < 3; q++) add('cache', x + (q - 1) * 24, y + (q % 2) * 14, { hp: 30 }); toastMsg('A flare went up: a survivors\' stash. Follow the green light'); SFX('whoosh'); }
      return;
    }
  }
