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
    back(12, 240, 620, add); side(8, 210, 380, (x, z, d) => h.push([x, -r.r(10, 20), z, r.r(60, 110), r.r(30, 60), r.r(60, 110), r.r(0, 3), mixCol(gc, '#ffffff', r.r(.05, .18))])); G.world.add(inst('sph', '#ffffff', h, false)); }
  if (T === 'mesas') { const m = []; const add = (x, z) => { const hh = r.r(30, 90), w = r.r(40, 110); m.push([x, hh / 2, z, w, hh, w * r.r(.6, 1.2), r.r(0, 3), mixCol(gc, '#b85a3a', .35)]); m.push([x, hh + 3, z, w * .98, 6, w * .98 * r.r(.6, 1.2), r.r(0, 3), mixCol(gc, '#ffffff', .25)]); };
    back(10, 240, 600, add); side(6, 220, 360, (x, z) => { const hh = r.r(25, 60), w = r.r(30, 70); m.push([x, hh / 2, z, w, hh, w, r.r(0, 3), mixCol(gc, '#b85a3a', .35)]); }); G.world.add(inst('cyl8', '#ffffff', m, false)); }
  if (T === 'peaks') { const p = []; back(14, 380, 900, (x, z) => { const hh = r.r(160, 360), w = r.r(150, 300); p.push([x, hh / 2, z, w, hh, w, r.r(0, 3), mixCol(gc, '#5a6a8a', .5)]); p.push([x, hh * .82, z, w * .37, hh * .37, w * .37, r.r(0, 3), '#ffffff']); });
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
}
/* ---------- layout variants: different builds of a world's scenery ---------- */
const VARIANTS = {
  city: [null,
    function suburb(L, r, q, W) {   // little houses with pointy roofs, fences and lots of round trees
      G.world.add(ground('#6ab04a', noiseTex('grass', '#4f7a3f', .2, 60)));
      for (let i = -2; i <= 2; i++) G.world.add(M('box', '#4a515c', i * 70, .05, -500, 10, .1, 1000));
      const hs = propSpots(L, r, Math.round(150 * q) + 20, 40, 700, 12), walls = [], roofs = [];
      hs.forEach(([x, z]) => { const w = r.r(9, 14), h = r.r(6, 10), d = r.r(8, 12), ry = r.pick([0, PI / 2]) + r.r(-.1, .1); walls.push([x, h / 2, z, w, h, d, ry, r.pick(['#fff4e0', '#ffd8c8', '#d8f0ff', '#fff0a8', '#e8d8ff', '#c8f0d0'])]); roofs.push([x, h + 3, z, w * 1.15, 6, d * 1.15, ry, r.pick(['#c84838', '#4a6ad8', '#3a8a5a', '#8a4ac8', '#e8833a'])]); });
      G.world.add(inst('box', mat('#ffffff', { map: windowTex(L.time === 'night') }), walls)); G.world.add(inst('cone4', '#ffffff', roofs));
      const tr = propSpots(L, r, Math.round(160 * q), 30, 600, 6); G.world.add(inst('cyl8', '#7a5034', tr.map(([x, z]) => [x, 2, z, .8, 4, .8]))); G.world.add(inst('sphLo', '#ffffff', tr.map(([x, z]) => { const s = r.r(4, 7); return [x, 4 + s * .6, z, s, s * 1.1, s, 0, r.pick(['#4aa04a', '#5ab45a', '#3a9040'])]; })));
      addPerch(L, '#a87850', 'roof');
    },
    function future(L, r, q, W) {   // round towers with domes, sky bridges and floating cars
      G.world.add(ground('#c8d4e0', panelTex()));
      const tw = propSpots(L, r, Math.round(90 * q) + 12, 70, 800, 16), bodies = [], caps = [], rings = [];
      tw.forEach(([x, z, d]) => { const h = r.r(30, 80 + d * .1), w = r.r(10, 20), c = r.pick(['#ffffff', '#e8f4ff', '#fff0f8', '#f0fff4']); bodies.push([x, h / 2, z, w, h, w, 0, c]); caps.push([x, h, z, w * 1.3, w * .9, w * 1.3, 0, r.pick(['#4dc3ff', '#ff7ad8', '#ffe14a', '#5ad87a'])]); rings.push([x, h * r.r(.4, .8), z, w * 1.5, 2, w * 1.5, 0, '#3a414d']); });
      G.world.add(inst('cyl', mat('#ffffff', { map: windowTex(L.time === 'night') }), bodies)); G.world.add(inst('sph', '#ffffff', caps)); G.world.add(inst('cyl', '#ffffff', rings));
      for (let i = 0; i < Math.round(12 * q) + 4; i++) { const y = r.r(25, 60), rad = r.r(120, 400), ph = r.r(0, 6), sp = r.r(.04, .1) * (i % 2 ? 1 : -1); G.world.add(anim(M('sph', r.pick(BRIGHT), 0, 0, 0, 5, 2.4, 3), (o, t) => { const a = t * sp + ph; o.position.set(Math.cos(a) * rad, y, -300 + Math.sin(a) * rad * .5); o.rotation.y = -a; })); }
      addPerch(L, '#8a94a3', 'roof');
    }],
  snow: [null,
    function village(L, r, q, W) {   // a frozen lake, igloos and log cabins with smoking chimneys
      G.world.add(ground('#eef4fb', noiseTex('snow', '#eef4fb', .08, 50)));
      G.world.add(M('cyl', mat('#bfe6ff', { emissive: new THREE.Color('#3a6a8a'), emissiveIntensity: .25 }), r.r(-60, 60), .1, -L.dist[1] * .9 - 60, 300, .2, 140));
      propSpots(L, r, Math.round(16 * q) + 6, 50, 500, 14).forEach(([x, z], i) => { if (i % 2) { G.world.add(M('sph', '#ffffff', x, 0, z, 12, 9, 12)); G.world.add(M('box', '#dfe9f5', x, 2, z + 5.5, 4, 4, 3)); }
        else { G.world.add(M('box', '#8a5a3a', x, 4, z, 12, 8, 10)); G.world.add(M('cone4', '#ffffff', x, 10.5, z, 15, 5, 13)); G.world.add(M('box', '#5a4030', x + 3, 12, z, 2, 5, 2)); for (let k = 0; k < 3; k++) G.world.add(anim(M('sphLo', mat('#e8eef5', { transparent: true, opacity: .6, depthWrite: false }), x + 3, 15, z, 2, 2, 2), (o, t) => { const u = (t * .2 + k / 3) % 1; o.position.y = 15 + u * 14; o.position.x = x + 3 + u * 5; o.scale.setScalar(2 + u * 4); o.material.opacity = .6 * (1 - u); })); } });
      const pines = propSpots(L, r, Math.round(120 * q), 30, 600, 7); G.world.add(inst('cone', '#2f5a44', pines.map(([x, z]) => { const s = r.r(.8, 1.4); return [x, 7 * s, z, 6 * s, 11 * s, 6 * s]; }))); G.world.add(inst('cone', '#ffffff', pines.map(([x, z]) => [x, 13, z, 3.6, 4.4, 3.6])));
      const sm = propSpots(L, r, Math.round(10 * q) + 3, 30, 200, 8); sm.forEach(([x, z]) => { G.world.add(M('sph', '#ffffff', x, 1.6, z, 3.4, 3.4, 3.4)); G.world.add(M('sph', '#ffffff', x, 4.2, z, 2.4, 2.4, 2.4)); G.world.add(M('cone', '#ff8a2a', x, 4.2, z + 1.4, .4, 1.4, .4, PI / 2)); });
      addPerch(L, '#7a5a40', 'ledge');
    },
    function crystals(L, r, q, W) {   // a field of giant ice crystals
      G.world.add(ground('#d8ecff', noiseTex('snow', '#eef4fb', .08, 50)));
      const cr = propSpots(L, r, Math.round(90 * q) + 10, 40, 700, 9); G.world.add(inst('oct', mat('#bfe8ff', { emissive: new THREE.Color('#5ab8ff'), emissiveIntensity: .25 }), cr.map(([x, z]) => { const s = r.r(4, 16); return [x, s * .9, z, s * .7, s * 2.4, s * .7, r.r(0, 3), r.pick(['#bfe8ff', '#d8c8ff', '#c8fff0']), r.r(-.3, .3)]; })));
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
      const tr = propSpots(L, r, Math.round(220 * q), 25, 700, 7); G.world.add(inst('cyl8', '#7a5034', tr.map(([x, z]) => [x, 2.5, z, 1, 5, 1]))); G.world.add(inst('sph', '#ffffff', tr.map(([x, z]) => { const s = r.r(5, 9); return [x, 5 + s * .5, z, s, s * .9, s, 0, r.pick(['#4aa04a', '#5ab45a', '#3a9040', '#6ac060'])]; })));
      const fl = propSpots(L, r, Math.round(400 * q), 15, 300, 4); G.world.add(inst('sphLo', '#ffffff', fl.map(([x, z]) => [x, .5, z, 1, 1, 1, 0, r.pick(['#ff5a6a', '#ffe14a', '#ffffff', '#ff9ad8', '#9b7bff'])]), false));
      propSpots(L, r, Math.round(14 * q) + 4, 30, 300, 9).forEach(([x, z]) => { const s = r.r(1.5, 4), c = r.pick(['#ff4a4a', '#ff8a2a', '#c87aff']); G.world.add(M('cyl8', '#fff4e0', x, s * 1.2, z, s * .7, s * 2.4, s * .7)); G.world.add(M('sph', c, x, s * 2.4, z, s * 3, s * 1.6, s * 3)); for (let k = 0; k < 4; k++) G.world.add(M('sphLo', '#ffffff', x + Math.cos(k * 1.7) * s * .9, s * 2.9, z + Math.sin(k * 1.7) * s * .9, s * .5, s * .3, s * .5)); });
      addPerch(L, '#8a6040', 'treehouse');
    },
    function redwood(L, r, q, W) {   // a few huge trees with ferns and logs
      G.world.add(ground('#4a7a3a', noiseTex('grass', '#4f7a3f', .2, 60)));
      const tr = propSpots(L, r, Math.round(60 * q) + 8, 70, 700, 14); G.world.add(inst('cyl8', '#8a4a2a', tr.map(([x, z]) => { const s = r.r(.8, 1.5); return [x, 22 * s, z, 4 * s, 44 * s, 4 * s]; }))); G.world.add(inst('cone', '#ffffff', tr.map(([x, z], i) => { const s = r.r(.9, 1.4); return [x, 48 * s, z, 18 * s, 30 * s, 18 * s, 0, ['#2a5a2a', '#3a6a30', '#204a28'][i % 3]]; })));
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
