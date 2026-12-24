  /* ---------- exhibits. A design is { n: title number, p: pieces }, a piece [shape, x, y, z, qx, qy, qz, qw, size, stretch, paint, finish].
     Real exhibits and fakes are made of the same pieces, so anything in the museum could be somebody. ---------- */
  const WINGS = [
    { id: 'ancient', n: 'Ancient Hall', c: '#d98a4e', pal: [0, 1, 2, 3, 17], fin: [0, 0, 0, 2] }, { id: 'modern', n: 'Modern Art', c: '#ff6f9c', pal: [7, 9, 12, 14, 6, 5], fin: [1, 1, 0] },
    { id: 'natural', n: 'Natural World', c: '#6fae5a', pal: [0, 1, 4, 18, 10], fin: [0, 0, 1] }, { id: 'space', n: 'Space Lab', c: '#5aa9ff', pal: [15, 6, 16, 12, 19, 8], fin: [2, 1, 2] },
  ];
  const MAXP = 16;
  function sculpt(R, w, tpl) {
    const W = WINGS[w], L = [], e = new T3.Euler(), q = new T3.Quaternion();
    const add = (id, x, y, z, o = {}) => { q.setFromEuler(e.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')); if (id === 'ring' && Math.abs(o.rx || 0) > 1) { const v = new T3.Vector3(0, .3 * (o.s || 1), 0).applyQuaternion(q); x -= v.x; y += .065 * (o.s || 1) - v.y; z -= v.z; } L.push([PI[id], r3(x), r3(y), r3(z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), r3(o.s || 1), r3(o.v || 1), o.c ?? c[0], o.f ?? f]); };
    const c = R.mix(W.pal), f = R.p(W.fin), T0 = R.i(7), T = tpl ?? T0, a = R.r(-.3, .3), k = R.r(.9, 1.12);
    if (w === 0) [
      () => { const s = 1.25 * k; add('column', 0, 0, 0, { s, v: 1.1 }); add('urn', 0, .88 * s, 0, { s: 1.15 * k, c: c[1], ry: a }); },
      () => { add('box', 0, 0, 0, { s: 1.3, v: 1.35, c: c[1] }); add('slab', 0, .87, 0, { s: .95, c: c[0] }); add('bust', 0, .98, 0, { s: 1.75 * k, ry: a }); if (R() < .4) add('ring', 0, 1.99, .02, { s: .8, rx: 1.45, c: 17, f: 2 }); },
      () => { for (const s of [-1, 1]) add('column', s * .42, 0, 0, { s: 1.15, v: 1.25 }); add('slab', 0, 1.15, 0, { s: 1.5, c: c[1] }); add('pyr', 0, 1.33, 0, { s: 1.2, v: .7, c: c[1], ry: 0 }); if (R() < .6) add(R.p(['urn', 'egg', 'bust']), 0, 0, 0, { s: 1.1, c: c[2] }); },
      () => { add('slab', 0, 0, 0, { s: 1.2 }); add('box', 0, .14, 0, { s: .8, v: 3.4 * k }); add('pyr', 0, .14 + 1.36 * k, 0, { s: .8, c: 17, f: 2 }); add('ball', 0, .14 + 1.72 * k, 0, { s: .3, c: 17, f: 2 }); },
      () => { add('urn', 0, 0, 0, { s: 2.5 * k }); add('ring', 0, .72 * k, 0, { s: 2.35, rx: Math.PI / 2, v: 1, c: c[1] }); if (R() < .5) add('leaf', .1, 1.35 * k, 0, { s: 1.1, rz: -.3, c: 18 }); },
      () => { add('dome', 0, 0, 0, { s: 1.7, c: c[1] }); add('arch', 0, .45, 0, { s: 1.4, ry: a }); add('bust', 0, 1.35, 0, { s: 1.0, c: c[2] }); },
      () => { add('column', -.1, 0, 0, { s: 1.3, v: .8 }); add('column', .35, .02, .3, { s: 1.0, rz: 1.45, ry: .7, c: c[1] }); add('bust', -.1, .82, 0, { s: 1.4, c: c[1], rz: .2 }); },
    ][T]();
    else if (w === 1) [
      () => { let y = 0, s = 1.5; for (let i = 0; i < 4; i++) { add('box', 0, y, 0, { s, ry: i * .45 + a, c: c[i % c.length] }); y += .5 * s; s *= .78; } if (R() < .5) add('ball', 0, y, 0, { s: .6, c: c[4] }); },
      () => { let y = 0; for (let i = 0; i < 4; i++) { const s = [1.4, 1.05, 1.2, .7][i]; add(i === 2 ? 'gem' : 'ball', 0, y, 0, { s, c: c[i] }); y += .5 * s; } },
      () => { add('cyl', 0, 0, 0, { s: .8, v: .5, c: c[3] }); for (let i = 0; i < 3; i++) add('ring', 0, .12 + i * .38, 0, { s: 1.7 - i * .3, ry: i * 1.1 + a, c: c[i] }); },
      () => { add('cone', 0, 0, 0, { s: 1.6 }); add('slab', 0, .8, 0, { s: 1.7, rz: .16, c: c[1] }); add('ball', -.45, 1.0 - .07, 0, { s: .8, c: c[2] }); add('box', .42, 1.08, 0, { s: .55, rz: .16, c: c[3] }); add('pyr', 0, 1.0, 0, { s: .9, c: c[4] }); },
      () => { add('cyl', 0, 0, 0, { s: 1.4, v: .45, c: c[1] }); add('coil', 0, .3, 0, { s: 1.5, c: c[2] }); add(R.p(['heart', 'star', 'eye']), 0, 1.16, 0, { s: 1.6, c: c[0], ry: a }); },
      () => { add('cyl', 0, 0, 0, { s: .5, v: 2, c: c[1] }); add('ball', 0, .5, 0, { s: 1.35 }); for (let i = 0; i < 7; i++) { const b = i / 7 * TAU, u = i % 2 ? .5 : -.1; add('spike', Math.cos(b) * .28, .86 + u * .25, Math.sin(b) * .28, { s: .75, rz: -Math.cos(b) * (1.45 - u), rx: Math.sin(b) * (1.45 - u), c: c[2 + i % 3] }); } add('spike', 0, 1.2, 0, { s: .8, c: c[2] }); },
      () => { add('box', 0, 0, 0, { s: 1.4, v: .9, c: 6, f: 0 }); add(R.p(['duck', 'banana', 'boot', 'teapot', 'tache']), 0, .63, 0, { s: 2.1, ry: a, c: R.p([9, 7, 14, 12]) }); },
    ][T]();
    else if (w === 2) [
      () => { add('slab', 0, 0, 0, { s: 1.3, c: 4 }); add('skull', 0, .15, 0, { s: 2.5 * k, ry: a, c: c[0] === 18 || c[0] === 10 ? 0 : c[0] }); },
      () => { const b = 0; add('cyl', 0, 0, 0, { s: .35, v: 3.6, c: 4 }); add('bone', 0, .6, .42, { s: 1.6, rx: -Math.PI / 2, c: b }); for (let i = 0; i < 4; i++) add('rib', 0, .62, .3 - i * .25, { s: 1.25 - i * .15, c: b, rz: Math.PI }); add('skull', 0, .72, .5, { s: 1.35, c: b }); },
      () => { add('ball', 0, 0, 0, { s: 1.3, v: .45, c: 1 }); add('shell', 0, .16, 0, { s: 2.3 * k, ry: a * 2, c: R.p([0, 1, 2]) }); },
      () => { add('cyl', 0, 0, 0, { s: .7, v: 2.6, c: 4 }); for (let i = 0; i < 7; i++) { const b = i / 7 * TAU + a; add('leaf', Math.cos(b) * .1, .88 + (i % 3) * .1, Math.sin(b) * .1, { s: 1.35, ry: Math.PI / 2 - b, rx: .75 + (i % 2) * .3, c: R.p([10, 18]) }); } },
      () => { add('ring', 0, 0, 0, { s: 2.0, rx: Math.PI / 2, c: 4 }); add('ring', 0, .16, 0, { s: 1.75, rx: Math.PI / 2, c: 1 }); add('egg', 0, .1, 0, { s: 2.1 * k, rz: a * .5, c: R.p([0, 1, 18]) }); if (R() < .5) add('egg', .42, .14, .3, { s: .8, rz: -.5, c: 0 }); },
      () => { add('ball', 0, -.1, 0, { s: 1.6, v: .5, c: 4 }); add('cyl', 0, 0, 0, { s: .22, v: 7, c: 16, f: 2 }); add('fish', 0, .62, 0, { s: 2.4, ry: Math.PI / 2 + a, c: R.p([10, 18, 1]) }); },
      () => { add('box', 0, 0, 0, { s: 1.1, v: 1.2, c: 4 }); add('skull', 0, .6, 0, { s: 1.5, c: 0 }); add('antler', .14, 1.1, -.1, { s: 1.4, c: 1 }); add('antler', -.14, 1.1, -.1, { s: 1.4, ry: Math.PI, c: 1 }); },
    ][T]();
    else [
      () => { add('cyl', 0, .3, 0, { s: 1.15, v: 1.7 }); add('cone', 0, 1.27, 0, { s: 1.12, c: c[1] }); for (let i = 0; i < 3; i++) { const b = i / 3 * TAU + a; add('wedge', Math.cos(b) * .38, 0, -Math.sin(b) * .38, { s: 1.1, ry: b, c: c[1] }); } add('ring', 0, .75, .26, { s: .5, c: c[2], f: 1 }); add('cone', 0, .02, 0, { s: .8, v: .7, c: 8, f: 1 }); },
      () => { add('pipe', 0, 0, 0, { s: 1, v: 1.2, c: 16 }); add('box', 0, .7, 0, { s: 1.0, c: c[0] }); for (const s of [-1, 1]) add('slab', s * .55, .9, 0, { s: .75, rx: Math.PI / 2 - .3, c: 12, f: 1 }); add('dish', 0, 1.2, 0, { s: 1.2, c: 6, f: 1 }); },
      () => { add('dome', 0, 0, 0, { s: 1.1, c: 16 }); add('cyl', 0, .2, 0, { s: .25, v: 3, c: 16 }); add('ball', 0, .5, 0, { s: 1.75 * k, c: c[2], f: 1 }); add('ring', 0, .8, 0, { s: 2.6, rx: 1.35, rz: .3, c: c[1] }); add('ball', .55, 1.25, .1, { s: .35, c: c[3], f: 1 }); },
      () => { for (const s of [-1, 1]) add('box', s * .2, 0, 0, { s: .5, v: 1.3, c: 16 }); add('box', 0, .32, 0, { s: 1.35, v: .95 }); for (const s of [-1, 1]) add('pipe', s * .38, .8, 0, { s: .9, rz: s * 2.6, c: c[1] }); add('dome', 0, .96, 0, { s: 1.25, c: c[1] }); for (const s of [-1, 1]) add('eye', s * .14, 1.06, .2, { s: .5, c: c[2] }); add('aerial', 0, 1.33, 0, { s: .9 }); },
      () => { for (let i = 0; i < 4; i++) { const b = i / 4 * TAU + .78; add('pipe', Math.cos(b) * .42, 0, Math.sin(b) * .42, { s: .9, rz: Math.cos(b) * .5, rx: -Math.sin(b) * .5, c: 16 }); } add('gem', 0, .38, 0, { s: 1.7, c: 17, f: 2 }); add('dish', .1, 1.15, 0, { s: .9, c: 6 }); add('aerial', -.2, 1.1, 0, { s: .8 }); },
      () => { add('slab', 0, 0, 0, { s: 1.1, c: 16 }); add('gear', -.12, .1, 0, { s: 1.8, c: c[0] }); add('gear', .32, .82, .08, { s: 1.25, c: c[1], rz: .3 }); add('gear', -.3, 1.05, .05, { s: 1.0, c: c[2], rz: .1 }); add('aerial', -.1, 1.5, 0, { s: .8 }); },
      () => { add('cone', 0, 0, 0, { s: 1.4, v: 1.2, c: 19, f: 1 }); add('saucer', 0, .85, 0, { s: 1.7 * k, rz: a * .5, c: c[0] }); if (R() < .5) add('star', .2, 1.35, 0, { s: .6, c: 9, f: 1 }); },
    ][T]();
    // small things on the rim of the stand, so a little something there is never proof on its own: a glass eye, a shell, a gem
    const out = L.slice(0, MAXP - 2); if (R() < .7) for (let i = 0, n = 1 + R.i(2); i < n; i++) { const b = R() * TAU, r = R.r(.42, .5); out.push([PI[R.p(['ball', 'egg', 'shell', 'gem', 'eye', 'cone', 'dish', 'star'])], r3(Math.sin(b) * r), 0, r3(Math.cos(b) * r), 0, 0, 0, 1, r3(R.r(.18, .28)), 1, R.i(PAINT.length), R.i(3)]); }
    return { n: 1 + R.i(99999), p: out };
  }
  // a bot's fake: a real idea with a few things wrong
  function forge(R, w, sloppy) { const d = sculpt(R, w); for (let i = 0; i < sloppy && d.p.length > 1; i++) { const p = R.p(d.p); if (R() < .4) p[10] = R.i(PAINT.length); else if (R() < .5) p[8] = r3(p[8] * R.r(.75, 1.3)); else { const own = PARTS.map((q, j) => j).filter(j => !PARTS[j].lv), b = d.p[d.p.length - 1]; d.p.push([R.p(own), r3(b[1] + R.r(-.2, .2)), r3(cl(b[2] + .2, 0, 1.7)), r3(b[3] + R.r(-.2, .2)), 0, 0, 0, 1, r3(R.r(.5, 1)), 1, R.p(WINGS[w].pal), 0]); } } d.p = d.p.slice(0, MAXP); return d; }
  // what came over the network (or from a save) is only trusted once it has been through here
  function cleanDesign(d) { const o = { n: 1, p: [] }; if (!d || !Array.isArray(d.p)) return o; o.n = cl(d.n | 0, 1, 99999); for (const a of d.p.slice(0, MAXP)) { if (!Array.isArray(a) || a.length < 12 || a.some(v => typeof v !== 'number' || !isFinite(v))) continue; const b = a.slice(0, 12); b[0] = cl(b[0] | 0, 0, PARTS.length - 1); b[1] = cl(b[1], -1, 1); b[2] = cl(b[2], -.3, 2.5); b[3] = cl(b[3], -1, 1); const l = hyp(b[4], b[5], b[6], b[7]) || 1; for (let i = 4; i < 8; i++) b[i] /= l; b[8] = cl(b[8], .25, 3); b[9] = cl(b[9], .3, 8); b[10] = cl(b[10] | 0, 0, PAINT.length - 1); b[11] = cl(b[11] | 0, 0, 3); o.p.push(b); } const t = d.t; if (Array.isArray(t) && t.length === 3 && t.every(v => typeof v === 'number' && isFinite(v))) o.t = [cl(t[0] | 0, 0, 4), t[1] % TAU, cl(t[2] | 0, -1, PAINT.length - 1)]; return o; }
  // how much a design looks as if it belongs in a wing, 0 to 1: its shapes, its paints, and being big enough to be worth showing
  function styleOf(d, w) { if (!d.p.length) return 0; const W = WINGS[w]; let a = 0, b = 0, t = 0, top = 0; for (const p of d.p) { const k = p[8] * p[8] * Math.sqrt(p[9]), D = PARTS[p[0]]; t += k; if (D.fam.includes(w)) a += k; const c = hexC(PAINT[p[10]]); let m = 9; for (const q of W.pal) { const e = hexC(PAINT[q]); m = Math.min(m, hyp(c[0] - e[0], c[1] - e[1], c[2] - e[2])); } b += k * cl(1 - m * 2.2, 0, 1); top = Math.max(top, p[2] + p[8] * .4 * p[9]); } const size = cl((top - .35) / .6, 0, 1) * cl(d.p.length / 3, .4, 1); return (a / t * .5 + b / t * .5) * (.45 + .55 * size); }
  const bestWing = d => { let b = 0, v = -1; for (let i = 0; i < 4; i++) { const s = styleOf(d, i); if (s > v) { v = s; b = i; } } return [b, v]; };
  // titles are made from a number, so nobody has to type (and nothing rude can be)
  const TA = ['Portrait of a', 'The Lost', 'Study for a', 'Ode to a', 'The Last', 'Sleeping', 'Untitled', 'Forgive the', 'My Uncle\'s', 'The Emperor\'s', 'Self-Portrait as a', 'Mother and', 'The Dancing', 'Nearly a', 'Two Views of a', 'The Suspicious'], TB = ['Tuesday', 'Sandwich', 'Radiator', 'Goose', 'Bathmat', 'Moon', 'Parsnip', 'Trombone', 'Staircase', 'Sneeze', 'Umbrella', 'Potato', 'Neighbour', 'Kettle', 'Cloud', 'Wardrobe', 'Biscuit', 'Lamp', 'Penguin', 'Door', 'Sock', 'Volcano', 'Pancake', 'Tax Form'], TC = ['bronze, 1874', 'found behind the sofa', 'mixed feelings on wood', 'do not lick', 'on loan from a friend', 'probably marble', 'about 2000 BC', 'oil, vinegar', 'artist unknown, thankfully', 'please stop touching it', 'cost far too much', 'c. last week'];
  const titleOf = n => { const R = rng(n * 7919 + 13), a = R.p(TA), b = R.p(TB); return a === 'Untitled' ? `Untitled (${b})` : `${a} ${b}`; }, noteOf = n => { const R = rng(n * 7919 + 77); return R.p(TC); };
