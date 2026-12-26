"""Mesh helpers: skinned triangle parts with per-corner UVs, exact plane cuts, hems and cuffs, ray-cast occlusion."""
import numpy as np

unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)


def triangulate(faces, uvs, P):
    """polygons -> (F, corner index pairs), quads split along the shorter diagonal"""
    F, T, src = [], [], []
    for i, (f, t) in enumerate(zip(faces, uvs)):
        if len(f) == 4 and np.sum((P[f[0]] - P[f[2]]) ** 2) > np.sum((P[f[1]] - P[f[3]]) ** 2): k = ((1, 2, 3), (1, 3, 0))
        else: k = [(0, j, j + 1) for j in range(1, len(f) - 1)]
        for a in k: F.append([f[x] for x in a]); T.append([t[x] for x in a]); src.append(i)
    return np.array(F), np.array(T), np.array(src)


def normals(P, F):
    n = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]); o = np.zeros_like(P)
    a = [unit(P[F[:, (k + 1) % 3]] - P[F[:, k]]) for k in range(3)]; nn = unit(n)
    for k in range(3):                                                                                     # angle weighted
        w = np.arccos(np.clip((a[k] * -a[(k + 2) % 3]).sum(1), -1, 1)); np.add.at(o, F[:, k], nn * w[:, None])
    return unit(o)


class Part:
    """P (n,3) metres in the rest pose, F (m,3), UV (m,3,2) source texture coordinates (v up), W (n,bones), reg (m) small region label, name -> shader"""
    def __init__(s, name, P, F, UV, W, reg=None, N=None):
        s.name, s.P, s.F, s.UV, s.W = name, np.asarray(P, float), np.asarray(F, int), np.asarray(UV, float), np.asarray(W, float)
        s.reg = np.zeros(len(s.F), int) if reg is None else np.asarray(reg, int); s.N = N; s.dens = 1.; s.lodw = 1.

    def copy(s, **k):
        o = Part(s.name, s.P.copy(), s.F.copy(), s.UV.copy(), s.W.copy(), s.reg.copy(), None if s.N is None else s.N.copy()); o.dens, o.lodw = s.dens, s.lodw; o.__dict__.update(k); return o

    def nrm(s):
        if s.N is None: s.N = normals(s.P, s.F)
        return s.N

    def keep(s, fmask):
        """keep some faces, drop unused vertices"""
        N = s.nrm(); F = s.F[fmask]; u, inv = np.unique(F, return_inverse=True); o = s.copy(); o.P, o.F, o.UV, o.W, o.reg, o.N = s.P[u], inv.reshape(-1, 3), s.UV[fmask], s.W[u], s.reg[fmask], N[u]; o.kept = u; return o

    def clip(s, d, faces=None):
        """cut away everything where the per-vertex value d > 0 (only on the faces in the mask), splitting triangles exactly"""
        faces = np.ones(len(s.F), bool) if faces is None else faces; P, W, N = list(s.P), list(s.W), list(s.nrm()); F, UV, R = [], [], []; edge = {}
        for i, f in enumerate(s.F):
            uv = s.UV[i]; sd = d[f]
            if not faces[i] or (sd <= 0).all(): F.append(f); UV.append(uv); R.append(s.reg[i]); continue
            if (sd > 0).all(): continue
            poly = []
            for k in range(3):
                a, b = k, (k + 1) % 3
                if sd[a] <= 0: poly.append((f[a], uv[a]))
                if (sd[a] <= 0) != (sd[b] <= 0):
                    t = sd[a] / (sd[a] - sd[b]); key = (min(f[a], f[b]), max(f[a], f[b]))
                    if key not in edge: edge[key] = len(P); P.append(s.P[f[a]] * (1 - t) + s.P[f[b]] * t); W.append(s.W[f[a]] * (1 - t) + s.W[f[b]] * t); N.append(unit(s.nrm()[f[a]] * (1 - t) + s.nrm()[f[b]] * t))
                    poly.append((edge[key], uv[a] * (1 - t) + uv[b] * t))
            for k in range(1, len(poly) - 1):
                q = (poly[0], poly[k], poly[k + 1]); g = [x[0] for x in q]
                if len(set(g)) == 3: F.append(g); UV.append([x[1] for x in q]); R.append(s.reg[i])
        o = s.copy(); o.P, o.W, o.N, o.F, o.UV, o.reg = np.array(P), np.array(W), np.array(N), np.array(F), np.array(UV), np.array(R); o = o.keep(np.ones(len(o.F), bool)); return o


def merge(parts, name=None):
    n = 0; F = []
    for p in parts: F.append(p.F + n); n += len(p.P)
    return Part(name or parts[0].name, np.concatenate([p.P for p in parts]), np.concatenate(F), np.concatenate([p.UV for p in parts]), np.concatenate([p.W for p in parts]), np.concatenate([p.reg for p in parts]), np.concatenate([p.nrm() for p in parts]))


def loops(F):
    """ordered boundary loops (vertex index arrays), oriented like the faces"""
    e = {}
    for f in F:
        for k in range(3): e[(f[k], f[(k + 1) % 3])] = e.get((f[k], f[(k + 1) % 3]), 0) + 1
    nxt = {}
    for (a, b) in e:
        if (b, a) not in e: nxt.setdefault(a, []).append(b)
    out = []
    while nxt:
        a = next(iter(nxt)); l = [a]
        while True:
            c = nxt.get(l[-1])
            if not c: break
            b = c.pop()
            if not c: del nxt[l[-1]]
            if b == l[0]: break
            l.append(b)
        if len(l) > 2: out.append(np.array(l))
    return out


def fill_holes(p, most=8):
    """close tiny openings (missing faces) in a garment mesh"""
    F, UV = list(p.F), list(p.UV); lk = {}
    for f, u in zip(p.F, p.UV):
        for a, b in zip(f, u): lk[a] = b
    for l in loops(p.F):
        if len(l) <= most:
            for i in range(1, len(l) - 1): F.append([l[0], l[i + 1], l[i]]); UV.append([lk[l[0]], lk[l[i + 1]], lk[l[i]]])
    q = p.copy(); q.F, q.UV = np.array(F), np.array(UV); q.reg = np.zeros(len(F), int); q.N = None; return q


def resample_loop(P, n):
    """n points evenly spaced on a closed polyline; returns (points, segment index, fraction)"""
    Q = np.concatenate([P, P[:1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); t = np.arange(n) / n * s[-1]; i = np.clip(np.searchsorted(s, t, 'right') - 1, 0, len(P) - 1); f = (t - s[i]) / np.maximum(s[i + 1] - s[i], 1e-9)
    return Q[i] * (1 - f)[:, None] + Q[i + 1] * f[:, None], i, f


def band(name, P, W, axis, profile, reg=0, uvscale=1., noise=None, n=None, flip=False):
    """sweep a profile [(along axis, outward), ...] (metres) around a closed loop P: cuffs, hems, waistbands, soles.
    axis: unit vector 'along'. Outward is away from the loop's centre line. noise(theta, j) -> (along, out) extra offsets."""
    if n: P, i, f = resample_loop(P, n); W = W[i] * (1 - f)[:, None] + W[(i + 1) % len(W)] * f[:, None]
    c = P.mean(0); r = P - c; r = r - axis * (r @ axis)[:, None]; T = np.roll(P, -1, 0) - np.roll(P, 1, 0); o = unit(np.cross(T, axis)); o *= np.sign((o * r).sum(1).mean()); o = unit(o + np.roll(o, 1, 0) + np.roll(o, -1, 0))
    m, k = len(P), len(profile); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([P, P[:1]]), axis=0), axis=1))]); th = L[:-1] / L[-1] * 2 * np.pi
    V, pl = [], np.concatenate([[0], np.cumsum([np.hypot(profile[j + 1][0] - profile[j][0], profile[j + 1][1] - profile[j][1]) for j in range(k - 1)])])
    for j, (a, b) in enumerate(profile):
        da, db = noise(th, j) if noise else (0, 0); V.append(P + axis * np.reshape(a + da, (-1, 1)) + o * np.reshape(b + db, (-1, 1)))
    F, UV = [], []; ix = lambda i, j: (i % m) + j * m; uv = lambda i, j: (L[i] * uvscale, pl[j] * uvscale)
    for j in range(k - 1):
        for i in range(m):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            for t in ((0, 1, 2), (0, 2, 3)): F.append([ix(*q[x]) for x in t]); UV.append([uv(*q[x]) for x in t])
    p = Part(name, np.concatenate(V), F, UV, np.tile(W, (k, 1)), np.full(len(F), reg))
    c2 = p.P[p.F].mean(1); nn = np.cross(p.P[p.F[:, 1]] - p.P[p.F[:, 0]], p.P[p.F[:, 2]] - p.P[p.F[:, 0]]); j = len(p.F) // 2 // m // 2 * 2 * m
    jm = max(range(k - 1), key=lambda j: profile[j][1] + profile[j + 1][1]); s = slice(jm * 2 * m, (jm + 1) * 2 * m); q = c2[s] - c; q = q - axis * (q @ axis)[:, None]
    if ((nn[s] * q).sum() < 0) != flip: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]
    p.N = None; return p


def subdivide(p, it=1, smooth=False):
    """split every triangle in four (midpoints); UV and weights interpolated"""
    for _ in range(it):
        P, W, F, UV, R, e = list(p.P), list(p.W), [], [], [], {}
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in e: e[k] = len(P); P.append((p.P[a] + p.P[b]) / 2); W.append((p.W[a] + p.W[b]) / 2)
            return e[k]
        for i, f in enumerate(p.F):
            m = [mid(f[k], f[(k + 1) % 3]) for k in range(3)]; u = p.UV[i]; mu = [(u[k] + u[(k + 1) % 3]) / 2 for k in range(3)]
            for k in range(3): F.append([f[k], m[k], m[k - 1]]); UV.append([u[k], mu[k], mu[k - 1]]); R.append(p.reg[i])
            F.append(m); UV.append(mu); R.append(p.reg[i])
        q = p.copy(); q.P, q.W, q.F, q.UV, q.reg, q.N = np.array(P), np.array(W), np.array(F), np.array(UV), np.array(R), None; p = q
    return p


def smooth_verts(P, F, it=1, k=.5, lock=None):
    """Laplacian smoothing"""
    import scipy.sparse as sp
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); n = len(P); A = sp.coo_matrix((np.ones(len(e) * 2), (np.concatenate([e[:, 0], e[:, 1]]), np.concatenate([e[:, 1], e[:, 0]]))), (n, n)).tocsr(); A.data[:] = 1; d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    P = P.copy()
    for _ in range(it):
        Q = A @ P / d[:, None]; Q = P + (Q - P) * k
        if lock is not None: Q[lock] = P[lock]
        P = Q
    return P


def bvh(parts):
    """mathutils BVH over several parts (needs bpy)"""
    import bpy  # noqa: F401  (mathutils comes with it)
    from mathutils.bvhtree import BVHTree
    V, F, n = [], [], 0
    for p in parts: V += p.P.tolist(); F += (p.F + n).tolist(); n += len(p.P)
    return BVHTree.FromPolygons(V, F, all_triangles=True)


def hemisphere(n):
    """cosine weighted directions around +Z"""
    i = np.arange(n) + .5; r = np.sqrt(i / n); a = np.pi * (1 + 5 ** .5) * i; return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - i / n)], 1)


def occlusion(tree, P, N, rays=48, dist=.35, bias=.0015):
    """open fraction 0..1 per point: how many cosine-weighted rays leave without a hit within dist (with soft falloff)"""
    H = hemisphere(rays); out = np.zeros(len(P)); up = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); T = unit(np.cross(up, N)); B = np.cross(N, T); O = P + N * bias
    for i in range(len(P)):
        D = H @ np.stack([T[i], B[i], N[i]]); s = 0.; o = O[i]
        for d in D:
            h = tree.ray_cast(o, d, dist)[3]
            s += 1. if h is None else (h / dist) ** 1.5 * .6
        out[i] = s / rays
    return out


def chart_ids(F, UV):
    """connected components of faces that share an edge with the same UVs"""
    n = len(F); k = np.round(UV * 1e5).astype(np.int64); par = np.arange(n)
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    e = {}
    for i in range(n):
        for a in range(3):
            b = (a + 1) % 3; p, q = (F[i, a], k[i, a, 0], k[i, a, 1]), (F[i, b], k[i, b, 0], k[i, b, 1]); key = (p, q) if p < q else (q, p)
            if key in e: par[find(i)] = find(e[key])
            else: e[key] = i
    r = np.array([find(i) for i in range(n)]); return np.unique(r, return_inverse=True)[1]


def metric_charts(p, ppm):
    """scale every source-UV island to `ppm` texels per metre; parts with thread coordinates (UV columns 3 and 4, see weave) are laid out along them"""
    u = p.UV[..., -2:]; ch = chart_ids(p.F, u); A = u.copy(); x = p.P[p.F]; area = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); ua = np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1]))
    for c in range(ch.max() + 1): s = ch == c; A[s] *= ppm * getattr(p, 'mpp', 1.) * np.sqrt(area[s].sum() / max(ua[s].sum(), 1e-12)); A[s] += c * 5000                     # apart, so islands never touch
    return A


def weave(p, along):
    """thread coordinates in metres (across, along) for every face corner, added to the UVs as columns 3 and 4: the nearest thing to the flat cut of the cloth.
    along(island number, face centres, face normals) -> direction of the warp threads, any length. Returns (part, island per face)"""
    import scipy.sparse as sp; from scipy.sparse.linalg import splu
    ch = chart_ids(p.F, p.UV); out = np.zeros(p.UV.shape[:2] + (2,)); x = p.P[p.F]; n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]); A = np.linalg.norm(n, axis=1) / 2; n = unit(n)
    for c in range(ch.max() + 1):
        s = np.where((ch == c) & (A > 1e-10))[0]; k = np.concatenate([p.F[s].reshape(-1, 1), np.round(p.UV[s].reshape(-1, 2) * 1e5).astype(int)], 1); u, I = np.unique(k, axis=0, return_inverse=True); I = I.reshape(-1, 3); m = len(s); X = x[s]; d = along(c, X.mean(1), n[s]); v = unit(d - n[s] * (d * n[s]).sum(1, keepdims=True)); h = np.cross(v, n[s])
        g = np.stack([np.cross(n[s], X[:, (j + 2) % 3] - X[:, (j + 1) % 3]) / (2 * A[s])[:, None] for j in range(3)], 1); r = np.arange(m * 3).reshape(m, 3); G = sp.coo_matrix((g.transpose(0, 2, 1).ravel(), (np.repeat(r.ravel(), 3), np.repeat(I[:, None], 3, 1).ravel())), (m * 3, len(u))).tocsr(); M = sp.diags(np.repeat(A[s], 3)); L = (G.T @ M @ G + sp.eye(len(u)) * 1e-9).tocsc(); f = splu(L); sol = np.stack([f.solve(G.T @ M @ w.ravel()) for w in (h, v)], 1); out[s] = (sol - sol.mean(0))[I]
    q = p.copy(); q.UV = np.concatenate([p.UV[..., :2], out], -1); q.__dict__.update({k: getattr(p, k) for k in ('asset', 'shader', 'mpp') if hasattr(p, k)}); return q, ch
