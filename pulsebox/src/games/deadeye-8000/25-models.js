/* ---------- models: blasters, targets, bosses ---------- */
const themeOf = (b, skinId) => { const sk = skinId && SKINBY[skinId]; return THEMES[(sk && sk.theme) || b.theme]; };
const SKINBY = {}; // filled in 99-main (shop skins + championship skins)
function themeMats(th) {
  const body = th.glass ? new THREE.MeshPhysicalMaterial({ color: th.body, metalness: th.met, roughness: th.rough, transparent: true, opacity: .72, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6 })
    : new THREE.MeshStandardMaterial({ color: th.body, metalness: th.met, roughness: th.rough, envMapIntensity: 1.3 });
  const acc = new THREE.MeshStandardMaterial({ color: th.acc, metalness: Math.min(1, th.met + .1), roughness: th.rough + .1, envMapIntensity: 1.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#16181e', metalness: .6, roughness: .35 });
  const glow = new THREE.MeshStandardMaterial({ color: th.glow, emissive: new THREE.Color(th.glow), emissiveIntensity: 1.8, roughness: .3 });
  const lens = new THREE.MeshStandardMaterial({ color: '#0a1830', metalness: .9, roughness: .05, emissive: new THREE.Color(th.glow), emissiveIntensity: .25 });
  return { body, acc, dark, glow, lens };
}
/* a rifle: built along +x (muzzle at +x), bore at y .02, trigger near the origin. Each frame is a real kind of sniper rifle:
   needle = hunting bolt-action, bolt = classic military bolt-action, longbow = precision chassis rifle, rail = heavy .50 anti-materiel,
   pulse = semi-auto marksman rifle, nova = bullpup, arc = suppressed chassis rifle, twin = side-by-side double rifle.
   The skin's theme colours the furniture (stock, grip, handguard); the steel stays gunmetal unless the skin is a precious one. */
const WOODTEX = {};
function woodTex(col) {
  if (WOODTEX[col]) return WOODTEX[col];
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'), base = new THREE.Color(col), r = rng(hash32(col));
  x.fillStyle = col; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 46; i++) { const y = r.r(0, 64), d = r.r(-.25, .2), cc = base.clone().offsetHSL(0, 0, d * .5); x.strokeStyle = '#' + cc.getHexString(); x.globalAlpha = r.r(.25, .6); x.lineWidth = r.r(.6, 2.4); x.beginPath(); x.moveTo(0, y);
    for (let k = 1; k <= 8; k++) x.lineTo(k * 32, y + Math.sin(k * r.r(.4, 1.2) + i) * r.r(.5, 3)); x.stroke(); }
  x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return WOODTEX[col] = t;
}
function gunMats(th, wood) {
  const precious = th.glass || th.met >= .9;
  const furn = th.glass ? new THREE.MeshPhysicalMaterial({ color: th.body, metalness: th.met, roughness: th.rough, transparent: true, opacity: .78, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.6 })
    : wood ? new THREE.MeshStandardMaterial({ color: '#9a8e84', map: woodTex(wood), roughness: .5, metalness: .05, envMapIntensity: .9 })
    : new THREE.MeshStandardMaterial({ color: new THREE.Color(th.body).multiplyScalar(.72), metalness: Math.min(.5, th.met * .5), roughness: Math.max(.45, th.rough + .25), envMapIntensity: 1.1 });
  const metal = precious ? new THREE.MeshStandardMaterial({ color: th.body, metalness: 1, roughness: Math.max(.12, th.rough), envMapIntensity: 1.6 })
    : new THREE.MeshStandardMaterial({ color: '#2c2f35', metalness: .85, roughness: .32, envMapIntensity: 1.3 });
  const blued = new THREE.MeshStandardMaterial({ color: precious ? th.acc : '#1b1d22', metalness: .9, roughness: .22, envMapIntensity: 1.4 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0, roughness: .9 });
  const acc = new THREE.MeshStandardMaterial({ color: th.acc, metalness: .7, roughness: .3, envMapIntensity: 1.2 });
  const glow = new THREE.MeshStandardMaterial({ color: th.glow, emissive: new THREE.Color(th.glow), emissiveIntensity: 1.8, roughness: .3 });
  const lens = new THREE.MeshStandardMaterial({ color: '#0a1830', metalness: .9, roughness: .04, emissive: new THREE.Color('#3a6aa8'), emissiveIntensity: .35 });
  return { furn, metal, blued, rubber, acc, glow, lens, body: furn, dark: blued };
}
// helpers: a flat outline extruded to a given thickness (side profile in x/y), and a turned part along x (profile of [radius, x])
function extX(pts, depth, m, bev = .008) {
  const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: depth - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(depth - bev * 2) / 2); return new THREE.Mesh(g, m);
}
function turnX(prof, m, seg = 20) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateZ(-PI / 2); return new THREE.Mesh(g, m); }
const gunBox = (g, m, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const o = M('box', m, x, y, z, sx, sy, sz, rx, ry, rz); g.add(o); return o; };
const gunCyl = (g, m, x, y, z, rad, len, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, seg || 14), m); o.position.set(x, y, z); o.rotation.z = PI / 2; g.add(o); return o; };
function blasterModel(b, skinId, charmId) {
  const th = themeOf(b, skinId), r = rng(b.seed), g = new THREE.Group(), F = b.frame;
  const classic = F === 'needle' || F === 'bolt' || F === 'twin';
  const skT = skinId && SKINBY[skinId] && SKINBY[skinId].theme, wood = classic && !th.glass && th.met < .9 ? ({ steel: '#7a4a28', sand: '#b07a48', forest: '#5a3a1e', carbon: '#3a2a1e', arctic: '#c8a070' }[skT || b.theme] || null) : null;
  const m = gunMats(th, wood), Y = .02;
  // barrel length and the muzzle device
  const brl = { needle: .82, bolt: .9, longbow: .95, rail: 1.0, pulse: .72, nova: .72, arc: .7, twin: .72 }[F] * r.r(.94, 1.06), bx0 = F === 'nova' ? .3 : .2, bx1 = bx0 + brl;
  const rad0 = F === 'rail' ? .036 : F === 'twin' ? .022 : .029, rad1 = F === 'rail' ? .03 : rad0 * .74;
  const barrel = (z = 0) => { const o = turnX([[0, 0], [rad0 * 1.15, 0], [rad0 * 1.15, .06], [rad0, .09], [rad1, brl - .01], [rad1 * .8, brl], [0, brl]], m.blued, 18); o.position.set(bx0, Y, z); g.add(o); return o; };
  if (F === 'twin') { barrel(.024); barrel(-.024); gunBox(g, m.blued, bx0 + brl / 2, Y + .028, 0, brl * .96, .01, .018); }
  else barrel();
  if (b.r >= 1 && F !== 'twin' && F !== 'arc') for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; gunBox(g, m.rubber, bx0 + .14 + brl * .35, Y + Math.sin(a) * rad0 * .93, Math.cos(a) * rad0 * .93, brl * .5, .006, .006, a); }
  let muzzleX = bx1;
  if (F === 'arc') { const o = turnX([[0, 0], [.03, 0], [.046, .02], [.046, .3], [.036, .32], [0, .32]], m.metal, 20); o.position.set(bx1 - .02, Y, 0); g.add(o); for (let k = 0; k < 4; k++) gunCyl(g, m.blued, bx1 + .04 + k * .07, Y, 0, .047, .006, 20); muzzleX = bx1 + .3; }
  else if (F === 'rail') { gunBox(g, m.metal, bx1 + .06, Y, 0, .14, .07, .09); for (let k = 0; k < 3; k++) gunBox(g, m.rubber, bx1 + .02 + k * .04, Y, 0, .018, .05, .1); muzzleX = bx1 + .13; }
  else if (F === 'longbow' || F === 'pulse' || F === 'nova') { const o = turnX([[0, 0], [rad1 * 1.5, 0], [rad1 * 1.5, .07], [rad1 * 1.2, .08], [0, .08]], m.metal, 12); o.position.set(bx1 - .005, Y, 0); g.add(o); for (let k = 0; k < 3; k++) gunBox(g, m.rubber, bx1 + .015 + k * .02, Y + rad1 * 1.2, 0, .008, .01, rad1 * 2); muzzleX = bx1 + .075; }
  else { gunCyl(g, m.metal, bx1 - .01, Y, 0, rad1 * 1.08, .02, 14); }
  if (F === 'bolt' || F === 'twin') { gunBox(g, m.blued, bx1 - .04, Y + rad0 + .02, 0, .03, .03, .012); gunBox(g, m.blued, bx1 - .04, Y + rad0 + .006, 0, .05, .012, .03); }
  // action / receiver, trigger group and bolt
  const bolt = new THREE.Group(); bolt.position.set(-.12, Y, .045); g.add(bolt);
  const boltHandle = (straight) => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(.008, .009, .075, 8), m.metal); arm.position.set(0, -.025, .03); arm.rotation.set(straight ? .9 : 1.15, 0, 0); bolt.add(arm);
    bolt.add(M('sph', straight ? m.metal : m.blued, 0, -.05, .058, .032, .032, .032)); gunCyl(bolt, m.metal, .06, 0, -.03, .02, .22, 12); };
  // trigger guard and trigger: guard as a flat loop
  const guard = (x, y) => { const tg = new THREE.Mesh(new THREE.TorusGeometry(.042, .006, 6, 16, PI), m.metal); tg.position.set(x, y, 0); tg.rotation.z = PI; g.add(tg); gunBox(g, m.metal, x, y + .001, 0, .09, .008, .014);
    gunBox(g, m.blued, x - .004, y - .018, 0, .008, .03, .006, 0, 0, -.35); };
  if (classic) {
    // round action on a one-piece stock
    if (F !== 'twin') { gunCyl(g, m.metal, .0, Y, 0, .036, .4, 18); gunBox(g, m.rubber, -.02, Y + .006, .034, .1, .028, .004); boltHandle(F === 'bolt'); }
    else { gunBox(g, m.metal, -.02, Y - .005, 0, .26, .085, .07); gunBox(g, m.acc, -.03, Y + .04, 0, .2, .008, .05); gunBox(g, m.metal, -.13, Y + .035, 0, .05, .03, .012, 0, 0, .5); }
    const grip = F === 'twin' ? [[-.18, -.07], [-.3, -.09]] : [[-.12, -.08], [-.19, -.2], [-.26, -.21], [-.28, -.11]];
    const fore = F === 'bolt' ? brl * .82 : F === 'twin' ? .42 : .55;
    const pts = [[-.86, .035], [-.56, .028], [-.32, .0], [-.2, -.022], [.0, -.018], [fore, -.018], [fore + .04, -.035], [fore + .02, -.068], [.08, -.088], ...grip, [-.6, -.15], [-.86, -.2]];
    const st = extX(pts, .072, m.furn, .012); g.add(st);
    if (F !== 'twin') gunBox(g, m.blued, .0, -.092, 0, .2, .012, .05);
    gunBox(g, m.rubber, -.875, -.083, 0, .025, .24, .074);
    if (F === 'bolt') for (const x of [.32, fore - .03]) { const bd = new THREE.Mesh(new THREE.TorusGeometry(.034, .006, 6, 18), m.metal); bd.position.set(x, -.03, 0); bd.rotation.y = PI / 2; bd.scale.set(1, 1.5, 1); g.add(bd); }
    guard(-.06, -.098);
    if (b.r >= 2 || F === 'needle') { const cr = extX([[-.74, .03], [-.42, .02], [-.42, .06], [-.72, .07]], .05, m.furn, .01); g.add(cr); }
  } else if (F === 'pulse') {
    // AR-style semi-auto: upper and lower receiver, buffer tube, adjustable stock, curved magazine, free-float handguard
    gunBox(g, m.metal, .0, Y + .005, 0, .4, .065, .062); gunBox(g, m.metal, -.03, Y - .055, 0, .3, .06, .056);
    gunBox(g, m.rubber, .02, Y + .005, .032, .1, .03, .004); gunBox(g, m.metal, -.17, Y + .03, 0, .04, .02, .03);
    gunCyl(g, m.blued, -.4, Y + .005, 0, .022, .44, 14);
    g.add(extX([[-.4, .045], [-.66, .05], [-.68, -.13], [-.62, -.13], [-.52, -.06], [-.4, -.035]], .062, m.furn, .01)); gunBox(g, m.rubber, -.685, -.04, 0, .02, .19, .066);
    g.add(extX([[-.1, -.08], [-.13, -.08], [-.2, -.24], [-.15, -.25]], .05, m.furn, .008));
    g.add(extX([[.02, -.08], [.11, -.08], [.12, -.22], [.06, -.3], [-.01, -.28], [.04, -.2]], .05, m.blued, .006));
    const hg = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .5, 8), m.furn); hg.rotation.z = PI / 2; hg.position.set(.45, Y, 0); g.add(hg);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) gunBox(g, m.rubber, .28 + k * .1, Y, s * .047, .05, .016, .006);
    guard(-.06, -.09); bolt.position.set(.02, Y + .005, .03); gunBox(bolt, m.blued, 0, 0, 0, .08, .022, .006);
  } else if (F === 'nova') {
    // bullpup: the action sits behind the grip inside a long shell
    g.add(extX([[-.62, .06], [.3, .05], [.33, -.02], [.3, -.07], [.12, -.08], [.1, -.22], [.04, -.24], [.0, -.08], [-.38, -.09], [-.42, -.16], [-.62, -.17]], .085, m.furn, .014));
    gunBox(g, m.rubber, -.635, -.055, 0, .025, .22, .085); gunBox(g, m.blued, -.24, -.12, 0, .1, .12, .055, 0, 0, .12);
    gunBox(g, m.metal, -.18, Y + .045, 0, .9, .02, .05); g.add(extX([[-.52, .07], [-.28, .07], [-.28, .1], [-.5, .11]], .06, m.furn, .01));
    guard(.06, -.09); bolt.position.set(-.3, Y, .045); gunBox(bolt, m.blued, 0, 0, 0, .08, .02, .006);
  } else {
    // chassis rifles (longbow, rail, arc): flat receiver, aluminium chassis, skeleton stock with cheek riser, bipod
    const big = F === 'rail' ? 1.25 : 1;
    gunBox(g, m.metal, -.01, Y, 0, .44, .075 * big, .066 * big); gunBox(g, m.rubber, .0, Y + .004, .034 * big, .12, .03, .004); boltHandle(false);
    g.add(extX([[-.26, -.02], [.2, -.02], [.22, -.06], [-.26, -.07]], .07 * big, m.furn, .01));
    const hg = new THREE.Mesh(new THREE.CylinderGeometry(.052 * big, .052 * big, .52, 8), m.furn); hg.rotation.z = PI / 2; hg.rotation.x = PI / 8; hg.position.set(.47, Y - .005, 0); g.add(hg);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) gunBox(g, m.rubber, .3 + k * .11, Y - .005, s * .049 * big, .06, .016, .006);
    g.add(extX([[-.1, -.06], [-.14, -.06], [-.21, -.23], [-.15, -.24]], .05, m.rubber, .01));
    gunBox(g, m.blued, .02, -.12 * big, 0, .1, .13 * big, .055 * big, 0, 0, -.06);
    g.add(extX([[-.26, .04], [-.8, .04], [-.84, .03], [-.84, -.2], [-.8, -.2], [-.66, -.12], [-.36, -.08], [-.26, -.05], [-.26, -.02], [-.36, -.04], [-.7, -.09], [-.78, -.12], [-.78, .0], [-.26, .0]], .05, m.furn, .008));
    gunBox(g, m.furn, -.56, .065, 0, .26, .04, .052); gunBox(g, m.metal, -.56, .036, .03, .012, .03, .012); gunBox(g, m.rubber, -.855, -.08, 0, .025, .26, .07);
    guard(-.06, -.07);
    if (F !== 'arc' || b.r >= 2) for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.009, .007, .24, 8), m.metal); leg.position.set(.62, Y - .085, s * .02); leg.rotation.z = PI / 2 - .12; leg.rotation.x = s * .08; g.add(leg); gunBox(g, m.rubber, .74, Y - .1, s * .022, .02, .014, .02); }
    if (F !== 'arc' || b.r >= 2) gunBox(g, m.metal, .52, Y - .06, 0, .05, .03, .05);
  }
  // picatinny rail and the scope (longer and wider with more zoom)
  const zl = b.st.zoom, sl = .36 + zl * .03, sr = .026 + zl * .0018, sy = Y + .095 + (F === 'rail' ? .015 : 0), sx = (F === 'nova' ? -.2 : -.04) - sl * .1;
  gunBox(g, m.blued, sx + sl * .4, sy - .06, 0, sl * .7, .014, .03); for (let k = 0; k < 9; k++) gunBox(g, m.metal, sx + sl * .08 + k * sl * .07, sy - .051, 0, .012, .006, .032);
  const scope = turnX([[0, -.005], [sr * 1.55, -.005], [sr * 1.55, .07], [sr, .13], [sr, sl * .38], [sr * 1.25, sl * .42], [sr * 1.25, sl * .52], [sr, sl * .56], [sr, sl * .72], [sr * 1.8, sl * .86], [sr * 1.8, sl], [0, sl]], m.metal, 24);
  scope.position.set(sx - sl * .25, sy, 0); g.add(scope);
  const lensF = new THREE.Mesh(new THREE.CircleGeometry(sr * 1.65, 24), m.lens); lensF.position.set(sx - sl * .25 + sl + .001, sy, 0); lensF.rotation.y = PI / 2; g.add(lensF);
  const lensB = new THREE.Mesh(new THREE.CircleGeometry(sr * 1.4, 20), m.lens); lensB.position.set(sx - sl * .25 - .006, sy, 0); lensB.rotation.y = -PI / 2; g.add(lensB);
  const tx = sx - sl * .25 + sl * .47; const tur = (y, z, rx) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(sr * .9, sr * .9, .05, 16), m.metal); t.position.set(tx, sy + y, z); t.rotation.x = rx; g.add(t); const cap = new THREE.Mesh(new THREE.CylinderGeometry(sr * .95, sr * .95, .016, 16), b.r >= 2 ? m.acc : m.blued); cap.position.copy(t.position); cap.position.y += Math.cos(rx) * .03; cap.position.z += Math.sin(rx) * .03; cap.rotation.x = rx; g.add(cap); };
  tur(sr + .015, 0, 0); tur(0, sr + .015, PI / 2);
  for (const k of [.22, .66]) { const ring_ = new THREE.Mesh(new THREE.TorusGeometry(sr + .006, .008, 6, 18), m.blued); ring_.position.set(sx - sl * .25 + sl * k, sy, 0); ring_.rotation.y = PI / 2; g.add(ring_); gunBox(g, m.blued, ring_.position.x, sy - (sr + .03) / 2 - .01, 0, .022, sr + .02, .028); }
  // sling swivels
  if (classic) { const sw = new THREE.Mesh(new THREE.TorusGeometry(.014, .003, 5, 10), m.metal); sw.position.set(.42, -.088, 0); g.add(sw); }
  // skins with energy: a thin inlay line along the stock, plus the theme's elemental effect near the muzzle
  const bx = bx0 + brl / 2, bl = brl;
  if (th.anim || b.r >= 3) { gunBox(g, m.glow, -.5, -.05, .037, .38, .008, .004); gunBox(g, m.glow, -.5, -.05, -.037, .38, .008, .004); }
  if (th.el === 'fire') for (let i = 0; i < 5; i++) g.add(anim(M('cone', m.glow, bx, .1, 0, .04, .1, .04), (o, t) => { const u = (t * 1.6 + i / 5) % 1; o.position.set(bx1 - .12 + i * .03, .05 + u * .2, Math.sin(i * 3 + t * 4) * .03); o.scale.setScalar(.05 * (1 - u) + .01); }));
  if (th.el === 'ice') for (let i = 0; i < 4; i++) g.add(M('oct', m.glow, -.6 + i * .08, -.0, (i % 2 ? 1 : -1) * .035, .03, .07, .03, 0, 0, (i % 2 ? .4 : -.4)));
  if (th.el === 'storm') g.add(anim(M('tor', m.glow, bx1 - .05, Y, 0, .12, .12, .4, 0, PI / 2), (o, t) => { o.rotation.z = t * 6; o.material.emissiveIntensity = 1 + Math.random() * 2; }));
  if (th.el === 'void') g.add(anim(M('sph', m.glow, muzzleX + .05, Y, 0, .05, .05, .05), (o, t) => o.scale.setScalar(.045 + Math.sin(t * 5) * .012)));
  if (th.el === 'sun') g.add(anim(M('tor', m.glow, -.2, Y, 0, .34, .34, .3, PI / 2), (o, t) => o.rotation.z = t));
  if (th.anim) anim(g, (o, t) => { m.glow.emissiveIntensity = 1.5 + Math.sin(t * 3) * .5; if (th.rainbow) { m.glow.color.setHSL((t * .15) % 1, 1, .6); m.glow.emissive.copy(m.glow.color); } });
  // charm hanging off the stock
  const ch = charmId && CHARMS.find(c => c.id === charmId);
  if (ch && ch.kind) { const cg = new THREE.Group(); cg.position.set(-.7, -.19, .02); cg.add(M('cyl', m.metal, 0, -.06, 0, .008, .12, .008)); const o = charmModel(ch.kind); o.position.y = -.14; o.scale.setScalar(.09); cg.add(o); g.add(anim(cg, (q, t) => q.rotation.x = Math.sin(t * 2) * .25)); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const back = F === 'nova' ? -.65 : F === 'pulse' ? -.7 : -.89;
  g.userData.len = muzzleX - back; g.userData.cx = (muzzleX + back) / 2; g.userData.muzzle = new THREE.Vector3(muzzleX + .02, Y, 0); g.userData.bolt = bolt; g.userData.boltKind = F === 'pulse' || F === 'nova' ? 'semi' : F === 'twin' ? 'break' : 'bolt';
  return g;
}
function charmModel(k) {
  const g = new THREE.Group(), gm = c => mat(c, { metalness: .6, roughness: .3 });
  switch (k) {
    case 'nut': g.add(M('cyl8', gm('#c8ccd4'), 0, 0, 0, 1, .5, 1, PI / 2)); break;
    case 'drone': g.add(M('sph', gm('#e8eef5'), 0, 0, 0, 1, .5, 1)); for (let i = 0; i < 4; i++) g.add(M('cyl', gm('#3a414d'), Math.cos(i * PI / 2 + PI / 4) * .7, .2, Math.sin(i * PI / 2 + PI / 4) * .7, .6, .06, .6)); break;
    case 'star': g.add(M('oct', glowMat('#ffd23f', .8), 0, 0, 0, 1.2, 1.2, .5)); break;
    case 'bot': g.add(M('box', gm('#8a94a3'), 0, 0, 0, 1, .9, .9)); g.add(M('box', glowMat('#37f0ff', 1.5), .51, .1, 0, .05, .2, .6)); break;
    case 'shard': g.add(M('oct', mat('#bff4ff', { metalness: .2, roughness: .05, emissive: new THREE.Color('#5ad8ff'), emissiveIntensity: .6 }), 0, 0, 0, .6, 1.4, .6)); break;
    case 'crane': g.add(M('cone6', mat('#ffffff'), 0, 0, 0, .4, 1.4, 1.2, 0, 0, PI / 2)); break;
    case 'dice': g.add(M('box', mat('#ffffff', { roughness: .3 }), 0, 0, 0, 1, 1, 1, .4, .4)); break;
    case 'balloon': g.add(M('sph', mat('#ff4d6a', { roughness: .2, metalness: .3 }), 0, 0, 0, 1, 1.2, 1)); break;
    case 'planet': g.add(M('sph', gm('#4dc3ff'), 0, 0, 0, 1, 1, 1)); g.add(M('tor', gm('#ffd23f'), 0, 0, 0, 1.6, 1.6, 1, 1.2)); break;
    case 'orb': g.add(M('sph', glowMat('#ff7a2a', 2), 0, 0, 0, 1, 1, 1)); break;
    case 'crown': g.add(M('cyl', gm('#ffd23f'), 0, 0, 0, 1, .6, 1)); for (let i = 0; i < 5; i++) g.add(M('cone', gm('#ffd23f'), Math.cos(i * TAU / 5) * .45, .5, Math.sin(i * TAU / 5) * .45, .25, .5, .25)); break;
  }
  return g;
}
/* ---------- targets ----------
   Each returns a Group with userData.hits = [{ o: Object3D, r: radius, part: 'body' | 'head' | 'weak' | 'armor' | 'core' | 'chain' }]
   used for hit tests. Zombies are cartoon zombies (green skin, torn clothes, glowing eyes, no blood); everything else is a drone. */
/* a soft halo behind each target, a fixed size on screen while the target is still tiny and fading out as it grows (or when you
   zoom in), so far zombies and drones can be spotted without the scope. It sits just behind the body, so the target shows as a
   silhouette against it; cover still hides it. 30-fx steps them all each frame (stepPips). */
const TPIPS = [];
let PIP_TEX = null;
function pipTex() {
  if (PIP_TEX) return PIP_TEX; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  // a bright disc inside a dark rim: it stands out on white snow and on a night sky alike
  gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.5, 'rgba(255,255,255,.8)'); gr.addColorStop(.62, 'rgba(255,255,255,.75)'); gr.addColorStop(.68, 'rgba(10,12,18,.75)'); gr.addColorStop(.82, 'rgba(10,12,18,.5)'); gr.addColorStop(1, 'rgba(10,12,18,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  PIP_TEX = new THREE.CanvasTexture(c); return PIP_TEX;
}
function addPip(g, y, z, col, h) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pipTex(), color: col, transparent: true, opacity: 0, depthWrite: false, fog: false, sizeAttenuation: false }));
  sp.position.set(0, y, z); sp.renderOrder = 1; sp.raycast = () => {}; g.add(sp); TPIPS.push({ sp, g, h, st: 0 }); return sp;
}
const ZSKIN = ['#8fc26a', '#9ab87a', '#7aae78', '#a9bf84', '#86a8a0', '#b0b874'];
const ZSHIRT = ['#c8503c', '#3c78c8', '#e0b030', '#7a5ab0', '#4aa070', '#d8d0c0', '#e07a2a', '#5a6070'];
const ZPANTS = ['#3a4a6a', '#5a4a3a', '#4a4a50', '#6a5a3a', '#2e3a4e'];
// a person: feet at y 0, facing +z. zombie: arms reach forward, hunched; survivor: arms up waving
// parts of one rigid piece (a leg, the torso, the head) baked into one vertex-coloured mesh: one draw call instead of up to ten.
// parts are [shape, colour, x, y, z, sx, sy, sz, rx, ry, rz] in the piece's own frame; the mesh sits at (x, y, z).
function bakedPiece(parts, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(bake(JSON.stringify(parts), parts), mat('#ffffff', { vertexColors: true })); o.position.set(x, y, z); return o; }
function personModel(t, rnd, kind) {
  const g = new THREE.Group(), s = t.r, Z = kind === 'zombie';
  const skin = Z ? rnd.pick(ZSKIN) : rnd.pick(['#f0c8a0', '#c89a70', '#8a5a3a', '#e8b890']), shirt = Z ? rnd.pick(ZSHIRT) : '#3a8aff', pants = rnd.pick(ZPANTS), shoe = '#2a2622';
  const legs = [];
  for (const sd of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sd * .22 * s, 1.0 * s, 0); const c = -.5 * s, P = [['box', pants, 0, -.47 * s - c, 0, .3 * s, .95 * s, .32 * s], ['box', shoe, 0, -.94 * s - c, .07 * s, .32 * s, .14 * s, .46 * s]];
    if (Z && sd > 0) P.push(['box', skin, 0, -.72 * s - c, .165 * s, .2 * s, .22 * s, .02 * s]); lg.add(bakedPiece(P, 0, c, 0)); g.add(lg); legs.push(lg); }
  const body = new THREE.Group(); body.position.y = 1.0 * s; body.rotation.x = Z ? .16 : 0; g.add(body);
  const tc = .52 * s, TP = [['box', shirt, 0, 0, 0, .86 * s, .96 * s, .5 * s], ['box', pants, 0, .06 * s - tc, 0, .88 * s, .14 * s, .52 * s]];
  if (Z) TP.push(['box', skin, -.2 * s, .3 * s - tc, .26 * s, .22 * s, .18 * s, .02 * s], ['box', skin, .25 * s, .72 * s - tc, .26 * s, .16 * s, .14 * s, .02 * s], ['box', '#2a2622', .18 * s, .1 * s - tc, .26 * s, .3 * s, .04 * s, .02 * s]);
  else TP.push(['box', '#ffb020', 0, 0, .26 * s, .9 * s, .14 * s, .02 * s], ['box', '#ffb020', 0, .3 * s, .26 * s, .9 * s, .1 * s, .02 * s]);
  const torso = bakedPiece(TP, 0, tc, 0); body.add(torso);
  const head = new THREE.Group(); head.position.set(0, 1.28 * s, Z ? .08 * s : 0); body.add(head);
  const HP = [['box', skin, 0, 0, 0, .58 * s, .58 * s, .56 * s]];
  if (Z) {
    const ec = rnd.pick(['#ffe14a', '#ff5a3a', '#b8ff5a']);
    HP.push(['sphLo', '#ffffff', -.14 * s, .06 * s, .28 * s, .16 * s, .16 * s, .06 * s], ['sphLo', '#ffffff', .15 * s, .04 * s, .28 * s, .2 * s, .2 * s, .06 * s],
      ['box', '#2a1a22', 0, -.16 * s, .285 * s, .3 * s, .1 * s, .02 * s], ['box', '#ffffff', -.06 * s, -.12 * s, .29 * s, .06 * s, .04 * s, .01 * s], ['box', '#ffffff', .07 * s, -.12 * s, .29 * s, .06 * s, .04 * s, .01 * s]);
    const hair = rnd.pick(['#3a3028', '#6a5a4a', '#2a2a2e', '#8a7a5a']); HP.push(['box', hair, 0, .31 * s, -.04 * s, .6 * s, .1 * s, .5 * s]); if (rnd.chance(.5)) HP.push(['cone', hair, .1 * s, .42 * s, 0, .14 * s, .2 * s, .14 * s, .3]);
    const EP = [['sphLo', ec, -.14 * s, .06 * s, .3 * s, .07 * s, .07 * s, .04 * s], ['sphLo', ec, .15 * s, .04 * s, .3 * s, .09 * s, .09 * s, .04 * s]];
    const eyes = new THREE.Mesh(bake(JSON.stringify(EP), EP), glowMat(ec, 2.2)); head.add(eyes);
    head.rotation.z = rnd.r(-.18, .18);
  } else HP.push(['sphLo', '#1a1a1a', -.13 * s, .06 * s, .285 * s, .07 * s, .07 * s, .03 * s], ['sphLo', '#1a1a1a', .13 * s, .06 * s, .285 * s, .07 * s, .07 * s, .03 * s], ['box', '#8a3a2a', 0, -.14 * s, .285 * s, .2 * s, .05 * s, .02 * s],
    ['box', '#ff7a2a', 0, .3 * s, 0, .62 * s, .14 * s, .6 * s], ['box', '#ff7a2a', 0, .25 * s, .34 * s, .5 * s, .04 * s, .2 * s]);
  head.add(bakedPiece(HP));
  for (const sd of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(sd * .54 * s, .92 * s, 0); const c = -.45 * s;
    arm.add(bakedPiece([['box', shirt, 0, -.18 * s - c, 0, .22 * s, .4 * s, .24 * s], ['box', skin, 0, -.55 * s - c, 0, .18 * s, .4 * s, .2 * s], ['sphLo', skin, 0, -.8 * s - c, 0, .14 * s, .14 * s, .14 * s]], 0, c, 0));
    arm.rotation.x = Z ? -1.45 + rnd.r(-.15, .15) : PI * .9; arm.rotation.z = Z ? 0 : sd * .25; body.add(arm); g.userData['arm' + sd] = arm; }
  const hipM = new THREE.Object3D(); hipM.position.y = .55 * s; g.add(hipM);
  const hits = [{ o: torso, r: .56 * s, part: 'body' }, { o: head, r: .4 * s, part: 'head' }, { o: hipM, r: .48 * s, part: 'body' }];
  if (t.armor) { body.add(M('box', mat('#5a6070', { metalness: .6, roughness: .35 }), 0, .5 * s, 0, .96 * s, .8 * s, .62 * s)); head.add(M('sph', glowMat('#ffe14a', 2.2), 0, .36 * s, 0, .3 * s, .14 * s, .3 * s)); hits[0].part = 'armor'; hits[2].part = 'armor'; hits[1].part = 'weak'; }
  if (!Z) g.add(anim(M('tor', glowMat('#9fd8ff', 1.4), 0, 2.9 * s, 0, .7 * s, .7 * s, .6 * s, PI / 2), (o, tt) => o.rotation.z = tt));
  g.userData.legs = legs; g.userData.hits = hits; g.userData.head = head; g.userData.body = body; g.userData.zombie = Z;
  addPip(g, 1.45 * s, -.45 * s, Z ? '#ffe45a' : '#7fd4ff', 2.6 * s);
  return g;
}
const zombieModel = (t, rnd) => personModel(t, rnd, t.friendly ? 'survivor' : 'zombie');
const robotModel = zombieModel;
function droneBody(g, s, col, eyeCol) {
  const body = mat(col, { metalness: .4, roughness: .4 });
  const core = M('sph', body, 0, 0, 0, 1.3 * s, .6 * s, 1.3 * s); g.add(core);
  g.add(M('sph', glowMat(eyeCol, 2.4), 0, -.1 * s, .55 * s, .35 * s, .35 * s, .2 * s));
  const rot = [];
  const FP = [['cyl8', '#20242c', 0, -.38 * s, 0, .3 * s, .3 * s, .3 * s]];
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = Math.cos(a) * 1.1 * s, z = Math.sin(a) * 1.1 * s; FP.push(['box', '#20242c', x / 2, 0, z / 2, 1.2 * s, .1 * s, .14 * s, 0, -a], ['cyl8', '#20242c', x, .05 * s, z, .3 * s, .2 * s, .3 * s]);
    const p = M('box', mat('#c8ccd4', { transparent: true, opacity: .6 }), x, .2 * s, z, .9 * s, .03 * s, .12 * s); g.add(p); rot.push(p); }
  g.add(new THREE.Mesh(bake(JSON.stringify(FP), FP), mat('#ffffff', { vertexColors: true, metalness: .5, roughness: .45 })));
  g.userData.rotors = rot; return core;
}
function droneModel(t, rnd) {
  const g = new THREE.Group(), s = t.r * 1.1, core = droneBody(g, s, rnd.pick(['#e8eef5', '#3a414d', '#ffb020', '#5a6a8a']), '#ff3b3b');
  g.userData.hits = [{ o: core, r: .95 * s, part: 'body' }];
  addPip(g, 0, -.5 * s, '#ffe45a', 1.6 * s);
  return g;
}
// peekers (the old holo mission): zombies that pop up from behind low cover, then duck again
const holoModel = (t, rnd) => personModel(t, rnd, 'zombie');
const BALLOON_COLS = ['#ff4d6a', '#ffb020', '#4dc3ff', '#7ad957', '#b26bff', '#ff6ad5'];
// runaway drones (the old balloon mission): a drone flying off with a supply crate, climbing until it escapes
function balloonModel(t) {
  const g = new THREE.Group(), s = t.r * 1.3, c = BALLOON_COLS[t.col % 6], core = droneBody(g, s, c, '#ffe14a');
  g.add(M('cyl', mat('#2a2e36'), 0, -.9 * s, 0, .04 * s, 1.1 * s, .04 * s)); g.add(M('box', mat('#b0844a'), 0, -1.6 * s, 0, .9 * s, .7 * s, .9 * s)); g.add(M('box', mat('#e8e0d0'), 0, -1.6 * s, .46 * s, .5 * s, .1 * s, .02 * s));
  g.userData.hits = [{ o: core, r: 1.05 * s, part: 'body' }]; addPip(g, -.5 * s, -.5 * s, '#ffe45a', 2.4 * s); return g;
}
function numberTex(n, col) { return canvasTex('num' + n + col, 128, 128, (g, w, h) => { g.fillStyle = '#0a121c'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.font = '900 86px Orbitron, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 4); g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }); }
// sign drones (the old switch mission): a drone carrying a numbered sign; shoot the signs in order
function switchModel(t) {
  const g = new THREE.Group(), s = t.r * 1.2;
  const dr = new THREE.Group(); dr.position.y = 1.9 * s; droneBody(dr, s * .75, '#e8eef5', '#37f0ff'); g.add(dr); g.userData.rotors = dr.userData.rotors;
  g.add(M('cyl', mat('#2a2e36'), -.6 * s, 1.15 * s, 0, .04 * s, .7 * s, .04 * s)); g.add(M('cyl', mat('#2a2e36'), .6 * s, 1.15 * s, 0, .04 * s, .7 * s, .04 * s));
  g.add(M('box', mat('#3a414d', { roughness: .5 }), 0, 0, 0, 2.2 * s, 2.2 * s, .3 * s));
  const tex = numberTex(t.order + 1, '#37f0ff'); const face = M('plane', new THREE.MeshStandardMaterial({ map: tex, emissive: new THREE.Color('#ffffff'), emissiveMap: tex, emissiveIntensity: .9 }), 0, 0, .16 * s, 1.9 * s, 1.9 * s, 1); g.add(face);
  const ring = M('tor', glowMat('#37f0ff', 2), 0, 0, .2 * s, 2.6 * s, 2.6 * s, 1); g.add(ring);
  g.userData.ring = ring; g.userData.face = face; g.userData.hits = [{ o: face, r: 1.15 * s, part: 'body' }]; return g;
}
// defend waves: zombies shambling toward the generators
const crawlerModel = (t) => personModel(t, rng(((t.x * 73) ^ (t.z * 31)) >>> 0), 'zombie');
function generatorModel() {
  const g = new THREE.Group(); g.add(M('cyl', mat('#3a414d', { metalness: .7, roughness: .3 }), 0, .6, 0, 5, 1.2, 5)); const core = M('cyl', glowMat('#37f0ff', 1.8), 0, 3.2, 0, 2, 4, 2); g.add(core);
  const rings = []; for (let i = 0; i < 3; i++) { const r_ = M('tor', glowMat('#9ff8ff', 2), 0, 2 + i * 1.3, 0, 3.4, 3.4, 1, PI / 2); g.add(r_); rings.push(r_); }
  g.add(M('cyl', mat('#3a414d', { metalness: .7 }), 0, 5.6, 0, 3, .6, 3)); g.userData.core = core; g.userData.rings = rings; return g;
}
// tournament pop-ups: zombies that climb out of the ground for a moment
const popupModel = (t) => personModel(t, rng(((t.x * 97) ^ (t.z * 13)) >>> 0), 'zombie');
function mirrorModel(m) {
  const g = new THREE.Group(); const mm = new THREE.MeshStandardMaterial({ color: '#e8f4ff', metalness: 1, roughness: .02, envMapIntensity: 2 });
  const panel = M('box', mm, 0, 0, 0, m.w, m.h, .15); g.add(panel); g.add(M('box', mat('#ffd23f', { metalness: .6 }), 0, m.h / 2 + .15, 0, m.w + .4, .3, .3)); g.add(M('box', mat('#ffd23f', { metalness: .6 }), 0, -m.h / 2 - .15, 0, m.w + .4, .3, .3));
  g.add(M('cyl', mat('#3a414d', { metalness: .6 }), 0, -m.y / 2 - m.h / 4, 0, .3, m.y, .3));
  g.position.set(m.x, m.y, m.z); g.lookAt(m.x + m.n.x, m.y + m.n.y, m.z + m.n.z); return g;
}
function weightModel(w) {
  const g = new THREE.Group(); g.position.set(w.x, 0, w.z); const met = mat('#3a414d', { metalness: .7, roughness: .3 });
  for (const s of [-1, 1]) g.add(M('box', met, s * 5, 12, 0, .6, 24, .6)); g.add(M('box', met, 0, 24, 0, 11, .6, .8));
  const chain = M('cyl', glowMat('#ffe14a', 1.6), 0, 21, 0, .35, 5.5, .35); g.add(chain);
  const block = M('box', mat('#5a5048', { metalness: .4, roughness: .6 }), 0, w.y, 0, w.r * 2, w.r * 1.6, w.r * 2); g.add(block); g.add(M('box', mat('#e8b923'), 0, w.y, w.r + .01, w.r * 1.6, .3, .02));
  g.userData.chain = chain; g.userData.block = block; g.userData.hits = [{ o: chain, r: .9, part: 'chain' }]; return g;
}
function coreModel() { const g = new THREE.Group(); const c = M('box', glowMat('#5affd2', 2.4), 0, 0, 0, .7, .7, .7, .6, .6); g.add(c); g.add(M('tor', glowMat('#ffffff', 1.6), 0, 0, 0, 1.4, 1.4, 1)); anim(g, (o, t) => { o.rotation.y = t * 1.5; c.rotation.x = t; }); g.userData.hits = [{ o: c, r: .7, part: 'body' }]; return g; }
/* ---------- bosses ----------
   Cores are glowing spheres behind shutters that open and close in turn; only an open core can be hit. */
function bossModel(B) {
  const g = new THREE.Group(), s = B.scale, hull = mat('#4a505c', { metalness: .75, roughness: .3 }), plate = mat('#7a8290', { metalness: .85, roughness: .22 }), dark = mat('#1c2026', { metalness: .6, roughness: .4 });
  const cores = [], parts = {};
  const core = (x, y, z, sz = 1) => { const cg = new THREE.Group(); cg.position.set(x, y, z); const c = M('sph', glowMat('#ff3b6a', 2.8), 0, 0, 0, 1.6 * sz, 1.6 * sz, 1.6 * sz); cg.add(c);
    const sh1 = M('sph', mat('#5a606c', { metalness: .9, roughness: .2, side: THREE.DoubleSide }), 0, 0, 0, 2 * sz, 2 * sz, 2 * sz); sh1.geometry = new THREE.SphereGeometry(.5, 18, 12, 0, PI); sh1.rotation.y = PI / 2; cg.add(sh1);
    const sh2 = sh1.clone(); sh2.rotation.y = -PI / 2; cg.add(sh2); cores.push({ g: cg, c, sh: [sh1, sh2], open: 0, alive: true }); return cg; };
  switch (B.kind) {
    case 'spider': { const bd = M('sph', hull, 0, 6 * s, 0, 9 * s, 4.5 * s, 11 * s); g.add(bd); g.add(M('sph', plate, 0, 6.5 * s, 6 * s, 5 * s, 3.5 * s, 4 * s));
      for (let i = 0; i < 4; i++) g.add(M('sph', glowMat('#ff3b3b', 2), (i % 2 ? 1 : -1) * (.8 + Math.floor(i / 2) * .9) * s, 7 * s, 7.8 * s, .7 * s, .7 * s, .4 * s));
      parts.legs = []; for (let i = 0; i < 8; i++) { const sd = i < 4 ? -1 : 1, z = ((i % 4) - 1.5) * 2.6 * s, lg = new THREE.Group(); lg.position.set(sd * 3.5 * s, 6 * s, z); const up = M('box', dark, sd * 3 * s, 2 * s, 0, 7 * s, .7 * s, .7 * s, 0, 0, sd * .55); lg.add(up); const lo = M('box', hull, sd * 7 * s, -1.5 * s, 0, .7 * s, 9 * s, .7 * s, 0, 0, sd * -.25); lg.add(lo); g.add(lg); parts.legs.push(lg); }
      for (let i = 0; i < B.cores; i++) g.add(core(((i % 3) - 1) * 3 * s, 9.6 * s, (Math.floor(i / 3) - .5) * 4 * s - 1 * s, s * .9)); break; }
    case 'carrier': { g.add(M('cyl', hull, 0, 0, 0, 30 * s, 4 * s, 30 * s)); g.add(M('sph', plate, 0, 2 * s, 0, 16 * s, 6 * s, 16 * s)); g.add(M('tor', glowMat('#37f0ff', 1.8), 0, -1 * s, 0, 30 * s, 30 * s, 2, PI / 2));
      parts.ring = new THREE.Group(); for (let i = 0; i < 6; i++) parts.ring.add(M('box', dark, Math.cos(i * TAU / 6) * 15 * s, -2.4 * s, Math.sin(i * TAU / 6) * 15 * s, 3 * s, 1 * s, 6 * s, 0, -i * TAU / 6)); g.add(parts.ring);
      for (let i = 0; i < B.cores; i++) { const a = i / B.cores * TAU; g.add(core(Math.cos(a) * 9 * s, -2.8 * s, Math.sin(a) * 9 * s + 3 * s, s)); } break; }
    case 'dragon': { parts.seg = []; for (let i = 0; i < 9; i++) { const sg = M('sph', i % 2 ? plate : hull, 0, 0, i * 3.4 * s, (4.4 - i * .3) * s, (3.6 - i * .25) * s, 4 * s); g.add(sg); parts.seg.push(sg); }
      const hd = new THREE.Group(); hd.position.set(0, .5 * s, -3 * s); hd.add(M('box', hull, 0, 0, -2 * s, 4 * s, 2.6 * s, 6 * s)); hd.add(M('box', plate, 0, -1.2 * s, -2.8 * s, 3.4 * s, .8 * s, 5 * s)); for (const sd of [-1, 1]) { hd.add(M('sph', glowMat('#ffb020', 2.6), sd * 1.4 * s, .6 * s, -4.4 * s, .6 * s, .4 * s, .4 * s)); hd.add(M('cone', plate, sd * 1.2 * s, 2 * s, 0, .8 * s, 3 * s, .8 * s, -.5)); } g.add(hd); parts.head = hd;
      parts.wings = []; for (const sd of [-1, 1]) { const w = new THREE.Group(); w.position.set(sd * 2 * s, 1.5 * s, 4 * s); w.add(M('box', mat('#6a3a4a', { metalness: .5, roughness: .4, side: THREE.DoubleSide }), sd * 7 * s, 0, 0, 14 * s, .3 * s, 8 * s)); w.add(M('box', dark, sd * 7 * s, .2 * s, -3.6 * s, 14 * s, .6 * s, .6 * s)); g.add(w); parts.wings.push(w); }
      for (let i = 0; i < B.cores; i++) parts.seg[1 + i % 8].add(core(0, .5, 0, .45)); break; }
    case 'titan': case 'omega': case 'crawler': {   // giant zombies: the Titan, the Brute (wider, hunched) and OMEGA, the zombie king
      const K = B.kind, T = K === 'omega' ? 1.25 : 1, S = s * T, W = K === 'crawler' ? 1.25 : 1;
      const skin = mat(K === 'omega' ? '#a88ad0' : K === 'crawler' ? '#7aa060' : '#8fc26a'), shirt = mat(K === 'omega' ? '#3a2a5a' : K === 'crawler' ? '#7a5a34' : '#c8503c'), pants = mat(K === 'omega' ? '#22222e' : '#3a4a6a'), shoe = mat('#2a2622');
      parts.legs = []; for (const sd of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sd * 3.2 * S * W, 9 * S, 0); lg.add(M('box', pants, 0, -4.5 * S, 0, 3.6 * S, 9 * S, 3.6 * S)); lg.add(M('box', shoe, 0, -8.2 * S, 1 * S, 4 * S, 1.6 * S, 6 * S)); g.add(lg); parts.legs.push(lg); }
      g.add(M('box', shirt, 0, 15 * S, 0, 12 * S * W, 12 * S, 7 * S)); g.add(M('box', pants, 0, 9.4 * S, 0, 12.2 * S * W, 1.6 * S, 7.2 * S));
      g.add(M('box', skin, -3 * S, 10.8 * S, 3.55 * S, 3 * S, 2 * S, .1 * S)); g.add(M('box', skin, 4 * S, 19.4 * S, 3.55 * S, 2 * S, 1.6 * S, .1 * S)); g.add(M('box', mat('#2a2622'), 2.6 * S, 9 * S, 3.6 * S, 4 * S, .5 * S, .1 * S));
      const hd = new THREE.Group(); hd.position.set(0, 24 * S, 1 * S); hd.rotation.z = .12; g.add(hd); parts.head = hd; parts.tur = hd;
      hd.add(M('box', skin, 0, 0, 0, 6.4 * S, 6.4 * S, 6 * S)); const eye = glowMat(K === 'omega' ? '#ff4fd8' : '#ffe14a', 2.6);
      for (const [x, r_] of [[-1.5, 1.6], [1.6, 2]]) { hd.add(M('sph', mat('#ffffff'), x * S, .6 * S, 3 * S, r_ * S, r_ * S, .6 * S)); hd.add(M('sph', eye, x * S, .6 * S, 3.25 * S, r_ * .45 * S, r_ * .45 * S, .3 * S)); }
      hd.add(M('box', mat('#2a1a22'), 0, -1.8 * S, 3.02 * S, 3.4 * S, 1 * S, .1 * S)); for (const x of [-.8, .6]) hd.add(M('box', mat('#ffffff'), x * S, -1.4 * S, 3.06 * S, .6 * S, .5 * S, .05 * S));
      hd.add(M('box', mat('#3a3028'), 0, 3.4 * S, -.4 * S, 6.6 * S, 1 * S, 5.4 * S));
      if (K === 'omega') { hd.add(M('cyl', mat('#ffd23f', { metalness: .6, roughness: .3 }), 0, 4.4 * S, 0, 5 * S, 1.4 * S, 5 * S)); for (let i = 0; i < 6; i++) hd.add(M('cone', mat('#ffd23f', { metalness: .6, roughness: .3 }), Math.cos(i * TAU / 6) * 2.3 * S, 5.8 * S, Math.sin(i * TAU / 6) * 2.3 * S, 1 * S, 2 * S, 1 * S)); }
      for (const sd of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(sd * 8.4 * S * (W > 1 ? 1.15 : 1), 19 * S, 0); arm.add(M('sph', shirt, 0, 0, 0, 5 * S, 5 * S, 5 * S)); arm.add(M('box', skin, 0, -5.5 * S, 0, 3 * S, 8 * S, 3 * S)); arm.add(M('sph', skin, 0, -10.2 * S, 0, 3.8 * S, 3.8 * S, 3.8 * S)); arm.rotation.x = -1.3; g.add(arm); parts['arm' + sd] = arm; }
      if (K === 'omega') g.add(anim(M('tor', glowMat('#ff4fd8', 2), 0, 15 * S, 0, 30 * s, 30 * s, 6, PI / 2), (o, t) => { o.rotation.z = t; o.rotation.x = PI / 2 + Math.sin(t * .5) * .3; }));
      const spots = [[0, 17, 4.2], [-3.4, 13, 4.2], [3.4, 13, 4.2], [0, 11, 4.2], [-8.4, 19, 2.8], [8.4, 19, 2.8], [-3.2, 6, 2], [3.2, 6, 2]];
      for (let i = 0; i < B.cores; i++) { const p = spots[i]; g.add(core(p[0] * S * (Math.abs(p[0]) > 8 ? (W > 1 ? 1.15 : 1) : W), p[1] * S, p[2] * S, S * .9)); } break; }
    case 'sentinel': { parts.shards = []; const cm = new THREE.MeshPhysicalMaterial({ color: '#bff4ff', metalness: .1, roughness: .05, transparent: true, opacity: .8, clearcoat: 1, emissive: new THREE.Color('#3ab8ff'), emissiveIntensity: .35 });
      g.add(M('oct', cm, 0, 0, 0, 10 * s, 16 * s, 10 * s)); for (let i = 0; i < 6; i++) { const sh = M('oct', cm, 0, 0, 0, 3 * s, 7 * s, 3 * s); g.add(sh); parts.shards.push(sh); }
      for (let i = 0; i < B.cores; i++) { const a = i / B.cores * TAU; g.add(core(Math.cos(a) * 6 * s, Math.sin(a) * 4 * s, 3.6 * s, s * .9)); } break; }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.cores = cores; g.userData.parts = parts; return g;
}
/* ---------- cover: what a zombie hides behind. Built inside its collision box (c: centre x/y/z, size w/h/dpt) so what you see
   is what stops a round. Low cover by world: crates, sandbags, vans, stone blocks, ice blocks, hedges, barrels, cabinets; high cover
   is a billboard on two posts at its ends, with the gap underneath where the legs show. ---------- */
const COVER_LOW = { city: ['van', 'crates', 'sandbags'], snow: ['ice', 'crates', 'sandbags'], desert: ['stone', 'sandbags', 'crates'], tropic: ['hedge', 'crates', 'stone'], factory: ['barrels', 'crates', 'sandbags'],
  neon: ['neon', 'crates'], forest: ['hedge', 'stone', 'crates'], lab: ['cabinet', 'crates'], space: ['cabinet', 'crates'], volcano: ['stone', 'sandbags'], sky: ['hedge', 'stone'], ocean: ['cabinet', 'crates'] };
const BOARD_COLS = ['#ff5a5a', '#ffd23f', '#4dc3ff', '#7ad957', '#ff7ad8', '#ff9a3c'];
function coverModel(c, wid, rnd) {
  const g = new THREE.Group(); g.position.set(c.x, c.y - c.h / 2, c.z);
  const W = c.w * .98, D = c.dpt * .96, H = c.h * .99;
  if (c.kind === 'high') {
    const gap = c.gap, col = rnd.pick(BOARD_COLS), post = mat('#4a4e58');
    g.position.y = 0;
    for (const sd of [-1, 1]) g.add(M('box', post, sd * (W / 2 - .12), (gap + H) / 2, 0, .2, gap + H, .2));
    g.add(M('box', mat('#e8e4dc'), 0, gap + H / 2, 0, W, H, D * .5));
    g.add(M('box', mat(col), 0, gap + H * .62, D * .26, W * .9, H * .5, .02)); g.add(M('box', mat('#ffffff'), -W * .18, gap + H * .62, D * .27, W * .4, H * .14, .02));
    g.add(M('box', mat('#2a2e36'), 0, gap + H * .2, D * .26, W * .9, H * .12, .02)); g.add(M('box', post, 0, gap + .06, 0, W, .12, D * .6));
    return g;
  }
  const kind = rnd.pick(COVER_LOW[wid] || COVER_LOW.city);
  const fill = (cell, make) => { const nx = Math.max(1, Math.round(W / cell)), ny = Math.max(1, Math.round(H / cell)), cw = W / nx, ch = H / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) make(-W / 2 + (i + .5) * cw, (j + .5) * ch, cw, ch, i, j); };
  switch (kind) {
    case 'crates': { const wood = mat('#b5854b'), lite = mat('#d8aa6a'); fill(1.2, (x, y, cw, ch, i, j) => { const o = (i + j) % 2 ? .04 : 0; g.add(M('box', (i + j) % 2 ? wood : lite, x, y, 0, cw - .06 - o, ch - .04, D - o)); g.add(M('box', mat('#8a6236'), x, y, D / 2 - o / 2 + .005, cw - .2, .1, .02)); }); break; }
    case 'sandbags': { const bag = mat('#c8b48a'), bag2 = mat('#b0a074'); const rows = Math.max(2, Math.round(H / .4)), rh = H / rows; for (let j = 0; j < rows; j++) { const n_ = Math.max(1, Math.round(W / .9)) + (j % 2), bw = W / n_; for (let i = 0; i < n_; i++) g.add(M('cyl', (i + j) % 2 ? bag : bag2, -W / 2 + (i + .5) * bw, (j + .5) * rh, 0, rh * 1.05, bw * .98, D, 0, 0, PI / 2)); } break; }
    case 'van': { const col = mat(rnd.pick(['#f0f0f0', '#ffd23f', '#4dc3ff', '#ff7a5a'])), dark = mat('#2a2e36'), win = mat('#9fd0ff');
      const wr = Math.min(.5, H * .16); g.add(M('box', col, 0, wr + (H - wr) / 2, 0, W, H - wr, D)); for (const sd of [-1, 1]) g.add(M('cyl', dark, sd * W * .32, wr, 0, wr * 2, D * .9, wr * 2, PI / 2));
      g.add(M('box', win, W * .34, H * .72, D / 2 + .005, W * .22, H * .2, .02)); g.add(M('box', mat('#ff5a3a'), -W * .1, H * .45, D / 2 + .005, W * .5, H * .08, .02)); break; }
    case 'stone': case 'ice': { const col = kind === 'ice' ? ['#cfeeff', '#e8f8ff', '#b8e0f5'] : wid === 'volcano' ? ['#3a3034', '#4a3c3c', '#2e2628'] : ['#c8a070', '#b8905e', '#d8b080'];
      fill(1.5, (x, y, cw, ch, i, j) => g.add(M('box', mat(col[(i * 2 + j) % 3], kind === 'ice' ? { roughness: .2 } : {}), x + ((j % 2) - .5) * .05, y, 0, cw - .05, ch - .03, D - ((i + j) % 2) * .06))); break; }
    case 'hedge': { const lf = mat(wid === 'sky' ? '#7ad06a' : '#4a9a48'), lf2 = mat(wid === 'sky' ? '#9ae07a' : '#5ab058'); g.add(M('box', lf, 0, H * .45, 0, W, H * .9, D)); const n_ = Math.max(2, Math.round(W / .9)); for (let i = 0; i < n_; i++) g.add(M('sph', lf2, -W / 2 + (i + .5) * W / n_, H * .88, 0, W / n_ * 1.05, H * .22, D * .95)); break; }
    case 'barrels': { const cols = ['#e8573a', '#3a7ad8', '#e8b923', '#4a9a5a']; fill(1.0, (x, y, cw, ch, i, j) => { const b = M('cyl', mat(cols[(i + j * 2) % 4]), x, y, 0, Math.min(cw, D) * .98, ch - .04, Math.min(cw, D) * .98); g.add(b); g.add(M('cyl', mat('#2a2e36'), x, y + ch * .22, 0, Math.min(cw, D), .05, Math.min(cw, D))); }); break; }
    case 'cabinet': { const met = mat('#5a6474'), lt = glowMat(rnd.pick(['#37f0ff', '#5aff9a', '#ffd23f']), 1.6); fill(1.1, (x, y, cw, ch, i, j) => { if (j) return; g.add(M('box', met, x, H / 2, 0, cw - .05, H, D)); for (let k = 0; k < 4; k++) g.add(M('box', lt, x - cw * .25, H * (.2 + k * .2), D / 2 + .005, .1, .05, .02)); }); break; }
    case 'neon': { g.add(M('box', mat('#1a1238'), 0, H / 2, 0, W, H, D)); const gl = glowMat(rnd.pick(['#ff3df0', '#37f0ff', '#ffd23f']), 2); g.add(M('box', gl, 0, H - .05, D / 2, W, .08, .03)); g.add(M('box', gl, 0, .05, D / 2, W, .08, .03)); break; }
  }
  return g;
}
