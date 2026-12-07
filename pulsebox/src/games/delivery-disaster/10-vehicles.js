// Vehicles: eight rounded cartoon rides with their own handling, suspension and cargo space.
// Driving uses our own arcade physics (tight and predictable); the body is also a kinematic Rapier body that shoves things.
const VMAT = {};
const vm = (c, o = {}) => { const k = c + JSON.stringify(o); return VMAT[k] || (VMAT[k] = M(Object.assign({ color: c, rim: !o.emissive }, o))); };
const GLASS = () => vm(0x3c5a8a, { rough: .15 });
function paintOf(def, paintId) {
  const p = COS[paintId];
  const base = { van: ['#ffffff', '#ff8a1f'], bike: ['#22c3b4', '#1d2347'], scooter: ['#ff6fae', '#ffffff'], cart: ['#9be22d', '#ffffff'], pickup: ['#3aa0ff', '#1d2347'], truck: ['#ffd23f', '#ff8a1f'], sports: ['#e63946', '#1d2347'], monster: ['#7b5cff', '#ffd23f'], cop: ['#ffffff', '#1d2347'], roadster: ['#ffb627', '#3a1f0b'], phantom: ['#1b1e2e', '#7cf0ff'], hyper: ['#2de0a5', '#0d1b2a'], aurum: ['#ffd24a', '#1a1a1a'], heli: ['#ff8a1f', '#2b2d42'], copheli: ['#f4f6fb', '#1d2347'] }[def.police ? 'copheli' : def.id];
  if (!p || !p.c1) return { c1: base[0], c2: base[1], pat: 0, metal: 0 };
  return { c1: p.c1, c2: p.c2, pat: p.pat || 0, metal: p.metal || 0 };
}
function vehicleModel(def, paintId) {
  const P = paintOf(def, paintId), group = new T.Group(), body = new T.Group(); group.add(body);
  const paint = vm(P.c1, P.metal ? { rough: .25, metal: .7 } : { rough: .45 }), trim = vm(P.c2, { rough: .5 }), dark = vm(0x2b2d42), chrome = vm(0xdfe6f0, { rough: .2, metal: .6 });
  const lightM = vm(0xfff4c2, { emissive: 0xfff0a0 }), tailM = vm(0xff5a4a, { emissive: 0x801010 });
  const add = (g, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, parent = body) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); o.castShadow = true; parent.add(o); return o; };
  const wheels = [], slots = [];
  const wheel = (x, z, r, steer, w = r * .75) => {
    const piv = new T.Group(); piv.position.set(x, r, z); group.add(piv);
    const spin = new T.Group(); piv.add(spin);
    add(cylGeo(16), dark, 0, 0, 0, r, w, r, 0, 0, Math.PI / 2, spin);
    add(cylGeo(10), chrome, x > 0 ? w * .52 : -w * .52, 0, 0, r * .5, .05, r * .5, 0, 0, Math.PI / 2, spin);
    add(BX, vm(0x555a70), 0, 0, 0, w * 1.02, r * 1.7, .12, 0, 0, 0, spin);
    wheels.push({ piv, spin, x, z, r, steer });
  };
  const decals = (w, h, l, y) => {
    if (P.pat === 1) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) add(sphereGeo(8), trim, s * (w / 2 + .01), y + (i % 2 ? .25 : -.2) * h, -l / 2 + (i + .5) * l / 6, .02, .18, .18);
    if (P.pat === 2) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(coneGeo(4), trim, s * (w / 2 + .01), y - h * .1, l * .15 - i * .45, .02, .9 - i * .15, .22, Math.PI / 2, 0, 0);
  };
  let seat = V3(...def.seat), cargoVisible = true, rear = -def.l / 2 - .6;
  switch (def.id) {
    case 'heli': heliBuild({ add, body, paint, trim, dark, chrome, lightM, tailM, slots, police: def.police }); cargoVisible = false; rear = -2; break;
    case 'van': {
      add(roundedBox(2.15, 1.9, 4.5, .45, 2), paint, 0, 1.5, -.05);
      add(roundedBox(2.05, .9, 1.2, .35, 2), paint, 0, 1.0, 2.05);
      add(roundedBox(1.9, .75, .1, .08, 1), GLASS(), 0, 2.05, 1.95, 1, 1, 1, -.35);
      for (const s of [-1, 1]) { add(roundedBox(.08, .62, .9, .06, 1), GLASS(), s * 1.07, 2.05, 1.35); add(BX, trim, s * 1.08, 1.25, -.4, .04, .32, 3.2); }
      add(BX, trim, 0, 2.48, -.4, 1.7, .05, 3); decals(2.15, 1.9, 4.5, 1.5);
      for (const s of [-1, 1]) { add(sphereGeo(8), lightM, s * .72, 1.15, 2.62, .17, .14, .06); add(roundedBox(.25, .35, .06, .04, 1), tailM, s * .9, 1.25, -2.32); }
      add(roundedBox(2.2, .3, .3, .1, 1), dark, 0, .55, 2.6); add(roundedBox(2.2, .3, .3, .1, 1), dark, 0, .55, -2.32);
      wheel(.95, 1.45, .45, true); wheel(-.95, 1.45, .45, true); wheel(.95, -1.5, .45, false); wheel(-.95, -1.5, .45, false);
      for (let i = 0; i < 8; i++) slots.push(V3((i % 2 ? .45 : -.45), .95 + Math.floor(i / 4) * .65, -1.7 + (Math.floor(i / 2) % 2) * .8));
      cargoVisible = false; break;
    }
    case 'bike': {
      add(cylGeo(8), paint, 0, .78, 0, .05, 1.3, .05, 1.15, 0, 0); add(cylGeo(8), paint, 0, .62, -.35, .05, .9, .05, -.4, 0, 0);
      add(cylGeo(8), paint, 0, .95, .55, .045, .7, .045, -.3, 0, 0); add(BX, dark, 0, 1.28, .62, .7, .05, .05);
      add(roundedBox(.22, .08, .36, .04, 1), dark, 0, 1.05, -.25);
      add(roundedBox(.55, .28, .45, .06, 1), vm(0xc98b56), 0, 1.05, .9);
      for (const z of [.72, -.72]) { const piv = new T.Group(); piv.position.set(0, .36, z); group.add(piv); const spin = new T.Group(); piv.add(spin); add(torusGeo(.33, .04), dark, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2, 0, spin); add(BX, chrome, 0, 0, 0, .02, .6, .02, 0, 0, 0, spin); add(BX, chrome, 0, 0, 0, .02, .02, .6, 0, 0, 0, spin); wheels.push({ piv, spin, x: 0, z, r: .36, steer: z > 0 }); }
      slots.push(V3(0, 1.25, .9)); seat = V3(0, .55, -.3); rear = .9; break;
    }
    case 'scooter': {
      add(roundedBox(.62, .55, 1.4, .25, 2), paint, 0, .62, -.15); add(roundedBox(.5, .14, .9, .06, 1), trim, 0, .38, .3);
      add(roundedBox(.5, .9, .3, .14, 1), paint, 0, .85, .75, 1, 1, 1, -.25); add(cylGeo(8), chrome, 0, 1.35, .85, .04, .5, .04);
      add(BX, dark, 0, 1.58, .85, .75, .06, .06); add(roundedBox(.48, .15, .6, .06, 1), dark, 0, .98, -.35);
      add(roundedBox(.6, .5, .55, .1, 1), trim, 0, 1.25, -.85); add(sphereGeo(8), lightM, 0, 1.2, 1.0, .13, .13, .06);
      wheel(0, .82, .3, true, .18); wheel(0, -.68, .3, false, .2);
      slots.push(V3(0, 1.75, -.85), V3(0, 1.05, .55)); seat = V3(0, .6, -.35); rear = -1.3; break;
    }
    case 'cart': {
      add(roundedBox(1.45, .5, 2.5, .2, 2), paint, 0, .62, 0); add(roundedBox(1.4, .55, .5, .2, 1), paint, 0, .95, 1.05);
      for (const [x, z] of [[-.62, .9], [.62, .9], [-.62, -.75], [.62, -.75]]) add(cylGeo(6), chrome, x, 1.45, z, .04, 1.4, .04);
      add(roundedBox(1.55, .12, 2, .06, 1), trim, 0, 2.18, .1); add(roundedBox(1.3, .5, .12, .05, 1), GLASS(), 0, 1.65, .95, 1, 1, 1, .1);
      add(roundedBox(1.25, .25, .7, .1, 1), vm(0xf3ede0), 0, .98, -.05); add(roundedBox(1.25, .55, .15, .07, 1), vm(0xf3ede0), 0, 1.25, -.42);
      add(roundedBox(1.3, .1, .9, .04, 1), dark, 0, .95, -1.0);
      for (const s of [-1, 1]) add(sphereGeo(8), lightM, s * .45, .75, 1.3, .1, .1, .05);
      wheel(.62, .85, .32, true, .22); wheel(-.62, .85, .32, true, .22); wheel(.62, -.85, .32, false, .22); wheel(-.62, -.85, .32, false, .22);
      slots.push(V3(-.33, 1.3, -1.0), V3(.33, 1.3, -1.0), V3(0, 1.85, -1.0)); rear = -1.8; break;
    }
    case 'pickup': {
      add(roundedBox(2.1, .8, 4.7, .3, 2), paint, 0, 1.05, 0); add(roundedBox(2, 1.0, 1.9, .4, 2), paint, 0, 1.85, .65);
      add(roundedBox(1.8, .7, .1, .08, 1), GLASS(), 0, 1.95, 1.6, 1, 1, 1, -.3); add(roundedBox(1.8, .55, .08, .06, 1), GLASS(), 0, 2, -.3);
      for (const s of [-1, 1]) { add(roundedBox(.08, .5, 1.2, .05, 1), GLASS(), s * 1.01, 2.0, .7); add(roundedBox(.15, .55, 2.2, .06, 1), paint, s * .98, 1.65, -1.25); }
      add(roundedBox(2, .55, .15, .06, 1), paint, 0, 1.65, -2.3); add(roundedBox(1.9, .08, 2.2, .04, 1), dark, 0, 1.42, -1.25);
      add(BX, trim, 0, 1.2, 0, 2.12, .12, 4.4); decals(2.1, .8, 4.7, 1.05);
      for (const s of [-1, 1]) { add(sphereGeo(8), lightM, s * .7, 1.15, 2.36, .17, .14, .06); add(roundedBox(.25, .3, .06, .04, 1), tailM, s * .85, 1.2, -2.36); }
      wheel(1, 1.5, .5, true, .4); wheel(-1, 1.5, .5, true, .4); wheel(1, -1.5, .5, false, .4); wheel(-1, -1.5, .5, false, .4);
      for (let i = 0; i < 8; i++) slots.push(V3(i % 2 ? .45 : -.45, 1.75 + Math.floor(i / 4) * .6, -.75 - (Math.floor(i / 2) % 2) * .95)); break;
    }
    case 'truck': {
      add(roundedBox(2.3, 2.1, 1.9, .5, 2), paint, 0, 1.75, 1.95); add(roundedBox(2.1, .9, .1, .08, 1), GLASS(), 0, 2.25, 2.88, 1, 1, 1, -.1);
      for (const s of [-1, 1]) add(roundedBox(.08, .7, .9, .05, 1), GLASS(), s * 1.15, 2.2, 2.0);
      add(roundedBox(2.5, 2.7, 4, .35, 2), vm(0xffffff), 0, 2.2, -.85); add(BX, trim, 0, 2.2, -.85, 2.52, .5, 3.6); add(BX, paint, 0, 3.4, -.85, 2.52, .2, 3.8);
      add(roundedBox(2.6, .4, 5.8, .1, 1), dark, 0, .75, 0);
      for (const s of [-1, 1]) { add(sphereGeo(8), lightM, s * .8, 1.2, 2.92, .2, .16, .06); add(roundedBox(.25, .35, .06, .04, 1), tailM, s * 1, 1.2, -2.88); }
      wheel(1.05, 1.95, .55, true, .4); wheel(-1.05, 1.95, .55, true, .4); wheel(1.05, -1.7, .55, false, .5); wheel(-1.05, -1.7, .55, false, .5);
      for (let i = 0; i < 12; i++) slots.push(V3(i % 2 ? .55 : -.55, 1.3 + Math.floor(i / 6) * .7, -2.2 + (Math.floor(i / 2) % 3) * .9));
      cargoVisible = false; break;
    }
    case 'sports': {
      add(roundedBox(2.05, .6, 4.4, .3, 2), paint, 0, .72, 0); add(roundedBox(1.7, .5, .1, .06, 1), GLASS(), 0, 1.25, .75, 1, 1, 1, -.45);
      add(roundedBox(1.6, .3, .9, .1, 1), dark, 0, .95, -.35); for (const s of [-1, 1]) add(roundedBox(.15, .5, .5, .06, 1), dark, s * .4, 1.1, -.75);
      add(roundedBox(1.9, .1, .45, .05, 1), trim, 0, 1.4, -2.05); for (const s of [-1, 1]) add(BX, trim, s * .7, 1.15, -2.05, .1, .5, .3);
      add(BX, trim, 0, 1.03, 0, .5, .02, 4.3); decals(2.05, .6, 4.4, .72);
      for (const s of [-1, 1]) { add(roundedBox(.45, .1, .1, .04, 1), lightM, s * .62, .85, 2.2); add(roundedBox(.45, .1, .06, .04, 1), tailM, s * .62, .85, -2.2); }
      wheel(.98, 1.4, .42, true, .35); wheel(-.98, 1.4, .42, true, .35); wheel(.98, -1.35, .44, false, .4); wheel(-.98, -1.35, .44, false, .4);
      slots.push(V3(-.4, .8, -1.7), V3(.4, .8, -1.7)); cargoVisible = false; break;
    }
    case 'roadster': case 'phantom': case 'hyper': case 'aurum': {
      const id = def.id, L = def.l, W = def.w, glowM = vm(id === 'hyper' ? 0x6dfff0 : 0x7cf0ff, { emissive: id === 'hyper' ? 0x2de0c0 : 0x3ab8ff }), gold = vm(0xffcc33, { rough: .2, metal: .85 });
      const accent = id === 'aurum' ? gold : trim;
      // low body with a sculpted nose and tail
      add(roundedBox(W, .5, L, .26, 2), paint, 0, .62, 0);
      add(roundedBox(W * .92, .24, L * .3, .12, 2), paint, 0, .9, L * .28, 1, 1, 1, -.1);
      add(roundedBox(W * .96, .3, L * .24, .12, 2), paint, 0, .92, -L * .33);
      for (const s of [-1, 1]) add(roundedBox(.22, .3, L * .26, .1, 1), paint, s * (W / 2 - .02), .82, -L * .2);
      if (id === 'roadster') {
        add(roundedBox(1.6, .4, .08, .05, 1), GLASS(), 0, 1.08, .55, 1, 1, 1, -.55);
        add(roundedBox(1.5, .22, 1.2, .1, 1), vm(0x5a2e14, { rough: .7 }), 0, .92, -.35);
        for (const s of [-1, 1]) add(roundedBox(.5, .45, .14, .07, 1), vm(0x5a2e14, { rough: .7 }), s * .38, 1.12, -.85);
        for (const s of [-1, 1]) add(sphereGeo(8), paint, s * .38, 1.08, -1.25, .3, .3, .45);
      } else {
        const cab = id === 'hyper' ? .32 : .38;
        add(roundedBox(1.55, cab, 1.7, .16, 2), GLASS(), 0, .87 + cab / 2 + .02, -.15, 1, 1, 1, id === 'hyper' ? -.06 : 0);
        add(roundedBox(1.6, .07, 1.2, .04, 1), paint, 0, .9 + cab + .02, -.3);
      }
      if (id === 'phantom' || id === 'aurum') {
        add(roundedBox(W * .95, .07, .5, .03, 1), accent, 0, 1.45, -L / 2 + .25);
        for (const s of [-1, 1]) add(BX, accent, s * .65, 1.2, -L / 2 + .3, .08, .48, .28);
      }
      if (id === 'hyper') {
        for (const s of [-1, 1]) { add(roundedBox(.08, .55, 1.1, .04, 1), paint, s * .55, 1.18, -L / 2 + .7, 1, 1, 1, .25); add(BX, glowM, s * .555, 1.18, -L / 2 + .7, .1, .06, 1.0, .25); }
        add(BX, glowM, 0, .55, L / 2 + .01, W * .8, .05, .03);
        for (const s of [-1, 1]) add(BX, glowM, s * (W / 2 + .01), .5, 0, .02, .05, L * .8);
      }
      if (id === 'phantom') for (const s of [-1, 1]) add(BX, glowM, s * (W / 2 + .01), .45, 0, .02, .04, L * .75);
      if (id === 'aurum') {
        add(BX, gold, 0, .92, 0, .35, .02, L * .95);
        for (const s of [-1, 1]) add(BX, gold, s * (W / 2 + .01), .62, 0, .02, .08, L * .9);
        add(roundedBox(.9, .22, .06, .05, 1), gold, 0, .6, L / 2 + .01);
        add(sphereGeo(10), gold, 0, 1.02, L / 2 - .25, .12, .12, .12);
      }
      decals(W, .5, L, .62);
      for (const s of [-1, 1]) {
        add(roundedBox(.5, .08, .08, .04, 1), lightM, s * (W / 2 - .35), .78, L / 2 + .01);
        add(roundedBox(.55, .08, .05, .04, 1), tailM, s * (W / 2 - .35), .8, -L / 2 - .01);
        add(cylGeo(10), chrome, s * .3, .45, -L / 2 - .05, .08, .12, .08, Math.PI / 2);
      }
      const r = def.wheel, fz = L / 2 - .85, rz = -L / 2 + .9;
      wheel(W / 2 - .1, fz, r, true, .36); wheel(-W / 2 + .1, fz, r, true, .36); wheel(W / 2 - .1, rz, r + .02, false, .44); wheel(-W / 2 + .1, rz, r + .02, false, .44);
      if (id === 'aurum') for (const wh of wheels) for (const c of wh.spin.children) if (c.material === chrome) c.material = gold;
      slots.push(V3(-.4, .8, -L / 2 + .5), V3(.4, .8, -L / 2 + .5)); if (def.cap > 2) slots.push(V3(0, .8, L / 2 - .5));
      cargoVisible = false; break;
    }
    case 'cop': {
      add(roundedBox(2.1, .7, 4.5, .3, 2), paint, 0, .78, 0);
      add(roundedBox(2.12, .36, 1.5, .12, 1), trim, 0, .7, .2);
      add(roundedBox(1.8, .62, 2.1, .25, 2), GLASS(), 0, 1.42, -.25); add(roundedBox(1.85, .12, 1.9, .06, 1), paint, 0, 1.78, -.3);
      add(roundedBox(1.3, .16, .36, .06, 1), dark, 0, 1.9, -.2);
      const red = vm(0xff2a3a, { emissive: 0xff1020 }), blue = vm(0x2a6bff, { emissive: 0x1040ff });
      body.userData.lbR = add(roundedBox(.58, .2, .32, .08, 1), red, -.33, 2.02, -.2); body.userData.lbB = add(roundedBox(.58, .2, .32, .08, 1), blue, .33, 2.02, -.2);
      add(roundedBox(1.6, .3, .2, .1, 1), dark, 0, .6, 2.3);
      for (const s of [-1, 1]) { add(roundedBox(.45, .14, .1, .05, 1), lightM, s * .65, .95, 2.24); add(roundedBox(.45, .14, .06, .05, 1), tailM, s * .65, .95, -2.25); }
      wheel(1, 1.45, .42, true, .36); wheel(-1, 1.45, .42, true, .36); wheel(1, -1.45, .42, false, .36); wheel(-1, -1.45, .42, false, .36);
      cargoVisible = false; break;
    }
    case 'monster': {
      add(roundedBox(2.4, .9, 4.4, .35, 2), paint, 0, 2.35, 0); add(roundedBox(2.2, 1.0, 1.7, .4, 2), paint, 0, 3.15, .45);
      add(roundedBox(2, .7, .1, .08, 1), GLASS(), 0, 3.25, 1.3, 1, 1, 1, -.3);
      for (const s of [-1, 1]) { add(roundedBox(.08, .5, 1.1, .05, 1), GLASS(), s * 1.1, 3.25, .5); add(roundedBox(.15, .55, 2, .06, 1), paint, s * 1.1, 3.0, -1.2); }
      add(roundedBox(2.3, .55, .15, .06, 1), paint, 0, 3.0, -2.15); add(roundedBox(2.3, .08, 2, .04, 1), dark, 0, 2.8, -1.2);
      add(BX, trim, 0, 2.5, 0, 2.42, .2, 4.2); decals(2.4, .9, 4.4, 2.35);
      for (const s of [-1, 1]) { add(BX, chrome, s * .9, 1.4, 1.5, .15, 1.3, .15); add(BX, chrome, s * .9, 1.4, -1.5, .15, 1.3, .15); add(sphereGeo(8), lightM, s * .7, 2.4, 2.22, .2, .16, .06); }
      add(roundedBox(1.6, .3, .4, .1, 1), dark, 0, 3.75, .5); for (let i = -1; i <= 1; i++) add(sphereGeo(6), vm(0xffd23f, { emissive: 0x806000 }), i * .45, 3.92, .62, .12, .12, .12);
      wheel(1.35, 1.55, 1.05, true, .9); wheel(-1.35, 1.55, 1.05, true, .9); wheel(1.35, -1.55, 1.05, false, .9); wheel(-1.35, -1.55, 1.05, false, .9);
      for (let i = 0; i < 6; i++) slots.push(V3(i % 2 ? .5 : -.5, 3.15 + Math.floor(i / 4) * .6, -.75 - (Math.floor(i / 2) % 2) * .95)); break;
    }
  }
  const brakeM = tailM;
  return { group, body, wheels, slots, seat, cargoVisible, rear, brakeM };
}

class Vehicle {
  constructor(def, paintId, x, z, yaw) {
    this.def = def; this.paint = paintId; this.mdl = vehicleModel(def, paintId);
    G.scene.add(this.mdl.group);
    this.pos = V3(x, groundAt(x, z, 50), z); this.yaw = yaw; this.vel = V3(); this.vy = 0; this.yawVel = 0; this.steer = 0;
    this.pitch = 0; this.roll = 0; this.grounded = true; this.airT = 0; this.cargo = []; this.driver = null; this.remote = false;
    this.sy = 0; this.sv = 0; this.sp = 0; this.spv = 0; this.sr = 0; this.srv = 0; this.wheelRot = 0; this.prevY = this.pos.y;
    this.hb = false; this.input = { thr: 0, steer: 0, hb: false };
    this.kin = PH.world ? kinBody('box', [def.w / 2, Math.min(def.h, 2.2) / 2, def.l / 2]) : null;
    this.air = { yaw: 0, pitch: 0, roll: 0, flipping: false }; this.pv = 0; this.rv = 0; this.wipeT = 0; this.nitro = 1; this.nitroOn = false;
    this.stuckT = 0; this.puffT = 0; this.malfT = 0; this.honkT = 0; this.waterT = 0;
    this.sync(1);
  }
  get cap() { return this.def.cap + up('rack'); }
  get used() { return this.cargo.reduce((a, p) => a + PKG[p.type].slots, 0); }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  fwd(out = tmpV) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  dispose() {
    G.scene.remove(this.mdl.group); removeBody(this.kin); this.kin = null;
  }
  update(dt) {
    if (this.def.fly) return heliFly(this, dt);
    const d = this.def, inp = this.input, ev = G.eventId;
    const boost = ev === 'boost' ? 1.5 : 1, slip = (ev === 'slip' ? .22 : 1) * rainGrip();
    let steerIn = inp.steer, thr = inp.thr;
    if (this.driver && ev === 'malf') {
      const mf = G.malf;
      if (mf === 'reverse') steerIn = -steerIn;
      if (mf === 'hop' && this.grounded && (this.malfT -= dt) < 0) { this.malfT = rand(.7, 1.4); this.vy = rand(4, 7); this.grounded = false; sfx('boing', { pos: this.pos }); }
      if (mf === 'horn' && (this.honkT -= dt) < 0) { this.honkT = .45; sfx('honk', { pos: this.pos, p: .9 }); }
      if (mf === 'sneeze' && (this.malfT -= dt) < 0) { this.malfT = rand(1.2, 3); this.fwd(tmpV2); this.vel.addScaledVector(tmpV2, rand(6, 10)); puff(tmpV3.copy(this.pos).addScaledVector(tmpV2, -d.l / 2), 6, 0x777777); sfx('crash', { pos: this.pos, v: .5 }); }
    }
    this.steer = damp(this.steer, steerIn, 7, dt);
    const f = this.fwd(tmpV), rx = -f.z, rz = f.x;
    let vF = this.vel.x * f.x + this.vel.z * f.z, vR = this.vel.x * rx + this.vel.z * rz;
    const maxS = d.speed * boost;
    if (this.grounded) {
      const acc = d.accel * (ev === 'boost' ? 1.4 : 1) * (slip < 1 ? .55 : 1);
      if (thr > 0) { if (vF < -.5) vF += 46 * thr * dt * slip; else vF += acc * thr * (1 - Math.pow(clamp(vF / maxS, 0, 1), 2)) * dt; }
      else if (thr < 0) { if (vF > .5) vF -= (40 + Math.min(vF, 30) * .4) * -thr * dt * (slip < 1 ? .35 : 1); else vF = Math.max(-maxS * .4, vF - acc * .65 * -thr * dt); }
      const roll = (thr === 0 ? 3 : .5) * dt * (slip < 1 ? .3 : 1);
      vF -= Math.sign(vF) * Math.min(Math.abs(vF), roll);
      if (inp.hb) vF -= Math.sign(vF) * Math.min(Math.abs(vF), 20 * dt * (slip < 1 ? .5 : 1));
      const k = clamp(Math.abs(vF) / 5, 0, 1) * (1 - .38 * clamp(Math.abs(vF) / maxS, 0, 1));
      this.yawVel = this.steer * d.turn * k * Math.sign(vF || 1) * (inp.hb ? 1.45 : 1);
      this.yaw -= this.yawVel * dt;
      vR *= Math.exp(-d.grip * slip * (inp.hb ? .22 : 1) * dt);
      const f2 = this.fwd(tmpV);
      this.vel.set(f2.x * vF - f2.z * vR, 0, f2.z * vF + f2.x * vR);
      if (inp.hb && Math.abs(vR) > 3 && (this.puffT -= dt) < 0) { this.puffT = .05; puff(tmpV3.copy(this.pos).addScaledVector(f2, -d.l / 2), 1, 0xdddddd, { s: .6 }); }
    } else {
      // air control: W/S flips, A/D spins, Space + A/D barrel-rolls
      const hb = inp.hb && this.driver;
      this.pv = (this.pv || 0) + (this.airT > .35 ? thr * 4.5 : 0) * dt; this.rv = (this.rv || 0) + (hb ? -steerIn * 6 * dt : 0);
      const yv = hb ? 0 : this.steer * 2.6;
      this.yaw -= yv * dt; this.air.yaw += Math.abs(yv * dt);
      this.vel.multiplyScalar(Math.exp(-.08 * dt));
    }
    this.pos.x += this.vel.x * dt; this.pos.z += this.vel.z * dt;
    // ground under the four wheels
    const hw = d.w / 2 * .85, hl = d.l / 2 * .7, ff = this.fwd(tmpV), yr = this.pos.y + d.step + .2;
    const sx = -ff.z, sz = ff.x;
    const h = (a, b) => groundAt(this.pos.x + ff.x * a + sx * b, this.pos.z + ff.z * a + sz * b, yr, d.step);
    const hFL = h(hl, hw), hFR = h(hl, -hw), hBL = h(-hl, hw), hBR = h(-hl, -hw);
    const hc = Math.max((hFL + hFR + hBL + hBR) / 4, groundAt(this.pos.x, this.pos.z, yr, d.step));
    const tp = Math.atan2(((hBL + hBR) - (hFL + hFR)) / 2, hl * 2), tr = Math.atan2(((hFL + hBL) - (hFR + hBR)) / 2, hw * 2);
    const gsc = G.gravity;
    if (this.grounded) {
      if (hc < this.pos.y - .45 && hc < this.pos.y - Math.abs(vF) * .04) { this.grounded = false; this.vy = (this.pos.y - this.prevY) / dt; this.airT = 0; this.takeoff(); }
      else {
        this.prevY = this.pos.y; this.pos.y = hc;
        this.pitch = damp(this.pitch, tp, 12, dt); this.roll = damp(this.roll, tr, 12, dt);
      }
    }
    if (!this.grounded) {
      this.prevY = this.pos.y;
      this.vy -= PH.G * gsc * dt; this.pos.y += this.vy * dt; this.airT += dt;
      if (Math.abs(this.pv) + Math.abs(this.rv) > .4 || this.air.flipping) { this.air.flipping = true; this.pitch += this.pv * dt; this.roll += this.rv * dt; this.air.pitch += Math.abs(this.pv * dt); this.air.roll += Math.abs(this.rv * dt); this.pv *= Math.exp(-.3 * dt); this.rv *= Math.exp(-.3 * dt); }
      else { this.pitch = damp(this.pitch, clamp(-this.vy * .03, -.5, .5), 2, dt); this.roll = damp(this.roll, 0, 2, dt); }
      if (this.pos.y <= hc) {
        const imp = -this.vy; this.pos.y = hc;
        if (this.land(imp)) return;
        if (this.driver === G.player && this.airT > 2.5) achieve('air');
        if (imp > 6 && d.bounce > .3) { this.vy = imp * d.bounce * .45; } else { this.grounded = true; this.vy = 0; }
        this.sv -= imp * .12 * d.susp;
        if (imp > 5) { this.cargoHit(imp * .7, true); sfx('land', { pos: this.pos, v: clamp(imp / 12, .3, 1) }); puff(this.pos, 6, 0xe8dcc0, { sp: 3 }); if (this.driver === G.player) shake(imp * .02); }
      }
    }
    // collisions with buildings: a row of circles along the body
    const n = Math.max(1, Math.round(d.l / d.w)), r = d.w / 2 * .95;
    let px = 0, pz = 0, hit = 0, nx = 0, nz = 0, parkHit = null;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : -d.l / 2 + r + i * (d.l - 2 * r) / (n - 1), cx = this.pos.x + ff.x * off, cz = this.pos.z + ff.z * off;
      const c = collideCircle(cx, cz, r, this.pos.y + d.step - .45, d.h);
      if (c.hit) { px += c.x - cx; pz += c.z - cz; nx += c.nx; nz += c.nz; hit++; if (c.box && c.box.park) parkHit = c.box.park; }
    }
    if (hit) {
      this.pos.x += px / hit; this.pos.z += pz / hit;
      const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const imp = -(this.vel.x * nx + this.vel.z * nz);
      if (parkHit && this.driver) parkedHit(parkHit, imp, nx, nz);
      if (imp > 0) { this.vel.x += nx * imp * 1.3; this.vel.z += nz * imp * 1.3; this.vel.multiplyScalar(.92); }
      if (imp > 4) this.crash(imp);
      if (thr !== 0 && this.speed < .6) this.stuckT += dt; else this.stuckT = 0;
    } else this.stuckT = Math.max(0, this.stuckT - dt);
    // water
    if (this.pos.y < W.water - .5 && isWater(this.pos.x, this.pos.z, this.pos.y)) {
      if (this.waterT === 0) { sfx('splash', { pos: this.pos }); puff(V3(this.pos.x, W.water, this.pos.z), 14, 0xffffff, { sp: 4, up: 4 }); if (this.driver === G.player) { achieve('splash'); toast('Splash! Towing you back to the road…', 'bad', '🌊'); } }
      this.waterT += dt; this.vel.multiplyScalar(Math.exp(-3 * dt));
      if (this.waterT > 1.4) { this.waterT = 0; this.resetToRoad(); for (const p of this.cargo) damagePkg(p, 12, 'wet'); }
    } else this.waterT = 0;
    if (this.pos.y < -30) this.resetToRoad();
    // suspension springs (visual only)
    const susp = d.susp, kS = 140 / (.4 + susp), cS = 9;
    const accelF = thr * (this.grounded ? 1 : 0);
    this.sv += (-kS * this.sy - cS * this.sv) * dt; this.sy += this.sv * dt;
    const tgtP = -accelF * .045 * susp + (inp.hb || (thr < 0 && vF > 1) ? .05 * susp : 0), tgtR = (d.lean ? -1 : 1) * this.yawVel * Math.abs(vF) * (d.lean ? .045 : .012 * susp);
    this.spv += (-kS * (this.sp - tgtP) - cS * this.spv) * dt; this.sp += this.spv * dt;
    this.srv += (-kS * (this.sr - clamp(tgtR, -.6, .6)) - cS * this.srv) * dt; this.sr += this.srv * dt;
    this.wheelRot += vF * dt / (d.wheel || .4);
    if (this.cargo.length) this.cargoTick(dt);
  }
  crash(imp) {
    sfx(imp > 9 ? 'crash' : 'impact', { pos: this.pos, v: clamp(imp / 12, .3, 1) });
    this.sv -= imp * .03; this.srv += rand(-1, 1) * imp * .08;
    puff(tmpV3.copy(this.pos).add(tmpV2.set(0, 1, 0)), Math.min(10, imp), 0xffffff, { sp: 3 });
    if (this.driver === G.player) { shake(imp * .025); if (imp > 6) bus.emit('crash', imp); }
    this.cargoHit(imp, false);
  }
  // knocks to the cargo: damage, and open vehicles may throw packages out
  cargoHit(imp, landing) {
    if (!this.cargo.length) return;
    const d = this.def, enclosed = !this.mdl.cargoVisible;
    for (const p of this.cargo.slice()) {
      damagePkg(p, imp * (enclosed ? .35 : .6) * (landing ? .7 : 1), 'hit');
      const ch = clamp((imp - 5) * .07 * d.open * (1 - up('straps') * .25) * (G.eventId === 'bouncy' ? 2 : 1), 0, .85);
      if (Math.random() < ch) this.eject(p, imp);
    }
  }
  cargoTick(dt) {
    const tilt = Math.max(Math.abs(this.pitch + this.sp), Math.abs(this.roll + this.sr));
    for (const p of this.cargo) if (PKG[p.type].upright && tilt > .35) damagePkg(p, dt * 18, 'tilt');
    if (G.eventId === 'bouncy' && this.mdl.cargoVisible && Math.random() < dt * .15 * this.speed / 10) this.eject(pick(this.cargo), 8);
  }
  eject(p, imp) {
    const i = this.cargo.indexOf(p); if (i < 0) return;
    this.cargo.splice(i, 1);
    const f = this.fwd(V3()), wp = this.slotWorld(i, V3());
    wp.addScaledVector(f, -.4); wp.y += .6;
    const v = V3(this.vel.x * .7 - f.x * 2 + rand(-2, 2), 3 + imp * .3 + rand(0, 2), this.vel.z * .7 - f.z * 2 + rand(-2, 2));
    pkgLoose(p, wp, v);
    sfx('lost', { pos: wp });
    if (this.driver === G.player || p.owner === myId()) { toast(`${PKG[p.type].name} flew out!`, 'bad', '💨'); G.run && G.run.stats && G.run.stats.spills++; }
    this.relayout();
  }
  load(p) {
    const need = PKG[p.type].slots;
    if (PKG[p.type].big && !this.def.big) return 'big';
    if (this.used + need > this.cap) return 'full';
    this.cargo.push(p); p.state = 'cargo'; p.veh = this; this.relayout(); return 'ok';
  }
  unload(p) { const i = this.cargo.indexOf(p); if (i >= 0) this.cargo.splice(i, 1); p.veh = null; this.relayout(); }
  relayout() { this.cargo.forEach((p, i) => { p.slot = i; }); }
  slotWorld(i, out) {
    const s = this.mdl.slots[Math.min(i, this.mdl.slots.length - 1)] || V3(0, 1, -this.def.l / 2);
    this.mdl.group.updateMatrixWorld(true);
    return out.copy(s).applyMatrix4(this.mdl.body.matrixWorld);
  }
  rearPoint(out) { const f = this.fwd(tmpV2); return out.set(this.pos.x + f.x * this.mdl.rear, this.pos.y + 1, this.pos.z + f.z * this.mdl.rear); }
  resetToRoad() {
    const rp = nearestRoadPoint(this.pos.x, this.pos.z);
    this.pos.set(rp.x, groundAt(rp.x, rp.z, 60) + .05, rp.z); this.yaw = rp.yaw; this.vel.set(0, 0, 0); this.vy = 0; this.grounded = true; this.pitch = this.roll = 0; this.sy = this.sp = this.sr = 0;
    puff(this.pos, 10, 0xffffff, { sp: 3 });
  }
  sync(dt) {
    const g = this.mdl.group, b = this.mdl.body;
    g.position.copy(this.pos);
    tmpE.set(this.pitch, this.yaw, this.roll, 'YXZ'); g.quaternion.setFromEuler(tmpE);
    b.position.y = this.sy; b.rotation.set(this.sp, 0, this.sr);
    for (const w of this.mdl.wheels) { w.spin.rotation.x = this.wheelRot; if (w.steer) w.piv.rotation.y = -this.steer * .5; w.piv.position.y = w.r + clamp(-this.sy * .5, -.2, .3); }
    if (this.def.lean) { b.rotation.z = this.sr; }
    kinMove(this.kin, this.pos.x, this.pos.y + Math.min(this.def.h, 2.2) / 2, this.pos.z, this.yaw, this.pitch, this.roll);
  }
}
// closest point on any road, with the road direction (used to reset stuck vehicles and to call your vehicle)
function nearestRoadPoint(x, z) {
  let best = null, bd = 1e9;
  for (const rx of W.RX) { let zz = clamp(z, -260, 285); if (inRiver(zz)) zz = zz < -50 ? -68 : -32; const dd = Math.hypot(x - (rx - 3), z - zz); if (dd < bd) { bd = dd; best = { x: rx - 3, z: zz, yaw: 0 }; } }
  for (const rz of W.RZ) { const xx = clamp(x, -240, 205), dd = Math.hypot(x - xx, z - (rz + 3)); if (dd < bd) { bd = dd; best = { x: xx, z: rz + 3, yaw: Math.PI / 2 }; } }
  return best;
}
