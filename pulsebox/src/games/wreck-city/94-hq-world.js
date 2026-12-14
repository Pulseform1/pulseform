  /* ================= SURVIVOR HEADQUARTERS: the 3D world (WORLD) =================
     Its own THREE.Scene and camera, drawn with the city's renderer (X.renderer) while HQ.on. The city scene is left
     alone (it is simply not drawn). Everything is built from the floor plans in 91b-hq-layout.js:
       structure  floor slabs, walls (two half-walls, one surface per side), windows, doors, the shells of the floors
                  below the one shown, roofs. Merged per surface pattern (one draw call each). The cutaway: wall parts on
                  the camera's side of the avatar are cut down to a low stub in the shader, so the inside always shows.
       furniture  placed objects, fixed room pieces (hqFixture) and trophies, baked into one geometry per material per
                  16-cell tile (animated pieces stay live objects); the city's car models, instanced per car type
       outside    the plot, the fence or fortress walls, towers, gate, street, ruins on the skyline, trees, lamps
       light      hemisphere + sun, no shadow maps: blob shadows and additive light pools (lamps, windows, displays)
       seasons    seaB()/seaF(): snow, frost, bare trees, blossom, rain, leaves, Christmas lights, Halloween pumpkins
     API (CONTRACT.md): hqWorldEnter/Exit, hqWorldStep, hqWorldRender, hqRebuild, hqRoomAt, hqValid, hqPick, hqScreenOf,
     hqFocus, hqShowConstruction, hqSetPreview, hqSetFloor, hqNav, hqAvatar, hqWorldPointer, hqSpots.
     Extras: hqZoom(v 0..1), hqWorldAdd(obj, { npc, f }) / hqWorldRemove(obj) for LIFE's survivors, hqWorldInfo().
     Units: x, z are world units (cells * HQ_CELL) unless a name says cells. hqNav and hqRoomAt work in cells. */
  const HQW = { sc: null, cam: null, on: false, L: null, f: 0, g: {}, grid: {}, zoom: .4, mats: {}, tex: {}, ver: 1, npcs: [], pools: [], live: [], ptr: new Map(),
    info: {}, cv: { x: 0, y: 0, z: 0, dist: 360, pitch: .95, yaw: -Math.PI / 2 }, focus: null, nf: -1, key: '', gmat: new Map(), cars: [], troph: [], stations: [], fc: 0 };
  const hqAvatar = { x: 0, z: 0, f: 0, a: 0, anim: 'idle' };
  const HQC = HQ_CELL;
  const hqwWBY = {}, hqwFBY = {}, hqwDBY = {}, hqwNBY = {}, hqwXBY = {};
  for (const [A, M] of [[HQ_WALLS, hqwWBY], [HQ_FLOORS, hqwFBY], [HQ_DOORS, hqwDBY], [HQ_WINDOWS, hqwNBY], [HQ_EXT, hqwXBY]]) for (const e of A) M[e.id] = e;
  const hqwHQ = () => typeof HQ !== 'undefined' ? HQ : (HQW.fb || (HQW.fb = { on: false, mode: 'walk', floor: 0, dirty: true, room: null, busy: false }));
  function hqwSave() {
    if (typeof hqS === 'function') { try { const s = hqS(); if (s) return s; } catch (e) {} }
    if (S && S.hq && S.hq.tier) return S.hq;
    return HQW.fbs || (HQW.fbs = { v: 1, tier: 1, own: {}, placed: HQ_START.map((o, i) => Object.assign({ u: i + 1 }, o)), surf: {}, light: { mode: 'cycle', tint: 'warm', neon: true }, mats: {}, cars: [], gar: {}, troph: {}, act: { garden: [] }, uid: HQ_START.length + 1 });
  }
  const hqwTier = () => cl((hqwSave().tier | 0) || 1, 1, 10);
  const hqwHash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const hqwQ = () => { const q = S && S.set ? S.set.quality : 'auto'; return q === 'low' || (S && S.set && S.set.saver) ? 0 : q === 'high' ? 2 : 1; };
  const hqwCall = (fn, ...a) => { try { return typeof fn === 'function' ? fn(...a) : undefined; } catch (e) { console.error(e); } };
  function hqwSea() { try { return { b: seaB(), f: seaF() }; } catch (e) { return { b: 'summer', f: '' }; } }

  /* ---------- surface patterns (grey canvas textures, tinted by vertex colour) ---------- */
  const HQW_PAT = {
    brick(g, r) { g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = 214 + r() * 41 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 32 + (y % 2) * 16 + 1.5, y * 16 + 1.5, 29, 13); } },
    plank(g, r) { for (let y = 0; y < 8; y++) { const v = 208 + r() * 47 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y * 16, 128, 16); g.fillStyle = 'rgba(0,0,0,.07)'; for (let k = 0; k < 3; k++) g.fillRect(0, y * 16 + 3 + r() * 10, 128, 1); g.fillStyle = '#8c8c8c'; g.fillRect(0, y * 16 + 14.5, 128, 1.5); g.fillRect(r() * 128, y * 16, 1.5, 16); } },
    tile(g) { g.fillStyle = '#b0b0b0'; for (let k = 0; k < 4; k++) { g.fillRect(k * 32, 0, 2, 128); g.fillRect(0, k * 32, 128, 2); } },
    marble(g, r) { g.strokeStyle = 'rgba(110,110,125,.33)'; for (let k = 0; k < 7; k++) { g.lineWidth = .6 + r() * 1.6; g.beginPath(); let x = r() * 128, y = -4; g.moveTo(x, y); while (y < 132) { x += (r() - .5) * 26; y += 6 + r() * 10; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 63, 128, 1); g.fillRect(63, 0, 1, 128); },
    stripe(g) { g.fillStyle = '#353535'; g.save(); g.beginPath(); g.rect(0, 100, 128, 28); g.clip(); for (let k = -4; k < 8; k++) { g.beginPath(); g.moveTo(k * 32, 100); g.lineTo(k * 32 + 16, 100); g.lineTo(k * 32 + 44, 128); g.lineTo(k * 32 + 28, 128); g.fill(); } g.restore(); },
    plate(g, r) { for (let k = 0; k < 4; k++) { const v = 200 + r() * 50 | 0, x = (k % 2) * 64, y = (k >> 1) * 64; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 64, 64); g.fillStyle = '#7a7a7a'; g.fillRect(x, y, 64, 1.5); g.fillRect(x, y, 1.5, 64); for (const [a, b] of [[5, 5], [58, 5], [5, 58], [58, 58]]) g.fillRect(x + a, y + b, 3, 3); } },
    gold(g) { g.fillStyle = '#2a2420'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d9aa44'; g.lineWidth = 3; g.strokeRect(10, 10, 108, 108); g.lineWidth = 1.5; g.strokeRect(18, 18, 92, 92); g.fillStyle = '#d9aa44'; g.fillRect(0, 0, 128, 3); },
    crack(g, r) { for (let k = 0; k < 40; k++) { const v = 200 + r() * 55 | 0; g.fillStyle = `rgba(${v},${v},${v},.6)`; g.beginPath(); g.arc(r() * 128, r() * 128, 4 + r() * 16, 0, 7); g.fill(); } g.strokeStyle = '#5e5e5e'; for (let k = 0; k < 4; k++) { g.lineWidth = .8 + r(); g.beginPath(); let x = r() * 128, y = r() * 128; g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - .5) * 34; y += (r() - .5) * 34; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(40,30,20,.12)'; g.beginPath(); g.arc(r() * 128, r() * 128, 18, 0, 7); g.fill(); },
    check(g) { g.fillStyle = '#3e3e3e'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); },
    fleck(g, r) { g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 320; k++) { const v = r() < .5 ? 170 : 255; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 128, r() * 128, 1.5, 1.5); } },
    gloss(g) { const q = g.createLinearGradient(0, 0, 128, 128); q.addColorStop(0, '#f0f0f0'); q.addColorStop(.5, '#ffffff'); q.addColorStop(1, '#e4e4e4'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 128, 1); g.fillRect(0, 0, 1, 128); },
    camo(g, r) { for (let k = 0; k < 26; k++) { g.fillStyle = r() < .5 ? '#8c8c8c' : '#c4c4c4'; g.beginPath(); g.ellipse(r() * 128, r() * 128, 8 + r() * 18, 5 + r() * 10, r() * 3, 0, 7); g.fill(); } },
    stone(g, r) { g.fillStyle = '#8e8e8e'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const v = 196 + r() * 59 | 0; g.fillStyle = `rgb(${v},${v},${v})`; rrect(g, x * 26 + (y % 2) * 12 - 6 + r() * 3, y * 26 + 2 + r() * 2, 20 + r() * 4, 20 + r() * 3, 5); g.fill(); } },
    grass(g, r) { g.fillStyle = '#ececec'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 520; k++) { const v = 185 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 128, r() * 128, 1.5, 3 + r() * 3); } },
    asphalt(g, r) { g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 400; k++) { const v = 150 + r() * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 128, r() * 128, 2, 2); } g.strokeStyle = 'rgba(60,60,60,.5)'; g.beginPath(); g.moveTo(r() * 128, 0); g.lineTo(r() * 128, 128); g.stroke(); },
    corr(g) { for (let x = 0; x < 128; x += 8) { const q = g.createLinearGradient(x, 0, x + 8, 0); q.addColorStop(0, '#9c9c9c'); q.addColorStop(.5, '#ffffff'); q.addColorStop(1, '#b4b4b4'); g.fillStyle = q; g.fillRect(x, 0, 8, 128); } },
    roof(g, r) { g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 500; k++) { const v = 170 + r() * 85 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * 128, r() * 128, 2, 2); } },
  };
  function hqwPat(k) {
    let t = HQW.tex[k]; if (t) return t;
    t = HQW.tex[k] = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); HQW_PAT[k](g, mulberry(k.length * 977 + k.charCodeAt(0))); }, true);
    return t;
  }
  // the cutaway: anything above the stub height on the camera's side of the avatar is not drawn (with a dark rim)
  function hqwCut(m, key) {
    m.onBeforeCompile = sh => {
      sh.uniforms.uHC = HQW.cutU; sh.uniforms.uHH = HQW.cutH;
      sh.vertexShader = 'varying vec3 vHW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvHW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = 'uniform vec4 uHC;\nuniform vec3 uHH;\nvarying vec3 vHW;\n' + sh.fragmentShader.replace('void main() {', `void main() {
  if (uHH.z > 0.0 && vHW.y > uHH.x) { float d = dot(vHW.xz - uHC.xy, uHC.zw); if (d < -uHH.y) { if (vHW.y > uHH.x + 2.5) discard; gl_FragColor = vec4(0.09, 0.09, 0.11, 1.0); return; } }`);
    };
    m.customProgramCacheKey = () => 'hqcut' + key; return m;
  }
  // structure materials: one per pattern ('plain', a pattern name, 'win' window panes, 'glass', 'lit' self-lit bits, 'gloss')
  function hqwMat(k) {
    let m = HQW.mats[k]; if (m) return m;
    if (k === 'win') m = basic(0xffffff, { vertexColors: true });
    else if (k === 'lit') m = basic(0xffffff, { vertexColors: true });
    else if (k === 'glass') m = lam(0xffffff, { vertexColors: true, transparent: true, opacity: .32, depthWrite: false });
    else { const o = { vertexColors: true }; if (k !== 'plain' && HQW_PAT[k]) o.map = hqwPat(k); if (k === 'gloss') { o.transparent = true; o.opacity = .8; } m = lam(0xffffff, o); }
    if (k === 'glass') m.renderOrder = 2;
    return (HQW.mats[k] = hqwCut(m, k));
  }
  // a merge of boxes per material key, with world-space uvs (one texture repeat every 40 units)
  class HQB {
    constructor() { this.b = new Map(); }
    g(k) { let q = this.b.get(k); if (!q) this.b.set(k, q = new GB()); return q; }
    box(k, x0, y0, z0, x1, y1, z1, hex, o) {
      if (x1 - x0 < .01 || y1 - y0 < .01 || z1 - z0 < .01) return;
      const g = this.g(k), c = typeof hex === 'string' ? col(hex) : hex, tc = o && o.top ? col(o.top) : c, s = 1 / 40, F = o && o.f || 'tnsew';
      if (F.includes('t')) g.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], tc, [[x0 * s, z0 * s], [x0 * s, z1 * s], [x1 * s, z1 * s], [x1 * s, z0 * s]]);
      if (F.includes('b')) g.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], c, [[x0 * s, z0 * s], [x1 * s, z0 * s], [x1 * s, z1 * s], [x0 * s, z1 * s]]);
      if (F.includes('s')) g.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, [[x0 * s, y0 * s], [x1 * s, y0 * s], [x1 * s, y1 * s], [x0 * s, y1 * s]]);
      if (F.includes('n')) g.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c, [[-x1 * s, y0 * s], [-x0 * s, y0 * s], [-x0 * s, y1 * s], [-x1 * s, y1 * s]]);
      if (F.includes('e')) g.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c, [[-z1 * s, y0 * s], [-z0 * s, y0 * s], [-z0 * s, y1 * s], [-z1 * s, y1 * s]]);
      if (F.includes('w')) g.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c, [[z0 * s, y0 * s], [z1 * s, y0 * s], [z1 * s, y1 * s], [z0 * s, y1 * s]]);
    }
    geo(k, geom, m, hex) { this.g(k).geo(geom, m, hex); }
    out(group) { for (const [k, gb] of this.b) if (gb.p.length) { const m = new THREE.Mesh(gb.build(), hqwMat(k)); m.renderOrder = k === 'glass' ? 2 : k === 'gloss' ? 1 : 0; m.userData.hqk = k; group.add(m); } this.b.clear(); }
  }
  // small shared shapes for GB.geo (made once)
  let HQS = null;
  function hqwShapes() {
    if (HQS) return HQS;
    return (HQS = { cyl: new THREE.CylinderGeometry(1, 1, 1, 8), cyl6: new THREE.CylinderGeometry(1, 1.15, 1, 6), ico: new THREE.IcosahedronGeometry(1, 0), ico1: new THREE.IcosahedronGeometry(1, 1), cone: new THREE.ConeGeometry(1, 1, 7), cone4: new THREE.ConeGeometry(1, 1, 4),
      sph: new THREE.SphereGeometry(1, 10, 6), dome: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), torus: new THREE.TorusGeometry(1, .12, 4, 20), box: new THREE.BoxGeometry(1, 1, 1), plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) });
  }

  /* ---------- the plan as a grid: walls, doors, blocked cells, collision ---------- */
  const hqwL = () => HQW.L || hqLay(hqwTier());
  const hqwIndoor = r => !!r && r !== 'yard' && r !== 'courtyard' && !HQ_PLAN.open[r];
  const hqwOutRoom = r => r === 'yard' || r === 'courtyard' || HQ_PLAN.open[r] === 'rail';
  function hqwEdgeKind(a, b) {
    if (a === b) return null; const ia = hqwIndoor(a), ib = hqwIndoor(b);
    if (ia && ib) return 'int'; if (ia || ib) return 'ext';
    const oa = HQ_PLAN.open[a], ob = HQ_PLAN.open[b];
    if (oa === 'rail' || ob === 'rail') return 'rail';
    if (oa === 'hedge' || ob === 'hedge') return 'hedge';
    return null;
  }
  const hqwK = (x, z) => x + ',' + z;
  // every wall edge of a floor: { o: 'h' (the line z, between cells z-1 and z) | 'v' (the line x), x, z, a, b (rooms), k, door }
  function hqwEdges(L, f) {
    const key = 'E' + f; if (L[key]) return L[key];
    const m = L.cell[f] || new Map(), R = (x, z) => hqLayRoom(L, x, z, f);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const k of m.keys()) { const i = k.indexOf(','), x = +k.slice(0, i), z = +k.slice(i + 1); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    const dm = new Map(); for (const d of L.doors) if (d.f === f) for (let i = 0; i < d.w; i++) dm.set(d.o === 'h' ? 'h' + (d.x + i) + ',' + d.z : 'v' + d.x + ',' + (d.z + i), d);
    const E = [];
    for (let z = z0; z <= z1 + 1; z++) for (let x = x0; x <= x1; x++) { const a = R(x, z - 1), b = R(x, z), k = hqwEdgeKind(a, b); if (k) E.push({ o: 'h', x, z, p: x, l: z, a, b, k, door: dm.get('h' + x + ',' + z) || null }); }
    for (let x = x0; x <= x1 + 1; x++) for (let z = z0; z <= z1; z++) { const a = R(x - 1, z), b = R(x, z), k = hqwEdgeKind(a, b); if (k) E.push({ o: 'v', x, z, p: z, l: x, a, b, k, door: dm.get('v' + x + ',' + z) || null }); }
    return (L[key] = E);
  }
  // fixtures that do not take floor space (or only take it from furniture, not from feet)
  const HQW_FXFREE = new Set(['hbulb', 'string_lights', 'skylight', 'dome', 'car_lift']), HQW_FXWALK = new Set(['court', 'hpad']);
  function hqwFoot(o) {
    const F = HQ_FBY[o.id]; if (!F) return null; const r = (o.r | 0) & 3;
    return { F, r, x: +o.x, z: +o.z, w: r % 2 ? F.d : F.w, d: r % 2 ? F.w : F.d };
  }
  function hqwCells(fp) { const c = []; for (let z = Math.floor(fp.z); z < Math.ceil(fp.z + fp.d - 1e-6); z++) for (let x = Math.floor(fp.x); x < Math.ceil(fp.x + fp.w - 1e-6); x++) c.push([x, z]); return c; }
  const hqwLayer = F => F.at === 'wall' ? 'wall' : F.h === 0 ? 'flat' : 'furn';
  // the cars shown: the garage order (S.hq.cars) first, then every other car you own, capped at the slots
  function hqwCarList() {
    if (HQW.testCars) return HQW.testCars.slice(0, hqwL().slots.length);
    const own = (S && S.cars || []).filter(c => CARS[c]), sv = hqwSave(), out = (sv.cars || []).filter(c => own.includes(c));
    for (const c of own) if (!out.includes(c)) out.push(c);
    return out.slice(0, hqwL().slots.length);
  }
  // where a slot's car stands: centre, the angle of its nose for three (rotation.y), its size
  function hqwSlotCar(s, type) {
    const d = CARS[type] || CARS.sedan, cx = (s.x + s.w / 2) * HQC, cz = (s.z + s.d / 2) * HQC, dir = [[0, 1], [1, 0], [0, -1], [-1, 0]][s.a & 3];
    return { x: cx, z: cz, y: s.f * HQ_FH + (s.k === 'turn' ? 4 : 0), ry: Math.atan2(-dir[1], dir[0]), len: d.len, wid: d.wid, along: s.a % 2 ? 'x' : 'z' };
  }
  function hqwGrid(f) {
    const L = hqwL(); let G = HQW.grid[f]; if (G && G.ver === HQW.ver && G.L === L) return G;
    G = HQW.grid[f] = { ver: HQW.ver, L, f, walls: new Set(), dclear: new Set(), fix: new Map(), walk: new Set(), furn: new Map(), flat: new Map(), wall: new Map(), hash: new Map(), anchors: [], reach: null };
    const add = (x0, z0, x1, z1) => { const b = [x0, z0, x1, z1]; for (let i = Math.floor(x0 / 40); i <= Math.floor(x1 / 40); i++) for (let j = Math.floor(z0 / 40); j <= Math.floor(z1 / 40); j++) { const k = i + ',' + j; let a = G.hash.get(k); if (!a) G.hash.set(k, a = []); a.push(b); } };
    G.box = add;
    for (const e of hqwEdges(L, f)) {
      if (e.door) { if (e.o === 'h') { G.dclear.add(hqwK(e.x, e.z - 1)); G.dclear.add(hqwK(e.x, e.z)); } else { G.dclear.add(hqwK(e.x - 1, e.z)); G.dclear.add(hqwK(e.x, e.z)); } continue; }
      G.walls.add(e.o + e.x + ',' + e.z); const t = e.k === 'ext' ? 4 : 3;
      if (e.o === 'h') add(e.x * HQC - 1, e.z * HQC - t, (e.x + 1) * HQC + 1, e.z * HQC + t); else add(e.x * HQC - t, e.z * HQC - 1, e.x * HQC + t, (e.z + 1) * HQC + 1);
    }
    if (f === 0) {   // the perimeter (fence or wall) with its gates, and the street outside
      const p = L.plot, gx = x => L.gates.some(g => x >= g.x && x < g.x + g.w);
      for (let x = p.x; x < p.x + p.w; x++) { G.walls.add('h' + x + ',' + p.z); if (!gx(x)) { G.walls.add('h' + x + ',' + (p.z + p.d)); add(x * HQC - 1, (p.z + p.d) * HQC - 4, (x + 1) * HQC + 1, (p.z + p.d) * HQC + 4); } }
      for (let z = p.z; z < p.z + p.d; z++) { G.walls.add('v' + p.x + ',' + z); G.walls.add('v' + (p.x + p.w) + ',' + z); }
      add(p.x * HQC - 8, p.z * HQC - 8, (p.x + p.w) * HQC + 8, p.z * HQC + 4); add(p.x * HQC - 8, p.z * HQC, p.x * HQC + 4, (p.z + p.d + 9) * HQC); add((p.x + p.w) * HQC - 4, p.z * HQC, (p.x + p.w) * HQC + 8, (p.z + p.d + 9) * HQC);
      add(p.x * HQC, (p.z + p.d + 8) * HQC, (p.x + p.w) * HQC, (p.z + p.d + 9) * HQC);
      for (let z = p.z; z < p.z + p.d; z++) for (let x = p.x; x < p.x + p.w; x++) if (x < p.x + 2 || z < p.z + 2 || x >= p.x + p.w - 2 || z >= p.z + p.d - 2) { if (hqLayRoom(L, x, z, 0) === 'yard') G.fix.set(hqwK(x, z), 'edge'); }
      for (const g of L.gates) for (let x = g.x; x < g.x + g.w; x++) G.anchors.push([x, p.z + p.d - 1]);
      for (const t of HQW.trees || []) { G.walk.add(hqwK(t.cx, t.cz)); add(t.x - 6, t.z - 6, t.x + 6, t.z + 6); }
    }
    for (const q of L.fx) if (q.f === f && !HQW_FXFREE.has(q.k)) for (let z = q.z; z < q.z + Math.max(1, q.d); z++) for (let x = q.x; x < q.x + Math.max(1, q.w); x++) {
      G.fix.set(hqwK(x, z), q.k); if (!HQW_FXWALK.has(q.k)) G.walk.add(hqwK(x, z));
    }
    for (const q of L.fx) if (q.f === f && !HQW_FXFREE.has(q.k) && !HQW_FXWALK.has(q.k)) add(q.x * HQC + 2, q.z * HQC + 2, (q.x + Math.max(1, q.w)) * HQC - 2, (q.z + Math.max(1, q.d)) * HQC - 2);
    const cars = hqwCarList();
    L.slots.forEach((s, i) => {
      if (s.f !== f) return; for (let z = s.z; z < s.z + s.d; z++) for (let x = s.x; x < s.x + s.w; x++) G.fix.set(hqwK(x, z), 'slot');
      if (i >= cars.length) return; const c = hqwSlotCar(s, cars[i]), hl = (s.k === 'turn' ? c.len : c.along === 'z' ? c.wid : c.len) / 2 + 3, hd = (s.k === 'turn' ? c.len : c.along === 'z' ? c.len : c.wid) / 2 + 3;
      add(c.x - hl, c.z - hd, c.x + hl, c.z + hd);
      for (let z = Math.floor((c.z - hd) / HQC); z <= Math.floor((c.z + hd) / HQC); z++) for (let x = Math.floor((c.x - hl) / HQC); x <= Math.floor((c.x + hl) / HQC); x++) G.walk.add(hqwK(x, z));
    });
    for (const l of L.links) if (l.fl.includes(f)) { for (let z = l.z; z < l.z + l.d; z++) for (let x = l.x; x < l.x + l.w; x++) G.fix.set(hqwK(x, z), 'link'); const e = l.ex[f]; if (e) { G.anchors.push(e); G.dclear.add(hqwK(e[0], e[1])); } }
    for (const k of G.dclear) { const i = k.indexOf(','), x = +k.slice(0, i), z = +k.slice(i + 1); if (hqLayRoom(L, x, z, f)) G.anchors.push([x, z]); }
    for (const o of hqwSave().placed || []) {
      if ((o.f | 0) !== f) continue; const fp = hqwFoot(o); if (!fp) continue; const ly = hqwLayer(fp.F), M = G[ly];
      for (const [x, z] of hqwCells(fp)) { M.set(hqwK(x, z), o.u); if (ly === 'furn') G.walk.add(hqwK(x, z)); }
      if (ly === 'furn') add(fp.x * HQC + 3, fp.z * HQC + 3, (fp.x + fp.w) * HQC - 3, (fp.z + fp.d) * HQC - 3);
    }
    return G;
  }
  const hqwPass = (G, x, z, extra) => { const k = hqwK(x, z); return !!hqLayRoom(G.L, x, z, G.f) && !G.walk.has(k) && !(extra && extra.has(k)); };
  // can you step from cell (x, z) to the next one (dx, dz one of -1, 0, 1)?
  function hqwStep(G, x, z, dx, dz) {
    if (dx && dz) return hqwStep(G, x, z, dx, 0) && hqwStep(G, x + dx, z, 0, dz) && hqwStep(G, x, z, 0, dz) && hqwStep(G, x, z + dz, dx, 0);
    if (dx) return !G.walls.has('v' + (dx > 0 ? x + 1 : x) + ',' + z);
    return !G.walls.has('h' + x + ',' + (dz > 0 ? z + 1 : z));
  }
  // every cell you can walk to from the first open anchor (4 directions), as a Set of keys
  function hqwReach(G, extra) {
    const st = G.anchors.find(([x, z]) => hqwPass(G, x, z, extra)); const seen = new Set(); if (!st) return seen;
    const q = [st]; seen.add(hqwK(st[0], st[1]));
    while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, k = hqwK(nx, nz); if (seen.has(k) || !hqwPass(G, nx, nz, extra) || !hqwStep(G, x, z, dx, dz)) continue; seen.add(k); q.push([nx, nz]); } }
    return seen;
  }
  function hqRoomAt(x, z, f) { return hqLayRoom(hqwL(), x, z, f === undefined ? hqAvatar.f : f | 0); }
  const hqwRoomsOpen = () => { const r = hqwCall(typeof hqRoomsOpen === 'function' ? hqRoomsOpen : null); return Array.isArray(r) ? r : hqRoomsAt(hqwTier()); };
  // is a placement allowed? { ok, why, room }
  function hqValid(o) {
    const bad = why => ({ ok: false, why }); if (!o) return bad('none');
    const fp = hqwFoot(o); if (!fp) return bad('item'); const F = fp.F, L = hqwL(), f = o.f | 0;
    if (!L.floors.includes(f)) return bad('floor');
    const G = hqwGrid(f), cells = hqwCells(fp), ly = hqwLayer(F), open = new Set(hqwRoomsOpen()); let room = null;
    for (const [x, z] of cells) {
      const r = hqLayRoom(L, x, z, f); if (!r) return bad('outside'); if (room && r !== room) return bad('rooms'); room = r;
      if (r !== 'yard' && !open.has(r)) return bad('locked');
      const out = hqwOutRoom(r), k = hqwK(x, z), fx = G.fix.get(k);
      if (F.at === 'out' && !out) return bad('outdoor'); if ((F.at === 'in' || F.at === 'wall') && out && !(F.at === 'in' && HQ_PLAN.open[r] === 'rail')) return bad('indoor');
      if (ly === 'wall') { if (fx && fx !== 'slot' && fx !== 'edge') return bad('blocked'); const u = G.wall.get(k); if (u !== undefined && u !== o.u) return bad('overlap'); continue; }
      if (fx) return bad(fx === 'slot' ? 'car' : fx === 'link' ? 'stairs' : 'blocked');
      const u = G[ly].get(k); if (u !== undefined && u !== o.u) return bad('overlap');
      if (ly === 'furn' && G.dclear.has(k)) return bad('door');
    }
    if (ly === 'wall') {   // the back must hang on a wall (no door) along its whole width
      const r = fp.r, xs = Math.round(fp.x), zs = Math.round(fp.z);
      for (let i = 0; i < (r % 2 ? fp.d : fp.w); i++) {
        const ek = r === 0 ? 'h' + (xs + i) + ',' + zs : r === 2 ? 'h' + (xs + i) + ',' + (zs + fp.d) : r === 1 ? 'v' + xs + ',' + (zs + i) : 'v' + (xs + fp.w) + ',' + (zs + i);
        if (!G.walls.has(ek)) return bad('wall');
      }
    }
    if (ly === 'furn') {   // nothing that was reachable (doors, stairs, the gate) may be cut off
      const before = G.reach || (G.reach = hqwReach(G)), extra = new Set(cells.map(([x, z]) => hqwK(x, z)));
      const G2 = o.u !== undefined   // moving an object: its old cells are free ? Object.assign({}, G, { walk: new Set([...G.walk].filter(k => G.furn.get(k) !== o.u)) }) : G;
      const after = hqwReach(G2, extra);
      for (const [x, z] of G.anchors) { const k = hqwK(x, z); if (before.has(k) && !after.has(k) && !extra.has(k)) return bad('path'); }
    }
    return { ok: true, room };
  }
  // A* over cells (8 directions, no corner cutting): [[x + .5, z + .5], ...] from the cell after `from` to `to`, or null
  function hqNav(from, to, f) {
    f = f === undefined ? hqAvatar.f : f | 0; const G = hqwGrid(f), sx = Math.floor(from[0]), sz = Math.floor(from[1]);
    let tx = Math.floor(to[0]), tz = Math.floor(to[1]);
    if (!hqwPass(G, tx, tz)) { let best = null, bd = 1e9; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (hqwPass(G, tx + dx, tz + dz)) { const d = Math.abs(dx) + Math.abs(dz) + Math.hypot(tx + dx - sx, tz + dz - sz) * .01; if (d < bd) { bd = d; best = [tx + dx, tz + dz]; } } if (!best) return null; [tx, tz] = best; }
    const H = (x, z) => { const dx = Math.abs(x - tx), dz = Math.abs(z - tz); return dx + dz - .59 * Math.min(dx, dz); };
    const open = [[H(sx, sz), 0, sx, sz]], gs = new Map([[hqwK(sx, sz), 0]]), par = new Map(); let n = 0;
    const push = e => { open.push(e); let i = open.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= e[0]) break; open[i] = open[p]; i = p; } open[i] = e; };
    const pop = () => { const top = open[0], e = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[c][0] >= e[0]) break; open[i] = open[c]; i = c; } open[i] = e; } return top; };
    while (open.length && n++ < 24000) {
      const [, g0, x, z] = pop(), k = hqwK(x, z); if (g0 > (gs.get(k) ?? 1e9)) continue;
      if (x === tx && z === tz) { const path = []; let c = k; while (c && c !== hqwK(sx, sz)) { const i = c.indexOf(','); path.push([+c.slice(0, i) + .5, +c.slice(i + 1) + .5]); c = par.get(c); } return path.reverse(); }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue; const nx = x + dx, nz = z + dz, nk = hqwK(nx, nz);
        if (!hqwPass(G, nx, nz) || !hqwStep(G, x, z, dx, dz) || (dx && dz && (!hqwPass(G, x + dx, z) || !hqwPass(G, x, z + dz)))) continue;
        const g = g0 + (dx && dz ? 1.414 : 1); if (g >= (gs.get(nk) ?? 1e9)) continue; gs.set(nk, g); par.set(nk, k); push([g + H(nx, nz), g, nx, nz]);
      }
    }
    return null;
  }
  // where survivors sit, sleep, water, work, watch, cook, shoot hoops, play: [{ x, z, f, a, u, cx, cz, kind }]
  const HQW_SPOTFN = { seat: ['seat'], bed: ['bed'], plant: ['plant'], work: ['craft'], tv: ['tv'], cook: ['cook'], pool: ['pool'], hoop: ['hoop'], arcade: ['arcade'], music: ['music'], gym: ['gym'], water: ['water'] };
  function hqSpots(kind) {
    const out = [], fn = HQW_SPOTFN[kind] || [kind], L = hqwL(), on = (kind === 'seat' || kind === 'bed');
    for (const o of hqwSave().placed || []) {
      const fp = hqwFoot(o); if (!fp || !fn.includes(fp.F.fn)) continue; if (!L.floors.includes(o.f | 0)) continue;
      const cx = fp.x + fp.w / 2, cz = fp.z + fp.d / 2, dir = [[0, 1], [1, 0], [0, -1], [-1, 0]][fp.r], fa = Math.atan2(dir[0], dir[1]);
      if (on) out.push({ x: cx * HQC, z: cz * HQC, f: o.f | 0, a: fa, u: o.u, cx, cz, kind });
      else { const px = cx + dir[0] * (fp.r % 2 ? fp.w : fp.d) * .5 + dir[0] * .6, pz = cz + dir[1] * (fp.r % 2 ? fp.w : fp.d) * .5 + dir[1] * .6; out.push({ x: px * HQC, z: pz * HQC, f: o.f | 0, a: fa + Math.PI, u: o.u, cx: px, cz: pz, kind }); }
    }
    for (const q of L.fx) {   // the room's own pieces: planters, the court's hoops, the radio desk
      const ok = kind === 'plant' && q.k === 'planter' || kind === 'hoop' && q.k === 'court' || kind === 'work' && (q.k === 'radio_desk' || q.k === 'paint_station');
      if (!ok) continue;
      if (q.k === 'court') { for (const s of [-1, 1]) out.push({ x: (q.x + q.w / 2 + s * (q.w / 2 - 3)) * HQC, z: (q.z + q.d / 2) * HQC, f: q.f, a: s > 0 ? Math.PI / 2 : -Math.PI / 2, u: null, cx: q.x + q.w / 2 + s * (q.w / 2 - 3), cz: q.z + q.d / 2, kind }); continue; }
      const cx = q.x + q.w / 2, cz = q.z + q.d + .6; out.push({ x: cx * HQC, z: cz * HQC, f: q.f, a: Math.PI, u: null, cx, cz, kind, fx: q.k });
    }
    return out;
  }

  /* ---------- surfaces ---------- */
  function hqwSurf(id, t) { const s = hqwSave().surf || {}, o = s[id] || {}, d = hqRoomLook(id, t); return { w: hqwWBY[o.wall] || hqwWBY[d[0]] || HQ_WALLS[0], fl: hqwFBY[o.floor] || hqwFBY[d[1]] || HQ_FLOORS[0] }; }
  function hqwStyle(L) { const s = hqwSave(), q = s.surf || {}, g = k => s[k] || q[k]; return { x: hqwXBY[g('ext')] || hqwXBY[L.look[0]], d: hqwDBY[g('door')] || hqwDBY[L.look[1]], w: hqwNBY[g('win')] || hqwNBY[L.look[2]] }; }
  const hqwPK = e => e.pat === 'gold' ? 'gold' : e.pat && HQW_PAT[e.pat] ? e.pat : 'plain';
  const hqwPC = e => e.pat === 'gold' ? '#ffffff' : e.c;
  const hqwMix = (a, b, k) => '#' + col(a).clone().lerp(col(b), k).getHexString();
  function hqwRoof(L) { const w = hqwSea().b === 'winter'; return L.t === 1 ? { k: 'corr', c: w ? '#e9eef3' : '#7b5a45' } : L.t <= 4 ? { k: 'roof', c: w ? '#eef3f8' : '#5c5f68' } : { k: 'roof', c: w ? '#f0f5fa' : '#9a968e' }; }
  const hqwGrass = (t, sea) => { const g = { winter: '#e4ecf2', spring: '#7ec46a', summer: '#5fab49', fall: '#a9a14c' }[sea.b] || '#6aae50'; return t <= 2 && sea.b !== 'winter' ? hqwMix(g, '#8b8a4e', .45) : g; };
  const hqwPool = (P, x, y, z, s, k, c, o) => P.push(Object.assign({ x, y, z, sx: s, sz: s, k, c: c ? col(c) : null }, o || {}));

  /* ---------- the structure of one floor: slabs, walls, windows, doors ---------- */
  function hqwStructure(L, f, B, P) {
    const C = HQC, y = f * HQ_FH, t = L.t, st = hqwStyle(L), sea = hqwSea(), exK = hqwPK(st.x), exC = hqwPC(st.x), ws = st.w.id;
    for (const id in L.rooms) for (const r of L.rooms[id][f] || []) {
      const x0 = r[0] * C, z0 = r[1] * C, x1 = (r[0] + r[2]) * C, z1 = (r[1] + r[3]) * C;
      if (id === 'courtyard' && !(hqwSave().surf || {}).courtyard) {   // a lawn with a stone cross path and a border
        B.box('grass', x0, y - 2, z0, x1, y + .7, z1, hqwGrass(9, sea), { f: 't' });
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; B.box('stone', cx - 20, y, z0, cx + 20, y + 1.4, z1, '#cfc8ba', { f: 't' }); B.box('stone', x0, y, cz - 20, x1, y + 1.4, cz + 20, '#cfc8ba', { f: 't' });
        continue;
      }
      const s = hqwSurf(id, t), k = hqwPK(s.fl);
      B.box(k, x0, y - 8, z0, x1, y, z1, hqwPC(s.fl));
      if (k === 'gloss') B.box('plain', x0, y - 46, z0, x1, y - 45, z1, '#06070a', { f: 't' });   // black under the see-through polish (the fake reflection)
      if (id !== 'yard' && f >= 0 && !HQ_PLAN.open[id]) for (let zz = r[1] + 3; zz < r[1] + r[3]; zz += 6) for (let xx = r[0] + 3; xx < r[0] + r[2]; xx += 6) hqwPool(P, xx * C, y + .9, zz * C, 130, 'night', null, { tint: 1 });
    }
    const E = hqwEdges(L, f), extSet = new Set(E.filter(e => e.k === 'ext' && !e.door).map(e => e.o + e.l + ',' + e.p));
    const sideSurf = r => { if (hqwIndoor(r)) { const w = hqwSurf(r, t).w; return [hqwPK(w), hqwPC(w)]; } return [exK, exC]; };
    // one box along a wall line: s -1 the a side (north/west), +1 the b side, 0 centred; p0..p1 along the line (cells)
    const seg = (e, p0, p1, s, th, y0, y1, k, c, o) => {
      const a = e.l * C + (s < 0 ? -th : s > 0 ? 0 : -th / 2), b = a + th;
      if (e.o === 'h') B.box(k, p0 * C, y + y0, a, p1 * C, y + y1, b, c, o); else B.box(k, a, y + y0, p0 * C, b, y + y1, p1 * C, c, o);
    };
    const halves = (e, p0, p1, y0, y1, th) => { const A = sideSurf(e.a), Bs = sideSurf(e.b); seg(e, p0, p1, -1, th, y0, y1, A[0], A[1]); seg(e, p0, p1, 1, th, y0, y1, Bs[0], Bs[1]); };
    const inSide = e => hqwIndoor(e.a) ? -1 : 1, inRoom = e => hqwIndoor(e.a) ? e.a : e.b;
    const glassOf = r => HQ_PLAN.glass[r] && t >= HQ_PLAN.glass[r];
    const type = e => {
      if (e.door) return 'door'; if (e.k === 'rail' || e.k === 'hedge') return e.k; if (e.k === 'int') return 'plain';
      if (glassOf(inRoom(e))) return 'glass'; if (f < 0) return 'plain';
      const m = ((e.p % 3) + 3) % 3, nb = extSet.has(e.o + e.l + ',' + (e.p - 1)) && extSet.has(e.o + e.l + ',' + (e.p + 1));
      if (t === 1 && hqwHash(e.p * 7 + 3, e.l) < .14 && nb) return 'hole';
      if (ws === 'win_wall' && nb && m !== 0) return 'big';
      return m === 1 && nb ? 'win' : 'plain';
    };
    const doorsDone = new Set(), dc = st.d.c, dk = hqwMix(dc, '#000000', .35);
    const piece = (e, p0, p1, ty) => {
      const ext = e.k === 'ext', H = ext ? HQ_FH : HQ_WH, th = ext ? 3 : 2;
      if (ty === 'plain') {
        if (t === 1 && !ext) { for (let p = p0; p < p1; p++) halves(e, p, p + 1, 0, H - (hqwHash(p * 13, e.l * 5 + 1) < .5 ? hqwHash(p, e.l) * 18 : 0), th); return; }
        halves(e, p0, p1, 0, H, th);
        if (ext && f >= 0) seg(e, p0, p1, -inSide(e), 1.5, 0, 9, 'plain', hqwMix(exC, '#000000', .3));   // a dark plinth outside
        return;
      }
      if (ty === 'rail') { const c = t >= 7 ? '#c9ced6' : '#8a9099'; seg(e, p0, p1, 0, 2.4, 25, 28, 'plain', c); seg(e, p0, p1, 0, 1.6, 12, 14, 'plain', c); for (let p = p0; p <= p1; p++) seg(e, p - .08, p + .08, 0, 2.6, 0, 28, 'plain', '#5d626d'); if (t >= 7) seg(e, p0, p1, 0, .8, 2, 25, 'glass', '#d8f2ff'); return; }
      if (ty === 'hedge') { const w = sea.b === 'winter'; seg(e, p0, p1, 0, 12, 0, 24, 'grass', w ? '#7a9a80' : '#3f7d3c', { top: w ? '#eef4f8' : '#4c8f46' }); return; }
      if (ty === 'glass') {
        const fr = t >= 9 ? '#2a2d34' : '#3b414c';
        seg(e, p0, p1, 0, 2 * th, 0, 6, 'plain', fr); seg(e, p0, p1, 0, 2 * th, H - 5, H, 'plain', fr);
        for (let p = p0; p < p1; p++) if (p % 2 === 0) seg(e, p - .1, p + .1, 0, 2 * th, 6, H - 5, 'plain', fr);
        seg(e, p0, p1, 0, 1.2, 6, H - 5, 'glass', sea.b === 'winter' ? '#f0f8ff' : '#cfeeff');
        return;
      }
      if (ty === 'win' || ty === 'big' || ty === 'hole') {
        const sl = ty === 'big' ? 8 : ty === 'hole' ? 20 : 22, hd = ty === 'big' ? 60 : ty === 'hole' ? 46 : ws === 'win_arch' ? 56 : 50;
        halves(e, p0, p1, 0, sl, th); halves(e, p0, p1, hd, H, th);
        halves(e, p0, p0 + .12, sl, hd, th); halves(e, p1 - .12, p1, sl, hd, th);
        const o = -inSide(e), fc = st.w.c;
        if (ty !== 'hole') {
          seg(e, p0 + .12, p1 - .12, 0, 1, sl, hd, 'win', '#ffffff');
          seg(e, p0 + .05, p1 - .05, o, 4.5, sl - 2, sl, 'plain', ws === 'win_board' ? '#6a6a6a' : fc);   // the sill
          if (ws === 'win_board') for (const yy of [sl + 4, sl + 13, sl + 22]) seg(e, p0 + .02, p1 - .02, o, 4.2, yy, yy + 6, 'plank', '#7a5534');
          else if (ws === 'win_bars') for (let k = 1; k < 5; k++) seg(e, p0 + k * .2 - .03, p0 + k * .2 + .03, o, 4, sl, hd, 'plain', '#2f3238');
          else { seg(e, p0 + .45, p0 + .55, 0, 2.2, sl, hd, 'plain', fc); seg(e, p0 + .12, p1 - .12, 0, 2.2, (sl + hd) / 2 - 1, (sl + hd) / 2 + 1, 'plain', fc); }
        } else seg(e, p0 + .3, p0 + .5, -o, 2, sl - 1, sl + 6, 'plain', '#4a4540');
        if (f >= 0 && ty !== 'hole') {   // sunlight through the window by day, its warm glow outside at night
          const cx = (p0 + .5) * C, n = inSide(e) * 34; const px = e.o === 'h' ? cx : e.l * C + n, pz = e.o === 'h' ? e.l * C + n : cx;
          hqwPool(P, px, y + .9, pz, ty === 'big' ? 70 : 52, 'sun', '#fff3c8', { sz: ty === 'big' ? 90 : 70 });
          if (f === 0) { const qx = e.o === 'h' ? cx : e.l * C - n * .8, qz = e.o === 'h' ? e.l * C - n * .8 : cx; hqwPool(P, qx, .9, qz, 46, 'night', null, { tint: 1, k2: .7 }); }
        }
        return;
      }
      if (ty === 'door') {
        const d = e.door, id = d.o + d.x + ',' + d.z; if (doorsDone.has(id)) return; doorsDone.add(id);
        const D = { o: d.o, l: d.o === 'h' ? d.z : d.x }, a0 = d.o === 'h' ? d.x : d.z, a1 = a0 + d.w, roll = d.k === 'roll', glass = d.k === 'glass', gate = d.k === 'gate';
        if (gate) { const c = sea.b === 'winter' ? '#e8eef2' : '#4a7d3e'; seg(D, a0 - .25, a0, 0, 12, 0, 34, 'grass', c); seg(D, a1, a1 + .25, 0, 12, 0, 34, 'grass', c); seg(D, a0 - .25, a1 + .25, 0, 10, 34, 40, 'grass', c); return; }
        const hd = roll ? 58 : 50, top = ext ? HQ_FH : HQ_WH, e2 = Object.assign({}, e, D);
        if (top > hd) halves(e2, a0, a1, hd, top, th);
        seg(D, a0, a0 + .14, 0, 2 * th + 2, 0, hd, 'plain', dk); seg(D, a1 - .14, a1, 0, 2 * th + 2, 0, hd, 'plain', dk); seg(D, a0, a1, 0, 2 * th + 2, hd - 3, hd, 'plain', dk);
        if (roll) {   // the roll-up door: the drum outside, and at tier 1 a rusty half-down panel
          const o = hqwIndoor(e.b) ? -1 : 1, rc = L.t === 1 ? '#8a5a3c' : dc;
          seg(D, a0 + .1, a1 - .1, o, 7, hd - 2, top - 2, 'corr', rc);
          if (L.t === 1) seg(D, a0 + .14, a1 - .14, o, 1.6, 40, hd - 2, 'corr', '#9a6a48');
        } else if (glass) seg(D, a0 + .14, a1 - .14, 0, 1, hd - 3, top, 'glass', '#d8f2ff');
        else {   // an open door leaf, swung back against the wall on the b side
          const lc = d.w > 1 ? null : true; if (lc) { const L0 = D.l * C, P0 = a0 * C + 2.5, vault = st.d.id === 'd_vault';
            if (d.o === 'h') B.box(vault ? 'plate' : 'plain', P0, y, L0 + 1, P0 + (vault ? 4 : 2), y + hd - 4, L0 + C - 3, dc); else B.box(vault ? 'plate' : 'plain', L0 + 1, y, P0, L0 + C - 3, y + hd - 4, P0 + (vault ? 4 : 2), dc); }
        }
        return;
      }
    };
    const lines = new Map(); for (const e of E) { const k = e.o + e.l; let a = lines.get(k); if (!a) lines.set(k, a = []); a.push(e); }
    for (const es of lines.values()) {
      es.sort((p, q) => p.p - q.p); let run = null;
      const flush = () => { if (run) piece(run.e, run.p0, run.p1, run.ty); run = null; };
      for (const e of es) {
        const ty = type(e), merge = ty === 'plain' || ty === 'rail' || ty === 'hedge' || ty === 'glass';
        if (merge && run && run.ty === ty && run.e.a === e.a && run.e.b === e.b && run.p1 === e.p && !(t === 1 && ty === 'plain')) { run.p1++; continue; }
        flush(); if (merge) run = { e, p0: e.p, p1: e.p + 1, ty }; else piece(e, e.p, e.p + 1, ty);
      }
      flush();
    }
  }
  // the outside shell of floor g (seen from outside: solid walls with windows) and the roof over its uncovered cells
  function hqwShell(L, g, B, walls, roofs) {
    const C = HQC, y = g * HQ_FH, st = hqwStyle(L), exK = hqwPK(st.x), exC = hqwPC(st.x), rf = hqwRoof(L), up = L.cell[g + 1], ws = st.w.id;
    if (walls) for (const e of hqwEdges(L, g)) {
      if (e.k === 'int' || e.k === 'hedge') continue; const S0 = e.p, S1 = e.p + 1, a = e.l * C - 3;
      const bx = (p0, p1, y0, y1, k, c, th = 6, off = 0) => { if (e.o === 'h') B.box(k, p0 * C, y + y0, a - off, p1 * C, y + y1, a + th - off, c); else B.box(k, a - off, y + y0, p0 * C, a + th - off, y + y1, p1 * C, c); };
      if (e.k === 'rail') { bx(S0, S1, 25, 28, 'plain', '#8a9099', 2.4, -1.8); continue; }
      const glass = HQ_PLAN.glass[hqwIndoor(e.a) ? e.a : e.b] && L.t >= HQ_PLAN.glass[hqwIndoor(e.a) ? e.a : e.b];
      if (glass) { bx(S0, S1, 0, 6, 'plain', '#3b414c'); bx(S0, S1, HQ_FH - 5, HQ_FH, 'plain', '#3b414c'); bx(S0, S1, 6, HQ_FH - 5, 'glass', '#cfeeff', 1.2, -2.4); continue; }
      if (e.door) { bx(S0, S1, 0, 52, 'plain', '#2a2d33'); bx(S0, S1, 52, HQ_FH, exK, exC); continue; }
      const m = ((e.p % 3) + 3) % 3, win = g >= 0 && (ws === 'win_wall' ? m !== 0 : m === 1);
      if (!win) { bx(S0, S1, 0, HQ_FH, exK, exC); continue; }
      const sl = ws === 'win_wall' ? 10 : 24, hd = ws === 'win_wall' ? 62 : 52;
      bx(S0, S1, 0, sl, exK, exC); bx(S0, S1, hd, HQ_FH, exK, exC); bx(S0, S0 + .12, sl, hd, exK, exC); bx(S1 - .12, S1, sl, hd, exK, exC); bx(S0 + .12, S1 - .12, sl, hd, 'win', '#ffffff', 6, 0);
      if (ws === 'win_board') for (const yy of [sl + 4, sl + 13, sl + 22]) bx(S0, S1, yy, yy + 6, 'plank', '#7a5534', 2, -6);
    }
    if (!roofs) return;
    const m = L.cell[g]; if (!m) return; const rows = new Map();
    for (const [k, id] of m) { if (HQ_PLAN.open[id] || id === 'courtyard') continue; if (up && up.get(k)) continue; const i = k.indexOf(','), x = +k.slice(0, i), z = +k.slice(i + 1); let r = rows.get(z); if (!r) rows.set(z, r = []); r.push(x); }
    const ry = y + HQ_FH;
    for (const [z, xs] of rows) {
      xs.sort((a, b) => a - b); let s = xs[0], p = s;
      const put = (x0, x1) => { B.box(rf.k, x0 * C, ry - 2, z * C, (x1 + 1) * C, ry + 2, (z + 1) * C, rf.c, { f: 't' }); };
      for (let i = 1; i <= xs.length; i++) { if (i < xs.length && xs[i] === p + 1) { p++; continue; } put(s, p); if (i < xs.length) s = p = xs[i]; }
      for (const x of xs) {   // roof clutter: air units, solar panels, vents, a water tank
        const h = hqwHash(x * 31 + g, z * 17 + 5);
        if (h < .025) { B.box('plain', x * C + 3, ry, z * C + 3, x * C + 17, ry + 12, z * C + 15, '#b8bcc4', { top: rf.c === '#f0f5fa' || rf.c === '#eef3f8' ? '#f4f8fc' : '#d2d5dc' }); B.box('plain', x * C + 6, ry + 12, z * C + 6, x * C + 14, ry + 13, z * C + 12, '#4a4f58'); }
        else if (L.t >= 5 && h < .1 && L.t >= 5) B.geo('plain', hqwShapes().box, M4(x * C + 10, ry + 5, z * C + 10, .35, 0, 0, 17, 1.6, 13), '#24364f');
        else if (L.t <= 4 && L.t >= 3 && h > .985) { B.geo('plain', hqwShapes().cyl, M4(x * C + 10, ry + 18, z * C + 10, 0, 0, 0, 10, 20, 10), '#8a6a4a'); B.geo('plain', hqwShapes().cone, M4(x * C + 10, ry + 31, z * C + 10, 0, 0, 0, 11, 6, 11), '#6e5238'); }
      }
    }
    for (const e of hqwEdges(L, g)) if (e.k === 'ext') {   // a parapet round the roof's edge
      const za = hqwIndoor(e.a) && !(up && up.get(e.o === 'h' ? hqwK(e.p, e.l - 1) : hqwK(e.l - 1, e.p))), zb = hqwIndoor(e.b) && !(up && up.get(e.o === 'h' ? hqwK(e.p, e.l) : hqwK(e.l, e.p)));
      if (!za && !zb) continue; const a = e.l * C + (za ? -6 : 0);
      if (e.o === 'h') B.box('plain', e.p * C, ry, a, (e.p + 1) * C, ry + 7, a + 6, hqwMix(exC, '#000000', .25)); else B.box('plain', a, ry, e.p * C, a + 6, ry + 7, (e.p + 1) * C, hqwMix(exC, '#000000', .25));
    }
  }

  /* ---------- models: MODELS' pieces, or plain coloured boxes until 93-hq-models.js is there ---------- */
  const HQW_BG = new Map(), HQW_TM = new Map();
  const hqwBoxGeo = (w, h, d) => { const k = w.toFixed(1) + ',' + h.toFixed(1) + ',' + d.toFixed(1); let g = HQW_BG.get(k); if (!g) HQW_BG.set(k, g = new THREE.BoxGeometry(w, h, d)); return g; };
  const hqwToon = c => { let m = HQW_TM.get(c); if (!m) HQW_TM.set(c, m = toon(c)); return m; };
  const HQW_CATC = { seat: '#b0563e', bed: '#4a6fb0', table: '#8a5a33', tech: '#2f3540', kitchen: '#d8dce2', games: '#7a3fb0', light: '#ffd27a', decor: '#a08a6a', plant: '#3f8f3a', outdoor: '#5a9a48', holiday: '#d83a3a' };
  function hqwModel(id, lod) {
    const m = typeof hqModel === 'function' ? hqwCall(hqModel, id, lod | 0) : null; if (m && m.isObject3D) return m;
    const F = HQ_FBY[id] || { w: 1, d: 1, h: 1, c: 'decor' }, g = new THREE.Group(), h = Math.max(.08, F.h || .08) * HQC * .8;
    const mesh = new THREE.Mesh(hqwBoxGeo(F.w * HQC * .86, h, F.d * HQC * .86), hqwToon(HQW_CATC[F.c] || '#999999')); mesh.position.y = h / 2;
    if (F.at === 'wall') { mesh.position.y = 1.4 * HQC; mesh.position.z = -F.d * HQC * .4; mesh.scale.z = .2; }
    g.add(mesh); if (F.fn === 'light' || F.fn === 'neon') g.userData.glow = [mesh]; return g;
  }
  const HQW_FXC = { generator: '#c8a23a', storage_rack: '#7d8590', planter: '#8a5a33', server_rack: '#2a2d34', vault_door: '#6a7078', plinth: '#d8d4cc', fuse_box: '#5a6068', pipes: '#8a6a4a', skylight: '#bfe6ff', rubble: '#8a857c', weeds: '#6f8a3a', junk_pile: '#6a5a4a',
    telescope: '#e6e8ee', helicopter: '#3a4a3a', court: '#c99358', pool_water: '#4aa8e0', paint_station: '#d8402e', radio_mast: '#8a9099', car_lift: '#e0b030', turntable: '#2a2d34', scaffold: '#c8a23a', dust: '#d8cfc0', crate: '#8a5a33', cone: '#ff7a1a', tarp: '#2f6fb0', toolbox: '#d8402e', hammer: '#6a5a4a', plank: '#b07a45' };
  function hqwFix(kind, o) {
    const m = typeof hqFixture === 'function' ? hqwCall(hqFixture, kind, o) : null; if (m && m.isObject3D) return m;
    const flat = kind === 'court' || kind === 'pool_water' || kind === 'skylight' || kind === 'weeds' || kind === 'rubble', g = new THREE.Group(), h = (flat ? .06 : o.h || 1.3) * HQC;
    const mesh = new THREE.Mesh(hqwBoxGeo(Math.max(.3, o.w || 1) * HQC * .9, h, Math.max(.3, o.d || 1) * HQC * .9), hqwToon(HQW_FXC[kind] || '#888888')); mesh.position.y = h / 2; g.add(mesh); return g;
  }
  function hqwProp(kind) { const m = typeof hqProp === 'function' ? hqwCall(hqProp, kind) : null; return m && m.isObject3D ? m : hqwFix(kind, { w: kind === 'scaffold' ? 3 : 1, d: 1, h: kind === 'scaffold' ? 4 : 1 }); }
  // bake many models into one geometry per material per 16-cell tile; animated models stay live objects
  function hqwMergeGeo(parts, mat) {
    let n = 0; for (const [g] of parts) n += g.index ? g.index.count : g.attributes.position.count; if (!n) return null;
    const vc = !!mat.vertexColors, uv = !!(mat.map || mat.alphaMap), P = new Float32Array(n * 3), N = new Float32Array(n * 3), Cc = vc ? new Float32Array(n * 3) : null, U = uv ? new Float32Array(n * 2) : null, nm = new THREE.Matrix3();
    let o = 0;
    for (const [g, m] of parts) {
      const pA = g.attributes.position, nA = g.attributes.normal, cA = g.attributes.color, uA = g.attributes.uv, idx = g.index ? g.index.array : null, cnt = idx ? idx.length : pA.count, e = m.elements;
      nm.getNormalMatrix(m); const q = nm.elements, il = pA.isInterleavedBufferAttribute || (nA && nA.isInterleavedBufferAttribute);
      for (let i = 0; i < cnt; i++, o++) {
        const v = idx ? idx[i] : i, x = il ? pA.getX(v) : pA.array[v * 3], y = il ? pA.getY(v) : pA.array[v * 3 + 1], z = il ? pA.getZ(v) : pA.array[v * 3 + 2];
        P[o * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[o * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[o * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (nA) { const a = nA.getX(v), b = nA.getY(v), c = nA.getZ(v); let nx = q[0] * a + q[3] * b + q[6] * c, ny = q[1] * a + q[4] * b + q[7] * c, nz = q[2] * a + q[5] * b + q[8] * c; const l = Math.hypot(nx, ny, nz) || 1; N[o * 3] = nx / l; N[o * 3 + 1] = ny / l; N[o * 3 + 2] = nz / l; } else N[o * 3 + 1] = 1;
        if (Cc) { if (cA) { Cc[o * 3] = cA.getX(v); Cc[o * 3 + 1] = cA.getY(v); Cc[o * 3 + 2] = cA.getZ(v); } else Cc[o * 3] = Cc[o * 3 + 1] = Cc[o * 3 + 2] = 1; }
        if (U && uA) { U[o * 2] = uA.getX(v); U[o * 2 + 1] = uA.getY(v); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (Cc) geo.setAttribute('color', new THREE.BufferAttribute(Cc, 3)); if (U) geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.computeBoundingSphere(); return geo;
  }
  const hqwVis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  class HQM {
    constructor() { this.t = new Map(); this.live = []; }
    add(obj, still) {
      const ud = obj.userData || {};
      if (!still && (ud.anim || (ud.spin && ud.spin.length))) { this.live.push(obj); return obj; }
      obj.updateMatrixWorld(true);
      const glow = new Set(ud.glow || []), tk = Math.floor(obj.position.x / 320) + ',' + Math.floor(obj.position.z / 320) + ',' + Math.round(obj.position.y / HQ_FH);
      let T = this.t.get(tk); if (!T) this.t.set(tk, T = new Map());
      obj.traverse(m => {
        if (!m.isMesh || m.isInstancedMesh || !m.geometry || !m.geometry.attributes.position || Array.isArray(m.material) || !hqwVis(m)) return;
        const gl = glow.has(m) || !!(m.userData && m.userData.glow === true), k = m.material.uuid + (gl ? 'g' : '');
        let e = T.get(k); if (!e) T.set(k, e = { mat: m.material, glow: gl, parts: [] }); e.parts.push([m.geometry, m.matrixWorld.clone()]);
      });
      return obj;
    }
    out(group, live) {
      for (const T of this.t.values()) for (const e of T.values()) {
        const geo = hqwMergeGeo(e.parts, e.mat); if (!geo) continue;
        const mesh = new THREE.Mesh(geo, e.mat); mesh.userData.hqMerged = 1; if (e.mat.transparent) mesh.renderOrder = 2;
        if (e.glow) mesh.userData.glowSrc = e.mat; group.add(mesh);
      }
      for (const o of this.live) { group.add(o); live.push(o); }
      this.t.clear(); this.live = [];
    }
  }
  // the night look of a glowing part: the same colour, unlit
  function hqwGlowMat(m) { let g = HQW.gmat.get(m); if (!g) { g = basic(m.color ? m.color.clone().multiplyScalar(1.25) : 0xffe9a0, { vertexColors: !!m.vertexColors, map: m.map || null, transparent: !!m.transparent, opacity: m.opacity }); HQW.gmat.set(m, g); } return g; }
  const hqwFront = r => [[0, 1], [1, 0], [0, -1], [-1, 0]][r & 3];
  // an axis-aligned box in a piece's own frame (u along it, v toward its front) on the cell grid
  function hqwLocBox(B, k, cx, cz, r, u0, u1, v0, v1, y0, y1, c) {
    const f = hqwFront(r), a = f[1] !== 0 ? [1, 0] : [0, 1], p = [[u0, v0], [u1, v1]].map(([u, v]) => [cx + a[0] * u + f[0] * v, cz + a[1] * u + f[1] * v]);
    B.box(k, Math.min(p[0][0], p[1][0]), y0, Math.min(p[0][1], p[1][1]), Math.max(p[0][0], p[1][0]), y1, Math.max(p[0][1], p[1][1]), c);
  }
  // trophy places: shelves (2 per cell per level, 3 levels) and plinths, museum first for the legendary ones
  function hqwTrophySpots(L) {
    const out = { trophy: [], museum: [] };
    for (const q of L.fx) {
      if (q.k !== 'tshelf' && q.k !== 'plinth') continue; const room = hqLayRoom(L, q.x, q.z, q.f), lst = out[room === 'museum' ? 'museum' : 'trophy'], y = q.f * HQ_FH;
      const cx = (q.x + q.w / 2) * HQC, cz = (q.z + q.d / 2) * HQC, f = hqwFront(q.r), a = f[1] !== 0 ? [1, 0] : [0, 1];
      if (q.k === 'plinth') { lst.push({ f: q.f, x: cx, y: y + 25, z: cz, a: Math.atan2(f[0], f[1]), big: 1 }); continue; }
      const n = q.r % 2 ? q.d : q.w, Lh = n * HQC / 2;
      for (const hy of [50.5, 34.5, 18.5]) for (let i = 0; i < n * 1.5; i++) { const u = -Lh + (i + .5) * (2 * Lh / (n * 1.5)); lst.push({ f: q.f, x: cx + a[0] * u - f[0] * 1, y: y + hy, z: cz + a[1] * u - f[1] * 1, a: Math.atan2(f[0], f[1]) }); }
    }
    return out;
  }
  function hqwTrophyList() {
    const l = typeof hqTrophies === 'function' ? hqwCall(hqTrophies) || [] : (HQW.testTroph || []), hid = hqwSave().troph || {};
    return l.filter(q => q && !hid[q.id]);
  }
  function hqwFixture(q, L, M, B, P, ST) {
    const C = HQC, y = q.f * HQ_FH, cx = (q.x + q.w / 2) * C, cz = (q.z + q.d / 2) * C, r = q.r & 3, sea = hqwSea(), S2 = hqwShapes(), room = hqLayRoom(L, q.x, q.z, q.f);
    const st = k => ST.push({ k, f: q.f, x: cx, z: cz, hw: Math.max(1, q.w) * C / 2, hd: Math.max(1, q.d) * C / 2, q });
    switch (q.k) {
      case 'hbulb': B.box('plain', cx - .5, y + 50, cz - .5, cx + .5, y + HQ_WH, cz + .5, '#222326'); B.box('lit', cx - 2.6, y + 45, cz - 2.6, cx + 2.6, y + 51, cz + 2.6, '#ffe7a0'); hqwPool(P, cx, y + .9, cz, 150, 'flick', '#ffd890'); return;
      case 'tool_board': { hqwLocBox(B, 'plank', cx, cz, r, -q.w * C / 2 + 2, q.w * C / 2 - 2, -10, -8, y + 22, y + 52, '#9a7a52'); for (let i = 0; i < 6; i++) hqwLocBox(B, 'plain', cx, cz, r, -q.w * C / 2 + 6 + i * 9, -q.w * C / 2 + 9 + i * 9, -8, -6, y + 28 + (i % 3) * 6, y + 42 + (i % 2) * 6, ['#c8402e', '#3a3f4a', '#e0b030'][i % 3]); return; }
      case 'tshelf': { const n = r % 2 ? q.d : q.w, Lh = n * C / 2, mus = room === 'museum', wc = mus ? '#2a2420' : '#6a4630', ec = mus ? '#d9aa44' : '#7d5538';
        hqwLocBox(B, mus ? 'plain' : 'plank', cx, cz, r, -Lh + 1, Lh - 1, -10, -8, y, y + 58, wc);
        for (const s of [-1, 1]) hqwLocBox(B, 'plain', cx, cz, r, s * Lh - (s > 0 ? 2 : 0), s * Lh + (s < 0 ? 2 : 0), -10, 7, y, y + 58, wc);
        for (const hy of [2, 17, 33, 49]) hqwLocBox(B, 'plain', cx, cz, r, -Lh + 1, Lh - 1, -10, 7, y + hy - 1.5, y + hy, ec);
        hqwPool(P, cx, y + .9, cz, 60, mus ? 'always' : 'night', '#ffe2a0'); return; }
      case 'plinth': { const mus = room === 'museum'; B.box(mus ? 'marble' : 'plain', cx - 8, y, cz - 8, cx + 8, y + 22, cz + 8, mus ? '#efece6' : '#3a3540', { top: mus ? '#d9aa44' : '#5a5260' }); B.box('plain', cx - 9, y + 22, cz - 9, cx + 9, y + 24, cz + 9, mus ? '#d9aa44' : '#8a7a6a');
        hqwPool(P, cx, y + .9, cz, 70, mus ? 'always' : 'night', '#fff0c8'); return; }
      case 'radio_desk': { const Lh = (r % 2 ? q.d : q.w) * C / 2; hqwLocBox(B, 'plain', cx, cz, r, -Lh + 2, Lh - 2, -9, 8, y, y + 22, '#4a4f58');
        for (let i = 0; i < 3; i++) { hqwLocBox(B, 'plain', cx, cz, r, -Lh + 6 + i * 18, -Lh + 20 + i * 18, -9, 0, y + 22, y + 34, '#2a2d34'); hqwLocBox(B, 'lit', cx, cz, r, -Lh + 8 + i * 18, -Lh + 18 + i * 18, 0, .6, y + 26, y + 31, ['#5fe08a', '#ffb14a', '#4da3ff'][i]); }
        st('radio'); hqwPool(P, cx, y + .9, cz, 80, 'always', '#5fe08a'); return; }
      case 'string_lights': { const n = q.w * 2; B.box('plain', q.x * C, y + 38, cz - .3, (q.x + q.w) * C, y + 38.6, cz + .3, '#2a2a2a');
        for (let i = 0; i < n; i++) { const x = q.x * C + (i + .5) * C / 2, sag = Math.sin((i + .5) / n * Math.PI) * 6; B.box('lit', x - 1.4, y + 34 - sag, cz - 1.4, x + 1.4, y + 37 - sag, cz + 1.4, ['#ffd23f', '#ff5a5a', '#5fe08a', '#4da3ff'][i % 4]); if (i % 4 === 0) hqwPool(P, x, y + .9, cz + 14, 70, 'night', '#ffd890'); }
        for (const x of [q.x * C, (q.x + q.w) * C]) B.box('plain', x - 1, y, cz - 1, x + 1, y + 40, cz + 1, '#3a3f48'); return; }
      case 'hpad': { const x0 = q.x * C, z0 = q.z * C, x1 = (q.x + q.w) * C, z1 = (q.z + q.d) * C, rr = Math.min(x1 - x0, z1 - z0) * .42;
        B.box('plain', x0, y, z0, x1, y + 1.2, z1, '#3d4048', { f: 't' }); B.geo('plain', S2.torus, M4(cx, y + 1.3, cz, Math.PI / 2, 0, 0, rr, rr, .6), '#ffd23f');
        const s = rr * .45; B.box('plain', cx - s, y + 1.2, cz - s * .9, cx - s * .6, y + 2, cz + s * .9, '#f4f4f4'); B.box('plain', cx + s * .6, y + 1.2, cz - s * .9, cx + s, y + 2, cz + s * .9, '#f4f4f4'); B.box('plain', cx - s * .6, y + 1.2, cz - s * .14, cx + s * .6, y + 2, cz + s * .14, '#f4f4f4');
        for (const [a, b] of [[x0 + 6, z0 + 6], [x1 - 6, z0 + 6], [x0 + 6, z1 - 6], [x1 - 6, z1 - 6]]) { B.box('lit', a - 2, y + 1, b - 2, a + 2, y + 4, b + 2, '#5fe08a'); hqwPool(P, a, y + 1.4, b, 50, 'night', '#5fe08a'); }
        return; }
      case 'dome': { const R2 = q.w * C / 2 + 5; B.geo('plain', S2.dome, M4(cx, y + HQ_FH, cz, 0, 0, 0, R2, R2 * .82, R2), sea.b === 'winter' ? '#f4f8fc' : '#dfe3ea'); B.box('plain', cx - 8, y + HQ_FH + R2 * .3, cz - R2 * .2, cx + 8, y + HQ_FH + R2 * .83, cz + R2 * .55, '#2a2d38'); return; }
      case 'car_lift': { const s = L.slots[q.o.slot || 0]; if (!s || s.f !== q.f) return; const sx = s.x * C, sz = s.z * C;
        for (const [a, b] of [[sx + 3, sz + 18], [sx + s.w * C - 7, sz + 18], [sx + 3, sz + s.d * C - 22], [sx + s.w * C - 7, sz + s.d * C - 22]]) B.box('plain', a, y, b, a + 4, y + 30, b + 4, '#e0b030');
        B.box('plain', sx + 7, y + 3, sz + 20, sx + s.w * C - 7, y + 5, sz + s.d * C - 20, '#3a3d44'); return; }
    }
    const w = r % 2 ? q.d : q.w, d = r % 2 ? q.w : q.d, m = hqwFix(q.k, { w, d, broken: !!q.o.broken, h: q.o.h });
    m.position.set(cx, y, cz); m.rotation.y = r * Math.PI / 2; M.add(m);
    if (q.k === 'storage_rack' && typeof hqMatModel === 'function') {
      const mats = Object.entries(hqwSave().mats || {}).filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]), f2 = hqwFront(r), a2 = f2[1] !== 0 ? [1, 0] : [0, 1], n = Math.min(mats.length, Math.max(1, w > d ? w : d) - (room === 'storage' ? 0 : 1), 3);
      for (let i = 0; i < n; i++) { const pm = hqwCall(hqMatModel, mats[(i + q.x + q.z) % mats.length][0]); if (!pm) continue; const u = ((i + .5) / n - .5) * Math.max(w, d) * C * .8; pm.position.set(cx + a2[0] * u + f2[0] * 12, y, cz + a2[1] * u + f2[1] * 12); M.add(pm); }
    }
    if (q.k === 'generator') { hqwPool(P, cx, y + .9, cz, 90, 'always', '#ffb14a'); st('generator'); }
    else if (q.k === 'server_rack') { hqwPool(P, cx, y + .9, cz, 60, 'always', '#5fe08a'); st('server'); }
    else if (q.k === 'radio_mast') hqwPool(P, cx, y + .9, cz, 60, 'night', '#ff3a3a');
    else if (q.k === 'vault_door') { st('vault'); hqwPool(P, cx, y + .9, cz, 70, 'always', '#9fd0ff'); }
    else if (['paint_station', 'storage_rack', 'planter', 'telescope', 'helicopter', 'court', 'pool_water'].includes(q.k)) st(q.k);
  }

  /* ---------- the outside: ground, street, skyline, perimeter, towers, trees, lamps, season decorations ---------- */
  function hqwTree(B, x, z, kind, s, sea, R, bare) {
    const S2 = hqwShapes(), w = sea.b === 'winter';
    if (kind === 'pine') {
      B.geo('plain', S2.cyl6, M4(x, 7 * s, z, 0, 0, 0, 3 * s, 14 * s, 3 * s), '#5a3e2a');
      B.geo('plain', S2.cone, M4(x, 26 * s, z, 0, R() * 3, 0, 17 * s, 30 * s, 17 * s), w ? '#d8e6ee' : '#2f6a3c'); B.geo('plain', S2.cone, M4(x, 42 * s, z, 0, R() * 3, 0, 12 * s, 22 * s, 12 * s), w ? '#f4f8fc' : '#3a7d46');
      return;
    }
    B.geo('plain', S2.cyl6, M4(x, 14 * s, z, 0, R() * 3, 0, 3.2 * s, 28 * s, 3.2 * s), '#6b4a32');
    if (bare || w) { for (let k = 0; k < 4; k++) { const a = k * 1.6 + R(); B.geo('plain', S2.cyl6, M4(x + Math.cos(a) * 6 * s, 30 * s, z + Math.sin(a) * 6 * s, Math.sin(a) * .7, 0, -Math.cos(a) * .7, 1.2 * s, 16 * s, 1.2 * s), '#5d4330'); } if (w && !bare) B.geo('plain', S2.ico, M4(x, 29 * s, z, 0, 0, 0, 6 * s, 2 * s, 6 * s), '#f4f8fc'); return; }
    const L2 = sea.b === 'fall' ? ['#e0762a', '#c8402a', '#e8b030', '#d0602a'][R() * 4 | 0] : sea.b === 'spring' ? (R() < .5 ? '#ffb7d5' : '#86d45e') : '#3f9a3a', k2 = sea.b === 'summer' ? 1.15 : 1;
    B.geo('plain', S2.ico1, M4(x, 36 * s, z, 0, R() * 3, 0, 17 * s * k2, 15 * s * k2, 17 * s * k2), L2);
    B.geo('plain', S2.ico1, M4(x - 4 * s, 48 * s, z - 3 * s, 0, R() * 3, 0, 11 * s * k2, 10 * s * k2, 11 * s * k2), hqwMix(L2, '#ffffff', sea.b === 'spring' ? .25 : .12));
  }
  function hqwOutside(L, B, M, P, SH) {
    const C = HQC, p = L.plot, sea = hqwSea(), t = L.t, R = mulberry(911 + t * 31), S2 = hqwShapes(), win = sea.b === 'winter';
    const x0 = p.x * C, z0 = p.z * C, x1 = (p.x + p.w) * C, z1 = (p.z + p.d) * C, onPath = (x, z) => L.paths.some(r => x >= r[0] && x < r[0] + r[2] && z >= r[1] && z < r[1] + r[3]);
    const slotAt = (x, z) => L.slots.some(s => s.f === 0 && x >= s.x - 1 && x < s.x + s.w + 1 && z >= s.z - 1 && z < s.z + s.d + 1), free = (x, z) => hqLayRoom(L, x, z, 0) === 'yard' && !onPath(x, z) && !slotAt(x, z);
    HQW.trees = [];
    B.box('grass', -4200, -4, -4200, 4200, -2, 4200, win ? '#dde5eb' : t <= 2 ? '#8d8268' : '#918b72', { f: 't' });
    B.box('grass', x0, -2, z0, x1, 0, z1, hqwGrass(t, sea), { f: 't' });
    for (const r of L.paths) B.box(t <= 2 ? 'crack' : t >= 6 ? 'stone' : 'asphalt', r[0] * C, 0, r[1] * C, (r[0] + r[2]) * C, .9, (r[1] + r[3]) * C, t <= 2 ? '#8a877f' : t >= 6 ? '#cdc6b8' : '#77777c', { f: 't' });
    // the street, its kerbs and lamps, wrecks left in the road
    const s0 = z1 + 30, s1 = s0 + 130, W0 = x0 - 1800, W1 = x1 + 1800;
    B.box('fleck', W0, -2, z1 + 2, W1, 2.5, s0, win ? '#dfe5ea' : '#a9a59c', { f: 'ts' }); B.box('asphalt', W0, -2, s0, W1, .4, s1, win ? '#4f5258' : '#55585f', { f: 't' });
    for (let x = W0; x < W1; x += 90) B.box('plain', x, .4, s0 + 63, x + 44, .7, s0 + 67, '#e3cd5e', { f: 't' });
    B.box('fleck', W0, -2, s1, W1, 2.5, s1 + 40, win ? '#dfe5ea' : '#a9a59c', { f: 'tn' });
    for (let x = x0 - 700, i = 0; x < x1 + 700; x += 280, i++) {
      const lz = z1 + 16, broken = t <= 2 && i % 2; B.geo('plain', S2.cyl, M4(x, 55, lz, broken ? .18 : 0, 0, 0, 1.8, 110, 1.8), '#4a4f58'); B.box('plain', x - 1, 106, lz, x + 1, 109, lz + 24, '#4a4f58');
      B.box(broken ? 'plain' : 'lit', x - 4, 102, lz + 20, x + 4, 106, lz + 30, broken ? '#3a3a3a' : '#ffe9b0'); if (!broken) hqwPool(P, x, 1.2, lz + 40, 230, 'night', '#ffdca0');
    }
    if (typeof CV !== 'undefined' && CV && CV.geo) for (let i = 0; i < 3; i++) {
      const ty = ['sedan', 'pickup', 'van'][i], G = CV.geo[ty]; if (!G) continue; const x = (i === 1 ? x1 + 220 : x0 - 160 - i * 380), z = s0 + 30 + i * 22, a = R() * 6;
      B.geo('plain', G.paint, M4(x, -1, z, .03, a, .06), ['#6a4a38', '#5a5f66', '#7a6a4a'][i]); B.geo('plain', G.trim, M4(x, -1, z, .03, a, .06), '#2b2826'); SH.push({ x, z, y: .5, sx: 80, sz: 46, a: -a });
      if (win) B.box('plain', x - 18, 23, z - 9, x + 10, 26, z + 9, '#f4f8fc');
    }
    // ruins on the skyline: the dead city round the property
    const RC = ['#8a8178', '#7d7f86', '#93877a', '#6f7378', '#8c7c6c'];
    for (let i = 0; i < 44; i++) {
      const side = i % 4, w = 120 + R() * 260, d = 100 + R() * 200, h = 70 + R() * 250; let cx, cz;
      if (side === 0) { cx = x0 - 300 + R() * (x1 - x0 + 600); cz = z0 - 260 - R() * 900; } else if (side === 1) { cx = x0 - 300 - R() * 900; cz = z0 + R() * (s1 - z0 + 500); }
      else if (side === 2) { cx = x1 + 300 + R() * 900; cz = z0 + R() * (s1 - z0 + 500); } else { cx = x0 - 700 + R() * (x1 - x0 + 1400); cz = s1 + 240 + R() * 700; }
      const c = RC[i % 5], top = win ? '#eef3f7' : hqwMix(c, '#000000', .25);
      B.box('brick', cx - w / 2, -2, cz - d / 2, cx + w / 2, h, cz + d / 2, c, { top });
      if (R() < .6) { const w2 = w * (.3 + R() * .4); B.box('brick', cx - w / 2, h, cz - d / 2, cx - w / 2 + w2, h + 20 + R() * 50, cz + d / 2 - R() * d * .4, c, { top }); }
      for (let fl = 30; fl < h - 15; fl += 34) B.box('plain', cx - w / 2 + 8, fl, cz + d / 2, cx + w / 2 - 8, fl + 12, cz + d / 2 + 1, '#2c2e33', { f: 's' });
    }
    // the perimeter: a broken fence at first, a fortress wall at the end
    const kind = L.wall || 'broken', gate = x => L.gates.some(g => x >= g.x && x < g.x + g.w), Hh = { broken: 34, fence: 38, sandbag: 30, steel: 60, concrete: 72, fortress: 104 }[kind];
    const runs = []; // [x0, z0, x1, z1] in units, axis aligned
    runs.push([x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1]);
    for (let x = p.x, s = null; x <= p.x + p.w; x++) { const g = x === p.x + p.w || gate(x); if (!g && s === null) s = x; if (g && s !== null) { runs.push([s * C, z1, x * C, z1]); s = null; } }
    const lights = (seaF() === 'christmas' ? ['#ff3b3b', '#3fd06a', '#ffd23f', '#4da3ff'] : seaF() === 'halloween' ? ['#ff7a1a', '#a35cff'] : null);
    for (const [ax, az, bx, bz] of runs) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 40)), ux = (bx - ax) / len, uz = (bz - az) / len, th = { broken: 2, fence: 2, sandbag: 12, steel: 4, concrete: 10, fortress: 18 }[kind];
      const box = (u0, u1, y0, y1, k, c, w2 = th, top) => { const xa = ax + ux * u0, za = az + uz * u0, xb = ax + ux * u1, zb = az + uz * u1; B.box(k, Math.min(xa, xb) - (uz ? w2 / 2 : 0), y0, Math.min(za, zb) - (ux ? w2 / 2 : 0), Math.max(xa, xb) + (uz ? w2 / 2 : 0), y1, Math.max(za, zb) + (ux ? w2 / 2 : 0), c, top ? { top } : undefined); };
      for (let i = 0; i < n; i++) {
        const u0 = i * len / n, u1 = (i + 1) * len / n, h = hqwHash(ax + i * 13, az + bz), px = ax + ux * u0, pz = az + uz * u0;
        if (kind === 'broken' || kind === 'fence') {
          const lean = kind === 'broken' && h < .3 ? .25 : 0; B.geo('plain', S2.cyl6, M4(px, Hh / 2, pz, lean * uz, 0, -lean * ux, 1.6, Hh, 1.6), '#7d8288');
          if (kind === 'fence' || h > .28) box(u0, u1, 2, kind === 'broken' && h > .8 ? 18 : Hh - 2, 'chain', '#a8b0b8', 1);
          box(u0, u1, Hh - 2, Hh, 'plain', '#7d8288', 1.6); if (kind === 'fence') box(u0, u1, Hh + 3, Hh + 4, 'plain', '#2a2d33', .8);
        } else if (kind === 'sandbag') {
          for (let k = 0; k < 3; k++) box(u0 + (k % 2) * 8, u1 - ((k + 1) % 2) * 8, k * 9, k * 9 + 9, 'plain', k % 2 ? '#a89a74' : '#9a8c66', 12 - k * 2);
          if (h < .5) box(u0, u1, 0, 44, 'corr', '#8a5a3c', 1.5);
        } else if (kind === 'steel') { box(u0, u1, 0, Hh, 'corr', '#7d8590', 3); if (i % 2 === 0) box(u0, u0 + 5, 0, Hh + 4, 'plain', '#3a3f48', 6); box(u0, u1, Hh + 4, Hh + 5, 'plain', '#2a2d33', .8); }
        else if (kind === 'concrete') { box(u0, u1, 0, Hh, 'plain', '#b4afa4', 10, '#8f8b82'); if (i % 4 === 0) { box(u0 - 6, u0 + 6, 0, Hh + 8, 'plain', '#9a958a', 16); if (t >= 7) { B.box('lit', px - 3, Hh + 8, pz - 3, px + 3, Hh + 13, pz + 3, '#fff2cc'); hqwPool(P, px, 1, pz, 120, 'night', '#ffe2a8'); } } }
        else { box(u0, u1, 0, Hh, 'stone', '#8f8a80', 18, '#7a756c'); for (let k = 0; k < 2; k++) box(u0 + k * len / n / 2 + 2, u0 + k * len / n / 2 + 12, Hh, Hh + 14, 'stone', '#8f8a80', 18); if (i % 3 === 0) { B.box('lit', px - 3, Hh + 14, pz - 3, px + 3, Hh + 20, pz + 3, '#fff2cc'); hqwPool(P, px, 1, pz, 150, 'night', '#ffe2a8'); } }
        if (lights) for (let k = 0; k < 2; k++) { const u = u0 + (k + .5) * (u1 - u0) / 2, lx = ax + ux * u, lz = az + uz * u; B.box('lit', lx - 1.6, Hh + 1, lz - 1.6, lx + 1.6, Hh + 4, lz + 1.6, lights[(i * 2 + k) % lights.length]); }
      }
    }
    for (const g of L.gates) {   // gate posts and the open gate leaves
      const gx0 = g.x * C, gx1 = (g.x + g.w) * C, ph = Hh + (kind === 'fortress' ? 30 : 12), pw = kind === 'fortress' ? 30 : kind === 'concrete' ? 16 : 6, pc = kind === 'fortress' ? '#857f75' : kind === 'concrete' ? '#9a958a' : '#5d626d';
      for (const x of [gx0, gx1]) B.box(kind === 'fortress' ? 'stone' : 'plain', x - pw / 2, 0, z1 - pw / 2, x + pw / 2, ph, z1 + pw / 2, pc);
      if (kind === 'fortress') B.box('stone', gx0 - 15, ph - 26, z1 - 15, gx1 + 15, ph, z1 + 15, '#7a756c');
      else for (const [x, s] of [[gx0, 1], [gx1, -1]]) B.box(kind === 'steel' || kind === 'concrete' ? 'corr' : 'chain', Math.min(x + s * 3, x + s * 3), 2, z1 - Math.min(48, (gx1 - gx0) / 2), x + s * 4, Hh - 4, z1, kind === 'sandbag' || kind === 'broken' ? '#a8b0b8' : '#6d7582');
      if (t >= 3) for (const x of [gx0, gx1]) { B.box('lit', x - 3, ph, z1 - 3, x + 3, ph + 6, z1 + 3, '#fff0c0'); hqwPool(P, x, 1.2, z1 - 20, 130, 'night', '#ffe2a8'); }
    }
    // guard towers at the corners (and by the gate on the last tier)
    const tw = [[x0 + 32, z1 - 32], [x1 - 32, z1 - 32], [x0 + 32, z0 + 32], [x1 - 32, z0 + 32]]; const g0 = L.gates[0]; if (g0) tw.push([g0.x * C - 60, z1 - 32], [(g0.x + g0.w) * C + 60, z1 - 32]);
    for (let i = 0; i < Math.min(L.towers, tw.length); i++) {
      const [tx, tz] = tw[i], big = t >= 9; HQW.trees.push({ x: tx, z: tz, cx: Math.floor(tx / C), cz: Math.floor(tz / C), r: 22 });
      if (big) { B.geo('stone', S2.cyl, M4(tx, 80, tz, 0, 0, 0, 26, 160, 26), '#8f8a80'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; B.box('stone', tx + Math.cos(a) * 24 - 5, 160, tz + Math.sin(a) * 24 - 5, tx + Math.cos(a) * 24 + 5, 172, tz + Math.sin(a) * 24 + 5, '#8f8a80'); } }
      else { for (const [a, b] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) B.box('plain', tx + a - 2.5, 0, tz + b - 2.5, tx + a + 2.5, 110, tz + b + 2.5, '#5d5248'); B.box('plain', tx - 18, 60, tz - 18, tx + 18, 63, tz + 18, '#5d5248'); B.box(t >= 6 ? 'plate' : 'plank', tx - 24, 108, tz - 24, tx + 24, 132, tz + 24, t >= 6 ? '#6d7582' : '#7a5a3a'); }
      B.geo('plain', S2.cone4, M4(tx, big ? 190 : 146, tz, 0, Math.PI / 4, 0, big ? 40 : 36, 26, big ? 40 : 36), win ? '#eef3f7' : big ? '#5a3a30' : '#4a3a30');
      B.box('lit', tx - 5, big ? 172 : 132, tz - 5, tx + 5, big ? 180 : 140, tz + 5, '#fff4c8'); hqwPool(P, tx + (tx < (x0 + x1) / 2 ? 90 : -90), 1.2, tz + (tz < (z0 + z1) / 2 ? 90 : -90), 220, 'night', '#fff0c0');
      SH.push({ x: tx, z: tz, y: .6, sx: 70, sz: 70, a: 0 });
    }
    // trees just inside the fence, and dead ones outside it
    const tpos = [];
    for (let x = p.x + 2; x < p.x + p.w - 2; x += 5 + (hqwHash(x, 3) * 4 | 0)) { tpos.push([x, p.z + 1]); if (!gate(x) && !gate(x - 2) && !gate(x + 2)) tpos.push([x, p.z + p.d - 2]); }
    for (let z = p.z + 4; z < p.z + p.d - 3; z += 6 + (hqwHash(z, 5) * 4 | 0)) tpos.push([p.x + 1, z], [p.x + p.w - 2, z]);
    for (const [cx, cz] of tpos) {
      if (!free(cx, cz) || tw.slice(0, L.towers).some(([a, b]) => Math.hypot(a - cx * C, b - cz * C) < 60)) continue;
      const x = (cx + .5) * C, z = (cz + .5) * C, kd = hqwHash(cx, cz) < .3 ? 'pine' : 'oak', s = .85 + hqwHash(cz, cx) * .4;
      hqwTree(B, x, z, kd, s, sea, R, t === 1 && hqwHash(cx * 3, cz) < .5); HQW.trees.push({ x, z, cx, cz, r: 6 }); SH.push({ x, z, y: .6, sx: 44 * s, sz: 44 * s, a: 0 });
    }
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rx = (x1 - x0) / 2 + 120 + R() * 160, rz = (z1 - z0) / 2 + 100 + R() * 120, x = (x0 + x1) / 2 + Math.cos(a) * rx, z = (z0 + z1) / 2 + Math.sin(a) * rz; if (z > z1 && z < s1 + 60) continue; hqwTree(B, x, z, 'oak', .9 + R() * .4, sea, R, R() < .6); }
    // the ground: weeds while abandoned, flowers in spring, leaf piles in the fall, snow drifts in winter
    const nG = t <= 2 ? 320 : 90;
    for (let i = 0; i < nG; i++) {
      const cx = p.x + R() * p.w, cz = p.z + R() * p.d; if (!free(Math.floor(cx), Math.floor(cz))) continue; const x = cx * C, z = cz * C;
      if (t <= 2) { const h = 6 + R() * 12; B.geo('plain', S2.cone4, M4(x, h / 2, z, 0, R() * 3, 0, 3 + R() * 3, h, 3 + R() * 3), win ? '#c8d0c4' : ['#6f8a3a', '#8a8a3a', '#5a7a34', '#7a6a3a'][i % 4]); }
      else if (sea.b === 'spring' || sea.b === 'summer') { if (hqwRoomNearEdge(L, cx, cz)) B.geo('plain', S2.ico, M4(x, 2, z, 0, 0, 0, 2.6, 2.6, 2.6), ['#ff7ab0', '#ffd23f', '#ffffff', '#a35cff', '#ff5a4a'][i % 5]); }
      else if (sea.b === 'fall') B.geo('plain', S2.sph, M4(x, 0, z, 0, R() * 3, 0, 8 + R() * 6, 2.5, 6 + R() * 5), ['#d8702a', '#c84a2a', '#e0a030'][i % 3]);
      else if (hqwRoomNearEdge(L, cx, cz)) B.geo('plain', S2.sph, M4(x, 0, z, 0, R() * 3, 0, 14 + R() * 8, 3, 9 + R() * 5), '#f6f9fc');
    }
    // season and holiday pieces in the corners of the yard (on the reserved edge strip)
    const fe = seaF(), cn = [[p.x + 2.5, p.z + p.d - 3], [p.x + p.w - 3.5, p.z + p.d - 3], [p.x + 2.5, p.z + 3], [p.x + p.w - 3.5, p.z + 3]];
    const deco = fe === 'christmas' ? ['xmas_tree', 'gift_pile', 'snowman'] : fe === 'halloween' ? ['jack_lantern', 'tombstone', 'scarecrow', 'pumpkins'] : sea.b === 'winter' ? ['snowman'] : sea.b === 'fall' ? ['pumpkins', 'scarecrow'] : sea.b === 'summer' ? ['umbrella', 'flamingo'] : ['flower_bed', 'bird_bath'];
    deco.forEach((id, i) => {
      const [cx, cz] = cn[i % 4]; if (!free(Math.floor(cx), Math.floor(cz))) return; const m = hqwModel(id, 0); m.position.set(cx * C, 0, cz * C); m.rotation.y = i * 1.3; M.add(m);
      if (id === 'xmas_tree' || id === 'jack_lantern') hqwPool(P, cx * C, 1, cz * C, 110, 'night', id === 'xmas_tree' ? '#ffd88a' : '#ff8a2a'); SH.push({ x: cx * C, z: cz * C, y: .6, sx: 30, sz: 30, a: 0 });
    });
    if (fe === 'halloween' && g0) for (const x of [g0.x - .8, g0.x + g0.w + .2]) { const m = hqwModel('jack_lantern', 0); m.position.set(x * C, 0, (p.z + p.d - 1.2) * C); M.add(m); hqwPool(P, x * C, 1, (p.z + p.d - 1.2) * C, 80, 'night', '#ff8a2a'); }
    hqwSign(L, M);
  }
  const hqwRoomNearEdge = (L, cx, cz) => { const p = L.plot; return cx < p.x + 4 || cz < p.z + 4 || cx > p.x + p.w - 4 || cz > p.z + p.d - 4; };
  // the name over the main garage door (a lit sign from tier 5)
  function hqwSign(L, M) {
    const d = L.doors.find(q => q.k === 'roll' && q.f === 0) || { x: 2, z: 10, w: 4 }, t = L.t, name = (HQ_TIERS[t - 1] || HQ_TIERS[0]).n.toUpperCase();
    const tex = canvasTex(512, 96, g => {
      g.fillStyle = t === 1 ? '#6a5240' : t >= 7 ? '#14161c' : '#2a2d35'; g.fillRect(0, 0, 512, 96);
      if (t >= 5) { g.strokeStyle = t >= 9 ? '#ffc531' : '#4dfcff'; g.lineWidth = 5; g.strokeRect(6, 6, 500, 84); }
      g.font = "52px 'Lilita One', 'Arial Black', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if (t === 1) { g.fillStyle = '#e8e0d0'; g.save(); g.translate(256, 50); g.rotate(-.03); g.fillText(name, 0, 0); g.restore(); }
      else { g.lineWidth = 8; g.strokeStyle = '#000'; g.strokeText(name, 256, 50); g.fillStyle = t >= 9 ? '#ffd86a' : t >= 5 ? '#bff8ff' : '#ffffff'; g.fillText(name, 256, 50); }
    });
    const mat = hqwCut(basic(0xffffff, { map: tex }), 'sign'), w = t === 1 ? 84 : 120, mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 96 / 512), mat);
    mesh.position.set((d.x + d.w / 2) * HQC, HQ_FH - 4 - w * 96 / 1024, d.z * HQC + 4.5); if (t === 1) mesh.rotation.z = .04;
    mesh.userData.hqOwn = 1; mesh.userData.hqOwnMat = 1; mesh.userData.sign = 1; HQW.signMat = mat; M.live.push(mesh);
  }

  /* ---------- furniture, trophies and cars of one floor ---------- */
  function hqwPlace(obj, o, fp, f) {
    obj.position.set((fp.x + fp.w / 2) * HQC, f * HQ_FH, (fp.z + fp.d / 2) * HQC); obj.rotation.y = fp.r * Math.PI / 2;
    if (fp.F.at === 'wall') { const d = hqwFront(fp.r); obj.position.x += d[0] * 3; obj.position.z += d[1] * 3; }
    return obj;
  }
  function hqwFurniture(L, f, M, P, SH, yard) {
    const lod = hqwQ() === 0 ? 1 : 0, sv = hqwSave(), tint = null;
    for (const o of sv.placed || []) {
      if ((o.f | 0) !== f || !L.floors.includes(f)) continue; const fp = hqwFoot(o); if (!fp) continue;
      const inYard = f === 0 && hqLayRoom(L, fp.x, fp.z, 0) === 'yard'; if (inYard !== !!yard) continue;
      const m = hqwModel(o.id, lod); hqwPlace(m, o, fp, f); m.userData.u = o.u; M.add(m);
      const F = fp.F, cx = (fp.x + fp.w / 2) * HQC, cz = (fp.z + fp.d / 2) * HQC, y = f * HQ_FH;
      if (F.fn === 'light') hqwPool(P, cx, y + 1, cz, 60 + F.h * 40, o.id === 'bulb' && L.t === 1 ? 'flick' : 'night', null, { tint: 1 });
      else if (F.fn === 'neon') hqwPool(P, cx + hqwFront(fp.r)[0] * 16, y + 1, cz + hqwFront(fp.r)[1] * 16, 90, 'neon', o.id === 'neon_skull' ? '#ff4df0' : o.id === 'neon_heart' ? '#ff4d6d' : '#4dfcff');
      else if (F.fn === 'fire') hqwPool(P, cx, y + 1, cz, 90, 'always', '#ff9a3a');
      else if (F.fn === 'arcade' || F.fn === 'tv') hqwPool(P, cx + hqwFront(fp.r)[0] * 18, y + 1, cz + hqwFront(fp.r)[1] * 18, 50, 'night', '#7ad8ff');
      if (F.at !== 'wall' && F.h > 0) SH.push({ x: cx, z: cz, y: y + .5, sx: fp.w * HQC + 10, sz: fp.d * HQC + 10, a: 0 });
    }
  }
  function hqwTrophies(L, f, M, TR) {
    const sp = hqwTrophySpots(L), list = hqwTrophyList(), leg = list.filter(q => (q.tier | 0) >= 3), rest = list.filter(q => (q.tier | 0) < 3), at = [];
    const mus = sp.museum.slice(), tro = sp.trophy.slice();
    for (const q of leg) { const s = mus.shift() || tro.shift(); if (s) at.push([q, s]); }
    for (const q of rest) { const s = tro.shift() || mus.shift(); if (s) at.push([q, s]); }
    for (const [q, s] of at) {
      if (s.f !== f) continue; let m = typeof hqTrophyModel === 'function' ? hqwCall(hqTrophyModel, q.kind || 'cup', q.tier | 0) : null;
      if (!m || !m.isObject3D) { m = new THREE.Group(); const c = ['#c8803a', '#cfd6de', '#ffcc33', '#bff3ff'][cl(q.tier | 0, 0, 3)], a = new THREE.Mesh(hqwBoxGeo(10, 3, 10), hqwToon('#2a2d34')), b = new THREE.Mesh(hqwBoxGeo(5, 9, 5), hqwToon(c)); a.position.y = 1.5; b.position.y = 7.5; m.add(a, b); }
      if (s.big) m.scale.setScalar(1.35); m.position.set(s.x, s.y, s.z); m.rotation.y = s.a; M.add(m); TR.push({ q, x: s.x, y: s.y, z: s.z, f: s.f });
    }
  }
  function hqwCarMats() {
    if (HQW.cm) return HQW.cm;
    const D = THREE.DoubleSide;
    return (HQW.cm = { paint: toon(0xffffff), trim: toon(0xffffff, { vertexColors: true }), mods: toon(0xffffff, { vertexColors: true }), mp: toon(0x4a4a4a, { side: D }), mt: toon(0x4a4a4a, { vertexColors: true, side: D }),
      beam: basic(0xfff2d0, { transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: D }) });
  }
  function hqwCars(L, f, grp, P, SH, CR) {
    if (typeof CV === 'undefined' || !CV || !CV.geo) return;
    const list = hqwCarList(), cm = hqwCarMats(), byT = new Map(), modParts = [], tmp = [], sea = hqwSea(), sel = (hqwSave().gar || {}).sel, veh = S && S.veh || { paint: {}, mods: {}, glow: {} };
    const gloss = hqwPK(hqwSurf('showroom', L.t).fl) === 'gloss', beams = new GB();
    L.slots.forEach((s, i) => {
      if (s.f !== f) return; const sx = s.x * HQC, sz = s.z * HQC, y = f * HQ_FH;
      if (s.k === 'turn') {   // a rotating platform under display lights
        const pf = hqwFix('turntable', { w: 6, d: 6 }); pf.position.set(sx + s.w * HQC / 2, y, sz + s.d * HQC / 2); pf.userData.turn = 1; CR.plat.push(pf); grp.add(pf);
        beams.geo(hqwShapes().cone, M4(sx + s.w * HQC / 2, y + 34, sz + s.d * HQC / 2, 0, 0, 0, 52, 68, 52), '#ffffff'); hqwPool(P, sx + s.w * HQC / 2, y + 1.5, sz + s.d * HQC / 2, 150, 'always', '#fff2d8');
      } else if (f >= 0 || i < list.length) { const lc = s.f < 0 ? '#e8e2d0' : '#e3cd5e'; for (const [a, b, c2, d2] of [[0, 0, .1, s.d], [s.w - .1, 0, s.w, s.d], [0, s.a === 2 ? 0 : s.d - .1, s.w, s.a === 2 ? .1 : s.d]]) tmp.push([sx + a * HQC, sz + b * HQC, sx + c2 * HQC, sz + d2 * HQC, lc]); }
      if (i >= list.length) return; const type = list[i], d = CARS[type], G = CV.geo[type]; if (!d || !G) return;
      const c = hqwSlotCar(s, type), paint = veh.paint && veh.paint[type] || d.cols[0], mods = (veh.mods && veh.mods[type] || []).filter(m => m !== 'glow'), out = f === 0 && hqLayRoom(L, s.x, s.z, 0) === 'yard';
      const e = { c, type, d, G, paint, i, s, turn: s.k === 'turn' }; let a = byT.get(type); if (!a) byT.set(type, a = []); a.push(e); CR.list.push(e);
      const pd = typeof PAINTS !== 'undefined' ? PAINTS.find(q => q.c === paint) : null, design = pd && pd.dz;
      if (mods.length || design || (out && sea.b === 'winter')) {
        const Tm = new GB(); for (const id of mods) carMod(Tm, d, id, G.roofY, G.lift || 0); if (design && typeof seaDesign === 'function') hqwCall(seaDesign, Tm, d, design, G.lift || 0, type);
        if (out && sea.b === 'winter') { const hw = d.wid / 2; Tm.box(-d.len * .3, (d.box ? 37 : G.roofY + 2.5) + (G.lift || 0) * 0, -hw * .8, d.len * .13, (d.box ? 40 : G.roofY + 5), hw * .8, '#f4f8fc'); Tm.box(d.len * .18, 14.5, -hw * .8, d.len * .48, 16, hw * .8, '#f4f8fc'); }
        if (Tm.p.length) { const g = Tm.build(); if (e.turn) { const mm = new THREE.Mesh(g, cm.mods); mm.userData.hqOwn = 1; grp.add(mm); e.modMesh = mm; } else { tmp.push(g); modParts.push([g, new THREE.Matrix4().compose(new THREE.Vector3(c.x, c.y, c.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, c.ry, 0)), new THREE.Vector3(1, 1, 1))]); } }
      }
      const gl = veh.mods && (veh.mods[type] || []).includes('glow'); if (gl) hqwPool(P, c.x, c.y + 1.4, c.z, 120, 'always', (veh.glow && veh.glow[type]) || '#4dfcff', { sx: d.len + 46, sz: d.wid + 40, ry: c.ry });
      if (type === sel) hqwPool(P, c.x, c.y + 1.6, c.z, 130, 'always', '#ffd23f', { sx: d.len + 60, sz: d.wid + 54, ry: c.ry });
      SH.push({ x: c.x, z: c.z, y: c.y + .6, sx: d.len + 18, sz: d.wid + 14, a: -c.ry, car: e });
    });
    const lines = new HQB(); for (const q of tmp) if (Array.isArray(q)) lines.box('plain', q[0], f * HQ_FH, q[1], q[2], f * HQ_FH + .6, q[3], q[4], { f: 't' }); lines.out(grp);
    if (beams.p.length) { const m = new THREE.Mesh(beams.build(), cm.beam); m.userData.hqOwn = 1; m.renderOrder = 3; grp.add(m); }
    if (modParts.length) { const g = hqwMergeGeo(modParts, cm.mods), m = new THREE.Mesh(g, cm.mods); m.userData.hqOwn = 1; grp.add(m); }
    for (const q of tmp) if (!Array.isArray(q)) q.dispose();
    const mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    for (const [type, arr] of byT) {
      const G = arr[0].G, d = arr[0].d, n = arr.length, mk = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.hqIM = 1; grp.add(m); return m; };
      const pm = mk(G.paint, cm.paint), tm = mk(G.trim, cm.trim), om = mk(G.paint, CV.ol); pm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      const mir = arr.some(e => e.turn) && gloss ? [mk(G.paint, cm.mp), mk(G.trim, cm.mt)] : null; if (mir) { mir[0].instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); }
      const T = { pm, tm, om, mir, d };
      arr.forEach((e, j) => { e.T = T; e.j = j; pm.setColorAt(j, col(e.paint)); if (mir) mir[0].setColorAt(j, col(e.paint)); hqwCarPose(e, e.c.ry, mtx, q4, v1, v2); });
    }
  }
  // put one car's instances (and its reflection and mods) at its slot, turned to ry
  function hqwCarPose(e, ry, mtx, q4, v1, v2) {
    const T = e.T, c = e.c, d = T.d; q4.setFromAxisAngle(v2.set(0, 1, 0), ry);
    mtx.compose(v1.set(c.x, c.y, c.z), q4, v2.set(1, 1, 1)); T.pm.setMatrixAt(e.j, mtx); T.tm.setMatrixAt(e.j, mtx);
    if (e.modMesh) { e.modMesh.position.set(c.x, c.y, c.z); e.modMesh.rotation.y = ry; }
    mtx.compose(v1.set(c.x, c.y - .6, c.z), q4, v2.set(1 + 2.2 / d.len, 1 + 2.2 / 24, 1 + 2.2 / d.wid)); T.om.setMatrixAt(e.j, mtx);
    if (T.mir) { mtx.compose(v1.set(c.x, 2 * (e.s.f * HQ_FH) - c.y, c.z), q4, v2.set(1, -1, 1)); if (!e.turn) mtx.makeScale(0, 0, 0); T.mir[0].setMatrixAt(e.j, mtx); T.mir[1].setMatrixAt(e.j, mtx); T.mir[0].instanceMatrix.needsUpdate = T.mir[1].instanceMatrix.needsUpdate = true; }
    T.pm.instanceMatrix.needsUpdate = T.tm.instanceMatrix.needsUpdate = T.om.instanceMatrix.needsUpdate = true;
  }

  /* ---------- light pools, blob shadows, weather particles, stars ---------- */
  const HQW_MAXP = 900, HQW_MAXS = 700, HQW_MAXQ = 260;
  function hqwInstanced() {
    const mk = (geo, mat, n, order) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.renderOrder = order; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); HQW.sc.add(m); return m; };
    const pl = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    HQW.glow = mk(pl, basic(0xffffff, { map: X.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), HQW_MAXP, 3);
    HQW.shad = mk(pl, basic(0xffffff, { map: X.shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), HQW_MAXS, 1); HQW.shad.instanceColor = null;
    HQW.pt = mk(new THREE.BoxGeometry(1, 1, 1), basic(0xffffff), HQW_MAXQ, 4);
    const sp = new Float32Array(900), R = mulberry(5);
    for (let i = 0; i < 300; i++) { const a = R() * Math.PI * 2, e = .12 + R() * 1.3; sp[i * 3] = Math.cos(a) * Math.cos(e) * 2600; sp[i * 3 + 1] = Math.sin(e) * 2600; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 2600; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    HQW.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); HQW.stars.frustumCulled = false; HQW.sc.add(HQW.stars);
  }
  function hqwPoolsUp() {
    const P = HQW.poolsAll = (HQW.outPools || []).concat(HQW.cur ? HQW.cur.pools : []), m = HQW.glow, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const n = Math.min(P.length, HQW_MAXP); for (let i = 0; i < n; i++) { const p = P[i]; Q.setFromAxisAngle(up, p.ry || 0); M.compose(V.set(p.x, p.y, p.z), Q, Sc.set(p.sx, 1, p.sz)); m.setMatrixAt(i, M); }
    m.count = n; m.instanceMatrix.needsUpdate = true; HQW.nf = -1;
    const S0 = HQW.shAll = (HQW.outSh || []).concat(HQW.cur ? HQW.cur.sh : []); HQW.shN = Math.min(S0.length, HQW_MAXS - 40);
    for (let i = 0; i < HQW.shN; i++) { const s = S0[i]; Q.setFromAxisAngle(up, s.a || 0); M.compose(V.set(s.x, s.y, s.z), Q, Sc.set(s.sx, 1, s.sz)); HQW.shad.setMatrixAt(i, M); }
    HQW.shad.count = HQW.shN; HQW.shad.instanceMatrix.needsUpdate = true;
  }
  // how dark it is (0 day .. 1 night): always day / always night / the real clock / an 8-minute cycle that starts in the morning
  function hqwNight() {
    const L = hqwSave().light || {}, m = L.mode || 'cycle'; if (m === 'day') return 0; if (m === 'night') return 1;
    let h; if (m === 'clock') { const d = new Date(); h = d.getHours() + d.getMinutes() / 60; } else { const cs = HQ_LIGHTS.cycleSec || 480; h = (((Date.now() / 1000) % cs) / cs * 24 + 8) % 24; }
    if (h >= 6.5 && h <= 19) return 0; if (h >= 20 || h <= 5.5) return 1; return h > 12 ? h - 19 : 6.5 - h;
  }
  const HQW_SKY = { winter: '#c9d6e2', spring: '#9fd3f2', summer: '#7cc4f4', fall: '#d6c3a2' };
  function hqwTint(t) { const lt = hqwSave().light || {}, T = HQ_LIGHTS.tints.find(q => q.id === lt.tint) || HQ_LIGHTS.tints[0]; if (T.id === 'party') return HQW.tc.setHSL((t * .08) % 1, .9, .62); return HQW.tc.set(T.c); }
  function hqwLight(dt) {
    const nf = hqwNight(), sea = hqwSea(), lt = hqwSave().light || {}, party = lt.tint === 'party', under = HQW.f < 0, key = sea.b + sea.f + (lt.tint || '') + (lt.neon !== false) + HQW.f + hqwTier();
    const flick = HQW.poolsAll && HQW.poolsAll.some(p => p.k === 'flick');
    if (Math.abs(nf - HQW.nf) < .01 && key === HQW.lkey && !party && !flick) return;
    const changed = Math.abs(nf - HQW.nf) >= .01 || key !== HQW.lkey; HQW.nf = nf; HQW.lkey = key;
    const night = sea.f === 'halloween' ? '#2a1838' : '#111a2e', sky = HQW.sky.set(under ? '#17140f' : HQW_SKY[sea.b] || '#9fd3f2').lerp(HQW.tmp.set(under ? '#120f0c' : night), under ? 0 : nf * .92);
    if (changed) {
      HQW.sc.fog.color.copy(sky); const gen = hqwTier() >= 3, cosy = sea.b === 'winter' ? .08 : 0;
      HQW.hemi.color.set(nf > .5 ? 0x8a9ad8 : 0xf2f8ff); HQW.hemi.groundColor.set(sea.b === 'winter' ? 0xa89a88 : 0x9a9484).lerp(HQW.tmp.set(0x403040), nf);
      HQW.hemi.intensity = under ? .55 : lp(sea.b === 'summer' ? .7 : sea.b === 'winter' ? .6 : .64, .32 + cosy, nf);
      HQW.sun.color.set(nf > .5 ? 0x9ab0ff : { summer: 0xfff0d0, winter: 0xe8f0ff, fall: 0xffd8a8, spring: 0xfff8e8 }[sea.b]); HQW.sun.intensity = under ? .35 : lp(sea.b === 'summer' ? .85 : sea.b === 'winter' ? .55 : .7, .16, nf);
      const st = hqwStyle(HQW.L), wc = HQW.tmp2.set(st.w.id === 'win_board' ? '#3a332c' : st.w.c); if (sea.b === 'winter') wc.lerp(HQW.tmp.set('#f2f8ff'), .5);
      hqwMat('win').color.copy(wc).lerp(hqwTint(HQW.t).clone().multiplyScalar(gen ? 1 : .7), nf); hqwMat('lit').color.set(0xb0b0b0).lerp(HQW.tmp.set(0xffffff), nf);
      if (HQW.signMat) HQW.signMat.color.set(nf > .5 && hqwTier() >= 5 ? 0xffffff : 0xd8d8d8);
      HQW.stars.material.opacity = under ? 0 : cl((nf - .3) * 1.4, 0, 1); HQW.stars.visible = HQW.stars.material.opacity > 0;
      for (const g of [HQW.cur && HQW.cur.g, HQW.out]) if (g) g.traverse(m => { if (m.userData.glowSrc) m.material = nf > .45 && (lt.neon !== false || true) ? hqwGlowMat(m.userData.glowSrc) : m.userData.glowSrc; });
    }
    // the pools: lamps and room lights at night, sun patches by day, display lights always, the tier-1 bulb flickers
    const P = HQW.poolsAll || [], m = HQW.glow, tint = hqwTint(HQW.t), gen = hqwTier() >= 3 ? 1 : .55, neon = lt.neon !== false && hqwTier() >= 3, c = HQW.tmp;
    const fl = HQW.flk = Math.random() < .08 ? Math.random() : (HQW.flk === undefined ? 1 : lp(HQW.flk, 1, .3));
    for (let i = 0; i < m.count; i++) {
      const p = P[i]; let k = 0;
      if (p.k === 'night') k = nf * gen * (p.k2 || 1); else if (p.k === 'sun') k = (1 - nf) * .5 * (sea.b === 'summer' ? 1.2 : sea.b === 'winter' ? .7 : 1); else if (p.k === 'always') k = .55 + nf * .45; else if (p.k === 'neon') k = neon ? .25 + nf * .75 : 0; else if (p.k === 'flick') k = (.45 + nf * .55) * fl;
      if (under && p.k === 'night') k = .8;
      c.copy(p.tint || !p.c ? tint : p.c).multiplyScalar(k * (p.k === 'sun' ? .9 : .8)); m.setColorAt(i, c);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  // snow, petals, rain, fireflies, leaves: a box of bits that follows the camera (only over open ground)
  function hqwParticles() {
    const m = HQW.pt, sea = hqwSea(), q = hqwQ(), n = HQW.f < 0 ? 0 : [70, 140, 220][q], L = HQW.L, C2 = HQW.cv, t = HQW.t, nf = HQW.nf;
    const rain = sea.b === 'spring' && Math.floor(Date.now() / 90000) % 5 === 0, kind = sea.b === 'winter' ? 'snow' : rain ? 'rain' : sea.b === 'spring' ? 'petal' : sea.b === 'fall' ? 'leaf' : nf > .5 ? 'fly' : 'mote';
    const M = HQW.m4 || (HQW.m4 = new THREE.Matrix4()), E = HQW.eu || (HQW.eu = new THREE.Euler()), Q = HQW.q4 || (HQW.q4 = new THREE.Quaternion()), V = HQW.v3a || (HQW.v3a = new THREE.Vector3()), Sv = HQW.v3b || (HQW.v3b = new THREE.Vector3()), c = HQW.tmp;
    const W = 900, D = 760, top = 260, sp = { snow: 26, rain: 420, petal: 22, leaf: 30, fly: 4, mote: 3 }[kind], cnt = kind === 'mote' ? n / 4 | 0 : kind === 'fly' ? n / 3 | 0 : n;
    for (let i = 0; i < cnt; i++) {
      const h1 = hqwHash(i, 7), h2 = hqwHash(i, 19), h3 = hqwHash(i, 31), sway = Math.sin(t * (.6 + h1) + i) * (kind === 'rain' ? 0 : 18);
      const x = C2.x + ((h1 * W + t * (kind === 'leaf' ? 22 : kind === 'petal' ? 14 : 4) + sway) % W + W) % W - W / 2, z = C2.z + ((h2 * D + sway * .5) % D + D) % D - D / 2;
      let y = kind === 'fly' || kind === 'mote' ? 10 + h3 * 60 + Math.sin(t * 1.3 + i) * 8 : top - ((t * sp * (.7 + h3 * .6) + h3 * top) % top);
      const r = hqLayRoom(L, Math.floor(x / HQC), Math.floor(z / HQC), 0), inside = hqwIndoor(r) || (r && L.cell[1] && L.cell[1].get(hqwK(Math.floor(x / HQC), Math.floor(z / HQC))));
      if (inside) { M.makeScale(0, 0, 0); m.setMatrixAt(i, M); continue; }
      E.set(t * (1 + h1) + i, t * (1.3 + h2), 0); Q.setFromEuler(E);
      if (kind === 'snow') Sv.set(2.4, 2.4, 2.4); else if (kind === 'rain') { Sv.set(.7, 16, .7); Q.identity(); } else if (kind === 'petal') Sv.set(3, .5, 2.2); else if (kind === 'leaf') Sv.set(4.4, .5, 3.2); else Sv.set(1.6, 1.6, 1.6);
      M.compose(V.set(x, y, z), Q, Sv); m.setMatrixAt(i, M);
      m.setColorAt(i, c.set(kind === 'snow' ? '#ffffff' : kind === 'rain' ? '#b8d4f0' : kind === 'petal' ? (i % 3 ? '#ffc0da' : '#ffffff') : kind === 'leaf' ? ['#e0762a', '#c8402a', '#e8b030'][i % 3] : kind === 'fly' ? '#f4ff8a' : '#fff6d0'));
    }
    m.count = cnt; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  /* ---------- building: the outside once per tier/season, each floor when shown ---------- */
  function hqwDispose(g) {
    if (!g) return; if (g.parent) g.parent.remove(g);
    g.traverse(o => { const u = o.userData; if (u.hqIM) { if (o.dispose) o.dispose(); } else if ((u.hqk || u.hqMerged || u.hqOwn) && o.geometry) o.geometry.dispose();
      if (u.hqOwnMat && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  }
  function hqwBuildOut() {
    hqwDispose(HQW.out); const L = HQW.L, B = new HQB(), M = new HQM(), P = [], SH = [], g = HQW.out = new THREE.Group(); g.userData.live = [];
    hqwOutside(L, B, M, P, SH);
    for (const q of L.fx) if (q.f === 0 && hqLayRoom(L, q.x, q.z, 0) === 'yard') hqwFixture(q, L, M, B, P, HQW.outSt = []);
    hqwFurniture(L, 0, M, P, SH, true);
    // the upper floors' shells and every roof (shown from outside on the ground floor, and in the construction show)
    const lid = HQW.lid = new THREE.Group(), BL = new HQB(); for (const f of L.floors) if (f >= 0) hqwShell(L, f, BL, f >= 1, true); BL.out(lid); g.add(lid);
    B.out(g); M.out(g, g.userData.live); HQW.outPools = P; HQW.outSh = SH; HQW.sc.add(g); g.visible = HQW.f >= 0;
  }
  function hqwBuildFloor(f) {
    const L = HQW.L, B = new HQB(), M = new HQM(), P = [], SH = [], ST = [], TR = [], CR = { list: [], plat: [] }, g = new THREE.Group(); g.userData.live = [];
    hqwStructure(L, f, B, P);
    for (let k = 0; k < f; k++) hqwShell(L, k, B, true, true);   // the floors below, seen from outside, with their roofs
    for (const q of L.fx) if (q.f === f && !(f === 0 && hqLayRoom(L, q.x, q.z, 0) === 'yard')) hqwFixture(q, L, M, B, P, ST);
    hqwFurniture(L, f, M, P, SH, false); hqwTrophies(L, f, M, TR); hqwCars(L, f, g, P, SH, CR);
    if (f < 0) B.box('plain', -3000, f * HQ_FH - 10, -3000, 3000, f * HQ_FH - 9, 3000, '#211d18', { f: 't' });
    B.out(g); M.out(g, g.userData.live);
    return { f, g, pools: P, sh: SH, st: ST, tr: TR, cars: CR };
  }
  function hqwShowFloor(f) {
    const L = HQW.L; if (!L.floors.includes(f)) f = 0; HQW.f = f; hqwHQ().floor = f;
    let e = HQW.fl.get(f); if (!e) { e = hqwBuildFloor(f); HQW.fl.set(f, e); HQW.sc.add(e.g); }
    for (const [k, q] of HQW.fl) q.g.visible = k === f;
    if (HQW.fl.size > 2) for (const [k, q] of HQW.fl) if (k !== f && k !== 0 && HQW.fl.size > 2) { hqwDispose(q.g); HQW.fl.delete(k); }   // keep at most the ground floor and the one shown
    HQW.cur = e; if (HQW.out) HQW.out.visible = f >= 0; HQW.sc.fog.near = f < 0 ? 900 : 1600; HQW.sc.fog.far = f < 0 ? 2200 : Math.max(4200, L.plot.w * HQC * 1.6);
    hqwPoolsUp(); HQW.nf = -1;
    for (const n of HQW.npcs) n.obj.visible = (n.f | 0) === f;
  }
  function hqwBuildAll() {
    HQW.need = false; HQW.ver++; HQW.grid = {};
    HQW.L = hqLay(hqwTier()); for (const [, q] of HQW.fl) hqwDispose(q.g); HQW.fl.clear(); HQW.cur = null;
    hqwBuildOut(); hqwShowFloor(HQW.L.floors.includes(HQW.f) ? HQW.f : 0); HQW.ver++; HQW.grid = {};
    if (HQW.L.floors.indexOf(hqAvatar.f) < 0) { hqAvatar.f = 0; hqwSpawn(); }
    const G = hqwGrid(hqAvatar.f); if (hqwHit(G, hqAvatar.x, hqAvatar.z, 6)) hqwUnstick(G);
  }
  function hqRebuild(why) { HQW.need = true; HQW.ver++; HQW.grid = {}; if (why === 'season') HQW.nf = -1; }
