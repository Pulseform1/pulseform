  /* ---------- tells: every fake carries one small living thing it can never take off (an eyeball, a toe...). It sits on
     the rim of the stand, facing out. You can paint it and build around it, but never cover it, and now and then it
     twitches. Guards catch a fake only by pointing right at its tell. ---------- */
  const TELLS = [{ id: 'eye', n: 'an eyeball', v: 'blinks' }, { id: 'toe', n: 'a toe', v: 'wiggles' }, { id: 'ear', n: 'an ear', v: 'twitches' }, { id: 'nose', n: 'a nose', v: 'sniffs' }, { id: 'finger', n: 'a finger', v: 'taps' }];
  const TR = .47, SKIN = '#e9b48f', TELLY = BASEH + .055;
  const dim = h => '#' + hexC(h).map(v => Math.round(v * 165).toString(16).padStart(2, '0')).join('');
  const tellAt = t => [Math.sin(t[1]) * TR, TELLY, Math.cos(t[1]) * TR];
  // drawn facing +z (outwards), standing on y = 0
  function tellGeo(t) {
    const H = new Heap(), c = t[2] >= 0 ? PAINT[t[2]] : null, sk = c || SKIN, dk = dim(sk), k = t[0];
    if (k === 0) { H.geo(at(ball(.066, 18), 0, .066), c || '#f6f2ea', 1).geo(at(ball(.033, 14), 0, .066, .046), '#3a6ab0', 1).geo(at(ball(.017, 10), 0, .066, .071), '#111018', 1).geo(at(ball(.007, 6), .012, .08, .081), '#ffffff', 1); }
    else if (k === 1) { H.geo(at(cyl(.032, .037, .1, 14), 0, .036, .02, Math.PI / 2), sk).geo(at(ball(.035, 14), 0, .037, .07), sk).geo(at(box(.042, .009, .034), 0, .066, .078, -.25), c ? dim(c) : '#f7d6cc', 1); }
    else if (k === 2) { H.geo(at(tor(.046, .017, Math.PI * 1.45, 18), 0, .062, 0, 0, 0, -Math.PI * .22), sk).geo(at(ball(.026, 12), .004, .058, -.004, 0, 0, 0, [1, 1.3, .6]), dk); }
    else if (k === 3) { H.geo(at(ball(.05, 16), 0, .046, .012, 0, 0, 0, [.78, .95, 1.2]), sk); for (const s of [-1, 1]) H.geo(at(ball(.012, 8), s * .018, .02, .058), dk); }
    else { H.geo(at(cyl(.022, .026, .12, 14), 0, .06), sk).geo(at(tor(.024, .006, TAU, 16), 0, .075, 0, Math.PI / 2), dk).geo(at(ball(.023, 12), 0, .12), sk).geo(at(box(.026, .03, .008), 0, .118, .02), c ? dim(c) : '#f7d6cc', 1); }
    return H.make();
  }
  function tellMesh(t) { const m = new T3.Mesh(tellGeo(t), X.mat), p = tellAt(t); m.position.set(p[0], BASEH, p[2]); m.rotation.order = 'YXZ'; m.rotation.y = t[1]; m.tell = t; return m; }
  function tellPose(m, k) { const t = m.tell, a = Math.sin(k * Math.PI); m.scale.set(1, 1, 1); m.rotation.x = 0; m.rotation.z = 0; if (k <= 0) return; if (t[0] === 0) m.scale.y = 1 - .88 * a; else if (t[0] === 1) m.rotation.x = -Math.sin(k * Math.PI * 3) * .45; else if (t[0] === 2) m.rotation.z = Math.sin(k * Math.PI * 2) * .55; else if (t[0] === 3) m.scale.setScalar(1 + .3 * Math.abs(Math.sin(k * Math.PI * 3))); else m.rotation.x = Math.abs(Math.sin(k * Math.PI * 2)) * .7; }
  // when a fake's tell twitches: its own steady rhythm through the hunt, the same on every device, and at once after a whistle
  const tellRate = e => { const h = Math.abs(Math.sin((typeof e.id === 'number' ? e.id : String(e.id).length) * 12.9898 + (e.seat || 0) * 78.233)) % 1; return [8 + h * 5, h * 20]; };
  function twitchOf(e) { let k = 0; if (G.phase === 'hunt') { const [P, o] = tellRate(e), ph = (G.cfg.hunt - G.t + o) % P; if (ph < .8) k = ph / .8; } if (e.tw > 0) k = Math.max(k, 1 - e.tw); return k; }
  const nextTwitch = e => { const [P, o] = tellRate(e); return P - (G.cfg.hunt - G.t + o) % P; };
  // where a fake's tell is in the world, and which way it faces
  function tellW(e) { const t = e.d.t, p = tellAt(t), c = Math.cos(e.r), s = Math.sin(e.r); return [e.x + p[0] * c + p[2] * s, p[1], e.z - p[0] * s + p[2] * c, Math.sin(t[1] + e.r), Math.cos(t[1] + e.r)]; }
  // covered: inside a shape, or something sits right in front of it. Each shape is tested by its own box, turned and sized as placed
  const BBX = {}; const bbOf = k => BBX[k] || (BBX[k] = (() => { const P = partData(k).P, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], P[i + j]); hi[j] = Math.max(hi[j], P[i + j]); } return [lo, hi]; })());
  function tellCovered(d) { if (!d.t) return false; const p = tellAt(d.t), n = [Math.sin(d.t[1]), Math.cos(d.t[1])], inv = d.p.map(a => [new T3.Matrix4().copy(pieceMat(a)).invert(), bbOf(a[0])]), v = new T3.Vector3();
    const inside = (x, y, z, m) => inv.some(([M, [lo, hi]]) => { v.set(x, y, z).applyMatrix4(M); for (let j = 0; j < 3; j++) { const c = (lo[j] + hi[j]) / 2, h = (hi[j] - lo[j]) / 2 * m; if (Math.abs(v.getComponent(j) - c) > h) return false; } return true; });
    if (inside(p[0], p[1], p[2], 1)) return true; let n0 = 0; for (const f of [.1, .2, .32]) if (inside(p[0] + n[0] * f, p[1] + .02, p[2] + n[1] * f, .92)) n0++; return n0 >= 2; }
  // a tell for a design that has none: a free spot on the rim; a careful bot paints it to match what is next to it
  function withTell(d, R, care) { d.t = [R.i(5), 0, -1]; for (let i = 0; i < 24; i++) { d.t[1] = R() * TAU; if (!tellCovered(d)) break; } for (let k = 0; k < 12 && tellCovered(d); k++) { const i = d.p.findIndex(q => tellCovered({ p: [q], t: d.t })); if (i < 0) break; if (d.p[i][8] < .5) d.p.splice(i, 1); else d.p[i][8] = r3(d.p[i][8] * .8); } if (care && d.p.length && R() < care) { const p = tellAt(d.t); let b = null, bd = 9; for (const a of d.p) { const v = hyp(a[1] - p[0], a[3] - p[2]); if (v < bd) { bd = v; b = a; } } if (b) d.t[2] = b[10]; } return d; }
