  /* ================= the shop's 3D pictures of the upgrades and the items =================
     The same pipeline as the guns (g3Shoot in 86-shop3d.js): each picture is a little low-poly cartoon object, built
     once from the parts below, toon-lit at a 3/4 angle, drawn offscreen, outlined and kept as a small canvas. The
     parts get an ink contour of their own (an inverted hull), so the pieces read apart at phone size.
     Units: an object is about 2 across, y up, z toward you; O3[id] builds it with the helpers in h. */
  const O3W = 320, O3H = 140;   // the picture (shown at 160 x 70)
  // materials: '#hex' toon paint; '*#hex' glows (unlit); a '!' after it: flat-shaded facets; a '^': no ink contour
  function o3Mat(m) {
    let mt = G3.mats.get('o' + m); if (mt) return mt;
    const c = new THREE.Color(m.replace(/[*!^]/g, ''));
    mt = m[0] === '*' ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshToonMaterial({ color: c, gradientMap: G3.grad, flatShading: m.includes('!') });
    G3.mats.set('o' + m, mt); return mt;
  }
  function o3Make(id) {
    if (!G3.scene) g3Setup();
    const f = O3[id]; if (!f) return null;
    const grp = new THREE.Group(), trash = [], ol = G3.ol || (G3.ol = outlineMat(.035));
    let par = grp;
    const V = (p, d) => p || d;
    // one part: its geometry and paint, where it sits and how it is turned
    const put = (geo, m, p, r) => {
      const me = new THREE.Mesh(geo, o3Mat(m)); p = V(p, [0, 0, 0]); r = V(r, [0, 0, 0]); me.position.set(p[0], p[1], p[2]); me.rotation.set(r[0], r[1], r[2]); par.add(me); trash.push(geo);
      if (!m.includes('^')) me.add(new THREE.Mesh(geo, ol));
      return me;
    };
    const bake = (g, s) => { if (s) g.scale(s[0], s[1], s[2]); return g; };
    // a path like an SVG's (M x y, L x y, Q cx cy x y, C ... , Z), y up
    const path = d => { const s = new THREE.Shape(), t = d.match(/[A-Z]|-?[\d.]+(?:e-?\d+)?/g); let i = 0, c = 'M'; const n = () => +t[i++];
      while (i < t.length) { if (/[A-Z]/.test(t[i])) c = t[i++]; if (c === 'Z') { s.closePath(); continue; }
        if (c === 'M') s.moveTo(n(), n()); else if (c === 'L') s.lineTo(n(), n()); else if (c === 'Q') s.quadraticCurveTo(n(), n(), n(), n()); else s.bezierCurveTo(n(), n(), n(), n(), n(), n()); }
      return s; };
    const ext = (shape, d, bev, s) => { const g = new THREE.ExtrudeGeometry(typeof shape === 'string' ? path(shape) : shape, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev * .8, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -d / 2); return bake(g, s); };
    const rrs = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - .001, h / 2 - .001);
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
    const h = {
      // a group to build a piece in (moved and turned together)
      G(p, r, fn) { const g = new THREE.Group(), o = par; p = V(p, [0, 0, 0]); r = V(r, [0, 0, 0]); g.position.set(p[0], p[1], p[2]); g.rotation.set(r[0], r[1], r[2]); par.add(g); par = g; fn(); par = o; return g; },
      sp: (r, m, p, s, rot, seg) => put(bake(new THREE.SphereGeometry(r, seg || 20, seg ? seg * .7 | 0 : 14), s), m, p, rot),
      cy: (rt, rb, ht, m, p, r, seg) => put(new THREE.CylinderGeometry(rt, rb, ht, seg || 24), m, p, r),
      // a rounded box: w x h x d, corner radius rad
      bx: (w, ht, d, m, p, r, rad) => { rad = rad === undefined ? Math.min(w, ht, d) * .22 : rad; const b = Math.min(rad, d / 2 - .001);
        const g = b > .005 ? ext(rrs(w - 2 * b * .8, ht - 2 * b * .8, Math.max(.001, rad - b * .8)), d - 2 * b, b) : new THREE.BoxGeometry(w, ht, d); return put(g, m, p, r); },
      to: (R, t, m, p, r, arc, seg) => put(new THREE.TorusGeometry(R, t, 10, seg || 28, arc || TAU), m, p, r),
      ex: (d, dep, m, p, r, bev, s) => put(ext(d, dep, bev === undefined ? .06 : bev, s), m, p, r),
      // turned on a lathe: [r, y, r, y, ...] from bottom to top
      la: (pts, m, p, r, seg) => { const v = []; for (let i = 0; i < pts.length; i += 2) v.push(new THREE.Vector2(pts[i], pts[i + 1])); return put(new THREE.LatheGeometry(v, seg || 24), m, p, r); },
      // a tube along a smooth curve through [x, y, z, ...]
      tu: (pts, rad, m, p, r, n) => { const v = []; for (let i = 0; i < pts.length; i += 3) v.push(new THREE.Vector3(pts[i], pts[i + 1], pts[i + 2])); return put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), n || 32, rad, 8, false), m, p, r); },
      // the turn that points a part's y axis along n
      along: n => { const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n[0], n[1], n[2]).normalize())); return [e.x, e.y, e.z]; },
      // a glossy highlight
      hi: (p, s, r) => put(bake(new THREE.SphereGeometry(1, 12, 8), s), '*#ffffff^', p, r),
      // a heart, a star, a plus and a lightning bolt, to extrude
      heart: s => path(`M0 -${s} C-${s * .25} -${s * .7} -${s * 1.1} -${s * .3} -${s * 1.1} ${s * .25} C-${s * 1.1} ${s * .8} -${s * .3} ${s * 1} 0 ${s * .55} C${s * .3} ${s * 1} ${s * 1.1} ${s * .8} ${s * 1.1} ${s * .25} C${s * 1.1} -${s * .3} ${s * .25} -${s * .7} 0 -${s} Z`),
      star: (n, R, r) => { const s = new THREE.Shape(); for (let k = 0; k <= n * 2; k++) { const a = Math.PI / 2 + k * Math.PI / n, q = k % 2 ? r : R; k ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return s; },
      plus: (w, t) => path(`M-${t} -${w} L${t} -${w} L${t} -${t} L${w} -${t} L${w} ${t} L${t} ${t} L${t} ${w} L-${t} ${w} L-${t} ${t} L-${w} ${t} L-${w} -${t} L-${t} -${t} Z`),
      bolt: s => path(`M${.15 * s} ${s} L${-.45 * s} ${-.1 * s} L${-.05 * s} ${-.1 * s} L${-.2 * s} ${-s} L${.45 * s} ${.15 * s} L${.05 * s} ${.15 * s} Z`),
      // a flat label on the front of something (a canvas texture: '$', a cross...)
      lbl: (txt, col, w, p, r, font) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = col; g.font = (font || '900 104px "Lilita One", Arial Black, sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#14161c'; g.lineJoin = 'round'; g.strokeText(txt, 64, 70); g.fillText(txt, 64, 70);
        const t = new THREE.CanvasTexture(c), mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .5 }), geo = new THREE.PlaneGeometry(w, w), me = new THREE.Mesh(geo, mt); p = V(p, [0, 0, 0]); r = V(r, [0, 0, 0]); me.position.set(p[0], p[1], p[2]); me.rotation.set(r[0], r[1], r[2]); par.add(me); trash.push(geo, t, mt); return me; },
    };
    const view = f(h) || {};
    const r = view.r || [.32, -.5, 0]; grp.rotation.set(r[0], r[1], r[2]);
    return g3Shoot(grp, trash, view.w || O3W, view.h || O3H, view.frame || view.pad || .86);   // a home-screen scene gives its own size and frame (86d-home3d.js)
  }

  // the colours
  const OC = { ink: '#14161c', red: '#e8413a', red2: '#b82a26', gold: '#ffc531', gold2: '#d99a14', steel: '#a9b3c2', steel2: '#6f7a8a', dark: '#2b2f38', white: '#f4f6f9', green: '#6fd14a', green2: '#3f9a2c', blue: '#3d7fd6', blue2: '#2a5aa0', pink: '#ff8fb1', pink2: '#d9577f', skin: '#f2b98f', zom: '#8fbf6a', tan: '#d8b07a', brown: '#9a6436', orange: '#ff8a2a', cyan: '#4dfcff' };
  const O3 = {
    /* ----- the upgrades ----- */
    // Toughness: a heart-shaped armoured badge
    hp(h) {
      h.ex(h.heart(1), .3, OC.steel2, [0, -.02, -.22], 0, .08, [1.18, 1.18, 1]);
      h.ex(h.heart(1), .45, OC.red, [0, 0, 0], 0, .12);
      for (const [x, y] of [[-.85, .55], [.85, .55], [0, -.95], [-.55, -.45], [.55, -.45]]) h.sp(.075, OC.steel, [x * 1.08, y * 1.08, .02]);
      h.hi([-.48, .5, .32], [.2, .1, .05], [0, 0, .6]);
      h.ex(h.plus(.34, .12), .2, OC.green, [.92, .88, .2], 0, .05);
      return { r: [.25, -.42, 0] };
    },
    // Kevlar: a blue police vest with a gold badge, straps and buckles
    kev(h) {
      h.ex('M-.5 1 L-.22 1 Q0 .4 .22 1 L.5 1 Q.55 .5 .92 .42 L.9 -.95 Q0 -1.1 -.9 -.95 L-.92 .42 Q-.55 .5 -.5 1 Z', .42, OC.blue, 0, 0, .1);
      h.bx(.95, .8, .16, OC.blue2, [0, -.1, .25]);
      for (const y of [.3, -.5]) { h.bx(1.9, .14, .1, OC.dark, [0, y, .3]); h.bx(.2, .2, .12, OC.gold, [-.62, y, .36]); h.bx(.2, .2, .12, OC.gold, [.62, y, .36]); }
      h.ex(h.star(5, .25, .11), .08, OC.gold, [-.42, .45, .3], 0, .03);
      h.cy(.06, .06, .14, OC.steel, [.18, -.1, .36], [Math.PI / 2, 0, 0]); h.cy(.06, .06, .14, OC.steel, [-.18, -.1, .36], [Math.PI / 2, 0, 0]);
      return { r: [.22, -.45, 0] };
    },
    // Fast Feet: a winged red sneaker with speed lines
    feet(h) {
      h.bx(2.4, .3, .9, OC.white, [.05, -.32, 0], 0, .12); h.bx(2.3, .1, .8, '#9aa3ad', [.05, -.47, 0], 0, .04);
      h.ex('M-1.05 -.2 L-1.08 .5 Q-1 .7 -.75 .66 Q-.5 .55 -.3 .78 Q-.1 .82 .05 .62 L.6 .22 Q1.2 .15 1.2 -.2 Z', .78, OC.red, [0, 0, 0], 0, .1);
      h.sp(.3, '#2b2f38', [-.62, .58, 0], [1.3, .35, .9]);
      h.sp(.42, OC.white, [.92, -.08, 0], [1, .6, 1]);
      for (let k = 0; k < 3; k++) h.bx(.12, .08, .66, OC.white, [-.08 + k * .2, .7 - k * .15, 0], [0, 0, -.6], .03);
      h.ex('M-.85 .05 Q-.2 .05 .45 .3 Q-.1 -.02 -.8 -.12 Z', .06, OC.white, [0, 0, .46], 0, .03);
      h.G([-.85, .45, .48], [0, -.1, .25], () => { for (let k = 0; k < 3; k++) h.ex(`M0 0 Q-.3 ${.25 + k * .2} ${-.9 + k * .12} ${.3 + k * .32} Q-.55 ${.08 + k * .1} 0 -.16 Z`, .07, OC.white, [0, 0, k * .03], 0, .03, [1.2, 1.2, 1]); });
      for (const [y, l] of [[.4, .7], [.05, .9], [-.3, .6]]) h.bx(l, .1, .1, '*#5aa8ff', [-1.75 - l / 2 + .2, y, 0], 0, .05);
      return { r: [.32, -.32, 0] };
    },
    // Deep Pockets: a bulging money bag, a bill poking out and coins
    cash(h) {
      h.sp(.9, OC.tan, [0, -.25, 0], [1, .9, .9]);
      h.cy(.32, .45, .3, OC.tan, [0, .62, 0]); h.la([.3, 0, .5, .12, .62, .3, .5, .4, .2, .36], OC.tan, [0, .72, 0]);
      h.to(.36, .07, OC.gold2, [0, .62, 0], [Math.PI / 2, 0, 0]);
      h.lbl('$', OC.green, .95, [0, -.25, .83]);
      h.bx(.75, .4, .04, OC.green, [.28, 1.05, -.05], [0, 0, -.35], .04);
      for (const [x, z] of [[-.95, .5], [-.7, .75], [.95, .45]]) h.cy(.22, .22, .07, OC.gold, [x, -1.05, z], [0, 0, 0]);
      h.cy(.22, .22, .07, OC.gold, [-.82, -.97, .62]);
      h.hi([-.35, .1, .78], [.16, .09, .05], [0, 0, .7]);
      return { r: [.22, -.35, 0] };
    },
    // Low Profile: a hooded mask, just the eyes showing
    heat(h) {
      h.sp(1, '#3b4250', [0, .05, -.15], [1, 1.08, 1]);
      h.to(.72, .16, '#4b5363', [0, 0, .5], [0, 0, 0], 0, 32);
      h.sp(.72, '#1c1f26', [0, -.02, .32], [1, 1.05, .8]);
      h.bx(1.1, .32, .2, OC.skin, [0, .12, .82], 0, .12);
      for (const x of [-.25, .25]) { h.sp(.12, OC.white, [x, .12, .93], [1, .8, .5]); h.sp(.06, OC.ink, [x + .03, .11, .99], [1, 1, .4]); }
      h.bx(.9, .7, .3, '#3b4250', [0, -.95, -.1], 0, .14);
      return { r: [.15, -.38, 0] };
    },
    // Quick Trigger: a brass bullet with speed lines
    mags(h) {
      h.G([.25, 0, 0], [0, 0, -Math.PI / 2], () => {
        h.la([0, -.9, .36, -.9, .38, -.82, .34, -.78, .36, -.74, .36, .35], OC.gold, 0, 0, 32);
        h.la([.37, .33, .37, .5, .3, .85, .15, 1.08, 0, 1.15], '#d9783a', 0, 0, 32);
      });
      h.hi([.3, .25, .3], [.45, .04, .04]);
      for (const [y, l] of [[.3, .8], [0, 1.1], [-.3, .7]]) h.bx(l, .09, .09, '*#5aa8ff', [-.95 - l / 2, y, 0], 0, .045);
      return { r: [.35, -.3, .1] };
    },
    // Tough Wheels: a tyre behind a blue shield with a tick
    wheels(h) {
      h.G([-.35, 0, -.2], [0, .2, 0], () => {
        h.to(.72, .3, '#26292f', 0, 0, 0, 36); h.cy(.55, .55, .36, OC.steel, 0, [Math.PI / 2, 0, 0], 28); h.cy(.2, .2, .44, OC.steel2, 0, [Math.PI / 2, 0, 0], 16);
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; h.sp(.06, OC.dark, [Math.cos(a) * .33, Math.sin(a) * .33, .2]); }
        for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; h.bx(.16, .14, .5, '#1c1e22', [Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0], [0, 0, a], .03); }
      });
      h.ex('M0 .8 L.62 .58 L.6 0 Q.5 -.55 0 -.85 Q-.5 -.55 -.6 0 L-.62 .58 Z', .3, OC.blue, [.75, -.15, .45], 0, .08);
      h.ex('M-.3 0 L-.1 -.22 L.32 .25 L.22 .34 L-.1 0 L-.2 .1 Z', .1, OC.white, [.75, -.12, .66], 0, .03);
      return { r: [.25, -.4, 0] };
    },
    // Zombie Slayer: a cartoon zombie head in a red crosshair
    slayer(h) {
      h.sp(.75, OC.zom, [0, 0, 0], [1, 1.02, .95]);
      h.sp(.68, '#3a3a2a', [-.05, .32, -.1], [1.05, .6, 1]);
      for (const [x, y, s] of [[-.27, .05, .2], [.28, .1, .15]]) { h.sp(s, '#ffe14a', [x, y, .62], [1, 1, .5]); h.sp(s * .4, OC.ink, [x, y, .7], [1, 1, .4]); }
      h.bx(.5, .1, .06, '#5a3a3a', [0, -.38, .66], [0, 0, .05], .03);
      for (const x of [-.15, 0, .15]) h.bx(.04, .2, .06, OC.ink, [x, -.38, .7]);
      h.sp(.16, OC.zom, [-.76, 0, 0]); h.sp(.16, OC.zom, [.76, 0, 0]);
      h.G([0, 0, .95], 0, () => {
        h.to(1.02, .07, OC.red, 0, 0, 0, 48);
        for (const a of [0, 1, 2, 3]) h.bx(.42, .13, .13, OC.red, [Math.cos(a * Math.PI / 2) * 1.1, Math.sin(a * Math.PI / 2) * 1.1, 0], [0, 0, a * Math.PI / 2], .05);
      });
      return { r: [.12, -.3, 0] };
    },
    // Fast Healer: a heart in a green circular arrow
    regen(h) {
      h.ex(h.heart(.66), .4, OC.red, [0, -.05, 0], 0, .12); h.hi([-.32, .27, .3], [.13, .07, .04], [0, 0, .6]);
      const a0 = .9, arc = 4.7, e = a0 + arc;
      h.to(1.08, .11, OC.green, [0, 0, 0], [0, 0, a0], arc, 40);
      h.cy(0, .28, .45, OC.green, [Math.cos(e) * 1.08, Math.sin(e) * 1.08, 0], [0, 0, e], 12);
      return { r: [.22, -.35, 0] };
    },
    // Magnet Hands: a red horseshoe magnet pulling in coins
    magnet(h) {
      h.G([-.25, 0, 0], [0, 0, -.5], () => {
        h.to(.55, .24, OC.red, [0, .2, 0], [0, 0, 0], Math.PI, 28);
        for (const x of [-.55, .55]) { h.bx(.48, .5, .48, OC.red, [x, -.05, 0], 0, .08); h.bx(.48, .32, .48, OC.steel, [x, -.45, 0], 0, .08); }
      });
      for (const [x, y, z, a] of [[.65, -.75, .2, .5], [1.1, -.3, -.1, -.3], [1.25, -1, .3, .2]]) h.cy(.2, .2, .07, OC.gold, [x, y, z], [Math.PI / 2 + a, 0, a]);
      for (const [y, l] of [[-.55, .35], [-.85, .3]]) h.bx(l, .06, .06, '*#7ad957', [.35, y, .3], [0, 0, .5], .03);
      return { r: [.25, -.35, 0] };
    },
    // Thick Skin: a hard green turtle shell
    skin(h) {
      h.sp(.3, OC.green, [1.12, -.25, .3], [1.15, .95, 1]);
      for (const x of [1.18, 1.32]) { h.sp(.07, OC.white, [x, -.15, .52], [1, 1, .5]); h.sp(.035, OC.ink, [x + .01, -.15, .56]); }
      for (const [x, z] of [[-.7, .55], [.6, .6]]) h.sp(.2, OC.green, [x, -.42, z], [1, .7, 1.2]);
      h.sp(1.1, '#2f7a22', [0, -.2, 0], [1, .62, .85], 0, 24);
      h.cy(1.16, 1.2, .22, '#e6c25a', [0, -.24, 0], [0, 0, 0], 32);
      const A = 1.1, B = .682, C = .935;
      for (const [x, z] of [[0, 0], [-.55, .32], [.55, .32], [-.55, -.32], [.55, -.32], [0, .62], [0, -.62]]) {
        const y = B * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (z / C) ** 2));
        h.cy(.27, .3, .14, '#8be05a', [x, y - .19, z], h.along([x / A / A, y / B / B, z / C / C]), 6);
      }
      h.hi([-.35, .38, .25], [.2, .08, .1], [.3, 0, .4]);
      return { r: [.42, -.42, 0] };
    },
    // Field Medic: a medkit (the street pickup) with a green arrow up
    medi(h) {
      h.bx(1.5, 1.05, .8, OC.white, [-.15, -.15, 0], 0, .16);
      h.to(.26, .08, OC.dark, [-.15, .4, 0], 0, Math.PI, 16);
      h.ex(h.plus(.36, .12), .14, OC.red, [-.15, -.15, .42], 0, .04);
      h.ex('M0 .6 L.45 .1 L.18 .1 L.18 -.6 L-.18 -.6 L-.18 .1 L-.45 .1 Z', .3, OC.green, [.95, .25, .25], 0, .08);
      return { r: [.3, -.45, 0] };
    },
    // Hot Engine: a speedometer with the needle in the red
    engine(h) {
      h.cy(1, 1, .3, OC.dark, 0, [Math.PI / 2, 0, 0], 40); h.to(1, .1, OC.steel, [0, 0, .15], 0, 0, 40);
      h.cy(.86, .86, .05, '#f0ead8', [0, 0, .16], [Math.PI / 2, 0, 0], 40);
      const arc = (a0, a1, c) => h.to(.68, .1, c, [0, 0, .2], [0, 0, a0], a1 - a0, 20);
      arc(Math.PI * .1, Math.PI * .45, OC.red); arc(Math.PI * .45, Math.PI * .7, OC.gold); arc(Math.PI * .7, Math.PI * 1.1, OC.green);
      h.bx(.85, .1, .06, OC.red, [.3, .2, .27], [0, 0, .55], .03); h.sp(.12, OC.ink, [0, 0, .28]);
      for (let k = 0; k < 3; k++) h.ex(`M0 0 Q-.2 .35 0 ${.7 + k * .1} Q.2 .35 0 0 Z`, .1, k % 2 ? '*#ffd23f' : '*#ff8a2a', [-.55 + k * .55, .9, -.1], [0, 0, (k - 1) * .3], .04, [1.4, 1, 1]);
      return { r: [.2, -.45, 0] };
    },
    // Bull Bar: a steel push bar with bull horns
    ram(h) {
      const tube = (a, b) => h.tu([...a, ...b], .11, OC.steel, 0, 0, 4);
      tube([-.95, -.7, 0], [-.95, .55, 0]); tube([.95, -.7, 0], [.95, .55, 0]);
      h.tu([-.95, .55, 0, -.6, .8, .05, .6, .8, .05, .95, .55, 0], .11, OC.steel);
      tube([-.95, -.1, 0], [.95, -.1, 0]); tube([-.95, -.55, 0], [.95, -.55, 0]);
      for (const x of [-.35, .35]) tube([x, -.65, 0], [x, .75, .05]);
      for (const s of [-1, 1]) h.tu([s * .55, .82, 0, s * 1.05, 1, .05, s * 1.35, 1.35, .1, s * 1.3, 1.65, .15], .13, '#f3ead0', 0, 0, 12);
      h.bx(.5, .3, .2, OC.dark, [0, .2, 0], 0, .06);
      return { r: [.25, -.4, 0] };
    },
    // Big Bang: a cartoon bomb with a lit fuse, a burst behind it
    blast(h) {
      h.ex(h.star(9, 1.25, .78), .1, '*#ffb22a', [.1, .15, -.9], [0, 0, .1], .02);
      h.ex(h.star(9, .95, .6), .1, '*#ffe45a', [.1, .15, -.8], [0, 0, .3], .02);
      h.sp(.75, '#2b2f38', [0, -.15, 0]);
      h.cy(.22, .22, .25, OC.steel2, [.35, .5, 0], [0, 0, -.5], 16);
      h.tu([.45, .62, 0, .7, .9, 0, .55, 1.1, .05, .8, 1.25, .1], .045, OC.tan);
      h.ex(h.star(6, .22, .09), .06, '*#fff2a0', [.82, 1.28, .12], 0, .02);
      h.hi([-.3, .15, .62], [.18, .1, .05], [0, 0, .7]);
      return { r: [.18, -.32, 0] };
    },
    // Scavenger: a cardboard box spilling pickups
    loot(h) {
      h.bx(1.6, 1, 1.1, '#c8955a', [0, -.4, 0], 0, .05);
      h.bx(1.6, .06, .6, '#b07e46', [0, .2, .78], [-1.1, 0, 0], .02); h.bx(.06, .6, 1.1, '#b07e46', [-.95, .25, 0], [0, 0, .45], .02);
      h.bx(.6, .42, .42, OC.white, [-.35, .25, .1], [.2, .3, .15], .08); h.ex(h.plus(.14, .05), .06, OC.red, [-.33, .3, .33], [.2, .3, .15], .02);
      h.bx(.7, .36, .05, OC.green, [.38, .35, -.15], [.2, 0, -.5], .03);
      h.cy(.22, .22, .07, OC.gold, [.35, .22, .35], [Math.PI / 2 - .4, 0, .2]);
      h.ex('M-.3 .25 L-.12 .3 L0 .2 L.12 .3 L.3 .25 L.27 -.3 L-.27 -.3 Z', .16, OC.blue, [.05, .28, -.25], [0, 0, .25], .04);
      return { r: [.35, -.45, 0] };
    },

    /* ----- the items ----- */
    // Decoy: a beeping boombox
    bribe(h) {
      h.bx(2, 1.1, .6, OC.red, 0, 0, .14);
      for (const x of [-.58, .58]) { h.cy(.36, .36, .1, OC.dark, [x, -.05, .3], [Math.PI / 2, 0, 0]); h.cy(.16, .22, .08, OC.steel2, [x, -.05, .36], [Math.PI / 2, 0, 0]); h.sp(.08, OC.ink, [x, -.05, .4]); }
      h.bx(.5, .3, .08, '#9fe9ff', [0, .2, .3], 0, .04); for (let k = 0; k < 3; k++) h.bx(.1, .08, .06, OC.dark, [-.15 + k * .15, -.3, .32], 0, .02);
      h.tu([-.7, .55, 0, -.6, .95, 0, .6, .95, 0, .7, .55, 0], .07, OC.dark, 0, 0, 16);
      h.cy(.025, .025, .9, OC.steel, [.85, .95, -.1], [0, 0, -.3], 6);
      for (let k = 0; k < 2; k++) for (const s of [-1, 1]) h.to(.35 + k * .25, .05, '*#ffd23f', [s * 1.05, 0, 0], [0, 0, s < 0 ? Math.PI * .8 : -Math.PI * .2], Math.PI * .4, 12);
      return { r: [.2, -.35, 0] };
    },
    // Kevlar Vest: a khaki vest with pouches and plates
    vest(h) {
      h.ex('M-.5 1 L-.22 1 Q0 .4 .22 1 L.5 1 Q.55 .5 .92 .42 L.9 -.95 Q0 -1.1 -.9 -.95 L-.92 .42 Q-.55 .5 -.5 1 Z', .4, '#8a8a5a', 0, 0, .1);
      h.bx(.9, .7, .14, '#6f6f45', [0, .05, .26]);
      for (const x of [-.48, 0, .48]) { h.bx(.38, .38, .18, '#76764a', [x, -.6, .27], 0, .06); h.bx(.38, .1, .2, '#5b5b38', [x, -.45, .3], 0, .03); }
      for (const x of [-.6, .6]) h.bx(.16, 1.6, .1, OC.dark, [x, .05, .24], 0, .03);
      h.bx(.26, .14, .14, OC.gold, [-.6, .25, .32], 0, .03); h.bx(.26, .14, .14, OC.gold, [.6, .25, .32], 0, .03);
      return { r: [.22, -.5, 0] };
    },
    // Riot Plate: a steel chest plate
    plate(h) {
      h.ex('M-.95 .85 L-.45 1 L0 .7 L.45 1 L.95 .85 L.8 -.9 Q0 -1.15 -.8 -.9 Z', .4, '#4a5060', [0, 0, 0], 0, .12);
      h.ex('M-.6 .45 L.6 .45 L.52 -.6 Q0 -.78 -.52 -.6 Z', .2, OC.steel, [0, -.05, .25], 0, .06);
      h.bx(1.1, .14, .1, OC.gold, [0, .05, .4], 0, .03);
      for (const [x, y] of [[-.48, .35], [.48, .35], [-.42, -.5], [.42, -.5]]) h.sp(.06, OC.steel2, [x, y, .39]);
      h.hi([-.3, .25, .38], [.18, .05, .03], [0, 0, .3]);
      return { r: [.25, -.5, 0] };
    },
    // First Aid Kit: a red case with a white cross
    aidkit(h) {
      h.bx(1.8, 1.25, .7, OC.red, [0, -.1, 0], 0, .18);
      h.bx(1.82, .08, .72, OC.red2, [0, .2, 0], 0, .03);
      h.tu([-.35, .5, 0, -.3, .78, 0, .3, .78, 0, .35, .5, 0], .08, OC.dark, 0, 0, 16);
      h.ex(h.plus(.4, .14), .12, OC.white, [0, -.15, .37], 0, .04);
      for (const x of [-.65, .65]) h.bx(.16, .12, .1, OC.gold, [x, .2, .38], 0, .03);
      h.hi([-.55, .3, .36], [.18, .05, .03]);
      return { r: [.28, -.45, 0] };
    },
    // Second Wind: a glowing heart with a heartbeat line
    wind(h) {
      h.ex(h.heart(1.1), .1, '*#ffd0d0', [0, -.02, -.3], 0, .02, [1.13, 1.1, 1]);
      h.ex(h.heart(1), .45, '#ff4d5a', [0, 0, 0], 0, .12);
      const L = [[-1.05, 0], [-.45, 0], [-.25, .45], [0, -.5], [.22, .25], [.38, 0], [1.05, 0]];
      for (let i = 0; i < L.length - 1; i++) { const [x0, y0] = L[i], [x1, y1] = L[i + 1], l = Math.hypot(x1 - x0, y1 - y0); h.bx(l + .1, .11, .08, OC.white, [(x0 + x1) / 2, (y0 + y1) / 2 + .1, .4], [0, 0, Math.atan2(y1 - y0, x1 - x0)], .04); }
      h.hi([-.5, .45, .33], [.18, .1, .04], [0, 0, .6]);
      return { r: [.2, -.35, 0] };
    },
    // Repair Kit: a red toolbox with a wrench on top
    toolkit(h) {
      h.bx(1.9, .9, .85, OC.red, [0, -.35, 0], 0, .1);
      h.bx(1.95, .2, .9, OC.red2, [0, .15, 0], 0, .06);
      h.bx(1.6, .1, .7, OC.dark, [0, -.2, .45], 0, .02);
      for (const x of [-.55, .55]) h.bx(.12, .4, .12, OC.steel, [x, .45, 0], 0, .04);
      h.bx(1.25, .1, .12, OC.steel, [0, .65, 0], 0, .04);
      h.G([.15, .45, .35], [-.25, .2, .45], () => {
        h.bx(1.1, .16, .1, OC.steel, [0, 0, 0], 0, .05);
        h.ex('M0 -.3 L.25 -.3 L.25 -.1 L.12 -.1 L.12 .1 L.25 .1 L.25 .3 L0 .3 Q-.2 0 0 -.3 Z', .1, OC.steel, [.62, 0, 0], 0, .03, [1.1, .85, 1]);
        h.ex('M0 -.3 L-.25 -.3 L-.25 -.1 L-.12 -.1 L-.12 .1 L-.25 .1 L-.25 .3 L0 .3 Q.2 0 0 -.3 Z', .1, OC.steel, [-.62, 0, 0], 0, .03, [1.1, .85, 1]);
      });
      return { r: [.3, -.4, 0] };
    },
    // Lucky Charm: a gold four-leaf-clover medallion on a chain
    luck(h) {
      h.cy(.95, .95, .22, OC.gold, [0, -.2, 0], [Math.PI / 2, 0, 0], 40); h.to(.95, .08, OC.gold2, [0, -.2, 0], 0, 0, 40);
      for (let k = 0; k < 4; k++) h.G([0, -.2, .14], [0, 0, k * Math.PI / 2 + Math.PI / 4], () => h.ex(h.heart(.3), .12, '#5fd13a', [0, .34, 0], 0, .04));
      h.sp(.1, OC.green2, [0, -.2, .22]);
      h.tu([0, -.2, .2, .1, -.5, .22, .25, -.8, .2], .045, OC.green2, 0, 0, 8);
      h.to(.13, .05, OC.gold, [0, .82, 0], 0, 0, 16);
      for (let k = 0; k < 6; k++) h.to(.09, .03, OC.gold2, [Math.sin(k * .45) * .35, .98 + k * .15, 0], [0, k % 2 ? Math.PI / 2 : 0, -.3], 0, 12);
      h.hi([-.4, .15, .14], [.22, .07, .03], [0, 0, .6]);
      return { r: [.15, -.4, 0] };
    },
    // Brain Food: a glossy pink brain on a plate, with a fork
    brain(h) {
      h.la([0, -.1, 1.3, -.06, 1.36, .04, 1.1, -.02, 0, .0], OC.white, [0, -.62, 0], 0, 40);
      h.sp(.4, OC.pink2, [0, -.42, -.6], [1.3, .55, .8]);
      for (const s of [-1, 1]) {
        h.sp(.58, '#ffadc8', [s * .32, -.05, 0], [.95, .78, 1.35]);
        for (let k = 0; k < 4; k++) { const z = -.6 + k * .38; h.tu([s * .06, .32, z, s * .22, .42, z + .14, s * .38, .36, z - .06, s * .55, .22, z + .1, s * .68, .0, z - .04], .065, '#c9406c', 0, 0, 20); }
        h.tu([s * .78, -.12, -.55, s * .84, -.05, -.1, s * .8, -.12, .3, s * .7, -.08, .65], .065, '#c9406c', 0, 0, 16);
      }
      h.hi([-.45, .32, .5], [.14, .07, .07], [0, 0, .4]); h.hi([.32, .35, .45], [.1, .05, .05], [0, 0, .4]);
      h.G([1.1, -.5, .45], [-.1, .3, -.65], () => { h.bx(.12, 1.1, .06, OC.steel, [0, -.3, 0], 0, .03); h.bx(.3, .2, .06, OC.steel, [0, .3, 0], 0, .02); for (let k = 0; k < 3; k++) h.bx(.05, .3, .05, OC.steel, [-.11 + k * .11, .55, 0], 0, .02); });
      return { r: [.45, -.3, 0] };
    },
    // Adrenaline Shot: a syringe with glowing blue juice
    adren(h) {
      h.G([0, 0, 0], [0, 0, -.6], () => {
        h.cy(.3, .3, 1.3, '#cfe6ee', [0, 0, 0], 0, 20); h.cy(.22, .22, 1, '*#3ee0f0', [0, -.1, 0], 0, 16);
        for (let k = 0; k < 4; k++) h.bx(.12, .03, .04, OC.ink, [.27, -.4 + k * .22, .2], 0, .01);
        h.cy(.42, .42, .1, OC.dark, [0, .7, 0]); h.cy(.07, .07, .55, OC.dark, [0, .98, 0], 0, 10); h.cy(.25, .25, .08, OC.dark, [0, 1.28, 0]);
        h.cy(.18, .1, .2, OC.orange, [0, -.75, 0]); h.cy(.025, .025, .55, OC.steel, [0, -1.1, 0], 0, 6);
      });
      h.ex(h.bolt(.45), .14, OC.gold, [.95, -.35, .1], 0, .04);
      h.hi([-.2, .1, .32], [.04, .4, .03], [0, 0, -.6]);
      return { r: [.2, -.4, 0] };
    },
    // Energy Drink: a lime can with a lightning bolt
    drink(h) {
      h.cy(.62, .62, 1.7, '#7ad957', [0, 0, 0], 0, 32);
      h.la([.62, .85, .55, .95, .48, 1.0], OC.steel, [0, 0, 0], 0, 32); h.la([.48, -1.0, .55, -.95, .62, -.85], OC.steel, [0, 0, 0], 0, 32);
      h.cy(.48, .48, .02, OC.steel, [0, .99, 0], 0, 32); h.bx(.3, .03, .15, OC.steel2, [.05, 1.01, .15], [0, .3, 0], .01);
      h.cy(.635, .635, .45, OC.dark, [0, -.1, 0], 0, 32);
      h.ex(h.bolt(.5), .1, OC.gold, [0, .1, .65], 0, .03);
      h.hi([-.32, .2, .5], [.05, .55, .03]);
      return { r: [.25, -.4, 0] };
    },
    // Vitamins: a pill bottle and two capsules
    vitamin(h) {
      h.cy(.55, .55, 1.15, '#ff9a3a', [-.3, -.05, 0], 0, 28); h.cy(.58, .58, .35, OC.white, [-.3, .65, 0], 0, 28);
      h.cy(.565, .565, .5, '#f4f6f9', [-.3, -.05, 0], 0, 28); h.ex(h.plus(.15, .055), .05, OC.red, [-.3, -.05, .56], 0, .02);
      const cap = (p, r) => h.G(p, r, () => { h.cy(.15, .15, .3, OC.red, [0, .15, 0], 0, 16); h.sp(.15, OC.red, [0, .3, 0], 0, 0, 14); h.cy(.15, .15, .3, OC.white, [0, -.15, 0], 0, 16); h.sp(.15, OC.white, [0, -.3, 0], 0, 0, 14); });
      cap([.6, -.5, .3], [Math.PI / 2, 0, 1.2]); cap([.75, -.2, -.2], [Math.PI / 2, 0, .3]);
      h.hi([-.6, .1, .42], [.04, .35, .03]);
      return { r: [.3, -.4, 0] };
    },
    // Spare Tires: two tyres, one leaning on the other
    tires(h) {
      const tyre = (p, r) => h.G(p, r, () => { h.to(.62, .3, '#26292f', 0, 0, 0, 32); h.cy(.42, .42, .4, OC.steel, 0, [Math.PI / 2, 0, 0], 24); h.cy(.15, .15, .46, OC.steel2, 0, [Math.PI / 2, 0, 0], 12); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; h.bx(.14, .12, .5, '#1c1e22', [Math.cos(a) * .9, Math.sin(a) * .9, 0], [0, 0, a], .03); } });
      tyre([0, -.55, 0], [Math.PI / 2, 0, 0]); tyre([.2, .45, -.1], [.5, 0, -.2]);
      return { r: [.3, -.4, 0] };
    },
    // Nitro Can: a blue nitrous bottle with a valve
    nitro(h) {
      h.G([0, 0, 0], [0, 0, -.25], () => {
        h.cy(.5, .5, 1.6, OC.blue, [0, -.15, 0], 0, 28); h.sp(.5, OC.blue, [0, .65, 0], 0, 0, 24); h.sp(.5, OC.blue, [0, -.95, 0], [1, .35, 1], 0, 24);
        h.cy(.51, .51, .45, OC.white, [0, -.2, 0], 0, 28); h.cy(.515, .515, .12, OC.red, [0, -.2, 0], 0, 28);
        h.cy(.14, .16, .3, OC.steel, [0, 1.2, 0], 0, 12); h.cy(.22, .22, .08, OC.red, [0, 1.36, 0], 0, 16); h.bx(.4, .1, .1, OC.steel, [.2, 1.18, 0], 0, .03);
        h.cy(.2, .2, .1, OC.steel, [.42, 1.18, 0], [Math.PI / 2, 0, 0], 16); h.cy(.15, .15, .03, OC.white, [.42, 1.18, .06], [Math.PI / 2, 0, 0], 16); h.bx(.12, .03, .02, OC.red, [.46, 1.2, .08], [0, 0, .6], .005);
      });
      h.hi([-.18, .3, .48], [.04, .45, .03], [0, 0, -.25]);
      return { r: [.2, -.4, 0] };
    },
    // Golden Horseshoe: gold, with nail holes and a sparkle
    shoe(h) {
      h.to(.72, .22, OC.gold, [0, 0, 0], [0, 0, Math.PI * .82], Math.PI * 1.36, 32);
      for (let k = 0; k < 6; k++) { const a = Math.PI * 1.1 + k / 5 * Math.PI * 1.2 - Math.PI * .1; h.sp(.06, OC.gold2, [Math.cos(a) * .72, Math.sin(a) * .72, .2], [1, 1, .4]); }
      for (const s of [-1, 1]) h.bx(.42, .2, .42, OC.gold, [s * .62, .62, 0], 0, .06);
      h.ex(h.star(4, .3, .08), .05, '*#fff6c0', [.95, -.55, .2], 0, .01); h.ex(h.star(4, .2, .05), .05, '*#fff6c0', [-1, .95, .2], 0, .01); h.ex(h.star(4, .16, .045), .05, '*#fff6c0', [1.05, .95, .2], 0, .01);
      h.hi([-.45, -.5, .2], [.15, .05, .04], [0, 0, -.8]);
      return { r: [.3, -.3, 0] };
    },
    // Smoke Bomb: a grey canister with its pin, puffing smoke
    smoke(h) {
      h.cy(.42, .42, 1.1, '#5b6472', [-.25, -.3, 0], 0, 24); h.cy(.44, .44, .12, OC.dark, [-.25, .25, 0], 0, 24); h.cy(.44, .44, .12, OC.dark, [-.25, -.8, 0], 0, 24);
      h.cy(.3, .3, .15, OC.steel, [-.25, .35, 0], 0, 16); h.to(.15, .035, OC.steel, [.0, .45, .1], [0, 1.2, 0], 0, 14);
      h.bx(.12, .7, .08, OC.steel, [-.68, -.05, 0], [0, 0, -.12], .03); h.bx(.7, .3, .03, OC.gold, [-.25, -.3, .42], 0, .01);
      for (const [x, y, z, r] of [[.2, .8, -.2, .38], [.6, .95, 0, .32], [.4, 1.25, -.1, .3], [.85, .65, .1, .25], [-.15, 1, -.25, .3]]) h.sp(r, '#e6e9ef', [x, y, z], 0, 0, 14);
      return { r: [.25, -.4, 0] };
    },
    // Gem Finder: a magnifying glass over a red gem
    gemfind(h) {
      h.la([0, -.95, .9, .05, .62, .45, 0, .5], '#ff3b5c!', [-.3, -.1, 0], [.25, .3, 0], 8);
      h.hi([-.55, .2, .7], [.16, .06, .04], [0, 0, .5]);
      h.ex(h.star(4, .28, .07), .05, '*#fff6c0', [-1.05, .55, .3], 0, .01);
      h.G([.75, .3, 1.15], [0, 0, -.55], () => {
        h.to(.45, .1, OC.dark, 0, 0, 0, 32); h.bx(.4, .06, .04, '*#ffffff^', [-.05, .22, 0], [0, 0, .5], .02);
        h.cy(.11, .11, .8, '#8a5a2a', [0, -.95, 0], 0, 12); h.cy(.13, .13, .2, OC.steel, [0, -.52, 0], 0, 12);
      });
      return { r: [.2, -.3, 0] };
    },
  };
