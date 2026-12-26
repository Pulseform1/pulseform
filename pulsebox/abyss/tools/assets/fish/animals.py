"""Gull, crab, turtle, eagle ray and moon jelly. Metres, +Z forward, +Y up, +X the animal's left side.

Each animal is a handful of surfaces P(u, v), every one with its own rectangle of a shared atlas; paired parts are built on the left
and mirrored. Vertex colours carry the movement weights described at each animal."""
import numpy as np
from core import *

FLIP = np.array([-1., 1, 1])


def table(rows):
    """Columns of a station table as smooth functions of the first column."""
    a = np.array(rows, float)
    return lambda t: [PchipInterpolator(a[:, 0], a[:, k])(np.clip(t, a[0, 0], a[-1, 0])) for k in range(1, a.shape[1])]


def loft(rows, kt=1., kb=1.):
    """Left half of a body along a bent spine. rows: (u, z, y, up, down, side) radii; v: 0 middle of the back .. 1 middle of the belly."""
    f = table(rows)

    def fn(u, v):
        z, y, up, dn, sd = f(u)
        e = 1e-3
        za, ya, *_ = f(u - e); zb, yb, *_ = f(u + e)
        dz, dy = zb - za, yb - ya
        n = np.maximum(np.hypot(dz, dy), 1e-9)
        ny, nz = -dz / n, dy / n                                          # upward normal of the spine in the y-z plane
        th = np.pi * np.clip(v, 0, 1)
        c, s = np.cos(th), np.maximum(np.sin(th), 0)
        r = np.where(c > 0, up, dn) * c
        return np.stack([sd * s ** np.where(c > 0, kt, kb), y + ny * r, z + nz * r], -1)
    return fn


def limb(path, radii, twist=0.):
    """Closed tube along a 3-D path. radii: (u, r1, r2): half height and half thickness. v runs once round."""
    p = np.array(path, float)
    k = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    c = PchipInterpolator(k / k[-1], p, axis=0)
    f = table(radii)

    def fn(u, v):
        u = np.clip(u, 0, 1)
        P, T = c(u), unit(c(np.clip(u + 2e-3, 0, 1)) - c(np.clip(u - 2e-3, 0, 1)))
        side = unit(np.cross(T, np.array([0, 1., 0]) + 0 * T))
        up = np.cross(side, T)
        r1, r2 = f(u)
        a = 2 * np.pi * v + twist
        return P + up * (r1 * np.cos(a))[..., None] + side * (r2 * np.sin(a))[..., None]
    return fn


class Part:
    def __init__(self, at, name, rect, fn, out=None):
        """out: a point or direction test that says which way is outside: a 3-vector direction, or None for 'away from the middle'."""
        at.rect[name] = rect
        self.at, self.name, self.fn, self.out = at, name, fn, out
        self.u, self.v = at.grid(name)
        self.P = fn(self.u, self.v).astype(F)
        self.x, self.y, self.z = (self.P[..., k] for k in range(3))
        n = normals(self.P)
        self.sg = 1. if self.score(self.P[::4, ::4], n[::4, ::4]) >= 0 else -1.
        self.N = n * self.sg

    def score(self, P, n):
        if self.out is None:
            c = P.reshape(-1, 3).mean(0)
            if P[..., 0].min() > -1e-4:
                c = c * [0, 1, 1]
            return ((P - c) * n).sum()
        return (n * np.asarray(self.out)).sum()

    def put(self, rgb, alpha=1., rough=.5, metal=0., ao=1., h=None, em=None):
        nhi = self.N if h is None else normals(self.P + self.N * np.asarray(h, F)[..., None]) * self.sg
        self.at.put(self.name, np.clip(rgb, 0, 1), alpha, rough, metal, ao, nhi=nhi, em=em)

    def normal(self, u, v):
        e = 4e-3
        a = self.fn(np.clip(u + e, 0, 1), v) - self.fn(np.clip(u - e, 0, 1), v)
        b = self.fn(u, np.clip(v + e, 0, 1)) - self.fn(u, np.clip(v - e, 0, 1))
        return unit(np.cross(b, a)) * self.sg

    def mesh(self, mesh, us, vs, weight=None, both=False, fix=None, bake=True, seam=False):
        """Grid mesh at the given u and v; weight(P, u, v) -> (r, g, b); seam: v = 0 and 1 lie on the middle plane."""
        U, V = np.meshgrid(np.asarray(us, float), np.asarray(vs, float))
        P = self.fn(U, V)
        ui, vi = np.clip(U, .012, .988), np.clip(V, .012, .988)
        N = self.normal(ui, vi)
        if seam:
            m = (V <= 0) | (V >= 1)
            P[m, 0] = 0; N[m, 0] = 0
            N = unit(N)
        P, N, u, v = P.reshape(-1, 3), N.reshape(-1, 3), U.ravel(), V.ravel()
        if fix:
            P, N = fix(P, N, u, v)
        self.emit(mesh, P, N, u, v, hull_idx(P, N, len(vs), len(us)), weight, both, bake)

    def emit(self, mesh, P, N, u, v, idx, weight=None, both=False, bake=True):
        w = lambda f: np.stack([np.broadcast_to(np.asarray(k, float), u.shape) for k in (f(P, u, v) if f else (0, 0, 0))], 1)
        C = w(weight)
        g = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]])
        bad = (g * N[idx].sum(1)).sum(1) < 0
        idx = idx.copy(); idx[bad] = idx[bad][:, ::-1]
        uv = self.at.uv(self.name, u, v)
        mesh.add(P, N, uv, C, idx, bake)
        if both:
            mesh.add(P * FLIP, N * FLIP, uv, w(both) if callable(both) else C, idx[:, ::-1], False)


def voro(x, y, seeds):
    """Voronoi plates of a list of seeds: index of the nearest, distance to the seam, offset from the seed."""
    s = np.array(seeds, float)
    q = np.stack([x.ravel(), y.ravel()], 1)
    d, i = cKDTree(s[:, :2]).query(q, k=2, workers=2)
    a, b = s[i[:, 0], :2], s[i[:, 1], :2]
    seam = ((d[:, 1] ** 2 - d[:, 0] ** 2) / np.maximum(2 * np.linalg.norm(a - b, axis=1), 1e-6)).reshape(x.shape)
    return i[:, 0].reshape(x.shape), seam.astype(F), (x - a[:, 0].reshape(x.shape)).astype(F), (y - a[:, 1].reshape(x.shape)).astype(F)


def plates(x, y, seed=0, jitter=.75):
    """Irregular skin plates: random number of the plate and distance to its edge (in cells)."""
    xi, yi = np.floor(x), np.floor(y)
    f1, f2, r = np.full(x.shape, 9., F), np.full(x.shape, 9., F), np.zeros(x.shape, F)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx, cy = xi + dx, yi + dy
            d = np.hypot(cx + .5 + jitter * (hash2(cx, cy, seed) - .5) - x, cy + .5 + jitter * (hash2(cx, cy, seed + 7) - .5) - y).astype(F)
            near = d < f1
            f2 = np.where(near, f1, np.minimum(f2, d))
            r = np.where(near, hash2(cx, cy, seed + 13), r)
            f1 = np.where(near, d, f1)
    return r, (f2 - f1).astype(F)


def eye_part(at, name, rect, c, n, up, r, iris, pupil=.5, bulge=.45, rim=(.03, .03, .03)):
    """A glossy eye dome; returns (part, mesh function)."""
    n = unit(np.array(n, float)); up = unit(np.array(up, float) - n * np.dot(up, n)); side = np.cross(up, n)
    R = (1 + bulge ** 2) / (2 * bulge)
    c = np.array(c, float)

    def fn(u, v):
        x, y = (u * 2 - 1) * 1.1, (1 - 2 * v) * 1.1
        z = np.sqrt(np.maximum(R * R - x * x - y * y, .02)) - (R - bulge)
        return c + (side * x[..., None] + up * y[..., None] + n * z[..., None]) * r
    p = Part(at, name, rect, fn, out=n)
    x, y = (p.u * 2 - 1) * 1.1, (1 - 2 * p.v) * 1.1
    q = np.hypot(x, y)
    f = fbm(x * 5 + 3, y * 5, 3, 4)
    rgb = mix(iris[0], iris[1], np.clip(ss(pupil, .95, q) + (f - .5) * .8, 0, 1)) * (.7 + .6 * f)[..., None]
    rgb = mix(rgb, rim, ss(.84, .97, q))
    rgb = mix(rgb, (.012, .012, .016), 1 - ss(pupil - .03, pupil + .03, q))
    p.put(rgb, np.clip(.5 + (1 - q) * 16, 0, 1), .06, .1)

    def mesh(m, seg=10, rings=(.55, 1.06), both=True, weight=None):
        t = np.arange(seg) * 2 * np.pi / seg
        x, y = (np.concatenate([[0.]] + [k * g(t) for k in rings]) for g in (np.cos, np.sin))
        i, j = np.arange(seg), (np.arange(seg) + 1) % seg
        idx = [np.stack([0 * i, 1 + i, 1 + j], 1)]
        for k in range(len(rings) - 1):
            o, q = 1 + k * seg, 1 + (k + 1) * seg
            idx += [np.stack([o + i, q + i, q + j], 1), np.stack([o + i, q + j, o + j], 1)]
        u, v = (x / 1.1 + 1) / 2, (1 - y / 1.1) / 2
        p.emit(m, p.fn(u, v), p.normal(u, v), u, v, np.concatenate(idx), weight, both)
    return mesh


def finish(name, lods, at, path, bake=None, blend=False, **k):
    at.bake(bake or lods[0][1])
    write_glb(path, lods, at.textures(**k), material=name, blend=blend)
    return [m.tris() for _, m in lods]


# ------------------------------------------------------------------ spotted eagle ray, 1.6 m across
def eagle_ray(path):
    """COLOR_0: R = wing flap (0 at the body .. 1 at the tip), G = tail sway (0 .. 1 at the end of the tail)."""
    at = Atlas()
    LE = lambda x: pw([(0, .330), (.10, .315), (.20, .275), (.35, .205), (.50, .125), (.65, .030), (.75, -.050), (.80, -.108)], x)
    TE = lambda x: pw([(0, -.420), (.08, -.402), (.15, -.335), (.25, -.262), (.35, -.212), (.50, -.162), (.65, -.132), (.75, -.118), (.80, -.112)], x)
    TU = lambda x: pw([(0, .088), (.08, .079), (.15, .056), (.25, .036), (.40, .022), (.60, .012), (.80, .002)], x)
    TL = lambda x: pw([(0, .046), (.15, .032), (.30, .019), (.60, .009), (.80, .001)], x)
    span = lambda u: .8 * np.clip(u, 0, 1) ** .9

    def sheet(side):
        def fn(u, v):
            x = span(u)
            a, b = LE(x), TE(x)
            f = np.clip(v, 0, 1) ** .62 * (1 - np.clip(v, 0, 1)) ** 1.05 * 2.02
            y = (TU(x) if side > 0 else -TL(x)) * f + .045 * (x / .8) ** 2 - .010 * np.sin(v * np.pi) * (x / .8)
            return np.stack([x, y, a + (b - a) * v], -1)
        return fn
    top, low = Part(at, 'top', (0, 0, 1024, 280), sheet(1), (0, 1, 0)), Part(at, 'low', (0, 288, 560, 144), sheet(-1), (0, -1, 0))

    def skin(p, dark=1.):
        x, z = p.x, p.z
        n, n2 = fbm(x * 7, z * 7, 4, 3), fbm(x * 60, z * 60, 3, 4)
        base = pwc([(0, '#1c2230'), (.5, '#2a3038'), (1, '#3f3f3a')], n) * (.82 + .36 * n2)[..., None]
        return base, n, n2

    def spots(x, z, f=20.):
        """White spots, some of them open rings; none is cut by the middle line, where the two halves meet."""
        q = x * f + .35 * (vnoise(x * 5, z * 5, 9) - .5), z * f + .35 * (vnoise(x * 5 + 7, z * 5, 9) - .5)
        d, a, b, ox, _ = cells(*q, 5, .66)
        big = ss(-.02, -.30, z) * .5 + ss(.15, .55, x) * .5
        r = .17 + .11 * a + .05 * big
        d = d + .07 * (vnoise(x * 90, z * 90, 6) - .5)
        dot = (1 - ss(r * .80, r * 1.10, d)) * (q[0] - ox > r * 1.25)
        ring = dot * ss(r * .28, r * .50, d)
        return np.where((b < .40 * big) & (a > .45), ring, dot)

    c, n, n2 = skin(top)
    m = spots(top.x, top.z) * ss(-.004, .018, LE(top.x) - top.z) * ss(-.002, .012, top.z - TE(top.x))
    c = mix(c, hexc('#e9ebe2'), m * .93)
    rib = np.sin((top.z + .35 * top.x) * 150 + 3 * n) * ss(.12, .3, top.x)
    h = .0010 * m + .0014 * (n2 - .5) + .0006 * rib
    edge = ss(.02, .0, top.v) + ss(.97, 1, top.v)
    top.put(c * (1 - .15 * edge)[..., None], 1, .30 + .10 * n2, 0, 1, h)

    x, z = low.x, low.z
    n, n2 = fbm(x * 7, z * 7, 4, 13), fbm(x * 60, z * 60, 3, 14)
    c = pwc([(0, '#dedcd2'), (1, '#f4f2ec')], n) * (.93 + .12 * n2)[..., None]
    c = mix(c, hexc('#4b4a48'), ss(.09, .02, z - TE(x)) * ss(.12, .3, x) * .8 + ss(.45, .78, x + .1 * (n - .5)) * .7)
    g, h = np.zeros(x.shape, F), .0010 * (n2 - .5)
    for i in range(5):                                                    # gill slits
        cz, cx = .185 - .036 * i, .118 - .008 * i
        t = (x - cx) / .026
        g = np.maximum(g, bell(z - cz + .004 * t, .0030) * (np.abs(t) < 1) * np.sqrt(np.clip(1 - t * t, 0, 1)))
    c = mix(c, hexc('#8d6f6a'), g * .85)
    low.put(c, 1, .36, 0, 1 - .4 * g, h - .004 * g)

    hd = loft([(0, .522, .006, .003, .003, .010), (.05, .512, .006, .012, .011, .040), (.13, .492, .007, .018, .016, .060), (.24, .462, .009, .023, .021, .070), (.34, .432, .012, .034, .027, .076),
               (.48, .392, .016, .050, .034, .086), (.64, .345, .018, .062, .042, .097), (.82, .280, .018, .069, .046, .108), (1, .200, .016, .070, .046, .110)], .8, .8)
    head = Part(at, 'head', (568, 288, 456, 144), hd)
    c, n, n2 = skin(head)
    v, x, z = head.v, head.x, head.z
    arc = np.pi * v * .09
    m = spots(arc, z, 27.) * ss(.515, .47, z)
    c = mix(c, hexc('#e9ebe2'), m * .93)
    under = ss(.56, .66, v + .05 * (n - .5) + .10 * ss(.44, .50, z))
    c = mix(c, hexc('#efece4'), under)
    crease = bell(z - .447 - .010 * np.cos(v * 6), .004) * (1 - ss(.6, .75, v))
    c = c * (1 - .35 * crease)[..., None]
    mouth = bell(z - .405, .0045) * ss(.80, .86, v)
    spir = np.hypot((z - .345) / .020, (v - .30) / .055)
    c = mix(c, (.02, .02, .025), (1 - ss(.7, 1, spir)) * .95)
    c = mix(c, hexc('#7a5a55'), mouth * .8)
    head.put(c, 1, .30 + .08 * n2, 0, 1 - .5 * crease * (1 - under), .0010 * (n2 - .5) - .004 * crease - .004 * mouth - .006 * (1 - ss(.6, 1, spir)) + .0008 * m * (1 - under))

    tail = Part(at, 'tail', (0, 440, 640, 24), limb([(0, .012, -.36), (0, .010, -.60), (0, .004, -.95), (0, -.004, -1.45), (0, -.004, -1.95)], [(0, .024, .026), (.12, .013, .013), (.5, .006, .006), (1, .0012, .0012)]))
    n = fbm(tail.u * 60, tail.v * 6, 3, 8)
    c = mix(hexc('#1d2026'), hexc('#3a3936'), n)
    c = mix(c, hexc('#cfd0c8'), (1 - ss(.2, .34, cells(tail.u * 70, tail.v * 3, 4)[0])) * (1 - ss(.05, .16, tail.u)) * .8)
    tail.put(c, 1, .42, 0, 1, .0006 * (n - .5))
    dors = Part(at, 'dorsal', (648, 440, 72, 72), lambda u, v: np.stack([.0015 * np.sin(u * 3) * v, .016 + v * (.050 * (1 - .35 * u) * np.sin(np.pi * np.clip(.18 + .75 * u, 0, 1)) ** .6 + .004), -.428 - .062 * u - .040 * v], -1), (1, 0, 0))
    n = fbm(dors.u * 6, dors.v * 6, 3, 9)
    dors.put(mix(hexc('#20242c'), hexc('#46443f'), n * dors.v), 1, .4)
    pel = Part(at, 'pelvic', (728, 440, 128, 72), lambda u, v: np.stack([.028 + u * .070 + .030 * v * (.3 + u), -.006 + .012 * np.sin(np.pi * u) - .012 * v, -.375 + .020 * u - v * (.150 - .085 * (u - .45) ** 2 * 4 * .5) * (1 - .25 * u)], -1), (0, 1, 0))
    c, n, n2 = skin(pel)
    ray = .5 + .5 * np.sin(pel.u * 110)
    pel.put(mix(c, hexc('#e9ebe2'), spots(pel.x, pel.z, 27) * .85) * (.9 + .15 * ray)[..., None], 1 - ss(.90, .93, pel.v + .30 * np.abs(pel.u - .5) ** 2 * 2), .36, 0, 1, .0008 * ray)
    sting = Part(at, 'sting', (864, 440, 32, 72), lambda u, v: np.stack([(u - .5) * .008 * (1 - v), .020 + .012 * v + 0 * u, -.475 - .105 * v], -1), (0, 1, 0))
    sting.put(mix(hexc('#8a7a62'), hexc('#d9cfb4'), sting.v), 1, .4, 0, 1)
    eye = eye_part(at, 'eye', (904, 440, 72, 72), (.0835, .026, .398), (1, .15, .25), (0, 1, 0), .0145, ('#6a5a34', '#2a2620'), .58, .5)

    flap = lambda P, u, v: (np.clip((np.abs(P[:, 0]) - .07) / .73, 0, 1) ** 1.35, 0, 0)
    sway = lambda P, u, v: (0, np.clip((-P[:, 2] - .42) / 1.53, 0, 1) ** 1.2, 0)
    L = [Mesh() for _ in range(3)]
    for m, nu, nv, (hu, hv), (tu, tv) in zip(L, (15, 8, 4), (9, 5, 3), ((11, 8), (6, 5), (2, 3)), ((11, 6), (5, 4), (2, 3))):
        us, vs = np.linspace(0, 1, nu + 1) ** .92, .5 - .5 * np.cos(np.pi * np.linspace(0, 1, nv + 1) ** 1.05)
        for p in (top, low):
            p.mesh(m, us, vs, flap, both=True, fix=lambda P, N, u, v: (P * np.where(u[:, None] <= 0, [0, 1, 1], 1), unit(N * np.where(u[:, None] <= 0, [0, 1, 1], 1))))
        head.mesh(m, np.linspace(0, 1, hu + 1) ** 1.25, np.linspace(0, 1, hv + 1), both=True, seam=True)
        tail.mesh(m, np.linspace(0, 1, tu + 1) ** 1.3, np.linspace(0, 1, tv + 1), sway)
        if nu > 6:
            dors.mesh(m, np.linspace(0, 1, 5 if nu > 10 else 3), (0, 1), sway)
            pel.mesh(m, np.linspace(0, 1, 5 if nu > 10 else 3), (0, .5, 1) if nu > 10 else (0, 1), both=True)
        if nu > 10:
            sting.mesh(m, (0, 1), (0, 1), sway)
            eye(m)
    return finish('eagle_ray', [(f'eagle_ray_LOD{i}', m) for i, m in enumerate(L)], at, path)


# ------------------------------------------------------------------ green sea turtle, 1.0 m from beak to the back of the shell
def turtle(path):
    """COLOR_0: R = flipper weight (0 at the shoulder .. 1 at the tip), G = 1 front flippers, 0.5 back flippers."""
    at = Atlas()
    ZF, ZB = .285, -.500
    W = lambda v: pw([(0, .085), (.03, .150), (.10, .222), (.22, .283), (.38, .308), (.55, .292), (.70, .248), (.83, .180), (.93, .098), (1, .012)], v)
    H = lambda v: pw([(0, .052), (.08, .098), (.22, .142), (.40, .158), (.60, .146), (.78, .108), (.92, .052), (1, .012)], v)
    Zl = lambda v: ZF + (ZB - ZF) * v

    def shell(u, v):
        x = W(v) * u
        rim = ss(.86, 1.02, u)
        y = -.010 + H(v) * np.maximum(1 - np.clip(u, 0, 1) ** 2.5, 0) ** .82 + .010 * rim
        return np.stack([x, y, Zl(v) + .010 * (1 - u * u) * (v < .05)], -1)

    def under(u, v):
        x = W(v) * u * .985
        return np.stack([x, -.012 - (.072 * (1 - np.clip(u, 0, 1) ** 3.0)) * np.sin(np.pi * np.clip(.10 + .84 * v, 0, 1)) ** .55, Zl(v)], -1)
    top, low = Part(at, 'shell', (0, 0, 640, 288), shell, (0, 1, 0)), Part(at, 'belly', (0, 296, 384, 144), under, (0, -1, 0))

    # scutes: five along the back, four broad ones each side, a rim of small ones
    xn, v = top.u, top.v
    vert = [(0, .085), (0, .265), (0, .455), (0, .640), (0, .815)]
    cost = [(.60, .175), (.63, .365), (.62, .555), (.57, .735)]
    seeds = [(a, b) for a, b in vert + cost] + [(-a, b) for a, b in cost]
    zig = .040 * np.cos(2 * np.pi * (v - .265) / .188) * bell(xn - .46, .30)      # back scutes are six-sided
    i, seam, dx, dy = voro(xn * .62 - zig + .004 * (fbm(xn * 9, v * 14, 2, 9) - .5), v * .785, [(a * .62, b * .785) for a, b in seeds])
    marg = xn > .845 + .02 * np.sin(v * 40)
    k = v * 11.6
    mi, ms = np.floor(k), np.minimum(np.mod(k, 1), 1 - np.mod(k, 1)) * .066
    ed = .845 + .02 * np.sin(v * 40)
    rim = np.abs(xn - ed) * W(v) * 1.8
    ms = np.minimum(ms, rim)
    idn = np.where(marg, 40 + mi, i)
    seam = np.where(marg, ms, np.minimum(seam, rim))
    r1, r2 = hash2(idn, idn * 0, 3), hash2(idn, idn * 0, 4)
    dx, dy = np.where(marg, (xn - 1.0) * .3, dx), np.where(marg, (np.mod(k, 1) - .8) * .066, dy - .055)
    ang, rad = np.arctan2(dy, dx), np.hypot(dx, dy)
    a1 = ang * 5.5 + idn * 3.1
    ray = .62 * fbm(np.cos(ang) * 7 + idn * 5.3, np.sin(ang) * 7 + rad * 4, 4, 7) + .38 * fbm(np.cos(ang) * 17 + idn * 3.3, np.sin(ang) * 17 + rad * 9, 3, 17)
    fine = vnoise(ang * 46 + idn * 9, rad * 20, 8)
    n, n2 = fbm(top.x * 12, top.z * 12, 4, 5), fbm(top.x * 70, top.z * 70, 3, 6)
    c = pwc([(0, '#2b1a12'), (.28, '#55301c'), (.46, '#84502a'), (.60, '#b87f3e'), (.74, '#8f5e30'), (1, '#54402a')], np.clip((ray - .5) * 1.9 + .46 + .34 * (fine - .5), 0, 1))
    c = c * (.80 + .30 * r1 + .22 * (n2 - .5))[..., None]
    c = mix(c, hexc('#5f6a44'), ss(.56, .78, n) * .40)                    # thin algae
    sw = seam + .0022 * (n2 - .5) + .0016 * (n - .5)
    c = c * (1 - .30 * bell(sw - .0110, .0050))[..., None]
    c = mix(c, hexc('#d9c08c') * (.86 + .28 * n2)[..., None], (1 - ss(.0036, .0066, sw)) * .85)
    c = mix(c, hexc('#4a3420'), (1 - ss(.0006, .0021, seam)) * .85)
    c = mix(c, hexc('#cbb98f'), ss(.965, .995, xn) * .6)
    grow = np.sin(seam * 900 + 2 * n) * ss(.006, .012, seam) * (1 - ss(.02, .04, seam))
    h = -.0050 * (1 - ss(0, .0075, seam)) + .0014 * (n2 - .5) + .0005 * grow + .0030 * bell(top.x, .018) * (1 - marg)
    top.put(c, 1, .36 + .20 * n + .10 * (n2 - .5), 0, .60 + .40 * ss(0, .006, seam), h)

    x, z = low.x, low.z
    n, n2 = fbm(x * 9, z * 9, 4, 15), fbm(x * 70, z * 70, 3, 16)
    kz = np.mod((z + .5) * 7.2, 1)
    s = np.minimum(np.minimum(kz, 1 - kz) / 7.2, np.minimum(np.abs(x), np.abs(x - .155 - .02 * np.sin(z * 30))))
    c = pwc([(0, '#cbb67c'), (.5, '#e3d6a8'), (1, '#efe7c8')], n) * (.92 + .16 * n2)[..., None]
    c = mix(c, hexc('#8a7446'), (1 - ss(.0008, .004, s)) * .7)
    c = mix(c, hexc('#8f8a68'), ss(.86, .97, low.u) * .7)
    low.put(c, 1, .48, 0, 1, -.0025 * (1 - ss(0, .004, s)) + .0012 * (n2 - .5))

    # head and neck
    hd = Part(at, 'head', (392, 296, 376, 144), loft([(0, .500, -.004, .0006, .0006, .0006), (.05, .493, -.003, .020, .020, .017), (.13, .478, .000, .034, .030, .030), (.24, .456, .003, .046, .037, .042), (.36, .428, .005, .053, .042, .050),
                                                     (.50, .392, .003, .053, .044, .053), (.62, .356, -.004, .046, .043, .049), (.74, .318, -.013, .044, .044, .052), (.87, .275, -.016, .058, .050, .080), (1, .185, -.008, .100, .062, .165)], .82, .85))
    q, z = hd.v, hd.z
    arc = np.pi * q * .052
    big = z > .405
    r, e = plates(arc * 46 + .3, z * 40, 3, .55)
    rs, es = plates(arc * 95, z * 80, 5, .8)
    crown = ss(.36, .33, q) * ss(.375, .395, z)
    r, e = np.where(crown > .5, r, rs), np.where(crown > .5, e * .022, es * .011)
    n, n2 = fbm(arc * 30, z * 30, 4, 25), fbm(arc * 130, z * 130, 3, 26)
    plate = pwc([(0, '#3f2f20'), (.5, '#5d4830'), (1, '#7a6442')], r) * (.8 + .4 * n)[..., None]
    pale = pwc([(0, '#cdbd8c'), (1, '#e6dcb8')], n)
    neck = ss(.345, .31, z)
    c = mix(pale, plate, ss(.0012, .0030, e) * (1 - .55 * neck))
    c = mix(c, pale, ss(.60, .76, q) * .9)
    beak = np.maximum(ss(.468, .480, z - .012 * np.cos(q * np.pi)) * ss(.10, .22, q), ss(.482, .489, z))
    c = mix(c, pwc([(0, '#8a7a4c'), (1, '#c9b985')], n), beak * .85)
    line = .425 + .062 * ss(.56, .47, q)
    mth = bell(q - (.565 + .05 * np.clip((.47 - z) / .06, 0, 1)), .010) * ss(.418, .430, z)
    c = mix(c, hexc('#2a1c14'), mth * .9)
    nost = np.hypot((z - .489) / .0035, (q - .27) / .035)
    c = mix(c, (.04, .03, .02), (1 - ss(.6, 1, nost)) * .9)
    er = np.hypot((z - .4515) / .0205, (q - .355) / .095)
    c = mix(c, hexc('#2b2118'), bell(er - 1.0, .16) * .85); c = mix(c, hexc('#d9c998'), bell(er - 1.35, .12) * .6)
    wr = np.sin(z * 420 + 5 * n) * neck
    hd.put(c, 1, .42 + .12 * (n2 - .5), 0, 1 - .4 * bell(er - 1, .2), .0016 * ss(.0, .003, e) * (1 - neck * .5) * (1 - beak) + .0010 * wr + .0007 * (n2 - .5) - .003 * mth - .0025 * (1 - ss(.5, 1, nost)) + .0022 * bell(er - 1.15, .14))
    eye = eye_part(at, 'eye', (944, 432, 80, 80), (.0405, .0255, .4515), (.92, .22, .28), (0, 1, 0), .0152, ('#4a3a1e', '#1c1510'), .72, .52)

    # flippers: thin closed foils; v runs from the leading edge over the top and back underneath
    def foil(center, chord, thick, sweep=0.):
        p = np.array(center, float)
        kk = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]) / np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
        cc, ch, th = PchipInterpolator(kk, p, axis=0), table(chord), table(thick)

        def fn(u, v):
            u = np.clip(u, 0, 1)
            C, T = cc(u), unit(cc(np.clip(u + .01, 0, 1)) - cc(np.clip(u - .01, 0, 1)))
            up = unit(np.array([0, 1., 0]) - T * T[..., 1:2])
            fwd = np.cross(T, up); fwd = fwd * np.sign(fwd[..., 2:3] + 1e-9)
            a, b = ch(u)
            t, = th(u)
            s = 1 - np.abs(2 * v - 1)                                     # 0 leading edge, 1 trailing edge, over the top then below
            f = t * (2.6 * s ** .55 * (1 - s) ** .9) * np.where(v < .5, 1, -.75)
            return C + fwd * (a - (a + b) * s)[..., None] + up * f[..., None]
        return fn
    front = Part(at, 'front', (0, 448, 560, 64), foil([(.150, -.028, .185), (.245, -.036, .222), (.345, -.046, .205), (.450, -.062, .120), (.535, -.078, .005), (.575, -.088, -.085)],
                                                      [(0, .052, .070), (.18, .048, .072), (.38, .046, .078), (.60, .040, .068), (.82, .030, .044), (1, .006, .008)], [(0, .030), (.3, .022), (.7, .012), (1, .003)]))
    rear = Part(at, 'rear', (776, 296, 248, 128), foil([(.120, -.034, -.375), (.180, -.044, -.440), (.235, -.055, -.515), (.262, -.062, -.590)], [(0, .040, .045), (.35, .046, .055), (.7, .052, .062), (.92, .036, .042), (1, .010, .012)], [(0, .024), (.5, .013), (1, .003)]))
    for p, ln, wd, sd in ((front, .60, .125, 41), (rear, .27, .11, 47)):
        s = 1 - np.abs(2 * p.v - 1)
        below = ss(.485, .515, p.v)
        a, b = p.u * ln, s * wd
        r, e = plates(a * 34, b * 40, sd, .75)                             # large plates along the edges, small ones in the middle
        rs, es = plates(a * 72, b * 78, sd + 3, .8)
        mid = bell(s - .48, .22) * ss(.0, .2, p.u)
        r, e = np.where(mid > .55, rs, r), np.where(mid > .55, es * .013, e * .027)
        n, n2 = fbm(a * 25, b * 25, 4, sd + 5), fbm(a * 120, b * 120, 3, sd + 6)
        plate = pwc([(0, '#33281d'), (.5, '#54432e'), (1, '#75603f')], r) * (.8 + .4 * n)[..., None]
        pale = pwc([(0, '#c4b484'), (1, '#e2d8b2')], n)
        c = mix(pale, plate, ss(.0010, .0032, e))
        c = mix(c, mix(pale, hexc('#6a5a44'), ss(.62, .9, p.u + .2 * (n - .5)) * .8), below * .88)
        c = mix(c, hexc('#d9cda4'), ss(.94, 1, s) * (1 - below) * .5)
        p.put(c, 1, .42 + .12 * (n2 - .5), 0, 1, .0018 * ss(0, .003, e) * (1 - .6 * below) + .0007 * (n2 - .5))
    tail = Part(at, 'tail', (776, 432, 96, 40), limb([(0, -.030, -.46), (0, -.040, -.53), (0, -.052, -.585)], [(0, .020, .024), (.6, .011, .012), (1, .002, .002)]))
    n = fbm(tail.u * 6, tail.v * 5, 3, 55)
    tail.put(pwc([(0, '#6a583c'), (1, '#cdbd8c')], n), 1, .5)

    L = [Mesh() for _ in range(3)]
    paddle = lambda g: lambda P, u, v: (np.clip(u, 0, 1) ** 1.15, g, 0)
    spec = [dict(s=(8, 15), b=(4, 9), h=(12, 8), f=(9, 8), r=(5, 6), t=(3, 5)), dict(s=(4, 8), b=(2, 5), h=(6, 4), f=(5, 4), r=(3, 4), t=(1, 3)), dict(s=(2, 4), b=(1, 3), h=(3, 2), f=(3, 2), r=(1, 2), t=None)]
    mid = lambda P, N, u, v: (P * np.where(u[:, None] <= 0, [0, 1, 1], 1), unit(N * np.where(u[:, None] <= 0, [0, 1, 1], 1)))
    for m, q in zip(L, spec):
        us = 1 - (1 - np.linspace(0, 1, q['s'][0] + 1)) ** 1.35
        top.mesh(m, us, .5 - .5 * np.cos(np.pi * np.linspace(0, 1, q['s'][1] + 1)), both=True, fix=mid)
        low.mesh(m, np.linspace(0, 1, q['b'][0] + 1), .5 - .5 * np.cos(np.pi * np.linspace(0, 1, q['b'][1] + 1)), both=True, fix=mid)
        hd.mesh(m, np.linspace(0, 1, q['h'][0] + 1) ** 1.2, np.linspace(0, 1, q['h'][1] + 1), both=True, seam=True)
        for p, k, g in ((front, 'f', 1.), (rear, 'r', .5)):
            nv = q[k][1]
            vs = np.array([.03, .47]) if nv == 2 else np.array([0, .25, .5, .75, 1]) if nv == 4 else np.array([0, .10, .27, .5, .73, .90, 1]) if nv == 6 else np.array([0, .06, .16, .32, .5, .68, .84, .94, 1])
            p.mesh(m, np.linspace(0, 1, q[k][0] + 1), vs, paddle(g), both=True)
        if q['t']:
            tail.mesh(m, np.linspace(0, 1, q['t'][0] + 1), np.linspace(0, 1, q['t'][1] + 1))
    eye(L[0])
    return finish('turtle', [(f'turtle_LOD{i}', m) for i, m in enumerate(L)], at, path)


# ------------------------------------------------------------------ shore crab, about 0.13 m across the legs
def crab(path):
    """COLOR_0: R = leg weight (0 at the body .. 1 at the foot), G = walking phase of that leg (0 .. 1), B = claw weight."""
    at = Atlas(512, 512)
    Wd = lambda v: pw([(0, .0165), (.05, .0232), (.15, .0270), (.35, .0290), (.60, .0272), (.85, .0200), (1, .0120)], v)
    Hd = lambda v: pw([(0, .0035), (.12, .0068), (.35, .0092), (.65, .0086), (.88, .0055), (1, .0028)], v)
    zv = lambda v: .0235 - .0480 * v

    def shell(u, v):
        up = lambda v: .0165 + Hd(v) * np.maximum(1 - np.clip(u, 0, 1) ** 2.8, 0) ** .8 - .0016 * ss(.8, 1, u)
        t = np.clip(v / .07, 0, 1)                                        # 0 .. 0.07: the face, folded down to the belly
        face = .0113 + .0040 * np.clip(u, 0, 1) ** 4
        return np.stack([Wd(v) * u, np.where(t < 1, face + (up(np.full_like(v, .07)) - face) * t, .0128 + (up(v) - .0128) * ss(1.0, .93, v)), zv(np.maximum(v, .05)) + .0010 * np.sin(np.pi * t) * (1 - u) + .0008 * ss(.6, 1, t) * (t < 1)], -1)
    top = Part(at, 'shell', (0, 0, 256, 256), shell, (0, 1, 0))
    low = Part(at, 'belly', (264, 0, 120, 128), lambda u, v: np.stack([Wd(v) * u * .995, .0150 - .0085 * np.sin(np.pi * np.clip(.06 + .9 * v, 0, 1)) ** .5 * (1 - np.clip(u, 0, 1) ** 4), zv(v)], -1), (0, -1, 0))
    x, z = top.x, top.z

    def shellcolor(x, z, k=1.):
        n, n2 = fbm(x * 130, z * 130, 4, 3), fbm(x * 700, z * 700, 3, 4)
        c = pwc([(0, '#201d1c'), (.42, '#37291f'), (.60, '#503425'), (.78, '#4c4a30'), (1, '#6d6a44')], n) * (.75 + .5 * n2)[..., None]
        return c, n, n2
    c, n, n2 = shellcolor(x, z)
    row = z * 470 + 1.3 * np.sin(x * 160) + .9 * (fbm(x * 90, z * 90, 2, 8) - .5) * 4          # pale dashes in crosswise rows
    dash = ss(.70, .92, np.cos(row * np.pi)) * ss(.42, .60, vnoise(x * 620, np.floor(row / 2 + .5) * 7.7, 9)) * ss(.10, .35, top.u + .12 * n)
    c = mix(c, hexc('#d9d3b4'), dash * .85)
    d, a, b, _, _ = cells(x * 330, z * 330, 6, .8)
    c = mix(c, hexc('#c9b98a'), (1 - ss(.12, .24, d)) * (b < .28) * (1 - dash) * .8)
    c = mix(c, hexc('#7a3a2a'), ss(.86, 1., top.u) * .7)
    groove = bell(np.abs(x) - .0065 - .10 * np.maximum(-z - .002, 0), .0012) * ss(.018, .010, z) * ss(-.018, -.008, z) + bell(z + .0015 + 14 * (x - .0) ** 2, .0011) * (x < .013)
    f = 1 - ss(.055, .068, top.v)                                         # mouthparts and eye sockets
    g2 = np.minimum(np.abs(top.u - .015), np.abs(top.u - .30 - 1.2 * (top.v - .03)))
    c = mix(c, mix(hexc('#8f5a42'), hexc('#c9ab84'), n), f * .85)
    c = mix(c, hexc('#2a1712'), f * np.clip((1 - ss(.006, .022, g2)) * .8 + bell(top.v - .060, .008) * .8 + bell(np.hypot((top.u - .62) / .16, (top.v - .050) / .016), 1.) * .8, 0, 1))
    top.put(c * (1 - .35 * groove)[..., None], 1, .30 + .14 * n2, 0, 1 - .3 * groove, .00016 * dash + .00014 * (n2 - .5) - .0007 * groove + .0004 * (n - .5))
    x, z = low.x, low.z
    n, n2 = fbm(x * 130, z * 130, 4, 13), fbm(x * 700, z * 700, 3, 14)
    s = np.minimum(np.abs(np.mod(z * 150, 1) - .5) / 150 * 2, np.abs(x - .0085))
    low.put(mix(pwc([(0, '#b9a07c'), (1, '#ded0ad')], n), hexc('#6a4632'), np.clip((1 - ss(.0002, .0008, s)) * .6 + ss(.7, 1, low.u) * .7 + ss(.16, .05, low.v) * .8 + ss(.86, .97, low.v) * .8, 0, 1)) * (.9 + .2 * n2)[..., None], 1, .45, 0, 1, -.0004 * (1 - ss(0, .0008, s)))

    # walking legs share one skin, claws another
    BASE, AZ = [.0110, .0030, -.0055, -.0140], np.radians([40, 13, -14, -43])
    REACH = [(.0205, .0330, .0400), (.0245, .0395, .0470), (.0250, .0400, .0480), (.0190, .0315, .0385)]

    def leg(i):
        d = np.array([np.cos(AZ[i]), 0, np.sin(AZ[i])])
        b = np.array([.0225 - .0035 * (i in (0, 3)), .0125, BASE[i]])
        a, m, t = REACH[i]
        P = [b, b + d * a * .5 + [0, .0062, 0], b + d * a + [0, .0112, 0], b + d * (a + .0042) + [0, .0098, 0], b + d * m + [0, .0008, 0], b + d * (m + .0022) + [0, -.0030, 0], b + d * t + [0, -.0125, 0]]
        return limb(P, [(0, .0024, .0020), (.16, .0040, .0021), (.36, .0036, .0020), (.46, .0021, .0018), (.55, .0028, .0019), (.74, .0022, .0016), (.80, .0013, .0012), (.86, .0015, .0012), (.95, .0008, .0007), (1, .0001, .0001)])
    legs = [Part(at, 'leg', (0, 264, 504, 88), leg(i)) for i in range(4)]
    p = legs[1]
    q, w = p.u * .062, p.v * .016
    n, n2 = fbm(q * 260, w * 260 + 5, 4, 23), fbm(q * 900, w * 900, 3, 24)
    c = pwc([(0, '#3a1c1c'), (.4, '#6d2c26'), (.65, '#8f4030'), (1, '#6a5638')], n) * (.75 + .5 * n2)[..., None]
    side = np.abs(np.sin(2 * np.pi * p.v))
    d, a, b, _, _ = cells(q * 480, w * 480, 27, .8)
    c = mix(c, hexc('#ddcfae'), (1 - ss(.16, .30, d)) * (b < .42) * .85)
    c = mix(c, hexc('#caa98a'), bell(p.u - .455, .018) * .5 + bell(p.u - .80, .015) * .5)       # joints
    c = mix(c, hexc('#d9a24a'), ss(.86, .92, p.u) * .7); c = mix(c, hexc('#2a1a14'), ss(.965, .985, p.u))
    crease = bell(p.u - .44, .006) + bell(p.u - .785, .006)
    p.put(c * (1 - .45 * np.clip(crease, 0, 1))[..., None], 1, .34 + .12 * n2, 0, 1 - .4 * np.clip(crease, 0, 1), .00016 * (n2 - .5) - .0004 * crease + .00012 * ss(.6, 1, np.sin(q * 5200)) * ss(.84, .9, p.u))
    arm = Part(at, 'arm', (0, 360, 160, 72), limb([(.0165, .0110, .0150), (.0245, .0120, .0205), (.0305, .0128, .0268), (.0318, .0124, .0330)], [(0, .0032, .0030), (.35, .0044, .0036), (.62, .0038, .0034), (.78, .0050, .0044), (1, .0034, .0030)]))
    palm = Part(at, 'palm', (168, 360, 336, 72), limb([(.0316, .0122, .0315), (.0305, .0118, .0385), (.0268, .0110, .0450), (.0215, .0096, .0500), (.0160, .0094, .0530)], [(0, .0034, .0030), (.24, .0074, .0050), (.50, .0070, .0046), (.66, .0036, .0028), (.88, .0018, .0015), (1, .0002, .0002)]))
    dact = Part(at, 'dact', (0, 440, 200, 64), limb([(.0268, .0158, .0445), (.0232, .0166, .0492), (.0190, .0140, .0525), (.0162, .0104, .0538)], [(0, .0026, .0022), (.4, .0024, .0019), (.8, .0012, .0011), (1, .0002, .0002)]))
    for p, ln, sd, tip in ((arm, .024, 31, 2.), (palm, .030, 33, .58), (dact, .016, 35, .12)):
        q, w = p.u * ln, p.v * .024
        n, n2 = fbm(q * 220, w * 220, 4, sd), fbm(q * 900, w * 900, 3, sd + 1)
        c = pwc([(0, '#4a1a20'), (.45, '#8c2f2c'), (.7, '#a94a35'), (1, '#8a6a4a')], n) * (.78 + .44 * n2)[..., None]
        d, a, b, _, _ = cells(q * 420, w * 420, sd + 2, .8)
        c = mix(c, hexc('#e3d2ae'), (1 - ss(.14, .28, d)) * (b < .38) * .8)
        c = mix(c, hexc('#ead9b6'), ss(tip, tip + .22, p.u + .06 * (n - .5)) * .92)
        c = mix(c, hexc('#d9b48c'), ss(.44, .54, p.v) * ss(.66, .56, p.v) * .4)
        bite = (.5 + .5 * np.sin(q * 3400)) * ss(tip, tip + .2, p.u)
        p.put(c, 1, .32 + .12 * n2, 0, 1, .00020 * (n2 - .5) + .00025 * bite * bell(p.v - (.02 if p is palm else .5), .12))
    stalk = Part(at, 'stalk', (208, 440, 96, 64), limb([(.0118, .0190, .0205), (.0138, .0222, .0232), (.0152, .0252, .0252), (.0157, .0268, .0260)], [(0, .0017, .0017), (.45, .0017, .0017), (.68, .0024, .0024), (.80, .0025, .0025), (.92, .0018, .0018), (1, .0002, .0002)]))
    c = mix(hexc('#8a4a36'), hexc('#0c0d10'), ss(.50, .58, stalk.u))
    stalk.put(c, 1, .30 - .22 * ss(.5, .58, stalk.u), 0, 1)

    L = [Mesh(), Mesh()]
    mid = lambda P, N, u, v: (P * np.where(u[:, None] <= 0, [0, 1, 1], 1), unit(N * np.where(u[:, None] <= 0, [0, 1, 1], 1)))
    claw = lambda P, u, v: (0, 0, np.clip((P[:, 2] - .018) / .036, 0, 1))
    for k, m in enumerate(L):
        near = k == 0
        top.mesh(m, 1 - (1 - np.linspace(0, 1, 7 if near else 4)) ** 1.5, np.concatenate([[0, .04], .07 + .93 * (.5 - .5 * np.cos(np.pi * np.linspace(0, 1, 10)))]) if near else (0, .07, .3, .7, 1), both=True, fix=mid)
        low.mesh(m, np.linspace(0, 1, 4 if near else 2), np.linspace(.05, 1, 6 if near else 3), both=True, fix=mid)
        for i, p in enumerate(legs):
            w = lambda g: lambda P, u, v: (np.clip(u, 0, 1) ** 1.2, g, 0)
            a, b = (i * .5 + .25 * (i // 2)) % 1, (i * .5 + .25 * (i // 2) + .5) % 1
            p.mesh(m, (0, .16, .38, .455, .56, .76, .81, .93, 1) if near else (0, .40, .78, 1), np.linspace(0, 1, 6 if near else 4), w(a), both=w(b), bake=i == 1)
        arm.mesh(m, (0, .35, .60, .80, 1) if near else (0, .7, 1), np.linspace(0, 1, 7 if near else 4), claw, both=True)
        palm.mesh(m, (0, .12, .30, .50, .66, .85, 1) if near else (0, .3, .55, 1), np.linspace(0, 1, 8 if near else 5), claw, both=True)
        dact.mesh(m, (0, .35, .7, 1) if near else (0, 1), np.linspace(0, 1, 6 if near else 4), claw, both=True)
        if near:
            stalk.mesh(m, (0, .45, .62, .78, .92, 1), np.linspace(0, 1, 9), both=True)
    return finish('crab', [(f'crab_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256))


# ------------------------------------------------------------------ moon jelly, 0.30 m across
def jelly(path):
    """Translucent (alpha BLEND). COLOR_0: R = pulse (0 at the top of the bell .. 1 at its rim), G = tentacle weight (fringe and arms, 0 .. 1)."""
    at = Atlas()
    at.solid = .02
    R, H = .150, .064
    lobe = lambda t: 1 - .028 * np.abs(np.cos(4 * t)) ** 8
    prof = lambda q: H * np.maximum(1 - np.clip(q, 0, 1) ** 2.4, 0) ** .72

    def disc(f):
        def fn(u, v):
            x, z = (u * 2 - 1) * 1.04 * R, (1 - 2 * v) * 1.04 * R
            return np.stack([x, f(np.hypot(x, z) / R), z], -1)
        return fn
    top = Part(at, 'top', (0, 0, 384, 384), disc(prof), (0, 1, 0))
    sub = Part(at, 'sub', (392, 0, 384, 384), disc(lambda q: prof(q) * .80 - .017 * (1 - np.clip(q, 0, 1) ** 2) - .001), (0, -1, 0))
    for p in (top, sub):
        x, z = p.x, p.z
        t, q = np.arctan2(z, x), np.hypot(x, z) / R
        e = q / lobe(t)
        n, n2 = fbm(x * 40, z * 40, 4, 3), fbm(x * 260, z * 260, 3, 4)
        inside = np.clip(.5 + (1 - e) * 60, 0, 1)
        rim = bell(e - .975, .022) + .5 * ss(.80, .97, e)
        if p is top:
            c = pwc([(0, '#cfe2ee'), (1, '#eef6fa')], n)
            d, _, b, _, _ = cells(x * 210, z * 210, 7, .8)
            speck = (1 - ss(.10, .22, d)) * (b < .4)
            a = .13 + .10 * q ** 3 + .34 * rim + .10 * speck + .05 * (n - .5)
            p.put(mix(c, hexc('#ffffff'), rim * .6), np.clip(a, 0, 1) * inside, .12 + .1 * n2, 0, 1, .0009 * (n2 - .5) + .0006 * speck + .0011 * bell(np.mod(t * 8 / np.pi + .5, 1) - .5, .10) * ss(.55, .9, q))
            continue
        # canals fan out from the stomach and fork toward the rim
        k = np.mod(t * 16 / (2 * np.pi) + .12 * (fbm(x * 30, z * 30, 2, 8) - .5) * 4, 1) - .5
        fork = np.abs(np.abs(k) - .25 * ss(.45, .95, q))
        fork2 = np.abs(fork - .125 * ss(.70, 1., q))
        canal = (1 - ss(.012, .035, np.minimum(np.abs(k) + (q > .6) * 9, fork2) * np.maximum(q, .2))) * ss(.28, .42, q)
        # four horseshoes, open toward the middle
        g, frill = np.zeros(x.shape, F), np.zeros(x.shape, F)
        for i in range(4):
            a0 = np.pi / 4 + i * np.pi / 2
            cx, cz = .270 * R * np.cos(a0), .270 * R * np.sin(a0)
            dx, dz = x - cx, z - cz
            rr, an = np.hypot(dx, dz), np.arctan2(np.sin(np.arctan2(dz, dx) - a0), np.cos(np.arctan2(dz, dx) - a0))
            wv = .0011 * np.sin(an * 26)
            open_ = 1 - ss(2.35, 2.65, np.abs(an))
            g = np.maximum(g, bell(rr - .0235 + wv, .0050) * open_)
            frill = np.maximum(frill, bell(rr - .0205 + wv * 1.6, .0022) * open_)
            g = np.maximum(g, .28 * (1 - ss(.018, .024, rr)))
        c = pwc([(0, '#c3d9ea'), (1, '#e3eff6')], n)
        c = mix(c, hexc('#d79fc2'), np.clip(g * 1.2, 0, 1)); c = mix(c, hexc('#f6dfec'), frill * .75)
        a = .10 + .30 * canal + .74 * np.clip(g, 0, 1) + .12 * bell(q, .16) + .30 * rim
        p.put(c, np.clip(a, 0, 1) * inside, .20, 0, 1, .0016 * g + .0005 * canal)
    # fringe of short tentacles
    fr = Part(at, 'fringe', (0, 392, 1024, 80), lambda u, v: np.stack([(R * lobe(2 * np.pi * u) * .985 + .010 * v - .012 * v * v) * np.cos(2 * np.pi * u), .0008 - .034 * v, (R * lobe(2 * np.pi * u) * .985 + .010 * v - .012 * v * v) * np.sin(2 * np.pi * u)], -1))
    k = fr.u * 236
    i = np.floor(k)
    ln = .55 + .45 * hash2(i, i * 0, 5)
    x = np.mod(k, 1) - .5 + .25 * (vnoise(fr.u * 90, fr.v * 4, 6) - .5) * fr.v
    line = (1 - ss(.10, .28, np.abs(x))) * (1 - ss(ln - .12, ln, fr.v))
    fr.put(np.broadcast_to(hexc('#e6f0f6'), fr.P.shape) * (.9 + .1 * line)[..., None], np.clip(line * (.75 - .35 * fr.v) + .30 * (1 - ss(0, .10, fr.v)), 0, 1), .25)
    # four frilled mouth arms
    ap = table([(0, .010, .030, .012), (.15, .024, .010, .019), (.35, .040, -.030, .024), (.6, .050, -.082, .022), (.82, .054, -.128, .015), (1, .053, -.162, .004)])

    def arm(u, v):
        r, y, w = ap(u)
        s = (v - .5) * 2
        ruff = .0075 * np.sin(u * 30) * s * np.abs(s) + .004 * np.sin(u * 17 + 1)
        return np.stack([r + ruff - .006 * (1 - s * s), y, w * s + .004 * np.sin(u * 9)], -1)
    am = Part(at, 'arm', (784, 0, 240, 384), lambda u, v: arm(v, u), (1, 0, 0))
    s = np.abs(am.u * 2 - 1)
    n, n2 = fbm(am.u * 9, am.v * 26, 4, 13), fbm(am.u * 50, am.v * 120, 3, 14)
    edge = 1 - .22 * (.5 + .5 * np.sin(am.v * 150 + 4 * n)) - .20 * n
    c = pwc([(0, '#cfe0ec'), (1, '#f6fafc')], n + .3 * s - .1)
    a = np.clip((edge - s) * 14, 0, 1) * (.30 + .34 * ss(.45, .9, s) + .22 * bell(s, .16) + .20 * (n2 - .5))
    am.put(c, np.clip(a, 0, 1) * (1 - ss(.93, 1, am.v)), .22, 0, 1, .0016 * (n - .5) + .0008 * (n2 - .5))

    L = [Mesh(), Mesh()]
    for k, m in enumerate(L):
        seg, rings = ((32, (.0, .22, .42, .60, .76, .89, 1.02)) if k == 0 else (16, (0, .40, .75, 1.02)))
        t = np.arange(seg) * 2 * np.pi / seg
        x, z = (np.concatenate([[0.]] + [q * f(t) for q in rings[1:]]) for f in (np.cos, np.sin))
        i, j = np.arange(seg), (np.arange(seg) + 1) % seg
        idx = [np.stack([0 * i, 1 + i, 1 + j], 1)]
        for r in range(len(rings) - 2):
            o, q = 1 + r * seg, 1 + (r + 1) * seg
            idx += [np.stack([o + i, q + i, q + j], 1), np.stack([o + i, q + j, o + j], 1)]
        u, v = (x / 1.04 + 1) / 2, (1 - z / 1.04) / 2
        for p in (top, sub):
            p.emit(m, p.fn(u, v), p.normal(u, v), u, v, np.concatenate(idx), lambda P, u, v: (np.clip(np.hypot(P[:, 0], P[:, 2]) / R, 0, 1) ** 2, 0, 0))
        fr.mesh(m, np.linspace(0, 1, seg + 1), (0, .5, 1) if k == 0 else (0, 1), lambda P, u, v: (1, v, 0))
        w = lambda P, u, v: (.10 * (1 - v), v ** 1.2, 0)
        us, vs = ((0, .25, .5, .75, 1), np.linspace(0, 1, 12)) if k == 0 else ((0, .5, 1), np.linspace(0, 1, 5))
        U, V = (a.ravel() for a in np.meshgrid(us, vs))
        P, N = am.fn(U, V), am.normal(np.clip(U, .02, .98), np.clip(V, .02, .98))
        for i in range(4):
            a = i * np.pi / 2
            c, s = np.cos(a), np.sin(a)
            M = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
            am.emit(m, P @ M, N @ M, U, V, hull_idx(P, N, len(vs), len(us)), w, bake=i == 0)
    return finish('jelly', [(f'jelly_LOD{i}', m) for i, m in enumerate(L)], at, path, blend=True)


# ------------------------------------------------------------------ gull, 0.58 m long, 1.29 m across the wings
def gull(path):
    """gull_fly: wings spread, origin in the middle of the body; gull_stand: folded wings, feet on y = 0.
    COLOR_0: R = wing flap (0 at the shoulder .. 1 at the tip), G = 1 on the wings."""
    at = Atlas()
    U = [0, .02, .05, .085, .105, .135, .175, .215, .27, .34, .43, .54, .66, .78, .89, 1]
    RAD = [(.0009, .0009, .0008), (.0052, .0058, .0030), (.0074, .0080, .0044), (.0084, .0078, .0060), (.0135, .0118, .0112), (.0225, .0180, .0175), (.0272, .0232, .0232), (.0272, .0265, .0262)]
    fly = loft([(u, z, y, *r) for u, (z, y), r in zip(U, [(.2835, .0000), (.2812, .0068), (.268, .0105), (.249, .011), (.237, .011), (.222, .0125), (.198, .014), (.172, .0125), (.135, .008), (.090, .003), (.030, 0), (-.035, 0), (-.095, .003), (-.145, .007), (-.180, .010), (-.200, .011)],
                RAD + [(.031, .035, .033), (.037, .047, .044), (.043, .057, .053), (.041, .055, .052), (.033, .043, .042), (.022, .027, .030), (.012, .014, .020), (.005, .005, .012)])], .9, .95)
    stand = loft([(u, z, y, *r) for u, (z, y), r in zip(U, [(.2055, .3050), (.2032, .3122), (.1905, .3165), (.1715, .3185), (.1595, .3190), (.1445, .3205), (.1205, .3205), (.0990, .3110), (.0800, .2850), (.0630, .2520), (.0350, .2210), (-.018, .196), (-.075, .175), (-.124, .158), (-.160, .146), (-.180, .140)],
                  RAD + [(.027, .030, .028), (.034, .040, .038), (.048, .056, .052), (.050, .060, .056), (.040, .048, .046), (.025, .030, .031), (.013, .015, .020), (.005, .005, .012)])], .9, .95)
    body, sbody = Part(at, 'body', (0, 0, 560, 200), fly), Part(at, 'body', (0, 0, 560, 200), stand)
    GREY, WHITE, INK = hexc('#929ca6'), hexc('#f3f3f0'), hexc('#17181c')

    def down(a, b, f, sd):
        """Soft contour feathers: overlapping scallops. a runs to the tail. Returns height and shade."""
        a, b = a * f + .5 * vnoise(a * f * .6, b * f * .6, sd), b * f * 1.15 + .4 * vnoise(a * f * .5 + 9, b * f * .5, sd)
        best = None
        for j in (np.floor(b), np.floor(b) + 1):
            dv = b - j
            r = np.sqrt(np.clip(1 - dv ** 2, 0, 1)) * .95
            off = .5 * np.mod(j, 2)
            i = np.ceil(a - r - off)
            c = (i + off, i + off + r - a, dv, hash2(i, j, sd))
            best = c if best is None else tuple(np.where(best[0] <= c[0], p, q) for p, q in zip(best, c))
        _, e, dv, r1 = best
        barb = vnoise(a * 3 + dv * 4, dv * 16 + a, sd + 1)
        return (1 - np.clip(e, 0, 1) * .8).astype(F), (.93 + .10 * r1 - .10 * (1 - ss(0, .18, e)) + .06 * (barb - .5)).astype(F)

    # body: bill, white head and breast, grey mantle
    u, v = body.u, body.v
    al = np.cumsum(np.linalg.norm(np.gradient(sbody.P, axis=1), axis=2), 1)
    ac = np.cumsum(np.linalg.norm(np.gradient(sbody.P, axis=0), axis=2), 0)
    h, sh = down(al, ac, 62., 3)
    h2, sh2 = down(al, ac, 110., 5)
    small = 1 - ss(.24, .40, u)
    h, sh = mix(h, h2 * .5, small), mix(sh, sh2, small)
    n, n2 = fbm(al * 22, ac * 22, 4, 7), fbm(al * 260, ac * 260, 3, 8)
    c = WHITE * sh[..., None] * (.96 + .08 * n)[..., None]
    c = mix(c, hexc('#d9d6cc'), ss(.55, .95, v) * .35 * ss(.3, .5, u))
    mant = ss(.335, .375, u + .03 * (n - .5)) * (1 - ss(.67, .71, u + .03 * (n - .5))) * (1 - ss(.30, .37, v + .05 * (n - .5)))
    c = mix(c, GREY * (sh * (.94 + .12 * n))[..., None], mant)
    c = mix(c, hexc('#8f8d86'), bell(np.hypot((u - .172) / .018, (v - .335) / .055), 1.) * .35 * small)
    bill = 1 - ss(.094, .104, u + .012 * np.cos(v * np.pi * 2) - .010 * bell(v - .5, .2))
    yel = pwc([(0, '#c98a1c'), (.5, '#e2ab2c'), (1, '#efc552')], fbm(al * 200, ac * 200, 3, 9)) * (.92 + .1 * n2)[..., None]
    yel = mix(yel, hexc('#e8dcae'), ss(.022, .004, u) * .6)
    yel = mix(yel, hexc('#b8281a'), (1 - ss(.55, 1.1, np.hypot((u - .034) / .015, (v - .755) / .13))) * .95)
    gape = bell(v - .55 - .12 * ss(.022, 0, u), .020) * ss(.004, .014, u) * (1 - ss(.108, .118, u))
    nos = 1 - ss(.6, 1.1, np.hypot((u - .056) / .013, (v - .28) / .035))
    c = mix(c, yel, bill)
    c = mix(c, hexc('#5a2a14'), np.clip(gape * .85, 0, 1)); c = mix(c, hexc('#3a2410'), nos * bill * .8)
    body.put(c, 1, mix(.72, .34, bill), 0, 1 - .4 * gape, (.0005 * h * ss(.15, .3, u) + .0003 * h + .0005 * (n2 - .5)) * (1 - bill) - .0020 * gape - .0012 * nos * bill)
    def eye(b):                                                           # middle of the eye on the skin and the way it looks
        a, k = np.array([.158]), np.array([.355])
        P, N = b.fn(a, k)[0], b.normal(a, k)[0]
        return P - N * .0004, N
    pe, ne = eye(body)
    e1 = eye_part(at, 'eye', (952, 440, 72, 72), pe, ne, (0, 1, 0), .0058, ('#efe2a0', '#d9b85a'), .46, .36, (.55, .26, .10))
    ps, ns = eye(sbody)
    e2 = eye_part(at, 'eye', (952, 440, 72, 72), ps, ns, (0, 1, 0), .0058, ('#efe2a0', '#d9b85a'), .46, .36, (.55, .26, .10))

    # spread wing: upper and lower sheet, u from the body to the tip, v from the front edge to the feather tips
    xs = lambda u: .026 + .619 * np.clip(u, 0, 1)
    LEw = lambda x: pw([(.026, .066), (.07, .092), (.13, .108), (.19, .124), (.25, .131), (.31, .116), (.40, .070), (.50, .008), (.58, -.054), (.645, -.114)], x)
    TEw = lambda x: pw([(.026, -.090), (.10, -.086), (.18, -.076), (.25, -.068), (.32, -.072), (.42, -.090), (.52, -.110), (.60, -.124), (.645, -.122)], x)
    YW = lambda x: pw([(.026, .022), (.10, .048), (.19, .070), (.25, .076), (.36, .070), (.50, .056), (.645, .036)], x)
    TH = lambda x: pw([(.026, .020), (.12, .015), (.25, .011), (.45, .005), (.645, .0012)], x)

    def wing(side):
        def fn(u, v):
            x = xs(u)
            a, b = LEw(x), TEw(x)
            f = np.clip(v, 0, 1) ** .55 * (1 - np.clip(v, 0, 1)) ** 1.5 * 2.1
            camber = .014 * np.sin(np.pi * np.clip(v, 0, 1) ** .8) * (1 - .6 * u)
            return np.stack([x, YW(x) + camber + TH(x) * f * (1 if side > 0 else -.25) - .004 * v, a + (b - a) * v], -1)
        return fn
    wt, wb = Part(at, 'wtop', (0, 208, 640, 144), wing(1), (0, 1, 0)), Part(at, 'wlow', (0, 360, 640, 144), wing(-1), (0, -1, 0))

    def quills(u, v):
        """Flight feathers: index, cross position (-.5 .. .5) and how far out along the feather."""
        # inner wing: 17 straight secondaries; outer wing: 10 long primaries that swing toward the tip
        k1 = u / .45 * 13
        k2 = 13 + (u - .45 - .30 * (1 - v) * ss(.45, .75, u) * .6) / .55 * 10
        k = np.where(u < .45, k1, np.maximum(k2, 13))
        return np.floor(k), np.mod(k, 1) - .5

    def wingpaint(p, up):
        u, v, x, z = p.u, p.v, p.x, p.z
        i, w = quills(u, v)
        i = np.minimum(i, 22)
        cov = np.where(u < .45, .50, .50 - .22 * (u - .45) / .55)          # end of the coverts
        n, n2 = fbm(x * 24, z * 24, 4, 11), fbm(x * 260, z * 260, 3, 12)
        r1 = hash2(i, i * 0, 6)
        shaft, edge = bell(w + .12, .035), ss(.36, .49, np.abs(w))
        barb = vnoise(x * 60 + w * 14, z * 420 + np.abs(w) * 30, 13)
        q = GREY if up else hexc('#e3e5e5')
        c = q * ((.95 + .10 * r1) * (1 - .16 * edge) * (.95 + .10 * barb))[..., None]
        c = mix(c, WHITE, ss(.885, .915, v + .015 * np.cos(w * 6)) * (1 - ss(.56, .68, u)) * .95)     # white hind edge
        spot = bell(np.hypot((v - .965) / .028, w / .28), 1.) * ss(.66, .72, u)
        mir = bell(np.hypot((u - .925) / .017, (v - .62) / .15), 1.)
        h1, s1 = down(z * -1., x, 70., 21)
        cv = 1 - ss(cov - .02, cov + .02, v + .035 * np.cos(u * 180) * .5)
        c = mix(c, (GREY if up else hexc('#f0f0ee')) * (s1 * (.95 + .10 * n))[..., None], cv)
        c = mix(c, WHITE, ss(.045, .012, v) * (.75 if up else 1))
        c = c * (1 - .20 * bell(v - cov - .015, .016))[..., None]
        ink = ss(.800, .835, u + .15 * v + .010 * np.cos(w * 2 * np.pi) + .02 * (n - .5))
        c = mix(c, INK * (1 + 1.2 * barb)[..., None], ink * (.97 if up else .84))
        c = mix(c, WHITE, np.clip(spot * 1.1 + mir * .95, 0, 1))
        relief = (1 - cv) * (.0011 * (.5 - np.abs(w)) + .0009 * shaft + .0003 * barb) + cv * .0010 * h1
        # tips: rounded secondaries, pointed separate primaries
        tip = 1 - (.030 + .055 * ss(.55, .9, u)) * (np.abs(w) * 2) ** 2.2 - .02 * r1
        p.put(c, np.clip(.5 + (tip - v) * 40, 0, 1), .66, 0, 1 - .25 * bell(v - cov - .01, .02), relief)
    wingpaint(wt, True); wingpaint(wb, False)

    # tail fan, one patch for both poses
    def fan(z0, y0, ln, w0, w1, dy, arch):
        return lambda u, v: np.stack([np.clip(u, 0, 1) * (w0 + w1 * v), y0 + dy * v - arch * u * u + .002 * (1 - u), z0 - ln * v * (1 - .07 * u * u)], -1)
    tf, ts = Part(at, 'tail', (568, 0, 152, 200), fan(-.165, .013, .126, .016, .044, -.002, .006), (0, 1, 0)), Part(at, 'tail', (568, 0, 152, 200), fan(-.150, .149, .135, .014, .016, -.050, .010), (0, 1, .3))
    k = tf.u * 6
    w = np.mod(k, 1) - .5
    barb = vnoise(tf.u * 90, tf.v * 160 + np.abs(w) * 20, 31)
    c = WHITE * (.97 + .05 * hash2(np.floor(k), k * 0, 3))[..., None] * (1 - .14 * ss(.36, .5, np.abs(w)))[..., None] * (.96 + .07 * barb)[..., None]
    tf.put(c, np.clip(.5 + (.985 - .035 * (np.abs(w) * 2) ** 2 - tf.v) * 40, 0, 1), .70, 0, 1 - .3 * bell(tf.v, .08), .0010 * (.5 - np.abs(w)) + .0006 * bell(w, .05) + .0002 * barb)

    # folded wing for the standing bird
    A = np.array([(0, .018, .262, .052), (.12, .0135, .2555, .018), (.30, .0125, .2430, -.036), (.48, .0120, .2170, -.092), (.62, .0125, .1900, -.142), (.76, .0115, .1520, -.212), (.90, .0080, .1140, -.286), (1, .0050, .0980, -.326)])
    B = np.array([(0, .044, .226, .076), (.12, .0610, .1800, .038), (.30, .0610, .1510, -.024), (.48, .0500, .1400, -.086), (.62, .0350, .1280, -.142), (.76, .0190, .1130, -.216), (.90, .0100, .0980, -.288), (1, .0060, .0920, -.326)])
    fa, fb = table(A), table(B)

    def folded(u, v):
        a, b = np.stack(fa(u), -1), np.stack(fb(u), -1)
        P = a + (b - a) * v[..., None]
        o = pw([(0, .020), (.12, .026), (.35, .022), (.55, .015), (.75, .008), (1, .0015)], u) * np.sin(np.pi * np.clip(v, 0, 1) ** .75) ** .8
        return P + np.stack([o, .55 * o, 0 * o], -1)
    fw = Part(at, 'fold', (648, 208, 376, 200), folded, (1, .3, 0))
    u, v = fw.u, fw.v
    a, b = u * .42, v * np.linalg.norm(np.stack(fa(u), -1) - np.stack(fb(u), -1), axis=-1)
    h1, s1 = down(a, b, 72., 41)
    s1 = 1 + (s1 - 1) * .7
    n = fbm(a * 24, b * 60, 4, 42)
    long_ = ss(.40, .52, u + .22 * (v - .5))                               # tertials and primaries behind the coverts
    st = v * 7 + 2.6 * (u - .5)
    i, w = np.floor(st), np.mod(st, 1) - .5
    barb = vnoise(u * 240 + np.abs(w) * 20, st * 5, 43)
    c = GREY * (s1 * (.95 + .10 * n))[..., None]
    c = mix(c, GREY * ((.92 + .12 * hash2(i, i * 0, 4)) * (1 - .28 * ss(.30, .5, np.abs(w))) * (.95 + .10 * barb))[..., None], long_)
    cres = bell(u - .60 - .07 * v - .012 * np.cos(st * 2 * np.pi), .016)
    ink = ss(.625, .655, u - .05 * v)
    c = mix(c, INK * (1 + 1.3 * barb)[..., None], ink * .97)
    c = mix(c, WHITE, np.clip(cres * 1.3, 0, 1) * .95)
    for s in (.735, .815, .895, .965):
        c = mix(c, WHITE, bell(np.hypot((u - s - .02 * v) / .008, (v - .50) / .17), 1.) * .95)
    c = mix(c, WHITE, (1 - ss(.03, .10, v)) * (1 - ss(.5, .6, u)) * .3)
    front = np.hypot(np.maximum(.10 - u, 0) / .10, (v - .5) / .62)
    fw.put(c, np.clip(.5 + (1.02 - front) * 20, 0, 1) * np.clip(.5 + (1.0 - .04 * (np.abs(w) * 2) ** 2 * long_ - v) * 50, 0, 1), .66, 0, 1 - .35 * ss(.9, 1, v), (1 - long_) * .0014 * h1 + long_ * (.0014 * (.5 - np.abs(w)) + .0002 * barb))

    # legs and webbed feet
    leg = Part(at, 'leg', (728, 0, 176, 48), limb([(.0215, .140, -.016), (.0235, .106, -.020), (.0240, .082, -.0235), (.0245, .076, -.023), (.0255, .030, -.012), (.0260, .006, -.007)], [(0, .0130, .0120), (.22, .0070, .0065), (.40, .0042, .0040), (.46, .0050, .0046), (.60, .0031, .0028), (.90, .0032, .0029), (1, .0040, .0036)]))
    n, n2 = fbm(leg.u * 20, leg.v * 6, 4, 51), fbm(leg.u * 60, leg.v * 12, 3, 52)
    c = pwc([(0, '#c98a80'), (1, '#e6b3a4')], n) * (.92 + .16 * n2)[..., None]
    c = mix(WHITE, c, ss(.24, .34, leg.u + .05 * (n - .5)))
    plate = ss(.5, 1, np.sin(leg.u * 300)) * ss(.48, .55, leg.u)
    leg.put(c * (1 - .12 * plate)[..., None], 1, .55, 0, 1, .0003 * plate + .0002 * (n2 - .5))
    foot = Part(at, 'foot', (728, 56, 144, 144), lambda u, v: np.stack([.026 + (u - .5) * (.008 + .050 * v), .0025 + .0045 * (1 - v) + .0012 * np.abs(np.sin(u * np.pi * 2 + np.pi / 2)) * v, -.012 + v * .062 * (1 - .35 * (2 * u - 1) ** 2)], -1), (0, 1, 0))
    t3 = np.minimum(np.minimum(np.abs(foot.u - .06), np.abs(foot.u - .5)), np.abs(foot.u - .94))
    toe = 1 - ss(.030, .055, t3 * (.35 + .65 * foot.v))
    n = fbm(foot.u * 14, foot.v * 14, 4, 55)
    c = mix(pwc([(0, '#c48377'), (1, '#dea596')], n), hexc('#e8b9aa'), toe * .7)
    c = mix(c, hexc('#2a2220'), toe * ss(.945, .97, foot.v))
    web = .80 + .20 * ss(.10, .02, t3)
    foot.put(c, np.clip(.5 + (web - foot.v) * 30, 0, 1), .5, 0, 1, .0012 * toe + .0002 * np.sin(foot.v * 160) * toe)

    W = lambda P, u, v: (np.clip(u, 0, 1) ** 1.25, 1, 0)
    F0, F1, S0, S1 = (Mesh() for _ in range(4))
    ub = lambda n: np.interp(np.linspace(0, 1, n + 1), [0, .20, .56, 1], [0, .105, .31, 1])
    for m, b, near, pose in ((F0, body, 1, 'fly'), (F1, body, 0, 'fly'), (S0, sbody, 1, 'stand'), (S1, sbody, 0, 'stand')):
        b.mesh(m, ub(25 if near else 10), np.linspace(0, 1, 10 if near else 5), both=True, seam=True, bake=m is F0)
        (tf if pose == 'fly' else ts).mesh(m, np.linspace(0, 1, 5 if near else 3), (0, .5, 1) if near else (0, 1), both=True, bake=m is F0)
        if near:
            (e1 if pose == 'fly' else e2)(m, 8, (.55, 1.06))
        if pose == 'fly':
            us = (0, .08, .19, .29, .36, .44, .56, .70, .84, 1) if near else (0, .19, .36, .60, 1)
            for p in (wt, wb):
                p.mesh(m, us, (0, .05, .16, .38, .70, 1) if near else (0, .12, .5, 1), W, both=True)
        else:
            fw.mesh(m, (0, .05, .13, .24, .38, .52, .66, .82, 1) if near else (0, .13, .4, .7, 1), (0, .12, .35, .65, .9, 1) if near else (0, .4, 1), both=True)
            leg.mesh(m, (0, .22, .40, .46, .60, 1) if near else (0, .4, 1), np.linspace(0, 1, 7 if near else 4), both=True)
            foot.mesh(m, (0, .25, .5, .75, 1) if near else (0, .5, 1), (0, .5, 1) if near else (0, 1), both=True)
    return finish('gull', [('gull_fly_LOD0', F0), ('gull_fly_LOD1', F1), ('gull_stand_LOD0', S0), ('gull_stand_LOD1', S1)], at, path, bake=F0.join(S0))


ANIMALS = dict(gull=gull, crab=crab, turtle=turtle, eagle_ray=eagle_ray, jelly=jelly)
