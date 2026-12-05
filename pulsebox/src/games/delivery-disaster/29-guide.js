// The guide: one line under the clock that always says what to do next for the tracked job, numbered 1 to 4 (take a
// job, pick it up, load it, deliver it), with a bouncing arrow and a beam of light on the thing it is talking about and
// the screen-edge arrow pointing at it. A package's own tip shows for a few seconds when its job is taken. Nothing
// here changes how deliveries work: it only reads the game. (DESIGN_NOTES: "readable goal, unreadable journey".)
const GUIDE = { key: '', own: false, tgt: null, col: '#ff8a1f', label: '', mesh: null, job: 0, tipT: 0, tip: '', el: null, v: V3() };
const GUIDE_STEPS = ['Take a job', 'Pick it up', 'Load it', 'Deliver it'];
function guideMesh() {
  if (GUIDE.mesh) return GUIDE.mesh;
  const g = new T.Group(), mat = new T.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: .95, depthWrite: false });
  const soft = new T.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide });
  const arrow = new T.Group(), head = new T.Mesh(new T.ConeGeometry(.6, .9, 4), mat), stem = new T.Mesh(new T.BoxGeometry(.34, .8, .34), mat);
  head.rotation.x = Math.PI; head.position.y = .45; stem.position.y = 1.3; arrow.add(head, stem);
  const beam = new T.Mesh(new T.CylinderGeometry(.7, .7, 40, 12, 1, true), soft); beam.position.y = 20;
  const ring = new T.Mesh(new T.TorusGeometry(1.5, .1, 6, 28), mat); ring.rotation.x = Math.PI / 2; ring.position.y = .15;
  g.add(arrow, beam, ring); g.visible = false; G.scene.add(g);
  return GUIDE.mesh = { g, arrow, beam, ring, mat, soft };
}
// what the tracked job needs next: { n: step 1-4, text, tgt: a point to light up (or null: the customer's own beam does it), col, label, own }
function guideNow() {
  const P = G.player, v = G.myVehicle, F = IS_TOUCH ? 'F' : 'F', E = 'E';
  const jobs = activeJobs(), j = G.track && jobs.includes(G.track) ? G.track : jobs[0];
  if (!j) {
    const d = Math.hypot(P.pos.x - W.board.x, P.pos.z - W.board.z);
    const text = P.held ? `This parcel has no job. Drop it (${F}) and visit the Job Board` : d < 4.5 && P.state === 'walk' ? `Press ${E} to open the Job Board and take a job` : P.state === 'drive' ? `Drive to the depot and hop out (${E}) by the Job Board` : 'Walk to the Job Board at the depot';
    return { n: 1, text, tgt: GUIDE.v.set(W.board.x, groundAt(W.board.x, W.board.z, 20), W.board.z), col: '#ff8a1f', label: 'Job board', own: d > 4.5 };
  }
  const p = j.pkg, t = PKG[j.type], col = t.col === '#e9f6ff' ? '#3aa0ff' : t.col, place = j.dest.place;
  const dd = Math.hypot(P.pos.x - j.dest.x, P.pos.z - j.dest.z);
  if (!p || p.state === 'gone') return { n: 2, text: 'The parcel is on its way to the loading pad…', tgt: null, col, label: '', own: false };
  if (p.net && p.net.remote && p.net.held && p.net.held !== NET.id) return { n: 4, text: `A teammate has the ${t.name}. Meet them at ${place}`, tgt: null, col, label: '', own: false };
  if (p.state === 'loose') {
    const q = p.mesh.position, far = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) > 3.4;
    const text = j.runaway ? `Catch the runaway ${t.name}! Grab it with ${F}` : P.state === 'drive' ? `Hop out (${E}) and pick up the ${t.name}` : far ? `Go to the ${t.name} (follow the arrow)` : `Press ${F} to pick up the ${t.name}`;
    return { n: 2, text, tgt: GUIDE.v.set(q.x, q.y, q.z), col, label: `${t.icon} Pick up`, own: true };
  }
  if (p.state === 'held') {
    if (j.ch === 'foot' || !v || dd < 45) return { n: 4, text: j.ch === 'foot' ? `Carry it by hand to ${place} (no vehicles: bonus pay)` : `Carry it to the customer at ${place}`, tgt: null, col, label: '', own: false };
    v.rearPoint(GUIDE.v); GUIDE.v.y = v.pos.y;
    return { n: 3, text: `Load it: walk to the back of your ${v.def.name} and press ${F}`, tgt: GUIDE.v, col: '#3aa0ff', label: 'Load here', own: true };
  }
  if (p.state === 'cargo') {
    const veh = p.veh || v;
    if (P.state !== 'drive' && dd > 22 && veh) { const far = Math.hypot(P.pos.x - veh.pos.x, P.pos.z - veh.pos.z) > 6; return { n: 3, head: 'Loaded', text: far ? `It is in your ${veh.def.name}. Go to it (or press R to call it)` : `Press ${E} to get in and drive`, tgt: GUIDE.v.set(veh.pos.x, veh.pos.y + veh.def.h, veh.pos.z), col: '#3aa0ff', label: veh.def.name, own: far }; }
    return { n: 4, text: dd > 32 ? `Drive to ${place}: follow the beam of light` : `Stop beside the customer, or hop out (${E}) and walk up to them`, tgt: null, col, label: '', own: false };
  }
  return { n: 4, text: `Deliver to ${place}`, tgt: null, col, label: '', own: false };
}
function guideStep(dt) {
  const P = G.player, el = GUIDE.el || (GUIDE.el = $('#hGuide')), M3 = guideMesh();
  if (!P || !G.playing || PHOTO.on || !el) { if (el) el.hidden = true; M3.g.visible = false; GUIDE.own = false; return; }
  const s = guideNow();
  // a job's package tip, for a few seconds after it becomes the tracked job
  const tj = G.track && G.track.state === 'active' ? G.track : null;
  if (tj && tj.id !== GUIDE.job) { GUIDE.job = tj.id; const t = PKG[tj.type]; GUIDE.tip = `${t.icon} ${t.name}: ${t.tip}`; GUIDE.tipT = 9; }
  if (!tj) GUIDE.job = 0;
  if (GUIDE.tipT > 0) GUIDE.tipT -= dt;
  const tip = GUIDE.tipT > 0 ? GUIDE.tip : '', key = s.n + '|' + (s.head || '') + s.text + '|' + tip;
  if (key !== GUIDE.key) {
    GUIDE.key = key;
    el.innerHTML = `<span class="gdots">${GUIDE_STEPS.map((n, i) => `<i class="${i + 1 < s.n ? 'done' : i + 1 === s.n ? 'on' : ''}" title="${n}">${i + 1 < s.n ? '✓' : i + 1}</i>`).join('')}</span><span class="gtxt"><b>${s.head || GUIDE_STEPS[s.n - 1]}:</b> ${esc(s.text)}</span>${tip ? `<span class="gtip">${esc(tip)}</span>` : ''}`;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  el.hidden = false;
  GUIDE.own = !!(s.tgt && s.own); GUIDE.col = s.col; GUIDE.label = s.label;
  // the arrow and beam over whatever the step points at
  if (s.tgt) {
    if (!GUIDE.tgt) GUIDE.tgt = V3(); GUIDE.tgt.copy(s.tgt);
    const d = Math.hypot(P.pos.x - s.tgt.x, P.pos.z - s.tgt.z), k = clamp(d / 30, .7, 2.2), t = G.clock;
    M3.g.visible = true; M3.g.position.copy(s.tgt);
    M3.arrow.position.y = 2.2 + k + Math.abs(Math.sin(t * 4)) * .6 * k; M3.arrow.scale.setScalar(k); M3.arrow.rotation.y = t * 2.4;
    M3.ring.scale.setScalar(1 + Math.sin(t * 5) * .12); M3.beam.visible = d > 14; M3.soft.opacity = .16 + Math.sin(t * 4) * .05;
    M3.mat.color.set(s.col); M3.soft.color.set(s.col);
  } else { M3.g.visible = false; GUIDE.tgt = null; }
}
// (from the HUD's marker pass) the label and screen-edge arrow for the step's target
function guideMarker(showAt, P) {
  if (!GUIDE.tgt || !GUIDE.own) return;
  const d = Math.hypot(P.pos.x - GUIDE.tgt.x, P.pos.z - GUIDE.tgt.z);
  if (d > 5) showAt(GUIDE.tgt.x, GUIDE.tgt.y + 4, GUIDE.tgt.z, `${GUIDE.label} · ${Math.round(d)}m`, GUIDE.col, true);
}
