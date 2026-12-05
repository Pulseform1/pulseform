  /* ---------- 79 kit effects, second part: the C abilities, Vanta, aiming previews, and the energy look ----------
     ENERGY: one shader for everything made of light (Phase Front, the Duel Field's dome, Overcharge's charge, a Slow Field,
     wards): a drifting hex lattice whose cells flicker, scan lines climbing it, a rim that brightens where you see it edge
     on, and a pulse it can be struck with. PREVIEWS: while you hold an ability ready, where it will go is drawn in the
     world in your operative's colour: a ring where it lands, a dotted arc for a throw, a ghost of a wall, a line for a beam.
     Everything is made up front (buildKitFx2) so nothing compiles in the middle of a round. */
  const ENERGY_VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }';
  const ENERGY_FS = [
    'uniform vec3 col; uniform float t, op, hexS, scan, rim, pulse, base; uniform vec2 rep; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW;',
    'float hexd(vec2 p){ p = abs(p); return max(dot(p, vec2(.5, .8660254)), p.x); }',
    'vec4 hexg(vec2 p){ vec2 r = vec2(1., 1.7320508), h = r * .5; vec2 a = mod(p, r) - h, b = mod(p - h, r) - h; vec2 g = dot(a, a) < dot(b, b) ? a : b; return vec4(g, p - g); }',
    'void main(){ vec4 H = hexg(vUv * rep * hexS + vec2(0., t * .12)); float e = .5 - hexd(H.xy), edge = smoothstep(.07, .0, e) * step(.001, hexS);',
    '  float cell = fract(sin(dot(floor(H.zw * 10.), vec2(12.9898, 78.233))) * 43758.5453), flick = step(.93, fract(cell * 7.31 + t * .5)) * .7;',
    '  float sc = scan * pow(.5 + .5 * sin(vW.y * 14. - t * 5.), 6.), fr = pow(1. - abs(dot(normalize(vN), vV)), 2.2) * rim;',
    '  float a = op * (base + edge * .65 + flick * .4 * step(.001, hexS) + sc * .5 + fr + pulse);',
    '  vec3 c = mix(col * .55, col, clamp(edge + fr + pulse, 0., 1.)) + vec3(1.) * (edge * .25 + pulse * .6 + flick * .15);',   // (deeper in the cells, hot at the edges)
    '  gl_FragColor = vec4(c, clamp(a * .85, 0., .92)); }'].join('\n');
  function energyMat(col, o = {}) {
    const m = new THREE.ShaderMaterial({ uniforms: { col: { value: new THREE.Color(col) }, t: { value: 0 }, op: { value: o.op == null ? 1 : o.op }, hexS: { value: o.hex == null ? 3 : o.hex }, scan: { value: o.scan || 0 }, rim: { value: o.rim == null ? .7 : o.rim }, pulse: { value: 0 }, base: { value: o.base == null ? .12 : o.base }, rep: { value: new THREE.Vector2(o.rx || 1, o.ry || 1) } },
      vertexShader: ENERGY_VS, fragmentShader: ENERGY_FS, transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide });   // (normal blending by default: on a bright map, light added to light is only white)
    (X.kf2mats || (X.kf2mats = [])).push(m); return m;
  }
  function buildKitFx2() {
    const add = o => { X.scene.add(o); o.visible = false; return o; }, glowT = X.glowT || (X.glowT = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
    const basic = (col, o) => new THREE.MeshBasicMaterial(Object.assign({ color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }, o || {}));
    const smokeT = canvasTex(128, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 30 + Math.random() * 68, y = 30 + Math.random() * 68, r = 14 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } });
    const sprite = (col, s, blend = THREE.AdditiveBlending, map = glowT) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, color: col, transparent: true, depthWrite: false, blending: blend, toneMapped: false })); sp.scale.setScalar(s); return sp; };
    const flat = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; return m; };
    const K = X.kf2 = { glowT };
    // previews
    K.pvRing = add(flat(new THREE.RingGeometry(.86, 1, 56), basic('#ffffff', { opacity: .95, blending: THREE.NormalBlending }))); K.pvDisc = add(flat(new THREE.CircleGeometry(1, 48), basic('#ffffff', { opacity: .2, blending: THREE.NormalBlending })));
    { const n = 40, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); K.pvArc = add(new THREE.Points(geo, new THREE.PointsMaterial({ size: .2, map: glowT, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))); K.pvArc.frustumCulled = false; }
    K.pvWall = add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), energyMat('#ffffff', { hex: 6, op: .55, scan: 1, rx: 2 })));
    K.pvBeam = add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1, 6, 1, true), basic('#ffffff', { opacity: .7 }))); K.pvBeam.geometry.translate(0, .5, 0); K.pvBeam.geometry.rotateX(Math.PI / 2);   // (laid along +z, one long)
    K.pvMark = add(sprite('#ffffff', .8, THREE.NormalBlending));
    // Phase Front, the Duel Field, a Slow Field
    K.fronts = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), energyMat(OPS.vanta.col, { hex: 5, scan: 1, rx: 2, base: .16, rim: 0 })); m.position.y = 1.5; g.add(m);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(6, .05, .05), basic(OPS.vanta.col)); edge.position.y = 3; g.add(edge); const foot = edge.clone(); foot.position.y = .02; g.add(foot); g.userData = { m, edge, foot }; K.fronts.push(add(g)); }
    K.domes = []; for (let i = 0; i < 2; i++) { const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2), shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#160a1e', transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide }));
      const skin = new THREE.Mesh(geo, energyMat(OPS.vanta.col, { hex: 10, rim: 1.3, scan: .6, rx: 4, ry: 1, base: .06 })), floor = flat(new THREE.RingGeometry(.97, 1, 72), basic(OPS.vanta.col, { opacity: .9 })); floor.position.y = .03; g.add(shade, skin, floor); g.userData = { shade, skin, floor }; K.domes.push(add(g)); }
    K.fields = []; for (let i = 0; i < 2; i++) { const g = new THREE.Group(), disc = flat(new THREE.CircleGeometry(1, 48), energyMat('#9fe8ff', { hex: 7, rim: 0, base: .14 })), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, TAU, 0, Math.PI / 2), energyMat('#9fe8ff', { hex: 0, rim: 1, base: .0, scan: .5 })), rim = flat(new THREE.RingGeometry(.96, 1, 56), basic('#c8f4ff', { opacity: .8 }));
      disc.position.y = .04; rim.position.y = .05; dome.scale.set(1, .35, 1); g.add(disc, dome, rim); g.userData = { disc, dome, rim }; K.fields.push(add(g)); }
    // Overcharge's charge: a turning hex with a hot core; and wards round a fighter
    K.hexes = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), hx = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .07, 6), energyMat(OPS.vanta.col, { hex: 0, rim: 1, base: .5 })); hx.rotation.x = Math.PI / 2; const core = sprite('#ffffff', .45), halo = sprite(OPS.vanta.col, 1.2); g.add(hx, core, halo); g.userData = { hx, core, halo }; K.hexes.push(add(g)); }
    K.wards = []; for (let i = 0; i < 5; i++) K.wards.push(add(new THREE.Mesh(new THREE.SphereGeometry(.62, 24, 16), energyMat(OPS.vanta.col, { hex: 6, rim: 1.2, base: .02, op: .8 }))));
    // the lobbed ones in flight, Gloom's dark, the Watcher, a Tether's anchor, Sunder's bolt, the Duel Field's beam, Flashpoint's flight
    const lobM = new THREE.MeshLambertMaterial({ color: LC('#2a2e36') }), lobM2 = new THREE.MeshLambertMaterial({ color: LC('#8a95a6') });
    K.lobs = []; for (let i = 0; i < 6; i++) {   // a thrown canister: a dark body with metal end caps and a glowing band in its thrower's colour; it tumbles
      const g = new THREE.Group(), core = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 6, 16), basic('#ffffff', { blending: THREE.NormalBlending, transparent: false })), halo = sprite('#ffffff', .6); core.rotation.x = Math.PI / 2;
      g.add(kcyl(.042, .042, .12, 10, lobM, 0, 0, 0), kcyl(.03, .046, .025, 10, lobM2, 0, .07, 0), kcyl(.046, .03, .025, 10, lobM2, 0, -.07, 0), kcyl(.012, .012, .03, 6, lobM2, 0, .095, 0), core, halo); bakeKit(g, [core]); g.userData = { core, halo }; K.lobs.push(add(g)); }
    K.glooms = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), puffs = []; for (let k = 0; k < 10; k++) { const s = sprite('#1a0f2a', 2, THREE.NormalBlending, smokeT); s.material.opacity = .9; g.add(s); puffs.push(s); } const glow = sprite(OPS.vex.col, 3); g.add(glow); g.userData = { puffs, glow }; K.glooms.push(add(g)); }
    K.eyes = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), new THREE.MeshBasicMaterial({ color: '#e8fffb' })), iris = new THREE.Mesh(new THREE.TorusGeometry(.055, .014, 6, 18), basic(OPS.iris.col, { blending: THREE.NormalBlending, transparent: false })), pupil = new THREE.Mesh(new THREE.CircleGeometry(.03, 12), new THREE.MeshBasicMaterial({ color: '#06201c' }));
      iris.position.z = -.075; pupil.position.z = -.088; pupil.rotation.y = Math.PI; const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.tan(.9) * 6, 6, 24, 1, true), energyMat(OPS.iris.col, { hex: 0, rim: 0, base: .08, scan: 1 })); cone.rotation.x = Math.PI / 2; cone.position.z = -3;
      const halo = sprite(OPS.iris.col, .7); g.add(ball, iris, pupil, cone, halo); g.userData = { iris, cone, halo }; K.eyes.push(add(g)); }
    // Wraith's Tether: a small cursed box, dark iron banded in her light, a rune turning under it and a glow inside its seams
    K.anchors = []; for (let i = 0; i < 4; i++) { const g = new THREE.Group(), box = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), new THREE.MeshBasicMaterial({ color: '#16121f' })),
        edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.42, .42, .42)), new THREE.LineBasicMaterial({ color: OPS.wraith.col, transparent: true, toneMapped: false })),
        band = new THREE.Mesh(new THREE.BoxGeometry(.43, .06, .43), basic(OPS.wraith.col, { opacity: .8 })), eye = sprite('#dfe6ff', .35), ring = flat(new THREE.RingGeometry(.35, .42, 6), basic(OPS.wraith.col)), ring2 = flat(new THREE.RingGeometry(.5, .53, 32), basic('#ffffff', { opacity: .35 }));
      box.add(body, edge, band, eye); box.position.y = .3; ring.position.y = ring2.position.y = .03; g.add(box, ring, ring2); g.userData = { box, edge, band, eye, ring, ring2 }; K.anchors.push(add(g)); }
    K.sunders = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), streak = new THREE.Mesh(new THREE.CylinderGeometry(.03, .09, 2.4, 8, 1, true), basic(OPS.vanta.col)); streak.geometry.rotateX(Math.PI / 2); const head = sprite('#ffffff', .7), halo = sprite(OPS.vanta.col, 1.8); g.add(streak, head, halo); K.sunders.push(add(g)); }
    K.beams = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 8, 1, true), basic(OPS.vanta.col)); m.geometry.translate(0, .5, 0); m.geometry.rotateX(Math.PI / 2); m.userData.t = 9; K.beams.push(add(m)); }
    K.flights = []; for (let i = 0; i < 2; i++) { const s = sprite('#fff6d6', .5); s.userData.t = 9; K.flights.push(add(s)); }
    // Vex: Gloom's shadow in flight (a dark head and a smoky tail), and the dark curling round a veiled Vex
    K.shades = []; for (let i = 0; i < 3; i++) { const g = new THREE.Group(), puffs = []; for (let k = 0; k < 12; k++) { const s = sprite(k % 3 ? '#1a0f2a' : '#2a1848', 1.6, THREE.NormalBlending, smokeT); s.material.opacity = .85; g.add(s); puffs.push(s); }
      const glow = sprite(OPS.vex.col, 2.4); g.add(glow); g.userData = { puffs, glow }; K.shades.push(add(g)); }
    K.veils = []; for (let i = 0; i < 2; i++) { const g = new THREE.Group(), puffs = []; for (let k = 0; k < 9; k++) { const s = sprite('#120a20', 1, THREE.NormalBlending, smokeT); s.material.opacity = .7; g.add(s); puffs.push(s); }
      const ring = flat(new THREE.RingGeometry(.55, .75, 40), basic(OPS.vex.col, { opacity: .7 })); ring.position.y = .04; g.add(ring); g.userData = { puffs, ring }; K.veils.push(add(g)); }
    // Shockwave: the ball (a white-hot core in a yellow glow, crackling) and the live circles it leaves on the ground
    { const NC = OPS.nova.col, bolt = n => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#fffbe0', transparent: true, toneMapped: false, depthWrite: false })); l.frustumCulled = false; return l; };
      K.nballs = []; for (let i = 0; i < 2; i++) { const g = new THREE.Group(), core = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), basic('#fffbe6')), shell = new THREE.Mesh(new THREE.SphereGeometry(.24, 18, 12), energyMat(NC, { hex: 3, rim: 1.4, base: .25 })), halo = sprite(NC, 1.3), bolts = [bolt(7), bolt(7), bolt(7)];
        g.add(core, shell, halo, ...bolts); g.userData = { core, shell, halo, bolts }; K.nballs.push(add(g)); }
      K.nzaps = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(), disc = flat(new THREE.CircleGeometry(1, 48), basic(NC, { opacity: .2, blending: THREE.NormalBlending })), ring = flat(new THREE.RingGeometry(.93, 1, 64), basic(NC)), dash = flat(new THREE.RingGeometry(.72, .78, 48, 1, 0, TAU * .7), basic('#fffbe0', { opacity: .6 })), arcs = [bolt(9), bolt(9), bolt(9), bolt(9)];
        disc.position.y = .02; ring.position.y = dash.position.y = .03; g.add(disc, ring, dash, ...arcs); g.userData = { disc, ring, dash, arcs }; K.nzaps.push(add(g)); } }
    // bursts: rings across the floor, shells that swell and fade, pillars of light (a pool each)
    K.bRings = []; for (let i = 0; i < 8; i++) K.bRings.push(add(flat(new THREE.RingGeometry(.86, 1, 48), basic('#ffffff'))));
    K.bShells = []; for (let i = 0; i < 6; i++) K.bShells.push(add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), energyMat('#ffffff', { hex: 5, rim: 1.2, base: .1 }))));
    K.bPillars = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), energyMat('#ffffff', { hex: 0, rim: .8, base: .25, scan: 1 })); m.geometry.translate(0, .5, 0); K.bPillars.push(add(m)); }
    K.bursts = [];
    // other players' readied abilities: a glow in the hand
    K.rdy = []; for (let i = 0; i < 6; i++) K.rdy.push(add(sprite('#ffffff', .4)));
    buildKitFx3();   // (79-kitfx3: Tessel)
  }
  // a burst: kind 'ring' | 'shell' | 'pillar', where, colour, size, how long
  function burst(kind, x, y, z, col, r, T, h) { const K = X && X.kf2; if (!K) return; K.bursts.push({ kind, x, y, z, col, r, T, t: 0, h: h || 3 }); }
  // the preview for a readied ability: what kind, and where (from the same sums the ability uses)
  const PV = { talonx: 'bow', vexq: 'spot', vexe: 'spot', vexx: 'spot', axiomx: 'self', bastionq: 'wall', embere: 'haze', talone: 'floor', axiomq: 'floor', axiome: 'wire', bastionc: 'lob', wraithc: 'floor',
    emberq: 'lob', emberx: 'lob', vexc: 'beam', talonc: 'lob', axiomc: 'lob', novae: 'lob', talonq: 'dart', irisc: 'lob', irise: 'lob', emberc: 'curve', vantac: 'front', vantaq: 'beam', vantax: 'zone', wraithe: 'run',
    tesselc: 'lob', tesselq: 'lob', tessele: 'line', tesselx: 'house', meridianc: 'lob' };
  const PV_R = { vexq: .9, irisc: .5, irise: .5, vexe: 3.8, vexx: 1, axiomx: 14, emberq: 3.2, emberx: 5.5, vexc: 6, talonc: 3.5, axiomc: 5, wraithe: 1.2, talone: 1.3, axiomq: .6, axiome: 2.2, bastionc: 6, wraithc: .5, novae: 4.5, tesselc: 3.4, tesselq: 4.5, meridianc: 1.3 };
  function previewFrame(P) {
    const K = X.kf2; for (const k of ['pvRing', 'pvDisc', 'pvArc', 'pvWall', 'pvBeam', 'pvMark']) K[k].visible = false; hidePreviewTessel();
    K.pvBeam.material.depthTest = true; K.pvBeam.renderOrder = 0;   // (only the ult bow's outline shows through the walls)
    X.pvMini = null;   // (the same spot, for the minimap: 92-hud draws it while you aim)
    if (!P || !P.alive || !P.rdy || P.net) return; const key = P.op + P.rdy, kind = PV[key]; if (!kind) return;
    const d = abData(P, P.rdy, false), col = (OPS[P.op] || OPS.vex).col, pulse = .75 + .25 * Math.sin(X.t * 6), R = PV_R[key] || 1;
    const ring = (x, y, z, r, bad) => { X.pvMini = { x, z, r, col: bad ? WARN : col }; K.pvRing.visible = K.pvDisc.visible = true; K.pvRing.position.set(x, y + .04, z); K.pvDisc.position.set(x, y + .035, z); K.pvRing.scale.setScalar(r); K.pvDisc.scale.setScalar(r); K.pvRing.material.color.set(bad ? WARN : col); K.pvDisc.material.color.set(bad ? WARN : col); K.pvRing.material.opacity = .95 * pulse; K.pvRing.rotation.z = X.t * .5; };
    if (!d) { const S = castShot(P, viewDir(P.yaw, P.pitch)); K.pvMark.visible = true; K.pvMark.position.set(S.end[0], S.end[1], S.end[2]); K.pvMark.material.color.set(WARN); return; }   // nowhere it can go
    if (key === 'vexq') { ring(d.x, d.y, d.z, R * (1 + .08 * Math.sin(X.t * 8))); K.pvMark.visible = true; K.pvMark.position.set(d.x, d.y + 1, d.z); K.pvMark.material.color.set(col); K.pvMark.scale.setScalar(.35 + .1 * pulse); }   // Blink: where you will stand
    else if (kind === 'spot') ring(d.x, hAt(d.x, d.z), d.z, R);
    else if (kind === 'self') ring(P.x, P.y, P.z, R);
    else if (kind === 'floor') ring(d.x, hAt(d.x, d.z), d.z, R);
    else if (kind === 'mark') { K.pvMark.visible = true; K.pvMark.position.set(d.x, d.y, d.z); K.pvMark.material.color.set(col); K.pvMark.scale.setScalar(.5 * pulse + .2); if (key === 'novae') ring(d.x, d.y - 1, d.z, R); }
    else if (kind === 'eye') { K.pvMark.visible = true; K.pvMark.position.set(d.x, d.y, d.z); K.pvMark.material.color.set(col); K.pvMark.scale.setScalar(.6 * pulse); }
    else if (kind === 'lob' || kind === 'dart') {   // the throw, flown ahead: dots along its path, a ring where it comes down
      const pos = K.pvArc.geometry.attributes.position, g2 = d.g != null ? d.g : kind === 'dart' ? 4 : key === 'irise' ? 11 : key === 'emberq' || key === 'emberx' ? 14 : LOB_G; let x = d.x, y = d.y, z = d.z, vx = d.vx, vy = d.vy, vz = d.vz, n = 0, landed = false, bounce = d.b != null ? d.b : key === 'talonc' || key === 'irise' ? 1 : key === 'novae' ? 2 : 0, rb = key === 'novae' ? .72 : key === 'irise' ? .5 : key === 'talonq' ? .75 : key === 'talonc' ? .7 : .45, first = null;
      for (let s = 0; s < 160 && n < 40; s++) { const dt2 = 1 / 40; vy -= g2 * dt2; const sp = Math.hypot(vx, vy, vz) || 1, st = sp * dt2, hit = rayGrid(x, y, z, vx / sp, vy / sp, vz / sp, st + .05);
        if (hit < st + .05) { x += vx / sp * Math.max(0, hit - .08); y += vy / sp * Math.max(0, hit - .08); z += vz / sp * Math.max(0, hit - .08); if (!first) first = [x, y, z]; if (bounce-- > 0 && (kind !== 'dart' || d.b != null)) { const nn = rayN, dot = vx * nn[0] + vy * nn[1] + vz * nn[2]; vx = (vx - 2 * dot * nn[0]) * rb; vy = (vy - 2 * dot * nn[1]) * rb; vz = (vz - 2 * dot * nn[2]) * rb; if (key === 'novae' && nn[1] > .5) vy = Math.max(vy, 4.2); continue; } landed = true; break; }
        x += vx * dt2; y += vy * dt2; z += vz * dt2; if (s % 2 === 0) { pos.setXYZ(n++, x, y, z); } }
      for (let i = n; i < 40; i++) pos.setXYZ(i, x, y, z); pos.needsUpdate = true; K.pvArc.visible = true; K.pvArc.material.color.set(col); K.pvArc.material.opacity = .9;
      if (key === 'novae' && first) ring(first[0], groundAt(first[0], first[2], first[1] + .1), first[2], R); else if (landed && kind === 'lob') ring(x, hAt(x, z), z, R); else if (landed) { K.pvMark.visible = true; K.pvMark.position.set(x, y, z); K.pvMark.material.color.set(col); } }
    else if (kind === 'wall' || kind === 'haze' || kind === 'front') {
      let cx, cz, w, h = 3, ax; if (kind === 'wall') { cx = d.x; cz = d.z; ax = d.ax; w = 5.2; } else if (kind === 'haze') { cx = d.x; cz = d.z; ax = Math.abs(d.pz) > Math.abs(d.px) ? 1 : 0; w = 9.4; h = 2.6; } else { cx = d.x + (d.ax ? d.dir * 1.2 : 0); cz = d.z + (d.ax ? 0 : d.dir * 1.2); ax = d.ax; w = 6; }
      X.pvMini = { x: cx, z: cz, w: ax ? .5 : w, d: ax ? w : .5, col };
      K.pvWall.visible = true; K.pvWall.position.set(cx, hAt(cx, cz) + h / 2, cz); K.pvWall.scale.set(ax ? .12 : w, h, ax ? w : .12); K.pvWall.material.uniforms.col.value.set(col); K.pvWall.material.uniforms.op.value = .45 + .15 * pulse;
      if (kind === 'front') { const L = 14, ex = cx + (d.ax ? d.dir * L : 0), ez = cz + (d.ax ? 0 : d.dir * L); K.pvBeam.visible = true; K.pvBeam.position.set(cx, hAt(cx, cz) + .05, cz); K.pvBeam.lookAt(ex, hAt(cx, cz) + .05, ez); K.pvBeam.scale.set(3, 3, L); K.pvBeam.material.color.set(col); K.pvBeam.material.opacity = .45; } }
    else if (kind === 'bow') { const q = P.draw ? Math.min(1, P.draw.t / DRAW_T.x) : 0, c = X.camera.position, v = viewDir(P.yaw, P.pitch), sx = c.x + v[0] * .8, sy = c.y - .2 + v[1] * .8, sz = c.z + v[2] * .8;   // the ult bow: a red outline along the shot, through up to 4 walls, brighter as it draws
      K.pvBeam.visible = q > 0; K.pvBeam.position.set(sx, sy, sz); K.pvBeam.lookAt(c.x + v[0] * d.L, c.y + v[1] * d.L, c.z + v[2] * d.L); K.pvBeam.scale.set(1.5 + 3 * q, 1.5 + 3 * q, d.L); K.pvBeam.material.color.set('#ff3a2a'); K.pvBeam.material.depthTest = false; K.pvBeam.renderOrder = 5; K.pvBeam.material.opacity = (.25 + .6 * q) * (q >= 1 ? .8 + .2 * Math.sin(X.t * 30) : 1); }
    else if (kind === 'line' || kind === 'house') previewTessel(P, d, kind, col, pulse);
    else if (kind === 'wire') { const y = d.y + WIRE.h, L = Math.hypot(d.bx - d.ax, d.bz - d.az); K.pvBeam.visible = true; K.pvBeam.position.set(d.ax, y, d.az); K.pvBeam.lookAt(d.bx, y, d.bz); K.pvBeam.scale.set(1.6, 1.6, L); K.pvBeam.material.color.set(col); K.pvBeam.material.opacity = .8 * pulse; ring((d.ax + d.bx) / 2, d.y, (d.az + d.bz) / 2, .4); }   // (Tripwire: the wire across the doorway)
    else if (kind === 'curve') { const pos = K.pvArc.geometry.attributes.position, e = eyeY(P); for (let i = 0; i < 40; i++) { const q = i / 39, a = Math.min(1, q * 2), b = Math.max(0, q * 2 - 1); pos.setXYZ(i, lp(P.x, d.ax, a) + (d.x - d.ax) * b, e + .3 * q, lp(P.z, d.az, a) + (d.z - d.az) * b); } pos.needsUpdate = true; K.pvArc.visible = true; K.pvArc.material.color.set(col); K.pvMark.visible = true; K.pvMark.position.set(d.x, d.y, d.z); K.pvMark.material.color.set('#fff6d6'); }
    else if (kind === 'run') { const pos = K.pvArc.geometry.attributes.position, e = P.y + .08; let x = d.x, z = d.z, n = 0; for (let s = 0; s < 40; s++) { const nx = x + d.dx * .55, nz = z + d.dz * .55; if (blocked(nx, nz, P.y)) break; x = nx; z = nz; pos.setXYZ(n++, x, hAt(x, z) + .08, z); } for (let i = n; i < 40; i++) pos.setXYZ(i, x, hAt(x, z) + .08, z); pos.needsUpdate = true; K.pvArc.visible = true; K.pvArc.material.color.set(col); ring(x, hAt(x, z), z, .6); }   // Mirage: where the copy will run
    else if (kind === 'zone') { ring(d.px, d.py, d.pz, 5, !d.t); if (d.t && M.byKey[d.t]) { const v = M.byKey[d.t]; K.pvMark.visible = true; K.pvMark.position.set(ipos(v, 'x'), ipos(v, 'y') + 2.3, ipos(v, 'z')); K.pvMark.material.color.set(col); K.pvMark.scale.setScalar(.45 * pulse + .25); } }   // (Duel Field: the circle it opens, and whoever it would take)
    else if (kind === 'beam') { const c = X.camera.position, v = viewDir(P.yaw, P.pitch), L = 35, sx = c.x + v[0] * .8, sy = c.y - .25 + v[1] * .8, sz = c.z + v[2] * .8;   // (from the camera itself, so it never swims against the view)
      K.pvBeam.visible = true; K.pvBeam.position.set(sx, sy, sz); K.pvBeam.lookAt(c.x + v[0] * L, c.y + v[1] * L, c.z + v[2] * L); K.pvBeam.scale.set(1, 1, L); K.pvBeam.material.color.set(col); K.pvBeam.material.opacity = .55 * pulse;
      if (key === 'vantax' && d.t) { K.pvMark.visible = true; K.pvMark.position.set(ex, ey, ez); K.pvMark.material.color.set(col); K.pvMark.scale.setScalar(1.1 * pulse); } }
  }
  function kitFx2(dt) {
    const K = X.kf2, K2 = M.kit; if (!K || !K2) return; const P = me(), Vw = viewer();
    for (const m of X.kf2mats) m.uniforms.t.value = X.t;
    const list = (pool, items, fn) => pool.forEach((m, i) => { const it = items && items[i]; m.visible = !!it; if (it) fn(m, it, i); });
    previewFrame(P);
    // Gloom: the shadow's head where it has got to, its tail stretched back along its line, swirling
    list(K.shades, K2.shades, (g, G2, i) => { const u = g.userData, px = G2.x + G2.dx * G2.s, py = G2.y + G2.dy * G2.s, pz = G2.z + G2.dz * G2.s, end = G2.s > SHADE.len - 3 ? (SHADE.len - G2.s) / 3 : 1; g.position.set(px, py, pz);
      u.puffs.forEach((s, k) => { const back = k * .55, w = Math.sin(X.t * 5 + k * 1.7) * .5, a = k / 12; s.position.set(-G2.dx * back + w * G2.dz, Math.cos(X.t * 4 + k) * .35 - G2.dy * back, -G2.dz * back - w * G2.dx); s.scale.setScalar((2.6 - a * 1.4) * (.9 + .1 * Math.sin(X.t * 7 + k))); s.material.opacity = .85 * (1 - a * .7) * end; s.material.rotation = X.t * (k % 2 ? 1 : -1) + k; });
      u.glow.material.opacity = .55 * end; });
    // a veiled Vex: dark smoke curling up round the body and a ring of light at the feet (seen by everyone)
    list(K.veils, M.fs.filter(f => f.veil && f.alive && f !== Vw && duelOk(Vw, f)), (g, f) => { const u = g.userData, q = f.veil.t / f.veil.T; g.position.set(ipos(f, 'x'), ipos(f, 'y'), ipos(f, 'z'));
      u.puffs.forEach((s, k) => { const a = X.t * 1.6 + k * TAU / 9, h = ((X.t * .6 + k / 9) % 1); s.position.set(Math.cos(a) * .45, .2 + h * 2, Math.sin(a) * .45); s.scale.setScalar(.9 + h * .6); s.material.opacity = .75 * (1 - h) * (f === P ? .35 : 1); s.material.rotation = a; });
      u.ring.rotation.z = X.t * 2; u.ring.scale.setScalar(.8 + .2 * q); u.ring.material.opacity = .5 + .3 * Math.sin(X.t * 6); });
    // Shockwave: the ball flies crackling; each circle it leaves hums until its shock goes, then flares out
    const jag = (l, pts) => { const a = l.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const p = pts[Math.min(i, pts.length - 1)]; a.setXYZ(i, p[0], p[1], p[2]); } a.needsUpdate = true; };
    list(K.nballs, K2.balls, (g, B) => { const u = g.userData, fl = .85 + Math.random() * .3; g.position.set(B.x, B.y, B.z); u.core.scale.setScalar(fl); u.shell.scale.setScalar(1 + Math.sin(X.t * 30) * .08); u.halo.material.opacity = .5 + Math.random() * .35;
      for (const l of u.bolts) { let a = Math.random() * TAU, b = Math.random() * TAU; const pts = []; for (let i = 0; i < 7; i++) { const r = .15 + i * .07; a += rnd(-.7, .7); b += rnd(-.5, .5); pts.push([Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r]); } jag(l, pts); l.material.opacity = Math.random() < .25 ? 0 : .9; } });
    list(K.nzaps, K2.zaps, (g, Z) => { const u = g.userData, grow = sm(cl(Z.t / .22, 0, 1)), out = Z.shot ? cl(Z.after / .7, 0, 1) : 0, r = Z.r * grow * (1 + out * .25);
      g.position.set(Z.x, Z.y, Z.z); u.disc.scale.setScalar(r); u.ring.scale.setScalar(r); u.dash.scale.setScalar(r); u.dash.rotation.z = X.t * (Z.k % 2 ? -1.6 : 1.6);
      const hum = Z.shot ? 1 - out : .55 + .2 * Math.sin(X.t * 22 + Z.k); u.ring.material.opacity = hum; u.disc.material.opacity = (Z.shot ? .4 * (1 - out) : .2 + .06 * Math.sin(X.t * 9)); u.dash.material.opacity = .55 * (1 - out);
      for (const l of u.arcs) { if (Z.shot && out > .5) { l.visible = false; continue; } l.visible = Math.random() < (Z.shot ? .95 : .55); if (!l.visible) continue; let a = Math.random() * TAU, rr2 = Math.random() * r * .9; const pts = []; for (let i = 0; i < 9; i++) { a += rnd(-.35, .35); rr2 = cl(rr2 + rnd(-.4, .4), 0, r); pts.push([Math.cos(a) * rr2, .05 + Math.random() * (Z.shot ? .5 : .12), Math.sin(a) * rr2]); } jag(l, pts); l.material.opacity = Z.shot ? 1 - out : .8; } });
    list(K.fronts, M.walls.filter(w => w.front), (g, w) => { const F = w.front, cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2, fade = F.hold > 4.4 ? (5 - F.hold) / .6 : 1, k = Math.min(1, w.grow);
      g.position.set(cx, hAt(F.x, F.z), cz); g.rotation.y = F.ax ? Math.PI / 2 : 0; g.scale.set(1, k, 1); g.userData.m.material.uniforms.op.value = .85 * fade; g.userData.m.material.uniforms.pulse.value = Math.max(0, g.userData.m.material.uniforms.pulse.value - dt * 3); g.userData.edge.material.opacity = g.userData.foot.material.opacity = fade; });
    // the Duel Field: a dome where it stands; inside, the dome's dark is the world outside going dim
    const duels = []; for (const f of M.fs) if (f.duel && f.duel.a === f) duels.push(f.duel);
    list(K.domes, duels, (g, D) => { g.position.set(D.x, hAt(D.x, D.z) - .1, D.z); const k = Math.min(1, (X.t - (D.vt || (D.vt = X.t))) / .4); g.scale.set(D.r * k, D.r * 1.15 * k, D.r * k); const inside = Vw && Vw.duel === D; g.userData.shade.material.opacity = inside ? .42 : .72; g.userData.skin.material.uniforms.op.value = inside ? .7 : 1; });
    list(K.fields, K2.fields, (g, F) => { const k = Math.min(1, (F.T - F.t) / .3) * Math.min(1, F.t / .5); g.position.set(F.x, F.y, F.z); g.scale.setScalar(F.r * (.6 + .4 * k)); g.userData.disc.material.uniforms.op.value = k; g.userData.dome.material.uniforms.op.value = k * .8; g.userData.rim.material.opacity = k * (.6 + .3 * Math.sin(X.t * 4)); g.userData.disc.rotation.z = X.t * .3;
      if (Math.random() < dt * 10) spark([F.x + rnd(-F.r, F.r) * .7, F.y + .1, F.z + rnd(-F.r, F.r) * .7], [0, rnd(.4, 1.2), 0], '#c8f4ff', .8); });
    list(K.hexes, K2.hexes.filter(h => h.by === P || h.by.team === P.team), (g, h) => { g.position.set(h.x, h.y + Math.sin(X.t * 3) * .06, h.z); g.userData.hx.rotation.z = X.t * 2.5; g.rotation.y = X.t; const k = Math.min(1, h.t / .4); g.scale.setScalar(k * (1 + .08 * Math.sin(X.t * 12))); g.userData.halo.material.opacity = .6 + .3 * Math.sin(X.t * 8); });
    list(K.wards, M.fs.filter(f => f.alive && f !== Vw && (f.ward > 0 || f.wardV) && duelOk(Vw, f)), (m, f) => { m.position.set(ipos(f, 'x'), ipos(f, 'y') + 1.05, ipos(f, 'z')); m.scale.set(1, 1.55, 1); m.material.uniforms.op.value = .55 + .15 * Math.sin(X.t * 5); });
    list(K.lobs, K2.lobs, (g, B, i) => { const col = (OPS[B.by.op] || OPS.vex).col; g.position.set(B.x, B.y, B.z); g.rotation.set(X.t * 11 + i, 0, X.t * 7); g.userData.halo.material.color.set(B.k === 'vexc' ? '#5a2a9a' : col); g.userData.core.material.color.set(B.k === 'vexc' ? '#8f6bff' : col); g.userData.halo.scale.setScalar(.55 + .15 * Math.sin(X.t * 20));
      if (Math.random() < .7) spark([B.x, B.y, B.z], [rnd(-.3, .3), rnd(-.2, .4), rnd(-.3, .3)], B.k === 'talonc' ? '#d8ffb0' : col, .35); });
    list(K.glooms, K2.glooms, (g, G2) => { const k = Math.min(1, (3.5 - G2.t) / .25) * Math.min(1, G2.t / .8); g.position.set(G2.x, G2.y + 1, G2.z); g.userData.puffs.forEach((s, i) => { const a = i * 2.4 + X.t * (.3 + i * .03), r = 1.2 + (i % 3) * 1.3; s.position.set(Math.cos(a) * r, Math.sin(i * 1.7 + X.t) * .6, Math.sin(a) * r); s.scale.setScalar((2.6 + (i % 4)) * k); s.material.opacity = .85 * k; s.material.rotation = X.t * .2 + i; });
      g.userData.glow.material.opacity = .5 * k; g.userData.glow.scale.setScalar(4 * k); });
    // the Watcher: big, glowing, seen by everyone near. In flight it tumbles; on a wall it stares out; hovering it bobs and
    // turns its look smoothly; each ping flares it and its cone; after the third it shrinks away in a swirl of light
    list(K.eyes, K2.eyes.filter(W => W.by.team === P.team || Math.hypot(W.x - P.x, W.z - P.z) < 45), (g, W) => { const u = g.userData, mine = W.by.team === P.team, spot = (W.flashT || 0) > X.t, fk = W.pings >= EYE_PINGS ? 1 - sm(cl((W.fade - 1) / (EYE_FADE - 1), 0, 1)) : 1, born = W.fly ? .8 : .8 + .2 * sm(cl((W.t - (W.landT || 0)) * 4, 0, 1));
      if (u.look == null || W.fly) u.look = W.yaw; else { let dl = W.yaw - u.look; dl = Math.atan2(Math.sin(dl), Math.cos(dl)); u.look += dl * Math.min(1, dt * 3); }
      const sc = 4 * born * fk * (spot ? 1.08 : 1); g.position.set(W.x, W.y + (W.mode === 'hover' ? Math.sin(X.t * 2.2 + W.x) * .06 : 0), W.z); g.scale.setScalar(Math.max(.001, sc));
      if (W.fly) g.rotation.set(X.t * 9, u.look, X.t * 5); else g.rotation.set(0, u.look, 0);
      u.cone.visible = mine && !W.fly && W.mode === 'wall' && fk > .5; u.cone.scale.setScalar(1 / Math.max(.001, sc) * 4); u.cone.position.z = -3 / Math.max(.001, sc) * 4; u.cone.material.uniforms.op.value = spot ? .9 : .3 + .08 * Math.sin(X.t * 3);
      u.halo.material.opacity = (spot ? 1 : .55 + .25 * Math.sin(X.t * 4)) * fk; u.halo.scale.setScalar(spot ? 1.3 : .9); u.iris.rotation.z = X.t * (spot ? 6 : 2);
      if (W.fly && Math.random() < .5) spark([W.x, W.y, W.z], [rnd(-.3, .3), rnd(-.3, .3), rnd(-.3, .3)], OPS.iris.col, .3);
      if (fk < 1 && fk > 0 && Math.random() < .6) { const a = Math.random() * TAU; spark([W.x + Math.cos(a) * .4, W.y, W.z + Math.sin(a) * .4], [-Math.sin(a) * 2, rnd(.5, 2), Math.cos(a) * 2], i2c(), .4); } });
    list(K.anchors, M.fs.filter(f => f.tether && duelOk(Vw, f)).map(f => f.tether), (g, T) => { const u = g.userData, hurt = T.hitT > 0 ? T.hitT / .2 : 0, dmg = 1 - (T.hp || 3) / 3; T.hitT = Math.max(0, (T.hitT || 0) - dt);
      g.position.set(T.x, T.y, T.z); u.box.position.y = .3 + Math.sin(X.t * 2.2) * .04; u.box.rotation.set(Math.sin(X.t * 1.3) * .08 + (Math.random() - .5) * hurt * .4, X.t * .6, Math.cos(X.t * 1.1) * .08); u.ring.rotation.z = X.t; u.ring2.rotation.z = -X.t * 1.6;
      const fl = .6 + .4 * Math.sin(X.t * 5) * (1 - dmg * .5) + (dmg > .5 && Math.random() < .2 ? -.5 : 0); u.band.material.opacity = fl; u.edge.material.opacity = .5 + .5 * fl; u.eye.material.opacity = (.5 + .5 * fl) * (1 + hurt); u.ring.material.opacity = .7 * (1 - dmg * .4); });
    // (Sunder is instant now: its streak is drawn by on('sunder'), and the old flying bolt shows nothing)
    list(K.sunders, [], (g, B) => { g.position.set(B.x + B.dx * B.s, B.y + B.dy * B.s, B.z + B.dz * B.s); g.lookAt(g.position.x + B.dx, g.position.y + B.dy, g.position.z + B.dz); if (Math.random() < .8) spark([g.position.x, g.position.y, g.position.z], [rnd(-.5, .5), rnd(-.5, .5), rnd(-.5, .5)], OPS.vanta.col, .3); });
    for (const m of K.beams) { const u = m.userData; u.t += dt; m.visible = u.t < .45; if (m.visible) { m.material.opacity = 1 - u.t / .45; m.scale.x = m.scale.y = 1 + u.t * 4; } }
    for (const s of K.flights) { const u = s.userData; u.t += dt; s.visible = u.t < .55; if (s.visible && u.d) { const q = u.t / .55, a = Math.min(1, q * 2), b = Math.max(0, q * 2 - 1); s.position.set(lp(u.x0, u.d.ax, a) + (u.d.x - u.d.ax) * b, lp(u.y0, u.d.y, q), lp(u.z0, u.d.az, a) + (u.d.z - u.d.az) * b); s.scale.setScalar(.5 + .2 * Math.sin(X.t * 30)); if (Math.random() < .8) spark([s.position.x, s.position.y, s.position.z], [0, 0, 0], '#ffd27a', .25); } }
    // bursts
    const live = K.bursts.filter(b => (b.t += dt) < b.T); K.bursts = live; const byKind = k => live.filter(b => b.kind === k);
    list(K.bRings, byKind('ring'), (m, b) => { const q = b.t / b.T, e = 1 - Math.pow(1 - q, 3); m.position.set(b.x, b.y + .05, b.z); m.scale.setScalar(.2 + e * b.r); m.material.color.set(b.col); m.material.opacity = 1 - q; });
    list(K.bShells, byKind('shell'), (m, b) => { const q = b.t / b.T, e = 1 - Math.pow(1 - q, 2.5); m.position.set(b.x, b.y, b.z); m.scale.setScalar(.2 + e * b.r); m.material.uniforms.col.value.set(b.col); m.material.uniforms.op.value = 1 - q; m.material.uniforms.pulse.value = (1 - q) * .4; });
    list(K.bPillars, byKind('pillar'), (m, b) => { const q = b.t / b.T; m.position.set(b.x, b.y, b.z); m.scale.set(b.r * (1 - q * .5), b.h * Math.min(1, q * 5), b.r * (1 - q * .5)); m.material.uniforms.col.value.set(b.col); m.material.uniforms.op.value = 1 - q; });
    // other players holding an ability ready: it glows in their off hand
    for (const f of M.fs) if (f.leech && f.alive && f !== Vw && Math.random() < .5) spark([ipos(f, 'x') + rnd(-.1, .1), ipos(f, 'y') + 1.15, ipos(f, 'z') + rnd(-.1, .1)], [rnd(-.3, .3), rnd(.1, .6), rnd(-.3, .3)], OPS.talon.col, .35);   // (a Snare stuck on them: green sparks at the chest)
    for (const f of M.fs) if (f.heal && f.alive && Math.random() < .45) { const a = Math.random() * TAU; spark([ipos(f, 'x') + Math.cos(a) * .35, ipos(f, 'y') + rnd(.2, 1.4), ipos(f, 'z') + Math.sin(a) * .35], [0, rnd(.8, 1.6), 0], Math.random() < .5 ? '#7dff9a' : '#d8ffe0', .5); }   // (Patch: green motes rising round whoever is healing)
    list(K.rdy, M.fs.filter(f => f !== Vw && f.alive && f.rdy && duelOk(Vw, f) && (f.team === P.team || canSee(P, f) || f.reveal > 0)), (s, f) => { const y = f.yaw, rx = Math.cos(y), rz = -Math.sin(y), fx = -Math.sin(y), fz = -Math.cos(y); s.position.set(ipos(f, 'x') - rx * .24 + fx * .38, ipos(f, 'y') + 1.2 + lp(0, -.4, f.crouch), ipos(f, 'z') - rz * .24 + fz * .38);   // (in the off hand: left of them and ahead)
      s.material.color.set((OPS[f.op] || OPS.vex).col); s.scale.setScalar(.35 + .1 * Math.sin(X.t * 12)); });
    // Mirage: each copy drawn as the operative itself, running (the red edge a rival gets, too), shimmering as it fades
    // (the copies are kept and used again, never rebuilt: a whole operative built mid-fight cost a frame; one or two are
    // even built ahead, a frame at a time, for each side with a Wraith on it)
    { const live = new Set(); X.decoyF = X.decoyF || new Map(); X.decoyPool = X.decoyPool || [];
      for (const w of M.fs) { if (!OPS[w.op] || !OPS[w.op].e || OPS[w.op].e.n !== OPS.wraith.e.n) continue; const have = X.decoyPool.filter(q => q.op === w.op && q.team === w.team).length + [...X.decoyF.values()].filter(q => q.op === w.op && q.team === w.team).length;
        if (have < 2) { const q = fighter({ op: w.op, key: 'mirage-pool' + X.decoyPool.length + w.team, name: '', team: w.team }); q.decoy = true; q.guns = Object.assign({}, w.guns); q.slot = w.slot; q.skins = Object.assign({}, w.skins || {}); Object.assign(q, { x: w.x, y: -50, z: w.z, px: w.x, py: -50, pz: w.z, alive: true }); updateAgent(q, dt); const A = X.agents.get(q); if (A) A.visible = false; X.decoyPool.push(q); break; } }
      for (const D of K2.decoys) { if (D.popped || !duelOk(Vw, D.by)) continue; live.add(D.id); let f = X.decoyF.get(D.id);
        if (!f) { const pi = X.decoyPool.findIndex(q => q.op === D.by.op && q.team === D.by.team); f = pi >= 0 ? X.decoyPool.splice(pi, 1)[0] : fighter({ op: D.by.op, key: 'mirage' + D.id, name: '', team: D.by.team }); f.decoy = true; f.guns = Object.assign({}, D.by.guns); f.slot = D.by.slot; f.skins = Object.assign({}, D.by.skins || {}); X.decoyF.set(D.id, f); }
        Object.assign(f, { x: D.x, y: D.y, z: D.z, px: D.x, py: D.y, pz: D.z, vx: D.moving ? D.dx * SPD : 0, vz: D.moving ? D.dz * SPD : 0, yaw: Math.atan2(-D.dx, -D.dz), pitch: 0, alive: true, walkT: D.walkT, crouch: 0, ground: true, sprinting: false });
        updateAgent(f, dt); const A = X.agents.get(f); if (A) A.visible = !(D.t < .4 && Math.random() < .5); }   // (it flickers out at the end)
      for (const [id, f] of X.decoyF) if (!live.has(id)) { const A = X.agents.get(f); if (A) A.visible = false; X.decoyF.delete(id); X.decoyPool.push(f); } }
    // Gloom: the fog closes in round you while it lasts
    { const k = Vw && Vw.murk > 0 ? Math.min(1, Vw.murk / .4, (3.5 - Vw.murk) / .25 + .2) : 0, fog = X.scene.fog;
      if (k > 0) { if (!X.murkBase) X.murkBase = { near: fog.near, far: fog.far, col: fog.color.clone(), bg: X.scene.background && X.scene.background.isColor ? X.scene.background.clone() : null };
        const B = X.murkBase, dark = new THREE.Color('#0c0714'); fog.near = lp(B.near, 1.2, k); fog.far = lp(B.far, 7, k); fog.color.copy(B.col).lerp(dark, k); if (B.bg) X.scene.background.copy(B.bg).lerp(dark, k); }
      else if (X.murkBase) { const B = X.murkBase; fog.near = B.near; fog.far = B.far; fog.color.copy(B.col); if (B.bg) X.scene.background.copy(B.bg); X.murkBase = null; } }
    kitFx3(dt);   // (79-kitfx3: Tessel)
  }
  function hideKitFx2() { const K = X && X.kf2; if (!K) return; for (const k of ['fronts', 'domes', 'fields', 'hexes', 'wards', 'lobs', 'glooms', 'eyes', 'anchors', 'sunders', 'beams', 'flights', 'bRings', 'bShells', 'bPillars', 'rdy', 'nballs', 'nzaps', 'shades', 'veils']) for (const m of K[k]) m.visible = false; for (const k of ['pvRing', 'pvDisc', 'pvArc', 'pvWall', 'pvBeam', 'pvMark']) K[k].visible = false; K.bursts = []; hideKitFx3(); }
  // the moments
  const fxOk = () => X && ready && X.kf2 && M;
  const OPC = op => (OPS[op] || OPS.vex).col;
  on('decoyPop', D => { if (!fxOk()) return; burst('shell', D.x, D.y + 1, D.z, OPS.wraith.col, 1.6, .45); for (let i = 0; i < 26; i++) spark([D.x + rnd(-.3, .3), D.y + rnd(.2, 1.8), D.z + rnd(-.3, .3)], [rnd(-3, 3), rnd(-1, 3), rnd(-3, 3)], i % 2 ? '#dfe6ff' : OPS.wraith.col, .6); });
  on('decoy', D => { if (fxOk()) burst('ring', D.x, D.y, D.z, OPS.wraith.col, 1.4, .4); });
  on('gloomPop', G2 => { if (!fxOk()) return; burst('shell', G2.x, G2.y + .8, G2.z, OPS.vex.col, 6.5, .55); burst('ring', G2.x, G2.y, G2.z, '#b58cff', 7, .7); for (let i = 0; i < 18; i++) spark([G2.x, G2.y + 1, G2.z], [rnd(-5, 5), rnd(0, 4), rnd(-5, 5)], '#2a1440', .7); });
  on('shockPop', S => { if (!fxOk()) return; burst('shell', S.x, S.y, S.z, '#d8ffb0', 3.8, .35); burst('ring', S.x, hAt(S.x, S.z), S.z, OPS.talon.col, 4.5, .45); X.flashL.position.set(S.x, S.y + .5, S.z); X.flashL.intensity = 16; X.shake = Math.max(X.shake || 0, .25);
    for (let i = 0; i < 26; i++) spark([S.x, S.y + .2, S.z], [rnd(-6, 6), rnd(1, 6), rnd(-6, 6)], i % 3 ? '#e8ffd0' : '#ffffff', .5); });
  on('lobBounce', B => { if (!fxOk()) return; for (let i = 0; i < 8; i++) spark([B.x, B.y, B.z], [rnd(-2, 2), rnd(.5, 3), rnd(-2, 2)], '#e8ffd0', .3); });
  on('beaconPop', B => { if (!fxOk()) return; burst('pillar', B.x, B.y, B.z, OPS.bastion.col, .9, .9, 4.5); burst('ring', B.x, B.y, B.z, OPS.bastion.col, 6.5, .8); for (const f of M.fs) if (f.alive && f.team === B.by.team && Math.hypot(f.x - B.x, f.z - B.z) < 6) burst('shell', f.x, f.y + 1, f.z, '#7fc8ff', 1.1, .6); });
  // Propulsion: a small burst right at her feet (a tight ring and a puff of light that kicks outward and down)
  on('updraft', f => { if (!fxOk()) return; const y = f.y; burst('ring', f.x, y + .05, f.z, OPS.nova.col, 1.1, .32); burst('ring', f.x, y + .2, f.z, '#ffffff', .7, .22); burst('shell', f.x, y + .1, f.z, OPS.nova.col, .55, .25);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; spark([f.x + Math.cos(a) * .15, y + .08, f.z + Math.sin(a) * .15], [Math.cos(a) * rnd(2.5, 4.5), rnd(-.5, 1.2), Math.sin(a) * rnd(2.5, 4.5)], i % 2 ? '#fff6c0' : OPS.nova.col, .3); }
    for (let i = 0; i < 6; i++) spark([f.x + rnd(-.1, .1), y + .1, f.z + rnd(-.1, .1)], [rnd(-.4, .4), rnd(-3, -1), rnd(-.4, .4)], '#ffffff', .2); });
  // Vex: Blink sinks into a pool of shadow and rises from another; Nightwalk's shade arrives, and breaks or settles
  const vexPuff = (x, y, z, n, up) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = rnd(.1, .6); spark([x + Math.cos(a) * r, y + .1, z + Math.sin(a) * r], [Math.cos(a) * rnd(.5, 2), rnd(.5, 1) * up, Math.sin(a) * rnd(.5, 2)], i % 3 ? OPS.vex.col : '#1a0f2a', .5); } };
  on('blinkStart', (f, B) => { if (!fxOk()) return; burst('ring', B.fx, B.fy + .05, B.fz, OPS.vex.col, 1.3, .3); burst('shell', B.fx, B.fy + 1, B.fz, '#2a1848', 1.2, .3); burst('ring', B.x, B.y + .05, B.z, OPS.vex.col, .9, .35); vexPuff(B.fx, B.fy, B.fz, 16, -1); });
  on('blinkEnd', (f, from, to) => { if (!fxOk()) return; burst('pillar', to[0], to[1], to[2], OPS.vex.col, .55, .35, 2.4); burst('ring', to[0], to[1] + .05, to[2], OPS.vex.col, 1.6, .35); burst('shell', to[0], to[1] + 1, to[2], '#2a1848', 1.3, .3); vexPuff(to[0], to[1], to[2], 20, 2); });
  on('veilStart', (f, V) => { if (!fxOk()) return; burst('shell', V.fx, V.fy + 1, V.fz, '#2a1848', 1.4, .4); vexPuff(V.fx, V.fy, V.fz, 18, -1); burst('pillar', V.x, V.y, V.z, OPS.vex.col, .7, .5, 3); burst('ring', V.x, V.y + .05, V.z, OPS.vex.col, 2, .5); });
  on('veilBack', (f, at, to) => { if (!fxOk()) return; burst('shell', at[0], hAt(at[0], at[1]) + 1, at[1], '#2a1848', 1.2, .3); vexPuff(at[0], hAt(at[0], at[1]), at[1], 16, 2); burst('ring', to[0], hAt(to[0], to[1]) + .05, to[1], OPS.vex.col, 1.4, .35); });
  on('veilDone', f => { if (!fxOk()) return; burst('ring', f.x, f.y + .05, f.z, OPS.vex.col, 1.8, .4); burst('pillar', f.x, f.y, f.z, OPS.vex.col, .5, .35, 2.6); vexPuff(f.x, f.y, f.z, 14, 2); });
  on('shaded', (v, G2) => { if (fxOk()) vexPuff(v.x, v.y + 1, v.z, 10, 1); });
  // Bastion: the Rampart bursts up out of the floor in a ring of dust; Patch glows green up the body while it heals; Bulwark rings out gold
  on('wall', w => { if (!fxOk() || w.front) return; const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2, y = hAt(cx, cz); burst('ring', cx, y + .05, cz, OPS.bastion.col, 3, .4); for (let i = 0; i < 18; i++) spark([lp(w.x0, w.x1, Math.random()), y + .1, lp(w.z0, w.z1, Math.random())], [rnd(-1.5, 1.5), rnd(1, 3), rnd(-1.5, 1.5)], i % 2 ? '#c8b89a' : OPS.bastion.col, .5); });
  on('ability', (f, k) => { if (!fxOk() || f.op !== 'wraith' || (k !== 'q' && k !== 'x')) return; burst('shell', f.x, f.y + 1, f.z, OPS.wraith.col, k === 'x' ? 1.4 : 1, .4); for (let i = 0; i < 14; i++) spark([f.x + rnd(-.3, .3), f.y + rnd(.2, 1.7), f.z + rnd(-.3, .3)], [rnd(-1, 1), rnd(.3, 1.5), rnd(-1, 1)], i % 2 ? '#dfe6ff' : OPS.wraith.col, .5); });   // Wraith fades out in a shimmer
  on('ability', (f, k) => { if (!fxOk() || f.op !== 'bastion') return; if (k === 'x') { burst('shell', f.x, f.y + 1, f.z, OPS.bastion.col, 1.6, .45); burst('ring', f.x, f.y + .05, f.z, '#ffe2a8', 2.4, .5); } if (k === 'e') burst('ring', f.x, f.y + .05, f.z, '#7dff9a', 1.2, .4); });
  // Talon: the ult bow's blast along its line (through the walls); a Snare stuck on someone glows on their chest
  on('bowBlast', (f, o, d, L) => { if (!fxOk()) return; const n = Math.min(14, Math.floor(L / 4)); for (let i = 1; i <= n; i++) { const s = i * L / (n + 1), x = o[0] + d[0] * s, y = o[1] + d[1] * s, z = o[2] + d[2] * s; burst('shell', x, y, z, i % 2 ? '#ff3a2a' : '#ffb08a', 1.1, .45); if (i % 2) for (let k = 0; k < 4; k++) spark([x, y, z], [rnd(-3, 3), rnd(-1, 3), rnd(-3, 3)], '#ff7a4a', .4); }
    if (X.flashL) { X.flashL.position.set(o[0] + d[0] * 2, o[1], o[2] + d[2] * 2); X.flashL.color && X.flashL.color.set('#ff5a3a'); X.flashL.intensity = 12; } });
  on('snared', (s, v) => { if (!fxOk()) return; burst('ring', s.x, s.y + .05, s.z, OPS.talon.col, SNARE.trip, .35); if (v) for (let i = 0; i < 12; i++) spark([v.x, v.y + 1.1, v.z], [rnd(-1.5, 1.5), rnd(0, 2), rnd(-1.5, 1.5)], OPS.talon.col, .4); });
  on('leechOff', f => { if (!fxOk()) return; burst('ring', f.x, f.y + 1.1, f.z, OPS.talon.col, .6, .25); for (let i = 0; i < 10; i++) spark([f.x, f.y + 1.1, f.z], [rnd(-2, 2), rnd(0, 2), rnd(-2, 2)], '#d8ffb0', .35); });
  on('ballHit', (B, Z) => { if (!fxOk()) return; burst('ring', B.x, B.y, B.z, '#fffbe0', .6, .2); for (let i = 0; i < 10; i++) spark([B.x, B.y, B.z], [rnd(-3, 3), rnd(0, 4), rnd(-3, 3)], i % 2 ? '#fffbe0' : OPS.nova.col, .25); });
  on('zapShock', Z => { if (!fxOk()) return; burst('ring', Z.x, Z.y + .05, Z.z, OPS.nova.col, Z.r * 1.15, .4); burst('shell', Z.x, Z.y + .2, Z.z, '#fffbe0', Z.r * .55, .3); burst('pillar', Z.x, Z.y, Z.z, OPS.nova.col, Z.r * .35, .3, 1.6);
    for (let i = 0; i < 22; i++) { const a = Math.random() * TAU, r = Math.random() * Z.r; spark([Z.x + Math.cos(a) * r, Z.y + .1, Z.z + Math.sin(a) * r], [rnd(-1, 1), rnd(2, 6), rnd(-1, 1)], i % 3 ? OPS.nova.col : '#ffffff', .35); }
    if (X.flashL) { X.flashL.position.set(Z.x, Z.y + 1, Z.z); X.flashL.intensity = 7; } });
  on('tetherSet', f => { if (!fxOk() || !f.tether) return; const T = f.tether; burst('ring', T.x, T.y + .03, T.z, OPS.wraith.col, 1.4, .5); burst('pillar', T.x, T.y, T.z, OPS.wraith.col, .25, .35, 1.2); });
  on('tetherHit', (q, T) => { if (!fxOk()) return; for (let i = 0; i < 8; i++) spark([T.x, T.y + .3, T.z], [rnd(-2, 2), rnd(0, 2.5), rnd(-2, 2)], i % 2 ? '#dfe6ff' : OPS.wraith.col, .35); });
  on('tetherDown', (q, T) => { if (!fxOk()) return; burst('shell', T.x, T.y + .3, T.z, OPS.wraith.col, .9, .35); for (let i = 0; i < 18; i++) spark([T.x, T.y + .3, T.z], [rnd(-3, 3), rnd(0, 3), rnd(-3, 3)], i % 3 ? '#2a2236' : OPS.wraith.col, .6); });
  on('tetherBack', (f, a, b) => { if (!fxOk()) return; for (const p of [a, b]) { const y = hAt(p[0], p[1]); burst('pillar', p[0], y, p[1], OPS.wraith.col, .7, .5, 2.6); burst('ring', p[0], y, p[1], '#dfe6ff', 2, .5); for (let i = 0; i < 14; i++) spark([p[0], y + rnd(.2, 2), p[1]], [rnd(-1, 1), rnd(-.5, 1.5), rnd(-1, 1)], '#c8d2ff', .6); } });
  on('curveFlash', (f, d) => { if (!fxOk()) return; const s = X.kf2.flights.find(q => q.userData.t > .55) || X.kf2.flights[0]; Object.assign(s.userData, { t: 0, d, x0: f.x, y0: eyeY(f) - .1, z0: f.z }); });
  on('fieldStart', F => { if (!fxOk()) return; burst('shell', F.x, F.y + .3, F.z, '#c8f4ff', 5, .5); for (let i = 0; i < 20; i++) spark([F.x, F.y + .3, F.z], [rnd(-5, 5), rnd(.5, 3), rnd(-5, 5)], '#e8fbff', .6); });
  on('sunder', (f, d) => { if (!fxOk()) return; for (let i = 0; i < 8; i++) spark([d.x, d.y, d.z], [d.dx * 6 + rnd(-1, 1), d.dy * 6 + rnd(-1, 1), d.dz * 6 + rnd(-1, 1)], OPS.vanta.col, .3); });
  on('sundered', v => { if (!fxOk()) return; burst('shell', v.x, v.y + 1.1, v.z, OPS.vanta.col, 1.3, .5); for (let i = 0; i < 12; i++) spark([v.x, v.y + 1.1, v.z], [rnd(-3, 3), rnd(-1, 3), rnd(-3, 3)], '#ffd0ff', .4); });
  on('overcharge', f => { if (!fxOk()) return; burst('shell', f.x, f.y + 1, f.z, OPS.vanta.col, 1.6, .5); burst('ring', f.x, hAt(f.x, f.z), f.z, OPS.vanta.col, 2.2, .5); });
  on('hex', h => { if (!fxOk()) return; burst('shell', h.x, h.y, h.z, OPS.vanta.col, .9, .35); });
  on('wardOn', (f, h) => { if (!fxOk()) return; burst('shell', f.x, f.y + 1, f.z, OPS.vanta.col, 1.2, .5); if (h) for (let i = 0; i < 14; i++) spark([h.x, h.y, h.z], [rnd(-3, 3), rnd(-1, 3), rnd(-3, 3)], '#ffffff', .4); });
  on('wardBreak', f => { if (!fxOk()) return; burst('shell', f.x, f.y + 1.05, f.z, '#ffffff', 1.4, .35); for (let i = 0; i < 18; i++) spark([f.x, f.y + 1.1, f.z], [rnd(-4, 4), rnd(-1, 4), rnd(-4, 4)], OPS.vanta.col, .5); });
  // Sunder: a streak the length of the bolt, there and gone
  on('sunder', (f, d) => { if (!fxOk()) return; const m = X.kf2.beams.find(q => q.userData.t > .45) || X.kf2.beams[0]; m.userData.t = .15; const sx = d.x, sy = d.y, sz = d.z; m.position.set(sx, sy, sz); m.lookAt(sx + d.dx, sy + d.dy, sz + d.dz); m.scale.set(.8, .8, 35); });
  // Duel Field: the circle opening where it was pointed, and the dome rising round whoever it took
  on('duelZone', (f, d) => { if (!fxOk() || d.px == null) return; burst('ring', d.px, d.py + .05, d.pz, OPS.vanta.col, 5, .6); burst('shell', d.px, d.py + 1, d.pz, OPS.vanta.col, 2.2, .45); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; spark([d.px + Math.cos(a) * 5, d.py + .2, d.pz + Math.sin(a) * 5], [-Math.cos(a) * 3, rnd(1, 3), -Math.sin(a) * 3], OPS.vanta.col, .6); } });
  on('duelBeam', (f, d) => { if (!fxOk()) return; const m = X.kf2.beams.find(q => q.userData.t > .45) || X.kf2.beams[0], e = eyeY(f); m.userData.t = 0; m.position.set(f.x, e - .2, f.z); m.lookAt(d.ex, d.ey, d.ez); m.scale.set(1, 1, Math.hypot(d.ex - f.x, d.ey - e, d.ez - f.z)); });
  on('duelStart', D => { if (!fxOk()) return; const y = hAt(D.x, D.z); burst('ring', D.x, y, D.z, OPS.vanta.col, D.r * 1.05, .6); burst('pillar', D.a.x, D.a.y, D.a.z, OPS.vanta.col, .8, .6, 4); burst('pillar', D.b.x, D.b.y, D.b.z, OPS.vanta.col, .8, .6, 4); X.shake = Math.max(X.shake || 0, .3); });
  on('duelEnd', D => { if (!fxOk()) return; burst('shell', D.x, hAt(D.x, D.z), D.z, OPS.vanta.col, D.r * 1.1, .5); });
  const i2c = () => Math.random() < .5 ? '#ffffff' : OPS.iris.col;
  on('eyeSpot', W => { W.flashT = X ? X.t + .45 : 0; if (fxOk()) { burst('shell', W.x, W.y, W.z, OPS.iris.col, W.mode === 'wall' ? 3 : 4.5, .45); burst('ring', W.x, W.y, W.z, '#ffffff', 1.4, .3); } });
  on('eyeLand', W => { W.landT = W.t; if (fxOk()) { burst('ring', W.x, W.y, W.z, OPS.iris.col, 1.1, .35); for (let i = 0; i < 12; i++) spark([W.x, W.y, W.z], [rnd(-2, 2), rnd(-1, 2), rnd(-2, 2)], i2c(), .35); } });
  on('eyeGone', W => { if (!fxOk()) return; burst('shell', W.x, W.y, W.z, OPS.iris.col, .9, .35); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; spark([W.x, W.y, W.z], [Math.cos(a) * 2.2, rnd(.5, 2.5), Math.sin(a) * 2.2], i2c(), .5); } });
  on('eyeWake', W => { W.flashT = X ? X.t + .4 : 0; if (fxOk()) burst('ring', W.x, W.y, W.z, OPS.iris.col, 1.2, .4); });
  on('eyeDown', W => { if (!fxOk()) return; burst('shell', W.x, W.y, W.z, OPS.iris.col, .8, .3); for (let i = 0; i < 14; i++) spark([W.x, W.y, W.z], [rnd(-3, 3), rnd(-1, 3), rnd(-3, 3)], i % 2 ? '#ffffff' : OPS.iris.col, .5); });
  on('front', w => { if (!fxOk()) return; const F = w.front; burst('ring', F.x, hAt(F.x, F.z), F.z, OPS.vanta.col, 3, .4); });
  on('flarePop', fl => { if (fxOk()) burst('shell', fl.x, fl.y, fl.z, '#fff6d6', 2.2, .3); });
  on('flareBounce', fl => { if (!fxOk()) return; burst('ring', fl.x, fl.y, fl.z, '#fff6d6', .5, .2); for (let i = 0; i < 8; i++) spark([fl.x, fl.y, fl.z], [rnd(-2, 2), rnd(0, 3), rnd(-2, 2)], '#fff6d6', .25); });
  // a bullet into Phase Front: the wall ripples
  on('shot', (f, S) => { if (!fxOk() || !S || S.hit) return; for (const g of X.kf2.fronts) if (g.visible && Math.abs(g.position.x - S.end[0]) < 3.2 && Math.abs(g.position.z - S.end[2]) < 3.2 && S.end[1] - g.position.y < 3.1) { g.userData.m.material.uniforms.pulse.value = .5; for (let i = 0; i < 4; i++) spark(S.end, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], OPS.vanta.col, .25); } });
