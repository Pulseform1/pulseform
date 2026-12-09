/* ---------- the world: one tower, a black sea, a few ships and one very large thing ---------- */
const FY = [2, 6, 26], EYE = 1.6, RR = [4.2, 4.2, 3.4];   // floor heights (basement, ground, lamp room) and room sizes
const G = { floors: [], ships: [], arms: {}, keepers: {}, dyn: {} };
const pol = (a, r, y = 0) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
// everything you can use: which floor, where (angle and distance from the middle), and whether you hold it down
const ST = [
  { k: 'wheel', f: 2, a: 0, r: 1.5 }, { k: 'fire', f: 2, a: 3.14, r: 1.15 }, { k: 'hatch', f: 2, a: 2.4, r: 2.9 }, { k: 'horn', f: 2, a: -2.2, r: 2.9 }, { k: 'crank', f: 2, a: 1.57, r: 1.15, hold: 1 },
  { k: 'lens', f: 2, a: -1.57, r: 1.15, hold: 1 }, { k: 'lever', f: 2, a: 1.2, r: 2.9, hold: 1 }, { k: 'down', f: 2, a: -1, r: 2.8 }, { k: 'armlamp', f: 2, a: 0, r: 2.9 },
  { k: 'win0', f: 1, a: .4, r: 3.7 }, { k: 'winch', f: 1, a: 1.2, r: 3.5, hold: 1 }, { k: 'rope', f: 1, a: 1.95, r: 3.5 }, { k: 'dw', f: 1, a: 2.4, r: 3.4 }, { k: 'bin', f: 1, a: 3.2, r: 3.3 }, { k: 'lever', f: 1, a: 3.75, r: 3.7, hold: 1 },
  { k: 'win1', f: 1, a: 4.2, r: 3.7 }, { k: 'down', f: 1, a: 4.7, r: 3.5 }, { k: 'up', f: 1, a: 5.15, r: 3.5 }, { k: 'door', f: 1, a: 5.65, r: 3.7, hold: 1 }, { k: 'armdw', f: 1, a: 2.4, r: 3.4 }, { k: 'brood', f: 1, a: 2.95, r: 2.6 },
  { k: 'pile', f: 0, a: .5, r: 3.1, hold: 1 }, { k: 'up', f: 0, a: 1.5, r: 3.4 }, { k: 'chute', f: 0, a: 2.4, r: 3.4 }, { k: 'pump', f: 0, a: 3.6, r: 3.1, hold: 1 }, { k: 'fuse', f: 0, a: 4.6, r: 3.7 }, { k: 'lever', f: 0, a: 5.4, r: 3.7, hold: 1 }, { k: 'brood', f: 0, a: 1.9, r: 2.2 }];
// many small shapes joined into one mesh, each with its own colour
function Bag() {
  const P = [], Nn = [], C = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  return {
    add(g, x, y, z, c, o = {}) {
      const n = g.index ? g.toNonIndexed() : g.clone(); m.compose(v.set(x, y, z), q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0)), s.set(o.sx || 1, o.sy || 1, o.sz || 1)); n.applyMatrix4(m);
      const p = n.attributes.position.array, nn = n.attributes.normal.array; col.set(c);
      for (let i = 0; i < p.length; i += 9) { const k = 1 + (o.j || 0) * (Math.sin(i * 12.9898 + x * 78.233 + y * 37.7) * .5); for (let j = 0; j < 9; j += 3) { P.push(p[i + j], p[i + j + 1], p[i + j + 2]); Nn.push(nn[i + j], nn[i + j + 1], nn[i + j + 2]); C.push(col.r * k, col.g * k, col.b * k); } }
      n.dispose(); return this;
    },
    mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return new THREE.Mesh(g, mat || G.mat); },
  };
}
const GEO = {}; const box = () => GEO.b || (GEO.b = new THREE.BoxGeometry(1, 1, 1)), cyl = (a = 1, b = 1, n = 10) => GEO['c' + a + b + n] || (GEO['c' + a + b + n] = new THREE.CylinderGeometry(a, b, 1, n)), ball = (n = 8) => GEO['s' + n] || (GEO['s' + n] = new THREE.SphereGeometry(1, n, Math.max(4, n - 2)));
// small painted pictures for stone and planks, so the walls are not flat colour
function paint(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = mulberry(kind === 'stone' ? 5 : 9);
  if (kind === 'stone') { g.fillStyle = '#2c2c2a'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { const v = 92 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect((x * 43 + (y % 2) * 21) % 128 + 2, y * 32 + 2, 39, 28); if (x === 0 && y % 2) g.fillRect(-21 + 2, y * 32 + 2, 39, 28); }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},${r() < .5 ? 0 : 255},.05)`; g.fillRect(r() * 128, r() * 128, 2 + r() * 3, 2); } }
  else { for (let x = 0; x < 4; x++) { const v = 96 + r() * 70 | 0; g.fillStyle = `rgb(${v},${v * .7 | 0},${v * .44 | 0})`; g.fillRect(x * 32, 0, 30, 128); g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(x * 32 + 30, 0, 2, 128); g.fillRect(x * 32, (x * 37) % 128, 30, 2); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x * 32 + r() * 28, 0, 1, 128); } } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function buildWorld(cv) {
  const ren = G.ren = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const sc = G.sc = new THREE.Scene(); G.fogC = new THREE.Color(0x070c13); sc.background = G.fogC; sc.fog = new THREE.FogExp2(G.fogC.getHex(), .011);
  G.cam = new THREE.PerspectiveCamera(72, 1, .08, 420); sc.add(G.cam);
  G.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  G.amb = new THREE.AmbientLight(0x33445a, .4); sc.add(G.amb); G.moonL = new THREE.DirectionalLight(0x5a6c90, .3); G.moonL.position.set(-220, 150, -260); sc.add(G.moonL);
  G.lantern = new THREE.PointLight(0xffc27a, 1.1, 10, 1.4); G.cam.add(G.lantern); G.lantern.position.set(.3, -.3, -.2);
  G.room = new THREE.PointLight(0xff9448, 1.2, 12, 1.3); sc.add(G.room);
  G.lamp = new THREE.PointLight(0xffe2a0, 1.6, 15, 1.2); G.lamp.position.set(0, FY[2] + 2.3, 0); sc.add(G.lamp);
  const stone = new THREE.MeshLambertMaterial({ map: paint('stone'), side: THREE.BackSide }), wood = new THREE.MeshLambertMaterial({ map: paint('wood') });
  const brass = '#b8893a', iron = '#2b2f36', dark = '#1a1c20', coal = '#17171a', rope = '#a8905a', woodc = '#6a4a2c';
  for (let f = 0; f < 3; f++) {
    const gr = new THREE.Group(), y = FY[f], R = RR[f], H = f === 2 ? .85 : 3.4; gr.position.y = y; sc.add(gr); G.floors.push(gr);
    const wg = new THREE.CylinderGeometry(R + .15, R + .15, H, 28, 1, true); wg.attributes.uv.array.forEach((v, i, a) => { a[i] = i % 2 ? v * H / 1.6 : v * 12; }); const wall = new THREE.Mesh(wg, f === 2 ? new THREE.MeshLambertMaterial({ map: stone.map, side: THREE.BackSide, color: 0x4a4e56 }) : stone); wall.position.y = H / 2; gr.add(wall);
    const fg = new THREE.CircleGeometry(R + .15, 28); fg.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 5; }); const fl = new THREE.Mesh(fg, wood); fl.rotation.x = -Math.PI / 2; gr.add(fl);
    const b = Bag();
    if (f < 2) b.add(cyl(1, 1, 24), 0, 3.42, 0, '#3a2c20', { sx: R + .2, sy: .06, sz: R + .2 });
    for (let i = 0; i < 6 && f < 2; i++) b.add(box(), 0, 3.3, 0, '#4a3422', { sx: R * 2, sy: .16, sz: .2, ry: i * Math.PI / 6 });
    const put = (g, a, r, yy, c, o) => b.add(g, Math.cos(a) * r, yy, Math.sin(a) * r, c, Object.assign({ ry: -a }, o));
    const lever = a => { put(box(), a, R - .1, 1.2, iron, { sx: .12, sy: .7, sz: .5 }); put(box(), a, R - .45, 1.5, '#8a2a20', { sx: .7, sy: .08, sz: .08, rz: .5 }); put(ball(6), a, R - .75, 1.68, '#c83a2a', { sx: .09, sy: .09, sz: .09 }); };
    const stairs = (a, up) => { for (let i = 0; i < 7; i++) put(box(), a + (up ? i : -i) * .07, R - .5, up ? .2 + i * .42 : .05, iron, { sx: .9, sy: .06, sz: .34 }); put(cyl(1, 1, 6), a, R - .95, 1.5, iron, { sx: .04, sy: 3, sz: .04 }); if (!up) put(cyl(1, 1, 12), a, R - .5, .02, '#050506', { sx: .55, sy: .03, sz: .55 }); };
    const oil = a => { put(box(), a, R - .05, 2.2, iron, { sx: .2, sy: .06, sz: .06 }); put(cyl(.7, 1, 6), a, R - .2, 2.3, brass, { sx: .09, sy: .16, sz: .09 }); };
    if (f === 2) {
      for (let i = 0; i < 12; i++) put(box(), i * TAU / 12 + .26, R + .1, 2.25, iron, { sx: .09, sy: 2.8, sz: .09 });
      b.add(new THREE.TorusGeometry(R + .12, .07, 5, 28), 0, .88, 0, '#33363c', { rx: 1.57 }); b.add(cyl(.05, 1, 12), 0, 4.4, 0, '#15171b', { sx: R + .4, sy: 1.6, sz: R + .4 }); b.add(cyl(1, 1, 24), 0, 3.62, 0, iron, { sx: R + .25, sy: .1, sz: R + .25 });
      b.add(cyl(1, 1.15, 12), 0, .65, 0, '#3a3d44', { sx: .8, sy: 1.3, sz: .8 }); b.add(cyl(1, 1, 12), 0, 1.36, 0, brass, { sx: .9, sy: .12, sz: .9 }); b.add(cyl(1, 1, 12), 0, 3.1, 0, brass, { sx: .75, sy: .1, sz: .75 }); b.add(cyl(.2, 1, 8), 0, 3.4, 0, brass, { sx: .6, sy: .5, sz: .6 });
      for (let i = 0; i < 4; i++) put(box(), i * TAU / 4 + .78, .68, 2.25, brass, { sx: .05, sy: 1.7, sz: .05 });
      put(box(), 3.14, .95, .75, iron, { sx: .5, sy: .6, sz: .7 }); put(box(), 3.14, 1.22, .75, '#0c0c0d', { sx: .04, sy: .36, sz: .44 });
      put(cyl(1, 1, 8), 1.57, .95, 1, iron, { sx: .16, sy: .2, sz: .16, rx: 1.57 }); put(box(), 1.57, 1.1, 1, brass, { sx: .06, sy: .5, sz: .06 }); put(ball(6), 1.57, 1.1, 1.3, woodc, { sx: .07, sy: .07, sz: .07 });
      b.add(new THREE.TorusGeometry(1.5, .035, 6, 30), 0, 1.05, 0, brass, { rx: 1.57 }); for (let i = 0; i < 8; i++) put(cyl(1, 1, 6), i * TAU / 8 + .2, 1.5, .52, brass, { sx: .028, sy: 1.05, sz: .028 });
      put(box(), 2.4, R - .3, .55, woodc, { sx: .8, sy: 1.1, sz: .8 }); put(box(), 2.4, R - .3, 1.12, dark, { sx: .6, sy: .04, sz: .6 }); put(box(), 2.4, R - .3, 2, iron, { sx: .06, sy: 1.8, sz: .06 }); put(cyl(1, 1, 8), 2.4, R - .3, 2.9, iron, { sx: .16, sy: .1, sz: .16, rx: 1.57 });
      put(cyl(.25, 1, 8), -2.2, R - .45, 2.9, brass, { sx: .2, sy: .6, sz: .2, rz: 1.57 }); put(box(), -2.2, R - .1, 2.1, '#4a3c26', { sx: .02, sy: 1.5, sz: .02 }); put(ball(6), -2.2, R - .1, 1.35, woodc, { sx: .06, sy: .06, sz: .06 });
      lever(1.2); stairs(-1, false); put(box(), -2.6, R - .35, .3, woodc, { sx: .5, sy: .6, sz: .5, j: .2 }); put(cyl(1, .9, 8), 2.9, R - .4, .35, '#4a3a2a', { sx: .28, sy: .7, sz: .28 });
    } else if (f === 1) {
      [.4, 4.2].forEach(a => { put(box(), a, R + .05, 1.7, '#07090c', { sx: .1, sy: 1.1, sz: .9 }); put(box(), a, R, 1.1, woodc, { sx: .16, sy: .1, sz: 1.1 }); put(box(), a, R, 2.3, woodc, { sx: .16, sy: .1, sz: 1.1 }); });
      put(box(), 5.65, R + .02, 1.1, '#4a3320', { sx: .12, sy: 2.2, sz: 1.2, j: .15 }); put(box(), 5.65, R - .08, 1.1, iron, { sx: .05, sy: .1, sz: 1.3 }); put(box(), 5.65, R - .08, 1.9, iron, { sx: .05, sy: .1, sz: 1.3 });
      put(box(), 3.2, R - .55, .4, '#3a2a1c', { sx: .9, sy: .8, sz: 1.3, j: .1 }); put(box(), 2.4, R - .35, 1.7, '#2a2019', { sx: .1, sy: 3.4, sz: 1.1 }); put(box(), 2.4 - .16, R - .6, 1.7, woodc, { sx: .7, sy: 3.4, sz: .08 }); put(box(), 2.4 + .16, R - .6, 1.7, woodc, { sx: .7, sy: 3.4, sz: .08 });
      put(box(), 1.95, R - .3, 1.7, rope, { sx: .04, sy: 3.4, sz: .04 }); put(cyl(1, 1, 10), 1.2, R - .5, .8, woodc, { sx: .32, sy: .8, sz: .32, rx: 1.57 }); put(box(), 1.2, R - .5, .4, iron, { sx: .5, sy: .8, sz: 1 }); put(box(), 1.2, R - .9, 1.1, iron, { sx: .06, sy: .6, sz: .06, rz: .6 });
      lever(3.75); stairs(4.7, false); stairs(5.15, true); oil(1.6); oil(3.5);
      put(cyl(1, .9, 8), .9, R - .5, .45, '#4a3a2a', { sx: .32, sy: .9, sz: .32 }); put(box(), 4.45, R - .5, .3, woodc, { sx: .6, sy: .6, sz: .6, j: .2 }); put(box(), 0, 1.2, .42, woodc, { sx: 1.3, sy: .08, sz: .8 }); for (let i = 0; i < 4; i++) b.add(box(), 1.2 + (i % 2 ? .55 : -.55) * .0 + Math.cos(0) * (i % 2 ? .55 : -.55), .2, (i < 2 ? .3 : -.3), woodc, { sx: .07, sy: .4, sz: .07 });
    } else {
      for (let i = 0; i < 26; i++) { const r = mulberry(i + 3)(); put(ball(5), .5 + (r - .5) * .9, R - .5 - (i % 5) * .22, .15 + (i % 4) * .2 - ((i % 5) * .1), coal, { sx: .3, sy: .24, sz: .3, j: .5 }); }
      put(box(), 2.4, R - .3, 1.3, iron, { sx: .6, sy: .8, sz: .8 }); put(box(), 2.4, R - .62, 1.1, '#050506', { sx: .06, sy: .44, sz: .5 }); put(box(), 2.4, R - .3, 2.5, iron, { sx: .5, sy: 1.8, sz: .6 });
      put(cyl(1, 1, 10), 3.6, R - .7, .5, '#34504a', { sx: .35, sy: 1, sz: .35 }); put(cyl(1, 1, 8), 3.6, R - .25, .3, iron, { sx: .1, sy: 1.2, sz: .1, rz: 1.2 });
      put(box(), 4.6, R - .05, 1.5, '#3a3d44', { sx: .16, sy: .9, sz: .7 }); for (let i = 0; i < 3; i++) put(cyl(1, 1, 6), 4.6 + (i - 1) * .05, R - .16, 1.5, brass, { sx: .04, sy: .3, sz: .04 });
      lever(5.4); stairs(1.5, true); oil(.0); oil(3);
      put(cyl(1, .9, 8), 5.9, R - .5, .45, '#4a3a2a', { sx: .32, sy: .9, sz: .32 }); put(cyl(1, .9, 8), 6.1, R - 1.1, .45, '#3f3226', { sx: .32, sy: .9, sz: .32 }); put(box(), 2.9, R - .5, .3, woodc, { sx: .7, sy: .6, sz: .6, j: .2 });
    }
    gr.add(b.mesh());
  }
  // things that move, inside
  const mk = (geo, c, parent, o = {}) => { const m = new THREE.Mesh(geo, o.basic ? new THREE.MeshBasicMaterial({ color: c, fog: o.fog !== false, transparent: !!o.op, opacity: o.op || 1 }) : new THREE.MeshLambertMaterial({ color: c, emissive: o.em || 0 })); parent.add(m); return m; };
  const D = G.dyn, t2 = G.floors[2], t1 = G.floors[1], t0 = G.floors[0];
  D.lens = mk(cyl(1, 1, 12), 0xffe9b0, t2, { basic: 1, fog: false }); D.lens.scale.set(.62, 1.6, .62); D.lens.position.y = 2.25;
  D.fire = mk(box(), 0xff5a1c, t2, { basic: 1 }); D.fire.scale.set(.05, .3, .38); D.fire.position.copy(pol(3.14, 1.24, .75));
  D.bucketTop = mk(cyl(1, .8, 8), 0x3a3d44, t2); D.bucketTop.scale.set(.24, .36, .24); D.bucketTop.position.copy(pol(2.4, RR[2] - .3, 1.34));
  D.armLamp = mk(cyl(.25, .6, 7), 0x1c2a2a, t2, { em: 0x06100f }); D.armLamp.scale.set(1, 3.6, 1);
  D.car = mk(box(), 0x5a4028, t1); D.car.scale.set(.6, .7, .7); D.coalIn = mk(ball(5), 0x151518, D.car); D.coalIn.scale.set(.42, .3, .42); D.coalIn.position.y = .5;
  D.binCoal = mk(ball(6), 0x151518, t1); D.binCoal.position.copy(pol(3.2, RR[1] - .55, .8));
  D.shut = [.4, 4.2].map(a => { const m = mk(box(), 0x5a3f26, t1); m.scale.set(.08, 1.1, .9); m.userData.a = a; return m; });
  D.bar = mk(box(), 0x70481f, t1); D.bar.scale.set(.1, .16, 1.5);
  D.armDw = mk(cyl(.2, .45, 7), 0x1c2a2a, t1, { em: 0x06100f }); D.armDw.scale.set(1, 2.6, 1); D.armDw.position.copy(pol(2.4, RR[1] - 1, 1.4)); D.armDw.rotation.z = .4;
  D.water = mk(new THREE.CircleGeometry(RR[0] + .1, 20), 0x0a2028, t0, { op: .82 }); D.water.material = new THREE.MeshLambertMaterial({ color: 0x15343c, transparent: true, opacity: .85 }); D.water.rotation.x = -Math.PI / 2;
  D.spark = mk(ball(5), 0xff3a1a, t0, { basic: 1 }); D.spark.scale.setScalar(.08); D.spark.position.copy(pol(4.6, RR[0] - .2, 2.05));
  D.pump = mk(box(), 0x8a8f96, t0); D.pump.scale.set(.08, .08, 1.1); D.pump.position.copy(pol(3.6, RR[0] - .7, 1.15));
  D.brood = [1, 0].map(f => [0, 1, 2, 3].map(i => { const st = ST.find(s => s.k === 'brood' && s.f === f), g = new THREE.Group(); const bd = mk(ball(6), 0x14201f, g); bd.scale.set(.2, .13, .24); const e1 = mk(ball(4), 0xc8ff5a, g, { basic: 1 }); e1.scale.setScalar(.025); e1.position.set(.07, .06, .2); const e2 = e1.clone(); e2.position.x = -.07; g.add(e2); g.position.copy(pol(st.a + (i - 1.5) * .22, st.r + (i % 2) * .5, .13)); G.floors[f].add(g); return g; }));
  // what you carry
  D.hand = new THREE.Group(); G.cam.add(D.hand); D.hand.position.set(.34, -.42, -.7);
  D.hCoal = mk(ball(5), 0x1a1a1e, D.hand); D.hCoal.scale.set(.16, .12, .16); D.hBucket = mk(cyl(1, .8, 8), 0x3a3d44, D.hand); D.hBucket.scale.set(.2, .3, .2);
  buildSea(sc);
}
function buildSea(sc) {
  const out = G.out = new THREE.Group(); sc.add(out);
  G.seaU = { t: { value: 0 }, ang: { value: 0 }, bw: { value: .13 }, on: { value: 1 }, bolt: { value: 0 }, range: { value: 175 }, cam: { value: new THREE.Vector3() }, fd: { value: .011 }, fogc: { value: G.fogC } };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(640, 640, 56, 56).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: G.seaU,
    vertexShader: 'uniform float t; varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.); w.y += sin(w.x*.12+t*.9)*.4 + sin(w.z*.17+t*1.2)*.3 + sin((w.x+w.z)*.31+t*1.7)*.13; wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform float t, ang, bw, on, bolt, range, fd; uniform vec3 cam, fogc; varying vec3 wp; void main(){ float d = length(wp.xz); float a = atan(wp.z, wp.x); float da = abs(mod(a - ang + 3.14159, 6.28318) - 3.14159);' +
      'float rip = sin(wp.x*.9+t*1.3)*sin(wp.z*.8-t)*.5+.5; float rip2 = sin(wp.x*2.3-t*2.)*sin(wp.z*2.1+t*1.6)*.5+.5; vec3 col = vec3(.014,.034,.05) + vec3(.022,.042,.056)*rip*.7 + vec3(.05,.06,.08)*pow(rip2,6.)*.5;' +
      'float beam = on * smoothstep(bw*1.6, bw*.35, da) * smoothstep(range, range*.45, d) * smoothstep(5., 20., d); col += vec3(.95,.8,.48) * beam * (.3 + .35*rip + .25*rip2);' +
      'col += vec3(.45,.55,.75)*bolt*(.3+.5*rip); float f = 1. - exp(-pow(length(wp - cam)*fd, 2.)); col = mix(col, fogc + vec3(.45,.55,.75)*bolt*.25, f*(1.-beam*.55)); gl_FragColor = vec4(col,1.); }' }));
  out.add(sea);
  const rb = Bag(), r = mulberry(11);
  for (let i = 0; i < 26; i++) { const a = r() * TAU, d = i < 12 ? 9 + r() * 14 : 26 + r() * 30, s = 1.5 + r() * (i < 12 ? 5 : 3); rb.add(new THREE.DodecahedronGeometry(1, 0), Math.cos(a) * d, i < 12 ? r() * 2 : -.3, Math.sin(a) * d, '#1c1f22', { sx: s, sy: s * (.6 + r() * .9), sz: s * (.7 + r() * .6), ry: r() * 6, j: .5 }); }
  rb.add(cyl(1, 1.25, 16), 0, 12, 0, '#8a8880', { sx: 5, sy: 28, sz: 5, j: .1 }); rb.add(cyl(1, 1.04, 16), 0, 17, 0, '#5a2420', { sx: 5.5, sy: 4, sz: 5.5, j: .1 }); rb.add(cyl(1, 1.04, 16), 0, 7, 0, '#5a2420', { sx: 6, sy: 4, sz: 6, j: .1 }); rb.add(cyl(1, 1, 16), 0, FY[2] - .15, 0, '#22252a', { sx: 5.2, sy: .3, sz: 5.2 });
  for (let i = 0; i < 16; i++) rb.add(box(), Math.cos(i * TAU / 16) * 5, FY[2] + .5, Math.sin(i * TAU / 16) * 5, '#22252a', { sx: .08, sy: 1, sz: .08 });
  rb.add(new THREE.TorusGeometry(5, .05, 5, 24), 0, FY[2] + 1, 0, '#22252a', { rx: 1.57 });
  out.add(rb.mesh());
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 20), new THREE.MeshBasicMaterial({ color: 0x8a97a8, fog: false, transparent: true, opacity: .5 })); moon.position.set(-220, 150, -260); moon.lookAt(0, 20, 0); out.add(moon); G.moon = moon;
  { const sp = [], r2 = mulberry(4); for (let i = 0; i < 260; i++) { const a = r2() * TAU, e = .08 + r2() * 1.2; sp.push(Math.cos(a) * Math.cos(e) * 380, Math.sin(e) * 380, Math.sin(a) * Math.cos(e) * 380); } const sg2 = new THREE.BufferGeometry(); sg2.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); G.stars = new THREE.Points(sg2, new THREE.PointsMaterial({ color: 0x9aa8c0, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: .7 })); out.add(G.stars); }
  // the beam: two cones of light, one inside the other
  G.beam = new THREE.Group(); G.beam.position.set(0, FY[2] + 2.3, 0); out.add(G.beam); G.beamM = [];
  [[1, .075], [.45, .11]].forEach(([w, op]) => { const g = new THREE.CylinderGeometry(.02, 1, 1, 14, 1, true); g.translate(0, -.5, 0); g.rotateZ(Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, fog: false })); m.userData.w = w; G.beam.add(m); G.beamM.push(m); });
  // ships
  const sb = Bag(); sb.add(box(), 0, .5, 0, '#4a3524', { sx: 7, sy: 1.6, sz: 2.4, j: .15 }); sb.add(cyl(.02, 1, 4), 4.6, .5, 0, '#4a3524', { sx: 1.2, sy: 2.4, sz: 1.2, rz: -1.57, ry: .78 }); sb.add(box(), -2.6, 1.7, 0, '#5a4230', { sx: 1.8, sy: 1, sz: 2.2 });
  sb.add(cyl(1, 1, 6), .6, 5, 0, '#3a2a1c', { sx: .12, sy: 8.5, sz: .12 }); sb.add(cyl(1, 1, 6), -2.2, 3.8, 0, '#3a2a1c', { sx: .1, sy: 5.5, sz: .1 }); sb.add(box(), .9, 5.6, 0, '#b8b09a', { sx: .08, sy: 5, sz: 3.6, j: .1 }); sb.add(box(), -1.9, 4.2, 0, '#a8a08a', { sx: .08, sy: 3, sz: 2.6, j: .1 });
  const sg = sb.mesh().geometry;
  for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 })); const l = new THREE.Mesh(ball(6), new THREE.MeshBasicMaterial({ color: 0xffc860, fog: false })); l.scale.setScalar(.45); l.position.set(3.2, 2.6, 0); m.add(l); m.userData.l = l; m.visible = false; out.add(m); G.ships.push(m); }
  G.decoy = new THREE.Mesh(ball(6), new THREE.MeshBasicMaterial({ color: 0xff7a2a, fog: false })); G.decoy.scale.setScalar(.9); out.add(G.decoy);
  // the Undertow
  const c = G.cr = new THREE.Group(); out.add(c); G.crMat = new THREE.MeshLambertMaterial({ color: 0x121a1c, emissive: 0x000000 });
  const bd = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), G.crMat); bd.scale.set(11, 6, 15); bd.position.y = -1; c.add(bd);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), G.crMat); hd.scale.set(7, 6, 7); hd.position.set(0, 3, 9); c.add(hd);
  G.eyes = [-2.6, 2.6].map(x => { const e = new THREE.Mesh(ball(8), new THREE.MeshBasicMaterial({ color: 0xd8ff6a, fog: false })); e.scale.set(1.5, .9, .8); e.position.set(x, 5.2, 15.4); c.add(e); return e; });
  G.tent = []; const tg = new THREE.CylinderGeometry(.62, 1, 5, 6); tg.translate(0, 2.5, 0);
  for (let i = 0; i < 6; i++) { const a = (i / 5 - .5) * 3.4, root = new THREE.Group(); root.position.set(Math.sin(a) * 10, -1, 6 + Math.cos(a) * 9); root.rotation.y = a; c.add(root); let p = root; const segs = []; for (let j = 0; j < 5; j++) { const s = new THREE.Mesh(tg, G.crMat); s.scale.setScalar(j ? .78 : 1.5); s.position.y = j ? 5 : 0; p.add(s); p = s; segs.push(s); } G.tent.push(segs); }
}
// a keeper as the other keepers see them
function keeperMesh(col) {
  const g = new THREE.Group(), b = Bag(); b.add(cyl(.8, 1, 8), 0, .75, 0, '#2a3440', { sx: .32, sy: 1.5, sz: .32 }); b.add(ball(8), 0, 1.62, 0, '#c8a888', { sx: .17, sy: .19, sz: .17 }); b.add(cyl(1, 1, 8), 0, 1.78, 0, col, { sx: .2, sy: .1, sz: .2 }); b.add(box(), .12, 1.76, 0, col, { sx: .22, sy: .03, sz: .2 });
  b.add(box(), .1, 1.05, .34, '#2a3440', { sx: .1, sy: .1, sz: .5 }); g.add(b.mesh()); const l = new THREE.Mesh(ball(6), new THREE.MeshBasicMaterial({ color: 0xffc27a })); l.scale.setScalar(.09); l.position.set(.1, .9, .6); g.add(l); return g;
}
