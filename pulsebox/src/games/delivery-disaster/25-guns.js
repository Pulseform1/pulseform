// Weapons: the Ka-Blam Arms gun shop (20 guns), shooting (left click), punching (right click), blood, explosions that
// blow up cars, and people who are hurt or killed being replaced by someone new. Q switches weapon (or 1–9 while a gun is out), G hides it, I opens the bag. Police hate all of it.
// no blood anywhere in this game (the owner's rule): anything that would have been red is confetti instead
const BLOOD = [0xffd23f, 0x3ec5ff, 0x5cf28a, 0xc77dff];
const WP = { ads: 0, cd: 0, mag: {}, reload: 0, spin: 0, punchT: 0, punchCd: 0, model: null, modelId: '', flashT: 0, kick: 0, shots: [], pools: [], tracers: [], flash: null, poolGeo: null };
W.gunshop = { x: 48.5, z: 31 };
const bloodOn = () => false;
const gunOut = () => { const P = G.player; return !!(S.gun && GUN[S.gun] && !S.hol && P && P.state === 'walk' && !P.held && !PHOTO.on); };
// conceal (G) hides the gun you have selected: no gun in your hand, nobody panics and cops won't notice it

// ---------- the shop building, across the road from the depot ----------
function buildGunShop() {
  const x0 = 52, x1 = 66, z0 = 24, z1 = 38, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fx = x0 - .2, W_ = -Math.PI / 2;
  // clear the trees off the lot and the forecourt (their trunks stop blocking too)
  const clear = (x, z) => x > 37 && x < 72 && z > 15 && z < 47;
  W.trees = W.trees.filter(t => !clear(t.x, t.z));
  for (const b of W.boxes) if (b.kind === 'tree' && clear((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2)) { b.y0 = -60; b.y1 = -59; }
  // forecourt: paving, kerb, bollards, planters, benches and lamps
  put('plain', BX, mtx(45, .04, cz, 0, 14, .1, 20), 0xcfc8ba);
  for (let z = z0 - 2.5; z <= z1 + 2.5; z += 2) put('detail', BX, mtx(45, .07, z, 0, 13.8, .02, .06), 0xb3ab9c);
  put('plain', BX, mtx(38.1, .12, cz, 0, .3, .24, 20), 0xe9e4da);
  for (const z of [z0 + 1, z0 + 4, z1 - 4, z1 - 1]) { put('detail', cylGeo(10), mtx(39.2, .5, z, 0, .32, 1, .32), 0xffd23f); put('detail', BX, mtx(39.2, .75, z, 0, .34, .14, .34), 0x2b2d42); addBox(39, 39.4, z - .2, z + .2, -1, 1, 'pole'); }
  for (const z of [z0 - .4, z1 + .4]) {
    put('detail', rb(2.2, .9, 2.2, .2), mtx(49, .45, z), 0x8a8f9a);
    put('detail', sphereGeo(10), mtx(49, 1.4, z, 0, 1.1, .9, 1.1), 0x4f9d3a); put('detail', sphereGeo(8), mtx(48.6, 1.9, z + .3, 0, .6, .5, .6), 0x5fb04a);
    addBox(47.9, 50.1, z - 1.1, z + 1.1, -1, 1.6, 'low');
  }
  bench(44, z0 - 1, Math.PI / 2); bench(44, z1 + 1, Math.PI / 2);
  lamp(40.5, z0 - 2); lamp(40.5, z1 + 2);
  // the building: stone plinth, burgundy walls, dark corner posts, a navy cornice with a gold stripe
  put('plain', rb(x1 - x0 + .5, 1.2, z1 - z0 + .5, .15), mtx(cx, .6, cz), 0x6b6f7a);
  put('plain', rb(x1 - x0, 6.6, z1 - z0, .3), mtx(cx, 3.3, cz), 0xb5404f);
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) put('plain', BX, mtx(x, 3.5, z, 0, .9, 7, .9), 0x4a4e6a);
  put('plain', rb(x1 - x0 + 1, .8, z1 - z0 + 1, .15), mtx(cx, 7, cz), 0x1d2347);
  put('detail', BX, mtx(cx, 6.5, cz, 0, x1 - x0 + 1.05, .2, z1 - z0 + 1.05), 0xffd23f);
  put('plain', BX, mtx(cx, 6.6, cz, 0, x1 - x0 - .6, .2, z1 - z0 - .6), 0x3d405b);
  // brick courses on the side walls
  for (let y = 1.6; y < 6.2; y += .55) for (const z of [z0 - .04, z1 + .04]) put('detail', BX, mtx(cx, y, z, 0, x1 - x0 - .9, .05, .04), 0x93303d);
  // the shop front (west): dark frame, two big lit display windows with guns on show, a glass door with a gold handle
  put('plain', BX, mtx(fx + .05, 2.6, cz, 0, .3, 3.6, 12), 0x2b2d42);
  for (const dz of [-3.5, 3.5]) {
    put('sign', signSlot(' ', '#ffe7a3', '#ffe7a3'), mtx(fx - .14, 2.55, cz + dz, W_, 3.4, 2.6, 1));
    put('detail', BX, mtx(fx - .2, 1.2, cz + dz, 0, .12, .16, 3.6), 0x2b2d42);
    put('detail', BX, mtx(fx - .2, 3.9, cz + dz, 0, .12, .16, 3.6), 0x2b2d42);
    put('detail', BX, mtx(fx - .2, 2.55, cz + dz, 0, .1, 2.7, .1), 0x2b2d42);
    // guns hung in the window: a rifle and a pistol on each side
    put('detail', BX, mtx(fx - .25, 3.05, cz + dz - .8, 0, .06, .16, 1.3), 0x2b2d42); put('detail', BX, mtx(fx - .25, 2.9, cz + dz - .35, 0, .06, .3, .1), 0x2b2d42); put('detail', BX, mtx(fx - .25, 3, cz + dz - 1.45, 0, .06, .22, .3), 0x8a5a3a);
    put('detail', BX, mtx(fx - .25, 2.1, cz + dz + .8, 0, .06, .14, .6), 0x2b2d42); put('detail', BX, mtx(fx - .25, 1.88, cz + dz + .62, 0, .06, .32, .14, 0, .25), 0x2b2d42);
  }
  put('plain', BX, mtx(fx - .05, 1.6, cz, 0, .1, 3.2, 2.4), 0x2b2d42);
  put('detail', BX, mtx(fx - .14, 1.75, cz, 0, .06, 2.7, 1.9), 0x9fc3e8);
  put('detail', BX, mtx(fx - .22, 1.6, cz + .65, 0, .1, .7, .1), 0xffd23f);
  // red and white striped awning over the whole front
  for (let i = 0; i < 12; i++) put('plain', BX, mtx(fx - 1.05, 4.55, cz - 6 + (i + .5), 0, 2.1, .14, 1.02, 0, .3), i % 2 ? 0xffffff : 0xe0464e);
  put('detail', BX, mtx(fx - 2.05, 4.2, cz, 0, .08, .45, 12), 0xe0464e);
  // the big sign, an OPEN sign and a giant gold revolver on the roof
  put('plain', rb(.4, 1.9, 10.2, .12), mtx(fx + .1, 5.55, cz), 0x1d2347);
  put('sign', signSlot('KA-BLAM ARMS', '#1d2347', '#ffd23f'), mtx(fx - .3, 5.55, cz, W_, 9.6, 1.7, 1));
  put('sign', signSlot('OPEN', '#2b2d42', '#ff5a6e'), mtx(fx - .2, 3.5, cz + 1.6, W_, .9, .32, 1));
  { const gx = cx - 1, gy = 8.6, gold = 0xffd23f, dk = 0x2b2d42;
    put('plain', BX, mtx(gx, gy + .55, cz - 1.6, 0, .7, .7, 6.4), gold);
    put('plain', cylGeo(14), mtx(gx, gy + .2, cz + 1.4, 0, 1.6, .9, 1.6, Math.PI / 2), gold);
    put('detail', cylGeo(10), mtx(gx, gy + .55, cz - 4.8, 0, .35, .35, .35, Math.PI / 2), dk);
    put('plain', BX, mtx(gx, gy + .1, cz + 2.6, 0, .75, 1, 1.6), gold);
    put('plain', rb(.7, 3, 1.3, .3), mtx(gx, gy - 1.2, cz + 3.6, 0, 1, 1, 1, -.35), 0x8a5a3a);
    put('detail', BX, mtx(gx, gy - .6, cz + 2.2, 0, .3, .9, .12), dk);
    put('detail', BX, mtx(gx, gy + 1.05, cz + 3.2, 0, .3, .5, .3, .5), dk);
    for (const z of [cz - 3, cz + 3]) put('detail', BX, mtx(gx, 7.9, z, 0, .25, 1.2, .25), dk);
  }
  // shooting-range targets painted on the north wall
  for (const [x, y] of [[cx - 3.5, 3.4], [cx + 3.5, 3.4]]) for (const [r, c] of [[1.3, 0xffffff], [1, 0xe0464e], [.66, 0xffffff], [.33, 0xe0464e]]) put('detail', cylGeo(18), mtx(x, y, z0 - .06 - r * .01, 0, r * 2, .04 + (1.3 - r) * .05, r * 2, Math.PI / 2), c);
  put('plain', rb(3.2, .12, 3.2, .05), mtx(W.gunshop.x, .12, W.gunshop.z), 0xe0464e);
  addBox(x0, x1, z0, z1, -1, 7.4);
}

// ---------- gun models ----------
// gun models: built from real-looking parts (slide, frame, grips, rails, sights, mags, stocks, scopes) in gunmetal, polymer and wood,
// with the gun's colour used as an accent. Z is forward, the bore sits at y .09 and the grip is at the origin.
const GMAT = {};
const gmat = (k, c, o) => GMAT[k + c] || (GMAT[k + c] = M(Object.assign({ color: c }, o)));
function gunModel(g) {
  const grp = new T.Group(), L = g.len, id = g.id;
  const metal = gmat('m', 0x34373d, { rough: .32, metal: .55 }), steel = gmat('s', 0x7d838c, { rough: .28, metal: .7 }), poly = gmat('p', 0x222327, { rough: .75 });
  const wood = gmat('w', 0x7a4526, { rough: .6 }), acc = gmat('a', g.col, { rough: .45, metal: .2 }), glass = gmat('g', 0x1a3550, { rough: .1, metal: .3 });
  const box = (w, h, d, x, y, z, m, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(BX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; grp.add(o); return o; };
  const cyl = (r, len, x, y, z, m, seg = 12, top = 1, par = grp) => { const o = new T.Mesh(cylGeo(seg, top), m); o.scale.set(r, len, r); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; par.add(o); return o; };
  const cylX = (r, len, x, y, z, m) => { const o = cyl(r, len, x, y, z, m); o.rotation.set(0, 0, Math.PI / 2); return o; };
  const B = .09;
  // shared bits
  const grip = (m, x = 0, z = -.03, h = .14) => { box(.042, h, .062, x, B - .1 - h * .3, z, m, -.28); box(.046, .02, .066, x, B - .1 - h * .78, z - h * .2, m, -.28); };
  const guard = (z0, z1) => { box(.012, .008, z1 - z0, 0, B - .118, (z0 + z1) / 2, metal); box(.012, .04, .008, 0, B - .1, z1, metal); box(.008, .035, .008, 0, B - .095, (z0 + z1) / 2 - .005, steel, -.3); };
  const sights = (zr, zf, y) => { box(.03, .014, .014, 0, y + .008, zr, metal); box(.006, .016, .008, 0, y + .01, zf, metal); };
  const rail = (z0, z1, y) => { box(.03, .012, z1 - z0, 0, y, (z0 + z1) / 2, metal); for (let z = z0 + .015; z < z1; z += .03) box(.034, .008, .012, 0, y + .008, z, metal); };
  const mag = (z, h, m, curve = 0, w = .034) => {
    // straight, or curved forward like a real rifle mag: short overlapping segments along an arc
    const n = curve ? 6 : 1, seg = h / n; let y = B - .1, zz = z;
    for (let i = 0; i < n; i++) { const a = curve * 2 * (i + .5) / n, dy = Math.cos(a) * seg, dz = Math.sin(a) * seg; box(w, seg + .01, .05, 0, y - dy / 2, zz + dz / 2, m, a); y -= dy; zz += dz; }
  };
  const scope = (z, len, y = B + .085) => {
    cyl(.022, len, 0, y, z, metal); cyl(.034, .07, 0, y, z + len / 2 - .02, metal, 14, .65); cyl(.03, .05, 0, y, z - len / 2 + .02, metal, 14, 1.2);
    cyl(.026, .004, 0, y, z + len / 2 + .015, glass); cyl(.018, .03, 0, y + .025, z, metal); cyl(.014, .03, .025, y, z, metal).rotation.set(0, 0, Math.PI / 2);
    for (const s of [-1, 1]) box(.02, y - B - .035, .02, 0, (y + B + .035) / 2 - .005, z + s * len * .28, metal);
  };
  const bipod = (z) => { for (const s of [-1, 1]) box(.012, .2, .012, s * .035, B - .12, z, metal, .3, 0, s * .2); box(.03, .02, .03, 0, B - .025, z - .02, metal); };
  let muzzle = L * .85, spinner = null;
  if (id === 'rpg') {
    cyl(.068, L, 0, B + .03, L * .3, acc, 16);
    cyl(.08, .14, 0, B + .03, L * .3 - L / 2 + .07, metal, 16, .85);
    cyl(.072, .05, 0, B + .03, L * .3 + L / 2 - .02, metal, 16);
    cyl(.05, .2, 0, B + .03, L * .8 + .1, gmat('r', 0x5c6146, { rough: .5 }), 14);
    const head = new T.Mesh(new T.ConeGeometry(.085, .28, 14), gmat('r2', 0x4b5137, { rough: .5 })); head.rotation.x = Math.PI / 2; head.position.set(0, B + .03, L * .8 + .34); grp.add(head);
    cyl(.088, .1, 0, B + .03, L * .8 + .17, gmat('r2', 0x4b5137, { rough: .5 }), 14, .9);
    grip(poly, 0, -.02); grip(poly, 0, L * .32, .12); box(.035, .06, .05, .07, B + .1, L * .18, metal); box(.01, .03, .01, .07, B + .145, L * .18 + .02, glass);
    muzzle = L * .8 + .45;
  } else if (g.spin) {
    spinner = new T.Group(); spinner.position.set(0, B, 0); grp.add(spinner);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cyl(.016, L * .85, Math.cos(a) * .052, Math.sin(a) * .052, L * .5, steel, 8, 1, spinner); }
    for (const z of [L * .3, L * .62, L * .9]) cyl(.075, .02, 0, 0, z, metal, 14, 1, spinner);
    cyl(.07, .26, 0, B, .02, acc, 14); cyl(.06, .12, 0, B, -.17, metal, 14);
    box(.12, .14, .16, 0, B - .12, .04, metal); box(.11, .05, .14, 0, B - .02, .04, poly);
    box(.03, .03, .22, 0, B + .1, 0, poly); box(.03, .06, .03, 0, B + .07, -.09, poly); box(.03, .06, .03, 0, B + .07, .09, poly);
    grip(poly, 0, -.12); box(.1, .08, .12, -.1, B - .14, .02, gmat('am', 0x4b5320, { rough: .7 }));
    muzzle = L * .93;
  } else if (g.kind === 'Pistol' || id === 'twinbuzz' || id === 'flare') {
    const sl = id === 'flare' ? acc : id === 'popper' ? steel : metal, fr = id === 'compact' ? acc : poly;
    if (id === 'flare') { cyl(.03, L * .75, 0, B, L * .4, acc, 14); cyl(.036, .05, 0, B, L * .75, metal); box(.05, .05, .1, 0, B - .02, .0, acc); }
    else {
      box(.046, .052, L, 0, B + .012, L * .38, sl);
      for (let i = 0; i < 4; i++) box(.048, .038, .006, 0, B + .016, L * .38 - L / 2 + .015 + i * .014, metal);
      cyl(.012, .02, 0, B + .004, L * .38 + L / 2 + .005, steel);
      box(.04, .035, L * .82, 0, B - .035, L * .36, fr); sights(L * .38 - L / 2 + .02, L * .38 + L / 2 - .02, B + .038);
      box(.034, .012, L * .35, 0, B - .058, L * .55, metal);
    }
    guard(.0, .07); grip(fr === acc ? acc : poly, 0, -.025);
    if (id === 'twinbuzz') { mag(-.035, .2, metal); box(.012, .05, .03, -.025, B + .02, -.05, metal); }
    else box(.036, .012, .056, 0, B - .205, -.06, metal, -.28);
    muzzle = id === 'flare' ? L * .8 : L * .38 + L / 2 + .02;
  } else if (id === 'thunder') {
    cyl(.022, L * .58, 0, B + .012, L * .55, steel, 12); box(.03, .028, L * .5, 0, B - .012, L * .55, steel);
    box(.008, .022, .02, 0, B + .042, L * .55 + L * .27, steel);
    cyl(.055, .09, 0, B - .005, .07, steel, 6); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .5; cyl(.012, .092, Math.cos(a) * .045, B - .005 + Math.sin(a) * .045, .07, metal, 6); }
    box(.04, .06, .17, 0, B - .01, .07, steel).scale.set(.034, .03, .17); box(.034, .05, .05, 0, B + .02, -.005, steel);
    box(.012, .03, .03, 0, B + .05, -.02, metal, .5);
    guard(.03, .1); box(.046, .15, .066, 0, B - .13, -.03, wood, -.38); box(.05, .02, .07, 0, B - .2, -.065, wood, -.38);
    muzzle = L * .55 + L * .29 + .01;
  } else if (g.pel) {
    const dbl = id === 'double', st = id === 'sweeper' ? poly : wood;
    if (dbl) { for (const s of [-1, 1]) cyl(.022, L * .62, s * .023, B + .005, L * .52, steel, 12); box(.01, .02, L * .6, 0, B + .03, L * .52, metal); }
    else { cyl(.022, L * .64, 0, B + .01, L * .5, metal, 12); cyl(.018, L * .5, 0, B - .035, L * .44, metal, 10); }
    box(.054, .08, .2, 0, B - .01, .07, dbl ? steel : metal);
    if (id === 'breeze') { cyl(.032, .2, 0, B - .035, L * .45, gmat('ps', 0x3a2a20, { rough: .7 }), 10); for (let i = 0; i < 5; i++) cyl(.034, .008, 0, B - .035, L * .37 + i * .035, metal, 10); }
    if (dbl) box(.06, .04, .22, 0, B - .04, L * .3, wood);
    if (id === 'sweeper') { cylX(.09, .06, 0, B - .12, .12, metal); cylX(.03, .07, 0, B - .12, .12, acc); rail(.0, .2, B + .05); }
    else sights(.0, L * .82, B + .03);
    guard(.0, .08); box(.044, .12, .06, 0, B - .1, -.035, st, -.5);
    box(.05, .08, .32, 0, B - .06, -.24, st, .12); box(.052, .1, .03, 0, B - .08, -.4, gmat('bp', 0x1a1a1a, { rough: .9 }), .12);
    if (!dbl) box(.004, .03, .5, .03, B - .02, L * .3, acc);
    muzzle = L * .5 + L * .32 + .01; if (dbl) muzzle = L * .52 + L * .31;
  } else {
    const sniper = !!g.scope, lmg = id === 'buzzsaw', gl = id === 'thumper', woody = id === 'ranger' || id === 'bulldog';
    const fur = woody ? wood : poly, bar = sniper ? .016 : .014;
    if (gl) {
      cyl(.045, L * .45, 0, B + .01, L * .58, metal, 14); cyl(.05, .03, 0, B + .01, L * .8, steel, 14);
      cyl(.085, .16, 0, B - .03, .12, acc, 12); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cyl(.022, .165, Math.cos(a) * .055, B - .03 + Math.sin(a) * .055, .12, metal, 8); }
      box(.05, .05, .32, 0, B + .065, .14, metal); grip(poly, 0, -.04); guard(-.01, .06); box(.04, .1, .05, 0, B - .08, L * .45, poly, .2);
      box(.03, .06, .3, 0, B - .02, -.22, metal); box(.05, .1, .03, 0, B - .04, -.38, poly);
      muzzle = L * .82;
    } else {
      // receiver, handguard, barrel, muzzle device
      box(.05, .06, .26, 0, B + .005, .04, metal); box(.046, .05, .2, 0, B - .045, .03, id === 'patrol' ? acc : metal);
      rail(-.08, .17 + (sniper ? 0 : .05), B + .043);
      const hgL = L * (sniper ? .3 : .34); box(.054, .062, hgL, 0, B, .17 + hgL / 2, woody ? wood : sniper ? fur : metal);
      if (!woody && !sniper) for (let i = 0; i < 4; i++) box(.056, .014, .028, 0, B + .015, .2 + i * hgL / 4.4, poly);
      const bEnd = L * .82; cyl(bar, bEnd - .17 - hgL, 0, B + .005, .17 + hgL + (bEnd - .17 - hgL) / 2, steel, 10);
      cyl(bar * 1.9, .07, 0, B + .005, bEnd, metal, id === 'hammer' ? 6 : 10);
      if (id === 'hammer') for (const s of [-1, 1]) box(.01, .02, .04, s * .03, B + .005, bEnd, metal);
      if (!sniper && !lmg) { box(.008, .05, .012, 0, B + .04, .17 + hgL + .01, metal); box(.02, .02, .02, 0, B + .02, .17 + hgL + .01, metal); }
      // mag, grip, stock
      if (sniper) { box(.036, .06, .07, 0, B - .09, .07, metal); cyl(.012, .05, .04, B + .02, -.03, steel).rotation.set(0, 0, Math.PI / 2); const k = new T.Mesh(sphereGeo(8), steel); k.scale.setScalar(.016); k.position.set(.068, B + .015, -.03); grp.add(k); }
      else if (lmg) { box(.1, .13, .11, -.03, B - .11, .07, gmat('lm', 0x4b5320, { rough: .7 })); box(.06, .05, .16, 0, B + .06, .1, metal); box(.02, .05, .02, 0, B + .1, .06, poly); }
      else mag(.07, .17, id === 'bulldog' ? acc : metal, .22);
      grip(fur, 0, -.04); guard(-.02, .045);
      if (sniper) { box(.052, .09, .34, 0, B - .04, -.24, fur); box(.04, .03, .16, 0, B + .03, -.24, fur); box(.054, .12, .03, 0, B - .05, -.41, gmat('bp', 0x1a1a1a, { rough: .9 })); }
      else if (id === 'pusher' || id === 'hornet') { box(.012, .012, .2, .02, B - .01, -.18, metal); box(.012, .012, .2, -.02, B - .01, -.18, metal); box(.05, .08, .015, 0, B - .03, -.28, poly); }
      else { cyl(.02, .2, 0, B - .005, -.18, metal); box(.05, .1, .2, 0, B - .04, -.25, fur, .08); box(.052, .11, .025, 0, B - .05, -.36, gmat('bp', 0x1a1a1a, { rough: .9 }), .08); }
      if (id === 'hornet') box(.03, .08, .035, 0, B - .07, .26, poly, .2);
      if (sniper) scope(.06, L * .32);
      else if (id === 'patrol' || id === 'ranger') { box(.04, .035, .05, 0, B + .07, .05, metal); cyl(.018, .002, 0, B + .07, .077, glass); }
      if (g.scope && id !== 'longshot' || lmg) bipod(L * .55);
      muzzle = bEnd + .04;
    }
  }
  const m = new T.Object3D(); m.position.set(0, B + .01, muzzle); grp.add(m); grp.userData.muzzle = m; grp.userData.spinner = spinner;
  return grp;
}
function syncGunModel() {
  const P = G.player; if (!P) return;
  const want = gunOut() ? S.gun : '';
  if (want === WP.modelId) return;
  WP.reload = 0; WP.spin = 0;
  if (WP.model) { WP.model.parent && WP.model.parent.remove(WP.model); WP.model = null; }
  WP.modelId = want;
  if (!want) return;
  WP.model = gunModel(GUN[want]); WP.model.position.set(0, -.56, .02); WP.model.rotation.x = Math.PI / 2; WP.model.scale.setScalar(1.5);
  P.rig.p.armR.add(WP.model);
}

// ---------- helpers ----------
// ray against an upright cylinder: returns the distance along the (unit) ray, or Infinity
function rayCyl(o, d, cx, cy, cz, r, h) {
  const wx = o.x - cx, wz = o.z - cz, dd = d.x * d.x + d.z * d.z; if (dd < 1e-6) return Infinity;
  const b = wx * d.x + wz * d.z, c = wx * wx + wz * wz - r * r, disc = b * b - dd * c; if (disc < 0) return Infinity;
  const t = (-b - Math.sqrt(disc)) / dd; if (t < 0) return Infinity;
  const y = o.y + d.y * t; return y >= cy && y <= cy + h ? t : Infinity;
}
// ray vs a car-shaped box turned by yaw (hw/hl half width/length, h height from cy); Infinity on a miss
function rayBox(o, d, cx, cy, cz, yaw, hw, h, hl) {
  const c = Math.cos(yaw), s = Math.sin(yaw), wx = o.x - cx, wz = o.z - cz;
  const lo = [wx * c - wz * s, o.y - cy, wx * s + wz * c], ld = [d.x * c - d.z * s, d.y, d.x * s + d.z * c], mn = [-hw, 0, -hl], mx = [hw, h, hl];
  let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(ld[i]) < 1e-8) { if (lo[i] < mn[i] || lo[i] > mx[i]) return Infinity; continue; }
    let a = (mn[i] - lo[i]) / ld[i], b = (mx[i] - lo[i]) / ld[i]; if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return Infinity;
  }
  return t0;
}
function bleed(p, dir, n) {
  n = Math.max(2, Math.round(n * G.quality.parts));
  for (let i = 0; i < n; i++) spawnFX(FX.puff, { x: p.x, y: p.y, z: p.z, vx: dir.x * rand(1, 4) + rand(-1.5, 1.5), vy: rand(.5, 3.5), vz: dir.z * rand(1, 4) + rand(-1.5, 1.5), life: rand(.35, .8), s: rand(.06, .14), g: -16, drag: .6, col: bloodOn() ? pick(BLOOD) : pick(CONFETTI) });
}
function bloodPool(x, z, size) {
  if (!bloodOn()) return;
  if (!WP.poolGeo) WP.poolGeo = new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  let q = WP.pools.length >= 40 ? WP.pools.shift() : null;
  if (!q) { const m = new T.Mesh(WP.poolGeo, new T.MeshBasicMaterial({ color: 0x6e0a0e, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; q = { m }; G.scene.add(m); }
  q.t = 0; q.size = size * rand(.8, 1.2); q.m.position.set(x + rand(-.2, .2), groundAt(x, z, 50) + .04, z + rand(-.2, .2)); q.m.scale.setScalar(.01); q.m.visible = true; q.m.material.opacity = .85;
  WP.pools.push(q);
}
function tracer(a, b, col) {
  let t = WP.tracers.find(q => q.t >= q.life);
  if (!t) { if (WP.tracers.length >= 12) return; const m = new T.Mesh(BX, new T.MeshBasicMaterial({ color: 0xfff1a8, transparent: true, opacity: .9 })); G.scene.add(m); t = { m }; WP.tracers.push(t); }
  const len = a.distanceTo(b); t.t = 0; t.life = .06; t.m.visible = true; t.m.material.color.set(col || 0xfff1a8);
  t.m.position.copy(a).lerp(b, .5); t.m.lookAt(b); t.m.scale.set(.035, .035, len);
}
function muzzlePos(out) { if (WP.model) WP.model.userData.muzzle.getWorldPosition(out); else out.copy(G.player.pos).add(V3(0, 1.3, 0)); return out; }

// ---------- people, dogs, cars ----------
function hurtPed(p, dir, o) {
  if (p.rag) return false;
  const at = V3(p.x, p.y + 1.25, p.z);
  bleed(at, dir, o.dead || o.wound ? 14 : 5);
  if (o.dead || o.wound) bloodPool(p.x + dir.x * .6, p.z + dir.z * .6, rand(.7, 1.1));
  knockPed(p, V3(dir.x * o.force, o.up, dir.z * o.force), { dead: o.dead, quiet: true, force: true });
  if (o.dead || o.wound) { addHeat(2.5, 'You shot someone'); S.st.kills = (S.st.kills || 0) + 1; if (S.st.kills >= 1) achieve('armed'); }
  else addHeat(1.2, 'You punched someone');
  sfx('bonk', { pos: at, p: rand(.7, 1) });
  return true;
}
// dogs and cats: a punch sends them flying, a bullet or a blast kills them (a new one turns up later)
function hurtDog(d, dir, power, kill) {
  if (d.dead || (d.fly && !kill)) return;
  d.fly = { t: 0, vx: dir.x * power, vz: dir.z * power, vy: (kill ? 2.5 : 4) + power * .3, rot: 0, spin: rand(-9, 9) };
  bleed(V3(d.x, d.y + (d.cat ? .4 : .6), d.z), dir, kill ? 10 : 6); sfx('squeak', { pos: V3(d.x, 1, d.z), p: d.cat ? 1.5 : 1 });
  const who = d.cat ? 'a cat' : 'a dog';
  if (kill) { d.dead = .001; S.st.pets = (S.st.pets || 0) + 1; addHeat(2.5, 'You killed ' + who); }
  else addHeat(2, 'You hurt ' + who);
}
// cars: around 5 or 6 shots and the driver loses it, swerves off and crashes (cop cars take a few more)
function damageCar(c, dmg, dir, isCop) {
  const pos = isCop ? c.pos : V3(c.x, c.y, c.z);
  spawnFX(FX.puff, { x: pos.x - dir.x, y: pos.y + 1, z: pos.z - dir.z, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), life: .25, s: .12, g: -10, col: 0xffd23f });
  sfx('impact', { pos, p: rand(1.6, 2.2), v: .5 });
  if (isCop) addHeat(.6, 'You shot at the police', null);
  if (isCop ? c.wreck : c.knock || c.swerve) return;
  if (!c.hitMax) c.hitMax = isCop ? 7 + (Math.random() * 2 | 0) : 5 + (Math.random() * 2 | 0);
  c.hits = (c.hits || 0) + (dmg >= 120 ? 2 : 1);
  if (c.hits >= c.hitMax) { c.hits = 0; c.hitMax = 0; if (isCop) crashCop(c, dir); else c.swerve = { t: 0, side: Math.random() < .5 ? -1 : 1 }; }
}
function crashCop(c, dir) {
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), sp = Math.max(8, c.sp || 0);
  c.wreck = { t: 0, vx: fx * sp * .8 + dir.x * 3, vz: fz * sp * .8 + dir.z * 3, vy: 3, roll: 0, rs: Math.random() < .4 ? rand(-6, 6) : 0, crash: true, spin: rand(-4, 4) };
  sfx('crash', { pos: c.pos }); shake(.15);
  addHeat(3, 'You crashed a police car', null);
}
function blowCar(c, from, power) {
  if (c.knock && c.knock.boom) return;
  const ox = c.x - from.x, oz = c.z - from.z, d = Math.hypot(ox, oz) || 1;
  c.knock = { t: 0, vx: ox / d * power * .45, vz: oz / d * power * .45, vy: 9 + power * .6, spin: rand(-5, 5), roll: 0, rs: rand(-7, 7), boom: true };
  c.swerve = null; c.hits = 0; c.burnT = 5;
  LIFE.carMesh.setColorAt(c.i, tmpC.set(0x222222));
}
function wreckCop(c, from) {
  if (c.wreck) return;
  const ox = c.pos.x - from.x, oz = c.pos.z - from.z, d = Math.hypot(ox, oz) || 1;
  c.wreck = { t: 0, vx: ox / d * 8, vz: oz / d * 8, vy: 12, roll: 0, rs: rand(-6, 6) };
  addHeat(4, 'You blew up a police car', null); achieve('kaboom');
}
// boom: knocks and kills people, flings dogs, blows up cars and cop cars, throws you if you're too close
function explodeAt(at, r, why) {
  if (GIG.discs.length) skeetBlast(at, r);
  sfx('boom', { pos: at }); shake(clamp(1.2 - G.player.pos.distanceTo(at) / 40, .1, 1));
  for (let i = 0; i < Math.round(22 * G.quality.parts) + 6; i++) spawnFX(FX.puff, { x: at.x, y: at.y, z: at.z, vx: rand(-1, 1) * r * 1.2, vy: rand(1, 2.5) * r * .8, vz: rand(-1, 1) * r * 1.2, life: rand(.4, .9), s: rand(.07, .14) * r, grow: 1.5, drag: 2.5, col: pick([0xff8a1f, 0xffd23f, 0xff5a1f, 0xfff1a8]) });
  for (let i = 0; i < Math.round(14 * G.quality.parts) + 4; i++) spawnFX(FX.puff, { x: at.x, y: at.y + .5, z: at.z, vx: rand(-1, 1) * r * .5, vy: rand(1, 3), vz: rand(-1, 1) * r * .5, life: rand(1.2, 2.2), s: rand(.09, .16) * r, grow: 1.2, drag: 1.5, col: pick([0x3a3a3a, 0x555555, 0x6b6b6b]) });
  let blown = 0;
  for (const p of LIFE.peds) {
    if (p.rag) continue;
    const dx = p.x - at.x, dz = p.z - at.z, d = Math.hypot(dx, dz);
    if (d < r && Math.abs(p.y - at.y) < r) { const k = 1 - d / r; hurtPed(p, V3(dx / (d || 1), 0, dz / (d || 1)), { dead: true, force: 6 + k * 14, up: 6 + k * 10 }); goreBlast(p, at, k); }
  }
  // bodies already on the ground get torn apart too
  for (const p of LIFE.peds) { if (!p.rag || p.rag.t < .05) continue; const q = ragdollPos(p.rag.rd), d = Math.hypot(q.x - at.x, q.z - at.z); if (d < r * .8) goreBlast(p, at, 1 - d / r); }
  for (const dg of LIFE.dogs) { const dx = dg.x - at.x, dz = dg.z - at.z, d = Math.hypot(dx, dz); if (d < r) hurtDog(dg, V3(dx / (d || 1), 0, dz / (d || 1)), 10, true); }
  const n = Math.min(LIFE.cars.length, G.quality.cars);
  for (let i = 0; i < n; i++) { const c = LIFE.cars[i], d = Math.hypot(c.x - at.x, c.z - at.z); if (d < r + 1 && Math.abs(c.y - at.y) < r) { blowCar(c, at, 4 + (1 - d / (r + 1)) * 8); blown++; } }
  blown += parkedBlast(at, r, why === 'parked');
  for (const c of POL.cars) if (Math.hypot(c.pos.x - at.x, c.pos.z - at.z) < r + 1.2 && Math.abs(c.pos.y - at.y) < r + 1) wreckCop(c, at);
  heliBlast(at, r);
  const P = G.player, pd = Math.hypot(P.pos.x - at.x, P.pos.z - at.z);
  if (P.state === 'walk' && pd < r * .5) { const k = 1 - pd / (r * .5); knockPlayer(V3((P.pos.x - at.x) / (pd || 1) * 9 * k, 6 + 8 * k, (P.pos.z - at.z) / (pd || 1) * 9 * k), 'boom'); }
  const v = G.myVehicle; if (v) { const vd = Math.hypot(v.pos.x - at.x, v.pos.z - at.z); if (vd < r) { v.vel.x += (v.pos.x - at.x) / (vd || 1) * 8; v.vel.z += (v.pos.z - at.z) / (vd || 1) * 8; v.vy = (v.vy || 0) + 5; v.crash(14); } }
  barrelsBlast(at, r);
  if (why === 'meteor') return;
  if (blown) { addHeat(2 * blown, 'You blew up a car', at); S.st.booms = (S.st.booms || 0) + blown; if (why !== 'car' && why !== 'parked') achieve('kaboom'); }
  else addHeat(.8, 'Explosions in town', at);
}

// ---------- shooting ----------
const _o = V3(), _d = V3(), _m = V3(), _e = V3();
function fireGun(g) {
  const cam = G.camera, P = G.player;
  cam.getWorldDirection(_d);
  _o.copy(CAM.look);
  muzzlePos(_m);
  WP.kick = Math.min(1, WP.kick + (g.pel ? .6 : g.dmg > 90 || g.proj ? .8 : .25));
  if (S.set.shake) { CAM.pitch = clamp(CAM.pitch - (g.pel || g.dmg > 90 ? .02 : .006), -.35, 1.25); CAM.yaw += rand(-.004, .004); }
  WP.flashT = .05;
  sfx('shot', { p: g.proj ? .6 : g.dmg > 140 ? .55 : g.pel ? .7 : g.len < .45 ? 1.3 : 1, big: g.pel || g.dmg > 90 ? 1 : 0, v: .9 });
  if (g.proj) {
    // aim the projectile from the muzzle at the point under the crosshair
    const far = rayFrac(_o.x, _o.y, _o.z, _o.x + _d.x * 120, _o.y + _d.y * 120, _o.z + _d.z * 120) * 120;
    _e.copy(_o).addScaledVector(_d, Math.max(4, far)); const dir = _e.clone().sub(_m).normalize();
    WP.shots.push({ g, p: _m.clone(), v: dir.multiplyScalar(g.proj.v), t: 0, mesh: shotMesh(g) });
    if (g.id === 'rpg') sfx('whoosh', { pos: _m });
    return;
  }
  // gunshots scare people and the police notice
  for (const p of LIFE.peds) if (!p.rag && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 35) p.flee = rand(5, 9);
  const atRange = GIG.on && GIG.on.id === 'skeet';
  if (POL.heat < 2.6 && !atRange) addHeat(.12, 'Gunshots reported');
  const carHit = new Set(), pedHit = new Map();
  for (let k = 0; k < (g.pel || 1); k++) {
    const s = g.spread * (1 - WP.ads * (g.scope ? .9 : .55)) * (1 + WP.spin * .3) * (P.hspeed > 6 ? 1.8 : 1);
    const d = _d.clone(); d.x += rand(-s, s); d.y += rand(-s, s) * .7; d.z += rand(-s, s); d.normalize();
    const range = g.scope ? 400 : g.pel ? 60 : 180;
    let best = rayFrac(_o.x, _o.y, _o.z, _o.x + d.x * range, _o.y + d.y * range, _o.z + d.z * range) * range, hit = null;
    for (const p of LIFE.peds) { if (p.rag) continue; const t = rayCyl(_o, d, p.x, p.y, p.z, .42, 2); if (t < best) { best = t; hit = ['ped', p]; } }
    for (const a of DET.actors) { if (a.rag) continue; const t = rayCyl(_o, d, a.x, a.y, a.z, .45 * a.sc, 2 * a.sc); if (t < best) { best = t; hit = ['det', a]; } }
    for (const b of MAY.brl) { if (b.t > 0 || b.fuse) continue; const t = rayCyl(_o, d, b.x, b.y, b.z, .45, 1.1); if (t < best) { best = t; hit = ['brl', b]; } }
    for (const dg of LIFE.dogs) { if (dg.dead || dg.mi >= (dg.cat ? 8 : 12)) continue; const t = dg.cat ? rayCyl(_o, d, dg.x, dg.y, dg.z, .38, .75) : rayCyl(_o, d, dg.x, dg.y, dg.z, .5, 1); if (t < best) { best = t; hit = ['dog', dg]; } }
    const n = Math.min(LIFE.cars.length, G.quality.cars);
    for (let i = 0; i < n; i++) { const c = LIFE.cars[i]; const t = rayBox(_o, d, c.x, c.y, c.z, c.yaw, 1.1, 1.7, 2.3); if (t < best) { best = t; hit = ['car', c]; } }
    for (const c of POL.cars) { if (c.wreck) continue; const t = rayBox(_o, d, c.pos.x, c.pos.y, c.pos.z, c.yaw, 1.15, 1.9, 2.35); if (t < best) { best = t; hit = ['cop', c]; } }
    for (const h of HELI.cops) { if (h.down) continue; const t = rayHeli(_o, d, h); if (t < best) { best = t; hit = ['heli', h]; } }
    if (atRange) { const t = skeetRay(_o, d); if (t < best) { best = t; hit = ['disc', GIG.rayHit]; } }
    // the world ray stops a little short of the ground, so bodies lying there get some slack
    const rh = rayRagdolls(_o, d, hit ? best : best + 1.4); if (rh) { best = rh[0]; hit = ['ped', rh[1], rh[2]]; }
    const end = _o.clone().addScaledVector(d, best);
    if (k < 3) tracer(_m, end);
    if (!hit) { if (best < range - 1) puff(end, 2, 0xc8c2b4, { sp: .6, up: .6, life: .4 }); continue; }
    const dmg = g.dmg;
    if (hit[0] === 'brl') { barrelPop(hit[1], 0); continue; }
    if (hit[0] === 'det') { detShot(hit[1], d, true); continue; }
    if (hit[0] === 'disc') skeetHit(hit[1]);
    else if (hit[0] === 'ped') { const e = pedHit.get(hit[1]); if (e) e.dmg += dmg; else pedHit.set(hit[1], { dmg, d, at: end, k: hit[2] }); }
    else if (hit[0] === 'dog') hurtDog(hit[1], d, 3 + dmg * .02, true);
    else if (hit[0] === 'heli') heliDamage(hit[1], dmg, d);
    else if (!carHit.has(hit[1])) { carHit.add(hit[1]); damageCar(hit[1], dmg, d, hit[0] === 'cop'); }
  }
  for (const [p, e] of pedHit) shootPed(p, e.d, e.dmg, e.at, e.k);
}
function shotMesh(g) {
  const m = new T.Mesh(g.id === 'rpg' ? new T.ConeGeometry(.1, .45, 8).rotateX(Math.PI / 2) : sphereGeo(8), new T.MeshBasicMaterial({ color: g.id === 'flare' ? 0xff6fae : g.id === 'rpg' ? 0x6b705c : 0x3d405b }));
  if (g.id !== 'rpg') m.scale.setScalar(g.id === 'flare' ? .12 : .1);
  G.scene.add(m); return m;
}
function stepShots(dt) {
  for (const s of WP.shots.slice()) {
    s.t += dt; s.v.y -= s.g.proj.g * dt;
    const a = s.p.clone(); s.p.addScaledVector(s.v, dt);
    s.mesh.position.copy(s.p); s.mesh.lookAt(s.p.clone().add(s.v));
    if (s.g.id !== 'thumper') puff(s.p, 1, s.g.id === 'flare' ? 0xff6fae : 0xdddddd, { sp: .2, up: .2, life: s.g.id === 'rpg' ? .9 : .4 });
    const len = a.distanceTo(s.p), dir = s.p.clone().sub(a).normalize();
    let hitT = rayFrac(a.x, a.y, a.z, s.p.x, s.p.y, s.p.z) < 1 ? 0 : -1;
    if (hitT < 0) {
      for (const p of LIFE.peds) if (!p.rag && rayCyl(a, dir, p.x, p.y, p.z, .5, 2) < len) hitT = 0;
      for (const c of LIFE.cars) if (rayBox(a, dir, c.x, c.y, c.z, c.yaw, 1.2, 1.8, 2.4) < len) hitT = 0;
      for (const h of HELI.cops) if (!h.down && rayHeli(a, dir, h) < len) hitT = 0;
      for (const c of POL.cars) if (!c.wreck && rayBox(a, dir, c.pos.x, c.pos.y, c.pos.z, c.yaw, 1.25, 2, 2.45) < len) hitT = 0;
    }
    if (hitT >= 0 || s.t > 5) {
      G.scene.remove(s.mesh); WP.shots.splice(WP.shots.indexOf(s), 1);
      explodeAt(a, s.g.boom, s.g.id);
    }
  }
}

// ---------- punching ----------
function punch() {
  const P = G.player; WP.punchT = .28; WP.punchCd = .45; sfx('jump', { p: .6, v: .5 });
  const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
  P.yaw = CAM.yaw;
  let hitSomething = false;
  for (const a of DET.actors) { if (a.rag) continue; const dx = a.x - P.pos.x, dz = a.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 1.9 && (dx * fx + dz * fz) / (d || 1) > .35 && Math.abs(a.y - P.pos.y) < 1.5) { detShot(a, V3(fx, 0, fz), false); hitSomething = true; break; } }
  if (!hitSomething) for (const p of LIFE.peds) {
    if (p.rag) continue;
    const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.9 && (dx * fx + dz * fz) / (d || 1) > .35 && Math.abs(p.y - P.pos.y) < 1.5) { hurtPed(p, V3(fx, 0, fz), { dead: false, force: 6, up: 3.5 }); hitSomething = true; break; }
  }
  if (!hitSomething) for (const dg of LIFE.dogs) { if (dg.dead) continue; const dx = dg.x - P.pos.x, dz = dg.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 1.6 && (dx * fx + dz * fz) / (d || 1) > .35) { hurtDog(dg, V3(fx, 0, fz), 5); hitSomething = true; break; } }
  if (hitSomething) { sfx('punch', { pos: P.pos }); shake(.15); }
}

// ---------- per-step update (called from stepSim) ----------
function weaponsStep(dt) {
  const P = G.player; if (!P) return;
  syncGunModel();
  WP.cd -= dt; WP.punchCd -= dt; WP.flashT -= dt; WP.kick = damp(WP.kick, 0, 10, dt);
  stepShots(dt); goreUpdate(dt);
  for (const t of WP.tracers) { t.t += dt; t.m.visible = t.t < t.life; }
  for (const q of WP.pools) { q.t += dt; q.m.scale.setScalar(Math.min(q.size, .1 + q.t * .7)); if (q.t > 25) q.m.material.opacity = Math.max(0, .85 - (q.t - 25) / 5); q.m.visible = q.t < 30; }
  if (P.state !== 'walk') { WP.reload = 0; WP.spin = 0; return; }
  // Q: next gun you own (draws it if it was hidden). G: conceal or draw. I: inventory
  if (IN.pressed('KeyQ')) {
    const list = GUNS.filter(g => S.own.guns.includes(g.id)).map(g => g.id);
    if (!list.length) toast('Buy a gun at Ka-Blam Arms (the red shop across from the depot).', '', '🔫');
    else { S.gun = S.hol && S.gun ? S.gun : list[(list.indexOf(S.gun) + 1) % list.length]; S.hol = false; WP.reload = 0; sfx('load', { p: .7 }); saveSoon(); }
  }
  // 1-9: straight to the Nth gun you own (in shop order); 0 puts it away. With fists out 1-3 are emotes
  for (let k = 0; k <= 9; k++) {
    if (!IN.pressed('Digit' + k) || (k >= 1 && k <= 3 && !gunOut())) continue;
    const list = GUNS.filter(g => S.own.guns.includes(g.id)).map(g => g.id);
    if (k === 0) { if (S.gun && !S.hol) setConceal(true); }
    else if (list[k - 1]) { const id = list[k - 1]; if (S.gun !== id || S.hol) { S.gun = id; S.hol = false; WP.reload = 0; sfx('load', { p: .7 }); toast(k + ' · ' + GUN[id].name, '', '🔫'); saveSoon(); } }
  }
  if (IN.pressed('KeyG') && S.gun && GUN[S.gun]) setConceal(!S.hol);
  brandishStep(dt);
  // right click: punch
  // right click: aim down the sights with a gun out, punch with your fists
  const gOut = gunOut();
  WP.ads = damp(WP.ads, gOut && IN.down('Mouse2') && WP.reload <= 0 ? 1 : 0, 14, dt);
  if (!gOut && IN.pressed('Mouse2') && WP.punchCd <= 0 && !P.held) punch();
  if (WP.punchT > 0) { WP.punchT -= dt; const a = P.rig.p.armL; a.rotation.x = -1.55; a.rotation.z = -.35; }
  const g = gOut ? GUN[S.gun] : null;
  if (!g) { WP.spin = 0; return; }
  if (WP.mag[g.id] === undefined) WP.mag[g.id] = g.mag;
  // aim: face where the camera looks, gun arm up (both arms for long guns)
  P.yaw = dampAng(P.yaw, CAM.yaw, 18, dt);
  const ar = P.rig.p.armR, al = P.rig.p.armL, aimX = -1.5 + CAM.pitch * .6 - WP.kick * .35;
  ar.rotation.x = aimX; ar.rotation.z = .05;
  if (g.len > .45 && WP.punchT <= 0) { al.rotation.x = aimX + .05; al.rotation.z = -.62; }
  if (WP.reload > 0) {
    WP.reload -= dt; ar.rotation.x = -.9;
    if (WP.reload <= 0) { WP.mag[g.id] = g.mag; sfx('load'); }
    return;
  }
  if (IN.pressed('KeyT') && WP.mag[g.id] < g.mag) { WP.reload = g.rel; sfx('drop', { p: .8 }); return; }
  const trig = IN.down('Mouse0'), tap = IN.pressed('Mouse0');
  if (g.spin) WP.spin = trig ? Math.min(1, WP.spin + dt * 2.2) : Math.max(0, WP.spin - dt * 1.5);
  if (WP.model && WP.model.userData.spinner) WP.model.userData.spinner.rotation.z += WP.spin * dt * 40;
  const want = g.auto ? trig : tap;
  if (want && WP.cd <= 0 && (!g.spin || WP.spin >= .99)) {
    if (WP.mag[g.id] <= 0) { WP.reload = g.rel; sfx('drop', { p: .8 }); return; }
    WP.mag[g.id]--; WP.cd = 1 / g.rps; fireGun(g);
    if (WP.mag[g.id] <= 0) WP.reload = g.rel;
  }
}
function weaponsReset() {
  for (const s of WP.shots) G.scene.remove(s.mesh); WP.shots.length = 0;
  for (const q of WP.pools) q.m.visible = false;
  WP.reload = 0; WP.spin = 0; WP.cd = 0; WP.ads = 0;
}

// ---------- HUD: crosshair and weapon readout ----------
let _wpHud = '';
function weaponsHud() {
  const g = gunOut() ? GUN[S.gun] : null, xh = $('#xhair'), wl = $('#hWeap'); if (!xh || !wl) return;
  document.body.classList.toggle('armed', S.own.guns.length > 0);
  const key = !G.playing || UI.screen ? '' : g ? `${g.id}|${WP.mag[g.id]}|${WP.reload > 0 ? 1 : 0}` : G.player && G.player.state === 'walk' && S.own.guns.length ? 'fists' + S.hol + S.gun : '';
  const scoped = !!(g && g.scope && WP.ads > .85 && G.playing && !UI.screen), sc = $('#scope'); if (sc) sc.hidden = !scoped;
  xh.hidden = !g || !G.playing || scoped; if (g) { xh.classList.toggle('kick', WP.kick > .3); xh.classList.toggle('ads', WP.ads > .5); }
  const tp = $('#tPunch'); if (tp) { const t = g ? '🎯' : '👊'; if (tp.textContent !== t) tp.textContent = t; }
  if (key === _wpHud) return; _wpHud = key;
  wl.hidden = !key;
  if (!key) return;
  wl.innerHTML = g ? `<b>${esc(g.name)}</b><span>${WP.reload > 0 ? 'Reloading…' : `${WP.mag[g.id] === undefined ? g.mag : WP.mag[g.id]} / ${g.mag}`}</span><small>Right click aim · Q / 1–9 switch · G hide · I bag · T reload</small>` : S.hol && GUN[S.gun] ? `<b>🧥 ${esc(GUN[S.gun].name)} hidden</b><small>G draw · I bag · Q next</small>` : `<b>👊 Fists</b><small>Q for your guns · I bag</small>`;
}

// ---------- concealing, being seen with a gun, and the inventory bag ----------
function setConceal(on) {
  S.hol = on; WP.reload = 0; WP.ads = 0; saveSoon();
  sfx(on ? 'drop' : 'load', { p: on ? 1.3 : .7, v: .6 });
  toast(on ? `${GUN[S.gun].name} hidden. Cops won't notice it.` : `${GUN[S.gun].name} out.`, '', on ? '🧥' : '🔫');
}
// a gun in your hand scares people nearby, and a cop who sees it for a moment gives you a star
function brandishStep(dt) {
  if ((WP.seeT = (WP.seeT || 0) - dt) > 0) return; WP.seeT = .25;
  if (!gunOut()) { WP.brand = 0; return; }
  const P = G.player;
  for (const p of LIFE.peds) if (!p.rag && !p.flee && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 9) p.flee = rand(3, 6);
  if (!polOn() || POL.stars > 0 || POL.bustedT > 0 || (GIG.on && GIG.on.id === 'skeet')) { WP.brand = 0; return; }
  if (copSees(P.pos)) {
    WP.brand = (WP.brand || 0) + .25;
    if (WP.brand === .25 && !S.st.holTip) { S.st.holTip = 1; toast('A cop is looking. Press G to hide your gun.', '', '👮'); }
    if (WP.brand >= 1.75) { WP.brand = 0; addHeat(1.2, 'A cop saw your gun', null); }
  } else WP.brand = Math.max(0, (WP.brand || 0) - .25);
}
// small pictures of each gun for the bag, drawn once by a tiny offscreen renderer
function gunThumb(id) {
  WP.thumbs = WP.thumbs || {};
  if (WP.thumbs[id]) return WP.thumbs[id];
  if (!WP.thumbR) {
    try { WP.thumbR = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return ''; }
    WP.thumbR.setSize(240, 120, false);
    const sc = WP.thumbS = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x8a7a66, 1)); const dl = new T.DirectionalLight(0xffffff, 1.3); dl.position.set(2, 3, 2.5); sc.add(dl);
    WP.thumbC = new T.PerspectiveCamera(26, 2, .05, 50); WP.thumbC.position.set(-2.6, .35, 0); WP.thumbC.lookAt(0, 0, 0);
  }
  const m = gunModel(GUN[id]), bb = new T.Box3().setFromObject(m), c = bb.getCenter(V3()), sz = bb.getSize(V3());
  const holder = new T.Group(); m.position.sub(c); holder.add(m); holder.scale.setScalar(1 / Math.max(sz.x, sz.y, sz.z, .3)); WP.thumbS.add(holder);
  WP.thumbR.render(WP.thumbS, WP.thumbC); WP.thumbs[id] = WP.thumbR.domElement.toDataURL(); WP.thumbS.remove(holder);
  return WP.thumbs[id];
}
function openInventory() {
  if (!S.own.guns.length) { toast('Your bag is empty. Buy guns at Ka-Blam Arms.', '', '🎒'); return; }
  openScreen('inv', { inGame: true });
}
SCREENS.inv = () => {
  const own = GUNS.filter(g => S.own.guns.includes(g.id));
  const cards = own.map((g, i) => { const cur = S.gun === g.id, mag = WP.mag[g.id] === undefined ? g.mag : WP.mag[g.id];
    return `<button class="card invc ${cur ? 'sel' : ''}" data-act="ginv" data-g="${g.id}">${cur ? `<span class="tag">${S.hol ? 'HIDDEN' : 'IN HAND'}</span>` : ''}<img alt="" data-thumb="${g.id}"><h3>${esc(g.name)}</h3><span>${g.kind}</span><span class="ammo">${g.boom ? '💥 ' : ''}${mag} / ${g.mag}</span></button>`; }).join('');
  const body = `<p class="note">Pick a gun to hold. Hidden guns can't be seen by the police, and people won't run from you.</p><div class="grid invg">${cards}</div>`;
  const foot = `<button class="btn ghost" data-act="gfists">👊 Fists (hide gun)</button>${S.gun ? `<button class="btn teal" data-act="ghide">${S.hol ? '🔫 Draw' : '🧥 Conceal'} ${esc(GUN[S.gun].name)}</button>` : ''}`;
  return wrap(panel(`🎒 Your bag <span class="pill" style="font-size:14px;margin-left:8px">${own.length} gun${own.length === 1 ? '' : 's'}</span>`, body, foot));
};
SCREENS.invAfter = () => { for (const im of document.querySelectorAll('img[data-thumb]')) { const u = gunThumb(im.dataset.thumb); if (u) im.src = u; } };
bus.on('key', code => {
  if (code !== 'KeyI' || PHOTO.on) return;
  if (UI.screen === 'inv') closeScreen();
  else if (G.playing && !UI.screen && G.player && G.player.state === 'walk') openInventory();
});

// ---------- the shop screen ----------
SCREENS.guns = () => {
  const sel = UI.tab.gun || GUNS[0].id, g = GUN[sel], L = lvl();
  const cards = GUNS.map(x => { const own = S.own.guns.includes(x.id), lock = x.lvl > L; return `<button class="card ${x.id === sel ? 'sel' : ''} ${lock ? 'locked' : ''}" data-act="gsel" data-g="${x.id}">${S.gun === x.id ? '<span class="tag">EQUIPPED</span>' : ''}<h3>${x.name}</h3><span>${x.kind}</span><span>${own ? 'Owned' : lock ? `🔒 Level ${x.lvl}` : `<span class="price">${money(x.price)}</span>`}</span></button>`; }).join('');
  const dmg = g.boom ? 1 : clamp(g.dmg * (g.pel || 1) / 400, .05, 1), rate = clamp(g.rps / 24, .05, 1), acc = g.boom ? .7 : clamp(1 - g.spread * 9, .05, 1);
  const body = `<div class="gunsel"><div class="gunprev" id="gunPrev"><span>Drag to turn it</span></div><div class="gunstats"><div class="note"><b>${g.name}</b> · ${g.kind}${g.boom ? ' · explodes and blows up cars' : g.pel ? ` · ${g.pel} pellets a shot` : ''}${g.auto ? ' · hold to fire' : ''}${g.spin ? ' (spins up first)' : ''}${g.scope ? ' · scope' : ''}</div>
    ${statBar('Damage', dmg)}${statBar('Fire rate', rate)}${statBar('Accuracy', acc)}${statBar('Magazine', clamp(g.mag / 100, .03, 1))}</div></div>
    <div class="grid">${cards}</div>
    <p class="note" style="font-size:13px">Left click shoots, hold right click to aim (punch with fists), Q switches weapon (or 1–9 while a gun is out), G hides it, I opens your bag, T reloads. Own as many guns as you like. If a cop sees you shooting, or even holding a gun, the police come.</p>`;
  const own = S.own.guns.includes(sel);
  const foot = own ? (S.gun === sel && !S.hol ? `<button class="btn ghost" data-act="gequip" data-g="">Conceal it</button>` : `<button class="btn teal" data-act="gequip" data-g="${sel}">Equip</button>`) : g.lvl > L ? `<button class="btn" disabled>Reach level ${g.lvl}</button>` : `<button class="btn" data-act="gbuy" data-g="${sel}" ${S.m < g.price ? 'disabled' : ''}>Buy for ${money(g.price)}</button>`;
  return wrap(panel(`Ka-Blam Arms <span class="pill money" style="font-size:16px;margin-left:8px"><i class="coin"></i><b>${fmt(S.m)}</b></span>`, body, foot));
};
// a turning 3D look at the selected gun, drawn by a small second renderer that is kept and reused
SCREENS.gunsAfter = () => {
  const box = $('#gunPrev'), g = GUN[UI.tab.gun || GUNS[0].id]; if (!box || !g) return;
  let pv = WP.prev;
  if (!pv) {
    let r; try { r = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 2, .05, 50);
    scene.add(new T.HemisphereLight(0xffffff, 0x8a7a66, .9)); const dl = new T.DirectionalLight(0xffffff, 1.4); dl.position.set(2, 3, 2.5); scene.add(dl);
    const rim = new T.DirectionalLight(0xffd23f, .7); rim.position.set(-2, 1, -2); scene.add(rim);
    const holder = new T.Group(); scene.add(holder);
    pv = WP.prev = { r, scene, cam, holder, id: '', rot: .6, drag: null, run: false };
    const el = r.domElement;
    el.addEventListener('pointerdown', e => { pv.drag = e.clientX; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (pv.drag !== null) { pv.rot += (e.clientX - pv.drag) * .012; pv.drag = e.clientX; } });
    el.addEventListener('pointerup', () => { pv.drag = null; }); el.addEventListener('pointercancel', () => { pv.drag = null; });
  }
  box.appendChild(pv.r.domElement);
  const w = box.clientWidth || 320, h = box.clientHeight || 180;
  pv.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); pv.r.setSize(w, h, false); pv.cam.aspect = w / h; pv.cam.updateProjectionMatrix();
  if (pv.id !== g.id) {
    pv.id = g.id; pv.holder.clear();
    const m = gunModel(g), bb = new T.Box3().setFromObject(m), c = bb.getCenter(V3()), sz = bb.getSize(V3());
    m.position.sub(c); const k = 1 / Math.max(sz.x, sz.y, sz.z, .3); pv.holder.scale.setScalar(k); pv.holder.add(m);
  }
  pv.cam.position.set(0, .2, 1.45 * Math.max(1, 1.6 / pv.cam.aspect)); pv.cam.lookAt(0, 0, 0);
  if (pv.run) return; pv.run = true;
  let last = performance.now();
  const tick = now => {
    if (UI.screen !== 'guns' || !pv.r.domElement.isConnected) { pv.run = false; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (pv.drag === null) pv.rot += dt * .7;
    pv.holder.rotation.set(.12, pv.rot, 0); pv.r.render(pv.scene, pv.cam);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
Object.assign(ACT, {
  gsel: d => { UI.tab.gun = d.g; renderScreen(); },
  gbuy: d => { const g = GUN[d.g]; if (!g || S.own.guns.includes(g.id) || S.m < g.price || g.lvl > lvl()) return; S.m -= g.price; S.own.guns.push(g.id); S.gun = g.id; S.hol = false; sfx('coin'); toast(`You bought the ${g.name}! It's in your bag (I). G hides it.`, 'good', '🔫'); achieve('armed'); if (S.own.guns.length >= GUNS.length) achieve('arsenal'); saveNow(); renderScreen(); },
  gequip: d => { if (d.g && S.own.guns.includes(d.g)) { S.gun = d.g; S.hol = false; } else S.hol = true; sfx('load', { p: .7 }); saveSoon(); renderScreen(); },
  // inventory: pick a gun to hold, or hide it
  ginv: d => { if (!S.own.guns.includes(d.g)) return; S.gun = d.g; S.hol = false; WP.reload = 0; sfx('load', { p: .7 }); saveSoon(); closeScreen(); },
  ghide: () => { if (S.gun) setConceal(!S.hol); closeScreen(); },
  gfists: () => { if (S.gun) setConceal(true); closeScreen(); }
});
