// Couriers: chunky round characters built from soft shapes, with outfits, hats and accessories, plus procedural animation.
const BEAN = lathe([[.001, -.5], [.24, -.48], [.37, -.38], [.43, -.16], [.43, .08], [.39, .3], [.29, .45], [.001, .52]], 16);
const PAT_TEX = {};
function outfitTex(o) {
  if (PAT_TEX[o.id]) return PAT_TEX[o.id];
  const t = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = o.c1; g.fillRect(0, 0, w, h);
    const pants = h * .62;
    if (o.pat === 1) { g.fillStyle = '#c9cfd8'; g.fillRect(0, 30, w, 8); g.fillRect(0, 48, w, 8); g.fillStyle = '#ff8a1f'; g.fillRect(0, 38, w, 10); }
    if (o.pat === 2) { for (let i = 0; i < 18; i++) { g.fillStyle = ['#ff6fae', '#ffd23f', '#ffffff'][i % 3]; const x = (i * 37) % w, y = (i * 23) % pants; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 5, y + Math.sin(k * 1.26) * 5, 4, 0, TAU); g.fill(); } } }
    if (o.pat === 3) { g.fillStyle = '#ffffff'; for (let y = 6; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) { g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } }
    if (o.pat === 4) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(16, 0); g.lineTo(6, 70); g.lineTo(0, 70); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 16, 0); g.lineTo(w - 6, 70); g.lineTo(w, 70); g.fill(); g.fillStyle = '#e63946'; g.fillRect(0, 10, 6, 8); g.fillRect(w - 6, 10, 6, 8); }
    if (o.pat === 5) { g.fillStyle = '#ffd23f'; const star = cx => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 16, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(cx + Math.cos(a) * r, 34 + Math.sin(a) * r); } g.fill(); }; star(0); star(w); }
    if (o.pat === 6) { g.strokeStyle = '#9aa4c8'; g.lineWidth = 3; for (let y = 16; y < pants; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#3aa0ff'; g.fillRect(0, 30, 10, 14); g.fillRect(w - 10, 30, 10, 14); }
    g.fillStyle = o.c2; g.fillRect(0, pants, w, h - pants);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, pants - 5, w, 6);
    g.fillStyle = '#ffd23f'; g.fillRect(w / 2 - 6, pants - 6, 12, 8);
  });
  t.flipY = true;
  return (PAT_TEX[o.id] = t);
}
function makeRig(look, opts = {}) {
  const root = new T.Group(), p = {};
  const skinM = M({ color: SKINS[look.sk || 0], rim: true }), shirtM = M({ color: 0xffffff, rim: true }), pantsM = M({ color: 0x2b3a7a, rim: true }), shoeM = M({ color: 0x2b2d42, rim: true });
  const whiteM = M({ color: 0xffffff, rough: .3 }), blackM = M({ color: 0x1a1a24, rough: .3 }), blushM = M({ color: 0xff9fb0, transparent: true, opacity: .6 });
  const mesh = (g, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o; };
  p.body = mesh(BEAN, shirtM, root, 0, .98, 0, 1, 1.02, .92);
  p.head = new T.Group(); p.head.position.set(0, 1.47, 0); root.add(p.head);
  p.headM = mesh(sphereGeo(16), skinM, p.head, 0, .32, 0, .4, .38, .38);
  p.eyes = new T.Group(); p.eyes.position.set(0, .36, .3); p.head.add(p.eyes);
  for (const s of [-1, 1]) { mesh(sphereGeo(10), whiteM, p.eyes, s * .13, 0, 0, .1, .13, .07); mesh(sphereGeo(8), blackM, p.eyes, s * .13, -.01, .06, .055, .075, .03); }
  p.mouth = mesh(torusGeo(.08, .02, Math.PI), blackM, p.head, 0, .2, .345, 1, 1, 1); p.mouth.rotation.z = Math.PI;
  p.mouthO = mesh(sphereGeo(8), blackM, p.head, 0, .17, .34, .07, .09, .03); p.mouthO.visible = false;
  mesh(sphereGeo(8), skinM, p.head, 0, .28, .38, .06, .055, .05);
  for (const s of [-1, 1]) mesh(sphereGeo(8), blushM, p.head, s * .22, .24, .3, .07, .045, .03);
  p.hat = new T.Group(); p.hat.position.set(0, .62, 0); p.head.add(p.hat);
  p.face = new T.Group(); p.head.add(p.face);
  p.back = new T.Group(); p.body.add(p.back);
  for (const [k, s] of [['armL', 1], ['armR', -1]]) {
    const a = p[k] = new T.Group(); a.position.set(s * .42, 1.3, 0); root.add(a);
    mesh(capsuleGeo(.11, .32, 8), shirtM, a, 0, -.22, 0);
    p[k + 'H'] = mesh(sphereGeo(10), skinM, a, 0, -.5, 0, .14);
  }
  for (const [k, s] of [['legL', 1], ['legR', -1]]) {
    const l = p[k] = new T.Group(); l.position.set(s * .18, .52, 0); root.add(l);
    mesh(capsuleGeo(.13, .22, 8), pantsM, l, 0, -.2, 0);
    mesh(sphereGeo(10), shoeM, l, 0, -.44, .06, .16, .11, .22);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = !opts.noShadow; });
  const rig = { root, p, mats: { skinM, shirtM, pantsM }, phase: 0, blink: rand(1, 4), t: rand(0, 10), look: null, squash: 0, wave: 0, cheer: 0, sit: 0, spin: 0 };
  setLook(rig, look);
  return rig;
}
function clearGroup(g) { while (g.children.length) g.remove(g.children[0]); }
function setLook(rig, look) {
  rig.look = Object.assign({}, look);
  const o = COS[look.o] || COS.o_classic, p = rig.p;
  const shirt = rig.mats.shirtM;
  for (const m of [shirt.userData.pair.lam, shirt.userData.pair.std, shirt.userData.pair.toon]) if (m) { m.map = outfitTex(o); m.needsUpdate = true; }
  shirt.userData.pair.o.map = outfitTex(o);
  matColor(rig.mats.pantsM, o.c2); matColor(rig.mats.skinM, SKINS[look.sk || 0] || SKINS[0]);
  for (const k of ['armL', 'armR']) p[k].children[0].material = hm(o.c1);
  clearGroup(p.hat); clearGroup(p.face); clearGroup(p.back);
  buildHat(p.hat, look.h, o); buildAcc(rig, look.a, o);
  rig.prop = p.hat.getObjectByName('prop');
  rig.cape = p.back.getObjectByName('cape');
}
const HATM = {};
const hm = c => HATM[c] || (HATM[c] = M({ color: c, rim: true }));
function hpart(g, geo, col, x, y, z, sx, sy = sx, sz = sx, rx = 0, rz = 0) { const o = new T.Mesh(geo, hm(col)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; }
function buildHat(g, id, outfit) {
  const c1 = outfit.c1 === '#ffffff' ? '#ff8a1f' : outfit.c1;
  switch (id) {
    case 'h_cap': hpart(g, sphereGeo(14), c1, 0, -.18, 0, .4, .26, .4); hpart(g, cylGeo(16), c1, 0, -.18, .3, .26, .03, .2); hpart(g, sphereGeo(6), '#ffffff', 0, .06, 0, .05); break;
    case 'h_hard': hpart(g, sphereGeo(14), '#ffd23f', 0, -.16, 0, .42, .3, .42); hpart(g, cylGeo(18), '#ffd23f', 0, -.17, .04, .5, .03, .5); hpart(g, BX, '#f0b400', 0, .05, 0, .08, .1, .5); break;
    case 'h_party': { hpart(g, coneGeo(12), '#ff6fae', 0, .12, 0, .2, .55, .2); hpart(g, sphereGeo(8), '#ffd23f', 0, .42, 0, .08); hpart(g, torusGeo(.17, .03), '#22c3b4', 0, -.05, 0, 1, 1, 1, Math.PI / 2); break; }
    case 'h_beanie': hpart(g, sphereGeo(14), '#22c3b4', 0, -.18, 0, .41, .3, .41); hpart(g, torusGeo(.38, .07), '#1d9c90', 0, -.2, 0, 1, 1, 1, Math.PI / 2); hpart(g, sphereGeo(8), '#ffffff', 0, .14, 0, .1); break;
    case 'h_cowboy': hpart(g, cylGeo(20), '#b07a46', 0, -.12, 0, .62, .03, .62); hpart(g, cylGeo(14, .85), '#b07a46', 0, .02, 0, .3, .3, .3); hpart(g, torusGeo(.28, .03), '#5a3b2e', 0, -.06, 0, 1, 1, 1, Math.PI / 2); break;
    case 'h_prop': { hpart(g, sphereGeo(14), '#3aa0ff', 0, -.18, 0, .4, .26, .4); const pr = new T.Group(); pr.name = 'prop'; pr.position.y = .1; g.add(pr); hpart(pr, BX, '#ffd23f', 0, 0, 0, .6, .02, .08); hpart(pr, BX, '#f0533a', 0, 0, 0, .08, .02, .6); hpart(g, cylGeo(8), '#1d2347', 0, .05, 0, .03, .1, .03); break; }
    case 'h_chef': hpart(g, cylGeo(14), '#ffffff', 0, 0, 0, .3, .35, .3); for (let i = 0; i < 5; i++) hpart(g, sphereGeo(10), '#ffffff', Math.cos(i * 1.26) * .16, .22, Math.sin(i * 1.26) * .16, .18); break;
    case 'h_top': hpart(g, cylGeo(18), '#26283a', 0, -.12, 0, .52, .03, .52); hpart(g, cylGeo(18), '#26283a', 0, .14, 0, .3, .52, .3); hpart(g, cylGeo(18), '#e63946', 0, -.04, 0, .31, .08, .31); break;
    case 'h_cone': hpart(g, coneGeo(14), '#ff8a1f', 0, .14, 0, .3, .62, .3); hpart(g, cylGeo(14, .7), '#ffffff', 0, .1, 0, .22, .1, .22); hpart(g, BX, '#ff8a1f', 0, -.16, 0, .7, .05, .7); break;
    case 'h_pizza': hpart(g, coneGeo(3), '#ffc94a', 0, -.08, .05, .5, .07, .4, 0, 0); hpart(g, sphereGeo(6), '#d94b2b', .08, -.04, 0, .07, .03, .07); hpart(g, sphereGeo(6), '#d94b2b', -.1, -.04, .1, .06, .03, .06); break;
    case 'h_horns': hpart(g, sphereGeo(14), '#9aa4b8', 0, -.18, 0, .42, .3, .42); for (const s of [-1, 1]) hpart(g, coneGeo(8), '#fff1e6', s * .38, 0, 0, .09, .36, .09, 0, -s * .7); break;
    case 'h_crown': hpart(g, cylGeo(14), '#ffcc33', 0, -.06, 0, .3, .16, .3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; hpart(g, coneGeo(6), '#ffcc33', Math.cos(a) * .27, .1, Math.sin(a) * .27, .06, .16, .06); hpart(g, sphereGeo(6), ['#e63946', '#3aa0ff', '#4cc95a'][i % 3], Math.cos(a) * .31, -.05, Math.sin(a) * .31, .04); } break;
  }
}
function buildAcc(rig, id, outfit) {
  const p = rig.p;
  switch (id) {
    case 'a_shades': for (const s of [-1, 1]) hpart(p.face, roundedBox(.2, .12, .04, .04, 1), '#111122', s * .13, .37, .38, 1); hpart(p.face, BX, '#111122', 0, .39, .39, .1, .02, .02); break;
    case 'a_stache': for (const s of [-1, 1]) hpart(p.face, sphereGeo(8), '#4a2e1e', s * .07, .22, .37, .09, .045, .04, 0, s * .3); break;
    case 'a_phones': hpart(p.face, torusGeo(.38, .03, Math.PI), '#1d2347', 0, .34, 0, 1, 1, 1, 0, 0); for (const s of [-1, 1]) hpart(p.face, cylGeo(12), '#ff6fae', s * .38, .3, 0, .12, .07, .12, 0, Math.PI / 2); break;
    case 'a_bow': hpart(p.body, coneGeo(6), '#e63946', .1, .43, .28, .1, .14, .06, 0, Math.PI / 2); hpart(p.body, coneGeo(6), '#e63946', -.1, .43, .28, .1, .14, .06, 0, -Math.PI / 2); hpart(p.body, sphereGeo(6), '#b02030', 0, .43, .3, .04); break;
    case 'a_scarf': hpart(p.back, torusGeo(.3, .09), '#e63946', 0, .44, 0, 1, 1, 1, Math.PI / 2); hpart(p.back, roundedBox(.16, .4, .06, .03, 1), '#e63946', .15, .28, .3, 1); break;
    case 'a_pack': hpart(p.back, roundedBox(.55, .6, .32, .1, 1), '#ff8a1f', 0, .05, -.45, 1); hpart(p.back, BX, '#ffffff', 0, .1, -.62, .3, .08, .02); break;
    case 'a_cape': { const c = new T.Mesh(new T.PlaneGeometry(.8, 1.1, 1, 4), M({ color: '#e63946', side: T.DoubleSide })); c.name = 'cape'; c.geometry.translate(0, -.55, 0); c.position.set(0, .45, -.38); c.rotation.x = .15; p.back.add(c); break; }
  }
}
// pose the rig: st = { speed, grounded, carry, drive, vy, sprint }
function animRig(rig, st, dt) {
  const p = rig.p; rig.t += dt;
  const sp = st.speed || 0, k = clamp(sp / 6, 0, 1);
  rig.phase += dt * (3 + sp * 1.55);
  const s = Math.sin(rig.phase), c = Math.cos(rig.phase);
  let legA = s * .85 * k, armA = -s * .75 * k, armZ = .12, bob = Math.abs(c) * .08 * k, lean = k * (st.sprint ? .22 : .1);
  let armXL = armA, armXR = -armA;
  if (!st.grounded && !st.drive) { legA = .5; armZ = 1.1 + Math.sin(rig.t * 14) * .2; armXL = armXR = -.3; bob = 0; }
  if (st.drive) { legA = 0; armZ = .15; armXL = armXR = -1.05 + Math.sin(rig.t * 3) * .05; bob = 0; lean = 0; }
  if (st.carry) { armXL = armXR = -1.45 + bob * .5; armZ = .28; }
  if (st.fly) { armXL = armXR = -3; armZ = .1; legA = .35; bob = 0; lean = .9; }
  if (rig.dance > 0) { rig.dance -= dt; armXL = -2.6 + Math.sin(rig.t * 10) * .6; armXR = -2.6 - Math.sin(rig.t * 10) * .6; armZ = .6; bob = Math.abs(Math.sin(rig.t * 10)) * .2; legA = Math.sin(rig.t * 10) * .4; }
  if (rig.wave > 0) { rig.wave -= dt; armXR = -2.7; p.armR.rotation.z = -.4 + Math.sin(rig.t * 12) * .45; }
  if (rig.cheer > 0) { rig.cheer -= dt; armXL = armXR = -2.9; armZ = .5; bob = Math.abs(Math.sin(rig.t * 9)) * .35; }
  const f = 1 - Math.exp(-14 * dt);
  p.legL.rotation.x = lerp(p.legL.rotation.x, st.drive ? -1.45 : legA, f);
  p.legR.rotation.x = lerp(p.legR.rotation.x, st.drive ? -1.45 : -legA, f);
  p.legL.rotation.z = lerp(p.legL.rotation.z, st.drive ? .2 : 0, f); p.legR.rotation.z = lerp(p.legR.rotation.z, st.drive ? -.2 : 0, f);
  p.armL.rotation.x = lerp(p.armL.rotation.x, armXL, f);
  p.armR.rotation.x = lerp(p.armR.rotation.x, armXR, f);
  p.armL.rotation.z = lerp(p.armL.rotation.z, armZ, f);
  if (rig.wave <= 0) p.armR.rotation.z = lerp(p.armR.rotation.z, -armZ, f);
  rig.squash = damp(rig.squash, 0, 9, dt);
  const breathe = Math.sin(rig.t * 2.2) * .015;
  p.body.scale.set(1 + rig.squash * .25, 1.02 * (1 - rig.squash * .3 + breathe), .92 * (1 + rig.squash * .25));
  p.body.position.y = lerp(p.body.position.y, (st.drive ? .78 : .98) + bob - rig.squash * .2, f);
  p.body.rotation.x = lerp(p.body.rotation.x, lean, f);
  p.head.position.y = p.body.position.y + .49 + (st.drive ? 0 : 0);
  p.head.position.z = Math.sin(p.body.rotation.x) * .5;
  p.head.rotation.y = lerp(p.head.rotation.y, st.look || Math.sin(rig.t * .4) * .25 * (1 - k), f * .3);
  p.armL.position.y = p.armR.position.y = p.body.position.y + .32;
  p.legL.position.y = p.legR.position.y = st.drive ? .62 : .52;
  if (p.mouthO) { const open = !!((!st.grounded && !st.drive) || rig.cheer > 0 || st.open); p.mouth.visible = !open; p.mouthO.visible = open; p.mouth.rotation.z = st.sad ? 0 : Math.PI; p.mouth.position.y = st.sad ? .13 : .2; }
  rig.blink -= dt; p.eyes.scale.y = rig.blink < .12 ? .15 : 1; if (rig.blink < 0) rig.blink = rand(1.5, 4.5);
  if (rig.prop) rig.prop.rotation.y += dt * (6 + sp * 3);
  if (rig.cape) rig.cape.rotation.x = .15 + k * .9 + Math.sin(rig.t * 8) * .08 * (k + .2);
}
// a pool of extra rigs for customers, ragdolled pedestrians and remote players
const RIGPOOL = [];
function getRig(look) { const r = RIGPOOL.pop() || makeRig(look); setLook(r, look); r.root.visible = true; G.scene.add(r.root); resetPose(r); return r; }
function freeRig(r) { if (!r) return; G.scene.remove(r.root); r.root.visible = false; RIGPOOL.push(r); }
function resetPose(r) { for (const k of ['armL', 'armR', 'legL', 'legR', 'head']) r.p[k].quaternion.identity(); r.p.body.quaternion.identity(); r.root.quaternion.identity(); r.p.armL.position.set(.42, 1.3, 0); r.p.armR.position.set(-.42, 1.3, 0); r.p.legL.position.set(.18, .52, 0); r.p.legR.position.set(-.18, .52, 0); r.p.head.position.set(0, 1.47, 0); r.p.body.position.set(0, .98, 0); }
const randomLook = r => ({ o: pick(COSMETICS.filter(c => c.t === 'outfit')).id, h: pick(['h_cap', 'h_none', 'h_none', 'h_beanie', 'h_cowboy', 'h_party', 'h_top', 'h_chef', 'h_hard']), a: pick(['a_none', 'a_none', 'a_shades', 'a_stache', 'a_bow', 'a_scarf']), sk: randi(0, 5) });
