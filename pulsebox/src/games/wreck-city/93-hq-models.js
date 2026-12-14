  /* ================= SURVIVOR HEADQUARTERS: the 3D models (MODELS) =================
     Every headquarters model, built lazily the first time it is asked for (three.js and X exist by then) and cached:
       hqModel(id, lod)          furniture (all of HQ_FURN). Origin: centre of the footprint at floor level, front +Z,
                                 footprint (w*HQ_CELL) x (d*HQ_CELL). 'wall' items: back on z = -d*HQ_CELL/2, centre about 1.4 cells up.
                                 Hanging lights (chandelier) reach up to userData.ceil (60 units = 3 cells): lift them if the ceiling differs.
       hqModelGeo(id, lod)       the cached template behind hqModel, for instancing: { parts: [{ name, pv:[x,y,z], meshes: [{ geo, mat, glow }] }],
                                 tris, calls }. Part '' sits at the origin; named parts are moving pieces (fan, fish, rotor) at pivot pv.
       hqTrophyModel(kind, tier) a trophy on a base with a plaque (16 kinds, tiers 0 bronze .. 3 platinum)
       hqPerson(look)            { g, pose(anim, t, dt), set(look) }: a skinned cartoon person (one mesh + its outline)
       hqProp(kind) / hqMatModel(id) / hqFixture(kind, opt) / hqMat(kind)
       hqGlow(k)                 brightness of every glow material (screens, neon, bulbs): about .6 by day, 1 at night
     userData of every model: { id, glow: [meshes that light up], spin: [objects to turn about Y], anim: fn(t) or null,
       parts: { name: Group }, tris, calls, spots: [{ x, y, z, a, k }] (seat / bed / use points, local units), ceil }.
     Style: one shared vertex-coloured toon material for every solid part, one shared glow material (MeshBasic), one shared
     glass material; canvas textures (<= 256 px, cached) only for screens, paintings, posters, neon letters and dials.
     LOD 1 keeps the biggest pieces up to 120 triangles (pieces marked detail are dropped first). */
  const HQM3 = (() => {
    const C = HQ_CELL, PI = Math.PI, P2 = PI / 2, T2 = PI * 2, BUD1 = 120;
    const sr = s => { let a = 0; for (const ch of String(s)) a = (a * 31 + ch.charCodeAt(0)) | 0; return mulberry(a); };   // seeded random per model
    /* ---------- colours ---------- */
    const SHD = new Map();
    const shd = (hex, k) => { const key = hex + k; let v = SHD.get(key); if (!v) { const c = new THREE.Color(hex); c.lerp(new THREE.Color(k > 0 ? 0xffffff : 0x000000), Math.abs(k)); SHD.set(key, v = '#' + c.getHexString()); } return v; };
    const K = {   // the palette
      wood: '#8a5a33', woodL: '#b5824f', woodD: '#5b3a22', woodR: '#6e3f24', oak: '#c29a62', metal: '#8f98a6', metalD: '#4a4f59', steel: '#b9c1cb', chrome: '#dfe6ee',
      rust: '#8b4a2b', rustL: '#b0653a', black: '#25272d', ink: '#15171d', white: '#eeeae2', cream: '#e8dcc0', gold: '#ffc531', goldD: '#c88f22', goldL: '#ffe58a',
      red: '#d8402e', blue: '#3d7fd6', green: '#4a9a4a', leaf: '#4f9a3c', leafD: '#336f2a', soil: '#4a3424', stone: '#a7a29a', stoneD: '#7f7a72', conc: '#9d9890',
      pink: '#ff6fa8', purple: '#8a5cd1', orange: '#ff8a3d', yellow: '#ffd23f', teal: '#2fb3a5', felt: '#2f8a4f', skin: '#e0ac7e', terra: '#c0623a', glass: '#bfe6ff',
    };
    /* ---------- shared materials ---------- */
    let MT = null; const GLOWM = [], TEXM = new Map(), TEX = new Map();
    function mats() {
      if (MT) return MT;
      MT = { b: toon(0xffffff, { vertexColors: true }), g: basic(0xffffff, { vertexColors: true }),
        w: lam(0xffffff, { vertexColors: true, transparent: true, opacity: .38, depthWrite: false, side: THREE.DoubleSide }),
        a: basic(0xffffff, { vertexColors: true, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
        ds: toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), d: lam(0xffffff, { vertexColors: true, transparent: true, opacity: .55, depthWrite: false }) };
      MT.w.renderOrder = 2; GLOWM.push(MT.g); return MT;
    }
    const NAMED = new Map();
    function hqMat(kind) {
      let m = NAMED.get(kind); if (m) return m;
      const [k, hex] = String(kind).split(':');
      if (k === 'toon') m = toon(hex || '#ffffff');
      else if (k === 'glow') { m = basic(hex || '#ffffff'); GLOWM.push(m); }
      else if (k === 'neon') { m = basic(new THREE.Color(hex || '#ff4dd2').lerp(new THREE.Color(0xffffff), .25)); GLOWM.push(m); }
      else if (k === 'glass') m = lam(0xcfefff, { transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide });
      else if (k === 'chrome') m = new THREE.MeshPhongMaterial({ color: 0xc9d1da, specular: 0xffffff, shininess: 90 });
      else if (k === 'water') m = lam(0x3fb4e6, { transparent: true, opacity: .72, depthWrite: false });
      else if (k === 'vc') m = mats().b; else if (k === 'vcglow') m = mats().g; else if (k === 'vcglass') m = mats().w;
      else m = toon(kind);
      NAMED.set(kind, m); return m;
    }
    let GLK = 1;
    function hqGlow(k) { GLK = k; for (const m of GLOWM) m.color.setScalar(k); }
    /* ---------- canvas textures (drawn once, cached) ---------- */
    const DRAW = {};   // key: [w, h, draw(g, w, h), alpha]
    function tex(key) {
      let t = TEX.get(key); if (t) return t; const d = DRAW[key];
      t = canvasTex(d[0], d[1], (g, w, h) => { g.save(); d[2](g, w, h); g.restore(); }); TEX.set(key, t); return t;
    }
    function texMat(key, glow) {
      const k2 = key + (glow ? '!' : ''); let m = TEXM.get(k2); if (m) return m; const d = DRAW[key], al = !!d[3];
      m = glow ? basic(0xffffff, { map: tex(key), transparent: al, depthWrite: !al }) : toon(0xffffff, { map: tex(key), transparent: al, alphaTest: al ? .3 : 0 });
      if (glow) { m.color.setScalar(GLK); GLOWM.push(m); } if (d[4]) m.side = THREE.DoubleSide;
      TEXM.set(k2, m); return m;
    }
    /* ---------- cached unit shapes ---------- */
    const GEO = new Map();
    const cg = (k, f) => { let g = GEO.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); GEO.set(k, g); } return g; };
    const smoothN = g => { const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
    const gBox = () => cg('box', () => new THREE.BoxGeometry(1, 1, 1));
    const gIco = () => cg('ico', () => smoothN(new THREE.IcosahedronGeometry(1, 0).toNonIndexed()));
    const gOct = () => cg('oct', () => new THREE.OctahedronGeometry(1, 0));
    const gSph = () => cg('sph', () => new THREE.SphereGeometry(1, 7, 5));
    const gHemi = () => cg('hemi', () => new THREE.SphereGeometry(1, 8, 3, 0, T2, 0, P2));
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    // T(x,y,z) R(rx,ry,rz) T(0,oy,0) S(sx,sy,sz)
    function mk(x, y, z, rx, ry, rz, oy, sx, sy, sz) { const m = M4(x, y, z, rx || 0, ry || 0, rz || 0); if (oy) m.multiply(new THREE.Matrix4().makeTranslation(0, oy, 0)); return m.multiply(new THREE.Matrix4().makeScale(sx, sy, sz)); }
    // add geometry g moved by m in colour c to a GB; flip turns it inside out (the inside of a bowl)
    function put(gb, g, m, c, flip) {
      const P = g.attributes.position, N = g.attributes.normal, cl = col(c), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
      for (let i = 0; i < P.count; i += 3) for (let j = 0; j < 3; j++) {
        const k = flip ? i + (j === 0 ? 0 : 3 - j) : i + j;
        v.fromBufferAttribute(P, k).applyMatrix4(m); gb.p.push(v.x, v.y, v.z);
        v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); if (flip) v.negate(); gb.n.push(v.x, v.y, v.z); gb.c.push(cl.r, cl.g, cl.b); gb.u.push(.01, .01);
      }
    }
    const imp3 = (a, b, c) => { const s = [Math.abs(a), Math.abs(b), Math.abs(c)].sort((p, q) => q - p); return s[0] * s[1] + .01; };
    const nt = g => g.attributes.position.count / 3;

    /* ---------- the model builder: pieces are recorded, then merged per part and material ---------- */
    class HB {
      constructor(lod) { this.lod = lod || 0; this.it = []; this.pt = ''; this.pv = { '': [0, 0, 0] }; this.anim = null; this.ud = {}; }
      p(n, pv) { if (n && !this.pv[n]) this.pv[n] = pv || [0, 0, 0]; this.pt = n || ''; return this; }
      add(o, tris, imp, f) { this.it.push({ pt: this.pt, s: (o && o.s) || 'b', d: o && o.d, tris, imp: o && o.k ? 1e8 : o && o.imp || imp, f }); return this; }
      // a box standing on y (centre x, z); o.rx/ry/rz turn it about its centre; o.top colours the top; o.nb no bottom
      b(x, y, z, w, h, d, c, o) {
        o = o || {}; const imp = imp3(w, h, d);
        if (o.rx || o.ry || o.rz) return this.add(o, 12, imp, g => put(g, gBox(), mk(x, y + h / 2, z, o.rx, o.ry, o.rz, 0, w, h, d), c));
        return this.add(o, o.nb ? 10 : 12, imp, g => g.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c, { top: o.top, nobot: o.nb }));
      }
      // corner box
      bb(x0, y0, z0, x1, y1, z1, c, o) { return this.b((x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), c, o); }
      // a cylinder: upright from its bottom centre (o.rx/rz tilt it about the bottom), or o.ax 'x'/'z' lying, centred.
      // o.r2 top radius (0 = cone), o.n sides, o.open no caps
      c(x, y, z, r, h, c, o) {
        o = o || {}; let n = o.n || 8; if (this.lod) n = Math.min(n, 6); const r2 = o.r2 === undefined ? r : o.r2, M = Math.max(r, r2) || 1, op = !!o.open;
        const g = cg('c' + (r2 / M).toFixed(3) + ',' + (r / M).toFixed(3) + ',' + n + op, () => new THREE.CylinderGeometry(r2 / M, r / M, 1, n, 1, op));
        const tris = nt(g), imp = imp3(M * 2, h, M * 2);
        if (o.ax) return this.add(o, tris, imp, gb => put(gb, g, mk(x, y, z, o.ax === 'z' ? P2 : (o.rx || 0), o.ry || 0, o.ax === 'x' ? P2 : (o.rz || 0), 0, M, h, M), c));
        return this.add(o, tris, imp, gb => put(gb, g, mk(x, y, z, o.rx, o.ry, o.rz, h / 2, M, h, M), c));
      }
      // a ball centred at x,y,z: o.sx/sy/sz stretch, o.q 1 smooth, o.hemi top half, o.oct a faceted gem; o.rx.. turn
      s(x, y, z, r, c, o) {
        o = o || {}; const g = o.oct ? gOct() : o.hemi ? gHemi() : o.q && !this.lod ? gSph() : gIco();
        const sx = r * (o.sx || 1), sy = r * (o.sy || 1), sz = r * (o.sz || 1);
        return this.add(o, nt(g), imp3(sx * 2, sy * 2, sz * 2), gb => put(gb, g, mk(x, y, z, o.rx, o.ry, o.rz, 0, sx, sy, sz), c, o.flip));
      }
      // a ring: flat (axis Y) unless o.up (facing +Z); R radius, r tube; o.arc part of a ring
      t(x, y, z, R, r, c, o) {
        o = o || {}; let rs = o.rs || 4, ts = o.ts || 10; if (this.lod) { rs = Math.min(rs, 3); ts = Math.min(ts, 7); }
        const arc = o.arc || T2, g = cg('t' + R + ',' + r + ',' + rs + ',' + ts + ',' + arc.toFixed(3), () => new THREE.TorusGeometry(R, r, rs, ts, arc));
        return this.add(o, nt(g), imp3(R * 2, R * 2, r * 2), gb => put(gb, g, o.up ? mk(x, y, z, o.rx, o.ry, o.rz, 0, 1, 1, 1) : M4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0).multiply(new THREE.Matrix4().makeRotationX(P2)), c));
      }
      // a stick from a to b: square (or o.n sided) section of half-width r
      l(a, b, r, c, o) {
        o = o || {}; const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length() || .01;
        const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize());
        const n = o.n ? (this.lod ? Math.min(o.n, 5) : o.n) : 0, g = n ? cg('c1,1,' + n + 'true', () => new THREE.CylinderGeometry(1, 1, 1, n, 1, true)) : gBox();
        const m = new THREE.Matrix4().compose(V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, V3(n ? r : r * 2, L, n ? r : r * 2));
        return this.add(o, nt(g), imp3(r * 2, L, r * 2), gb => put(gb, g, m, c));
      }
      // a polyline of sticks
      pl(pts, r, c, o) { for (let i = 1; i < pts.length; i++) this.l(pts[i - 1], pts[i], r, c, o); return this; }
      // a lathe (a turned shape: vases, cups, bowls): pts [[radius, y], ...] bottom to top, n sides; o.ds both sides
      la(x, y, z, pts, n, c, o) {
        o = o || {}; n = this.lod ? Math.min(n || 8, 6) : n || 8; const key = 'la' + JSON.stringify(pts) + n;
        const g = cg(key, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n));
        const sc = o.sc || 1, m = mk(x, y, z, o.rx, o.ry, o.rz, 0, sc, o.sy || sc, sc), mr = Math.max(...pts.map(p => p[0])) * sc, hh = (pts[pts.length - 1][1] - pts[0][1]) * sc;
        this.add(o, nt(g), imp3(mr * 2, hh, mr * 2), gb => put(gb, g, m, c));
        if (o.ds) this.add(o, nt(g), imp3(mr * 2, hh, mr * 2) * .5, gb => put(gb, g, m, o.ds === true ? shd(c, -.25) : o.ds, true));
        return this;
      }
      // a flat shape (outline in x,y) given depth along z; key names the shape for the cache
      ex(key, shape, dep, x, y, z, c, o) {
        o = o || {}; const g = cg('ex' + key + dep + (o.bev || 0), () => new THREE.ExtrudeGeometry(shape(), { depth: dep, bevelEnabled: !!o.bev, bevelThickness: o.bev || 0, bevelSize: o.bev || 0, bevelSegments: 1, curveSegments: this.lod ? 4 : 6 }));
        const sc = o.sc || 1; g.computeBoundingBox(); const bx = g.boundingBox;
        return this.add(o, nt(g), imp3((bx.max.x - bx.min.x) * sc, (bx.max.y - bx.min.y) * sc, dep), gb => put(gb, g, mk(x, y, z, o.rx, o.ry, o.rz, 0, sc, o.sy || sc, o.sz || 1), c));
      }
      // any cached geometry
      g(key, make, m, c, o) { const g = cg(key, make); return this.add(o, nt(g), (o && o.imp) || 50, gb => put(gb, g, m, c)); }
      // a quad (counter-clockwise seen from the front); o.ds also the back
      q(a, b, c2, d, c, o) { this.add(o, 2, imp3(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), 0), gb => gb.quad(a, b, c2, d, col(c))); if (o && o.ds) this.add(o, 2, 1, gb => gb.quad(d, c2, b, a, col(c))); return this; }
      tri(a, b, c2, c, o) { return this.add(o, 1, imp3(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]), 0) / 2, gb => gb.tri(a, b, c2, col(c), [.01, .01], [.01, .01], [.01, .01])); if (o && o.ds) this.add(o, 1, 1, gb => gb.tri(a, c2, b, col(c), [.01, .01], [.01, .01], [.01, .01])); return this; }
      // a picture: canvas texture key on a w x h card centred at x,y,z facing +Z (o.rx/ry/rz turn it, o.glow lights it)
      tx(key, x, y, z, w, h, o) {
        o = o || {}; const m = M4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0), u = o.uv || [0, 0, 1, 1];
        const P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => { const v = V3(a, b, 0).applyMatrix4(m); return [v.x, v.y, v.z]; });
        const s = 't:' + key + (o.glow ? '!' : '');
        this.it.push({ pt: this.pt, s, tris: 2, imp: 1e6, f: gb => gb.quad(P[0], P[1], P[2], P[3], col('#ffffff'), [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]) });
        return this;
      }
      // the shape as cached parts: LOD 1 keeps the biggest pieces within its budget
      build() {
        let its = this.it;
        if (this.lod) {
          its = its.filter(i => !i.d); let tot = its.reduce((a, i) => a + i.tris, 0);
          if (tot > BUD1) { const keep = new Set(); let n = 0; for (const i of [...its].sort((a, b) => b.imp - a.imp)) if (n + i.tris <= BUD1) { keep.add(i); n += i.tris; } its = its.filter(i => keep.has(i)); }
        }
        const by = new Map(); for (const n in this.pv) by.set(n, new Map());
        for (const i of its) { const sm = by.get(i.pt); let gb = sm.get(i.s); if (!gb) sm.set(i.s, gb = new GB()); i.f(gb); }
        const out = { parts: [], tris: 0, calls: 0, anim: this.anim, ud: this.ud }, M = mats();
        for (const [name, sm] of by) {
          const P = { name, pv: this.pv[name], meshes: [] };
          for (const [s, gb] of sm) {
            if (!gb.p.length) continue; const geo = gb.build(); let mat, glow = false;
            if (this.rust && !s.startsWith('t:')) { const ca = geo.attributes.color, a = ca.array, dead = s === 'g' || s === 'a'; for (let v = 0; v < ca.count; v++) { const n = ((v / 3 | 0) * 2654435761 >>> 0) % 100 / 100, k = dead ? .3 : .5 + n * .25; a[v * 3] = a[v * 3] * (1 - k) + .48 * k; a[v * 3 + 1] = a[v * 3 + 1] * (1 - k) + .3 * k; a[v * 3 + 2] = a[v * 3 + 2] * (1 - k) + .18 * k; } }
            if (s.startsWith('t:')) { glow = s.endsWith('!'); mat = texMat(glow ? s.slice(2, -1) : s.slice(2), glow); }
            else { mat = M[s] || M.b; glow = s === 'g' || s === 'a'; }
            P.meshes.push({ geo, mat, glow, s }); out.tris += gb.p.length / 9; out.calls++;
          }
          out.parts.push(P);
        }
        return out;
      }
    }
    // a fresh object tree from a cached template (geometry and materials shared)
    function inst(T, id) {
      const g = new THREE.Group(), P = {}, glow = [], ph = Math.random() * 20;
      for (const pt of T.parts) {
        let pg = g; if (pt.name) { pg = new THREE.Group(); pg.position.fromArray(pt.pv); pg.userData.p0 = pt.pv; g.add(pg); P[pt.name] = pg; }
        for (const m of pt.meshes) { const me = new THREE.Mesh(m.geo, m.mat); if (m.s === 'w' || m.s === 'a' || m.mat.transparent) me.renderOrder = 2; pg.add(me); if (m.glow) glow.push(me); }
      }
      const ud = T.ud || {};
      g.userData = { id, glow, spin: (ud.spin || []).map(n => P[n]).filter(Boolean), anim: T.anim ? t => T.anim(P, t + ph) : null, parts: P, tris: T.tris, calls: T.calls,
        spots: ud.spots || [], ceil: ud.ceil || 0 };
      if (ud.ctl) Object.assign(g.userData, ud.ctl(P));
      return g;
    }
    // the rarity show: a few glinting sparkles over legendary and mythical pieces
    function sparkle(h, f) {
      const W = f.w * C, D = f.d * C, wall = f.at === 'wall', top = wall ? 1.4 * C : Math.max(1, f.h) * C * .92 + 3, n = f.r >= 4 ? 6 : 4;
      const cs = f.r >= 4 ? ['#ff5a7e', '#ffe27a', '#ff9ab6'] : ['#ffe27a', '#fff6c8'];
      h.p('spk', wall ? [0, top, -D / 2 + 3] : [0, top, 0]);
      for (let k = 0; k < n; k++) {
        const a = k / n * T2, rx = W * .42, rz = wall ? 0 : D * .38, y = Math.sin(k * 2.3) * 3;
        if (wall) h.s(Math.cos(a) * rx, Math.sin(a) * Math.max(8, (f.h || 1) * C * .42), 2, 1.3, cs[k % cs.length], { oct: 1, s: 'g', d: 1, sy: 1.9 });
        else h.s(Math.cos(a) * rx, y, Math.sin(a) * rz, 1.3, cs[k % cs.length], { oct: 1, s: 'g', d: 1, sy: 1.9 });
      }
      const a0 = h.anim;
      h.anim = (P, t) => { if (a0) a0(P, t); const s = P.spk; if (!s) return; if (wall) { s.rotation.z = Math.sin(t * .7) * .15; } else s.rotation.y = t * .5; const k = .75 + .35 * Math.abs(Math.sin(t * 2.2)); s.scale.setScalar(k); };
      h.p();
    }
    /* ---------- the canvas pictures (screens, paintings, neon) ---------- */
    const fnt = (s, b) => (b ? '900 ' : '') + s + "px 'Lilita One', 'Arial Black', sans-serif";
    function neonT(g, s, x, y, size, c, o) {
      o = o || {}; g.font = fnt(size); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.shadowColor = c; g.shadowBlur = size * .45; g.strokeStyle = c; g.lineWidth = size * .16; g.strokeText(s, x, y);
      g.shadowBlur = size * .2; g.lineWidth = size * .07; g.strokeStyle = o.core || '#ffffff'; g.strokeText(s, x, y); g.shadowBlur = 0;
    }
    function neonP(g, c, w, f) { g.lineJoin = g.lineCap = 'round'; g.shadowColor = c; g.shadowBlur = w * 2.2; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); f(g); g.stroke(); g.shadowBlur = w * .8; g.strokeStyle = '#fff'; g.lineWidth = w * .38; g.beginPath(); f(g); g.stroke(); g.shadowBlur = 0; }
    const heartP = (g, cx, cy, s) => { g.moveTo(cx, cy + s * .9); g.bezierCurveTo(cx - s * 1.5, cy - s * .1, cx - s * .8, cy - s * 1.1, cx, cy - s * .45); g.bezierCurveTo(cx + s * .8, cy - s * 1.1, cx + s * 1.5, cy - s * .1, cx, cy + s * .9); };
    const zHead = (g, x, y, s, skin) => {   // a cartoon zombie head
      g.fillStyle = skin || '#7fb86a'; g.beginPath(); g.ellipse(x, y, s, s * 1.12, 0, 0, T2); g.fill();
      g.fillStyle = '#fff4c8'; g.beginPath(); g.arc(x - s * .38, y - s * .15, s * .26, 0, T2); g.arc(x + s * .4, y - s * .1, s * .2, 0, T2); g.fill();
      g.fillStyle = '#c0161e'; g.beginPath(); g.arc(x - s * .38, y - s * .15, s * .1, 0, T2); g.arc(x + s * .4, y - s * .1, s * .08, 0, T2); g.fill();
      g.fillStyle = '#2a1416'; g.fillRect(x - s * .45, y + s * .4, s * .9, s * .22); g.fillStyle = '#f3ead8'; for (let i = 0; i < 4; i++) g.fillRect(x - s * .4 + i * s * .23, y + s * .4, s * .1, s * .1);
    };
    Object.assign(DRAW, {
      tvbars: [128, 96, (g, w, h) => { const cs = ['#e8e8e8', '#ffe14a', '#4de0e0', '#4ade4a', '#e04ae0', '#e04a4a', '#4a4ae0']; cs.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * w / 7, 0, w / 7 + 1, h * .68); }); g.fillStyle = '#16181e'; g.fillRect(0, h * .68, w, h); txt(g, 'NO SIGNAL', w / 2, h * .84, fnt(16), '#ffffff'); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); }],
      tvshow: [128, 72, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#5ab8ff'); s.addColorStop(1, '#bfe8ff'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(98, 18, 10, 0, T2); g.fill(); g.fillStyle = '#5cbf4a'; g.beginPath(); g.ellipse(30, h, 60, 26, 0, 0, T2); g.fill(); g.fillStyle = '#3f9a3a'; g.beginPath(); g.ellipse(110, h + 4, 50, 22, 0, 0, T2); g.fill(); g.fillStyle = '#ff4d4d'; g.fillRect(50, 44, 30, 9); g.fillRect(56, 37, 16, 8); g.fillStyle = '#222'; g.beginPath(); g.arc(57, 54, 4, 0, T2); g.arc(74, 54, 4, 0, T2); g.fill(); txt(g, 'CH 3', 16, 10, fnt(10), '#ffffff', 'center', 3); }],
      cine: [256, 112, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1b1440'); s.addColorStop(1, '#d4593a'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(190, 34, 20, 0, T2); g.fill(); g.fillStyle = '#120f1e'; for (let i = 0; i < 12; i++) { const bw = 14 + (i * 37) % 18, bh = 24 + (i * 53) % 46; g.fillRect(i * 22, h - bh, bw, bh); } g.fillStyle = '#120f1e'; for (const x of [70, 96, 150]) { g.beginPath(); g.arc(x, h - 34, 6, 0, T2); g.fill(); g.fillRect(x - 6, h - 28, 12, 22); g.fillRect(x, h - 26, 14, 4); } txt(g, 'NIGHT OF THE DEAD', w / 2, 18, fnt(20), '#ff3b3b', 'center', 4); }],
      gamescr: [128, 72, (g, w, h) => { g.fillStyle = '#20163a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3ad0ff'; for (let i = 0; i < 6; i++) g.fillRect(i * 24 - 4, 40 - (i % 3) * 8, 18, 40); g.fillStyle = '#ff3bd0'; g.fillRect(0, 56, w, 16); zHead(g, 84, 34, 9); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(84, 34, 14, 0, T2); g.moveTo(84, 16); g.lineTo(84, 52); g.moveTo(66, 34); g.lineTo(102, 34); g.stroke(); txt(g, '9999', 22, 9, fnt(11), '#ffe14a'); g.fillStyle = '#4dff7a'; g.fillRect(4, 62, 40, 5); }],
      cams: [128, 96, (g, w, h) => { g.fillStyle = '#0c1410'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = (i % 2) * 64, y = Math.floor(i / 2) * 48; g.fillStyle = ['#2c4a3a', '#33503f', '#28443a', '#2f4d40'][i]; g.fillRect(x + 2, y + 2, 60, 44); g.fillStyle = '#5f8a6e'; g.fillRect(x + 6, y + 30, 52, 3); g.fillStyle = '#183024'; g.beginPath(); g.arc(x + 20 + i * 7, y + 22, 5, 0, T2); g.fill(); g.fillRect(x + 16 + i * 7, y + 26, 8, 14); txt(g, 'CAM ' + (i + 1), x + 16, y + 9, fnt(8), '#bfffcf'); g.fillStyle = '#ff2e2e'; g.beginPath(); g.arc(x + 54, y + 8, 3, 0, T2); g.fill(); } g.fillStyle = 'rgba(160,255,190,.10)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1); }],
      azom: [96, 96, (g, w, h) => { g.fillStyle = '#10241a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e5a3a'; g.fillRect(0, 70, w, 26); zHead(g, 30, 52, 11); zHead(g, 68, 46, 13, '#9fd07a'); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(48, 90); g.lineTo(40, 76); g.lineTo(56, 76); g.fill(); txt(g, 'SCORE 04210', w / 2, 10, fnt(10), '#4dff7a'); txt(g, 'WAVE 7', w / 2, 24, fnt(9), '#ff5a5a'); }],
      mqzom: [128, 40, (g, w, h) => { g.fillStyle = '#2a1150'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a2a90'; for (let i = 0; i < w; i += 16) g.fillRect(i, 0, 8, h); txt(g, 'ZOMBIE', w / 2, 13, fnt(15), '#8dff5a', 'center', 4, '#0c2a0c'); txt(g, 'SMASH!', w / 2, 30, fnt(14), '#ffd23f', 'center', 4, '#3a1a00'); }],
      arace: [96, 96, (g, w, h) => { g.fillStyle = '#ff9a4a'; g.fillRect(0, 0, w, 40); g.fillStyle = '#ffd86a'; g.beginPath(); g.arc(48, 40, 16, PI, 0); g.fill(); g.fillStyle = '#3a8a3a'; g.fillRect(0, 40, w, 56); g.fillStyle = '#3a3c44'; g.beginPath(); g.moveTo(42, 40); g.lineTo(54, 40); g.lineTo(96, 96); g.lineTo(0, 96); g.fill(); g.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) g.fillRect(47 - i, 46 + i * 13, 2 + i * 2, 6 + i * 2); g.fillStyle = '#ff2e4d'; g.fillRect(34, 72, 28, 12); g.fillRect(39, 66, 18, 7); g.fillStyle = '#111'; g.fillRect(32, 82, 8, 6); g.fillRect(56, 82, 8, 6); txt(g, '187 MPH', 26, 8, fnt(10), '#ffffff', 'center', 3); txt(g, 'LAP 2/3', 74, 8, fnt(9), '#ffe14a', 'center', 3); }],
      mqrace: [128, 40, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#16181e'); s.addColorStop(1, '#3a0d10'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#ff6a1a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 15, h); g.lineTo(i * 15 + 7, h - 14 - (i % 3) * 5); g.lineTo(i * 15 + 14, h); g.fill(); } txt(g, 'ROAD RAGE', w / 2, 17, fnt(19), '#ffe14a', 'center', 5, '#7a0d0d'); }],
      pbfield: [64, 128, (g, w, h) => { g.fillStyle = '#1a2a6a'; g.fillRect(0, 0, w, h); const cs = ['#ff3b6b', '#ffd23f', '#3affd0']; for (let i = 0; i < 3; i++) { g.fillStyle = cs[i]; g.beginPath(); g.arc(16 + i * 16, 28 + (i % 2) * 14, 7, 0, T2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(16 + i * 16, 28 + (i % 2) * 14, 3, 0, T2); g.fill(); } g.strokeStyle = '#ff9a2a'; g.lineWidth = 3; g.beginPath(); g.arc(32, 60, 22, PI * 1.1, PI * 1.9); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(14, 112); g.lineTo(28, 118); g.lineTo(14, 116); g.moveTo(50, 112); g.lineTo(36, 118); g.lineTo(50, 116); g.fill(); g.fillStyle = '#c8d0dc'; g.beginPath(); g.arc(38, 90, 3, 0, T2); g.fill(); txt(g, 'BONUS', 32, 76, fnt(9), '#ffe14a'); }],
      pbglass: [128, 80, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ff3b8a'); s.addColorStop(1, '#5a1aa0'); g.fillStyle = s; g.fillRect(0, 0, w, h); zHead(g, 26, 44, 14); zHead(g, 102, 44, 14, '#9fd07a'); txt(g, 'DEAD', w / 2, 26, fnt(22), '#ffe14a', 'center', 5, '#2a0a3a'); txt(g, 'BALL', w / 2, 52, fnt(22), '#ffffff', 'center', 5, '#2a0a3a'); g.fillStyle = '#16181e'; g.fillRect(30, 66, 68, 11); txt(g, '1,250,000', w / 2, 72, fnt(9), '#ff7a3a'); }],
      claw: [128, 32, (g, w, h) => { g.fillStyle = '#ff4fa8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffe14a' : '#ffffff'; g.beginPath(); g.arc(6 + i * 10.6, 4, 2.5, 0, T2); g.arc(6 + i * 10.6, 28, 2.5, 0, T2); g.fill(); } txt(g, 'CLAW CRAZE', w / 2, 16, fnt(16), '#ffffff', 'center', 4, '#8a0a4a'); }],
      soda: [64, 128, (g, w, h) => { g.fillStyle = '#d8202e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 70); g.bezierCurveTo(20, 50, 44, 90, 64, 64); g.lineTo(64, 74); g.bezierCurveTo(44, 100, 20, 60, 0, 80); g.fill(); g.save(); g.translate(32, 36); g.rotate(-.2); txt(g, 'Fizz', 0, 0, fnt(20), '#ffffff', 'center', 4, '#7a0a10'); g.restore(); for (let i = 0; i < 3; i++) { g.fillStyle = '#7a0a10'; g.fillRect(8 + i * 18, 92, 12, 26); g.fillStyle = '#ffffff'; g.fillRect(11 + i * 18, 99, 6, 8); } }],
      land: [128, 64, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#f6b26b'); s.addColorStop(.6, '#ffe2a8'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#fff0b0'; g.beginPath(); g.arc(88, 30, 9, 0, T2); g.fill(); g.fillStyle = '#7a6aa0'; g.beginPath(); g.moveTo(0, 46); g.lineTo(26, 20); g.lineTo(52, 44); g.lineTo(78, 24); g.lineTo(110, 46); g.lineTo(128, 34); g.lineTo(128, 64); g.lineTo(0, 64); g.fill(); g.fillStyle = '#4f8a4a'; g.fillRect(0, 50, w, 14); g.fillStyle = '#5aa0d8'; g.beginPath(); g.moveTo(40, 64); g.quadraticCurveTo(70, 52, 120, 64); g.fill(); g.fillStyle = '#2f5f30'; for (const x of [12, 22, 104]) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x - 5, 56); g.lineTo(x + 5, 56); g.fill(); } }],
      abst: [128, 64, (g, w, h) => { g.fillStyle = '#f4efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#e03a3a'; g.fillRect(8, 6, 40, 30); g.fillStyle = '#2f5fd0'; g.beginPath(); g.arc(80, 36, 20, 0, T2); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(52, 60); g.lineTo(76, 8); g.lineTo(100, 60); g.fill(); g.strokeStyle = '#16181e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(40, 20, 70, 70, 128, 30); g.stroke(); g.fillStyle = '#16181e'; g.fillRect(104, 6, 14, 52); }],
      zport: [64, 128, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#3a2a40'); s.addColorStop(1, '#1a1220'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#5a1a20'; g.beginPath(); g.moveTo(8, 128); g.lineTo(14, 86); g.lineTo(50, 86); g.lineTo(56, 128); g.fill(); g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(26, 86); g.lineTo(32, 100); g.lineTo(38, 86); g.fill(); zHead(g, 32, 60, 18); g.fillStyle = '#2a3a1a'; g.beginPath(); g.ellipse(32, 44, 18, 8, 0, PI, 0); g.fill(); }],
      poster: [64, 96, (g, w, h) => { g.fillStyle = '#1a1420'; g.fillRect(0, 0, w, h); const s = g.createRadialGradient(32, 50, 4, 32, 50, 40); s.addColorStop(0, '#ff7a2a'); s.addColorStop(1, '#3a0a14'); g.fillStyle = s; g.fillRect(3, 18, 58, 60); g.fillStyle = '#100a10'; for (const [x, k] of [[16, .8], [32, 1], [48, .8]]) { g.beginPath(); g.arc(x, 52 - k * 6, 6 * k, 0, T2); g.fill(); g.fillRect(x - 6 * k, 56 - k * 6, 12 * k, 22 * k); } txt(g, 'ATTACK', 32, 9, fnt(13), '#ffe14a'); txt(g, 'OF THE DEAD', 32, 86, fnt(10), '#ff3b3b'); g.fillStyle = '#7a7a80'; g.fillRect(8, 92, 48, 2); }],
      clock: [64, 64, (g, w, h) => { g.fillStyle = '#f6f1e4'; g.beginPath(); g.arc(32, 32, 31, 0, T2); g.fill(); g.fillStyle = '#16181e'; for (let i = 0; i < 12; i++) { const a = i / 12 * T2; g.save(); g.translate(32 + Math.sin(a) * 25, 32 - Math.cos(a) * 25); g.rotate(a); g.fillRect(-1.5, -3.5, 3, i % 3 ? 4 : 8); g.restore(); } txt(g, 'BLVD', 32, 44, fnt(7), '#c0161e'); }],
      dart: [64, 64, (g, w, h) => { g.fillStyle = '#16181e'; g.beginPath(); g.arc(32, 32, 32, 0, T2); g.fill(); for (let i = 0; i < 20; i++) { const a0 = (i - .5) / 20 * T2, a1 = (i + .5) / 20 * T2; for (const [r0, r1, c] of [[27, 29, i % 2 ? '#2f9a4a' : '#d8202e'], [8, 27, i % 2 ? '#f3e6c8' : '#16181e'], [16, 18, i % 2 ? '#2f9a4a' : '#d8202e']]) { g.fillStyle = c; g.beginPath(); g.arc(32, 32, r1, a0, a1); g.arc(32, 32, r0, a1, a0, true); g.fill(); } } g.fillStyle = '#2f9a4a'; g.beginPath(); g.arc(32, 32, 5, 0, T2); g.fill(); g.fillStyle = '#d8202e'; g.beginPath(); g.arc(32, 32, 2.5, 0, T2); g.fill(); }],
      warmap: [128, 128, (g, w, h) => { g.fillStyle = '#d9c79a'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fc4d8'; g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(50, 80, 70, 128); g.lineTo(0, 128); g.fill(); g.strokeStyle = '#8a7650'; g.lineWidth = 4; for (let i = 16; i < w; i += 28) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 6, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i - 8); g.stroke(); } g.fillStyle = '#b8a678'; for (let i = 0; i < 14; i++) g.fillRect(20 + (i * 37) % 100, 8 + (i * 53) % 100, 10, 8); g.strokeStyle = '#c0161e'; g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(20, 30); g.lineTo(60, 50); g.lineTo(100, 40); g.stroke(); g.setLineDash([]); for (const [x, y] of [[100, 40], [60, 90], [30, 60]]) { g.strokeStyle = '#c0161e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y - 6); g.lineTo(x + 6, y + 6); g.moveTo(x + 6, y - 6); g.lineTo(x - 6, y + 6); g.stroke(); } g.strokeStyle = '#2f5fd0'; g.beginPath(); g.arc(20, 30, 7, 0, T2); g.stroke(); }],
      tomb: [64, 64, (g, w, h) => { g.fillStyle = '#9b968c'; g.fillRect(0, 0, w, h); txt(g, 'R.I.P.', 32, 22, fnt(16), '#55524c'); g.fillStyle = '#6f6a62'; g.fillRect(16, 36, 32, 3); g.fillRect(20, 44, 24, 3); g.strokeStyle = '#6f6a62'; g.lineWidth = 2; g.beginPath(); g.moveTo(50, 0); g.lineTo(44, 14); g.lineTo(52, 22); g.stroke(); }],
      flag: [128, 80, (g, w, h) => { g.fillStyle = '#16181e'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8202e'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); g.fillStyle = '#f3ead8'; g.beginPath(); g.ellipse(64, 36, 16, 15, 0, 0, T2); g.fill(); g.fillRect(56, 44, 16, 12); g.fillStyle = '#16181e'; g.beginPath(); g.arc(58, 36, 5, 0, T2); g.arc(70, 36, 5, 0, T2); g.fill(); g.fillRect(60, 50, 2, 6); g.fillRect(64, 50, 2, 6); g.fillRect(68, 50, 2, 6); g.strokeStyle = '#f3ead8'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 22); g.lineTo(88, 62); g.moveTo(88, 22); g.lineTo(40, 62); g.stroke(); }, 0, 1],
      mirror: [32, 64, (g, w, h) => { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#d6f0ff'); s.addColorStop(.5, '#8fb8d0'); s.addColorStop(1, '#c8e6f6'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(4, 30); g.lineTo(14, 10); g.lineTo(18, 10); g.lineTo(8, 30); g.fill(); g.beginPath(); g.moveTo(10, 46); g.lineTo(26, 16); g.lineTo(28, 20); g.lineTo(13, 48); g.fill(); }],
      nskull: [128, 128, (g, w, h) => { neonP(g, '#3affd0', 6, g => { g.moveTo(34, 70); g.bezierCurveTo(20, 10, 108, 10, 94, 70); g.lineTo(88, 84); g.lineTo(88, 100); g.lineTo(40, 100); g.lineTo(40, 84); g.closePath(); }); neonP(g, '#ff3bd0', 5, g => { g.moveTo(66, 56); g.arc(52, 56, 11, 0, T2); g.moveTo(87, 56); g.arc(76, 56, 11, 0, T2); g.moveTo(58, 82); g.lineTo(64, 72); g.lineTo(70, 82); g.moveTo(52, 92); g.lineTo(52, 100); g.moveTo(64, 92); g.lineTo(64, 100); g.moveTo(76, 92); g.lineTo(76, 100); }); }, 1],
      nopen: [128, 64, (g, w, h) => { neonP(g, '#3a8bff', 4, g => g.rect(6, 6, 116, 52)); neonT(g, 'OPEN', 64, 34, 34, '#ff2e4d'); }, 1],
      ndeb: [256, 128, (g, w, h) => { neonT(g, 'DEAD END', 128, 38, 44, '#ff2e8a'); neonT(g, 'BLVD', 128, 90, 50, '#3affd0'); neonP(g, '#ffd23f', 4, g => { g.moveTo(26, 90); g.lineTo(70, 90); g.moveTo(186, 90); g.lineTo(230, 90); g.lineTo(220, 80); g.moveTo(230, 90); g.lineTo(220, 100); }); }, 1],
      narrow: [128, 64, (g, w, h) => { neonP(g, '#ffd23f', 6, g => { g.moveTo(8, 24); g.lineTo(78, 24); g.lineTo(78, 10); g.lineTo(120, 32); g.lineTo(78, 54); g.lineTo(78, 40); g.lineTo(8, 40); g.closePath(); }); neonT(g, 'GO', 42, 33, 14, '#ff4d4d'); }, 1],
      nheart: [64, 64, (g, w, h) => { neonP(g, '#ff3b8a', 5, g => heartP(g, 32, 34, 16)); neonP(g, '#ffffff', 2, g => { g.moveTo(22, 26); g.quadraticCurveTo(24, 20, 30, 22); }); }, 1],
      menu: [64, 32, (g, w, h) => { g.fillStyle = '#1e2a22'; g.fillRect(0, 0, w, h); txt(g, 'MENU', 32, 8, fnt(8), '#ffffff'); g.fillStyle = '#d8e8d8'; for (let i = 0; i < 3; i++) g.fillRect(6, 15 + i * 5, 34 - i * 6, 2); txt(g, '$5', 54, 22, fnt(8), '#ffd23f'); }],
      ham: [64, 32, (g, w, h) => { g.fillStyle = '#0a1a10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4dff7a'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < w; x++) g.lineTo(x, 16 + Math.sin(x * .45) * 8 * Math.sin(x * .07)); g.stroke(); txt(g, '146.52', 48, 6, fnt(7), '#ffd23f'); }],
      peg: [128, 96, (g, w, h) => { g.fillStyle = '#b89a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a5a3a'; for (let x = 4; x < w; x += 8) for (let y = 4; y < h; y += 8) g.fillRect(x, y, 2, 2); }],
      pegd: [128, 48, (g, w, h) => { g.fillStyle = '#4a5260'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2f38'; for (let x = 3; x < w; x += 6) for (let y = 3; y < h; y += 6) g.fillRect(x, y, 2, 2); }],
      books: [128, 48, (g, w, h) => { const r = mulberry(7), cs = ['#c0392b', '#2f6fb0', '#3a8a4a', '#e8b23a', '#7a3ab0', '#e8e2d0', '#d86a2a', '#2a9a9a']; g.fillStyle = '#3a2014'; g.fillRect(0, 0, w, h); let x = 1; while (x < w - 2) { const bw = 3 + (r() * 4 | 0), bh = h * (.7 + r() * .3), c = cs[r() * cs.length | 0]; if (r() < .1) { x += bw; continue; } g.fillStyle = c; g.fillRect(x, h - bh, bw - .6, bh); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, h - bh + 4, bw - .6, 2); g.fillRect(x, h - 8, bw - .6, 1.5); x += bw; } }],
      ecg: [64, 32, (g, w, h) => { g.fillStyle = '#0e1a24'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3affd0'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 18); for (const [x, y] of [[18, 18], [22, 6], [26, 28], [30, 18], [64, 18]]) g.lineTo(x, y); g.stroke(); txt(g, '12:00', 48, 7, fnt(8), '#ffffff'); }],
    });
    /* ---------- little shared pieces ---------- */
    const legs4 = (h, w, d, y, ht, s, c, o) => { for (const a of [-1, 1]) for (const b of [-1, 1]) h.b(a * (w / 2 - s / 2), y, b * (d / 2 - s / 2), s, ht, s, c, o); };
    const pot = (h, x, z, r, ht, c, y) => { y = y || 0; h.c(x, y, z, r * .75, ht, c, { r2: r, n: 8 }); h.c(x, y + ht - 1.4, z, r * 1.08, 1.8, shd(c, .14), { n: 8, d: 1 }); h.c(x, y + ht - .3, z, r * .92, .6, K.soil, { n: 8, open: 0, d: 1 }); };
    // a row of books: only the spines and tops (they stand shoulder to shoulder)
    function books(h, x0, x1, y, z, dep, ht, rnd, o) {
      const cs = ['#b8392b', '#2f6fb0', '#3a8a4a', '#e0a030', '#7a4aa0', '#e2d8c4', '#2a2d35', '#b0603a', '#2a8a8a'];
      for (let x = x0; x < x1 - 1.2;) {
        const bw = Math.min(1.5 + rnd() * 1.6, x1 - x), bh = ht * (.68 + rnd() * .32), c = col(cs[Math.floor(rnd() * cs.length)]), zf = z + dep / 2, zb = z - dep / 2, xa = x, xb = x + bw - .25;
        h.add(o, 4, bw * bh, gb => { gb.quad([xa, y, zf], [xb, y, zf], [xb, y + bh, zf], [xa, y + bh, zf], c); gb.quad([xa, y + bh, zf], [xb, y + bh, zf], [xb, y + bh, zb], [xa, y + bh, zb], c); });
        if (rnd() < .12) { x += bw + .6; } x += bw;
      }
    }
    const pillow = (h, x, y, z, w, c, o) => h.s(x, y, z, 1, c, Object.assign({ sx: w / 2, sy: 1.8, sz: 3.6 }, o));
    const bulbG = (h, x, y, z, r, c) => { h.s(x, y, z, r, c || '#fff3b0', { s: 'g' }); };
    const leafBall = (h, x, y, z, r, c, o) => h.s(x, y, z, r, c, Object.assign({ q: 1 }, o));
    const screen = (h, key, x, y, z, w, ht, o) => h.tx(key, x, y, z, w, ht, Object.assign({ glow: 1 }, o));
    // a cartoon figure in one colour (statues): feet at y0, facing +Z, s scale, pose 'hero' | 'zombie'
    function figure(h, x, y0, z, s, c, pose, o) {
      const c2 = shd(c, -.12), c3 = shd(c, .12);
      for (const sd of [-1, 1]) { h.c(x + sd * 3 * s, y0, z, 2.3 * s, 12 * s, c2, Object.assign({ n: 7, r2: 2.6 * s }, o)); h.b(x + sd * 3 * s, y0, z + 1 * s, 4.6 * s, 2.6 * s, 7 * s, c2, o); }
      h.b(x, y0 + 11 * s, z, 12 * s, 6 * s, 8 * s, c2, o);
      h.b(x, y0 + 16 * s, z, 14 * s, 13 * s, 9 * s, c, Object.assign({ rx: pose === 'zombie' ? .18 : 0 }, o));
      h.s(x, y0 + 35 * s, z + (pose === 'zombie' ? 3 * s : 0), 7.2 * s, c3, Object.assign({ q: 1 }, o));
      if (pose === 'zombie') {
        for (const sd of [-1, 1]) h.l([x + sd * 8 * s, y0 + 27 * s, z + 1 * s], [x + sd * 7 * s, y0 + 26 * s, z + 13 * s], 2.2 * s, c, Object.assign({ n: 6 }, o));
        h.s(x - 2.6 * s, y0 + 36 * s, z + 9.4 * s, 1.4 * s, c2, o); h.s(x + 2.6 * s, y0 + 36 * s, z + 9.4 * s, 1.4 * s, c2, o); h.b(x, y0 + 31 * s, z + 8.6 * s, 5 * s, 1.4 * s, 1 * s, c2, o);
      } else {
        h.l([x - 8 * s, y0 + 28 * s, z], [x - 9 * s, y0 + 18 * s, z + 1 * s], 2.2 * s, c, Object.assign({ n: 6 }, o));                     // the left arm down
        h.l([x + 8 * s, y0 + 28 * s, z], [x + 11 * s, y0 + 39 * s, z + 1 * s], 2.2 * s, c, Object.assign({ n: 6 }, o));                   // the right arm raised
        h.b(x + 11.5 * s, y0 + 38 * s, z + 1 * s, 2.4 * s, 16 * s, 2.4 * s, c3, Object.assign({ rz: -.2 }, o));                       // the bat held high
        h.s(x, y0 + 39.6 * s, z - .6 * s, 7.4 * s, c2, Object.assign({ hemi: 1, sy: .7 }, o));                                    // hair
        h.b(x, y0 + 21 * s, z - 6 * s, 8 * s, 9 * s, 4 * s, c2, o);                                                                  // a backpack
        h.b(x, y0 + 26 * s, z + 4.6 * s, 14.4 * s, 2 * s, 1 * s, c3, Object.assign({ rz: .5, d: 1 }, o));                          // the strap
      }
    }
    const plinth = (h, w, d, ht, c, trim) => { h.b(0, 0, 0, w, ht, d, c); h.b(0, ht, 0, w - 2, 1.4, d - 2, trim || shd(c, .15)); h.b(0, 0, 0, w + 1.4, 1.6, d + 1.4, shd(c, -.15)); };
    const plaque = (h, y, z, w) => { h.b(0, y, z + .3, w, 3, .7, K.goldD); h.b(0, y + .7, z + .8, w * .7, .5, .3, K.ink, { d: 1 }); };
    // a coloured ring of quads (rugs, umbrellas): alternating colours around a centre
    function fan(h, x, y, z, r, rTop, yTop, n, cs, o) {
      for (let i = 0; i < n; i++) {
        const a0 = i / n * T2, a1 = (i + 1) / n * T2, c = cs[i % cs.length];
        h.tri([x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], [x, y + yTop, z], c, o);
        if (o && o.ds) h.tri([x + Math.sin(a1) * r, y, z + Math.cos(a1) * r], [x + Math.sin(a0) * r, y, z + Math.cos(a0) * r], [x, y + yTop, z], shd(c, -.25), o);
      }
    }

    /* ---------- the 145 furniture models (W, D: footprint in units; front +Z) ---------- */
    const FM = {
      /* seating */
      couch_old(h) {
        const c = '#8b7046';
        for (const x of [-25, 25]) for (const z of [-6, 6]) h.b(x, 0, z, 3, 2.5, 3, K.woodD, { d: 1 });
        h.b(0, 2.5, 0, 58, 6, 17, shd(c, -.2)); h.b(0, 8.5, -6.3, 54, 12, 5, c, { rx: -.12 });
        for (const x of [-26.5, 26.5]) h.b(x, 8.5, 0, 5, 6.5, 17, c, { top: shd(c, .12) });
        h.b(-16.3, 8.5, 1.6, 16.3, 3.6, 13, shd(c, .08)); h.b(0, 8.3, 1.6, 16.3, 2.6, 13, shd(c, .02), { rz: .03 }); h.b(16.3, 8.5, 1.6, 16.3, 3.6, 13, '#6f7f8a');
        h.b(12, 13, -3.3, 8, 6, .8, '#5f7a8a', { rx: -.12, rz: .12, d: 1 }); h.b(-12, 12, -3.1, 11, 1.8, .8, '#c9c7bd', { rx: -.12, rz: -.5, d: 1 }); h.b(-12, 12, -3.1, 11, 1.8, .8, '#c9c7bd', { rx: -.12, rz: .5, d: 1 });
        h.s(-26.5, 15.2, 4, 2.4, '#f2eee2', { d: 1 }); h.b(-15, 12.1, 5, 6, .4, 4, '#3a3226', { d: 1, ry: .3 });
        h.ud.spots = [-17, 0, 17].map(x => ({ x, y: 11, z: 3, a: 0, k: 'seat' }));
      },
      armchair(h) {
        const c = '#9a4e3a'; legs4(h, 15, 14, 0, 2.5, 2, K.woodD, { d: 1 });
        h.b(0, 2.5, 0, 17, 6, 16, shd(c, -.15)); h.b(0, 8.5, 1.5, 11, 3, 12, shd(c, .1)); h.b(0, 8.5, -6, 17, 13, 4, c, { rx: -.1 });
        for (const x of [-7, 7]) { h.b(x, 8.5, .5, 3.4, 5.5, 15, c); h.c(x, 14, .5, 1.9, 15, shd(c, .1), { ax: 'z', n: 6, d: 1 }); }
        h.b(0, 17, -4.4, 8, 6, .6, '#efe8d4', { rx: -.1, d: 1 });
        h.ud.spots = [{ x: 0, y: 11.5, z: 2, a: 0, k: 'seat' }];
      },
      beanbag(h) { const c = '#e0573b'; h.s(0, 5, .5, 1, c, { q: 1, sx: 8.6, sy: 5.4, sz: 8.6 }); h.s(0, 9, -3.5, 1, shd(c, .1), { q: 1, sx: 6.6, sy: 4.6, sz: 4.4 }); h.s(1, 10.2, 2, 1, shd(c, -.12), { sx: 4, sy: .6, sz: 3, d: 1 }); h.ud.spots = [{ x: 0, y: 8, z: 1, a: 0, k: 'seat' }]; },
      sofa(h) {
        const c = '#5c3322', cl2 = shd(c, .12);
        for (const x of [-26, 26]) for (const z of [-6, 6]) h.c(x, 0, z, 1.1, 3, K.chrome, { n: 6, d: 1 });
        h.b(0, 3, 0, 58, 6, 17, shd(c, -.12)); h.b(0, 9, -6.2, 54, 13, 5, c, { rx: -.1 });
        for (const x of [-26.5, 26.5]) { h.b(x, 9, .4, 5, 6, 16, c); h.c(x, 15, .4, 3, 16.4, cl2, { ax: 'z', n: 8 }); }
        for (const x of [-12, 12]) h.b(x, 9, 1.7, 23.6, 3.8, 13, cl2);
        for (const x of [-18, -6, 6, 18]) for (const y of [14, 18]) h.s(x, y, -3.8 + (y - 14) * -.1, .7, shd(c, -.3), { d: 1, oct: 1 });
        pillow(h, -19, 15.5, -2, 9, '#d9b25a', { rz: .3, d: 1 });
        h.ud.spots = [-14, 0, 14].map(x => ({ x, y: 12.8, z: 3, a: 0, k: 'seat' }));
      },
      sectional(h) {
        const c = '#56688a', cl2 = shd(c, .12), cd = shd(c, -.15);
        h.b(0, 1, -24, 60, 7, 12, cd); h.b(-24, 1, 6, 12, 7, 48, cd);
        h.b(2, 8, -27.6, 56, 13, 4.8, c); h.b(-27.6, 8, 4, 4.8, 13, 52, c);
        for (const x of [-8, 8, 22]) h.b(x, 8, -22, 13.6, 3.6, 11.6, cl2); for (const z of [-8, 8]) h.b(-22.4, 8, z, 11.6, 3.6, 13.6, cl2);
        h.b(-22.4, 8, 22, 11.6, 3.6, 15, cl2); h.b(28, 8, -24, 4, 7, 12, c); h.b(-24, 0, 29.4, 12, 1, 1.2, K.black, { d: 1 });
        pillow(h, -20, 14, -20, 8, '#ffcf5a', { ry: .8, rz: .3, d: 1 }); pillow(h, 20, 14, -22, 8, '#e46a5a', { rz: -.2, d: 1 }); pillow(h, -22, 14, 18, 8, '#f2eee2', { ry: P2, d: 1 });
        h.b(-20, 11.7, 0, 12, .6, 16, '#d9b25a', { ry: .2, d: 1 });
        h.ud.spots = [{ x: -8, y: 11.6, z: -19, a: 0, k: 'seat' }, { x: 8, y: 11.6, z: -19, a: 0, k: 'seat' }, { x: -20, y: 11.6, z: 6, a: P2, k: 'seat' }];
      },
      recliner(h) {
        const c = '#6e4a36', cl2 = shd(c, .12);
        h.b(0, 0, -4, 18, 9, 18, shd(c, -.15)); h.b(0, 9, -3, 12, 3.4, 14, cl2);
        h.b(0, 9, -13, 16, 16, 5, c, { rx: -.42 }); h.b(0, 22.5, -16.6, 13, 5, 4.6, cl2, { rx: -.42 });
        for (const x of [-7.4, 7.4]) h.b(x, 9, -3.5, 3.4, 6, 16, c, { top: cl2 });
        h.b(0, 6.5, 10, 12, 3.4, 9, cl2, { rx: .25 }); h.b(0, 2, 8, 2, 5, 2, K.metalD, { rx: .6, d: 1 }); h.b(9.4, 7, 2, 1, 4, 1, K.black, { rx: .3, d: 1 });
        h.ud.spots = [{ x: 0, y: 12.4, z: -2, a: 0, k: 'seat' }];
      },
      gaming_chair(h) {
        const c = K.black, a = '#e0263a';
        for (let i = 0; i < 5; i++) { const g = i / 5 * T2; h.b(Math.sin(g) * 4.5, 1.5, Math.cos(g) * 4.5, 1.8, 1.4, 9, K.metalD, { ry: g }); h.s(Math.sin(g) * 8.3, 1, Math.cos(g) * 8.3, 1.1, K.ink, { d: 1 }); }
        h.c(0, 2, 0, 1.2, 8, K.chrome, { n: 6 }); h.b(0, 9.5, .5, 15, 3.2, 15, c, { top: shd(c, .1) }); h.b(0, 10, .5, 7, 2.8, 14.6, a);
        h.b(0, 12, -6.6, 15, 21, 3.4, c, { rx: -.08 }); h.b(0, 13, -5.4, 7, 19, 1.4, a, { rx: -.08 }); for (const x of [-6.8, 6.8]) h.b(x, 13, -5.4, 2.4, 18, 3, a, { rx: -.08, d: 1 });
        h.b(0, 29, -7.8, 10, 4, 3, c, { rx: -.08 }); h.b(0, 25, -5.2, 7, 3, 2, a, { rx: -.08, d: 1 }); h.s(0, 32, -6.8, 1, '#ffffff', { sx: 3, sy: 1.2, sz: .6, d: 1 });
        for (const x of [-8, 8]) { h.b(x, 10, -1, 1.6, 6, 1.6, K.metalD); h.b(x, 16, 0, 2.6, 1.4, 8, c); }
        h.ud.spots = [{ x: 0, y: 12.7, z: 1, a: 0, k: 'seat' }];
      },
      bar_stool(h) {
        h.c(0, 0, 0, 6, 1.2, K.metalD, { n: 10 }); h.c(0, 1.2, 0, 1.2, 14, K.chrome, { n: 6 }); h.t(0, 7, 0, 4.4, .5, K.chrome, { rs: 3, ts: 8 });
        h.c(0, 15, 0, 6.4, 3, '#b8332a', { n: 10 }); h.c(0, 17.6, 0, 6, .6, shd('#b8332a', .12), { n: 10, d: 1 }); h.b(2, 18.1, 1.5, 4, .2, 1.4, '#e8dcc0', { ry: .5, d: 1 }); h.b(-2.5, 18.1, -1, 3, .2, 2, '#c9c7bd', { ry: -.3, d: 1 });
        h.ud.spots = [{ x: 0, y: 18, z: 0, a: 0, k: 'seat' }];
      },
      bench_wood(h) {
        const w = K.woodL, i = K.black;
        for (const x of [-15, 15]) { h.b(x, 0, 0, 2, 10, 13, i, { nb: 1 }); h.b(x, 10, -5.6, 2, 13, 2, i, { rx: -.12 }); h.b(x, 6, 4, 2, 1.4, 3, i); }
        for (const z of [-3.6, 0, 3.6]) h.b(0, 10, z + 1, 38, 1.6, 3.2, z ? w : shd(w, -.08));
        for (const y of [14, 18.5]) h.b(0, y, -6.4 + (y - 14) * -.1, 38, 3, 1.4, w, { rx: -.12 });
        h.ud.spots = [{ x: -9, y: 11.6, z: 1, a: 0, k: 'seat' }, { x: 9, y: 11.6, z: 1, a: 0, k: 'seat' }];
      },
      throne_skull(h) {
        const st = '#3b3540', bn = '#efe6cf', bnD = '#c9bfa4', gd = K.gold, red = '#8e1a2a';
        h.b(0, 0, 0, 38, 3, 36, shd(st, -.2)); h.b(0, 3, 2, 34, 2, 30, red); h.b(0, 5, 0, 30, 9, 26, st, { top: shd(st, .1) }); h.b(0, 14, 2, 26, 3, 22, red);
        h.b(0, 14, -11, 30, 36, 6, st); h.b(0, 50, -11, 24, 6, 5, st);
        for (const x of [-15, 15]) { h.b(x, 14, 0, 4, 8, 22, bnD); h.c(x, 22, 1, 2.6, 22, bn, { ax: 'z', n: 6 }); h.s(x, 22.5, 12, 3.6, bn); h.s(x, 22, 14.6, .9, K.ink, { d: 1, oct: 1 }); }
        for (let k = 0; k < 7; k++) { const x = -15 + k * 5, ht = 8 + (k === 3 ? 12 : Math.abs(3 - k) < 2 ? 7 : 3); h.c(x, 56, -11, 2, ht, k % 2 ? bnD : bn, { r2: 0, n: 5 }); }
        const skull = (x, y, z, s) => { h.s(x, y, z, 4 * s, bn, { q: s > 1 ? 1 : 0, sy: 1.05 }); h.b(x, y - 4.5 * s, z + .6 * s, 4.6 * s, 2.4 * s, 4 * s, bnD); h.b(x - 1.5 * s, y - .2 * s, z + 3.5 * s, 1.8 * s, 1.8 * s, .6 * s, '#ff2e3a', { s: 'g' }); h.b(x + 1.5 * s, y - .2 * s, z + 3.5 * s, 1.8 * s, 1.8 * s, .6 * s, '#ff2e3a', { s: 'g' }); h.b(x, y - 2.4 * s, z + 3.6 * s, .9 * s, 1.2 * s, .4 * s, K.ink, { d: 1 }); };
        skull(0, 45, -7.2, 1.25); skull(-10, 34, -7.6, .85); skull(10, 34, -7.6, .85); skull(-8, 7.5, 13.4, .7); skull(8, 7.5, 13.4, .7);
        h.b(0, 30, -7.9, 28, 1.2, .6, gd); h.b(0, 17, 13.2, 28, 1.2, .8, gd); for (const x of [-15, 15]) h.s(x, 28, -8, 1.8, gd, { oct: 1, sy: 1.6 });
        h.l([-12, 3, 14], [-6, 3.6, 16], .9, bn, { n: 5, d: 1 }); h.s(-12, 3.4, 14, 1.2, bn, { d: 1 }); h.s(-6, 3.6, 16, 1.2, bn, { d: 1 });
        h.ud.spots = [{ x: 0, y: 17, z: 2, a: 0, k: 'seat' }];
      },
      /* beds */
      mattress(h) {
        const m = '#d8d0bb'; h.b(0, 0, 0, 34, 5, 56, m, { top: shd(m, .08) }); h.b(0, 0, 0, 34.4, 1, 56.4, shd(m, -.25), { d: 1 });
        h.b(-6, 5, 8, 9, .3, 7, '#b8a47a', { ry: .4, d: 1 }); h.b(8, 5, 16, 6, .3, 5, '#a89a80', { d: 1 }); pillow(h, -3, 6.4, -21, 18, '#ece6d6', { rz: .06 });
        h.b(2, 5, 10, 32, 2, 26, '#5b6f4a', { ry: .1 }); h.b(-4, 6.6, -2, 22, 2, 8, shd('#5b6f4a', .1), { ry: -.2, rz: .1 }); h.b(-17, 0, 22, 4, 6, 4, '#8a7a5a', { ry: .3, d: 1 });
        h.ud.spots = [{ x: 0, y: 5, z: -2, a: 0, k: 'bed' }];
      },
      bed_single(h) {
        const w = K.wood; h.b(0, 0, 1, 34, 6, 54, w); h.b(0, 0, -26.5, 34, 22, 3, shd(w, .05), { top: shd(w, .2) }); h.b(0, 0, 27.4, 34, 11, 2.2, w);
        h.b(0, 6, 1, 31, 4, 51, '#f0ece2'); pillow(h, 0, 11.6, -19, 20, '#ffffff'); h.b(0, 10, 8, 32, 1.2, 34, '#3d6fb0', { top: '#4a80c4' }); h.b(0, 7, 8, 33, 3.2, 34, '#3d6fb0', { nb: 1 }); h.b(0, 11.2, -6, 32, .6, 5, '#f0ece2', { d: 1 });
        h.ud.spots = [{ x: 0, y: 10, z: 0, a: 0, k: 'bed' }];
      },
      bed_bunk(h) {
        const f = '#4e6b8a';
        for (const x of [-16.5, 16.5]) for (const z of [-26, 26]) h.b(x, 0, z, 2.4, 42, 2.4, f);
        for (const y of [6, 26]) { h.b(0, y, 0, 33, 2.4, 54, shd(f, -.1)); h.b(0, y + 2.4, 0, 30, 4, 50, '#e8e2d2'); pillow(h, 0, y + 7.8, -19, 18, '#ffffff'); h.b(0, y + 6.1, 8, 31, 1, 32, y < 10 ? '#c0503a' : '#3a8a5a'); }
        h.b(0, 34, -26, 33, 6, 1.4, f); h.b(0, 34, 26, 33, 6, 1.4, f); h.b(16.5, 34, 6, 1.4, 1.8, 30, f);
        for (const z of [14, 22]) h.b(17.6, 6, z, 1.4, 30, 1.4, K.steel); for (let y = 10; y < 34; y += 6) h.b(17.6, y, 18, 1.4, 1.2, 9, K.steel);
        h.ud.spots = [{ x: 0, y: 12.4, z: 0, a: 0, k: 'bed' }];
      },
      bed_double(h) {
        const w = K.woodR; h.b(0, 0, 1, 54, 7, 54, w); h.b(0, 0, -26.5, 56, 24, 3, w, { top: shd(w, .2) }); h.b(0, 0, 27.4, 54, 10, 2.2, w);
        h.b(0, 7, 1, 51, 4.4, 51, '#f2eee6'); for (const x of [-12, 12]) pillow(h, x, 13, -19, 20, '#ffffff');
        h.b(0, 11.4, 9, 52, 1.2, 36, '#c86a4a', { top: '#d67b5a' }); h.b(0, 8, 9, 53, 3.4, 36, '#c86a4a', { nb: 1 }); h.b(0, 12.6, 20, 52.4, .4, 6, '#f2c46a', { d: 1 });
        for (const x of [-25, 25]) h.b(x, 0, 27.6, 3, 12, 3, shd(w, -.1), { d: 1 });
        h.ud.spots = [{ x: -12, y: 11.4, z: 0, a: 0, k: 'bed' }, { x: 12, y: 11.4, z: 0, a: 0, k: 'bed' }];
      },
      bed_king(h) {
        const hb = '#3c4a66', w = '#2a2d35';
        h.b(0, 0, 3, 58, 8, 74, w); h.b(0, 0, -36.5, 60, 34, 6, hb, { top: shd(hb, .15) });
        for (const x of [-20, -10, 0, 10, 20]) for (const y of [16, 26]) h.s(x, y, -33.4, .7, shd(hb, -.3), { oct: 1, d: 1 });
        h.b(0, 8, 2, 56, 5, 70, '#f4f1ea'); for (const x of [-14, 0, 14]) pillow(h, x, 15.4, -28, 15, x ? '#ffffff' : '#c8a64a');
        h.b(0, 13, 12, 57, 1.4, 50, '#e8e4dc', { top: '#f6f3ee' }); h.b(0, 9, 12, 58, 4, 50, '#e8e4dc', { nb: 1 }); h.b(0, 14.4, 26, 57.4, .5, 12, '#3c4a66');
        h.b(0, 0, 36, 44, 9, 7, hb, { top: shd(hb, .15) }); legs4(h, 44, 7, 0, 1, 1.6, K.goldD, { d: 1 });
        h.ud.spots = [{ x: -13, y: 13, z: -4, a: 0, k: 'bed' }, { x: 13, y: 13, z: -4, a: 0, k: 'bed' }];
      },
      bed_canopy(h) {
        const w = '#4a2614', gd = K.gold, dr = '#8e1a2a', drL = shd(dr, .15);
        h.b(0, 0, 2, 54, 9, 70, w, { top: shd(w, .15) }); h.b(0, 0, -37, 58, 30, 4, w, { top: gd });
        h.b(0, 9, 2, 51, 5, 68, '#f6f1e2'); for (const x of [-13, 13]) h.b(x, 14, -27, 20, 3.6, 8, '#fff6e0');
        h.b(0, 14, 10, 52, 1.4, 48, dr, { top: drL }); h.b(0, 10, 10, 53, 4, 48, dr, { nb: 1 }); h.b(0, 15.4, 22, 52.4, .4, 4, gd, { d: 1 });
        for (const x of [-27.5, 27.5]) for (const z of [-36, 36]) { h.b(x, 0, z, 3, 60, 3, w); h.s(x, 61.5, z, 2, gd, { oct: 1, sy: 1.4 }); }
        h.b(0, 57, -36, 57, 3, 2, w); h.b(0, 57, 36, 57, 3, 2, w); h.b(-27.5, 57, 0, 2, 3, 74, w); h.b(27.5, 57, 0, 2, 3, 74, w);
        h.b(0, 56, 36.4, 56, 1, .6, gd); h.b(0, 59.8, 0, 56, .6, 72, drL, { d: 1 });
        for (const x of [-27, 27]) for (const z of [-34, 34]) h.b(x, 6, z - Math.sign(z) * 3, 2.4, 51, 8, z > 0 ? drL : dr, { ry: Math.sign(x) * Math.sign(z) * .25 });
        h.b(0, 36, -36.9, 52, 22, 1, dr); h.b(0, 52, 36.9, 54, 5, .8, dr);
        h.ud.spots = [{ x: -13, y: 14, z: -4, a: 0, k: 'bed' }, { x: 13, y: 14, z: -4, a: 0, k: 'bed' }];
      },
      hammock(h) {
        const p = K.woodD, cs = ['#e04a3a', '#f2e6c8', '#2f7fbf'];
        for (const x of [-27, 27]) { h.c(x, 0, 0, 1.8, 30, p, { n: 6 }); h.b(x, 0, 0, 5, 1.6, 6, shd(p, -.2), { d: 1 }); h.l([x, 28, 0], [x - Math.sign(x) * 3, 31, 4], .5, p, { d: 1 }); }
        const N = 6, pt = i => { const u = i / N, x = -20 + u * 40; return [x, 15 - Math.sin(u * PI) * 7]; };
        for (let i = 0; i < N; i++) { const [x0, y0] = pt(i), [x1, y1] = pt(i + 1); for (let j = 0; j < 3; j++) { const z0 = -6 + j * 4, z1 = z0 + 4; h.q([x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0], cs[j], { ds: 1 }); } }
        for (const s of [-1, 1]) for (const z of [-6, 6]) h.l([s * 27.5, 26, 0], [s * 20, 15, z], .3, '#c8b890', { d: 1 });
        h.ud.spots = [{ x: 0, y: 9, z: 0, a: P2, k: 'bed' }];
      },
      /* tables and desks */
      crate_table(h) {
        const w = '#a7794a', wd = shd(w, -.2); h.b(0, 0, 0, 16, 13, 16, wd, { top: w });
        for (const y of [1, 5, 9]) for (const s of [-1, 1]) { h.b(0, y, s * 8.1, 16.4, 3, .5, w); h.b(s * 8.1, y, 0, .5, 3, 16.4, w); }
        for (const s of [-1, 1]) h.b(0, 1, s * 8.4, 15, 2, .5, wd, { rz: s * .72, d: 1 });
        h.b(0, 13, 0, 18, 1.2, 18, shd(w, .1)); h.c(-3, 14.2, -2, 1.6, 5, '#e8e2d0', { n: 6 }); h.s(-3, 20, -2, .8, '#ffb02a', { s: 'g', sy: 1.6 }); h.b(3.5, 14.2, 3, 4, 2.6, 2.8, '#d8402e', { ry: .4, d: 1 });
      },
      coffee_table(h) {
        const w = K.woodL; legs4(h, 32, 14, 0, 7, 2, K.woodD); h.b(0, 7, 0, 36, 2, 17, w, { top: shd(w, .08) }); h.b(0, 2, 0, 30, 1, 13, K.woodD, { d: 1 });
        h.b(-8, 9, 2, 8, .5, 6, '#3d7fd6', { ry: .3, d: 1 }); h.c(8, 9, -2, 1.6, 3, '#ffffff', { n: 7 }); h.b(-6, 2.9, 0, 9, 1.8, 6, '#c0503a', { ry: -.2, d: 1 }); h.c(12, 9, 3, 1, .3, '#2a2d35', { n: 6, d: 1 });
      },
      dining_table(h) {
        const w = K.woodR; for (const x of [-21, 21]) for (const z of [-8, 8]) h.c(x, 0, z, 1.4, 14, shd(w, -.15), { n: 6, r2: 1.8 });
        h.b(0, 14, 0, 48, 2, 22, w, { top: shd(w, .1) });
        for (const x of [-12, 12]) for (const s of [-1, 1]) {
          const z = s * 14.5; h.b(x, 0, z, 8, 9, 1.4, K.woodD);
          h.b(x, 9, z, 10, 1.6, 9, shd(w, .05)); h.b(x, 10.6, z + s * 4, 10, 11, 1.4, shd(w, -.05));
          h.c(x, 16, s * 6, 3, .4, '#ffffff', { n: 6, d: 1 });
        }
        h.c(0, 16, 0, 2, 5, '#3a8a4a', { r2: 1.2, n: 5 }); h.s(0, 22, 0, 2.6, '#ff6f8a', { d: 1, oct: 1 });
        h.ud.spots = [-12, 12].flatMap(x => [{ x, y: 10.6, z: -14.5, a: 0, k: 'seat' }, { x, y: 10.6, z: 14.5, a: PI, k: 'seat' }]);
      },
      desk_metal(h) {
        const m = '#7a8a8a', md = shd(m, -.18);
        h.b(0, 15, 0, 38, 1.8, 17, m, { top: '#5f6e6e' }); h.b(11, 0, 0, 14, 15, 16, md); for (const y of [1.5, 6, 10.5]) { h.b(11, y, 8.1, 12, 4, .4, m); h.b(11, y + 2.6, 8.4, 4, .8, .5, K.chrome, { d: 1 }); }
        h.b(-17, 0, 0, 2, 15, 15, md); h.b(-4, 6, -7.4, 24, 9, 1, md, { d: 1 }); h.b(14, 8, 8.4, 4, 3, .2, K.rustL, { d: 1 });
        h.b(-6, 16.8, 1, 10, .3, 8, '#efeadf', { ry: .2, d: 1 }); h.b(-5, 17.1, 2, 9, .3, 7, '#d9d3c4', { ry: -.15, d: 1 }); h.c(6, 16.8, -3, 1.4, 3.4, '#c0503a', { n: 6, d: 1 });
        h.b(-14, 16.8, -4, 5, 1, 4, K.black, { d: 1 }); h.ud.spots = [{ x: -4, y: 0, z: 12, a: PI, k: 'work' }];
      },
      gaming_setup(h) {
        const d = K.black;
        h.b(0, 15, 0, 38, 1.6, 16, d, { top: '#2f323a' }); for (const x of [-17.5, 17.5]) h.b(x, 0, 0, 2, 15, 14, d); h.b(0, 14.6, 8, 38, .5, .3, '#ff3bd0', { s: 'g' });
        h.b(14, 0, -2, 7, 16, 13, '#2a2d35'); h.b(14, 2, 4.6, 5.4, 12, .3, '#3affd0', { s: 'g' }); h.c(14, 9, 4.7, 2, .3, '#ff3bd0', { ax: 'z', s: 'g', n: 8 });
        for (const [x, ry] of [[-9, .25], [9, -.25]]) { h.b(x, 16.6, -4, 2, 5, 2, d); h.b(x, 20, -4.4, 17, 10.4, 1.4, d, { ry }); screen(h, 'gamescr', x + (x < 0 ? .3 : -.3), 25.2, -3.6, 16, 9, { ry }); }
        h.b(0, 16.6, 3, 4, 3, 2, d); h.b(0, 19.4, 2.4, 13, 8, 1.2, d); screen(h, 'cams', 0, 23.4, 3.1, 12, 7);
        h.b(-1, 16.6, 4.4, 14, .8, 4.4, '#2a2d35', { top: '#3a3e48' }); h.b(-1, 17.3, 4.4, 13, .2, 3.6, '#ff3bd0', { s: 'g', d: 1 }); h.b(9, 16.6, 5, 2.4, .9, 3.4, d, { d: 1 }); h.b(9, 16.6, 5, 7, .2, 6, '#3a1a5a', { d: 1 });
        h.c(-14, 16.6, 5, 1.4, 4, '#ff3bd0', { n: 6, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'tv' }];
      },
      workbench_old(h) {
        const w = '#8a6a44', wd = shd(w, -.25);
        legs4(h, 36, 15, 0, 15, 2.4, wd); h.b(0, 4, 0, 34, 1.2, 13, wd); h.b(0, 15, 0, 38, 2.4, 17, w, { top: shd(w, .08) }); h.b(6, 17.4, 2, 10, .2, 7, '#5a4a3a', { d: 1 });
        h.b(-15, 17.4, 4, 5, 4, 5, K.metalD); h.b(-15, 21.4, 4, 6.4, 1.6, 2, K.metal); h.c(-15, 21.4, 7.2, .5, 6, K.chrome, { ax: 'x', n: 5, d: 1 });
        h.b(-3, 17.4, 2, 7, .8, 1.2, K.woodL, { ry: .3 }); h.b(-6, 17.4, 1, 2.4, 1.6, 2.4, K.metalD, { ry: .3 });
        h.b(8, 17.4, -3, 11, .4, 3.6, K.steel, { ry: -.1 }); h.b(13.6, 17.4, -3.6, 3, 1.4, 1.6, K.woodD, { ry: -.1, d: 1 });
        h.c(12, 17.4, 4, 1.4, 3, '#8a9a5a', { n: 6, d: 1 }); h.b(0, 5.2, 0, 10, 5, 8, '#9a3a2a', { d: 1 }); h.b(-10, 5.2, -1, 6, 3, 6, K.metalD, { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 13, a: PI, k: 'work' }];
      },
      workbench_pro(h) {
        const r = '#c8282e', st = K.steel;
        h.b(0, 0, 1, 58, 15, 16, r); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { h.b(-19 + i * 19, 1.4 + j * 6.6, 9.1, 17, 6, .4, shd(r, .08)); h.b(-19 + i * 19, 5.6 + j * 6.6, 9.4, 6, .6, .5, K.chrome, { d: 1 }); }
        h.b(0, 15, 1, 59, 1.8, 17, '#3a3e48', { top: '#5a606c' }); h.b(0, 16.8, -8.2, 58, 22, 1.4, '#596273');
        h.tx('pegd', 0, 27.8, -7.45, 57, 21.6);
        h.b(-20, 22, -7, 2, 12, 1, st, { rz: .2 }); h.b(-14, 24, -7, 1.6, 9, 1, '#e0a030', { rz: -.1 }); h.b(-8, 21, -7, 5, 6, .8, K.metalD); h.b(8, 28, -7, 12, 2, 1, st); h.b(16, 22, -7, 2, 10, 1, '#2f6fb0');
        h.c(22, 22, -7, 2.4, 2, K.metalD, { ax: 'z', n: 8 }); h.b(0, 38.8, -6, 58, 1.6, 4, K.metalD); h.b(0, 38.2, -4.4, 54, .6, 1.2, '#f4fbff', { s: 'g' });
        h.b(22, 16.8, 3, 6, 5, 6, K.metalD); h.b(22, 21.8, 3, 8, 2, 2.4, '#2f6fb0'); h.b(-4, 16.8, 3, 12, 6, 6, K.steel, { d: 1 }); h.c(-4, 22.8, 3, 1.6, 3, '#ff8a3d', { ax: 'x', n: 6, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'work' }];
      },
      map_table(h) {
        const w = K.woodD; for (const x of [-15, 15]) for (const z of [-15, 15]) h.b(x, 0, z, 3, 15, 3, w); h.b(0, 3, 0, 30, 1.2, 30, w, { d: 1 });
        h.b(0, 15, 0, 38, 2.6, 38, K.wood, { top: shd(K.wood, .1) }); h.tx('warmap', 0, 17.7, 0, 34, 34, { rx: -P2 });
        for (const [x, z, c] of [[-8, -7, '#d8202e'], [6, 4, '#2f6fb0'], [10, -10, '#d8202e'], [-6, 10, '#ffd23f']]) { h.c(x, 17.7, z, .3, 3.2, K.steel, { n: 4, d: 1 }); h.s(x, 21, z, 1, c, { d: 1 }); }
        h.c(12, 17.7, 12, 2, 1.6, '#8a9aa6', { n: 8, d: 1 }); h.b(-12, 17.7, 13, 7, .8, 1.2, '#e8d8a8', { ry: .6, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 23, a: PI, k: 'work' }];
      },
      bar_counter(h) {
        const w = '#5e3320', top = '#2a2d35';
        h.b(0, 0, 0, 58, 17, 14, w); for (const x of [-21, -7, 7, 21]) h.b(x, 2, 7.1, 11, 13, .5, shd(w, .1), { d: 1 }); h.b(0, 0, 7.6, 58, 2, 1.4, K.goldD);
        h.b(0, 17, .5, 60, 2, 17, top, { top: '#3d414b' }); h.b(0, 4, 8.2, 58, 1, 1, K.goldD, { d: 1 });
        const bt = ['#3a8a4a', '#8a3a2a', '#d8c070', '#3a5a9a', '#5a3a1a'];
        bt.forEach((c, i) => { const x = -26 + i * 3.4; h.c(x, 19, -5, 1.4, 6, c, { n: 5, r2: 1.2 }); h.c(x, 25, -5, .6, 2.4, c, { n: 4, open: 1, d: 1 }); });
        for (const x of [10, 16]) { h.b(x, 19, -5, 2, 7, 2, K.chrome); h.b(x, 25, -3.6, 1, 3.4, 1, K.black, { d: 1 }); }
        for (const x of [-6, 0]) h.c(x, 19, 4, 1.4, 3.6, '#e8f4ff', { n: 6, r2: 1.8 }); h.c(24, 19, 3, 3, .6, K.chrome, { n: 6, d: 1 }); h.c(24, 19.6, 3, 2, 2.4, '#e8c070', { n: 6, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: -12, a: 0, k: 'cook' }];
      },
      kitchen_island(h) {
        const cb = '#e8e2d6', top = '#3a3e48';
        h.b(0, 0, -6, 56, 16, 26, cb); for (const x of [-19, -6, 7]) { h.b(x, 1.5, -19.1, 11, 13, .4, shd(cb, -.08)); h.b(x, 12, -19.4, 4, .6, .6, K.chrome, { d: 1 }); }
        h.b(0, 16, -5, 60, 2, 30, top, { top: '#555b68' }); h.b(-14, 18, -10, 14, .4, 10, K.black); for (const [x, z] of [[-17, -12], [-11, -8]]) h.b(x, 18.4, z, 3.6, .1, 3.6, '#ff7a2a', { s: 'g', nb: 1 });
        h.c(10, 18, -10, 5, 2.4, '#e8e8e8', { r2: 6, n: 8 }); for (const [x, c] of [[8.6, '#d8202e'], [11.4, '#ffb02a']]) h.s(x, 21, -10, 1.8, c);
        h.b(4, 18, 2, 12, 1, 8, K.woodL, { ry: .2 }); h.c(-2, 18, 4, .7, 7, K.chrome, { n: 5, d: 1 });
        for (const x of [-16, 0, 16]) { h.c(x, 0, 15, 3, .8, K.metalD, { n: 5 }); h.c(x, .8, 15, .8, 9.2, K.chrome, { n: 4, open: 1 }); h.c(x, 10, 15, 3.6, 2, '#2a2d35', { n: 7 }); }
        h.ud.spots = [{ x: 0, y: 0, z: -24, a: 0, k: 'cook' }, ...[-16, 0, 16].map(x => ({ x, y: 12, z: 15, a: PI, k: 'seat' }))];
      },
      picnic_table(h) {
        const w = '#b07a45', wd = shd(w, -.2);
        for (const x of [-20, 20]) { h.l([x, 0, -12], [x, 16, -2], 1, wd); h.l([x, 0, 12], [x, 16, 2], 1, wd); h.b(x, 8, 0, 2, 2, 32, wd); }
        for (const z of [-5, 0, 5]) h.b(0, 16, z, 56, 1.6, 4.6, z ? w : shd(w, .06)); for (const s of [-1, 1]) for (const z of [0, 4]) h.b(0, 10, s * (11 + z), 54, 1.4, 3.6, w);
        h.b(-10, 17.6, 2, 8, .4, 8, '#d8402e', { d: 1 }); h.b(-10, 17.8, 2, 8, .3, 2, '#f2eee2', { d: 1 }); h.c(10, 17.6, -1, 1.4, 4, '#3a8a4a', { n: 6, d: 1 });
        h.ud.spots = [-12, 12].flatMap(x => [{ x, y: 11.4, z: -13, a: 0, k: 'seat' }, { x, y: 11.4, z: 13, a: PI, k: 'seat' }]);
      },
      /* electronics */
      tv_crt(h) {
        const w = '#6a4a30'; h.b(0, 0, -1, 17, 8, 14, w, { top: shd(w, .1) }); h.b(0, 1.4, 6.1, 14, 5, .4, shd(w, -.2));
        h.b(0, 8, -1.5, 15, 12, 13, '#4a4a4e', { top: '#5a5a60' }); h.b(0, 9, -7, 11, 9, 4, '#3a3a3e', { d: 1 }); h.b(-1.6, 9.2, 5, 10.6, 9.6, 1, '#2a2a2e'); screen(h, 'tvbars', -1.6, 14, 5.6, 9.4, 8.2);
        h.c(5.8, 16, 5.2, .8, .8, '#c8c8c8', { ax: 'z', n: 6, d: 1 }); h.c(5.8, 13, 5.2, .8, .8, '#c8c8c8', { ax: 'z', n: 6, d: 1 }); h.b(5.8, 10, 5.2, 2, 1.4, .5, '#1a1a1e', { d: 1 });
        h.s(0, 20, -2, 1.6, '#3a3a3e', { hemi: 1, d: 1 }); h.l([0, 20.5, -2], [-6, 30, -4], .25, K.chrome, { n: 4 }); h.l([0, 20.5, -2], [5, 31, -3], .25, K.chrome, { n: 4 }); h.b(-5, 20, 2, 2, .2, 1.2, '#c9c7bd', { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 26, a: PI, k: 'tv' }];
      },
      tv_flat(h) {
        const d = K.black; h.b(0, 0, -1, 36, 8, 14, '#3a3e48', { top: '#4a4e58' }); for (const x of [-9, 9]) h.b(x, 1, 6.1, 16, 6, .4, shd('#3a3e48', .1));
        h.b(0, 8, -3, 10, 1, 6, d); h.b(0, 9, -3, 2, 4, 1.4, d); h.b(0, 12, -3.4, 36, 21, 1.6, d); screen(h, 'tvshow', 0, 22.5, -2.55, 34, 19);
        h.b(0, 8, 3, 24, 2.4, 3, '#2a2d35'); h.b(0, 8.6, 4.55, 22, 1.2, .1, '#5a606c', { d: 1 }); h.b(-10, 8, 2, 6, .8, 5, '#16181e', { ry: .2, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 34, a: PI, k: 'tv' }];
      },
      tv_huge(h) {
        const d = K.black, cur = '#8e1a2a';
        for (const x of [-30, 30]) h.b(x, 0, -4, 4, 8, 8, d); h.b(0, 6, -6, 76, 52, 3, d); screen(h, 'cine', 0, 32, -4.4, 72, 31.5);
        for (const x of [-36.5, 36.5]) { h.b(x, 8, -3, 6, 50, 4, cur, { top: shd(cur, .2) }); for (let k = 0; k < 3; k++) h.b(x - 1.5 + k * 1.5, 8, -.9, .4, 50, .4, shd(cur, -.2), { d: 1 }); }
        h.b(0, 55, -3, 78, 5, 5, cur); h.b(0, 54, -.4, 78, 1.2, .6, K.gold);
        for (const x of [-28, 28]) { h.b(x, 0, 4, 9, 14, 8, '#2a2d35'); h.c(x, 4.5, 8.1, 3, .4, K.ink, { ax: 'z', n: 8 }); h.c(x, 11, 8.1, 1.6, .4, K.ink, { ax: 'z', n: 6, d: 1 }); }
        h.ud.spots = [{ x: 0, y: 0, z: 50, a: PI, k: 'tv' }];
      },
      radio_old(h) {
        const w = '#7a4a2a'; h.b(0, 0, 0, 13, 10, 11, K.woodD); legs4(h, 12, 10, 0, 10, 1.4, shd(K.woodD, -.1), { d: 1 });
        h.b(0, 10, 0, 15, 9, 9, w, { top: shd(w, .15) }); h.s(0, 19, 0, 1, w, { hemi: 1, sx: 7.5, sy: 3.6, sz: 4.5 });
        h.b(-2.6, 11, 4.55, 7, 8, .3, '#d8c49a'); for (let k = 0; k < 4; k++) h.b(-2.6, 12 + k * 1.8, 4.75, 6.4, .5, .2, '#8a6a4a', { d: 1 });
        h.b(4, 16, 4.6, 4.4, 2.4, .3, '#ffc76a', { s: 'g' }); h.c(3, 12.6, 4.6, 1, 1, '#2a1a10', { ax: 'z', n: 6 }); h.c(5.4, 12.6, 4.6, 1, 1, '#2a1a10', { ax: 'z', n: 6 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'music' }];
      },
      ham_radio(h) {
        const m = '#5a606c'; h.b(0, 14, 0, 38, 1.8, 16, K.wood, { top: shd(K.wood, .1) }); for (const x of [-17.5, 17.5]) h.b(x, 0, 0, 2, 14, 14, K.woodD);
        h.b(-8, 15.8, -2, 16, 8, 9, m); h.b(-8, 23.8, -2, 15, 6, 8, shd(m, -.15)); screen(h, 'ham', -10, 20.4, 2.55, 8, 4); h.b(-4.5, 26.6, 2.1, 4, 1.4, .3, '#ffb02a', { s: 'g' });
        for (const x of [-14, -11, -3]) h.c(x, 17.6, 2.6, 1, .8, '#1a1a1e', { ax: 'z', n: 6, d: 1 }); for (let k = 0; k < 5; k++) h.b(-14 + k * 2.4, 27, 2.2, 1, 1, .3, k % 2 ? '#4dff7a' : '#ff4d4d', { s: 'g', d: 1 });
        h.b(9, 15.8, -2, 11, 6, 8, '#3a3e48'); h.b(9, 21.8, -3, 9, 4, 6, m, { d: 1 }); h.b(9, 18, 2.1, 7, 2, .3, '#3affd0', { s: 'g' });
        h.c(5, 15.8, 5, 1.6, .8, K.black, { n: 6 }); h.l([5, 16.6, 5], [5, 22, 5.6], .4, K.black, { n: 4 }); h.s(5, 22.6, 5.6, 1.1, '#2a2d35'); h.b(14, 15.8, 5, 7, .3, 5, '#f2eee2', { ry: .2, d: 1 });
        h.c(16, 15.8, -6, .4, 30, K.steel, { n: 4 }); h.s(16, 46, -6, .8, '#ff2e2e', { s: 'g', d: 1 }); h.b(-17, 30, -7.4, 6, 8, .2, '#e8d8a8', { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'work' }];
      },
      jukebox(h) {
        const b = '#7a1f2a', cr = K.chrome;
        h.b(0, 0, 0, 17, 22, 13, b, { top: shd(b, .1) }); h.c(0, 22, 0, 8.5, 13, b, { ax: 'z', n: 10, imp: 300 }); h.b(0, 0, 6.3, 18, 2, 1.4, cr);
        h.t(0, 22, 6.7, 8, .9, '#ff9a2a', { up: 1, arc: PI, rs: 3, ts: 10, s: 'g' }); 
        for (const x of [-8, 8]) h.b(x, 2, 6.7, 1.6, 20, .6, '#ff4fd0', { s: 'g' });
        h.c(0, 22, 6.1, 5.6, .6, '#1e1a2a', { ax: 'z', n: 10 }); h.b(0, 3, 6.6, 12, 8, .6, '#c8a068'); for (let k = 0; k < 4; k++) h.b(0, 4 + k * 2, 7.0, 11, .5, .3, cr, { d: 1 });
        h.b(0, 13, 6.4, 12, 5, .6, '#f4e2b0', { s: 'g' }); h.b(0, 18.8, 6.8, 11, 1, .5, cr, { d: 1 });
        h.p('rec', [0, 22, 6.6]); h.c(0, 0, 0, 4.4, .3, '#111114', { ax: 'z', n: 10 }); h.c(0, 0, .2, 1.4, .3, '#ffd23f', { ax: 'z', n: 5 }); h.b(2.4, -.2, .2, 1.4, .4, .2, '#3a3a44', { d: 1 });
        h.p('bub', [0, 3, 6.8]); for (const x of [-8, 8]) for (let k = 0; k < 3; k++) h.s(x, k * 6.5, .4, .7, '#ffffff', { s: 'g', d: 1, oct: 1 });
        h.p(); h.anim = (P, t) => { P.rec.rotation.z = -t * 3; P.bub.position.y = 3 + (t * 4) % 6.5; };
        h.ud.spots = [{ x: 0, y: 0, z: 16, a: PI, k: 'music' }];
      },
      speakers(h) {
        const d = '#26282e', g = '#3a3e48';
        h.b(0, 0, 0, 17, 15, 15, d, { top: g }); h.b(0, 15, 0, 15, 12, 13, d, { top: g }); h.b(0, 27, -.5, 16, 7, 14, '#2f323a', { top: g });
        h.b(0, 29, 6.6, 14, 3, .4, '#5a606c'); for (let k = 0; k < 4; k++) h.s(-5 + k * 3, 32.3, 6.6, .45, k ? '#4dff7a' : '#ff4d4d', { s: 'g', d: 1 }); h.c(5, 29.6, 6.7, .9, .6, K.chrome, { ax: 'z', n: 6, d: 1 });
        h.p('cone', [0, 0, 7.4]); h.c(0, 7.5, 0, 6, .8, '#111114', { ax: 'z', n: 12 }); h.c(0, 7.5, .3, 2.4, .9, '#5a606c', { ax: 'z', n: 8 }); h.c(0, 21, 0, 4.6, .8, '#111114', { ax: 'z', n: 10 }); h.c(0, 21, .3, 1.8, .9, '#5a606c', { ax: 'z', n: 6 });
        h.p(); h.anim = (P, t) => { const k = 1 + Math.max(0, Math.sin(t * 13)) * .5 * Math.max(0, Math.sin(t * 1.7)); P.cone.scale.set(1, 1, k); };
        h.ud.spots = [{ x: 0, y: 0, z: 18, a: PI, k: 'music' }];
      },
      monitors(h) {
        const d = '#3a3e48'; h.b(0, 0, 2, 38, 13, 14, d, { top: '#2a2d35' }); h.b(0, 13, 4, 38, 3, 10, '#2a2d35', { rx: .25 });
        for (let k = 0; k < 6; k++) h.b(-14 + k * 5.6, 15.4, 5.6, 3, .3, 1.4, k % 3 ? '#4dff7a' : '#ff4d4d', { s: 'g', d: 1 });
        h.b(0, 13, -4, 38, 30, 10, '#4a4e58');
        for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -12.3 + i * 12.3, y = 20 + j * 12; h.b(x, y - 5.4, .8, 11.8, 11, 1, K.black); screen(h, 'cams', x, y, 1.35, 10.6, 9.2, { uv: [(i % 2) * .5, j * .5, (i % 2) * .5 + .5, j * .5 + .5] }); }
        h.b(-10, 16, 8, 8, .8, 3, K.black, { d: 1 }); h.c(12, 16, 7, 1.6, 4, '#e8e2d0', { n: 6, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 16, a: PI, k: 'work' }];
      },
      satellite(h) {
        const w = '#e8eaee'; h.b(0, 0, 0, 14, 2, 14, K.conc); h.c(0, 2, 0, 1.6, 20, K.steel, { n: 6 }); h.b(0, 20, 0, 4, 4, 4, K.metalD);
        h.la(0, 23, 2, [[0, 0], [6, 1.2], [11, 3.6], [15.5, 7.6]], 12, w, { rx: .85, ds: shd(w, -.1) });
        h.l([0, 26, 4], [0, 30, 15], .5, K.steel); h.l([-9, 30, 7], [0, 30, 15], .35, K.steel, { d: 1 }); h.l([9, 30, 7], [0, 30, 15], .35, K.steel, { d: 1 }); h.b(0, 28.6, 15, 2.6, 3, 3, K.metalD); h.s(0, 21, 2.2, .6, '#ff2e2e', { s: 'g', d: 1 });
      },
      /* kitchen */
      fridge_old(h) {
        const c = '#e8dcbc', cd = shd(c, -.12);
        h.b(0, 0, -.5, 16, 34, 15, c, { top: shd(c, .08) }); h.b(0, 34, -.5, 14, 1.4, 13.6, shd(c, .08)); h.b(0, 22, 7.1, 15.4, .5, .3, cd);
        h.b(-6, 25, 7.3, 1.2, 6, 1.4, K.chrome); h.b(-6, 13, 7.3, 1.2, 6, 1.4, K.chrome); h.b(0, 0, 0, 15, 1.6, 15, K.black, { d: 1 });
        for (const [x, y, c2] of [[3, 27, '#d8402e'], [5, 24, '#3d7fd6'], [2, 18, '#ffd23f']]) h.b(x, y, 7.3, 1.8, 1.8, .4, c2, { d: 1 }); h.b(4, 14, 7.3, 4, 5, .2, '#ffffff', { rz: .1, d: 1 });
        h.b(-5, 4, 7.15, 3, 3, .2, K.rust, { d: 1 }); h.b(6, 31, 7.15, 2, 2, .2, K.rust, { d: 1 }); h.b(0, 3, 7.15, 14, 1, .2, shd(c, -.25), { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'cook' }];
      },
      fridge_steel(h) {
        const s = '#c8cfd8', sd = shd(s, -.15);
        h.b(0, 0, -.5, 36, 38, 16, s, { top: shd(s, .1) }); h.b(0, 1, 7.4, .5, 36, .4, sd);
        for (const x of [-1.6, 1.6]) h.b(x, 12, 8, .9, 18, 1.6, K.chrome); h.b(-9, 20, 7.5, 7, 10, .4, '#3a3e48'); h.b(-9, 26, 7.8, 5, 2.4, .2, '#7ad8ff', { s: 'g' });
        h.b(0, 0, 0, 34, 1.6, 15.6, K.black, { d: 1 }); h.b(9, 30, 7.5, 5, 3, .3, '#ffffff', { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'cook' }];
      },
      stove(h) {
        const c = '#f2eee6'; h.b(0, 0, 0, 17, 16, 16, c, { top: '#2a2d35' }); h.b(0, 16, -7, 17, 5, 2, c); h.b(0, 0, 0, 16.4, 1.4, 15.6, K.black, { d: 1 });
        h.b(0, 3, 8.05, 12, 8, .3, '#2a2d35'); h.b(0, 4, 8.25, 10, 6, .2, '#ffa35a', { s: 'g' }); h.b(0, 12, 8.4, 12, .8, .9, K.chrome);
        for (let k = 0; k < 4; k++) h.b(-6 + k * 4, 12.7, 8.4, 1.6, 1.6, .9, K.black, { d: 1 });
        for (const [x, z] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) h.c(x, 16, z, 2.8, .4, '#3a3e48', { n: 8, open: 1 }); h.b(4, 16.4, -3, 4, .1, 4, '#ff6a2a', { s: 'g', ry: PI / 4, d: 1 });
        h.c(-4, 16.3, 3, 3.4, 4.6, '#8a9aa6', { n: 8 }); h.l([-1, 20, 3], [6, 20.3, 6], .4, K.black, { d: 1 }); h.s(-4, 21, 3, 2.4, '#ffffff', { s: 'a', sy: .5, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'cook' }];
      },
      sink(h) {
        const cb = '#cfd8d0', top = '#7a8088';
        h.b(0, 0, 0, 37, 16, 16, cb); for (const x of [-9, 9]) { h.b(x, 1.4, 8.1, 16, 13, .3, shd(cb, -.08)); h.b(x + (x < 0 ? 6 : -6), 9, 8.4, .8, 3, .6, K.chrome, { d: 1 }); }
        h.b(0, 16, 0, 39, 1.6, 17, top, { top: '#9aa2ac' }); h.b(-6, 16.8, .5, 14, .9, 11, '#5a606c'); h.b(-6, 15.4, .5, 12.4, 1.4, 9.4, K.chrome, { d: 1 });
        h.c(-6, 17.6, -6.4, .8, 6, K.chrome, { n: 6 }); h.l([-6, 23.2, -6.4], [-6, 23, -2], .5, K.chrome, { n: 5 }); h.c(-9, 17.6, -6.4, .7, 1.2, '#3d7fd6', { n: 5, d: 1 }); h.c(-3, 17.6, -6.4, .7, 1.2, '#d8402e', { n: 5, d: 1 });
        h.b(10, 17.6, 0, 11, 2, 9, '#d8d8d8', { d: 1 }); for (let k = 0; k < 4; k++) h.c(6.5 + k * 2.2, 18.6, 0, 3.6, .4, '#ffffff', { ax: 'x', n: 8 });
        h.c(15, 17.6, -5, 1.2, 4, '#3a8a4a', { n: 6, d: 1 });
        h.ud.spots = [{ x: -6, y: 0, z: 14, a: PI, k: 'cook' }];
      },
      coffee_machine(h) {
        const cb = '#5e3320'; h.b(0, 0, 0, 17, 15, 15, cb, { top: '#3a3e48' }); h.b(0, 2, 7.6, 14, 11, .3, shd(cb, .1));
        h.b(0, 15, -2, 12, 13, 9, '#c8282e', { top: K.chrome }); h.b(0, 15, 3.4, 12, 2, 3, K.chrome); h.b(0, 24, 2.6, 10, 3.6, 2, K.chrome);
        h.c(0, 22, 3.4, 1.2, 2.4, '#2a2d35', { n: 6 }); h.c(0, 17, 3.4, 1.4, 2.4, '#ffffff', { n: 7 }); h.s(0, 20.6, 3.4, 1.6, '#ffffff', { s: 'a', sy: .6, d: 1 });
        h.b(-4, 25, 3.7, 1.6, 1, .3, '#4dff7a', { s: 'g', d: 1 }); h.c(4, 25.6, 3.7, .8, .8, '#1a1a1e', { ax: 'z', n: 6, d: 1 });
        for (let k = 0; k < 3; k++) h.c(-5 + k * 2.5, 28, -2, 1.1, 2, ['#ffffff', '#3d7fd6', '#ffd23f'][k], { n: 6, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'cook' }];
      },
      vending_soda(h) {
        h.b(0, 0, -1, 17, 38, 16, '#b81a26', { top: '#8a121c' }); h.tx('soda', -1.2, 20.5, 7.05, 12.4, 29, { glow: 1 });
        h.b(6.6, 15, 7.1, 3, 16, .4, '#2a2d35'); h.b(6.6, 26, 7.4, 1.6, 2.4, .3, K.chrome); for (let k = 0; k < 3; k++) h.b(6.6, 17 + k * 2.6, 7.4, 1.8, 1.4, .3, '#e8e8e8', { d: 1 });
        h.b(-1.2, 1.6, 7.1, 12, 4, .6, K.black); h.b(0, 0, 0, 16, 1, 15, K.black, { d: 1 }); h.b(0, 38, -1, 17.4, 1.4, 16.4, '#d8d0c0', { d: 1 });
      },
      vending_snack(h) {
        const c = '#2a3e6a'; h.b(0, 0, -1, 17, 38, 16, c, { top: shd(c, -.1) }); h.b(-1.8, 4, 6.5, 11.6, 31, .6, '#1a1e2a');
        const sn = ['#ffd23f', '#e04a3a', '#3a8a4a', '#ff8a3d', '#8a5cd1', '#3d7fd6'];
        for (let r = 0; r < 4; r++) { h.b(-1.8, 7 + r * 7.4, 4.6, 11, .4, 6, K.steel); for (let i = 0; i < 3; i++) h.b(-5.6 + i * 3.8, 7.4 + r * 7.4, 5.2, 3, 4, 2, sn[(r + i) % sn.length], { nb: 1 }); }
        h.b(-1.8, 4, 7.2, 11.6, 31, .4, '#bfe6ff', { s: 'w' }); h.b(-1.8, 35, 7, 11.6, .6, .4, '#f4fbff', { s: 'g' });
        h.b(6.6, 16, 7.1, 3, 14, .4, '#3a3e48'); h.b(6.6, 20, 7.4, 2.2, 6, .3, '#e8e8e8', { d: 1 }); h.b(6.6, 27.4, 7.4, 2.4, 1, .3, '#4dff7a', { s: 'g' });
        h.b(-1.8, .8, 7.1, 12, 3, .6, K.black); h.b(0, 38, -1, 17.4, 2.4, 16.4, '#ff8a3d');
      },
      water_cooler(h) {
        h.b(0, 0, 0, 10, 15, 10, '#e8e6e0', { top: '#d0ccc4' }); h.b(0, 7, 5.1, 6, 4, .4, '#3a3e48'); h.b(-1.6, 10, 5.4, 1, 1.4, 1, '#3d7fd6', { d: 1 }); h.b(1.6, 10, 5.4, 1, 1.4, 1, '#d8402e', { d: 1 });
        h.c(0, 15, 0, 1.6, 1.6, '#cfe8ff', { n: 6 }); h.c(0, 16.6, 0, 4.6, 10, '#7ac4f0', { n: 10, s: 'w' }); h.c(0, 16.6, 0, 4.2, 7, '#3fa0e0', { n: 8, s: 'w', d: 1 }); h.s(0, 26.6, 0, 4.6, '#7ac4f0', { hemi: 1, sy: .4, s: 'w' });
        h.c(-6.4, 4, 2, 1.1, 8, '#f2eee6', { n: 6, d: 1 });
      },
    };
    Object.assign(FM, {
      /* games and sport */
      arcade_zombie(h) {
        const c = '#3a1a5a', side = '#5a2a8a';
        h.b(0, 0, -2, 16, 22, 14, c); h.b(0, 22, -3.5, 16, 15, 11, c); h.b(0, 37, -2.6, 16, 6, 13, c);
        for (const x of [-8.2, 8.2]) { h.b(x, 0, -1, .6, 44, 16, side); h.b(x * 1.01, 8, 2, .5, 14, 6, '#8dff5a', { d: 1, rx: .3 }); }
        h.b(0, 19.5, 6.4, 15.6, 2.4, 6, '#2a2d35', { rx: .3, top: '#3a3e48' }); h.c(-3.6, 21.6, 6.8, .4, 3, K.chrome, { n: 4 }); h.s(-3.6, 24.8, 6.8, 1.1, '#e0263a');
        for (let k = 0; k < 3; k++) h.c(1 + k * 2.6, 21.4, 7 - (k % 2) * 1.6, .9, .7, ['#ffd23f', '#3affd0', '#ff3bd0'][k], { n: 6, d: 1 });
        h.b(0, 23, 2.5, 15, 13, 1, K.black, { rx: -.2 }); screen(h, 'azom', 0, 29.6, 3.3, 12.6, 11.4, { rx: -.2 });
        h.tx('mqzom', 0, 40.2, 4.05, 15.4, 5.2, { glow: 1 }); h.b(0, 0, 5.2, 14, 6, .6, '#2a2d35'); h.b(-2.5, 7, 5.6, 2, 2.4, .3, '#ffb02a', { s: 'g' }); h.b(2.5, 7, 5.6, 2, 2.4, .3, '#ffb02a', { s: 'g' });
        h.ud.spots = [{ x: 0, y: 0, z: 15, a: PI, k: 'arcade' }];
      },
      arcade_racer(h) {
        const c = '#16181e', r = '#d8202e';
        h.b(0, 0, -12, 18, 26, 14, c); h.b(0, 26, -13, 18, 14, 12, c); h.b(0, 40, -12, 18, 6, 14, r); h.tx('mqrace', 0, 43, -4.9, 17, 5.4, { glow: 1 });
        h.b(0, 26, -6.8, 17, 13, 1, K.black); screen(h, 'arace', 0, 32.5, -6.2, 15, 12);
        h.b(0, 14, -5, 16, 6, 6, c, { top: '#2a2d35' }); h.c(0, 21, -2, 4.6, 1.2, '#2a2d35', { ax: 'z', n: 10, rx: .55 }); h.l([0, 18.4, -4], [0, 21, -2], .8, K.metalD); h.b(5, 20, -3, 1.2, 4, 1.2, K.chrome, { d: 1 });
        h.b(0, 0, 0, 16, 2, 34, '#2a2d35'); h.b(0, 2, -3, 8, 3, 4, '#3a3e48', { rx: .4 }); h.b(-2, 4.6, -3.4, 2, .6, 3, K.chrome, { d: 1 }); h.b(2, 4.6, -3.4, 2, .6, 3, K.chrome, { d: 1 });
        h.b(0, 2, 10, 14, 7, 12, c); h.b(0, 9, 10.5, 13, 3, 11, r, { top: shd(r, .1) }); h.b(0, 12, 16, 13, 14, 3.4, r, { rx: -.25 }); h.b(0, 20, 16.5, 9, 4, 1, '#f2eee2', { rx: -.25, d: 1 });
        for (const x of [-8.6, 8.6]) { h.b(x, 0, -6, .5, 26, 2, '#ffd23f', { d: 1 }); h.b(x, 26, -12, .5, 16, 2, '#ffd23f', { d: 1 }); }
        h.ud.spots = [{ x: 0, y: 12, z: 10, a: PI, k: 'arcade' }];
      },
      claw_machine(h) {
        const c = '#ff4fa8', cd = shd(c, -.2);
        h.b(0, 0, 0, 17, 17, 17, c, { top: cd }); h.b(5, 3, 8.6, 4.6, 5, .4, K.ink); h.b(-3, 15, 9, 9, 2.4, 2.4, '#2a2d35', { top: '#3a3e48' }); h.c(-5, 17.4, 9, .3, 2.4, K.chrome, { n: 4 }); h.s(-5, 20, 9, 1, '#ffd23f'); h.c(-1, 17.4, 9.6, .9, .6, '#3affd0', { n: 6 });
        for (const [x, z, c2] of [[-4, -3, '#ffd23f'], [1, -4, '#7ad8ff'], [4, 1, '#8dff5a'], [-3, 3, '#ffffff'], [-5, -6, '#ff6fa8'], [4, -6, '#b07aff']]) h.s(x, 19.5 + (x + z) % 2, z, 2.6, c2);
        h.b(0, 17, 0, 15.8, 20, 15.8, '#d6f0ff', { s: 'w' }); h.b(0, 37, 0, 17.4, 5, 17.4, c, { top: cd }); h.tx('claw', 0, 39.5, 8.75, 16.6, 4.2, { glow: 1 });
        h.b(0, 36.2, 0, 14, .8, 1, K.chrome); h.p('claw', [0, 36.2, 0]); h.l([0, 0, 0], [0, -7, 0], .2, K.chrome, { n: 4 }); h.c(0, -9, 0, 1.4, 2, '#e8e8e8', { n: 6 });
        for (let k = 0; k < 3; k++) { const a = k / 3 * T2; h.l([Math.sin(a), -9, Math.cos(a)], [Math.sin(a) * 2.6, -12.6, Math.cos(a) * 2.6], .35, K.chrome); }
        h.p(); h.anim = (P, t) => { P.claw.position.x = Math.sin(t * .7) * 5; P.claw.position.z = Math.sin(t * .45) * 4; };
        h.ud.spots = [{ x: 0, y: 0, z: 16, a: PI, k: 'arcade' }];
      },
      pinball(h) {
        const c = '#1a2a6a', tr = '#ff3b8a';
        for (const [x, z] of [[-6.5, -14], [6.5, -14], [-6.5, 14], [6.5, 14]]) h.b(x, 0, z, 1.6, z < 0 ? 20 : 17, 1.6, K.chrome);
        h.b(0, 17, 0, 15, 6, 34, c, { rx: -.12, top: shd(c, .1) }); for (const x of [-7.6, 7.6]) h.b(x, 17, 0, .4, 6.4, 34.6, tr, { rx: -.12, d: 1 });
        h.tx('pbfield', 0, 23.15, 0, 13, 32.4, { rx: -P2 - .12, glow: 1 }); h.b(0, 23.4, 0, 14, .2, 33.6, '#cfefff', { s: 'w', rx: -.12 });
        h.b(0, 20, -16.5, 15, 22, 4, c); h.b(0, 21, -14.5, 15, 1, 1, tr); screen(h, 'pbglass', 0, 34, -14.35, 13.6, 10.6); h.b(0, 41.5, -16.5, 15.6, 1.4, 4.6, tr);
        h.b(0, 16, 16.8, 10, 3, .6, '#2a2d35'); h.c(5.5, 19.6, 17.4, .6, 3, K.chrome, { ax: 'z', n: 5 }); h.b(-7.8, 19.5, 14, .6, 1.6, 1.6, '#ffd23f', { d: 1 }); h.b(7.8, 19.5, 14, .6, 1.6, 1.6, '#ffd23f', { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 25, a: PI, k: 'arcade' }];
      },
      pool_table(h) {
        const w = '#5e3320', f = '#2f8a4f', wd = shd(w, -.15);
        for (const x of [-22, 22]) for (const z of [-12, 12]) h.b(x, 0, z, 4, 11, 4, wd);
        h.b(0, 10, 0, 52, 5, 32, w); h.b(0, 15, 0, 46, 1, 26, f, { top: shd(f, .06) });
        for (const s of [-1, 1]) { h.b(0, 15, s * 14.5, 50, 2.4, 3, w, { top: shd(w, .12) }); h.b(s * 24.5, 15, 0, 3, 2.4, 32, w, { top: shd(w, .12) }); }
        for (const x of [-23, 0, 23]) for (const z of [-13, 13]) h.b(x, 15.6, z, 3, 1.9, 3, K.ink, { nb: 1 });
        for (const x of [-12, 0, 12]) for (const s of [-1, 1]) h.s(x, 17.5, s * 14.5, .5, '#efe6cf', { oct: 1, d: 1 });
        const bc = ['#ffd23f', '#2f6fb0', '#d8202e', '#7a4aa0', '#ff8a3d', '#3a8a4a', '#8a1a2a', '#16181e', '#ffd23f', '#2f6fb0'];
        let n = 0; for (let r = 0; r < 3; r++) for (let i = 0; i <= r; i++) h.s(10 + r * 1.9, 17, (i - r / 2) * 2.1, 1.05, bc[n++]);
        h.s(-11, 17, 0, 1.05, '#ffffff'); h.l([-14, 17.6, 1], [-34 * .7, 19, 9], .45, '#d8b88a', { n: 5 });
        h.ud.spots = [{ x: -30, y: 0, z: 0, a: P2, k: 'pool' }, { x: 30, y: 0, z: 0, a: -P2, k: 'pool' }];
      },
      ping_pong(h) {
        const b = '#2c5aa0'; for (const x of [-20, 20]) { h.l([x, 0, -10], [x, 14, 0], .8, K.metalD); h.l([x, 0, 10], [x, 14, 0], .8, K.metalD); }
        h.b(0, 14, 0, 54, 1.6, 30, b, { top: shd(b, .06) }); h.b(0, 15.65, 0, 54, .05, .7, '#ffffff', { d: 1 }); for (const s of [-1, 1]) { h.b(0, 15.65, s * 14.5, 54, .05, .7, '#ffffff', { d: 1 }); h.b(s * 26.6, 15.65, 0, .7, .05, 30, '#ffffff', { d: 1 }); }
        h.b(0, 15.6, 0, .4, 3.6, 31, '#f2eee2'); h.b(0, 19.2, 0, .6, .5, 31.4, '#2a2d35');
        for (const [x, z, c] of [[-18, 6, '#d8202e'], [18, -5, '#16181e']]) { h.c(x, 15.6, z, 2.6, .5, c, { n: 8 }); h.b(x + 3, 15.6, z, 3.6, .5, 1, K.woodL); }
        h.s(-6, 18, -3, .7, '#ffffff');
        h.ud.spots = [{ x: -34, y: 0, z: 0, a: P2, k: 'play' }, { x: 34, y: 0, z: 0, a: -P2, k: 'play' }];
      },
      foosball(h) {
        const w = K.woodR; legs4(h, 30, 14, 0, 12, 2.6, shd(w, -.2)); h.b(0, 12, 0, 34, 6, 17, w); h.b(0, 15.5, 0, 31, .4, 14, '#3a9a4a'); h.b(0, 15.95, 0, .3, .05, 14, '#ffffff', { d: 1 });
        for (const s of [-1, 1]) h.b(s * 15.5, 16, 0, .4, 3, 5, '#ffffff', { d: 1 });
        for (let i = 0; i < 6; i++) { const x = -12.5 + i * 5, c = i % 2 ? '#2f6fb0' : '#d8202e', sd = i % 2 ? -1 : 1; h.c(x, 19.5, sd * 1, .35, 18, K.chrome, { ax: 'z', n: 4, open: 1 }); h.b(x, 18.7, sd * 9.6, 1.6, 1.6, 1.8, '#16181e', { d: 1 }); for (const z of [-3.5, 3.5]) h.b(x, 15.8, z, 1.4, 4.6, 1.2, c); }
        h.s(-2, 16.6, 2, .8, '#ffffff', { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 18, a: PI, k: 'play' }];
      },
      dartboard(h) {
        const z0 = -10; h.b(0, 17, z0 + .7, 17, 22, 1.4, K.woodD); for (const s of [-1, 1]) h.b(s * 8, 17, z0 + 2.4, 1, 22, 2, K.wood, { d: 1 });
        h.c(0, 28, z0 + 2, 7.4, 1.4, K.ink, { ax: 'z', n: 14 }); h.tx('dart', 0, 28, z0 + 2.75, 14, 14);
        for (const [x, y, a] of [[1, 29, .2], [-2.4, 26, -.3], [3, 25, .1]]) { h.l([x, y, z0 + 2.8], [x + a * 2, y + .6, z0 + 7], .25, '#3a3e48'); h.b(x + a * 2, y + .1, z0 + 7.2, .2, 1.4, 1.6, '#d8202e', { d: 1 }); }
        h.b(0, 17.4, z0 + 1.8, 15, 1.4, 2, '#3a3e48', { d: 1 });
      },
      hoop(h) {
        const p = '#4a4f59'; h.b(0, 0, -6, 14, 4, 8, '#2a2d35', { top: '#3a3e48' }); h.c(0, 4, -6, 1.4, 44, p, { n: 6 }); h.l([0, 46, -6], [0, 49, -2], 1.2, p);
        h.b(0, 40, -2, 24, 16, 1.4, '#f4f4f4'); h.b(0, 44, -1.2, 9, .7, .2, '#d8202e'); h.b(0, 49.5, -1.2, 9, .7, .2, '#d8202e'); for (const s of [-1, 1]) h.b(s * 4.2, 44, -1.2, .7, 6.2, .2, '#d8202e');
        h.b(0, 40, -2, 24.4, .8, 1.6, '#d8202e', { d: 1 }); h.b(0, 55.2, -2, 24.4, .8, 1.6, '#d8202e', { d: 1 });
        h.t(0, 42, 3.6, 4.4, .35, '#ff6a1a', { rs: 3, ts: 12 }); h.b(0, 41.6, -.4, 2, 1, 1.4, '#ff6a1a');
        h.c(0, 36, 3.6, 3, 6, '#ffffff', { r2: 4.3, n: 10, open: 1, s: 'a' });
        h.s(-8, 3.6, 5, 3.4, '#ff7a1a', { q: 1, d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 30, a: PI, k: 'hoop' }];
      },
      punching_bag(h) {
        const f = '#2a2d35'; h.b(0, 0, -6, 18, 1.6, 6, f); for (const x of [-8, 8]) h.l([x, 0, -6], [x * .5, 38, -2], .8, f); h.l([-4, 38, -2], [4, 38, -2], .8, f); h.l([0, 38, -2], [0, 38, 2], .8, f);
        h.p('bag', [0, 38, 2]); h.l([0, 0, 0], [0, -6, 0], .2, K.steel, { n: 4 }); h.c(0, -26, 0, 5, 20, '#c8282e', { n: 10 }); h.c(0, -8, 0, 5.2, 2, '#2a2d35', { n: 10 }); h.c(0, -26, 0, 5.2, 1.4, '#2a2d35', { n: 10, d: 1 }); h.b(0, -18, 5, 4, 3, .4, '#ffffff', { d: 1 });
        h.p(); h.anim = (P, t) => { P.bag.rotation.x = Math.sin(t * 2.1) * .06; P.bag.rotation.z = Math.sin(t * 1.3) * .04; };
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'gym' }];
      },
      weight_bench(h) {
        const f = '#2a2d35', pad = '#c8282e';
        h.b(0, 0, 4, 2, 8, 2, f); h.b(0, 0, 4, 10, 1, 2, f); h.b(0, 0, -10, 2, 8, 2, f); h.b(0, 0, -10, 10, 1, 2, f);
        h.b(0, 8, 0, 9, 2.6, 28, pad, { top: shd(pad, .1) }); for (const x of [-6, 6]) { h.b(x, 0, -14, 2, 20, 2, f); h.b(x, 18, -12.6, 2, 2, 3, f); }
        h.c(0, 21, -12.6, .6, 19.6, K.chrome, { ax: 'x', n: 5, open: 1 }); for (const s of [-1, 1]) { h.c(s * 8.6, 21, -12.6, 5.4, 1.6, '#16181e', { ax: 'x', n: 10 }); h.c(s * 9.6, 21, -12.6, 4, 1.4, '#3a3e48', { ax: 'x', n: 8, d: 1 }); }
        h.c(5, 0, 14, 3, 1.4, '#16181e', { n: 8, d: 1 }); h.c(-5, 0, 15, 2.4, 1.2, '#3a3e48', { n: 8, d: 1 });
        h.ud.spots = [{ x: 0, y: 10.6, z: 0, a: 0, k: 'gym' }];
      },
      treadmill(h) {
        const f = '#2a2d35'; h.b(0, 0, 3, 17, 4, 32, f, { top: '#3a3e48' }); h.b(0, 4, 3, 13, .3, 30, '#16181e'); for (const x of [-7.5, 7.5]) h.b(x, 4, 3, 2, 1, 32, '#5a606c');
        for (const x of [-7.5, 7.5]) { h.l([x, 4, -12], [x * .9, 30, -14], .9, f); h.l([x * .9, 24, -14], [x * .9, 24, -4], .7, '#5a606c'); }
        h.b(0, 28, -15, 16, 7, 3, f, { rx: -.5 }); h.tx('ecg', 0, 31.4, -12.9, 9, 4.5, { rx: -.5, glow: 1 }); h.b(-6, 29, -12.8, 1.6, 1.2, .5, '#ff4d4d', { s: 'g', rx: -.5, d: 1 });
        h.c(-5, 30.5, -12, 1, 2.6, '#3d7fd6', { n: 6, d: 1 }); h.b(0, 0, 19, 16, 2.6, 2, f, { d: 1 });
        h.ud.spots = [{ x: 0, y: 4.3, z: 4, a: PI, k: 'gym' }];
      },
      /* lighting and neon */
      bulb(h) {
        const p = '#2a2d35'; h.c(0, 0, -6, 4, 1, p, { n: 8 }); h.c(0, 1, -6, .8, 30, '#5a4a3a', { n: 5 }); h.l([0, 31, -6], [0, 33, -3], .8, '#5a4a3a', { n: 5 }); h.l([0, 33, -3], [0, 32, 2], .8, '#5a4a3a', { n: 5 });
        h.p('sw', [0, 32, 2]); h.l([0, 0, 0], [0, -6, 0], .2, K.ink, { n: 4 }); h.c(0, -7.4, 0, .8, 1.6, '#8a7a5a', { n: 6 }); h.s(0, -9.6, 0, 2, '#fff1a0', { s: 'g', sy: 1.2 }); h.c(0, -8, 0, 3.6, 2.4, '#3a3e48', { r2: 1, n: 8, open: 1, d: 1 });
        h.p(); h.anim = (P, t) => { P.sw.rotation.x = Math.sin(t * 1.4) * .08; };
      },
      floor_lamp(h) {
        h.c(0, 0, 0, 5, 1.2, '#2a2d35', { n: 10 }); h.c(0, 1.2, 0, .6, 31, '#c8a050', { n: 5 }); h.s(0, 31, 0, 1.6, '#fff1a0', { s: 'g', sy: 1.2 });
        h.c(0, 28, 0, 7, 8, '#f2e2b0', { r2: 4, n: 10, open: 1 }); h.c(0, 27.5, 0, 6.6, .4, '#fff4c4', { n: 10, open: 1, s: 'g', d: 1 }); h.t(0, 28, 0, 7, .3, '#c8a050', { rs: 3, ts: 10, d: 1 });
      },
      desk_lamp(h) {
        const w = K.woodD; h.b(0, 0, 0, 12, 12, 11, w, { top: shd(w, .15) }); h.b(0, 3, 5.6, 9, 3, .3, shd(w, .1)); h.c(0, 4.4, 5.8, .5, .6, K.goldD, { ax: 'z', n: 5, d: 1 });
        h.c(-2, 12, -1, 3, 1, '#2a6a4a', { n: 8 }); h.l([-2, 13, -1], [-1, 21, -3], .45, '#2a6a4a', { n: 5 }); h.l([-1, 21, -3], [2, 23, 2], .45, '#2a6a4a', { n: 5 });
        h.c(3, 21, 3, 1.4, 3.6, '#2a6a4a', { r2: 3.4, n: 8, open: 1, rx: 2.2 }); h.s(2.8, 21.4, 3.4, 1, '#fff1a0', { s: 'g' }); h.b(3, 12, 1, 5, .4, 4, '#efeadf', { ry: .3, d: 1 });
      },
      lava_lamp(h) {
        h.b(0, 0, 0, 12, 10, 12, '#3a2a4a', { top: '#4a3a5a' }); h.c(0, 10, 0, 3.6, 4, '#c8a050', { r2: 2, n: 8 }); h.c(0, 14, 0, 2.2, 9, '#ff6a3a', { r2: 3.2, n: 10, s: 'g' }); h.c(0, 23, 0, 3.2, 1, '#ff6a3a', { r2: 1.4, n: 10, s: 'g', d: 1 });
        h.c(0, 24, 0, 1.4, 2.4, '#c8a050', { r2: .7, n: 8 });
        h.p('lava', [0, 14, 0]); h.s(0, 2, 0, 1.6, '#ffe14a', { s: 'g', d: 0, sy: 1.3 }); h.s(.6, 6, .3, 1.2, '#ffe14a', { s: 'g', d: 1 });
        h.p(); h.anim = (P, t) => { P.lava.position.y = 14 + (Math.sin(t * .6) + 1) * 1.6; P.lava.scale.y = 1 + Math.sin(t * 1.3) * .2; };
      },
      string_lights(h) {
        const z0 = -10, cs = ['#ff4d4d', '#ffd23f', '#4dff7a', '#3a8bff', '#ff4fd0'], N = 3, L = 56;
        for (let s = 0; s < N; s++) { const x0 = -28 + s * L / N, x1 = x0 + L / N, pts = []; for (let i = 0; i <= 5; i++) { const u = i / 5; pts.push([x0 + u * (x1 - x0), 32 - Math.sin(u * PI) * 6, z0 + 1]); } h.pl(pts, .3, K.ink, { n: 3 }); h.b(x0, 31, z0 + .5, 1, 2, 1, '#5a606c', { d: 1 }); }
        for (const part of ['a', 'b']) { h.p(part); for (let i = 0; i < 12; i++) { if ((i % 2 === 0) !== (part === 'a')) continue; const x = -26 + i * 4.7, u = ((x + 28) % (L / N)) / (L / N); h.s(x, 30.4 - Math.sin(u * PI) * 6, z0 + 1.8, 1.5, cs[i % cs.length], { s: 'g', sy: 1.4, oct: 1 }); } }
        h.p(); h.anim = (P, t) => { const on = Math.sin(t * 2.2) > -.6; P.a.visible = on; P.b.visible = Math.sin(t * 2.2 + 2) > -.6; };
      },
      lantern(h) {
        const g = '#2f6a3a'; h.c(0, 0, 0, 3.4, 1.6, g, { n: 8 }); h.c(0, 1.6, 0, 2.6, 6, '#ffd88a', { n: 8, s: 'g' }); for (let k = 0; k < 4; k++) { const a = k / 4 * T2 + .4; h.b(Math.sin(a) * 2.8, 1.6, Math.cos(a) * 2.8, .5, 6, .5, g, { d: 1 }); }
        h.c(0, 7.6, 0, 3.4, 1.8, g, { r2: 1.6, n: 8 }); h.t(0, 10.4, 0, 2.2, .3, K.metalD, { up: 1, arc: PI, rs: 3, ts: 6 }); h.p('fl', [0, 3, 0]); h.s(0, 1.2, 0, .9, '#ff9a2a', { s: 'g', sy: 1.8 });
        h.p(); h.anim = (P, t) => { P.fl.scale.set(1, .85 + Math.sin(t * 17) * .1 + Math.sin(t * 7.3) * .08, 1); };
      },
      lamp_post(h) {
        const p = '#2a3038'; h.c(0, 0, 0, 3.6, 4, p, { r2: 2.4, n: 8 }); h.c(0, 4, 0, 1.2, 46, p, { n: 6, r2: .9 }); h.t(0, 50, 0, 1.4, .5, K.goldD, { rs: 3, ts: 8, d: 1 });
        h.l([0, 50, 0], [0, 52, 4], .7, p); h.c(0, 46.5, 5, 1.4, 1.2, p, { n: 6 }); h.c(0, 47.6, 5, 2.4, 4.4, '#fff1b0', { r2: 3, n: 6, s: 'g' }); h.c(0, 52, 5, 3.8, 2, p, { r2: .8, n: 6 }); h.s(0, 54.2, 5, .8, p, { d: 1 });
        h.b(0, 12, 1.2, 4, 6, .3, '#e8e2d0', { d: 1 });
      },
      spotlight(h) {
        const f = '#2a2d35'; for (let k = 0; k < 3; k++) { const a = k / 3 * T2; h.l([Math.sin(a) * 7, 0, Math.cos(a) * 7], [0, 22, 0], .6, f); } h.c(0, 22, 0, .7, 4, f, { n: 5 });
        h.b(0, 25, 0, 11, 1, 1.4, f); for (const s of [-1, 1]) h.b(s * 5.5, 25, 0, 1, 6, 1.4, f);
        h.c(0, 29, 0, 4.4, 11, '#c8282e', { ax: 'z', n: 10, rx: P2 - .35, imp: 300 }); h.c(0, 29 + Math.sin(.35) * 5.6, Math.cos(.35) * 5.6, 3.8, .5, '#fff8d8', { ax: 'z', n: 10, rx: P2 - .35, s: 'g' });
        h.c(0, 29 + Math.sin(.35) * 6.4, Math.cos(.35) * 6.4, 4.8, .8, '#16181e', { ax: 'z', n: 10, rx: P2 - .35, open: 1, d: 1 });
      },
      chandelier(h) {
        const gd = K.gold, gl = '#e6f6ff', top = 60;
        h.c(0, top - 1.4, 0, 4, 1.4, gd, { n: 8 }); h.c(0, 46, 0, .5, 12.6, gd, { n: 5 }); h.s(0, 45, 0, 2.6, gd, { q: 1 });
        h.t(0, 40, 0, 11, .8, gd, { rs: 3, ts: 14 }); h.t(0, 44, 0, 6, .6, gd, { rs: 3, ts: 10 }); h.s(0, 38.6, 0, 3, gd, { sy: .7 });
        for (let k = 0; k < 6; k++) { const a = k / 6 * T2, x = Math.sin(a) * 11, z = Math.cos(a) * 11; h.l([0, 39, 0], [x, 40, z], .35, gd); h.c(x, 40.4, z, 1.3, 1.2, gd, { n: 5 }); h.c(x, 41.6, z, .6, 3, '#fff8e8', { n: 4, open: 1 }); h.s(x, 45.4, z, .8, '#ffd27a', { s: 'g', sy: 1.6, oct: 1 });
          h.s(x * .95, 36.6, z * .95, 1.1, gl, { oct: 1, sy: 2.2 }); }
        for (let k = 0; k < 6; k++) { const a = k / 6 * T2 + .5, x = Math.sin(a) * 6, z = Math.cos(a) * 6; h.s(x, 40, z, 1, gl, { oct: 1, sy: 2.4 }); }
        h.s(0, 34, 0, 1.8, gl, { oct: 1, sy: 2.4 }); h.s(0, 41, 0, 9, '#fff4d0', { s: 'a', sy: .4, d: 1 });
        h.ud.ceil = top;
      },
      neon_skull(h) { const z0 = -10; h.b(0, 10, z0 + .8, 34, 36, 1.6, '#1a1c22'); for (const [x, y] of [[-15, 26], [15, 26], [-15, 44], [15, 44]]) h.c(x, y, z0 + 1.6, .6, .6, K.chrome, { ax: 'z', n: 5, d: 1 }); h.tx('nskull', 0, 28, z0 + 1.75, 32, 32, { glow: 1 }); },
      neon_open(h) { const z0 = -10; h.l([-12, 36, z0 + 1], [-6, 42, z0 + 1], .15, K.ink); h.l([12, 36, z0 + 1], [6, 42, z0 + 1], .15, K.ink); h.b(0, 20, z0 + 1.4, 34, 16, 1, '#1a1c22'); h.tx('nopen', 0, 28, z0 + 2, 34, 17, { glow: 1 }); },
      neon_deb(h) {
        const z0 = -10, W = 76; h.b(0, 10, z0 + 1, W, 36, 2, '#1a1220', { top: '#2a2230' }); h.b(0, 9, z0 + 1.6, W + 2, 1.6, 2.4, K.gold); h.b(0, 46, z0 + 1.6, W + 2, 1.6, 2.4, K.gold);
        for (const s of [-1, 1]) h.b(s * (W / 2 + .4), 9, z0 + 1.6, 1.6, 38.6, 2.4, K.gold);
        h.tx('ndeb', 0, 28, z0 + 2.2, 70, 35, { glow: 1 });
        for (const part of ['a', 'b']) { h.p(part); let i = 0; for (let x = -36; x <= 36; x += 6) for (const y of [10, 46]) { if ((i++ % 2 === 0) === (part === 'a')) h.s(x, y + .8, z0 + 3, .9, '#ffe9a0', { s: 'g', oct: 1 }); } }
        h.p(); h.anim = (P, t) => { const k = Math.floor(t * 3) % 2; P.a.visible = !!k; P.b.visible = !k; };
      },
      neon_arrow(h) { const z0 = -10; h.b(0, 21, z0 + .6, 2, 14, 1.2, K.metalD, { d: 1 }); h.tx('narrow', 0, 28, z0 + 1.6, 36, 18, { glow: 1 }); for (const x of [-14, 14]) h.l([x, 28, z0], [x, 28, z0 + 1.5], .3, K.steel, { d: 1 }); },
      neon_heart(h) { const z0 = -10; h.b(0, 21, z0 + .6, 15, 14, 1.2, '#1a1c22'); h.tx('nheart', 0, 28, z0 + 1.4, 17, 17, { glow: 1 }); },
      /* decor */
      boxes(h) {
        const c = '#b88a55', t2 = '#d9c49a';
        h.b(-2, 0, -1, 12, 9, 11, c, { ry: .1 }); h.b(4, 0, 4, 9, 7, 8, shd(c, .08), { ry: -.2 }); h.b(-1, 9, -1, 9, 7, 8, shd(c, -.06), { ry: .35 });
        h.b(-2, 9.05, -1, 12.4, .1, 2.6, t2, { ry: .1, d: 1 }); h.b(4, 7.05, 4, 2.4, .1, 8.4, t2, { ry: -.2, d: 1 }); h.b(-1, 16, 2.6, 7, .4, 4, c, { rx: -.9, ry: .35, d: 1 });
        h.b(4.5, 3, 8.1, 4, 2, .1, '#2a2d35', { ry: -.2, d: 1 }); h.b(-6, 0, 6, 4, 2, 4, '#d9c49a', { ry: .6, d: 1 });
      },
      crates(h) {
        const w = '#a7794a', wd = shd(w, -.2), g = '#4f5f3a';
        const crate = (x, y, z, s, c, ry) => { h.b(x, y, z, s, s, s, shd(c, -.15), { ry, top: c }); for (const k of [-1, 1]) { h.b(x, y + s * .1, z + k * s * .505, s * .96, s * .14, .4, c, { ry, d: 1 }); h.b(x, y + s * .76, z + k * s * .505, s * .96, s * .14, .4, c, { ry, d: 1 }); } h.b(x, y + s * .1, z + s * .51, s * .9, s * .12, .4, c, { ry, rz: .74, d: 1 }); };
        crate(-9, 0, 0, 15, w, .05); crate(9, 0, -1, 15, g, -.06); crate(-6, 15, -1, 11, w, .3);
        h.b(9, 6, 6.6, 6, 3, .2, '#e8e0c8', { ry: -.06 }); h.b(-12, 7, 7.6, 5, 1.4, .2, '#2a2d35', { d: 1 });
      },
      tires(h) { const tc = '#24252a'; for (let k = 0; k < 3; k++) { h.t(k % 2 ? .6 : -.4, 2.5 + k * 5, -1, 5.4, 2.5, tc, { rs: 4, ts: 9, ry: k }); h.c(k % 2 ? .6 : -.4, .2 + k * 5, -1, 3.2, 4.6, '#3a3c42', { n: 7, open: 1, d: 1 }); } h.t(3, 6.6, 6.4, 4.2, 1.9, tc, { up: 1, rs: 4, ts: 8, ry: .5, rx: -.15 }); },
      barrels(h) {
        const drum = (x, z, c, tip) => {
          if (tip) { h.c(x, 4.2, z, 4.2, 13, c, { ax: 'x', n: 9 }); for (const k of [-3.4, 3.4]) h.c(x + k, 4.2, z, 4.4, .8, shd(c, -.15), { ax: 'x', n: 9, open: 1 }); return; }
          h.c(x, 0, z, 4.6, 14, c, { n: 9 }); for (const y of [3.6, 9.4]) h.c(x, y, z, 4.8, .9, shd(c, -.15), { n: 9, open: 1 }); h.c(x + 1.6, 14, z - 1, .9, .4, shd(c, -.3), { n: 6, d: 1 }); h.b(x, 5, z + 4.5, 4, 3.4, .4, '#ffd23f', { d: 1 });
        };
        drum(-4.6, -3, '#2f6fb0'); drum(4.6, -3, '#c8382a'); drum(0, 5.4, '#4a6a3a', 1); h.b(4.6, 14, -3, 4, .2, 4, K.rust, { d: 1 });
      },
      tool_wall(h) {
        const z0 = -10; h.b(0, 12, z0 + .6, 38, 30, 1.2, '#b89a6a'); h.tx('peg', 0, 27, z0 + 1.25, 37, 29);
        h.b(0, 11, z0 + 3, 38, 1.4, 5, K.wood); h.b(-14, 22, z0 + 1.8, 1.4, 14, 1, K.steel, { rz: .1 }); h.b(-14, 34, z0 + 1.8, 4, 3, 1, K.steel, { rz: .1 });
        h.b(-8, 24, z0 + 1.8, 1.6, 10, 1.4, '#c8382a'); h.b(-8, 33, z0 + 1.8, 6, 2.4, 1.6, K.metalD); h.b(-1, 20, z0 + 1.6, 10, 18, .4, K.steel, { rz: -.05 }); h.b(-1, 37, z0 + 1.8, 9, 3, 1.4, K.woodL);
        for (let k = 0; k < 4; k++) { h.b(7 + k * 2.4, 26, z0 + 1.8, .8, 7, .8, K.chrome); h.b(7 + k * 2.4, 33, z0 + 1.8, 1.6, 4, 1.6, ['#ffd23f', '#d8202e', '#2f6fb0', '#3a8a4a'][k]); }
        h.t(14, 20, z0 + 2.4, 3, .7, '#ffd23f', { up: 1, rs: 3, ts: 8 }); h.c(-12, 12.4, z0 + 3, 1.6, 4, '#3a8a4a', { n: 6, d: 1 }); h.b(5, 12.4, z0 + 3, 6, 3, 3, '#c8282e', { d: 1 });
      },
      shelf(h) {
        const m = '#7d8590'; for (const x of [-18, 18]) for (const z of [-7, 7]) h.b(x, 0, z, 1.4, 38, 1.4, shd(m, -.15));
        const r = sr('shelf'); for (const y of [2, 13, 24, 35]) { h.b(0, y, 0, 37, 1, 15, m); }
        const st = ['#b88a55', '#3d7fd6', '#d8402e', '#e8e2d0', '#3a8a4a', '#ffd23f'];
        for (const y of [3, 14, 25]) for (let x = -15; x < 15;) { const w = 4 + r() * 5, ht = 4 + r() * 5; if (x + w > 16) break; if (r() < .35) h.c(x + w / 2, y, 0, Math.min(w, 6) / 2, ht, st[Math.floor(r() * 6)], { n: 6 }); else h.b(x + w / 2, y, (r() - .5) * 3, w - .8, ht, 9, st[Math.floor(r() * 6)]); x += w + r() * 2; }
        h.b(10, 36, -1, 9, 5, 8, '#b88a55', { d: 1 });
      },
      bookshelf(h) {
        const w = K.wood, wd = shd(w, -.15), r = sr('books'); h.b(0, 0, -6.6, 38, 38, 1.8, shd(w, -.35));
        for (const x of [-18, 18]) h.b(x, 0, .4, 2, 38.4, 15, w); h.b(0, 38, .4, 40, 2, 16, w);
        for (const y of [1, 10, 19, 28]) { h.b(0, y, .6, 35, 1, 14, w); books(h, -17, 17, y + 1, 1.5, 11, 7.2, r); }
        h.c(12, 29, 3, 1.4, 3, '#c0623a', { n: 6, d: 1 }); h.s(12, 33, 3, 2.4, K.leaf, { d: 1 });
      },
      bookshelf_tall(h) {
        const w = '#5e3320', r = sr('lib'); h.b(0, 0, -6.6, 58, 58, 1.8, shd(w, -.35));
        for (const x of [-28, 0, 28]) h.b(x, 0, .4, 2.4, 58.4, 15.4, w); h.b(0, 57, .8, 62, 3, 17, w, { top: shd(w, .15) }); h.b(0, 56, 8.4, 60, 1, .8, K.gold);
        for (const y of [1, 12, 23, 34, 45]) { h.b(0, y, .6, 55, 1, 14, w); for (const x of [-13.9, 13.9]) h.tx('books', x, y + 5.5, 6.4, 25.4, 9.6, { uv: [x < 0 ? 0 : .5, (y % 2) * 0, x < 0 ? .5 : 1, 1] }); h.b(0, y + 1, -2, 54, 8, .4, '#3a2014', { d: 1 }); }
        h.l([16, 0, 10], [12, 54, 7.6], .6, K.woodL); h.l([22, 0, 10], [18, 54, 7.6], .6, K.woodL); for (let k = 1; k < 7; k++) { const u = k / 7; h.l([16 - 4 * u, u * 54, 10 - 2.4 * u], [22 - 4 * u, u * 54, 10 - 2.4 * u], .35, K.woodL, { d: 1 }); }
        h.c(15, 55, 7.6, .4, 2, K.goldD, { ax: 'x', n: 4, d: 1 }); h.s(-20, 59.6, 3, 2.2, '#d8c49a', { d: 1 });
      },
      rug_small(h) { const c = '#a8503a'; h.b(0, 0, 0, 34, .5, 17, c); h.b(0, .5, 0, 28, .1, 11, '#d9b25a'); h.b(0, .6, 0, 24, .1, 7, shd(c, -.1)); for (const s of [-1, 1]) h.b(s * 17.6, 0, 0, 1.4, .3, 16, '#efe6cf', { d: 1 }); },
      rug_big(h) { const c = '#2f4d7a'; h.b(0, 0, 0, 56, .5, 36, c); h.b(0, .5, 0, 50, .1, 30, '#c8a64a'); h.b(0, .6, 0, 46, .1, 26, shd(c, .1)); h.b(0, .7, 0, 20, .1, 12, '#c8403a', { ry: 0 }); h.b(0, .75, 0, 12, .1, 12, '#efe6cf', { ry: PI / 4 }); for (const s of [-1, 1]) h.b(s * 28.6, 0, 0, 1.4, .3, 35, '#efe6cf', { d: 1 }); },
      rug_round(h) { const cs = ['#7a4aa0', '#e0b04a', '#b8392b', '#efe6cf']; cs.forEach((c, i) => h.c(0, i * .12, 0, 18 - i * 4.4, .5, c, { n: 16 })); },
      painting_land(h) { const z0 = -10; h.b(0, 18.5, z0 + .8, 36, 19, 1.6, K.woodD); h.b(0, 19.5, z0 + 1.4, 34, 17, 1, K.goldD, { d: 1 }); h.tx('land', 0, 28, z0 + 2, 32, 16); },
      painting_abstract(h) { const z0 = -10; h.b(0, 18.5, z0 + .8, 36, 19, 1.6, '#16181e'); h.tx('abst', 0, 28, z0 + 1.7, 33.6, 16.8); },
      painting_zombie(h) {
        const z0 = -10, g = K.gold; h.b(0, 10, z0 + .8, 18, 36, 1.6, K.goldD); h.b(0, 10, z0 + 1.6, 18.6, 1.6, 1.4, g); h.b(0, 44.4, z0 + 1.6, 18.6, 1.6, 1.4, g);
        for (const s of [-1, 1]) h.b(s * 8.6, 10, z0 + 1.6, 1.6, 36, 1.4, g); h.s(0, 47, z0 + 1.6, 2.2, g, { oct: 1 }); h.tx('zport', 0, 28, z0 + 1.7, 15, 31);
        h.b(0, 11.5, z0 + 2.6, 6, 1.4, .3, K.goldL, { d: 1 });
      },
      poster(h) { const z0 = -10; h.tx('poster', 0, 28, z0 + .4, 14, 21, { rz: .03 }); for (const [x, y] of [[-6.6, 38], [6.6, 38.4], [-6.6, 17.8], [6.6, 18]]) h.b(x, y - .8, z0 + .5, 2.4, 1.6, .1, '#e8e2d0', { rz: .7, d: 1 }); },
      clock(h) {
        const z0 = -10; h.c(0, 28, z0 + 1, 8.6, 2, K.woodD, { ax: 'z', n: 14 }); h.t(0, 28, z0 + 2.1, 8.2, .7, K.goldD, { up: 1, rs: 3, ts: 14, d: 1 }); h.tx('clock', 0, 28, z0 + 2.05, 15, 15);
        h.p('mh', [0, 28, z0 + 2.4]); h.b(0, 0, 0, .7, 6.4, .3, K.ink); h.p('hh', [0, 28, z0 + 2.7]); h.b(0, 0, 0, 1, 4.2, .3, K.ink); h.p(); h.c(0, 28, z0 + 3, .7, .5, '#c0161e', { ax: 'z', n: 6, d: 1 });
        h.anim = (P, t) => { P.mh.rotation.z = -t * .1; P.hh.rotation.z = -t * .1 / 12 - 1; };
      },
      mirror(h) { const z0 = -10; h.b(0, 3, z0 + .8, 16, 38, 1.6, '#c8a050'); h.tx('mirror', 0, 22, z0 + 1.7, 13.4, 35.4); h.s(0, 41.6, z0 + 1.4, 2, '#c8a050', { oct: 1, d: 1 }); h.b(0, 0, z0 + 3, 10, 3, 4, '#c8a050', { d: 1 }); },
      globe(h) {
        const w = K.woodD; h.c(0, 0, 0, 5, 1.6, w, { n: 8 }); h.c(0, 1.6, 0, 1, 7, w, { n: 6, r2: .7, k: 1 }); h.t(0, 16.5, 0, 7.8, .45, K.goldD, { up: 1, arc: PI * 1.3, rz: -PI * .15, rs: 3, ts: 10 });
        h.p('gl', [0, 16.5, 0]); h.s(0, 0, 0, 7, '#3b78c4', { q: 1 }); for (const [x, y, z, s] of [[3, 3, 5, 3], [-4, 1, 4.6, 3.4], [5, -2, -3, 2.6], [-2, -4, -5.4, 2.4], [-1, 5.5, -2, 2.2]]) h.s(x * .95, y * .95, z * .95, s, '#5aa04a', { sy: .7 });
        h.p(); h.anim = (P, t) => { P.gl.rotation.y = t * .25; P.gl.rotation.z = .4; };
      },
      safe(h) {
        const c = '#2a2e34'; h.b(0, 0, -1, 17, 17, 16, c, { top: shd(c, .12) }); h.b(0, 2, 7.1, 13, 13, .5, shd(c, .08)); h.b(0, 2, 7.2, 13.6, .6, .5, K.gold, { d: 1 }); h.b(0, 14.4, 7.2, 13.6, .6, .5, K.gold, { d: 1 });
        h.c(-2, 9, 7.6, 2.6, 1, '#c8ced6', { ax: 'z', n: 10 }); h.c(-2, 9, 8.2, 1, .8, K.ink, { ax: 'z', n: 6 }); h.l([3, 7, 7.6], [3, 7, 9.4], .4, K.chrome); h.l([3, 7, 9.4], [6, 7, 9.4], .4, K.chrome); h.b(0, 0, 7.3, 13, 1.6, .5, K.ink, { d: 1 }); h.b(-6, 15, 7.4, 3, 1, .2, K.gold, { d: 1 });
      },
      gun_rack(h) {
        const z0 = -10, w = '#5e3320'; h.b(0, 12, z0 + .8, 38, 30, 1.6, w); h.b(0, 12, z0 + 1.6, 39, 1.4, 1.4, shd(w, .1)); h.b(0, 41, z0 + 1.6, 39, 1.4, 1.4, shd(w, .1));
        for (let k = 0; k < 3; k++) { const y = 34 - k * 8.6, c = k === 1 ? '#3a3e48' : '#2a2d35'; h.b(-2, y, z0 + 2.4, 28, 1.4, 1, c); h.b(-15, y - 1.6, z0 + 2.4, 8, 3.4, 1, K.woodL, { rz: -.1 }); h.b(4, y - 2.8, z0 + 2.4, 2, 4, 1, c, { rz: .2 }); h.b(-6, y + 1.2, z0 + 2.4, 6, 1.4, 1.2, '#16181e', { d: 1 }); for (const x of [-14, 10]) h.b(x, y - 2, z0 + 1.6, 1.4, 4, 1.4, K.chrome, { d: 1 }); }
        h.b(12, 13.6, z0 + 2.4, 7, 2, 1, '#2a2d35'); h.b(9.6, 11, z0 + 2.4, 2, 3.4, 1, K.woodL, { rz: -.2 }); h.b(-10, 14, z0 + 2.4, 10, 1, .8, K.gold, { d: 1 });
      },
      katana_rack(h) {
        const z0 = -10, w = '#1a1416'; h.b(0, 16, z0 + .8, 38, 24, 1.6, '#3a1a1e'); for (const s of [-1, 1]) h.b(s * 12, 18, z0 + 2.6, 3, 20, 2.6, w);
        for (let k = 0; k < 3; k++) { const y = 22 + k * 6, c = ['#16181e', '#8e1a2a', '#e8e2d0'][k]; h.b(-3, y, z0 + 4, 26, 1.4, .6, c); h.b(14.5, y, z0 + 4, 9, 1.6, 1, c, { d: 0 }); h.b(9.6, y - .6, z0 + 4, 1, 2.8, 2.4, K.gold); h.b(-17, y + .2, z0 + 4, 2, .8, .5, K.chrome, { d: 1 }); }
        h.b(0, 16, z0 + 2.6, 38, 1, 2, '#8e1a2a', { d: 1 });
      },
      mannequin(h) {
        const m = '#3a3e48', ar = '#6a7480', gd = K.goldD;
        h.c(0, 0, 0, 7, 1.6, K.woodD, { n: 10 }); h.c(0, 1.6, 0, .8, 14, K.metalD, { n: 5, k: 1 });
        h.b(0, 14, 0, 11, 6, 7, '#3a4a3a'); h.b(0, 20, 0, 14, 13, 8, ar, { top: shd(ar, .15) }); h.b(0, 21, 4.2, 10, 10, 1, shd(ar, .1)); h.b(0, 25, 4.8, 2, 7, .6, gd, { d: 1 });
        for (const s of [-1, 1]) { h.s(s * 7, 31, 0, 1, ar, { hemi: 1, sx: 3.2, sy: 2.6, sz: 4.2 }); h.c(s * 7.6, 20, 0, 1.9, 10, m, { n: 6 }); h.b(s * 7.6, 18, 0, 3, 4, 3.4, ar, { d: 1 }); }
        h.c(0, 33, 0, 1.8, 2.4, m, { n: 6 }); h.s(0, 39, 0, 6.4, ar, { q: 1 }); h.b(0, 37, 5, 9, 2.6, 2.8, K.ink); h.b(0, 44.2, 0, 1.6, 3, 9, '#c8282e', { d: 1 }); h.b(0, 33.6, 5.4, 5, 2, 1, gd, { d: 1 });
      },
      drum_kit(h) {
        const sh = '#c8282e', cr = K.chrome, cy = '#e8c05a';
        h.c(0, 7.4, -2, 7.4, 8, sh, { ax: 'z', n: 9 }); h.c(0, 7.4, 2.1, 6.9, .2, '#f2eee6', { ax: 'z', n: 9 });
        for (const s of [-1, 1]) h.l([s * 4, 0, 0], [s * 5, 3, 2], .3, cr, { d: 1 });
        h.c(-10, 0, 6, .5, 12, cr, { n: 4, open: 1 }); h.c(-10, 12, 6, 4.4, 4, sh, { n: 7 });
        for (const x of [-4, 4]) { h.c(x, 17, -3, 3.4, 4, sh, { n: 7, rx: .3 }); }
        h.c(12, 0, 4, 5, 9, sh, { n: 7 });
        for (const [x, z, y] of [[-12, -8, 28], [12, -10, 30]]) { h.c(x, 0, z, .5, y, cr, { n: 4, open: 1, k: 1 }); h.c(x, y, z, 7, .4, cy, { n: 8, r2: 1, rx: .2 }); }
        h.c(-14, 0, 8, .5, 18, cr, { n: 4, open: 1, d: 1 }); h.c(-14, 18, 8, 4.4, .6, cy, { n: 7 }); h.c(-14, 19, 8, 4.4, .6, cy, { n: 7, d: 1 });
        h.c(3, 0, 13, 3.6, 9, K.black, { n: 6 });
        h.ud.spots = [{ x: 3, y: 9, z: 13, a: PI, k: 'seat' }];
      },
      guitar(h) {
        const r = '#d8202e', amp = '#2a2d35'; h.b(0, 0, -4, 14, 12, 8, amp, { top: '#3a3e48' }); h.b(0, 1.5, .1, 12, 8, .2, '#5a4a3a'); h.b(0, 10, .1, 10, 1.4, .3, '#c8a060', { d: 1 }); for (let k = 0; k < 3; k++) h.c(-3 + k * 3, 10.6, .5, .5, .6, K.ink, { ax: 'z', n: 5, d: 1 });
        h.l([-4, 0, 5], [0, 14, 3], .5, K.black); h.l([4, 0, 5], [0, 14, 3], .5, K.black); h.l([0, 0, 1], [0, 14, 3], .5, K.black);
        h.s(-1.8, 12, 4.6, 4.4, r, { sz: .35, sy: 1.05 }); h.s(1.8, 16.6, 4.6, 3.6, r, { sz: .35 }); h.s(-1, 17.4, 4.6, 2.6, r, { sz: .35, d: 1 }); h.b(0, 12, 6.1, 4, 6, .2, '#f2eee6', { d: 1 });
        h.l([.8, 16, 5.4], [3, 37, 5], .7, K.woodD, { k: 1 }); h.b(3.2, 36, 5, 2.4, 5, .8, K.ink, { rz: -.1 }); h.l([.8, 12, 6.3], [2.8, 33, 5.9], .06, '#e8e8e8', { d: 1 });
        h.ud.spots = [{ x: 0, y: 0, z: 14, a: PI, k: 'music' }];
      },
      piano(h) {
        const b = '#16181e', gd = K.gold;
        const shape = () => { const s = new THREE.Shape(); s.moveTo(-26, 0); s.lineTo(26, 0); s.lineTo(26, -14); s.bezierCurveTo(26, -34, 14, -36, 4, -40); s.bezierCurveTo(-6, -44, -12, -50, -22, -50); s.quadraticCurveTo(-26, -50, -26, -44); s.lineTo(-26, 0); return s; };
        const Z = 17, sc = .95;
        h.ex('piano', shape, 8, 0, 22, Z, b, { rx: P2, sc, imp: 4000 }); h.ex('piano', shape, .6, 0, 22.6, Z, '#3a2a20', { rx: P2, sc: sc * .96, d: 1 });
        const lid = M4(-26 * sc, 22.6, Z, 0, 0, .5).multiply(M4(26 * sc, 0, 0, P2, 0, 0, sc, sc, 1));
        h.g('expianolid', () => new THREE.ExtrudeGeometry(shape(), { depth: .8, bevelEnabled: false, curveSegments: 6 }), lid, b, { imp: 3000 }); h.l([12, 22, -6], [14, 40, -6], .4, gd);
        for (const [x, z] of [[-22, Z - 3], [22, Z - 3], [-18, -26]]) { h.c(x, 0, z, 1.6, 14, b, { n: 6, r2: 2.4 }); h.c(x, 0, z, 1.8, 1.2, gd, { n: 6, d: 1 }); }
        h.b(0, 14, Z + 3, 52, 6, 6, b); h.b(0, 19.4, Z + 3.4, 48, 1.4, 5, '#f6f2e8'); for (let k = 0; k < 16; k++) if (k % 7 !== 2 && k % 7 !== 6) h.b(-22.4 + k * 3, 20.8, Z + 2.2, 1.4, 1, 2.8, b, { d: 1, imp: 1 });
        h.b(0, 20.8, Z + .4, 52, 3, 1.4, b); h.b(0, 24, Z - .6, 14, 6, .6, b, { rx: -.2 }); h.b(0, 24.6, Z - .2, 6, 3, .3, '#f2eee2', { rx: -.2, d: 1 });
        h.l([0, 14, Z], [0, 2, Z - 2], .8, b); for (const x of [-1.6, 0, 1.6]) h.b(x, 2, Z - .4, 1, .5, 2.4, gd, { d: 1 });
        h.b(0, 9, 27, 22, 3, 5.6, b, { top: '#2a1a14' }); legs4(h, 20, 5, 0, 9, 1.4, b, { d: 1 }); h.b(0, 14, Z + 6.1, 52, .6, .3, gd);
        h.ud.spots = [{ x: 0, y: 12, z: 27, a: PI, k: 'music' }];
      },
      aquarium(h) {
        const w = '#2a2d35'; h.b(0, 0, 0, 38, 14, 16, w, { top: '#3a3e48' }); for (const x of [-9, 9]) h.b(x, 1.5, 8.1, 16, 11, .3, shd(w, .08));
        h.b(0, 14, 0, 36, 1.4, 14, '#c8b890'); h.b(0, 15.4, 0, 35, 19, 13, '#3fb4e6', { s: 'w' }); h.b(0, 34.4, 0, 37, 2.4, 15, w); h.b(0, 34.2, 0, 33, .3, 11, '#e8fbff', { s: 'g', d: 1 });
        for (const [x, c, ht] of [[-14, '#3a9a4a', 12], [-11, '#5ac05a', 8], [13, '#3a9a4a', 14]]) { h.c(x, 15.4, -3, .5, ht, c, { n: 4, r2: 0 }); h.c(x + 1.2, 15.4, -2, .5, ht * .7, c, { n: 4, r2: 0, d: 1 }); }
        h.s(8, 15.4, -2, 3, '#8a7a6a', { sy: .7 }); h.s(-4, 16, 2, 1.4, '#ffb0c0', { oct: 1, d: 1 });
        const fish = (x, y, z, c, s) => { h.s(x, y, z, 1, c, { sx: 2.2 * s, sy: 1.4 * s, sz: .7 * s }); h.tri([x - 2 * s, y, z], [x - 3.8 * s, y + 1.4 * s, z], [x - 3.8 * s, y - 1.4 * s, z], c, { ds: 1 }); h.tri([x - 2 * s, y, z], [x - 3.8 * s, y - 1.4 * s, z], [x - 3.8 * s, y + 1.4 * s, z], c); };
        h.p('f1', [0, 24, 0]); fish(0, 0, 0, '#ff8a3d', 1); fish(-6, -4, 2, '#ffd23f', .8);
        h.p('f2', [0, 27, 0]); fish(0, 0, 0, '#3affd0', .8); fish(5, -2, -3, '#ff4fa8', .7);
        h.p('bub', [10, 16, 3]); for (let k = 0; k < 3; k++) h.s(0, k * 5, 0, .6 - k * .1, '#e8fbff', { s: 'g', d: 1 });
        h.p(); h.anim = (P, t) => { P.f1.position.x = Math.sin(t * .5) * 9; P.f1.rotation.y = Math.cos(t * .5) > 0 ? 0 : PI; P.f2.position.x = Math.sin(t * .37 + 2) * 10; P.f2.rotation.y = Math.cos(t * .37 + 2) > 0 ? 0 : PI; P.bub.position.y = 16 + (t * 5) % 6; };
      },
      aquarium_big(h) {
        const gd = K.gold, w = '#1a1c22';
        h.b(0, 0, 0, 78, 12, 18, w, { top: '#2a2d35' }); h.b(0, 10, 9, 78, 1.2, .6, gd); h.b(0, 12, 0, 76, 2, 16, '#e8d8a8');
        h.b(0, 14, 0, 76, 40, 15, '#2a9ad8', { s: 'w' }); h.b(0, 54, 0, 78, 4, 18, w); h.b(0, 54.6, 9, 78, 1.2, .6, gd); h.b(0, 53.8, 0, 70, .4, 12, '#e8fbff', { s: 'g', d: 1 });
        for (const x of [-38.4, 38.4]) h.b(x, 12, 0, 1.6, 42, 17, w);
        const cor = [['#ff6f8a', -30, 12], ['#ffb02a', -22, 8], ['#b07aff', -12, 10], ['#ff4d4d', 16, 14], ['#3affd0', 26, 9], ['#ff8ac0', 32, 11]];
        for (const [c, x, ht] of cor) { h.c(x, 14, -2, 1.6, ht, c, { n: 5, r2: .8 }); h.s(x, 14 + ht, -2, 2.4, c, { d: 1 }); h.c(x + 2.4, 14, -1, 1, ht * .6, c, { n: 5, r2: .5, d: 1 }); }
        h.s(-2, 14, -3, 1, '#8a7a6a', { sx: 9, sy: 6, sz: 5 }); h.s(6, 14, 1, 1, '#9a8a78', { sx: 5, sy: 3.4, sz: 4, d: 1 });
        for (const x of [-34, 2, 22]) h.c(x, 14, -4, .6, 22, '#3a9a4a', { n: 4, r2: 0, d: 1 });
        const fish = (x, y, z, c, s) => { h.s(x, y, z, 1, c, { sx: 2.4 * s, sy: 1.5 * s, sz: .7 * s }); h.tri([x - 2.2 * s, y, z], [x - 4 * s, y + 1.6 * s, z], [x - 4 * s, y - 1.6 * s, z], c, { ds: 1 }); h.tri([x - 2.2 * s, y, z], [x - 4 * s, y - 1.6 * s, z], [x - 4 * s, y + 1.6 * s, z], c); };
        h.p('f1', [0, 36, 0]); fish(0, 0, 2, '#ff8a3d', 1.4); fish(-8, -6, -1, '#ffd23f', 1); fish(6, 5, -3, '#ffffff', .9);
        h.p('f2', [0, 30, 0]); fish(0, 0, 0, '#3a8bff', 1.6); fish(10, 6, 2, '#ff4fa8', 1); fish(-12, 4, -2, '#3affd0', 1);
        h.p('ray', [0, 44, 0]); h.s(0, 0, 0, 1, '#5a6a8a', { sx: 6, sy: .8, sz: 4.4 }); h.l([-5, 0, 0], [-12, 0, 0], .2, '#5a6a8a', { d: 1 });
        h.p(); h.anim = (P, t) => { P.f1.position.x = Math.sin(t * .4) * 22; P.f1.rotation.y = Math.cos(t * .4) > 0 ? 0 : PI; P.f2.position.x = Math.sin(t * .3 + 2) * 24; P.f2.rotation.y = Math.cos(t * .3 + 2) > 0 ? 0 : PI;
          P.ray.position.x = Math.sin(t * .2) * 20; P.ray.position.y = 44 + Math.sin(t * .9) * 2; P.ray.rotation.y = Math.cos(t * .2) > 0 ? 0 : PI; P.ray.rotation.z = Math.sin(t * 2) * .12; };
      },
      trophy_case(h) {
        const w = K.woodR; h.b(0, 0, 0, 38, 4, 15, shd(w, -.2)); h.b(0, 36, 0, 38, 4, 15, w, { top: shd(w, .12) }); for (const x of [-18, 18]) h.b(x, 4, 0, 2, 32, 15, w); h.b(0, 4, -6.8, 34, 32, 1.4, shd(w, -.3));
        for (const y of [4, 16, 27]) h.b(0, y, 0, 34, 1, 13, '#e8f6ff'); h.b(0, 4, 7, 34, 32, .4, '#cfefff', { s: 'w' }); h.b(0, 4, 7.3, .6, 32, .6, K.goldD, { d: 1 }); h.b(0, 35, 0, 30, .4, 10, '#fff6dc', { s: 'g', d: 1 });
        const cup = (x, y, c) => { h.c(x, y, 0, 1.6, 1, shd(c, -.3), { n: 6 }); h.c(x, y + 1, 0, .4, 2.4, c, { n: 4 }); h.c(x, y + 3.4, 0, 1.2, 3, c, { r2: 2.2, n: 7 }); };
        cup(-10, 5, K.gold); cup(10, 17, '#d4dbe3'); h.s(0, 7, 0, 2, '#c07a3f', { d: 1 }); cup(-8, 28, '#c07a3f');
        h.ud.shelves = [5, 17, 28];
      },
      display_case(h) {
        h.b(0, 0, 0, 15, 20, 15, '#2a2d35', { top: '#3a3e48' }); h.b(0, 18, 0, 16, 1.4, 16, K.goldD); h.b(0, 3, 7.6, 8, 2, .3, K.goldD, { d: 1 });
        h.c(0, 19.4, 0, 3.6, 2, '#6a1a2a', { n: 8 }); h.s(0, 25, 0, 3, '#ff4d8a', { oct: 1, sy: 1.4, s: 'g' }); h.s(0, 25, 0, 4.6, '#ff4d8a', { s: 'a', d: 1 });
        h.b(0, 19.4, 0, 14, 16, 14, '#d6f0ff', { s: 'w' }); for (const x of [-7, 7]) for (const z of [-7, 7]) h.b(x, 19.4, z, .7, 16, .7, K.goldD); h.b(0, 35.4, 0, 15, 1.6, 15, '#2a2d35'); h.b(0, 35, 0, 8, .4, 8, '#fff6dc', { s: 'g', d: 1 });
      },
      statue_zombie(h) { const s = '#8f8b84'; h.b(0, 0, 0, 16, 5, 16, shd(s, -.15), { top: s }); h.b(0, 5, 0, 13, 1, 13, shd(s, -.25)); figure(h, 0, 6, -1, .78, '#9aa58a', 'zombie'); h.b(0, 1.5, 8.1, 8, 2, .3, '#6a665e', { d: 1 }); },
      statue_hero(h) { const s = '#a7a29a'; plinth(h, 34, 34, 10, shd(s, -.1)); plaque(h, 4, 17, 14); figure(h, 0, 11.4, 0, 1.12, s, 'hero'); h.b(0, 11.4, 0, 20, 1, 20, shd(s, -.2), { d: 1 }); },
      statue_gold(h) { plinth(h, 34, 34, 10, '#1a1c22', K.gold); h.b(0, 5, 17.2, 14, 3, .4, K.gold); figure(h, 0, 11.4, 0, 1.12, K.gold, 'hero'); h.s(0, 11.4, 0, 14, '#ffe27a', { s: 'a', sy: .12, d: 1 }); },
      car_statue(h) {
        plinth(h, 58, 38, 7, '#1a1c22', K.gold); h.b(0, 3, 19.2, 18, 2.4, .4, K.gold);
        const d = CARS.muscle, g = carGeo(d, 'muscle'), m = M4(0, 8.4, 0, 0, 0, 0, .86, .86, .86);
        h.add({ imp: 5000 }, nt(g.paint.index ? g.paint.toNonIndexed() : g.paint), 5000, gb => put(gb, g.paint, m, K.gold)); h.add({ imp: 4000 }, nt(g.trim), 4000, gb => put(gb, g.trim, m, K.goldD));
        h.s(0, 8.6, 0, 1, '#ffe27a', { s: 'a', sx: 30, sy: 2, sz: 16, d: 1 });
      },
      meteor(h) {
        const r = '#3a3440'; h.c(0, 0, 0, 17, 3, '#5a5662', { r2: 15, n: 10 }); h.c(0, 3, 0, 13, 1, '#2a1a3a', { n: 10 });
        h.s(0, 14, 0, 1, r, { sx: 10, sy: 9, sz: 8.6, rx: .4, ry: .3 }); h.s(4, 20, 2, 1, shd(r, .1), { sx: 5, sy: 5, sz: 4, rz: .6 }); h.s(-5, 9, 3, 1, shd(r, -.1), { sx: 6, sy: 5, sz: 5, d: 1 });
        for (const [a, b] of [[[-5, 8, 8], [1, 16, 8.6]], [[1, 16, 8.6], [6, 21, 6]], [[1, 16, 8.6], [-3, 22, 6]], [[8, 10, 5], [9, 16, 3]]]) h.l(a, b, .55, '#ff7a2a', { s: 'g' });
        h.s(0, 14, 0, 13, '#8a3aff', { s: 'a', sy: .9, d: 1 });
        for (const [x, z] of [[-16, 16], [16, 16]]) { h.c(x, 0, z, 1.6, 1, K.goldD, { n: 6 }); h.c(x, 1, z, .5, 12, K.gold, { n: 5 }); h.s(x, 13, z, 1, K.gold, { d: 1 }); }
        h.c(0, 11.6, 16, .2, .2, '#8e1a2a', { ax: 'x', n: 4 }); h.l([-16, 11.6, 16], [0, 9, 16.5], .35, '#8e1a2a'); h.l([0, 9, 16.5], [16, 11.6, 16], .35, '#8e1a2a');
        h.p('orb', [0, 14, 0]); for (let k = 0; k < 4; k++) h.s(Math.sin(k * 1.6) * 13, Math.cos(k * 2.1) * 4, Math.cos(k * 1.6) * 13, .9, '#c07aff', { oct: 1, s: 'g' });
        h.p(); h.anim = (P, t) => { P.orb.rotation.y = t * .8; };
      },
      eternal_flame(h) {
        const s = '#3a3640', gd = K.gold; h.b(0, 0, 0, 16, 3, 16, shd(s, -.15)); h.c(0, 3, 0, 4.6, 16, s, { r2: 3, n: 8, k: 1 }); h.t(0, 10, 0, 4, .5, gd, { rs: 3, ts: 8, d: 1 });
        h.la(0, 19, 0, [[2.6, 0], [6, 1.2], [8, 4], [8.6, 5.6]], 10, gd, { ds: K.goldD }); h.c(0, 22.6, 0, 7, .6, '#ff5a1a', { n: 10, s: 'g' });
        h.p('fl', [0, 23, 0]); h.c(0, 0, 0, 5.6, 13, '#ff6a1a', { r2: 0, n: 7, s: 'g' }); h.c(1, 0, .6, 3.6, 16, '#ffb02a', { r2: 0, n: 6, s: 'g' }); h.c(-.6, 0, -.4, 2.2, 10, '#fff1a0', { r2: 0, n: 5, s: 'g' });
        h.s(0, 6, 0, 8, '#ff7a2a', { s: 'a', sy: 1.2, d: 1 });
        h.p(); h.anim = (P, t) => { const f = P.fl; f.scale.set(1 + Math.sin(t * 9) * .08, .88 + Math.sin(t * 13) * .1 + Math.sin(t * 5.3) * .08, 1 + Math.cos(t * 8) * .08); f.rotation.y = t * 2; };
      },
      plant_pot(h) { pot(h, 0, 0, 5, 7, K.terra); leafBall(h, 0, 11, 0, 5.4, K.leaf); leafBall(h, 2.6, 14, 1, 3.4, shd(K.leaf, .1), { d: 1 }); leafBall(h, -2.4, 13.4, -1.6, 3, K.leafD, { d: 1 }); },
      plant_tall(h) {
        pot(h, 0, 0, 5.6, 10, '#e8e2d6'); h.l([0, 10, 0], [1, 34, 0], .5, '#5a4a2a', { n: 5 });
        const r = sr('ficus'); for (let k = 0; k < 9; k++) { const y = 16 + k * 2.4, a = k * 2.4; h.s(Math.sin(a) * 4, y, Math.cos(a) * 4, 1, k % 2 ? K.leaf : K.leafD, { sx: 3.4, sy: .8, sz: 2.4, ry: a, rz: .3 + r() * .3, d: k > 6 ? 1 : 0 }); }
      },
      palm_pot(h) {
        pot(h, 0, 0, 6, 8, '#c8a070'); if (h.lod) h.c(.4, 8, 0, 1.6, 17.6, '#a07a44', { n: 5, r2: 1.2, k: 1 }); else for (let k = 0; k < 4; k++) h.c(.3 * k, 8 + k * 4.4, 0, 1.5 - k * .1, 4.6, k % 2 ? '#8a6a3a' : '#a07a44', { n: 6, r2: 1.6 - k * .1 });
        for (let k = 0; k < 7; k++) { const a = k / 7 * T2; h.b(Math.sin(a) * 4.6, 25 - 1.2, Math.cos(a) * 4.6, 2.8, .5, 10, k % 2 ? K.leaf : '#5aa84a', { ry: a, rx: .45 }); }
        h.s(1, 26, 0, 1.6, '#5a4a2a', { d: 1 });
      },
      cactus(h) {
        pot(h, 0, 0, 5, 6, K.terra); const c = '#4a9a5a'; h.c(0, 6, 0, 2.8, 12, c, { n: 7 }); h.s(0, 18, 0, 2.8, c, { hemi: 1 });
        h.l([2.4, 11, 0], [6, 11, 0], 1.4, c, { n: 6 }); h.c(6, 11, 0, 1.4, 4.6, c, { n: 6 }); h.s(6, 15.6, 0, 1.4, c, { hemi: 1, d: 1 }); h.l([-2.4, 13, 0], [-5, 13, .5], 1.2, c, { n: 6 }); h.c(-5, 13, .5, 1.2, 3, c, { n: 6 }); h.s(-5, 16, .5, 1.2, c, { hemi: 1, d: 1 });
        h.s(0, 21, 0, 1.4, '#ff6fa8', { oct: 1, sy: .6 });
      },
      bonsai(h) {
        const w = K.woodD; h.b(0, 0, 0, 16, 9, 10, w, { top: shd(w, .15) }); legs4(h, 15, 9, 0, 9, 1.4, shd(w, -.2), { d: 1 });
        h.b(0, 9, 0, 13, 3, 7, '#2a4a6a', { top: '#4a3424' }); h.s(3, 12, 1, 1.6, '#7a7a74', { d: 1 });
        h.pl([[-1, 12, 0], [1, 15, 0], [-1, 18, .4], [2, 21, 0]], .8, '#6a4a2a', { n: 5 }); h.l([1, 16, 0], [-5, 18, 0], .5, '#6a4a2a', { n: 5 });
        h.s(2, 22, 0, 1, '#3f8a3a', { sx: 4.6, sy: 1.8, sz: 3.6 }); h.s(-5, 19, 0, 1, '#4f9a3c', { sx: 3.6, sy: 1.5, sz: 3 }); h.s(4.6, 18, .5, 1, '#3f8a3a', { sx: 3, sy: 1.3, sz: 2.6 });
      },
      flower_vase(h) {
        h.la(0, 0, 0, [[3, 0], [5.4, 4], [5, 10], [2.6, 15], [3.4, 17]], 9, '#2f6fb0'); h.c(0, 7, 0, 5.4, 1.4, '#f2eee2', { n: 9, open: 1, d: 1 });
        const fl = [['#ff4d6d', -3, 27, 1], ['#ffd23f', 2, 29, -1], ['#ffffff', 4, 25, 2], ['#ff8ac0', -1, 31, 0], ['#b07aff', -4, 24, -2]];
        for (const [c, x, y, z] of fl) { h.l([0, 16, 0], [x, y, z], .25, '#3a8a3a', { n: 3 }); h.s(x, y, z, 1.8, c, { sy: .7 }); h.s(x, y + .9, z, .6, '#ffd23f', { d: 1, oct: 1 }); }
        h.s(-2, 20, 1, 1, K.leaf, { sx: 2.6, sy: .5, sz: 1.2, rz: .5, d: 1 });
      },
      /* outdoor */
      tree_oak(h) { h.c(0, 0, 0, 3.4, 40, '#6a4a2e', { n: 7, r2: 2.4 }); h.l([0, 26, 0], [7, 36, 2], 1.4, '#6a4a2e', { n: 5 }); leafBall(h, 0, 52, 0, 15, '#4f9a3c'); leafBall(h, 9, 44, 4, 10, '#5aa84a'); leafBall(h, -9, 46, -3, 10, '#45903a'); leafBall(h, 2, 64, -2, 9, '#5aa84a', { d: 1 }); h.c(0, 0, 0, 5, .6, '#4a3424', { n: 8, d: 1 }); },
      tree_pine(h) { h.c(0, 0, 0, 2.6, 16, '#5a3a22', { n: 6 }); [[16, 30, 18], [30, 24, 14], [42, 18, 10], [52, 14, 6]].forEach(([y, ht, r], i) => h.c(0, y, 0, r, ht, i % 2 ? '#2f6a3a' : '#3a7a42', { r2: 0, n: 8 })); h.c(0, 0, 0, 4, .5, '#4a3424', { n: 8, d: 1 }); },
      tree_cherry(h) {
        h.pl([[0, 0, 0], [1, 16, 0], [-2, 28, 1]], 2.6, '#5a3a3a', { n: 6 }); h.l([1, 16, 0], [9, 30, 0], 1.4, '#5a3a3a', { n: 5 }); h.l([-2, 28, 1], [-9, 36, -2], 1.2, '#5a3a3a', { n: 5, d: 1 });
        leafBall(h, 0, 44, 0, 14, '#ffb0cc'); leafBall(h, 10, 36, 4, 9, '#ff9ac0'); leafBall(h, -10, 38, -2, 10, '#ffc4d8'); leafBall(h, 4, 54, -2, 8, '#ffb0cc', { q: 0 });
        for (const [x, z] of [[8, 10], [-12, 6], [4, -14], [-6, -10], [14, -4]]) h.b(x, 0, z, 2.6, .3, 1.8, '#ffb0cc', { ry: x, d: 1 });
      },
      bush(h) { leafBall(h, 0, 6, 0, 7.6, '#4f9a3c', { sy: .85 }); leafBall(h, 3.6, 9, 2, 4.6, '#5aa84a', { d: 1 }); leafBall(h, -3, 8, -2.4, 4.6, '#45903a', { d: 1 }); h.s(2, 10, 5, .8, '#ff6f8a', { d: 1 }); },
      hedge(h) { const c = '#3f8a3a'; h.b(0, 0, 0, 58, 15, 16, c, { top: shd(c, .1) }); for (const x of [-21, -7, 7, 21]) leafBall(h, x, 15, 0, 7.4, x % 2 ? '#4a9a42' : '#45903a', { sy: .45, q: 0 }); h.b(0, 0, 0, 58.4, 2, 16.4, '#3a2a1a', { d: 1 }); },
      flower_bed(h) {
        const w = K.wood; h.b(0, 0, 0, 38, 3, 17, w); h.b(0, .4, 0, 35, 2.8, 14, K.soil);
        const cs = ['#ff4d6d', '#ffd23f', '#ffffff', '#b07aff', '#ff8a3d'];
        for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = -14 + i * 5.6 + j * 2, z = -3.4 + j * 6.8, c = cs[(i + j * 2) % 5]; h.l([x, 3, z], [x, 7, z], .3, '#3a8a3a', { n: 3 }); h.s(x, 7.4, z, 1.8, c, { sy: .6, oct: 1 }); h.s(x, 6, z + .6, 1, K.leaf, { oct: 1, sy: .4, d: 1 }); }
      },
      gnome(h) {
        h.c(0, 0, 0, 4, 1, '#6a8a4a', { n: 8, d: 1 }); h.b(-1.6, 1, 1, 2.2, 2, 3.6, '#5a3a22'); h.b(1.6, 1, 1, 2.2, 2, 3.6, '#5a3a22');
        h.c(0, 2, 0, 3.6, 6, '#2f6fb0', { r2: 2.8, n: 8 }); h.b(0, 3.6, 0, 7.4, 1, 6.8, '#5a3a22', { d: 1 }); h.s(0, 10, .4, 2.8, K.skin); h.s(0, 10.2, 3, .9, '#ffb08a');
        h.c(0, 6.6, 2, 2.8, 4.4, '#f6f2ea', { r2: .4, n: 7, rx: .35 }); h.c(0, 11.4, 0, 3.4, 9, '#d8202e', { r2: 0, n: 8, rx: -.25 }); for (const s of [-1, 1]) h.l([s * 3.4, 8, 0], [s * 3.8, 5.4, 2], .8, '#2f6fb0', { n: 5, d: 1 });
      },
      flamingo(h) {
        const p = '#ff7ab6'; for (const x of [-1, 1]) h.l([x, 0, 0], [x * .5, 11, 0], .25, '#d85a8a', { n: 4 }); h.l([.5, 6, 0], [1.6, 9, 1.4], .25, '#d85a8a', { n: 4, d: 1 });
        h.s(0, 13, -1, 1, p, { sx: 3.4, sy: 3, sz: 5.4, rx: -.3 }); h.b(0, 12, -6, 3, 1.4, 3, p, { rx: .5 }); h.pl([[0, 15, 2.6], [0, 19, 3.4], [0, 22, 2], [0, 24, 3]], .8, p, { n: 5 });
        h.s(0, 24.6, 3.4, 1.8, p); h.l([0, 24.6, 5], [0, 22.4, 7], .5, '#2a2d35', { n: 4 }); h.s(.9, 25.4, 4.2, .3, K.ink, { d: 1 }); h.s(-.9, 25.4, 4.2, .3, K.ink, { d: 1 });
      },
      bird_bath(h) {
        const s = K.stone; h.c(0, 0, 0, 5, 2, shd(s, -.15), { n: 8 }); h.c(0, 2, 0, 1.8, 9, s, { n: 8, r2: 2.4, k: 1 });
        h.la(0, 11, 0, [[1.6, 0], [6, 1.4], [8.4, 3.4], [8.6, 4.4]], 10, s, { ds: shd(s, -.1) }); h.c(0, 13.4, 0, 7.4, .4, '#5ab4e6', { n: 10, s: 'w' });
        h.s(5.4, 16.6, 0, 1.6, '#5a7aa0', { sx: 1.4 }); h.s(6.6, 18, 0, 1, '#5a7aa0'); h.b(7.8, 17.6, 0, 1.2, .5, .6, '#ffb02a', { d: 1 });
      },
      fountain(h) {
        const s = '#c8c2b6', sd = shd(s, -.15), wt = '#4fbfee';
        h.c(0, 0, 0, 19, 6, sd, { n: 14, imp: 3000 }); h.c(0, 6, 0, 19.4, 1.4, s, { n: 14 }); h.c(0, 1, 0, 17, 5.4, wt, { n: 14, s: 'w' });
        h.c(0, 1, 0, 2.6, 14, s, { n: 8, r2: 2, k: 1 }); h.la(0, 15, 0, [[1.6, 0], [5, 1.2], [8, 3], [8.4, 4]], 10, s, { ds: sd }); h.c(0, 17.6, 0, 7.4, .4, wt, { n: 10, s: 'w' });
        h.c(0, 18, 0, 1.4, 6, s, { n: 6 }); h.s(0, 25, 0, 2.2, s, { q: 1 });
        h.p('jet', [0, 26, 0]); h.c(0, 0, 0, .9, 6, '#cfefff', { r2: .3, n: 6, s: 'w' }); for (let k = 0; k < 6; k++) { const a = k / 6 * T2; h.l([0, 0, 0], [Math.sin(a) * 6, -7, Math.cos(a) * 6], .5, '#cfefff', { s: 'w', n: 4 }); }
        h.p('drop', [0, 17, 0]); for (let k = 0; k < 8; k++) { const a = k / 8 * T2 + .2; h.l([Math.sin(a) * 8.4, 0, Math.cos(a) * 8.4], [Math.sin(a) * 10.4, -10, Math.cos(a) * 10.4], .4, '#cfefff', { s: 'w', n: 4 }); }
        h.p(); h.anim = (P, t) => { P.jet.scale.y = 1 + Math.sin(t * 6) * .12; P.drop.scale.y = 1 + Math.sin(t * 5 + 1) * .06; P.jet.rotation.y = t * .6; };
      },
      fountain_big(h) {
        const s = '#e8e2d6', sd = shd(s, -.15), wt = '#3fb4e6', gd = K.gold;
        h.c(0, 0, 0, 39, 5.6, sd, { n: 12, imp: 9000 }); h.t(0, 6.2, 0, 38, 1.8, s, { rs: 3, ts: 10 }); h.c(0, 5.6, 0, 37.4, .2, wt, { n: 12 });
        h.c(0, 1, 0, 5, 18, s, { n: 8, r2: 3.6 }); h.la(0, 19, 0, [[3, 0], [9, 1.6], [15, 4], [16, 5.4]], 10, s, { ds: sd }); h.c(0, 22.6, 0, 15, .5, wt, { n: 10 });
        h.c(0, 23, 0, 2.4, 10, s, { n: 8 }); h.la(0, 33, 0, [[2, 0], [5, 1.2], [8, 3], [8.4, 4]], 10, s, { ds: sd, d: 1 }); h.c(0, 35.6, 0, 7.6, .4, wt, { n: 10, s: 'w' });
        h.c(0, 36, 0, 1.4, 6, gd, { n: 6 }); h.s(0, 44, 0, 3.4, gd); h.s(0, 49, 0, 2, gd, { oct: 1, sy: 1.6 });
        for (let k = 0; k < 4; k++) { const a = k / 4 * T2 + PI / 4, x = Math.sin(a) * 30, z = Math.cos(a) * 30; h.c(x, 8.6, z, 2, 4, s, { n: 6 }); h.s(x, 13.6, z, 2.4, gd); }
        h.p('jet', [0, 50, 0]); h.c(0, -4, 0, 1, 6, '#cfefff', { r2: .3, n: 6, s: 'w' }); for (let k = 0; k < 6; k++) { const a = k / 6 * T2; h.l([0, 0, 0], [Math.sin(a) * 8, -14, Math.cos(a) * 8], .6, '#cfefff', { s: 'w', n: 3 }); }
        h.p('drop', [0, 0, 0]); for (let k = 0; k < 6; k++) { const a = k / 6 * T2; h.l([Math.sin(a) * 16, 24, Math.cos(a) * 16], [Math.sin(a) * 19, 5.8, Math.cos(a) * 19], .6, '#cfefff', { s: 'w', n: 3 }); }
        h.p(); h.anim = (P, t) => { P.jet.scale.y = 1 + Math.sin(t * 6) * .1; P.jet.rotation.y = t * .5; P.drop.scale.set(1, 1 + Math.sin(t * 5) * .03, 1); };
      },
      bbq(h) {
        const b = '#16181e'; for (let k = 0; k < 3; k++) { const a = k / 3 * T2; h.l([Math.sin(a) * 6, 0, Math.cos(a) * 6], [Math.sin(a) * 3, 12, Math.cos(a) * 3], .5, K.metalD, { k: 1 }); }
        h.s(0, 13, 0, 6, b, { hemi: 1, flip: 1, sy: .8 }); h.c(0, 12.6, 0, 5.6, .4, '#ff5a1a', { n: 8, s: 'g' });
        for (let k = -2; k <= 2; k++) h.b(k * 2.2, 13.2, 0, .3, .3, 10, K.steel, { d: 1 }); for (const [x, z] of [[-2, -2], [2, 1], [-1, 3]]) h.c(x, 14, z, .9, 5, '#a8402a', { ax: 'x', n: 6 });
        h.s(0, 19, -6.2, 6, b, { hemi: 1, sy: .7, rx: -P2 }); h.s(0, 19, -6.2, 5.9, '#3a3d45', { hemi: 1, sy: .68, rx: -P2, flip: 1 }); h.b(0, 18.5, -10.8, 3, 1, 1, K.chrome, { d: 1 });
      },
      fire_pit(h) {
        const s = '#8a847a'; for (let k = 0; k < 10; k++) { const a = k / 10 * T2; h.b(Math.sin(a) * 12, 0, Math.cos(a) * 12, 7.4, 5 + (k % 3), 5, k % 2 ? s : shd(s, -.12), { ry: a }); }
        h.c(0, 0, 0, 11, .6, '#2a2220', { n: 10 }); for (let k = 0; k < 4; k++) { const a = k / 4 * PI; h.c(0, 2, 0, 1.4, 14, k % 2 ? '#6a4a2e' : '#5a3a22', { ax: 'x', ry: a, n: 6 }); }
        h.c(0, 1, 0, 5, 1.4, '#ff5a1a', { n: 8, s: 'g' });
        h.p('fl', [0, 3, 0]); h.c(0, 0, 0, 4.4, 10, '#ff6a1a', { r2: 0, n: 6, s: 'g' }); h.c(1.5, 0, 1, 2.6, 12, '#ffb02a', { r2: 0, n: 5, s: 'g' }); h.c(-1.5, 0, -.6, 2.4, 8, '#ffb02a', { r2: 0, n: 5, s: 'g' }); h.c(0, 0, 0, 1.4, 6, '#fff1a0', { r2: 0, n: 4, s: 'g' });
        h.p(); h.anim = (P, t) => { P.fl.scale.set(1 + Math.sin(t * 9) * .08, .85 + Math.sin(t * 11) * .12 + Math.sin(t * 4.3) * .08, 1); P.fl.rotation.y = t * 1.5; };
        h.ud.spots = [0, 1, 2, 3].map(k => ({ x: Math.sin(k * P2) * 22, y: 0, z: Math.cos(k * P2) * 22, a: k * P2 + PI, k: 'fire' }));
      },
      patio_set(h) {
        const w = '#e8e2d6', m = K.metalD; h.c(0, 0, 0, 4, .8, m, { n: 8 }); h.c(0, .8, 0, .7, 13, m, { n: 5 }); h.c(0, 13.8, 0, 8, .8, w, { n: 10 }); h.c(0, 14.6, 0, 1.4, 3.6, '#3d7fd6', { n: 6, d: 1 }); h.s(0, 19, 0, 1.8, '#ffd23f', { d: 1 });
        for (const a of [0, PI * .66, PI * 1.33]) { const x = Math.sin(a) * 13, z = Math.cos(a) * 13; for (const dx of [-3, 3]) h.b(x + dx * Math.cos(a), 0, z - dx * Math.sin(a), .8, 9, 7, m, { ry: a });
          h.b(x, 9, z, 8, 1.4, 8, w, { ry: a }); h.b(x + Math.sin(a) * 3.6, 10.4, z + Math.cos(a) * 3.6, 8, 9, 1.4, w, { ry: a, rx: -.1 }); h.b(x, 10.4, z, 7, 1, 7, '#3d7fd6', { ry: a, d: 1 }); }
        h.ud.spots = [0, PI * .66, PI * 1.33].map(a => ({ x: Math.sin(a) * 13, y: 10.4, z: Math.cos(a) * 13, a: a + PI, k: 'seat' }));
      },
      umbrella(h) {
        h.c(0, 0, 0, 5, 2, '#5a606c', { n: 8 }); h.c(0, 2, 0, .7, 50, '#e8e2d6', { n: 5 }); fan(h, 0, 42, 0, 19, 0, 9, 10, ['#d8202e', '#f6f2ea'], { ds: 1 }); h.s(0, 51.6, 0, 1, '#e8e2d6', { d: 1 });
        for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * T2; h.l([0, 46, 0], [Math.sin(a) * 15, 43.6, Math.cos(a) * 15], .15, '#8a8a8a', { d: 1 }); }
      },
      lounger(h) {
        const f = '#f2eee6', c = '#3d9ad8'; for (const z of [-15, 6, 15]) for (const x of [-7, 7]) h.c(x, 0, z, .6, 6, f, { n: 4 });
        h.b(0, 6, 4, 15, 1.4, 24, f); h.b(0, 7.4, 4, 13.6, 1.4, 23, c, { top: shd(c, .1) }); for (let k = 0; k < 4; k++) h.b(0, 8.85, -4 + k * 6, 13.6, .1, 2.4, '#ffffff', { d: 1 });
        h.b(0, 6, -13, 15, 15, 1.4, f, { rx: -.65 }); h.b(0, 7.4, -11.6, 13.6, 13, 1.4, c, { rx: -.65 }); h.b(0, 8.8, 13, 10, .6, 4, '#ffd23f', { d: 1 });
        h.ud.spots = [{ x: 0, y: 8.8, z: 2, a: 0, k: 'bed' }];
      },
      hot_tub(h) {
        const w = '#8a5a33', wd = shd(w, -.2); h.b(0, 0, 0, 50, 14, 50, wd, { top: w }); for (let k = -3; k <= 3; k++) { h.b(k * 7, 0, 25.1, .6, 14, .4, shd(w, .1), { d: 1 }); h.b(25.1, 0, k * 7, .4, 14, .6, shd(w, .1), { d: 1 }); }
        h.b(0, 13.6, 0, 44, .6, 44, '#3fb4e6', { nb: 1 }); h.b(0, 14.2, -21.6, 44, .3, .6, '#e8fbff', { s: 'g', d: 1 });
        h.b(0, 0, 27, 20, 5, 4, w, { nb: 1, d: 1 }); h.b(-17, 14, 23, 10, 2, 2, '#f2eee6', { d: 1 });
        h.p('bub', [0, 14.4, 0]); for (let k = 0; k < 7; k++) h.s(Math.sin(k * 2.3) * 13, 0, Math.cos(k * 1.7) * 13, 1.6 - (k % 3) * .3, '#f4fbff', { sy: .5 });
        h.p(); h.anim = (P, t) => { P.bub.rotation.y = t * .4; P.bub.position.y = 14.4 + Math.sin(t * 6) * .3; };
        h.ud.spots = [-12, 12].flatMap(x => [{ x, y: 6, z: -12, a: 0, k: 'water' }, { x, y: 6, z: 12, a: PI, k: 'water' }]);
      },
      tent(h) {
        const c = '#d88a2a', cd = shd(c, -.2), A = [-17, 0, 17], B = [17, 0, 17], Ct = [0, 26, 17], A2 = [-17, 0, -17], B2 = [17, 0, -17], Ct2 = [0, 26, -17];
        h.q(A2, A, Ct, Ct2, c, { ds: 1 }); h.q(B, B2, Ct2, Ct, cd, { ds: 1 }); h.tri(A2, Ct2, B2, cd); h.tri(A, B, Ct, c, { ds: 1 });
        h.tri([-7, 0, 17.2], [7, 0, 17.2], [0, 18, 17.2], '#2a1a10'); h.tri([-7, 0, 17.4], [-2, 0, 19.4], [0, 18, 17.4], '#e0a050', { ds: 1, d: 1 }); h.b(0, 0, 18, 1, 28, 1, K.metalD, { d: 1 });
        for (const z of [-19, 19]) h.l([0, 26, z * .9], [0, 0, z * 1.04], .2, '#c8b890', { d: 1 }); h.b(0, 25.6, 0, 1.2, 1, 36, K.metalD, { d: 1 });
      },
      sandbags(h) { const c = '#b8a47a'; for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const x = -13.5 + r * 4.5 + i * 9; h.s(x, 2.4 + r * 4.4, r % 2 ? -1 : 0, 1, r === 1 ? shd(c, -.08) : c, { sx: 5, sy: 2.6, sz: 7, d: r === 0 && i > 1 ? 1 : 0 }); } h.b(-14, 0, 6, 4, .4, 3, '#d8c898', { ry: .4, d: 1 }); },
      barricade(h) {
        const w = '#a07a4a'; for (const x of [-14, 14]) { h.l([x - 4, 0, -4], [x + 3, 16, 2], 1, shd(w, -.15)); h.l([x + 4, 0, -4], [x - 3, 16, 2], 1, shd(w, -.15)); }
        for (const y of [10, 15]) { h.b(0, y, 1, 38, 4, 1.4, '#f2eee6', { rz: y > 12 ? .02 : -.02 }); for (let k = 0; k < 4; k++) h.b(-14 + k * 9, y, 1.8, 4.4, 4, .3, '#d8202e', { rz: .7, d: 1 }); }
        h.b(0, 3, -2, 36, 3, 1.4, w, { rz: .12 }); h.c(-4, 19.6, 1, .8, .9, '#ffb02a', { n: 6, s: 'g', d: 1 }); h.c(12, 19.6, 1, .8, .9, '#ffb02a', { n: 6, s: 'g', d: 1 });
      },
      flag_pole(h) {
        h.c(-6, 0, 0, 3.6, 2, K.conc, { n: 8 }); h.c(-6, 2, 0, .9, 78, K.steel, { n: 6, r2: .7 }); h.s(-6, 80.6, 0, 1.4, K.gold); h.l([-5.2, 4, 0], [-5.2, 79, 0], .08, '#e8e8e8', { d: 1 });
        h.p('flag', [-6, 74, 0]); h.tx('flag', 8, -4.5, 0, 15.4, 9); h.p(); h.anim = (P, t) => { P.flag.rotation.y = Math.sin(t * 2.1) * .25; P.flag.rotation.z = Math.sin(t * 3.4) * .03; };
      },
      mailbox(h) {
        h.c(0, 0, 0, 3.4, .6, K.conc, { n: 6, d: 1 }); h.b(0, 0, 0, 2, 11, 2, K.woodD); h.b(0, 11, 0, 6, 4, 11, '#2f6fb0'); h.c(0, 15, 0, 3, 11, '#2f6fb0', { ax: 'z', n: 8 });
        h.b(0, 11, 5.6, 5.4, 6.6, .3, shd('#2f6fb0', -.15)); h.b(3.4, 13, -1, .4, 7, 1.2, '#d8202e'); h.b(3.4, 19, -1, .4, 1.6, 3, '#d8202e'); h.b(0, 12, -5, 1.4, 6, .3, '#ffffff', { d: 1 }); h.b(-3.2, 13, 0, .3, 2, 6, '#e8e2d0', { d: 1 });
      },
      wind_turbine(h) {
        h.b(0, 0, 0, 16, 2, 16, K.conc); h.c(0, 2, 0, 2.6, 80, '#e8eaee', { r2: 1.4, n: 8, imp: 2000 }); h.b(0, 80, -2, 5, 5, 11, '#e8eaee', { top: '#f6f6f6' }); h.s(0, 85.4, -6.6, 1, '#ff2e2e', { s: 'g', d: 1 });
        h.p('rot', [0, 82.5, 4.6]); h.s(0, 0, 0, 2.6, '#e8eaee', { q: 1 }); for (let k = 0; k < 3; k++) { const a = k / 3 * T2; h.b(Math.sin(a) * 9, Math.cos(a) * 9 - 1, 0, 2.6, 18, .7, '#f6f6f6', { rz: -a, imp: 600 }); h.b(Math.sin(a) * 17.6, Math.cos(a) * 17.6 - .6, 0, 1.8, 1.6, .8, '#d8202e', { rz: -a, d: 1 }); }
        h.p(); h.anim = (P, t) => { P.rot.rotation.z = -t * 1.4; };
      },
      /* holiday */
      xmas_tree(h) {
        h.c(0, 0, 0, 3, 6, '#5a3a22', { n: 6 });
        [[6, 22, 18], [18, 20, 14], [30, 18, 10], [40, 14, 6]].forEach(([y, ht, r], i) => h.c(0, y, 0, r, ht, i % 2 ? '#2f7a3a' : '#2a6a34', { r2: 0, n: 8 }));
        h.ex('star', () => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * T2, r = k % 2 ? 1.6 : 4; s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return s; }, 1.2, 0, 57, -.6, '#ffe14a', { s: 'g' });
        const r = sr('xmas'), cs = ['#d8202e', '#ffd23f', '#3a8bff', '#e8e8e8', '#ff4fd0'];
        for (let k = 0; k < 8; k++) { const y = 10 + k * 5, rr2 = 16 * (1 - (y - 6) / 50) + .5, a = k * 2.4; h.s(Math.sin(a) * rr2 * .82, y - 1, Math.cos(a) * rr2 * .82, 1.7, cs[k % 5], { oct: 1 }); }
        for (const part of ['a', 'b']) { h.p(part); for (let k = 0; k < 5; k++) { const y = 9 + k * 7.4, rr2 = 16 * (1 - (y - 6) / 50) + .3, a = k * 1.7 + (part === 'a' ? 0 : .8); h.s(Math.sin(a) * rr2 * .86, y - 1, Math.cos(a) * rr2 * .86, .9, part === 'a' ? '#fff3a0' : '#ff8ad0', { s: 'g', oct: 1 }); } }
        h.p(); for (const [x, z, c, s] of [[-9, 9, '#d8202e', 5], [8, 10, '#3a8bff', 4]]) { h.b(x, 0, z, s, s * .8, s, c, { ry: x * .1 }); }
        h.anim = (P, t) => { P.a.visible = Math.sin(t * 2.6) > -.5; P.b.visible = Math.sin(t * 2.6 + 2.5) > -.5; };
      },
      gift_pile(h) {
        const g = (x, z, w, ht, c, rb, ry) => { h.b(x, 0, z, w, ht, w, c, { ry }); h.b(x, 0, z, w + .2, ht + .2, 1, rb, { ry }); h.b(x, 0, z, 1, ht + .2, w + .2, rb, { ry }); h.s(x, ht + .6, z, 1.2, rb, { sx: 1.4, sy: .6, d: 1 }); };
        g(-4, -3, 9, 7, '#d8202e', '#ffd23f', .2); g(4, 2, 7, 5, '#3a8a4a', '#f2eee6', -.3); g(-2, 5, 5, 4, '#3a8bff', '#ff4fa8', .5); h.b(-3.6, 7, -3, 6, 5, 6, '#ffd23f', { ry: .6 }); h.b(-3.6, 7, -3, 6.2, 5.2, 1, '#d8202e', { ry: .6, d: 1 });
      },
      snowman(h) {
        const s = '#f6f8fc'; h.s(0, 7, 0, 8, s, { q: 1, sy: .9 }); h.s(0, 18, 0, 6, s, { q: 1 }); h.s(0, 27, 0, 4.4, s);
        h.c(0, 28, 3.8, .8, 4, '#ff8a3d', { r2: 0, ax: 'z', n: 5 }); h.b(0, 30.2, 0, 7, 1, 7, K.ink); h.c(0, 31, 0, 2.8, 5, K.ink, { n: 8 }); 
        for (const s2 of [-1, 1]) h.s(s2 * 1.6, 28.4, 3.8, .55, K.ink, { oct: 1 }); for (const y of [15, 19, 9]) h.s(0, y, y < 12 ? 7.6 : 5.6, .7, K.ink, { oct: 1 });
        h.t(0, 23, 0, 4, 1.2, '#d8202e', { rs: 3, ts: 8 }); h.b(3, 18, 3.6, 2.4, 7, 1, '#d8202e', { rz: .2, d: 1 });
        for (const s2 of [-1, 1]) h.pl([[s2 * 5, 20, 0], [s2 * 8, 23, 0], [s2 * 9.5, 26.5, 0]], .45, '#6a4a2e', { n: 3 });
      },
      wreath(h) {
        const z0 = -10; h.t(0, 28, z0 + 2.4, 6.4, 2.6, '#2a6a34', { up: 1, rs: 5, ts: 12 }); for (let k = 0; k < 8; k++) { const a = k / 8 * T2; h.s(Math.sin(a) * 6.4, 28 + Math.cos(a) * 6.4, z0 + 4.8, .9, '#d8202e', { d: k % 2 ? 1 : 0 }); }
        h.s(0, 21.6, z0 + 4.6, 1, '#d8202e', { sx: 3.4, sy: 1.8, sz: 1 }); h.l([0, 21, z0 + 4.6], [-2, 16, z0 + 4.4], .6, '#d8202e'); h.l([0, 21, z0 + 4.6], [2, 16, z0 + 4.4], .6, '#d8202e'); h.s(0, 34.4, z0 + 4.4, .8, '#ffd23f', { d: 1 });
      },
      pumpkins(h) {
        const pk = (x, z, r, c) => { h.s(x, r * .8, z, r, c, { q: r > 5, sy: .8 }); h.s(x, r * .8, z, r * 1.01, shd(c, -.15), { sx: .35, sy: .8, d: 1 }); h.c(x, r * 1.5, z, r * .14, r * .4, '#5a6a2a', { n: 5, rz: .3 }); };
        pk(-3, -2, 6, '#ff8a2a'); pk(5, 2, 4.4, '#ffa03a'); pk(-1, 6, 3.6, '#e8b04a'); h.s(3, 9, -3, 1, K.leaf, { sx: 3, sy: .4, sz: 2, d: 1 });
      },
      jack_lantern(h) {
        const c = '#e0601a'; h.b(0, 0, 0, 14, 4, 14, '#4a3424', { d: 1 }); h.s(0, 11, 0, 8, c, { q: 1, sy: .82 }); h.s(0, 11, 0, 8.1, shd(c, -.15), { sx: .32, sy: .82, ry: P2, d: 1 });
        h.c(0, 17, 0, 1.2, 4, '#5a6a2a', { n: 5, rz: .3 });
        const F = (x, y) => [x, y, 8 * Math.sqrt(Math.max(0, 1 - (x / 8) ** 2 - ((y - 11) / 6.56) ** 2)) + .8], yl = '#fff27a';
        for (const s of [-1, 1]) h.tri(F(s * 4.4, 12), F(s * 1.4, 12), F(s * 2.8, 15), yl, { s: 'g', ds: 1 });
        h.tri(F(-1, 9.8), F(1, 9.8), F(0, 11.6), yl, { s: 'g', ds: 1 });
        h.q(F(-4.2, 8.2), F(0, 8.2), F(0, 5.8), F(-3, 6.2), yl, { s: 'g', ds: 1 }); h.q(F(0, 8.2), F(4.2, 8.2), F(3, 6.2), F(0, 5.8), yl, { s: 'g', ds: 1 });
        h.p('fl', [0, 0, 0]); h.s(0, 10, 0, 5.4, '#ff9a2a', { s: 'a', sy: .7 }); h.p(); h.anim = (P, t) => { P.fl.scale.setScalar(.85 + Math.sin(t * 13) * .1 + Math.sin(t * 5) * .08); };
      },
      scarecrow(h) {
        h.c(0, 0, 0, .9, 36, '#6a4a2e', { n: 5 }); h.c(0, 26, 0, .8, 17, '#6a4a2e', { ax: 'x', n: 5 }); h.b(0, 13, 0, 11, 14, 6, '#5a7aa0'); h.b(0, 13, 3.1, 9, 2, .3, '#c8282e', { d: 1 }); h.b(-2, 21, 3.1, 3, 3, .3, '#d8a040', { d: 1 });
        for (const s of [-1, 1]) { h.b(s * 6, 24, 0, 6, 4, 4, '#5a7aa0'); h.c(s * 8.4, 26, 0, 1.4, 2.6, '#e8c060', { ax: 'x', r2: 2.2, n: 5 }); h.b(s * 2.6, 5, 0, 3, 8, 3, '#6a4a2a'); h.c(s * 2.6, 3, 0, 2.2, 2.4, '#e8c060', { n: 5, r2: 1.4, d: 1 }); }
        h.s(0, 31, 0, 4.6, '#d8c08a'); h.b(0, 33.6, 0, 12, .8, 12, '#c8a050'); h.c(0, 34.4, 0, 3.6, 4, '#c8a050', { r2: 3, n: 6 }); h.b(0, 34.4, 0, 7.5, 1, 7.5, '#8a2a2a', { d: 1 });
        for (const s of [-1, 1]) h.b(s * 1.6, 31.6, 4.3, 1.4, 1.4, .4, K.ink); h.b(0, 29, 4.3, 3.6, .5, .4, K.ink); h.s(0, 22.6, 0, 3, '#e8c060', { sy: .6, d: 1 });
      },
      tombstone(h) {
        const s = '#9b968c'; h.b(0, 0, 0, 18, 1, 14, '#4f7a3a', { d: 0 }); h.b(0, 1, -2, 13, 13, 4, s); h.c(0, 14, -2, 6.5, 4, s, { ax: 'z', n: 10 }); h.tx('tomb', 0, 10, .05, 11, 11);
        h.b(0, 1, 2, 12, 1.6, 7, '#5a4a3a', { d: 1 }); h.s(4, 2.6, 3, 1, '#ff6f8a', { d: 1 }); for (const x of [-7, 6]) h.c(x, 1, 5, 1.2, 3, '#5a8a3a', { r2: 0, n: 4, d: 1 }); h.s(-5, 2, -6, 2.4, '#6a6660', { d: 1 });
      },
      flower_arch(h) {
        const w = '#f2eee6'; for (const x of [-17, 17]) { h.b(x, 0, 0, 2.4, 40, 2.4, w); h.b(x, 0, 0, 4, 2, 4, w, { d: 1 }); }
        h.t(0, 40, 0, 17, 1.2, w, { up: 1, arc: PI, rs: 3, ts: 10 });
        const cs = ['#ff6f8a', '#ffffff', '#ffb0cc', '#ffd23f']; let k = 0;
        for (let a = 0.2; a < PI; a += PI / 6) { h.s(Math.cos(a) * 17, 40 + Math.sin(a) * 17, 1.4, 2.2, cs[k++ % 4]); h.s(Math.cos(a + .2) * 17, 40 + Math.sin(a + .2) * 17, -.6, 2.4, K.leaf, { oct: 1 }); }
        for (const x of [-17, 17]) { h.b(x, 2, 1.3, 1.6, 36, .6, K.leaf); for (let y = 10; y < 40; y += 12) h.s(x + 1.2 * Math.sign(-x), y, 1.8, 2, cs[k++ % 4], { oct: 1 }); }
      },
      beach_chair(h) {
        const w = K.woodL, cs = ['#2f8ad8', '#f6f2ea', '#ffd23f'];
        h.l([-7, 0, 14], [-7, 10, 0], .7, w); h.l([7, 0, 14], [7, 10, 0], .7, w); h.l([-7, 0, -12], [-7, 22, -6], .7, w); h.l([7, 0, -12], [7, 22, -6], .7, w); h.l([-7, 8, 3], [7, 8, 3], .6, w);
        for (let i = 0; i < 3; i++) { const x0 = -6 + i * 4, x1 = x0 + 4; h.q([x0, 9, 4], [x1, 9, 4], [x1, 6, -4], [x0, 6, -4], cs[i], { ds: 1 }); h.q([x0, 6, -4], [x1, 6, -4], [x1, 21, -7], [x0, 21, -7], cs[i], { ds: 1 }); }
        h.b(0, 0, 8, 13, .4, 9, '#ff7a6a', { ry: .2, d: 1 });
        h.ud.spots = [{ x: 0, y: 7, z: 0, a: 0, k: 'seat' }];
      },
    });
    /* ---------- trophies: a figure on a stepped base with a plaque; four finishes ---------- */
    const TIERS = [
      { m: '#c9803f', d: '#8a5228', base: '#4a2a1a', base2: '#5e3622', plq: '#c9803f' },
      { m: '#d9e0e8', d: '#98a3b0', base: '#2a2d35', base2: '#3a3e48', plq: '#d9e0e8' },
      { m: '#ffc531', d: '#c88f22', base: '#16181e', base2: '#26282e', plq: '#ffc531' },
      { m: '#eef6ff', d: '#a8c0d8', base: '#f4f2ee', base2: '#dcd8d2', plq: '#7ad8ff', gem: '#5fe0ff' },
    ];
    const starShape = (r0, r1, n) => () => { const s = new THREE.Shape(); for (let k = 0; k < n * 2; k++) { const a = k / (n * 2) * T2, r = k % 2 ? r1 : r0; s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return s; };
    const heartShape = () => { const s = new THREE.Shape(); s.moveTo(0, -4); s.bezierCurveTo(-5.5, .5, -3.6, 5, 0, 2.6); s.bezierCurveTo(3.6, 5, 5.5, .5, 0, -4); return s; };
    const TFIG = {
      cup(h, m, d, y) { h.c(0, y, 0, 1, 2.6, d, { n: 6 }); h.la(0, y + 2.6, 0, [[.6, 0], [1.6, .6], [2.4, 2], [3.6, 5.4], [4.2, 8.4], [4.4, 9]], 10, m, { ds: d }); for (const s of [-1, 1]) h.t(s * 4.3, y + 8, 0, 2, .5, m, { up: 1, ry: P2, arc: PI, rz: s > 0 ? -P2 : P2, rs: 3, ts: 6 }); },
      skull(h, m, d, y) { h.c(0, y, 0, 1.6, 2, d, { n: 6 }); h.s(0, y + 7, 0, 4.4, m, { q: 1 }); h.b(0, y + 2.4, .6, 4.6, 2.6, 4.4, m); for (const s of [-1, 1]) h.s(s * 1.7, y + 6.8, 3.4, 1.2, K.ink, { sz: .5 }); h.tri([-.6, y + 4.6, 4.3], [.6, y + 4.6, 4.3], [0, y + 5.8, 4.2], K.ink); for (let k = -1; k <= 1; k++) h.b(k * 1.3, y + 2.6, 2.9, .4, 1.6, .3, d, { d: 1 }); },
      car(h, m, d, y) { h.c(0, y, 0, 1.2, 2.4, d, { n: 6 }); y += 2.4; h.b(0, y + 1.6, 0, 11, 3, 5.4, m); h.b(-.6, y + 4.6, 0, 5.6, 2.6, 4.6, m, { top: shd(m, .1) }); h.b(2.2, y + 4.8, 0, .4, 2, 4.2, d, { d: 1 }); for (const x of [-3.6, 3.6]) for (const z of [-2.8, 2.8]) h.c(x, y + 1.6, z, 1.6, 1, d, { ax: 'z', n: 8 }); },
      wave(h, m, d, y) { h.b(0, y, 0, 10, 1.6, 4, m); h.t(1, y + 6, 0, 4.4, 1.5, m, { up: 1, arc: PI * 1.45, rz: -P2 * .2, rs: 5, ts: 10 }); h.s(-3.4, y + 2.6, 0, 1.6, d); h.s(5.2, y + 9.4, 0, 1.2, d, { d: 1 }); h.s(-2, y + 9.6, 0, 1.3, m); },
      star(h, m, d, y) { h.c(0, y, 0, 1.2, 4, d, { n: 6 }); h.ex('tstar', starShape(6, 2.6, 5), 2, 0, y + 9.4, -1, m, { bev: .4 }); },
      key(h, m, d, y) { h.c(0, y, 0, 1.2, 2, d, { n: 6 }); h.t(0, y + 10.5, 0, 2.6, .9, m, { up: 1, rs: 4, ts: 10 }); h.b(0, y + 2, 0, 1.6, 6.6, 1.6, m); for (const k of [0, 1]) h.b(1.4, y + 2.6 + k * 2.2, 0, 2.4, 1.2, 1.4, m); h.s(0, y + 10.5, 0, 1.1, d, { d: 1 }); },
      medal(h, m, d, y) { h.b(-1.8, y + 6, -.2, 2.6, 7, .4, '#d8202e', { rz: .25 }); h.b(1.8, y + 6, -.2, 2.6, 7, .4, '#2f6fb0', { rz: -.25 }); h.c(0, y + 5.6, .2, 4.4, 1, m, { ax: 'z', n: 12 }); h.ex('tmstar', starShape(2.6, 1.1, 5), .5, 0, y + 5.6, .7, d); h.b(0, y, -.6, 2, 2, 2, d); },
      gem(h, m, d, y) { for (let k = 0; k < 4; k++) { const a = k / 4 * T2 + .4; h.l([Math.sin(a) * 1.4, y, Math.cos(a) * 1.4], [Math.sin(a) * 3, y + 4, Math.cos(a) * 3], .3, m); } h.s(0, y + 7, 0, 4.6, '#ff4d8a', { oct: 1, sy: 1.25, s: 'g' }); h.s(0, y + 7, 0, 4.7, m, { oct: 1, sy: .3 }); },
      crown(h, m, d, y) { h.b(0, y, 0, 9, 2, 9, '#8e1a2a', { top: '#a82a3a' }); h.c(0, y + 2, 0, 4.4, 3.6, m, { n: 10, open: 1 }); h.c(0, y + 2, 0, 4.2, 3.6, d, { n: 10, open: 1, d: 1 }); for (let k = 0; k < 5; k++) { const a = k / 5 * T2; h.c(Math.sin(a) * 4, y + 5.6, Math.cos(a) * 4, 1.2, 3.4, m, { r2: 0, n: 4 }); h.s(Math.sin(a) * 4, y + 9.2, Math.cos(a) * 4, .7, m); } for (const a of [0, 1.3, -1.3]) h.s(Math.sin(a) * 4.5, y + 3.8, Math.cos(a) * 4.5, .8, '#ff2e4d', { oct: 1, s: 'g' }); },
      building(h, m, d, y) { h.b(0, y, 0, 6, 9, 5, m); h.b(0, y + 9, 0, 4.6, 4, 4, m); h.b(0, y + 13, 0, 3, 2.4, 3, m); h.c(0, y + 15.4, 0, .3, 3.4, d, { n: 4 }); for (let k = 0; k < 4; k++) h.b(0, y + 1.4 + k * 2, 2.55, 4.6, .8, .1, d, { d: k > 2 ? 1 : 0 }); h.b(4.6, y, 0, 3, 5, 4, d); },
      wrench(h, m, d, y) { for (const s of [-1, 1]) { h.b(0, y + 1, 0, 1.6, 14, 1.2, m, { rz: s * .55 }); h.t(s * 3.6, y + 13.4, 0, 1.6, .7, m, { up: 1, arc: PI * 1.4, rz: -.3 - s * .4, rs: 3, ts: 7 }); } h.c(0, y, 0, 1.4, 2, d, { n: 6 }); },
      flame(h, m, d, y) { h.c(0, y, 0, 1, 2, d, { n: 6 }); h.la(0, y + 2, 0, [[.4, 0], [3.4, 1.6], [3.8, 2.6]], 8, m); h.c(0, y + 4.4, 0, 3.4, 9, m, { r2: 0, n: 7 }); h.c(1.4, y + 4.4, .6, 2, 7, d, { r2: 0, n: 5 }); h.c(-1.4, y + 4.4, -.4, 1.8, 6, m, { r2: 0, n: 5 }); },
      heart(h, m, d, y) { h.c(0, y, 0, 1.2, 3, d, { n: 6 }); h.ex('theart', heartShape, 2, 0, y + 7.4, -1, m, { bev: .5 }); },
      target(h, m, d, y) { h.c(0, y, 0, 1, 2, d, { n: 6 }); [[5, m], [3.7, '#d8202e'], [2.4, m], [1.1, '#d8202e']].forEach(([r, c], i) => h.c(0, y + 7.4, i * .3, r, .6, c, { ax: 'z', n: 12 })); h.l([-6, y + 11, 5], [0, y + 7.4, 1.4], .3, d); h.b(-6, y + 10.6, 5.4, .3, 1.6, 2, '#d8202e', { d: 1 }); },
      book(h, m, d, y) { h.b(0, y, 0, 3, 2, 3, d); for (const s of [-1, 1]) { h.b(s * 2.9, y + 2.4, 0, 5.4, .7, 7, m, { rz: s * .22 }); h.b(s * 2.7, y + 2.9, 0, 4.8, .6, 6.4, '#f6f0e0', { rz: s * .22 }); } h.b(0, y + 2.2, 0, .8, 1, 7, d); },
      boot(h, m, d, y) { h.b(-1, y, 0, 4.6, 10, 4.6, m); h.b(1.4, y, 0, 9.4, 3.4, 4.8, m); h.s(5.4, y + 1.7, 0, 2.4, m, { sx: 1, sy: .75 }); h.b(1.4, y - .6, 0, 10, .8, 5, d); for (let k = 0; k < 3; k++) h.b(1 + k * 1.6, y + 3.4, 0, .4, .4, 4.8, d, { d: 1 }); h.b(-1, y + 9.4, 0, 5, 1, 5, d); },
    };
    function trophyT(kind, tier) {
      tier = cl(tier | 0, 0, 3); const T = TIERS[tier], h = new HB(0), f = TFIG[kind] || TFIG.cup;
      h.b(0, 0, 0, 12, 2.6, 10, T.base, { top: T.base2 }); h.b(0, 2.6, 0, 9.6, 2.4, 7.6, T.base2, { top: T.base });
      h.b(0, .7, 5.1, 7, 1.6, .3, T.plq); if (tier >= 2) { h.b(0, 2.6, 0, 12.4, .5, 10.4, T.m); h.b(0, 5, 0, 9.8, .4, 7.8, T.m, { d: 1 }); }
      f(h, T.m, T.d, 5);
      if (tier === 3) { for (const s of [-1, 1]) h.s(s * 5, 2.6, 4.2, .9, T.gem, { oct: 1, s: 'g' }); h.s(0, 3.8, 3.9, .8, T.gem, { oct: 1, s: 'g' }); sparkle(h, { w: .6, d: .5, h: .9, r: 3, at: 'in' }); }
      else if (tier === 2) { h.p('spk', [0, 18, 0]); for (let k = 0; k < 3; k++) h.s(Math.sin(k * 2.1) * 5, k, Math.cos(k * 2.1) * 4, .8, '#fff3b0', { oct: 1, s: 'g', sy: 1.8 }); h.p(); h.anim = (P, t) => { P.spk.rotation.y = t * .6; P.spk.scale.setScalar(.7 + .3 * Math.abs(Math.sin(t * 2))); }; }
      return h.build();
    }

    /* ---------- construction props ---------- */
    const PROPS = {
      scaffold(h) {
        const p = '#c8ccd2', y2 = '#e8a020';
        for (const x of [-18, 18]) for (const z of [-8, 8]) h.c(x, 0, z, .8, 60, p, { n: 5 });
        for (const y of [20, 40]) { h.b(0, y, 0, 38, 1.4, 16, '#b07a45', { top: '#c08a55' }); h.b(0, y - 1.4, -8, 38, 1.4, 1, y2); h.b(0, y + 8, 8, 38, .8, .8, y2); }
        for (const x of [-18, 18]) h.l([x, 0, 8], [x, 20, -8], .4, p); h.l([-18, 20, 8], [18, 40, 8], .4, p); h.l([-18, 40, -8], [18, 58, -8], .4, p, { d: 1 });
        for (const x of [-18, 18]) for (const z of [-8, 8]) h.b(x, 0, z, 4, .8, 4, '#5a606c', { d: 1 });
        h.b(8, 41.4, 2, 6, 4, 5, '#b88a55', { d: 1 }); h.c(-10, 21.4, 0, 2, 4, '#5a606c', { n: 6, d: 1 });
      },
      dust(h) { for (let k = 0; k < 7; k++) { const a = k * 2.4, r = 4 + (k % 3) * 3; h.s(Math.sin(a) * r, 4 + (k % 4) * 3, Math.cos(a) * r, 5 + (k % 3), '#d8d0c4', { s: 'd' }); } h.p('pf', [0, 10, 0]); h.s(0, 0, 0, 7, '#e8e2d8', { s: 'd' }); h.p(); h.anim = (P, t) => { P.pf.rotation.y = t; P.pf.scale.setScalar(1 + Math.sin(t * 3) * .15); }; },
      crate(h) { const w = '#a7794a'; h.b(0, 0, 0, 15, 15, 15, shd(w, -.15), { top: w }); for (const k of [-1, 1]) for (const y of [1.5, 11.4]) { h.b(0, y, k * 7.6, 14.4, 2, .4, w); h.b(k * 7.6, y, 0, .4, 2, 14.4, w); } h.b(0, 2, 7.7, 13, 1.8, .4, w, { rz: .74 }); },
      cone(h) { h.b(0, 0, 0, 9, 1, 9, '#e85a1a'); h.c(0, 1, 0, 3.6, 13, '#ff6a1a', { r2: .8, n: 8 }); h.c(0, 5, 0, 2.95, 2.4, '#ffffff', { r2: 2.5, n: 8 }); h.c(0, 9, 0, 2.05, 1.8, '#ffffff', { r2: 1.6, n: 8, d: 1 }); },
      toolbox(h) { const r = '#c8282e'; h.b(0, 0, 0, 14, 6, 7, r, { top: shd(r, .1) }); h.b(0, 6, 0, 13, 1.4, 6, shd(r, -.1)); h.b(0, 2.6, 3.55, 14.2, .5, .3, K.ink, { d: 1 }); h.l([-4, 7.4, 0], [-4, 10, 0], .4, K.metalD); h.l([4, 7.4, 0], [4, 10, 0], .4, K.metalD); h.l([-4, 10, 0], [4, 10, 0], .5, K.black); h.b(0, 4, 3.7, 2, 1.4, .3, K.chrome, { d: 1 }); },
      hammer(h) { h.b(0, .6, 0, 1.4, 1.2, 14, K.woodL, { ry: .3 }); h.b(-2, 0, -6.4, 6, 2.4, 2.4, K.metalD, { ry: .3 }); h.b(-5.6, .4, -7.4, 1.6, 1.6, 1.4, K.metalD, { ry: .3, d: 1 }); },
      tarp(h) { const c = '#2f6fb0', cd = shd(c, -.15); h.b(0, 0, 0, 18, 10, 12, '#b88a55'); h.q([-12, 0, 9], [12, 0, 9], [10, 12, 5], [-10, 12.6, 5], c, { ds: 1 }); h.q([-10, 12.6, 5], [10, 12, 5], [10, 12.4, -5], [-10, 12, -5], shd(c, .08), { ds: 1 }); h.q([-12, 0, -9], [-10, 12, -5], [10, 12.4, -5], [12, 0, -9], cd, { ds: 1 }); h.q([-12, 0, 9], [-10, 12.6, 5], [-10, 12, -5], [-12, 0, -9], cd, { ds: 1 }); h.q([12, 0, -9], [10, 12.4, -5], [10, 12, 5], [12, 0, 9], cd, { ds: 1 }); for (const [x, z] of [[-12, 9], [12, 9], [-12, -9], [12, -9]]) h.s(x, 0, z, 1.2, '#2a2d35', { d: 1 }); },
      plank(h) { h.b(0, 0, 0, 38, 1.6, 5, K.woodL, { top: shd(K.woodL, .08) }); for (const x of [-15, 15]) h.c(x, 1.6, 0, .4, .2, K.metalD, { n: 4, d: 1 }); },
    };
    const MATS3 = {
      wood(h) { for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const o = (i - 1) * 4.6; if (r % 2) h.b(o, r * 3, 0, 4, 3, 15, K.woodL, { top: shd(K.woodL, .1) }); else h.b(0, r * 3, o, 15, 3, 4, K.wood, { top: shd(K.wood, .12) }); } },
      scrap(h) { const r = sr('scrap'); for (let k = 0; k < 7; k++) h.b((r() - .5) * 9, r() * 4, (r() - .5) * 9, 4 + r() * 6, 1 + r() * 2, 2 + r() * 4, [K.metal, K.metalD, K.rust, K.steel][k % 4], { rx: r() - .5, ry: r() * 3, rz: r() - .5 }); h.c(0, 4, 0, 1.4, 12, K.rustL, { ax: 'x', ry: .6, n: 6 }); h.t(3, 7, 2, 2.4, .8, K.metalD, { up: 1, ry: .4, rs: 3, ts: 7 }); },
      concrete(h) { const blk = (x, y, z, ry) => { h.b(x, y, z, 11, 5, 6, K.conc, { ry, top: shd(K.conc, .1) }); for (const s of [-1, 1]) h.b(x + Math.cos(ry) * s * 2.6, y + 5, z - Math.sin(ry) * s * 2.6, 3.4, .1, 3, '#5a5650', { ry, d: 1 }); }; blk(-3, 0, -3, 0); blk(3, 0, 4, .2); blk(0, 5, 0, .9); },
      glass(h) { for (let k = 0; k < 3; k++) { h.b(-4 + k * 4, 0, 0, 1, 15, 12, '#8fd8ff', { s: 'w', rx: 0, rz: .2 - k * .05 }); h.b(-4 + k * 4 + 1.6 - k * .4, 14.6, 0, 1.2, .6, 12, '#5a9ac0', { rz: .2 - k * .05, d: 1 }); } h.b(0, 0, 0, 16, 1.4, 8, K.woodD); },
      elec(h) { for (let k = 0; k < 3; k++) { const y = k * 2.2, ry = k * .4; h.b(0, y, 0, 13, .8, 9, '#2f9a4a', { ry, top: '#3aaa5a' }); h.b(-2, y + .8, 0, 3.6, .9, 3.6, K.black, { ry }); h.b(3, y + .8, 1, 2, .6, 4, '#3a3e48', { ry, d: 1 }); h.b(1, y + .8, -3, 6, .2, .5, K.goldL, { ry, d: 1 }); } h.s(4, 7, 2, .8, '#5fe08a', { s: 'g' }); h.pl([[-6, 1, 3], [-8, 4, 0], [-5, 7, -2]], .4, '#d8202e', { n: 4 }); },
      fabric(h) { [['#e0709a', -4, 0, 0], ['#3d7fd6', 4, 0, 0], ['#ffd23f', 0, 7, 0]].forEach(([c, x, y]) => { h.c(x, y + 3.6, 0, 3.6, 14, c, { ax: 'z', n: 10 }); h.c(x, y + 3.6, 7.05, 1.2, .2, shd(c, -.3), { ax: 'z', n: 6, d: 1 }); }); h.b(4, 0, 9, 7, .4, 4, '#3d7fd6', { d: 1 }); },
      mech(h) { const gear = (x, y, z, r, c, rx) => { h.c(x, y, z, r, 2, c, { ax: 'z', rx, n: 10 }); for (let k = 0; k < 8; k++) { const a = k / 8 * T2; h.b(x + Math.cos(a) * r, y + Math.sin(a) * r - 1, z, 2, 2, 2, c, { rz: a, d: k % 2 ? 1 : 0 }); } h.c(x, y, z + 1.1, r * .35, .2, K.ink, { ax: 'z', n: 6, d: 1 }); };
        gear(0, 6, 0, 5, '#ffb14a'); gear(5, 2.4, 2, 3, K.steel); h.t(-5, 1, 3, 2, .6, K.metalD, { rs: 3, ts: 8 }); h.c(-5, 0, -4, 1.4, 6, K.steel, { n: 6 }); },
      rare(h) { h.c(0, 0, 0, 7, 2, '#6a1a2a', { n: 10, r2: 6 }); h.s(0, 8, 0, 4.4, '#ff4d6d', { oct: 1, sy: 1.5, s: 'g' }); h.s(4, 5, 1, 2.2, '#ff8ab0', { oct: 1, sy: 1.4, s: 'g', rz: -.4 }); h.s(-3.6, 4.4, -1, 2, '#ff4d6d', { oct: 1, sy: 1.4, s: 'g', rz: .4 }); h.s(0, 7, 0, 7, '#ff4d6d', { s: 'a', d: 1 });
        h.p('spk', [0, 12, 0]); for (let k = 0; k < 3; k++) h.s(Math.sin(k * 2.1) * 6, k, Math.cos(k * 2.1) * 6, .7, '#ffe27a', { oct: 1, s: 'g', sy: 1.8 }); h.p(); h.anim = (P, t) => { P.spk.rotation.y = t; }; },
    };
    /* ---------- fixtures: the fixed room pieces (opt: { w, d, h } in cells, broken, col) ---------- */
    const rustC = (c, br) => br ? shd(c, -.25) : c;
    const FIX = {
      helicopter(h, o) {
        const br = o.broken, c = o.col || (br ? '#5a5a4a' : '#2f3a4a'), cd = shd(c, -.2), gl = '#7ac4f0', L = (o.d || 5) * C;
        h.s(0, 18, 6, 1, c, { q: 1, sx: 15, sy: 13, sz: 24 }); h.s(0, 21, 20, 1, gl, { q: 1, sx: 11, sy: 9, sz: 10, s: br ? 'b' : 'w' });
        h.c(0, 21, -30, 4.4, 34, c, { ax: 'z', r2: 2.2, n: 8 }); h.b(0, 22, -46, 2, 14, 6, c); h.b(0, 22, -45, 14, 1.6, 4, cd);
        for (const s of [-1, 1]) { h.b(s * 10, 0, 6, 2.4, 1.6, 44, K.metalD); for (const z of [-4, 16]) h.l([s * 10, 1, z], [s * 6, 8, z], .7, K.metalD); }
        h.b(0, 28, 4, 10, 5, 14, cd); h.c(0, 33, 4, 2, 3, K.metalD, { n: 6 });
        h.b(-14.6, 12, 4, .4, 9, 12, shd(c, .1), { d: 1 }); h.b(0, 10, 29, 4, 2, 2, '#fff3b0', { s: 'g', d: 1 }); if (!br) { h.b(-14.8, 18, 0, .2, 3, 10, '#ffd23f', { d: 1 }); h.s(0, 25, -47, .9, '#ff2e2e', { s: 'g', d: 1 }); }
        if (br) { h.b(5, 14, 16, 6, 5, .4, K.rust, { d: 1 }); h.b(-6, 22, -10, 8, 6, .4, K.rust, { d: 1 }); }
        h.p('rot', [0, 36, 4]); h.c(0, 0, 0, 2.4, 2, K.metalD, { n: 6 }); for (let k = 0; k < (br ? 3 : 4); k++) { const a = k / 4 * T2; h.b(Math.sin(a) * 19, 1, Math.cos(a) * 19, 3, .5, 38, '#26282e', { ry: a }); }
        h.p('tr', [2.4, 24, -46]); h.c(0, 0, 0, 1, 1, K.metalD, { ax: 'x', n: 6 }); h.b(0, 0, 0, .4, 12, 1.6, '#26282e'); h.b(0, 0, 0, .4, 1.6, 12, '#26282e');
        h.p(); if (!br) h.anim = (P, t) => { P.rot.rotation.y = t * 2.5; P.tr.rotation.x = t * 6; };
        void L;
      },
      telescope(h, o) {
        const w = '#e8eaee'; h.c(0, 0, 0, 7, 3, K.metalD, { n: 10 }); h.c(0, 3, 0, 2.6, 22, K.metalD, { n: 8 }); h.b(0, 25, 0, 6, 4, 6, '#3a3e48');
        h.p('tube', [0, 31, 0]); h.c(0, 0, 0, 4.2, 36, w, { ax: 'z', n: 12, rx: P2 + .7, imp: 1000 }); h.c(0, Math.sin(.7) * 18, -Math.cos(.7) * 18, 4.8, 2, '#2a2d35', { ax: 'z', n: 12, rx: P2 + .7 }); h.c(0, -Math.sin(.7) * 15, Math.cos(.7) * 15, 1.4, 6, K.ink, { ax: 'z', n: 6, rx: P2 + .7 });
        h.c(3, 3, 0, 1.6, 12, '#2a2d35', { ax: 'z', n: 6, rx: P2 + .7, d: 1 }); h.c(0, 0, 0, 2.2, 10, K.metalD, { ax: 'x', n: 6 });
        h.p(); h.anim = (P, t) => { P.tube.rotation.y = Math.sin(t * .1) * .6; };
      },
      turntable(h, o) {
        const R = Math.min(o.w || 4, o.d || 4) * C / 2 - 1; h.c(0, 0, 0, R, 1.4, '#2a2d35', { n: 24 }); h.t(0, 1.4, 0, R - .6, .5, '#3affd0', { rs: 3, ts: 24, s: 'g' });
        h.p('top'); h.c(0, 1.6, 0, R - 2, 1.4, '#3a3e48', { n: 24, imp: 9000 }); for (let k = 0; k < 8; k++) { const a = k / 8 * T2; h.b(Math.sin(a) * (R - 6), 3, Math.cos(a) * (R - 6), 1, .1, 6, '#5a606c', { ry: a, d: 1 }); } h.c(0, 3, 0, 5, .2, K.gold, { n: 10, d: 1 });
        h.p(); h.ud.spin = ['top'];
      },
      car_lift(h, o) {
        const W = (o.w || 3) * C, D = (o.d || 4) * C, y0 = (o.lift || 0) * 30, r = '#d8282e', br = o.broken;
        for (const s of [-1, 1]) { h.b(s * (W / 2 - 3), 0, 0, 5, 46, 5, rustC(r, br)); h.b(s * (W / 2 - 3), 0, 0, 9, 1, 9, K.metalD); h.b(s * (W / 2 - 3) - s * 2.6, 4, 0, .4, 38, 1.4, '#ffd23f', { d: 1 }); }
        h.b(0, 46, 0, W - 2, 4, 4, rustC(r, br)); h.l([-(W / 2 - 3), 44, 2.6], [W / 2 - 3, 44, 2.6], .3, K.ink, { d: 1 });
        h.p('arms', [0, y0, 0]); for (const s of [-1, 1]) for (const z of [-1, 1]) { h.b(s * (W / 2 - 8), 3, z * D * .22, 12, 1.6, 2.4, K.metalD, { ry: s * z * .5 }); h.c(s * (W / 2 - 13), 4.6, z * D * .3, 2, 1.4, '#16181e', { n: 6 }); }
        h.p(); h.ud.ctl = P => ({ lift: k => { P.arms.position.y = cl(k, 0, 1) * 30; } });
      },
      paint_station(h, o) {
        const W = (o.w || 2) * C, wl = '#e8e2d6';
        h.b(0, 0, -W / 2 + 1.4, W - 2, 40, 2, wl); for (const [x, y, c, r] of [[-8, 26, '#ff2e4d', 4], [4, 30, '#3a8bff', 5], [10, 18, '#ffd23f', 3.4], [-2, 14, '#3aff8a', 3]]) h.c(x, y, -W / 2 + 2.5, r, .3, c, { ax: 'z', n: 8 });
        h.b(0, 40, -W / 2 + 4, W - 2, 2, 8, K.metalD); h.b(0, 39.6, -W / 2 + 6, W - 6, .5, 2, '#f4fbff', { s: 'g' });
        for (let k = 0; k < 5; k++) h.c(-W / 2 + 5 + k * 3.6, 0, W / 2 - 6, 1.6, 4, ['#ff2e4d', '#3a8bff', '#ffd23f', '#16181e', '#ffffff'][k], { n: 7 });
        h.b(W / 2 - 6, 0, -2, 8, 10, 10, '#c8282e', { top: shd('#c8282e', .1) }); h.c(W / 2 - 6, 10, -2, 3, 6, '#c8282e', { ax: 'z', n: 8 });
        h.pl([[W / 2 - 6, 10, 3], [W / 2 - 9, 6, 8], [W / 2 - 13, 16, 6]], .4, K.ink, { n: 4 }); h.b(W / 2 - 13, 16, 6, 1.4, 4, 3, K.metalD); h.b(W / 2 - 13, 20, 7, 3, 2, 2, K.steel, { d: 1 });
        h.b(0, .05, 2, W - 6, .1, W - 10, '#8a8aa0', { d: 1 });
      },
      generator(h, o) {
        const br = o.broken, c = br ? '#6a5a3a' : '#3a7a4a', W = (o.w || 2) * C, D = (o.d || 2) * C;
        h.b(0, 0, 0, W - 2, 2, D - 4, K.metalD);
        h.p('body', [0, 2, 0]); h.b(0, 0, 0, W - 6, 18, D - 10, c, { top: shd(c, .1) }); for (let k = 0; k < 5; k++) h.b(-W / 2 + 7 + k * 2.2, 4, (D - 10) / 2 + .1, 1.2, 10, .3, shd(c, -.25), { d: k > 3 ? 1 : 0 });
        h.b(6, 6, (D - 10) / 2 + .2, 8, 8, .6, '#2a2d35'); if (!br) { h.b(4, 11, (D - 10) / 2 + .6, 2, 1.4, .3, '#4dff7a', { s: 'g' }); h.b(8, 11, (D - 10) / 2 + .6, 2, 1.4, .3, '#ffb02a', { s: 'g' }); h.b(6, 7.6, (D - 10) / 2 + .6, 5, 2, .3, '#3affd0', { s: 'g' }); } else h.b(6, 7.6, (D - 10) / 2 + .6, 5, 2, .3, '#2a3a3a');
        h.c(-W / 2 + 8, 18, -4, 1.4, 10, K.metalD, { n: 6 }); h.c(-W / 2 + 8, 28, -4, 1.8, 1, K.ink, { n: 6 }); h.b(W / 2 - 9, 18, -2, 6, 3, 8, '#c8282e', { d: 1 });
        if (br) { h.b(-4, 10, (D - 10) / 2 + .1, 6, 5, .3, K.rust, { d: 1 }); h.b(3, 18.05, 0, 8, .1, 6, K.rust, { d: 1 }); h.c(-10, -2, D / 2 - 3, 3, .2, '#16181e', { n: 8, d: 1 }); }
        h.p(); if (!br) h.anim = (P, t) => { P.body.position.x = Math.sin(t * 60) * .12; P.body.position.y = 2 + Math.abs(Math.sin(t * 47)) * .1; };
      },
      radio_mast(h, o) {
        const H = (o.h || 6) * C, c = o.broken ? K.rust : '#d8282e', c2 = '#e8e8e8';
        for (let k = 0; k < 3; k++) { const a = k / 3 * T2; h.l([Math.sin(a) * 5, 0, Math.cos(a) * 5], [Math.sin(a) * 1.4, H, Math.cos(a) * 1.4], .5, c); }
        const n = Math.floor(H / 10); for (let i = 0; i < n; i++) { const y = i * 10 + 5, r = 5 - 3.6 * y / H; for (let k = 0; k < 3; k++) { const a = k / 3 * T2, b = (k + 1) / 3 * T2; h.l([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(b) * r, y + 5, Math.cos(b) * r], .25, i % 2 ? c : c2, { d: 1 }); } }
        h.c(0, 0, 0, 7, 1.4, K.conc, { n: 8 }); h.la(0, H * .7, 2, [[0, 0], [3, .6], [5, 2]], 8, '#e8eaee', { rx: 1.3, ds: '#c8ccd2' });
        h.p('lt', [0, H + 1, 0]); h.s(0, 0, 0, 1.4, '#ff2e2e', { s: 'g' }); h.s(0, 0, 0, 3.6, '#ff2e2e', { s: 'a', d: 1 });
        h.p(); if (!o.broken) h.anim = (P, t) => { P.lt.visible = (t % 1.6) < .5; };
      },
      planter(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 1) * C, w = o.col || '#8a5a33', g = o.plant | 0;
        h.b(0, 0, 0, W - 1, 8, D - 1, shd(w, -.12), { top: w }); h.b(0, 8, 0, W - 4, .3, D - 4, K.soil); for (let x = -W / 2 + 5; x < W / 2 - 2; x += 6) h.b(x, 0, (D - 1) / 2 + .05, .4, 8, .2, shd(w, -.3), { d: 1 });
        const n = Math.max(1, Math.floor((W - 4) / 8)); for (let i = 0; i < n; i++) { const x = -((n - 1) * 8) / 2 + i * 8;
          if (g <= 0) h.s(x, 8.6, 0, 1.4, '#6a4a2a', { sy: .4 });
          else if (g === 1) { h.l([x, 8.3, 0], [x, 11, 0], .2, '#5aa84a', { d: 1 }); h.s(x - .8, 11.2, 0, .9, '#6ac05a', { sy: .4 }); h.s(x + .8, 11.2, 0, .9, '#6ac05a', { sy: .4 }); }
          else { leafBall(h, x, 12 + g, 0, 3 + g, i % 2 ? K.leaf : '#5aa84a'); h.l([x, 8.3, 0], [x, 12, 0], .3, '#4a7a3a', { d: 1 }); if (g >= 3) for (let k = 0; k < 3; k++) h.s(x + Math.sin(k * 2.1) * 3.4, 13 + k * 1.6, Math.cos(k * 2.1) * 3.4, 1.2, i % 2 ? '#e03a2a' : '#ffb02a'); } }
      },
      pool_water(h, o) {
        const W = (o.w || 6) * C, D = (o.d || 4) * C, dep = (o.h || 1) * C * .8, t = '#e8f2f6', tw = '#5ac4e8';
        h.b(0, -dep, 0, W, 1, D, '#3a9ac8'); for (const s of [-1, 1]) { h.b(s * (W / 2 - .5), -dep, 0, 1, dep, D, tw); h.b(0, -dep, s * (D / 2 - .5), W, dep, 1, tw); }
        for (const s of [-1, 1]) { h.b(0, 0, s * (D / 2 + 1.5), W + 6, .8, 3, t); h.b(s * (W / 2 + 1.5), 0, 0, 3, .8, D, t); }
        for (let x = -W / 2 + 10; x < W / 2 - 4; x += 20) h.b(x, -dep + 1, 0, 1.4, .1, D - 8, '#2a6a9a', { d: 1 });
        h.b(0, -3, 0, W - 2, 1.6, D - 2, '#3fb4e6', { s: 'w', imp: 1e5 });
        for (const z of [-D / 2 + 2]) for (const s of [-1, 1]) h.t(W / 2 - 10 + s * 3, 4, z, 2.4, .4, K.chrome, { up: 1, arc: PI, ry: P2, rz: P2, rs: 3, ts: 6 });
        h.p('rip', [0, -1.2, 0]); for (let k = 0; k < 6; k++) h.b(Math.sin(k * 2.7) * W * .35, 0, Math.cos(k * 1.9) * D * .35, 8, .1, .6, '#e8fbff', { s: 'g', ry: k });
        h.p(); h.anim = (P, t) => { P.rip.position.x = Math.sin(t * .4) * 4; P.rip.position.z = Math.cos(t * .3) * 3; };
      },
      court(h, o) {
        const W = (o.w || 10) * C, D = (o.d || 6) * C, wd = '#c99358', ln = '#ffffff', ln2 = '#d8282e';
        h.b(0, 0, 0, W, .4, D, wd, { imp: 1e5 }); for (let x = -W / 2 + 10; x < W / 2; x += 10) h.q([x - .15, .42, D / 2], [x + .15, .42, D / 2], [x + .15, .42, -D / 2], [x - .15, .42, -D / 2], shd(wd, -.1), { d: 1 });
        const st = (x, z, w2, d2, c) => h.q([x - w2 / 2, .46, z + d2 / 2], [x + w2 / 2, .46, z + d2 / 2], [x + w2 / 2, .46, z - d2 / 2], [x - w2 / 2, .46, z - d2 / 2], c || ln);
        for (const s of [-1, 1]) { st(0, s * (D / 2 - 2), W - 4, .8); st(s * (W / 2 - 2), 0, .8, D - 4); st(s * (W / 2 - 14), 0, 24, 16, ln2); st(s * (W / 2 - 26), 0, .8, 16); h.t(s * (W / 2 - 26), .45, 0, 8, .4, ln, { rs: 2, ts: 12, d: 1 }); h.t(s * (W / 2 - 8), .45, 0, 26, .4, ln, { rs: 2, ts: 14, arc: PI, ry: s > 0 ? 0 : PI, rz: 0, d: 1 }); }
        st(0, 0, .8, D - 4); h.t(0, .45, 0, 10, .4, ln, { rs: 2, ts: 14 }); h.c(0, .45, 0, 3, .05, ln2, { n: 10 });
        if (o.hoops !== false) for (const s of [-1, 1]) { const x = s * (W / 2 - 2); h.b(x, 0, 0, 4, 44, 4, '#4a4f59'); h.b(x - s * 5, 40, 0, 1.4, 16, 24, '#f4f4f4'); h.b(x - s * 5.8, 44, 0, .2, 6, 9, ln2, { d: 1 }); h.t(x - s * 10, 42, 0, 4.4, .35, '#ff6a1a', { rs: 3, ts: 12 }); h.c(x - s * 10, 36, 0, 3, 6, '#ffffff', { r2: 4.3, n: 10, open: 1, s: 'a' }); h.l([x, 46, 0], [x - s * 5, 48, 0], 1, '#4a4f59'); }
      },
      stairs(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 4) * C, H = (o.h || 3) * C, n = Math.max(4, Math.round(H / 4.5)), br = o.broken, c = o.col || (br ? '#7a6a5a' : '#8f98a6');
        for (let i = 0; i < n; i++) { if (br && (i === 3 || i === n - 3)) continue; const y = (i + 1) * H / n, z = D / 2 - (i + .5) * D / n; h.b(0, y - 2, z, W - 4, 2, D / n + .4, i % 2 ? c : shd(c, .06), { top: shd(c, .15) }); }
        for (const s of [-1, 1]) { h.l([s * (W / 2 - 1), 0, D / 2], [s * (W / 2 - 1), H - 2, -D / 2], 1.2, shd(c, -.2)); }
        for (const s of [-1, 1]) { h.l([s * (W / 2 - 1), 16, D / 2], [s * (W / 2 - 1), H + 16, -D / 2], .6, br ? K.rust : '#3a3e48', { n: 5 }); for (let k = 0; k <= 3; k++) { const u = k / 3; if (br && s > 0 && k === 2) continue; h.l([s * (W / 2 - 1), u * H, D / 2 - u * D], [s * (W / 2 - 1), u * H + 16, D / 2 - u * D], .5, br ? K.rust : '#3a3e48', { n: 4 }); } }
      },
      elevator(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 2) * C, H = (o.h || 3) * C, m = '#7d8590';
        for (const s of [-1, 1]) h.b(s * (W / 2 - 2), 0, 0, 4, H, D - 2, m); h.b(0, 0, -D / 2 + 2, W, H, 3, shd(m, -.1)); h.b(0, H - 6, D / 2 - 3, W, 6, 4, m);
        h.b(0, H - 4.6, D / 2 - .8, 8, 3, .4, '#16181e'); h.b(0, H - 4, D / 2 - .5, 5, 1.8, .3, '#ff9a2a', { s: 'g' }); h.b(W / 2 + .4, 16, D / 2 - 3, 2, 5, 2, '#3a3e48'); h.c(W / 2 + .9, 18.4, D / 2 - 2.5, .7, .6, '#3affd0', { ax: 'x', n: 6, s: 'g' });
        h.b(0, 0, 0, W - 8, 1, D - 6, '#4a4e58');
        h.p('dl', [-(W / 4 - 1), 0, D / 2 - 2.6]); h.b(0, 0, 0, W / 2 - 4, H - 6, 1.2, K.steel); h.b(W / 4 - 2.2, 0, .7, .4, H - 6, .3, '#5a606c', { d: 1 });
        h.p('dr', [W / 4 - 1, 0, D / 2 - 2.6]); h.b(0, 0, 0, W / 2 - 4, H - 6, 1.2, K.steel);
        h.p(); const off = W / 2 - 4; h.ud.ctl = P => ({ open: k => { k = cl(k, 0, 1); P.dl.position.x = -(W / 4 - 1) - k * off * .9; P.dr.position.x = W / 4 - 1 + k * off * .9; } });
      },
      garage_door(h, o) {
        const W = (o.w || 4) * C, H = (o.h || 3) * C, br = o.broken, c = o.col || (br ? '#7a6250' : '#c8ccd2'), r = sr('gd' + W + br), fr = br ? '#4a3a30' : '#5a606c';
        for (const s of [-1, 1]) h.b(s * (W / 2 + 1.5), 0, 0, 3, H + 2, 4, fr); h.b(0, H, -1, W + 6, 6, 6, fr, { top: shd(fr, .1) });
        h.p('door', [0, H, 0]); const n = 6;
        for (let i = 0; i < n; i++) { const y = -(i + 1) * H / n, dent = br && r() < .4; if (br && i === n - 1) { h.b(-W / 4, y, 0, W / 2 - 1, H / n - .6, 1.2, shd(c, -.1), { rz: .04 }); continue; }
          h.b(0, y, 0, W - 1, H / n - .6, 1.2, i % 2 ? c : shd(c, -.06), { rx: dent ? .06 : 0 }); h.b(0, y + H / n * .45, .7, W - 4, .5, .2, shd(c, -.15), { d: 1 }); }
        if (!br) { h.b(0, -H + 4, .8, 7, 1.4, 1, K.chrome); h.b(-W / 2 + 10, -H * .3, .7, 10, 2.4, .2, '#ffd23f', { d: 1 }); }
        else { for (let k = 0; k < 6; k++) h.b((r() - .5) * W * .8, -r() * H * .9 - 3, .7, 3 + r() * 8, 2 + r() * 5, .2, r() < .5 ? K.rust : K.rustL, { rz: r() - .5, d: k > 3 ? 1 : 0 }); h.b(W / 4 + 2, -H * .55, .7, 14, 6, .2, '#d8202e', { rz: -.15 }); h.b(W / 4 + 2, -H * .55 + 1.4, .8, 10, 1.4, .2, '#16181e', { rz: -.15, d: 1 }); for (const x of [-W / 3, W / 5]) h.b(x, -H + 8, .9, 16, 3, 1, K.woodL, { rz: x > 0 ? .3 : -.2 }); }
        h.p(); h.ud.ctl = P => ({ open: k => { k = cl(k, 0, 1); P.door.scale.y = 1 - k * .94; } });
      },
      fence(h, o) {
        const W = (o.w || 4) * C, H = (o.h || 1.5) * C, br = o.broken, c = o.col || (br ? '#7a6a52' : '#a07a4a'), r = sr('fence' + W + br);
        const np = Math.round(W / C) + 1; for (let i = 0; i < np; i++) { const x = -W / 2 + i * W / (np - 1); h.b(x, 0, 0, 2.4, H + 2, 2.4, shd(c, -.2), { rz: br && i === 1 ? .12 : 0 }); }
        for (const y of [H * .25, H * .75]) h.b(0, y, -1.6, W, 2, 1.2, shd(c, -.1), { rz: br && y > H * .5 ? .015 : 0 });
        for (let x = -W / 2 + 2.5; x < W / 2 - 1; x += 4) { if (br && r() < .2) { if (r() < .5) h.b(x + 2, 0, 3, 3.2, H * .8, .8, c, { rx: -1.3, ry: r() }); continue; } const ht = H * (br ? .7 + r() * .3 : 1); h.b(x, 0, -2.6 - .5, 3.2, ht, .8, r() < .5 ? c : shd(c, .06), { rz: br ? (r() - .5) * .12 : 0 }); }
        if (br) { for (let k = 0; k < 3; k++) h.c((r() - .5) * W * .8, 0, 3, 1.2, 5 + r() * 5, '#6a8a3a', { r2: 0, n: 4 }); h.b(r() * W * .3, H * .4, -1, 6, 4, .3, K.rust, { d: 1 }); }
      },
      gate(h, o) {
        const W = (o.w || 4) * C, H = (o.h || 2) * C, br = o.broken, c = o.col || (br ? K.rust : '#2a2d35');
        for (const s of [-1, 1]) { h.b(s * (W / 2 + 2), 0, 0, 4, H + 6, 4, br ? '#7a6a5a' : K.conc, { top: shd(K.conc, .1) }); h.s(s * (W / 2 + 2), H + 7.6, 0, 2, br ? '#7a6a5a' : K.conc, { d: 1 }); }
        for (const [n, s] of [['l', -1], ['r', 1]]) {
          h.p(n, [s * W / 2, 0, 0]); const w = W / 2, sg = br && s > 0 ? -.05 : 0;
          h.b(-s * w / 2, 2, 0, w, 2, 1.6, c, { rz: sg }); h.b(-s * w / 2, H - 2, 0, w, 2, 1.6, c, { rz: sg }); h.b(-s * w / 2, H / 2, 0, w, 1.4, 1.2, c, { rz: sg });
          for (let x = 2; x < w - 1; x += 4) { h.b(-s * x, 2, 0, 1, H - 2, 1, c, { rz: sg }); h.c(-s * x, H, 0, .9, 3, c, { r2: 0, n: 4, d: 1 }); }
          h.b(-s * (w - 1), 2, 0, 2, H, 2, shd(c, .1));
        }
        h.p(); h.ud.ctl = P => ({ open: k => { k = cl(k, 0, 1); P.l.rotation.y = -k * 1.6; P.r.rotation.y = k * 1.6; } });
      },
      server_rack(h, o) {
        const H = (o.h || 2) * C; h.b(0, 0, 0, 16, H - 2, 16, '#16181e', { top: '#26282e' }); h.b(0, 1, 8.05, 14, H - 4, .3, '#2a2d35');
        const n = Math.floor((H - 6) / 4.4); for (let i = 0; i < n; i++) { const y = 3 + i * 4.4; h.b(0, y, 8.3, 13, 3.4, .3, '#3a3e48', { d: i > 5 ? 1 : 0 }); }
        for (const part of ['a', 'b']) { h.p(part); for (let i = 0; i < n; i++) { const y = 4.6 + i * 4.4; for (let k = 0; k < 3; k++) if ((i + k) % 2 === (part === 'a' ? 0 : 1)) h.b(-5 + k * 1.6, y, 8.5, .8, .8, .2, k === 2 ? '#ffb02a' : '#4dff7a', { s: 'g' }); } }
        h.p(); h.pl([[6, 2, 8.6], [5, -0, 12], [2, 0, 14]], .4, '#3a8bff', { n: 4, d: 1 }); h.anim = (P, t) => { const k = Math.floor(t * 4) % 3; P.a.visible = k !== 0; P.b.visible = k !== 1; };
      },
      vault_door(h, o) {
        const W = (o.w || 2) * C, R = W * .42, m = '#7d8590', z0 = -((o.d || 1) * C) / 2;
        h.b(0, 0, z0 + 2, W, W, 4, '#4a4e58'); h.c(0, R + 2, z0 + 4.2, R + 1.4, 1, '#2a2d35', { ax: 'z', n: 16 });
        h.p('door', [-R, R + 2, z0 + 5]); h.c(R, 0, 1.4, R, 3, m, { ax: 'z', n: 16, imp: 3000 }); h.c(R, 0, 3, R * .8, .6, shd(m, .1), { ax: 'z', n: 16 }); h.c(R, 0, 4, 2.4, 2, K.chrome, { ax: 'z', n: 8 });
        for (let k = 0; k < 3; k++) { const a = k / 3 * PI; h.l([R + Math.cos(a) * 7, Math.sin(a) * 7, 5], [R - Math.cos(a) * 7, -Math.sin(a) * 7, 5], .6, K.chrome); }
        for (let k = 0; k < 10; k++) { const a = k / 10 * T2; h.c(R + Math.cos(a) * (R - 2.4), Math.sin(a) * (R - 2.4), 3.3, .8, .4, K.steel, { ax: 'z', n: 5, d: 1 }); }
        h.b(0, -6, 1.4, 4, 12, 4, '#3a3e48');
        h.p(); h.ud.ctl = P => ({ open: k => { P.door.rotation.y = -cl(k, 0, 1) * 1.7; } });
      },
      plinth(h, o) {
        const W = (o.w || 1) * C - 2, D = (o.d || 1) * C - 2, H = (o.h || .5) * C, c = o.col || '#f2f0ec'; h.b(0, 0, 0, W, H, D, c, { top: shd(c, .05) }); h.b(0, 0, 0, W + 1, 1.4, D + 1, shd(c, -.2)); h.b(0, H - 1.6, 0, W + .4, .6, D + .4, '#ffe9a0', { s: 'g' });
      },
      storage_rack(h, o) {
        const W = (o.w || 3) * C, D = (o.d || 1) * C, H = (o.h || 3) * C, r = sr('rack' + W), lv = Math.max(2, Math.round(H / 18));
        for (const x of [-W / 2 + 1.5, W / 2 - 1.5]) for (const z of [-D / 2 + 1.5, D / 2 - 1.5]) h.b(x, 0, z, 2.4, H, 2.4, '#2f6fb0');
        for (let i = 0; i < lv; i++) { const y = 2 + i * (H - 4) / (lv - 1); for (const z of [-D / 2 + 1.5, D / 2 - 1.5]) h.b(0, y, z, W - 2, 2.4, 1.6, '#ff8a1a');
          if (i === lv - 1) continue; for (let x = -W / 2 + 8; x < W / 2 - 6; x += 16) { h.b(x, y + 2.4, 0, 14, 1.6, D - 4, '#b88a55'); const k = r(); if (k < .5) h.b(x, y + 4, 0, 12, 6 + r() * 6, D - 6, '#c8a070', { top: '#d8b080' }); else if (k < .8) { h.c(x - 3, y + 4, 0, 3.4, 12, '#2f6fb0', { n: 8 }); h.c(x + 3.6, y + 4, 0, 3.4, 12, '#c8382a', { n: 8, d: 1 }); } else h.b(x, y + 4, 0, 12, 8, D - 6, '#4f5f3a'); } }
      },
      fuse_box(h, o) {
        const br = o.broken, z0 = -((o.d || 1) * C) / 2, c = br ? '#7a7a6a' : '#a8b0ba';
        h.b(0, 18, z0 + 2.5, 14, 18, 5, c, { top: shd(c, .1) }); h.b(-2, 21, z0 + 5.1, 7, 3, .3, '#ffd23f'); h.tri([-4.4, 21.4, z0 + 5.3], [.4, 21.4, z0 + 5.3], [-2, 23.6, z0 + 5.3], K.ink, { d: 1 });
        for (let k = 0; k < 3; k++) h.c(-4 + k * 4, 0, z0 + 2, .7, 18, K.ink, { n: 4 });
        if (br) { h.b(9, 18, z0 + 9, 13, 18, .6, shd(c, -.1), { ry: -1.2 }); for (let k = 0; k < 4; k++) h.b(-4.5 + k * 3, 26, z0 + 5, 2, 6, 1, k % 2 ? '#2a2d35' : '#c8282e'); h.pl([[3, 18, z0 + 5], [5, 12, z0 + 8], [3, 8, z0 + 10]], .3, '#d8202e', { n: 4 }); h.b(-3, 33, z0 + 5.1, 4, 3, .2, K.rust, { d: 1 }); h.s(3, 8, z0 + 10, .8, '#ffe14a', { s: 'g', oct: 1 }); }
        else { h.b(0, 18.6, z0 + 5.15, 12.4, 16.6, .3, shd(c, -.08)); h.b(4, 31, z0 + 5.4, 1.4, 1.4, .3, '#4dff7a', { s: 'g' }); h.b(4, 22, z0 + 5.4, 1, 3, .6, K.chrome); }
      },
      skylight(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 2) * C, br = o.broken, f = br ? '#6a5a4a' : '#3a3e48', r = sr('sky' + W + D + br);
        for (const s of [-1, 1]) { h.b(0, 0, s * (D / 2 - 1), W, 3, 2, f); h.b(s * (W / 2 - 1), 0, 0, 2, 3, D, f); }
        const nx = Math.max(1, Math.round(W / 14)), nz = Math.max(1, Math.round(D / 14)), pw = (W - 2) / nx, pd = (D - 2) / nz;
        for (let i = 1; i < nx; i++) h.b(-W / 2 + 1 + i * pw, 0, 0, 1, 3, D - 2, f); for (let j = 1; j < nz; j++) h.b(0, 0, -D / 2 + 1 + j * pd, W - 2, 3, 1, f);
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -W / 2 + 1 + (i + .5) * pw, z = -D / 2 + 1 + (j + .5) * pd; if (br && r() < .35) { if (r() < .5) h.b(x, 2, z, pw - 1, .6, pd - 1, K.woodL, { ry: .1 }); continue; } h.b(x, 2, z, pw - 1, .4, pd - 1, '#bfe6ff', { s: 'w' }); }
      },
      rubble(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 2) * C, r = sr('rub' + W + D), n = Math.min(26, Math.round(W * D / 50));
        for (let k = 0; k < n; k++) { const x = (r() - .5) * (W - 6), z = (r() - .5) * (D - 6), cen = 1 - Math.hypot(x / W, z / D) * 1.6, s = 2 + r() * 4 * Math.max(.3, cen);
          h.b(x, Math.max(0, cen) * 6 * r(), z, s * (1 + r()), s, s * (1 + r()), [K.conc, K.stoneD, '#b8b2a6', '#8a5a44'][k % 4], { rx: r() - .5, ry: r() * 3, rz: r() - .5, d: s < 3 ? 1 : 0 }); }
        for (let k = 0; k < 3; k++) h.l([(r() - .5) * W * .5, 2, (r() - .5) * D * .5], [(r() - .5) * W * .6, 8 + r() * 6, (r() - .5) * D * .6], .3, K.rust, { d: 1 });
      },
      weeds(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 2) * C, r = sr('wd' + W + D), n = Math.min(18, Math.round(W * D / 40)), cs = ['#5a8a3a', '#6a9a42', '#4a7a32', '#8a9a4a'];
        for (let k = 0; k < n; k++) { const x = (r() - .5) * (W - 4), z = (r() - .5) * (D - 4), hh = 3 + r() * 7; for (let j = 0; j < 3; j++) { const a = j * 2.1 + r(); h.tri([x - Math.cos(a) * .9, 0, z + Math.sin(a) * .9], [x + Math.cos(a) * .9, 0, z - Math.sin(a) * .9], [x + Math.sin(a) * hh * .3, hh * (1 - j * .15), z + Math.cos(a) * hh * .3], cs[(k + j) % 4], { s: 'ds' }); }
          if (r() < .25) h.s(x, hh * .8, z, .8, r() < .5 ? '#ffd23f' : '#ffffff', { d: 1 }); }
      },
      junk_pile(h, o) {
        const W = (o.w || 2) * C, D = (o.d || 2) * C, r = sr('junk' + W + D);
        h.t(-W * .25, 2.4, D * .2, 5.6, 2.4, '#24252a', { rs: 4, ts: 8 }); h.t(-W * .25, 6.6, D * .2, 5.6, 2.4, '#24252a', { rs: 4, ts: 8, ry: 1, d: 1 });
        h.c(W * .25, 0, -D * .15, 4.6, 14, '#5a7a8a', { n: 8, rz: .1 }); h.c(W * .1, 4, D * .25, 4.2, 13, K.rust, { ax: 'x', n: 8, ry: .5 });
        h.b(0, 0, -D * .2, 14, 10, 10, '#a7794a', { ry: .4, top: '#b88a55' }); h.b(-W * .2, 0, -D * .25, 10, 22, 2, '#d8d0bc', { rx: -.4, ry: .3 }); h.b(-W * .2 + 2, 10, -D * .25 + 3, 1.6, 6, 1.4, K.chrome, { rx: -.4, ry: .3, d: 1 });
        for (let k = 0; k < 8; k++) h.b((r() - .5) * W * .7, r() * 8, (r() - .5) * D * .7, 3 + r() * 7, 1 + r() * 2, 1 + r() * 4, [K.metal, K.rust, K.metalD, '#c8382a', K.woodL][k % 5], { rx: r() - .5, ry: r() * 3, rz: r() - .5, d: k > 4 ? 1 : 0 });
        h.l([-W * .3, 0, -D * .3], [W * .1, 14, D * .1], .6, K.steel, { n: 5 });
      },
      pipes(h, o) {
        const W = (o.w || 4) * C, z0 = -((o.d || 1) * C) / 2, H = (o.h || 2) * C, br = o.broken, cs = br ? [K.rust, '#6a5a4a', K.rustL] : ['#7d8590', '#c8382a', '#2f6fb0'];
        cs.forEach((c, i) => { const y = H - 6 - i * 7, r = 2 - i * .3, z = z0 + 3 + i * .6;
          if (br && i === 0) { h.c(-W / 4 - 2, y, z, r, W / 2 - 4, c, { ax: 'x', n: 8 }); h.c(W / 4 + 4, y - 1, z + 1, r, W / 2 - 8, c, { ax: 'x', n: 8, rz: P2 + .12 }); h.c(-.5, y, z, r * 1.25, 2, shd(c, -.2), { ax: 'x', n: 8 }); }
          else h.c(0, y, z, r, W, c, { ax: 'x', n: 8 });
          for (let x = -W / 2 + 6; x < W / 2; x += 20) h.b(x, y - r - .6, z0 + 1.5, 1.4, r * 2 + 1.2, 3, '#3a3e48', { d: 1 }); });
        h.c(W / 2 - 8, 0, z0 + 3, 1.6, H - 6, cs[0], { n: 8 }); h.c(W / 2 - 8, H - 7, z0 + 5.6, 2, 1, '#c8282e', { ax: 'z', n: 8 }); h.b(W / 2 - 8, H - 9.6, z0 + 6, 4.6, .6, .6, '#c8282e', { d: 1 });
        if (br) { h.b(0, 0, z0 + 3, 10, .1, 8, '#3a4a54', { d: 1 }); h.b(2, H - 16, z0 + .3, 4, 8, .2, K.rust, { d: 1 }); h.p('drip', [-.5, H - 9, z0 + 3]); h.s(0, 0, 0, .7, '#7ac4f0', { s: 'w', sy: 1.5 }); h.p(); h.anim = (P, t) => { const u = (t * .9) % 1; P.drip.position.y = H - 9 - u * u * (H - 9); }; }
      },
    };
    /* ---------- people: one skinned mesh (rigid parts on bones) and its outline ---------- */
    // bones: 0 root, 1 hips, 2 spine, 3 head, 4 armL (+X), 5 armR (-X), 6 legL, 7 shinL, 8 legR, 9 shinR, 10 tool (right hand), 11 can (right hand)
    const BONES = [[-1, 0, 0, 0], [0, 0, 14.5, 0], [1, 0, 1.5, 0], [2, 0, 14, 0], [2, 9, 11.5, 0], [2, -9, 11.5, 0], [1, 3.3, -1.5, 0], [6, 0, -6.2, 0], [1, -3.3, -1.5, 0], [8, 0, -6.2, 0], [5, 0, -12, 1.4], [5, 0, -12, 1.4]];
    const BW = (() => { const w = []; BONES.forEach((b, i) => { const p = b[0] < 0 ? [0, 0, 0] : w[b[0]]; w.push([p[0] + b[1], p[1] + b[2], p[2] + b[3]]); }); return w; })();   // bind positions
    const ROLE = { mechanic: 'mech', mech: 'mech', medic: 'medic', doctor: 'medic', nurse: 'medic', cook: 'cook', chef: 'cook', gardener: 'garden', farmer: 'garden', engineer: 'eng', builder: 'eng', merchant: 'merch', trader: 'merch',
      collector: 'coll', curator: 'coll', scavenger: 'scout', looter: 'scout', dj: 'dj', musician: 'dj', guard: 'guard', soldier: 'guard', scout: 'scout', pilot: 'pilot' };
    const HSTY = ['short', 'messy', 'bun', 'bald', 'buzz', 'afro', 'pony', 'long', 'mohawk', 'side', 'spiky'];
    const PGEO = new Map();
    function personGeo(L) {
      const key = JSON.stringify(L); let g = PGEO.get(key); if (g) return g;
      const gb = new GB(), si = [], seg = (b, f) => { const s = gb.p.length / 3; f(); for (let i = s; i < gb.p.length / 3; i++) si.push(b); };
      const at = (geo, b, x, y, z, c, rx, ry, rz, sx, sy, sz) => put(gb, geo, mk(x, y, z, rx, ry, rz, 0, sx || 1, sy || 1, sz || 1), c);
      const RB = (w, h, d, r) => cg('rb' + [w, h, d, r], () => roundedBox(w, h, d, r, 1)), CY = (r, h, n, r2) => cg('pc' + [r, h, n, r2], () => new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, n || 8, 1));
      const SPH = (r, a, b, t0, t1) => cg('ps' + [r, a, b, t0, t1], () => new THREE.SphereGeometry(r, a, b, 0, T2, t0 || 0, t1 || PI));
      const skin = L.skin || '#e0ac7e', hair = L.hair || '#3a2a1e', top = L.top || '#3d7fd6', legs = L.legs || '#2a3a5a', shoes = L.shoes || '#26272c', role = ROLE[L.role] || '';
      const hs = HSTY.includes(L.hairStyle) ? L.hairStyle : 'short', ink = '#15171d';
      // legs: thigh on the leg bone, shin and shoe on the shin bone
      for (const [lb, sb, x] of [[6, 7, 3.3], [8, 9, -3.3]]) {
        seg(lb, () => at(CY(2.7, 7, 7), lb, x, 9.8, 0, legs));
        seg(sb, () => { at(CY(2.5, 6.6, 7, 2.6), sb, x, 4.4, 0, role === 'mech' ? '#2f4f7a' : legs); at(RB(5.6, 3.4, 8, 1.4), sb, x, 1.7, 1.4, shoes); });
      }
      seg(1, () => { at(RB(12, 6, 8.5, 2.4), 1, 0, 14.5, 0, role === 'mech' ? '#2f4f7a' : legs); if (role === 'cook') at(gBox(), 1, 0, 13, 4.4, '#f6f6f2', 0, 0, 0, 11, 7, .6); });
      seg(2, () => {
        at(RB(14, 14, 9.5, 3.4), 2, 0, 22.5, 0, top);
        if (role === 'mech') { at(gBox(), 2, 0, 19.5, 4.6, '#2f4f7a', 0, 0, 0, 9, 8, .8); for (const s of [-1, 1]) at(gBox(), 2, s * 3.6, 24, 4.6, '#2f4f7a', 0, 0, 0, 1.6, 7, .8); at(gBox(), 2, 2, 21, 5.1, '#ffd23f', 0, 0, 0, 2.4, 1.4, .3); }
        if (role === 'medic') { at(gBox(), 2, 0, 24, 4.8, '#ffffff', 0, 0, 0, 5.4, 5.4, .4); at(gBox(), 2, 0, 24, 5.05, '#d8202e', 0, 0, 0, 1.6, 4, .3); at(gBox(), 2, 0, 24, 5.05, '#d8202e', 0, 0, 0, 4, 1.6, .3); }
        if (role === 'cook') { at(gBox(), 2, 0, 21, 4.75, '#f6f6f2', 0, 0, 0, 10, 12, .6); at(gBox(), 2, 0, 27.6, 4.6, '#f6f6f2', 0, 0, 0, 5, 1.4, .6); }
        if (role === 'eng') for (const y of [19, 24]) at(gBox(), 2, 0, y, 0, '#ff8a1a', 0, 0, 0, 14.4, 1.8, 10);
        if (role === 'eng') at(gBox(), 2, 0, 21.5, 0, '#e8ff5a', 0, 0, 0, 14.3, 1, 9.9);
        if (role === 'merch') { at(RB(10, 12, 5, 1.8), 2, 0, 23, -7, '#8a6a3a'); at(gBox(), 2, 0, 19, -9.6, '#6a4a2a', 0, 0, 0, 7, 4, 1); at(CY(2.2, 12, 7), 2, 0, 30, -7, '#3a7a4a', 0, 0, P2); for (const s of [-1, 1]) at(gBox(), 2, s * 4, 24, 4.9, '#6a4a2a', 0, 0, 0, 1.4, 12, .5); }
        if (role === 'guard') { at(gBox(), 2, 3.6, 26, 4.9, '#ffd23f', 0, 0, 0, 2, 2.4, .4); at(gBox(), 2, 0, 16.4, 0, ink, 0, 0, 0, 14.4, 1.6, 10); }
        if (role === 'scout') at(gBox(), 2, 0, 23, 0, '#6a4a2a', 0, 0, .7, 1.6, 16, 10.2);
        if (role === 'coll') at(gBox(), 2, 0, 28.6, 4.9, '#d8202e', 0, 0, PI / 4, 2.2, 2.2, .6);
      });
      seg(3, () => {
        const hy = 36.5; at(SPH(7.6, 9, 7), 3, 0, hy, 0, skin);
        for (const s of [-1, 1]) at(gIco(), 3, s * 2.7, hy + .8, 6.6, ink, 0, 0, 0, 1.3, 1.5, 1.1);
        at(gIco(), 3, 0, hy - .6, 7.4, shd(skin, -.08), 0, 0, 0, .9, .8, .7);
        const hairCap = (rx, s) => at(SPH(8.1, 9, 4, 0, PI * (s || .5)), 3, 0, hy, 0, hair, rx === undefined ? -.5 : rx);
        const hat = role === 'cook' ? 'toque' : role === 'garden' ? 'straw' : role === 'eng' ? 'hard' : role === 'guard' ? 'police' : role === 'pilot' ? 'aviator' : L.hat ? 'cap' : '';
        if (hs !== 'bald' && hat !== 'hard' && hat !== 'aviator') { if (hs === 'buzz') at(SPH(7.85, 9, 4, 0, PI * .42), 3, 0, hy, 0, hair, -.5); else hairCap(hat ? -.7 : -.5); }
        if (hs === 'messy' && !hat) for (let k = 0; k < 6; k++) { const a = k * 2.4; at(cg('mh', () => new THREE.ConeGeometry(1.6, 5, 4)), 3, Math.sin(a) * 4.4, hy + 6.4 - (k % 2), Math.cos(a) * 3.6 + 1, hair, Math.cos(a) * .9, 0, -Math.sin(a) * .9 - .2); }
        if (hs === 'side') at(gBox(), 3, 2.2, hy + 5.4, 5.4, hair, .5, 0, -.35, 10, 2.6, 4);
        if (hs === 'long') at(RB(13, 12, 4, 1.6), 3, 0, hy - 4, -5.2, hair);
        if (hs === 'bun' && !hat) at(gIco(), 3, 0, hy + 7.6, -3.6, hair, 0, 0, 0, 3.4, 3.4, 3.4);
        if (hs === 'pony') { at(gIco(), 3, 0, hy + 2, -8.4, hair, 0, 0, 0, 2.4, 2.4, 2.4); at(CY(1.8, 8, 6, 1), 3, 0, hy - 3, -9.4, hair, .25); }
        if (hs === 'mohawk' && !hat) for (let k = 0; k < 4; k++) at(cg('mh', () => new THREE.ConeGeometry(1.6, 5, 4)), 3, 0, hy + 8.4 - Math.abs(k - 1.5) * .8, 4 - k * 3.2, hair, -.3 + k * .2);
        if (hs === 'afro' && !hat) at(SPH(10, 8, 6), 3, 0, hy + 2.6, -1.4, hair);
        if (hs === 'spiky' && !hat) for (let k = 0; k < 5; k++) { const a = k / 5 * T2; at(cg('mh', () => new THREE.ConeGeometry(1.6, 5, 4)), 3, Math.sin(a) * 4, hy + 7, Math.cos(a) * 3 - 1.4, hair, Math.cos(a) * .6, 0, -Math.sin(a) * .6); }
        if (hat === 'cap') { at(SPH(8.3, 9, 3, 0, PI * .5), 3, 0, hy + .4, 0, L.hat); at(gBox(), 3, 0, hy + 3.4, 8, L.hat, -.12, 0, 0, 8, 1.2, 6); }
        if (hat === 'toque') { at(CY(5.4, 6, 10, 6.4), 3, 0, hy + 8.6, -.6, '#ffffff'); at(SPH(7, 8, 5), 3, 0, hy + 13, -.6, '#ffffff', 0, 0, 0, 1, .7, 1); }
        if (hat === 'straw') { at(CY(15, 1, 10), 3, 0, hy + 4.6, 0, '#e8c060'); at(CY(7.4, 5, 10, 6.6), 3, 0, hy + 7.4, 0, '#e8c060'); at(CY(7.5, 1.6, 10), 3, 0, hy + 5.8, 0, '#c8382a'); }
        if (hat === 'hard') { at(SPH(8.6, 9, 4, 0, PI * .5), 3, 0, hy + 1, 0, '#ffd23f'); at(CY(10.4, .8, 12), 3, 0, hy + 1.4, .8, '#ffd23f'); at(gBox(), 3, 0, hy + 9.4, 0, '#e8b820', 0, 0, 0, 2, 1.2, 14); }
        if (hat === 'police') { at(CY(8.4, 3.4, 10, 8.8), 3, 0, hy + 5.4, 0, '#1f2a44'); at(gBox(), 3, 0, hy + 5, 8.4, ink, -.2, 0, 0, 10, .8, 5); at(gBox(), 3, 0, hy + 6.4, 8.6, '#ffd23f', 0, 0, 0, 2, 2, .4); }
        if (hat === 'aviator') { at(SPH(8.4, 9, 5, 0, PI * .55), 3, 0, hy, 0, '#6a4a2a', -.3); for (const s of [-1, 1]) at(cg('gog', () => new THREE.TorusGeometry(1.8, .6, 4, 8)), 3, s * 2.8, hy + 4.4, 6.4, '#c8a060', -.5); }
        if (role === 'coll' || L.glasses) for (const s of [-1, 1]) at(cg('gl', () => new THREE.TorusGeometry(1.9, .35, 3, 10)), 3, s * 2.8, hy + .8, 7.4, '#c8a060');
        if (role === 'dj') { at(cg('hp', () => new THREE.TorusGeometry(8.6, .8, 4, 10, PI)), 3, 0, hy + 1, -.5, '#2a2d35'); for (const s of [-1, 1]) at(CY(3, 2.4, 8), 3, s * 8, hy + .4, 0, '#ff3bd0', 0, 0, P2); }
        if (role === 'medic') at(gBox(), 3, 0, hy + 5.6, 0, '#ffffff', -.4, 0, 0, 15.6, 2.4, 13);
        if (role === 'scout') at(gBox(), 3, 0, hy + 3.2, 0, '#c8382a', -.2, 0, 0, 16.4, 2.6, 15.6);
      });
      for (const [b, x] of [[4, 9], [5, -9]]) seg(b, () => { at(CY(2.35, 10.4, 7), b, x, 22.3, 0, top); at(gIco(), b, x, 16.3, .4, skin, 0, 0, 0, 2.8, 2.8, 2.8); if (role === 'medic' && b === 4) at(CY(2.5, 2.4, 8), b, x, 24.6, 0, '#d8202e'); });
      // the held tool (shown in 'work') and the watering can (shown in 'water'), both in the right hand
      const hx = -9, hy2 = 15.5, hz = 1.4;
      seg(10, () => {
        if (role === 'mech' || !role) { at(gBox(), 10, hx, hy2 - .4, hz + 4, K.steel, 0, 0, 0, 1.4, 1, 9); at(cg('wr', () => new THREE.TorusGeometry(1.6, .6, 3, 6, PI * 1.4)), 10, hx, hy2 - .4, hz + 9, K.steel, P2); }
        else if (role === 'medic') { at(gBox(), 10, hx, hy2 - 4, hz + 1, '#ffffff', 0, 0, 0, 3, 6, 7); at(gBox(), 10, hx - 1.6, hy2 - 4, hz + 1, '#d8202e', 0, 0, 0, .3, 1.4, 4); at(gBox(), 10, hx - 1.6, hy2 - 4, hz + 1, '#d8202e', 0, 0, 0, .3, 4, 1.4); }
        else if (role === 'cook') { at(gBox(), 10, hx, hy2 - .4, hz + 4, K.woodD, 0, 0, 0, 1, 1, 7); at(CY(4, .8, 10), 10, hx, hy2 - .4, hz + 11, '#2a2d35'); }
        else if (role === 'garden') { at(gBox(), 10, hx, hy2 - .4, hz + 3, K.woodL, 0, 0, 0, 1.2, 1.2, 5); at(gBox(), 10, hx, hy2 - .4, hz + 8, K.steel, 0, 0, 0, 2.6, .5, 5); }
        else if (role === 'eng') { at(gBox(), 10, hx, hy2, hz + 3, '#2a2d35', -.6, 0, 0, 1, 8, 6); at(gBox(), 10, hx - .6, hy2, hz + 3, '#3affd0', -.6, 0, 0, .3, 6.4, 4.6); }
        else if (role === 'dj') at(CY(5, .5, 12), 10, hx, hy2, hz + 3, '#16181e', P2);
        else if (role === 'coll') { at(cg('mg', () => new THREE.TorusGeometry(2.6, .5, 3, 10)), 10, hx, hy2 + 1, hz + 7, K.goldD); at(gBox(), 10, hx, hy2 - .4, hz + 3, K.woodD, 0, 0, 0, 1, 1, 4); }
        else if (role === 'guard') { at(CY(1, 9, 6), 10, hx, hy2 - .4, hz + 4, ink, P2); at(CY(1.4, 1, 6), 10, hx, hy2 - .4, hz + 8.6, '#fff3b0', P2); }
        else at(gBox(), 10, hx, hy2 - 2, hz + 1, '#b88a55', 0, 0, 0, 4, 4, 4);
      });
      seg(11, () => { at(CY(3, 6, 8), 11, hx, hy2 - 4, hz + 3, '#3a9a5a'); at(CY(.6, 8, 5), 11, hx, hy2 - 3, hz + 8.4, '#3a9a5a', 1); at(cg('hd', () => new THREE.TorusGeometry(2.2, .5, 3, 6, PI)), 11, hx, hy2 - 1, hz + 3, '#2a6a3a', 0, P2); for (let k = 0; k < 3; k++) at(gIco(), 11, hx, hy2 - 6 - k * 2.4, hz + 12 + k * .6, '#7ac4f0', 0, 0, 0, .5, .8, .5); });
      g = gb.build(); const n = si.length;
      const idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4); for (let i = 0; i < n; i++) { idx[i * 4] = si[i]; wt[i * 4] = 1; }
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(wt, 4));
      PGEO.set(key, g); return g;
    }
    let PM = null;
    const personMats = () => PM || (PM = { body: toon(0xffffff, { vertexColors: true, skinning: true }), ol: (() => { const m = outlineMat(.7); m.skinning = true; return m; })() });
    const ANIMS = ['idle', 'walk', 'run', 'sit', 'wave', 'work', 'water', 'talk', 'dance', 'swim', 'sleep'];
    function hqPerson(look) {
      look = look || {}; const M = personMats(), bones = BONES.map(() => new THREE.Bone());
      BONES.forEach((b, i) => { bones[i].position.set(b[1], b[2], b[3]); if (b[0] >= 0) bones[b[0]].add(bones[i]); });
      const geo = personGeo(look), mesh = new THREE.SkinnedMesh(geo, M.body), ol = new THREE.SkinnedMesh(geo, M.ol);
      mesh.add(bones[0]); mesh.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones); mesh.bind(sk); ol.bind(sk, mesh.bindMatrix);
      for (const m of [mesh, ol]) m.frustumCulled = false;
      const g = new THREE.Group(); g.add(mesh, ol); g.scale.setScalar(.82); g.userData = { tris: geo.attributes.position.count / 3, calls: 2, bones, anims: ANIMS };
      const [root, hips, spine, head, aL, aR, lL, sL, lR, sR, tool, can] = bones;
      const R = {}; let last = '';
      const tgt = (b, x, y, z) => { const k = b.uuid; R[k] = R[k] || { b }; R[k].x = x || 0; R[k].y = y || 0; R[k].z = z || 0; };
      function pose(anim, t, dt) {
        t = t || 0; const A = ANIMS.includes(anim) ? anim : 'idle'; for (const k in R) { R[k].x = R[k].y = R[k].z = 0; }
        let px = 0, py = 0, pz = 0, rx = 0, rz = 0; tool.scale.setScalar(A === 'work' ? 1 : 1e-4); can.scale.setScalar(A === 'water' ? 1 : 1e-4);
        const br = Math.sin(t * 2) * .03, s = Math.sin;
        tgt(lL, 0); tgt(lR, 0); tgt(sL, 0); tgt(sR, 0); tgt(spine, br); tgt(head, -br * .5); tgt(aL, 0, 0, .1 + br); tgt(aR, 0, 0, -.1 - br); tgt(hips, 0);
        if (A === 'walk' || A === 'run') {
          const run = A === 'run', ph = t * (run ? 12 : 7.5), a = run ? 1 : .6;
          tgt(lL, -s(ph) * a); tgt(lR, s(ph) * a); tgt(sL, Math.max(0, -s(ph + .9)) * a * 1.3); tgt(sR, Math.max(0, s(ph + .9)) * a * 1.3);
          tgt(aL, s(ph) * a * .9, 0, .12); tgt(aR, -s(ph) * a * .9, 0, -.12); tgt(spine, run ? .22 : .04, s(ph) * .08); py = Math.abs(Math.cos(ph)) * (run ? 2.2 : 1.1);
        } else if (A === 'sit') {
          py = -11.5; tgt(lL, -P2 + .05); tgt(lR, -P2 + .05); tgt(sL, P2 - .1 + s(t * 1.3) * .06); tgt(sR, P2 - .1 - s(t * 1.3) * .06); tgt(aL, -.55, 0, .12); tgt(aR, -.55, 0, -.12); tgt(spine, -.06 + br);
        } else if (A === 'wave') {
          tgt(aR, 0, 0, -2.55 + s(t * 10) * .32); tgt(head, -.05, -.15, .08); tgt(spine, br, 0, .04);
        } else if (A === 'work') {
          const k = s(t * 8); tgt(aR, -1.3 - k * .55, 0, -.1); tgt(aL, -.6, 0, .2); tgt(spine, .2); tgt(head, .3); tgt(lL, -.15); tgt(sL, .3); py = -.6;
        } else if (A === 'water') {
          tgt(aR, -1.05, 0, -.1); tool.scale.setScalar(1e-4); can.rotation.x = .5 + s(t * 2) * .12; tgt(head, .35); tgt(spine, .12); tgt(aL, -.3, 0, .2);
        } else if (A === 'talk') {
          tgt(aR, -.5 - Math.max(0, s(t * 3)) * .6, 0, -.25); tgt(aL, -.3 - Math.max(0, s(t * 3 + 2)) * .5, 0, .25); tgt(head, s(t * 5) * .08, s(t * 1.3) * .2); tgt(spine, br, s(t * 1.1) * .06);
        } else if (A === 'dance') {
          const b = t * 7; px = s(b * .5) * 1.6; py = Math.abs(s(b)) * 1.8; tgt(spine, 0, s(b * .5) * .3, s(b * .5) * .15); tgt(head, 0, 0, -s(b * .5) * .2);
          tgt(aL, 0, 0, 2.2 + s(b) * .4); tgt(aR, 0, 0, -2.2 + s(b + PI) * .4); tgt(lL, -Math.max(0, s(b)) * .5); tgt(sL, Math.max(0, s(b)) * .7); tgt(lR, -Math.max(0, -s(b)) * .5); tgt(sR, Math.max(0, -s(b)) * .7);
        } else if (A === 'swim') {
          rx = P2 - .1; py = -3; pz = -20; const c = t * 4; tgt(aL, -c % T2); tgt(aR, (-c + PI) % T2); tgt(lL, s(t * 10) * .3); tgt(lR, -s(t * 10) * .3); tgt(head, -.6, s(t * 2) * .3);
        } else if (A === 'sleep') {
          rx = -P2; py = 4.8; pz = 20; tgt(aL, 0, 0, .25); tgt(aR, 0, 0, -.25); tgt(head, -.1, 0, .3); tgt(spine, s(t * 1.2) * .02);
        } else { tgt(head, s(t * .7) * .05, s(t * .4) * .25); }
        const big = A === 'swim' || A === 'sleep' || A === 'sit' || last === 'swim' || last === 'sleep' || last === 'sit', k = !dt || (A !== last && big) ? 1 : 1 - Math.exp(-dt * 12);
        for (const key in R) { const r = R[key], b = r.b; if (A === 'swim') { b.rotation.set(r.x, r.y, r.z); continue; } b.rotation.x += (r.x - b.rotation.x) * k; b.rotation.y += (r.y - b.rotation.y) * k; b.rotation.z += (r.z - b.rotation.z) * k; }
        root.position.x += (px - root.position.x) * k; root.position.y += (py - root.position.y) * k; root.position.z += (pz - root.position.z) * k;
        root.rotation.x += (rx - root.rotation.x) * k; root.rotation.z += (rz - root.rotation.z) * k; last = A;
      }
      pose('idle', 0);
      return { g, pose, bones, tris: geo.attributes.position.count / 3 };
    }

    /* ---------- the public side ---------- */
    const CACHE = new Map();
    const getT = (key, make) => { let T = CACHE.get(key); if (!T) { T = make(); CACHE.set(key, T); } return T; };
    function furnT(id, lod) {
      return getT('f:' + id + ':' + lod, () => {
        const f = HQ_FBY[id], h = new HB(lod); if (!f) { h.b(0, 0, 0, 16, 16, 16, '#ff00ff'); return h.build(); }
        h.W = f.w * C; h.D = f.d * C; h.f = f; (FM[id] || (q => q.b(0, 0, 0, h.W - 2, Math.max(1, f.h) * C * .8, h.D - 2, '#8f98a6')))(h);
        if (f.r >= 3 && !lod) sparkle(h, f); return h.build();
      });
    }
    function hqModelGeo(id, lod) { return furnT(id, lod ? 1 : 0); }
    function hqModel(id, lod) { return inst(furnT(id, lod ? 1 : 0), id); }
    function hqTrophyModel(kind, tier) { const k = (TFIG[kind] ? kind : 'cup'), t = cl(tier | 0, 0, 3); return inst(getT('t:' + k + t, () => trophyT(k, t)), 'trophy:' + k); }
    function simpleT(key, f) { return getT(key, () => { const h = new HB(0); f(h); return h.build(); }); }
    function hqProp(kind) { const f = PROPS[kind] || PROPS.crate; return inst(simpleT('p:' + kind, f), 'prop:' + kind); }
    function hqMatModel(id) { const f = MATS3[id] || MATS3.scrap; return inst(simpleT('m:' + id, f), 'mat:' + id); }
    const RUSTK = ['telescope', 'turntable', 'car_lift', 'paint_station', 'radio_mast', 'planter', 'pool_water', 'court', 'elevator', 'server_rack', 'vault_door', 'plinth', 'storage_rack'];
    function hqFixture(kind, opt) { opt = opt || {}; const f = FIX[kind]; if (!f) return new THREE.Group(); return inst(simpleT('x:' + kind + JSON.stringify(opt), h => { if (opt.broken && RUSTK.includes(kind)) h.rust = 1; f(h, opt); }), 'fix:' + kind); }
    return { hqModel, hqModelGeo, hqTrophyModel, hqPerson, hqProp, hqMatModel, hqFixture, hqMat, hqGlow, info: id => HQ_FBY[id], ids: () => HQ_FURN.map(f => f.id), has: id => !!FM[id], fixtures: Object.keys(FIX), props: Object.keys(PROPS), mats: Object.keys(MATS3), trophies: Object.keys(TFIG), anims: ANIMS };
  })();
  const hqModel = (id, lod) => HQM3.hqModel(id, lod), hqModelGeo = (id, lod) => HQM3.hqModelGeo(id, lod), hqTrophyModel = (k, t) => HQM3.hqTrophyModel(k, t), hqPerson = look => HQM3.hqPerson(look);
  const hqProp = k => HQM3.hqProp(k), hqMatModel = id => HQM3.hqMatModel(id), hqFixture = (k, o) => HQM3.hqFixture(k, o), hqMat = k => HQM3.hqMat(k), hqGlow = k => HQM3.hqGlow(k);
  if (/hqtest/.test(location.search)) window.HQMODELS = HQM3;
