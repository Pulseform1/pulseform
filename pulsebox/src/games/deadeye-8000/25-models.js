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
   Each returns a Group with userData.hits = [{ o: Object3D, r: radius, part: 'body' | 'weak' | 'core' | 'chain' }] used for hit tests. */
const ROBOT_COLS = ['#e8833a', '#d8d8d8', '#e8c040', '#c84848', '#8a9aa8', '#5ac878'];
function robotModel(t, rnd) {
  const g = new THREE.Group(), s = t.r, col = t.friendly ? '#3a8aff' : rnd.pick(ROBOT_COLS), body = mat(col, { metalness: .55, roughness: .35 }), dark = mat('#2a2e36', { metalness: .6, roughness: .4 }), eye = glowMat(t.friendly ? '#9fd8ff' : '#ff3b3b', 2.4);
  const legL = new THREE.Group(), legR = new THREE.Group(); legL.position.set(-.35 * s, 1.1 * s, 0); legR.position.set(.35 * s, 1.1 * s, 0);
  legL.add(M('box', dark, 0, -.5 * s, 0, .3 * s, 1 * s, .35 * s)); legR.add(M('box', dark, 0, -.5 * s, 0, .3 * s, 1 * s, .35 * s));
  legL.add(M('box', body, 0, -1 * s, .08 * s, .42 * s, .18 * s, .6 * s)); legR.add(M('box', body, 0, -1 * s, .08 * s, .42 * s, .18 * s, .6 * s));
  g.add(legL, legR);
  const torso = M('box', body, 0, 1.75 * s, 0, 1.2 * s, 1.1 * s, .8 * s); g.add(torso);
  g.add(M('box', dark, 0, 1.75 * s, .41 * s, .8 * s, .6 * s, .02 * s));
  const head = new THREE.Group(); head.position.set(0, 2.55 * s, 0); head.add(M('box', body, 0, 0, 0, .8 * s, .55 * s, .65 * s)); head.add(M('box', eye, 0, .03 * s, .33 * s, .6 * s, .12 * s, .02 * s));
  head.add(M('cyl', dark, .25 * s, .45 * s, 0, .04 * s, .4 * s, .04 * s)); head.add(M('sphLo', eye, .25 * s, .68 * s, 0, .1 * s, .1 * s, .1 * s)); g.add(head);
  for (const sd of [-1, 1]) { const arm = new THREE.Group(); arm.position.set(sd * .72 * s, 2.15 * s, 0); arm.add(M('box', dark, 0, -.4 * s, 0, .25 * s, .8 * s, .25 * s)); arm.add(M('sph', body, 0, 0, 0, .38 * s, .38 * s, .38 * s)); g.add(arm); g.userData['arm' + sd] = arm; }
  const hits = [{ o: torso, r: .85 * s, part: 'body' }, { o: head, r: .5 * s, part: 'body' }];
  if (t.armor) { g.add(M('box', mat('#5a6070', { metalness: .9, roughness: .25 }), 0, 1.75 * s, .45 * s, 1.3 * s, 1.2 * s, .12 * s)); const wk = M('sph', glowMat('#ffe14a', 2.6), 0, 1.9 * s, .54 * s, .32 * s, .32 * s, .14 * s); g.add(wk); hits.length = 0; hits.push({ o: wk, r: .3 * s, part: 'weak' }, { o: torso, r: .85 * s, part: 'armor' }); }
  if (t.friendly) { g.add(anim(M('tor', glowMat('#9fd8ff', 1.4), 0, 3.25 * s, 0, .7 * s, .7 * s, .6 * s, PI / 2), (o, tt) => o.rotation.z = tt)); }
  g.userData.legs = [legL, legR]; g.userData.hits = hits; g.userData.head = head;
  return g;
}
function droneModel(t, rnd) {
  const g = new THREE.Group(), s = t.r * 1.1, body = mat(rnd.pick(['#e8eef5', '#3a414d', '#ffb020', '#5a6a8a']), { metalness: .6, roughness: .3 }), dark = mat('#20242c', { metalness: .6, roughness: .4 });
  const core = M('sph', body, 0, 0, 0, 1.3 * s, .6 * s, 1.3 * s); g.add(core);
  g.add(M('sph', glowMat('#ff3b3b', 2.4), 0, -.1 * s, .55 * s, .35 * s, .35 * s, .2 * s));
  const rot = [];
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = Math.cos(a) * 1.1 * s, z = Math.sin(a) * 1.1 * s; g.add(M('box', dark, x / 2, 0, z / 2, 1.2 * s, .1 * s, .14 * s, 0, -a));
    g.add(M('cyl', dark, x, .05 * s, z, .3 * s, .2 * s, .3 * s)); const p = M('box', mat('#c8ccd4', { transparent: true, opacity: .6 }), x, .2 * s, z, .9 * s, .03 * s, .12 * s); g.add(p); rot.push(p); }
  g.add(M('cyl', dark, 0, -.38 * s, 0, .3 * s, .3 * s, .3 * s));
  g.userData.rotors = rot; g.userData.hits = [{ o: core, r: .95 * s, part: 'body' }];
  return g;
}
function holoModel(t, rnd) {
  const g = new THREE.Group(), s = t.r * 1.2, col = rnd.pick(['#37f0ff', '#ff3df0', '#7aff6a', '#ffd23f']);
  const hm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const disc = new THREE.Group(); disc.position.y = 2 * s;
  [1, .66, .33].forEach((k, i) => disc.add(M(new THREE.RingGeometry(k * .9 * s - .14 * s, k * .9 * s, 40), hm, 0, 0, i * .01)));
  disc.add(M(new THREE.CircleGeometry(.14 * s, 20), hm)); g.add(disc);
  g.add(M('cyl', hm, 0, 1 * s, 0, .08 * s, 2 * s, .08 * s)); g.add(M('cyl', mat('#20242c', { metalness: .7 }), 0, .1, 0, 1 * s, .2, 1 * s)); g.add(M('cyl', glowMat(col, 1.6), 0, .22, 0, .8 * s, .04, .8 * s));
  g.userData.hm = hm; g.userData.disc = disc; g.userData.hits = [{ o: disc, r: .95 * s, part: 'body' }];
  return g;
}
const BALLOON_COLS = ['#ff4d6a', '#ffb020', '#4dc3ff', '#7ad957', '#b26bff', '#ff6ad5'];
function balloonModel(t) {
  const g = new THREE.Group(), s = t.r * 1.3, c = BALLOON_COLS[t.col % 6], m = new THREE.MeshPhysicalMaterial({ color: c, roughness: .18, metalness: .25, clearcoat: 1, clearcoatRoughness: .1 });
  const b = M('sph', m, 0, 0, 0, 1.6 * s, 1.95 * s, 1.6 * s); g.add(b); g.add(M('cone', m, 0, -1.05 * s, 0, .3 * s, .25 * s, .3 * s, PI));
  g.add(M('cyl', mat('#e8e8e8'), 0, -2.2 * s, 0, .02, 2.2 * s, .02)); g.add(M('box', mat('#20242c', { metalness: .6 }), 0, -3.3 * s, 0, .35 * s, .35 * s, .1 * s)); g.add(M('box', glowMat('#ff3b3b', 2), 0, -3.3 * s, .06 * s, .15 * s, .15 * s, .02));
  g.userData.hits = [{ o: b, r: .95 * s, part: 'body' }]; return g;
}
function numberTex(n, col) { return canvasTex('num' + n + col, 128, 128, (g, w, h) => { g.fillStyle = '#0a121c'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.font = '900 86px Orbitron, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), w / 2, h / 2 + 4); g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); }); }
function switchModel(t) {
  const g = new THREE.Group(), s = t.r * 1.2;
  g.add(M('box', mat('#3a414d', { metalness: .7, roughness: .3 }), 0, 0, 0, 2.2 * s, 2.2 * s, .4 * s));
  const face = M('plane', new THREE.MeshStandardMaterial({ map: numberTex(t.order + 1, '#37f0ff'), emissive: new THREE.Color('#ffffff'), emissiveMap: numberTex(t.order + 1, '#37f0ff'), emissiveIntensity: .9 }), 0, 0, .21 * s, 1.9 * s, 1.9 * s, 1); g.add(face);
  const ring = M('tor', glowMat('#37f0ff', 2), 0, 0, .25 * s, 2.6 * s, 2.6 * s, 1); g.add(ring);
  if (t.y > 2) g.add(M('cyl', mat('#2a2e36', { metalness: .6 }), 0, -t.y / 2, -.1, .2, t.y, .2));
  g.userData.ring = ring; g.userData.face = face; g.userData.hits = [{ o: face, r: 1.15 * s, part: 'body' }]; return g;
}
function crawlerModel(t) {
  const g = new THREE.Group(), s = t.r * 1.1, body = mat('#4a4e58', { metalness: .7, roughness: .35 });
  const core = M('sph', body, 0, .9 * s, 0, 1.8 * s, 1 * s, 2.2 * s); g.add(core); g.add(M('sph', glowMat('#ff3b3b', 2.6), 0, 1 * s, 1.05 * s, .4 * s, .3 * s, .2 * s));
  const legs = []; for (let i = 0; i < 6; i++) { const sd = i < 3 ? -1 : 1, z = ((i % 3) - 1) * .8 * s, lg = new THREE.Group(); lg.position.set(sd * .8 * s, .9 * s, z); lg.add(M('box', mat('#2a2e36', { metalness: .6 }), sd * .6 * s, -.3 * s, 0, 1.2 * s, .14 * s, .14 * s, 0, 0, sd * -.6)); g.add(lg); legs.push(lg); }
  g.userData.legs = legs; g.userData.hits = [{ o: core, r: 1.1 * s, part: 'body' }]; return g;
}
function generatorModel() {
  const g = new THREE.Group(); g.add(M('cyl', mat('#3a414d', { metalness: .7, roughness: .3 }), 0, .6, 0, 5, 1.2, 5)); const core = M('cyl', glowMat('#37f0ff', 1.8), 0, 3.2, 0, 2, 4, 2); g.add(core);
  const rings = []; for (let i = 0; i < 3; i++) { const r_ = M('tor', glowMat('#9ff8ff', 2), 0, 2 + i * 1.3, 0, 3.4, 3.4, 1, PI / 2); g.add(r_); rings.push(r_); }
  g.add(M('cyl', mat('#3a414d', { metalness: .7 }), 0, 5.6, 0, 3, .6, 3)); g.userData.core = core; g.userData.rings = rings; return g;
}
function popupModel(t) {
  const g = new THREE.Group(), s = t.r * 1.2, cols = ['#ffffff', '#ff3b3b', '#ffffff', '#ff3b3b', '#ffd23f'];
  const disc = new THREE.Group(); disc.position.y = 2.2 * s; cols.forEach((c, i) => disc.add(M('cyl', mat(c, { roughness: .4 }), 0, 0, i * .02, (1 - i * .19) * 1.9 * s, .12, (1 - i * .19) * 1.9 * s, PI / 2)));
  g.add(disc); g.add(M('box', mat('#3a414d', { metalness: .6 }), 0, 1.1 * s, -.1, .14 * s, 2.2 * s, .1));
  g.userData.disc = disc; g.userData.hits = [{ o: disc, r: .95 * s, part: 'body' }]; return g;
}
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
    case 'titan': case 'omega': { const T = B.kind === 'omega' ? 1.25 : 1; g.add(M('box', hull, 0, 15 * s * T, 0, 12 * s * T, 12 * s * T, 7 * s * T)); g.add(M('box', plate, 0, 15 * s * T, 3.6 * s * T, 9 * s * T, 8 * s * T, .6 * s * T));
      const hd = M('box', hull, 0, 23.5 * s * T, 0, 5 * s * T, 4 * s * T, 4.5 * s * T); g.add(hd); g.add(M('box', glowMat(B.kind === 'omega' ? '#ff4fd8' : '#ff3b3b', 2.6), 0, 23.8 * s * T, 2.3 * s * T, 4 * s * T, .7 * s * T, .1)); parts.head = hd;
      for (const sd of [-1, 1]) { g.add(M('box', dark, sd * 3.2 * s * T, 4.5 * s * T, 0, 3 * s * T, 9 * s * T, 3.4 * s * T)); g.add(M('box', plate, sd * 3.2 * s * T, .8 * s * T, 1 * s * T, 4 * s * T, 1.6 * s * T, 6 * s * T)); const arm = new THREE.Group(); arm.position.set(sd * 8.4 * s * T, 19 * s * T, 0); arm.add(M('sph', plate, 0, 0, 0, 5 * s * T, 5 * s * T, 5 * s * T)); arm.add(M('box', dark, 0, -6 * s * T, 0, 3 * s * T, 10 * s * T, 3 * s * T)); arm.add(M('cyl', hull, 0, -12 * s * T, 1 * s * T, 4 * s * T, 4 * s * T, 4 * s * T)); g.add(arm); parts['arm' + sd] = arm; }
      if (B.kind === 'omega') g.add(anim(M('tor', glowMat('#ff4fd8', 2), 0, 15 * s * T, 0, 30 * s, 30 * s, 6, PI / 2), (o, t) => { o.rotation.z = t; o.rotation.x = PI / 2 + Math.sin(t * .5) * .3; }));
      const spots = [[0, 17, 4.2], [-3.4, 13, 4.2], [3.4, 13, 4.2], [0, 11, 4.2], [-8.4, 19, 2.8], [8.4, 19, 2.8], [-3.2, 6, 2], [3.2, 6, 2]];
      for (let i = 0; i < B.cores; i++) { const p = spots[i]; g.add(core(p[0] * s * T, p[1] * s * T, p[2] * s * T, s * T * .9)); } break; }
    case 'crawler': { g.add(M('box', hull, 0, 5 * s, 0, 14 * s, 5 * s, 20 * s)); for (const sd of [-1, 1]) { g.add(M('box', dark, sd * 8 * s, 2.6 * s, 0, 3 * s, 5 * s, 22 * s)); for (let i = 0; i < 6; i++) g.add(M('cyl', hull, sd * 8 * s, 2.6 * s, (i - 2.5) * 3.6 * s, 4 * s, 3.2 * s, 4 * s, 0, 0, PI / 2)); }
      const tur = new THREE.Group(); tur.position.y = 9 * s; tur.add(M('cyl', plate, 0, 0, 0, 9 * s, 3 * s, 9 * s)); tur.add(M('cyl', dark, 0, .5 * s, 8 * s, 1.6 * s, 12 * s, 1.6 * s, PI / 2)); g.add(tur); parts.tur = tur;
      for (let i = 0; i < B.cores; i++) g.add(core(((i % 3) - 1) * 4 * s, 7.8 * s, 10.2 * s - Math.floor(i / 3) * 6 * s, s * .9)); break; }
    case 'sentinel': { parts.shards = []; const cm = new THREE.MeshPhysicalMaterial({ color: '#bff4ff', metalness: .1, roughness: .05, transparent: true, opacity: .8, clearcoat: 1, emissive: new THREE.Color('#3ab8ff'), emissiveIntensity: .35 });
      g.add(M('oct', cm, 0, 0, 0, 10 * s, 16 * s, 10 * s)); for (let i = 0; i < 6; i++) { const sh = M('oct', cm, 0, 0, 0, 3 * s, 7 * s, 3 * s); g.add(sh); parts.shards.push(sh); }
      for (let i = 0; i < B.cores; i++) { const a = i / B.cores * TAU; g.add(core(Math.cos(a) * 6 * s, Math.sin(a) * 4 * s, 3.6 * s, s * .9)); } break; }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  g.userData.cores = cores; g.userData.parts = parts; return g;
}
