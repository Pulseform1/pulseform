  /* ---------- building a world from a seed. Nothing here draws anything ---------- */
  // Corners of hexes, for rivers. Every corner is the top (2i) or bottom (2i+1) of one hex and touches three.
  // cornerNext gives the three corners it leads to and the two hexes each of those edges runs between.
  function cornerNext(v) {
    const i = v >> 1, out = [], n = d => NB[i * 6 + d];
    if (v & 1) {
      const se = n(5), sw = n(4), below = se >= 0 ? NB[se * 6 + 4] : -1;
      if (se >= 0) out.push([se * 2, i, se]); if (sw >= 0) out.push([sw * 2, i, sw]); if (se >= 0 && sw >= 0 && below >= 0) out.push([below * 2, sw, se]);
    } else {
      const ne = n(1), nw = n(2), above = ne >= 0 ? NB[ne * 6 + 2] : -1;
      if (ne >= 0) out.push([ne * 2 + 1, i, ne]); if (nw >= 0) out.push([nw * 2 + 1, i, nw]); if (ne >= 0 && nw >= 0 && above >= 0) out.push([above * 2 + 1, nw, ne]);
    }
    return out;
  }
  const cornerTiles = v => { const i = v >> 1; return v & 1 ? [i, NB[i * 6 + 4], NB[i * 6 + 5]] : [i, NB[i * 6 + 1], NB[i * 6 + 2]]; };
  const cornerPos = v => [hexX(v >> 1), hexZ(v >> 1) + (v & 1 ? 1 : -1)];

  function buildWorld(o) {
    hexInit(o.w, o.h);
    const R = rngFrom(o.seed), N = noiseFrom(o.seed), N2 = noiseFrom(o.seed + 101), N3 = noiseFrom(o.seed + 202), n = MN;
    const M = { w: o.w, h: o.h, seed: o.seed, type: o.type, terr: new Uint8Array(n), rel: new Uint8Array(n), cov: new Uint8Array(n), res: new Uint8Array(n), nat: new Uint8Array(n), riv: new Uint8Array(n), ring: new Uint8Array(n), ruin: new Uint8Array(n), rivers: [], starts: [], villages: [], hollows: [] };
    const { terr, rel, cov, res, nat, riv, ring } = M, W2 = o.w * SQ3, H2 = o.h * 1.5;
    const each = (t, f) => { for (let d = 0; d < 6; d++) { const j = NB[t * 6 + d]; if (j >= 0) f(j, d); } };
    /* land and sea: a height for every hex, then the sea level that gives the right share of land */
    const el = new Float32Array(n);
    for (let t = 0; t < n; t++) {
      const x = hexX(t), z = hexZ(t), u = x / W2, v = z / H2, edge = Math.min(ss(0, .1, Math.min(u, 1 - u)), ss(0, .12, Math.min(v, 1 - v)));
      let e = N.fbm(x * .075, z * .075, 5);
      if (o.type === 'heart') { const dx = (u - .5) / .5, dz = (v - .5) / .5; e += .3 * (1 - Math.hypot(dx * .95, dz * .95)) - .16 * ss(.55, .75, N2.fbm(x * .1 + 9, z * .1, 3)); }
      else if (o.type === 'twin') { const wob = (N2.n2(z * .12, 3.3) - .5) * .22, side = Math.abs(u - .5 + wob); e += .34 * ss(.02, .2, side) - .2; }
      else if (o.type === 'isles') e = e * .62 + N2.fbm(x * .17, z * .17, 4) * .5;
      else e += .1 - .3 * ss(.52, .7, N2.fbm(x * .2 + 4, z * .2, 3));
      el[t] = lp(-.4, e, edge);
    }
    const share = { heart: .52, twin: .47, isles: .4, lakes: .56 }[o.type] || .5, sorted = Float32Array.from(el).sort(), sea = sorted[Math.floor(n * (1 - share))];
    const land = new Uint8Array(n); for (let t = 0; t < n; t++) land[t] = el[t] > sea ? 1 : 0;
    // no single-tile specks of land or sea
    for (let k = 0; k < 2; k++) for (let t = 0; t < n; t++) { let c = 0, m = 0; each(t, j => { m++; if (land[j]) c++; }); if (land[t] && c === 0) land[t] = 0; if (!land[t] && c === m && R() < .75) land[t] = 1; }
    /* pieces of land and of water, by flood fill */
    const flood = want => { const id = new Int32Array(n).fill(-1), sizes = [], border = []; for (let t = 0; t < n; t++) { if (id[t] >= 0 || land[t] !== want) continue; const k = sizes.length, st = [t]; let c = 0, b = false; id[t] = k; while (st.length) { const a = st.pop(); c++; const cc = colOf(a), rr = rowOf(a); if (!cc || !rr || cc === MW - 1 || rr === MH - 1) b = true; each(a, j => { if (id[j] < 0 && land[j] === want) { id[j] = k; st.push(j); } }); } sizes.push(c); border.push(b); } return { id, sizes, border }; };
    const water = flood(0);
    /* mountains along ridges, hills around them */
    const rs = new Float32Array(n), lands = [];
    for (let t = 0; t < n; t++) if (land[t]) { const x = hexX(t), z = hexZ(t); let inl = 0; each(t, j => { if (land[j]) inl++; }); rs[t] = N3.ridge(x * .085, z * .085, 3) + (el[t] - sea) * .5 + (inl === 6 ? .06 : -.12) + R() * .05; lands.push(t); }
    const order = lands.slice().sort((a, b) => rs[b] - rs[a]), nm = Math.round(lands.length * .085);
    for (let i = 0; i < nm; i++) rel[order[i]] = R_MOUNT;
    for (const t of lands) { let m = 0; each(t, j => { if (rel[j] === R_MOUNT) m++; }); if (rel[t] === R_MOUNT && m > 4) rel[t] = R_HILL; }
    const hs = new Float32Array(n); for (const t of lands) { let m = 0; each(t, j => { if (rel[j] === R_MOUNT) m++; }); hs[t] = N2.fbm(hexX(t) * .19 + 40, hexZ(t) * .19, 3) + Math.min(m, 2) * .09 + R() * .08; }
    const ho = lands.filter(t => rel[t] === R_FLAT).sort((a, b) => hs[b] - hs[a]), nh = Math.round(lands.length * .24); for (let i = 0; i < nh; i++) rel[ho[i]] = R_HILL;
    /* warm in the middle, cold at the top and bottom, wet near water */
    const temp = new Float32Array(n), wet = new Float32Array(n);
    for (let t = 0; t < n; t++) {
      const x = hexX(t), z = hexZ(t), lat = 1 - Math.abs(z / H2 - .5) * 2; let w = 0; for (const j of within(t, 2)) if (!land[j]) w++;
      temp[t] = lat * .92 + (N.fbm(x * .11 + 50, z * .11, 3) - .5) * .55 - (rel[t] === R_MOUNT ? .08 : 0); wet[t] = N2.fbm(x * .1 + 80, z * .1 + 20, 4) + Math.min(w, 6) * .012;
    }
    const ws = lands.map(t => wet[t]).sort((a, b) => a - b), wq = q => ws[Math.floor(ws.length * q)] || 0, dry = wq(.24), mid = wq(.56), damp = wq(.76);
    for (let t = 0; t < n; t++) {
      if (!land[t]) continue; const T = temp[t], Q = wet[t];
      terr[t] = T < .1 ? T_ICE : T < .27 ? T_MOOR : Q < dry && T > .42 ? T_DUNE : Q < mid ? T_STEPPE : T_MEADOW;
    }
    for (let t = 0; t < n; t++) if (!land[t]) {
      if (water.sizes[water.id[t]] <= 6 && !water.border[water.id[t]]) { terr[t] = T_LAKE; continue; }
      let near = false, near2 = false; each(t, j => { if (land[j]) near = true; }); if (!near) for (const j of within(t, 2)) if (land[j]) near2 = true;
      terr[t] = near || (near2 && N.n2(hexX(t) * .4, hexZ(t) * .4) > .58) ? T_COAST : T_OCEAN;
    }
    /* rivers: every corner knows its way down to the sea; springs in high wet places follow it */
    {
      const V = n * 2, ht = new Float32Array(V), down = new Int32Array(V).fill(-1), done = new Uint8Array(V), isSea = new Uint8Array(V), heap = [];
      const push = (k, v) => { let i = heap.length; heap.push([k, v]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const q = heap[p]; heap[p] = heap[i]; heap[i] = q; i = p; } };
      const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const a = i * 2 + 1, b = a + 1; let m = i; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; const q = heap[m]; heap[m] = heap[i]; heap[i] = q; i = m; } } return top; };
      for (let v = 0; v < V; v++) { const T = cornerTiles(v); if (T.some(t => t < 0)) { done[v] = 1; continue; } let h = 0, s = 0; for (const t of T) { if (!land[t]) s++; h += !land[t] ? 0 : rel[t] === R_MOUNT ? 1.5 : rel[t] === R_HILL ? .85 : .35; } ht[v] = h / 3 + N3.n2(v * .37, 7.7) * .16; if (s) { isSea[v] = 1; ht[v] = 0; done[v] = 1; push(0, v); } }
      while (heap.length) { const [k, v] = pop(); for (const [q] of cornerNext(v)) if (!done[q]) { done[q] = 1; down[q] = v; push(Math.max(k, ht[q]) + .001, q); } }
      const used = new Uint8Array(V), src = [];
      for (let v = 0; v < V; v++) { if (isSea[v] || down[v] < 0) continue; const T = cornerTiles(v); let s = 0, dryT = 0; for (const t of T) { s += rel[t] === R_MOUNT ? 1 : rel[t] === R_HILL ? .5 : 0; if (terr[t] === T_DUNE) dryT++; s += (wet[t] - mid) * 1.4; } if (s > .55 && dryT < 2) src.push([s + R() * .9, v]); }
      src.sort((a, b) => b[0] - a[0]); const want = Math.round(lands.length / 42); let made = 0; const starts = [];
      for (const [, v0] of src) {
        if (made >= want) break; if (used[v0]) continue; const p0 = cornerPos(v0); if (starts.some(q => Math.hypot(q[0] - p0[0], q[1] - p0[1]) < 5)) continue;
        const path = [v0]; let v = v0, ok = true; while (!isSea[v] && !(used[v] && v !== v0)) { v = down[v]; if (v < 0) { ok = false; break; } path.push(v); if (path.length > 60) { ok = false; break; } }
        if (!ok || path.length < 5) continue; starts.push(p0); made++;
        for (let i = 0; i < path.length - 1; i++) { used[path[i]] = 1; const e = cornerNext(path[i]).find(q => q[0] === path[i + 1]); const d = dirTo(e[1], e[2]); riv[e[1]] |= 1 << d; riv[e[2]] |= 1 << (d + 3) % 6; }
        used[path[path.length - 1]] = 1; M.rivers.push(path);
      }
    }
    const fresh = t => { if (riv[t]) return true; let f = false; each(t, j => { if (terr[j] === T_LAKE) f = true; }); return f; };
    /* woods, rainwood, marsh, oases */
    for (const t of lands) {
      if (rel[t] === R_MOUNT || terr[t] === T_ICE) continue; const x = hexX(t), z = hexZ(t), g = N3.fbm(x * .22 + 11, z * .22 + 5, 3), T = temp[t], Q = wet[t]; let sh = false; each(t, j => { if (!land[j]) sh = true; });
      if (terr[t] === T_DUNE) { if (rel[t] === R_FLAT && !riv[t] && !sh && R() < .07) cov[t] = C_OASIS; continue; }
      if (rel[t] === R_FLAT && (fresh(t) || sh) && Q > damp && N.n2(x * .5, z * .5) > .56) { cov[t] = C_MARSH; continue; }
      const thr = terr[t] === T_STEPPE ? .6 : terr[t] === T_MOOR ? .52 : .485; if (g + (Q - mid) * .35 > thr) cov[t] = T > .7 && Q > mid ? C_RAIN : C_WOODS;
    }
    /* natural wonders, spread out */
    {
      const pool = R.shuffle(NATW.map((_, i) => i)), want = Math.min(8, 4 + Math.round(n / 420)), got = [];
      const fit = (t, on) => rel[t] !== R_MOUNT && !cov[t] && !riv[t] && (on === 'any' ? terr[t] !== T_ICE : on === 'dune' ? terr[t] === T_DUNE && rel[t] === 0 : on === 'hill' ? rel[t] === R_HILL && terr[t] !== T_DUNE : on === 'meadow' ? terr[t] === T_MEADOW && !rel[t] : on === 'steppe' ? terr[t] === T_STEPPE && !rel[t] : on === 'moor' ? terr[t] === T_MOOR && !rel[t] : false) || (on === 'woods' && cov[t] === C_WOODS && !rel[t] && !riv[t]);
      for (const k of pool) { if (got.length >= want) break; const C = lands.filter(t => fit(t, NATW[k].on) && !got.some(g => hexDist(g, t) < 7) && within(t, 1).filter(j => land[j] && rel[j] !== R_MOUNT).length >= 5); if (!C.length) continue; const t = R.pick(C); nat[t] = k + 1; cov[t] = 0; rel[t] = R_FLAT; got.push(t); }
      M.natAt = got;
    }
    const open = t => land[t] && rel[t] !== R_MOUNT && !nat[t] && terr[t] !== T_ICE;
    /* where the peoples come out of the vaults: good land, far from each other, to each one's liking */
    {
      const comp = (() => { const id = new Int32Array(n).fill(-1), sz = []; for (const s of lands) { if (id[s] >= 0 || rel[s] === R_MOUNT) continue; const st = [s]; id[s] = sz.length; let c = 0; while (st.length) { const a = st.pop(); c++; each(a, j => { if (id[j] < 0 && land[j] && rel[j] !== R_MOUNT && !nat[j]) { id[j] = sz.length; st.push(j); } }); } sz.push(c); } return { id, sz }; })();
      const minC = o.type === 'isles' ? 20 : 45, food = t => { let f = 0; for (const j of within(t, 2)) { const k = hexDist(t, j) || 1; if (land[j] && rel[j] !== R_MOUNT) f += (TERR[terr[j]].y[0] + COVR[cov[j]].y[0] + (rel[j] ? 1 : .4) + (TERR[terr[j]].y[1] || 0) * .6) / k; else if (!land[j]) f += .8 / k; } return f; };
      const base = new Float32Array(n), cand = []; for (const t of lands) if (open(t) && rel[t] === R_FLAT && cov[t] !== C_MARSH && comp.sz[comp.id[t]] >= minC && colOf(t) > 3 && colOf(t) < MW - 4 && rowOf(t) > 3 && rowOf(t) < MH - 4) { base[t] = food(t) + (fresh(t) ? 4 : 0); cand.push(t); }
      if (cand.length < 40) for (const t of lands) if (open(t) && !cand.includes(t)) { base[t] = food(t); cand.push(t); }
      const like = (t, w) => { let s = 0; for (const j of within(t, 3)) { if (w === 'river') s += riv[j] ? .5 : 0; else if (w === 'hill') s += rel[j] === R_MOUNT ? 1.3 : rel[j] === R_HILL ? .45 : 0; else if (w === 'woods') s += cov[j] === C_WOODS || cov[j] === C_RAIN ? .7 : 0; else if (w === 'dune') s += terr[j] === T_DUNE ? .75 : 0; else if (w === 'coast') s += terr[j] === T_COAST ? .5 : 0; else if (w === 'steppe') s += terr[j] === T_STEPPE && !cov[j] ? .55 : 0; } if (w === 'river' && riv[t]) s += 4; if (w === 'coast' && !within(t, 1).some(j => terr[j] === T_COAST)) s -= 9; return Math.min(s, 13); };
      // several tries at seating everyone, keep the fairest
      const want = o.facs.map(f => FACS[f].start), ideal = Math.sqrt(n * .8 / want.length); let best = null, bs = -1e9;
      for (let k = 0; k < 26; k++) {
        const seats = new Array(want.length).fill(-1), ord = R.shuffle(want.map((_, i) => i)); let tot = 0, mn = 99;
        for (const f of ord) { let bt = -1, bv = -1e9; for (let q = 0; q < 90; q++) { const t = R.pick(cand); let d = 99; for (const s of seats) if (s >= 0) d = Math.min(d, hexDist(s, t)); if (d < 9) continue; const v = base[t] * .8 + like(t, want[f]) * 1.5 + Math.min(d, ideal) * 1.6 + R(); if (v > bv) { bv = v; bt = t; } } if (bt < 0) { tot = -1e9; break; } for (const s of seats) if (s >= 0) mn = Math.min(mn, hexDist(s, bt)); seats[f] = bt; tot += Math.min(like(bt, want[f]), 9) + base[bt] * .4; }
        const v = tot + mn * 3; if (v > bs) { bs = v; best = seats; }
      }
      if (!best || best.some(t => t < 0)) { best = []; for (let i = 0; i < want.length; i++) { let bt = -1, bd = -1; for (const t of cand) { let d = 60; for (const s of best) d = Math.min(d, hexDist(s, t)); if (d + R() * .5 > bd) { bd = d; bt = t; } } best.push(bt); } }
      M.starts = best;
    }
    /* how the world opens: rings of Deep Murk, thinnest around the starts */
    {
      const d = new Float32Array(n); for (let t = 0; t < n; t++) { let m = 99; for (const s of M.starts) m = Math.min(m, hexDist(s, t)); d[t] = m + (N.fbm(hexX(t) * .16 + 7, hexZ(t) * .16 + 7, 2) - .5) * 5; if (m <= 6) d[t] = Math.min(d[t], m); }
      const q = Float32Array.from(d).sort(), at = f => q[Math.floor(n * f)], a = Math.max(6.2, Math.min(9, at(.4))), b = Math.max(a + 2.2, at(.64)), c = Math.max(b + 2, at(.84));
      for (let t = 0; t < n; t++) ring[t] = d[t] <= a ? 0 : d[t] <= b ? 1 : d[t] <= c ? 2 : 3;
      // smooth it so there are no lone pockets
      for (let k = 0; k < 2; k++) for (let t = 0; t < n; t++) { let lo = 0, hi = 0, m = 0; each(t, j => { m++; if (ring[j] < ring[t]) lo++; if (ring[j] > ring[t]) hi++; }); if (lo >= 5) ring[t]--; else if (hi === m && ring[t] < 3 && !M.starts.some(s => hexDist(s, t) < 7)) ring[t]++; }
    }
    /* resources */
    {
      const lux = RES.map((r, i) => r && r.k === 'l' ? i : 0).filter(Boolean), home = {}; for (const i of lux) home[i] = [R() * 90, R() * 90];
      const fits = (t, r) => { const q = RES[r]; if (nat[t] || !q.terr.includes(terr[t]) || !q.cov.includes(cov[t]) || rel[t] === R_MOUNT) return false; if (q.on === 'flat' && rel[t]) return false; if (q.on === 'hill' && rel[t] !== R_HILL) return false; return true; };
      const put = (t, r) => { res[t] = r; };
      for (const t of R.shuffle([...Array(n).keys()])) {
        if (terr[t] === T_OCEAN || terr[t] === T_ICE || M.starts.includes(t)) continue; if (R() > (land[t] ? .25 : .2)) continue; const near = within(t, 1); if (near.some(j => res[j]) && R() < .8) continue;
        const opts = []; let tot = 0; for (let r = 1; r < RES.length; r++) { if (!fits(t, r) || within(t, 2).some(j => res[j] === r)) continue; let w = RES[r].w; if (RES[r].k === 'l') { const h = home[r]; w *= N.n2(hexX(t) * .09 + h[0], hexZ(t) * .09 + h[1]) > .52 ? 1.9 : .15; } opts.push([r, w]); tot += w; }
        if (!opts.length) continue; let p = R() * tot; for (const [r, w] of opts) { p -= w; if (p <= 0) { put(t, r); break; } }
      }
      // every start has food, horses, iron and something nice within reach
      for (const s of M.starts) {
        const need = (kinds, r0, r1) => { if (within(s, r1).some(t => kinds.includes(res[t]))) return; const C = within(s, r1).filter(t => t !== s && hexDist(s, t) >= r0 && !res[t] && kinds.some(k => fits(t, k))); if (C.length) { const t = R.pick(C.slice(0, 8)); put(t, R.pick(kinds.filter(k => fits(t, k)))); } };
        need([RESI.wheat, RESI.cattle, RESI.fish, RESI.deer], 1, 2); need([RESI.wheat, RESI.cattle, RESI.fish, RESI.honey, RESI.spice], 1, 3); need([RESI.iron], 2, 5); need([RESI.horse], 2, 5); need(lux, 1, 3); need(lux, 2, 5);
        let f = 0; for (const t of within(s, 1)) f += TERR[terr[t]].y[0] + COVR[cov[t]].y[0]; if (f < 6 && terr[s] === T_DUNE) { const C = within(s, 2).filter(t => terr[t] === T_DUNE && !rel[t] && !cov[t] && !res[t] && t !== s); for (let k = 0; k < 2 && C.length; k++) { const t = C.splice(Math.floor(R() * C.length), 1)[0]; cov[t] = C_OASIS; } }
        if (cov[s]) cov[s] = 0; res[s] = 0;
      }
    }
    /* ruins, villages, and the first hollows */
    {
      const spread = (cnt, minS, gap, ok, list) => { const C = R.shuffle(lands.filter(t => open(t) && !res[t] && ok(t))); for (const t of C) { if (list.length >= cnt) break; if (M.starts.some(s => hexDist(s, t) < minS) || list.some(q => hexDist(q, t) < gap)) continue; list.push(t); } return list; };
      const ruins = spread(Math.round(lands.length / 38), 3, 4, t => true, []); for (const t of ruins) M.ruin[t] = 1;
      M.villages = spread(3 + Math.round(n / 300), 5, 6, t => !M.ruin[t] && rel[t] === R_FLAT && cov[t] !== C_MARSH && ring[t] < 3, []); for (const t of M.villages) cov[t] = 0;
      M.hollows = spread(o.facs.length + 2, 5, 6, t => !M.ruin[t] && !M.villages.some(v => hexDist(v, t) < 3) && ring[t] < 2, []);
    }
    M.fresh = new Uint8Array(n); for (const t of lands) if (fresh(t) || cov[t] === C_OASIS) M.fresh[t] = 1;
    return M;
  }
