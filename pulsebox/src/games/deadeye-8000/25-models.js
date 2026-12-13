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
/* a blaster: built along +x (muzzle at +x), about 1.6 long, from its frame and a few seeded proportions so no two look alike */
function blasterModel(b, skinId, charmId) {
  const th = themeOf(b, skinId), m = themeMats(th), r = rng(b.seed), g = new THREE.Group(), F = b.frame;
  const len = { needle: 1.7, longbow: 2.1, pulse: 1.5, rail: 1.9, bolt: 1.6, nova: 1.55, arc: 1.65, twin: 1.7 }[F] * r.r(.95, 1.05);
  const bh = r.r(.17, .24) * (F === 'nova' ? 1.35 : 1);
  // receiver/body
  g.add(M('box', m.body, 0, 0, 0, len * .42, bh, .13));
  g.add(M('box', m.acc, -.02, bh * .5 + .015, 0, len * .36, .03, .1));
  if (F === 'nova') g.add(M('cyl', m.body, .12, 0, 0, bh * 1.1, len * .3, bh * 1.1, 0, 0, PI / 2));
  // stock
  const st = new THREE.Group(); st.position.set(-len * .21, -.02, 0);
  if (F === 'longbow' || F === 'rail') { st.add(M('box', m.body, -.22, -.03, 0, .42, .14, .1)); st.add(M('box', m.acc, -.42, -.07, 0, .07, .26, .11)); st.add(M('box', m.dark, -.2, .06, 0, .3, .04, .08)); }
  else if (F === 'needle') { st.add(M('box', m.acc, -.2, 0, 0, .38, .04, .05)); st.add(M('box', m.acc, -.2, -.1, 0, .38, .04, .05, 0, 0, .25)); st.add(M('box', m.body, -.4, -.06, 0, .06, .2, .1)); }
  else { st.add(M('box', m.body, -.18, -.04, 0, .36, .15, .11, 0, 0, -.08)); st.add(M('box', m.dark, -.36, -.06, 0, .05, .22, .12)); }
  g.add(st);
  // grip and trigger guard
  g.add(M('box', m.dark, -.05, -bh * .5 - .1, 0, .08, .22, .09, 0, 0, .28)); g.add(M('tor', m.acc, .05, -bh * .5 - .04, 0, .14, .1, .5));
  // barrel(s)
  const bl = len * r.r(.48, .58), bx = len * .21 + bl / 2 - .02;
  const barrel = (y, z, rad) => { g.add(M('cyl', m.dark, bx, y, z, rad, bl, rad, 0, 0, PI / 2)); g.add(M('cyl', m.acc, bx + bl / 2, y, z, rad * 1.5, .1, rad * 1.5, 0, 0, PI / 2)); };
  if (F === 'twin') { barrel(.03, .045, .05); barrel(.03, -.045, .05); }
  else barrel(.02, 0, F === 'rail' ? .045 : F === 'nova' ? .1 : .06);
  if (F === 'rail') for (const s of [-1, 1]) g.add(M('box', m.body, bx, .02, s * .055, bl, .07, .02));
  if (F === 'arc') for (let i = 0; i < 4; i++) g.add(anim(M('tor', m.glow, bx - bl * .3 + i * bl * .2, .02, 0, .16, .16, .5, 0, PI / 2), (o, t) => o.rotation.x = t * 3 + i));
  if (F === 'pulse' || F === 'bolt') g.add(M('box', m.body, bx - bl * .15, .02, 0, bl * .6, .1, .1));
  if (F === 'nova') g.add(M('cone', m.acc, bx + bl / 2 + .08, .02, 0, .2, .18, .2, 0, 0, -PI / 2));
  // glow strips and energy cells
  g.add(M('box', m.glow, .02, 0, .068, len * .3, .025, .01)); g.add(M('box', m.glow, .02, 0, -.068, len * .3, .025, .01));
  const cell = M('cyl', m.glow, -.08, -bh * .2, 0, .07, .12, .07, PI / 2); g.add(cell);
  // scope: sized by the zoom stat
  const sl = .3 + b.st.zoom * .035, sr = .045 + b.st.zoom * .004;
  g.add(M('box', m.dark, .03, bh * .5 + .04, 0, .06, .06, .05)); g.add(M('box', m.dark, .03 + sl * .5, bh * .5 + .04, 0, .06, .06, .05));
  g.add(M('cyl', m.body, .03 + sl * .25, bh * .5 + .1, 0, sr * 2, sl, sr * 2, 0, 0, PI / 2));
  g.add(M('cyl', m.acc, .03 + sl * .25 + sl / 2, bh * .5 + .1, 0, sr * 2.5, .05, sr * 2.5, 0, 0, PI / 2));
  g.add(M('cyl', m.lens, .03 + sl * .25 + sl / 2 + .028, bh * .5 + .1, 0, sr * 2.1, .01, sr * 2.1, 0, 0, PI / 2));
  // fins and vents by rarity
  const fins = b.r >= 2 ? r.i(2, 4) : 0; for (let i = 0; i < fins; i++) for (const s of [-1, 1]) g.add(M('box', m.acc, -.05 + i * .07, .03, s * .07, .04, .12, .01, s * .3));
  if (b.r >= 3) g.add(M('box', m.glow, len * .21 - .05, -bh * .5 + .02, 0, .1, .02, .14));
  // elemental and animated extras
  if (th.el === 'fire') for (let i = 0; i < 5; i++) g.add(anim(M('cone', m.glow, bx, .1, 0, .04, .1, .04), (o, t) => { const u = (t * 1.6 + i / 5) % 1; o.position.set(bx - bl * .3 + i * .1, .08 + u * .25, Math.sin(i * 3 + t * 4) * .03); o.scale.setScalar(.06 * (1 - u) + .01); }));
  if (th.el === 'ice') for (let i = 0; i < 4; i++) g.add(M('oct', m.glow, -.1 + i * .12, bh * .5 + .02, (i % 2 ? 1 : -1) * .05, .05, .12, .05, 0, 0, (i % 2 ? .4 : -.4)));
  if (th.el === 'storm') g.add(anim(M('tor', m.glow, bx + bl * .3, .02, 0, .22, .22, .5, 0, PI / 2), (o, t) => { o.rotation.z = t * 6; o.material.emissiveIntensity = 1 + Math.random() * 2; }));
  if (th.el === 'void') g.add(anim(M('sph', m.glow, bx + bl / 2 + .1, .02, 0, .08, .08, .08), (o, t) => o.scale.setScalar(.07 + Math.sin(t * 5) * .02)));
  if (th.el === 'sun') g.add(anim(M('tor', m.glow, 0, .02, 0, .5, .5, .4, PI / 2), (o, t) => o.rotation.z = t));
  if (th.anim) anim(g, (o, t) => { m.glow.emissiveIntensity = 1.5 + Math.sin(t * 3) * .5; if (th.rainbow) { m.glow.color.setHSL((t * .15) % 1, 1, .6); m.glow.emissive.copy(m.glow.color); } });
  // charm hanging off the stock
  const ch = charmId && CHARMS.find(c => c.id === charmId);
  if (ch && ch.kind) { const cg = new THREE.Group(); cg.position.set(-len * .21 - .1, -.1, .08); cg.add(M('cyl', m.dark, 0, -.06, 0, .008, .12, .008)); const o = charmModel(ch.kind); o.position.y = -.14; o.scale.setScalar(.09); cg.add(o); g.add(anim(cg, (q, t) => q.rotation.x = Math.sin(t * 2) * .25)); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  g.userData.len = len; g.userData.muzzle = new THREE.Vector3(bx + bl / 2 + .05, .02, 0);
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
const ZSKIN = ['#8fc26a', '#9ab87a', '#7aae78', '#a9bf84', '#86a8a0', '#b0b874'];
const ZSHIRT = ['#c8503c', '#3c78c8', '#e0b030', '#7a5ab0', '#4aa070', '#d8d0c0', '#e07a2a', '#5a6070'];
const ZPANTS = ['#3a4a6a', '#5a4a3a', '#4a4a50', '#6a5a3a', '#2e3a4e'];
// a person: feet at y 0, facing +z. zombie: arms reach forward, hunched; survivor: arms up waving
function personModel(t, rnd, kind) {
  const g = new THREE.Group(), s = t.r, Z = kind === 'zombie';
  const skin = mat(Z ? rnd.pick(ZSKIN) : rnd.pick(['#f0c8a0', '#c89a70', '#8a5a3a', '#e8b890'])), shirt = mat(Z ? rnd.pick(ZSHIRT) : '#3a8aff'), pants = mat(rnd.pick(ZPANTS)), shoe = mat('#2a2622');
  const legs = [];
  for (const sd of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sd * .22 * s, 1.0 * s, 0); lg.add(M('box', pants, 0, -.47 * s, 0, .3 * s, .95 * s, .32 * s)); lg.add(M('box', shoe, 0, -.94 * s, .07 * s, .32 * s, .14 * s, .46 * s)); if (Z && sd > 0) lg.add(M('box', skin, 0, -.72 * s, .165 * s, .2 * s, .22 * s, .02 * s)); g.add(lg); legs.push(lg); }
  const body = new THREE.Group(); body.position.y = 1.0 * s; body.rotation.x = Z ? .16 : 0; g.add(body);
  const torso = M('box', shirt, 0, .52 * s, 0, .86 * s, .96 * s, .5 * s); body.add(torso);
  body.add(M('box', pants, 0, .06 * s, 0, .88 * s, .14 * s, .52 * s));
  if (Z) { body.add(M('box', skin, -.2 * s, .3 * s, .26 * s, .22 * s, .18 * s, .02 * s)); body.add(M('box', skin, .25 * s, .72 * s, .26 * s, .16 * s, .14 * s, .02 * s)); body.add(M('box', mat('#2a2622'), .18 * s, .1 * s, .26 * s, .3 * s, .04 * s, .02 * s)); }
  else { body.add(M('box', mat('#ffb020'), 0, .52 * s, .26 * s, .9 * s, .14 * s, .02 * s)); body.add(M('box', mat('#ffb020'), 0, .82 * s, .26 * s, .9 * s, .1 * s, .02 * s)); }
  const head = new THREE.Group(); head.position.set(0, 1.28 * s, Z ? .08 * s : 0); body.add(head);
  head.add(M('box', skin, 0, 0, 0, .58 * s, .58 * s, .56 * s));
  if (Z) {
    const eye = glowMat(rnd.pick(['#ffe14a', '#ff5a3a', '#b8ff5a']), 2.2);
    head.add(M('sphLo', mat('#ffffff'), -.14 * s, .06 * s, .28 * s, .16 * s, .16 * s, .06 * s)); head.add(M('sphLo', mat('#ffffff'), .15 * s, .04 * s, .28 * s, .2 * s, .2 * s, .06 * s));
    head.add(M('sphLo', eye, -.14 * s, .06 * s, .3 * s, .07 * s, .07 * s, .04 * s)); head.add(M('sphLo', eye, .15 * s, .04 * s, .3 * s, .09 * s, .09 * s, .04 * s));
    head.add(M('box', mat('#2a1a22'), 0, -.16 * s, .285 * s, .3 * s, .1 * s, .02 * s)); head.add(M('box', mat('#ffffff'), -.06 * s, -.12 * s, .29 * s, .06 * s, .04 * s, .01 * s)); head.add(M('box', mat('#ffffff'), .07 * s, -.12 * s, .29 * s, .06 * s, .04 * s, .01 * s));
    const hair = mat(rnd.pick(['#3a3028', '#6a5a4a', '#2a2a2e', '#8a7a5a'])); head.add(M('box', hair, 0, .31 * s, -.04 * s, .6 * s, .1 * s, .5 * s)); if (rnd.chance(.5)) head.add(M('cone', hair, .1 * s, .42 * s, 0, .14 * s, .2 * s, .14 * s, .3));
    head.rotation.z = rnd.r(-.18, .18);
  } else {
    head.add(M('sphLo', mat('#1a1a1a'), -.13 * s, .06 * s, .285 * s, .07 * s, .07 * s, .03 * s)); head.add(M('sphLo', mat('#1a1a1a'), .13 * s, .06 * s, .285 * s, .07 * s, .07 * s, .03 * s)); head.add(M('box', mat('#8a3a2a'), 0, -.14 * s, .285 * s, .2 * s, .05 * s, .02 * s));
    head.add(M('box', mat('#ff7a2a'), 0, .3 * s, 0, .62 * s, .14 * s, .6 * s)); head.add(M('box', mat('#ff7a2a'), 0, .25 * s, .34 * s, .5 * s, .04 * s, .2 * s));
  }
  for (const sd of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(sd * .54 * s, .92 * s, 0); arm.add(M('box', shirt, 0, -.18 * s, 0, .22 * s, .4 * s, .24 * s)); arm.add(M('box', skin, 0, -.55 * s, 0, .18 * s, .4 * s, .2 * s)); arm.add(M('sphLo', skin, 0, -.8 * s, 0, .14 * s, .14 * s, .14 * s));
    arm.rotation.x = Z ? -1.45 + rnd.r(-.15, .15) : PI * .9; arm.rotation.z = Z ? 0 : sd * .25; body.add(arm); g.userData['arm' + sd] = arm; }
  const hipM = new THREE.Object3D(); hipM.position.y = .55 * s; g.add(hipM);
  const hits = [{ o: torso, r: .56 * s, part: 'body' }, { o: head, r: .4 * s, part: 'head' }, { o: hipM, r: .48 * s, part: 'body' }];
  if (t.armor) { body.add(M('box', mat('#5a6070', { metalness: .6, roughness: .35 }), 0, .5 * s, 0, .96 * s, .8 * s, .62 * s)); head.add(M('sph', glowMat('#ffe14a', 2.2), 0, .36 * s, 0, .3 * s, .14 * s, .3 * s)); hits[0].part = 'armor'; hits[2].part = 'armor'; hits[1].part = 'weak'; }
  if (!Z) g.add(anim(M('tor', glowMat('#9fd8ff', 1.4), 0, 2.9 * s, 0, .7 * s, .7 * s, .6 * s, PI / 2), (o, tt) => o.rotation.z = tt));
  g.userData.legs = legs; g.userData.hits = hits; g.userData.head = head; g.userData.body = body; g.userData.zombie = Z;
  return g;
}
const zombieModel = (t, rnd) => personModel(t, rnd, t.friendly ? 'survivor' : 'zombie');
const robotModel = zombieModel;
function droneBody(g, s, col, eyeCol) {
  const body = mat(col, { metalness: .4, roughness: .4 }), dark = mat('#20242c', { metalness: .5, roughness: .45 });
  const core = M('sph', body, 0, 0, 0, 1.3 * s, .6 * s, 1.3 * s); g.add(core);
  g.add(M('sph', glowMat(eyeCol, 2.4), 0, -.1 * s, .55 * s, .35 * s, .35 * s, .2 * s));
  const rot = [];
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = Math.cos(a) * 1.1 * s, z = Math.sin(a) * 1.1 * s; g.add(M('box', dark, x / 2, 0, z / 2, 1.2 * s, .1 * s, .14 * s, 0, -a));
    g.add(M('cyl', dark, x, .05 * s, z, .3 * s, .2 * s, .3 * s)); const p = M('box', mat('#c8ccd4', { transparent: true, opacity: .6 }), x, .2 * s, z, .9 * s, .03 * s, .12 * s); g.add(p); rot.push(p); }
  g.add(M('cyl', dark, 0, -.38 * s, 0, .3 * s, .3 * s, .3 * s));
  g.userData.rotors = rot; return core;
}
function droneModel(t, rnd) {
  const g = new THREE.Group(), s = t.r * 1.1, core = droneBody(g, s, rnd.pick(['#e8eef5', '#3a414d', '#ffb020', '#5a6a8a']), '#ff3b3b');
  g.userData.hits = [{ o: core, r: .95 * s, part: 'body' }];
  return g;
}
// peekers (the old holo mission): zombies that pop up from behind low cover, then duck again
const holoModel = (t, rnd) => personModel(t, rnd, 'zombie');
const BALLOON_COLS = ['#ff4d6a', '#ffb020', '#4dc3ff', '#7ad957', '#b26bff', '#ff6ad5'];
// runaway drones (the old balloon mission): a drone flying off with a supply crate, climbing until it escapes
function balloonModel(t) {
  const g = new THREE.Group(), s = t.r * 1.3, c = BALLOON_COLS[t.col % 6], core = droneBody(g, s, c, '#ffe14a');
  g.add(M('cyl', mat('#2a2e36'), 0, -.9 * s, 0, .04 * s, 1.1 * s, .04 * s)); g.add(M('box', mat('#b0844a'), 0, -1.6 * s, 0, .9 * s, .7 * s, .9 * s)); g.add(M('box', mat('#e8e0d0'), 0, -1.6 * s, .46 * s, .5 * s, .1 * s, .02 * s));
  g.userData.hits = [{ o: core, r: 1.05 * s, part: 'body' }]; return g;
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
