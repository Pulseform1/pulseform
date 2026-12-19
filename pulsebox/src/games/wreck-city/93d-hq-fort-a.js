  /* ================= SURVIVOR FORTRESS: walls, posts, gates, structures, barricades, lights, salvage decor (FORT-A) =================
     hqFortA(id, lod, c) builds fw1..fw5, fwpost1..fwpost5, fg1..fg5, every st_*, gb_*, lt_* and dc_* id and returns null for any
     other id (hqModel in 93 then tries the next builder). Built with HQM3.kit (93): the HB builder merges every piece per part and
     material, LOD 1 keeps the biggest pieces inside a small triangle budget, templates are cached and every call returns a fresh
     instance (shared geometry and materials).
       Origin: the centre of the footprint at floor level, front +Z. Walls and gates span exactly 40 units (2 cells) along X, centred,
       so neighbours abut; posts (~12 units square, a bit taller than their wall) cover the joints.
     userData (HQM3 inst): { id, glow, anim(t, o), parts, tris, calls, spots, light: { y, col, r }, door }.
       Gates: part 'door' (hinge on its pivot, the leaf runs along +X) and 'door2' (hinge on the right, leaf runs along -X) for double
       leaves. userData.door = true and userData.open(k) sets the swing; anim(t, o) eases toward o.open (0 shut .. 1 open) when given.
       Cloth: parts 'flag', 'flag2', 'flag3'.. (a chain of strips that ripples in anim). Searchlight: part 'beam' sweeps in anim.
       Fires and flickering lamps: parts 'fire' / 'glow' / 'glow2' (glow meshes in userData.glow). */
  const HQFA = (() => {
    const { HB, inst, getT, shd, sr, DRAW, C, PI, P2, T2, itemOf } = HQM3.kit;
    const clp = (v, a, b) => v < a ? a : v > b ? b : v;
    /* ---------- sizes (the spec; the catalog item wins for the footprint when it exists) ---------- */
    const SZ = {
      fw1: [2, .5, 1.3], fw2: [2, .5, 1.6], fw3: [2, .5, 1.9], fw4: [2, .5, 2.3], fw5: [2, .5, 2.8],
      fg1: [2, .5, 1.3], fg2: [2, .5, 1.6], fg3: [2, .5, 1.9], fg4: [2, .5, 2.3], fg5: [2, .5, 2.8],
      fwpost1: [.6, .6, 1.5], fwpost2: [.6, .6, 1.8], fwpost3: [.6, .6, 2.15], fwpost4: [.6, .6, 2.6], fwpost5: [.65, .65, 3.2],
      st_fire: [1, 1, .6], st_tent: [2, 2, 1.4], st_shack: [3, 3, 2], st_storage: [2, 2, 1.6], st_garden: [2, 2, 1.2], st_gen: [1, 1, 1],
      st_workshop: [3, 2, 1.8], st_med: [2, 2, 1.5], st_water: [2, 2, 4], st_radio: [1, 1, 5], st_barracks: [4, 3, 2], st_garage: [4, 3, 2.2],
      gb_sand: [2, .6, .7], gb_wire: [2, .5, .8], gb_spike: [2, .8, .9], gb_trap: [1, 1, .8], gb_path: [2, 2, .05], gb_slab: [2, 2, .1], gb_plate: [2, 2, .08],
      lt_barrel: [1, 1, .8], lt_string: [2, .3, 1.6], lt_flood: [1, 1, 4], lt_search: [1, 1, 1.4],
      dc_flag: [1, 1, 3.5], dc_banner: [1, 1, 3], dc_windsock: [1, 1, 3], dc_scrap: [1, 1, .8], dc_tires: [1, 1, .9], dc_barrels: [1, 1, .9],
      dc_crates: [1, 1, .9], dc_sign: [1, 1, 1.3], dc_car: [2, 3, .9], dc_container: [2, 4, 1.4], dc_bus: [2, 5, 1.7],
    };
    /* ---------- the palette: weathered, rusty, faded ---------- */
    const W1 = '#7d6247', W2 = '#8f7352', W3 = '#6a5038', W4 = '#958a78', W5 = '#5a4330', WD = '#4a3826', WOODS = [W1, W2, W3, W4, '#7a6a55', '#86653f'];
    const RU = '#7e4a33', RU2 = '#8c5a3c', RU3 = '#5e3a29', RUL = '#9a6a4a';
    const MG = '#767a7c', MG2 = '#5d6164', MGD = '#3f4245', ML = '#9a9c98', BK = '#2a2b2e';
    const PG = '#5f6a4c', PB = '#52646f', PR = '#7e4535', PY = '#9c874c', PC = '#ada48c', PO = '#9a6440';
    const CO = '#938d82', CO2 = '#837e75', COD = '#68655f', COL = '#a39e93';
    const SB = '#7f7456', SB2 = '#70664b', SB3 = '#8a7e5e', TY = '#2b2b2d', RP = '#7d6c50', DI = '#6b5a44', SO = '#4a3a2a', LF = '#5b7a3a', LF2 = '#7d8c42';
    const AMB = '#ffc060', FIRE = '#ffa040', FY = '#ffe080', BUL = '#fff4d0';
    const XP = 'x:planks', XC = 'x:corr', XN = 'x:conc';

    /* ---------- small helpers (h = an HB builder; h.r = the model's seeded random) ---------- */
    const rr = (h, a, b) => a + h.r() * (b - a);
    const pick = (h, a) => a[(h.r() * a.length) | 0];
    // a board centred at x, yc, z: length L along x, height w, thickness t, tilted by rz
    const pk = (h, x, yc, z, L, w, t, c, rz, o) => h.b(x, yc - w / 2, z, L, w, t, c, Object.assign({ rz: rz || 0 }, o));
    const rivets = (h, x0, x1, y, z, n, c) => { for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : .5); h.q([x - .45, y - .45, z], [x + .45, y - .45, z], [x + .45, y + .45, z], [x - .45, y + .45, z], c || MGD, { d: 1 }); } };
    // faded hazard stripes: a dark band with slanted faded-yellow chevrons
    const hazard = (h, x0, x1, y, ht, z, n, o) => { h.b((x0 + x1) / 2, y, z, x1 - x0, ht, .5, '#3a3530', Object.assign({ nb: 1 }, o)); const s = (x1 - x0) / n, k = Math.min(s * .8, ht * .5), zz = z + .27;
      for (let i = 0; i < n; i += 2) { const a = x0 + s * i; h.q([a, y, zz], [Math.min(x1, a + s), y, zz], [Math.min(x1, a + s + k), y + ht, zz], [Math.min(x1, a + k), y + ht, zz], '#9a8640', Object.assign({ d: 1 }, o)); } };
    const bag = (h, x, y, z, L, ry, c, lite) => { c = c || pick(h, [SB, SB2, SB3]); h.b(x, y, z, L, 3.2, 4.2, c, { ry: ry || 0, nb: 1, top: shd(c, .12) }); if (!lite) h.b(x, y + .7, z, L * .82, 1.8, 4.7, shd(c || SB, -.06), { ry: ry || 0, nb: 1, d: 1 }); };
    const tyre = (h, x, y, z, R, o) => { o = o || {}; h.t(x, y, z, R, R * .38, TY, Object.assign({ rs: 3, ts: 8 }, o)); };
    const rock = (h, x, y, z, r, c) => h.s(x, y, z, r, c || pick(h, [CO2, COD, '#7a756c']), { sy: .6, ry: h.r() * 3, d: 1 });
    const rubble = (h, x0, x1, z, n) => { for (let i = 0; i < n; i++) rock(h, rr(h, x0, x1), .3, z + rr(h, -1.5, 1.5), rr(h, .8, 1.8)); };
    // a crate with corner battens
    function crate(h, x, y, z, s, c, ry, o) { o = Object.assign({ ry: ry || 0 }, o); c = c || pick(h, [W2, W1, '#7f7356', PG]);
      h.b(x, y, z, s, s * .86, s, c, Object.assign({ top: shd(c, .1), s: XP }, o)); h.b(x, y + s * .38, z, s + .3, s * .1, s + .3, shd(c, -.25), Object.assign({ d: 1, nb: 1 }, o)); }
    // an oil drum: o.band faded paint band colour
    function drum(h, x, y, z, c, o) { o = o || {}; const r = o.r || 3.2, ht = o.h || 9; c = c || pick(h, [RU, PB, PG, PR, RU2]);
      h.c(x, y, z, r, ht, c, { n: 8, rx: o.rx || 0, rz: o.rz || 0, d: o.d }); if (!o.rx && !o.rz) { for (const k of [.3, .7]) h.c(x, y + ht * k, z, r + .25, .5, shd(c, -.2), { n: 8, d: 1 }); h.c(x, y + ht, z, r * .9, .2, shd(c, -.3), { n: 8, d: 1 }); } }
    function pallet(h, x, z, w, ht, lean, c) {   // a pallet leaning back against something, its foot at (x, 0, z)
      c = c || pick(h, [W4, W2, W1]); const cs = Math.cos(lean), sn = Math.sin(lean);
      for (let i = 0; i < 4; i++) { const t = (i + .5) / 4 * ht; h.b(x, t * cs - 1.2, z - t * sn, w, 2.4, .7, i % 2 ? c : shd(c, -.08), { rx: -lean }); }
      for (const dx of [-w / 2 + 1, 0, w / 2 - 1]) h.b(x + dx, ht / 2 * cs - ht / 2, z - ht / 2 * sn - .9, 1.8, ht, 1.4, shd(c, -.2), { rx: -lean });
    }
    // cloth strips chained along +X from (x, y, z): parts name, name2.. (anim: wave). Each strip w long, ht tall hanging below y.
    function cloth(h, name, n, x, y, z, w, ht, cs, o) {
      o = o || {}; const seg = w / n;
      for (let i = 0; i < n; i++) {
        h.p(i ? name + (i + 1) : name, [x + i * seg, y, z]); const c = cs[i % cs.length], hb = ht * (1 - (o.taper || 0) * i / n), he = ht * (1 - (o.taper || 0) * (i + 1) / n);
        h.q([0, -hb, 0], [seg + .05, -he, 0], [seg + .05, 0, 0], [0, 0, 0], c, { s: 'ds', k: 1 });
        if (o.stripe) h.q([0, -hb * .62, .05], [seg + .05, -he * .62, .05], [seg + .05, -he * .42, .05], [0, -hb * .42, .05], o.stripe, { s: 'ds' });
        if (o.torn && i === n - 1) h.tri([seg, 0, 0], [seg, -he, 0], [seg + seg * .6, -he * .3, 0], c, { s: 'ds' });
      }
      h.p();
    }
    // the ripple: strips turn about Y in a travelling wave
    function wave(P, name, n, seg, t, amp, a0) {
      const f = P[name]; if (!f) return; const p0 = f.userData.p0; let px = p0[0], pz = p0[2], a = a0 || 0;
      for (let i = 0; i < n; i++) { const p = P[i ? name + (i + 1) : name]; if (!p) break; a += Math.sin(t * 3.1 - i * 1.3) * amp * (i ? 1 : .6); p.position.x = px; p.position.z = pz; p.rotation.y = a; px += Math.cos(a) * seg; pz -= Math.sin(a) * seg; }
    }
    // gates: the leaves swing back (-Z) about their hinges; anim eases toward o.open
    function opener(h, sw) {
      const f = (P, k) => { if (P.door) P.door.rotation.y = k * sw; if (P.door2) P.door2.rotation.y = -k * sw; };
      h.ud.door = true; h.ud.ctl = P => ({ open: k => f(P, clp(+k || 0, 0, 1)) });
      const a0 = h.anim;
      h.anim = (P, t, o) => { if (a0) a0(P, t, o); if (!o || o.open === undefined || !P.door) return; const u = P.door.userData; u.k = (u.k || 0) + (clp(+o.open || 0, 0, 1) - (u.k || 0)) * .12; f(P, u.k); };
    }
    // a warning lamp: a dark housing with an amber glowing bulb and a little cage
    function lamp(h, x, y, z, c) { h.b(x, y - 1.6, z - .8, 3.4, 3.2, 1.6, MGD); h.s(x, y, z + .6, 1.3, c || AMB, { s: 'g', sz: .7, oct: 1 }); h.b(x, y + 1.6, z + .2, 3.8, .5, 2.2, MGD, { d: 1, nb: 1 }); }
    // a lattice: legs from bottom corners to top corners with zigzag braces
    function lattice(h, pts0, pts1, n, r, c) {
      const L = pts0.length, at = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      for (let i = 0; i < L; i++) h.l(pts0[i], pts1[i], r * 1.4, c);
      for (let i = 0; i < L; i++) { const j = (i + 1) % L; for (let s = 0; s < n; s++) h.l(at(pts0[i], pts1[i], s / n), at(pts0[j], pts1[j], (s + 1) / n), r, shd(c, -.1), { d: s % 2 }); }
    }

    /* ---------- the hand-painted sign picture ---------- */
    DRAW.fa_sign = [256, 128, (g, w, ht) => {
      const r = sr('fa_sign'); for (let i = 0; i < 4; i++) { g.fillStyle = ['#8a6e4c', '#7d6245', '#94795a', '#75593e'][i]; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(30,18,8,.5)'; g.fillRect(0, i * 32, w, 2); }
      for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(40,25,10,.18)'; g.fillRect(r() * w, r() * ht, 20 + r() * 40, 1.2); }
      g.font = "900 46px 'Lilita One', 'Arial Black', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d9d2bc'; g.globalAlpha = .9;
      g.save(); g.translate(128, 46); g.rotate(-.04); g.fillText('KEEP', 0, 0); g.restore(); g.fillStyle = '#b8442e'; g.save(); g.translate(128, 94); g.rotate(.03); g.fillText('OUT!', 0, 0); g.restore();
      g.globalAlpha = .45; g.strokeStyle = '#b8442e'; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 116); g.lineTo(216, 112); g.stroke(); g.globalAlpha = 1;
      g.fillStyle = 'rgba(40,30,20,.45)'; for (const [x, y] of [[10, 10], [246, 12], [12, 118], [244, 116]]) { g.beginPath(); g.arc(x, y, 3, 0, T2); g.fill(); }
    }];
    DRAW.fa_banner = [128, 256, (g, w, ht) => {   // a faded survivor emblem: a cog around crossed hammers, painted on cloth
      const r = sr('fa_banner'); g.fillStyle = '#7e3a2e'; g.fillRect(0, 0, w, ht); for (let i = 0; i < 40; i++) { g.fillStyle = r() < .5 ? 'rgba(255,240,210,.06)' : 'rgba(0,0,0,.08)'; g.fillRect(r() * w, r() * ht, 6 + r() * 20, 3 + r() * 14); }
      g.fillStyle = '#cbbf9d'; g.fillRect(0, 18, w, 8); g.fillRect(0, ht - 60, w, 6);
      g.strokeStyle = '#d8cca8'; g.lineWidth = 9; g.beginPath(); g.arc(64, 110, 32, 0, T2); g.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * T2; g.fillStyle = '#d8cca8'; g.save(); g.translate(64 + Math.cos(a) * 38, 110 + Math.sin(a) * 38); g.rotate(a); g.fillRect(-6, -6, 12, 12); g.restore(); }
      g.fillStyle = '#d8cca8'; g.save(); g.translate(64, 110); for (const s of [-1, 1]) { g.save(); g.rotate(s * .7); g.fillRect(-3, -26, 6, 50); g.fillRect(-10, -28, 20, 10); g.restore(); } g.restore();
      g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(i * 28, ht); g.lineTo(i * 28 + 14, ht - 14 - r() * 26); g.lineTo(i * 28 + 28, ht); g.fill(); } g.globalCompositeOperation = 'source-over';
    }, 1, 1];

    const M = {};
    /* ============================== WALLS (40 long along X, front +Z) ============================== */
    M.fw1 = h => {   // T1: broken wood planks and pallets lashed to crooked stakes
      const H = h.H; h.bud = 110;
      for (const x of [-11, 1, 12]) { const ht = H * rr(h, .95, 1.1), tz = rr(h, -.06, .06); h.b(x, 0, -.5, 3, ht, 3, WD, { rz: tz, k: 1 }); h.c(x - tz * ht, ht, -.5, 2, 4, W5, { r2: 0, n: 4, d: 1 });
        for (const y of [8, 19]) h.b(x - tz * y, y, -.5, 3.7, 1.1, 3.7, RP, { d: 1, nb: 1 }); }
      const rows = [3.5, 9, 14.5, 20.5];
      rows.forEach((y, ri) => { let x = -20; while (x < 20) { const L = Math.min(20 - x, rr(h, 9, 20)); if (ri === 0 || h.r() > .18) pk(h, x + L / 2, y + rr(h, -.6, .6), 1.8 + rr(h, 0, .6), L + 1, rr(h, 3.8, 4.8), 1.2, shd(pick(h, WOODS), .14), rr(h, -.07, .07), { s: XP }); x += L; } });
      pk(h, 6, 13, 2.8, 15, 3.4, 1, shd(W4, .1), .55, { s: XP });   // a loose board nailed across
      pk(h, -2, H - 2, 1.4, 10, 3, 1, shd(W3, .1), -.25, { d: 1 });
      pallet(h, -8, 6.2, 11, 15, .32);
      h.l([-18, 0, -5], [-6, H - 5, -2], .8, W5, { d: 1 }); h.l([18, 0, -5], [7, H - 6, -2], .8, W5, { d: 1 });   // back braces
      rubble(h, -16, 16, 5, 4);
    };
    M.fw2 = h => {   // T2: rusty corrugated sheets nailed onto a timber frame
      const H = h.H; h.bud = 80;
      for (const x of [-10, 10]) h.b(x, 0, -2.6, 3.6, H - 2, 3.6, WD);
      for (const y of [3, H - 8]) h.b(0, y, -2.4, 40, 2.8, 3, W5, { k: 1 });
      const cs = [RU, ML, PG, RU2], xs = [-15, -5, 5, 15];
      xs.forEach((x, i) => { const top = H - rr(h, 0, 4.5), y0 = rr(h, .5, 2.5); h.b(x + rr(h, -.6, .6), y0, -.3 + i % 2 * .5, 10.8, top - y0, .7, shd(cs[i], .15), { rz: rr(h, -.035, .035), s: XC, k: 1 }); });
      h.b(-.5, 12, 1.2, 8, 10, .6, shd(PB, .15), { rz: .07, s: XC });   // a patch over a seam
      h.b(10, 22, 1.2, 6, 7, .6, shd(RU3, .2), { rz: -.12, s: XC, d: 1 });
      for (const y of [4.4, H - 6.6]) rivets(h, -18, 18, y, 1.1, 8);
      h.b(-15, H - 3, .8, 9, 3, .6, shd(RU, .1), { rx: -.45, d: 1 });   // a bent-over top corner
      for (const s of [-1, 1]) h.b(-5, 9, 1.1, 9, .9, .3, PC, { rz: s * .6, d: 1 });   // a faded painted X
      for (const x of [-10, 10]) h.l([x - 8, 0, -4.4], [x, H - 8, -4], .8, W3, { d: 1 });
      h.b(0, 0, 1.8, 40, 1.6, 3, DI, { nb: 1, d: 1 }); rubble(h, -18, 18, 4, 5);
    };
    M.fw3 = h => {   // T3: layered scrap plates, tyres, a sandbag base and rebar braces
      const H = h.H; h.bud = 90;
      for (let i = 0; i < 6; i++) bag(h, -16.7 + i * 6.7, 0, 3, 6.6, rr(h, -.05, .05), 0, 1);
      for (let i = 0; i < 5; i++) bag(h, -13.4 + i * 6.7, 3.2, 2.8, 6.6, rr(h, -.06, .06), 0, 1);
      h.b(0, 0, -.5, 40, H - 3, 3, MGD, { k: 1 });   // the steel core
      const PL = [[-14, 6, 13, 16, RU, .03], [-1, 5, 14, 19, MG2, -.02], [13, 6, 14, 14, PB, .04], [-11, 19, 18, 16, RU2, -.04], [8, 17, 17, 15, PG, .03], [-4, H - 12, 12, 10, MG, .06], [14, H - 14, 12, 11, RU3, -.05]];
      PL.forEach(([x, y, w, ht, c, rz], i) => { const z = 1.2 + (i % 3) * .45; h.b(x, y, z, w, ht, .8, shd(c, .1), { rz }); if (i < 5) { rivets(h, x - w / 2 + 1.2, x + w / 2 - 1.2, y + ht - 1, z + .5, 4); rivets(h, x - w / 2 + 1.2, x + w / 2 - 1.2, y + 1.2, z + .5, 3); } });
      hazard(h, -6, 6, 13, 3, 2.9, 6, { d: 0 });
      tyre(h, -12, 16, 3.4, 4.2, { up: 1 });
      tyre(h, 13, 27, 3, 3.8, { up: 1 });
      for (const x of [-13, 0, 13]) h.l([x, H - 6, -1.5], [x + (x ? Math.sign(x) * 5 : 4), 0, -10], .45, RU3, { n: 4 });   // rebar braces
      for (let i = 0; i < 7; i++) { const x = -17 + i * 5.6 + rr(h, -1, 1); h.l([x, H - 4, -.5], [x + rr(h, -1.5, 1.5), H + rr(h, 2, 6), rr(h, -.5, 1.5)], .35, RU3, { n: 4, d: i % 2 }); }
      h.b(0, 0, -3, 40, 2.6, 2.6, COD, { nb: 1, d: 1 });
    };
    M.fw4 = h => {   // T4: heavy weathered concrete panels, steel cap, buttresses and a catwalk lip
      const H = h.H; h.bud = 90;
      h.b(0, 0, 0, 40, 5, 12, CO2, { s: XN, top: COL, k: 1 });
      for (const x of [-10, 10]) h.b(x, 5, 0, 19.8, H - 10, 7, shd(x < 0 ? CO : '#9a968a', .12), { s: XN, k: 1 });
      h.b(0, H - 5, 0, 40, 1.3, 9, MG2); h.b(0, H - 3.7, 0, 40, 2.6, 2.2, MG2, { d: 1 }); h.b(0, H - 1.3, 0, 40, 1.3, 9, MG, { top: ML });   // the I-beam cap
      for (const x of [-19.2, 0, 19.2]) { h.b(x, 5, 3.9, x ? 1.8 : 3.2, H - 10, 1, RU3); for (let y = 9; y < H - 6; y += 6) rivets(h, x, x, y, 4.45, 1); }
      h.b(0, 18, 3.8, 40, 2.8, 1, RU3, { top: RU }); rivets(h, -18, 18, 19.4, 4.4, 10);
      hazard(h, -19, 19, 5.6, 3.2, 3.7, 14);
      for (const [x, y, ht] of [[-14, H - 12, 9], [-3, H - 10, 12], [7, H - 9, 6], [15, H - 14, 11]]) h.b(x, y, 3.6, 1, ht, .3, '#5e4a3a', { d: 1, nb: 1 });   // rust streaks
      h.b(-6, 26, 3.6, 7, 1.2, .3, '#4d4a45', { rz: .4, d: 1 }); h.b(12, 30, 3.6, 5, 1, .3, '#4d4a45', { rz: -.6, d: 1 });   // cracks
      const wedge = () => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(9, 0); s.lineTo(0, H - 14); s.lineTo(0, 0); return s; };
      for (const x of [-12, 12]) h.ex('fa_bt' + H, wedge, 4, x - 2, 5, -3.5, CO2, { ry: P2 });
      h.b(0, H - 15, -6.4, 40, 1, 6, MGD, { top: MG2 });   // the catwalk lip behind the cap
      for (const x of [-18, -6, 6, 18]) { h.l([x, H - 15, -9], [x, H - 23, -3.5], .5, MGD, { d: 1 }); h.b(x, H - 14, -9, .8, 6, .8, MG2, { d: 1, nb: 1 }); }
      h.b(0, H - 9, -9, 40, .8, .8, MG2, { d: 1, nb: 1 });
    };
    M.fw5 = h => {   // T5: a massive fortress wall: concrete glacis, steel crenellations, spikes, a walkway, warning lamps, a faded banner
      const H = h.H; h.bud = 110;
      h.b(0, 0, 0, 40, 4, 16, COD, { s: XN, top: CO2, k: 1 });
      h.b(0, 0, 4.6, 40, 15, 6, shd(CO2, .1), { rx: -.28, s: XN, k: 1 });   // the sloped glacis
      h.b(0, 4, 0, 40, H - 16, 10, shd(CO, .12), { s: XN, k: 1 });
      h.b(0, H - 28, 5.2, 40, 14, 1, MG2, { top: MG, k: 1 });   // the steel armour band
      for (let i = 0; i < 5; i++) { const x = -18 + i * 9; h.b(x, H - 28, 5.8, 1.4, 14, 1, i % 2 ? RU2 : MG, { nb: 1 }); }
      rivets(h, -19, 19, H - 15.2, 6.4, 12); rivets(h, -19, 19, H - 27, 6.4, 12);
      for (const x of [-6, 6]) h.b(x, H - 23, 6.1, 5, 1.6, .4, BK, { nb: 1 });   // firing slits
      for (const x of [-13.5, 13.5]) lamp(h, x, H - 20, 6.6);
      hazard(h, -19.5, 19.5, 14.6, 3, 6.5, 16);
      // walkway behind the battlements, with a railing
      h.b(0, H - 12, -4, 40, 2, 14, CO2, { top: '#7e7a72' }); for (const x of [-19, 0, 19]) h.b(x, H - 10, -10.6, .9, 7, .9, MG2, { d: 1, nb: 1 }); h.b(0, H - 4, -10.6, 40, .9, .9, MG2, { nb: 1 });
      for (const x of [-12, 12]) h.l([x, H - 12, -10], [x, H - 24, -5], .7, MGD, { d: 1 });
      // steel-capped merlons with spikes
      for (const x of [-15.5, -5.2, 5.2, 15.5]) { h.b(x, H - 10, 2.6, 7, 10, 5.4, shd(CO, .08), { s: XN }); h.b(x, H - 10, 5.4, 7.4, 10, .8, MG, { top: ML }); h.b(x, H, 2.6, 7.8, 1, 6, MG2, { nb: 1 });
        h.c(x, H + 1, 3, 1, 4.6, ML, { r2: 0, n: 4, d: 1 }); }
      // spikes at the foot
      for (let i = 0; i < 7; i++) h.c(-18 + i * 6, 3, 7.2, .9, 5.5, i % 2 ? MG : RU3, { r2: 0, n: 4, rx: .9 });
      // the faded banner
      h.b(0, H - 13.6, 6.4, 13, .8, .8, MGD, { nb: 1 }); h.tx('fa_banner', 0, H - 25, 6.3, 10.5, 21, { k: 1 });
    };

    /* ============================== POSTS (cover the joints; a little taller than their wall) ============================== */
    M.fwpost1 = h => { const H = h.H; h.bud = 40;
      h.c(0, 0, 0, 2.8, H - 3, W5, { n: 6, k: 1 }); h.c(0, H - 3, 0, 2.8, 4.5, W3, { r2: 0, n: 6 });
      for (const y of [7, 18]) h.c(0, y, 0, 3.15, 1.4, RP, { n: 6, d: 1 });
      h.l([3.5, 0, 2.5], [1.5, H - 6, .5], .9, W3); h.c(-2.5, 0, -2.8, 1.4, H * .7, WD, { n: 5, rz: .12, d: 1 }); rock(h, 3, .4, -3, 1.6); };
    M.fwpost2 = h => { const H = h.H; h.bud = 40;
      h.b(0, 0, 0, 6, H - 1, 6, WD, { k: 1 }); h.b(.3, 3, .3, 7.4, H * .72, 7.4, shd(RU, .15), { s: XC, k: 1 });
      h.b(0, H - 1.5, 0, 9, 1, 9, shd(MG, .1), { rx: .08, rz: -.06, s: XC }); for (const y of [5, H * .72]) rivets(h, -2.8, 2.8, y, 3.8, 3);
      h.b(0, H * .45, 3.8, 7, 2, .4, PY, { d: 1, nb: 1 }); h.b(0, 0, 0, 9, 1.5, 9, DI, { nb: 1, d: 1 }); };
    M.fwpost3 = h => { const H = h.H; h.bud = 50;
      for (const [x, z, r] of [[0, 5.2, 0], [0, -5.2, 0], [5.2, 0, P2], [-5.2, 0, P2]]) bag(h, x, 0, z, 7, r);
      h.c(0, 0, 0, 3.4, H - 6, CO2, { n: 6, k: 1 });
      if (h.lod) h.c(0, 3.2, 0, 6.2, 14.8, TY, { n: 6, k: 1 }); else for (let i = 0; i < 4; i++) tyre(h, rr(h, -.4, .4), 3.2 + 1.9 + i * 3.7, rr(h, -.4, .4), 4.8);
      h.b(0, H - 6.5, 0, 12, 1.2, 12, shd(RU, .1), { rx: .07, rz: .05 }); rivets(h, -5, 5, H - 5.3, 5.8, 3);
      for (const [x, z] of [[-3, -2], [2.5, 2.6], [1, -3]]) h.l([x, H - 6, z], [x * 1.3, H + rr(h, 0, 3), z * 1.3], .4, RU3, { n: 4 }); };
    M.fwpost4 = h => { const H = h.H; h.bud = 50;
      h.b(0, 0, 0, 14, 6, 14, CO2, { s: XN, top: COL, k: 1 }); h.b(0, 6, 0, 12, H - 9, 12, shd(CO, .12), { s: XN, k: 1 });
      for (const [x, z] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) h.b(x, 6, z, 1.8, H - 9, 1.8, MG2);
      h.b(0, H - 3, 0, 14, 1.4, 14, MG2); h.b(0, H - 1.6, 0, 13, 1.6, 13, MG, { top: ML });
      hazard(h, -5.4, 5.4, 7, 3, 6.1, 5); rivets(h, -4, 4, H - 6, 6.3, 3); h.b(2, 14, 6.05, .8, 12, .3, '#5e4a3a', { d: 1, nb: 1 }); };
    M.fwpost5 = h => { const H = h.H; h.bud = 60;
      h.b(0, 0, 0, 15, 9, 15, COD, { s: XN, top: CO2, k: 1 }); h.b(0, 9, 0, 13, H - 17, 13, shd(CO, .12), { s: XN, k: 1 });
      h.b(0, H * .45, 0, 13.8, 12, 13.8, MG2, { top: MG }); for (const [x, z] of [[-6.9, -6.9], [6.9, -6.9], [6.9, 6.9], [-6.9, 6.9]]) h.b(x, 9, z, 2, H - 17, 2, MG);
      rivets(h, -5, 5, H * .45 + 1.2, 7, 4); rivets(h, -5, 5, H * .45 + 10.8, 7, 4);
      h.b(0, H - 8, 0, 15.5, 2.5, 15.5, CO2, { top: '#7e7a72' });
      for (const [x, z] of [[-5.6, -5.6], [5.6, -5.6], [5.6, 5.6], [-5.6, 5.6]]) { h.b(x, H - 5.5, z, 4.2, 5.5, 4.2, MG, { top: ML }); h.c(x, H, z, .9, 3.5, ML, { r2: 0, n: 4, d: 1 }); }
      lamp(h, 0, H - 13, 7.6, '#ff5a3a'); hazard(h, -6, 6, 10, 2.6, 6.8, 5); };

    /* ============================== GATES (match their wall tier; the leaves swing) ============================== */
    M.fg1 = h => {   // a pallet door between two lashed stakes, a crossbar on top
      const H = h.H; h.bud = 90;
      for (const s of [-1, 1]) { h.b(s * 17, 0, 0, 3.6, H + 4, 3.6, WD, { k: 1 }); h.c(s * 17, H + 4, 0, 2.2, 3.5, W5, { r2: 0, n: 4, d: 1 }); for (const y of [6, H - 2]) h.b(s * 17, y, 0, 4.2, 1.2, 4.2, RP, { d: 1, nb: 1 });
        for (let i = 0; i < 2; i++) pk(h, s * (19 - i * .5), 6 + i * 9, 1.5, 4, 3.6, 1, shd(pick(h, WOODS), .1), rr(h, -.2, .2), { d: 1 }); }
      h.b(0, H + 1, 0, 38, 2.6, 2.6, W3, { rz: .02 }); h.b(-6, H + 1.4, 0, 3.4, 1.4, 3.2, RP, { d: 1, nb: 1 }); h.b(6, H + 1.4, 0, 3.4, 1.4, 3.2, RP, { d: 1, nb: 1 });
      h.p('door', [-15, 0, .5]);
      for (let i = 0; i < 5; i++) pk(h, 15, 3 + i * 4.8, 0, 29 - (i === 4 ? 6 : 0), 4.2, 1.2, shd(pick(h, WOODS), .14), rr(h, -.03, .03), { s: XP, k: 1 });
      for (const x of [2, 15, 28]) h.b(x, 1, -1.2, 2.4, H - 4, 1.2, W5);
      h.l([3, 3, -1.4], [27, H - 5, -1.4], .9, W3, { d: 1 }); h.b(26, 11, 1, 2, 4, .8, MGD, { d: 1 });
      h.p(); opener(h, 1.45);
    };
    M.fg2 = h => {   // sheet metal double leaves on a timber frame, a timber lintel
      const H = h.H; h.bud = 100;
      for (const s of [-1, 1]) { h.b(s * 17, 0, 0, 5, H + 4, 5, WD, { k: 1 }); h.b(s * 17.8, 2, .3, 4.6, H, 5.6, shd(s < 0 ? RU : PG, .12), { s: XC }); rivets(h, s * 17.8, s * 17.8, 0, 0, 0); }
      h.b(0, H + 1, 0, 40, 3.4, 4.6, W5, { k: 1 }); h.b(0, H + 4.4, .3, 38, 2.4, .6, shd(RU2, .12), { s: XC, d: 1 });
      for (const [nm, x0, dir, c] of [['door', -14.5, 1, RU], ['door2', 14.5, -1, ML]]) {
        h.p(nm, [x0, 0, 0]); const m = dir * 7.25;
        h.b(m, 1.5, -.6, 14.2, H - 2, .8, shd(c, .14), { s: XC, k: 1 });
        for (const y of [2.5, H / 2, H - 3.5]) h.b(m, y - 1, -1.4, 14, 2, 1, W3);
        h.l([dir * 1.5, 3, -1.6], [dir * 13, H - 4, -1.6], .8, W3, { d: 1 }); rivets(h, dir * 1.5, dir * 13, H / 2, .2, 5);
        h.b(dir * 1, 4, .4, 2.4, 1.4, .5, MGD, { d: 1 }); h.b(dir * 1, H - 5, .4, 2.4, 1.4, .5, MGD, { d: 1 });
        if (dir > 0) h.b(m + 1, 9, .2, 6, 7, .4, shd(PB, .1), { rz: .1, s: XC, d: 1 }); else h.b(dir * 13, H / 2 - 1, .4, 1.4, 4, 1, MGD, { d: 1 });
        h.p();
      }
      opener(h, 1.4);
    };
    M.fg3 = h => {   // scrap-plated double leaves between sandbagged steel columns, rebar spikes
      const H = h.H; h.bud = 110;
      for (const s of [-1, 1]) { h.b(s * 17.5, 0, 0, 5, H + 5, 6, MGD, { k: 1 }); h.b(s * 17.8, 4, 3.3, 4.4, H - 4, .8, shd(s < 0 ? RU2 : PB, .1)); rivets(h, s * 16.4, s * 19, H - 3, 3.9, 2); rivets(h, s * 16.4, s * 19, 8, 3.9, 2);
        bag(h, s * 17.5, 0, 4.6, 6, 0); bag(h, s * 17.5, 3.2, 4.4, 5.4, .1); }
      h.b(0, H + 2, 0, 40, 3, 6, MG2, { k: 1 }); hazard(h, -14, 14, H + 2.2, 2.6, 3.1, 10);
      for (let i = 0; i < 6; i++) { const x = -16 + i * 6.4; h.l([x, H + 5, 0], [x + rr(h, -1, 1), H + 9 + rr(h, 0, 2), rr(h, 0, 1.5)], .35, RU3, { n: 4, d: i % 2 }); }
      for (const [nm, x0, dir, cs] of [['door', -15, 1, [RU, MG2, PG]], ['door2', 15, -1, [MG, RU3, RU2]]]) {
        h.p(nm, [x0, 0, 0]); const m = dir * 7.5;
        h.b(m, 1, -1, 15, H - 1, 1.2, MGD, { k: 1 }); for (const y of [H * .25, H * .7]) h.b(m, y, -2, 14, 2.2, 1, MG2); h.l([dir * 2, 3, -2.1], [dir * 13, H - 4, -2.1], .7, RU3, { d: 1 });
        h.b(m - dir * 1, 2, .1, 12, H * .45, .7, shd(cs[0], .1), { rz: dir * .03 }); h.b(m + dir * .8, H * .45, .2, 13, H * .5, .7, shd(cs[1], .1), { rz: -dir * .04 }); h.b(m, H * .3, .7, 8, 7, .5, shd(cs[2], .1), { rz: dir * .08 });
        rivets(h, dir * 2, dir * 13, H * .45 + 1, .9, 5); rivets(h, dir * 2, dir * 13, H - 2, .9, 5); rivets(h, dir * 2, dir * 13, 3, .9, 4);
        tyre(h, dir * 9, H * .62, 1.3, 2.8, { up: 1, d: 1 });
        for (let i = 0; i < 3; i++) h.l([dir * (3 + i * 4.5), H, -1], [dir * (3 + i * 4.5), H + 3.5, -1], .35, RU3, { n: 4, d: 1 });
        h.p();
      }
      opener(h, 1.4);
    };
    M.fg4 = h => {   // heavy steel double leaves between concrete piers, an I-beam lintel with hazard stripes
      const H = h.H; h.bud = 110;
      for (const s of [-1, 1]) { h.b(s * 17.5, 0, 0, 6, H + 6, 9, shd(CO, .12), { s: XN, k: 1 }); h.b(s * 17.5, 0, 0, 7, 5, 11, CO2, { s: XN, top: COL }); h.b(s * 17.5, H + 6, 0, 7, 1.4, 10, MG, { top: ML });
        h.b(s * 14.7, 5, 4.6, 1, H, 1, MG2); h.b(s * 20, 10, 4.55, 1, 12, .3, '#5e4a3a', { d: 1, nb: 1 }); }
      h.b(0, H + 1.5, 0, 30, 1.3, 7, MG2); h.b(0, H + 2.8, 0, 30, 3, 2, MG2, { d: 1 }); h.b(0, H + 5.8, 0, 30, 1.3, 7, MG, { top: ML }); hazard(h, -14, 14, H + 2.6, 3.2, 1.2, 12);
      for (const [nm, x0, dir] of [['door', -14.5, 1], ['door2', 14.5, -1]]) {
        h.p(nm, [x0, 0, 0]); const m = dir * 7.25;
        h.b(m, 1, -.8, 14.4, H - .5, 1.8, shd(MG2, .1), { k: 1 }); for (const y of [H * .2, H * .5, H * .8]) h.b(m, y, -2.1, 14, 2, 1, MG); for (const x of [3.5, 11]) h.b(dir * x, 1, -2.2, 1.2, H - 1, .8, MGD, { d: 1 });
        for (const x of [2.5, 7.25, 12]) h.b(dir * x, 1, 1, 1.4, H - .5, .8, MG);
        for (const y of [1, H / 2 - 1, H - 2]) h.b(m, y, 1.1, 14.4, 2, .9, MG, { top: ML });
        hazard(h, dir > 0 ? 1 : -13.5, dir > 0 ? 13.5 : -1, 6, 3.4, 1.9, 6);
        rivets(h, dir * 1.5, dir * 13, H / 2 + 1, 1.8, 5); rivets(h, dir * 1.5, dir * 13, H - 1, 1.8, 5);
        h.b(m, H * .6, 1.4, 6, 4, .4, RU2, { rz: dir * .05, d: 1 }); h.c(dir * 7, .2, -1.6, 1.4, 1.2, BK, { ax: 'x', n: 6, d: 1 });
        h.p();
      }
      opener(h, 1.35);
    };
    M.fg5 = h => {   // the fortress gate: twin concrete towers, a crenellated walkway lintel, warning lamps, a banner, armoured leaves
      const H = h.H; h.bud = 130;
      for (const s of [-1, 1]) {
        h.b(s * 17, 0, 0, 7, H + 10, 12, shd(CO, .1), { s: XN, k: 1 }); h.b(s * 17, 0, 1, 8, 8, 14, COD, { s: XN, top: CO2 });
        h.b(s * 17, H * .4, 6.1, 7.4, 12, .8, MG2, { top: MG }); rivets(h, s * 14.5, s * 19.5, H * .4 + 11, 6.7, 3);
        h.b(s * 17, H + 10, 0, 8.4, 1.6, 13, MG2); for (const dz of [-4, 4]) h.b(s * 17, H + 11.6, dz, 3.6, 4.5, 3.6, MG, { top: ML });
        lamp(h, s * 17, H + 5, 6.9, AMB); h.c(s * 17, H + 16, 0, .9, 4, ML, { r2: 0, n: 4, d: 1 });
        for (let i = 0; i < 2; i++) h.c(s * (15.5 + i * 3), 3, 8.8, .8, 5.5, i ? MG : RU3, { r2: 0, n: 4, rx: .85, d: 1 });
      }
      h.b(0, H + 1, 0, 27, 6, 10, shd(CO2, .1), { s: XN, k: 1 }); h.b(0, H + 1, 5.3, 27, 6, .8, MG2, { top: MG });
      for (const x of [-9, 0, 9]) h.b(x, H + 7, 3, 5, 5, 4, MG, { top: ML }); hazard(h, -13, 13, H + 1.2, 2.4, 5.9, 12);
      h.tx('fa_banner', 0, H - 4, 6.5, 7, 14, { d: 1 });
      for (const [nm, x0, dir] of [['door', -13.5, 1], ['door2', 13.5, -1]]) {
        h.p(nm, [x0, 0, 0]); const m = dir * 6.75;
        h.b(m, 1, -1, 13.4, H, 2, MGD, { k: 1 }); for (const y of [H * .2, H * .5, H * .8]) h.b(m, y, -2.4, 13, 2.4, 1, MG2); h.l([dir * 1.5, 3, -2.5], [dir * 12, H - 4, -2.5], .8, MG, { d: 1 }); h.l([dir * 12, 3, -2.5], [dir * 1.5, H - 4, -2.5], .8, MG, { d: 1 }); h.b(m, 1.5, 1, 12.6, H - 1, .7, shd(MG2, .12));
        for (let i = 0; i < 5; i++) h.b(dir * (1.6 + i * 2.6), 1.5, 1.4, 1, H - 1, .8, i % 2 ? MG : RU2, { nb: 1 });
        for (const y of [3, H * .5, H - 3]) h.b(m, y - 1.2, 1.6, 13.4, 2.4, 1, MG, { top: ML });
        rivets(h, dir * 1.4, dir * 12.4, H * .5 + 1.4, 2.2, 5); rivets(h, dir * 1.4, dir * 12.4, H - 1.6, 2.2, 5);
        hazard(h, dir > 0 ? 1 : -12.6, dir > 0 ? 12.6 : -1, 7, 3, 2.2, 6);
        for (let i = 0; i < 4; i++) h.c(dir * (2 + i * 3.2), H + 1, 0, .8, 3.5, ML, { r2: 0, n: 4, d: 1 });
        h.p();
      }
      h.ud.light = { y: H + 4, col: '#ffb347', r: 55 };
      opener(h, 1.3);
    };

    /* ============================== STRUCTURES (open-sided so you can see in) ============================== */
    function flames(h, x, y, z, s) {   // part 'fire': layered glowing cones (anim flickers it)
      h.p('fire', [x, y, z]);
      h.c(0, 0, 0, 3.2 * s, 7 * s, FIRE, { r2: 0, n: 6, s: 'g', k: 1 }); h.c(.8 * s, 0, .4 * s, 2 * s, 9 * s, '#ffb03a', { r2: 0, n: 5, s: 'g' }); h.c(-.9 * s, 0, -.3 * s, 1.8 * s, 6 * s, FY, { r2: 0, n: 5, s: 'g' });
      h.s(0, 1, 0, 2.4 * s, '#ffe08a', { s: 'g', sy: .6 }); h.c(0, 0, 0, 3.8 * s, 9.5 * s, '#a04a10', { r2: .4, n: 6, s: 'a', d: 1 }); h.p();
    }
    const fireAnim = (P, t) => { const f = P.fire; if (!f) return; const k = 1 + Math.sin(t * 13) * .07 + Math.sin(t * 7.3) * .06; f.scale.set(1 + Math.sin(t * 9.1) * .05, k, 1 + Math.cos(t * 8.4) * .05); f.rotation.y = t * 1.6; };
    M.st_fire = h => { h.bud = 70;
      for (let i = 0; i < 9; i++) { const a = i / 9 * T2; h.s(Math.cos(a) * 6, .8, Math.sin(a) * 6, rr(h, 1.4, 1.9), pick(h, [CO2, COD, '#7a756c']), { sy: .7, ry: a }); }
      h.c(0, 0, 0, 5, .4, '#2a2420', { n: 8 });
      for (let i = 0; i < 3; i++) { const a = i / 3 * T2; h.c(Math.cos(a) * 1.8, 1.4, Math.sin(a) * 1.8, .9, 8, W5, { ax: 'x', ry: a + P2, rz: 0 }); }
      h.s(0, .8, 0, 2.6, '#ff6a2a', { s: 'g', sy: .4 });
      flames(h, 0, .8, 0, 1);
      for (const [x, z] of [[-1, 1], [1, 1]]) h.c(x * 7.5, 0, z * 7.5, 2, 3.2, W3, { n: 7, d: 1, top: W2 });
      h.l([-7, 0, -6], [-3, 11, -1.5], .4, MGD, { d: 1 }); h.l([7, 0, -6], [3, 11, -1.5], .4, MGD, { d: 1 }); h.l([-3.2, 11, -1.5], [3.2, 11, -1.5], .3, MGD, { d: 1 });   // a cooking spit
      h.c(0, 7, -1.5, 1.8, 2.4, MG2, { n: 7, d: 1 });
      h.ud.light = { y: 6, col: '#ff9a3c', r: 50 }; h.ud.spots = [{ x: -7.5, y: 3.2, z: 7.5, a: 2.4, k: 'seat' }, { x: 7.5, y: 3.2, z: 7.5, a: -2.4, k: 'seat' }];
      h.anim = fireAnim;
    };
    M.st_tent = h => {   // a ridge tent with its front flaps tied back: bedrolls and a lantern inside
      const W = h.W / 2 - 2, D = h.D / 2 - 3, T = 22; h.bud = 150;
      h.b(0, 0, 0, 2 * W, .4, 2 * D, '#5d5440', { nb: 1 });   // groundsheet
      const CAN = h.vc ? shd(h.vc, .08) : '#8c8a62', CAN2 = shd(CAN, -.12), sides = [[-W, CAN], [W, shd(CAN, -.1)]];
      for (const [x, c] of sides) { h.q([x, 0, D], [x, 0, -D], [0, T, -D], [0, T, D], c, { s: 'ds', k: 1 }); }
      h.tri([-W, 0, -D], [W, 0, -D], [0, T, -D], CAN2, { s: 'ds', k: 1 });   // closed back
      for (const s of [-1, 1]) h.tri([0, T, D], [s * W * .55, 0, D + 1], [s * W * .2, 0, D + 2.5], shd(CAN2, .06), { s: 'ds' });   // the open flaps pulled aside
      h.tri([0, T, D], [-W, 0, D], [-W * .55, 0, D + 1], CAN2, { s: 'ds' }); h.tri([0, T, D], [W * .55, 0, D + 1], [W, 0, D], CAN2, { s: 'ds' });
      for (const z of [D + .2, -D - .2]) h.l([0, 0, z], [0, T + 2, z], .5, W5);
      h.l([0, T + .3, -D - .5], [0, T + .3, D + .5], .35, W5);
      for (const [x, z] of [[-6, 8], [5, -4]]) h.b(x, T * .32 * 0 + (x < 0 ? 7 : 10), z, 5, 4, .2, x < 0 ? '#7a6a48' : PB, { rz: x < 0 ? .85 : -.85, d: 1 });   // patches
      for (const x of [-7, 7]) { h.b(x * .8, .4, -2, 6, 1.6, 22, x < 0 ? '#5b6a4a' : '#6a4f3a', { d: 0 }); h.c(x * .8, 1.2, 9, 1.6, 6, PC, { ax: 'x', n: 6, d: 1 }); }
      h.c(0, .4, 5, 1.2, 2.6, MG2, { n: 6 }); h.s(0, 3.4, 5, 1, AMB, { s: 'g' }); h.b(0, 4.4, 5, 1.4, .4, 1.4, MGD, { d: 1 });
      for (const [a, b] of [[[-W, 8, D - 2], [-W - 6, 0, D + 3]], [[W, 8, D - 2], [W + 6, 0, D + 3]], [[-W, 8, -D + 2], [-W - 6, 0, -D - 3]], [[W, 8, -D + 2], [W + 6, 0, -D - 3]]]) { h.l(a, b, .15, RP, { d: 1 }); h.b(b[0], 0, b[2], .8, 1.6, .8, MGD, { d: 1 }); }
      crate(h, W - 2, 0, D + 3, 5, W2, .3, { d: 1 }); drum(h, -W + 1, 0, -D - 3.5, PG, { r: 2.4, h: 7 });
      h.ud.light = { y: 4, col: '#ffcf7a', r: 34 }; h.ud.spots = [{ x: -5.6, y: 2, z: -2, a: 0, k: 'bed' }, { x: 5.6, y: 2, z: -2, a: 0, k: 'bed' }];
    };
    M.st_shack = h => {   // a scrap shack: corrugated walls with a missing section, a lean-to roof with a hole, a cot and a stove inside
      const W = h.W / 2 - 3, D = h.D / 2 - 3, H1 = 38, H0 = 30; h.bud = 220;
      h.b(0, 0, 0, 2 * W + 2, 1.2, 2 * D + 2, '#5e5446', { top: '#6f6352', s: XP });
      for (const [x, z] of [[-W, -D], [W, -D], [W, D], [-W, D], [0, D]]) h.b(x, 0, z, 2.4, x === 0 ? H0 + 4 : (z > 0 ? H0 + 4 : H1), 2.4, WD, { k: 1 });
      const yA = z => H0 + 4 + (H1 - H0 - 4) * (D - z) / (2 * D);
      // back wall: mismatched sheets
      const bc = [RU, ML, RU2, PB, RU3]; for (let i = 0; i < 5; i++) { const x = -W + (i + .5) * (2 * W / 5); h.b(x, 1, -D - .6, 2 * W / 5 + .8, H1 - rr(h, 1, 4), .6, shd(bc[i], .14), { s: XC, k: 1, rz: rr(h, -.02, .02) }); }
      // left wall: complete
      for (let i = 0; i < 4; i++) { const z = -D + (i + .5) * (2 * D / 4); h.b(-W - .6, 1, z, .6, yA(z) - 3, 2 * D / 4 + .8, shd(pick(h, [RU, ML, PG, RU2]), .14), { s: XC, k: 1 }); }
      // right wall: a big section missing (you can see in)
      h.b(W + .6, 1, -D + 6, .6, H1 - 6, 12, shd(PG, .14), { s: XC }); h.b(W + .6, 1, D - 4, .6, 12, 8, shd(RU, .14), { s: XC });
      h.b(W + .9, 18, D - 6, .4, 9, 6, shd(MG, .1), { rz: .3, rx: .1, s: XC, d: 1 });   // a sheet hanging loose
      // front: a door frame and a half wall of planks
      h.b(-W / 2 - 1, 1, D + .6, W - 2, 14, .8, shd(W2, .14), { s: XP }); h.b(-W + 6, 15, D + .6, 10, 6, .6, shd(W3, .14), { s: XP, rz: -.05 });
      h.b(W / 2 + 4, H0 - 2, D + .6, W - 8, 6, .6, shd(RU2, .14), { s: XC, d: 1 });
      // roof: sheets sloping to the front, one missing (the hole)
      const ang = Math.atan2(H1 - H0 - 4, 2 * D), RL = Math.hypot(2 * D + 6, H1 - H0 - 4);
      const rc = [RU, ML, RU2, PG, RU3, ML]; for (let i = 0; i < 6; i++) { if (i === 3) continue; const x = -W - 2 + (i + .5) * ((2 * W + 4) / 6); h.b(x, (H1 + H0 + 4) / 2 - .4, 0, (2 * W + 4) / 6 + .6, .6, RL, shd(rc[i], .1), { rx: ang, s: XC, k: 1 }); }
      h.b(4.5, (H1 + H0 + 4) / 2 + .3, -2, 5, .5, RL * .5, shd(RU, .05), { rx: ang + .2, rz: .3, s: XC, d: 1 });   // half of the missing sheet, bent
      h.c(-W + 5, H1 - 3, -D + 4, 1.2, 12, MGD, { n: 6, d: 1 });   // stovepipe
      // inside: a cot, a stove, a crate
      h.b(W - 8, 4, -D + 7, 10, 1.4, 20, '#55603f'); for (const [x, z] of [[-4, -9], [4, -9], [-4, 9], [4, 9]]) h.b(W - 8 + x, 0, -D + 7 + z, .8, 4, .8, MGD, { d: 1 });
      h.b(W - 8, 5.4, -D + 1, 7, 1.6, 4, PC, { d: 1 });
      h.c(-W + 5, 1, -D + 4, 3, 7, MGD, { n: 7 }); h.s(-W + 5, 5, -D + 6.8, 1, '#ff7a2a', { s: 'g', d: 1 });
      crate(h, -W + 5, 1, D - 8, 6, W2, .2); crate(h, -W + 5, 6.2, D - 8, 4.5, PG, -.3, { d: 1 }); drum(h, W + 4, 0, D + 4, RU, { r: 2.8, h: 8 });
      h.ud.light = { y: 18, col: '#ffcf7a', r: 50 }; h.ud.spots = [{ x: W - 8, y: 5.4, z: -D + 7, a: 0, k: 'bed' }, { x: -W + 10, y: 1.2, z: 0, a: P2, k: 'seat' }];
    };
    M.st_storage = h => {   // a supply depot: an open lean-to over pallet racks of crates, drums and a tarp-covered pile
      const W = h.W / 2 - 1.5, D = h.D / 2 - 1.5, HB0 = 30, HF = 26; h.bud = 160;
      h.b(0, 0, 0, 2 * W + 2, 1, 2 * D + 2, CO2, { s: XN, top: CO });
      for (const [x, z] of [[-W, -D], [W, -D], [W, D], [-W, D]]) h.b(x, 1, z, 2.2, z < 0 ? HB0 : HF, 2.2, W5, { k: 1 });
      h.b(0, 1, -D - .4, 2 * W, HB0 - 2, .6, shd(RU, .14), { s: XC, k: 1 });
      const ang = Math.atan2(HB0 - HF, 2 * D); h.b(0, (HB0 + HF) / 2 + .6, 0, 2 * W + 6, .6, 2 * D + 6, shd(ML, .08), { rx: ang, s: XC, k: 1 });
      h.b(-8, (HB0 + HF) / 2 + 1.2, 2, 12, .5, 10, shd(RU2, .1), { rx: ang, s: XC, d: 1 });
      // racks: a pallet shelf with crates
      for (const y of [1, 11]) { h.b(-8, y, -D + 6, 20, 1.4, 9, W4); }
      for (const x of [-17, 1]) h.b(x, 1, -D + 6, 1.2, 20, 9, MGD, { d: 1 });
      crate(h, -13, 2.4, -D + 6, 7, W2); crate(h, -5, 2.4, -D + 6, 7, PG, .1); crate(h, -12, 12.4, -D + 6, 6.4, '#7f7356'); crate(h, -4, 12.4, -D + 6, 5.6, W1, -.2, { d: 1 });
      drum(h, 10, 1, -D + 5, PB); drum(h, 13.5, 1, -D + 9, RU); drum(h, 10.5, 1, -D + 12.5, PG, { d: 1 });
      // a tarp-covered pile
      h.s(6, 1, 9, 7, '#5d6a52', { sy: .7, sx: 1.2 }); for (const [x, z] of [[-1, 9], [13, 9]]) h.b(x, 0, z, .6, 3, .6, RP, { d: 1 });
      crate(h, -10, 1, 9, 6, PY, .5); crate(h, -14, 1, 4, 5, W3, .2, { d: 1 });
    };
    M.st_garden = h => {   // a survival garden: raised pallet beds, vegetable rows, a hoop frame with torn plastic and a rain barrel
      const W = h.W / 2 - 1.5, D = h.D / 2 - 1.5; h.bud = 170;
      h.b(0, 0, 0, 2 * W + 2, .4, 2 * D + 2, DI, { s: 'x:dirt', nb: 1 });
      for (const x of [-9, 9]) { h.b(x, .4, -2, 14, 4, 26, shd(W4, .1), { s: XP, k: 1 }); h.b(x, 4.4, -2, 12.4, .3, 24.4, SO, { nb: 1 });
        for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const px = x - 3 + j * 6, pz = -12 + i * 5; if (x > 0 && i > 2) { h.c(px, 4.6, pz, 1.4, 2, '#9a6a3a', { n: 5, d: 1 }); h.s(px, 7, pz, 1.6, LF2, { s: 'leaf', d: 1 }); } else h.s(px, 6.4, pz, rr(h, 2, 2.8), pick(h, [LF, LF2, '#4a6a32']), { s: 'leaf', sy: rr(h, .8, 1.3) }); } }
      // hoop frame with a torn plastic sheet
      for (let i = 0; i < 3; i++) h.t(0, 1, -12 + i * 9, 18, .35, MG2, { up: 1, ry: P2, arc: PI, ts: 8, rs: 3 });
      h.l([0, 19, -14], [0, 19, 6], .3, MG2);
      h.q([-12.7, 13, -14], [-12.7, 13, -3], [0, 19, -3], [0, 19, -14], '#d4e2e0', { s: 'w' }); h.q([12.7, 13, -14], [0, 19, -14], [0, 19, -6], [12.7, 13, -9], '#d4e2e0', { s: 'w' });
      drum(h, W - 2, .4, D - 2, PB, { r: 3, h: 8 }); h.c(W - 2, 8.4, D - 2, 2.4, 1, '#3a6a8a', { n: 8, s: 'water', d: 1 }); h.l([W - 2, 8, D - 4.5], [W - 7, 3, D - 6], .3, MG2, { d: 1 });
      h.b(-W + 2, .4, D - 1, 3, 5, 1, W3, { d: 1 }); h.l([-W + 4, 0, D - 3], [-W + 7, 11, D - 6], .4, W5, { d: 1 }); h.b(-W + 7.3, 10, D - 6.3, 3.4, 1, .6, MG, { d: 1 });   // a shovel and a seed box
    };
    M.st_gen = h => {   // a diesel generator on a skid: faded yellow housing, an exhaust that puffs smoke, jerry cans and cables
      h.bud = 90;
      h.b(0, 0, 0, 18, 1.4, 13, MGD, { k: 1 });
      h.p('body', [0, 1.4, 0]);
      h.b(-1, 0, 0, 14, 9, 10, PY, { top: '#8e7a44', k: 1 }); h.b(-1, 9, 0, 13, .8, 9, '#6e6034', { d: 1 }); h.b(-6, 0, 5.1, 4, 6, .3, RU3, { nb: 1, d: 1 }); h.b(2, 6, 5.1, 6, 2, .3, '#6e5a3a', { nb: 1, d: 1 });
      for (let i = 0; i < 5; i++) h.b(-6 + i * 2.2, 2, 5.05, 1.2, 5, .3, '#5a4a2a', { nb: 1 });   // louvres
      h.b(4, 3, 5.1, 3, 3, .3, BK, { nb: 1 }); h.s(4.8, 5, 5.3, .5, '#7aff6a', { s: 'g', d: 1 }); h.s(3.2, 5, 5.3, .5, '#ff5a3a', { s: 'g', d: 1 });
      h.b(-5, 5, 5.1, 4, 3, .3, RU, { nb: 1, d: 1 }); h.b(-1, 0, -5.1, 14, 5, .3, RU3, { nb: 1, d: 1 });
      h.c(4, 9, -2.5, .9, 7, MGD, { n: 6 }); h.c(4, 16, -2.5, 1.3, 1, BK, { n: 6, d: 1 });
      h.p();
      for (let i = 0; i < 3; i++) { h.p('smoke' + (i ? i + 1 : ''), [4, 19, -2.5]); h.s(0, 0, 0, 1.3, '#8a8680', { s: 'd', d: 1, q: 1 }); h.p(); }
      h.b(7.5, 0, 4, 3, 5, 2, PR, { ry: .2 }); h.b(7.5, 0, 0, 3, 5, 2, PG, { ry: -.1, d: 1 });
      h.pl([[-8, 1, -3], [-9, .4, -7], [-6, .3, -9.5], [-1, .3, -9]], .3, BK, { d: 1 });
      h.ud.light = { y: 6, col: '#ffd27a', r: 30 };
      h.anim = (P, t) => { if (P.body) { P.body.position.x = Math.sin(t * 61) * .12; P.body.position.y = 1.4 + Math.abs(Math.sin(t * 47)) * .12; }
        for (let i = 0; i < 3; i++) { const p = P['smoke' + (i ? i + 1 : '')]; if (!p) continue; const k = (t * .45 + i / 3) % 1; p.position.set(4 + k * 3, 17.5 + k * 12, -2.5 - k * 2); p.scale.setScalar(.6 + k * 1.5); p.visible = k < .9; } };
    };
    M.st_workshop = h => {   // a salvage workshop: an open-sided lean-to with a workbench, a tool wall, an engine on a stand and a welding rig
      const W = h.W / 2 - 1.5, D = h.D / 2 - 1.5, HB0 = 34, HF = 28; h.bud = 220;
      h.b(0, 0, 0, 2 * W + 2, 1, 2 * D + 2, CO2, { s: XN, top: '#8a867d' });
      for (const [x, z] of [[-W, -D], [0, -D], [W, -D], [W, D], [-W, D], [0, D]]) h.b(x, 1, z, 2.2, z < 0 ? HB0 : HF, 2.2, W5, { k: 1 });
      h.b(-W / 2, 1, -D - .4, W, HB0 - 2, .6, shd(RU, .14), { s: XC, k: 1 }); h.b(W / 2, 1, -D - .4, W, HB0 - 6, .6, shd(PB, .14), { s: XC, k: 1 });
      h.b(-W - .4, 1, -D / 2, .6, HB0 - 6, D, shd(RU2, .14), { s: XC });
      const ang = Math.atan2(HB0 - HF, 2 * D); h.b(0, (HB0 + HF) / 2 + .6, 0, 2 * W + 6, .6, 2 * D + 6, shd(RU, .06), { rx: ang, s: XC, k: 1 }); h.b(12, (HB0 + HF) / 2 + 1.2, -3, 14, .5, 14, shd(ML, .06), { rx: ang, s: XC, d: 1 });
      // workbench and tool wall
      h.b(-12, 9, -D + 4, 26, 1.6, 7, W2, { top: '#9a7a52' }); for (const x of [-24, 0]) h.b(x, 1, -D + 4, 1.4, 8, 6, MGD);
      h.b(-12, 3, -D + 4, 24, 1, 6, W3, { d: 1 }); h.b(-3, 10.6, -D + 2.5, 3, 2.5, 2, MGD, { d: 1 });   // a vice
      h.b(-12, 13, -D - .05 + .5, 22, 12, .6, '#6a5a44'); for (let i = 0; i < 6; i++) h.b(-20 + i * 3.2, 16 + (i % 2) * 3, -D + 1.1, .6, 5, .4, i % 3 ? MG : RU, { rz: rr(h, -.3, .3), d: 1 });
      // an engine on a stand and a welding rig
      h.b(10, 1, 2, 2, 8, 2, MGD); h.b(10, 9, 2, 9, 6, 6, MG2, { top: MG }); h.c(10, 15, 2, 1.6, 2, BK, { n: 6, d: 1 }); h.c(14.6, 12, 2, 2.2, 1, MGD, { ax: 'x', n: 8, d: 1 });
      h.c(20, 1, -8, 1.6, 12, '#3a5a4a', { n: 6 }); h.c(23, 1, -8, 1.6, 12, PR, { n: 6, d: 1 });
      h.s(-4, 1, 9, 5, RU3, { sy: .5, sx: 1.3 }); h.c(-12, 1, 10, 3, 1.4, TY, { n: 8, d: 1 }); drum(h, 26, 1, 10, RU, { r: 2.6, h: 8, d: 1 });
      h.c(-12, HB0 - 6, -4, .15, 5, BK, { n: 3, d: 1 }); h.s(-12, HB0 - 7, -4, 1.4, BUL, { s: 'g' });
      h.ud.light = { y: HB0 - 7, col: '#ffe0a0', r: 50 }; h.ud.spots = [{ x: -12, y: 1, z: -D + 10, a: PI, k: 'work' }];
    };
    M.st_med = h => {   // a med tent: faded canvas with a red cross, rolled-up front, a cot, a med crate and a drip stand
      const W = h.W / 2 - 2, D = h.D / 2 - 2.5, T = 26, E = 13; h.bud = 170;
      h.b(0, 0, 0, 2 * W, .4, 2 * D, '#6a665a', { nb: 1 });
      const cv = '#a69d84', cv2 = '#958c73';
      for (const s of [-1, 1]) { h.q([s * W, E, D], [s * W, E, -D], [0, T, -D], [0, T, D], s < 0 ? cv : cv2, { s: 'ds', k: 1 }); h.q([s * W, 0, D], [s * W, 0, -D], [s * W, E, -D], [s * W, E, D], shd(cv2, -.05), { s: 'ds', k: 1 }); }
      h.q([-W, 0, -D], [W, 0, -D], [W, E, -D], [-W, E, -D], cv2, { s: 'ds', k: 1 }); h.tri([-W, E, -D], [W, E, -D], [0, T, -D], cv2, { s: 'ds', k: 1 });
      h.tri([-W, E, D], [W, E, D], [0, T, D], cv, { s: 'ds' }); h.c(0, E - 1, D + .3, 1.4, 2 * W, shd(cv, -.1), { ax: 'x', n: 6 });   // the rolled-up front flap
      const cross = (x, y, z, s, ry) => { h.b(x, y - s / 2, z, s * .34, s, .3, '#8e3a30', { ry }); h.b(x, y - s * .17, z, s, s * .34, .3, '#8e3a30', { ry }); };
      cross(0, 17.5, D + .35, 6, 0); for (const sd of [-1, 1]) cross(sd * (W + .25), 6.5, 2, 6, P2);   // faded red crosses on the front gable and both sides
      for (const x of [-W, W, 0]) for (const z of [-D, D]) if (x || 1) h.l([x, 0, z], [x, x ? E : T + 1, z], .4, MGD);
      h.b(-7, 4, -1, 7, 1.2, 18, '#7a7a64'); for (const [x, z] of [[-3, -8], [3, -8], [-3, 8], [3, 8]]) h.b(-7 + x, 0, -1 + z, .6, 4, .6, MG2, { d: 1 }); h.b(-7, 5.2, -8, 6, 1.4, 3, '#e8e2d0', { d: 1 });
      crate(h, 7, .4, -8, 7, '#a8a08a', 0); h.b(7, 3.6, -4.4, 3, 1, .3, '#9a3a30', { d: 1 }); h.b(7, 3.1, -4.4, 1, 2, .3, '#9a3a30', { d: 1 });
      h.c(1, .4, -9, .3, 16, ML, { n: 4 }); h.b(1, 15, -9, 3, .4, .4, ML, { d: 1 }); h.b(2, 11.5, -9, 1.6, 3, .8, '#cfe0e6', { d: 1 });
      h.c(7, .4, 6, 1, 3, '#5b6a4a', { n: 6, d: 1 }); h.s(0, T - 4, 0, 1.2, BUL, { s: 'g' });
      h.ud.light = { y: T - 4, col: '#fff2d0', r: 40 }; h.ud.spots = [{ x: -7, y: 5.2, z: -1, a: 0, k: 'bed' }];
    };
    M.st_water = h => {   // a water tower: four braced legs, a platform, a rusty riveted tank with a cone roof, a ladder and a tap
      const H = h.H, L = 13, TB = H * .52; h.bud = 200;
      for (const [x, z] of [[-L, -L], [L, -L], [L, L], [-L, L]]) { h.l([x, 0, z], [x * .72, TB, z * .72], .9, WD, { k: 1 }); h.b(x, 0, z, 3.6, 1.6, 3.6, COD, { d: 1 }); }
      for (const y of [TB * .33, TB * .7]) { const k = 1 - .28 * y / TB, s = L * k; for (const [a, b] of [[[-s, y, -s], [s, y, -s]], [[s, y, -s], [s, y, s]], [[s, y, s], [-s, y, s]], [[-s, y, s], [-s, y, -s]]]) h.l(a, b, .55, W5); }
      for (const [a, b] of [[[-L, 0, L], [L * .72, TB, L * .72]], [[L, 0, L], [-L * .72, TB, L * .72]], [[-L, 0, -L], [-L * .72, TB, L * .72]], [[L, 0, -L], [L * .72, TB, L * .72]]]) h.l(a, b, .4, W3, { d: 1 });
      h.b(0, TB, 0, 24, 1.4, 24, W4, { s: XP, k: 1 }); for (const [x, z] of [[-11.5, 0], [11.5, 0]]) h.b(x, TB + 1.4, z, .6, 4, 23, MG2, { d: 1 });
      h.c(0, TB + 1.4, 0, 10, H * .3, shd(RU, .12), { n: 10, k: 1 }); for (const k of [.25, .55, .85]) h.c(0, TB + 1.4 + H * .3 * k, 0, 10.3, .8, RU3, { n: 10, d: 1 });
      h.b(-5, TB + 6, 9.3, 5, 6, .6, ML, { ry: -.4, d: 1 }); h.b(4, TB + 14, 9.5, 4, 4, .6, '#7a4a30', { ry: .35, d: 1 });
      h.c(0, TB + 1.4 + H * .3, 0, 11, H * .1, shd(MG2, .05), { r2: 1.5, n: 10, k: 1 }); h.c(0, TB + 1.4 + H * .4, 0, 1.6, 2, MGD, { n: 6, d: 1 });
      for (const x of [-2, 2]) h.l([x + 8, 0, L + 1], [x + 7, TB + 1, 9], .35, MG2); for (let i = 1; i < 10; i++) { const k = i / 10; h.l([6 + k * -1 + 0, k * TB, L + 1 - k * 4], [10 - k, k * TB, L + 1 - k * 4], .25, MG, { d: 1 }); }
      h.l([-4, TB, 4], [-4, 6, 4], .6, MGD); h.l([-4, 6, 4], [-4, 6, 10], .6, MGD, { d: 1 }); h.b(-4, 4, 10.5, 1.6, 1.6, 1.6, RU, { d: 1 }); drum(h, -4, 0, 13, PB, { r: 2.6, h: 4, d: 1 });
    };
    M.st_radio = h => {   // a radio mast: a guyed three-leg lattice with dishes and a blinking light over a radio hut
      const H = h.H; h.bud = 160;
      h.b(0, 0, 0, 18, 1, 18, CO2, { s: XN });
      const b0 = [], b1 = []; for (let i = 0; i < 3; i++) { const a = i / 3 * T2 + .5; b0.push([Math.cos(a) * 4.6, 1, Math.sin(a) * 4.6]); b1.push([Math.cos(a) * 1.4, H - 8, Math.sin(a) * 1.4]); }
      lattice(h, b0, b1, 8, .3, '#8a5a3a');
      h.c(0, H - 8, 0, .4, 12, MG, { n: 4 }); h.c(2, H - 16, 0, .3, 10, MG, { n: 4, d: 1 });
      h.p('blink', [0, H + 4, 0]); h.s(0, 0, 0, 1.1, '#ff3a2a', { s: 'g', k: 1 }); h.p();
      h.c(1.8, H * .62, 1.8, 2.8, 1, ML, { r2: .6, ax: 'z', n: 8, ry: .8 }); h.b(-1.6, H * .5, 0, 1, 6, 1, MGD, { d: 1 }); h.b(-2.4, H * .5, -1, 1, 4, 1, PY, { d: 1 });
      for (let i = 0; i < 3; i++) { const a = i / 3 * T2 + .5; h.l([Math.cos(a) * 1.4, H * .7, Math.sin(a) * 1.4], [Math.cos(a) * 9.5, 0, Math.sin(a) * 9.5], .12, '#3a3a3a', { d: 1 }); }
      h.b(-4.5, 1, 6, 8, 7, 6, shd(PG, .1), { top: '#55603f', s: XC }); h.b(-4.5, 8, 6, 9, .6, 7, RU3, { rx: .1 }); h.b(-1, 3, 9.1, 2.4, 1.6, .3, '#7aff6a', { s: 'g', d: 1 });
      h.pl([[-1, 5, 6], [0, 6, 2], [0, 6, 0]], .25, BK, { d: 1 });
      h.ud.light = { y: H + 4, col: '#ff4a3a', r: 26 };
      h.anim = (P, t) => { if (P.blink) { const on = (t % 1.6) < .5; P.blink.scale.setScalar(on ? 1 : .35); } };
    };
    M.st_barracks = h => {   // barracks: a raised plank floor, a corrugated gable roof missing panels, a sandbag knee wall, bunk beds visible inside
      const W = h.W / 2 - 2, D = h.D / 2 - 2, E = 26, R = 40; h.bud = 300;
      h.b(0, 0, 0, 2 * W + 2, 2.4, 2 * D + 2, shd(W3, .1), { s: XP, top: shd(W2, .1), k: 1 });
      for (let i = 0; i < 5; i++) { const x = -W + i * W / 2; for (const z of [-D, D]) h.b(x, 2.4, z, 2.4, E, 2.4, WD, { k: 1 }); }
      h.b(0, 2.4, -D - .5, 2 * W, E - 2, .6, shd(RU, .12), { s: XC, k: 1 });   // the back wall
      h.b(-W - .5, 2.4, 0, .6, E - 2, 2 * D, shd(ML, .1), { s: XC, k: 1 }); h.tri([-W - .3, E, -D], [-W - .3, E, D], [-W - .3, R, 0], shd(ML, .05), { s: 'ds' });
      h.b(W + .5, 2.4, -D / 2, .6, E - 2, D, shd(PG, .12), { s: XC }); h.tri([W + .3, E, D], [W + .3, E, -D], [W + .3, R, 0], shd(PG, .05), { s: 'ds' });   // right wall half open
      for (let i = 0; i < 7; i++) bag(h, -W + 4 + i * 6.6, 2.4, D + 2, 6.4, rr(h, -.05, .05)); for (let i = 0; i < 3; i++) bag(h, -W + 7 + i * 6.6, 5.6, D + 1.8, 6.4, rr(h, -.05, .05));
      // the roof: sheets on both slopes, two missing on the front slope
      const ang = Math.atan2(R - E, D), RL = Math.hypot(D + 3, R - E + 1.5), n = 8, cs = [RU, ML, RU2, RU3, PG, ML, RU, RU2];
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) { if (s > 0 && (i === 2 || i === 5)) continue; const x = -W - 2 + (i + .5) * (2 * W + 4) / n;
        h.b(x, (E + R) / 2 - .6, s * (D / 2 + .8), (2 * W + 4) / n + .5, .6, RL, shd(cs[(i + (s > 0 ? 3 : 0)) % 8], .08), { rx: s * ang, s: XC, k: 1 }); }
      h.b(0, R - .2, 0, 2 * W + 4, 1.6, 2, MGD); for (const x of [-W / 2, 0, W / 2]) h.l([x, E, D], [x, R, 0], .7, W5, { d: 1 });
      // bunks
      for (let i = 0; i < 3; i++) { const x = -W + 9 + i * 13;
        for (const [dx, dz] of [[-3.5, -D + 1.5], [3.5, -D + 1.5], [-3.5, -D + 21], [3.5, -D + 21]]) h.b(x + dx, 2.4, dz, .9, 18, .9, MG2);
        for (const y of [6, 14]) { h.b(x, 2.4 + y - 1.4, -D + 11, 8, 1, 20, MG2); h.b(x, 2.4 + y - .4, -D + 11, 7, 1.8, 19, i % 2 ? '#55603f' : '#6a6a52'); h.b(x, 2.4 + y + 1.4, -D + 3, 5, 1.4, 3, PC, { d: 1 }); }
        h.b(x, 2.4, -D + 24, 7, 3.6, 4, i % 2 ? PG : W3, { top: shd(PG, .1), d: 1 }); }
      h.b(W - 6, 2.4, 2, 8, 7, 8, W2, { s: XP }); h.c(W - 6, 9.4, 2, 1, 2.4, MG2, { n: 6, d: 1 }); h.s(W - 6, 12.2, 2, 1, AMB, { s: 'g' });
      h.c(0, R - 6, 0, .15, 5, BK, { n: 3, d: 1 }); h.s(0, R - 7, 0, 1.5, BUL, { s: 'g' });
      h.ud.light = { y: R - 7, col: '#ffe0a0', r: 70 };
      h.ud.spots = [0, 1, 2].map(i => ({ x: -W + 9 + i * 13, y: 2.4 + 6.4, z: -D + 11, a: 0, k: 'bed' }));
    };
    M.st_garage = h => {   // a scrap garage: corrugated shed, a roll-up door jammed half open, a wrecked pickup inside, tyres and drums
      const W = h.W / 2 - 2, D = h.D / 2 - 2, E = 34, R = 42; h.bud = 300;
      h.b(0, 0, 0, 2 * W + 2, 1, 2 * D + 2, CO2, { s: XN, top: '#7e7a72', k: 1 });
      for (const [x, z] of [[-W, -D], [W, -D], [W, D], [-W, D], [-W / 2, D], [W / 2, D]]) h.b(x, 1, z, 2.4, E, 2.4, MGD, { k: 1 });
      h.b(0, 1, -D - .5, 2 * W, E - 1, .6, shd(RU, .12), { s: XC, k: 1 });
      h.b(-W - .5, 1, 0, .6, E - 1, 2 * D, shd(ML, .1), { s: XC, k: 1 }); h.b(W + .5, 1, -D / 2 - 3, .6, E - 1, D - 6, shd(RU2, .12), { s: XC, k: 1 }); h.b(W + .5, 14, D / 2, .6, E - 14, D, shd(PB, .12), { s: XC });
      h.b(-W * .75, 1, D + .5, W / 2, E - 1, .6, shd(RU3, .14), { s: XC }); h.b(W * .75, 1, D + .5, W / 2, E - 1, .6, shd(ML, .1), { s: XC });
      h.b(0, E - 12, D + .8, W + 1, 12, 1, shd(PY, -.05), { s: XC, k: 1 }); h.b(0, E - 13, D + 1.4, W + 1, 1.4, 1.4, MGD); h.b(0, E - 2, D + .5, W + 4, 3, 3, MGD, { d: 1 });   // the jammed roll-up door
      hazard(h, -W / 2 + 1, W / 2 - 1, 1, 2, D + 1, 10);
      const ang = Math.atan2(R - E, D), RL = Math.hypot(D + 3, R - E + 1.5);
      for (const s of [-1, 1]) h.b(0, (E + R) / 2 - .6, s * (D / 2 + .8), 2 * W + 4, .6, RL, shd(s < 0 ? RU : ML, .08), { rx: s * ang, s: XC, k: 1 });
      for (const s of [-1, 1]) h.tri([s * (W + .3), E, -D], [s * (W + .3), E, D], [s * (W + .3), R, 0], shd(s < 0 ? ML : RU2, .05), { s: 'ds' });
      // the pickup
      const px = -4, pz = 2, pc = '#6a7a8a';
      h.b(px, 3, pz, 18, 7, 34, shd(pc, -.1), { k: 1 }); h.b(px, 10, pz + 4, 17, 7, 11, pc, { top: shd(pc, .1) }); h.b(px, 11, pz + 9.6, 15, 5, .3, '#2a3a44', { d: 1 });
      h.b(px, 10, pz - 9, 17.6, 2, 14, RU, { d: 1 }); for (const [dx, dz] of [[-9, 11], [9, 11], [-9, -10], [9, -10]]) h.c(px + dx, 3.6, pz + dz, 3.4, 2.6, TY, { ax: 'x', n: 8 });
      h.b(px, 3, pz + 17, 16, 2, 1, ML, { d: 1 });
      for (let i = 0; i < 3; i++) tyre(h, W - 6, 1.6 + i * 2.4, -D + 6, 4); drum(h, W - 6, 1, -D + 16, RU); drum(h, W - 12, 1, -D + 5, PB, { d: 1 });
      h.l([px, E, pz], [px, 20, pz], .25, MGD, { d: 1 }); h.b(px, 18, pz, 2, 2, 2, MGD, { d: 1 });   // hoist chain
      h.b(-W + 4, 1, -D + 6, 6, 10, 8, MG2, { top: MG }); h.b(-W + 4, 11, -D + 6, 5, 1, 7, RU, { d: 1 });
      h.c(0, E - 4, -4, .15, 5, BK, { n: 3, d: 1 }); h.s(0, E - 5, -4, 1.5, BUL, { s: 'g' });
      h.ud.light = { y: E - 5, col: '#ffe0a0', r: 70 }; h.ud.spots = [{ x: px + 11, y: 1, z: pz, a: -P2, k: 'work' }];
    };

    /* ============================== BARRICADES ============================== */
    M.gb_sand = h => { h.bud = 60; const W = h.W / 2;
      for (let i = 0; i < 6; i++) bag(h, -W + 3.4 + i * 6.6, 0, rr(h, -.5, .5), 6.6, rr(h, -.08, .08));
      for (let i = 0; i < 5; i++) bag(h, -W + 6.7 + i * 6.6, 3.2, rr(h, -.4, .4), 6.6, rr(h, -.08, .08));
      for (let i = 0; i < 4; i++) bag(h, -W + 10 + i * 6.6, 6.4, rr(h, -.3, .3), 6.4, rr(h, -.1, .1));
      h.b(W - 4, 9.6, 0, 3, 1.2, 4, SB2, { ry: .4, d: 1 }); };
    M.gb_wire = h => { h.bud = 70; const W = h.W / 2;
      for (const x of [-W + 2, 0, W - 2]) { h.l([x - 3, 0, -3], [x + 3, 12, 3], .6, W5); h.l([x + 3, 0, -3], [x - 3, 12, 3], .6, W5); h.l([x - 3, 0, 3], [x + 3, 12, -3], .6, W3, { d: 1 }); }
      for (let i = 0; i < 9; i++) h.t(-W + 2.5 + i * 4.4, 6.5, 0, 5.6, .22, '#8a8a84', { up: 1, ry: P2 + rr(h, -.25, .25), rx: rr(h, -.15, .15), ts: 8, rs: 3 });
      for (const y of [3, 10]) h.l([-W, y, 0], [W, y, 0], .15, '#7a7a74', { d: 1 }); };
    M.gb_spike = h => { h.bud = 70; const W = h.W / 2;
      h.c(0, 3.4, 0, 2, 2 * W - 2, W5, { ax: 'x', n: 6, k: 1 }); for (const x of [-W + 3, W - 3]) { h.l([x, 0, -4], [x, 4.5, 0], .8, WD); h.l([x, 0, 4], [x, 4.5, 0], .8, WD); }
      for (let i = 0; i < 7; i++) { const x = -W + 3 + i * (2 * W - 6) / 6; for (const s of [-1, 1]) { const tilt = s * rr(h, .55, .8); h.c(x + rr(h, -1, 1), 2.4, 0, 1, 15, i % 3 === 2 ? RU3 : pick(h, [W1, W2, W4]), { r2: .1, n: 5, rx: tilt }); } }
      for (const x of [-8, 9]) h.b(x, 2.8, 0, 2.2, 1.4, 4.4, RP, { d: 1 }); };
    M.gb_trap = h => { h.bud = 50;   // a Czech hedgehog: three rusty I-beams crossing, standing on three tips
      const L = 20, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 1, 0)), cy = L / 2 / Math.sqrt(3) + .6;
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((a, i) => { const d = new THREE.Vector3(...a).applyQuaternion(q).applyAxisAngle(new THREE.Vector3(0, 1, 0), .4), e = L / 2;
        h.l([-d.x * e, cy - d.y * e, -d.z * e], [d.x * e, cy + d.y * e, d.z * e], 1.3, [RU, RU3, MG2][i]); h.l([-d.x * e * .9, cy - d.y * e * .9, -d.z * e * .9], [d.x * e * .9, cy + d.y * e * .9, d.z * e * .9], .5, shd([RU, RU3, MG2][i], -.2), { d: 1, n: 4 }); });
      h.s(0, cy, 0, 2, RU3, { d: 1 }); h.b(0, 0, 0, 9, .4, 9, DI, { nb: 1, d: 1 }); };
    M.gb_path = h => { h.bud = 30; const W = h.W / 2, D = h.D / 2;
      h.b(0, 0, 0, 2 * W, .5, 2 * D, '#a39d90', { s: 'x:gravel', nb: 1, k: 1 }); for (let i = 0; i < 8; i++) rock(h, rr(h, -W + 2, W - 2), .4, rr(h, -D + 2, D - 2), rr(h, .6, 1.2)); };
    M.gb_slab = h => { h.bud = 40; const W = h.W / 2, D = h.D / 2;
      const P = [[-W, -D, 0, 1], [0.6, -D, W, 1.2], [-W, 1.4, -1.5, D], [-1, -.4, W, D]]; P.forEach(([x0, z0, x1, z1], i) => h.bb(x0 + .4, 0, z0 + .4, x1 - .4, 1.4 + (i % 2) * .4, z1 - .4, shd(CO, i * .03 - .03), { s: 'x:fconc', nb: 1, k: 1, rz: (i - 1.5) * .006 }));
      for (let i = 0; i < 5; i++) h.c(rr(h, -W + 2, W - 2), 1.3, rr(h, -D + 2, D - 2), .9, 2.4, LF, { r2: 0, n: 4, s: 'leaf', d: 1 }); rock(h, 4, 1.4, -6, 1.2); };
    M.gb_plate = h => { h.bud = 40; const W = h.W / 2, D = h.D / 2, cs = [MG2, '#6d6a62', RU3, MG];
      for (let i = 0; i < 4; i++) { const x = (i % 2 ? 1 : -1) * W / 2, z = (i < 2 ? -1 : 1) * D / 2; h.b(x, 0, z, W - .6, 1 + (i % 3) * .2, D - .6, cs[i], { nb: 1, k: 1 });
        for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.b(x + dx * (W / 2 - 2), 1.2, z + dz * (D / 2 - 2), .9, .4, .9, MGD, { d: 1, nb: 1 }); }
      hazard(h, -W + 1, W - 1, 1.2, .3, D - 1.4, 12); h.b(5, 1.25, -4, 6, .1, 3, '#5e4a3a', { d: 1, nb: 1 }); };

    /* ============================== LIGHTS ============================== */
    M.lt_barrel = h => { h.bud = 70;
      h.c(0, 0, 0, 5, 13, shd(RU, .05), { n: 9, k: 1 }); for (const k of [.3, .7]) h.c(0, 13 * k, 0, 5.3, .6, RU3, { n: 9, d: 1 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * T2 + .3; h.s(Math.cos(a) * 5, 4 + (i % 2) * 4, Math.sin(a) * 5, .8, '#ff7a2a', { s: 'g', d: 1 }); }
      h.c(0, 12.8, 0, 4.4, .3, '#2a2420', { n: 9 }); flames(h, 0, 13, 0, .9);
      h.ud.light = { y: 16, col: '#ff9a3c', r: 55 }; h.anim = fireAnim; };
    M.lt_string = h => { h.bud = 60; const W = h.W / 2 - 1.5, H = h.H;
      for (const s of [-1, 1]) { h.c(s * W, 0, 0, .9, H, W5, { n: 5, k: 1 }); h.b(s * W, 0, 0, 3, 1.5, 3, CO2, { d: 1 }); }
      const N = 10, pts = []; for (let i = 0; i <= N; i++) { const k = i / N, x = -W + 2 * W * k; pts.push([x, H - 1 - Math.sin(k * PI) * 6, 0]); }
      h.pl(pts, .15, BK);
      for (const [nm, from] of [['glow', 0], ['glow2', 1]]) { h.p(nm); for (let i = 1 + from; i < N; i += 2) { const [x, y] = pts[i]; h.s(x, y - 1.4, 0, .9, h.vc ? (i % 3 ? h.vc : BUL) : (i % 3 ? BUL : '#ffcf7a'), { s: 'g', sy: 1.3 }); h.b(x, y - .6, 0, .7, .7, .7, BK, { d: 1 }); } h.p(); }
      h.ud.light = { y: H - 6, col: h.vc || '#ffdc8a', r: 40 };
      h.anim = (P, t) => { if (P.glow2) P.glow2.visible = !(Math.sin(t * 2.3) > .93 || Math.sin(t * 17.1 + 2) > .985); if (P.glow) P.glow.visible = Math.sin(t * 1.3 + 1) < .985; };
    };
    M.lt_flood = h => { h.bud = 110; const H = h.H;
      h.b(0, 0, 0, 14, 2, 14, CO2, { s: XN }); for (const [x, z] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) h.l([x, 2, z], [x * .2, H * .5, z * .2], .6, MG2);
      h.c(0, 2, 0, 1.1, H - 6, MG2, { n: 6, k: 1 }); h.b(0, H - 6, 0, 16, 1.2, 2, MGD, { k: 1 });
      for (const x of [-5.5, 5.5]) { h.b(x, H - 9, 1, 6, 5, 4, MGD, { rx: .35 }); }
      h.p('glow'); for (const x of [-5.5, 5.5]) h.b(x, H - 8.2, 3.2, 5, 3.8, .6, BUL, { rx: .35, s: 'g', k: 1 }); h.p();
      h.c(0, H * .3, 1.2, .25, H * .6, BK, { n: 3, d: 1 }); h.b(4, 2, 4, 5, 5, 4, shd(PY, -.05), { d: 1 }); h.b(-2, H * .45, -1.4, 3, 4, 1, RU, { d: 1 });
      h.ud.light = { y: H - 8, col: '#fff2c8', r: 90 };
      h.anim = (P, t) => { if (P.glow) P.glow.visible = !(Math.sin(t * 1.7) > .96 && Math.sin(t * 31) > 0); };
    };
    M.lt_search = h => { h.bud = 110; const H = 18;
      for (let i = 0; i < 7; i++) { const a = i / 7 * T2; bag(h, Math.cos(a) * 6.4, 0, Math.sin(a) * 6.4, 5.4, -a + P2); } for (let i = 0; i < 4; i++) { const a = i / 4 * T2 + .4; bag(h, Math.cos(a) * 6, 3.2, Math.sin(a) * 6, 5, -a + P2); }
      h.c(0, 0, 0, 1.6, H - 4, MG2, { n: 6, k: 1 }); h.c(0, H - 5, 0, 3.2, 1.2, MGD, { n: 8 });
      h.p('beam', [0, H, 0]);
      for (const s of [-1, 1]) h.b(s * 4.4, -3.6, 0, .9, 5, 1.6, MGD); h.c(0, 0, 0, 3.6, 9, MG, { ax: 'z', n: 10, k: 1 }); h.c(0, 0, -4.6, 3, 1, MGD, { ax: 'z', n: 8, d: 1 });
      h.c(0, 0, 4.4, 3.3, .5, '#fff4d0', { ax: 'z', n: 10, s: 'g', k: 1 }); h.c(0, 0, 4.9, 3.9, .6, MGD, { ax: 'z', n: 10, open: 1, d: 1 });
      const tilt = .3, L = 46, d = new THREE.Vector3(0, -Math.sin(tilt), Math.cos(tilt));
      h.g('fa_cone', () => new THREE.CylinderGeometry(1, .14, 1, 10, 1, true), new THREE.Matrix4().compose(new THREE.Vector3(0, 0, 5).addScaledVector(d, L / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(9, L, 9)), '#4a4430', { s: 'a', d: 1 });
      h.p();
      h.ud.light = { y: H, col: '#fff2c8', r: 70 };
      h.anim = (P, t) => { if (P.beam) { P.beam.rotation.y = Math.sin(t * .45) * 1.25; P.beam.rotation.x = Math.sin(t * .31) * .06; } };
    };

    /* ============================== DECOR ============================== */
    const FSEG = 4;
    M.dc_flag = h => { h.bud = 60; const H = h.H, FW = 22, FH = 14;
      tyre(h, 0, 1.9, 0, 5); tyre(h, 0, 5.6, 0, 5); h.c(0, 0, 0, 3.3, 7, CO2, { n: 7 });
      h.c(0, 0, 0, .8, H, ML, { n: 6, k: 1 }); h.s(0, H, 0, 1.2, PY);
      const fc = h.vc || '#7a3a30'; cloth(h, 'flag', FSEG, .8, H - 1.5, 0, FW, FH, [fc, shd(fc, .05), shd(fc, -.05), shd(fc, .02)], { stripe: '#b5aa8a', torn: 1 });
      h.anim = (P, t) => wave(P, 'flag', FSEG, FW / FSEG, t, .32, .2);
    };
    M.dc_banner = h => { h.bud = 60; const H = h.H, BW = 16;
      for (const s of [-1, 1]) { h.c(s * 9, 0, 0, .8, H, W5, { n: 5, k: 1 }); h.b(s * 9, 0, 0, 3.4, 2, 3.4, CO2, { d: 1 }); }
      h.l([-10, H - 2, 0], [10, H - 2, 0], .5, WD);
      // a vertical banner made of strips hanging side by side, each swaying
      const b0 = h.vc || '#6a4a3a', cs = [b0, '#5a6a50', shd(b0, -.06), '#5a6a50'];
      for (let i = 0; i < FSEG; i++) { h.p(i ? 'flag' + (i + 1) : 'flag', [-BW / 2 + i * BW / FSEG, H - 2.6, 0]); const w = BW / FSEG, ln = 24 - (i % 2) * 4 - (i === 3 ? 5 : 0);
        h.q([0, -ln, 0], [w + .05, -ln + (i % 2 ? 2 : -1), 0], [w + .05, 0, 0], [0, 0, 0], cs[i], { s: 'ds', k: 1 }); h.q([0, -9, .05], [w + .05, -9, .05], [w + .05, -6, .05], [0, -6, .05], '#b5aa8a', { s: 'ds' }); h.p(); }
      h.anim = (P, t) => { for (let i = 0; i < FSEG; i++) { const p = P[i ? 'flag' + (i + 1) : 'flag']; if (p) p.rotation.x = Math.sin(t * 2.4 - i * .7) * .16 + .05; } };
    };
    M.dc_windsock = h => { h.bud = 60; const H = h.H, SL = 22;
      h.b(0, 0, 0, 6, 2, 6, CO2); h.c(0, 2, 0, .7, H - 2, MG2, { n: 5, k: 1 }); h.t(0, H - 2, 0, 3.6, .35, MG2, { up: 1, ry: P2, ts: 8, rs: 3 });
      const cs = ['#b0683e', '#b5ad96', '#b0683e', '#b5ad96'];
      for (let i = 0; i < FSEG; i++) { const seg = SL / FSEG, r0 = 3.6 - i * .6, r1 = 3.6 - (i + 1) * .6; h.p(i ? 'flag' + (i + 1) : 'flag', [i * seg, H - 2 - i * .8, 0]);
        h.c(seg / 2, -.4, 0, r1, seg + .2, cs[i], { r2: r0, ax: 'x', n: 7, open: 1, s: 'ds', k: 1 }); h.p(); }
      h.anim = (P, t) => wave(P, 'flag', FSEG, SL / FSEG, t, .22, Math.sin(t * .2) * .6);
    };
    M.dc_scrap = h => { h.bud = 60;
      h.s(0, 0, 0, 7, RU3, { sy: .45, sx: 1.2 });
      h.b(-2, 2, 1, 10, .6, 7, shd(RU, .1), { rx: .4, rz: .2, s: XC }); h.b(3, 1.5, -2, 8, .6, 6, shd(MG, .1), { rx: -.3, rz: -.4, s: XC });
      h.c(-3, 3, -2, .8, 14, MG2, { ax: 'x', ry: .5, n: 6 }); h.c(2, 4.5, 2, .6, 10, RU, { ax: 'z', ry: .3, n: 5, d: 1 });
      h.t(4, 2.5, 3, 3, .5, ML, { up: 1, rx: -.5, ry: .4, ts: 8, rs: 3 }); h.b(-5, 0, 4, 4, 3, 2, PB, { ry: .6, rz: .3, d: 1 }); h.b(0, 3, 0, 5, 4, .5, PG, { rx: -.6, ry: 1, d: 1 });
    };
    M.dc_tires = h => { h.bud = 100;
      for (let i = 0; i < 3; i++) tyre(h, -2 + rr(h, -.4, .4), 1.6 + i * 3.1, -1 + rr(h, -.4, .4), 4.4);
      tyre(h, 4.8, 4.2, 3, 4.2, { up: 1, ry: -.4, rx: -.25 }); tyre(h, -4, 1.6, 5, 3.8, { d: 1 }); };
    M.dc_barrels = h => { h.bud = 90;
      drum(h, -3.2, 0, -2.4, RU); drum(h, 3.2, 0, -2, PB); drum(h, 0, 0, 3.5, PG, { d: 0 });
      h.c(5, 3.2, 5, 3.2, 9, PR, { ax: 'x', ry: .7, n: 8 }); h.c(1, .05, 8.5, 3.4, .1, '#2a2622', { n: 8, d: 1 }); };
    M.dc_crates = h => { h.bud = 60;
      crate(h, -3, 0, -2, 8, W2, .1); crate(h, 4.5, 0, -1, 7, PG, -.15); crate(h, -2, 7, -1.5, 6.5, '#7f7356', .3); crate(h, 3, 0, 6, 5, W1, .6, { d: 1 });
      h.b(-3, 3, 2.1, 3, 1.4, .3, '#c8bfa4', { d: 1 }); h.b(4.5, 2.6, 2.5, 3, 1.4, .3, '#2a2b2e', { ry: -.15, d: 1 }); };
    M.dc_sign = h => { h.bud = 40; const H = h.H;
      for (const x of [-6, 6]) h.b(x, 0, 0, 1.8, H, 1.8, WD, { rz: x * -.006, k: 1 });
      h.b(0, H - 14, -.3, 17, 10, .6, W3, { rz: .03, k: 1 }); h.tx('fa_sign', 0, H - 9, .05, 16, 8, { rz: .03 });
      h.b(0, H - 22, .2, 12, 3, .5, PC, { rz: -.06, d: 1 }); rock(h, 3, .4, 2, 1.4); };
    M.dc_car = h => { h.bud = 120; const pc = '#5a4a42';   // a burnt-out car on its rims, nose to +Z
      h.b(0, 2.6, 0, 18, 6, 50, shd(pc, -.05), { k: 1, top: shd(pc, .05) }); h.b(0, 8.6, -3, 16, 6.4, 22, '#4a3e38', { k: 1 });
      h.b(0, 9.2, 8.2, 15, 5, .3, '#1c1a1a', { rx: -.35 }); h.b(0, 9.4, -14.2, 14.6, 4.6, .3, '#1c1a1a', { rx: .35 }); for (const s of [-1, 1]) h.b(s * 8.1, 9.6, -3, .3, 4, 18, '#1c1a1a');
      h.b(0, 8.4, 17, 17, 1, 15, RU, { rx: .05, rz: .04 }); h.b(2, 8.2, -19, 16, 1, 10, RU3, { d: 1 });
      for (const [x, z] of [[-8.6, 15], [8.6, 15], [-8.6, -16], [8.6, -16]]) { h.c(x, 3, z, 3, 2, '#3a3634', { ax: 'x', n: 8 }); h.c(x * 1.03, 3, z, 1.6, 2.2, '#6a5a50', { ax: 'x', n: 6, d: 1 }); }
      h.b(-8.8, 3, 4, .4, 4, 10, RU2, { d: 1 }); h.b(5, 14.6, -6, 5, .4, 6, RU, { d: 1 }); h.b(0, 2.6, 25, 16, 2.4, 1.2, '#3a3634', { d: 1 });
      for (let i = 0; i < 3; i++) rock(h, rr(h, -10, 10), .3, rr(h, -26, 26), 1.4); };
    M.dc_container = h => { h.bud = 100; const W = h.W / 2 - 1, D = h.D / 2 - 1, H = Math.min(h.H, 30), cc = h.vc || '#8a4a36';   // a shipping container lying along Z, doors at +Z
      h.b(0, 0, 0, 2 * W, H, 2 * D, shd(cc, .12), { s: XC, top: shd(cc, -.05), k: 1 });
      for (const x of [-W, W]) for (const z of [-D, D]) h.b(x * .97, 0, z * .99, 1.6, H, 1.6, shd(cc, -.25));
      h.b(0, 0, 0, 2 * W + .4, 1.4, 2 * D + .4, shd(cc, -.25), { d: 1 }); h.b(0, H - 1.4, 0, 2 * W + .4, 1.4, 2 * D + .4, shd(cc, -.25), { d: 1 });
      h.b(0, 1.4, D + .2, 2 * W - 2, H - 2.8, .4, shd(cc, .05)); h.b(0, 1.4, D + .5, .4, H - 2.8, .4, BK, { d: 1 });
      for (const x of [-W * .6, -W * .2, W * .2, W * .6]) { h.b(x, 1.4, D + .7, .7, H - 2.8, .7, MG2); h.b(x, H * .45, D + 1, 1.2, 2, .6, MGD, { d: 1 }); }
      for (const [z, y, w, ht] of [[-D * .5, 8, 14, 10], [D * .3, 14, 9, 8]]) h.b(W + .15, y, z, .3, ht, w, RU3, { d: 1, nb: 1 });
      h.b(-W - .15, 6, -6, .3, 9, 22, '#5e6a72', { d: 1, nb: 1 }); h.b(0, H + .1, -10, 12, .3, 16, RU3, { d: 1, nb: 1 });
      h.b(-W - .2, 18, D * .4, .3, 2.6, 14, PC, { d: 1, nb: 1 }); };
    M.dc_bus = h => { h.bud = 140; const W = h.W / 2 - 1.5, D = h.D / 2 - 1, H = 30, bc = '#8a7444';   // a wrecked school bus, nose to +Z, slumped on flat tyres
      const tl = .04;
      h.b(0, 3, -2, 2 * W, H - 8, 2 * D - 10, bc, { rz: tl, top: '#8a8676', k: 1 });
      h.b(0, 3, D - 8, 2 * W - 2, 11, 12, bc, { rz: tl, top: '#7a6a40', k: 1 }); h.b(0, 3, D - 1.5, 2 * W - 1, 3, 1.5, BK, { rz: tl });
      h.b(0, 14, D - 13.4, 2 * W - 3, 7, .4, '#1c1e22', { rx: -.2, rz: tl });
      for (const s of [-1, 1]) { h.b(s * (W + .1), 15, -2, .3, 6, 2 * D - 14, '#22262a', { rz: tl }); h.b(s * (W + .2), 8, -2, .3, 1.2, 2 * D - 12, BK, { rz: tl, d: 1 });
        for (let i = 0; i < 9; i++) h.b(s * (W + .3), 14.6, -D + 9 + i * 9.4, .4, 6.8, .9, shd(bc, -.15), { rz: tl, d: 1 }); }
      for (let i = 0; i < 3; i++) pk(h, -W - .6, 18, -12 + i * 9, .5, 3, 8, W2, 0, { ry: 0, rz: tl, d: 1 });
      for (const [x, z, y] of [[-W, D - 12, 3], [W, D - 12, 3.6], [-W, -D + 16, 3], [W, -D + 16, 3.6]]) h.c(x, y, z, 4, 3, TY, { ax: 'x', n: 8, sy: .8 });
      h.b(-6, H - 4.6, 4, 12, .5, 16, RU, { rz: tl, d: 1 }); h.b(7, H - 4.6, -24, 8, .5, 12, RU3, { rz: tl, d: 1 }); h.b(0, 8, -D + 5, 2 * W - 2, 4, .4, RU3, { rz: tl, d: 1 });
      h.b(-W - .3, 9, 6, .3, 4, 24, '#2a2b2e', { rz: tl, d: 1 }); h.b(W * .5, 12.5, D - 1.3, 5, 2, .5, BK, { d: 1 });
      for (const [x, y, z, w, ht, dd] of [[W + .25, 6, -20, .3, 7, 16], [-W - .25, 5, -30, .3, 9, 12], [W + .25, 4, 14, .3, 6, 10], [-W - .25, 18, 22, .3, 3, 10]]) h.b(x, y, z, w, ht, dd, x > 0 ? RU3 : RU, { rz: tl, d: 1, nb: 1 });
      h.b(0, H - 4.7, -2, 2 * W - 4, .3, 30, '#6a6656', { rz: tl, d: 1, nb: 1 }); h.b(W + .3, 3.5, D - 18, .4, 10, 5, BK, { rz: tl + .15, d: 1 }); rubble(h, -14, 14, D + 2, 4); };

    /* ---------- the public side ---------- */
    function tmpl(id, lod, c) {
      return getT('fa:' + id + ':' + lod + ':' + c, () => {
        const it = itemOf(id), s = SZ[id] || [1, 1, 1], h = new HB(lod);
        h.W = ((it && it.w) || s[0]) * C; h.D = ((it && it.d) || s[1]) * C; h.H = (/^fwpost/.test(id) ? s[2] : ((it && it.h) || s[2])) * C; h.item = it; h.r = sr('fa' + id);
        h.vc = (c > 0 && it && it.cols && it.cols[c]) || null;   // a colour variant (canvas, cloth, paint, bulbs); 0 keeps the weathered default
        M[id](h, c); return h.build();
      });
    }
    function model(id, lod, c) {
      if (!M[id]) return null;
      try { return inst(tmpl(id, lod ? 1 : 0, c | 0), id); } catch (e) { console.error('hqFortA', id, e); return null; }
    }
    return { model, tmpl, has: id => !!M[id], ids: () => Object.keys(M), SZ };
  })();
  function hqFortA(id, lod, c) { return HQFA.model(id, lod, c); }
  if (/hqtest/.test(location.search)) window.HQFORTA = HQFA;
