  /* ================= the big garage: work trucks, buses, the semi and the other odd rides =================
     Every car with x3 set (12-meta-data.js) gets its own shape here instead of carGeo's family sedan. Same frame and
     the same two meshes as carGeo (x forward, y up, z across, wheels on y 0; P is painted in the car's colour, Tr keeps
     its own colours), plus O: the bodies that get the ink outline (the paint and the big unpainted bodies, such as a
     semi's trailer). d.mA tells the garage mods (carMod), the seasonal designs and the snow where the roof, the rear,
     the hood and the sides are. carIconX is the flat top-down picture; car3dDraw the shop's 3D picture of any car. */
  function carGeoX(d, type) {
    const L = d.len, hw = d.wid / 2, W = '#ffffff', PI = Math.PI; let P = new GB(), Tr = new GB(), O = new GB(), art = null;
    const GL = '#2a3a4f', SH = '#6f93b8', DK = '#2a2d35', CH = '#c8ccd4', BK = '#16171c', HL = '#fff3b0', TL = '#d8402e', AM = '#ffb020', ST = '#3a3f4c';
    const pb = (x0, y0, z0, x1, y1, z1) => { P.box(x0, y0, z0, x1, y1, z1, W); O.box(x0, y0, z0, x1, y1, z1, W); };
    const tb = (x0, y0, z0, x1, y1, z1, c) => { Tr.box(x0, y0, z0, x1, y1, z1, c); };
    const tbo = (x0, y0, z0, x1, y1, z1, c) => { Tr.box(x0, y0, z0, x1, y1, z1, c); O.box(x0, y0, z0, x1, y1, z1, W); };
    const pg = (g, m) => { P.geo(g, m, W); O.geo(g, m, W); };
    const tg = (g, m, c) => Tr.geo(g, m, c);
    const tgo = (g, m, c) => { Tr.geo(g, m, c); O.geo(g, m, W); };
    const sym = f => { f(-1); f(1); };
    // a pair of wheels across the car at x (radius r, width w), standing a little proud of the body
    const wheel = (x, r, w, hub, z) => { const wg = new THREE.CylinderGeometry(r, r, w, 14), hg = new THREE.CylinderGeometry(r * .46, r * .46, w + .4, 8), zz = z === undefined ? hw - w / 2 + .6 : z;
      sym(s => { tg(wg, M4(x, r, s * zz, PI / 2), BK); tg(hg, M4(x, r, s * zz, PI / 2), hub || '#b8bcc4'); }); };
    const winS = (x0, x1, y0, y1, z) => tb(x0, y0, -z - .2, x1, y1, z + .2, GL);                      // side windows, both sides
    const winF = (x, y0, y1, z) => { tb(x - .6, y0, -z, x + .3, y1, z, GL); tb(x - .2, y0 + 1, z * .15, x + .45, y1 - 2, z * .55, SH); };   // a windscreen on a front face at x
    const heads = (x, y, z, h = 3.2, w = 2.6) => sym(s => tb(x - .3, y, s * z - w, x + .8, y + h, s * z + w, HL));
    const tails = (x, y, z, h = 3.2, w = 2.6) => sym(s => tb(x - .8, y, s * z - w, x + .3, y + h, s * z + w, TL));
    const bumpF = (y, z, c = DK) => tb(L / 2 - .5, y, -z, L / 2 + 2, y + 4, z, c), bumpR = (y, z, c = DK) => tb(-L / 2 - 2, y, -z, -L / 2 + .5, y + 4, z, c);
    const cyl = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r0, r1, h, n);
    const beacon = (x, y, z, c) => tg(cyl(1.6, 1.8, 2.6, 8), M4(x, y + 1.3, z), c);
    // a beam from a to b ([x, y] in the car's side view, z across), w thick and t across
    const beam = (a, b, z, w, t, c, ol) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); (ol ? tgo : tg)(new THREE.BoxGeometry(l, w, t), M4((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, 0, 0, Math.atan2(dy, dx)), c); };
    let roofY = 23, top = 30, cap = null, A = null;
    switch (type) {
      case 'tuktuk': {   // three wheels, an open tub, a canvas canopy on four posts
        tg(cyl(4.2, 4.2, 3, 14), M4(L / 2 - 6, 4.2, 0, PI / 2), BK); tg(cyl(2, 2, 3.4, 8), M4(L / 2 - 6, 4.2, 0, PI / 2), '#b8bcc4');
        wheel(-L / 2 + 9, 4.6, 3.4, '#b8bcc4', hw - 2.2);
        tb(-L / 2 + 2, 3, -7, L / 2 - 4, 5, 7, DK);
        pb(-L / 2, 5, -hw + 4.4, L / 2 - 13, 14, hw - 4.4);                       // the passenger tub
        pb(L / 2 - 13, 5, -5.5, L / 2 - 3, 17, 5.5); pb(L / 2 - 4, 8, -4, L / 2, 15.5, 4);   // the nose
        tb(L / 2 - 6, 2, -1.2, L / 2 - 4, 9, 1.2, DK);                           // the front fork
        tb(-L / 2 + 2, 14, -6.6, -L / 2 + 11, 17.5, 6.6, '#7a4420'); tb(-L / 2 + .6, 14, -6.6, -L / 2 + 3, 24, 6.6, '#7a4420');   // the back bench
        tb(L / 2 - 20, 14, -3, L / 2 - 14, 16.5, 3, '#3a2e24');
        winF(L / 2 - 12.6, 17, 31, 5.2); tb(L / 2 - 14.5, 19.5, -4.5, L / 2 - 13.5, 20.6, 4.5, DK);   // windscreen, handlebar
        // (the canopy stands high enough for you to sit under it: 77-actors.js puts you on the saddle while you drive)
        for (const x of [-L / 2 + 1.5, L / 2 - 13]) sym(s => tb(x - .7, 14, s * 7 - .7, x + .7, 33, s * 7 + .7, DK));
        pb(-L / 2 - 1.5, 33, -hw + 2.2, L / 2 - 10, 35.4, hw - 2.2);             // the canopy
        tb(-L / 2 - 1.6, 31.6, -hw + 2, L / 2 - 9.9, 33, hw - 2, '#f4f6f9');    // its fringe
        tg(new THREE.SphereGeometry(1.9, 10, 8), M4(L / 2 + .2, 13, 0), HL);
        tails(-L / 2, 8, 5, 2.6, 1.6);
        roofY = 33; top = 35.4; cap = { x: -4, l: 24, y: 36.4 }; A = { top: 35.4, tx: -4, tl: 26, rearY: 14, fx: -L / 2 + 2, fy: 14, sz: hw - 4.4, hood: [L / 2 - 8, 17] };
        break;
      }
      case 'tractor': {   // huge rear wheels, little front ones, a narrow hood, a seat in the open and a roll bar
        wheel(-L / 2 + 13, 11, 6, '#ffd23f', hw - 3); wheel(L / 2 - 8, 5.2, 4, '#ffd23f', hw - 6.5);
        tb(-L / 2 + 6, 5, -4, L / 2 - 2, 9, 4, DK);
        pb(-5, 8, -5.5, L / 2 - 2, 21, 5.5); tb(L / 2 - 2.2, 9, -4.6, L / 2 - .8, 20, 4.6, DK);   // hood and grille
        for (let k = 0; k < 4; k++) tb(L / 2 - 2.5, 10.5 + k * 2.5, -4.8, L / 2 - .6, 11.2 + k * 2.5, 4.8, '#8a8f99');
        pb(-L / 2 + 4, 8, -7.5, -4, 17, 7.5);                                     // the gearbox under the seat
        sym(s => pg(new THREE.CylinderGeometry(12.6, 12.6, 7, 16, 1, true, PI / 2, PI), M4(-L / 2 + 13, 11, s * (hw - 3), PI / 2)));   // the fenders
        tb(-L / 2 + 6, 17, -3.6, -L / 2 + 13, 19, 3.6, '#1f2229'); tb(-L / 2 + 5, 17, -3.6, -L / 2 + 7, 25, 3.6, '#1f2229');   // the seat
        tb(-6, 18, -.8, -4, 24, .8, DK); tg(cyl(3.2, 3.2, .8, 14), M4(-4.6, 24.5, 0, 0, 0, .7), BK);   // the steering wheel
        tg(cyl(1.1, 1.1, 15, 8), M4(L / 2 - 9, 28, -2.6), DK); tg(cyl(1.6, 1.1, 2, 8), M4(L / 2 - 9, 36, -2.6), '#5a5e66');   // the stack
        for (const s of [-1, 1]) tb(-L / 2 + 3, 17, s * 8 - .8, -L / 2 + 4.6, 37, s * 8 + .8, BK); tb(-L / 2 + 3, 35.4, -8.8, -L / 2 + 4.6, 37, 8.8, BK);   // roll bar
        heads(L / 2 - 2, 17, 3.2, 2.4, 1.4); tails(-L / 2 + 4, 13, 7.2, 2, 1.2);
        roofY = 37; top = 37; cap = false; A = { top: 37, tx: -L / 2 + 4, tl: 8, rearY: 18.4, fx: -L / 2 + 4, fy: 22, hood: [L / 2 - 14, 21] };
        break;
      }
      case 'roadster': {   // a long hood, swooping fenders, whitewalls, a spare on the back and no roof
        const wx = L * .32, r = 6.4;
        for (const x of [wx, -wx]) { sym(s => { tg(cyl(r, r, 3.4, 16), M4(x, r, s * (hw - 2.2), PI / 2), BK); tg(cyl(r * .72, r * .72, 3.6, 16), M4(x, r, s * (hw - 2.2), PI / 2), '#f4f6f9'); tg(cyl(r * .42, r * .42, 3.8, 10), M4(x, r, s * (hw - 2.2), PI / 2), '#c8102e'); tg(cyl(1.4, 1.4, 4, 8), M4(x, r, s * (hw - 2.2), PI / 2), CH); }); }
        pb(-L * .44, 5.5, -hw * .74, L * .12, 14.5, hw * .74);                   // the tub
        pb(L * .12, 7.5, -hw * .5, L / 2 - 3, 16, hw * .5);                      // the long hood
        tb(L * .12, 16, -.4, L / 2 - 3, 16.4, .4, CH);
        tb(L / 2 - 3.2, 6.5, -hw * .45, L / 2 - 1.4, 18.5, hw * .45, CH); for (let k = -2; k <= 2; k++) tb(L / 2 - 1.5, 7.5, k * 1.8 - .3, L / 2 - 1.2, 17.5, k * 1.8 + .3, DK);   // the radiator
        for (const x of [wx, -wx]) sym(s => pg(new THREE.SphereGeometry(1, 14, 8, 0, PI * 2, 0, PI / 2), M4(x, r - .4, s * (hw - 2.2), 0, 0, 0, 9.4, 8, 3.6)));   // the fenders
        sym(s => tb(-wx + 7, 4.4, s * (hw - 3.6) - 1.2, wx - 7, 5.8, s * (hw - 3.6) + 1.2, DK));   // running boards
        tb(L * .1 - .4, 14.5, -hw * .68, L * .1 + .4, 23.5, hw * .68, GL); tb(L * .1 - .6, 23, -hw * .7, L * .1 + .6, 24, hw * .7, CH);   // windscreen
        tb(-L * .3, 11, -hw * .64, -L * .06, 15.5, hw * .64, '#7a4420'); tb(-L * .32, 11, -hw * .64, -L * .27, 21, hw * .64, '#7a4420');   // the seat
        tg(cyl(2.6, 2.6, .7, 14), M4(L * .02, 18.5, -hw * .3, 0, 0, .8), BK);
        pb(-L / 2 + 1, 5.5, -hw * .62, -L * .44, 12.5, hw * .62);                // the tail
        tg(cyl(5, 5, 2.4, 16), M4(-L / 2 - .4, 11, 0, 0, 0, PI / 2), BK); tg(cyl(2.6, 2.6, 2.8, 10), M4(-L / 2 - .4, 11, 0, 0, 0, PI / 2), CH);   // the spare
        sym(s => { tg(new THREE.SphereGeometry(2.3, 10, 8), M4(L / 2 - 4, 16.5, s * hw * .62), HL); tb(L / 2 - 5, 12, s * hw * .62 - .5, L / 2 - 4, 16, s * hw * .62 + .5, CH); });
        tails(-L / 2 + 1.2, 9, hw * .5, 2, 1.4); bumpF(4.2, hw * .8, CH); bumpR(4.2, hw * .8, CH);
        roofY = 24; top = 24; cap = false; A = { top: 15.5, tx: -L * .17, tl: 16, rearY: 13, fx: -L * .22, fy: 14, sz: hw * .74, hood: [L * .3, 16] };
        break;
      }
      case 'towtruck': {   // a work cab with an amber light bar, and a boom and hook off the back
        wheel(L / 2 - 11, 6, 4.4); wheel(-L / 2 + 14, 6, 5);
        pb(L / 2 - 16, 5, -hw + 1, L / 2, 16, hw - 1); pb(L / 2 - 32, 5, -hw, L / 2 - 16, 32, hw); pb(-L / 2, 5, -hw, L / 2 - 32, 14, hw);
        winF(L / 2 - 16, 18, 30, hw - 2); winS(L / 2 - 29, L / 2 - 18, 18, 29.5, hw);
        tb(L / 2 - .3, 7, -hw * .55, L / 2 + .6, 14, hw * .55, CH);
        tb(L / 2 - 27, 32, -hw * .75, L / 2 - 21, 33.4, hw * .75, DK); sym(s => tb(L / 2 - 26.5, 33.4, s * hw * .45 - 3, L / 2 - 21.5, 35.6, s * hw * .45 + 3, AM));
        sym(s => tbo(-L / 2 + 22, 14, s * (hw - 4) - 4, L / 2 - 33, 20, s * (hw - 4) + 4, '#c8ccd4'));   // tool boxes
        tbo(-L / 2 + 12, 14, -4.5, -L / 2 + 20, 21, 4.5, ST);
        beam([-L / 2 + 17, 18], [-L / 2 + 1, 36], 0, 4, 4.4, ST, true); beam([-L / 2 + 18, 24], [-L / 2 + 6, 33], 0, 2, 2.6, '#ffd23f');
        tb(-L / 2 + .6, 15, -.45, -L / 2 + 1.5, 35, .45, BK);
        tg(new THREE.TorusGeometry(2.2, .7, 6, 12, PI * 1.5), M4(-L / 2 + 1, 13.4, 0, 0, 0, PI * .75), CH);
        tb(-L / 2 - 7, 3.5, -hw * .55, -L / 2 + 2, 5.5, hw * .55, DK); tb(-L / 2 - 7.5, 3.5, -hw * .6, -L / 2 - 5.5, 7, hw * .6, '#ffd23f');   // the wheel lift
        heads(L / 2, 10, hw * .6); tails(-L / 2, 8, hw * .65, 3, 2);
        roofY = 32; top = 35.6; cap = { x: L / 2 - 24, l: 14, y: 33.2 }; A = { top: 32, tx: L / 2 - 24, tl: 14, rearY: 14, fx: L / 2 - 31, fy: 13, hood: [L / 2 - 8, 16] };
        break;
      }
      case 'lowrider': {   // long and low, chrome trim, skirts, little wire wheels and a spare on the bumper
        const wx = L * .3, r = 4.4;
        for (const x of [wx, -wx]) sym(s => { tg(cyl(r, r, 3.4, 14), M4(x, r, s * (hw - 1.3), PI / 2), BK); tg(cyl(r * .74, r * .74, 3.6, 16), M4(x, r, s * (hw - 1.3), PI / 2), '#e8e8ee'); tg(cyl(1.4, 1.4, 4, 8), M4(x, r, s * (hw - 1.3), PI / 2), '#ffd23f'); });
        pb(-L / 2, 3.6, -hw, L / 2, 11.5, hw);
        tb(-L * .28, 11.5, -hw * .86, L * .1, 19.2, hw * .86, GL); tb(L * .07, 12.5, -hw * .55, L * .1 + .3, 18, hw * .55, SH);
        pb(-L * .3, 19, -hw * .88, L * .08, 21.4, hw * .88);
        for (let k = 1; k < 3; k++) tb(-L * .28 + k * L * .12, 11.5, -hw * .87 - .1, -L * .28 + k * L * .12 + 1.6, 19.2, hw * .87 + .1, W);
        tb(-L / 2 + 3, 8, -hw - .25, L / 2 - 4, 9.2, hw + .25, CH);             // the chrome spear
        pb(-wx - 5.6, 4.4, -hw - .5, -wx + 5.6, 11, hw + .5);                   // rear skirts
        tb(L / 2 - .3, 6, -hw * .7, L / 2 + .6, 10, hw * .7, CH); for (let k = -3; k <= 3; k++) tb(L / 2 + .5, 6.5, k * 2.3 - .3, L / 2 + .8, 9.5, k * 2.3 + .3, DK);
        bumpF(3.6, hw + .4, CH); bumpR(3.6, hw + .4, CH);
        tg(cyl(4.4, 4.4, 2.2, 16), M4(-L / 2 - 3.4, 9, 0, 0, 0, PI / 2), BK); tg(cyl(3.4, 3.4, 2.6, 16), M4(-L / 2 - 3.4, 9, 0, 0, 0, PI / 2), CH);
        heads(L / 2, 7.5, hw * .72, 2.4, 2); tails(-L / 2, 7, hw * .74, 2.6, 2.2);
        roofY = 21.4; top = 21.4; A = { top: 21.4, tx: -L * .11, tl: L * .36, rearY: 11.5, fx: L * .1, fy: 13, hood: [L * .32, 11.5] };
        break;
      }
      case 'ambulance': {   // a van cab and a tall box, a red stripe and crosses, the lights on top
        wheel(L / 2 - 11, 6, 4.4); wheel(-L / 2 + 14, 6, 5);
        pb(L / 2 - 12, 5, -hw + 1, L / 2, 17, hw - 1); pb(L / 2 - 26, 5, -hw + .5, L / 2 - 12, 31, hw - .5); pb(-L / 2, 5, -hw, L / 2 - 26, 38, hw);
        winF(L / 2 - 12, 18.5, 29, hw - 2.5); winS(L / 2 - 23, L / 2 - 13.5, 18.5, 29, hw - .5);
        tb(-L / 2 + .2, 14, -hw - .25, L / 2 - .3, 17, hw + .25, '#e0263a'); tb(L / 2 - .2, 14, -hw + 1, L / 2 + .3, 17, hw - 1, '#e0263a');
        const cx = -L / 2 + 22; sym(s => { tb(cx - 1.6, 21, s * hw - .3, cx + 1.6, 33, s * hw + .3, '#e0263a'); tb(cx - 6, 25.4, s * hw - .3, cx + 6, 28.6, s * hw + .3, '#e0263a'); });
        tb(cx - 2, 38, -8, cx + 2, 38.5, 8, '#e0263a'); tb(cx - 8, 38, -2, cx + 8, 38.5, 2, '#e0263a');
        tb(L / 2 - 23, 31, -hw * .72, L / 2 - 17, 33.6, 0, '#ff2e3a'); tb(L / 2 - 23, 31, 0, L / 2 - 17, 33.6, hw * .72, '#3a8bff');
        sym(s => { beacon(L / 2 - 28, 38, s * (hw - 2), '#ff2e3a'); beacon(-L / 2 + 2, 38, s * (hw - 2), '#ff2e3a'); });
        tb(-L / 2 - .3, 23, -hw * .7, -L / 2 + .2, 32, -1, GL); tb(-L / 2 - .3, 23, 1, -L / 2 + .2, 32, hw * .7, GL);
        bumpF(4.5, hw); bumpR(4.5, hw); heads(L / 2, 11, hw * .62); tails(-L / 2, 9, hw * .7, 4, 2);
        roofY = 31; top = 38.6; cap = { x: -L * .14, l: L * .5, y: 39.6 }; A = { top: 38.6, tx: -L / 2 + 22, tl: 32, rearY: 38, fx: L / 2 - 25, fy: 13, hood: [L / 2 - 6, 17] };
        break;
      }
      case 'rv': {   // a cream camper with a swoosh in your colour, a bunk over the cab, an awning and a ladder
        const CR = '#f4efe6';
        wheel(L / 2 - 11, 6.5, 4.6); wheel(-L / 2 + 24, 6.5, 5.6);
        pb(L / 2 - 14, 6, -hw + 1, L / 2, 20, hw - 1);
        tbo(-L / 2, 6, -hw, L / 2 - 14, 42, hw, CR); tbo(L / 2 - 14, 30, -hw + 1, L / 2 - 3, 42, hw - 1, CR);
        winF(L / 2 - 14, 20.5, 29.5, hw - 2); winS(L / 2 - 13, L / 2 - 4, 20.5, 28, hw - 1);
        pb(-L / 2 + .5, 15, -hw - .3, L / 2 - 14.5, 19, hw + .3); pb(-L / 2 + .5, 21, -hw - .3, L / 2 - 30, 22.5, hw + .3); pb(L / 2 - 14, 33, -hw + .7, L / 2 - 3.2, 35, hw - .7);
        for (const x of [-L / 2 + 6, -L / 2 + 30, -L / 2 + 52]) winS(x, x + 12, 25, 33, hw);
        tb(L / 2 - 28, 8, hw - .4, L / 2 - 20, 37, hw + .4, '#d8cfbf'); tb(L / 2 - 26, 26, hw + .3, L / 2 - 22, 34, hw + .5, GL);   // the door
        tb(-L / 2 + 8, 37.5, hw - .5, -L / 2 + 52, 40, hw + 1.8, '#2f8a7a');     // the rolled awning
        tbo(-L / 2 + 30, 42, -6.5, -L / 2 + 43, 47, 6.5, '#e8e8ee'); tb(-L / 2 + 10, 42, -4, -L / 2 + 16, 44, 4, '#c8ccd4');
        sym(s => tb(-L / 2 - 1.6, 10, -5 + s * 2.8 - .5, -L / 2 - .6, 42, -5 + s * 2.8 + .5, DK)); for (let y = 14; y < 42; y += 5) tb(-L / 2 - 1.6, y, -8.3, -L / 2 - .6, y + .8, -1.7, DK);
        tg(cyl(5, 5, 2.4, 14), M4(-L / 2 - 1.4, 22, 6.5, 0, 0, PI / 2), BK);
        bumpF(5, hw - .5); bumpR(5, hw); heads(L / 2, 12, hw * .6); tails(-L / 2, 12, hw * .8, 5, 2);
        roofY = 42; top = 47; cap = { x: -L * .1, l: L * .55, y: 43.2 }; A = { top: 42, tx: -L * .05, tl: 40, rearY: 42, fx: -L / 2 + 8, fy: 13.5, hood: [L / 2 - 6, 20] };
        break;
      }
      case 'garbage': {   // a flat-nosed white cab, a ribbed body in your colour and the hopper at the back
        const WH = '#e8e8ee';
        wheel(L / 2 - 11, 6.8, 5); wheel(-L / 2 + 18, 6.8, 6); wheel(-L / 2 + 31, 6.8, 6);
        tbo(L / 2 - 17, 5, -hw, L / 2, 34, hw, WH); winF(L / 2, 20, 31, hw - 2); winS(L / 2 - 14, L / 2 - 3, 20, 31, hw);
        tb(L / 2 - .2, 7, -hw * .6, L / 2 + .6, 16, hw * .6, DK); beacon(L / 2 - 8, 34, 0, AM);
        pb(-L / 2 + 12, 7, -hw + .5, L / 2 - 18, 44, hw - .5);
        for (let x = -L / 2 + 16; x < L / 2 - 20; x += 8) tb(x - .7, 7, -hw + .2, x + .7, 44.6, hw - .2, '#2a3a30');
        tb(-L / 2 + 12, 7, -hw - .1, L / 2 - 18, 9, hw + .1, DK);
        tbo(-L / 2, 5, -hw, -L / 2 + 12, 40, hw, '#8a8f99'); tb(-L / 2 - .3, 10, -hw + 3, -L / 2 + .3, 27, hw - 3, BK); tb(-L / 2 - .3, 27, -hw + 2, -L / 2 + .4, 29, hw - 2, '#ffd23f');
        sym(s => { tb(-L / 2 - 2, 5, s * (hw - 4) - 3, -L / 2, 6.4, s * (hw - 4) + 3, DK); tb(-L / 2 - 1, 12, s * (hw + .3) - .5, -L / 2 + 8, 13, s * (hw + .3) + .5, CH); });
        tb(-L / 2 + 22, 20, -hw - .3, -L / 2 + 44, 25, hw + .3, '#f4f6f9');
        bumpF(4, hw); heads(L / 2, 18, hw * .7, 2.6, 2.4); tails(-L / 2, 30, hw * .7, 4, 2);
        roofY = 34; top = 44.6; cap = { x: -2, l: L * .55, y: 45.6 }; A = { top: 44, tx: -L * .05, tl: 44, rearY: 40, fx: -L / 2 + 15, fy: 19, hood: [L / 2 - 8, 34] };
        break;
      }
      case 'bus': {   // a long yellow school bus: the nose, black bands, a row of windows, the stop arm
        wheel(L / 2 - 17, 6.8, 5); wheel(-L / 2 + 22, 6.8, 6);
        pb(L / 2 - 12, 6, -hw + 3, L / 2, 20, hw - 3); pb(-L / 2, 6, -hw, L / 2 - 12, 40, hw); pb(-L / 2 + 1, 40, -hw + 1.5, L / 2 - 13, 42, hw - 1.5);
        tb(-L / 2 + .2, 14, -hw - .2, L / 2 - 12.2, 15.4, hw + .2, BK); tb(-L / 2 + .2, 21.5, -hw - .2, L / 2 - 12.2, 22.6, hw + .2, BK);
        for (let k = 0; k < 8; k++) { const x = -L / 2 + 5 + k * 9.6; winS(x, x + 7.6, 25, 35, hw); }
        tb(L / 2 - 22, 9, hw - .3, L / 2 - 15, 37, hw + .35, GL);              // the door
        winF(L / 2 - 12, 23, 37, hw - 1.5);
        tg(cyl(3, 3, .6, 8), M4(L / 2 - 24, 24, -hw - 1, PI / 2), '#e0263a');   // the stop arm
        sym(s => { tb(L / 2 - 12.6, 38, s * (hw - 3) - 2, L / 2 - 11.6, 40, s * (hw - 3) + 2, s < 0 ? '#ff2e3a' : AM); tb(-L / 2 - .5, 38, s * (hw - 3) - 2, -L / 2 + .3, 40, s * (hw - 3) + 2, '#ff2e3a'); });
        tb(L / 2 - .2, 8, -hw * .5, L / 2 + .6, 18, hw * .5, DK); bumpF(5, hw - 2, BK); bumpR(5, hw, BK);
        tb(-L / 2 - .3, 20, -5, -L / 2 + .2, 36, 5, '#2a3a4f');
        heads(L / 2, 14, hw * .62); tails(-L / 2, 12, hw * .75, 4, 2.2);
        roofY = 40; top = 42; cap = { x: -L * .06, l: L * .7, y: 43 }; A = { top: 42, tx: -L * .06, tl: L * .7, rearY: 42, fx: -L / 2 + 10, fy: 13.5, hood: [L / 2 - 6, 20] };
        break;
      }
      case 'dump': {   // a big-wheeled cab, a tipper bed full of rocks with a lip over the cab
        wheel(L / 2 - 10, 8.5, 6); wheel(-L / 2 + 12, 8.5, 6.6); wheel(-L / 2 + 28, 8.5, 6.6);
        tb(-L / 2 + 2, 7, -hw * .5, L / 2 - 2, 13, hw * .5, DK);
        pb(L / 2 - 14, 9, -hw + 4, L / 2, 24, hw - 4); pb(L / 2 - 28, 9, -hw + 1.5, L / 2 - 14, 38, hw - 1.5);
        pb(L / 2 - 18.5, 17, -hw, L / 2 - 1.5, 18.8, hw);                        // the fender plate over the front wheels
        winF(L / 2 - 14, 26, 36, hw - 3.5); winS(L / 2 - 26, L / 2 - 16, 26, 36, hw - 1.5);
        tb(L / 2 - .3, 10, -hw * .5, L / 2 + .6, 22, hw * .5, CH); for (let k = 0; k < 4; k++) tb(L / 2 + .5, 12 + k * 2.6, -hw * .5, L / 2 + .8, 12.8 + k * 2.6, hw * .5, DK);
        tg(cyl(1.3, 1.3, 22, 8), M4(L / 2 - 15.5, 35, -hw + 3.4), CH);
        pb(-L / 2, 13, -hw, L / 2 - 30, 16, hw); sym(s => pb(-L / 2, 13, s > 0 ? hw - 2.5 : -hw, L / 2 - 30, 34, s > 0 ? hw : -hw + 2.5));
        pb(L / 2 - 33, 13, -hw, L / 2 - 30, 40, hw); pb(L / 2 - 33, 38, -hw + 1, L / 2 - 22, 40, hw - 1); pb(-L / 2 - .5, 13, -hw, -L / 2 + 2, 33, hw);
        for (let x = -L / 2 + 10; x < L / 2 - 34; x += 10) sym(s => tb(x - .8, 14, s * hw - .3, x + .8, 34, s * hw + .3, DK));
        tb(-L / 2 + 2, 16, -hw + 2.5, L / 2 - 33, 29, hw - 2.5, '#7a7268');
        const rk = [[-30, 30, -8, 6], [-20, 31, 6, 7], [-8, 31.5, -4, 8], [4, 30, 9, 6], [-34, 29, 9, 5], [-14, 30, -11, 5], [10, 30, -6, 6]];
        for (const [x, y, z, s] of rk) tg(new THREE.IcosahedronGeometry(1, 0), M4(x, y, z, x, z, 0, s, s * .7, s), x % 3 ? '#8a847a' : '#9a8a72');
        heads(L / 2, 19, hw * .55, 2.6, 2.4); tails(-L / 2 - .5, 15, hw * .75, 3, 2);
        roofY = 38; top = 40; cap = { x: L / 2 - 27, l: 11, y: 41 }; A = { top: 40, tx: L / 2 - 27, tl: 9, rearY: 34, fx: L / 2 - 27, fy: 21, sz: hw - 1.5, hood: [L / 2 - 7, 24] };
        break;
      }
      case 'mixer': {   // a cab, then the striped drum, tipped up at the back, and the chute
        wheel(L / 2 - 10, 6.8, 5); wheel(-L / 2 + 14, 6.8, 6); wheel(-L / 2 + 28, 6.8, 6);
        tb(-L / 2 + 2, 6, -hw * .5, L / 2 - 18, 12, hw * .5, DK);
        pb(L / 2 - 18, 6, -hw, L / 2, 34, hw); winF(L / 2, 20, 31, hw - 2); winS(L / 2 - 15, L / 2 - 3, 20, 31, hw);
        tb(L / 2 - .2, 8, -hw * .6, L / 2 + .6, 16, hw * .6, DK);
        tbo(L / 2 - 24, 12, -6, L / 2 - 20, 24, 6, ST); tbo(-L / 2 + 8, 12, -5, -L / 2 + 12, 27, 5, ST);
        const cx = -5, cy = 25, ang = PI / 2 - .17, ax = -Math.sin(ang), ay = Math.cos(ang);
        tgo(new THREE.CylinderGeometry(7.5, 14, 44, 18), M4(cx, cy, 0, 0, 0, ang), '#e8e4da');
        tgo(new THREE.ConeGeometry(7.6, 6, 18), M4(cx + ax * 25, cy + ay * 25, 0, 0, 0, ang), '#d8d2c4');
        for (let k = 0; k < 4; k++) { const t = -15 + k * 10, rr0 = 14 - (t + 22) / 44 * 6.5; tg(new THREE.TorusGeometry(rr0 + .2, 1.1, 6, 22), new THREE.Matrix4().makeRotationZ(ang).multiply(new THREE.Matrix4().makeRotationX(PI / 2)).setPosition(cx + ax * t, cy + ay * t, 0), '#ff8a00'); }
        beam([-L / 2 + 10, 22], [-L / 2 - 4, 13], 0, 1.6, 5, '#8a8f99');
        tg(cyl(3.4, 3.4, 14, 12), M4(L / 2 - 21.5, 20, hw - 4), CH);
        bumpF(4, hw); heads(L / 2, 18, hw * .7, 2.6, 2.4); tails(-L / 2 + 1, 8, hw * .6, 3, 2);
        roofY = 34; top = 40; cap = { x: L / 2 - 9, l: 15, y: 35.2 }; A = { top: 34, tx: L / 2 - 9, tl: 14, rearY: 30, fx: L / 2 - 17, fy: 15, hood: [L / 2 - 9, 34] };
        break;
      }
      case 'racer': {   // a wedge-nosed street racer: side skirts, a hood scoop, a neon stripe and a huge wing
        const wx = L * .31;
        sym(s => { tg(cyl(5, 5, 4.6, 16), M4(wx, 5, s * (hw - 1.6), PI / 2), BK); tg(cyl(5.4, 5.4, 6.2, 16), M4(-wx, 5.4, s * (hw - 2.2), PI / 2), BK);
          tg(cyl(3.4, 3.4, 4.8, 10), M4(wx, 5, s * (hw - 1.6), PI / 2), '#d8dde6'); tg(cyl(3.6, 3.6, 6.4, 10), M4(-wx, 5.4, s * (hw - 2.2), PI / 2), '#d8dde6'); });
        pb(-L / 2, 3.2, -hw, L * .2, 10, hw);
        pg(new THREE.BoxGeometry(L * .34, 3, hw * 1.96), M4(L * .32, 8.6, 0, 0, 0, -.12));
        tb(-L * .22, 10, -hw * .8, L * .12, 15.8, hw * .8, GL); tb(L * .08, 10.5, -hw * .5, L * .12 + .3, 15, hw * .5, SH);
        pb(-L * .2, 15.4, -hw * .74, L * .07, 17, hw * .74); pb(-L / 2, 10, -hw, -L * .22, 12, hw);
        tb(L * .12, 10.4, -3, L * .24, 12.6, 3, BK);
        tb(-L * .32, 2.8, -hw - .7, L * .32, 5.6, hw + .7, DK);
        tb(-L * .42, 7.4, -hw - .25, L * .44, 8.4, hw + .25, '#4dfcff');
        sym(s => tb(-L / 2 + 3, 12, s * hw * .5 - .8, -L / 2 + 6, 21, s * hw * .5 + .8, DK));
        tbo(-L / 2 - 2, 20, -hw - 1.5, -L / 2 + 8, 22, hw + 1.5, BK); sym(s => tb(-L / 2 - 2, 17, s * (hw + 1.5) - .6, -L / 2 + 8, 23, s * (hw + 1.5) + .6, BK));
        sym(s => tb(L / 2 - 1, 6.5, s * hw * .62 - 3.4, L / 2 + .5, 8.2, s * hw * .62 + 3.4, HL)); tb(-L / 2 - .7, 8, -hw * .82, -L / 2 + .2, 9.6, hw * .82, TL);
        sym(s => tg(cyl(1.4, 1.4, 5, 8), M4(-L / 2 - 1, 5.2, s * 2.6, 0, 0, PI / 2), CH));
        roofY = 17; top = 23; cap = { x: -L * .07, l: L * .24, y: 18.2 }; A = { top: 17, tx: -L * .07, tl: L * .25, rearY: 22.4, fx: L * .02, fy: 15, hood: [L * .3, 10.6] };
        break;
      }
      case 'firetruck': {   // red, long: chrome lockers down the sides, a ladder on top, lights on the cab
        wheel(L / 2 - 12, 7, 5); wheel(-L / 2 + 16, 7, 6); wheel(-L / 2 + 30, 7, 6);
        pb(L / 2 - 20, 5, -hw, L / 2, 36, hw); pb(-L / 2, 5, -hw, L / 2 - 20, 30, hw);
        winF(L / 2, 21, 33, hw - 2); winS(L / 2 - 9, L / 2 - 2.5, 21, 33, hw); winS(L / 2 - 18, L / 2 - 11, 22, 33, hw);
        for (let k = 0; k < 5; k++) { const x = -L / 2 + 4 + k * 14; tb(x, 9, -hw - .25, x + 12, 26, hw + .25, CH); for (const y of [13, 17, 21]) tb(x, y, -hw - .35, x + 12, y + .5, hw + .35, '#8a8f99'); }
        tb(-L / 2 + .2, 27, -hw - .2, L / 2 + .2, 29, hw + .2, '#f4f6f9');
        sym(s => { tb(-L / 2 + 4, 30, s * 6 - 1, -L / 2 + 6, 36.5, s * 6 + 1, DK); tb(L / 2 - 26, 30, s * 6 - 1, L / 2 - 24, 36.5, s * 6 + 1, DK); });
        sym(s => tbo(-L / 2 - 4, 36.5, s * 6 - 1, L / 2 - 3, 38.5, s * 6 + 1, '#d8dde6'));
        for (let x = -L / 2 - 1; x < L / 2 - 4; x += 6) tb(x - .5, 37, -5.5, x + .5, 38, 5.5, '#d8dde6');
        tg(cyl(7, 7, 4, 16), M4(-L / 2 + 12, 32, 0), DK);
        tb(L / 2 - 12, 38.5, -hw * .72, L / 2 - 6, 40.8, hw * .72, '#ff2e3a');
        tb(L / 2 - .3, 8, -hw * .6, L / 2 + .6, 18, hw * .6, CH); bumpF(4, hw + .5, CH);
        heads(L / 2, 18, hw * .7, 2.6, 2.4); tails(-L / 2, 9, hw * .75, 4, 2);
        roofY = 36; top = 40.8; cap = { x: -L * .1, l: L * .6, y: 31 }; A = { top: 40.8, tx: L / 2 - 9, tl: 10, rearY: 38.5, fx: -L / 2 + 6, fy: 12, hood: [L / 2 - 17, 36] };
        break;
      }
      case 'armored': {   // the cash truck: a slab-sided vault on wheels with slit windows and a heavy bumper
        wheel(L / 2 - 11, 7, 5.4, ST); wheel(-L / 2 + 14, 7, 6, ST);
        pb(L / 2 - 14, 5, -hw + 1, L / 2, 20, hw - 1); pb(-L / 2, 5, -hw, L / 2 - 14, 36, hw);
        pg(new THREE.BoxGeometry(12, 2.4, 2 * hw - 2), M4(L / 2 - 17.6, 23.5, 0, 0, 0, -.9));
        tb(L / 2 - 14.4, 26, -hw + 3, L / 2 - 13.6, 31, hw - 3, GL); winS(L / 2 - 24, L / 2 - 16, 27, 31, hw);
        for (const x of [-L / 2 + 8, -L / 2 + 18, -L / 2 + 28]) tb(x - 1.6, 22, -hw - .25, x + 1.6, 25, hw + .25, BK);
        for (const x of [-L / 2 + 13, -L / 2 + 23, -L / 2 + 33, L / 2 - 14.5]) tb(x - .4, 6, -hw - .15, x + .4, 36, hw + .15, ST);
        sym(s => tb(-L / 2 + 38, 13, s * hw - .3, -L / 2 + 46, 19, s * hw + .3, '#e8b923'));
        tbo(-L / 2 + 16, 36, -5, -L / 2 + 26, 38, 5, ST); tb(-L / 2 + 2, 36, -hw + 1, L / 2 - 15, 37, hw - 1, ST);
        tb(-L / 2 - .3, 8, -.5, -L / 2 + .2, 33, .5, DK);
        tb(L / 2 - .5, 3, -hw - 1, L / 2 + 3.5, 10, hw + 1, ST); bumpR(4, hw);
        heads(L / 2, 13, hw * .6, 2.6, 2.4); tails(-L / 2, 26, hw * .75, 3, 2);
        roofY = 36; top = 38; cap = { x: -L * .1, l: L * .58, y: 37.6 }; A = { top: 36, tx: -L * .08, tl: 34, rearY: 36, fx: -L / 2 + 6, fy: 15, hood: [L / 2 - 7, 20] };
        break;
      }
      case 'apc': {   // the army carrier: six big wheels, a sloped glacis, hatches, an antenna (no guns)
        for (const x of [L / 2 - 15, -2, -L / 2 + 13]) wheel(x, 8, 6, ST, hw - 3);
        pb(-L / 2, 7, -hw + 6, L / 2 - 8, 17, hw - 6); pb(-L / 2, 16.5, -hw, L / 2 - 14, 30, hw);
        pb(L / 2 - 8, 7, -hw + 6, L / 2, 14, hw - 6); pb(L / 2 - 15, 14, -hw, L / 2 - 6, 23, hw);
        pg(new THREE.BoxGeometry(21.2, 2.6, 2 * hw), M4(L / 2 - 7.4, 22, 0, 0, 0, -.85));
        sym(s => pb(L / 2 - 15, 14, s > 0 ? hw - 6 : -hw, L / 2 - 6, 17, s > 0 ? hw : -hw + 6));
        tgo(cyl(4.4, 4.4, 2.2, 12), M4(-6, 31, -5), ST); tgo(cyl(3.6, 3.6, 2, 12), M4(-L / 2 + 14, 31, 6), ST);
        for (const z of [-8, -2, 4]) tb(L / 2 - 16, 30, z - 1.5, L / 2 - 13.5, 32.4, z + 1.5, '#4a5a6a');
        sym(s => { for (let k = 0; k < 3; k++) tg(cyl(1, 1, 4, 8), M4(L / 2 - 19 + k * 2.6, 32, s * (hw - 2.4), PI / 2 * s * .6), DK); });
        tb(-L / 2 + 4, 30, -hw + 3, -L / 2 + 5, 56, -hw + 4, BK);
        tb(-L / 2 - .3, 10, -6, -L / 2 + .2, 27, 6, ST); sym(s => tb(-L / 2 - 2.6, 18, s * 11 - 2.5, -L / 2, 26, s * 11 + 2.5, '#3e4f2a'));
        sym(s => { tb(L / 2 - 1, 15, s * (hw - 7.5) - 2, L / 2 + .5, 17.4, s * (hw - 7.5) + 2, HL); tb(L / 2 + .5, 14, s * (hw - 7.5) - 2.6, L / 2 + 1.2, 18.4, s * (hw - 7.5) + 2.6, DK); });
        tails(-L / 2, 26, hw * .75, 2.4, 1.6);
        roofY = 30; top = 32.4; cap = { x: -L * .1, l: L * .55, y: 31.2 }; A = { top: 30, tx: -L * .14, tl: 36, rearY: 30, fx: -L / 2 + 10, fy: 26, hood: [L / 2 - 20, 30] };
        break;
      }
      case 'semi': {   // a big cab with stacks and tanks, pulling a long box trailer with a band in your colour
        // two parts that swing apart on the fifth wheel in town (77c-cars-art.js): the cab (Lc long, front at o + Lc / 2)
        // and the trailer (Lt long, its middle at o). Built once as the whole rig (the shop, the HQ) and once each on its own.
        const Lc = d.art ? d.art.cab : 62, Lt = d.art ? d.art.tl : 78;
        const cab = o => { const F = o + Lc / 2;
          wheel(F - 9, 6.5, 4.5, '#d8dde6'); for (const x of [F - 44, F - 56]) wheel(x, 6.5, 6.2, '#d8dde6');
          tb(F - Lc + 1, 6, -hw * .55, F - 2, 11, hw * .55, DK);
          pb(F - 13, 7, -hw + 2.5, F - .5, 22, hw - 2.5); pb(F - 34, 7, -hw + 1, F - 13, 40, hw - 1);
          pb(F - 34, 40, -hw + 2, F - 24, 48, hw - 2); pg(new THREE.BoxGeometry(12.6, 1.4, 2 * hw - 4), M4(F - 19, 44, 0, 0, 0, -.68)); pb(F - 24, 40, -hw + 2, F - 20, 44.5, hw - 2);
          pb(F - 18.5, 15, -hw, F - 2, 16.6, hw);                                 // the front fenders
          tb(F - .7, 8, -hw + 4, F + .6, 21, hw - 4, CH); for (let k = 0; k < 5; k++) tb(F + .4, 9.5 + k * 2.4, -hw + 4.5, F + .8, 10.3 + k * 2.4, hw - 4.5, DK);
          winF(F - 13, 24, 37, hw - 2.5); winS(F - 24, F - 14.5, 25, 36.5, hw - 1);
          sym(s => { tg(cyl(3.6, 3.6, 12, 12), M4(F - 26, 9.5, s * (hw - 1.6), 0, 0, PI / 2), CH); tg(cyl(1.3, 1.3, 30, 8), M4(F - 35.6, 30, s * (hw - 2.4)), CH); tg(cyl(1.4, 1.4, 2, 8), M4(F - 35.6, 45.5, s * (hw - 2.4)), BK); });
          tb(F - Lc + 1, 10.4, -9, F - 41, 11.6, 9, '#5a5e66'); tg(cyl(7, 7, 1.2, 16), M4(F - Lc / 2 + (d.art ? d.art.hitch : -23), 11.6, 0), BK);   // the deck and the fifth wheel
          sym(s => tb(F - Lc - .5, 3, s * (hw - 1.5) - 2.4, F - Lc + .5, 11, s * (hw - 1.5) + 2.4, BK));   // mud flaps
          heads(F, 17, hw * .6, 2.6, 2.6); sym(s => tb(F - 34, 48, s * 6 - 1.5, F - 31, 49.2, s * 6 + 1.5, AM));
        };
        const trl = o => { const B = o - Lt / 2, Fr = o + Lt / 2;
          for (const x of [B + 12, B + 26]) wheel(x, 6.5, 6.2, '#d8dde6');
          tb(B + 4, 6, -hw * .55, B + 34, 12, hw * .55, DK);
          tbo(B, 13, -hw, Fr, 49, hw, '#e8e8ee');                                   // the box
          tb(B, 12, -hw - .25, Fr, 14.4, hw + .25, '#8a8f99');
          for (let x = B + 10; x < Fr - 2; x += 10) tb(x - .4, 14.4, -hw - .15, x + .4, 49, hw + .15, '#c8ccd4');
          pb(B + 3, 36, -hw - .3, Fr - 3, 40, hw + .3); pb(B + 3, 31, -hw - .3, Fr - 3, 32.6, hw + .3);
          sym(s => tb(Fr - 24, 3, s * (hw - 4) - 1, Fr - 22, 13, s * (hw - 4) + 1, DK));   // the landing legs
          tb(B - .3, 15, -.4, B + .2, 48, .4, DK); tb(B - 1.6, 4.5, -hw + 2, B + 1.5, 6.5, hw - 2, '#8a8f99');
          sym(s => tb(B + 4, 3, s * (hw - 1) - 2.6, B + 5, 11, s * (hw - 1) + 2.6, BK));
          tails(B, 16, hw * .8, 3, 2);
        };
        cab(L / 2 - Lc / 2); trl(-L / 2 + Lt / 2);
        if (d.art) {   // the two parts on their own, each round its own middle
          const whole = [P, Tr, O], part = f => { P = new GB(); Tr = new GB(); O = new GB(); f(0); return { paint: P.build(), trim: Tr.build(), ol: O.build(), h: 49 }; };
          art = { cab: part(cab), tr: part(trl) }; [P, Tr, O] = whole;
          art.cab.mA = { top: 48, tx: Lc / 2 - 29, tl: 9, rearY: 49, fx: Lc / 2 - 33, fy: 21, sz: hw - 1, hood: [Lc / 2 - 7, 22] }; art.cab.cap = { x: Lc / 2 - 29, l: 9, y: 49 };
          art.tr.mA = { top: 49, tx: 0, tl: Lt * .8, rearY: 49, fx: -Lt / 2 + 6, fy: 30, sz: hw, hood: [-Lt * .25, 49] }; art.tr.cap = { x: 0, l: Lt - 4, y: 50 };
        }
        roofY = 40; top = 49; cap = { x: -L / 2 + Lt / 2, l: Lt - 4, y: 50 }; A = { top: 48, tx: L / 2 - 29, tl: 9, rearY: 49, fx: L / 2 - 33, fy: 21, sz: hw - 1, hood: [L / 2 - 7, 22] };
        break;
      }
      default: return null;
    }
    d.mA = A;
    return { paint: P.build(), trim: Tr.build(), ol: O.build(), roofY, h: top, lift: 0, cap, art };
  }

  /* ---------- the flat picture (the garage lists before the 3D one is ready, and when there is no 3D) ----------
     Seen from above: [x0, z0, x1, z1, colour] in the car's own units ('P' is the paint) */
  function carIconX(g, type, d, paint) {
    const L = d.len, hw = d.wid / 2, P = paint || d.cols[0], GLc = 'rgba(40,70,100,.9)', K = '#14161c';
    const R = (x0, z0, x1, z1, c, r = 3) => { g.fillStyle = c === 'P' ? P : c; rrect(g, x0, z0, x1 - x0, z1 - z0, Math.min(r, (x1 - x0) / 2, (z1 - z0) / 2)); g.fill(); g.strokeStyle = K; g.lineWidth = 1.6; g.stroke(); };
    const Wh = (x, r, w, z = hw - w / 2) => { g.fillStyle = K; for (const s of [-1, 1]) g.fillRect(x - r, s * z - w / 2, r * 2, w); };
    const T = {
      tuktuk: () => { Wh(L / 2 - 6, 4, 3, 0); Wh(-L / 2 + 9, 4.6, 3.4); R(-L / 2 - 1.5, -hw + 2.2, L / 2 - 10, hw - 2.2, 'P', 4); R(L / 2 - 13, -5.5, L / 2, 5.5, 'P', 4); R(L / 2 - 13, -5, L / 2 - 11.6, 5, GLc, 1); },
      tractor: () => { Wh(-L / 2 + 13, 11, 6, hw - 3); Wh(L / 2 - 8, 5.2, 4, hw - 6.5); R(-5, -5.5, L / 2 - 2, 5.5, 'P', 2); R(-L / 2 + 2, -hw + 1, -L / 2 + 24, -hw + 7, 'P'); R(-L / 2 + 2, hw - 7, -L / 2 + 24, hw - 1, 'P'); R(-L / 2 + 5, -3.6, -L / 2 + 13, 3.6, '#1f2229', 2); },
      roadster: () => { Wh(L * .32, 6.4, 3.4, hw - 2.2); Wh(-L * .32, 6.4, 3.4, hw - 2.2); R(-L / 2, -hw * .74, L / 2 - 1, hw * .74, 'P', 6); R(-L * .3, -hw * .62, -L * .06, hw * .62, '#7a4420', 3); R(L * .08, -hw * .68, L * .12, hw * .68, GLc, 1); },
      towtruck: () => { R(-L / 2, -hw, L / 2, hw, 'P', 4); R(L / 2 - 32, -hw + 1, L / 2 - 16, hw - 1, 'P', 2); R(L / 2 - 19, -hw + 2, L / 2 - 16, hw - 2, GLc, 1); R(-L / 2 + 1, -2.2, -L / 2 + 18, 2.2, '#3a3f4c', 1); R(L / 2 - 27, -hw * .75, L / 2 - 21, hw * .75, '#ffb020', 1); },
      lowrider: () => { Wh(L * .3, 4.4, 3, hw - 1); Wh(-L * .3, 4.4, 3, hw - 1); R(-L / 2, -hw, L / 2, hw, 'P', 6); R(-L * .3, -hw * .88, L * .1, hw * .88, GLc, 3); R(-L * .27, -hw * .8, L * .06, hw * .8, 'P', 3); },
      ambulance: () => { R(-L / 2, -hw, L / 2, hw, 'P', 4); R(L / 2 - 14, -hw + 2.5, L / 2 - 11, hw - 2.5, GLc, 1); R(-L / 2 + 20, -2, -L / 2 + 24, 2, '#e0263a', 0); g.fillStyle = '#e0263a'; g.fillRect(-L / 2 + 20, -8, 4, 16); g.fillRect(-L / 2 + 14, -2, 16, 4); g.fillStyle = '#ff2e3a'; g.fillRect(L / 2 - 23, -hw * .7, 6, hw * .7); g.fillStyle = '#3a8bff'; g.fillRect(L / 2 - 23, 0, 6, hw * .7); },
      rv: () => { R(-L / 2, -hw, L / 2, hw, '#f4efe6', 4); R(L / 2 - 14, -hw + 1, L / 2, hw - 1, 'P', 4); R(L / 2 - 14, -hw + 1, L / 2 - 3, hw - 1, '#f4efe6', 2); R(-L / 2 + 30, -6.5, -L / 2 + 43, 6.5, '#e8e8ee', 1); g.fillStyle = P; g.fillRect(-L / 2 + 2, -hw, L - 18, 3); g.fillRect(-L / 2 + 2, hw - 3, L - 18, 3); },
      garbage: () => { R(-L / 2, -hw, -L / 2 + 12, hw, '#8a8f99', 2); R(-L / 2 + 12, -hw + .5, L / 2 - 18, hw - .5, 'P', 3); R(L / 2 - 17, -hw, L / 2, hw, '#e8e8ee', 3); g.fillStyle = '#2a3a30'; for (let x = -L / 2 + 16; x < L / 2 - 20; x += 8) g.fillRect(x - .7, -hw + .5, 1.4, hw * 2 - 1); },
      bus: () => { R(-L / 2, -hw, L / 2 - 11, hw, 'P', 4); R(L / 2 - 12, -hw + 3, L / 2, hw - 3, 'P', 3); g.fillStyle = 'rgba(20,22,28,.35)'; g.fillRect(-L / 2 + 3, -hw + 3, L - 18, 1.5); g.fillRect(-L / 2 + 3, hw - 4.5, L - 18, 1.5); },
      dump: () => { R(-L / 2, -hw, L / 2 - 30, hw, 'P', 2); R(-L / 2 + 2.5, -hw + 2.5, L / 2 - 33, hw - 2.5, '#8a847a', 2); R(L / 2 - 33, -hw + 1, L / 2 - 22, hw - 1, 'P', 2); R(L / 2 - 22, -hw + 1.5, L / 2 - 14, hw - 1.5, 'P', 2); R(L / 2 - 14, -hw, L / 2, hw, 'P', 3); },
      mixer: () => { R(-L / 2 + 2, -hw * .5, L / 2 - 18, hw * .5, '#2a2d35', 1); R(-L / 2 + 6, -11, L / 2 - 26, 11, '#e8e4da', 8); g.fillStyle = '#ff8a00'; for (let k = 0; k < 4; k++) g.fillRect(-26 + k * 10, -11, 2.4, 22); R(L / 2 - 18, -hw, L / 2, hw, 'P', 3); },
      racer: () => { Wh(L * .31, 5, 4.6, hw - 1.6); Wh(-L * .31, 5.4, 6.2, hw - 2.2); R(-L / 2, -hw, L / 2, hw, 'P', 7); R(-L * .22, -hw * .8, L * .12, hw * .8, GLc, 3); R(-L * .2, -hw * .7, L * .07, hw * .7, 'P', 3); R(-L / 2 - 2, -hw - 1.5, -L / 2 + 8, hw + 1.5, '#14161c', 1); g.fillStyle = '#4dfcff'; g.fillRect(-L * .42, -hw - .6, L * .86, 1.2); g.fillRect(-L * .42, hw - .6, L * .86, 1.2); },
      firetruck: () => { R(-L / 2, -hw, L / 2, hw, 'P', 3); g.fillStyle = '#d8dde6'; g.fillRect(-L / 2 - 4, -7, L - 1, 2); g.fillRect(-L / 2 - 4, 5, L - 1, 2); for (let x = -L / 2 - 1; x < L / 2 - 4; x += 6) g.fillRect(x - .5, -6, 1, 12); R(L / 2 - 12, -hw * .72, L / 2 - 6, hw * .72, '#ff2e3a', 1); },
      armored: () => { R(-L / 2, -hw, L / 2, hw, 'P', 2); R(L / 2 - 14, -hw + 1, L / 2, hw - 1, 'P', 2); R(-L / 2 + 16, -5, -L / 2 + 26, 5, '#3a3f4c', 1); R(L / 2 - 17, -hw + 3, L / 2 - 14, hw - 3, GLc, 1); },
      apc: () => { R(-L / 2, -hw, L / 2 - 6, hw, 'P', 2); R(L / 2 - 14, -hw + 6, L / 2, hw - 6, 'P', 2); R(L / 2 - 17, -hw, L / 2 - 6, hw, 'P', 1); g.fillStyle = '#3a3f4c'; g.beginPath(); g.arc(-6, -5, 4.4, 0, TAU); g.arc(-L / 2 + 14, 6, 3.6, 0, TAU); g.fill(); },
      semi: () => { R(-L / 2 + 54, -hw * .55, L / 2 - 30, hw * .55, '#2a2d35', 1); R(-L / 2, -hw, L / 2 - 50, hw, '#e8e8ee', 2); g.fillStyle = P; g.fillRect(-L / 2 + 3, -hw, L - 56, 2.5); g.fillRect(-L / 2 + 3, hw - 2.5, L - 56, 2.5); R(L / 2 - 34, -hw + 1, L / 2 - 13, hw - 1, 'P', 3); R(L / 2 - 13, -hw + 2.5, L / 2, hw - 2.5, 'P', 3); R(L / 2 - 16, -hw + 2.5, L / 2 - 13, hw - 2.5, GLc, 1); g.fillStyle = '#c8ccd4'; g.fillRect(L / 2 - 32, -hw - 1, 12, 2.6); g.fillRect(L / 2 - 32, hw - 1.6, 12, 2.6); },
    };
    if (!T[type]) return false; T[type](); return true;
  }

  /* ---------- the shop's and the garage's 3D picture of a car (the gun pictures' pipeline in 86-shop3d.js) ----------
     One picture per car and paint, drawn a few a frame, kept, and copied into every canvas that asks (fitted in). */
  const C3 = { pics: new Map(), want: new Map(), q: [], on: false, mats: new Map() };
  const C3W = 340, C3H = 128;
  function car3dDraw(c, type, paint) {
    try {
      if (typeof g3Ok !== 'function' || !g3Ok() || typeof CV === 'undefined' || !CV || !CV.geo || !CV.geo[type]) return false;
      const key = type + '|' + (paint || CARS[type].cols[0]), pic = C3.pics.get(key);
      if (pic) {
        const g = c.getContext('2d'), k = Math.min(c.width / pic.width, c.height / pic.height), w = pic.width * k, h = pic.height * k;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(pic, (c.width - w) / 2, (c.height - h) / 2, w, h); c.dataset.g3 = '1'; return true;
      }
      if (!C3.want.has(key)) { C3.want.set(key, []); C3.q.push(key); }
      C3.want.get(key).push([c, type, paint]);
      if (!C3.on) { C3.on = true; requestAnimationFrame(car3dPump); }
    } catch (e) { console.error('[Dead End Blvd] car picture', type, e); }
    return false;
  }
  function car3dMat(k, c) {
    let m = C3.mats.get(k + c); if (m) return m;
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(k === 'p' ? c : '#ffffff'), vertexColors: true, gradientMap: G3.grad }); C3.mats.set(k + c, m); return m;
  }
  function car3dMake(type, paint) {
    if (!G3.scene) g3Setup();
    const G = CV.geo[type], d = CARS[type]; if (!G || !d) return null;
    const grp = new THREE.Group(), inner = new THREE.Group(); grp.add(inner);
    inner.add(new THREE.Mesh(G.paint, car3dMat('p', paint || d.cols[0])), new THREE.Mesh(G.trim, car3dMat('t', '')));
    if (d.gold) inner.children[0].material.emissive = new THREE.Color('#3a2a00');
    // the tow truck's wreck and the tractor's wagon come along, straight behind (the semi's trailer is in its own model)
    const At = d.art && G.art && G.art.tr; if (At && At.tint) { const t = new THREE.Group(); t.position.x = d.art.hitch - d.art.pin; t.add(new THREE.Mesh(At.paint, car3dMat('p', At.tint === 'tcol' ? '#7a5a3a' : At.tint)), new THREE.Mesh(At.trim, car3dMat('t', ''))); inner.add(t); }
    // a 3/4 view from the front left and a little above: the nose toward you and to the right, the roof showing
    inner.rotation.y = -.62; grp.rotation.x = .42;
    return g3Shoot(grp, [], C3W, C3H, .92);
  }
  function car3dPump() {
    const t0 = performance.now();
    while (C3.q.length && performance.now() - t0 < 12) {
      const key = C3.q.shift(), cs = C3.want.get(key) || []; C3.want.delete(key); if (!cs.length) continue;
      let pic = null; try { pic = car3dMake(cs[0][1], cs[0][2]); } catch (e) { console.error('[Dead End Blvd] car picture failed', key, e); }
      if (!pic) { C3.q.length = 0; C3.want.clear(); break; }
      C3.pics.set(key, pic);
      for (const [c, type, paint] of cs) if (c.isConnected) car3dDraw(c, type, paint);
    }
    if (C3.q.length) requestAnimationFrame(car3dPump); else C3.on = false;
  }
