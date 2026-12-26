"""Hard-surface modelling with distance functions: shapes are combined as numbers, turned into a mesh (surface nets), thinned, and unfolded
into box-projected charts for the shared bake. All lengths in metres; a shape is a function of points (n, 3) that returns its distance."""
import json, os, subprocess
import numpy as np
from geom import Part, unit
import geom

F4 = np.float32
_l = lambda v: np.sqrt(np.einsum('...i,...i->...', v, v))


# ---------------------------------------------------------------- shapes


def sphere(c, r): c = F4(c); return lambda P: _l(P - c) - F4(r)


def box(c, half, r=0.):
    c, h = F4(c), F4(half) - F4(r); return lambda P: (lambda q: _l(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - F4(r))(np.abs(P - c) - h)


def frame(o, x=None, y=None, z=None):
    """rotation matrix (columns = axes) from two given directions"""
    if z is None and x is not None and y is not None: x = unit(np.array(x, float)); y = np.array(y, float); y = unit(y - x * (x @ y)); z = np.cross(x, y)
    elif y is None and x is not None: z = unit(np.array(z, float)); x = np.array(x, float); x = unit(x - z * (x @ z)); y = np.cross(z, x)
    else: z = unit(np.array(z, float)); y = np.array(y, float); y = unit(y - z * (y @ z)); x = np.cross(y, z)
    return np.stack([x, y, z], 1)


def at(o, R, f):
    """shape f placed with its origin at o and its axes along the columns of R"""
    o, R = F4(o), F4(R); return lambda P: f((P - o) @ R)


def poly2(q, pts):
    """signed distance of 2D points to a closed polygon"""
    v = F4(pts); d = np.full(len(q), 9e9, F4); s = np.ones(len(q), F4); n = len(v)
    for i in range(n):
        a, b = v[i], v[i - 1]; e = b - a; w = q - a; t = np.clip((w @ e) / F4(e @ e + 1e-12), 0, 1); r = w - t[:, None] * e; d = np.minimum(d, np.einsum('ni,ni->n', r, r)); c1, c2, c3 = q[:, 1] >= a[1], q[:, 1] < b[1], e[0] * w[:, 1] > e[1] * w[:, 0]; s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)


def revolve(pts, r=0.):
    """solid of revolution about the local Z axis from a closed (radius, z) polygon; r rounds the edges"""
    p = np.array(pts, float); return lambda P: poly2(np.stack([np.hypot(P[:, 0], P[:, 1]), P[:, 2]], 1), p) - F4(r)


def prism(pts, z0, z1, r=0.):
    """polygon in local XY between two heights; r rounds all edges outward"""
    p = np.array(pts, float); m, h = F4((z0 + z1) / 2), F4((z1 - z0) / 2 - r); return lambda P: (lambda a, b: np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - F4(r))(poly2(P[:, :2], p), np.abs(P[:, 2] - m) - h)


def cyl(a, b, ra, r=0., rb=None):
    """cylinder (or cone) from a to b with rounded rims"""
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b - a); rb = ra if rb is None else rb; z = (b - a) / L; x = unit(np.cross(z, [0, 1, 0] if abs(z[1]) < .9 else [1, 0, 0])); return at(a, frame(a, x=x, z=z), revolve([(0, r), (ra - r, r), (rb - r, L - r), (0, L - r)], r) if r else revolve([(0, 0), (ra, 0), (rb, L), (0, L)]))


def capsule(a, b, ra, rb=None):
    a, b = F4(a), F4(b); e = b - a; k = F4(1 / (e @ e)); rb = ra if rb is None else rb; return lambda P: (lambda t: _l(P - a - t[:, None] * e) - (F4(ra) + F4(rb - ra) * t))(np.clip((P - a) @ e * k, 0, 1))


def torus(c, axis, R, r):
    c, n = F4(c), F4(unit(np.array(axis, float))); return lambda P: (lambda q, h: np.hypot(_l(q - h[:, None] * n) - F4(R), h) - F4(r))(P - c, (P - c) @ n)


def pipe(way, r, n=40):
    """round tube along a smooth curve through the points"""
    W = curve(way, n); f = [capsule(W[i], W[i + 1], r) for i in range(n - 1)]; return lambda P: np.minimum.reduce([g(P) for g in f])


def curve(way, n=40):
    from scipy.interpolate import splprep, splev
    way = np.array(way, float); k = min(3, len(way) - 1); tck, u = splprep(way.T, s=0, k=k); t = np.linspace(0, 1, 400); Q = np.array(splev(t, tck)).T; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); return np.stack([np.interp(np.linspace(0, L[-1], n), L, Q[:, i]) for i in range(3)], 1)


def join(*f, k=0.):
    """union; k = radius of the fillet between them"""
    if not k: return lambda P: np.minimum.reduce([g(P) for g in f])
    def g(P):
        d = f[0](P)
        for h in f[1:]: e = h(P); t = np.clip(.5 + .5 * (e - d) / F4(k), 0, 1); d = e * (1 - t) + d * t - F4(k) * t * (1 - t)
        return d
    return g


def cutout(a, *b, k=0.):
    """a without b; k = rounding of the cut's edge"""
    def g(P):
        d = a(P)
        for h in b:
            e = -h(P)
            if k: t = np.clip(.5 + .5 * (d - e) / F4(k), 0, 1); d = e * (1 - t) + d * t + F4(k) * t * (1 - t)
            else: d = np.maximum(d, e)
        return d
    return g


both = lambda *f: lambda P: np.maximum.reduce([g(P) for g in f])
grow = lambda f, r: lambda P: f(P) - F4(r)
mirror = lambda f, ax=0: lambda P: f(P * F4([1 - 2 * (i == ax) for i in range(3)]))
either = lambda f, ax=0: lambda P: f(np.where(np.arange(3) == ax, np.abs(P), P).astype(F4))               # the shape and its mirror image


# ---------------------------------------------------------------- shape -> mesh


def grid_values(f, lo, hi, h, slack=1.6):
    """distances on a grid, evaluated only in blocks that can touch the surface"""
    lo, hi = np.array(lo, float), np.array(hi, float); B = 8; nb = np.ceil((hi - lo) / (h * B)).astype(int); n = nb * B + 1; V = np.empty(n, F4); c = np.stack(np.meshgrid(*[(np.arange(k) + .5) * h * B for k in nb], indexing='ij'), -1).reshape(-1, 3) + lo; d = f(c.astype(F4)); act = np.abs(d) < h * B * .5 * 3 ** .5 * slack + 1e-4; ix = np.stack(np.unravel_index(np.arange(len(c)), nb), 1); far = np.where(d > 0, F4(1), F4(-1)).reshape(nb); V[:-1, :-1, :-1] = far.repeat(B, 0).repeat(B, 1).repeat(B, 2); V[-1], V[:, -1], V[:, :, -1] = V[-2], V[:, -2], V[:, :, -2]
    o = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing='ij'), -1).reshape(-1, 3)
    for s in range(0, act.sum(), 1200): q = (ix[act][s:s + 1200, None] * B + o[None]).reshape(-1, 3); V[tuple(q.T)] = f((q * h + lo).astype(F4))
    return V, lo


def mesh(f, lo, hi, h=.001, snap=2):
    """surface nets with the vertices pulled onto the exact surface: (vertices, triangles, normals)"""
    V, lo = grid_values(f, lo, hi, h); S = V < 0; n = np.array(V.shape) - 1; C = np.stack([S[i:n[0] + i, j:n[1] + j, k:n[2] + k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]); m = C.any(0) & ~C.all(0); cell = np.stack(np.where(m), 1); D = np.stack([V[cell[:, 0] + i, cell[:, 1] + j, cell[:, 2] + k] for i in (0, 1) for j in (0, 1) for k in (0, 1)], 1); O = np.array([(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)], float); E = [(a, b) for a in range(8) for b in range(a + 1, 8) if np.abs(O[a] - O[b]).sum() == 1]; acc, cnt = np.zeros((len(cell), 3)), np.zeros(len(cell))
    for a, b in E: q = (D[:, a] < 0) != (D[:, b] < 0); t = D[q, a] / (D[q, a] - D[q, b]); acc[q] += O[a] + (O[b] - O[a]) * t[:, None]; cnt[q] += 1
    P = (cell + acc / cnt[:, None]) * h + lo; idx = np.full(n, -1); idx[tuple(cell.T)] = np.arange(len(cell)); F = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; a = np.moveaxis(S, (ax, u, v), (0, 1, 2)); I = np.moveaxis(idx, (ax, u, v), (0, 1, 2)); e = a[:-1, 1:-1, 1:-1] != a[1:, 1:-1, 1:-1]; i, j, k = np.where(e); q = np.stack([I[i, j, k], I[i, j + 1, k], I[i, j + 1, k + 1], I[i, j, k + 1]], 1); w = a[:-1, 1:-1, 1:-1][e]; q[~w] = q[~w][:, ::-1]; F.append(q[:, [0, 1, 2]]); F.append(q[:, [0, 2, 3]])
    F = np.concatenate(F); F = F[(F >= 0).all(1)]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    for _ in range(snap): N = normal(f, P, h * .35); d = f(P.astype(F4)); P = P - N * np.clip(d, -h, h)[:, None]
    return P, F, normal(f, P, h * .5)


def normal(f, P, e):
    G = np.stack([f((P + np.eye(3)[i] * e).astype(F4)) - f((P - np.eye(3)[i] * e).astype(F4)) for i in range(3)], 1).astype(float); return unit(G)


def thin(P, F, N, target, tag='solid', wn=.35, err=1.):
    """meshoptimizer: fewer triangles, normals taken into account"""
    t = os.environ.get('ABYSS_RAW', '/tmp/claude-0/s/533474443866/scratchpad/ab/raw') + f'/characters/tmp/thin_{tag}'; p, a, i = P.astype('f4').tobytes(), N.astype('f4').tobytes(), F.astype('u4').tobytes(); open(t + '.bin', 'wb').write(p + a + i); json.dump(dict(groups=[dict(name=tag, nv=len(P), ni=F.size, na=3, w=[wn] * 3, pos=0, att=len(p), idx=len(p) + len(a), lock=None, targets=[target], flags=['RegularizeLight'])]), open(t + '.json', 'w'))
    o = subprocess.run(['node', os.path.dirname(os.path.abspath(__file__)) + '/lod.mjs', t + '.json', t + '.bin', t + '.out'], capture_output=True, text=True)
    if o.returncode: raise RuntimeError(o.stderr)
    F = np.fromfile(t + '.out', 'u4').reshape(-1, 3).astype(int); u, inv = np.unique(F, return_inverse=True); [os.remove(t + e) for e in ('.bin', '.json', '.out')]; return P[u], inv.reshape(-1, 3), N[u]


# ---------------------------------------------------------------- unfolding


AX = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float)
UVAX = [((0, 0, -1), (0, 1, 0)), ((0, 0, 1), (0, 1, 0)), ((1, 0, 0), (0, 0, -1)), ((1, 0, 0), (0, 0, 1)), ((1, 0, 0), (0, 1, 0)), ((-1, 0, 0), (0, 1, 0))]


def box_charts(P, F, R=np.eye(3), small=.00025, rounds=8, sharp=None):
    """labels and planar UVs (metres) by the main direction of every triangle; scraps join their neighbours"""
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); A = np.linalg.norm(n, axis=1) / 2; n = unit(n) @ R; lab = (n @ AX.T).argmax(1); e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); own = np.tile(np.arange(len(F)), 3); o = np.lexsort(e.T); e, own = e[o], own[o]; same = (e[1:] == e[:-1]).all(1); a, b = own[:-1][same], own[1:][same]; le = np.linalg.norm(P[e[1:][same][:, 0]] - P[e[1:][same][:, 1]], axis=1)
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    for _ in range(rounds):                                                                                # smooth the borders
        s = (n @ AX.T) * 1.; v = np.zeros((len(F), 6)); np.add.at(v, (a, lab[b]), le); np.add.at(v, (b, lab[a]), le); v /= np.maximum(v.sum(1, keepdims=True), 1e-12); lab = (s + .55 * v).argmax(1)
    for _ in range(12):                                                                                    # give scraps away
        k = lab[a] == lab[b]; c = connected_components(coo_matrix((np.ones(k.sum()), (a[k], b[k])), (len(F),) * 2), False)[1]; ar = np.bincount(c, A); bad = ar < small
        if not bad.any(): break
        x = ~k; w = np.zeros((len(ar), 6)); np.add.at(w, (c[a[x]], lab[b[x]]), le[x]); np.add.at(w, (c[b[x]], lab[a[x]]), le[x]); m = np.stack([np.bincount(c, A * (n @ q), len(ar)) for q in AX], 1) / ar[:, None]; t = np.where(w > 0, w / np.maximum(w.sum(1, keepdims=True), 1e-9) + .6 * m, -9); new = t.argmax(1); ch = bad & (w.sum(1) > 0) & (t.max(1) > -.45); sel = ch[c]
        if not sel.any(): break
        lab = np.where(sel, new[c], lab)
    Q = P @ R; UV = np.zeros((len(F), 3, 2))
    for i, (u, v) in enumerate(UVAX): s = lab == i; UV[s, :, 0], UV[s, :, 1] = Q[F[s]] @ np.array(u, float), Q[F[s]] @ np.array(v, float)
    k = lab[a] == lab[b]; c = connected_components(coo_matrix((np.ones(k.sum()), (a[k], b[k])), (len(F),) * 2), False)[1]; return lab, UV, c


def part(name, f, lo, hi, W, h=.001, keep=24000, R=np.eye(3), small=.00006, wn=.35, dens=1.):
    """distance function -> Part with unfolded UVs; W: weights for one vertex (rigid) or a function of points"""
    old = os.environ.get('ABYSS_RAW', '/tmp/claude-0/s/533474443866/scratchpad/ab/raw') + f'/characters/sim/solid_{name}.npz'
    if os.environ.get('SOLID_CACHE') and os.path.exists(old): z = np.load(old); P, F, N = z['P'], z['F'], z['N']                                                    # only for quick looks while shading
    else: P, F, N = mesh(f, lo, hi, h); P, F, N = thin(P, F, N, keep, name, wn) if len(F) > keep else (P, F, N); np.savez(old, P=P, F=F, N=N)
    lab, UV, c = box_charts(P, F, R, small); p = Part(name, P, F, UV, W(P) if callable(W) else np.tile(W, (len(P), 1)), N=N); p.charts = UV * 1.; p.iso = c; p.dens = dens; return p


def spread(p, ppm):
    """charts at ppm texels per metre, pushed apart so that they never touch"""
    p.charts = p.UV * ppm + (p.iso * 7000.)[:, None, None]; return p
