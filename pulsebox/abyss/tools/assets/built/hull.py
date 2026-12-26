# LANTERN from outside: pressure hull, dome ring, stern, tanks, skids, tower, ducts, lights, basket, arm, name.
from sub import *
D = math.radians
def Rz(z):
    """radius of the outer skin along the boat"""
    z = np.asarray(z, float); a = curve([-9.5, -9.2, -8.8, -8.35, -8.0, -7.4, -6.8, -6.3, -6.0], [.10, .42, .76, 1.12, 1.42, 1.90, 2.20, 2.295, 2.30], np.clip(z, -9.5, -6.0)); b = curve([7.10, 7.30, 7.46, 7.58, 7.64], [2.30, 2.265, 2.17, 2.05, 1.985], np.clip(z, 7.10, 7.64)); return np.where(z < -6.0, a, np.where(z > 7.10, b, RO))
def skin_y(x, z=0.): return CY - math.sqrt(max(0, float(Rz(z)) ** 2 - x * x))                        # height of the belly at x
def skin_top(x, z=0.): return CY + np.sqrt(np.maximum(0, float(Rz(z)) ** 2 - np.asarray(x, float) ** 2))
BANDS = [(77, 103, 'plate'), (51, 77, 'plate'), (25, 51, 'plate'), (0, 25, 'plate'), (-7.47, 0, 'stripe'), (-34.98, -7.47, 'low'), (-62.49, -34.98, 'low'), (-90, -62.49, 'low')]
PROP = (1.85, 1.15, -8.44)
LETTERS_Z, LETTERS_PHI, LH = (7.02, 3.98), D(12.6), .47                                                      # the name: from, to, middle as an angle, letter height
def letters():
    """the word LANTERN as flat convex pieces (x right, y up), bottom left at 0,0; returns pieces and total width"""
    H, s = LH, .088; Q = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; out = []; x = 0.
    def L(): return [Q(0, 0, s, H), Q(s, 0, .30, s)], .30
    def A():
        w, a = .43, .098; m = H / (w / 2 - s / 2); yi = m * (w / 2 - a); X = lambda y: a + y / m; p = [(0, 0), (a, 0), (w / 2, yi), (w / 2, H), (w / 2 - s / 2, H)]; return [p, [(w - q, y) for q, y in p][::-1], [(X(.10), .10), (w - X(.10), .10), (w - X(.18), .18), (X(.18), .18)]], w
    def N(): w, d = .385, .155; return [Q(0, 0, s, H), Q(w - s, 0, w, H), [(s, H - d), (w - s, 0), (w - s, d), (s, H)]], w
    def T(): w = .37; return [Q(0, H - s, w, H), Q((w - s) / 2, 0, (w + s) / 2, H - s)], w
    def E(): w = .315; return [Q(0, 0, s, H), Q(s, 0, w, s), Q(s, H / 2 - s / 2 + .01, w - .035, H / 2 + s / 2 + .01), Q(s, H - s, w, H)], w
    def R():
        h1, xb = .185, .235; r = (H - h1) / 2; c = (xb, H - r); a = np.linspace(-np.pi / 2, np.pi / 2, 6); o = [(c[0] + r * math.cos(t) * .95, c[1] + r * math.sin(t)) for t in a]; i = [(c[0] + (r - s) * math.cos(t), c[1] + (r - s) * math.sin(t)) for t in a]; return [Q(0, 0, s, H), Q(s, H - s, xb, H), Q(s, h1, xb, h1 + s), *[[i[k], o[k], o[k + 1], i[k + 1]] for k in range(5)], [(.165, h1), (.165 + .105, h1), (.385, 0), (.385 - .108, 0)]], .385
    for k, f in enumerate((L, A, N, T, E, R, N)): ps, w = f(); out += [[(x + a, b) for a, b in p] for p in ps]; x += w + .085
    return out, x - .085

class Outside:
    def __init__(s, rows, L): s.R, s.L, s.g = rows, L, Geo(); s.rng = np.random.default_rng(77)
    def n(s, a, b, c=0): return (a, b, c)[s.L]
    def pole(s, pts, r, row='steel', sides=None, caps='', **k): pts, r = rungs(pts, r) if s.L < 2 else (pts, r); pole(s.g, pts, r, sides or s.n(8, 5, 4), s.R[row], 'hull', u0=s.rng.random(), caps=caps, **k)
    def bx(s, lo, hi, row='trim', R=None, bev=.012, c=None, skip='', C=None, **k):
        """box from two corners, or from centre c and size hi when R turns it"""
        if c is not None: z = np.asarray(hi, float) / 2; block(s.g, -z, z, s.R[row], 'hull', skip, bev if s.L == 0 else 0, R=np.eye(3) if R is None else R, at=c, u0=s.rng.random(), C=C, **k)
        else: block(s.g, lo, hi, s.R[row], 'hull', skip, bev if s.L == 0 else 0, u0=s.rng.random(), C=C)
    def ring(s, prof, seg, row, o, d, **k): around(s.g, prof, seg, 'hull', s.R[row], o, d, u0=s.rng.random(), **k)
    # ---- the tube with the stern and the shoulder of the bow
    def tube(s):
        L = s.L; wz = sorted({-9.5, -9.2, -8.8, -8.35, -7.9, -7.4, -6.8, -6.3, -5.95, *[z + d for z in WINZ for d in (-.42, 0, .42)], -4.1, -2.2, 0., 2.35, 4.7, 5.7, 6.5, 7.10, 7.30, 7.46, 7.58, 7.64} | {-1.2, 1.2}) if L == 0 else sorted({-9.5, -9.0, -8.35, -7.4, -6.3, -5.95, *[z + d for z in WINZ for d in (-.42, 0, .42)], -1.2, 1.2, 5.2, 7.10, 7.46, 7.64}); wz = np.array([z for i, z in enumerate(wz)])
        lz = wz if L == 0 else np.array([-9.5, -9.0, -8.35, -7.4, -6.3, -3.6, -1.2, 1.2, 4.0, 7.10, 7.46, 7.64])
        pa = math.degrees(math.asin(POOL[0] / RO)); PA = -90 + pa
        for k, (a, b, row) in enumerate(BANDS):
            r = s.R[row]
            for sd in ((1,) if k == 0 else (1, -1)):
                win = (a, b) == (0, 25); dw = math.degrees(.42 / RO); ph = [0, 12.5 - dw, 12.5, 12.5 + dw, 25] if win else (list(np.linspace(a, b, {26: s.n(3, 2) if k else s.n(4, 2), 27: s.n(3, 2), 7: 1}[int(b - a)] + 1)))
                if a == -90: ph = sorted({*ph, PA}) if L == 0 else [-90, PA, -62.49]
                f = np.radians(ph if sd > 0 else [180 - q for q in ph][::-1]); du = [.13, .62, .05, .5, .5, .27, .81, .4][k] + (.33 if sd < 0 else 0)
                uvf = lambda z, q, a=D(a), b=D(b), sd=sd, r=r, du=du: ((-z if sd > 0 else z) / 4 + du, lerp(r.v0, r.v1, np.clip((b - (q if sd > 0 else np.pi - q)) / (b - a), 0, 1)))
                holes = [(z, D(12.5) if sd > 0 else D(167.5)) for z in WINZ] if win else ()
                if a != -90: shell(s.g, wz if win else lz, f, Rz, 'hull', uvf, holes, WR + .012, .42, nhole=s.n(16, 8), tag='skin'); continue
                # belly course: leave the pool open
                for z0, z1 in ((-9.5, -1.2), (1.2, 7.64)): shell(s.g, lz[(lz >= z0 - 1e-6) & (lz <= z1 + 1e-6)], f, Rz, 'hull', uvf, tag='skin')
                fo = f[f >= D(PA) - 1e-6] if sd > 0 else f[f <= D(180 - PA) + 1e-6]; shell(s.g, lz[(lz >= -1.2 - 1e-6) & (lz <= 1.2 + 1e-6)], fo, Rz, 'hull', uvf, tag='skin')
        # collar round the pool opening
        x, z, y = POOL[0], POOL[1], -1.20
        for sx in (1, -1): s.bx((sx * (x + .014), y, -z - .13), (sx * (x + .13), -.80, z + .13), 'trim', bev=.02)          # a little behind the shaft wall, which belongs to the inside
        for sz in (1, -1): s.bx((-x - .13, y, sz * (z + .014)), (x + .13, -.90, sz * (z + .13)), 'trim', bev=.02)
    def bow(s):
        o = np.array([0, CY, 7.6]); sg = s.n(44, 28); s.ring([(2.0, 0), (2.02, .045), (1.985, .075), (1.905, .075), (1.885, .05), (1.885, -.02)], sg, 'trim', o, (0, 0, 1), up=(0, 1, 0), rep=1)
        if s.L == 0:
            for a in np.linspace(0, 2 * np.pi, 24, endpoint=False) + .06: c = np.array([1.947 * math.cos(a), CY + 1.947 * math.sin(a), 7.672]); s.bolt(c, (0, 0, 1), .026, .022, n=5)
    def bolt(s, c, d, r=.02, h=.018, row='steel', n=6):
        d = unit(np.asarray(d, float)); u = unit(np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0))); w = np.cross(d, u); a = np.arange(n) / n * 2 * np.pi; b = np.asarray(c, float) + r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w); t = b * .92 + .08 * np.asarray(c) + d * h; R = s.R[row]; q = Geo(); u0 = s.rng.random()
        P = np.stack([np.vstack([b, b[:1]]), np.vstack([t, t[:1]])]); N = unit(np.cos(np.r_[a, a[:1]])[:, None] * u + np.sin(np.r_[a, a[:1]])[:, None] * w + d * .25); q.grid(P, np.stack(np.broadcast_arrays((u0 + np.arange(n + 1) / n * .03)[None], np.array([lerp(R.v0, R.v1, .3), lerp(R.v0, R.v1, .6)])[:, None]), -1), 'hull', N=np.stack([N, N])); fan(q, t, d, np.stack([u0 + np.cos(a) * r / R.tile, lerp(R.v0, R.v1, .5 + .2 * np.sin(a))], 1), 'hull'); orient(q); s.g += q
    def windows(s):
        for zw in WINZ:
            for f in (D(12.5), D(167.5)):
                d, o = hole_axis(zw, f); o = o + d * (RO - .012); s.ring([(.415, -.03), (.413, .040), (.398, .052), (.332, .052), (.311, .030)] if s.L == 0 else [(.415, -.03), (.405, .052), (.312, .045)], s.n(22, 10), 'trim', o, d, hard=True)
                if s.L == 0:
                    x = np.array([0, 0, 1.]); y = np.cross(d, x)
                    for a in np.arange(6) / 6 * 2 * np.pi + .2: s.bolt(o + d * .052 + .367 * (math.cos(a) * x + math.sin(a) * y), d, .018, .014, n=5)
    def name(s):
        ps, w = letters(); r = s.R['letter']; z0, z1 = LETTERS_Z; k = (z0 - z1) / w
        for sd in (1, -1):
            for p in ps:
                p = np.array(p) * [k, 1]; n = len(p); f = LETTERS_PHI + (p[:, 1] - LH / 2) / RO; z = z0 - p[:, 0] if sd > 0 else z1 + p[:, 0]; di = np.stack([sd * np.cos(f), np.sin(f), 0 * f], 1); base = np.array([0, CY, 0]) + np.stack([0 * z, 0 * z, z], 1); P0, P1 = base + di * (RO - .004), base + di * (RO + .025); uv = np.stack([p[:, 0] / r.tile + (.2 if sd > 0 else .6), lerp(r.v1, r.v0, .03 + .94 * p[:, 1] / LH)], 1); q = Geo(); I = [[0, i, i + 1] for i in range(1, n - 1)]; q.add(P1, di, uv, I, 'hull')
                if s.L == 0:
                    cen = P1.mean(0)
                    for i in range(n): j = (i + 1) % n; e = P1[j] - P1[i]; m = np.cross(e, di[i]); m = unit(m * np.sign(m @ ((P1[i] + P1[j]) / 2 - cen))); q.add(np.array([P0[i], P0[j], P1[j], P1[i]]), m, uv[[i, j, j, i]], [[0, 1, 2], [0, 2, 3]], 'hull')
                orient(q); s.g += q
    def tanks(s):
        c, r = (2.28, -.05), .52; ends = [(0., -4.72), (.20, -4.70), (.37, -4.60), (.48, -4.42), (r, -4.15)]; ends2 = [(r, 4.75), (.485, 5.05), (.40, 5.27), (.24, 5.41), (0., 5.46)]
        if s.L: ends, ends2 = [(0., -4.72), (.36, -4.60), (r, -4.15)], [(r, 4.75), (.40, 5.27), (0, 5.46)]
        prof = np.array(ends + ([(r, z) for z in (-2.8, -1.2, 0, 1.2, 3.0)] if s.L == 0 else []) + ends2); R = s.R['low']; arc = 2 * np.pi * r
        for sd in (1, -1):
            a0 = {1: D(-200), -1: D(20)}[sd]; seg = s.n(15, 8); k = 3; q = Geo()                                                                          # three courses round the tank, only the part that shows
            for b in range(k): around(q, prof, seg // k if s.L == 0 else 4, 'hull', R, (sd * c[0], c[1], 0), (0, 0, 1), up=(1, 0, 0), hard=False, a0=2 * np.pi * b / k + .3, a1=2 * np.pi * (b + 1) / k + .3, uvf=lambda a, l, rr, b=b: ((-sd * l) / 4 + .37 * b, lerp(R.v1, R.v0, .02 + .96 * a / (2 * np.pi / k))))
            s.g += q
            for z in (-3.6, -.62, 2.35, 4.45) if s.L < 2 else ():
                ax = 1 if sd > 0 else -1; around(s.g, [(r - .01, -.045), (r + .018, -.045), (r + .018, .045), (r - .01, .045)], s.n(12, 6), 'hull', s.R['steel'], (sd * c[0], c[1], z), (0, 0, 1), up=(1, 0, 0), a0=D(-110) if sd > 0 else D(70), a1=D(110) if sd > 0 else D(290))
    def skids(s):
        y = -2.59
        for sd in (1, -1):
            x = 1.55 * sd; pts = np.array([(x, y + .60, 5.42), (x, y + .30, 5.22), (x, y + .08, 4.92), (x, y, 4.50), (x, y, 2.4), (x, y, 0.), (x, y, -2.), (x, y, -3.6), (x, y + .07, -3.95)]) if s.L == 0 else np.array([(x, y + .60, 5.42), (x, y + .06, 4.9), (x, y, 4.4), (x, y, -3.95)]); s.pole(pts, .11, 'trim', s.n(10, 6), caps='ab', mirror=False, up=(0, 1, 0), roll=-90)
            for z in (-2.75, .15, 3.05):
                a, b = np.array([x, y + .05, z]), np.array([sd * 1.44, skin_y(1.44) + .12, z]); m, d = (a + b) / 2, b - a; Y = unit(d); X = unit(np.cross(Y, (0, 0, 1))); s.bx(None, (.075, np.linalg.norm(d), .26), 'trim', c=m, R=np.stack([X, Y, np.cross(X, Y)], 1), bev=.022, skip='ud', div=.42 if s.L == 0 else .7)
                if s.L == 0: s.bx((x - .16, y - .03, z - .24), (x + .16, y + .15, z + .24), 'steel', bev=.03)
        for z in (-2.75, 3.05): s.pole([(-1.5, -1.62, z), (1.5, -1.62, z)], .045, 'steel')
    def tower(s):
        n = s.n(28, 14); t = np.arange(n) / n * 2 * np.pi; c, q = np.cos(t), np.sin(t); px = .65 * np.sign(c) * np.abs(c) ** .72; pz = np.where(q > 0, 1.2, 1.5) * np.sign(q) * np.abs(q) ** .86; nx, nz = c * np.abs(c) ** .28 / .65, q * np.abs(q) ** .14 / 1.35; nn = unit(np.stack([nx, 0 * nx, nz], 1)); top = skin_top(np.clip(px, -.9, .9)); lv = []
        for off, dy in ((.24, -.02), (.10, .03), (.035, .13), (.0, .30)) if s.L == 0 else ((.20, -.03), (.0, .22)): Q = np.stack([px, 0 * px, pz], 1) + nn * off; Q[:, 1] = skin_top(np.clip(Q[:, 0], -1.2, 1.2)) + dy; lv.append(Q)
        for y, k in ((3.92, .985), (4.62, .955), (4.80, .925), (4.88, .86)) if s.L == 0 else ((4.7, .95), (4.88, .87)): Q = np.stack([px * k, np.full(n, y), pz * (1 - (1 - k) * .45)], 1); lv.append(Q)
        P = np.stack(lv); P = np.concatenate([P, P[:, :1]], 1); per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.stack([px, pz], 1)[np.r_[np.arange(n), 0]], axis=0), axis=1))]; r = s.R['plate']; i = 4 if s.L == 0 else 2; u = per / per[-1] * 2
        N = grid_normals(P, False, True); N = np.where(((N * np.r_[nn, nn[:1]][None]).sum(-1) < 0)[..., None], -N, N); g = Geo(); yy = P[..., 1]
        # two courses: the upper full height, the lower one shorter
        for a, b, y1, y0 in ((0, i + 1, 3.92, 3.92 - 1.06), (i, len(P), 4.92, 3.92 if s.L == 0 else 3.55)): g.grid(P[a:b], np.stack(np.broadcast_arrays(u[None], lerp(r.v1, r.v0, np.clip((yy[a:b] - y0) / (y1 - y0), .01, .99))), -1), 'hull', N=N[a:b])
        fan(g, P[-1, :-1], (0, 1, 0), np.stack([P[-1, :-1, 2] / 4 + .3, lerp(r.v0, r.v1, .5 + P[-1, :-1, 0] / 1.06)], 1), 'hull'); orient(g); s.g += g; y = 4.88; zc = -.82
        # hatch with a wheel, mast with the red light, antenna, rails, two searchlights
        s.ring([(.43, -.02), (.43, .09), (.40, .115), (.385, .115)], s.n(24, 10), 'trim', (0, y, zc), (0, 1, 0)); s.ring([(.385, .10), (.385, .15), (.34, .185), (.18, .205), (.0, .21)], s.n(24, 10), 'orange', (0, y, zc), (0, 1, 0), hard=[1])
        if s.L == 0:
            a = np.arange(16) / 16 * 2 * np.pi; s.pole(np.stack([.19 * np.cos(a), 0 * a + y + .285, zc + .19 * np.sin(a)], 1), .013, 'steel', 5, closed=True); s.pole([(0, y + .2, zc), (0, y + .295, zc)], .022, 'steel', 6, caps='b')
            for k in range(3): b = k * 2.094 + .4; s.pole([(0, y + .285, zc), (.19 * math.cos(b), y + .285, zc + .19 * math.sin(b))], .009, 'steel', 4)
            for k in range(4): b = k * np.pi / 2 + .6; s.bx(None, (.05, .05, .14), 'steel', c=(.41 * math.cos(b), y + .10, zc + .41 * math.sin(b)), R=rotm((0, 1, 0), 90 - math.degrees(b)), bev=.008)
        s.pole([(0, y - .03, -.15), (0, y + .5, -.15), (0, 6.03, -.15)], np.array([.045, .036, .028]), 'trim', s.n(8, 4)); s.pole([(.22, y - .03, .35), (.22, 5.05, .35), (.22, 5.62, .33)], np.array([.022, .012, .006]), 'black', s.n(6, 3))
        s.ring([(.075, 0), (.075, .03), (.05, .035)], s.n(10, 5), 'steel', (0, 6.02, -.15), (0, 1, 0)); s.ring([(.06, 0), (.045, .03), (0, .04)], s.n(10, 5), 'steel', (0, 6.165, -.15), (0, 1, 0))
        if s.L == 0:
            for sd in (1, -1):
                s.pole([(sd * .52, y - .04, 1.02), (sd * .50, y + .30, .98), (sd * .52, y + .34, .80), (sd * .56, y + .34, -.4), (sd * .52, y + .34, -1.12), (sd * .48, y + .28, -1.27), (sd * .48, y - .04, -1.30)], .017, 'yellow', 6)
                for z in (.35, -.45): s.pole([(sd * .55, y - .04, z), (sd * .55, y + .34, z)], .014, 'yellow', 5)
            for k in range(5): yy = 3.62 + .28 * k; s.pole([(-.16, yy, -1.50 + .015 * k), (-.16, yy, -1.62), (.16, yy, -1.62), (.16, yy, -1.50 + .015 * k)], .013, 'yellow', 5)
            s.pole([(0, y - .02, .75), (0, y + .20, .75)], .05, 'trim', 10); s.pole([(0, y + .17, .72), (0, y + .20, .93)], .055, 'trim', 10, caps='ab')                       # vent with its cowl
        for sd in (1, -1): s.lamp(TOWER_L * [sd, 1, 1], (sd * .10, -.16, 1), .125, .24, brace=(sd * .42, 4.35, .98))
    def lamp(s, o, d, r, ln, brace=None, row='black'):
        """round searchlight: o = middle of the lens, d = where it shines"""
        o, d = np.asarray(o, float), unit(np.asarray(d, float)); sg = s.n(14, 7); s.ring([(0, -ln), (r * .62, -ln * .94), (r * .92, -ln * .62), (r, -.02), (r * 1.10, -.02), (r * 1.10, .03), (r * .92, .03)] if s.L == 0 else [(0, -ln), (r * .85, -ln * .75), (r * 1.08, .03), (r * .92, .03)], sg, row, o, d, hard=[3, 4, 5] if s.L == 0 else [2])
        if brace is not None: b = np.asarray(brace, float); s.pole([b, o - d * ln * .55 - np.array([0, r * .6, 0]) * 0], .028, 'steel', s.n(6, 4))
    def stern(s):
        # fins above and below, each with its rudder, planes that carry the ducts, ducts with motor pods
        def fin(a, b, c, d, t, row='plate', u=.1):
            """a, b = front and rear corner at the root, c, d = front and rear corner at the tip, t = thickness (root, tip)"""
            a, b, c, d = [np.asarray(q, float) for q in (a, b, c, d)]; out = unit(np.cross(b - a, c - a)); fr = [(0., 0.), (.05, .55), (.30, 1.), (.75, .62), (1., .10)]; R = s.R[row]; g = Geo(); sp = np.linalg.norm(c - a)
            for sg in (1, -1):
                P = np.stack([[lerp(p, q, x) + out * sg * w * h / 2 for x, h in fr] for p, q, w in ((a, b, t[0]), (c, d, t[1]))]); uv = np.stack([np.array([[x * np.linalg.norm(q - p) / R.tile + u for x, _ in fr] for p, q in ((a, b), (c, d))]), np.array([[lerp(R.v1, R.v0, .02)] * 5, [lerp(R.v1, R.v0, min(.98, sp / R.h))] * 5])], -1); N = grid_normals(P); N = N * np.sign((N * out * sg).sum(-1, keepdims=True)); g.grid(P, uv, 'hull', N=N)
            tip = [lerp(c, d, x) + out * h * t[1] / 2 for x, h in fr]; tip2 = [lerp(c, d, x) - out * h * t[1] / 2 for x, h in fr[::-1]]; fan(g, tip + tip2, unit(c - a), np.stack([np.linspace(0, .2, 10) + u, np.full(10, lerp(R.v0, R.v1, .5))], 1), 'hull')
            te = np.array([b + out * t[0] * .05, b - out * t[0] * .05, d - out * t[1] * .05, d + out * t[1] * .05]); fan(g, te, unit(b - a), np.full((4, 2), .5) * 0 + [u, lerp(R.v0, R.v1, .1)], 'hull'); orient(g); s.g += g
        for sg in (1, -1):
            y = lambda q: CY + sg * q; fin((0, y(1.55), -7.05), (0, y(.55), -8.72), (0, y(2.86), -8.42), (0, y(2.80), -9.10), (.20, .10)); fin((0, y(.72), -8.80), (0, y(.72), -9.34), (0, y(2.78), -9.13), (0, y(2.74), -9.50), (.13, .07), 'trim' if 0 else 'plate', .55)
            fin((sg * .75, CY, -7.98), (sg * .75, CY, -8.72), (sg * 1.36, CY, -8.10), (sg * 1.36, CY, -8.62), (.16, .10), 'low'); fin((sg * 2.36, CY, -8.14), (sg * 2.36, CY, -8.64), (sg * 2.86, CY, -8.42), (sg * 2.86, CY, -8.74), (.09, .05), 'low', .4)
            o = np.array([sg * PROP[0], CY, -8.35]); s.ring([(.548, -.27), (.565, -.27), (.60, -.10), (.615, .12), (.60, .24), (.565, .265), (.535, .22), (.522, .06), (.530, -.10), (.548, -.27)] if s.L == 0 else [(.56, -.27), (.615, .1), (.57, .26), (.525, 0), (.56, -.27)], s.n(26, 12), 'trim', o, (0, 0, 1), up=(0, 1, 0), hard=[1] if s.L == 0 else True)
            s.ring([(0, -.045), (.10, -.045), (.125, -.02), (.125, .12), (.11, .30), (.06, .385), (0, .40)] if s.L == 0 else [(0, -.045), (.12, -.045), (.12, .2), (0, .4)], s.n(12, 6), 'trim', o, (0, 0, 1), up=(0, 1, 0), hard=[1, 2] if s.L == 0 else True)
            for a in (90, 210, 330) if s.L < 2 else (): e = np.array([math.cos(D(a)), math.sin(D(a)), 0]); fin(o + e * .10 + [0, 0, .26], o + e * .10 + [0, 0, .02], o + e * .535 + [0, 0, .20], o + e * .535 + [0, 0, .04], (.045, .035), 'trim', .2)
    def under(s):
        # chin bar with two searchlights, sample basket, folded arm, floodlights round the pool
        s.pole([(-.98, -.90, 7.95), (.98, -.90, 7.95)], .04, 'steel', s.n(8, 5), caps='ab')
        for sd in (1, -1): s.pole([(sd * .66, skin_y(.66) + .05, 6.7), (sd * .66, -1.02, 7.35), (sd * .66, -.90, 7.95)], .04, 'steel', s.n(8, 4)); s.lamp(SEARCH_L * [sd, 1, 1], (sd * .08, -.22, 1), .135, .26, brace=(sd * .72, -.90, 7.95))
        x0, x1, y0, y1, z0, z1 = -.60, .60, -1.66, -1.24, 7.22, 8.06; k = [(x0, z0), (x1, z0), (x1, z1), (x0, z1), (x0, z0)]
        for y, r in ((y0, .016), (y1, .02)):
            for a, b in zip(k, k[1:]): s.pole([(a[0], y, a[1]), (b[0], y, b[1])], r, 'yellow', s.n(6, 3))
        for x, z in k[:4] + ([(0, z0), (0, z1), (x0, 7.64), (x1, 7.64)] if s.L == 0 else []): s.pole([(x, y0, z), (x, y1, z)], .014, 'yellow', s.n(5, 3))
        for i in range(s.n(9, 0)): x = lerp(x0, x1, (i + 1) / 10); s.pole([(x, y0, z0), (x, y0, z1)], .007, 'yellow', 3)
        for i in range(s.n(6, 0)): z = lerp(z0, z1, (i + 1) / 7); s.pole([(x0, y0 + .005, z), (x1, y0 + .005, z)], .007, 'yellow', 3)
        for x, z in ((-.5, 7.30), (.5, 7.30)): s.pole([(x, y1, z), (x * 1.1, -1.0, 7.3)], .02, 'steel', s.n(6, 3))
        A = [np.array(q) for q in ((.98, -.80, 7.32), (1.06, -1.02, 7.62), (1.10, -1.46, 8.30), (1.02, -1.12, 7.84), (.98, -1.38, 8.28))]
        if s.L < 2:
            for a, b, r in zip(A, A[1:], (.075, .062, .05, .04)): s.pole([a, b], r, 'orange', s.n(10, 5), caps='ab' if s.L else '')
            for q, r in zip(A, (.11, .10, .085, .075, .06)) if s.L == 0 else (): s.ring([(0, -r * .9), (r * .9, -r * .9), (r, -r * .8), (r, r * .8), (r * .9, r * .9), (0, r * .9)], 10, 'steel', q, (1, 0, 0), up=(0, 1, 0), hard=[1, 2, 3, 4])
            d = unit(A[4] - A[3])
            for i, k in ((1, .10), (2, -.085)) if s.L == 0 else (): a, b = lerp(A[i], A[i + 1], .12), lerp(A[i], A[i + 1], .86); n = unit(np.cross(b - a, (1, 0, 0))) * k; s.pole([a + n, lerp(a, b, .55) + n * .9], .024, 'steel', 6, caps='ab'); s.pole([lerp(a, b, .5) + n * .9, b + n * .7], .012, 'zinc', 5)
            for k in (-1, 1) if s.L == 0 else (): e = np.array([k, .0, 0]); s.pole([A[4], A[4] + d * .09 + e * .07, A[4] + d * .20 + e * .055, A[4] + d * .27 + e * .012], np.array([.022, .02, .016, .01]), 'steel', 5, caps='b')
        for x, z in ((1, 1), (-1, 1), (1, -1), (-1, -1)): s.lamp(FLOOD * [x, 1, z], (x * .22, -1, z * .22), .105, .17, brace=(x * 1.2, skin_y(1.2) + .05, z * 1.45))
    def plate(s, k, z, phi, w, h, R=RO, c=(0, CY), sd=1, off=.006, n=4):
        """a small sign or cover that follows the curve of a tube with middle c and radius R"""
        p = s.R[k]; f = D(phi) + np.linspace(h / 2, -h / 2, n) / R; di = np.stack([sd * np.cos(f), np.sin(f), 0 * f], 1); q = Geo(); P = np.stack([np.array([*c, z + sd * w / 2]) + di * (R + off), np.array([*c, z - sd * w / 2]) + di * (R + off)], 1); v = np.linspace(0, 1, n)[:, None]; q.grid(P, p.uv(np.broadcast_to([[0., 1.]], (n, 2)), np.broadcast_to(v, (n, 2))), 'hull', N=np.stack([di, di], 1)); orient(q); s.g += q
    def fittings(s):
        """rails, zinc blocks, lifting eyes"""
        for sd in (1, -1):
            for za, zb in ((-5.6, -2.0), (1.9, 6.9)):
                f = D(38); p = lambda z, k: (sd * (RO + k) * math.cos(f), CY + (RO + k) * math.sin(f), z); s.pole([p(za, -.01), p(za, .09), p(za + .06, .10), p((za + zb) / 2, .10), p(zb - .06, .10), p(zb, .09), p(zb, -.01)], .017, 'yellow', 6)
                for z in np.linspace(za, zb, 4)[1:-1]: s.pole([p(z, -.01), p(z, .10)], .014, 'yellow', 5)
            for z in (-5.2, -4.2, 4.9, 6.2):
                f = D(-32 if abs(z) > 4.8 or 1 else 0); m = np.array([sd * (RO + .02) * math.cos(f), CY + (RO + .02) * math.sin(f), z]); X = np.array([sd * math.cos(f), math.sin(f), 0]); s.bx(None, (.05, .11, .30), 'zinc', c=m, R=np.stack([X, np.cross((0, 0, 1.), X), (0, 0, 1.)], 1), bev=.012)
            for z in (-3.0, .3, 3.2): s.plate('slots', z, -38, .42, .20, .52, (sd * 2.28, -.05), sd)
            for z in (-2.1, 1.3): s.plate('slots', z, 52, .42, .20, .52, (sd * 2.28, -.05), sd)
            s.plate('vent', -5.35, 58, .40, .27, sd=sd); s.plate('vent', 5.3, 62, .40, .27, sd=sd); s.plate('blades', -5.6, -4.2, .46, .115, sd=sd, off=.009, n=2)
            p = s.R['wet']; q = Geo(); x = sd * (POOL[0] + .1315); q.grid([[(x, -1.03, sd * .25), (x, -1.03, -sd * .25)], [(x, -1.155, sd * .25), (x, -1.155, -sd * .25)]], p.uv(np.array([[0, 1], [0, 1]]), np.array([[0, 0], [1, 1]])), 'hull', N=np.broadcast_to((sd, 0, 0.), (2, 2, 3))); orient(q); s.g += q
            s.pole([(sd * .62, -.98, 1.33), (sd * .62, -1.12, 1.44), (sd * .20, -1.12, 1.44), (sd * .20, -.98, 1.33)], .016, 'yellow', 5); s.pole([(sd * .62, -.98, -1.33), (sd * .62, -1.12, -1.44), (sd * .20, -1.12, -1.44), (sd * .20, -.98, -1.33)], .016, 'yellow', 5)
        s.pole([(0, -1.10, 6.62), (0, -1.34, 6.66)], .02, 'steel', 6); s.ring([(0, -.075), (.052, -.055), (.075, 0), (.052, .055), (0, .075)], 10, 'orange', (0, -1.40, 6.66), (0, 1, 0), hard=False)
        for z in (-4.6, 5.6): a = np.linspace(0, np.pi, 7); s.pole(np.stack([.0 * a, 3.43 + .12 * np.sin(a), z + .085 * np.cos(a)], 1), .022, 'steel', 6); s.bx((-.09, 3.42, z - .16), (.09, 3.475, z + .16), 'steel')
TOWER_L, SEARCH_L, FLOOD = np.array([.42, 4.35, 1.36]), np.array([.72, -.72, 8.28]), np.array([1.2, -1.02, 1.45])

def outside(rows, L):
    s = Outside(rows, L); s.tube(); s.bow(); s.windows(); s.name(); s.tanks(); s.skids(); s.tower(); s.stern(); s.under()
    if L == 0: s.fittings()
    return s.g
def far(rows, glow):
    """about 900 triangles: the whole boat as closed simple shapes, warm windows as a second material"""
    s = Outside(rows, 2); g = s.g; q = Geo(); zs = [-9.5, -8.8, -8.0, -7.2, -6.2, 0, 7.10, 7.64, 8.4, 9.05, 9.40, 9.5]; rr = lambda z: np.where(z > 7.64, np.sqrt(np.maximum(0, DR ** 2 - (z - 7.6) ** 2)), Rz(z)); n = 14
    for k, (a, b, row) in enumerate(((60, 120, 'plate'), (0, 60, 'plate'), (-8, 0, 'stripe'), (-49, -8, 'low'), (-90, -49, 'low'))):
        for sd in ((1,) if k == 0 else (1, -1)):
            r = rows[row]; ph = np.linspace(a, b, 3 if k < 2 else 2); f = np.radians(ph if sd > 0 else [180 - v for v in ph][::-1]); uvf = lambda z, v, a=D(a), b=D(b), sd=sd, r=r: ((-z if sd > 0 else z) / 4 + .1 * k, lerp(r.v0, r.v1, np.clip((b - (v if sd > 0 else np.pi - v)) / (b - a), .01, .99))); shell(g, [z for z in zs if z <= 7.64], f, Rz, 'hull', uvf); d = Geo(); shell(d, [z for z in zs if z >= 7.64], f, rr, 'hull', uvf)
            for v in d.p: v['mat'] = 'glow'; v['UV'] = v['UV'] * 0 + glow('dome' if a >= 0 else 'helm')                                        # from afar the dome is the lit cabin behind it
            s.g += d
    for sd in (1, -1):
        around(g, [(0, -4.72), (.52, -4.2), (.52, 4.8), (0, 5.46)], 6, 'hull', rows['low'], (sd * 2.28, -.05, 0), (0, 0, 1), up=(1, 0, 0), hard=[1, 2], uvf=lambda a, l, r: (l / 4, lerp(rows['low'].v0, rows['low'].v1, .5 + .48 * np.sin(a)))); s.pole([(sd * 1.55, -1.99, 5.42), (sd * 1.55, -2.59, 4.6), (sd * 1.55, -2.59, -3.95)], .11, 'trim', 4)
        for z in (-2.75, .15, 3.05): s.pole([(sd * 1.55, -2.55, z), (sd * 1.46, -.5, z)], .07, 'trim', 3)
    P = np.array([(-.6, 1.0), (0, 1.25), (.6, 1.0), (.66, -.2), (.5, -1.3), (-.5, -1.3), (-.66, -.2)]); lo = np.stack([P[:, 0] * 1.12, np.full(7, 3.1), P[:, 1] * 1.08], 1); hi = np.stack([P[:, 0] * .92, np.full(7, 4.88), P[:, 1] * .97], 1); r = rows['plate']; A = np.stack([lo, hi]); A = np.concatenate([A, A[:, :1]], 1); q.grid(A, np.stack(np.broadcast_arrays(np.linspace(0, 2, 8)[None], np.array([r.v1 - .002, r.v0 + .002])[:, None]), -1), 'hull', N=np.where(np.ones((2, 8, 3), bool), unit((A - A.mean(1, keepdims=True)) * [1, 0, 1]), 0)); fan(q, hi, (0, 1, 0), np.stack([hi[:, 2] / 4, lerp(r.v0, r.v1, .5 + hi[:, 0] / 1.1)], 1), 'hull'); orient(q); s.g += q
    s.pole([(0, 4.85, -.15), (0, 6.12, -.15)], .04, 'trim', 3); s.stern(); s.pole([(-.6, -1.45, 7.3), (-.6, -1.45, 8.0), (.6, -1.45, 8.0), (.6, -1.45, 7.3)], .06, 'yellow', 3)
    for sd in (1, -1): s.lamp(TOWER_L * [sd, 1, 1], (0, -.1, 1), .13, .24); s.lamp(SEARCH_L * [sd, 1, 1], (0, -.2, 1), .14, .26)
    w = Geo()
    for z in WINZ:
        for f in (D(12.5), D(167.5)): d, o = hole_axis(z, f); a = np.arange(8) / 8 * 2 * np.pi; y = np.cross(d, (0, 0, 1.)); R = np.cos(a)[:, None] * np.array([0, 0, 1.]) * .31 + np.sin(a)[:, None] * y * .31; fan(w, o + d * (RO + .03) + R, d, glow('warm'), 'glow')
    d = np.arange(10) / 10 * 2 * np.pi; s.g += w; return s.g
def prop(rows, L=0):
    """ducted propeller, five broad blades, turning about Z; the shaft end points to the stern"""
    s = Outside(rows, L); s.ring([(0, -.165), (.045, -.14), (.075, -.09), (.09, -.03), (.085, .06), (.05, .09), (0, .10)], 12, 'bronze', (0, 0, 0), (0, 0, 1), up=(0, 1, 0), hard=False); R = s.R['bronze']; g = s.g
    for k in range(5):
        A = rotm((0, 0, 1), 72 * k); r = np.array([.07, .16, .27, .38, .46, .50]); ch = np.array([.10, .17, .235, .25, .19, .07]); pit = np.radians([62, 48, 36, 29, 25, 23]); sk = np.array([0, .01, .0, -.03, -.075, -.12]); f = np.array([-.5, -.2, .2, .5]); th = np.array([.022, .018, .013, .009, .006, .004])
        for sg in (1, -1):
            P = np.zeros((6, 4, 3))
            for i in range(6):
                w = f * ch[i]; ang = (w * math.cos(pit[i]) + sk[i]) / r[i]; z = w * math.sin(pit[i]); off = sg * th[i] * (1 - (2 * f) ** 2 * .8); P[i] = np.stack([r[i] * np.sin(ang), r[i] * np.cos(ang), z + off], 1)
            N = grid_normals(P); N = N * np.sign(N[..., 2:3] + 1e-9) * sg; q = Geo(); q.grid(P, np.stack(np.broadcast_arrays((r / R.tile + .17 * k)[:, None], lerp(R.v0, R.v1, .5 + f * .9)[None]), -1), 'hull', N=N); orient(q); q.move(R=A); g += q
    return g
