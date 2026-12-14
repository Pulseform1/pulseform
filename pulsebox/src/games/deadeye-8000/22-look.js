/* ---------- level looks: every level gets its own palette, layout, terrain, landmarks and sky ----------
   makeLook(L) is picked from the level's seed, so a level always looks the same, and two levels in the same world rarely look alike:
   - a mood (palette): shifts every colour of the world as it is built (autumn trees, cherry blossom, pastel, dusk...)
   - a layout variant: a different build of the world's scenery (city: towers, suburb or future city ...)
   - terrain: hills, mesas, peaks, a river or a lake around the field (never in the firing lanes)
   - one to three landmarks from a big pool (ferris wheel, lighthouse, castle, rocket, giant robot statue ...)
   - cartoon clouds, a moon at night, and black outlines on the scenery */
const LOOK = { on: false, mood: null, v: 0, terrain: 'flat', marks: [], clouds: 0, outline: false, tc: new Map() };
const MOODS = {
  classic: { h: 0, s: 1.2, l: .03, leaf: null, sky: 0 },
  sunny: { h: .02, s: 1.35, l: .06, leaf: .3, sky: -.02 },
  autumn: { h: .02, s: 1.3, l: .02, leaf: .06, sky: .0, warm: 1 },
  blossom: { h: -.03, s: 1.15, l: .07, leaf: .93, sky: .04 },
  pastel: { h: .0, s: .85, l: .12, leaf: .4, sky: .02 },
  golden: { h: -.035, s: 1.3, l: .03, leaf: .14, sky: -.06, warm: 1 },
  mint: { h: -.08, s: 1.15, l: .06, leaf: .44, sky: -.05 },
  lavender: { h: .05, s: 1.1, l: .06, leaf: .78, sky: .08 },
  candy: { h: -.06, s: 1.35, l: .07, leaf: .52, sky: .1 },
  dusk: { h: .04, s: 1.1, l: -.03, leaf: .36, sky: .12 },
  toxic: { h: -.15, s: 1.4, l: .02, leaf: .25, sky: -.18 },
  ember: { h: -.06, s: 1.3, l: 0, leaf: .03, sky: -.08, warm: 1 },
  ice: { h: .05, s: .9, l: .1, leaf: .5, sky: .02 },
  cyber: { h: .3, s: 1.3, l: .02, leaf: .55, sky: .25 },
};
const WORLD_LOOK = {
  city: { moods: ['classic', 'sunny', 'autumn', 'blossom', 'pastel', 'golden', 'candy', 'dusk'], v: 3, terrain: ['flat', 'hills', 'river', 'flat'], marks: ['ferris', 'blimp', 'statue', 'radio', 'balloons', 'rainbow', 'rocket', 'lighthouse'] },
  snow: { moods: ['classic', 'ice', 'lavender', 'golden', 'mint', 'dusk'], v: 3, terrain: ['peaks', 'hills', 'lake', 'peaks'], marks: ['castle', 'radio', 'balloons', 'rainbow', 'windmill', 'lighthouse', 'statue'] },
  desert: { moods: ['classic', 'golden', 'ember', 'pastel', 'candy', 'dusk'], v: 3, terrain: ['mesas', 'flat', 'hills', 'mesas'], marks: ['pyramid', 'dish', 'rocket', 'balloons', 'statue', 'blimp', 'windmill'] },
  tropic: { moods: ['classic', 'sunny', 'mint', 'candy', 'golden', 'blossom'], v: 3, terrain: ['flat', 'hills', 'flat'], marks: ['lighthouse', 'volcanoBg', 'balloons', 'rainbow', 'ferris', 'blimp', 'statue'] },
  factory: { moods: ['classic', 'ember', 'toxic', 'golden', 'dusk', 'sunny'], v: 3, terrain: ['flat', 'river', 'hills'], marks: ['radio', 'blimp', 'rocket', 'statue', 'dish', 'ferris'] },
  neon: { moods: ['classic', 'cyber', 'candy', 'toxic', 'lavender'], v: 3, terrain: ['flat'], marks: ['billboard', 'ringTower', 'blimp', 'ferris', 'statue'] },
  forest: { moods: ['classic', 'autumn', 'blossom', 'sunny', 'golden', 'mint', 'lavender'], v: 3, terrain: ['hills', 'peaks', 'river', 'lake'], marks: ['castle', 'bigTree', 'waterfall', 'windmill', 'balloons', 'rainbow', 'radio'] },
  lab: { moods: ['classic', 'toxic', 'cyber', 'ember', 'ice'], v: 3, terrain: ['flat'], marks: ['reactor', 'fans'] },
  space: { moods: ['classic', 'cyber', 'lavender', 'ember', 'mint'], v: 1, terrain: ['flat', 'mesas'], marks: ['planet', 'satellites', 'rocket', 'dish'] },
  volcano: { moods: ['classic', 'ember', 'toxic', 'dusk'], v: 1, terrain: ['mesas', 'peaks'], marks: ['lavaFount', 'spires', 'statue', 'radio'] },
  sky: { moods: ['classic', 'blossom', 'pastel', 'golden', 'candy', 'lavender'], v: 1, terrain: ['flat'], marks: ['balloons', 'rainbow', 'castle', 'bigTree', 'windmill', 'blimp'] },
  ocean: { moods: ['classic', 'mint', 'cyber', 'lavender', 'toxic'], v: 1, terrain: ['flat', 'hills'], marks: ['whale', 'jelly', 'sub'] },
};
function makeLook(L, W) {
  const r = rng(L.seed ^ 0xc0ffee), wl = WORLD_LOOK[W.props] || WORLD_LOOK.city, early = L.n > 0 && L.n <= 3;
  LOOK.mood = MOODS[early ? 'classic' : r.pick(wl.moods)]; LOOK.mood.id = LOOK.mood.id || Object.keys(MOODS).find(k => MOODS[k] === LOOK.mood);
  LOOK.v = early ? 0 : r.i(0, wl.v - 1);
  LOOK.terrain = early ? wl.terrain[0] : r.pick(wl.terrain);
  const n = W.indoor ? r.i(1, 2) : G.q.props < .6 ? r.i(1, 2) : r.i(2, 3);
  LOOK.marks = r.shuffle(wl.marks.slice()).slice(0, n);
  LOOK.clouds = W.indoor || W.space || W.props === 'neon' ? 0 : r.pick([0, 4, 7, 10, 14]);
  LOOK.outline = G.q.props >= .6;
  LOOK.r = r;
}
// shift one colour by the level's mood (greys stay grey; greens become the mood's leaf colour)
function tintCol(col) {
  const md = LOOK.mood; if (!md || col == null) return col;
  const key = md.id + col; if (LOOK.tc.has(key)) return LOOK.tc.get(key);
  const c = new THREE.Color(col), hsl = {}; c.getHSL(hsl);
  let { h, s, l } = hsl;
  if (s < .08) { l = cl(l + md.l * .3, 0, .97); if (md.warm) { h = .08; s = .06; } }
  else if (md.leaf !== null && h > .18 && h < .46 && s > .15) { h = (md.leaf + (h - .3) * .4 + 1) % 1; s = cl(s * md.s + .08, 0, 1); l = cl(l + md.l * .5, .12, .8); }
  else { h = (h + md.h + 1) % 1; s = cl(s * md.s, 0, 1); l = cl(l + md.l * .5, .03, .9); }
  const out = '#' + c.setHSL(h, s, l).getHexString(); LOOK.tc.set(key, out); return out;
}
function tintSky(col) { const md = LOOK.mood; if (!md || !md.sky) return col; const c = new THREE.Color(col), hsl = {}; c.getHSL(hsl); return '#' + c.setHSL((hsl.h + md.sky + 1) % 1, cl(hsl.s * 1.1, 0, 1), hsl.l).getHexString(); }
/* ---------- outlines: a dark back-face shell around each solid part, the classic cartoon edge ---------- */
let OUTLINE_MAT = null;
function outlineObj(root, k = 1.06) {
  if (!OUTLINE_MAT) OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: '#141821', side: THREE.BackSide });
  const list = []; root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.ol && o.material && o.material.isMeshToonMaterial && !o.material.transparent && !(o.material.emissiveIntensity > .6 && o.material.emissive && o.material.emissive.getHex())) list.push(o); });
  for (const o of list) { const sh = new THREE.Mesh(o.geometry, OUTLINE_MAT); sh.scale.setScalar(k); sh.userData.ol = 1; sh.castShadow = false; sh.raycast = () => {}; o.add(sh); }
}
function outlineInst(im, list, g, k = 1.05) {
  if (!OUTLINE_MAT) OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: '#141821', side: THREE.BackSide });
  const o = new THREE.InstancedMesh(geo(g), OUTLINE_MAT, list.length), d = new THREE.Object3D();
  list.forEach((q, i) => { d.position.set(q[0], q[1], q[2]); d.scale.set(q[3] * k + .12, q[4] * k + .12, q[5] * k + .12); d.rotation.set(q[8] || 0, q[6] || 0, q[9] || 0); d.updateMatrix(); o.setMatrixAt(i, d.matrix); });
  o.castShadow = false; return o;
}
/* ---------- where scenery may stand: behind the field or out at the sides, never in a firing lane ---------- */
function markSpot(L, r, slot) {
  if (slot === 'back') { const a = r.r(-.55, .55), d = Math.min(560, L.dist[1] + r.r(130, 260)); return [Math.sin(a) * d, -Math.cos(a) * d, d]; }
  const sd = r.chance(.5) ? -1 : 1, a = sd * r.r(1.12, 1.35), d = r.r(150, 320); return [Math.sin(a) * d, -Math.cos(a) * d, d];
}
const grp = (x, y, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); G.world.add(g); return g; };
const BRIGHT = ['#ff5a6a', '#ffb020', '#ffe14a', '#5ad87a', '#4dc3ff', '#9b7bff', '#ff7ad8'];
const MARKS = {
  ferris(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1, 1.4)); g.rotation.y = Math.atan2(-x, -z) + PI;
    for (const s of [-1, 1]) { g.add(M('box', '#e8eef5', -14, 22, s * 3, 2, 48, 2, 0, 0, -.32)); g.add(M('box', '#e8eef5', 14, 22, s * 3, 2, 48, 2, 0, 0, .32)); }
    const w = new THREE.Group(); w.position.y = 44; g.add(w); w.add(M('tor', '#ff5a6a', 0, 0, 0, 72, 72, 30)); w.add(M('tor', '#ffe14a', 0, 0, 0, 40, 40, 20));
    const cabs = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; w.add(M('box', '#e8eef5', Math.cos(a) * 18, Math.sin(a) * 18, 0, 1, 36, 1, 0, 0, a + PI / 2)); const c = M('box', BRIGHT[i % BRIGHT.length], Math.cos(a) * 36, Math.sin(a) * 36, 0, 4, 4.5, 4); w.add(c); cabs.push(c); }
    anim(w, (o, t, dt) => { o.rotation.z += dt * .12; cabs.forEach(c => c.rotation.z = -o.rotation.z); }); },
  windmill(L, r) { const [x, z] = markSpot(L, r, r.chance(.5) ? 'side' : 'back'), g = grp(x, 0, z, r.r(1, 1.5)); g.rotation.y = Math.atan2(-x, -z) + PI;
    g.add(M('cyl8', '#f4e8d0', 0, 15, 0, 14, 30, 14)); g.add(M('cyl8', '#f4e8d0', 0, 15, 0, 10, 30, 10)); g.add(M('cone6', '#c84838', 0, 34, 0, 16, 10, 16)); g.add(M('box', '#6a4a30', 0, 4, 6.6, 4, 7, .5));
    const b = new THREE.Group(); b.position.set(0, 29, 8); g.add(b); for (let k = 0; k < 4; k++) { const bl = new THREE.Group(); bl.rotation.z = k * PI / 2; bl.add(M('box', '#8a6040', 0, 11, 0, 1, 22, .6)); bl.add(M('box', '#fff6e0', 2.2, 12, 0, 4, 18, .3)); b.add(bl); }
    anim(b, (o, t, dt) => o.rotation.z += dt * .7); },
  balloons(L, r) { const n = r.i(3, 6); for (let i = 0; i < n; i++) { const [x, z] = markSpot(L, r, 'back'), y = r.r(40, 110), s = r.r(.9, 1.6), g = grp(x, y, z, s), c1 = r.pick(BRIGHT), c2 = r.pick(BRIGHT);
    g.add(M('sph', c1, 0, 0, 0, 14, 16, 14)); g.add(M('sph', c2, 0, 0, 0, 14.4, 6, 14.4)); g.add(M('cone', c1, 0, -9.5, 0, 9, 7, 9, PI)); g.add(M('box', '#8a6040', 0, -15, 0, 3, 2.4, 3));
    const ph = r.r(0, 6); anim(g, (o, t) => { o.position.y = y + Math.sin(t * .3 + ph) * 4; o.position.x = x + Math.sin(t * .05 + ph) * 20; }); } },
  blimp(L, r) { const y = r.r(70, 120), z = -r.r(260, 480), s = r.r(1, 1.4), g = grp(0, y, z, s), c = r.pick(BRIGHT);
    g.add(M('sph', '#e8eef5', 0, 0, 0, 44, 13, 13)); g.add(M('sph', c, 0, 0, 0, 44.5, 4, 13.3)); g.add(M('box', '#3a414d', 0, -7.5, 0, 9, 3, 4));
    for (const [ry, rz] of [[0, 0], [0, PI / 2]]) g.add(M('box', c, -20, 0, 0, 7, 9, .6, rz, ry));
    const ph = r.r(0, 6); anim(g, (o, t) => { o.position.x = Math.sin(t * .02 + ph) * 380; o.rotation.y = Math.cos(t * .02 + ph) > 0 ? 0 : PI; }); },
  statue(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1.4, 2.2)), c = r.pick(['#4dc3ff', '#ffb020', '#ff5a6a', '#9aa4b8', '#5ad87a']); g.rotation.y = Math.atan2(-x, -z) + PI;
    g.add(M('box', '#c8c0b0', 0, 3, 0, 18, 6, 14)); for (const s of [-1, 1]) g.add(M('box', c, s * 3, 12, 0, 4, 12, 4)); g.add(M('box', c, 0, 24, 0, 12, 12, 7)); g.add(M('box', '#ffe14a', 0, 25, 3.6, 5, 3, .5));
    g.add(M('box', c, 0, 34, 0, 8, 7, 7)); g.add(M('sph', glowMat('#37f0ff', 1.6), -2, 34.5, 3.6, 2, 2, 1)); g.add(M('sph', glowMat('#37f0ff', 1.6), 2, 34.5, 3.6, 2, 2, 1)); g.add(M('cyl8', '#3a414d', 0, 39.5, 0, .5, 4, .5)); g.add(M('sph', glowMat('#ff5a6a', 2), 0, 41.8, 0, 1.6, 1.6, 1.6));
    g.add(M('box', c, -8, 25, 0, 4, 12, 4)); const arm = new THREE.Group(); arm.position.set(8, 29, 0); arm.add(M('box', c, 0, 5, 0, 4, 12, 4)); g.add(arm); anim(arm, (o, t) => o.rotation.z = -.4 + Math.sin(t * 1.2) * .45); },
  radio(L, r) { const [x, z] = markSpot(L, r, r.chance(.5) ? 'side' : 'back'), h = r.r(80, 130), g = grp(x, 0, z);
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(M('cyl8', i % 2 ? '#ff5a3a' : '#f4f4f4', Math.cos(a) * 2.5, h / 2, Math.sin(a) * 2.5, .7, h, .7)); }
    for (let y = 8; y < h; y += 8) g.add(M('tor', (y / 8) % 2 ? '#ff5a3a' : '#f4f4f4', 0, y, 0, 6, 6, 4, PI / 2));
    g.add(anim(M('sph', glowMat('#ff3b3b', 3), 0, h + 1.5, 0, 3, 3, 3), (o, t) => o.visible = Math.sin(t * 3) > 0)); },
  rainbow(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, -10, z - 60, r.r(1, 1.6)); g.rotation.y = Math.atan2(-x, -z) + PI;
    ['#ff4a4a', '#ff9a2a', '#ffe14a', '#5ad87a', '#4dc3ff', '#9b7bff'].forEach((c, i) => g.add(M(new THREE.TorusGeometry(120 - i * 5, 2.6, 6, 48, PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55, depthWrite: false, fog: false }), 0, 0, 0))); },
  rocket(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1, 1.5));
    g.add(M('cyl8', '#8a94a3', 0, 1.5, 0, 26, 3, 26)); g.add(M('cyl', '#f4f4f4', 0, 28, 0, 8, 44, 8)); g.add(M('cyl', '#ff5a3a', 0, 22, 0, 8.2, 6, 8.2)); g.add(M('cone', '#ff5a3a', 0, 56, 0, 8, 12, 8)); g.add(M('cyl', glowMat('#4dc3ff', 1.2), 0, 40, 4, 3, .6, 3, PI / 2));
    for (let k = 0; k < 4; k++) g.add(M('box', '#ff5a3a', Math.cos(k * PI / 2) * 5, 9, Math.sin(k * PI / 2) * 5, k % 2 ? .8 : 5, 12, k % 2 ? 5 : .8));
    g.add(M('box', '#ffb020', 14, 30, 0, 3, 60, 3)); for (let y = 10; y < 60; y += 12) g.add(M('box', '#ffb020', 9, y, 0, 8, 1, 1)); },
  lighthouse(L, r) { const [x, z] = markSpot(L, r, r.chance(.5) ? 'side' : 'back'), g = grp(x, 0, z, r.r(1, 1.4));
    g.add(M('cyl8', '#8a8478', 0, 3, 0, 22, 6, 22)); for (let i = 0; i < 6; i++) g.add(M('cyl', i % 2 ? '#ff4a4a' : '#ffffff', 0, 9 + i * 7, 0, 10 - i * .6, 7, 10 - i * .6));
    g.add(M('cyl8', '#3a414d', 0, 52, 0, 9, 1.5, 9)); g.add(M('cyl8', glowMat('#ffe9a0', 2.2), 0, 55.5, 0, 5, 5, 5)); g.add(M('cone6', '#ff4a4a', 0, 61, 0, 8, 6, 8));
    const beam = M('cone', new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .18, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, 55.5, 0, 14, 120, 14);
    const piv = new THREE.Group(); piv.position.y = 55.5; beam.position.set(0, 0, 60); beam.rotation.x = PI / 2; piv.add(beam); g.add(piv); anim(piv, (o, t, dt) => o.rotation.y += dt * .8); },
  castle(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1, 1.5)), wc = '#c8c0b0', rc = r.pick(['#4a6ad8', '#c84848', '#7a5ad8', '#3a9a5a']); g.rotation.y = Math.atan2(-x, -z) + PI;
    g.add(M('box', wc, 0, 9, 0, 50, 18, 6)); g.add(M('box', '#5a4030', 0, 6, 3.2, 8, 12, .5));
    for (let i = -6; i <= 6; i++) g.add(M('box', wc, i * 4, 19, 0, 2.2, 2.4, 6.4));
    for (const s of [-1, 1]) { g.add(M('cyl8', wc, s * 26, 14, 0, 11, 28, 11)); g.add(M('cone6', rc, s * 26, 34, 0, 13, 12, 13)); g.add(M('box', r.pick(BRIGHT), s * 26 + 2, 44, 0, 4, 2.5, .2)); g.add(M('cyl8', '#3a414d', s * 26, 41, 0, .4, 6, .4)); }
    g.add(M('cyl8', wc, 0, 24, -8, 14, 48, 14)); g.add(M('cone6', rc, 0, 54, -8, 17, 14, 17)); },
  bigTree(L, r) { const [x, z] = markSpot(L, r, r.chance(.5) ? 'side' : 'back'), g = grp(x, 0, z, r.r(1.3, 2));
    g.add(M('cyl8', '#7a5034', 0, 20, 0, 9, 40, 9)); g.add(M('cyl8', '#7a5034', 5, 32, 0, 3, 18, 3, 0, 0, -.6));
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; g.add(M('sph', ['#4aa04a', '#3a9040', '#5ab45a'][i % 3], Math.cos(a) * 14, 46 + (i % 2) * 6, Math.sin(a) * 14, 22, 18, 22)); } g.add(M('sph', '#5ab45a', 0, 58, 0, 26, 20, 26)); },
  waterfall(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1, 1.4)); g.rotation.y = Math.atan2(-x, -z) + PI;
    g.add(M('box', '#8a7a68', 0, 30, -10, 120, 60, 30)); g.add(M('box', '#5aa04a', 0, 61, -10, 122, 3, 32));
    const wm = new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: .85 }); const fall = M('box', wm, 0, 30, 5.5, 18, 60, 1); g.add(fall);
    for (let i = 0; i < 6; i++) g.add(anim(M('sphLo', '#ffffff', 0, 0, 0, 1, 1, 1), (o, t) => { const u = (t * .5 + i / 6) % 1; o.position.set(Math.sin(i * 2) * 8, u * 6, 8 + u * 4); o.scale.setScalar(4 + u * 6); }));
    g.add(M('cyl8', '#4ab4e0', 0, .3, 14, 40, .5, 18)); },
  pyramid(L, r) { for (let i = 0; i < r.i(2, 3); i++) { const [x, z] = markSpot(L, r, 'back'), s = r.r(50, 110), g = grp(x, 0, z); g.add(M('cone4', '#e8c47a', 0, s / 2, 0, s * 1.5, s, s * 1.5)); g.add(M('cone4', '#fff0b0', 0, s * .92, 0, s * .24, s * .16, s * .24)); } },
  dish(L, r) { const [x, z] = markSpot(L, r, r.chance(.5) ? 'side' : 'back'), g = grp(x, 0, z, r.r(1.2, 1.8)); g.add(M('cyl8', '#c8ccd4', 0, 8, 0, 6, 16, 6));
    const d = new THREE.Group(); d.position.y = 18; g.add(d); d.add(M('sph', mat('#f4f4f4', { side: THREE.DoubleSide }), 0, 0, 0, 30, 9, 30, PI / 2.6)); d.add(M('cyl8', '#3a414d', 0, 4, 6, .6, 14, .6, -.6)); anim(d, (o, t) => o.rotation.y = t * .15); },
  volcanoBg(L, r) { const x = r.r(-300, 300), z = -r.r(480, 600), g = grp(x, 0, z, r.r(1, 1.4)); g.add(M('cone6', '#6a5a4a', 0, 70, 0, 260, 140, 220)); g.add(M('cone6', '#4aa04a', 0, 20, 0, 280, 40, 240)); g.add(M('cyl8', glowMat('#ff7a2a', 2), 0, 138, 0, 30, 4, 26));
    for (let k = 0; k < 4; k++) g.add(anim(M('sphLo', mat('#c8c0b8', { transparent: true, opacity: .6, depthWrite: false }), 0, 0, 0, 1, 1, 1), (o, t) => { const u = (t * .06 + k / 4) % 1; o.position.set(u * 40, 140 + u * 90, 0); o.scale.setScalar(16 + u * 40); o.material.opacity = .6 * (1 - u); })); },
  billboard(L, r) { for (let i = 0; i < 2; i++) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1, 1.5)); g.rotation.y = Math.atan2(-x, -z) + PI; g.add(M('box', '#20182e', 0, 30, -1, 4, 60, 4));
    const sc = M('box', glowMat('#ff3df0', 1.8), 0, 60, 0, 60, 30, 1); g.add(sc); const cols = ['#ff3df0', '#37f0ff', '#ffe14a', '#7a5aff'].map(c => new THREE.Color(c)); anim(sc, (o, t) => { const c = cols[Math.floor(t * .5 + i) % 4]; o.material.emissive.copy(c); o.material.color.copy(c); }); } },
  ringTower(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z, r.r(1, 1.4)); g.add(M('cyl8', '#20182e', 0, 50, 0, 5, 100, 5));
    for (let i = 0; i < 5; i++) { const rg = M('tor', glowMat(['#37f0ff', '#ff3df0', '#ffe14a'][i % 3], 2), 0, 20 + i * 18, 0, 30 - i * 3, 30 - i * 3, 14, PI / 2); g.add(anim(rg, (o, t) => o.rotation.y = Math.sin(t + i) * .4)); } },
  reactor(L, r) { const len = L.dist[1] + 120, g = grp(0, 0, -len + 20); g.add(M('cyl8', '#3a4a5a', 0, 3, 0, 40, 6, 40)); g.add(M('cyl', glowMat(r.pick(['#37f0ff', '#5aff9a', '#ff7a2a']), 1.6), 0, 26, 0, 10, 44, 10));
    for (let i = 0; i < 4; i++) g.add(anim(M('tor', '#8a94a3', 0, 10 + i * 11, 0, 22, 22, 16, PI / 2), (o, t) => o.rotation.z = t * (i % 2 ? .6 : -.6))); },
  fans(L, r) { const len = L.dist[1] + 120, wid = L.dist[1] * 1.2 + 40; for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const g = grp(s * (wid / 2 - 2), 30, -len * (.35 + k * .35)); g.rotation.y = s * PI / 2; g.add(M('tor', '#5a6a7a', 0, 0, 0, 22, 22, 24));
    const b = new THREE.Group(); g.add(b); for (let i = 0; i < 4; i++) b.add(M('box', '#8a94a3', 0, 0, 0, 3, 18, .6, 0, 0, i * PI / 2).translateY(5)); anim(b, (o, t, dt) => o.rotation.z += dt * 3); } },
  planet(L, r) { const x = r.r(-500, 500), y = r.r(180, 320), z = -r.r(900, 1200), g = grp(x, y, z), c = r.pick(['#ff9a5a', '#c87aff', '#5ad8a8', '#ffd060']); g.add(M('sph', mat(c, { fog: false }), 0, 0, 0, 260, 260, 260));
    g.add(M(new THREE.RingGeometry(170, 250, 48), new THREE.MeshBasicMaterial({ color: '#e8d8b8', side: THREE.DoubleSide, transparent: true, opacity: .7, fog: false }), 0, 0, 0, 1, 1, 1, PI / 2.3, .3)); },
  satellites(L, r) { for (let i = 0; i < 4; i++) { const g = grp(0, 0, 0, r.r(2, 3)); g.add(M('box', '#c8ccd4', 0, 0, 0, 3, 3, 4)); g.add(M('box', '#2a4a9a', 5, 0, 0, 6, .2, 3)); g.add(M('box', '#2a4a9a', -5, 0, 0, 6, .2, 3)); const ph = r.r(0, 6), rad = r.r(200, 360), y = r.r(60, 160);
    anim(g, (o, t) => { const a = t * .04 + ph; o.position.set(Math.cos(a) * rad, y, -400 + Math.sin(a) * 160); o.rotation.y = -a; o.rotation.z = t * .2; }); } },
  lavaFount(L, r) { const [x, z] = markSpot(L, r, 'back'), g = grp(x, 0, z); g.add(M('cone6', '#3a2420', 0, 14, 0, 50, 28, 50)); g.add(M('cyl8', glowMat('#ff6a1a', 2.4), 0, 28, 0, 14, 1, 14));
    for (let i = 0; i < 10; i++) g.add(anim(M('sphLo', glowMat('#ffb020', 2.6), 0, 0, 0, 3, 3, 3), (o, t) => { const u = (t * .45 + i / 10) % 1, a = i * 2.4; o.position.set(Math.cos(a) * u * 16, 28 + u * 50 - u * u * 50, Math.sin(a) * u * 16); })); },
  spires(L, r) { for (let i = 0; i < r.i(5, 9); i++) { const [x, z] = markSpot(L, r, r.chance(.5) ? 'side' : 'back'), h = r.r(40, 110); G.world.add(M('cone6', '#2a1e2a', x, h / 2, z, r.r(10, 22), h, r.r(10, 22), 0, r.r(0, 3))); G.world.add(M('cone6', glowMat('#ff5a1f', 1.2), x, h * .2, z, r.r(12, 24), 3, r.r(12, 24))); } },
  whale(L, r) { const g = grp(0, 0, 0, r.r(1, 1.5)), c = r.pick(['#3a6a9a', '#5a7ab0', '#4a5a8a']); g.add(M('sph', c, 0, 0, 0, 60, 20, 22)); g.add(M('sph', '#e8eef5', 0, -5, 0, 52, 10, 18)); g.add(M('box', c, -32, 2, 0, 12, 2, 20, 0, 0, .3));
    for (const s of [-1, 1]) g.add(M('box', c, 6, -6, s * 12, 12, 1.5, 6, 0, s * .4)); g.add(M('sph', '#14182a', 22, 2, 10.5, 2, 2, 1)); g.add(M('sph', '#14182a', 22, 2, -10.5, 2, 2, 1));
    const ph = r.r(0, 6), rad = r.r(240, 320), y = r.r(70, 120); anim(g, (o, t) => { const a = t * .05 + ph; o.position.set(Math.cos(a) * rad, y + Math.sin(t * .4) * 6, -250 + Math.sin(a) * 140); o.rotation.y = -a - PI / 2; }); },
  jelly(L, r) { for (let i = 0; i < 8; i++) { const [x, z] = markSpot(L, r, 'back'), y = r.r(30, 90), c = r.pick(['#ff7ad8', '#9b7bff', '#37f0ff']), g = grp(x, y, z, r.r(2, 4));
    g.add(M('sph', mat(c, { transparent: true, opacity: .55, emissive: new THREE.Color(c), emissiveIntensity: .7 }), 0, 0, 0, 6, 4, 6)); for (let k = 0; k < 4; k++) g.add(M('cyl8', mat(c, { transparent: true, opacity: .45 }), Math.cos(k) * 1.5, -4, Math.sin(k) * 1.5, .3, 6, .3));
    const ph = r.r(0, 6); anim(g, (o, t) => o.position.y = y + Math.sin(t * .6 + ph) * 6); } },
  sub(L, r) { const g = grp(0, 0, 0, r.r(1.2, 1.8)); g.add(M('sph', '#ffd23f', 0, 0, 0, 30, 9, 9)); g.add(M('box', '#ffd23f', 2, 6, 0, 8, 6, 4)); g.add(M('cyl8', '#3a414d', 4, 11, 0, .5, 5, .5)); for (let k = -1; k <= 1; k++) g.add(M('cyl8', glowMat('#bff8ff', 1.2), k * 6, 0, 4.4, 2.4, .5, 2.4, PI / 2));
    const ph = r.r(0, 6), y = r.r(40, 80); anim(g, (o, t) => { o.position.set(Math.sin(t * .03 + ph) * 300, y, -300); o.rotation.y = Math.cos(t * .03 + ph) > 0 ? 0 : PI; }); },
};
/* ---------- terrain around the field ---------- */
function addTerrain(L, r, W) {
  const T = LOOK.terrain, gc = W.ground;
  const side = (n, minD, maxD, f) => { for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, a = sd * r.r(1.1, 1.45), d = r.r(minD, maxD); f(Math.sin(a) * d, -Math.cos(a) * d, d); } };
  const back = (n, minD, maxD, f) => { for (let i = 0; i < n; i++) { const a = r.r(-1.2, 1.2), d = Math.max(minD, L.dist[1] + r.r(minD * .5, maxD - minD * .5)); f(Math.sin(a) * d, -Math.cos(a) * d, d); } };
  if (T === 'hills') { const h = []; const add = (x, z, d) => h.push([x, -r.r(10, 30), z, r.r(90, 200), r.r(40, 90) + d * .05, r.r(80, 180), r.r(0, 3), mixCol(gc, r.chance(.5) ? '#ffffff' : '#000000', r.r(.05, .18))]);
    back(12, 240, 620, add); side(8, 210, 380, (x, z, d) => h.push([x, -r.r(10, 20), z, r.r(60, 110), r.r(30, 60), r.r(60, 110), r.r(0, 3), mixCol(gc, '#ffffff', r.r(.05, .18))])); G.world.add(inst('sphMd', '#ffffff', h, false)); }
  if (T === 'mesas') { const m = []; const add = (x, z) => { const hh = r.r(30, 90), w = r.r(40, 110); m.push([x, hh / 2, z, w, hh, w * r.r(.6, 1.2), r.r(0, 3), mixCol(gc, '#b85a3a', .35)]); m.push([x, hh + 3, z, w * .98, 6, w * .98 * r.r(.6, 1.2), r.r(0, 3), mixCol(gc, '#ffffff', .25)]); };
    back(10, 240, 600, add); side(6, 220, 360, (x, z) => { const hh = r.r(25, 60), w = r.r(30, 70); m.push([x, hh / 2, z, w, hh, w, r.r(0, 3), mixCol(gc, '#b85a3a', .35)]); }); G.world.add(inst('cyl8', '#ffffff', m, false)); }
  if (T === 'peaks') { const p = []; back(14, 380, 900, (x, z) => { const hh = r.r(160, 360), w = r.r(150, 300); p.push([x, hh / 2, z, w, hh, w, r.r(0, 3), mixCol(gc, '#5a6a8a', W.props === 'snow' ? .62 : .5)]); p.push([x, hh * .82, z, w * .37, hh * .37, w * .37, r.r(0, 3), '#ffffff']); });
    G.world.add(inst('cone6', '#ffffff', p, false)); }
  if (T === 'river' || T === 'lake') { const z = -(L.dist[1] + 45), wm = mat('#3ab0e8', { emissive: new THREE.Color('#0a3a5a'), emissiveIntensity: .5 });
    if (T === 'river') { G.world.add(M('box', wm, 0, .12, z, 3000, .2, 34)); for (const s of [-1, 1]) G.world.add(M('box', mixCol(gc, '#ffffff', .2), 0, .2, z + s * 18, 3000, .5, 3)); for (let i = 0; i < 18; i++) G.world.add(anim(M('box', '#ffffff', 0, .25, z, 6, .1, .6), (o, t) => { o.position.x = ((t * 8 + i * 170) % 3000) - 1500; o.position.z = z + Math.sin(i * 3) * 10; })); }
    else { G.world.add(M('cyl', wm, r.r(-80, 80), .12, z - 90, 260, .2, 160)); } }
}
function addClouds(L, r, W) {
  if (!LOOK.clouds) return; const cm = mat('#ffffff', { fog: false }), list = [];
  for (let i = 0; i < LOOK.clouds; i++) { const x = r.r(-900, 900), y = r.r(150, 300), z = -r.r(350, 1100), s = r.r(14, 30); for (let k = 0; k < 5; k++) list.push([x + (k - 2) * s * .9, y + (k % 2) * s * .35 - (k === 0 || k === 4 ? s * .25 : 0), z + r.r(-6, 6), s * (k === 2 ? 1.7 : 1.2), s * (k === 2 ? 1.4 : 1), s * 1.1]); }
  const im = inst('sphLo', cm, list, false); im.receiveShadow = false; G.world.add(anim(im, (o, t) => o.position.x = Math.sin(t * .01) * 60));
}
function addMoon(L, W) { if (L.time !== 'night' || W.indoor) return; G.world.add(M('sph', mat('#fff4d0', { fog: false, emissive: new THREE.Color('#fff0c0'), emissiveIntensity: .9 }), 380, 420, -1300, 120, 120, 120)); }
function decorateWorld(L, r, W) {
  addTerrain(L, r, W);
  for (const k of LOOK.marks) if (MARKS[k]) MARKS[k](L, r);
  addClouds(L, r, W); addMoon(L, W);
  const dr = rng(L.seed ^ 0xd2e55);   // its own random numbers, so the rest of the level's look is unchanged
  dressWorld(L, dr, W); addAtmos(L, dr, W);
}
/* ---------- set dressing: the zombie outbreak left its mark ----------
   wrecked cars, barricades, burning barrels, fences, debris and scorch marks, plus small ground cover (grass tufts, pebbles,
   snow lumps) so the field never reads as one flat colour. Every prop is one baked shape drawn as one instanced mesh, placed
   with propSpots (never in a firing lane), and only for looks: rounds pass through it and the sight-line check can remove it. */
const PROPS = {
  car: [['box', '#ffffff', 0, .72, 0, 4.3, .85, 1.9], ['box', '#2a3440', -.25, 1.3, 0, 2.2, .62, 1.66], ['box', '#ffffff', -.25, 1.64, 0, 2.3, .1, 1.72], ['box', '#1e2228', 0, .38, 0, 4.42, .3, 1.96],
    ['cyl8', '#1a1c20', 1.35, .38, .9, .76, .3, .76, PI / 2], ['cyl8', '#1a1c20', -1.35, .38, .9, .76, .3, .76, PI / 2], ['cyl8', '#1a1c20', 1.35, .38, -.9, .76, .3, .76, PI / 2], ['cyl8', '#1a1c20', -1.35, .38, -.9, .76, .3, .76, PI / 2],
    ['box', '#fff2c0', 2.16, .82, .6, .06, .18, .36], ['box', '#fff2c0', 2.16, .82, -.6, .06, .18, .36], ['box', '#c83a2a', -2.16, .82, .6, .06, .16, .3], ['box', '#c83a2a', -2.16, .82, -.6, .06, .16, .3]],
  carSnow: [['box', '#ffffff', -.25, 1.78, 0, 2.2, .22, 1.66], ['box', '#ffffff', 1.3, 1.2, 0, 1.4, .16, 1.8], ['box', '#ffffff', -1.75, 1.2, 0, .9, .14, 1.8]],
  barrel: [['cyl8', '#ffffff', 0, .5, 0, .62, 1, .62], ['cyl8', '#2a2a2a', 0, .26, 0, .66, .07, .66], ['cyl8', '#2a2a2a', 0, .74, 0, .66, .07, .66], ['cyl8', '#2a2622', 0, 1.0, 0, .54, .02, .54]],
  fire: [['cone', '#ff8a20', 0, 1.42, 0, .62, 1.0, .62], ['cone', '#ffd040', 0, 1.3, 0, .4, .7, .4], ['cone', '#fff4b0', 0, 1.2, 0, .2, .4, .2]],
  jersey: [['box', '#c8c4bc', 0, .3, 0, 3, .6, .8], ['box', '#c8c4bc', 0, .78, 0, 3, .4, .36], ['box', '#e8b923', -1, .62, .29, .7, .16, .2, -.5], ['box', '#e8b923', .6, .62, .29, .7, .16, .2, -.5]],
  sandbags: [['sphXs', '#c8b48a', -1.2, .22, 0, .9, .45, .6], ['sphXs', '#b8a47a', -.4, .22, 0, .9, .45, .6], ['sphXs', '#c8b48a', .4, .22, 0, .9, .45, .6], ['sphXs', '#b8a47a', 1.2, .22, 0, .9, .45, .6],
    ['sphLo', '#b8a47a', -.8, .58, 0, .9, .42, .58], ['sphLo', '#c8b48a', 0, .58, 0, .9, .42, .58], ['sphLo', '#b8a47a', .8, .58, 0, .9, .42, .58], ['sphLo', '#c8b48a', -.4, .9, 0, .88, .4, .56], ['sphLo', '#b8a47a', .4, .9, 0, .88, .4, .56]],
  xbar: [['box', '#b07a4a', 0, .9, 0, 3.3, .28, .1, 0, 0, .42], ['box', '#a06a3a', 0, .9, .1, 3.3, .28, .1, 0, 0, -.42], ['box', '#e8e0d0', 0, 1.62, .05, 3.4, .26, .12], ['box', '#d84838', -1, 1.62, .12, .5, .27, .02], ['box', '#d84838', .2, 1.62, .12, .5, .27, .02], ['box', '#d84838', 1.3, 1.62, .12, .5, .27, .02]],
  cone: [['box', '#ff7a2a', 0, .03, 0, .55, .06, .55], ['cone', '#ff7a2a', 0, .44, 0, .42, .8, .42], ['cyl8', '#ffffff', 0, .48, 0, .3, .12, .3]],
  tires: [['cyl8', '#26282c', 0, .15, 0, .9, .28, .9], ['cyl8', '#2e3034', .08, .44, .04, .9, .28, .9], ['cyl8', '#26282c', -.04, .73, 0, .9, .28, .9], ['cyl8', '#111214', -.02, .9, 0, .4, .04, .4]],
  crate: [['box', '#ffffff', 0, .6, 0, 1.2, 1.2, 1.2], ['box', '#6a4a2a', 0, .6, .61, 1.22, .14, .02], ['box', '#6a4a2a', 0, .6, -.61, 1.22, .14, .02], ['box', '#6a4a2a', .61, .6, 0, .02, .14, 1.22], ['box', '#6a4a2a', -.61, .6, 0, .02, .14, 1.22], ['box', '#6a4a2a', 0, 1.205, 0, 1.22, .02, .14]],
  fence: [['box', '#ffffff', -2, .8, 0, .18, 1.6, .18], ['box', '#ffffff', 2, .8, 0, .18, 1.6, .18], ['box', '#ffffff', 0, .55, 0, 4.2, .16, .07], ['box', '#ffffff', 0, 1.2, 0, 4.2, .16, .07], ['box', '#ffffff', .4, .9, .04, .14, 1.1, .05, 0, 0, .3]],
  debris: [['dod', '#8a8580', 0, .3, 0, 1.6, .8, 1.4], ['box', '#6a6058', .8, .25, .3, 1.2, .4, .6, 0, .5, .2], ['box', '#a09890', -.6, .2, -.4, 1, .3, .8, 0, 1.2, -.1], ['cyl8', '#5a5550', .2, .18, .8, .16, 1.8, .16, 0, .4, PI / 2], ['box', '#c8703a', -.2, .55, .2, .7, .06, .5, .3, .2, .1]],
  scorch: [['cyl', '#ffffff', 0, .04, 0, 1, .02, 1]],
  lamp: [['cyl8', '#3a3f48', 0, 3.5, 0, .22, 7, .22], ['cyl8', '#3a3f48', 0, .3, 0, .45, .6, .45], ['box', '#3a3f48', .75, 6.95, 0, 1.6, .14, .14], ['box', '#3a3f48', 1.45, 6.82, 0, .7, .24, .38]],
  bulb: [['box', '#fff4d0', 1.45, 6.68, 0, .54, .06, .3]],
  pole: [['cyl8', '#6a4a30', 0, 5, 0, .32, 10, .32], ['box', '#6a4a30', 0, 9.1, 0, 2.6, .18, .18], ['cyl8', '#e8e8e0', -1.1, 9.3, 0, .12, .25, .12], ['cyl8', '#e8e8e0', 1.1, 9.3, 0, .12, .25, .12], ['cyl8', '#e8e8e0', 0, 9.3, 0, .12, .25, .12]],
  deadTree: [['cyl8', '#5a4636', 0, 2.5, 0, .45, 5, .45], ['cyl8', '#5a4636', .65, 4.1, 0, .2, 2.4, .2, 0, 0, -.7], ['cyl8', '#5a4636', -.55, 3.5, .2, .2, 2, .2, 0, 0, .8], ['cyl8', '#5a4636', .1, 5.5, -.3, .15, 1.6, .15, .5, 0, .2], ['cyl8', '#5a4636', -1.1, 4.2, .2, .1, 1, .1, 0, 0, -.4]],
  rock: [['dod', '#ffffff', 0, .35, 0, 1.6, 1.1, 1.3], ['dod', '#e8e8e8', .8, .2, .4, .8, .6, .7, .4, .7]],
  rockSnow: [['dod', '#7a8494', 0, .35, 0, 1.6, 1.1, 1.3], ['dod', '#8a94a4', .8, .2, .4, .8, .6, .7, .4, .7], ['dod', '#f4f8ff', 0, .72, 0, 1.25, .45, 1.05]],
  bush: [['sphXs', '#ffffff', 0, .5, 0, 1.6, 1.2, 1.5], ['sphXs', '#e4e4e4', .7, .4, .3, 1.1, .9, 1.1], ['sphXs', '#f0f0f0', -.6, .38, -.2, 1, .8, 1]],
  tuft: [['cone6', '#ffffff', 0, .34, 0, .13, .7, .13, 0, 0, .22], ['cone6', '#e0e0e0', .12, .28, .05, .11, .58, .11, .25, 0, -.32], ['cone6', '#f0f0f0', -.1, .27, -.06, .11, .55, .11, -.28, 0, -.08], ['cone6', '#d8d8d8', .02, .24, -.12, .1, .5, .1, -.3, 0, .3]],
  pebble: [['ico', '#ffffff', 0, .1, 0, .5, .3, .42], ['ico', '#d8d8d8', .35, .06, .2, .3, .2, .26]],
  lump: [['sphXs', '#ffffff', 0, 0, 0, 2.2, .9, 1.8], ['sphXs', '#f0f4fa', .9, 0, .4, 1.3, .6, 1.2]],
  log: [['cyl8', '#7a5034', 0, .4, 0, .8, 5, .8, 0, 0, PI / 2], ['cyl8', '#d8b888', 2.51, .4, 0, .66, .02, .66, 0, 0, PI / 2], ['cyl8', '#d8b888', -2.51, .4, 0, .66, .02, .66, 0, 0, PI / 2]],
  tent: [['cone4', '#ffffff', 0, 1.15, 0, 3.2, 2.3, 3.6], ['box', '#2a2a2a', 0, .6, 1.25, .9, 1.1, .05, -.45], ['box', '#5a4030', 0, 2.3, 0, .1, .3, .1]],
  camp: [['cyl8', '#6a4a30', 0, .2, 0, .25, 1.6, .25, PI / 2, .5], ['cyl8', '#6a4a30', 0, .25, 0, .25, 1.6, .25, PI / 2, -.6], ['dod', '#6a6a6a', .8, .12, 0, .4, .3, .4], ['dod', '#7a7a7a', -.8, .12, .1, .4, .3, .4], ['dod', '#6a6a6a', 0, .12, .8, .4, .3, .4], ['dod', '#7a7a7a', .1, .12, -.8, .4, .3, .4]],
  campFire: [['cone', '#ff8a20', 0, .75, 0, .7, 1.1, .7], ['cone', '#ffd040', 0, .6, 0, .45, .8, .45], ['cone', '#fff4b0', 0, .5, 0, .22, .45, .22]],
};
// a spot on the open ground that keeps clear of targets, generators, walls and mirrors (the same rule propSpots uses)
function freeSpot(L, x, z, avoid = 8) { return !(L.targets.some(t => Math.hypot(t.x - x, t.z - z) < avoid) || L.gens.some(t => Math.hypot(t.x - x, t.z - z) < 14) || L.walls.some(t => Math.hypot(t.x - x, t.z - z) < 12) || L.mirrors.some(t => Math.hypot(t.x - x, t.z - z) < 10)); }
const RUST = ['#b84a3a', '#3a6ab8', '#d8c8a8', '#5a7a5a', '#c89a3a', '#8a8f98', '#e8e4dc', '#6a4a8a'];
function propRows(spots, r, f) { return spots.map(([x, z, d], i) => f(x, z, d, i)); }
// cars: parked, crashed sideways, or upside down
function carRows(spots, r, snow) { return propRows(spots, r, (x, z) => { const k = r(), ry = k < .45 ? r.r(-.25, .25) + (r.chance(.5) ? 0 : PI) : r.r(0, TAU), flip = k > .86;
  return [x, flip ? 1.66 : 0, z, 1, 1, 1, ry, r.pick(RUST), flip ? PI : 0, flip ? 0 : (r.chance(.25) ? r.r(-.12, .12) : 0)]; }); }
function addCars(rows, snow) {
  if (!rows.length) return; const parts = [{ g: 'car', parts: PROPS.car, m: null, list: rows }];
  if (snow) parts.push({ g: 'carSnow', parts: PROPS.carSnow, m: null, list: rows.map(q => q[8] ? null : [q[0], q[1], q[2], 1, 1, 1, q[6], null, 0, q[9]]), shadow: false });
  instGroup(parts);
}
// burning barrels: the flames flicker and throw embers
const FIRES = [];
function addBarrels(spots, r, burnK, cols) {
  if (!spots.length) return; const rows = propRows(spots, r, (x, z) => [x, 0, z, 1, 1, 1, r.r(0, TAU), r.pick(cols)]);
  const fireRows = rows.map((q, i) => r.chance(burnK) ? [q[0], 0, q[2], 1, 1, 1, 0] : null), fm = new THREE.MeshBasicMaterial({ vertexColors: true });
  const parts = [{ g: 'barrel', parts: PROPS.barrel, m: null, list: rows }, { g: 'fire', parts: PROPS.fire, m: fm, list: fireRows, shadow: false, ol: false }];
  if (!instGroup(parts)) return;
  const lit = fireRows.map((q, i) => q && i).filter(i => i !== null && i !== false);
  lit.forEach(i => FIRES.push([fireRows[i][0], 1.6, fireRows[i][2]]));
  if (lit.length) flicker(parts[1].im, fireRows, lit);
}
function flicker(im, rows, lit) { const d = new THREE.Object3D(); anim(im, (o, t) => { if (!o.visible) return; for (const i of lit) { const q = rows[i]; o.getMatrixAt(i, d.matrix); if (!d.matrix.elements[0] && !d.matrix.elements[5]) continue;   // removed by the sight-line check
    d.position.set(q[0], q[1], q[2]); d.rotation.set(0, t * 2 + i, 0); const k = 1 + Math.sin(t * 13 + i * 1.7) * .18 + Math.sin(t * 23 + i) * .1; d.scale.set(q[3] * (2 - k) * .9 + .1, q[4] * k, q[5] * (2 - k) * .9 + .1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); } o.instanceMatrix.needsUpdate = true; }); }
function scatter(key, spots, r, f, o = {}) { if (!spots.length) return null; const rows = propRows(spots, r, f); return instGroup([Object.assign({ g: key, parts: PROPS[key], m: null, list: rows }, o)]); }
// fences and barricade lines: a few segments in a row, each one checked for a clear spot
function runs(L, r, n, len, minR, maxR, seg) { const out = []; for (const [x0, z0] of propSpots(L, r, n, minR, maxR, 10)) { const a = r.r(0, TAU), k = r.i(len[0], len[1]);
  for (let i = 0; i < k; i++) { const x = x0 + Math.cos(a) * i * seg, z = z0 - Math.sin(a) * i * seg; if (!freeSpot(L, x, z, 8)) break; out.push([x, z, a]); } } return out; }
function dressWorld(L, r, W) {
  FIRES.length = 0; const q = G.q.props, id = W.props, n = k => Math.round(k * q), gc = W.ground;
  const ground = (key, cnt, minR, maxR, f) => scatter(key, propSpots(L, r, n(cnt), minR, maxR, 4), r, f, { shadow: false, ol: false });
  const tufts = (cnt, cols, maxR = 240) => ground('tuft', cnt, 10, maxR, (x, z) => { const s = r.r(.8, 1.8); return [x, 0, z, s, s * r.r(.8, 1.3), s, r.r(0, TAU), r.pick(cols)]; });
  const pebbles = (cnt, cols, maxR = 260) => ground('pebble', cnt, 10, maxR, (x, z) => { const s = r.r(.6, 2.2); return [x, 0, z, s, s, s, r.r(0, TAU), r.pick(cols)]; });
  const rocks = (cnt, cols, key = 'rock') => scatter(key, propSpots(L, r, n(cnt), 15, 400, 7), r, (x, z) => { const s = r.r(.7, 2.4); return [x, 0, z, s, s, s, r.r(0, TAU), cols && r.pick(cols)]; }, { shadow: true });
  const scorch = (cnt, col = '#2a2826') => ground('scorch', cnt, 15, 320, (x, z) => { const s = r.r(2.5, 8); return [x, 0, z, s, 1, s * r.r(.6, 1), r.r(0, TAU), mixCol(col, gc, r.r(0, .3))]; });
  const debris = cnt => scatter('debris', propSpots(L, r, n(cnt), 15, 350, 7), r, (x, z) => { const s = r.r(.8, 1.6); return [x, 0, z, s, s, s, r.r(0, TAU)]; });
  const cars = (cnt, snow, minR = 25, maxR = 380) => addCars(carRows(propSpots(L, r, n(cnt), minR, maxR, 8), r, snow), snow);
  const barricades = cnt => { const sp = propSpots(L, r, n(cnt), 20, 300, 8); const b = { jersey: [], sandbags: [], xbar: [] }; sp.forEach(([x, z]) => b[r.pick(['jersey', 'sandbags', 'xbar'])].push([x, z]));
    for (const k in b) scatter(k, b[k], r, (x, z) => [x, 0, z, 1, 1, 1, r.r(0, TAU)]); };
  const fences = (cnt, col) => { const f = runs(L, r, n(cnt), [3, 8], 30, 320, 4.1); if (f.length) instGroup([{ g: 'fence', parts: PROPS.fence, m: null, list: f.map(([x, z, a]) => [x, 0, z, 1, 1, 1, a + r.r(-.04, .04), r.pick(col), 0, r.chance(.2) ? r.r(-.25, .25) : 0]) }]); };
  const barrels = (cnt, burn, cols = ['#c84a32', '#3a6ab8', '#4a7a4a', '#e8b923', '#6a6e78']) => addBarrels(propSpots(L, r, n(cnt) + 1, 15, 260, 6), r, burn, cols);
  const cones = cnt => scatter('cone', propSpots(L, r, n(cnt), 12, 260, 5), r, (x, z) => [x, 0, z, 1, 1, 1, r.r(0, TAU), null, r.chance(.3) ? PI / 2 : 0], { shadow: false });
  const tires = cnt => scatter('tires', propSpots(L, r, n(cnt), 15, 300, 5), r, (x, z) => [x, 0, z, 1, 1, 1, r.r(0, TAU)], { shadow: false });
  const crates = cnt => { const rows = []; propSpots(L, r, n(cnt), 15, 320, 6).forEach(([x, z]) => { const k = r.i(1, 3), ry = r.r(0, TAU); for (let i = 0; i < k; i++) rows.push([x + (i === 1 ? 1.3 : 0), i === 2 ? 1.2 : 0, z, 1, 1, 1, ry + r.r(-.2, .2), r.pick(['#b08050', '#9a6a3a', '#c89a60', '#7a8a5a'])]); });
    if (rows.length) scatter('crate', rows.map(q => [q[0], q[2]]), r, (x, z, d, i) => rows[i]); };
  const deadTrees = (cnt, col) => scatter('deadTree', propSpots(L, r, n(cnt), 25, 450, 7), r, (x, z) => { const s = r.r(.8, 1.6); return [x, 0, z, s, s, s, r.r(0, TAU), col]; });
  const bushes = (cnt, cols, maxR = 320) => scatter('bush', propSpots(L, r, n(cnt), 12, maxR, 5), r, (x, z) => { const s = r.r(.7, 1.8); return [x, 0, z, s, s * r.r(.7, 1.1), s, r.r(0, TAU), r.pick(cols)]; }, { shadow: false });
  const road = () => { const x0 = r.r(-60, 60), a = r.r(-.18, .18), rd = mixCol(gc, '#4a3a2a', .42); G.world.add(M('box', rd, x0 + Math.sin(a) * 450, .06, -470, 9, .1, 920, 0, a)); for (const s of [-1, 1]) G.world.add(M('box', mixCol(rd, '#000000', .12), x0 + Math.sin(a) * 450 + s * 2.2, .08, -470, .8, .1, 920, 0, a));
    const pl = []; for (let z = -30; z > -800; z -= 42) { const x = x0 + Math.tan(-a) * z + 7.5; if (freeSpot(L, x, z, 9)) pl.push([x, z]); } scatter('pole', pl, r, (x, z) => [x, 0, z, 1, 1, 1, a + PI / 2 + r.r(-.05, .05), null, 0, r.r(-.06, .06)]); };
  const tg = ['#5a8a3a', '#6a9a40', '#4a7a32', '#7aa048'];
  if (id === 'city') {
    // cars stranded on the streets, barricades and burning barrels, street lamps along the avenue
    const onSt = []; for (let i = 0; i < n(26) + 6; i++) { const x = r.r(-2, 2) * 60 + r.r(-5, 5), z = -(25 + Math.pow(r(), 1.6) * 560), st = Math.round(x / 60) * 60 + r.r(-5, 5); if (freeSpot(L, st, z, 9)) onSt.push([st, z]); }
    if (LOOK.v === 1 || LOOK.v === 2) cars(n(14) + 4); else addCars(carRows(onSt, r));
    barricades(14); cones(26); barrels(10, .5); debris(14); scorch(16); tires(6);
    const lamps = []; for (let z = -28; z > -600; z -= 46) for (const s of [-1, 1]) { const x = s * 22; if (freeSpot(L, x, z, 9) && r.chance(.75)) lamps.push([x, z, s]); }
    const night = L.time === 'night' || L.time === 'sunset';
    if (lamps.length) instGroup([{ g: 'lamp', parts: PROPS.lamp, m: null, list: lamps.map(([x, z, s]) => [x, 0, z, 1, 1, 1, s > 0 ? PI : 0]) }, { g: 'bulb', parts: PROPS.bulb, m: night ? new THREE.MeshBasicMaterial({ color: '#ffe8b0' }) : null, list: lamps.map(([x, z, s]) => [x, 0, z, 1, 1, 1, s > 0 ? PI : 0]), shadow: false, ol: false }]);
    if (LOOK.v === 1) tufts(500, tg); else pebbles(260, ['#8a8a8a', '#6a6a6a', '#a8a8a0', '#c8c0b0']);
  } else if (id === 'snow') {
    cars(10, true); barricades(8); rocks(60, null, 'rockSnow'); deadTrees(20, '#4a3a2e'); fences(5, ['#7a5a40', '#8a6a4a']); barrels(5, .7);
    ground('lump', 220, 10, 300, (x, z) => { const s = r.r(.6, 2.2); return [x, 0, z, s, s * r.r(.6, 1), s, r.r(0, TAU)]; });
    pebbles(160, ['#5a6474', '#6a7484', '#4a5464']);
  } else if (id === 'desert') {
    road(); cars(12); tires(10); barrels(10, .4, ['#c84a32', '#6a6e78', '#e8b923']); fences(6, ['#8a6a4a', '#a8865a', '#6a5a4a']); debris(8);
    bushes(70, ['#8a8a4a', '#7a7040', '#9a9a5a', '#a08a50'], 380); deadTrees(16, '#6a5040'); pebbles(320, ['#b08a5a', '#c89a6a', '#9a7a52', '#d8b080']); scorch(8, '#4a3a2a');
  } else if (id === 'tropic') {
    crates(10); barrels(6, .2, ['#3a6ab8', '#e8b923', '#c84a32']); tufts(300, ['#6ab04a', '#7ac05a', '#5aa040'], 200);
  } else if (id === 'factory') {
    cars(10); barrels(26, .35); crates(18); tires(10); fences(8, ['#8a8f98', '#a8acb4', '#6a6e78']); debris(16); scorch(20, '#1e1c1a'); cones(14);
    if (L.wx === 'rain') ground('scorch', 30, 15, 260, (x, z) => { const s = r.r(2, 6); return [x, .01, z, s, 1, s * r.r(.4, 1), r.r(0, TAU), '#6a88a8']; });
    pebbles(240, ['#7a7068', '#5a524a', '#9a9088']);
  } else if (id === 'forest') {
    tufts(800, tg); bushes(90, ['#3a7a32', '#4a8a3a', '#2e6a2a']); rocks(40, ['#8a8a84', '#9a968a', '#7a7a74']);
    scatter('log', propSpots(L, r, n(16), 20, 300, 7), r, (x, z) => [x, 0, z, 1, 1, 1, r.r(0, TAU)]);
    const camp = propSpots(L, r, n(3) + 1, 40, 220, 14); camp.forEach(([x, z]) => { const ts = []; for (let k = 0; k < 2; k++) { const a = r.r(0, TAU), tx = x + Math.cos(a) * 5, tz = z + Math.sin(a) * 5; if (freeSpot(L, tx, tz, 8)) ts.push([tx, tz]); }
      scatter('tent', ts, r, (tx, tz) => [tx, 0, tz, 1, 1, 1, Math.atan2(x - tx, z - tz), r.pick(['#e8833a', '#3a8ad8', '#d8c040', '#c84a3a'])]); });
    if (camp.length) { const rows = camp.map(([x, z]) => [x, 0, z, 1, 1, 1, 0]); const fm = new THREE.MeshBasicMaterial({ vertexColors: true }), parts = [{ g: 'camp', parts: PROPS.camp, m: null, list: rows, shadow: false }, { g: 'campFire', parts: PROPS.campFire, m: fm, list: rows, shadow: false, ol: false }];
      instGroup(parts); flicker(parts[1].im, rows, rows.map((_, i) => i)); camp.forEach(([x, z]) => FIRES.push([x, .9, z])); }
  } else if (id === 'volcano') {
    deadTrees(30, '#2a1e1a'); rocks(40, ['#4a3a36', '#3a2e2a']); scorch(24, '#120c0a'); pebbles(300, ['#3a2a28', '#4a3632', '#2a1e1c']);
    // glowing cracks in the rock
    const cr = propSpots(L, r, n(60), 15, 400, 6); if (cr.length) { const lm = mat('#ff6a1a', { emissive: new THREE.Color('#ff5a10'), emissiveIntensity: 1.5 }), g = inst('box', lm, cr.map(([x, z]) => [x, .04, z, r.r(4, 14), .1, r.r(.3, .8), r.r(0, TAU)]), false, false); G.world.add(g); anim(g, (o, t) => lm.emissiveIntensity = 1.3 + Math.sin(t * 1.3) * .35); }
    for (const [x, z] of propSpots(L, r, n(14), 20, 300, 6)) FIRES.push([x, .3, z]);
  } else if (id === 'sky') {
    tufts(400, ['#6ac05a', '#7ad06a', '#5ab04a'], 160);
  }
}
/* ---------- atmosphere: smoke columns on the horizon, crows circling, embers rising from the fires ---------- */
function addAtmos(L, r, W) {
  const id = W.props, q = G.q.props, day = L.time !== 'night';
  // far-off fires: the city is burning somewhere behind the field
  const plumes = { city: 3, factory: 3, desert: 2, snow: 1, volcano: 3, forest: 1 }[id] || 0;
  if (plumes && !W.indoor) { const P = []; for (let i = 0; i < Math.round(plumes * (.5 + q * .5)); i++) { const a = r.r(-1.1, 1.1), d = Math.max(L.dist[1] + 160, r.r(380, 760)); P.push([Math.sin(a) * d, -Math.cos(a) * d, r.r(.8, 1.4)]); }
    const N = 10, rows = []; P.forEach(() => { for (let k = 0; k < N; k++) rows.push([0, -999, 0, 1, 1, 1]); });
    const dark = id === 'volcano' ? '#2a2020' : id === 'snow' ? '#5a5e66' : '#3e3c40', sm_ = mat(dark, { transparent: true, opacity: .62, depthWrite: false });
    const im = inst('sphLo', sm_, rows, false, false); im.raycast = () => {}; im.renderOrder = 2; G.world.add(im);
    const base = inst('cone', new THREE.MeshBasicMaterial({ color: '#ff8a30' }), P.map(([x, z, s]) => [x, 4 * s, z, 10 * s, 9 * s, 10 * s]), false, false); base.raycast = () => {}; G.world.add(base);
    const d = new THREE.Object3D(), wind = (L.mods && L.mods.wind) || 2;
    anim(im, (o, t) => { let i = 0; for (const [x, z, s] of P) for (let k = 0; k < N; k++, i++) { const u = (t * .045 + k / N + x * .001) % 1; d.position.set(x + u * u * 60 * Math.sign(wind || 1), 6 + u * 150 * s, z); d.scale.setScalar((10 + u * 46) * s * Math.min(1, (1 - u) * 3)); d.updateMatrix(); o.setMatrixAt(i, d.matrix); } o.instanceMatrix.needsUpdate = true; });
  }
  // crows (gulls by the sea) wheeling high over the field
  const birdy = { city: 1, snow: 1, desert: 1, factory: 1, forest: 1, tropic: 1, sky: 1, volcano: 1 }[id];
  if (birdy && day && q >= .45) { const F = [], gull = id === 'tropic' || id === 'sky'; for (let f = 0; f < 2; f++) { const c = [r.r(-150, 150), r.r(50, 95), -r.r(140, 360)], rad = r.r(30, 70), sp = r.r(.12, .22) * (f ? 1 : -1); for (let k = 0; k < 5 + f * 2; k++) F.push({ c, rad: rad + r.r(-10, 10), sp, ph: k * .45 + r.r(0, .2), dy: r.r(-4, 4), fl: r.r(0, 6) }); }
    const wm = mat(gull ? '#f4f4f4' : '#22242a'), rows = F.map(() => [0, -999, 0, 1, 1, 1]), wl = inst('box', wm, rows, false, false), wr = inst('box', wm, rows, false, false);
    const grp_ = new THREE.Group(); grp_.add(wl); grp_.add(wr); wl.raycast = wr.raycast = () => {}; G.world.add(grp_); const d = new THREE.Object3D();
    anim(grp_, (o, t) => { F.forEach((b, i) => { const a = t * b.sp + b.ph, x = b.c[0] + Math.cos(a) * b.rad, z = b.c[2] + Math.sin(a) * b.rad * .6, y = b.c[1] + b.dy + Math.sin(t * .7 + i) * 2, yaw = -a + (b.sp > 0 ? 0 : PI), fl = Math.sin(t * 7 + b.fl) * .55;
      for (const [im, s] of [[wl, -1], [wr, 1]]) { d.position.set(x, y, z); d.rotation.set(0, yaw, s * fl, 'YXZ'); d.translateX(s * .9); d.scale.set(1.8, .1, .55); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } }); wl.instanceMatrix.needsUpdate = wr.instanceMatrix.needsUpdate = true; });
  }
  // embers drifting up from burning barrels, camp fires and lava
  if (FIRES.length) { const N = Math.round(Math.min(220, FIRES.length * 18) * Math.max(.4, G.q.parts)), pos = new Float32Array(N * 3), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) { seed[i] = Math.random(); pos[i * 3 + 1] = -999; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffb040', size: .22, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; pts.raycast = () => {}; G.world.add(pts);
    anim(pts, (o, t) => { for (let i = 0; i < N; i++) { const f = FIRES[i % FIRES.length], u = (t * (.25 + seed[i] * .2) + seed[i] * 7) % 1, a = seed[i] * 40 + t * .8; pos[i * 3] = f[0] + Math.sin(a) * (.3 + u * 1.6); pos[i * 3 + 1] = f[1] + u * 7; pos[i * 3 + 2] = f[2] + Math.cos(a) * (.3 + u * 1.6); } g.attributes.position.needsUpdate = true; });
  }
}
/* ---------- layout variants: different builds of a world's scenery ---------- */
const VARIANTS = {
  city: [null,
    function suburb(L, r, q, W) {   // little houses with pointy roofs, fences and lots of round trees
      G.world.add(ground('#6ab04a', noiseTex('grass', '#4f7a3f', .2, 60)));
      for (let i = -2; i <= 2; i++) G.world.add(M('box', '#4a515c', i * 70, .05, -500, 10, .1, 1000));
      const hs = propSpots(L, r, Math.round(150 * q) + 20, 40, 700, 12), walls = [], roofs = [];
      hs.forEach(([x, z]) => { const w = r.r(9, 14), h = r.r(6, 10), d = r.r(8, 12), ry = r.pick([0, PI / 2]) + r.r(-.1, .1); walls.push([x, h / 2, z, w, h, d, ry, r.pick(['#fff4e0', '#ffd8c8', '#d8f0ff', '#fff0a8', '#e8d8ff', '#c8f0d0'])]); roofs.push([x, h + 3, z, w * 1.15, 6, d * 1.15, ry, r.pick(['#c84838', '#4a6ad8', '#3a8a5a', '#8a4ac8', '#e8833a'])]); });
      instGroup([{ g: 'box', m: mat('#ffffff', { map: windowTex(L.time === 'night', true) }), list: walls }, { g: 'cone4', m: '#ffffff', list: roofs }]);
      const tr = propSpots(L, r, Math.round(160 * q), 30, 600, 6); instGroup([{ g: 'cyl8', m: '#7a5034', list: tr.map(([x, z]) => [x, 2, z, .8, 4, .8]) }, { g: 'sphLo', m: '#ffffff', list: tr.map(([x, z]) => { const s = r.r(4, 7); return [x, 4 + s * .6, z, s, s * 1.1, s, 0, r.pick(['#4aa04a', '#5ab45a', '#3a9040'])]; }) }]);
      addPerch(L, '#a87850', 'roof');
    },
    function future(L, r, q, W) {   // round towers with domes, sky bridges and floating cars
      G.world.add(ground('#c8d4e0', panelTex()));
      const tw = propSpots(L, r, Math.round(90 * q) + 12, 120, 800, 16), bodies = [], caps = [], rings = [];   // not right up against the perch
      tw.forEach(([x, z, d]) => { const h = r.r(30, 80 + d * .1), w = r.r(10, 20), c = r.pick(['#ffffff', '#e8f4ff', '#fff0f8', '#f0fff4']); bodies.push([x, h / 2, z, w, h, w, 0, c]); caps.push([x, h, z, w * 1.3, w * .9, w * 1.3, 0, r.pick(['#4dc3ff', '#ff7ad8', '#ffe14a', '#5ad87a'])]); rings.push([x, h * r.r(.4, .8), z, w * 1.5, 2, w * 1.5, 0, '#3a414d']); });
      instGroup([{ g: 'cyl', m: mat('#ffffff', { map: windowTex(L.time === 'night') }), list: bodies }, { g: 'sph', m: '#ffffff', list: caps }, { g: 'cyl', m: '#ffffff', list: rings }]);
      for (let i = 0; i < Math.round(12 * q) + 4; i++) { const y = r.r(25, 60), rad = r.r(120, 400), ph = r.r(0, 6), sp = r.r(.04, .1) * (i % 2 ? 1 : -1); G.world.add(anim(M('sph', r.pick(BRIGHT), 0, 0, 0, 5, 2.4, 3), (o, t) => { const a = t * sp + ph; o.position.set(Math.cos(a) * rad, y, -300 + Math.sin(a) * rad * .5); o.rotation.y = -a; })); }
      addPerch(L, '#8a94a3', 'roof');
    }],
  snow: [null,
    function village(L, r, q, W) {   // a frozen lake, igloos and log cabins with smoking chimneys
      G.world.add(ground('#eef4fb', noiseTex('snow', '#eef4fb', .08, 50)));
      G.world.add(M('cyl', mat('#bfe6ff', { emissive: new THREE.Color('#3a6a8a'), emissiveIntensity: .25 }), r.r(-60, 60), .1, -L.dist[1] * .9 - 60, 300, .2, 140));
      propSpots(L, r, Math.round(16 * q) + 6, 50, 500, 14).forEach(([x, z], i) => { if (i % 2) { G.world.add(M('sph', '#ffffff', x, 0, z, 12, 9, 12)); G.world.add(M('box', '#dfe9f5', x, 2, z + 5.5, 4, 4, 3)); }
        else { G.world.add(M('box', '#8a5a3a', x, 4, z, 12, 8, 10)); G.world.add(M('cone4', '#ffffff', x, 10.5, z, 15, 5, 13)); G.world.add(M('box', '#5a4030', x + 3, 12, z, 2, 5, 2)); for (let k = 0; k < 3; k++) G.world.add(anim(M('sphLo', mat('#e8eef5', { transparent: true, opacity: .6, depthWrite: false }), x + 3, 15, z, 2, 2, 2), (o, t) => { const u = (t * .2 + k / 3) % 1; o.position.y = 15 + u * 14; o.position.x = x + 3 + u * 5; o.scale.setScalar(2 + u * 4); o.material.opacity = .6 * (1 - u); })); } });
      const pines = propSpots(L, r, Math.round(120 * q), 30, 600, 7), ps = pines.map(() => r.r(.8, 1.4)); instGroup([{ g: 'cone', m: '#2f5a44', list: pines.map(([x, z], i) => [x, 7 * ps[i], z, 6 * ps[i], 11 * ps[i], 6 * ps[i]]) }, { g: 'cone', m: '#ffffff', list: pines.map(([x, z], i) => [x, 11.2 * ps[i], z, 3.2 * ps[i], 3.6 * ps[i], 3.2 * ps[i]]) }]);
      const sm = propSpots(L, r, Math.round(10 * q) + 3, 30, 200, 8); sm.forEach(([x, z]) => { G.world.add(M('sph', '#ffffff', x, 1.6, z, 3.4, 3.4, 3.4)); G.world.add(M('sph', '#ffffff', x, 4.2, z, 2.4, 2.4, 2.4)); G.world.add(M('cone', '#ff8a2a', x, 4.2, z + 1.4, .4, 1.4, .4, PI / 2)); });
      addPerch(L, '#7a5a40', 'ledge');
    },
    function crystals(L, r, q, W) {   // a field of giant ice crystals
      G.world.add(ground('#d8ecff', noiseTex('snow', '#eef4fb', .08, 50)));
      const cr = propSpots(L, r, Math.round(90 * q) + 10, 40, 700, 9); G.world.add(inst('oct', mat('#bfe8ff', { emissive: new THREE.Color('#3a88d8'), emissiveIntensity: .18 }), cr.map(([x, z]) => { const s = r.r(4, 16); return [x, s * .9, z, s * .7, s * 2.4, s * .7, r.r(0, 3), r.pick(['#8fd0ff', '#b4a4ff', '#8ff4dc', '#a8c8ff']), r.r(-.3, .3)]; })));
      const pines = propSpots(L, r, Math.round(80 * q), 30, 600, 7); G.world.add(inst('cone', '#3a6a5a', pines.map(([x, z]) => { const s = r.r(.8, 1.4); return [x, 7 * s, z, 6 * s, 11 * s, 6 * s]; })));
      addPerch(L, '#6a7a8c', 'ledge');
    }],
  desert: [null,
    function canyon(L, r, q, W) {   // red rock, cacti and tumbleweeds
      G.world.add(ground('#e8a868', noiseTex('sand', '#e0b77a', .15, 70)));
      const ca = propSpots(L, r, Math.round(80 * q) + 10, 30, 500, 7); ca.forEach(([x, z]) => { const h = r.r(4, 9), c = r.pick(['#4a9a4a', '#5aaa5a']); G.world.add(M('cyl8', c, x, h / 2, z, 1.4, h, 1.4)); if (r.chance(.7)) { G.world.add(M('cyl8', c, x + 1.3, h * .55, z, .9, 1, .9, 0, 0, PI / 2)); G.world.add(M('cyl8', c, x + 1.9, h * .7, z, .9, h * .35, .9)); } });
      G.world.add(inst('dod', '#c8784a', propSpots(L, r, Math.round(60 * q), 30, 600, 6).map(([x, z]) => { const s = r.r(2, 8); return [x, s * .3, z, s, s * .7, s, r.r(0, 3)]; })));
      for (let i = 0; i < 5; i++) { const z = -r.r(40, 200), ph = r.r(0, 9); G.world.add(anim(M('ico', '#a8804a', 0, 1, z, 2, 2, 2), (o, t) => { o.position.x = ((t * 6 + ph * 40) % 300) - 150; o.position.y = 1 + Math.abs(Math.sin(t * 3 + ph)) * 1.2; o.rotation.z = -t * 3; })); }
      addPerch(L, '#a8603a', 'tower');
    },
    function oasis(L, r, q, W) {   // a blue pool with palms, tents and a market
      G.world.add(ground('#f0cc90', noiseTex('sand', '#e0b77a', .15, 70)));
      const oz = -L.dist[1] * .8 - 40; G.world.add(M('cyl', mat('#3ac0e8', { emissive: new THREE.Color('#0a4a6a'), emissiveIntensity: .4 }), 0, .1, oz - 30, 120, .2, 60));
      for (let i = 0; i < Math.round(26 * q) + 6; i++) { const a = i / 26 * TAU, x = Math.cos(a) * r.r(66, 80), z = oz - 30 + Math.sin(a) * r.r(36, 44), h = r.r(9, 15), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.z = r.r(-.2, .2); g.add(M('cyl8', '#8a6a44', 0, h / 2, 0, .8, h, .8)); for (let k = 0; k < 6; k++) g.add(M('box', '#3aa04a', 0, h, 0, 7, .3, 1.6, 0, k * TAU / 6, -.35).translateX(3)); G.world.add(g); }
      propSpots(L, r, Math.round(14 * q) + 4, 40, 300, 10).forEach(([x, z]) => { const c = r.pick(['#ff5a6a', '#ffb020', '#4dc3ff', '#9b7bff', '#ffffff']); G.world.add(M('cone4', c, x, 3, z, 9, 6, 9)); G.world.add(M('box', '#8a6040', x, .4, z, 8, .8, 8)); });
      addPerch(L, '#c89a60', 'tower');
    }],
  forest: [null,
    function meadow(L, r, q, W) {   // round trees, flowers and giant mushrooms
      G.world.add(ground('#7ac85a', noiseTex('grass', '#4f7a3f', .2, 60)));
      const tr = propSpots(L, r, Math.round(220 * q), 25, 700, 7); instGroup([{ g: 'cyl8', m: '#7a5034', list: tr.map(([x, z]) => [x, 2.5, z, 1, 5, 1]) }, { g: 'sph', m: '#ffffff', list: tr.map(([x, z]) => { const s = r.r(5, 9); return [x, 5 + s * .5, z, s, s * .9, s, 0, r.pick(['#4aa04a', '#5ab45a', '#3a9040', '#6ac060'])]; }) }]);
      const fl = propSpots(L, r, Math.round(400 * q), 15, 300, 4); G.world.add(inst('sphLo', '#ffffff', fl.map(([x, z]) => [x, .5, z, 1, 1, 1, 0, r.pick(['#ff5a6a', '#ffe14a', '#ffffff', '#ff9ad8', '#9b7bff'])]), false));
      propSpots(L, r, Math.round(14 * q) + 4, 30, 300, 9).forEach(([x, z]) => { const s = r.r(1.5, 4), c = r.pick(['#ff4a4a', '#ff8a2a', '#c87aff']); G.world.add(M('cyl8', '#fff4e0', x, s * 1.2, z, s * .7, s * 2.4, s * .7)); G.world.add(M('sph', c, x, s * 2.4, z, s * 3, s * 1.6, s * 3)); for (let k = 0; k < 4; k++) G.world.add(M('sphLo', '#ffffff', x + Math.cos(k * 1.7) * s * .9, s * 2.9, z + Math.sin(k * 1.7) * s * .9, s * .5, s * .3, s * .5)); });
      addPerch(L, '#8a6040', 'treehouse');
    },
    function redwood(L, r, q, W) {   // a few huge trees with ferns and logs
      G.world.add(ground('#4a7a3a', noiseTex('grass', '#4f7a3f', .2, 60)));
      const tr = propSpots(L, r, Math.round(60 * q) + 8, 70, 700, 14), ts = tr.map(() => r.r(.8, 1.5)); instGroup([{ g: 'cyl8', m: '#8a4a2a', list: tr.map(([x, z], i) => [x, 22 * ts[i], z, 4 * ts[i], 44 * ts[i], 4 * ts[i]]) }, { g: 'cone', m: '#ffffff', list: tr.map(([x, z], i) => [x, 52 * ts[i], z, 18 * ts[i], 30 * ts[i], 18 * ts[i], 0, ['#2a5a2a', '#3a6a30', '#204a28'][i % 3]]) }]);
      const fe = propSpots(L, r, Math.round(160 * q), 15, 400, 5); G.world.add(inst('cone6', '#ffffff', fe.map(([x, z]) => [x, 1, z, 3, 2, 3, r.r(0, 3), r.pick(['#4aa04a', '#5ab45a'])])));
      G.world.add(inst('cyl8', '#7a5034', propSpots(L, r, Math.round(16 * q), 30, 300, 8).map(([x, z]) => [x, .8, z, 1.6, 9, 1.6, r.r(0, 3), null, PI / 2])));
      addPerch(L, '#6a4a30', 'treehouse');
    }],
  factory: [null,
    function containers(L, r, q, W) {   // a port: stacks of bright containers and big cranes
      G.world.add(ground('#8a8a90', noiseTex('conc', '#5a524a', .25, 70)));
      const st = []; propSpots(L, r, Math.round(80 * q) + 12, 50, 600, 12).forEach(([x, z]) => { const ry = r.pick([0, PI / 2]), n = r.i(1, 4); for (let k = 0; k < n; k++) st.push([x, 1.5 + k * 3, z, 12, 2.9, 3, ry, r.pick(['#d84838', '#3a6ad8', '#e8b923', '#3a9a5a', '#e8833a', '#8a4ac8'])]); });
      G.world.add(inst('box', '#ffffff', st));
      for (let i = 0; i < Math.round(4 * q) + 2; i++) { const g = grp(r.r(-260, 260), 0, -r.r(200, 480)); g.add(M('box', '#e8b923', -6, 25, 0, 2.5, 50, 2.5)); g.add(M('box', '#e8b923', 6, 25, 0, 2.5, 50, 2.5)); const top = new THREE.Group(); top.position.y = 50; top.add(M('box', '#e8b923', 0, 0, 10, 4, 3, 50)); top.add(M('box', '#3a414d', 0, -6, 24, 4, 1, 4)); g.add(top); anim(top, (o, t) => o.rotation.y = Math.sin(t * .15 + i) * .6); }
      addPerch(L, '#6a6a70', 'catwalk');
    },
    function refinery(L, r, q, W) {   // round tanks, pipes and flare stacks
      G.world.add(ground('#7a7068', noiseTex('conc', '#5a524a', .25, 70)));
      const tk = propSpots(L, r, Math.round(40 * q) + 8, 50, 600, 16); G.world.add(inst('cyl', '#ffffff', tk.map(([x, z]) => { const s = r.r(8, 18); return [x, s * .6, z, s, s * 1.2, s, 0, r.pick(['#e8eef5', '#e8d8b8', '#c8d8e8'])]; }))); G.world.add(inst('cyl', '#ffffff', tk.map(([x, z]) => [x, .3, z, 2, 30, 2, r.r(0, 3), '#d84838', PI / 2])));
      for (let i = 0; i < Math.round(4 * q) + 2; i++) { const x = r.r(-260, 260), z = -r.r(200, 500), h = r.r(40, 60); G.world.add(M('cyl8', '#8a94a3', x, h / 2, z, 2, h, 2)); G.world.add(anim(M('cone', glowMat('#ffb020', 2.4), x, h + 3, z, 3, 6, 3), (o, t) => { o.scale.y = 5 + Math.sin(t * 9 + i) * 1.5; })); }
      addPerch(L, '#6a5a4a', 'catwalk');
    }],
  tropic: [null,
    function pier(L, r, q, W) {   // a boardwalk village on stilts over the lagoon
      G.world.add(waterPlane('#2ab8d8', '#8ff0f8'));
      G.world.add(M('box', '#c89a60', 0, 1.2, -L.dist[1] * .6, 10, .6, L.dist[1] * 1.4));
      for (let i = 0; i < Math.round(14 * q) + 4; i++) { const sd = i % 2 ? 1 : -1, z = -20 - i * (L.dist[1] * 1.3 / 14), x = sd * r.r(14, 24), c = r.pick(['#ff9a8a', '#fff0a8', '#a8e8ff', '#c8f0c8']);
        G.world.add(M('box', '#c89a60', x, 1.2, z, 12, .6, 12)); for (const [ox, oz] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) G.world.add(M('cyl8', '#7a5a3a', x + ox, -1, z + oz, .6, 5, .6)); G.world.add(M('box', c, x, 4.5, z, 8, 6, 8)); G.world.add(M('cone4', '#d8b060', x, 9.5, z, 12, 4.5, 12)); }
      G.world.add(inst('sph', '#f3dfa6', [[0, -1, -L.dist[1] * 1.3 - 60, 300, 10, 120]], false));
      addPerch(L, '#9a7a54', 'hut');
    }],
  lab: [null,
    function servers(L, r, q, W) {   // a data hall: rows of server racks with blinking lights
      const keep = G.q.props; G.q.props = 0; WORLD_BUILD.lab(L, r, 0, W); G.q.props = keep;
      const len = L.dist[1] + 120, wid = L.dist[1] * 1.2 + 40, racks = [], leds = [];
      for (let z = -30; z > -len + 10; z -= 16) for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const x = sd * (wid / 2 - 8 - k * 9); racks.push([x, 9, z, 6, 18, 12, 0, '#2a3040']); leds.push([x + (sd > 0 ? -3.05 : 3.05), 9, z, .2, 14, 10, 0, r.pick(['#37f0ff', '#5aff9a', '#ffb020'])]); }
      G.world.add(inst('box', '#ffffff', racks)); const lm = inst('box', glowMat('#ffffff', 1.4), leds, false); G.world.add(anim(lm, (o, t) => o.material.emissiveIntensity = 1 + Math.sin(t * 6) * .4));
      for (let i = 0; i < 6; i++) G.world.add(anim(M('box', '#3a4a5a', 0, 50, 0, 6, 3, 6), (o, t) => { o.position.set(Math.sin(t * .2 + i) * wid * .35, 48, -len * (i + .5) / 6); }));
    },
    function greenhouse(L, r, q, W) {   // an indoor jungle: huge potted plants, vines and a glowing ceiling
      const keep = G.q.props; G.q.props = 0; WORLD_BUILD.lab(L, r, 0, W); G.q.props = keep;
      const len = L.dist[1] + 120, wid = L.dist[1] * 1.2 + 40;
      const pots = [], leaves = [], vines = [], buds = [];
      propSpots(L, r, Math.round(40 * q) + 10, 25, len * .95, 10).filter(([x]) => Math.abs(x) < wid / 2 - 6).forEach(([x, z]) => { const s = r.r(2, 5); pots.push([x, s * .6, z, s * 1.6, s * 1.2, s * 1.6]); for (let k = 0; k < 4; k++) leaves.push([x + Math.cos(k * 1.6) * s * .6, s * 1.4 + k * s * .5, z + Math.sin(k * 1.6) * s * .6, s * 1.8, s * 1.4, s * 1.8, 0, r.pick(['#3a9a4a', '#5ab45a', '#4aa060'])]); });
      for (let i = 0; i < Math.round(30 * q) + 6; i++) { const x = r.r(-wid / 2 + 4, wid / 2 - 4), z = -r.r(10, len), h = r.r(10, 30); vines.push([x, 60 - h / 2, z, .4, h, .4]); buds.push([x, 60 - h, z, 1.4, 1.4, 1.4, 0, r.pick(['#ff7ad8', '#ffe14a', '#ffffff'])]); }
      G.world.add(inst('cyl8', '#c86a3a', pots)); G.world.add(inst('sph', '#ffffff', leaves)); G.world.add(inst('cyl8', '#3a8a3a', vines, false)); G.world.add(inst('sphLo', '#ffffff', buds, false));
      G.world.add(M('box', glowMat('#e8fff0', .8), 0, 58.5, -len / 2, wid * .9, .4, len * .9));
    }],
  neon: [null,
    function cubes(L, r, q, W) {   // floating holo cubes over a mirror floor
      G.world.add(ground('#ffffff', gridTex('#37f0ff')));
      const cols = ['#ff3df0', '#37f0ff', '#ffe14a', '#7a5aff'];
      for (let i = 0; i < Math.round(60 * q) + 10; i++) { const [x, z] = propSpots(L, r, 1, 60, 700, 14)[0] || [0, -600], y = r.r(15, 80), s = r.r(6, 18), c = r.pick(cols); G.world.add(anim(M('box', glowMat(c, 1.2), x, y, z, s, s, s), (o, t) => { o.rotation.y = t * .3 + i; o.rotation.x = t * .2; o.position.y = y + Math.sin(t * .5 + i) * 4; })); }
      addPerch(L, '#2a1a40', 'neon');
    },
    function tunnel(L, r, q, W) {   // a tunnel of glowing rings leading into the distance
      G.world.add(ground('#ffffff', gridTex('#ffe14a')));
      const cols = ['#ff3df0', '#37f0ff', '#ffe14a'];
      for (let z = -30, i = 0; z > -900; z -= 45, i++) G.world.add(anim(M(new THREE.TorusGeometry(L.dist[1] * .8 + 40, 2.5, 6, 64), glowMat(cols[i % 3], 1.8), 0, 0, z), (o, t) => o.material.emissiveIntensity = 1.2 + Math.sin(t * 3 - i * .5) * .8));
      addPerch(L, '#2a1a40', 'neon');
    }],
};
