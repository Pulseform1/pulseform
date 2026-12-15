
  /* ================= SANDBOX HEADQUARTERS: buildings, protection and luxury models (MODELS-B) =================
     hqBuildingModel(id, lod = 0, c = 0) builds every HQ_ITEMS_NEW id of the categories 'buildings', 'protection' and
     'luxury' (with the k_* rank rewards) and returns null for any other id (hqModel in 93 then tries the next builder).
       Origin: the centre of the footprint at its base. Front (and the entrance) = +Z. Size w*HQ_CELL x d*HQ_CELL units,
       buildings st * HQ_STORY * HQ_CELL tall (open-air ones are flat with low details).
       Cached per id + lod + colour: every call returns a NEW Group whose child Meshes share the cached geometry and
       materials (one merged geometry per material and role). c tints the main colour from item.cols[c].
     userData: { id, glow, snow, leaf, water, anim(t, o), light: { y, col, r }, carSlots: [{ x, z, a, y }], head, muzzle,
       door, open, tris, calls }.
       carSlots: local units; a = rotation.y of the car (0 = the car's nose to +Z); y = deck height (0 on the ground).
       head: the child Group that turns about Y to aim; muzzle: a Vector3 local to head where cartoon shots start.
       door (gates): a child named 'door'; set userData.open = 1 (open) / 0 (closed) and anim eases it.
     Materials: one shared vertex-coloured toon material for solids (roofs, foliage and bodies are separate meshes of it),
     a second toon material for the parts that glow at night (lit windows, lamps, neon, lenses: userData.glow, which
     WORLD makes emissive at night), glass, water, an additive energy material, one canvas sign atlas for every
     lettered sign, a looping movie strip and a clock face. */
  const HQB = (() => {
    const C = HQ_CELL, PI = Math.PI, P2 = PI / 2, T2 = PI * 2, SHD = new Map();
    const sh = (hex, k) => { const key = hex + k; let v = SHD.get(key); if (!v) { const c = new THREE.Color(hex); c.lerp(new THREE.Color(k > 0 ? 0xffffff : 0x000000), Math.abs(k)); SHD.set(key, v = '#' + c.getHexString()); } return v; };
    const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
    const seed = s => { let a = 7; for (const ch of String(s)) a = (a * 31 + ch.charCodeAt(0)) | 0; return mulberry(a); };
    const K = { wood: '#8a5a33', woodL: '#b5824f', woodD: '#5b3a22', plank: '#9a7448', metal: '#8f98a6', metalD: '#4a4f59', steel: '#b9c1cb', chrome: '#dfe6ee',
      rust: '#8b4a2b', rustL: '#b0653a', black: '#25272d', ink: '#1c1e24', white: '#eeeae2', cream: '#e8dcc0', gold: '#f2b632', goldD: '#c88f22', red: '#d8402e',
      blue: '#3d7fd6', green: '#4a9a4a', leaf: '#4f9a3c', leafD: '#336f2a', soil: '#4a3424', stone: '#a7a29a', stoneD: '#7f7a72', conc: '#9d9890', concD: '#77736c',
      asph: '#3b3d42', grass: '#5d9a45', dirt: '#6b5a44', marble: '#efece6', navy: '#2b3a55', yellow: '#ffd23f', orange: '#ff8a3d', pink: '#ff6fa8', purple: '#8a5cd1', teal: '#2fb3a5',
      WL: '#ffe2a6', WC: '#a9cde6', WD: '#b08a52', lamp: '#fff1c4', brick: '#9a5a44' };

    /* ---------- materials ---------- */
    let MT = null;
    function mats() {
      if (MT) return MT;
      // glow parts are drawn lit like everything else (their true colour by day); WORLD lights the userData.glow meshes at night
      MT = { b: toon(0xffffff, { vertexColors: true }), g: toon(0xffffff, { vertexColors: true }),
        w: lam(0xffffff, { vertexColors: true, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide }),
        q: lam(0xffffff, { vertexColors: true, transparent: true, opacity: .8, depthWrite: false }),
        a: basic(0xffffff, { vertexColors: true, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }),
        s: basic(0xffffff, { map: atlas() }), m: basic(0xffffff, { map: movie() }), k: toon(0xffffff, { map: clockTex() }) };
      return MT;
    }
    // a canvas texture (like canvasTex in 75-gfx.js, but safe before the renderer exists)
    function ctex(w, h, f, rep) {
      const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      try { if (typeof X !== 'undefined' && X && X.renderer) t.anisotropy = Math.min(4, X.renderer.capabilities.getMaxAnisotropy()); } catch (e) {}
      return t;
    }
    const ROLE = { b: 'b', r: 'b', f: 'b', g: 'g', w: 'w', wr: 'w', q: 'q', a: 'a', s: 's', m: 'm', k: 'k' };
    const GLOWK = { g: 1, s: 1, m: 1, a: 1 };

    /* ---------- the sign atlas: every lettered sign in one 1024 px canvas texture ---------- */
    // [word, background, letters, worn]; horizontal slots 256x64 (4 x 12), vertical slots 64x256 (16) at the bottom
    const SIGNS = [['DINER', '#c0262d', '#fff4c0'], ['GROCERY', '#2f7d3a', '#ffffff'], ['GAS', '#d8302a', '#ffffff', 1], ['HOSPITAL', '#ffffff', '#d8302a'],
      ['HOTEL', '#1f2a4a', '#ffd25a'], ['MALL', '#1d8c8c', '#ffffff'], ['ARCADE', '#16101f', '#ff4fd8'], ['GYM', '#16171b', '#ffd23f'],
      ['THEATER', '#5a1018', '#ffd25a'], ['MUSEUM', '#e8e2d6', '#3a3328'], ['TOWN HALL', '#e8e2d6', '#1f2a4a'], ['MOTORS', '#1f5fb8', '#ffffff'],
      ['GARAGE', '#c89a2c', '#2a2218', 1], ['WORKSHOP', '#7a6a50', '#f2e6c8', 1], ['PARKING', '#1f5fb8', '#ffffff'], ['APTS', '#24473a', '#f4ecd0'],
      ['OPEN', '#16101f', '#ff4a4a'], ['24/7', '#ffffff', '#d8302a'], ['FRESH', '#ffd23f', '#2f7d3a'], ['EAT', '#c0262d', '#ffe27a'],
      ['NOW SHOWING', '#111111', '#ffffff'], ['BAR', '#1a1410', '#ffc531'], ['SNACKS', '#2a62c9', '#ffffff', 1], ['FITNESS', '#d8402e', '#ffffff'],
      ['P', '#1f5fb8', '#ffffff'], ['GREENHOUSE', '#2f7d3a', '#eaffd8'], ['WELCOME', '#8e2f2a', '#ffd25a'], ['SURVIVORS', '#1f2a4a', '#ffd25a'],
      ['EMERGENCY', '#d8302a', '#ffffff'], ['SALE', '#ffd23f', '#c0262d'], ['TICKETS', '#5a1018', '#ffd25a'], ['SPA', '#1d8c8c', '#ffffff'],
      ['OFFICES', '#20262e', '#cfe9ff'], ['H2O', '#7a8a96', '#ffffff', 1], ['SERVICE', '#33363d', '#ffffff'], ['CAFE', '#6e4a2c', '#ffe9c0'],
      ['POOL', '#1f8fd8', '#ffffff'], ['BOOKS', '#3a5a2a', '#ffffff'], ['NEW!', '#ff4fd8', '#ffffff'], ['HELI', '#16171b', '#ffd23f']];
    const VSIGNS = [['HOTEL', '#1f2a4a', '#ffd25a'], ['CINEMA', '#5a1018', '#ffe27a'], ['MALL', '#1d8c8c', '#ffffff'], ['APTS', '#24473a', '#f4ecd0'], ['MOTORS', '#1f5fb8', '#ffffff'], ['ARCADE', '#16101f', '#3dd9ff']];
    const SLOT = {}, VSLOT = {};
    let ATL = null;
    function atlas() {
      if (ATL) return ATL;
      ATL = ctex(1024, 1024, (g, W, H) => {
        g.fillStyle = '#222'; g.fillRect(0, 0, W, H);
        const font = s => 'bold ' + s + 'px "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
        const panel = (x, y, w, h, bg, fg, worn, r) => {
          g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 4; g.globalAlpha = .7; g.strokeRect(x + 6, y + 6, w - 12, h - 12); g.globalAlpha = 1;
          if (worn) { for (let k = 0; k < 9; k++) { g.fillStyle = k % 3 ? 'rgba(60,40,20,.22)' : 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(x + r() * w, y + r() * h, 6 + r() * 18, 4 + r() * 10, r() * 3, 0, T2); g.fill(); } }
        };
        const r = mulberry(99);
        SIGNS.forEach(([t, bg, fg, worn], i) => {
          const x = (i % 4) * 256, y = Math.floor(i / 4) * 64; panel(x, y, 256, 64, bg, fg, worn, r);
          g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 40; g.font = font(s); const mw = g.measureText(t).width; if (mw > 220) { s = Math.floor(s * 220 / mw); g.font = font(s); }
          g.fillText(t, x + 128, y + 34);
          SLOT[t] = [x / W, 1 - (y + 64) / H, (x + 256) / W, 1 - y / H];
        });
        VSIGNS.forEach(([t, bg, fg], i) => {
          const x = i * 64, y = 768; panel(x, y, 64, 256, bg, fg, 0, r); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          const n = t.length, cs = Math.min(44, 236 / n); g.font = font(Math.floor(cs * .92));
          for (let k = 0; k < n; k++) g.fillText(t[k], x + 32, y + 10 + cs * (k + .55));
          VSLOT[t] = [x / W, 1 - (y + 256) / H, (x + 64) / W, 1 - y / H];
        });
      });
      return ATL;
    }
    let MOV = null;
    function movie() {   // a looping cartoon road movie for the cinema screens (anim scrolls it)
      if (MOV) return MOV;
      MOV = ctex(256, 128, (g, w, h) => {
        const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2b1a5a'); sky.addColorStop(.55, '#ff6f8a'); sky.addColorStop(.75, '#ffc46b'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
        g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(150, 80, 26, 0, T2); g.fill();
        g.fillStyle = '#5a2a6a'; g.beginPath(); g.moveTo(0, 96); for (let x = 0; x <= w; x += 32) g.lineTo(x, 70 + ((x / 32) % 2 ? 0 : 18)); g.lineTo(w, 96); g.fill();
        g.fillStyle = '#2a1a3a'; g.fillRect(0, 96, w, 32); g.fillStyle = '#ffd23f'; for (let x = 4; x < w; x += 32) g.fillRect(x, 110, 16, 3);
        g.fillStyle = '#16101f'; g.fillRect(40, 86, 50, 12); g.fillRect(52, 78, 26, 10); g.beginPath(); g.arc(52, 99, 5, 0, T2); g.arc(80, 99, 5, 0, T2); g.fill();
        g.fillStyle = '#fff'; for (let k = 0; k < 14; k++) g.fillRect((k * 53) % w, (k * 17) % 40, 2, 2);
      }, true);
      return MOV;
    }
    let CLK = null;
    function clockTex() {
      if (CLK) return CLK;
      CLK = ctex(128, 128, (g, w) => {
        g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, w, w); g.strokeStyle = '#3a3328'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 58, 0, T2); g.stroke();
        g.fillStyle = '#3a3328'; for (let k = 0; k < 12; k++) { const a = k / 12 * T2; g.save(); g.translate(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48); g.rotate(a); g.fillRect(-2, -6, 4, k % 3 ? 8 : 14); g.restore(); }
        g.font = 'bold 18px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [['XII', 0], ['III', 3], ['VI', 6], ['IX', 9]].forEach(([s, k]) => { const a = k / 12 * T2; g.fillText(s, 64 + Math.sin(a) * 32, 64 - Math.cos(a) * 32); });
      });
      return CLK;
    }

    /* ---------- cached unit shapes ---------- */
    const GEO = new Map();
    const cg = (k, f) => { let g = GEO.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); GEO.set(k, g); } return g; };
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const gBox = () => cg('box', () => new THREE.BoxGeometry(1, 1, 1));
    function put(gb, g, m, c) {
      const P = g.attributes.position, N = g.attributes.normal, cl = col(c), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m); gb.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); gb.n.push(v.x, v.y, v.z); gb.c.push(cl.r, cl.g, cl.b); gb.u.push(.01, .01);
      }
    }
    const mx = (x, y, z, rx, ry, rz, sx, sy, sz) => M4(x, y, z, rx || 0, ry || 0, rz || 0, sx, sy, sz);

    /* ---------- the model builder: geometry is merged per part and per role (material) ---------- */
    class BB {
      constructor(L, W, D) { this.L = L; this.W = W; this.D = D; this.th = L ? Math.max(W, D) * (Math.max(W, D) <= 80 ? .2 : .12) : 0; this.P = { '': { pv: [0, 0, 0], up: null, g: {} } }; this.cur = this.P['']; this.ud = {}; this.anim = null; }
      part(n, pv, up) { if (!n) { this.cur = this.P['']; return this; } if (!this.P[n]) this.P[n] = { pv: pv || [0, 0, 0], up: up || null, g: {} }; this.cur = this.P[n]; return this; }
      G(k) { return this.cur.g[k] || (this.cur.g[k] = new GB()); }
      no(o, sz) { return !!(this.L && (o && o.d || (sz !== undefined && sz < this.th && !(o && o.keep)))); }   // lod 1 drops details and pieces smaller than 12% (small items 20%) of the footprint
      // run fn with every new vertex moved by the matrix m (local placement of a compound piece)
      at(x, y, z, ry, fn, rx, rz) {
        const m = mx(x, y, z, rx, ry, rz, 1, 1, 1), nm = new THREE.Matrix3().getNormalMatrix(m), pre = {}, gs = this.cur.g;
        for (const k in gs) pre[k] = gs[k].p.length;
        fn();
        const v = new THREE.Vector3();
        for (const k in gs) { const g = gs[k]; for (let i = pre[k] || 0; i < g.p.length; i += 3) { v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m); g.p[i] = v.x; g.p[i + 1] = v.y; g.p[i + 2] = v.z; v.set(g.n[i], g.n[i + 1], g.n[i + 2]).applyMatrix3(nm).normalize(); g.n[i] = v.x; g.n[i + 1] = v.y; g.n[i + 2] = v.z; } }
        return this;
      }
      tri(a, b, c, cl, o) { if (this.no(o)) return this; const U = (o && o.uv) || [[.01, .01], [.01, .01], [.01, .01]]; this.G((o && o.k) || 'b').tri(a, b, c, col(cl), U[0], U[1], U[2]); return this; }
      q(a, b, c, d, cl, o) { if (this.no(o)) return this; this.G((o && o.k) || 'b').quad(a, b, c, d, col(cl), o && o.uv); return this; }
      // a face whose winding is fixed so it looks away from the point ref
      oq(pts, cl, ref, o) {
        if (this.no(o)) return this; const [a, b, c] = pts, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; let mx0 = 0, my = 0, mz = 0; for (const p of pts) { mx0 += p[0]; my += p[1]; mz += p[2]; }
        const n = pts.length; if (nx * (mx0 / n - ref[0]) + ny * (my / n - ref[1]) + nz * (mz / n - ref[2]) < 0) pts = pts.slice().reverse();
        for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], cl, o);
        return this;
      }
      poly(fs, cl, o) { const all = [].concat(...fs), r = [0, 0, 0]; for (const p of all) { r[0] += p[0] / all.length; r[1] += p[1] / all.length; r[2] += p[2] / all.length; } for (const f of fs) this.oq(f, f.c || cl, r, o); return this; }
      bx(x0, y0, z0, x1, y1, z1, c, o) { if (this.no(o, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)))) return this; o = o || {}; this.G(o.k || 'b').box(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), c, { top: o.top, nobot: !o.bot }); return this; }
      b(x, y, z, w, h, d, c, o) { return this.bx(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c, o); }
      // a box centred at x,y,z turned by o.rx / o.ry / o.rz
      rb(x, y, z, w, h, d, c, o) { if (this.no(o, Math.max(w, h, d))) return this; o = o || {}; put(this.G(o.k || 'b'), gBox(), mx(x, y, z, o.rx, o.ry, o.rz, w, h, d), c); return this; }
      // a cylinder standing on y (o.r2 top radius, o.n sides, o.open no caps) or lying centred along o.ax 'x' | 'z'
      cy(x, y, z, r, h, c, o) {
        if (this.no(o, Math.max(2 * r, 2 * (o && o.r2 || 0), h))) return this; o = o || {}; let n = o.n || 8; if (this.L) n = Math.min(n, 5);
        const r2 = o.r2 === undefined ? r : o.r2, M = Math.max(r, r2) || 1, op = !!o.open, tl = o.tl || T2, g = cg('c' + (r2 / M).toFixed(3) + ',' + (r / M).toFixed(3) + ',' + n + op + tl.toFixed(3), () => new THREE.CylinderGeometry(r2 / M, r / M, 1, n, 1, op, 0, tl));
        const m = o.ax ? mx(x, y, z, o.ax === 'z' ? P2 : 0, o.ry || 0, o.ax === 'x' ? P2 : 0, M * (o.e || 1), h, M) : mx(x, y + h / 2, z, o.rx, o.ry, o.rz, M, h, M);
        put(this.G(o.k || 'b'), g, m, c); return this;
      }
      // a ball: o.sx/sy/sz stretch, o.q smooth, o.oct a cut gem, o.hemi the top half
      sp(x, y, z, r, c, o) {
        if (this.no(o, 2 * r * Math.max(o && o.sx || 1, o && o.sy || 1, o && o.sz || 1))) return this; o = o || {};
        const g = o.oct ? cg('oct', () => new THREE.OctahedronGeometry(1, 0)) : o.hemi ? cg('hemi' + (this.L ? 1 : 0), () => new THREE.SphereGeometry(1, this.L ? 6 : 10, this.L ? 2 : 4, 0, T2, 0, P2)) : o.q && !this.L ? cg('sph', () => new THREE.SphereGeometry(1, 8, 6)) : cg('ico', () => new THREE.IcosahedronGeometry(1, 0));
        put(this.G(o.k || 'b'), g, mx(x, y, z, o.rx, o.ry, o.rz, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1)), c); return this;
      }
      // a ring lying flat (o.up: standing, facing +Z), R radius, r tube, o.arc part of it
      to(x, y, z, R, r, c, o) {
        if (this.no(o, 2 * R)) return this; o = o || {}; let rs = o.rs || 4, ts = o.ts || 12; if (this.L) { rs = 3; ts = Math.min(ts, 6); }
        const arc = o.arc || T2, g = cg('t' + rs + ',' + ts + ',' + arc.toFixed(3) + ',' + (r / R).toFixed(3), () => new THREE.TorusGeometry(1, r / R, rs, ts, arc));
        const m = o.up ? mx(x, y, z, o.rx, o.ry, o.rz, R, R, R) : mx(x, y, z, 0, o.ry || 0, 0, 1, o.fy || 1, 1).multiply(new THREE.Matrix4().makeRotationX(P2)).multiply(new THREE.Matrix4().makeScale(R, R, R));
        put(this.G(o.k || 'b'), g, m, c); return this;
      }
      // a stick from a to b (square section of half width r, or o.n sides)
      ln(a, b, r, c, o) {
        const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length() || .01; if (this.no(o, L)) return this; o = o || {}; const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize());
        const n = o.n ? (this.L ? Math.min(o.n, 5) : o.n) : 0, g = n ? cg('c1,1,' + n + 'true0', () => new THREE.CylinderGeometry(1, 1, 1, n, 1, true)) : gBox();
        put(this.G(o.k || 'b'), g, new THREE.Matrix4().compose(V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V3(n ? r : r * 2, L, n ? r : r * 2)), c); return this;
      }
      la(x, y, z, pts, n, c, o) {   // a lathe, pts [[r, y]..] bottom to top
        if (this.no(o)) return this; o = o || {}; n = this.L ? Math.min(n || 8, 6) : n || 8;
        const g = cg('la' + JSON.stringify(pts) + n, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n));
        put(this.G(o.k || 'b'), g, mx(x, y, z, 0, o.ry || 0, 0, o.s || 1, o.s || 1, o.s || 1), c); return this;
      }
      build() {
        const parts = []; let tris = 0, calls = 0; const M = mats();
        for (const n in this.P) {
          const pt = this.P[n], meshes = [];
          for (const k in pt.g) { const gb = pt.g[k]; if (!gb.p.length) continue; const geo = gb.build(); geo.computeBoundingBox(); tris += gb.p.length / 9; calls++; meshes.push({ geo, mat: M[ROLE[k]], k }); }
          parts.push({ name: n, pv: pt.pv, up: pt.up, meshes });
        }
        return { parts, tris: Math.round(tris), calls, ud: this.ud, anim: this.anim };
      }
    }

    /* ---------- shared sub-builders ---------- */
    function face(h, s, x0, z0, x1, z1) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const p = s === 'f' ? (u, v, o) => [cx + u, v, z1 + o] : s === 'b' ? (u, v, o) => [cx - u, v, z0 - o] : s === 'r' ? (u, v, o) => [x1 + o, v, cz - u] : (u, v, o) => [x0 - o, v, cz + u];
      return { s, hw: s === 'f' || s === 'b' ? (x1 - x0) / 2 : (z1 - z0) / 2, p,
        q(u0, v0, u1, v1, o, c, opt) { h.q(p(u0, v0, o), p(u1, v0, o), p(u1, v1, o), p(u0, v1, o), c, opt); },
        b(u0, v0, u1, v1, o0, o1, c, opt) { const a = p(u0, v0, o0), b = p(u1, v1, o1); h.bx(a[0], a[1], a[2], b[0], b[1], b[2], c, opt); } };
    }
    const faces = (h, x0, z0, x1, z1) => ({ f: face(h, 'f', x0, z0, x1, z1), b: face(h, 'b', x0, z0, x1, z1), l: face(h, 'l', x0, z0, x1, z1), r: face(h, 'r', x0, z0, x1, z1) });
    // a solid block; returns its 4 faces for windows, doors and signs
    function blk(h, x0, y0, z0, x1, y1, z1, c, o) { h.bx(x0, y0, z0, x1, y1, z1, c, o); return faces(h, x0, z0, x1, z1); }
    // n windows evenly across u0..u1 of a face, sill at y: st 'lit' (warm, some cool), 'cool' (glass), 'board' (boarded up), 'dark'
    function wins(h, F, u0, u1, n, y, ww, wh, st, fr, R) {
      const step = (u1 - u0) / n;
      if (h.L) { const a = u0 + step / 2 - ww / 2, b = u1 - step / 2 + ww / 2; if (st === 'board') F.q(a, y, b, y + wh, .5, '#4a3a2a'); else F.q(a, y, b, y + wh, .5, st === 'cool' ? K.WC : K.WL, { k: 'g' }); return; }
      for (let i = 0; i < n; i++) {
        const u = u0 + step * (i + .5), a = u - ww / 2, b = u + ww / 2;
        F.q(a - 2, y - 2, b + 2, y + wh + 2, .3, fr);
        if (st === 'board') {
          F.q(a, y, b, y + wh, .6, K.WD, { k: 'g' });
          F.b(a - 3, y + wh * .12, b + 3, y + wh * .36, .6, 2.2, i % 2 ? K.plank : K.woodL); F.b(a - 2, y + wh * .52, b + 3, y + wh * .76, .6, 2.2, i % 2 ? K.woodL : '#7d5a38');
        } else {
          const cool = st === 'cool' || (st === 'lit' && R && R() < .35);
          F.q(a, y, b, y + wh, .6, st === 'dark' ? '#3a4048' : cool ? K.WC : K.WL, { k: st === 'dark' ? 'b' : 'g' });
          F.q(u - .7, y, u + .7, y + wh, .9, fr, { d: 1 }); F.q(a, y + wh * .55 - .7, b, y + wh * .55 + .7, .95, fr, { d: 1 });
        }
        F.b(a - 3, y - 3, b + 3, y - 1, 0, 2.6, fr, { d: 1, keep: 1 });
      }
    }
    // a door centred at u: st 'plank' | 'panel' | 'glass' | 'double'
    function door(h, F, u, w, ht, c, st, fr) {
      const a = u - w / 2, b = u + w / 2; fr = fr || sh(c, -.35);
      F.q(a - 2.5, 1, b + 2.5, ht + 2.5, .3, fr);
      if (st === 'glass' || st === 'double') {
        F.q(a, 1, b, ht, .6, K.WC, { k: 'g' }); F.b(u - .8, 1, u + .8, ht, .6, 1.6, c); F.b(a, ht * .45, b, ht * .45 + 1.4, .6, 1.8, c, { d: 1 });
      } else {
        F.b(a, 1, b, ht, .3, 1.4, c);
        if (st === 'plank') { F.b(a - 1, ht * .3, b + 1, ht * .3 + 3, 1.4, 2.4, sh(c, -.2), { d: 1 }); F.b(a - 1, ht * .7, b + 1, ht * .7 + 3, 1.4, 2.4, sh(c, -.2), { d: 1 }); }
        else { F.b(a + 3, ht * .55, b - 3, ht - 4, 1.4, 1.9, sh(c, .12), { d: 1 }); F.b(a + 3, 5, b - 3, ht * .45, 1.4, 1.9, sh(c, .12), { d: 1 }); }
        F.b(b - 5, ht * .48, b - 3, ht * .48 + 2, 1.4, 2.8, K.gold, { d: 1 });
      }
    }
    // a lettered sign from the atlas on a face: centre u, bottom v, w x ht units, o0 its distance out of the wall
    function sign(h, F, u, v, w, ht, word, o) {
      o = o || {}; const o0 = o.o || 0, vt = !!o.v, S = (vt ? VSLOT : SLOT)[word]; if (!S) return;
      if (!o.nb) F.b(u - w / 2 - 1.5, v - 1.5, u + w / 2 + 1.5, v + ht + 1.5, o0, o0 + 1.6, o.fr || K.ink);
      F.q(u - w / 2, v, u + w / 2, v + ht, o0 + 1.7, '#ffffff', { k: 's', uv: [[S[0], S[1]], [S[2], S[1]], [S[2], S[3]], [S[0], S[3]]] });
    }
    // a two-sided sign board standing free (centre x,z, facing +Z and -Z when ry = 0)
    function board(h, x, y, z, w, ht, word, ry, o) {
      h.at(x, 0, z, ry || 0, () => { const F = faces(h, -w / 2, -1, w / 2, 1); h.bx(-w / 2 - 2, y - 2, -1, w / 2 + 2, y + ht + 2, 1, (o && o.fr) || K.ink); sign(h, F.f, 0, y, w, ht, word, { nb: 1 }); sign(h, F.b, 0, y, w, ht, word, { nb: 1 }); });
    }
    // roofs (role 'r': they get the snow cap)
    function gable(h, x0, z0, x1, z1, y0, ht, rc, ec, ax, gl) {
      ax = ax || (x1 - x0 >= z1 - z0 ? 'x' : 'z'); const yt = y0 + ht, ref = [(x0 + x1) / 2, y0 + ht * .3, (z0 + z1) / 2], RK = { k: gl ? 'wr' : 'r' }, EK = gl ? { k: 'w' } : undefined;
      if (ax === 'x') { const zm = (z0 + z1) / 2; h.oq([[x0, y0, z1], [x1, y0, z1], [x1, yt, zm], [x0, yt, zm]], rc, ref, RK); h.oq([[x0, y0, z0], [x1, y0, z0], [x1, yt, zm], [x0, yt, zm]], rc, ref, RK);
        h.oq([[x0, y0, z0], [x0, y0, z1], [x0, yt, zm]], ec, ref, EK); h.oq([[x1, y0, z0], [x1, y0, z1], [x1, yt, zm]], ec, ref, EK); }
      else { const xm = (x0 + x1) / 2; h.oq([[x1, y0, z0], [x1, y0, z1], [xm, yt, z1], [xm, yt, z0]], rc, ref, RK); h.oq([[x0, y0, z0], [x0, y0, z1], [xm, yt, z1], [xm, yt, z0]], rc, ref, RK);
        h.oq([[x0, y0, z1], [x1, y0, z1], [xm, yt, z1]], ec, ref, EK); h.oq([[x0, y0, z0], [x1, y0, z0], [xm, yt, z0]], ec, ref, EK); }
      if (!gl) h.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], sh(rc, -.4));
    }
    function hip(h, x0, z0, x1, z1, y0, ht, rc) {
      const yt = y0 + ht, ref = [(x0 + x1) / 2, y0 + ht * .2, (z0 + z1) / 2], lx = x1 - x0, lz = z1 - z0;
      if (lx >= lz) { const i = Math.min(lz / 2, lx / 2), zm = (z0 + z1) / 2, a = [x0 + i, yt, zm], b = [x1 - i, yt, zm];
        h.oq([[x0, y0, z1], [x1, y0, z1], b, a], rc, ref, { k: 'r' }); h.oq([[x0, y0, z0], [x1, y0, z0], b, a], rc, ref, { k: 'r' });
        h.oq([[x0, y0, z0], [x0, y0, z1], a], rc, ref, { k: 'r' }); h.oq([[x1, y0, z0], [x1, y0, z1], b], rc, ref, { k: 'r' }); }
      else { const i = lx / 2, xm = (x0 + x1) / 2, a = [xm, yt, z0 + i], b = [xm, yt, z1 - i];
        h.oq([[x1, y0, z0], [x1, y0, z1], b, a], rc, ref, { k: 'r' }); h.oq([[x0, y0, z0], [x0, y0, z1], b, a], rc, ref, { k: 'r' });
        h.oq([[x0, y0, z0], [x1, y0, z0], a], rc, ref, { k: 'r' }); h.oq([[x0, y0, z1], [x1, y0, z1], b], rc, ref, { k: 'r' }); }
      h.q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], sh(rc, -.4));
    }
    // a sloped slab: yb at the back (z0), yf at the front (z1), th thick
    function shed(h, x0, z0, x1, z1, yb, yf, th, c, o) {
      const P = [[x0, yb, z0], [x1, yb, z0], [x1, yf, z1], [x0, yf, z1]], Q = P.map(p => [p[0], p[1] + th, p[2]]), ref = [(x0 + x1) / 2, (yb + yf) / 2 + th / 2, (z0 + z1) / 2], d = sh(c, -.2);
      h.oq(Q, c, ref, Object.assign({ k: 'r' }, o)); h.oq(P, d, ref, o); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; h.oq([P[i], P[j], Q[j], Q[i]], d, ref, o); }
    }
    function flat(h, x0, z0, x1, z1, y, c, par, pc) {
      h.bx(x0, y, z0, x1, y + 2, z1, c, { k: 'r' });
      if (par) { pc = pc || sh(c, -.1); h.bx(x0, y, z0, x1, y + par, z0 + 2, pc); h.bx(x0, y, z1 - 2, x1, y + par, z1, pc); h.bx(x0, y, z0 + 2, x0 + 2, y + par, z1 - 2, pc); h.bx(x1 - 2, y, z0 + 2, x1, y + par, z1 - 2, pc); }
    }
    const pad = (h, c, th, o) => h.bx(-h.W / 2, 0, -h.D / 2, h.W / 2, th || 1, h.D / 2, c, o);
    function tree(h, x, z, s, kind, o) {
      o = o || {}; const tc = o.tc || '#6e4a2c';
      if (kind === 'pine') { h.cy(x, 0, z, 2.2 * s, 12 * s, tc, { n: 5 }); for (let k = 0; k < 3; k++) h.cy(x, (8 + k * 9) * s, z, (13 - k * 3.4) * s, 14 * s, k % 2 ? K.leafD : '#3f7f35', { r2: 0, n: 7, k: 'f' }); return; }
      if (kind === 'palm') { h.ln([x, 0, z], [x + 4 * s, 30 * s, z], 1.8 * s, '#8a6a42', { n: 5 }); for (let k = 0; k < 5; k++) { const a = k / 5 * T2; h.rb(x + 4 * s + Math.cos(a) * 7 * s, 29 * s, z + Math.sin(a) * 7 * s, 16 * s, 1, 5 * s, k % 2 ? K.leaf : K.leafD, { ry: -a, rz: -.35, k: 'f' }); } return; }
      h.cy(x, 0, z, 2.2 * s, 14 * s, tc, { n: 5 }); h.sp(x, 20 * s, z, 10 * s, o.c || K.leaf, { k: 'f', sy: .85 }); h.sp(x + 4 * s, 26 * s, z - 2 * s, 7 * s, o.c2 || '#5fae48', { k: 'f', d: 1 });
    }
    function bench(h, x, z, ry, c) { h.at(x, 0, z, ry || 0, () => { h.b(0, 5, 0, 22, 2, 7, c || K.woodL); h.b(0, 8, -3.5, 22, 6, 1.5, c || K.woodL, { d: 1 }); h.b(-9, 0, 0, 2, 5, 6, K.black); h.b(9, 0, 0, 2, 5, 6, K.black); }); }
    function lampPost(h, x, z, ht, lc) { h.cy(x, 0, z, 1.3, ht, K.black, { n: 5 }); h.b(x, ht, z, 6, 2, 6, K.black, { d: 1 }); h.sp(x, ht - 1, z, 3, lc || K.lamp, { k: 'g' }); }
    function ac(h, x, y, z) { h.b(x, y, z, 14, 8, 10, '#b9bec4'); h.cy(x, y + 8, z, 4, 1, '#55595f', { n: 6, d: 1 }); }
    function stains(h, F, n, u0, u1, v0, v1, c, R) { if (h.L) return; for (let i = 0; i < n; i++) { const u = u0 + R() * (u1 - u0), v = v0 + R() * (v1 - v0), w = 4 + R() * 10, t = Math.min(6 + R() * 14, v - v0 + 2); F.q(u - w / 2, v - t, u + w / 2, v, .15, c); } }
    function planter(h, x, z, w, d, c) { h.b(x, 0, z, w, 6, d, c || K.stone); h.b(x, 6, z, w - 2, 1, d - 2, K.soil, { d: 1 }); const n = Math.max(1, Math.round(w / 10)); for (let i = 0; i < n; i++) h.sp(x - w / 2 + w * (i + .5) / n, 10, z, Math.min(4.5, w / n / 2 + 1), i % 2 ? K.leaf : '#5fae48', { k: 'f' }); }
    function flagP(h, x, z, ht, fc, name) {   // a pole with a flag part (anim waves it)
      h.cy(x, 0, z, 1.2, ht, K.steel, { n: 6 }); h.sp(x, ht + 1, z, 2, K.gold, { d: 1 });
      const n = name || 'flag', fw = Math.min(18, h.W * .6); h.part(n, [x + 1, ht - 16, z]); h.b(fw / 2, 0, 0, fw, 13, .8, fc, { keep: 1 }); h.b(fw / 2, 4.5, 0, fw, 4, 1, sh(fc, .5), { d: 1 }); h.part();
      return n;
    }
    // a person figure for statues: s scale (1 = 36 units), pose 'hero' (torch up) | 'stand'
    function figure(h, x, y, z, s, c, pose) {
      const cd = sh(c, -.18), L = (a, b, r, cc) => h.ln([x + a[0] * s, y + a[1] * s, z + a[2] * s], [x + b[0] * s, y + b[1] * s, z + b[2] * s], r * s, cc || c, { n: 6 });
      L([-3, 0, 1], [-3.4, 16, 0], 2.4); L([3, 0, -2], [3.4, 16, 0], 2.4);
      h.b(x - 3.5 * s, y, z - 3 * s, 4 * s, 2 * s, 7 * s, cd); h.b(x + 3.5 * s, y, z - 3.5 * s, 4 * s, 2 * s, 7 * s, cd);
      h.cy(x, y + 15 * s, z, 5 * s, 15 * s, c, { r2: 7 * s, n: 8 }); h.cy(x, y + 29.5 * s, z, 2 * s, 2.5 * s, c, { n: 6 });
      h.sp(x, y + 34 * s, z, 4.2 * s, c, { q: 1, sy: 1.1 });
      if (pose === 'hero') { L([-6.5, 29, 0], [-9, 37, 1], 1.8); L([-9, 37, 1], [-8, 45, 1], 1.6); h.cy(x - 8 * s, y + 45 * s, z + 1 * s, 1.6 * s, 6 * s, cd, { r2: 2.6 * s, n: 6 }); h.sp(x - 8 * s, y + 53 * s, z + 1 * s, 3 * s, '#ffb347', { k: 'g', sy: 1.4 }); L([6.5, 29, 0], [8, 21, 2], 1.8); L([8, 21, 2], [8.5, 14, 4], 1.6);
        h.poly([[[x - 6 * s, y + 29 * s, z - 3 * s], [x + 6 * s, y + 29 * s, z - 3 * s], [x + 8 * s, y + 8 * s, z - 6 * s], [x - 8 * s, y + 8 * s, z - 6 * s]]], cd);   // the cape
        h.b(x, y + 18 * s, z - 6.5 * s, 8 * s, 10 * s, 4 * s, cd, { d: 1 }); }   // a backpack
      else { L([-6.5, 29, 0], [-7.5, 15, 1], 1.8); L([6.5, 29, 0], [7.5, 15, 1], 1.8); }
    }
    // a little car on a display (statues): length L along X
    function carShape(h, x, y, z, Lc, c, ry) {
      h.at(x, y, z, ry || 0, () => { const l = Lc / 2, w = Lc * .23;
        h.b(0, 3, 0, Lc, Lc * .13, w * 2, c); h.poly([[[-l * .55, 3 + Lc * .13, -w * .9], [l * .35, 3 + Lc * .13, -w * .9], [l * .15, 3 + Lc * .25, -w * .75], [-l * .4, 3 + Lc * .25, -w * .75]], [[-l * .55, 3 + Lc * .13, w * .9], [l * .35, 3 + Lc * .13, w * .9], [l * .15, 3 + Lc * .25, w * .75], [-l * .4, 3 + Lc * .25, w * .75]], [[-l * .4, 3 + Lc * .25, -w * .75], [l * .15, 3 + Lc * .25, -w * .75], [l * .15, 3 + Lc * .25, w * .75], [-l * .4, 3 + Lc * .25, w * .75]], [[l * .35, 3 + Lc * .13, -w * .9], [l * .15, 3 + Lc * .25, -w * .75], [l * .15, 3 + Lc * .25, w * .75], [l * .35, 3 + Lc * .13, w * .9]], [[-l * .55, 3 + Lc * .13, -w * .9], [-l * .4, 3 + Lc * .25, -w * .75], [-l * .4, 3 + Lc * .25, w * .75], [-l * .55, 3 + Lc * .13, w * .9]]], sh(c, .15));
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) h.cy(a * l * .62, 4, b * w, Lc * .1, 3, sh(c, -.25), { ax: 'z', n: 8 });
        h.b(l - 1, 5, -w * .6, 2, 3, 4, K.lamp, { k: 'g', d: 1 }); h.b(l - 1, 5, w * .6, 2, 3, 4, K.lamp, { k: 'g', d: 1 }); });
    }

    /* ---------- the models: one function per id. h.W / h.D footprint (units), m main colour, a accent, R seeded random ---------- */
    const M = {};
    const STY = HQ_STORY * C;   // one story in units (60)

    /* ===== homes ===== */
    M.b_shack = (h, m, R) => {   // a rusty survivor shack: corrugated walls, patched with planks, boarded windows, a stovepipe
      pad(h, K.dirt, 1); const wall = '#8d5b3b', F = blk(h, -30, 1, -28, 30, 44, 24, wall);
      for (let i = 0; i < 7; i++) { const u = -27 + i * 9; F.f.b(u - 1.4, 2, u + 1.4, 43, 0, 1, i % 2 ? '#7a4a30' : '#a06a45', { d: 1 }); }
      F.l.b(-16, 8, 6, 32, 0, 1.2, K.woodD); F.l.b(-14, 12, 4, 15, 1.2, 2, K.plank, { d: 1 }); F.l.b(-14, 24, 4, 27, 1.2, 2, K.plank, { d: 1 }); F.r.b(-6, 16, 16, 38, 0, 1, '#5d6672');
      F.b.b(-20, 6, 4, 30, 0, 1.2, '#6f7378', { d: 1 });
      shed(h, -36, -34, 36, 32, 44, 54, 3, '#7d4a2e'); h.b(-12, 51.5, 10, 20, 2, 14, '#5d6672', { k: 'r', rx: .15, d: 1 }); h.b(18, 49, -16, 14, 2, 12, '#a0603a', { k: 'r', d: 1 });
      door(h, F.f, -10, 20, 36, K.woodD, 'plank'); wins(h, F.f, 4, 24, 1, 16, 14, 14, 'board', K.woodD, R); wins(h, F.l, -10, 10, 1, 18, 12, 12, 'board', K.woodD, R); wins(h, F.r, -16, 0, 1, 18, 12, 12, 'board', K.woodD, R);
      stains(h, F.f, 4, -28, 28, 14, 42, '#5a3a26', R); stains(h, F.r, 3, -24, 24, 14, 40, '#5a3a26', R);
      h.cy(20, 44, -18, 2.6, 16, K.metalD, { n: 6 }); h.cy(20, 60, -18, 4, 2, K.metalD, { n: 6, d: 1 });
      h.cy(32, 1, 30, 6, 16, '#3f6e8a', { n: 8 }); h.to(32, 9, 30, 6.2, .8, '#2b4a5c', { d: 1 }); h.b(-30, 1, 32, 12, 10, 10, K.plank); h.b(-31, 11, 31, 9, 8, 8, K.woodL, { d: 1 });
      h.b(4, 1, 30, 10, 3, 6, K.metalD, { d: 1 }); h.sp(-10, 40, 27, 2.2, '#ffb347', { k: 'g' }); h.b(-10, 42, 25.5, 1, 4, 1, K.black, { d: 1 });
      h.ud.light = { y: 38, col: '#ffb347', r: 60 };
    };
    M.b_cabin = (h, m, R) => {   // a log cabin with a porch, a stone chimney and warm windows
      pad(h, '#6a7a44', 1); const lg = '#8a5a33', F = blk(h, -50, 1, -40, 50, 40, 26, lg);
      for (const s of ['f', 'b']) for (let i = 0; i < 6; i++) F[s].b(-50, 3 + i * 6.4, 50, 6 + i * 6.4, 0, 1.4, i % 2 ? '#7a4f2c' : '#9a6a3f', { d: 1 });
      for (const [x, z] of [[-50, 26], [50, 26], [-50, -40], [50, -40]]) h.b(x, 1, z, 5, 39, 5, '#6e4a2c', { d: 1 });
      gable(h, -56, -46, 56, 34, 40, 22, '#4f3a2a', '#9a6a3f'); h.b(0, 61, -6, 114, 2, 3, '#3a2a1e', { k: 'r', d: 1 });
      h.b(-42, 1, -14, 14, 64, 14, K.stoneD); h.b(-42, 64, -14, 16, 3, 16, K.stone, { d: 1 });
      h.bx(-36, 1, 26, 36, 5, 48, '#9a7448'); for (const x of [-34, -12, 12, 34]) h.b(x, 5, 45, 3, 26, 3, '#6e4a2c'); shed(h, -40, 26, 40, 50, 40, 31, 2, '#5b3a22');
      h.bx(-36, 5, 46, -10, 13, 47, '#6e4a2c', { d: 1 }); h.bx(10, 5, 46, 36, 13, 47, '#6e4a2c', { d: 1 }); h.bx(-8, 1, 48, 8, 3, 54 > h.D / 2 ? h.D / 2 : 54, '#7a5a38');
      door(h, F.f, 0, 18, 32, '#5b3a22', 'panel'); wins(h, F.f, -40, -14, 1, 12, 16, 14, 'lit', '#4a3424', R); wins(h, F.f, 14, 40, 1, 12, 16, 14, 'lit', '#4a3424', R);
      wins(h, F.l, -20, 20, 2, 12, 14, 14, 'lit', '#4a3424', R); wins(h, F.r, -20, 20, 2, 12, 14, 14, 'lit', '#4a3424', R);
      for (let i = 0; i < 4; i++) h.cy(56, 2 + i * 5, -10 + (i % 2) * 3, 2.4, 24, i % 2 ? '#b5824f' : '#9a6a3f', { ax: 'z', n: 6, d: 1 });
      h.sp(20, 30, 40, 2, '#ffb347', { k: 'g' }); h.ud.light = { y: 30, col: '#ffc46b', r: 90 };
    };
    M.b_house = (h, m, R) => {   // a two-storey family house: siding, white trim, a porch with columns, a chimney
      pad(h, K.grass, 1); h.bx(-10, 1, 30, 10, 1.6, 60, '#c9c2b4'); const F = blk(h, -56, 1, -46, 56, 82, 30, m), tr = '#f4f0e8';
      for (const s of ['f', 'l', 'r']) for (let i = 1; i < 8; i++) F[s].b(-F[s].hw, 1 + i * 10, F[s].hw, 1.8 + i * 10, 0, .6, sh(m, -.1), { d: 1 });
      for (const [x, z] of [[-56, 30], [56, 30], [-56, -46], [56, -46]]) h.b(x, 1, z, 4, 81, 4, tr, { d: 1 });
      h.bx(-58, 40, -48, 58, 43, 32, tr);
      gable(h, -62, -52, 62, 36, 82, 34, '#5a3a3a', m);
      h.b(34, 90, -20, 12, 32, 12, K.brick); h.b(34, 121, -20, 14, 3, 14, K.stoneD, { d: 1 });
      h.bx(-30, 1, 30, 30, 4, 52, tr); for (const x of [-27, -9, 9, 27]) h.cy(x, 4, 48, 2, 34, tr, { n: 6 }); shed(h, -34, 30, 34, 54, 46, 38, 2, '#5a3a3a');
      door(h, F.f, 0, 18, 34, '#7a2f28', 'panel', tr); wins(h, F.f, -54, -22, 2, 12, 12, 18, 'lit', tr, R); wins(h, F.f, 22, 54, 2, 12, 12, 18, 'lit', tr, R);
      wins(h, F.f, -54, 54, 4, 54, 12, 18, 'lit', tr, R); wins(h, F.l, -36, 36, 2, 12, 12, 18, 'lit', tr, R); wins(h, F.l, -36, 36, 2, 54, 12, 18, 'lit', tr, R);
      wins(h, F.r, -36, 36, 2, 12, 12, 18, 'lit', tr, R); wins(h, F.r, -36, 36, 2, 54, 12, 18, 'lit', tr, R); wins(h, F.b, -40, 40, 3, 54, 12, 18, 'lit', tr, R);
      h.b(-50, 0, 52, 3, 12, 3, K.black, { d: 1 }); h.b(-50, 12, 52, 6, 5, 9, '#3d7fd6', { d: 1 }); for (const x of [-46, -30]) h.sp(x, 6, 40, 6, K.leaf, { k: 'f' }); for (const x of [30, 46]) h.sp(x, 6, 40, 6, '#5fae48', { k: 'f' });
      h.sp(14, 36, 32, 2, '#ffd27a', { k: 'g' }); h.ud.light = { y: 40, col: '#ffd27a', r: 100 };
    };
    M.b_bungalow = (h, m, R) => {   // a modern bungalow: flat roofs with a deep overhang, floor-to-ceiling glass, wood cladding
      pad(h, K.grass, 1); h.bx(-74, 1, -54, 74, 2.5, 54, '#c9c2b4');
      const F = blk(h, -72, 2.5, -42, 24, 46, 30, m), F2 = blk(h, 24, 2.5, -50, 72, 40, 18, '#8a6a4a');
      for (let i = 0; i < 9; i++) F2.f.b(-24 + i * 5.4, 2.5, -22 + i * 5.4, 40, 0, .8, i % 2 ? '#7a5a3a' : '#a07a52', { d: 1 });
      flat(h, -78, -48, 30, 44, 46, '#e9e6df', 0); flat(h, 20, -56, 78, 24, 40, '#2b2d33', 0);
      F.f.q(-46, 4, 10, 42, .4, '#2b2d33'); F.f.q(-44, 5, 8, 40, .7, K.WC, { k: 'g' }); for (let u = -44; u <= 8; u += 13) F.f.b(u - .8, 5, u + .8, 40, .7, 2, '#2b2d33');
      door(h, F.f, 24, 14, 38, '#a07a52', 'panel', '#2b2d33'); wins(h, F2.f, -14, 14, 1, 14, 18, 16, 'cool', '#2b2d33', R); wins(h, F.l, -30, 30, 2, 12, 20, 26, 'lit', '#2b2d33', R);
      wins(h, F.b, -40, 40, 3, 14, 16, 22, 'lit', '#2b2d33', R); wins(h, F2.r, -26, 26, 2, 14, 14, 18, 'cool', '#2b2d33', R);
      h.bx(-72, 2.5, 30, 24, 4, 44, '#8a6a4a', { d: 1 }); for (const x of [-60, -40]) planter(h, x, 50, 14, 6, '#55595f');
      for (let i = 0; i < 5; i++) h.b(-70 + i * 22, 2.5, 52, 2, 5, 2, K.lamp, { k: 'g', d: 1 });
      h.b(50, 40, -16, 22, 1, 18, '#3a5a8a', { k: 'r', d: 1 }); h.ud.light = { y: 30, col: '#fff3d6', r: 100 };
    };
    M.b_townhouse = (h, m, R) => {   // a row of three townhouses, each a shade of the colour, with stoops and cornices
      pad(h, '#9d9890', 1); const cs = [m, mix(m, K.brick, .55), sh(m, -.18)], hs = [100, 108, 96], tr = '#f4f0e8';
      for (let i = 0; i < 3; i++) {
        const x0 = -88 + i * 58.7, x1 = x0 + 58.7, F = blk(h, x0, 1, -40, x1, hs[i], 28, cs[i]);
        h.bx(x0 - 1, hs[i], -41, x1 + 1, hs[i] + 4, 29, tr); flat(h, x0, -40, x1, 28, hs[i] + 4, '#4a4f59', 4, tr);
        door(h, F.f, -14, 16, 34, ['#2e3e63', '#7a2f28', '#2f5a3a'][i], 'panel', tr); h.bx(x0 + 7, 1, 28, x0 + 23, 4, 40, K.stone); h.bx(x0 + 7, 4, 28, x0 + 23, 7, 34, K.stone, { d: 1 });
        wins(h, F.f, 2, 28, 1, 12, 16, 22, 'lit', tr, R); wins(h, F.f, -28, 28, 2, 56, 14, 24, 'lit', tr, R);
        F.f.b(-26, 50, 26, 52, 0, 4, tr, { d: 1 }); h.b(x0 + 46, hs[i] + 4, -20, 8, 12, 8, K.brick, { d: 1 });
      }
      const F = faces(h, -88, -40, 88, 28); wins(h, F.l, -28, 28, 2, 20, 12, 22, 'lit', tr, R); wins(h, F.r, -28, 28, 2, 60, 12, 22, 'lit', tr, R); wins(h, F.b, -80, 80, 6, 60, 12, 22, 'lit', tr, R);
      h.ud.light = { y: 40, col: '#ffd27a', r: 100 };
    };
    M.b_apartment = (h, m, R) => {   // a four-storey apartment block: balconies, an entrance canopy, a water tank on the roof
      pad(h, '#9d9890', 1); const F = blk(h, -72, 1, -62, 72, 226, 52, m), tr = '#e9e6df';
      for (let f = 1; f < 4; f++) h.bx(-73, f * 56, -63, 73, f * 56 + 3, 53, tr);
      F.f.q(-24, 1, 24, 44, .3, '#2b2d33'); door(h, F.f, 0, 28, 40, '#3a4048', 'double'); h.bx(-26, 44, 52, 26, 47, 66, K.navy); sign(h, F.f, 0, 46, 30, 8, 'APTS', { o: 14 });
      sign(h, F.r, 30, 150, 18, 72, 'APTS', { v: 1, o: 0 });
      wins(h, F.f, -72, -24, 2, 14, 12, 22, 'lit', tr, R); wins(h, F.f, 24, 72, 2, 14, 12, 22, 'lit', tr, R);
      for (let f = 1; f < 4; f++) { const y = f * 56 + 14; wins(h, F.f, -72, 72, 6, y, 12, 24, 'lit', tr, R); wins(h, F.l, -60, 60, 5, y, 12, 24, 'lit', tr, R); wins(h, F.r, -60, 60, 5, y, 12, 24, 'lit', tr, R); wins(h, F.b, -72, 72, 6, y, 12, 24, 'lit', tr, R);
        for (const x of [-36, 36]) { h.bx(x - 18, y - 6, 52, x + 18, y - 4, 62, '#c9c2b4'); h.bx(x - 18, y - 4, 61, x + 18, y + 6, 62, K.metalD, { d: 1 }); } }
      wins(h, F.l, -60, 60, 5, 14, 12, 22, 'lit', tr, R); wins(h, F.r, -60, 60, 5, 14, 12, 22, 'lit', tr, R);
      flat(h, -72, -62, 72, 52, 226, '#5d6672', 6, tr);
      for (const [x, z] of [[-30, -30], [-14, -30], [-30, -14], [-14, -14]]) h.b(x, 228, z, 2, 14, 2, K.rust); h.cy(-22, 242, -22, 13, 18, '#8a6a4a', { n: 10 }); h.cy(-22, 260, -22, 14, 6, '#5b3a22', { r2: 0, n: 10, k: 'r' });
      ac(h, 30, 228, -30); ac(h, 50, 228, 10); h.b(40, 228, -40, 20, 16, 18, '#9d9890');
      h.ud.light = { y: 50, col: '#ffd27a', r: 110 };
    };
    M.b_mansion = (h, m, R) => {   // a mansion: a columned portico, two wings, hip roofs, a round drive with a planter
      pad(h, K.grass, 1); const tr = '#f6f2ea', rf = '#3a4a5c';
      h.bx(-40, 1, 44, 40, 2, 110, '#d6c7a8'); h.cy(0, 1, 84, 30, 1.6, '#d6c7a8', { n: 16 }); h.cy(0, 2.6, 84, 14, 5, K.stone, { n: 12 }); h.sp(0, 10, 84, 10, K.leaf, { k: 'f', sy: .7 });
      const F = blk(h, -60, 1, -72, 60, 98, 40, m), FL = blk(h, -134, 1, -84, -60, 80, 20, m), FR = blk(h, 60, 1, -84, 134, 80, 20, m);
      for (const G of [F, FL, FR]) for (const s of ['f', 'b', 'l', 'r']) G[s].b(-G[s].hw, 46, G[s].hw, 49, 0, 1.5, tr, { d: 1 });
      hip(h, -66, -78, 66, 46, 98, 30, rf); hip(h, -140, -90, -56, 26, 80, 26, rf); hip(h, 56, -90, 140, 26, 80, 26, rf);
      h.bx(-36, 1, 40, 36, 6, 68, tr); for (const x of [-30, -10, 10, 30]) h.cy(x, 6, 62, 3.2, 78, tr, { n: 8 });
      h.bx(-38, 84, 40, 38, 90, 68, tr); gable(h, -40, 40, 40, 70, 90, 16, rf, tr, 'x');
      h.bx(-36, 50, 40, 36, 52, 56, tr, { d: 1 }); for (let x = -34; x <= 34; x += 6) h.b(x, 52, 55, 1.4, 8, 1.4, tr, { d: 1 });
      door(h, F.f, 0, 24, 40, '#5b3a22', 'panel', tr); h.b(0, 40, 41, 24, 6, 1, K.WL, { k: 'g', d: 1 });
      wins(h, F.f, -58, -16, 2, 10, 13, 26, 'lit', tr, R); wins(h, F.f, 16, 58, 2, 10, 13, 26, 'lit', tr, R); wins(h, F.f, -58, 58, 5, 58, 13, 24, 'lit', tr, R);
      for (const G of [FL, FR]) { wins(h, G.f, -34, 34, 3, 10, 13, 26, 'lit', tr, R); wins(h, G.f, -34, 34, 3, 56, 13, 20, 'lit', tr, R); wins(h, G.b, -34, 34, 3, 30, 13, 26, 'lit', tr, R); }
      wins(h, FL.l, -46, 46, 3, 10, 13, 26, 'lit', tr, R); wins(h, FL.l, -46, 46, 3, 56, 13, 20, 'lit', tr, R); wins(h, FR.r, -46, 46, 3, 10, 13, 26, 'lit', tr, R); wins(h, FR.r, -46, 46, 3, 56, 13, 20, 'lit', tr, R);
      wins(h, F.b, -56, 56, 5, 30, 13, 26, 'lit', tr, R);
      for (const x of [-110, 110]) { h.b(x, 96, -40, 12, 24, 12, K.brick); h.b(x, 120, -40, 14, 3, 14, K.stoneD, { d: 1 }); }
      for (const x of [-120, -86, 86, 120]) h.b(x, 1, 34, 26, 10, 10, K.leafD, { k: 'f' });
      for (const x of [-44, 44]) { h.b(x, 1, 100, 6, 8, 6, K.stone, { d: 1 }); h.sp(x, 12, 100, 3, K.lamp, { k: 'g' }); }
      h.ud.light = { y: 50, col: '#ffe2a0', r: 160 };
    };
    M.b_glassmansion = (h, m, R) => {   // a glass mansion: stacked white slabs, glass walls, a cantilevered upper floor and its own pool
      pad(h, K.grass, 1); h.bx(-140, 1, -120, 140, 3, 120, '#d9d4ca'); const tr = m, dk = '#2b2d33';
      h.bx(-108, 3, -96, 96, 6, 40, tr); const G = faces(h, -104, -92, 92, 36);
      h.bx(-104, 6, -92, 92, 54, 36, K.WC, { k: 'w' }); for (const s of ['f', 'b', 'l', 'r']) { const F = G[s], n = Math.round(F.hw / 18); for (let i = 0; i <= n; i++) { const u = -F.hw + i * 2 * F.hw / n; F.b(u - 1, 6, u + 1, 54, 0, 1.5, dk); } }
      h.bx(-70, 6, -80, 40, 50, 0, '#f3d9a6', { k: 'g' }); h.bx(-96, 6, -88, -76, 54, -40, '#8a6a4a');
      h.bx(-62, 54, -70, 134, 60, 74, tr); h.bx(-58, 60, -66, 128, 110, 66, '#2b2d33'); const U = faces(h, -58, -66, 128, 66);
      U.f.q(-92, 62, 92, 108, .5, K.WC, { k: 'g' }); U.l.q(-64, 62, 64, 108, .5, K.WL, { k: 'g' }); U.r.q(-64, 62, 64, 108, .5, K.WC, { k: 'g' }); U.b.q(-92, 62, 92, 108, .5, K.WL, { k: 'g' });
      for (const s of ['f', 'r']) { const F = U[s]; for (let u = -F.hw + 12; u < F.hw; u += 24) F.b(u - 1, 60, u + 1, 110, .5, 2, tr, { d: 1 }); }
      flat(h, -66, -72, 138, 78, 110, tr, 0); h.bx(-108, 54, 40, -62, 58, 74, '#c9c2b4'); h.bx(-108, 58, 72, -62, 68, 74, K.WC, { k: 'w' });
      h.bx(-134, 3, 50, -10, 8, 114, '#f1ece4'); h.bx(-128, 8, 56, -16, 8.4, 108, '#2fa3d8'); h.part('water', [0, 0, 0]); h.bx(-128, 6, 56, -16, 7.6, 108, '#4fc3f0', { k: 'q' }); h.part();
      for (let i = 0; i < 4; i++) h.b(-120 + i * 32, 8, 54, 10, .6, 1, '#bff4ff', { k: 'g', d: 1 });
      door(h, G.f, 30, 22, 44, '#8a6a4a', 'glass', dk); h.bx(10, 3, 36, 50, 4, 60, '#e8e2d6'); h.bx(6, 3, 60, 54, 4, 118, '#bfb8aa', { d: 1 });
      for (const x of [10, 110]) { h.b(x, 3, 100, 22, 8, 22, '#e8e2d6'); h.sp(x, 18, 100, 9, K.leaf, { k: 'f', q: 1 }); }
      for (let i = 0; i < 6; i++) h.b(14 + i * 22, 3, 116, 2, 5, 2, K.lamp, { k: 'g', d: 1 });
      h.ud.light = { y: 60, col: '#fff3d6', r: 170 };
      h.anim = (P, t) => { if (P.water) P.water.position.y = Math.sin(t * 1.3) * .35; };
    };

    /* ===== shops ===== */
    M.b_grocery = (h, m, R) => {   // a grocery store: a striped awning over fruit crates, big windows, carts
      pad(h, K.asph, 1); const F = blk(h, -84, 1, -64, 84, 54, 26, m), tr = '#2f7d3a';
      for (let x = -60; x <= 60; x += 30) h.bx(x - 10, 1, 40, x + 10, 1.4, 70, '#eeeae2', { d: 1 });
      F.f.q(-82, 1, 82, 40, .3, '#33363d'); F.f.q(-78, 4, -16, 36, .6, K.WL, { k: 'g' }); F.f.q(16, 4, 78, 36, .6, K.WL, { k: 'g' }); for (const u of [-58, -37, 37, 58]) F.f.b(u - 1, 4, u + 1, 36, .6, 1.6, '#33363d', { d: 1 });
      door(h, F.f, 0, 26, 36, '#33363d', 'double'); flat(h, -84, -64, 84, 26, 54, '#5d6672', 4, sh(m, -.1));
      for (let i = 0; i < 12; i++) h.rb(-77 + i * 14, 44, 33, 14, 1.5, 16, i % 2 ? '#ffffff' : tr, { rx: .38, k: 'r' });
      sign(h, F.f, 0, 46, 84, 21, 'GROCERY', { o: 2 }); sign(h, F.l, 0, 30, 40, 10, 'FRESH', { o: 0 });
      for (let i = 0; i < 4; i++) { const x = -74 + i * 15; h.b(x, 1, 34, 12, 7, 9, K.woodL); h.b(x, 8, 34, 10, 2, 7, ['#d8402e', '#ff8a3d', '#7cc43a', '#ffd23f'][i], { d: 1 }); }
      for (let i = 0; i < 3; i++) { const x = 46 + i * 9; h.b(x, 3, 40, 7, 6, 10, '#b9c1cb'); h.b(x, 0, 36, 1, 3, 1, K.black, { d: 1 }); h.b(x, 0, 44, 1, 3, 1, K.black, { d: 1 }); }
      ac(h, -40, 56, -30); ac(h, 30, 56, -20); stains(h, F.l, 3, -40, 40, 10, 50, sh(m, -.25), R);
      h.ud.light = { y: 40, col: '#fff3d6', r: 120 };
    };
    M.b_restaurant = (h, m, R) => {   // a chrome diner: a rounded roof, a red stripe, a window band, a neon DINER sign and an EAT pole sign
      pad(h, K.asph, 1); const F = blk(h, -64, 3, -46, 64, 40, 18, m);
      h.cy(0, 40, -14, 33, 132, sh(m, .1), { ax: 'x', n: 12, k: 'r', tl: PI, e: .42 });
      for (const s of ['f', 'b', 'l', 'r']) F[s].b(-F[s].hw, 8, F[s].hw, 14, 0, 1, '#c0262d');
      for (const s of ['f', 'b', 'l', 'r']) F[s].b(-F[s].hw, 34, F[s].hw, 36, 0, 1, '#c0262d', { d: 1 });
      F.f.q(-62, 16, -20, 32, .4, K.WL, { k: 'g' }); F.f.q(20, 16, 62, 32, .4, K.WL, { k: 'g' }); for (let u = -54; u < 62; u += 14) if (Math.abs(u) > 20) F.f.b(u - .6, 16, u + .6, 32, .4, 1.4, '#9aa3ad', { d: 1 });
      wins(h, F.l, -24, 24, 2, 16, 18, 16, 'lit', '#9aa3ad', R); wins(h, F.r, -24, 24, 2, 16, 18, 16, 'lit', '#9aa3ad', R);
      h.bx(-18, 1, 18, 18, 44, 34, K.brick); const V = faces(h, -18, 18, 18, 34); door(h, V.f, 0, 18, 34, '#c0262d', 'glass', '#9aa3ad'); h.bx(-20, 44, 16, 20, 47, 36, '#c0262d');
      h.bx(-34, 50, -16, -32, 56, -12, K.black); h.bx(32, 50, -16, 34, 56, -12, K.black);
      board(h, 0, 56, -14, 60, 15, 'DINER', 0); h.bx(-34, 73, -15, 34, 75, -13, '#ff4f6a', { k: 'g' }); h.bx(-34, 52, -15, 34, 54, -13, '#ff4f6a', { k: 'g' });
      h.cy(68, 1, 50, 2, 54, K.steel, { n: 6 }); board(h, 68, 40, 50, 24, 16, 'EAT', P2); h.part('star', [68, 62, 50]); h.sp(0, 0, 0, 5, '#ffd23f', { oct: 1, k: 'g', sy: 1.3 }); h.part();
      for (let i = 0; i < 3; i++) h.b(-50 + i * 50, 1, 40, 10, 7, 8, '#c0262d', { d: 1 });
      h.b(-50, 1, -54, 30, 18, 12, '#3f6e5a', { d: 1 }); h.ud.light = { y: 40, col: '#ff8fa3', r: 120 };
      h.anim = (P, t) => { if (P.star) P.star.rotation.y = t * 2; };
    };
    M.b_gas = (h, m, R) => {   // a gas station: a canopy over two pump islands, a little shop, a tall GAS sign
      pad(h, '#8a8c90', 1); const tr = '#d8302a';
      for (const [x, z] of [[-60, 0], [20, 0], [-60, 50], [20, 50]]) h.b(x, 1, z, 5, 49, 5, '#e9e6df');
      h.bx(-80, 50, -12, 40, 58, 62, '#f2f0ea', { k: 'r' }); h.bx(-81, 50, -13, 41, 54, 63, tr); const Cn = faces(h, -81, -13, 41, 63);
      sign(h, Cn.f, 0, 50.5, 30, 7, 'GAS', { o: .5, nb: 1 }); sign(h, Cn.l, 0, 50.5, 30, 7, 'GAS', { o: .5, nb: 1 }); h.bx(-80, 48.6, -12, 40, 49.6, 62, K.lamp, { k: 'g' });
      for (const z of [0, 50]) { h.bx(-46, 1, z - 5, 6, 4, z + 5, K.conc); for (const x of [-34, -6]) { h.b(x, 4, z, 10, 22, 7, sh(m, -.05)); h.b(x, 18, z + 3.6, 7, 5, 1, K.WC, { k: 'g' }); h.b(x, 22, z, 11, 3, 8, tr, { d: 1 }); h.b(x + 6, 8, z, 2, 10, 2, K.black, { d: 1 }); } }
      const F = blk(h, -30, 1, -76, 96, 46, -34, m); flat(h, -30, -76, 96, -34, 46, '#5d6672', 3, tr); F.f.b(-63, 38, 63, 44, 0, 1, tr);
      F.f.q(-56, 6, 12, 32, .5, K.WL, { k: 'g' }); door(h, F.f, 32, 18, 34, '#33363d', 'glass'); sign(h, F.f, -22, 36, 34, 8, 'SNACKS', { o: 1.2 }); sign(h, F.r, 0, 22, 26, 7, '24/7', { o: 0 });
      h.cy(-86, 1, 66, 2.4, 52, K.steel, { n: 6 }); board(h, -86, 52, 66, 22, 18, 'GAS', 0, { fr: tr }); h.b(-86, 40, 66, 22, 10, 2.6, '#16171b'); h.b(-86, 42, 67.4, 18, 6, .5, '#ffd23f', { k: 'g' });
      h.b(70, 1, 20, 8, 14, 8, '#3d7fd6', { d: 1 }); h.cy(84, 1, -10, 5, 12, '#c0262d', { d: 1 }); h.cy(84, 1, 2, 5, 12, '#3d7fd6', { d: 1 });
      stains(h, F.f, 3, -60, 60, 6, 30, sh(m, -.25), R); h.ud.light = { y: 46, col: '#fff3d6', r: 130 };
    };
    M.b_mall = (h, m, R) => {   // a shopping mall: a glass atrium entrance, a big MALL sign, coloured store fronts, a skylight
      pad(h, K.asph, 1); const F = blk(h, -152, 1, -112, 152, 112, 70, m), tr = '#e9e6df';
      for (let x = -130; x <= 130; x += 26) if (Math.abs(x) > 44) h.bx(x - 9, 1, 92, x + 9, 1.4, 118, '#eeeae2', { d: 1 });
      flat(h, -152, -112, 152, 70, 112, '#5d6672', 6, sh(m, -.1)); h.bx(-153, 56, -113, 153, 60, 71, sh(m, -.15));
      h.bx(-40, 1, 70, 40, 94, 96, K.WC, { k: 'w' }); const A = faces(h, -40, 70, 40, 96); for (const u of [-40, -20, 0, 20, 40]) A.f.b(u - 1.4, 1, u + 1.4, 94, 0, 1.6, tr); for (const v of [30, 62, 94]) A.f.b(-41, v - 1.5, 41, v + 1.5, 0, 1.6, tr); for (const s of ['l', 'r']) A[s].b(-13, 1, 13, 94, 0, 1.5, tr, { d: 1 });
      gable(h, -42, 68, 42, 98, 94, 14, '#8fb3cb', tr, 'x'); door(h, A.f, 0, 26, 28, tr, 'double', tr);
      sign(h, F.f, 0, 98, 64, 20, 'MALL', { o: 27 }); sign(h, F.l, 40, 50, 16, 60, 'MALL', { v: 1, o: 0 });
      const SC = ['#e84a3c', '#3c8de8', '#f2c230', '#46b86a', '#9b59d0', '#f08a2c'];
      for (let i = 0; i < 4; i++) { const u0 = -150 + i * 27, u1 = u0 + 22, u = i < 2 ? u0 : u0 + 192, c = SC[i]; F.f.q(u, 6, u + 22, 40, .4, K.WL, { k: 'g' }); F.f.b(u - 1, 40, u + 23, 48, 0, 3, c); F.f.b(u - 1, 76, u + 23, 92, 0, 1.4, SC[(i + 2) % 6], { d: 1 }); F.f.q(u, 64, u + 22, 76, .5, K.WC, { k: 'g', d: 1 }); }
      wins(h, F.l, -100, 100, 6, 66, 20, 14, 'cool', tr, R); wins(h, F.r, -100, 100, 6, 66, 20, 14, 'cool', tr, R);
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) h.ln([s * (50 + i * 22), 100, 71], [s * (60 + i * 22), 70, 76], 3, SC[i + (s > 0 ? 2 : 0)], { d: 1 });
      h.cy(-60, 114, -30, 26, 10, '#8fb3cb', { r2: 0, n: 4, k: 'wr' }); h.cy(60, 114, -30, 26, 10, '#8fb3cb', { r2: 0, n: 4, k: 'wr', d: 1 }); ac(h, 0, 118, -70); ac(h, 110, 118, -70);
      for (const x of [-60, 60]) planter(h, x, 100, 24, 10, '#c9c2b4');
      h.ud.light = { y: 60, col: '#fff3d6', r: 190 };
    };
    M.b_dealer = (h, m, R) => {   // a car dealership: a glass showroom with two cars inside, a forecourt with two display pads, pennant flags
      pad(h, '#9d9890', 1); const tr = m, dk = '#2b2d33';
      const F = blk(h, -110, 1, -84, 60, 6, -14, tr); h.bx(-110, 6, -84, 60, 56, -80, sh(tr, -.1));
      h.bx(-108, 6, -82, 58, 54, -14, K.WC, { k: 'w' }); const S = faces(h, -110, -84, 60, -14);
      for (let u = -85; u <= 85; u += 28.3) S.f.b(u - 1.2, 6, u + 1.2, 54, 0, 1.6, dk); for (const s of ['l', 'r']) S[s].b(-35, 6, -33, 54, 0, 1.6, dk);
      flat(h, -114, -88, 64, -10, 54, '#e9e6df', 0); h.bx(-114, 54, -10, 64, 70, -8, '#e9e6df'); sign(h, S.f, 0, 55, 64, 14, 'MOTORS', { o: 6.2 });
      for (const x of [-70, -10]) { h.cy(x, 1, -48, 24, 4, '#d9d9de', { n: 16 }); h.to(x, 5, -48, 24, 1, K.WC, { k: 'g', ts: 16, d: 1 }); }
      const B = blk(h, 60, 1, -84, 110, 54, -24, '#8a8c90'); flat(h, 60, -84, 110, -24, 54, '#5d6672', 3); B.f.b(-20, 1, 20, 40, 0, 1, '#6f7378'); for (let v = 6; v < 40; v += 5) B.f.b(-20, v, 20, v + .8, 1, 1.6, '#55595f', { d: 1 }); sign(h, B.f, 0, 43, 36, 9, 'SERVICE', { o: 0 });
      for (const x of [-60, 20]) { h.cy(x, 1, 40, 26, 3, K.stone, { n: 16 }); h.to(x, 4, 40, 26, 1, K.lamp, { k: 'g', ts: 16, d: 1 }); }
      board(h, 80, 30, 52, 30, 10, 'SALE', -.4); h.b(80, 1, 52, 3, 30, 3, K.steel);
      const fc = ['#e84a3c', '#3c8de8', '#f2c230', m];
      if (!h.L) for (let i = 0; i < 4; i++) flagP(h, -110 + i * 12 + (i > 1 ? 160 : 0), 84, 60, fc[i], 'f' + i);
      h.ud.carSlots = [{ x: -70, z: -48, a: .5, y: 5 }, { x: -10, z: -48, a: -.5, y: 5 }, { x: -60, z: 40, a: .7, y: 4 }, { x: 20, z: 40, a: -.7, y: 4 }];
      h.ud.light = { y: 60, col: '#fff3d6', r: 170 };
      h.anim = (P, t) => { for (let i = 0; i < 4; i++) { const f = P['f' + i]; if (f) { f.rotation.y = Math.sin(t * 2.2 + i) * .35; f.scale.x = .92 + Math.sin(t * 5 + i) * .08; } } };
    };

    /* ===== services ===== */
    M.b_garage = (h, m, R) => {   // a worn three-bay vehicle garage with its doors rolled up: your cars park inside (carSlots)
      pad(h, '#8a8c90', 1); const wl = m, cd = sh(wl, -.2);
      h.bx(-76, 1, -62, 76, 52, -58, wl); h.bx(-76, 1, -58, -70, 52, 50, wl); h.bx(70, 1, -58, 76, 52, 50, wl);
      for (const x of [-24, 24]) h.bx(x - 2, 1, 40, x + 2, 52, 50, wl); h.bx(-70, 40, 44, 70, 52, 50, wl);
      h.bx(-70, 1, -58, 70, 1.6, 50, '#6f7378'); h.bx(-70, 1.6, -57, 70, 40, -56, '#3a3e44'); for (const x of [-46, 0, 46]) h.cy(x, 1.6, -10, 9, .3, '#3a3a3a', { n: 7, d: 1 });
      h.bx(-76, 40, 50, 76, 52, 51.4, cd); for (const x of [-73, -24, 24, 73]) h.bx(x - 3, 1, 50, x + 3, 40, 51.4, cd);
      for (const x of [-47, 0, 47]) { h.cy(x, 46, 45, 4, 42, '#b8bcc2', { ax: 'x', n: 8 }); h.b(x, 1, 50.6, 40, 1, 1, '#f2c230', { d: 1 }); }
      shed(h, -80, -66, 80, 56, 52, 58, 3, '#7a7e84'); h.bx(-60, 56.5, -30, -30, 58.5, 0, '#8a6a52', { k: 'r', d: 1 }); h.bx(30, 55.5, -50, 60, 57.5, -20, '#7a6a5a', { k: 'r', d: 1 });
      const F = faces(h, -76, -62, 76, 51.4); sign(h, F.f, 0, 41.5, 40, 9, 'GARAGE', { o: 0 }); wins(h, F.l, -40, 40, 2, 18, 14, 12, 'board', K.woodD, R); wins(h, F.r, -40, 40, 2, 18, 14, 12, 'lit', '#5d6672', R);
      stains(h, F.l, 4, -50, 50, 8, 48, '#5a3a26', R); stains(h, F.r, 4, -50, 50, 8, 48, '#5a3a26', R);
      for (let i = 0; i < 3; i++) h.cy(-80 + 4, 1 + i * 5, 58 > h.D / 2 ? 60 : 62, 6, 5, '#222', { n: 8, d: 1 });
      h.cy(66, 1, 60, 5, 13, K.rust, { n: 8 }); for (const x of [-47, 0, 47]) h.sp(x, 38, 47, 2, K.lamp, { k: 'g' });
      h.ud.carSlots = [{ x: -47, z: -6, a: 0, y: 1.6 }, { x: 0, z: -6, a: 0, y: 1.6 }, { x: 47, z: -6, a: 0, y: 1.6 }];
      h.ud.light = { y: 36, col: '#fff3d6', r: 120 };
    };
    M.b_workshop = (h, m, R) => {   // a brick workshop: a sawtooth roof with skylights, a half-open roller door, a workbench and tyres outside
      pad(h, '#8a8c90', 1); const F = blk(h, -62, 1, -54, 62, 46, 30, m);
      for (let i = 0; i < 4; i++) { const z0 = -54 + i * 21; h.poly([[[-64, 46, z0], [64, 46, z0], [64, 62, z0]], [[-64, 46, z0], [64, 62, z0], [-64, 62, z0]]], K.WC, { k: 'w' }); h.oq([[-64, 62, z0], [64, 62, z0], [64, 46, z0 + 21], [-64, 46, z0 + 21]], '#5d6672', [0, 40, z0], { k: 'r' }); h.oq([[-64, 46, z0], [-64, 62, z0], [-64, 46, z0 + 21]], m, [0, 50, z0 + 7]); h.oq([[64, 46, z0], [64, 62, z0], [64, 46, z0 + 21]], m, [0, 50, z0 + 7]); }
      F.f.q(-56, 1, -8, 38, .3, '#2b2d33'); F.f.b(-56, 20, -8, 38, .3, 1.4, '#8f98a6'); for (let v = 22; v < 38; v += 4) F.f.b(-56, v, -8, v + .8, 1.4, 2, '#6f7378', { d: 1 }); F.f.q(-54, 1, -10, 20, .5, '#ffcf7a', { k: 'g' });
      door(h, F.f, 24, 16, 32, '#3f6e5a', 'panel'); wins(h, F.f, 36, 58, 1, 16, 14, 12, 'lit', '#5d6672', R); sign(h, F.f, 22, 36, 40, 9, 'WORKSHOP', { o: 0 });
      wins(h, F.l, -40, 40, 3, 16, 12, 14, 'lit', '#5d6672', R); wins(h, F.r, -40, 40, 3, 16, 12, 14, 'board', K.woodD, R);
      stains(h, F.f, 4, -60, 60, 6, 44, sh(m, -.3), R); stains(h, F.r, 3, -40, 40, 6, 44, sh(m, -.3), R);
      h.b(40, 1, 46, 30, 12, 9, K.woodL); h.b(40, 13, 46, 30, 2, 9, K.wood, { d: 1 }); h.b(30, 15, 46, 5, 5, 4, K.metalD, { d: 1 }); h.b(48, 15, 46, 8, 4, 5, '#c0262d', { d: 1 });
      for (let i = 0; i < 3; i++) h.cy(-54, 1 + i * 5.5, 46, 7, 5, '#222', { n: 8 }); h.cy(-40, 1, 50, 3.5, 20, '#3f6e5a', { n: 6, d: 1 });
      h.cy(52, 46, -40, 4, 24, K.metalD, { n: 6 }); h.part('fan', [52, 71, -40]); h.b(0, 0, 0, 10, 1, 2, '#b9c1cb'); h.b(0, 0, 0, 2, 1, 10, '#b9c1cb'); h.part();
      h.ud.light = { y: 30, col: '#ffcf7a', r: 100 }; h.anim = (P, t) => { if (P.fan) P.fan.rotation.y = t * 4; };
    };
    M.b_hospital = (h, m, R) => {   // a white hospital: a big red cross, the HOSPITAL sign, an ambulance canopy, a rooftop helipad
      pad(h, '#9d9890', 1); const wl = '#f2f0ea', F = blk(h, -112, 1, -86, 112, 172, 40, wl);
      for (let f = 0; f < 3; f++) { const y = f * 56; for (const s of ['f', 'b', 'l', 'r']) { const G = F[s]; G.b(-G.hw, y + 50, G.hw, y + 55, 0, 1, f === 2 ? '#d8302a' : '#c9d1da'); } }
      for (let f = 1; f < 3; f++) { const y = f * 56 + 12; F.f.q(-108, y, 108, y + 30, .5, K.WC, { k: 'g' }); F.b.q(-108, y, 108, y + 30, .5, K.WL, { k: 'g' }); F.l.q(-60, y, 60, y + 30, .5, K.WL, { k: 'g' }); F.r.q(-60, y, 60, y + 30, .5, K.WC, { k: 'g' });
        for (const s of ['f', 'b', 'l', 'r']) { const G = F[s]; for (let u = -G.hw + 18; u < G.hw; u += 18) G.b(u - 1, y, u + 1, y + 30, .5, 1.6, wl, { d: 1 }); } }
      wins(h, F.l, -60, 60, 4, 14, 16, 24, 'cool', '#c9d1da', R); wins(h, F.r, -60, 60, 4, 14, 16, 24, 'cool', '#c9d1da', R); wins(h, F.f, -108, -50, 2, 14, 16, 24, 'cool', '#c9d1da', R);
      const E = blk(h, -40, 1, 40, 40, 48, 72, '#e8e2d6'); E.f.q(-36, 1, 36, 40, .4, K.WC, { k: 'g' }); door(h, E.f, 0, 24, 36, '#c9d1da', 'double', '#c9d1da'); flat(h, -42, 38, 42, 74, 48, '#c9d1da', 3);
      sign(h, E.f, 0, 49, 60, 14, 'HOSPITAL', { o: 0 }); sign(h, F.f, 0, 156, 84, 14, 'HOSPITAL', { o: 0 });
      h.bx(50, 46, 40, 110, 50, 96, '#e9e6df', { k: 'r' }); for (const [x, z] of [[54, 92], [106, 92]]) h.b(x, 1, z, 4, 45, 4, '#c9d1da'); const Am = faces(h, 50, 40, 110, 96); sign(h, Am.f, 0, 46, 50, 4, 'EMERGENCY', { o: .2, nb: 1 });
      h.bx(52, 1, 50, 108, 1.4, 92, '#d8302a', { d: 1 });
      h.bx(-14, 172, 40, 14, 200, 44, '#ffffff'); h.bx(-4, 176, 44, 4, 196, 46, '#e8302a', { k: 'g' }); h.bx(-14, 182, 44, 14, 190, 46, '#e8302a', { k: 'g' });
      flat(h, -112, -86, 112, 40, 172, '#8a8c90', 5, wl); h.cy(40, 174, -30, 36, 3, '#5d6672', { n: 12 }); h.to(40, 177.2, -30, 28, 1.5, '#ffd23f', { ts: 16 });
      h.b(40, 177.2, -30, 4, .6, 26, '#ffffff'); h.b(33, 177.2, -30, 3, .6, 22, '#ffffff'); h.b(47, 177.2, -30, 3, .6, 22, '#ffffff');
      ac(h, -80, 177, -60); ac(h, -50, 177, -60); h.ud.light = { y: 60, col: '#eaffff', r: 170 };
    };
    M.b_parkgarage = (h, m, R) => {   // a parking garage: open concrete decks on pillars, a ramp, a stair tower with a P sign
      pad(h, '#6f7378', 1); const c = '#a7a39b', ac2 = m;
      for (const y of [58, 118, 172]) { h.bx(-98, y, -98, 98, y + 6, 98, c); const D = faces(h, -98, -98, 98, 98); for (const s of ['f', 'b', 'l', 'r']) D[s].b(-98, y + 6, 98, y + 16, 0, 2, s === 'f' && y === 172 ? ac2 : sh(c, -.08)); D.f.b(-98, y + 1, 98, y + 4, 0, 1, ac2, { d: 1 }); }
      for (const x of [-94, -30, 30, 94]) for (const z of [-94, -10, 94]) h.b(x, 1, z, 6, 171, 6, sh(c, -.12));
      h.rb(76, 30, 2, 36, 4, 120, '#8a8c90', { rx: -.48 }); h.rb(76, 90, 2, 36, 4, 120, '#8a8c90', { rx: .48, d: 1 });
      for (const y of [1, 64, 124, 178]) { const L = h.L ? [] : [-74, -40, -6, 28]; for (const x of L) { h.bx(x - 17, y + .1, -80, x - 16, y + .5, -36, '#eeeae2'); h.bx(x - 17, y + .1, 30, x - 16, y + .5, 76, '#eeeae2'); } }
      const T = blk(h, -98, 1, -98, -64, 196, -64, '#8a8c90'); sign(h, T.f, 0, 150, 26, 26, 'P', { o: 0 }); sign(h, T.l, 0, 150, 26, 26, 'P', { o: 0 }); flat(h, -98, -98, -64, -64, 196, '#5d6672', 3);
      const F = faces(h, -98, -98, 98, 98); sign(h, F.f, -40, 41, 60, 14, 'PARKING', { o: 1 });
      h.b(-10, 1, 98, 4, 12, 4, '#f2c230'); h.rb(4, 12, 98, 30, 2, 2, '#e84a3c', { d: 1 }); h.b(-10, 12, 98, 6, 6, 6, '#33363d', { d: 1 });
      for (const y of [58, 118]) for (const x of [-60, 0, 60]) h.b(x, y - 2, 0, 10, 2, 3, K.lamp, { k: 'g', d: 1 });
      const S = []; for (const y of [1, 64, 124]) { for (const x of [-74, -40, -6, 28]) S.push({ x: x - 17 + 17, z: -58, a: 0, y }); for (const x of [-74, -40, 28]) S.push({ x: x, z: 53, a: PI, y }); }
      h.ud.carSlots = S.map(s => ({ x: s.x, z: s.z, a: s.a, y: s.y }));
      h.ud.light = { y: 50, col: '#fff3d6', r: 150 };
    };
    M.b_greenhouse = (h, m, R) => {   // a glass greenhouse on a low brick wall, full of plants in rows
      pad(h, '#6a7a44', 1); const fr = '#e9f2e6', F = faces(h, -72, -52, 72, 48);
      h.bx(-72, 1, -52, 72, 14, 48, K.brick); h.bx(-72, 14, -52, 72, 42, 48, '#9fd8c0', { k: 'w' }); gable(h, -76, -56, 76, 52, 42, 24, '#7fc0a8', '#9fd8c0', 'x', 1);
      for (let x = -72; x <= 72; x += 24) { h.b(x, 14, 48, 2, 28, 2, fr); h.b(x, 14, -52, 2, 28, 2, fr); h.ln([x, 42, 50], [x, 66, -2], 1, fr, { d: 1 }); h.ln([x, 42, -54], [x, 66, -2], 1, fr, { d: 1 }); }
      h.bx(-76, 65, -4, 76, 67, 0, fr); h.bx(-72, 41, -52, 72, 43, 48, fr, { d: 1 }); for (const z of [-30, 0, 26]) { h.b(-72, 14, z, 2, 28, 2, fr, { d: 1 }); h.b(72, 14, z, 2, 28, 2, fr, { d: 1 }); }
      for (const z of [-30, 16]) { h.b(0, 1, z, 120, 10, 14, '#6e4a2c'); for (let i = 0; i < (h.L ? 3 : 9); i++) { const x = -54 + i * (h.L ? 54 : 13.5); h.sp(x, 16, z, 6.5, i % 3 ? K.leaf : '#5fae48', { k: 'f' }); h.sp(x + 3, 22, z + 2, 2.2, ['#ff6b8b', '#ffd34d', '#d8402e'][i % 3], { d: 1 }); } }
      F.f.q(-12, 1, 12, 38, .2, '#2b2d33'); door(h, F.f, 0, 20, 36, '#cfefe0', 'glass', fr); sign(h, F.f, 0, 44, 60, 11, 'GREENHOUSE', { o: 1 });
      for (const x of [-56, 56]) { h.cy(x, 1, 58, 7, 9, '#c0623a', { r2: 8, n: 8 }); h.sp(x, 14, 58, 7, K.leaf, { k: 'f' }); }
      h.cy(80 > h.W / 2 ? 66 : 70, 1, -40, 8, 26, '#3f6e8a', { n: 8, d: 1 }); h.ud.light = { y: 30, col: '#d8ffd0', r: 100 };
    };

    /* ===== fun ===== */
    M.b_court = (h, m, R) => {   // a basketball court: a blue court with orange keys, white lines, two hoops facing each other
      const W = h.W / 2, D = h.D / 2; h.bx(-W, 0, -D, W, 1.5, D, '#3f6e5a');
      h.bx(-W + 8, 1.5, -D + 8, W - 8, 2, D - 8, '#2e6fb5'); h.bx(-W + 8, 2, -18, -W + 46, 2.2, 18, '#e8742c'); h.bx(W - 46, 2, -18, W - 8, 2.2, 18, '#e8742c');
      const ln = (x0, z0, x1, z1) => h.bx(x0, 2, z0, x1, 2.5, z1, '#ffffff');
      ln(-W + 8, -D + 8, W - 8, -D + 10); ln(-W + 8, D - 10, W - 8, D - 8); ln(-W + 8, -D + 8, -W + 10, D - 8); ln(W - 10, -D + 8, W - 8, D - 8); ln(-1, -D + 8, 1, D - 8);
      h.to(0, 2.2, 0, 16, 1, '#ffffff', { ts: 16 }); h.cy(0, 2, 0, 6, .4, '#e8742c', { n: 12, d: 1 });
      for (const s of [-1, 1]) { ln(s * (W - 46) - 1, -18, s * (W - 46) + 1, 18); h.to(s * (W - 46), 2.2, 0, 14, 1, '#ffffff', { arc: PI, ry: s > 0 ? -P2 : P2, ts: 10, d: 1 }); h.to(s * (W - 20), 2.2, 0, 44, 1, '#ffffff', { arc: PI, ry: s > 0 ? -P2 : P2, ts: 14, d: 1 }); }
      for (const s of [-1, 1]) { const x = s * (W - 4); h.b(x, 0, 0, 5, 54, 5, '#33363d'); h.bx(x, 50, -2, x - s * 12, 53, 2, '#33363d'); h.b(x - s * 12, 46, 0, 2, 22, 34, '#ffffff'); h.b(x - s * 13, 48, 0, 1, 8, 12, '#e84a3c', { d: 1 });
        h.to(x - s * 20, 50, 0, 6, .8, '#ff6a1a', { ts: 12 }); h.cy(x - s * 20, 42, 0, 4.5, 8, '#f4f0e8', { r2: 6, n: 8, open: 1, d: 1 }); }
      for (const x of [-50, 0, 50]) bench(h, x, D - 4, PI, '#e84a3c'); h.b(0, 0, -D + 3, 150, 6, 2, '#33363d', { d: 1 });
      for (const [x, z] of [[-W + 3, -D + 3], [W - 3, -D + 3]]) lampPost(h, x, z, 70, '#fffbe0');
      h.ud.light = { y: 60, col: '#fffbe0', r: 140 };
    };
    M.b_pool = (h, m, R) => {   // a swimming pool: a tiled deck, blue water, a ladder, a diving board, two loungers and an umbrella
      const W = h.W / 2, D = h.D / 2, dk = '#e8dcc0', x0 = -60, x1 = 48, z0 = -40, z1 = 30;
      h.bx(-W, 0, -D, W, 6, z0, dk); h.bx(-W, 0, z1, W, 6, D, dk); h.bx(-W, 0, z0, x0, 6, z1, dk); h.bx(x1, 0, z0, W, 6, z1, dk);
      h.bx(x0, 0, z0, x1, 1, z1, '#4fc3e8'); const P = faces(h, x0, z0, x1, z1); for (const s of ['f', 'b', 'l', 'r']) { const G = P[s]; G.q(-G.hw, 1, G.hw, 6, -.1, '#7fd8f0'); }
      h.bx(x0, 4.5, z0, x1, 6.4, z0 + 1, '#2a8fc8', { d: 1 }); h.part('water'); h.bx(x0, 1, z0, x1, 4.6, z1, '#3fb4e6', { k: 'q' }); h.part();
      for (const x of [-40, 0, 30]) h.b(x, 3, z0 + .5, 6, 1, .6, '#bff4ff', { k: 'g', d: 1 });
      for (const [a, b] of [[x0 - 2, z0], [x1, z0], [x0 - 2, z1 - 2], [x1, z1 - 2]]) h.bx(a, 6, b, a + 2, 7, b + 2, '#ffffff', { d: 1 });
      h.ln([30, 6, z1 + 2], [30, 16, z1 - 2], 1, K.chrome, { n: 5 }); h.ln([38, 6, z1 + 2], [38, 16, z1 - 2], 1, K.chrome, { n: 5 }); h.b(34, 10, z1 - 1, 9, .8, 1, K.chrome, { d: 1 });
      h.b(-74, 6, -4, 16, 6, 8, '#3d7fd6'); h.b(-62, 11, -4, 30, 1.4, 7, '#ffffff');
      for (const x of [56, 70]) h.at(x, 6, -10, 0, () => { h.b(0, 3, 0, 9, 2, 26, '#ffffff'); h.rb(0, 8, -11, 9, 2, 10, '#ffffff', { rx: -.7 }); h.b(0, 5, -2, 8, 1, 18, '#3d7fd6', { d: 1 }); });
      h.cy(-60, 6, 42, 1, 34, K.steel, { n: 5 }); h.cy(-60, 34, 42, 16, 7, '#e84a3c', { r2: 1, n: 8, k: 'r' }); h.b(64, 6, 40, 20, 1, 10, '#ffffff', { d: 1 });
      h.ud.light = { y: 20, col: '#bff4ff', r: 90 };
      h.anim = (P2_, t) => { if (P2_.water) P2_.water.position.y = Math.sin(t * 1.5) * .3; };
    };
    M.b_infinity = (h, m, R) => {   // an infinity pool on a stone terrace: the water runs to a glass edge, loungers, topiaries and light strips
      const W = h.W / 2, D = h.D / 2, st = '#e8e2d6', x0 = -100, x1 = 70, z0 = -36, z1 = 60;
      h.bx(-W, 0, -D, W, 16, z0, st); h.bx(-W, 0, z0, x0, 16, D, st); h.bx(x1, 0, z0, W, 16, D, st); h.bx(x0, 0, z1, x1, 14, D, '#d6c7a8');
      h.bx(x0, 0, z0, x1, 4, z1, '#2a9fd8'); const P = faces(h, x0, z0, x1, z1); for (const s of ['b', 'l', 'r']) { const G = P[s]; G.q(-G.hw, 4, G.hw, 16, -.1, '#5fd0f0'); }
      h.part('water'); h.bx(x0, 4, z0, x1, 15, z1, '#2fb0ee', { k: 'q' }); h.part(); h.bx(x0, 4, z1 - .5, x1, 15.4, z1 + .5, '#bff4ff', { k: 'w' });
      h.bx(x0, 13, z1, x1, 14, z1 + 2, '#bff4ff', { k: 'g' }); for (const x of [-70, -30, 10, 50]) h.b(x, 8, z0 + .3, 10, 1.4, .6, '#bff4ff', { k: 'g', d: 1 });
      h.bx(-W, 16, -D, W, 30, -D + 2, '#bff4ff', { k: 'w' }); h.bx(-W, 30, -D, W, 32, -D + 2, K.chrome, { d: 1 });
      for (let i = 0; i < 4; i++) h.at(-90 + i * 26, 16, -50, 0, () => { h.b(0, 3, 0, 10, 2, 22, '#ffffff'); h.rb(0, 8, -10, 10, 2, 9, '#ffffff', { rx: -.7 }); h.b(0, 5, -1, 9, 1, 16, i % 2 ? '#1d8c8c' : '#e9e6df', { d: 1 }); });
      h.cy(30, 16, -52, 1, 32, K.steel, { n: 5 }); h.cy(30, 40, -52, 16, 7, '#f6f2ea', { r2: 1, n: 8, k: 'r' });
      for (const [x, z] of [[-110, -54], [-110, 50], [100, -54], [100, 50]]) { h.b(x, 16, z, 12, 8, 12, '#c9c2b4'); h.sp(x, 30, z, 7, K.leafD, { k: 'f', q: 1 }); h.sp(x, 42, z, 4.5, K.leafD, { k: 'f', q: 1, d: 1 }); }
      h.at(90, 16, 0, 0, () => { h.b(0, 0, 0, 24, 2, 40, '#8a6a4a'); for (const z of [-15, 15]) h.b(0, 2, z, 18, 6, 8, '#e9e6df', { d: 1 }); });
      for (let i = 0; i < 5; i++) h.b(-80 + i * 40, 0, D - 1, 8, 2, 1, '#fff3d6', { k: 'g', d: 1 });
      h.bx(-12, 0, D - 4, 12, 14, D, '#d6c7a8', { d: 1 }); h.ud.light = { y: 30, col: '#bff4ff', r: 150 };
      h.anim = (P2_, t) => { if (P2_.water) P2_.water.position.y = Math.sin(t * 1.2) * .3; };
    };
    M.b_park = (h, m, R) => {   // a town park: lawns, crossing paths, a little fountain, trees, benches and lamps
      const W = h.W / 2, D = h.D / 2; h.bx(-W, 0, -D, W, 1.2, D, '#5d9a45');
      h.bx(-8, 1.2, -D, 8, 1.6, D, '#d6c7a8'); h.bx(-W, 1.2, -8, W, 1.6, 8, '#d6c7a8'); h.to(0, 1.4, 0, 40, 5, '#d6c7a8', { ts: 16, rs: 3, fy: .06, keep: 1 });
      h.cy(0, 1.2, 0, 22, 6, K.stone, { n: 12 }); h.part('water'); h.cy(0, 1.2, 0, 19, 5.4, '#3fb4e6', { n: 12, k: 'q' }); h.cy(0, 6, 0, 2, 12, '#bfe8ff', { r2: .5, n: 6, k: 'q' }); h.part(); h.cy(0, 6, 0, 3, 8, K.stoneD, { n: 6 }); h.cy(0, 14, 0, 7, 2, K.stone, { n: 8 });
      for (const [x, z, k] of [[-66, -66, 'oak'], [66, -66, 'pine'], [-66, 66, 'oak'], [66, 66, 'oak'], [-30, -76, 'pine'], [76, 26, 'oak'], [-80, 20, 'pine']]) tree(h, x, z, 1.3, k);
      bench(h, -30, 16, 0, K.woodL); bench(h, 30, -16, PI, K.woodL); bench(h, 16, 30, -P2, K.woodL); bench(h, -16, -30, P2, K.woodL);
      for (const [x, z] of [[-14, 60], [14, -60], [60, 14], [-60, -14]]) lampPost(h, x, z, 34);
      for (const [x, z, c] of [[-40, 40, '#ff6b8b'], [40, -40, '#ffd34d'], [40, 40, '#b07aff']]) { h.cy(x, 1.2, z, 10, 2, K.soil, { n: 8 }); for (let i = 0; i < 5; i++) h.sp(x + Math.cos(i) * 6, 5, z + Math.sin(i * 2) * 6, 2.4, c, { d: 1 }); }
      h.b(-14, 1, D - 2, 4, 26, 4, K.black); h.b(14, 1, D - 2, 4, 26, 4, K.black); h.rb(0, 28, D - 2, 32, 4, 3, K.black, { d: 1 });
      h.ud.light = { y: 30, col: '#ffd27a', r: 140 }; h.anim = (P, t) => { if (P.water) { P.water.position.y = Math.sin(t * 2) * .3; } };
    };
    M.b_arcade = (h, m, R) => {   // an arcade: a dark purple box with neon stripes, a big ARCADE sign, pixel invaders and a joystick on the roof
      pad(h, K.asph, 1); const wl = '#3a2a5c', F = blk(h, -72, 1, -58, 72, 54, 34, wl);
      for (const s of ['f', 'l', 'r']) { const G = F[s]; G.q(-G.hw, 44, G.hw, 46, .4, '#ff4fd8', { k: 'g' }); G.q(-G.hw, 8, G.hw, 10, .4, '#3dd9ff', { k: 'g' }); }
      F.f.q(-66, 12, -18, 40, .4, '#ff7ae0', { k: 'g' }); F.f.q(18, 12, 66, 40, .4, '#7ae8ff', { k: 'g' }); for (const u of [-50, -34, 34, 50]) F.f.b(u - 1, 12, u + 1, 40, .4, 1.4, wl, { d: 1 });
      door(h, F.f, 0, 24, 36, '#16101f', 'double', '#ff4fd8'); flat(h, -72, -58, 72, 34, 54, '#2a1f42', 4, '#ff4fd8');
      board(h, 0, 56, 24, 72, 18, 'ARCADE', 0, { fr: '#ff4fd8' }); h.b(-36, 54, 24, 3, 4, 3, K.black); h.b(36, 54, 24, 3, 4, 3, K.black);
      const inv = ['0010000100', '0001111000', '0011011100', '0111111110', '0101111010', '0100000010'];
      for (const s of ['l', 'r']) { const G = F[s]; inv.forEach((row, j) => { for (let i = 0; i < 10; i++) if (row[i] === '1') G.b(-20 + i * 4, 34 - j * 4, -16 + i * 4, 38 - j * 4, 0, 1.2, s === 'l' ? '#7dff8a' : '#ffb23d', { k: 'g', d: j > 3 && h.L ? 1 : 0 }); }); }
      h.cy(30, 56, -20, 10, 5, '#16101f', { n: 10 }); h.ln([30, 61, -20], [34, 70, -17], 2, K.steel, { n: 5 }); h.sp(35, 72, -16, 5.5, '#e84a3c', { q: 1 }); h.cy(10, 56, -30, 5, 4, '#ffd23f', { n: 8, d: 1 });
      for (const [x, z] of [[-60, 46], [60, 46]]) { h.b(x, 1, z, 10, 26, 8, '#16101f'); h.b(x, 16, z + 4.2, 8, 7, .6, '#3dd9ff', { k: 'g' }); }
      h.ud.light = { y: 40, col: '#ff7ae0', r: 120 };
    };
    M.b_gym = (h, m, R) => {   // a gym: a glass front showing treadmills, a GYM sign and a giant dumbbell on the roof
      pad(h, K.asph, 1); const wl = '#4a4f59', F = blk(h, -72, 1, -58, 72, 54, 34, wl);
      F.f.q(-70, 4, 70, 44, .3, '#2b2d33'); F.f.q(-68, 6, -16, 42, .6, K.WC, { k: 'g' }); F.f.q(16, 6, 68, 42, .6, K.WC, { k: 'g' }); door(h, F.f, 0, 24, 38, '#2b2d33', 'double');
      for (const x of [-56, -38, 30, 52]) { h.b(x, 1, 26, 12, 6, 14, '#16171b'); h.b(x, 6, 20, 12, 10, 2, '#33363d', { d: 1 }); }
      F.f.b(-72, 44, 72, 54, 0, 1.2, m); for (const s of ['l', 'r']) F[s].b(-F[s].hw, 44, F[s].hw, 54, 0, 1.2, m);
      sign(h, F.f, 0, 45, 40, 9, 'GYM', { o: 1.3 }); sign(h, F.l, 0, 20, 50, 12, 'FITNESS', { o: 0 }); wins(h, F.r, -40, 40, 3, 16, 14, 20, 'cool', wl, R);
      flat(h, -72, -58, 72, 34, 54, '#33363d', 3, m);
      h.cy(0, 66, -14, 2.4, 84, K.steel, { ax: 'x', n: 6 }); for (const s of [-1, 1]) { h.cy(s * 32, 66, -14, 10, 8, '#16171b', { ax: 'x', n: 10 }); h.cy(s * 40, 66, -14, 8, 6, m, { ax: 'x', n: 10 }); }
      h.b(-20, 56, -14, 4, 8, 4, K.black); h.b(20, 56, -14, 4, 8, 4, K.black);
      h.ud.light = { y: 40, col: '#eaffff', r: 120 };
    };
    M.b_theater = (h, m, R) => {   // a movie theater: a marquee ringed with bulbs, a CINEMA blade sign, poster cases, a ticket booth
      pad(h, K.asph, 1); const F = blk(h, -102, 1, -84, 102, 112, 30, m), tr = '#ffd25a';
      for (let i = 0; i < 4; i++) h.bx(-60 + i * 10, 112, -84 + i * 6, 60 - i * 10, 116 + i * 2, 20, sh(m, -.1 - i * .03));
      F.f.b(-102, 98, 102, 104, 0, 2, tr); for (const u of [-80, -40, 40, 80]) F.f.b(u - 4, 1, u + 4, 98, 0, 3, sh(m, .12));
      h.bx(-60, 54, 30, 60, 76, 58, '#16101f'); const Mq = faces(h, -60, 30, 60, 58);
      sign(h, Mq.f, 0, 64, 100, 10, 'THEATER', { o: .2, nb: 1 }); sign(h, Mq.f, 0, 56, 70, 7, 'NOW SHOWING', { o: .2, nb: 1 }); sign(h, Mq.l, 0, 58, 22, 14, 'TICKETS', { o: .2, nb: 1 }); sign(h, Mq.r, 0, 58, 22, 14, 'TICKETS', { o: .2, nb: 1 });
      for (let i = 0; i < (h.L ? 0 : 20); i++) { h.b(-58 + i * 6.1, 75, 58, 2, 2, 1.4, '#fff1a8', { k: 'g' }); h.b(-58 + i * 6.1, 53.5, 58, 2, 2, 1.4, '#fff1a8', { k: 'g' }); }
      h.bx(-60, 52, 30, 60, 54, 58, tr, { k: 'g' }); h.bx(-61, 76, 29, 61, 78, 59, tr, { k: 'r' });
      h.bx(-8, 76, 26, 8, 124, 34, '#5a1018'); const Bl = faces(h, -8, 26, 8, 34); sign(h, Bl.f, 0, 80, 12, 42, 'CINEMA', { v: 1, o: 0, nb: 1 }); sign(h, Bl.l, 0, 80, 6, 42, 'CINEMA', { v: 1, o: 0, nb: 1 }); sign(h, Bl.r, 0, 80, 6, 42, 'CINEMA', { v: 1, o: 0, nb: 1 });
      F.f.q(-36, 1, 36, 46, .3, '#2b2d33'); for (const u of [-24, 0, 24]) door(h, F.f, u, 18, 40, '#5a1018', 'glass', tr);
      for (const u of [-66, 66]) { F.f.b(u - 12, 14, u + 12, 46, 0, 2, tr); F.f.q(u - 10, 16, u + 10, 44, 2.2, ['#ff6f8a', '#3dd9ff'][u > 0 ? 1 : 0], { k: 'g' }); }
      h.b(80, 1, 50, 16, 26, 14, '#5a1018', { d: 1 }); h.b(80, 12, 57.2, 10, 8, .6, K.WL, { k: 'g', d: 1 }); h.cy(80, 27, 50, 10, 6, tr, { r2: 2, n: 8, d: 1 });
      wins(h, F.l, -60, 60, 3, 70, 12, 18, 'dark', tr, R); wins(h, F.r, -60, 60, 3, 70, 12, 18, 'dark', tr, R);
      h.ud.light = { y: 60, col: '#ffe27a', r: 150 };
    };

    /* ===== civic ===== */
    M.b_hotel = (h, m, R) => {   // a five-storey hotel: a canopy over the door, a HOTEL blade sign, balconies and a glowing crown
      pad(h, '#9d9890', 1); const F = blk(h, -82, 1, -78, 82, 282, 42, m), tr = '#f4f0e8';
      const P = blk(h, -96, 1, -84, 96, 56, 56, sh(m, -.15)); flat(h, -96, -84, 96, 56, 56, '#5d6672', 4, tr);
      P.f.q(-60, 4, 60, 44, .4, K.WL, { k: 'g' }); for (let u = -50; u < 60; u += 20) P.f.b(u - 1, 4, u + 1, 44, .4, 1.6, tr, { d: 1 }); door(h, P.f, 0, 26, 40, '#c9a24a', 'double', tr);
      h.bx(-24, 44, 56, 24, 48, 84, '#1f2a4a'); for (const x of [-22, 22]) h.cy(x, 1, 82, 1.4, 44, K.gold, { n: 5 }); const Cn = faces(h, -24, 56, 24, 84); sign(h, Cn.f, 0, 44.5, 34, 3.4, 'HOTEL', { o: .2, nb: 1 });
      h.bx(-12, 1, 56, 12, 1.4, 100, '#c0262d', { d: 1 });
      for (let f = 1; f < 5; f++) { const y = f * 56 + 8; wins(h, F.f, -80, 80, 6, y, 14, 28, 'lit', tr, R); wins(h, F.b, -80, 80, 6, y, 14, 28, 'lit', tr, R); wins(h, F.l, -58, 58, 4, y, 14, 28, 'lit', tr, R); wins(h, F.r, -58, 58, 4, y, 14, 28, 'lit', tr, R);
        h.bx(-82, f * 56 - 2, -79, 82, f * 56 + 1, 43, tr, { d: 1 }); for (const x of [-54, 0, 54]) { h.bx(x - 16, y - 6, 42, x + 16, y - 4, 52, tr, { d: 1 }); h.bx(x - 16, y - 4, 51, x + 16, y + 5, 52, '#bff4ff', { k: 'w', d: 1 }); } }
      h.bx(-84, 282, -80, 84, 290, 44, tr); h.bx(-84, 286, 44, 84, 288, 45, '#ffd25a', { k: 'g' }); flat(h, -80, -76, 80, 40, 290, '#5d6672', 4, tr);
      h.bx(82, 120, 20, 90, 260, 30, '#1f2a4a'); const Bl = faces(h, 82, 20, 90, 30); sign(h, Bl.r, 0, 130, 10, 120, 'HOTEL', { v: 1, o: 0, nb: 1 }); sign(h, Bl.f, 0, 130, 8, 120, 'HOTEL', { v: 1, o: 0, nb: 1 });
      h.b(-40, 292, -30, 30, 18, 24, '#8a8c90'); h.cy(40, 292, -20, 1.4, 40, K.steel, { n: 5, d: 1 }); h.sp(40, 333, -20, 2, '#ff3d3d', { k: 'g' });
      for (const [x, z] of [[-90, 70], [90, 70]]) { h.b(x, 1, z, 10, 8, 10, K.stone); h.sp(x, 16, z, 7, K.leafD, { k: 'f', q: 1 }); }
      h.ud.light = { y: 60, col: '#ffe2a0', r: 150 };
    };
    M.b_museum = (h, m, R) => {   // a classical museum: wide steps, a row of columns, MUSEUM on the frieze, a pediment, banners
      pad(h, '#c9c2b4', 1); const st = m, wl = sh(st, -.06);
      h.bx(-108, 1, -86, 108, 12, 64, sh(st, -.12)); h.bx(-80, 1, 64, 80, 5, 84, sh(st, -.12)); h.bx(-80, 5, 64, 80, 9, 76, sh(st, -.08)); h.bx(-80, 9, 64, 80, 12, 70, sh(st, -.04));
      const F = blk(h, -100, 12, -82, 100, 92, 30, wl); for (const s of ['l', 'r', 'b']) { const G = F[s]; for (let u = -G.hw + 20; u < G.hw - 10; u += 30) G.b(u - 3, 12, u + 3, 92, 0, 2, st, { d: 1 }); }
      for (let i = 0; i < 6; i++) { const x = -80 + i * 32; h.cy(x, 12, 54, 5, 76, st, { n: 10 }); h.b(x, 12, 54, 12, 3, 12, sh(st, -.1), { d: 1 }); h.b(x, 85, 54, 12, 3, 12, sh(st, -.1), { d: 1 }); }
      h.bx(-104, 88, -86, 104, 104, 64, st); const E = faces(h, -104, -86, 104, 64); sign(h, E.f, 0, 90, 90, 12, 'MUSEUM', { o: .2, fr: sh(st, -.25) });
      gable(h, -106, -88, 106, 66, 104, 26, '#8a8f96', st, 'z'); h.oq([[-40, 108, 66.4], [40, 108, 66.4], [0, 124, 66.4]], sh(st, -.18), [0, 110, 0], { d: 1 });
      F.f.q(-20, 12, 20, 60, .3, '#3a3328'); door(h, F.f, 0, 28, 52, '#6e4a2c', 'panel', st); wins(h, F.f, -96, -30, 2, 30, 14, 34, 'lit', st, R); wins(h, F.f, 30, 96, 2, 30, 14, 34, 'lit', st, R);
      for (const [x, c] of [[-64, '#c0262d'], [-32, '#1f2a4a'], [32, '#1f2a4a'], [64, '#c0262d']]) { h.bx(x - 8, 40, 53, x + 8, 82, 54, c, { d: 1 }); h.sp(x, 66, 54.5, 4, K.gold, { oct: 1, d: 1 }); }
      for (const x of [-94, 94]) { h.b(x, 1, 74, 14, 10, 14, sh(st, -.1)); h.sp(x, 18, 74, 6, K.gold, { q: 1 }); }
      h.ud.light = { y: 60, col: '#ffe2a0', r: 150 };
    };
    M.b_townhall = (h, m, R) => {   // a brick town hall: a white portico, TOWN HALL on the frieze, a clock tower with a dome and a flag
      pad(h, '#c9c2b4', 1); const br = m, tr = '#f4f0e8', rf = '#3e5a4a';
      const F = blk(h, -104, 1, -80, 104, 92, 40, br); for (const s of ['f', 'b', 'l', 'r']) { const G = F[s]; G.b(-G.hw, 1, G.hw, 8, 0, 1.5, K.stone); G.b(-G.hw, 44, G.hw, 47, 0, 1.4, tr, { d: 1 }); G.b(-G.hw, 88, G.hw, 92, 0, 2, tr); }
      hip(h, -108, -84, 108, 44, 92, 22, rf);
      h.bx(-48, 1, 40, 48, 8, 76, K.stone); h.bx(-48, 1, 76, 48, 4, 92, sh(K.stone, -.1)); for (let i = 0; i < 4; i++) h.cy(-36 + i * 24, 8, 68, 4, 66, tr, { n: 10 });
      h.bx(-52, 74, 40, 52, 86, 74, tr); const E = faces(h, -52, 40, 52, 74); sign(h, E.f, 0, 75.5, 80, 9, 'TOWN HALL', { o: .2, fr: tr }); gable(h, -54, 40, 54, 76, 86, 18, rf, tr, 'x');
      door(h, F.f, 0, 26, 44, '#5b3a22', 'panel', tr); wins(h, F.f, -100, -54, 2, 16, 14, 26, 'lit', tr, R); wins(h, F.f, 54, 100, 2, 16, 14, 26, 'lit', tr, R); wins(h, F.f, -100, 100, 6, 56, 14, 24, 'lit', tr, R);
      for (const s of ['l', 'r', 'b']) { wins(h, F[s], -F[s].hw + 6, F[s].hw - 6, s === 'b' ? 6 : 4, 16, 14, 26, 'lit', tr, R); wins(h, F[s], -F[s].hw + 6, F[s].hw - 6, s === 'b' ? 6 : 4, 56, 14, 24, 'lit', tr, R); }
      const T = blk(h, -20, 92, -40, 20, 120, 0, tr); for (const s of ['f', 'b', 'l', 'r']) { T[s].q(-11, 96, 11, 118, .5, '#ffffff', { k: 'k', uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); }
      h.bx(-23, 120, -43, 23, 124, 3, tr); h.sp(0, 124, -20, 15, '#4a7a6a', { hemi: 1, k: 'r' }); h.cy(0, 138, -20, 2.4, 4, K.gold, { n: 6 });
      h.part('hands', [0, 107, 1]); h.b(0, 0, 0, 1.6, 9, 1, K.ink); h.part(); h.part('hands2', [0, 107, 1.6]); h.b(0, 0, 0, 2, 6, 1, K.ink); h.part();
      h.cy(0, 140, -20, 1, 16, K.steel, { n: 5 }); h.part('flag', [1, 146, -20]); h.b(8, 0, 0, 16, 10, .8, '#2e6fb5'); h.b(8, 3.5, 0, 16, 3, 1, '#ffffff', { d: 1 }); h.part();
      for (const x of [-80, 80]) { h.b(x, 1, 64, 14, 8, 14, K.stone); h.sp(x, 14, 64, 7, K.leafD, { k: 'f', q: 1 }); }
      h.ud.light = { y: 60, col: '#ffe2a0', r: 160 };
      h.anim = (P, t) => { const d = new Date(), mi = d.getMinutes() + d.getSeconds() / 60, hr = (d.getHours() % 12) + mi / 60;
        if (P.hands) P.hands.rotation.z = -mi / 60 * T2; if (P.hands2) P.hands2.rotation.z = -hr / 12 * T2;
        if (P.flag) { P.flag.rotation.y = Math.sin(t * 2) * .3; P.flag.scale.x = .9 + Math.sin(t * 5) * .1; } };
    };
    M.b_helipad = (h, m, R) => {   // a helipad: a raised octagon, a yellow ring, a white H, edge lights and a windsock
      const W = h.W / 2; h.cy(0, 0, 0, W * 1.04, 10, '#4a4f59', { n: 8, ry: PI / 8 }); h.cy(0, 10, 0, W * .98, .6, '#33363d', { n: 8, ry: PI / 8 });
      h.to(0, 10.6, 0, 44, 2, '#ffd23f', { ts: 20 }); h.b(-14, 10.6, 0, 6, .8, 40, '#ffffff'); h.b(14, 10.6, 0, 6, .8, 40, '#ffffff'); h.b(0, 10.6, 0, 22, .8, 6, '#ffffff');
      for (let i = 0; i < 8; i++) { const a = i / 8 * T2 + PI / 8; h.cy(Math.cos(a) * W * .9, 10.6, Math.sin(a) * W * .9, 2, 2.4, i % 2 ? '#7dff8a' : '#ffd23f', { n: 6, k: 'g' }); }
      h.bx(-14, 0, W * .88, 14, 4, W, '#5d6672'); h.bx(-14, 4, W * .84, 14, 8, W * .96, '#5d6672', { d: 1 });
      h.cy(W - 18, 10.6, -W + 18, 1, 28, K.steel, { n: 5 }); h.part('sock', [W - 18, 36, -W + 18]); h.cy(7, 0, 0, 3.2, 14, '#ff6a1a', { r2: 2, ax: 'x', n: 8 }); h.cy(3, 0, 0, 3.3, 3, '#ffffff', { ax: 'x', n: 8, d: 1 }); h.part();
      h.ud.carSlots = [{ x: 0, z: 0, a: 0, y: 10.6 }]; h.ud.light = { y: 14, col: '#ffd23f', r: 90 };
      h.anim = (P, t) => { if (P.sock) P.sock.rotation.y = -.6 + Math.sin(t * .7) * .5 + Math.sin(t * 2.3) * .1; };
    };
    M.b_office = (h, m, R) => {   // a skyscraper: a glass lobby, a tower of glowing window bands between fins, a setback, a crown and an antenna
      const W = h.W / 2; pad(h, '#9d9890', 1); const st = m;
      const L = blk(h, -W + 4, 1, -W + 4, W - 4, 56, W - 4, '#2b2d33'); for (const s of ['f', 'b', 'l', 'r']) { const G = L[s]; G.q(-G.hw + 4, 4, G.hw - 4, 50, .3, K.WL, { k: 'g' }); }
      door(h, L.f, 0, 26, 40, '#2b2d33', 'double', st); h.bx(-W + 2, 56, -W + 2, W - 2, 62, W - 2, st);
      const T = blk(h, -64, 62, -64, 64, 600, 64, st), n = h.L ? 9 : 18;
      for (let i = 0; i < n; i++) { const y = 66 + i * (534 / n), hh = 534 / n - 8; for (const s of ['f', 'b', 'l', 'r']) T[s].q(-62, y, 62, y + hh, .4, (i * 7 + s.charCodeAt(0)) % 5 === 0 ? K.WL : K.WC, { k: 'g' }); }
      for (const s of ['f', 'b', 'l', 'r']) { const G = T[s]; for (let u = -64; u <= 64; u += 21.3) G.b(u - 1.6, 62, u + 1.6, 600, 0, 3, sh(st, .12), { d: 1 }); }
      const U = blk(h, -48, 600, -48, 48, 670, 48, st); for (let i = 0; i < (h.L ? 1 : 2); i++) { const y = 606 + i * 32; for (const s of ['f', 'b', 'l', 'r']) U[s].q(-46, y, 46, y + 24, .4, K.WC, { k: 'g' }); }
      h.bx(-50, 670, -50, 50, 676, 50, sh(st, .15)); h.bx(-36, 676, -36, 36, 700, 36, sh(st, -.1), { k: 'r' }); for (const s of ['f', 'b', 'l', 'r']) faces(h, -36, -36, 36, 36)[s].q(-30, 690, 30, 694, .3, '#bfe8ff', { k: 'g' });
      h.cy(0, 700, 0, 3, 50, K.steel, { r2: 1, n: 6 }); h.part('beacon', [0, 752, 0]); h.sp(0, 0, 0, 3, '#ff3d3d', { k: 'g' }); h.part(); ac(h, -24, 676, -24); ac(h, 24, 676, 24);
      for (const [x, z] of [[-W + 8, W - 8], [W - 8, W - 8]]) { h.b(x, 1, z, 10, 8, 10, K.stone); h.sp(x, 15, z, 6, K.leafD, { k: 'f', q: 1 }); }
      sign(h, L.f, 0, 46, 40, 8, 'OFFICES', { o: .5, nb: 1 });
      h.ud.light = { y: 60, col: '#eaffff', r: 130 }; h.anim = (P, t) => { if (P.beacon) P.beacon.scale.setScalar(Math.sin(t * 3) > 0 ? 1.2 : .4); };
    };
    M.b_glasstower = (h, m, R) => {   // a glass tower: three octagonal glass drums with glowing rings, fins at the corners and a spire
      const W = h.W / 2; pad(h, '#c9c2b4', 1); const g = m === K.white ? '#2f5f84' : sh(m, -.35), fin = '#dfe6ee';
      h.cy(0, 1, 0, W * .98, 60, '#2b2d33', { n: 8, ry: PI / 8 }); h.cy(0, 1, 0, W * .99, 56, K.WL, { n: 8, ry: PI / 8, open: 1, k: 'g' });
      const segs = [[60, 420, 78], [420, 720, 64], [720, 900, 50]];
      for (const [y0, y1, r] of segs) {
        h.cy(0, y0, 0, r, y1 - y0, g, { n: 8, ry: PI / 8 }); h.cy(0, y1, 0, r + 3, 5, fin, { n: 8, ry: PI / 8, k: 'r' });
        const step = h.L ? 60 : 30; for (let y = y0 + 8; y < y1 - 6; y += step) h.cy(0, y, 0, r + .6, h.L ? 30 : 14, (Math.round(y / 30) % 4) ? K.WC : K.WL, { n: 8, ry: PI / 8, open: 1, k: 'g' });
        for (let i = 0; i < 8; i++) { const a = i / 8 * T2; h.b(Math.cos(a) * (r + 1), y0, Math.sin(a) * (r + 1), 3, y1 - y0, 3, fin, { d: 1 }); }
      }
      h.cy(0, 905, 0, 30, 30, '#bfe8ff', { r2: 8, n: 8, ry: PI / 8, k: 'wr' }); h.cy(0, 905, 0, 4, 70, fin, { r2: .5, n: 6 }); h.part('beacon', [0, 975, 0]); h.sp(0, 0, 0, 3, '#ff3d3d', { k: 'g' }); h.part();
      const F = faces(h, -W, -W, W, W); h.bx(-14, 1, W - 22, 14, 44, W - 10, K.WC, { k: 'w' }); h.bx(-16, 44, W - 24, 16, 48, W - 8, fin); door(h, faces(h, -14, W - 22, 14, W - 10).f, 0, 22, 40, fin, 'double', fin);
      for (const x of [-60, 60]) { h.b(x, 1, W - 12, 14, 6, 14, '#e8e2d6'); h.sp(x, 14, W - 12, 7, K.leafD, { k: 'f', q: 1 }); }
      h.ud.light = { y: 60, col: '#eaffff', r: 140 }; h.anim = (P, t) => { if (P.beacon) P.beacon.scale.setScalar(Math.sin(t * 3 + 1) > 0 ? 1.2 : .4); };
    };
    M.b_watertower = (h, m, R) => {   // a rusty water tower: four braced legs, a round tank with a cone roof, a ladder and a catwalk
      const W = h.W / 2; pad(h, K.dirt, 1); const lg = '#6f7378', tk = m;
      const top = 150, cn = [[-W + 6, -W + 6], [W - 6, -W + 6], [W - 6, W - 6], [-W + 6, W - 6]], ti = [[-22, -22], [22, -22], [22, 22], [-22, 22]];
      for (let i = 0; i < 4; i++) { h.b(cn[i][0], 0, cn[i][1], 8, 4, 8, K.conc); h.ln([cn[i][0], 2, cn[i][1]], [ti[i][0], top, ti[i][1]], 2.2, lg); }
      for (let i = 0; i < 4; i++) { const a = cn[i], b = cn[(i + 1) % 4], ta = ti[i], tb = ti[(i + 1) % 4], lp = (p, q, k) => [p[0] + (q[0] - p[0]) * k, 0, p[1] + (q[1] - p[1]) * k];
        for (const [k0, k1] of [[.05, .5], [.5, .95]]) { const A0 = lp(a, ta, k0), B0 = lp(b, tb, k0), A1 = lp(a, ta, k1), B1 = lp(b, tb, k1); h.ln([A0[0], k0 * top, A0[2]], [B1[0], k1 * top, B1[2]], .8, lg, { d: k0 > .1 ? 1 : 0 }); h.ln([B0[0], k0 * top, B0[2]], [A1[0], k1 * top, A1[2]], .8, lg, { d: 1 }); h.ln([A1[0], k1 * top, A1[2]], [B1[0], k1 * top, B1[2]], .9, lg); } }
      h.cy(0, top, 0, 36, 4, lg, { n: 12 }); h.to(0, top + 10, 0, 38, .6, lg, { ts: 16, d: 1 }); for (let i = 0; i < (h.L ? 0 : 8); i++) { const a = i / 8 * T2; h.b(Math.cos(a) * 38, top + 4, Math.sin(a) * 38, 1, 6, 1, lg); }
      h.cy(0, top + 4, 0, 32, 58, tk, { n: 14 }); for (const y of [top + 18, top + 40]) h.cy(0, y, 0, 32.6, 2, sh(tk, -.2), { n: 14, open: 1, d: 1 });
      h.cy(0, top + 62, 0, 34, 20, sh(tk, -.15), { r2: 2, n: 14, k: 'r' }); h.sp(0, top + 82, 0, 3, sh(tk, -.2), { d: 1 });
      const F = faces(h, -32, -32, 32, 32); sign(h, F.f, 0, top + 26, 26, 10, 'H2O', { o: .2, nb: 1 });
      h.ln([4, 0, W - 12], [4, top, 28], 1, K.metalD, { d: 1 }); h.ln([-4, 0, W - 12], [-4, top, 28], 1, K.metalD, { d: 1 }); for (let k = 1; k < 9; k++) { const t = k / 9; h.b(0, t * top, (W - 12) + (28 - (W - 12)) * t, 8, 1, 1, K.metalD, { d: 1 }); }
      h.sp(0, top + 84, 0, 1.6, '#ff3d3d', { k: 'g' }); h.ud.light = { y: top, col: '#ff6a5a', r: 50 };
    };

    /* ===== protection: chunky cartoon toy defences; the colour variant (a) tints the accent and the glow ===== */
    const PB = '#2b3a55', PG = '#c9d1da', PD = '#1c2233';
    M.p_turret = (h, a) => {   // a foam turret: a drum base and a domed head with a fat foam barrel
      h.cy(0, 0, 0, 9, 4, PD, { n: 8 }); h.cy(0, 4, 0, 7, 9, PB, { r2: 5.5, n: 8 }); h.to(0, 9, 0, 6.6, 1, a, { ts: 8, d: 1 });
      h.part('head', [0, 14, 0]); h.sp(0, 2, 0, 7, PG, { q: 1, sy: .8 }); h.b(0, 0, 0, 12, 4, 10, PB); h.cy(0, 3, 4.5, 2.8, 8, a, { ax: 'z', n: 8 }); h.cy(0, 3, 9, 3.6, 2, '#ff9a3d', { ax: 'z', n: 8 });
      h.sp(-4, 6, 5, 1.6, a, { k: 'g', d: 1 }); h.sp(4, 6, 5, 1.6, a, { k: 'g', d: 1 }); h.b(0, 7, -3, 2, 4, 2, PD, { d: 1 }); h.part();
      h.ud.muzzle = V3(0, 3, 10); h.ud.light = { y: 20, col: a, r: 24 };
    };
    M.p_turret2 = (h, a) => {   // a twin light turret: a platform, a swivel head with two glowing emitters and a little radar dish
      h.b(0, 0, 0, 34, 4, 34, PD); h.b(0, 4, 0, 30, 2, 30, a, { d: 1 }); h.cy(0, 4, 0, 10, 12, PB, { n: 8 });
      h.part('head', [0, 18, 0]); h.b(0, -2, 0, 20, 12, 18, PG); h.b(0, 10, 0, 16, 2, 14, a);
      for (const x of [-7, 7]) { h.cy(x, 4, 10, 3, 14, PB, { ax: 'z', n: 8 }); h.cy(x, 4, 18, 4, 2.4, a, { ax: 'z', n: 8, k: 'g', d: 1 }); }
      h.cy(0, 12, -6, 1, 6, PD, { n: 5, d: 1 }); h.cy(0, 18, -6, 6, 2, PG, { r2: 2, n: 8, rx: -.6, d: 1 }); h.part();
      h.ud.muzzle = V3(0, 4, 20); h.ud.light = { y: 26, col: a, r: 34 };
    };
    M.p_flame = (h, a) => {   // a flame jet post: a striped post with a nozzle head and a stylised cartoon flame (no fire hurts anyone)
      h.cy(0, 0, 0, 8, 3, PD, { n: 8 }); h.cy(0, 3, 0, 4, 14, PB, { n: 8 }); h.to(0, 8, 0, 4.3, .8, a, { ts: 8, d: 1 }); h.to(0, 13, 0, 4.3, .8, a, { ts: 8, d: 1 });
      h.part('head', [0, 17, 0]); h.cy(0, 0, 0, 5, 4, PG, { n: 8 }); h.cy(0, 4, 0, 3, 3, PB, { r2: 2, n: 8 }); h.part('flame', [0, 7, 0], 'head');
      h.cy(0, 0, 0, 3.2, 9, a, { r2: 0, n: 6, k: 'g' }); h.cy(0, 0, 0, 2, 6, '#fff3b0', { r2: 0, n: 5, k: 'g' }); h.part();
      h.ud.muzzle = V3(0, 9, 0); h.ud.light = { y: 26, col: a, r: 28 };
      h.anim = (P, t) => { if (P.flame) { const k = .85 + Math.abs(Math.sin(t * 9)) * .3; P.flame.scale.set(1 + Math.sin(t * 13) * .08, k, 1 + Math.cos(t * 11) * .08); } };
    };
    M.p_barrier = (h, a) => {   // an energy barrier: two emitter posts and a translucent glowing panel between them
      for (const s of [-1, 1]) { h.b(s * 17, 0, 0, 6, 3, 8, PD); h.b(s * 17, 3, 0, 4, 28, 5, PB); h.b(s * 15, 4, 0, 1.4, 26, 2, a, { k: 'g' }); h.sp(s * 17, 32, 0, 2.8, a, { k: 'g' }); }
      h.part('panel', [0, 17, 0]); h.b(0, -13, 0, 28, 26, 1, a, { k: 'a' }); for (const y of [-6, 3]) h.b(0, y, 0, 28, .8, 1.4, sh(a, .5), { k: 'a', d: 1 }); h.part();
      h.ud.light = { y: 16, col: a, r: 30 }; h.anim = (P, t) => { if (P.panel) { P.panel.scale.y = .94 + Math.sin(t * 6) * .06; P.panel.position.x = Math.sin(t * 17) * .2; } };
    };
    M.p_repel = (h, a) => {   // a repeller light: a pole with a big friendly lamp and a spinning ring
      h.cy(0, 0, 0, 7, 3, PD, { n: 8 }); h.cy(0, 3, 0, 1.8, 30, PB, { n: 6 }); h.cy(0, 33, 0, 5, 3, PG, { n: 8 }); h.sp(0, 40, 0, 6, a, { k: 'g', q: 1 }); h.cy(0, 45, 0, 5, 2, PG, { r2: 1, n: 8 });
      h.part('ring', [0, 40, 0]); h.to(0, 0, 0, 9, .8, PG, { ts: 10, d: 1 }); h.sp(9, 0, 0, 1.4, a, { k: 'g' }); h.sp(-9, 0, 0, 1.4, a, { k: 'g' }); h.part();
      h.ud.light = { y: 40, col: a, r: 40 }; h.anim = (P, t) => { if (P.ring) { P.ring.rotation.y = t * 1.5; P.ring.rotation.z = .4; } };
    };
    M.p_sonic = (h, a) => {   // a sonic emitter: a chunky speaker head on a squat base, with pulsing rings
      h.cy(0, 0, 0, 8, 3, PD, { n: 8 }); h.cy(0, 3, 0, 3, 10, PB, { n: 6 }); h.b(0, 13, 0, 16, 14, 10, PG);
      for (const y of [16.5, 23]) { h.cy(0, y, 5, 3.2, 1.2, PB, { ax: 'z', n: 10, d: y < 20 ? 1 : 0 }); h.cy(0, y, 5.8, 1.6, .8, a, { ax: 'z', n: 8, k: 'g' }); }
      h.part('waves', [0, 20, 8]); h.to(0, 0, 0, 5, .5, a, { up: 1, ts: 10, k: 'a' }); h.to(0, 0, 3, 7.5, .5, a, { up: 1, ts: 10, k: 'a', d: 1 }); h.part();
      h.ud.light = { y: 20, col: a, r: 26 }; h.anim = (P, t) => { if (P.waves) { const k = (t * 1.2) % 1; P.waves.scale.setScalar(.6 + k * .7); P.waves.position.z = 8 + k * 3; } };
    };
    M.p_alarm = (h, a) => {   // an alarm light: a stubby post with a rotating beacon dome
      h.b(0, 0, 0, 10, 2, 10, PD); h.cy(0, 2, 0, 2.2, 10, PB, { n: 6 }); h.cy(0, 12, 0, 4.6, 2, PG, { n: 8 }); h.sp(0, 14, 0, 4.4, a, { k: 'a', hemi: 1, sy: 1.3 });
      h.part('spin', [0, 16, 0]); h.b(0, 0, 0, 7, 3, 1.4, '#ffffff', { k: 'g' }); h.part(); h.cy(0, 19.6, 0, 1.6, 1, PG, { n: 6, d: 1 });
      h.ud.light = { y: 16, col: a, r: 24 }; h.anim = (P, t) => { if (P.spin) P.spin.rotation.y = t * 7; };
    };
    M.p_camera = (h, a) => {   // a security camera: a tall pole with a swivel camera and a glowing lens
      h.b(0, 0, 0, 8, 2, 8, PD); h.cy(0, 2, 0, 1.3, 42, PB, { n: 6 }); h.b(0, 40, -1, 3, 3, 4, PB, { d: 1 });
      h.part('head', [0, 44, 0]); h.b(0, 0, 0, 6, 5, 9, PG); h.b(0, 5, 0, 7, 1.2, 10, a, { d: 1 }); h.cy(0, 2.5, 4.9, 2, 1.2, PB, { ax: 'z', n: 8 }); h.cy(0, 2.5, 5.6, 1.3, .5, a, { ax: 'z', n: 8, k: 'g' }); h.sp(2.2, 4, 4.6, .8, '#ff3d3d', { k: 'g', d: 1 }); h.part();
      h.ud.muzzle = V3(0, 2.5, 6); h.ud.light = { y: 44, col: a, r: 16 };
    };
    M.p_tesla = (h, a) => {   // a tesla coil: a stepped base, a coil of rings and a crackling orb on top (the head)
      h.cy(0, 0, 0, 10, 4, PD, { n: 8 }); h.cy(0, 4, 0, 7, 4, PB, { r2: 5, n: 8, d: 1 }); h.cy(0, 8, 0, 3, 34, PG, { r2: 2.2, n: 8 });
      for (let i = 0; i < (h.L ? 2 : 6); i++) h.cy(0, 12 + i * (h.L ? 14 : 5), 0, 4.6 - i * .12, 1.8, i % 2 ? a : '#d9a23c', { n: 6, keep: 1 });
      h.part('head', [0, 46, 0]); h.to(0, 0, 0, 8, 2.2, PG, { ts: 10, rs: 3, d: 1 }); h.sp(0, 4, 0, 4.6, a, { k: 'g', keep: 1 }); h.part('zap', [0, 4, 0], 'head');
      for (let i = 0; i < 3; i++) { const an = i / 3 * T2; h.ln([0, 0, 0], [Math.cos(an) * 10, 3 + i, Math.sin(an) * 10], .5, sh(a, .5), { k: 'a', d: 1 }); } h.part();
      h.ud.muzzle = V3(0, 4, 0); h.ud.light = { y: 50, col: a, r: 40 };
      h.anim = (P, t) => { if (P.zap) { P.zap.rotation.y = t * 5 + Math.sin(t * 23); P.zap.scale.setScalar(.6 + Math.abs(Math.sin(t * 13)) * .6); } };
    };
    M.p_gate = (h, a) => {   // a motorized gate: two posts, a motor box with a warning light, a sliding barred gate (the 'door')
      for (const s of [-1, 1]) { h.b(s * 38, 0, 0, 6, 40, 8, PB); h.b(s * 38, 40, 0, 7, 2, 9, PG); } h.b(-38, 42, 0, 8, 6, 8, PG); h.sp(-38, 50, 0, 2, a, { k: 'g' }); h.bx(-41, 0, -5, 41, 1, 5, PD);
      h.part('door', [0, 0, 0]); h.bx(-35, 3, -1.5, 35, 6, 1.5, a); h.bx(-35, 32, -1.5, 35, 35, 1.5, a); for (let i = 0; i < (h.L ? 4 : 11); i++) { const x = -32 + i * (h.L ? 21.3 : 6.4); h.b(x, 6, 0, 2, 26, 2, PG); }
      h.ln([-33, 6, 0], [33, 32, 0], 1, PG, { d: 1 }); for (let i = 0; i < 6; i++) h.bx(-35 + i * 12, 33, 1.5, -29 + i * 12, 35, 2, i % 2 ? PD : '#ffd23f', { d: 1 }); h.part();
      h.ud.door = true; h.ud.slide = -64;
      h.anim = (P, t, g) => { const d = P.door; if (!d) return; const tg = g.userData.open ? -64 : 0, ud = g.userData, dt = Math.min(.1, Math.max(0, t - (ud._t || t))); ud._t = t; d.position.x += (tg - d.position.x) * Math.min(1, dt * 3); };
    };
    M.p_tower = (h, a) => {   // a watchtower: four legs with braces, a railed platform, a pointed roof in the accent colour, a ladder
      const W = h.W / 2 - 4, wd = '#8a6a4a', wl = '#6e4a2c';
      for (const [x, z] of [[-W, -W], [W, -W], [W, W], [-W, W]]) h.ln([x, 0, z], [x * .8, 80, z * .8], 2.2, wl);
      for (const y of [24, 52]) { const k = 1 - y / 80 * .2; for (const [s, t] of [[1, 0], [0, 1]]) { h.ln([-W * k, y, (t ? -W : W) * k], [W * k, y + 20, (t ? -W : W) * k], 1, wd, { d: 1 }); h.ln([(s ? -W : W) * k, y, -W * k], [(s ? -W : W) * k, y + 20, W * k], 1, wd, { d: 1 }); } }
      h.bx(-W - 2, 80, -W - 2, W + 2, 84, W + 2, wd); for (const s of [-1, 1]) { h.bx(-W - 2, 84, s * (W + 1) - 1, W + 2, 96, s * (W + 1) + 1, wl); h.bx(s * (W + 1) - 1, 84, -W - 2, s * (W + 1) + 1, 96, W + 2, wl); }
      for (const [x, z] of [[-W, -W], [W, -W], [W, W], [-W, W]]) h.b(x, 96, z, 2.4, 14, 2.4, wl, { d: 1 }); hip(h, -W - 6, -W - 6, W + 6, W + 6, 110, 12, a);
      h.ln([-5, 0, W + 8], [-5, 82, W + 1], .8, wl, { d: 1 }); h.ln([5, 0, W + 8], [5, 82, W + 1], .8, wl, { d: 1 }); for (let k = 1; k < 8; k++) h.b(0, k * 10, W + 8 - k, 10, 1, 1, wl, { d: 1 });
      h.sp(W - 4, 92, W - 4, 2, '#ffd27a', { k: 'g' }); h.ud.light = { y: 90, col: '#ffd27a', r: 40 };
    };
    M.p_searchlight = (h, a) => {   // a searchlight tower: a lattice tower with a big swivel lamp on top (the head)
      const W = 14; for (const [x, z] of [[-W, -W], [W, -W], [W, W], [-W, W]]) h.ln([x, 0, z], [x * .45, 60, z * .45], 1.4, PB);
      for (const y of [20, 40]) { const k = 1 - y / 60 * .55; for (const s of [-1, 1]) { h.ln([-W * k, y, s * W * k], [W * k, y, s * W * k], .8, PB, { d: 1 }); h.ln([s * W * k, y, -W * k], [s * W * k, y, W * k], .8, PB, { d: 1 }); } }
      h.b(0, 60, 0, 16, 3, 16, PD); h.b(0, 63, 0, 12, 1, 12, a, { d: 1 });
      h.part('head', [0, 66, 0]); h.b(-6, 0, 0, 2, 10, 4, PG); h.b(6, 0, 0, 2, 10, 4, PG); h.cy(0, 8, 0, 6, 14, PG, { ax: 'z', n: 10 }); h.cy(0, 8, 7.5, 5.2, 1, '#fff7d0', { ax: 'z', n: 10, k: 'g', keep: 1 }); h.cy(0, 8, 7.2, 6.6, 1.4, a, { ax: 'z', n: 10, open: 1, d: 1 }); h.part();
      h.ud.muzzle = V3(0, 8, 9); h.ud.light = { y: 70, col: '#fff7d0', r: 60 };
    };
    M.p_sandbags = (h, a) => {   // a sandbag wall: two rows of chunky bags and a little accent flag
      const sb = ['#c2a878', '#b39a6a', '#cdb486'];
      for (let r = 0; r < 3; r++) for (let i = 0; i < (r === 2 ? 3 : 4); i++) { const x = r === 2 ? -9.3 + i * 9.3 : -14 + i * 9.3 + (r ? 2 : 0); const y = 3.4 + r * 5.6, z = r === 1 ? 1.5 : -1; if (h.L) h.b(x, y - 3.2, z, 9.4, 6.4, 8.4, sb[(i + r) % 3]); else h.sp(x, y, z, 5.4, sb[(i + r) % 3], { sy: .6, sz: .78 }); }
      h.cy(12, 0, -5.5, .6, 22, PD, { n: 4, d: 1 }); h.b(15.5, 16, -5.5, 7, 5, .6, a, { d: 1 });
    };
    M.p_barricade = (h, a) => {   // a barricade: crossed striped boards on a sturdy frame with glowing reflectors
      for (const s of [-1, 1]) { h.ln([s * 16, 0, -4], [s * 16, 20, 0], 1.6, PB); h.ln([s * 16, 0, 4], [s * 16, 20, 0], 1.6, PB); }
      for (const y of [8, 16]) { h.b(0, y, 0, 40, 5, 2, '#f4f0e8'); for (let i = 0; i < 4; i++) h.rb(-15 + i * 10, y + 2.5, 1.2, 4, 5, .6, a, { rz: .6, d: h.L && i % 2 ? 1 : 0 }); }
      for (const s of [-1, 1]) h.sp(s * 16, 22, 0, 2, '#ff9a3d', { k: 'g' });
    };

    /* ===== luxury ===== */
    M.x_statue = (h, g) => {   // a golden statue: a marble plinth and a heroic gold figure
      h.b(0, 0, 0, 36, 5, 36, '#e8e2d6'); h.b(0, 5, 0, 26, 12, 26, '#f1ece4'); h.b(0, 17, 0, 30, 3, 30, '#e8e2d6'); h.b(0, 8, 13.2, 14, 5, .6, g, { d: 1 });
      figure(h, 0, 20, 0, 1.05, g, 'hero'); h.ud.light = { y: 40, col: '#ffe2a0', r: 40 };
    };
    M.x_fountain = (h) => {   // a marble fountain: a wide basin, a column with two tiers and sparkling water jets
      const mb = '#efece6'; h.cy(0, 0, 0, 38, 8, mb, { n: 16 }); h.cy(0, 8, 0, 39, 2, '#d9d4ca', { n: 16, open: 1, d: 1 }); h.cy(0, 0, 0, 6, 30, mb, { r2: 4, n: 10 });
      h.cy(0, 18, 0, 20, 4, mb, { r2: 22, n: 14 }); h.cy(0, 34, 0, 10, 3, mb, { r2: 12, n: 12 }); h.cy(0, 34, 0, 3, 14, mb, { r2: 2, n: 8 }); h.sp(0, 50, 0, 4, '#ffc531', { q: 1 });
      h.part('water'); h.cy(0, 2, 0, 35, 6.4, '#6fd0f0', { n: 16, k: 'q' }); h.cy(0, 21, 0, 19, 1.6, '#6fd0f0', { n: 14, k: 'q' }); h.cy(0, 36.5, 0, 9.4, 1, '#6fd0f0', { n: 12, k: 'q' }); h.part();
      h.part('jets', [0, 0, 0]); for (let i = 0; i < (h.L ? 3 : 6); i++) { const a = i / (h.L ? 3 : 6) * T2; h.ln([Math.cos(a) * 12, 22, Math.sin(a) * 12], [Math.cos(a) * 26, 9, Math.sin(a) * 26], 1.2, '#bfeaff', { k: 'q' }); }
      h.cy(0, 54, 0, 1.6, 6, '#bfeaff', { r2: .4, n: 6, k: 'q' }); h.part();
      h.ud.light = { y: 30, col: '#bfeaff', r: 50 }; h.anim = (P, t) => { if (P.jets) P.jets.scale.y = 1 + Math.sin(t * 6) * .05; if (P.water) P.water.position.y = Math.sin(t * 2) * .25; };
    };
    M.x_aquarium = (h) => {   // an aquarium wall: a black frame round a glass tank with water, gravel, plants and three swimming fish
      const W = h.W / 2; h.b(0, 0, 0, 2 * W - 2, 14, 18, '#1c1e24'); h.b(0, 56, 0, 2 * W - 2, 4, 18, '#1c1e24'); h.b(-W + 2, 14, 0, 4, 42, 18, '#1c1e24'); h.b(W - 2, 14, 0, 4, 42, 18, '#1c1e24');
      h.bx(-W + 4, 14, -7, W - 4, 17, 7, '#e8d6a0'); h.bx(-W + 4, 17, -7, W - 4, 56, 7, '#3fa8e0', { k: 'q' }); h.bx(-W + 4, 17, -8, W - 4, 56, 8, '#ffffff', { k: 'w' });
      h.b(0, 54, 0, 2 * W - 10, 1, 4, '#bff4ff', { k: 'g' }); h.bx(-W + 4, 17, -7.6, W - 4, 56, -7.2, '#2f8fd0', { k: 'g' });
      for (let i = 0; i < 6; i++) { const x = -W + 10 + i * (2 * W - 20) / 5; h.ln([x, 17, 0], [x + 2, 30 + (i % 3) * 6, 1], 1, i % 2 ? '#4f9a3c' : '#2fb3a5', { k: 'f' }); }
      h.sp(-20, 19, 2, 4, '#a7a29a', { d: 1 }); h.sp(22, 18, -2, 3, '#ff8a7a', { oct: 1, d: 1 });
      ['#ff8a3d', '#ffd23f', '#ff6fa8'].forEach((c, i) => { h.part('fish' + i, [0, 26 + i * 9, (i - 1) * 3]); h.sp(0, 0, 0, 2.6, c, { sx: 1.4, sy: .9, sz: .5 }); h.cy(-4, 0, 0, 2, 3, c, { r2: 0, ax: 'x', n: 4 }); h.part(); });
      h.ud.light = { y: 40, col: '#7ad8ff', r: 40 };
      h.anim = (P, t) => { for (let i = 0; i < 3; i++) { const f = P['fish' + i]; if (!f) continue; const s = t * (.35 + i * .1) + i * 2, x = Math.sin(s) * (W - 14); f.position.x = x; f.position.y = 26 + i * 9 + Math.sin(t * 2 + i) * 1.5; f.rotation.y = Math.cos(s) > 0 ? 0 : PI; } };
    };
    M.x_hottub = (h) => {   // a hot tub: a wood surround, glowing blue water with bubbles and steps
      h.cy(0, 0, 0, 28, 18, '#8a6a4a', { n: 8, ry: PI / 8 }); h.cy(0, 18, 0, 29, 2, '#e8e2d6', { n: 8, ry: PI / 8 }); h.cy(0, 20, 0, 24, .1, '#7fd8f0', { n: 8, ry: PI / 8, d: 1 });
      h.part('water'); h.cy(0, 15, 0, 24, 4.4, '#4fd0f0', { n: 12, k: 'q' }); for (let i = 0; i < (h.L ? 0 : 7); i++) { const a = i * 2.4; h.sp(Math.cos(a) * 12 * (i % 3 + 1) / 3, 19.6, Math.sin(a) * 12 * (i % 3 + 1) / 3, 1.2, '#ffffff', { k: 'g' }); } h.part();
      h.to(0, 16, 0, 23, .8, '#7ad8ff', { ts: 12, k: 'g' }); h.b(0, 0, 28, 24, 6, 8, '#8a6a4a'); h.b(0, 6, 25, 24, 6, 6, '#8a6a4a', { d: 1 });
      h.ud.light = { y: 20, col: '#7ad8ff', r: 40 }; h.anim = (P, t) => { if (P.water) P.water.position.y = Math.sin(t * 4) * .3; };
    };
    M.x_firepit = (h) => {   // a luxury fire pit: a stone ring, logs and a stylised glowing flame
      h.cy(0, 0, 0, 16, 8, '#8a8580', { n: 10 }); h.cy(0, 8, 0, 17, 2, '#c9c2b4', { n: 10 }); h.cy(0, 8, 0, 12, 1, '#2a2622', { n: 10 });
      for (let i = 0; i < 3; i++) h.cy(0, 11, 0, 1.8, 14, '#5b3a22', { ax: 'x', ry: i * PI / 3, n: 6 });
      h.part('flame', [0, 11, 0]); h.cy(0, 0, 0, 6, 9, '#ff7a2a', { r2: 0, n: 6, k: 'g' }); h.cy(2, 0, 1, 3.6, 6, '#ffd23f', { r2: 0, n: 5, k: 'g' }); h.cy(-2.5, 0, -1, 3, 5, '#ffb347', { r2: 0, n: 5, k: 'g', d: 1 }); h.part();
      h.ud.light = { y: 14, col: '#ff9a4a', r: 50 }; h.anim = (P, t) => { if (P.flame) { P.flame.scale.set(1 + Math.sin(t * 11) * .08, .85 + Math.abs(Math.sin(t * 7)) * .3, 1 + Math.cos(t * 9) * .08); P.flame.rotation.y = t; } };
    };
    M.x_cinema = (h) => {   // an outdoor cinema screen: a framed screen playing a looping movie, speakers on stands
      const W = h.W / 2; for (const s of [-1, 1]) { h.b(s * (W - 6), 0, 0, 6, 76, 6, '#1c1e24'); h.b(s * (W - 6), 0, 0, 12, 3, 14, '#1c1e24', { d: 1 }); h.b(s * (W - 14), 0, 6, 8, 18, 6, '#33363d'); h.cy(s * (W - 14), 10, 9.1, 2.4, .6, '#55595f', { ax: 'z', n: 8, d: 1 }); }
      h.bx(-W + 8, 18, -2, W - 8, 78, 2, '#1c1e24'); const F = faces(h, -W + 10, -2, W - 10, 2); F.f.q(-W + 10, 20, W - 10, 76, 0, '#ffffff', { k: 'm', uv: [[0, 0], [1, 0], [1, 1], [0, 1]] }); F.b.q(-W + 10, 20, W - 10, 76, .1, '#2a2c33');
      for (let i = 0; i < (h.L ? 0 : 10); i++) h.b(-W + 14 + i * (2 * W - 28) / 9, 78, 0, 2, 2, 2, '#fff1a8', { k: 'g' });
      h.ud.light = { y: 50, col: '#cfe9ff', r: 50 }; h.anim = () => { if (MOV) MOV.offset.x = (performance.now() / 1000 * .03) % 1; };
    };
    M.x_arch = (h, g) => {   // a crystal arch: gold-footed pillars of cut crystal joined by a crystal arc
      const W = h.W / 2; for (const s of [-1, 1]) { h.b(s * (W - 9), 0, 0, 16, 6, 16, g); h.b(s * (W - 9), 6, 0, 12, 3, 12, sh(g, .2), { d: 1 }); for (let i = 0; i < 4; i++) h.sp(s * (W - 9), 18 + i * 14, 0, 7 - i * .6, i % 2 ? '#bfe8ff' : '#e6d4ff', { oct: 1, sy: 1.4, k: 'w' }); h.sp(s * (W - 9), 18, 0, 3, '#ffffff', { k: 'g', d: 1 }); }
      h.to(0, 70, 0, W - 9, 3.5, '#cfe8ff', { up: 1, arc: PI, ts: h.L ? 6 : 12, rs: 5, k: 'w' }); h.to(0, 70, 0, W - 9, 1.2, '#ffffff', { up: 1, arc: PI, ts: 12, k: 'g' }); h.sp(0, 70 + W - 9, 0, 6, g, { oct: 1, sy: 1.3 });
      h.ud.light = { y: 60, col: '#cfe8ff', r: 50 };
    };
    M.x_carpet = (h) => {   // a red carpet: flat, with gold edging and a gold star at the end
      const W = h.W / 2, D = h.D / 2; h.bx(-W + 6, 0, -D + 2, W - 6, .8, D - 2, '#b8202a'); h.bx(-W + 4, 0, -D + 2, -W + 6, 1, D - 2, '#ffc531'); h.bx(W - 6, 0, -D + 2, W - 4, 1, D - 2, '#ffc531');
      h.bx(-W + 4, 0, D - 3, W - 4, 1, D - 1, '#ffc531'); h.bx(-W + 4, 0, -D + 1, W - 4, 1, -D + 3, '#ffc531'); h.sp(0, .4, -D + 12, 5, '#ffc531', { sy: .1, oct: 1, d: 1 });
    };
    M.x_sculpture = (h, g) => {   // a modern sculpture: a polished twisted knot on a slim plinth
      h.b(0, 0, 0, 22, 4, 22, '#2b2d33'); h.b(0, 4, 0, 14, 14, 14, '#efece6');
      const kg = cg('knot' + (h.L ? 1 : 0), () => new THREE.TorusKnotGeometry(1, .28, h.L ? 24 : 48, h.L ? 3 : 5, 2, 3)); put(h.G('b'), kg, mx(0, 38, 0, .3, 0, .2, 14, 14, 14), g);
      h.ud.light = { y: 40, col: '#ffe2a0', r: 30 };
    };
    M.x_cabana = (h) => {   // a pool cabana: four posts, a striped canopy, white curtains and a daybed
      const W = h.W / 2 - 3; h.b(0, 0, 0, 2 * W + 4, 3, 2 * W + 4, '#e8e2d6'); for (const [x, z] of [[-W, -W], [W, -W], [W, W], [-W, W]]) h.b(x, 3, z, 3, 44, 3, '#f6f2ea');
      for (let i = 0; i < 6; i++) h.bx(-W - 3 + i * (2 * W + 6) / 6, 46, -W - 3, -W - 3 + (i + 1) * (2 * W + 6) / 6, 48, W + 3, i % 2 ? '#ffffff' : '#1d8c8c', { k: 'r' });
      h.cy(0, 48, 0, W + 4, 10, '#1d8c8c', { r2: 2, n: 4, ry: PI / 4, k: 'r' });
      for (const s of [-1, 1]) { h.bx(s * W - 1, 6, -W, s * W + 1, 44, -W + 10, '#ffffff', { d: 1 }); h.bx(s * W - 1, 6, W - 10, s * W + 1, 44, W, '#ffffff', { d: 1 }); } h.bx(-W, 6, -W - 1, W, 44, -W + 1, '#ffffff');
      h.b(0, 3, 0, 2 * W - 8, 8, 2 * W - 12, '#f6f2ea'); h.b(0, 11, -W + 9, 2 * W - 10, 6, 4, '#1d8c8c', { d: 1 }); h.b(-8, 11, -4, 8, 3, 6, '#ffd23f', { d: 1 });
      h.ud.light = { y: 40, col: '#ffe2a0', r: 40 };
    };
    M.x_yacht = (h) => {   // a yacht display: a white yacht on a cradle on a marble plinth, with lit windows
      const W = h.W / 2, D = h.D / 2; h.b(0, 0, 0, 2 * W - 4, 6, 2 * D - 6, '#efece6'); h.b(0, 6, 0, 2 * W - 12, 2, 2 * D - 12, '#2b2d33', { d: 1 });
      for (const x of [-40, 0, 40]) h.b(x, 6, 0, 6, 10, 26, '#5d6672');
      const hull = [[[-70, 16, 0], [-56, 22, -18], [60, 22, -18], [72, 30, 0]], [[-70, 16, 0], [-56, 22, 18], [60, 22, 18], [72, 30, 0]], [[-56, 22, -18], [-64, 38, -22], [64, 38, -20], [60, 22, -18]], [[-56, 22, 18], [-64, 38, 22], [64, 38, 20], [60, 22, 18]],
        [[-70, 16, 0], [-64, 38, -22], [-56, 22, -18]], [[-70, 16, 0], [-64, 38, 22], [-56, 22, 18]], [[-70, 16, 0], [-64, 38, -22], [-64, 38, 22]], [[72, 30, 0], [64, 38, -20], [60, 22, -18]], [[72, 30, 0], [64, 38, 20], [60, 22, 18]], [[72, 30, 0], [82, 40, 0], [64, 38, -20]], [[72, 30, 0], [82, 40, 0], [64, 38, 20]],
        [[-64, 38, -22], [64, 38, -20], [82, 40, 0], [64, 38, 20], [-64, 38, 22]]];
      h.poly(hull, '#f6f6f4'); h.bx(-60, 30, -22.2, 60, 32, 22.2, '#1f5fb8');
      h.bx(-40, 38, -14, 30, 54, 14, '#f6f6f4'); h.bx(-30, 54, -10, 14, 66, 10, '#f6f6f4'); const F = faces(h, -40, -14, 30, 14), G = faces(h, -30, -10, 14, 10);
      for (const s of ['f', 'b']) { F[s].q(-32, 42, 32, 50, .4, K.WC, { k: 'g' }); G[s].q(-20, 57, 20, 63, .4, '#2b2d33'); }
      h.poly([[[30, 38, -14], [44, 38, -10], [44, 38, 10], [30, 38, 14]], [[30, 54, -14], [30, 54, 14], [30, 38, 14], [30, 38, -14]], [[30, 54, -14], [44, 38, -10], [44, 38, 10], [30, 54, 14]]], '#2b2d33', { d: 1 });
      h.cy(-6, 66, 0, 1, 14, K.steel, { n: 5 }); h.b(-6, 76, 0, 16, 1, 1, K.steel, { d: 1 }); h.sp(-6, 81, 0, 1.4, '#ff3d3d', { k: 'g' });
      h.ud.light = { y: 50, col: '#fff3d6', r: 70 };
    };
    M.x_gold_gate = (h, g) => {   // a golden gate: ornate posts with ball finials and two swinging barred leaves (the 'door')
      const W = h.W / 2; for (const s of [-1, 1]) { h.b(s * (W - 4), 0, 0, 8, 56, 8, '#efece6'); h.b(s * (W - 4), 56, 0, 10, 3, 10, g); h.sp(s * (W - 4), 63, 0, 4, g, { q: 1 }); }
      h.part('door', [0, 0, 0]);
      for (const s of [-1, 1]) { const n = 'leaf' + (s < 0 ? 'L' : 'R'); h.part(n, [s * (W - 8), 0, 0], 'door'); const d = -s, L = W - 8;
        h.bx(0, 4, -1, d * L, 7, 1, g); h.bx(0, 40, -1, d * L, 43, 1, g); for (let i = 1; i < (h.L ? 4 : 9); i++) { const x = d * i * L / (h.L ? 4 : 9); h.b(x, 7, 0, 1.6, 33 + (h.L ? 0 : 8 - Math.abs(i - 4.5) * 1.5), 1.6, g); if (!h.L) h.sp(x, 42 + 8 - Math.abs(i - 4.5) * 1.5, 0, 1.4, g, { oct: 1 }); }
        h.to(d * L / 2, 24, 0, 7, .8, g, { up: 1, ts: 10, d: 1 }); h.part('door'); }
      h.part(); h.ud.door = true;
      h.anim = (P, t, gr) => { const ud = gr.userData, dt = Math.min(.1, Math.max(0, t - (ud._t || t))); ud._t = t; ud._k = (ud._k || 0) + ((ud.open ? 1 : 0) - (ud._k || 0)) * Math.min(1, dt * 3);
        if (P.leafL) P.leafL.rotation.y = ud._k * 1.6; if (P.leafR) P.leafR.rotation.y = -ud._k * 1.6; };
    };
    M.x_lounger = (h) => {   // two sun loungers with cushions, a side table and a rolled towel
      for (const x of [-10, 10]) h.at(x, 0, 2, 0, () => { h.b(0, 0, 0, 12, 5, 30, '#efece6'); h.b(0, 5, 3, 11, 2, 22, '#1d8c8c'); h.rb(0, 10, -10, 11, 2, 12, '#1d8c8c', { rx: -.7 }); h.rb(0, 8, -11, 12, 2, 12, '#efece6', { rx: -.7, d: 1 }); });
      h.cy(0, 0, 14, 4, 8, '#efece6', { n: 8 }); h.cy(0, 8, 14, 2, 3, '#ffd23f', { n: 6, d: 1 }); h.cy(-10, 7.5, 12, 1.6, 9, '#ff6fa8', { ax: 'x', n: 6, d: 1 });
    };
    M.x_bar = (h) => {   // an outdoor bar: a marble-topped counter, back-lit bottle shelves, stools and a little BAR sign
      const W = h.W / 2, D = h.D / 2; h.bx(-W + 4, 0, -2, W - 4, 22, 8, '#3a2a1e'); h.bx(-W + 3, 22, -3, W - 3, 25, 10, '#efece6'); h.bx(-W + 4, 0, 8, W - 4, 2, 9, '#ffc531', { k: 'g' });
      h.bx(-W + 4, 0, -D + 2, W - 4, 38, -D + 6, '#2b2d33'); h.bx(-W + 6, 10, -D + 6, W - 6, 34, -D + 6.4, '#ffc46b', { k: 'g' });
      for (const y of [16, 26]) { h.bx(-W + 6, y, -D + 6, W - 6, y + 1, -D + 10, '#8a6a4a'); for (let i = 0; i < (h.L ? 0 : 10); i++) h.cy(-W + 10 + i * (2 * W - 20) / 9, y + 1, -D + 8, 1.4, 6, ['#3f8a4a', '#8a3f3f', '#d9a23c', '#4a6f9a'][i % 4], { r2: .8, n: 5 }); }
      const B = faces(h, -W + 4, -D + 2, W - 4, -D + 6); sign(h, B.f, 0, 34, 24, 6, 'BAR', { o: .2 });
      for (let i = 0; i < 4; i++) { const x = -W + 14 + i * (2 * W - 28) / 3; h.cy(x, 0, 16, 1, 14, K.chrome, { n: 5 }); h.cy(x, 14, 16, 4, 2, '#1d8c8c', { n: 8 }); }
      h.ud.light = { y: 30, col: '#ffc46b', r: 50 };
    };

    /* ===== prestige rank rewards ===== */
    M.k_flag = (h) => { h.b(0, 0, 0, 14, 3, 14, '#efece6'); h.b(0, 3, 0, 10, 3, 10, '#d9d4ca'); flagP(h, -4, 0, 116, '#c0262d', 'flag');
      h.part('flag'); h.sp(6, 6.5, 0, 3, '#ffd25a', { oct: 1, sz: .3, d: 1 }); h.part();
      h.anim = (P, t) => { if (P.flag) { P.flag.rotation.y = Math.sin(t * 2.2) * .35; P.flag.scale.x = .9 + Math.sin(t * 5) * .1; } }; };
    M.k_banner = (h) => {   // a town banner arch: two brick pillars, a beam with a WELCOME banner and hanging pennants
      const W = h.W / 2; for (const s of [-1, 1]) { h.b(s * (W - 6), 0, 0, 12, 70, 12, '#9a5a44'); h.b(s * (W - 6), 70, 0, 14, 4, 14, '#efece6'); h.sp(s * (W - 6), 78, 0, 4, K.gold, { q: 1 }); h.sp(s * (W - 6), 64, 6.4, 2, K.lamp, { k: 'g' }); }
      h.bx(-W + 6, 60, -2, W - 6, 66, 2, '#3a2a1e'); board(h, 0, 44, 0, 50, 14, 'WELCOME', 0, { fr: '#ffd25a' });
      h.part('pen', [0, 59, 0]); for (let i = 0; i < 7; i++) { const x = -W + 16 + i * (2 * W - 32) / 6; h.poly([[[x - 3, 0, 0], [x + 3, 0, 0], [x, -7, 0]]], ['#e84a3c', '#3c8de8', '#f2c230', '#46b86a'][i % 4]); h.poly([[[x + 3, 0, 0], [x - 3, 0, 0], [x, -7, 0]]], ['#e84a3c', '#3c8de8', '#f2c230', '#46b86a'][i % 4]); } h.part();
      h.anim = (P, t) => { if (P.pen) P.pen.rotation.x = Math.sin(t * 2) * .12; };
    };
    M.k_bust = (h) => {   // the founder's bust: a bronze head and shoulders on a marble pedestal
      h.b(0, 0, 0, 16, 4, 16, '#efece6'); h.cy(0, 4, 0, 5, 26, '#e8e2d6', { r2: 4.4, n: 8 }); h.b(0, 30, 0, 14, 3, 14, '#efece6');
      const bz = '#b8783a'; h.sp(0, 36, 0, 7, bz, { sx: 1.3, sy: .55, sz: .8 }); h.cy(0, 38, 0, 2.6, 4, bz, { n: 6 }); h.sp(0, 45, 0, 5.4, bz, { q: 1, sy: 1.15 }); h.sp(0, 47.5, -1, 5.2, sh(bz, -.2), { q: 1, sy: .7, d: 1 }); h.b(0, 14, 5.8, 10, 4, .6, K.gold, { d: 1 });
    };
    M.k_obelisk = (h) => {   // an estate obelisk: a stepped base, a tall tapered shaft and a gold tip
      h.b(0, 0, 0, 38, 4, 38, '#d9d4ca'); h.b(0, 4, 0, 30, 5, 30, '#e8e2d6'); h.cy(0, 9, 0, 11, 100, '#efece6', { r2: 6.5, n: 4, ry: PI / 4 }); h.cy(0, 109, 0, 6.5, 12, K.gold, { r2: 0, n: 4, ry: PI / 4 });
      h.b(0, 20, 7.4, 6, 10, .6, K.gold, { d: 1 }); for (const [x, z] of [[-15, 15], [15, 15], [-15, -15], [15, -15]]) h.sp(x, 11, z, 2, K.lamp, { k: 'g', d: 1 });
    };
    M.k_beacon = (h) => {   // a compound beacon: a stone tower with a big glowing crystal lamp that turns
      h.b(0, 0, 0, 36, 6, 36, '#8a8580'); h.cy(0, 6, 0, 12, 60, '#a7a29a', { r2: 9, n: 8 }); h.cy(0, 66, 0, 14, 4, '#5d6672', { n: 8 }); for (let i = 0; i < 4; i++) { const a = i / 4 * T2 + PI / 4; h.b(Math.cos(a) * 11, 70, Math.sin(a) * 11, 2, 18, 2, '#5d6672'); }
      h.part('lamp', [0, 80, 0]); h.sp(0, 0, 0, 8, '#7dfcff', { oct: 1, sy: 1.3, k: 'g' }); h.sp(0, 0, 0, 10, '#7dfcff', { oct: 1, sy: 1.1, k: 'a', d: 1 }); h.part(); h.cy(0, 88, 0, 12, 8, '#5d6672', { r2: 2, n: 8, k: 'r' });
      h.ud.light = { y: 80, col: '#7dfcff', r: 90 }; h.anim = (P, t) => { if (P.lamp) { P.lamp.rotation.y = t * 1.2; P.lamp.scale.setScalar(.92 + Math.sin(t * 3) * .08); } };
    };
    M.k_clock = (h) => {   // a town clock tower: a stone base, a brick shaft, four clock faces (the real time) and a spire
      const W = h.W / 2; h.b(0, 0, 0, 2 * W - 4, 8, 2 * W - 4, '#c9c2b4'); h.b(0, 8, 0, 44, 110, 44, '#9a5a44'); for (const y of [40, 80]) h.b(0, y, 0, 46, 3, 46, '#e8e2d6', { d: 1 });
      h.b(0, 118, 0, 50, 44, 50, '#e8e2d6'); const F = faces(h, -25, -25, 25, 25); h.ud.hands = [];
      for (const s of ['f', 'b', 'l', 'r']) F[s].q(-18, 122, 18, 158, .4, '#ffffff', { k: 'k', uv: [[0, 0], [1, 0], [1, 1], [0, 1]] });
      const ang = { f: 0, r: P2, b: PI, l: -P2 }; for (const s of ['f', 'b', 'l', 'r']) { const a = ang[s], ox = Math.sin(a) * 26, oz = Math.cos(a) * 26;
        h.part('m' + s, [ox, 140, oz]); h.b(0, 0, 0, 1.6, 15, .8, K.ink); h.part('h' + s, [ox * 1.02, 140, oz * 1.02]); h.b(0, 0, 0, 2, 10, .8, K.ink); h.part(); }
      h.b(0, 162, 0, 54, 4, 54, '#5d6672'); h.cy(0, 166, 0, 28, 34, '#3e5a4a', { r2: 0, n: 4, ry: PI / 4, k: 'r' }); h.cy(0, 200, 0, 1, 10, K.gold, { n: 5 }); h.sp(0, 210, 0, 2.4, K.gold, { q: 1 });
      door(h, faces(h, -22, -22, 22, 22).f, 0, 16, 30, '#5b3a22', 'panel', '#e8e2d6'); h.ud.light = { y: 140, col: '#fff3d6', r: 60 };
      h.anim = (P) => { const d = new Date(), mi = d.getMinutes() + d.getSeconds() / 60, hr = (d.getHours() % 12) + mi / 60;
        for (const s of ['f', 'b', 'l', 'r']) { const a = { f: 0, r: P2, b: PI, l: -P2 }[s], m = P['m' + s], hh = P['h' + s];
          if (m) { m.rotation.set(0, a, 0); m.rotateZ(-mi / 60 * T2); }
          if (hh) { hh.rotation.set(0, a, 0); hh.rotateZ(-hr / 12 * T2); } } };
    };
    M.k_monument = (h) => {   // a city monument: a stepped plaza, a column with a gold star and four lamps
      const W = h.W / 2; h.b(0, 0, 0, 2 * W - 2, 3, 2 * W - 2, '#c9c2b4'); h.b(0, 3, 0, 70, 4, 70, '#d9d4ca'); h.b(0, 7, 0, 50, 4, 50, '#e8e2d6');
      h.b(0, 11, 0, 30, 20, 30, '#efece6'); h.cy(0, 31, 0, 8, 80, '#efece6', { r2: 6, n: 10 }); h.cy(0, 111, 0, 10, 4, K.gold, { n: 10 });
      h.part('star', [0, 126, 0]); h.sp(0, 0, 0, 10, K.gold, { oct: 1, sz: .35 }); h.part(); for (const s of ['f', 'b', 'l', 'r']) faces(h, -15, -15, 15, 15)[s].b(-9, 16, 9, 26, 0, .6, K.gold, { d: 1 });
      for (const [x, z] of [[-40, -40], [40, -40], [40, 40], [-40, 40]]) lampPost(h, x, z, 34);
      h.ud.light = { y: 100, col: '#ffe2a0', r: 80 }; h.anim = (P, t) => { if (P.star) P.star.rotation.y = t * .8; };
    };
    M.k_goldcar = (h) => {   // a golden car statue on a marble plinth
      const W = h.W / 2, D = h.D / 2; h.b(0, 0, 0, 2 * W - 4, 4, 2 * D - 4, '#d9d4ca'); h.b(0, 4, 0, 2 * W - 14, 18, 2 * D - 14, '#efece6'); h.b(0, 10, D - 6.8, 24, 5, .6, K.gold, { d: 1 });
      carShape(h, 0, 22, 0, 64, K.gold, 0); h.ud.light = { y: 40, col: '#ffe2a0', r: 50 };
    };
    M.k_legend = (h) => {   // the legend statue: a heroic gold survivor raising a torch, on a tall stepped plinth
      const W = h.W / 2; h.b(0, 0, 0, 2 * W - 2, 6, 2 * W - 2, '#c9c2b4'); h.b(0, 6, 0, 2 * W - 18, 6, 2 * W - 18, '#d9d4ca'); h.b(0, 12, 0, 40, 40, 40, '#efece6'); h.b(0, 52, 0, 46, 4, 46, '#d9d4ca');
      h.b(0, 22, 20.2, 26, 10, .6, K.gold, { d: 1 }); figure(h, 0, 56, 0, 2.2, K.gold, 'hero');
      for (const [x, z] of [[-W + 6, W - 6], [W - 6, W - 6]]) { h.b(x, 6, z, 6, 4, 6, '#5d6672'); h.sp(x, 12, z, 2.6, K.lamp, { k: 'g' }); }
      h.ud.light = { y: 120, col: '#ffe2a0', r: 80 };
    };

    /* ---------- the public side ---------- */
    const ITEMS = new Map(), CACHE = new Map();
    function item(id) {
      let it = ITEMS.get(id); if (it) return it;
      it = (typeof hqItem === 'function' && hqItem(id)) || (typeof HQ_ITEMS_NEW !== 'undefined' && HQ_ITEMS_NEW.find(o => o.id === id)) || null; if (it) ITEMS.set(id, it); return it;
    }
    const DEF = { b_garage: '#8f98a6', b_workshop: '#9a5a44', b_hospital: '#f2f0ea', b_parkgarage: '#e8b92c', b_greenhouse: '#9a5a44', b_court: '#2e6fb5', b_pool: '#eeeae2', b_infinity: '#e8e2d6',
      b_park: '#5d9a45', b_arcade: '#3a2a5c', b_gym: '#e8b92c', b_theater: '#7a1f28', b_hotel: '#c9b8a6', b_museum: '#e8e2d6', b_townhall: '#9a5a44', b_helipad: '#4a4f59', b_office: '#5d6b7a',
      b_glasstower: '#eeeae2', b_watertower: '#9a6a4a', b_grocery: '#e9e6df' };
    function tmpl(id, lod, c) {
      const key = id + ':' + lod + ':' + c; let T = CACHE.get(key); if (T) return T;
      const it = item(id), f = M[id]; if (!f || !it) return null;
      mats(); const W = it.w * C, D = it.d * C, h = new BB(lod, W, D), cols = it.cols, main = cols && cols.length ? cols[((c | 0) % cols.length + cols.length) % cols.length] : (DEF[id] || (it.cat === 'protection' ? '#e8b92c' : K.gold));
      f(h, main, seed(id)); T = h.build(); T.id = id; CACHE.set(key, T); return T;
    }
    function inst(T) {
      const g = new THREE.Group(), P = {}, ud = { id: T.id, glow: [], snow: [], leaf: [], water: [], tris: T.tris, calls: T.calls }, ph = Math.random() * 20;
      for (const pt of T.parts) {
        let pg = g; if (pt.name) { pg = new THREE.Group(); pg.name = pt.name; pg.position.fromArray(pt.pv); (pt.up && P[pt.up] || g).add(pg); P[pt.name] = pg; }
        for (const m of pt.meshes) {
          const me = new THREE.Mesh(m.geo, m.mat); if (m.mat.transparent) me.renderOrder = 2; pg.add(me);
          if (GLOWK[m.k]) ud.glow.push(me); if (m.k === 'r' || m.k === 'wr') ud.snow.push(me); if (m.k === 'f') ud.leaf.push(me); if (m.k === 'q') ud.water.push(me);
        }
      }
      const x = T.ud;
      if (x.light) ud.light = Object.assign({}, x.light);
      if (x.carSlots) ud.carSlots = x.carSlots.map(s => Object.assign({}, s));
      if (P.head) { ud.head = P.head; ud.muzzle = (x.muzzle || V3(0, 0, 0)).clone(); }
      if (x.door) { ud.door = true; ud.open = 0; }
      if (T.anim) ud.anim = (t, o) => T.anim(P, t + ph, g, o);
      ud.parts = P; g.userData = ud; return g;
    }
    function hqBuildingModel(id, lod, c) {
      const it = item(id); if (!it || !(it.cat === 'buildings' || it.cat === 'protection' || it.cat === 'luxury') || !M[id]) return null;
      try { const T = tmpl(id, lod ? 1 : 0, c | 0); return T ? inst(T) : null; } catch (e) { console.error('hqBuildingModel', id, e); return null; }
    }
    const ids = () => (typeof HQ_ITEMS_NEW !== 'undefined' ? HQ_ITEMS_NEW : []).filter(o => o.cat === 'buildings' || o.cat === 'protection' || o.cat === 'luxury').map(o => o.id);
    return { hqBuildingModel, ids, info: item, has: id => !!M[id], tmpl, missing: () => ids().filter(id => !M[id]) };
  })();
  const hqBuildingModel = (id, lod = 0, c = 0) => HQB.hqBuildingModel(id, lod, c);
  if (/hqtest/.test(location.search)) window.HQBLD = HQB;
