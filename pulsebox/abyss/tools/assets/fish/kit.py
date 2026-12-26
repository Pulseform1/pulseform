"""Building blocks for the larger animals: bodies with relief, thick fins that grow out of them, eyes with lids, tubes, teeth.

Metres, +Z forward, +Y up, +X the animal's left. A Patch is a surface P(u, v) with its own rectangle of the atlas; paired parts are
built on the left and mirrored. Vertex colours carry up to four movement weights, described at each animal next to its GLSL `move`.
"""
import types
import numpy as np
from core import *

FLIP = np.array([-1., 1, 1])


def table(rows, extend=False):
    """Columns of a station table as smooth functions of the first column."""
    a = np.array(rows, float)
    f = [PchipInterpolator(a[:, 0], a[:, k], extrapolate=True) for k in range(1, a.shape[1])]
    return lambda t: [q(np.asarray(t, float) if extend else np.clip(t, a[0, 0], a[-1, 0])) for q in f]


def smax(a, b, k):
    """Maximum with a rounded inner corner of size k."""
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.maximum(a, b) + h * h * k / 4


# ---------------------------------------------------------------- noise in space: patterns that run on across parts
def noise3(p, seed=0):
    p = np.asarray(p, F)
    i = np.floor(p)
    f = p - i
    f = f * f * f * (f * (f * 6 - 15) + 10)
    i = i.astype(np.int64)
    base = i[..., 0] * 374761393 + i[..., 1] * 668265263 + i[..., 2] * 2147483647 + int(seed) * 982451653
    out = 0
    for dx, dy, dz in itertools.product((0, 1), repeat=3):
        n = (base + dx * 374761393 + dy * 668265263 + dz * 2147483647) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        h = ((n ^ (n >> 16)) & 0xffffffff).astype(F) / F(4294967295.0)
        out = out + h * (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
    return out


def fbm3(p, octaves=4, seed=0, gain=.5):
    s, a, t = 0, 1, 0
    p = np.asarray(p, F)
    for o in range(octaves):
        s = s + a * noise3(p * F(2.03 ** o) + F(17.3 * o), seed + o * 31)
        t += a
        a *= gain
    return (s / t).astype(F)


def cobbles(p, seed=0, jitter=.85):
    """3-D cells: distance to the nearest middle, distance to the edge between cells, a random number of the cell. The net on many skins."""
    c = np.floor(p)
    f1, f2, r = np.full(p.shape[:-1], 9., F), np.full(p.shape[:-1], 9., F), np.zeros(p.shape[:-1], F)
    for dx, dy, dz in itertools.product((-1, 0, 1), repeat=3):
        q = c + [dx, dy, dz]
        h = [hash2(q[..., 0] + 57 * q[..., 2], q[..., 1] + 131 * q[..., 2], seed + 7 * k) for k in range(4)]
        d = np.sqrt(sum((q[..., k] + .5 + jitter * (h[k] - .5) - p[..., k]) ** 2 for k in range(3))).astype(F)
        k = d < f1
        f2 = np.where(k, f1, np.minimum(f2, d))
        r, f1 = np.where(k, h[3], r), np.where(k, d, f1)
    return f1, f2 - f1, r


def strokes(x, y, n, seed, box, length, width, angle=0., spread=.6, bend=.3):
    """Fine scratches in the plane x, y: returns a mask 0..1. box: (x0, x1, y0, y1); length and width: (min, max)."""
    r = np.random.default_rng(seed)
    out = np.zeros(x.shape, F)
    for _ in range(n):
        cx, cy, L, w = r.uniform(*box[:2]), r.uniform(*box[2:]), r.uniform(*length), r.uniform(*width)
        a, k, s = angle + r.normal(0, spread), r.uniform(-bend, bend) / L, r.uniform(.35, 1)
        m = (np.abs(x - cx) < L) & (np.abs(y - cy) < L)
        if not m.any():
            continue
        dx, dy = x[m] - cx, y[m] - cy
        t, q = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a)
        q = q - k * t * t
        out[m] = np.maximum(out[m], s * bell(q, w) * np.clip(1.2 * (1 - (2 * t / L) ** 2), 0, 1))
    return out


def coarse(f, P, step=8):
    """Evaluates a smooth function of position on every step-th texel of P[v, u, 3] and fills in between: for costly nearest-skin lookups."""
    H, W = P.shape[:2]
    i, j = (np.unique(np.append(np.arange(0, n, step), n - 1)) for n in (H, W))
    A = np.asarray(f(P[np.ix_(i, j)]), float)
    c = np.meshgrid(np.interp(np.arange(H), i, np.arange(len(i))), np.interp(np.arange(W), j, np.arange(len(j))), indexing='ij')
    g = lambda B: ndimage.map_coordinates(B, c, order=1, mode='nearest').astype(F)
    return g(A) if A.ndim == 2 else np.stack([g(A[..., k]) for k in range(A.shape[2])], -1)


# ---------------------------------------------------------------- patches
def _smp(A, u, v, wrap):
    if not wrap:
        return sample(A, u, v)
    H, W = A.shape[:2]
    B = np.concatenate([A[-1:], A, A[:1]], 0)
    c = [np.asarray(v) * H + .5, np.clip(np.asarray(u) * W - .5, 0, W - 1)]
    if B.ndim == 2:
        return ndimage.map_coordinates(B, c, order=1, mode='nearest')
    return np.stack([ndimage.map_coordinates(B[..., k], c, order=1, mode='nearest') for k in range(B.shape[2])], -1)


class Patch:
    """lift(D) moves the surface along its normal (mesh and normal map), move(V) moves it freely, carve(R) only shows in the normal map.
    out: which way is outside: a direction, 'away' from the middle line of the patch, or +1 / -1."""

    def __init__(self, at, name, rect, fn, out='away', wrap=False):
        at.rect[name] = rect
        self.at, self.name, self.fn, self.wrap = at, name, fn, wrap
        self.u, self.v = at.grid(name)
        self.P0 = np.asarray(fn(self.u, self.v), float)
        n, P = normals(self.P0), self.P0
        if isinstance(out, str):
            c = P.mean(0, keepdims=True)
            if P[..., 0].min() > -1e-4:
                c = c * [0, 1, 1]
            self.sg = np.sign(((P - c) * n).sum() + 1e-30)
        else:
            self.sg = float(out) if np.isscalar(out) else np.sign((n * np.asarray(out, float)).sum() + 1e-30)
        self.N0 = (n * self.sg).astype(F)
        self.D, self.R, self.V = np.zeros(self.u.shape, F), np.zeros(self.u.shape, F), None
        self.P, self.N = self.P0, self.N0

    x = property(lambda s: s.P[..., 0])
    y = property(lambda s: s.P[..., 1])
    z = property(lambda s: s.P[..., 2])

    def _upd(self):
        self.P = self.P0 + self.N0 * self.D[..., None] + (0 if self.V is None else self.V)
        self.N = (normals(self.P) * self.sg).astype(F)
        return self

    def lift(self, D):
        self.D = (self.D + D).astype(F)
        return self._upd()

    def move(self, V):
        self.V = V.astype(F) if self.V is None else self.V + V.astype(F)
        return self._upd()

    def carve(self, R):
        self.R = (self.R + R).astype(F)
        return self

    def put(self, rgb, alpha=1., rough=.5, metal=0., ao=1., em=None):
        nhi = normals(self.P + self.N * self.R[..., None]) * self.sg if self.R.any() else self.N
        self.rgb = np.clip(rgb, 0, 1).astype(F)
        self.at.put(self.name, self.rgb, alpha, np.clip(rough, .03, 1), metal, np.clip(ao, 0, 1), nhi=nhi, em=em)

    def dab(self, colour, k, rough=None):
        """Paints over the finished picture only (k: 0..1), e.g. an eye for the far levels; `rgb`, which other parts copy, stays as it is."""
        x, y, w, h = (q * self.at.s for q in self.at.rect[self.name])
        q = np.s_[y:y + h, x:x + w]
        self.at.rgb[q] = mix(self.at.rgb[q], colour, k)
        if rough is not None:
            self.at.orm[q][..., 1] = self.at.orm[q][..., 1] * (1 - k) + rough * k

    def calm(self, mask):
        """No relief in the finished normal map where mask is True: for steps between plates, where a texel sees two directions at once."""
        self.at.calm = getattr(self.at, 'calm', []) + [(self.name, mask)]

    def own_relief(self, lu, lv):
        """For a picture used on other shapes than this patch's own: its relief is stored as such, for a piece lu x lv metres big (numbers, or
        arrays over the patch), instead of being worked out from a mesh."""
        H, W = self.R.shape
        a, b = np.gradient(self.R, axis=1) * W / lu, np.gradient(self.R, axis=0) * H / lv
        gu, gv = 1 / np.asarray(lu, float), 1 / np.asarray(lv, float)
        m = np.maximum(gu, gv)                                            # three.js weighs the two directions by their texel density
        self.at.over = {**getattr(self.at, 'over', {}), self.name: unit(np.dstack([-a * m / gu, -b * m / gv, np.ones_like(a)])).astype(F)}

    def _lod(self, sig):
        """Relief and normals smoothed for a coarse mesh; sig in texels (v, u)."""
        if not sig:
            return self.D, self.V, self.N
        key = tuple(np.round(np.broadcast_to(sig, 2), 1))
        c = self.__dict__.setdefault('_c', {})
        if key not in c:
            D = blur(self.D, key)
            V = None if self.V is None else np.stack([blur(self.V[..., k], key) for k in range(3)], -1)
            P = self.P0 + self.N0 * D[..., None] + (0 if V is None else V)
            c[key] = (D, V, (normals(P) * self.sg).astype(F))
        return c[key]

    def point(self, u, v, sig=0):
        D, V, N = self._lod(sig)
        u, v = np.asarray(u, float), np.asarray(v, float)
        P = np.asarray(self.fn(u, v), float) + _smp(self.N0, u, v, self.wrap) * _smp(D, u, v, self.wrap)[..., None]
        if V is not None:
            P = P + _smp(V, u, v, self.wrap)
        return P, unit(_smp(N, u, v, self.wrap).astype(float))

    def mesh(self, m, us, vs, w=None, both=False, seam=False, sig=0, warp=None, fix=None, bake=True, pole=(0, 0), shift=None, hole=None, part=None):
        """Grid mesh at the given u and v (numbers of cells, or lists). w(P, u, v) -> movement weights; both: also the mirrored copy (True, or
        other weights for it); seam: v = 0 and 1 lie on the middle plane; warp(U, V) bends the grid lines; pole: the u = 0 / u = 1 end is one point;
        hole: (column0, column1, row0, row1) leaves out the cells between them; part: see Jawed."""
        us, vs = (np.linspace(0, 1, a + 1) if np.isscalar(a) else np.asarray(a, float) for a in (us, vs))
        U, V = np.meshgrid(us, vs)
        if warp:
            U, V = warp(U.copy(), V.copy())
        if part is not None and w:                                        # the two lips share one v: nudge it, so that weights know which one they are on
            w = lambda P, u, v, f=w: f(P, u, v + (1e-6 if part else -1e-6))
        P, N = self.point(U, V, sig) if part is None else self.point(U, V, sig, part)
        if seam:
            k = (V <= 1e-9) | (V >= 1 - 1e-9)
            P[k, 0] = 0; N[k, 0] = 0
            N = unit(N)
        nv, nu, Vt = len(vs), len(us), V.copy()
        for e, col in ((0, 0), (1, -1)):
            if pole[e]:
                P[:, col] = P[:, col].mean(0) * ([0, 1, 1] if seam else [1, 1, 1])
                q = N[:, col].mean(0) * ([0, 1, 1] if seam else [1, 1, 1])
                N[:, col] = unit(q if np.linalg.norm(q) > .05 else (P[:, col].mean(0) - P[:, 1 if col == 0 else -2].mean(0)))
        P, N, u, v = P.reshape(-1, 3), N.reshape(-1, 3), U.ravel(), V.ravel()
        if fix:
            P, N = fix(P, N, u, v)
        idx = hull_idx(P, N, nv, nu)
        if hole:
            col, row = (idx % nu).min(1), (idx // nu).min(1)
            idx = idx[~((col >= hole[0]) & (col < hole[1]) & (row >= hole[2]) & (row < hole[3]))]
        vt = v.copy()
        for e, col in ((0, 0), (1, nu - 1)):
            if pole[e]:                                                   # every wedge at the point gets its own copy of it, textured from the middle of the wedge
                tip = idx % nu == col
                keep = tip.sum(1) < 2
                idx, tip = idx[keep], tip[keep]
                idx = np.where(tip, (np.where(tip, nv, idx // nu).min(1) * nu + col)[:, None], idx)
                q = np.arange(nv) * nu + col
                vt[q] = np.append((v[q][1:] + v[q][:-1]) / 2, v[q][-1])
        self.emit(m, P, N, u, vt, idx, w, both, bake, shift=shift, vw=v)

    def emit(self, m, P, N, u, v, idx, w=None, both=False, bake=True, shift=None, vw=None):
        def cols(f):
            r = f(P, u, v if vw is None else vw) if f else (0, 0, 0)
            return np.stack([np.broadcast_to(np.asarray(k, float), u.shape) for k in tuple(r) + (0,) * (4 - len(r))], 1)
        C = cols(w)
        g = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]])
        bad = (g * N[idx].sum(1)).sum(1) < 0
        idx = idx.copy(); idx[bad] = idx[bad][:, ::-1]
        uv = self.at.uv(self.name, u, v)
        if shift is not None:
            P = P + shift
        m.add(P, N, uv, C, idx, bake)
        if both:
            m.add(P * FLIP, N * FLIP, uv, cols(both) if callable(both) else C, idx[:, ::-1], False)


# ---------------------------------------------------------------- bodies
def _outline(top, bot, nose, n=4000):
    """Upper and lower outline as functions of s, from one spline that runs round the snout."""
    c = spline([tuple(p) for p in reversed(bot)] + [tuple(nose)] + [tuple(p) for p in top], n)
    k = int(np.argmin(c[:, 0]))
    c[:, 0] -= c[k, 0]
    f = lambda q: (np.maximum.accumulate(q[:, 0]) + np.arange(len(q)) * 1e-9, q[:, 1])
    (su, yu), (sl, yl) = f(c[k:]), f(c[:k + 1][::-1])
    return (lambda s: np.interp(s, su, yu)), (lambda s: np.interp(s, sl, yl))


class Body(Patch):
    """Left half of a body with a straight axis; both sides share the texture. u: snout .. tail end, v: back (0) .. belly (1) by length round
    the section. top, bot, wid: [(s, value)] in body lengths, s = distance behind the snout; K: metres per body length; z = (.5 - s) * K.
    mid: height of the widest point (0 belly .. 1 back); kt, kb: roundness of back and belly (< 1 boxy, 1 ellipse, > 1 ridged); qt, qb: > 1
    makes them bell-shaped, round on top and running out flat to the sides;
    dens: [(s, weight)] more texture where it is larger; sec(s, th, x, y): changes the raw sections; org: the s that becomes z = 0;
    nose=None: the front is an open ring (a mouth) instead of a point."""

    def __init__(self, at, rect, K, top, bot, wid, end, mid=.5, kt=1., kb=1., qt=1., qb=1., nose=(0, 0), dens=((0, 1), (1, 1)), sec=None, name='body', org=.5):
        self.K, self.end, self.par, self.sec, self.org = K, end, dict(mid=mid, kt=kt, kb=kb, qt=qt, qb=qb), sec, org
        if nose is None:
            (self.top,), (self.bot,), (w,) = ([lambda s, q=q: pw(q, s)] for q in (top, bot, wid))
        else:
            self.top, self.bot = _outline(top, bot, nose)
            w, _ = _outline(wid, [(a, -b) for a, b in wid], (0, 0))
        self.wid = lambda s: np.maximum(w(s), 0)
        s = np.concatenate([[0], np.geomspace(1e-6, end, 9000)])
        d = lambda f: np.gradient(f(s), s)
        L = np.maximum.reduce([np.hypot(1, d(f)) for f in (self.top, self.bot, self.wid)]) * pw(dens, s)
        c = np.concatenate([[0], np.cumsum((L[1:] + L[:-1]) / 2 * np.diff(s))])
        self._s, self._u = s, c / c[-1]
        super().__init__(at, name, rect, self._fn)
        self.s = self.s_of_u(self.u)
        t, b = self.top(self.s[0]), self.bot(self.s[0])
        self.h = ((self.P0[..., 1] / K - b) / np.maximum(t - b, 1e-6)).astype(F)      # 0 belly .. 1 back

    def s_of_u(self, u):
        return np.interp(u, self._u, self._s)

    def u_of_s(self, s):
        return np.interp(s, self._s, self._u)

    def height(self, s, x, up=True):
        """Height of the back (or belly) above the point x of station s, body lengths; the widest point's height outside the body."""
        k = lambda q: pw(q, s) if isinstance(q, (list, tuple)) else float(q)
        t, b, w = self.top(s), self.bot(s), np.maximum(self.wid(s), 1e-6)
        yc = b + (t - b) * k(self.par['mid'])
        sn = np.clip(np.abs(x) / w, 0, 1) ** (1 / k(self.par['kt' if up else 'kb']))
        c = np.sqrt(np.maximum(1 - sn * sn, 0)) ** k(self.par['qt' if up else 'qb'])
        return yc + (t - yc) * c if up else yc - (yc - b) * c

    def section(self, s, m=481):
        k = lambda q: pw(q, s) if isinstance(q, (list, tuple)) else np.full(len(s), float(q))
        t, b, w = self.top(s), self.bot(s), self.wid(s)
        mid, kt, kb, qt, qb = (k(self.par[q]) for q in ('mid', 'kt', 'kb', 'qt', 'qb'))
        yc = b + (t - b) * mid
        th = np.linspace(0, np.pi, m)[:, None]
        c, sn, up = np.cos(th), np.maximum(np.sin(th), 0), th <= np.pi / 2
        y = np.where(up, yc + (t - yc) * np.maximum(c, 0) ** qt, yc - (yc - b) * np.maximum(-c, 0) ** qb)
        x = w * np.where(up, sn ** kt, sn ** kb)
        if self.sec:
            x, y = self.sec(s, th, x, y)
        L = np.vstack([np.zeros((1, len(s))), np.cumsum(np.hypot(np.diff(x, axis=0), np.diff(y, axis=0)), 0)])
        return x, y, L

    def _fn(self, u, v):
        u, v = np.asarray(u, float), np.asarray(v, float)
        q, inv = np.unique(np.round(u.ravel(), 9), return_inverse=True)
        s = self.s_of_u(q)
        X, Y = np.empty(u.size), np.empty(u.size)
        order = np.argsort(inv, kind='stable')
        cut = np.searchsorted(inv[order], np.arange(len(q) + 1))
        vr = v.ravel()
        for a in range(0, len(q), 256):                                   # in blocks, to keep memory small
            x, y, L = self.section(s[a:a + 256])
            for i in range(x.shape[1]):
                k = order[cut[a + i]:cut[a + i + 1]]
                t = vr[k] * L[-1, i]
                X[k], Y[k] = np.interp(t, L[:, i], x[:, i]), np.interp(t, L[:, i], y[:, i])
        X[(vr <= 0) | (vr >= 1)] = 0
        return np.stack([X, Y, self.org - s[inv]], 1).reshape(u.shape + (3,)) * self.K

    def v_at(self, s, y):
        """v of the point at height y (body lengths) on the flank, for scalar or array s."""
        s, y = np.broadcast_arrays(np.asarray(s, float), np.asarray(y, float))
        out = np.empty(s.size)
        _, Y, L = self.section(s.ravel())
        for i, q in enumerate(y.ravel()):
            out[i] = np.interp(-q, -Y[:, i], L[:, i] / L[-1, i])
        return out.reshape(s.shape)

    def other(self, rect, name='body_r'):
        """The right half as a patch of its own, for markings that must not be mirrored. Call after the relief is in."""
        q = Patch(self.at, name, rect, lambda u, v: self._fn(u, v) * FLIP, out=-self.sg)
        q.D, q.V, q.s, q.h = self.D.copy(), None if self.V is None else self.V * FLIP.astype(F), self.s, self.h
        return q._upd()

    def finish_shape(self, step=4):
        """Call once the relief is in: lets fins and eyes find the skin."""
        self.hull = Hull([(self, True)], step)
        self.near, self.skin = self.hull.near, self.hull.skin
        return self


class Jawed(Body):
    """A body whose mouth really opens: the skin is slit along a line from the snout to the corner of the mouth. The texture runs on across the
    slit; mesh the two sides with part = 0 (above) and 1 (below), whose v runs 0..1 from the back to the lip and from the lip to the belly."""

    def open_mouth(self, line, corner, above, below, lip=0., depth=1.):
        """line: [(s, y)] height of the gape (also behind the corner, where the sides stay together); above(P), below(P): how far the two sides move
        (n, 3) in metres; lip: radius (metres) of the rolled edge, depth: how far it turns in (in radii)."""
        s = self.s[0]
        self.corner = corner
        self.vm = self.v_at(s, pw(line, s))
        self.vm_ = lambda u: np.interp(u, self.u[0], self.vm)
        _, _, L = self.section(s)
        d = (self.v - self.vm[None]) * L[-1][None] * self.K                # metres along the section from the slit, > 0 below it
        self.gape_d, self.is_low = d.astype(F), d > 0
        A, B = (np.asarray(f(self.P0), float) for f in (above, below))
        if lip:
            q = np.clip(1 - np.abs(d) / lip, 0, 1)
            k = lip * depth * (1 - np.sqrt(np.maximum(1 - q * q, 0))) * ss(corner + .004, corner - .012, self.s) * ss(0., .010, self.s)
            inn = np.stack([-np.sign(self.P0[..., 0]) * 1., 0 * k, 0 * k], -1)
            f = np.exp(-self.s / .02)[..., None]
            inn = unit(inn * (1 - f * .7) + np.array([0, 0, -1.]) * f)
            A, B = A + inn * k[..., None], B + inn * k[..., None]
        self.Vs = (A.astype(F), B.astype(F))
        self._upd()

    def _two(self, R=None):
        """Position and normal of both sides, each continued smoothly past the slit."""
        out = []
        for V in self.Vs:
            P = self.P0 + self.N0 * self.D[..., None] + V
            N = (normals(P) * self.sg).astype(F)
            if R is not None:
                N = (normals(P + N * R[..., None]) * self.sg).astype(F)
            out.append((P, N))
        return out

    def _upd(self):
        if not hasattr(self, 'Vs'):
            return super()._upd()
        self.sides = self._two()
        m = self.is_low[..., None]
        self.P, self.N = (np.where(m, self.sides[1][k], self.sides[0][k]) for k in (0, 1))
        self.__dict__.pop('_c', None)
        return self

    def put(self, rgb, alpha=1., rough=.5, metal=0., ao=1., em=None):
        m = self.is_low[..., None]
        q = self._two(self.R) if self.R.any() else self.sides
        self.rgb = np.clip(rgb, 0, 1).astype(F)
        self.at.put(self.name, self.rgb, alpha, np.clip(rough, .03, 1), metal, np.clip(ao, 0, 1), nhi=np.where(m, q[1][1], q[0][1]), em=em)

    def point(self, u, v, sig=0, part=None):
        if part is None:                                                  # texture coordinates: choose the side by position
            u, v = np.asarray(u, float), np.asarray(v, float)
            a, b = self.point(u, v, sig, 0), self.point(u, v, sig, 1)
            m = (v > self.vm_(u))[..., None]
            return tuple(np.where(m, q, p) for p, q in zip(a, b))
        key = (part,) + (tuple(np.round(np.broadcast_to(sig, 2), 1)) if sig else (0, 0))
        c = self.__dict__.setdefault('_c', {})
        if key not in c:
            D = blur(self.D, key[1:]) if sig else self.D
            P = self.P0 + self.N0 * D[..., None] + self.Vs[part]
            c[key] = (D, (normals(P) * self.sg).astype(F))
        D, N = c[key]
        u, v = np.asarray(u, float), np.asarray(v, float)
        P = np.asarray(self.fn(u, v), float) + sample(self.N0, u, v) * sample(D, u, v)[..., None] + sample(self.Vs[part], u, v)
        return P, unit(sample(N, u, v).astype(float))

    def mesh(self, m, us, vs, w=None, **k):
        """vs: (rows above, rows below), each 0..1."""
        for part in (0, 1):
            def warp(U, V, part=part):
                q = self.vm_(U)
                return U, V * q if part == 0 else q + (1 - q) * V
            super().mesh(m, us, vs[part], w, warp=warp, part=part, **k)

    def lips(self, s, part):
        """The edge of the upper (0) or lower (1) lip at stations s."""
        u = self.u_of_s(np.asarray(s, float))
        return self.point(u, self.vm_(u), 0, part)[0]

    def maw(self, at, name, rect, part, height, back, start=0.):
        """The lining of the mouth, in two halves: part 0 the palate, 1 the floor with the tongue. u: snout .. end of the throat (one point),
        v: lip .. middle. height: [(s, h)] of the middle over (under) the lip, body lengths; back: s of the end of the throat."""
        K, cs = self.K, self.corner

        def fn(u, v):
            u, k = np.asarray(u, float), np.clip(np.asarray(v, float), 0, 1)
            s = start + (back - start) * u
            q = np.minimum(s, cs)
            A, B = (self.lips(q.ravel(), i).reshape(q.shape + (3,)) for i in (0, 1))
            t = np.clip((s - cs) / (back - cs), 0, 1)
            E = B if part else A
            y = E[..., 1] + pw(height, s) * K * np.sin(np.pi / 2 * k) ** .75
            mid = (A[..., 1] + B[..., 1]) / 2
            return np.stack([E[..., 0] * (1 - k) * (1 - t) ** .7, mid + (y - mid) * (1 - t) ** .6, E[..., 2] - (s - q) * K], -1)
        return Patch(at, name, rect, fn, out=(0, 1 if part else -1, 0))


    def sleeve(self, at, name, rect, part, back, inset, close=.72):
        """A lining for wide, loose mouths: the inner side of the skin itself, inset metres further in, drawn together to a point at s = back.
        part 0 the upper side, 1 the lower; u: snout .. back, v: lip .. middle line."""
        def fn(u, v):
            u, k = np.asarray(u, float), np.clip(np.asarray(v, float), 0, 1)
            s = 1e-3 + (back - 1e-3) * u
            q = self.u_of_s(s)
            vm = self.vm_(q)
            P, N = self.point(q, vm + (1 - vm) * k if part else vm * (1 - k), 0, part)
            P = P - N * (inset * np.minimum(1, k / .08) * np.minimum(1, u / .06))[..., None]
            a, b = (self.point(q, 0 * q + w, 0, i)[0] for i, w in ((0, 0.), (1, 1.)))
            c = (a + b) / 2 * [0, 1, 1]
            return P + (c - P) * ss(close, 1., u)[..., None]
        return Patch(at, name, rect, fn, out=(0, 1 if part else -1, 0))


class Hull:
    """Nearest-skin lookups over one or more finished patches: [(patch, also mirrored?)]."""

    def __init__(self, parts, step=4):
        P, N, I = [], [], []
        self.parts = [p for p, _ in parts]
        for q, (p, both) in enumerate(parts):
            a, n = p.P[::step, ::step].reshape(-1, 3), p.N[::step, ::step].reshape(-1, 3)
            i, j = np.meshgrid(np.arange(0, p.P.shape[0], step), np.arange(0, p.P.shape[1], step), indexing='ij')
            k = np.stack([0 * i.ravel() + q, i.ravel(), j.ravel()], 1)
            for f in ((1, FLIP) if both else (1,)):
                P.append(a * f); N.append(n * f); I.append(k)
        self._p, self._n, self._i = np.concatenate(P), np.concatenate(N), np.concatenate(I)
        self._tree = cKDTree(self._p)

    def near(self, p):
        """Nearest skin: point, normal, signed distance (outside > 0), (patch, row, column)."""
        q = np.asarray(p, float)
        d, k = self._tree.query(q.reshape(-1, 3), k=3, workers=2)
        w = 1 / np.maximum(d, 1e-6)
        w = (w / w.sum(1, keepdims=True))[..., None]
        P, N = (self._p[k] * w).sum(1), unit((self._n[k] * w).sum(1))
        e = ((q.reshape(-1, 3) - P) * N).sum(1)
        sh = q.shape[:-1]
        return P.reshape(q.shape), N.reshape(q.shape), e.reshape(sh), self._i[k[:, 0]].reshape(sh + (3,))

    def skin(self, p, sig=6):
        """Colour of the painted skin next to some points."""
        if not hasattr(self, '_bl'):
            self._bl = [np.stack([blur(q.rgb[..., k], sig) for k in range(3)], -1) for q in self.parts]

        def f(q):
            i = self.near(q)[3]
            out = np.zeros(i.shape[:-1] + (3,), F)
            for n, B in enumerate(self._bl):
                m = i[..., 0] == n
                out[m] = B[i[m][:, 1], i[m][:, 2]]
            return out
        return coarse(f, p) if p.ndim == 3 and min(p.shape[:2]) > 40 else f(p)


# ---------------------------------------------------------------- fins
def foil(body, le, te, th, o, S, C=(0, 0, -1), face=(0, 1, 0), bow=None, fil=0., prof=(.52, 1.15), root=True, g=1.12, sink=0., tilt=0.):
    """One face of a thick fin. le, te: [(r, back, out)] leading and trailing edge in the fin's plane, r = 0 inside the body .. 1 tip;
    th: [(r, half thickness)]; o: where back = out = 0; S outward, C backward; bow(r, c): offset across the fin; fil: radius of the fillet at
    the skin; tilt: nose-up angle in degrees. The surface starts exactly on the skin of `body`. u: root .. tip, v: leading .. trailing edge."""
    S, C = unit(np.array(S, float)), np.array(C, float)
    C = unit(C - S * (C @ S))
    T = np.cross(S, C)
    if tilt:
        a = np.radians(tilt)
        C, T = C * np.cos(a) - T * np.sin(a), T * np.cos(a) + C * np.sin(a)
    sgn = np.sign(T @ np.asarray(face, float))
    LE, TE, TH = table(le), table(te), table(th)
    pk = (lambda c: c ** prof[0] * (1 - c) ** prof[1])(prof[0] / (prof[0] + prof[1]))
    o = np.asarray(o, float)

    def mid(r, c):
        (a, b), (d, e) = LE(r), TE(r)
        w = bow(r, c) if bow else 0.
        return o + C * (a + (d - a) * c)[..., None] + S * (b + (e - b) * c)[..., None] + T * (w + 0 * c)[..., None]

    def side(r, c):
        return mid(r, c) + T * (sgn * TH(r)[0] * c ** prof[0] * np.maximum(1 - c, 0) ** prof[1] / pk)[..., None]
    if root:
        cs, rs = np.linspace(0, 1, 97), np.linspace(0, .8, 260)
        R_, C_ = np.meshgrid(rs, cs)
        d = body.near(side(R_, C_))[2] - sink
        i = np.argmax((d[:, 1:] > 0) & (d[:, :-1] <= 0), 1)
        k = np.arange(len(cs))
        a, b = d[k, i], d[k, i + 1]
        r0 = np.where(a <= 0, rs[i] + (rs[1] - rs[0]) * np.clip(-a / np.maximum(b - a, 1e-9), 0, 1), 0)
        r0 = ndimage.gaussian_filter1d(r0, 1.5, mode='nearest')
        R0 = lambda c: np.interp(c, cs, r0)
        ul, cl = np.meshgrid(np.linspace(0, 1, 65), np.linspace(0, 1, 49))
        q = R0(cl)
        dl = body.near(side(q + (1 - q) * ul ** g, cl))[2]                # how far from the skin, roughly: exact lookups only near the root
        close = lambda u, c: ndimage.map_coordinates(dl, [c * 48, u * 64], order=1, mode='nearest') < fil * 1.3
    else:
        R0 = lambda c: 0 * c

    def fn(u, v):
        u, c = np.clip(np.asarray(u, float), 0, 1), np.clip(np.asarray(v, float), 0, 1)
        q = R0(c)
        r = q + (1 - q) * u ** g
        P = side(r, c)
        if fil and root:
            m = close(u, c)
            if m.any():
                p, cc = P[m], c[m]
                d = body.near(p)[2]
                k = np.clip(1 - np.maximum(d, 0) / fil, 0, 1)
                off = fil * (1 - np.sqrt(np.maximum(1 - k * k, 0))) * (1 - .75 * ss(.75, 1, cc))
                a = np.pi / 2 * (1 - ss(0, .22, cc)) - np.pi / 2 * ss(.80, 1, cc)
                q = p + (T * sgn * np.cos(a)[..., None] - C * np.sin(a)[..., None]) * off[..., None]
                _, n, e, _ = body.near(q)
                P[m] = q + n * ((np.minimum(d, fil) - np.minimum(e, 4 * fil)) * (off > 0))[..., None]
        return P
    fn.T, fn.S, fn.C, fn.sgn, fn.mid, fn.R0 = T, S, C, sgn, mid, R0
    return fn


def fin_fix(fn, body=None, sink=.0015):
    """Vertex clean-up for foils: one smooth nose along the leading edge; the root ring sits in the skin and is lit like it."""
    def fix(P, N, u, v):
        P, N = P.copy(), N.copy()
        k = v <= 1e-6
        N[k] = unit(N[k] - fn.T * (N[k] @ fn.T)[:, None])
        if body is not None:
            k = u <= 1e-6
            q, n, _, _ = body.near(P[k])
            P[k], N[k] = q - n * sink, n
        return P, N
    return fix


class Fin(Patch):
    """A foil as a patch; both=True mirrors it to the other side (a middle fin, or the other fin of a pair)."""

    def __init__(self, at, name, rect, body, le, te, th, o, S, sink=.0015, **k):
        self.fo = foil(body, le, te, th, o, S, **k)
        self.body, self.sink, self.rooted = body, sink, k.get('root', True)
        super().__init__(at, name, rect, self.fo, out=self.fo.T * self.fo.sgn)
        d = np.linalg.norm(np.diff(self.P, axis=0), axis=2)
        self.te = np.concatenate([np.cumsum(d[::-1], 0)[::-1], np.zeros((1, d.shape[1]))], 0).astype(F)      # distance to the trailing edge
        self.le = np.concatenate([np.zeros((1, d.shape[1])), np.cumsum(d, 0)], 0).astype(F)                  # and to the leading edge
        self.root = coarse(lambda q: body.near(q)[2], self.P) if self.rooted else np.full(self.u.shape, 9., F)          # distance to the skin

    def mesh(self, m, us, vs, w=None, both=True, sink=None, **k):
        """sink: how deep the root ring sits in the skin; more for coarse levels, whose bodies are a little thinner."""
        super().mesh(m, us, vs, w, both, fix=fin_fix(self.fo, self.body if self.rooted else None, self.sink if sink is None else sink), pole=(0, 0), **k)


# ---------------------------------------------------------------- soft unions: parts that grow out of each other
class Soft:
    """A soft union of ellipsoids and round chains. add(...) the forms, then fuse(P) moves points of any part onto the common skin."""

    def __init__(self, k):
        self.k, self.f = k, []

    def ball(self, c, r, R=None):
        c, r = np.array(c, float), np.array(r, float)

        def d(p):
            q = p - c
            if R is not None:
                q = q @ R
            a = np.linalg.norm(q / r, axis=-1)
            return a * (a - 1) / np.maximum(np.linalg.norm(q / r ** 2, axis=-1), 1e-6)
        self.f.append(d)

    def chain(self, P, r):
        P, r = np.asarray(P, float), np.asarray(r, float)
        A, B, ra, rb = P[:-1], P[1:], r[:-1], r[1:]
        L = np.maximum(((B - A) ** 2).sum(1), 1e-12)

        def d(p):
            out = np.full(len(p), 9.)
            for i in range(len(A)):
                t = np.clip((p - A[i]) @ (B[i] - A[i]) / L[i], 0, 1)
                out = np.minimum(out, np.linalg.norm(p - A[i] - t[:, None] * (B[i] - A[i]), axis=1) - ra[i] - (rb[i] - ra[i]) * t)
            return out
        self.f.append(d)

    def field(self, p):
        q = np.stack([f(p) for f in self.f])
        m = q.min(0)
        return m - self.k * np.log(np.exp(-(q - m) / self.k).sum(0))

    def grad(self, p, e=1e-4):
        g = np.stack([self.field(p + d) - self.field(p - d) for d in np.eye(3) * e], -1) / (2 * e)
        return g

    def join(self, P, i, steps=5, reach=.03, k=.5, most=.004, gap=.003):
        """Brings points of form i onto the common skin, or a little under it where another form is nearer. Returns points and normals."""
        P = P + self.fuse(P, steps, reach)
        n = unit(self.grad(P.reshape(-1, 3))).reshape(P.shape)
        return P - n * self.dip(P, i, k, most, gap)[..., None], n

    def dip(self, P, i, k=.5, most=.004, gap=.003):
        """How far form number i should lie under the common skin at P: where another form is nearer, so that only one of them shows."""
        a = self.each(P)
        x = a[i] - np.delete(a, i, 0).min(0)
        return np.clip(x * .5, 0, gap / 6) + np.clip((x - gap) * k, 0, most)

    def each(self, P):
        """Distances of the points to the single forms, (number of forms,) + shape of the points."""
        return np.stack([f(P.reshape(-1, 3)) for f in self.f]).reshape((len(self.f),) + P.shape[:-1])

    def fuse(self, P, steps=5, reach=.05):
        """Offsets (same shape as P) that bring the points onto the skin; none is moved further than `reach`."""
        q = P.reshape(-1, 3).astype(float).copy()
        for _ in range(steps):
            g = self.grad(q)
            q -= g * (self.field(q) / np.maximum((g * g).sum(1), .05))[:, None]
        d = q - P.reshape(-1, 3)
        n = np.linalg.norm(d, axis=1, keepdims=True)
        return (d * np.minimum(1, reach / np.maximum(n, 1e-9))).reshape(P.shape)


# ---------------------------------------------------------------- eyes
def basis(n, up=(0, 1, 0)):
    n = unit(np.array(n, float))
    up = np.array(up, float)
    up = unit(up - n * (up @ n))
    return n, up, np.cross(up, n)


class Eye:
    """An eyeball cap and a ring of eyelid that runs out into the skin. c: middle on the skin, n: the way it looks, r: radius of the opening."""

    def __init__(self, at, name, rect, lid_rect, body, c, n, r, bulge=.42, lid=(1.55, .10), up=(0, 1, 0), open_=1., lift=0.):
        self.at, self.r, self.body, self.lid_r, self.lid_h = at, r, body, lid[0], lid[1]
        self.n, self.up, self.side = basis(n, up)                          # side: toward the nose or tail, up x n
        self.c = np.array(c, float) + self.n * lift * r
        self.open = open_
        Rs = (1 + bulge ** 2) / (2 * bulge)
        self.cap = lambda x, y: self.c + (self.side * x[..., None] + self.up * y[..., None] + self.n * (np.sqrt(np.maximum(Rs * Rs - x * x - y * y, .01)) - (Rs - bulge))[..., None]) * r
        self.ball = Patch(at, name, rect, lambda u, v: self.cap((u * 2 - 1) * 1.15, (1 - 2 * v) * 1.15), out=self.n)
        self.X, self.Y = (self.ball.u * 2 - 1) * 1.15, (1 - 2 * self.ball.v) * 1.15

        def ring(u, v):
            """u round the eye, v from the inner rim (0) out to the skin (1)"""
            a = 2 * np.pi * np.asarray(u, float)
            v = np.asarray(v, float)
            q = .90 + (self.lid_r - .90) * v
            x, y = q * np.cos(a), q * np.sin(a) * self.open
            P = self.cap(np.clip(x, -1.15, 1.15), np.clip(y, -1.15, 1.15))
            P = P + self.n * (self.lid_h * r * (.25 + np.sin(np.pi * np.clip(v * 1.25 + .12, 0, 1)) ** .8))[..., None]
            flat = self.c + (self.side * x[..., None] + self.up * y[..., None]) * r
            S, N, d, _ = body.near(flat)
            flat = flat - N * d[..., None]
            k = ss(.25, 1, v)[..., None]
            return P * (1 - k) + (flat + N * (self.lid_h * r * .5 * np.sin(np.pi * v) ** 1.5)[..., None]) * k
        self.lid = Patch(at, name + '_lid', lid_rect, ring, out=self.n, wrap=False)

    def mesh(self, m, seg=16, rings=(.55, 1.0), lids=(0, .22, .55, 1), w=None, both=True):
        t = np.arange(seg) * 2 * np.pi / seg
        x, y = (np.concatenate([[0.]] + [k * f(t) for k in rings]) for f in (np.cos, np.sin))
        i, j = np.arange(seg), (np.arange(seg) + 1) % seg
        idx = [np.stack([0 * i, 1 + i, 1 + j], 1)]
        for k in range(len(rings) - 1):
            a, b = 1 + k * seg, 1 + (k + 1) * seg
            idx += [np.stack([a + i, b + i, b + j], 1), np.stack([a + i, b + j, a + j], 1)]
        u, v = (x / 1.15 + 1) / 2, (1 - y / 1.15) / 2
        P, N = self.ball.point(u, v)
        self.ball.emit(m, P, N, u, v, np.concatenate(idx), w, both)
        if lids is not None:
            def fix(P, N, u, v):
                k = v >= 1 - 1e-6
                q, n, _, _ = self.body.near(P[k])
                P, N = P.copy(), N.copy()
                P[k], N[k] = q - n * .0004 * self.r / .01, n
                a, b = u <= 1e-9, u >= 1 - 1e-9                            # close the ring
                N[a] = N[b] = unit(N[a] + N[b]); P[b] = P[a]
                return P, N
            self.lid.mesh(m, seg, lids, w, both, fix=fix)


# ---------------------------------------------------------------- tubes: arms, legs, tails, feelers
class Path:
    """A smooth 3-D path with a frame that does not twist. pts: (n, 3); up: the side that is v = 0 of a tube."""

    def __init__(self, pts, up=(0, 1, 0), n=500, close=False):
        p = np.array(pts, float)
        k = np.concatenate([[0], np.cumsum(np.maximum(np.linalg.norm(np.diff(p, axis=0), axis=1), 1e-9) ** .5)])
        from scipy.interpolate import CubicSpline
        c = CubicSpline(k / k[-1], p, axis=0, bc_type='natural') if len(p) > 2 else (lambda t: p[0] + (p[1] - p[0]) * np.asarray(t)[..., None])
        q = c(np.linspace(0, 1, n * 4))
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
        self.length = L[-1]
        t = np.linspace(0, L[-1], n)
        self.p = np.stack([np.interp(t, L, q[:, i]) for i in range(3)], 1)
        self.p = np.stack([ndimage.gaussian_filter1d(self.p[:, i], 1.2, mode='nearest') for i in range(3)], 1)
        self.p[0], self.p[-1] = q[0], q[-1]
        self.t = unit(np.gradient(self.p, axis=0))
        u = np.array(up, float)
        u = unit(u - self.t[0] * (u @ self.t[0]))
        U = [u]
        for i in range(1, n):                                             # parallel transport
            u = U[-1] - self.t[i] * (U[-1] @ self.t[i])
            U.append(unit(u))
        self.b = np.array(U)
        self.s = np.linspace(0, 1, n)

    def __call__(self, u):
        """point, tangent, up, side at u"""
        u = np.clip(np.asarray(u, float), 0, 1)
        f = lambda A: np.stack([np.interp(u, self.s, A[:, i]) for i in range(3)], -1)
        t = unit(f(self.t))
        b = f(self.b)
        b = unit(b - t * (b * t).sum(-1, keepdims=True))
        return f(self.p), t, b, np.cross(b, t)


def tube(path, rad, sec=None):
    """Closed tube along a Path. rad: [(u, half height, half width)]; v runs once round, v = 0 on the 'up' side.
    sec(u, a, r1, r2) -> (height, width) offsets: other cross-sections."""
    f = table(rad)

    def fn(u, v):
        p, t, b, s = path(u)
        a = 2 * np.pi * np.asarray(v, float)
        r1, r2 = f(u)
        h, w = sec(np.asarray(u, float), a, r1, r2) if sec else (r1 * np.cos(a), r2 * np.sin(a))
        return p + b * h[..., None] + s * w[..., None]
    return fn


def curve(pts, n):
    """n points along a smooth line through pts."""
    return Path(np.array(pts, float), n=300)(np.linspace(0, 1, n))[0]


def stalk(m, at, name, C, R, w, sides=3, us=None, v0=0., tip=True, up=(0, 1, 0), vs=(0., 1.), soft=0., flip=False):
    """A round stem through the points C (k, 3) with radii R (k), or (k, 2) for a flat one
    (height along `up`, half width): few vertices, no seam (its picture has to be the same all round).
    The last point is a single tip. w: weights per ring (k, 4); soft: how much the light treats it as part of a tuft instead
    of a stick; flip: puts the mirrored stem on the other side."""
    C, R = np.asarray(C, float), np.asarray(R, float)
    k = len(C)
    if R.ndim == 1:
        R = np.stack([R, R], 1)
    T = unit(np.gradient(C, axis=0))
    a = np.array(up, float)
    if abs(T[0] @ unit(a)) > .95:
        a = np.array([1., .1, .2])
    e1 = unit(a - T[0] * (a @ T[0]))
    t = np.arange(sides) * 2 * np.pi / sides
    P, N, U, V, W = [], [], [], [], []
    q, a = np.arange(sides), sides // 2
    va = .5 - .5 * np.where(q <= a, q / a, (sides - q) / (sides - a))     # the picture runs once across and back again, on no side does it stand still
    us = np.linspace(0, 1, k) if us is None else np.asarray(us, float)
    for i in range(k - (1 if tip else 0)):
        e1 = unit(e1 - T[i] * (e1 @ T[i])); e2 = np.cross(T[i], e1)
        c_, s_ = np.cos(t)[:, None], np.sin(t)[:, None]
        d = unit(e1 * c_ * R[i, 1] + e2 * s_ * R[i, 0] + 1e-12)
        slope = (R[min(i + 1, k - 1)].mean() - R[max(i - 1, 0)].mean()) / max(np.linalg.norm(C[min(i + 1, k - 1)] - C[max(i - 1, 0)]), 1e-9)
        P.append(C[i] + e1 * c_ * R[i, 0] + e2 * s_ * R[i, 1]); N.append(unit(d - T[i] * (slope - soft))); U += [us[i]] * sides
        V += list(vs[0] + (vs[1] - vs[0]) * np.mod(v0 + va, 1)); W += [w[i]] * sides
    I, q = [], np.arange(sides)
    p = (q + 1) % sides
    n = len(P)
    for i in range(n - 1):
        I += [np.stack([i * sides + q, i * sides + p, (i + 1) * sides + p], 1), np.stack([i * sides + q, (i + 1) * sides + p, (i + 1) * sides + q], 1)]
    if tip:
        P.append(C[-1][None]); N.append(T[-1][None]); U.append(us[-1]); V.append((vs[0] + vs[1]) / 2); W.append(w[-1])
        I.append(np.stack([(n - 1) * sides + q, (n - 1) * sides + p, 0 * q + n * sides], 1))
    P, N, I = np.concatenate(P), np.concatenate(N), np.concatenate(I)
    f = (np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]) * N[I].sum(1)).sum(1) < 0
    I[f] = I[f][:, ::-1]
    if flip:
        P, N, I = P * FLIP, N * FLIP, I[:, ::-1]
    m.add(P, N, at.uv(name, np.array(U), np.array(V)), np.array(W, float), I, False)


def close_v(P, N, u, v):
    """Vertex clean-up for tubes: v = 0 and v = 1 are the same line."""
    P, N = P.copy(), N.copy()
    a, b = np.flatnonzero(v <= 1e-9), np.flatnonzero(v >= 1 - 1e-9)
    if len(a) == len(b):
        a, b = a[np.argsort(u[a], kind='stable')], b[np.argsort(u[b], kind='stable')]
        P[b] = P[a]; N[a] = N[b] = unit(N[a] + N[b])
    return P, N


def cones(m, at, name, base, tip, r, seg=4, both=False, w=None, bend=None, flat=1., side=None, rings=1):
    """Teeth and spines: thin cones from base to tip (n, 3), radius r (n). flat < 1 squeezes them across `side` (n, 3); bend (n, 3): offset of the
    middle, for curved ones. They share the small rectangle `name` (u along, v round)."""
    base, tip = np.asarray(base, float), np.asarray(tip, float)
    n = len(base)
    r = np.broadcast_to(np.asarray(r, float), n)
    d = unit(tip - base)
    a = np.array([0, 1., 0]) if side is None else np.asarray(side, float)
    a = np.broadcast_to(a, d.shape)
    e1 = np.cross(d, a)
    bad = np.linalg.norm(e1, axis=1) < 1e-3
    e1[bad] = np.cross(d[bad], [1., 0, 0])
    e1 = unit(e1); e2 = np.cross(d, e1)
    t = np.arange(seg) * 2 * np.pi / seg
    P, N, U, V, I = [], [], [], [], []
    k0 = 0
    ks = np.linspace(0, 1, rings + 1)[:-1]
    for i in range(n):
        ring = e1[i] * np.cos(t)[:, None] + e2[i] * np.sin(t)[:, None] * flat
        nr = unit(e1[i] * np.cos(t)[:, None] * flat + e2[i] * np.sin(t)[:, None])
        for j, k in enumerate(ks):
            c = base[i] + (tip[i] - base[i]) * k + (0 if bend is None else np.asarray(bend[i]) * 4 * k * (1 - k))
            P.append(c + ring * r[i] * (1 - k) ** .8); N.append(unit(nr + d[i] * .25)); U += [k] * seg; V += list(t / (2 * np.pi) * .9 + .05)
        P.append(tip[i][None]); N.append(d[i][None]); U.append(1); V.append(.5)
        q, p = np.arange(seg), (np.arange(seg) + 1) % seg
        for j in range(rings - 1):
            a0, b0 = k0 + j * seg, k0 + (j + 1) * seg
            I += [np.stack([a0 + q, a0 + p, b0 + p], 1), np.stack([a0 + q, b0 + p, b0 + q], 1)]
        a0 = k0 + (rings - 1) * seg
        I.append(np.stack([a0 + q, a0 + p, 0 * q + k0 + rings * seg], 1))
        k0 += rings * seg + 1
    P, N, U, V, I = np.concatenate(P), np.concatenate(N), np.array(U, float), np.array(V, float), np.concatenate(I)
    r_ = w(P, U, V) if w else (0, 0, 0)
    C = np.stack([np.broadcast_to(np.asarray(k, float), U.shape) for k in tuple(r_) + (0,) * (4 - len(r_))], 1)
    g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    f = (g * N[I].sum(1)).sum(1) < 0
    I[f] = I[f][:, ::-1]
    uv = at.uv(name, U, V)
    m.add(P, N, uv, C, I, False)
    if both:
        m.add(P * FLIP, N * FLIP, uv, C, I[:, ::-1], False)


def domes(m, at, name, P, N, r, h, seg=6, both=False, w=None, sink=.15):
    """Small round knobs on a skin: P, N (n, 3) foot and direction, r radius, h height. They share the rectangle `name` (u, v across the knob)."""
    P, N = np.asarray(P, float), unit(np.asarray(N, float))
    n = len(P)
    r, h = (np.broadcast_to(np.asarray(q, float), n) for q in (r, h))
    e1 = np.cross(N, [0, 1., .01]); e1 = unit(e1); e2 = np.cross(N, e1)
    t = np.arange(seg) * 2 * np.pi / seg
    c, s_ = np.cos(t), np.sin(t)
    q = np.arange(seg); p = (q + 1) % seg
    I0 = np.concatenate([np.stack([q, p, seg + p], 1), np.stack([q, seg + p, seg + q], 1), np.stack([seg + q, seg + p, 0 * q + 2 * seg], 1)])
    A, B, U, V, I = [], [], [], [], []
    for i in range(n):
        d = e1[i] * c[:, None] + e2[i] * s_[:, None]
        A += [P[i] + d * r[i] - N[i] * h[i] * sink, P[i] + d * r[i] * .62 + N[i] * h[i] * .72, (P[i] + N[i] * h[i])[None]]
        B += [unit(d * .10 + N[i]), unit(d * .62 + N[i]), N[i][None]]     # its foot is lit like the skin round it
        U += list(.5 + .47 * c) + list(.5 + .29 * c) + [.5]; V += list(.5 + .47 * s_) + list(.5 + .29 * s_) + [.5]
        I.append(I0 + i * (2 * seg + 1))
    A, B, U, V, I = np.concatenate(A), np.concatenate(B), np.array(U), np.array(V), np.concatenate(I)
    k = w(A, U, V) if w else (0, 0, 0)
    C = np.stack([np.broadcast_to(np.asarray(j, float), U.shape) for j in tuple(k) + (0,) * (4 - len(k))], 1)
    f = (np.cross(A[I[:, 1]] - A[I[:, 0]], A[I[:, 2]] - A[I[:, 0]]) * B[I].sum(1)).sum(1) < 0
    I[f] = I[f][:, ::-1]
    uv = at.uv(name, U, V)
    m.add(A, B, uv, C, I, False)
    if both:
        m.add(A * FLIP, B * FLIP, uv, C, I[:, ::-1], False)


def flat_rect(at, name, rect, paint):
    """A small rectangle without a surface of its own (teeth, spines): paint(u, v) -> rgb, rough. Its normal map is flat."""
    at.rect[name] = rect
    u, v = at.grid(name)
    rgb, rough = paint(u, v)
    at.put(name, np.clip(rgb, 0, 1), 1., rough, 0., 1., nhi=np.dstack([u * 0, u * 0, u * 0 + 1]))
    at.flat = getattr(at, 'flat', []) + [name]


def finish(name, lods, at, path, bake=None, blend=False, cutoff=None, anchors=(), emissive=1., info=None, **k):
    """Bakes, writes the raw GLB and the notes that build.mjs puts into the licence record. anchors: [(name, point)]."""
    at.bake(bake or lods[0][1])
    for r in getattr(at, 'flat', []):
        x, y, w, h = (q * at.s for q in at.rect[r])
        at.tn[y:y + h, x:x + w] = [0, 0, 1]
    for r, still in getattr(at, 'calm', []):
        x, y, w, h = (q * at.s for q in at.rect[r])
        at.tn[y:y + h, x:x + w][still] = [0, 0, 1]
    for r, n in getattr(at, 'over', {}).items():
        x, y, w, h = (q * at.s for q in at.rect[r])
        at.tn[y:y + h, x:x + w] = n
    tex = at.textures(**k)
    if not blend and not cutoff:
        tex['color'] = tex['color'].convert('RGB')
    write_glb(path, list(lods) + [(n, p) for n, p in anchors], tex, material=name, blend=blend, cutoff=cutoff, emissive=emissive)
    if os.environ.get('DUMP'):
        os.makedirs(f'{RAW}/work', exist_ok=True)
        for q, im in tex.items():
            im.save(f'{RAW}/work/{name}_{q}.png')
    if info is not None:
        with open(path[:-4] + '.json', 'w') as f:
            json.dump(info, f, indent=1)
    return [m.tris() for _, m in lods]
