  /* ================= HQ FORTRESS: defences and helicopters (MODELS-FORT-B) =================
     hqFortB(id, lod, c) builds dt_scrap1..3, dt_turret1..3, dt_obs1..3, dt_ind1..3, dt_mg1..3, dt_bast1..3, hl_scout1..3, hl_gun1..3
     and returns null for any other id (hqModel in 93 then tries the next builder).
       Origin: centre of the footprint at floor level, front +Z, footprint (w*HQ_CELL) x (d*HQ_CELL) from the item (spec sizes as fallback).
       Built with the shared HQM3.kit HB builder (93): geometry merged per part and role, cached per id + lod + colour; LOD 1 keeps
       the biggest pieces inside a per-model budget. Every call returns a NEW Group sharing the cached geometry and materials.
     Parts (children of the root unless noted):
       head    defences: the yaw-turning top. userData.muzzle (Vector3, head space) is where shots start. Idle sweep only while
               head.userData.aim == null (the life code sets aim to a number while tracking).
       barrel  dt_mg: the spinning minigun barrel cluster, child of head, spins about its local Z (rotation.z).
       barrel2 dt_mg3: the second minigun cluster (child of head); anim mirrors barrel's spin onto it every frame.
       heli    helis: the whole helicopter (child of the root at the pad top, the pad stays). Its children:
         rotor   main rotor, spins about Y.      tail    tail rotor, spins about X (blades in the YZ plane).
               Idle anim turns both slowly only while heli.userData.fly is not set (parked); in flight the life code drives them.
       flag    L3 banners: cloth that ripples.
     userData adds: light { y, col, r } where the model has lamps, muzzle, head, fortB: { kind, lv }. */
  const HQFB = (() => {
    const PI = Math.PI, P2 = PI / 2, T2 = PI * 2;
    const SPEC = { dt_scrap: [2, 2, 4], dt_turret: [1, 1, 1.6], dt_obs: [3, 3, 4.5], dt_ind: [2, 2, 5], dt_mg: [2, 2, 4.5], dt_bast: [3, 3, 6], hl_scout: [3, 3, 1], hl_gun: [4, 4, 1.2] };
    const Q = {   // salvaged palette: rust, faded paint, raw steel, timber, sandbags
      rust: '#8b4a2b', rustL: '#a9653c', rustD: '#5e3420', olive: '#6f6c3d', oliveD: '#4f4e2e', yel: '#c4a24a', yelD: '#977a34', teal: '#4f7a71', tealD: '#3a5852',
      red: '#94402f', metal: '#7b8088', metalL: '#a0a4a6', metalD: '#4a4e55', gun: '#33363b', wood: '#7a5838', woodL: '#9b7850', woodD: '#563d27',
      conc: '#8e8a82', concD: '#6c6962', sand: '#a48d5e', sandD: '#86734d', tyre: '#2a2a2e', lamp: '#ffe2a0', glass: '#40535e', glassL: '#7f98a3', cloth: '#8e3b2b', white: '#d6cfbd', ink: '#1f2126'
    };
    const PAINT = [Q.olive, Q.teal, Q.yel, Q.red];
    let KT = null; const kit = () => KT || (KT = HQM3.kit);
    const CACHE = new Map();
    const item = id => { try { return (typeof HQ_IBY !== 'undefined' && HQ_IBY[id]) || (typeof hqItem === 'function' && hqItem(id)) || null; } catch (e) { return null; } };
    const parse = id => { const m = /^(dt_scrap|dt_turret|dt_obs|dt_ind|dt_mg|dt_bast|hl_scout|hl_gun)([123])$/.exec(id || ''); return m ? { base: m[1], lv: +m[2] } : null; };

    /* ---------- small builders (h is an HB from 93: b/bb/c/s/t/l/q/tri/p) ---------- */
    let sh = null;
    // a horizontal cylinder centred at x,y,z pointing along yaw (0 = +Z)
    const hc = (h, x, y, z, r, len, c, yaw, o) => h.c(x, y, z, r, len, c, Object.assign({ ax: 'x', ry: (yaw || 0) - P2 }, o));
    // a row of puffy sandbags along local X (length len) centred at x,z, turned yaw, rows high from y
    function bags(h, x, y, z, len, yaw, rows, o) {
      const n = Math.max(1, Math.round(len / 8)), s = len / n, cs = Math.cos(yaw || 0), sn = Math.sin(yaw || 0);
      for (let r = 0; r < (rows || 1); r++) for (let i = 0; i < n - (r % 2); i++) {
        const u = -len / 2 + s * (i + .5 + (r % 2) * .5);
        h.s(x + u * cs, y + 1.7 + r * 3.1, z - u * sn, 1, (i + r) % 3 ? Q.sand : Q.sandD, Object.assign({ sx: s * .56, sy: 1.8, sz: 2.8, ry: yaw }, o));
      }
    }
    // a ladder from (x, y0, z) to (x, y1, z) facing yaw (rungs along local X)
    function ladder(h, x, z, y0, y1, yaw, c, o) {
      const cs = Math.cos(yaw), sn = Math.sin(yaw), w = 3.2; c = c || Q.metalD;
      for (const s of [-1, 1]) h.l([x + s * w * cs, y0, z - s * w * sn], [x + s * w * cs, y1, z - s * w * sn], .45, c, o);
      const n = Math.floor((y1 - y0) / 5); for (let k = 1; k < n; k++) h.b(x, y0 + k * 5, z, 2 * w, .7, .7, c, Object.assign({ ry: yaw, d: 1 }, o));
    }
    // a corrugated sheet roof: back edge at z0 (height yb), front z1 (yf); alternating strips, a rust patch
    function corr(h, x0, x1, z0, z1, yb, yf, c, o) {
      const L = Math.hypot(z1 - z0, yb - yf), a = Math.atan2(yb - yf, z1 - z0), n = Math.max(3, Math.round((x1 - x0) / 4.5)), sw = (x1 - x0) / n;
      for (let i = 0; i < n; i++) h.b(x0 + sw * (i + .5), (yb + yf) / 2 - .5 + (i % 2) * .5, (z0 + z1) / 2, sw * 1.02, 1.1, L, i % 2 ? sh(c, -.12) : c, Object.assign({ rx: a }, o));
      h.b(x0 + (x1 - x0) * .3, (yb + yf) / 2 + .7, (z0 + z1) / 2 + L * .1, sw * 1.6, .6, L * .4, Q.rustL, { rx: a, d: 1 });
    }
    // a scrap sheet panel (face toward +Z when yaw 0) with a patch and a bolt strip
    function panel(h, x, y, z, w, ht, yaw, c, R, o) {
      h.b(x, y, z, w, ht, 1.2, c, Object.assign({ ry: yaw }, o));
      if (R() < .7) { const cs = Math.cos(yaw), sn = Math.sin(yaw), u = (R() - .5) * w * .4, dz = .8; h.b(x + u * cs + sn * dz, y + ht * (.2 + R() * .4), z - u * sn + cs * dz, w * .35, ht * .35, .4, R() < .5 ? Q.rustL : Q.metalL, { ry: yaw, d: 1 }); }
      h.b(x, y + ht - 1.4, z, w * .96, .6, 1.6, sh(c, -.3), { ry: yaw, d: 1 });
    }
    // a spotlight: a housing pointing along yaw with a glowing lens
    function spot(h, x, y, z, yaw, s, o) {
      s = s || 1; const cs = Math.sin(yaw), cz = Math.cos(yaw);
      h.b(x, y - 2.5 * s, z, 1.2 * s, 2.5 * s, 1.2 * s, Q.metalD, o);
      hc(h, x, y + .6 * s, z, 2 * s, 4 * s, Q.metalD, yaw, Object.assign({ n: 8 }, o));
      hc(h, x + cs * 2.1 * s, y + .6 * s, z + cz * 2.1 * s, 1.6 * s, .5 * s, Q.lamp, yaw, Object.assign({ n: 8, s: 'g' }, o));
    }
    // a pole with a torn banner (the 'flag' part) at the top
    function banner(h, x, y, z, ht, c) {
      h.c(x, y, z, .7, ht, Q.metalD, { n: 5 });
      h.p('flag', [x + .6, y + ht - 1, z]);
      h.b(5, -9, 0, 10, 9, .5, c, { k: 1 }); h.b(5, -9, 0, 10, 1.4, .7, sh(c, -.3)); h.tri([10, -9, .3], [10, -4, .3], [7, -9, .3], Q.ink, { d: 1 });
      h.b(3.5, -5.5, .2, 3, 2.4, .6, Q.white, { d: 1 });
      h.p();
    }
    // a little lamp bulb on a bracket (glow)
    const bulb = (h, x, y, z, c) => { h.b(x, y - 1.2, z, .8, 1.2, .8, Q.metalD, { d: 1 }); h.s(x, y + .6, z, 1.3, c || Q.lamp, { s: 'g' }); };
    // barbed wire: a zigzag of thin sticks along a straight line
    function wire(h, a, b, y) {
      const n = 8; for (let i = 0; i < n; i++) { const k0 = i / n, k1 = (i + 1) / n, o0 = i % 2 ? 1 : -1;
        h.l([a[0] + (b[0] - a[0]) * k0, y + o0, a[1] + (b[1] - a[1]) * k0], [a[0] + (b[0] - a[0]) * k1, y - o0, a[1] + (b[1] - a[1]) * k1], .2, '#5b5650', { d: 1 }); }
    }
    // hazard stripes along a box face (front +Z), n stripes
    function stripes(h, x, y, z, w, ht, n) { for (let i = 0; i < n; i++) h.b(x - w / 2 + w * (i + .5) / n, y, z, w / n * .5, ht, .5, i % 2 ? Q.ink : Q.yel, { d: 1 }); }

    /* ---------- the guns (inside the head part) ---------- */
    // a rifle on a swivel: L1 single, L3 twin; a scrap shield; returns the muzzle
    function rifle(h, lv, paint) {
      h.c(0, 0, 0, 2, 3, Q.metalD, { n: 8 });
      h.b(0, 3, 1, 4, 3.4, 9, Q.gun); h.b(0, 3.6, -5, 2, 2, 4, Q.woodD);
      const xs = lv >= 3 ? [-1.4, 1.4] : [0];
      for (const x of xs) { hc(h, x, 5, 10, .55, 12, Q.ink, 0, { n: 6, k: 1 }); h.b(x, 4.2, 15.6, 1.4, 1.6, 1.4, Q.gun, { d: 1 }); }
      if (lv >= 2) { hc(h, 0, 7.4, 2, .8, 6, Q.ink, 0, { n: 6, d: 1 }); h.b(0, 6.4, 2, .8, 1, .8, Q.gun, { d: 1 }); }
      h.b(0, 2, 6.2, lv >= 3 ? 12 : 9, lv >= 3 ? 8 : 6, 1, lv >= 2 ? paint : Q.rust);   // the shield
      if (lv >= 3) { h.b(-6.3, 2, 4.6, 1, 8, 4, sh(paint, -.15), { ry: .5 }); h.b(6.3, 2, 4.6, 1, 8, 4, sh(paint, -.15), { ry: -.5 }); h.b(0, 9.6, 6.2, 12, .8, 1.4, Q.rustD, { d: 1 }); }
      return [0, 5, 16.5];
    }

    /* ---------- the models: (h, lv, paint, R); h.W/h.D footprint units ---------- */
    const M = {};

    M.dt_scrap = (h, lv, paint, R) => {   // a scrap timber watchtower: stilts, a plank deck, ladder, corrugated roof, a pintle rifle
      const W = h.W / 2, top = 50, k = W - 4;
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { h.b(x * (k + 1), 0, z * (k + 1), 6, 3, 6, Q.conc); h.l([x * (k + 1), 2, z * (k + 1)], [x * (k - 2), top, z * (k - 2)], 1.7, x * z > 0 ? Q.wood : Q.woodD, { k: 1 }); }
      for (const y of [8, 28]) { const a = k + 1 - (y / top) * 3, b = k + 1 - ((y + 18) / top) * 3;
        for (const s of [-1, 1]) { h.l([-a, y, s * a], [b, y + 18, s * b], .7, Q.woodL, { d: y > 20 }); h.l([s * a, y, -a], [s * b, y + 18, b], .7, Q.woodL, { d: y > 20 }); } }
      h.bb(-k - 1, top, -k - 1, k + 1, top + 3, k + 1, Q.wood, { top: Q.woodL });
      h.b(-4, top + 3, 2, 6, .4, 2 * k, Q.woodD, { d: 1 }); h.b(7, top + 3, -3, 5, .4, 2 * k - 6, Q.rustL, { d: 1 });
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.b(x * k, top + 3, z * k, 2, lv >= 3 ? 30 : 26, 2, Q.woodD, { k: 1 });
      const ry = top + 3, rh = 11;
      if (lv === 1) {   // plank rails with gaps
        for (const s of [-1, 1]) { h.bb(-k, ry + 9, s * k - .6, k, ry + 11, s * k + .6, Q.woodL); h.bb(s * k - .6, ry + 9, -k, s * k + .6, ry + 11, k, Q.woodL); h.bb(-k, ry + 4, s * k - .5, k * .3, ry + 6, s * k + .5, Q.wood, { d: 1 }); h.bb(s * k - .5, ry + 4, -k * .2, s * k + .5, ry + 6, k, Q.wood, { d: 1 }); }
      } else {   // mismatched sheet metal panels round the deck
        const cols = [Q.teal, Q.rust, paint, Q.olive, Q.metal, Q.rustL];
        for (let i = 0; i < 4; i++) { const yaw = i * P2, cs = Math.sin(yaw), cz = Math.cos(yaw);
          for (const u of [-k / 2, k / 2]) panel(h, cs * k + Math.cos(yaw) * u, ry, cz * k - Math.sin(yaw) * u, k - .5, rh + (R() - .5) * 2, yaw, cols[(i * 2 + (u > 0 ? 1 : 0)) % 6], R); }
        bags(h, 0, ry + rh - 1, k + 1.5, 2 * k - 6, 0, 1);
      }
      ladder(h, 0, -k - 3.5, 0, top + 3, 0, Q.woodD);
      const rt = lv >= 3 ? top + 33 : top + 29;
      corr(h, -k - 5, k + 5, -k - 6, k + 6, rt, rt - 6, lv >= 3 ? Q.metal : Q.rust);
      if (lv >= 3) {   // armoured skirt round the legs, a banner and barbed wire
        for (let i = 0; i < 4; i++) { const yaw = i * P2; panel(h, Math.sin(yaw) * (k + .5), 4, Math.cos(yaw) * (k + .5), 2 * k - 2, 12, yaw, i % 2 ? Q.rustD : Q.metalD, R); }
        wire(h, [-k, k + 1.5], [k, k + 1.5], ry + rh + 3); banner(h, k + 3, rt - 4, k + 3, 18, Q.cloth);
      }
      if (lv >= 2) { spot(h, -k - 2, rt - 7, k + 4, 0, 1.1); bulb(h, k, rt - 8, -k, Q.lamp); h.ud.light = { y: rt - 6, col: '#ffe2a0', r: lv >= 3 ? 70 : 55 }; }
      h.p('head', [0, ry, 3]); const mz = rifle(h, lv, paint); h.p(); h.ud.muzzle = mz;
    };

    M.dt_turret = (h, lv, paint, R) => {   // an auto turret: a steel plate, an oil drum base, a welded box head with a gun
      const W = h.W / 2;
      h.bb(-W + 1, 0, -W + 1, W - 1, 1.6, W - 1, Q.metalD, { top: Q.metal }); h.b(-3, 1.6, 3, 6, .4, 5, Q.rustL, { d: 1 });
      h.c(0, 1.6, 0, 5.4, 10, lv >= 3 ? Q.metalD : Q.rust, { n: 10 }); for (const y of [3.5, 8.5]) h.c(0, y, 0, 5.6, .9, Q.rustD, { n: 10, d: 1 });
      if (lv >= 2) for (let i = 0; i < 6; i++) { const a = i / 6 * T2 + .3; h.s(Math.sin(a) * 7.4, 3.2, Math.cos(a) * 7.4, 1, i % 2 ? Q.sand : Q.sandD, { sx: 3.2, sy: 1.7, sz: 2.2, ry: a + P2 }); }
      if (lv >= 3) { stripes(h, 0, 2, W - .9, 2 * W - 4, 1.2, 6); h.l([-6, 1.6, -6], [-6, 22, -6], .3, Q.metalD); h.s(-6, 22.5, -6, .9, '#ff5a3d', { s: 'g', d: 1 }); }
      h.p('head', [0, 11.6, 0]);
      h.c(0, 0, 0, 4.6, 1.8, Q.metalD, { n: 10 });
      h.b(0, 1.8, -.5, 9, 6.4, 10, lv >= 2 ? paint : Q.olive, { top: sh(lv >= 2 ? paint : Q.olive, .1) });
      h.b(-2, 2.8, -.5, .4, 4, 6, Q.rustL, { d: 1 });
      h.b(5.4, 2.4, -1.5, 3, 4, 5, Q.oliveD); h.b(5.4, 6.4, -1.5, 3.2, .5, 5.2, Q.yelD, { d: 1 });   // ammo box
      const xs = lv >= 3 ? [-1.8, 1.8] : [0];
      for (const x of xs) { hc(h, x, 4.6, 9.5, .8, 10, Q.ink, 0, { n: 6, k: 1 }); hc(h, x, 4.6, 14.4, 1.1, 1.6, Q.gun, 0, { n: 6, d: 1 }); }
      if (lv >= 2) { h.b(-4.9, 2, -.5, .8, 6, 9, Q.rust, { d: 0 }); h.b(4.9, 4.4, 2.5, .8, 3.6, 4, Q.teal, { d: 1 }); bulb(h, -3, 8.8, -4, Q.lamp); }
      if (lv >= 3) { h.b(0, 2.2, 4.8, 10, 6.2, 1.4, Q.metalD, { rx: -.35 }); h.b(0, 8.2, -.5, 7, 1, 7, Q.rustD, { d: 1 }); }
      h.p(); h.ud.muzzle = [0, 4.6, 15.4]; if (lv >= 2) h.ud.light = { y: 20, col: '#ffe2a0', r: 22 };
    };

    M.dt_obs = (h, lv, paint, R) => {   // a reinforced observation platform: concrete piers, steel deck, stairs, a cabin, a rooftop gun
      const W = h.W / 2, dk = 54, k = W - 3;
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { h.b(x * (k - 4), 0, z * (k - 4), 8, dk, 8, (x + z) % 4 ? Q.conc : Q.concD); h.b(x * (k - 4), 12, z * (k - 4) + z * 4.2, 6, 3, .5, Q.rustD, { d: 1 }); }
      for (const s of [-1, 1]) { h.bb(-k + 4, dk - 5, s * (k - 4) - 1.5, k - 4, dk, s * (k - 4) + 1.5, Q.metalD); h.bb(s * (k - 4) - 1.5, dk - 5, -k + 4, s * (k - 4) + 1.5, dk, k - 4, Q.metalD); h.l([-k + 4, 4, s * (k - 4)], [k - 4, dk - 5, s * (k - 4)], .8, Q.rust, { d: 1 }); }
      // the deck: patchwork steel plates
      const pc = [Q.metal, Q.metalD, Q.rust, Q.teal]; let i = 0;
      for (const x of [-1, 1]) for (const z of [-1, 1]) h.bb(x < 0 ? -k : 0, dk, z < 0 ? -k : 0, x < 0 ? 0 : k, dk + 2.4 + (i % 2) * .3, z < 0 ? 0 : k, pc[i++ % 4], { top: sh(pc[(i + 1) % 4], .1) });
      // railings
      for (const s of [-1, 1]) { h.bb(-k, dk + 10, s * k - .5, k, dk + 11, s * k + .5, Q.metalD); h.bb(s * k - .5, dk + 10, -k, s * k + .5, dk + 11, k, Q.metalD); }
      for (let j = 0; j < 4; j++) for (const u of [-k, 0, k]) { const yaw = j * P2; h.b(Math.sin(yaw) * k + Math.cos(yaw) * u, dk + 2, Math.cos(yaw) * k - Math.sin(yaw) * u, 1.2, 9, 1.2, Q.metalD, { d: u === 0 }); }
      if (lv >= 2) { const cols = [paint, Q.rust, Q.teal, Q.metal, Q.rustL, Q.olive]; for (let j = 0; j < 4; j++) { const yaw = j * P2; for (const u of [-k / 2, k / 2]) panel(h, Math.sin(yaw) * k + Math.cos(yaw) * u, dk + 2.4, Math.cos(yaw) * k - Math.sin(yaw) * u, k - 1, 8, yaw, cols[(j * 2 + (u > 0)) % 6], R); }
        bags(h, 0, dk + 10.6, k - 1, 2 * k - 16, 0, 1); }
      // stairs up the right side
      const st = 9; for (let j = 0; j < st; j++) h.b(k + 3, j * dk / st, k - 6 - j * (2 * k - 14) / st, 5, 1.2, 4, Q.metalD, { d: j % 2 });
      h.l([k + 5.6, 0, k - 4], [k + 5.6, dk + 2, -k + 6], .6, Q.rust); h.l([k + .6, 0, k - 4], [k + .6, dk + 2, -k + 6], .6, Q.rust, { d: 1 });
      // the cabin on the back half
      const cy = dk + 2.4, cw = 2 * k - 14, cd = k - 2, ch = 18;
      h.bb(-cw / 2, cy, -k + 2, cw / 2, cy + ch, -k + 2 + cd, lv >= 3 ? Q.metalD : Q.olive);
      h.bb(-cw / 2 + 3, cy + 9, -k + 2 + cd, cw / 2 - 3, cy + 13, -k + 2.4 + cd, Q.glass, { top: Q.glass });
      h.bb(-cw / 2 + 4, cy + 9.3, -k + 2.5 + cd, -cw / 2 + 9, cy + 12.6, -k + 2.6 + cd, Q.glassL, { d: 1 });
      h.bb(-cw / 2 - .4, cy, -k + 6, -cw / 2, cy + 14, -k + 14, Q.woodD);   // a side door
      h.bb(-cw / 2 - 1, cy + ch, -k + 1, cw / 2 + 1, cy + ch + 1.4, -k + 3 + cd + 3, Q.rust, { top: Q.rustL });
      h.b(cw / 4, cy + ch + 1.4, -k + 6, 8, .5, 10, Q.metal, { d: 1 });
      if (lv >= 3) {   // armour: welded plates over the cabin, a canopy over the deck front, wire, antenna, banner
        h.b(0, cy + 2, -k + 2.6 + cd, cw + 1, 6, 1, Q.rustD); h.b(-cw / 2 + 6, cy + 13.4, -k + 2.8 + cd, 10, 4.4, 1, Q.metal, { d: 1 });
        for (const s of [-1, 1]) h.l([s * (k - 1), dk + 2, k - 1], [s * (k - 1), dk + 24, k - 1], .9, Q.metalD);
        corr(h, -k, k, -k + 2 + cd + 4, k + 2, dk + 25, dk + 22, Q.metal, { d: 0 });
        wire(h, [-k, k + .5], [k, k + .5], dk + 13); h.l([cw / 2 - 2, cy + ch, -k + 4], [cw / 2 - 2, cy + ch + 28, -k + 4], .35, Q.metalD); h.s(cw / 2 - 2, cy + ch + 28.6, -k + 4, .9, '#ff5a3d', { s: 'g', d: 1 });
        banner(h, -cw / 2 + 2, cy + ch, -k + 4, 22, Q.cloth);
      }
      if (lv >= 2) { for (const s of [-1, 1]) { h.l([s * (k - 1), dk + 2, -k + 1], [s * (k - 1), dk + 26, -k + 1], .5, Q.metalD); spot(h, s * (k - 1), dk + 28, -k + 1, s * .5, 1.2); } h.ud.light = { y: dk + 24, col: '#ffe8b8', r: lv >= 3 ? 110 : 90 }; }
      else { bulb(h, cw / 2 - 2, cy + 15, -k + 2.5 + cd, Q.lamp); h.ud.light = { y: dk + 14, col: '#ffd08a', r: 50 }; }
      h.p('head', [0, cy + ch + 1.4, -k + 2 + cd / 2]);
      h.c(0, 0, 0, 5, 2, Q.metalD, { n: 10 }); h.b(0, 2, -4, 9, 4, 6, lv >= 2 ? paint : Q.oliveD);
      const mz = rifle(h, lv, paint); hc(h, -5, 7.5, -1, 1.1, 6, Q.metalD, 0, { n: 6, d: 1 }); hc(h, -5, 7.5, 2.2, 1.3, .6, Q.glassL, 0, { n: 6, d: 1 });   // a spotting scope
      h.p(); h.ud.muzzle = mz;
    };

    M.dt_ind = (h, lv, paint, R) => {   // an industrial defence tower: a plated steel column, a caged ladder, a cannon housing on top
      const W = h.W / 2, cw = 13, top = 80;
      h.bb(-W + 2, 0, -W + 2, W - 2, 5, W - 2, Q.concD, { top: Q.conc });
      const bands = [Q.rust, Q.metalD, paint, Q.rustD, Q.metal];
      for (let j = 0; j < 6; j++) { const y0 = 5 + j * (top - 5) / 6, y1 = y0 + (top - 5) / 6, s = cw - j * .6; h.bb(-s, y0, -s, s, y1, s, bands[(j + (lv > 1)) % 5]); h.bb(-s - .4, y1 - 1.2, -s - .4, s + .4, y1, s + .4, Q.metalD, { d: 1 }); }
      h.b(-4, 16, cw + .2, 7, 9, .5, Q.rustL, { d: 1 }); h.b(5, 36, cw - 1, 6, 6, .5, Q.teal, { d: 1 }); h.b(cw - .4, 26, 3, .5, 8, 6, Q.yelD, { d: 1 });
      h.bb(-3.4, 5, cw - .2, 3.4, 16, cw + .3, Q.woodD);   // a door
      ladder(h, cw + 2.2, 0, 5, top + 2, P2, Q.metalD);
      for (let y = 22; y < top; y += 10) h.t(cw + 3.6, y, 0, 3.6, .3, Q.metalD, { rs: 3, ts: 8, arc: PI, ry: P2, d: 1 });
      // top deck with rails
      const dk = W - 1; h.bb(-dk, top, -dk, dk, top + 3, dk, Q.metalD, { top: Q.metal });
      for (const s of [-1, 1]) { h.bb(-dk, top + 9, s * dk - .5, dk, top + 10, s * dk + .5, Q.rust); h.bb(s * dk - .5, top + 9, -dk, s * dk + .5, top + 10, dk, Q.rust); }
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.b(x * dk, top + 3, z * dk, 1.2, 7, 1.2, Q.rust);
      if (lv >= 2) { stripes(h, 0, top, dk + .3, 2 * dk, 3, 10); for (const s of [-1, 1]) spot(h, s * (dk - 1), top + 13, dk - 1, s * .4, 1); bags(h, 0, top + 3, -dk + 2, 2 * dk - 6, 0, 1);
        for (let j = 0; j < 4; j++) h.bb(-cw - .8, 20 + j * 10, -cw + 2 + j * 3, -cw, 26 + j * 10, -cw + 10 + j * 3, j % 2 ? Q.metal : Q.olive, { d: 1 });
        h.ud.light = { y: top + 12, col: '#ffe8b8', r: lv >= 3 ? 90 : 70 }; }
      if (lv >= 3) { for (let j = 0; j < 4; j++) { const yaw = j * P2; panel(h, Math.sin(yaw) * (cw + 1.5), 5, Math.cos(yaw) * (cw + 1.5), 2 * cw - 2, 14, yaw, j % 2 ? Q.metalD : Q.rustD, R); }
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.c(x * (W - 3), 5, z * (W - 3), 1.6, 6, Q.metalL, { r2: 0, n: 5, d: 1 });
        banner(h, -dk + 1, top + 3, -dk + 1, 26, Q.cloth); }
      h.p('head', [0, top + 3, 0]);
      const hw = lv >= 3 ? 11 : 9, hp = lv >= 2 ? paint : Q.olive;
      h.c(0, 0, 0, 8, 2.4, Q.metalD, { n: 10 });
      h.b(0, 2.4, -2, 2 * hw, 10, 16, hp, { top: sh(hp, .08) }); h.b(0, 3.4, 6, 2 * hw - 2, 7.5, 5, sh(hp, -.12), { rx: -.4 });
      h.b(-hw * .4, 12.4, -4, 6, 2, 6, Q.metalD, { d: 1 }); h.b(hw * .5, 6, -2, .6, 5, 8, Q.rustL, { d: 1 });
      if (lv >= 3) { h.b(-hw - .6, 3, -2, 1.2, 9, 15, Q.metalD); h.b(hw + .6, 3, -2, 1.2, 9, 15, Q.metalD); h.b(0, 12.4, 2, 2 * hw, 1, 4, Q.rustD, { d: 1 }); }
      const xs = lv >= 3 ? [-4, 4] : [0], r = lv >= 2 ? 2.4 : 2.1;
      for (const x of xs) { hc(h, x, 7.5, 16, r, 18, Q.gun, 0, { n: 8, k: 1 }); hc(h, x, 7.5, 25.5, r + .8, 3, Q.ink, 0, { n: 8 }); hc(h, x, 7.5, 9, r + 1, 3, Q.metalD, 0, { n: 8, d: 1 }); }
      h.p(); h.ud.muzzle = [0, 7.5, 27.5];
      if (lv === 1) { bulb(h, dk - 1, top + 11, -dk + 1, Q.lamp); h.ud.light = { y: top + 10, col: '#ffd08a', r: 40 }; }
    };

    M.dt_mg = (h, lv, paint, R) => {   // a heavy minigun tower: a steel lattice, a plated bunker, a shielded rotary gun
      const W = h.W / 2, top = 66, k = W - 3;
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { h.b(x * k, 0, z * k, 6, 2.5, 6, Q.concD); h.l([x * k, 2, z * k], [x * (k - 5), top, z * (k - 5)], 1.6, Q.metalD, { k: 1 }); }
      for (const y of [4, 25.5, 47]) { const a = k - (y / top) * 5, b = k - ((y + 19) / top) * 5;
        for (const s of [-1, 1]) { h.l([-a, y, s * a], [b, y + 19, s * b], .55, Q.rust, { d: y > 30 }); h.l([a, y, s * a], [-b, y + 19, s * b], .55, Q.rust, { d: 1 }); h.l([s * a, y, -a], [s * b, y + 19, b], .55, Q.rust, { d: y > 30 }); h.l([s * a, y, a], [s * b, y + 19, -b], .55, Q.rust, { d: 1 }); }
        h.bb(-a, y, -a - .4, a, y + 1, -a + .4, Q.metalD, { d: 1 }); }
      ladder(h, 0, k - 1, 0, top, 0, Q.metalD);
      // bunker
      const bk = k + 1, bh = 11;
      h.bb(-bk, top, -bk, bk, top + 2.5, bk, Q.metalD, { top: Q.metal });
      const cols = [paint, Q.rust, Q.metal, Q.teal, Q.rustL, Q.olive];
      for (let j = 0; j < 4; j++) { const yaw = j * P2; for (const u of [-bk / 2, bk / 2]) panel(h, Math.sin(yaw) * bk + Math.cos(yaw) * u, top + 2.5, Math.cos(yaw) * bk - Math.sin(yaw) * u, bk - .3, bh + (R() - .5) * 2, yaw, lv >= 2 ? cols[(j * 2 + (u > 0)) % 6] : (u > 0 ? Q.rust : Q.metalD), R); }
      h.b(0, top + 6, bk + .5, 10, 3, .6, Q.ink, { d: 1 });   // a firing slit
      if (lv >= 2) { bags(h, 0, top + 2.5 + bh, bk - 1, 2 * bk - 8, 0, 1); bags(h, -bk + 1, top + 2.5 + bh, 0, 2 * bk - 8, P2, 1, { d: 1 });
        for (let j = 0; j < 4; j++) { const yaw = j * P2; panel(h, Math.sin(yaw) * (k - 1), 3, Math.cos(yaw) * (k - 1), 2 * k - 4, 12, yaw, j % 2 ? Q.rustD : Q.oliveD, R, { d: j > 1 }); }
        spot(h, bk - 1, top + bh + 7, bk - 1, .5, 1.1); h.l([bk - 1, top + 2.5, bk - 1], [bk - 1, top + bh + 4, bk - 1], .4, Q.metalD);
        h.ud.light = { y: top + 16, col: '#ffe8b8', r: lv >= 3 ? 90 : 70 }; }
      if (lv >= 3) { banner(h, -bk + 1, top + 2.5, -bk + 1, 26, Q.cloth); h.s(bk - 1, top + bh + 3.5, -bk + 1, 1.1, '#ff5a3d', { s: 'g' }); wire(h, [-bk, bk + 1], [bk, bk + 1], top + 2); }
      h.p('head', [0, top + 2.5, 0]);
      h.c(0, 0, 0, 5, 3, Q.metalD, { n: 10 });
      const twin = lv >= 3, guns = twin ? [-5.5, 5.5] : [0];
      h.b(0, 3, -1, twin ? 18 : 10, 6, 10, Q.gun, { top: Q.metalD });
      h.b(twin ? 0 : 6.6, 3, -2, twin ? 6 : 4, 6, 6, Q.oliveD); h.b(twin ? 0 : 6.6, 9, -2, twin ? 6.2 : 4.2, .6, 6.2, Q.yelD, { d: 1 });   // ammo can
      const sw = twin ? 26 : 18, sp = lv >= 2 ? paint : Q.rust;   // the gun shield: a bent plate
      h.b(0, 2, 6, sw * .6, 11, 1.2, sp); for (const s of [-1, 1]) h.b(s * sw * .38, 2, 4.6, sw * .25, 11, 1.2, sh(sp, -.12), { ry: -s * .45 });
      h.b(0, 12.4, 6, sw * .6, .7, 1.6, Q.rustD, { d: 1 }); if (lv >= 2) h.b(-sw * .15, 5, 6.7, 4, 4, .4, Q.metalL, { d: 1 });
      guns.forEach((gx, gi) => {
        hc(h, gx, 6.5, 6, 2.4, 6, Q.metalD, 0, { n: 8 });
        h.p(gi ? 'barrel2' : 'barrel', [gx, 6.5, 9]);
        for (let j = 0; j < 6; j++) { const a = j / 6 * T2; hc(h, Math.cos(a) * 1.6, Math.sin(a) * 1.6, 9, .5, 18, Q.ink, 0, { n: 5, k: !j }); }
        hc(h, 0, 0, 2, 2.4, 1.6, Q.metalD, 0, { n: 8, k: 1 }); hc(h, 0, 0, 15.5, 2.3, 1.2, Q.metalD, 0, { n: 8 });
        h.p('head');
      });
      h.p(); h.ud.muzzle = [0, 6.5, 27.5];
      if (lv === 1) { bulb(h, -bk + 1, top + 14, bk - 1, Q.lamp); h.ud.light = { y: top + 12, col: '#ffd08a', r: 40 }; }
    };

    M.dt_bast = (h, lv, paint, R) => {   // a scrapyard bastion: crushed cars and blocks, sloped armour, a crenellated deck, a heavy casemate
      const W = h.W / 2, dk = 56, k = W - 2, rh = dk / 5;
      // the base: stacked crushed cars and concrete blocks
      const cc = [Q.rust, Q.teal, Q.yelD, Q.red, Q.olive, Q.metal, Q.tealD];
      h.bb(-k + 4, 0, -k + 4, k - 4, dk, k - 4, Q.concD);
      for (let j = 0; j < 4; j++) { const yaw = j * P2, cs = Math.sin(yaw), cz = Math.cos(yaw);
        for (let r = 0; r < 5; r++) for (let u = -1; u <= 1; u++) { if ((r + u + j) % 3 === 2 && r > 0) continue; const off = (r % 2) * 6, uu = u * 16 + off - 3, c0 = cc[(j * 5 + r * 3 + u + 7) % cc.length];
          h.b(cs * (k - 2.5) + Math.cos(yaw) * uu, r * rh, cz * (k - 2.5) - Math.sin(yaw) * uu, 15, rh - .8, 7, c0, { ry: yaw + (R() - .5) * .12, imp: 200 }); } }
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { h.b(x * (k - 1), 0, z * (k - 1), 10, dk + 2, 10, Q.conc, { ry: .1 * x * z }); }
      if (lv >= 2) for (let j = 0; j < 4; j++) { const yaw = j * P2; for (const u of [-14, 14]) h.b(Math.sin(yaw) * (k + 1) + Math.cos(yaw) * u, 0, Math.cos(yaw) * (k + 1) - Math.sin(yaw) * u, 18, 28, 1.6, j % 2 ? Q.metalD : Q.rustD, { ry: yaw, rx: -.25 }); }
      // tyres and spikes round the foot
      for (const [x, z] of [[-k + 2, k + 3], [k + 3, -k + 6]]) { h.t(x, 1.6, z, 3.4, 1.6, Q.tyre, { rs: 3, ts: 8 }); h.t(x, 4.6, z, 3.4, 1.6, Q.tyre, { rs: 3, ts: 8, d: 1 }); }
      if (lv >= 3) for (let j = 0; j < 7; j++) h.c(-k + 6 + j * (2 * k - 12) / 6, 0, k + 4, 1.4, 9, Q.metalL, { r2: 0, n: 4, rx: .5, d: j % 2 });
      // the crenellated deck
      h.bb(-k, dk, -k, k, dk + 3, k, Q.metalD, { top: Q.metal });
      for (let j = 0; j < 4; j++) { const yaw = j * P2; for (let u = -2; u <= 2; u++) { const x = Math.sin(yaw) * (k - 2) + Math.cos(yaw) * u * 11, z = Math.cos(yaw) * (k - 2) - Math.sin(yaw) * u * 11; h.b(x, dk + 3, z, 7, 7, 4, (u + j) % 2 ? Q.concD : Q.conc, { ry: yaw }); } }
      bags(h, 0, dk + 3, k - 1.5, 2 * k - 12, 0, lv >= 2 ? 2 : 1, { d: 1 });
      // the central keep
      const kp = 15; h.bb(-kp, dk + 3, -kp, kp, dk + 26, kp, lv >= 3 ? Q.metalD : Q.rust); h.bb(-kp - 1, dk + 24, -kp - 1, kp + 1, dk + 26, kp + 1, Q.metalD, { d: 1 });
      h.b(-6, dk + 7, kp + .3, 8, 6, .5, Q.teal, { d: 1 }); h.b(7, dk + 10, kp + .3, 6, 7, .5, Q.yelD, { d: 1 }); h.bb(-3.5, dk + 3, -kp - .4, 3.5, dk + 15, -kp, Q.woodD);
      ladder(h, kp + 2, -6, dk + 3, dk + 26, P2, Q.metalD);
      if (lv >= 2) { for (const s of [-1, 1]) { h.l([s * (k - 2), dk + 10, k - 2], [s * (k - 2), dk + 24, k - 2], .5, Q.metalD); spot(h, s * (k - 2), dk + 26, k - 2, s * .5, 1.3); }
        banner(h, -k + 2, dk + 10, -k + 2, 30, Q.cloth); h.ud.light = { y: dk + 26, col: '#ffe8b8', r: lv >= 3 ? 130 : 110 }; }
      else { bulb(h, kp - 2, dk + 28, kp - 2, Q.lamp); h.ud.light = { y: dk + 28, col: '#ffd08a', r: 60 }; }
      if (lv >= 3) { banner(h, k - 2, dk + 10, -k + 2, 30, paint); for (const [x, z] of [[-kp, kp], [kp, kp]]) h.s(x, dk + 27, z, 1.2, '#ff5a3d', { s: 'g' }); wire(h, [-k, k + 1], [k, k + 1], dk + 11); }
      // the casemate
      h.p('head', [0, dk + 26, 0]);
      const hw = lv >= 3 ? 15 : 13, hp = lv >= 2 ? paint : Q.oliveD;
      h.c(0, 0, 0, 12, 2.6, Q.metalD, { n: 12 });
      h.b(0, 2.6, -3, 2 * hw, 12, 20, hp, { top: sh(hp, .08) }); h.b(0, 3.6, 9, 2 * hw - 2, 8.5, 7, sh(hp, -.15), { rx: -.45 });
      h.b(0, 14.6, -6, 12, 4, 10, Q.metalD); h.b(4, 18.6, -6, 5, 1, 5, Q.rustD, { d: 1 });   // a commander hatch
      h.b(-hw + 3, 8, -3, .6, 6, 12, Q.rustL, { d: 1 }); h.b(hw - .4, 5, -6, .6, 5, 8, Q.teal, { d: 1 });
      if (lv >= 2) { h.b(-hw - .7, 3, -3, 1.4, 10, 19, Q.metal); h.b(hw + .7, 3, -3, 1.4, 10, 19, Q.rust); }
      if (lv >= 3) { for (let j = 0; j < 5; j++) h.c(-hw + 2 + j * (2 * hw - 4) / 4, 14.6, -12, .9, 4, Q.metalL, { r2: 0, n: 4, d: 1 }); h.b(0, 2.6, -14, 2 * hw - 4, 10, 2, Q.metalD); }
      const xs = lv === 1 ? [0] : lv === 2 ? [-4.5, 4.5] : [-6, 0, 6], r = lv === 1 ? 3 : 2.6;
      for (const x of xs) { hc(h, x, 8, 13, r + 1.6, 4, Q.metalD, 0, { n: 8 }); hc(h, x, 8, 24, r, 22, Q.gun, 0, { n: 8, k: 1 }); hc(h, x, 8, 35, r + .9, 4, Q.ink, 0, { n: 8 }); }
      if (lv >= 3) hc(h, hw - 3, 12, 14, .7, 10, Q.ink, 0, { n: 5, d: 1 });
      h.p(); h.ud.muzzle = [0, 8, 37.5];
    };

    /* ---------- helicopters: a scrap-built pad with the heli parked on it ---------- */
    function pad(h, lv, paint, R) {
      const W = h.W / 2, k = W - 2, ph = 2.4;
      h.bb(-k - 1, 0, -k - 1, k + 1, 1, k + 1, Q.concD, { imp: 1e7 });
      const pc = [Q.metal, Q.metalD, Q.rust, Q.tealD, Q.metal, Q.rustD]; let i = 0;
      for (const x of [-1, 0]) for (const z of [-1, 0]) { const c0 = pc[(i * 2 + (lv > 1)) % 6]; h.bb(x * k + (x < 0 ? .3 : 0), 1, z * k + (z < 0 ? .3 : 0), (x + 1) * k - (x < 0 ? 0 : .3), ph + (i % 2) * .25, (z + 1) * k - (z < 0 ? 0 : .3), c0, { top: sh(c0, .08), imp: 1e7 }); i++; }
      h.b(k * .3, ph, -k * .4, k * .5, .3, k * .4, Q.rustL, { d: 1 }); h.b(-k * .5, ph, k * .5, k * .4, .3, k * .3, Q.metalL, { d: 1 });
      // the faded H and a border
      const hs = k * .55, hy = ph + .25, hc0 = lv >= 2 ? Q.white : Q.yel;
      h.b(-hs * .5, hy, 0, hs * .22, .3, hs * 1.3, hc0, { imp: 1e6 }); h.b(hs * .5, hy, 0, hs * .22, .3, hs * 1.3, hc0, { imp: 1e6 }); h.b(0, hy, 0, hs * .8, .3, hs * .2, hc0, { imp: 1e6 });
      for (let s = 0; s < 4; s++) { const yaw = s * P2; for (let u = -2; u <= 2; u++) if ((u + s) % 2 === 0) h.b(Math.sin(yaw) * (k - 2) + Math.cos(yaw) * u * k * .38, hy, Math.cos(yaw) * (k - 2) - Math.sin(yaw) * u * k * .38, k * .22, .3, 1.6, Q.yelD, { ry: yaw, d: 1 }); }
      // landing lights round the edge
      const nl = lv >= 2 ? 8 : 4;
      for (let j = 0; j < nl; j++) { const a = j / nl * T2 + PI / 4, rr = k * (j % 2 && nl > 4 ? 1 : 1.414) * .96; const x = Math.sin(a) * rr, z = Math.cos(a) * rr;
        const cx = Math.max(-k + .5, Math.min(k - .5, x)), cz = Math.max(-k + .5, Math.min(k - .5, z)); h.b(cx, ph, cz, 1.6, 1.2, 1.6, Q.metalD); h.b(cx, ph + 1.2, cz, 1.1, .9, 1.1, j % 2 ? '#ffb44a' : '#9fe07a', { s: 'g' }); }
      // tyres, barrels and a fuel drum stack at the edges
      h.t(-k - 1, 1.6, k - 4, 3.2, 1.5, Q.tyre, { rs: 4, ts: 8 }); h.t(-k - 1, 4.6, k - 4, 3.2, 1.5, Q.tyre, { rs: 4, ts: 8, d: 1 }); h.t(k + .5, 1.6, -k + 3, 3.2, 1.5, Q.tyre, { rs: 4, ts: 8, d: 1 });
      for (const [x, z, c0] of [[k - 2, k + .5, Q.red], [k - 7, k + 1, Q.tealD], [-k + 3, -k - .5, Q.yelD]]) { h.c(x, 0, z, 2.4, 7, c0, { n: 8 }); h.c(x, 2.5, z, 2.5, .6, Q.rustD, { n: 8, d: 1 }); }
      if (lv >= 2) { bags(h, -k + 5, 0, -k - 2.5, 16, 0, 2, { d: 1 }); h.b(k + 1.5, 0, k - 14, 6, 6, 6, Q.oliveD); h.b(k + 1.5, 6, k - 14, 6.2, .6, 6.2, Q.yelD, { d: 1 }); }
      if (lv >= 3) { // a windsock mast and a floodlight
        h.l([-k - 2, 0, -k - 2], [-k - 2, 26, -k - 2], .45, Q.metalD); h.c(-k - 2, 22.5, -k + 1.5, 1.8, 7, '#d8642e', { ax: 'z', r2: 1, n: 6 }); h.c(-k - 2, 22.5, -k + 1, 1.85, 1.2, Q.white, { ax: 'z', n: 6, d: 1 });
        h.l([k + 2, 0, -k - 2], [k + 2, 22, -k - 2], .5, Q.metalD); spot(h, k + 2, 24, -k - 2, -PI * .25, 1.4);
      }
      h.ud.light = { y: lv >= 3 ? 20 : 6, col: lv >= 3 ? '#ffe8b8' : '#ffcf8a', r: lv >= 3 ? 90 : 50 };
      return ph + .3;
    }
    // a rotor hub and n blades of radius rr (inside the 'rotor' part)
    function rotor(h, n, rr, bc, tip) {
      h.c(0, -.6, 0, 2, 1.8, Q.metalD, { n: 8, k: 1 });
      for (let j = 0; j < n; j++) { const a = j / n * T2; h.b(Math.cos(a) * rr / 2, .2, -Math.sin(a) * rr / 2, rr - 2, .6, 3, bc, { ry: a, k: 1 }); h.b(Math.cos(a) * (rr - 2), .25, -Math.sin(a) * (rr - 2), 3.2, .65, 3.1, tip, { ry: a, d: 1 }); }
    }
    function tailRotor(h, rr) {
      hc(h, 0, 0, 0, .9, 1.6, Q.metalD, P2, { n: 6, k: 1 });
      h.b(.6, -rr, 0, .4, 2 * rr, 1.4, Q.gun, { k: 1 }); h.b(.6, -.7, 0, .4, 1.4, 2 * rr, Q.gun, { k: 1 });
      h.b(.6, rr - 1.4, 0, .45, 1.4, 1.45, Q.yel, { d: 1 }); h.b(.6, -rr, 0, .45, 1.4, 1.45, Q.yel, { d: 1 });
    }

    M.hl_scout = (h, lv, paint, R) => {   // a salvaged civilian utility helicopter on a scrap pad
      const py = pad(h, lv, paint, R), body = paint, door = lv >= 2 ? Q.yel : Q.metal;
      h.p('heli', [0, py, 0]);
      // skids
      for (const s of [-1, 1]) { h.b(s * 8, .6, 1, 1.3, 1.2, 30, Q.metalD, { k: 1 }); h.l([s * 8, 1.2, 15.5], [s * 8, 2.6, 17.5], .6, Q.metalD, { d: 1 }); h.l([s * 8, 1, 9], [s * 5, 8, 8], .6, Q.metalD); h.l([s * 8, 1, -6], [s * 5, 8, -5], .6, Q.metalD); }
      // the cabin: a fat egg, a windscreen, a mismatched door, rust streaks
      h.s(0, 12.5, 2, 1, body, { sx: 8.6, sy: 7.6, sz: 13, q: 1, k: 1 });
      h.s(0, 14, 8.6, 1, Q.glass, { sx: 7, sy: 5.6, sz: 6.2, q: 1 }); h.s(-2.4, 16.2, 12.6, 1, Q.glassL, { sx: 1.6, sy: 1.4, sz: .8, d: 1 });
      h.b(-7.6, 8.6, 1, 1.6, 8, 9, door, { ry: .04 }); h.b(7.6, 8.6, 1, 1.6, 8, 9, lv >= 3 ? Q.metalD : sh(body, -.1)); h.b(-8.3, 13.5, 1, .6, 2.6, 6, Q.glass, { d: 1 }); h.b(8.3, 13.5, 1, .6, 2.6, 6, Q.glass, { d: 1 });
      h.b(-6, 6, -6, 1, 6, 4, Q.rustL, { ry: .3, d: 1 }); h.b(5.5, 13, -7, .8, 3, 5, Q.rust, { ry: -.4, d: 1 }); h.b(0, 5.2, 6, 6, .6, 8, Q.rustD, { d: 1 });
      // engine hump, mast, tail boom, fin, stabiliser
      h.b(0, 18.5, -4, 8, 4.4, 12, Q.metalD, { top: Q.metal }); h.b(0, 19.5, -10.5, 5, 3, 2, Q.ink, { d: 1 });
      h.c(0, 22.9, -3, 1.2, 3, Q.gun, { n: 6 });
      h.c(0, 14.5, -21, 1.3, 26, body, { ax: 'z', r2: 3.2, n: 8, k: 1 }); h.b(0, 13.6, -19, 2.4, .6, 10, Q.rustD, { d: 1 }); h.b(1.5, 15, -26, .5, 1.6, 5, lv >= 2 ? Q.yel : Q.rustL, { d: 1 });
      h.b(0, 14.5, -33.5, 1, 10, 4.6, body, { rx: -.25 }); h.b(0, 14.4, -31, 10, .7, 3, sh(body, -.15)); h.b(0, 21, -35.2, 1.1, 2, 3, Q.yel, { d: 1 });
      // the bolted-on gun pod (twin at L2), rockets at L3, a searchlight under the nose from L2
      const pods = lv >= 2 ? [-1, 1] : [1];
      for (const s of pods) { h.l([s * 7.6, 8, 2], [s * 11.5, 7.5, 2], .6, Q.metalD); h.b(s * 11.5, 5.6, 3, 3, 3, 8, Q.gun); hc(h, s * 11.5, 7, 9.5, .55, 6, Q.ink, 0, { n: 6 }); }
      if (lv >= 3) for (const s of [-1, 1]) { hc(h, s * 14.4, 7.2, 3, 1.6, 9, Q.oliveD, 0, { n: 8 }); h.b(s * 14.4, 6.6, 7.4, 2.4, 1.2, .4, Q.ink, { d: 1 }); h.l([s * 11.5, 7.5, 2], [s * 14.4, 7.5, 2], .45, Q.metalD, { d: 1 }); }
      if (lv >= 2) { hc(h, 0, 5.4, 12.5, 1.4, 2.6, Q.metalD, .2, { n: 8 }); hc(h, 0, 5.4, 13.9, 1.1, .4, Q.lamp, .2, { n: 8, s: 'g' }); }
      if (lv >= 3) { h.b(0, 9.5, 14.6, 7, 3, 1, Q.metalD, { rx: .5 }); h.b(-7.8, 5.6, -6, 1.2, 5, 6, Q.metal); h.b(7.8, 5.6, -6, 1.2, 5, 6, Q.rustD); }
      h.s(0, 21, -34.8, .7, '#ff5a3d', { s: 'g', d: 1 });
      h.p('rotor', [0, 26.6, -3]); rotor(h, lv === 1 ? 2 : lv === 2 ? 3 : 4, Math.min(h.W / 2 - 3, 27), Q.gun, Q.yel);
      h.p('tail', [1.6, 18.6, -34.6]); tailRotor(h, 4.4);
      h.p();
    };

    M.hl_gun = (h, lv, paint, R) => {   // an elite scrap gunship: tandem armoured cockpits, stub wings with guns and rockets, a big rotor
      const py = pad(h, lv, paint, R), body = lv >= 2 ? sh(paint, -.12) : Q.oliveD;
      h.p('heli', [0, py, 0]);
      for (const s of [-1, 1]) { h.b(s * 10, .7, 2, 1.6, 1.4, 38, Q.metalD, { k: 1 }); h.l([s * 10, 1.4, 21], [s * 10, 3.2, 23.5], .7, Q.metalD, { d: 1 }); h.l([s * 10, 1, 12], [s * 6.5, 9, 11], .7, Q.metalD); h.l([s * 10, 1, -8], [s * 6.5, 9, -7], .7, Q.metalD); }
      // the hull: a long armoured box with a pointed nose and two stepped canopies
      h.b(0, 8, -2, 15, 13.5, 28, body, { top: sh(body, .08), k: 1 }); h.b(0, 7.6, -2, 12, 1, 26, Q.metalD, { d: 1 });
      h.s(0, 13, 14, 1, body, { sx: 7, sy: 6.4, sz: 9, q: 1, k: 1 }); h.s(0, 11, 22, 1, sh(body, -.1), { sx: 3.6, sy: 3.4, sz: 4.4, d: 1 });
      h.s(0, 17, 17, 1, Q.glass, { sx: 4.6, sy: 3.4, sz: 5, q: 1 }); h.s(0, 21, 9, 1, Q.glass, { sx: 5, sy: 3.8, sz: 5, q: 1 }); h.s(-1.6, 18.6, 20, 1, Q.glassL, { sx: 1.2, sy: .8, sz: .7, d: 1 });
      for (const sd of [-1, 1]) { h.b(sd * 5.4, 9.4, 18.6, .6, 2.4, 7, '#7a1f1a', { ry: sd * .62, d: 1 }); for (let j = 0; j < 3; j++) h.b(sd * (5.9 - j * .9), 10.6, 16.6 + j * 1.6, .7, .9, .7, Q.white, { ry: sd * .62, d: 1 }); h.s(sd * 4.6, 14.2, 17.4, .9, Q.white, { d: 1 }); }   // a painted shark mouth
      h.b(-7.3, 10, -1, 1.2, 9, 11, lv >= 2 ? Q.rust : Q.teal); h.b(7.3, 10, -3, 1.2, 9, 9, lv >= 3 ? Q.metalD : Q.yelD);   // mismatched doors
      h.b(-7.5, 15, -10, .6, 3, 6, Q.glass, { d: 1 }); h.b(6, 14.6, 6, 1.6, 4, 5, Q.rustL, { ry: .2, d: 1 }); h.b(-4, 20.6, -10, 5, .5, 8, Q.rustL, { d: 1 });
      // engine block with intakes and exhausts, mast
      h.b(0, 21, -6, 12, 6, 18, Q.metalD, { top: Q.metal }); for (const s of [-1, 1]) { hc(h, s * 6.6, 24, 2, 2.2, 3, Q.ink, 0, { n: 8 }); hc(h, s * 6.8, 24, -15.5, 1.8, 3, Q.gun, 0, { n: 8 }); }
      h.c(0, 27, -4, 1.6, 3.6, Q.gun, { n: 8 });
      // tail boom, fin, stabilisers
      h.c(0, 16, -32, 1.8, 32, body, { ax: 'z', r2: 4.6, n: 8, k: 1 }); h.b(0, 15.4, -28, 3.6, .6, 12, Q.rustD, { d: 1 }); stripes(h, 0, 15, -36, 1, 3, 1);
      h.b(0, 15.4, -47, 1.3, 14, 6, body, { rx: -.3 }); h.b(0, 15.6, -43, 14, .8, 3.6, sh(body, -.12)); h.b(0, 25, -49.2, 1.4, 2.4, 3.4, Q.yel, { d: 1 });
      // stub wings: guns, rocket pods
      h.b(0, 10.5, 1, 30, 1.4, 6, sh(body, -.08), { k: 1 });
      for (const s of [-1, 1]) {
        hc(h, s * 12, 7.6, 2, 1.8, 10, Q.oliveD, 0, { n: 8 }); h.b(s * 12, 6.8, 6.8, 3, 1.6, .4, Q.ink, { d: 1 }); h.l([s * 12, 9.4, 2], [s * 12, 10.6, 2], .5, Q.metalD, { d: 1 });
        h.b(s * 15.5, 6.4, 1, 2.8, 2.8, 7, Q.gun); hc(h, s * 15.5, 7.6, 8.5, .6, 8, Q.ink, 0, { n: 6 });
        if (lv >= 2) { hc(h, s * 8.6, 6.4, 3, 1.4, 7, Q.oliveD, 0, { n: 8, d: 1 }); }
        if (lv >= 3) { h.b(s * 17.4, 9, 1, 1.4, 4, 7, Q.metalD); h.b(s * 7.6, 10, 6, 1, 7, 8, Q.metalD); }
      }
      // a chin turret: a short minigun under the nose (L2+ twin)
      h.c(0, 5.4, 16, 2.6, 2.6, Q.metalD, { n: 8 }); for (const x of lv >= 2 ? [-1, 1] : [0]) hc(h, x, 5.4, 22, .5, 9, Q.ink, 0, { n: 5 });
      if (lv >= 2) { hc(h, 4.5, 8.4, 20, 1.2, 2.4, Q.metalD, .1, { n: 8 }); hc(h, 4.5, 8.4, 21.3, .95, .4, Q.lamp, .1, { n: 8, s: 'g' }); }
      if (lv >= 3) { h.b(0, 21.5, 12, 8, 1, 6, Q.rustD, { d: 1 }); for (const s of [-1, 1]) h.b(s * 7.8, 8.6, 14, 1, 5, 8, Q.metal, { ry: -s * .25 }); }
      h.s(0, 25.4, -49, .8, '#ff5a3d', { s: 'g', d: 1 }); h.s(-15, 11.2, 1, .7, '#ff5a3d', { s: 'g', d: 1 }); h.s(15, 11.2, 1, .7, '#9fe07a', { s: 'g', d: 1 });
      h.p('rotor', [0, 31.2, -4]); rotor(h, lv === 3 ? 5 : 4, Math.min(h.W / 2 - 3, 36), Q.gun, lv >= 2 ? Q.yel : Q.white);
      if (!h.lod) h.c(0, .8, 0, 2.8, 1.4, Q.metalD, { r2: 1.2, n: 8 });
      h.p('tail', [2, 23, -48.6]); tailRotor(h, 6);
      h.p();
    };

    /* ---------- templates and instances ---------- */
    const CHILD = { rotor: 'heli', tail: 'heli', barrel: 'head', barrel2: 'head', flag: null };
    const BUD = { dt_turret: 160, dt_scrap: 420, dt_obs: 380, dt_ind: 320, dt_mg: 420, dt_bast: 420, hl_scout: 420, hl_gun: 520 };
    function anim(P, t) {
      const hd = P.head;
      if (hd) { const u = hd.userData, dt = Math.min(.1, Math.max(0, t - (u._t === undefined ? t : u._t))); u._t = t;
        if (u.aim == null) { const tg = Math.sin(t * .33) * 1.1 + Math.sin(t * .81) * .25; let d = tg - hd.rotation.y; d -= Math.round(d / T2) * T2; hd.rotation.y += d * Math.min(1, dt * 1.6); } }
      if (P.barrel2 && P.barrel) P.barrel2.rotation.z = -P.barrel.rotation.z;
      if (P.flag) { P.flag.rotation.y = Math.sin(t * 2.1) * .3 + Math.sin(t * 5.3) * .06; P.flag.scale.x = .9 + Math.sin(t * 4.6) * .1; }
      const hl = P.heli;
      if (hl) { const u = hl.userData, dt = Math.min(.1, Math.max(0, t - (u._t === undefined ? t : u._t))); u._t = t;
        if (!hl.userData.fly) { if (P.rotor) P.rotor.rotation.y += dt * 1.1; if (P.tail) P.tail.rotation.x += dt * 2.6; } }
    }
    function tmpl(id, lod, c) {
      const key = id + ':' + lod + ':' + c; let T = CACHE.get(key); if (T) return T;
      const pr = parse(id); if (!pr) return null;
      const K = kit(); sh = K.shd; const it = item(id), sp = SPEC[pr.base];
      const w = it && it.w ? it.w : sp[0], d = it && it.d ? it.d : sp[1];
      const h = new K.HB(lod); h.W = w * K.C; h.D = d * K.C; h.bud = BUD[pr.base] || 300; h.ud = {};
      const paint = PAINT[((c | 0) % PAINT.length + PAINT.length) % PAINT.length];
      M[pr.base](h, pr.lv, paint, K.sr(id));
      h.anim = anim; if (h.pv.head) h.ud.head = 'head';
      T = h.build(); T.id = id; T.fort = { kind: pr.base, lv: pr.lv, muzzle: h.ud.muzzle || null };
      CACHE.set(key, T); return T;
    }
    function inst(T) {
      const g = kit().inst(T, T.id), ud = g.userData, P = ud.parts;
      for (const n in CHILD) { const pn = CHILD[n], ch = P[n], par = pn && P[pn]; if (ch && par) par.add(ch); }   // pivots are already parent-local
      if (P.head) { ud.head = P.head; P.head.userData.aim = null; ud.muzzle = T.fort.muzzle ? new THREE.Vector3().fromArray(T.fort.muzzle) : new THREE.Vector3(0, 4, 10); }
      if (ud.light) ud.light = Object.assign({}, ud.light);
      if (P.heli) { ud.heli = P.heli; ud.rotor = P.rotor; ud.tail = P.tail; }
      ud.fortB = { kind: T.fort.kind, lv: T.fort.lv };
      return g;
    }
    function hqFortB(id, lod, c) {
      if (!parse(id)) return null;
      try { const T = tmpl(id, lod ? 1 : 0, c | 0); return T ? inst(T) : null; } catch (e) { console.error('hqFortB', id, e); return null; }
    }
    const ids = () => Object.keys(SPEC).reduce((a, b) => a.concat([1, 2, 3].map(l => b + l)), []);
    return { hqFortB, ids, tmpl, has: id => !!parse(id) };
  })();
  function hqFortB(id, lod = 0, c = 0) { return HQFB.hqFortB(id, lod, c); }
  if (/hqtest/.test(location.search)) window.HQFORTB = HQFB;
