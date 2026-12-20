  /* ----- rigid bodies, the way Teardown moves things: every wreck, thrown vehicle and falling piece is one body with a
     speed, a spin and a weight spread over its shape. Points on its hull that end up inside the world push back with a
     real impulse at that point (so a corner hitting the ground turns it the right way), with friction along the surface
     and a little bounce on hard hits. The caller is told about every touch, to break what was hit and what hit it ----- */
  // which way is out of the world at a point: straight up when the ground is just above it, else away from the solid side
  const RBN = [0, 1, 0];
  function rbNormal(px, py, pz) {
    if (py < SEA - 1.1) { RBN[0] = 0; RBN[1] = 1; RBN[2] = 0; return SEA - 1.1 - py; }
    const g = topAt(px, pz, py + 2.5); if (g > py - .01 && g - py < 2.5 && !solidAt(px, g + .05, pz)) { RBN[0] = 0; RBN[1] = 1; RBN[2] = 0; return g - py; }
    const s = .45, nx = (solidAt(px - s, py, pz) ? 1 : 0) - (solidAt(px + s, py, pz) ? 1 : 0), ny = (solidAt(px, py - s, pz) ? 1 : 0) - (solidAt(px, py + s, pz) ? 1 : 0), nz = (solidAt(px, py, pz - s) ? 1 : 0) - (solidAt(px, py, pz + s) ? 1 : 0), l = Math.hypot(nx, ny, nz);
    if (l < .5) { RBN[0] = 0; RBN[1] = 1; RBN[2] = 0; return .3; }
    RBN[0] = nx / l; RBN[1] = ny / l; RBN[2] = nz / l; return .2;
  }
  const qConj = q => [-q[0], -q[1], -q[2], q[3]];
  // turn a push into a change of spin: through the body's own axes, where its weight lies
  function rbInvI(B, x, y, z) { const a = qRot(qConj(B.q), x, y, z); return qRot(B.q, a[0] * B.ii[0], a[1] * B.ii[1], a[2] * B.ii[2]); }
  // inverse inertia of a box of half sizes hx, hy, hz (weight 1)
  const rbBoxI = (hx, hy, hz) => [3 / Math.max(.05, hy * hy + hz * hz), 3 / Math.max(.05, hx * hx + hz * hz), 3 / Math.max(.05, hx * hx + hy * hy)];
  /* one step. B: { p: centre of mass, v, w (world), q, ii: inverse inertia on its own axes, mu, e }. pts: flat list of hull
     points from the centre of mass, on the body's own axes. onHit(P, n, sn, st, lp): a touch at world point P, normal n,
     hitting at speed sn, sliding at st, lp the point on the body. Returns how many points touched */
  const RBC = [];
  function rbStep(B, pts, dt, onHit, g) {
    const fast = Math.hypot(B.v[0], B.v[1], B.v[2]) * dt / .3, steps = Math.min(6, Math.max(dt > .026 ? 2 : 1, Math.ceil(fast))), h = dt / steps; let touched = 0;
    for (let s = 0; s < steps; s++) {
      B.v[1] -= (g === undefined ? 18 : g) * h;
      if (B.p[1] < SEA) { const k = Math.max(0, 1 - 1.6 * h); B.v[0] *= k; B.v[1] *= k; B.v[2] *= k; B.w[0] *= k; B.w[1] *= k; B.w[2] *= k; }
      B.p[0] += B.v[0] * h; B.p[1] += B.v[1] * h; B.p[2] += B.v[2] * h;
      const wl = Math.hypot(B.w[0], B.w[1], B.w[2]); if (wl > 1e-4) { const a = wl * h / 2, s2 = Math.sin(a) / wl; B.q = qMul([B.w[0] * s2, B.w[1] * s2, B.w[2] * s2, Math.cos(a)], B.q); const n = Math.hypot(B.q[0], B.q[1], B.q[2], B.q[3]); B.q = B.q.map(c => c / n); }
      // find the points in the world, deepest first, at most 10
      RBC.length = 0;
      for (let k = 0; k < pts.length; k += 3) { if (pts[k + 1] < -1e8) continue; const r = qRot(B.q, pts[k], pts[k + 1], pts[k + 2]), px = B.p[0] + r[0], py = B.p[1] + r[1], pz = B.p[2] + r[2];
        if (!(py < SEA - 1.1 || solidAt(px, py, pz))) continue; const pen = rbNormal(px, py, pz); RBC.push({ r, P: [px, py, pz], n: RBN.slice(), pen: Math.min(2.5, pen), k }); }
      if (!RBC.length) continue; touched = Math.max(touched, RBC.length); if (RBC.length > 14) { RBC.sort((a, b) => b.pen - a.pen); RBC.length = 14; }
      // impulses, twice round so touches at both ends settle together
      for (let it = 0; it < 3; it++) for (const c of RBC) { const r = c.r, n = c.n;
        const vp = [B.v[0] + B.w[1] * r[2] - B.w[2] * r[1], B.v[1] + B.w[2] * r[0] - B.w[0] * r[2], B.v[2] + B.w[0] * r[1] - B.w[1] * r[0]], vn = vp[0] * n[0] + vp[1] * n[1] + vp[2] * n[2];
        if (it === 0) { c.sn = -vn; c.st = Math.hypot(vp[0] - n[0] * vn, vp[1] - n[1] * vn, vp[2] - n[2] * vn); }
        if (vn >= 0) continue;
        const rn = [r[1] * n[2] - r[2] * n[1], r[2] * n[0] - r[0] * n[2], r[0] * n[1] - r[1] * n[0]], ir = rbInvI(B, rn[0], rn[1], rn[2]), kx = [ir[1] * r[2] - ir[2] * r[1], ir[2] * r[0] - ir[0] * r[2], ir[0] * r[1] - ir[1] * r[0]];
        const kn = 1 + kx[0] * n[0] + kx[1] * n[1] + kx[2] * n[2], e = it === 0 && vn < -3.5 ? B.e : 0, jn = -(1 + e) * vn / kn;
        // friction: up to mu times the push, against the slide
        const tx = vp[0] - n[0] * vn, ty = vp[1] - n[1] * vn, tz = vp[2] - n[2] * vn, tl = Math.hypot(tx, ty, tz); let jx = n[0] * jn, jy = n[1] * jn, jz = n[2] * jn;
        if (tl > 1e-3) { const t = [tx / tl, ty / tl, tz / tl], rt = [r[1] * t[2] - r[2] * t[1], r[2] * t[0] - r[0] * t[2], r[0] * t[1] - r[1] * t[0]], it2 = rbInvI(B, rt[0], rt[1], rt[2]), kt = 1 + (it2[1] * r[2] - it2[2] * r[1]) * t[0] + (it2[2] * r[0] - it2[0] * r[2]) * t[1] + (it2[0] * r[1] - it2[1] * r[0]) * t[2], jt = Math.min(tl / kt, B.mu * jn); jx -= t[0] * jt; jy -= t[1] * jt; jz -= t[2] * jt; }
        B.v[0] += jx; B.v[1] += jy; B.v[2] += jz; const rj = [r[1] * jz - r[2] * jy, r[2] * jx - r[0] * jz, r[0] * jy - r[1] * jx], dw = rbInvI(B, rj[0], rj[1], rj[2]); B.w[0] += dw[0]; B.w[1] += dw[1]; B.w[2] += dw[2]; }
      // push it out of what it sank into, along the deepest touch, plus a little of the others
      let dx = 0, dy = 0, dz = 0, best = null; for (const c of RBC) if (!best || c.pen > best.pen) best = c;
      dx = best.n[0] * best.pen; dy = best.n[1] * best.pen; dz = best.n[2] * best.pen; for (const c of RBC) if (c !== best) { dx += c.n[0] * c.pen * .15; dy += c.n[1] * c.pen * .15; dz += c.n[2] * c.pen * .15; }
      const k = .6; B.p[0] += cl(dx * k, -.3, .3); B.p[1] += cl(dy * k, -.3, .8); B.p[2] += cl(dz * k, -.3, .3);
      // rolling resistance, so a body on the ground comes to rest instead of rocking for ever
      const rk = Math.max(0, 1 - (RBC.length > 2 ? 1.2 : .5) * h); B.w[0] *= rk; B.w[1] *= rk; B.w[2] *= rk;
      if (onHit && s === steps - 1) for (const c of RBC) onHit(c.P, c.n, c.sn || 0, c.st || 0, c.k);
    }
    const sp = Math.hypot(B.v[0], B.v[1], B.v[2]), ws = Math.hypot(B.w[0], B.w[1], B.w[2]);
    B.rest = touched && sp < .45 && ws < .45 ? (B.rest || 0) + dt : 0;
    return touched;
  }
  /* the hull points of a vehicle, from its centre of mass, on its own axes (x right, y up, -z ahead): a box for a tank or
     car; for an aircraft a fuselage line, both wingtips and the tail, so it lands on a wing and cartwheels */
  const FUSW2 = { swing: 2.6, jet: .95, ijet: 1, bjet: 1.2, ajet: 1.6, prop: .8, airliner: 2.1, heli: 1.1, sheli: .9, hheli: 1.3, gship: 1.1, sstrike: .95, drone: .5, glider: .55, tilt: 1.1 };
  function rbVehPts(v, hc) { const R = ramDims(v), air = isAir(v), sc = vq(v, 'sc', 1), P = [];
    if (!air) { const hw = R[0] * .95, top = R[2] * .9, L = R[3] * .95; for (const lx of [-hw, hw]) for (const lz of [-L, 0, L]) for (const ly of [.1, top]) P.push(lx, ly - hc, lz); P.push(0, -hc + .05, -L * .5, 0, -hc + .05, L * .5); return P; }
    const fw = (FUSW2[v.vt] || 1) * sc, L = R[3], top = R[2], wy = (v.k === 'heli' ? .6 : (WINGY[v.vt] || 1.05)) * sc, m = (v.vt === 'airliner' ? 1 : 0);
    for (const z of [-L, -L * .5, 0, L * .5, L * .9]) for (const sx of [-fw * .8, fw * .8]) P.push(sx, .15 - hc, z), P.push(sx, top * .8 - hc, z);
    const torn = X && X.vm && X.vm.get(v.id) && X.vm.get(v.id).torn || {};
    P.push(0, top * .5 - hc, -L * 1.02, 0, top * .5 - hc, L * 1.0);
    // the wings: their tips and leading and trailing edges along the span, so a wing meets a wall or the ground where it really is
    if (v.k === 'jet') { for (const [side, sg] of [['wl', -1], ['wr', 1]]) if (!torn[side]) for (const f of [.35, .6, .82, 1]) { const x = sg * (fw + (R[0] - fw) * f); P.push(x, wy - hc, L * .2 - m - f * L * .1, x, wy - hc, -L * .12 + f * L * .12); }
      if (!torn.tail) P.push(0, top * 1.25 - hc, L * .95, -R[0] * .3, top * .55 - hc, L * .95, R[0] * .3, top * .55 - hc, L * .95); }
    else { P.push(0, top - hc, 0); if (!torn.tail) P.push(0, top * .7 - hc, L * 1.5); }
    return P; }
  // which part of an aircraft a point on it belongs to, to tear that one off when it hits hard
  function rbPart(v, lx, ly, lz) { const sc = vq(v, 'sc', 1), ab = AIRB[v.vt] || AIRB[v.k] || [1, 3, -3], x = lx / sc, z = lz / sc;
    if (v.k === 'jet' && Math.abs(x) > ab[0] * 1.25) return x < 0 ? 'wl' : 'wr';
    if (z > ab[1] * 1.3) return 'tail'; if (z < ab[2] * 1.05) return 'nose'; return null; }
  function rbVehBody(v, vel, w) { const R = ramDims(v), air = isAir(v), hc = air ? R[2] * .45 : R[2] * .4, q = eulQ(v.pitch, v.yaw, v.roll), c = qRot(q, 0, hc, 0);
    const ii = air ? rbBoxI(R[0] * (v.k === 'jet' ? .45 : .8), R[2] * .5, R[3] * .8) : rbBoxI(R[0], R[2] * .5, R[3]);
    return { p: [v.x + c[0], v.y + c[1], v.z + c[2]], v: vel.slice(), w: w || [0, 0, 0], q, ii, hc, mu: air ? .7 : .6, e: air ? .12 : .18, pts: rbVehPts(v, hc), rest: 0 }; }
  // put the vehicle where its body is (its position is the bottom middle, the body's is its centre of mass)
  function rbToVeh(v, B) { const c = qRot(B.q, 0, B.hc, 0), E = qEul(B.q); v.x = cl(B.p[0] - c[0], -150, NX * BS + 150); v.y = B.p[1] - c[1]; v.z = cl(B.p[2] - c[2], -150, NZ * BS + 150); v.pitch = E[0]; v.yaw = E[1]; v.roll = E[2]; }
