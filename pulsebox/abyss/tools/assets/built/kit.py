# Modelling kit for the "built" package: patches of triangles with explicit normals and uvs, sweeps, planks with worn bevels,
# poles, ropes, lathes, ambient occlusion by ray casting and a small GLB writer. Metres, +Y up, +Z forward.
import bpy  # noqa: F401  (brings mathutils)
import io, itertools, json, math, struct
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector

UP = np.array([0., 1., 0.])
def v3(*a): return np.array(a, float)
def unit(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def sstep(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def curve(xs, ys, x):
    """smooth interpolation through points (monotone cubic)"""
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(xs, ys, axis=0, extrapolate=True)(x)
def spline(pts, n, closed=False):
    """Catmull-Rom style smooth path through points, evenly resampled to n points"""
    from scipy.interpolate import CubicSpline
    p = np.asarray(pts, float)
    if closed: p = np.vstack([p, p[:1]])
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    cs = CubicSpline(d, p, bc_type='periodic' if closed else 'natural')
    f = cs(np.linspace(0, d[-1], n * 12)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(f, axis=0), axis=1))]
    s = np.linspace(0, L[-1], n + 1)[:-1] if closed else np.linspace(0, L[-1], n)
    return np.stack([np.interp(s, L, f[:, k]) for k in range(3)], 1)
def arclen(p): return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
def tangents(p, closed=False):
    if closed: return unit(np.roll(p, -1, 0) - np.roll(p, 1, 0))
    t = np.empty_like(p); t[1:-1] = unit(p[2:] - p[:-2]) if len(p) > 2 else t[1:-1]; t[0] = unit(p[1] - p[0]); t[-1] = unit(p[-1] - p[-2]); return t
def frames(p, up=None, closed=False):
    """side and up vectors along a path: fixed up vector if given, else parallel transport"""
    T = tangents(p, closed)
    if up is not None:
        U = np.broadcast_to(np.asarray(up, float), p.shape); U = unit(U - (U * T).sum(1, keepdims=True) * T); return unit(np.cross(U, T)), U, T
    a = v3(0, 1, 0) if abs(T[0][1]) < .9 else v3(1, 0, 0); u = unit(a - a @ T[0] * T[0]); U = [u]
    for i in range(1, len(p)): u = unit(u - u @ T[i] * T[i]); U.append(u)
    U = np.array(U); return unit(np.cross(U, T)), U, T
def rotm(axis, deg):
    a = unit(np.asarray(axis, float)); c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg)); x, y, z = a
    return np.array([[c + x*x*(1-c), x*y*(1-c) - z*s, x*z*(1-c) + y*s], [y*x*(1-c) + z*s, c + y*y*(1-c), y*z*(1-c) - x*s], [z*x*(1-c) - y*s, z*y*(1-c) + x*s, c + z*z*(1-c)]])

class Row:
    """a strip of a texture sheet that tiles along u. v0..v1 = texture v of its two edges, h = its height in metres, tile = metres per u"""
    def __init__(s, v0, v1, h, tile, u0=0., u1=1.): s.v0, s.v1, s.h, s.tile, s.u0, s.u1 = v0, v1, h, tile, u0, u1
class Patch:
    """a non-tiling rectangle of a sheet, size w x h metres"""
    def __init__(s, u0, v0, u1, v1, w, h): s.u0, s.v0, s.u1, s.v1, s.w, s.h = u0, v0, u1, v1, w, h
    def uv(s, a, b):  # a, b in 0..1
        return np.stack([lerp(s.u0, s.u1, np.asarray(a, float)), lerp(s.v0, s.v1, np.asarray(b, float))], -1)

KEY = itertools.count(1)                      # numbers for light map charts
class Geo:
    def __init__(s): s.p = []
    def add(s, P, N, UV, I, mat='m', C=None, tag='', lm=None, lk=None):
        P = np.asarray(P, float).reshape(-1, 3); n = len(P); I = np.asarray(I, int).reshape(-1, 3)
        N = np.broadcast_to(np.asarray(N, float), (n, 3)).copy() if N is not None else facet_normals(P, I)
        UV = np.broadcast_to(np.asarray(UV, float), (n, 2)).copy()
        C = np.ones((n, 3)) if C is None else np.broadcast_to(np.asarray(C, float), (n, 3)).copy()
        s.p.append(dict(P=P, N=unit(N), UV=UV, C=C, I=I, mat=mat, tag=tag, lk=lk or next(KEY)))
        if lm is not None: s.p[-1]['lm'] = np.broadcast_to(np.asarray(lm, float), (n, 2)).copy()       # flat coordinates for a light map, metres; patches with the same lk share one chart
        return s
    def __iadd__(s, o): s.p += o.p; return s
    def copy(s):
        g = Geo(); g.p = [{k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in q.items()} for q in s.p]; m = {}
        for q in g.p: q['lk'] = m.setdefault(q['lk'], next(KEY))
        return g
    def move(s, t=(0, 0, 0), R=None, scale=1.):
        sc = np.broadcast_to(np.asarray(scale, float), (3,)); M = (np.eye(3) if R is None else R)
        for q in s.p:
            q['P'] = (q['P'] * sc) @ M.T + np.asarray(t, float); q['N'] = unit((q['N'] / sc) @ M.T)
            if 'off' in q: q['off'] = (q['off'] * sc) @ M.T; q['offN'] = unit((q['offN'] / sc) @ M.T)
            if np.prod(sc) < 0: q['I'] = q['I'][:, ::-1]
        return s
    def tint(s, c):
        for q in s.p: q['C'] = q['C'] * np.asarray(c, float)
        return s
    def remat(s, m):
        for q in s.p: q['mat'] = m
        return s
    @property
    def tris(s): return sum(len(q['I']) for q in s.p)
    def bounds(s): P = np.vstack([q['P'] for q in s.p]); return P.min(0), P.max(0)
    def grid(s, P, UV, mat='m', N=None, flip=False, wrap_j=False, wrap_i=False, C=None, tag='', lm=None, lk=None):
        """quad grid P[i,j]; the front side is dP/dj x dP/di"""
        P = np.asarray(P, float); ni, nj = P.shape[:2]
        if N is None: N = grid_normals(P, wrap_i, wrap_j) * (-1 if flip else 1)
        i, j = np.meshgrid(np.arange(ni - 1), np.arange(nj - 1), indexing='ij'); a = (i * nj + j).ravel(); b = a + 1; c = a + nj; d = c + 1
        I = np.stack([np.stack([a, b, d], 1), np.stack([a, d, c], 1)], 1).reshape(-1, 3)
        if flip: I = I[:, ::-1]
        # drop collapsed triangles
        p = P.reshape(-1, 3); ar = np.linalg.norm(np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]), axis=1); I = I[ar > 1e-10]
        s.add(p, np.asarray(N, float).reshape(-1, 3), np.asarray(UV, float).reshape(-1, 2), I, mat, None if C is None else np.asarray(C, float).reshape(-1, 3), tag, None if lm is None else np.asarray(lm, float).reshape(-1, 2), lk); s.p[-1]['gs'] = (ni, nj); return s

def orient(g, tags=None):
    """turn every triangle so that its front side agrees with the stored normals"""
    for q in g.p:
        if tags and q['tag'] not in tags: continue
        P, I = q['P'], q['I']; f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); bad = (f * q['N'][I].sum(1)).sum(1) < 0; I[bad] = I[bad][:, ::-1]
    return g
def facet_normals(P, I):
    N = np.zeros_like(P); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    for k in range(3): np.add.at(N, I[:, k], f)
    return unit(N)
def grid_normals(P, wi=False, wj=False):
    def d(A, ax, w):
        if w: q = np.take(A, range(A.shape[ax] - 1), ax); g = np.roll(q, -1, ax) - np.roll(q, 1, ax); return np.concatenate([g, np.take(g, [0], ax)], ax)
        return np.gradient(A, axis=ax) if A.shape[ax] > 1 else np.zeros_like(A)
    return unit(np.cross(d(P, 1, wj), d(P, 0, wi)))

def rnd_rect(w, t, r):
    """chamfered rectangle profile, counter-clockwise in (side, up): points, normals, and which face each belongs to"""
    a, b = w / 2, t / 2; r = min(r, a * .49, b * .49)
    pts = [(-a + r, -b), (a - r, -b), (a, -b + r), (a, b - r), (a - r, b), (-a + r, b), (-a, b - r), (-a, -b + r)]
    nrm = [(0, -1), (0, -1), (1, 0), (1, 0), (0, 1), (0, 1), (-1, 0), (-1, 0)]
    return np.array(pts), np.array(nrm, float)

def sweep(g, path, prof, nrm, v, u, mat='m', up=None, S=None, U=None, scale=None, twist=None, closed=False, C=None, tag='', open_prof=False, flip=False):
    """sweep a profile (points in side/up) along a path. The profile is closed by repeating its first point with v given for k+1 points."""
    path = np.asarray(path, float); n = len(path)
    if S is None: S, U, _ = frames(path, up, closed)
    if closed: path, S, U = [np.vstack([a, a[:1]]) for a in (path, S, U)]; n += 1
    prof = np.asarray(prof, float); nrm = np.asarray(nrm, float)
    if not open_prof: prof = np.vstack([prof, prof[:1]]); nrm = np.vstack([nrm, nrm[:1]])
    sc = np.ones((n, 2)) if scale is None else np.broadcast_to(np.asarray(scale, float).reshape(n, -1), (n, 2))
    if twist is not None:
        c, s_ = np.cos(twist)[:, None], np.sin(twist)[:, None]; S, U = S * c + U * s_, U * c - S * s_
    P = path[:, None] + S[:, None] * (prof[None, :, 0] * sc[:, None, 0])[..., None] + U[:, None] * (prof[None, :, 1] * sc[:, None, 1])[..., None]
    N = S[:, None] * nrm[None, :, 0, None] + U[:, None] * nrm[None, :, 1, None]
    uv = np.stack(np.broadcast_arrays(np.asarray(u, float).reshape(n, -1), np.asarray(v, float)[None]), -1)
    g.grid(P, uv, mat, N=N * (-1 if flip else 1), C=C, tag=tag, flip=flip); return P

def fan(g, ring, n, uv, mat='m', C=None, tag=''):
    """flat cap over a ring of points; n = the side it faces"""
    ring = np.asarray(ring, float); k = len(ring); I = np.array([[0, i, i + 1] for i in range(1, k - 1)]); f = np.cross(ring[I[:, 1]] - ring[I[:, 0]], ring[I[:, 2]] - ring[I[:, 0]]).sum(0)
    if f @ np.asarray(n, float) < 0: I = I[:, ::-1]
    return g.add(ring, unit(np.asarray(n, float)), uv, I, mat, C, tag)

def plank(g, a, b, w, t, up, row, mat='m', bev=.004, seg=1, u0=0., fit=True, flipv=False, bow=0., crook=0., twist=0., cup=0., faces='tbslr', caps='ab', end=None, skew=(0, 0), taper=1., C=None, vshift=None, tag='', rng=None):
    """a board from a to b (centre line), w wide and t thick; `up` is the normal of its good face. Edges are bevelled and sample the worn rim of the texture row.
    faces: t top, b bottom, l/r long sides; caps: a, b = ends (textured with patch `end`)"""
    a, b, up = (np.asarray(x, float) for x in (a, b, up)); L = np.linalg.norm(b - a); T = (b - a) / L; U = unit(up - up @ T * T); S = np.cross(U, T)
    x = np.linspace(0, 1, seg + 1); arch = np.sin(np.pi * x); path = a + np.outer(x * L, T) + np.outer(arch * bow, U) + np.outer(arch * crook, S)
    tw = np.linspace(-.5, .5, seg + 1) * math.radians(twist); c, s_ = np.cos(tw)[:, None], np.sin(tw)[:, None]; SS, UU = S * c + U * s_, U * c - S * s_
    hw = np.linspace(1, taper, seg + 1) * w / 2; h = t / 2; r = min(bev, h * .98, w * .24)
    k = (row.v1 - row.v0) / (w if fit else row.h); va = row.v0 if vshift is None else row.v0 + vshift * (row.v1 - row.v0) * max(0, 1 - w / row.h)
    vb = va + k * w
    if flipv: va, vb, k = vb, va, -k
    u = u0 + x * L / row.tile
    def strip(pts, nr, vs, du=0.):
        # pts: list of (side factor sign, side offset, up offset)
        P = np.stack([path + SS * ((sg * hw) - sg * so)[:, None] + UU * uo for sg, so, uo in pts], 1)
        N = np.stack([SS * n[0] + UU * n[1] for n in nr], 1)
        # skewed ends
        for e, sk in ((0, skew[0]), (-1, skew[1])):
            if sk: P[e] += T * ((P[e] - path[e]) @ SS[e])[:, None] * sk
        g.grid(P, np.stack(np.broadcast_arrays((u + du)[:, None], np.asarray(vs, float)[None]), -1), mat, N=N, C=C, tag=tag)
        # occlusion is sampled well inside the face, so a lap or a neighbour only shades the board near it
        n_ = len(pts); m0, m1 = (1, 2) if n_ == 4 else (0, 1); acr = P[:, m1] - P[:, m0]; wa = np.linalg.norm(acr, axis=1).max(); k_ = min(.42 if tag == 'wall' else .34, (.09 if tag == 'wall' else .035) / max(wa, 1e-6)); off = np.empty_like(P); off[:, :m0 + 1] = (P[:, m0] + acr * k_)[:, None] - P[:, :m0 + 1]; off[:, m1:] = (P[:, m1] - acr * k_)[:, None] - P[:, m1:]
        le = min(.17 if tag == 'wall' else .03, L / seg * .3); off[0] += T * le; off[-1] -= T * le; fnm = nr[1] if n_ == 4 else nr[0]; g.p[-1]['off'] = off.reshape(-1, 3); g.p[-1]['offN'] = np.repeat((SS * fnm[0] + UU * fnm[1])[:, None], n_, 1).reshape(-1, 3)
        return P
    e = r * .6 * k; ct = cup
    if 't' in faces:
        if r > 0: strip([(1, 0, h - r), (1, r, h), (-1, r, h), (-1, 0, h - r)], [(1, 0), (0, 1), (0, 1), (-1, 0)], [vb, vb - e, va + e, va])
        else: strip([(1, 0, h), (-1, 0, h)], [(0, 1)] * 2, [vb, va])
    if 'b' in faces:
        if r > 0: strip([(-1, 0, r - h), (-1, r, -h), (1, r, -h), (1, 0, r - h)], [(-1, 0), (0, -1), (0, -1), (1, 0)], [va, va + e, vb - e, vb], .37)
        else: strip([(-1, 0, -h), (1, 0, -h)], [(0, -1)] * 2, [va, vb], .37)
    if 'r' in faces or 's' in faces: strip([(1, 0, r - h), (1, 0, h - r)], [(1, 0)] * 2, [vb - (t - 2 * r) * k, vb])
    if 'l' in faces or 's' in faces: strip([(-1, 0, h - r), (-1, 0, r - h)], [(-1, 0)] * 2, [va, va + (t - 2 * r) * k], .11)
    for i, sg, nm in ((0, -1, 'a'), (-1, 1, 'b')):
        if nm not in caps: continue
        W = hw[i]; sk = skew[0 if i == 0 else 1]
        ring = np.array([path[i] + (SS[i] + T * sk) * s1 + UU[i] * h1 for s1, h1 in ([(W, r - h), (W, h - r), (W - r, h), (r - W, h), (-W, h - r), (-W, r - h), (r - W, -h), (W - r, -h)] if r > 0 else [(W, -h), (W, h), (-W, h), (-W, -h)])])
        if end is not None: uv = end.uv(((ring - path[i]) @ SS[i] / max(end.w, 1e-6) + (.5 if rng is None else .3 + .4 * rng.random())) % 1.0001, ((ring - path[i]) @ UU[i] / max(end.h, 1e-6) + .5) % 1.0001)
        else: uv = np.stack([np.full(len(ring), u[i]) + ((ring - path[i]) @ UU[i]) / row.tile, lerp(va, vb, .5 + ((ring - path[i]) @ SS[i]) / (2 * W) * .96)], -1)
        fan(g, ring, T * sg, uv, mat, C, tag)
    return g

def pole(g, pts, r, sides, row, mat='m', u0=0., caps='', end=None, mirror=True, rough=0., rng=None, squash=1., C=None, closed=False, tag='', up=None, vspan=(0, 1), dome=0., vrep=1, roll=0.):
    """round pole / rope / wire along a path. The texture row is wrapped forwards and back so that there is no seam."""
    pts = np.asarray(pts, float); n = len(pts); r = np.broadcast_to(np.asarray(r, float), (n,)).copy(); S, U, T = frames(pts, up, closed)
    if closed: pts, S, U, T, r = np.vstack([pts, pts[:1]]), np.vstack([S, S[:1]]), np.vstack([U, U[:1]]), np.vstack([T, T[:1]]), np.r_[r, r[0]]; n += 1
    a = np.linspace(0, 2 * np.pi, sides + 1) + math.radians(roll); ca, sa = np.cos(a), np.sin(a)
    rr = r[:, None] * np.ones(sides + 1)
    if rough and rng is not None: j = rng.normal(0, rough, (n, sides)); rr = rr * (1 + np.c_[j, j[:, :1]])
    P = pts[:, None] + S[:, None] * (rr * ca)[..., None] + U[:, None] * (rr * sa * squash)[..., None]
    slope = np.gradient(r, arclen(pts) + np.arange(n) * 1e-9) if n > 1 else np.zeros(n)
    N = unit(S[:, None] * ca[None, :, None] + U[:, None] * (sa / squash)[None, :, None] - T[:, None] * slope[:, None, None])
    f = np.linspace(0, 1, sides + 1); v = (1 - abs(2 * ((f * vrep) % 1.) - 1)) if mirror else f; v = vspan[0] + v * (vspan[1] - vspan[0]); V = lerp(row.v0, row.v1, v)
    u = u0 + arclen(pts) / row.tile
    g.grid(P, np.stack(np.broadcast_arrays(u[:, None], V[None]), -1), mat, N=N, C=C, tag=tag)
    C0 = C
    for i, sg, nm in ((0, -1, 'a'), (-1, 1, 'b')):
        if nm not in caps: continue
        C = C0 if C0 is None or np.ndim(C0) == 1 else np.asarray(C0)[i].mean(0)
        ring = P[i, :-1]; q = np.stack([ca[:-1], sa[:-1]], 1)
        uv = end.uv(.5 + q[:, 0] * min(.5, r[i] / end.w), .5 + q[:, 1] * min(.5, r[i] / end.h)) if end is not None else np.stack([u[i] + q[:, 0] * r[i] / row.tile, lerp(row.v0, row.v1, .5 + q[:, 1] * .45)], 1)
        if dome:
            c = pts[i] + T[i] * sg * dome; I = [[sides, j, (j + 1) % sides] if sg > 0 else [sides, (j + 1) % sides, j] for j in range(sides)]
            nn = unit(np.vstack([N[i, :-1] * .8 + T[i] * sg * .6, T[i] * sg])); g.add(np.vstack([ring, c]), nn, np.vstack([uv, uv.mean(0)]), I, mat, C, tag)
        else: fan(g, ring, T[i] * sg, uv, mat, C, tag)
    return P

def lathe(g, prof, seg, uvf, mat='m', c=(0, 0, 0), a0=0., a1=2 * np.pi, C=None, hard=None, flip=False, tag='', wob=None):
    """revolve (radius, y) points around +Y. uvf(k, angle fraction, r, y) -> u, v. Hard corners: indices listed in `hard`."""
    prof = np.asarray(prof, float); runs = []; st = 0
    for k in sorted(hard or []) + [len(prof) - 1]: runs.append(range(st, k + 1)); st = k
    a = np.linspace(a0, a1, seg + 1); full = abs(a1 - a0 - 2 * np.pi) < 1e-6
    for ru in runs:
        q = prof[list(ru)]
        if len(q) < 2: continue
        d = np.gradient(q, axis=0); nr = unit(np.stack([d[:, 1], -d[:, 0]], 1))
        R = q[:, 0][:, None] * (np.ones_like(a) if wob is None else wob(a, q[:, 1]))
        P = np.stack([R * np.cos(a) + c[0], np.broadcast_to(q[:, 1][:, None] + c[1], R.shape), R * np.sin(a) + c[2]], -1)
        N = np.stack([nr[:, 0][:, None] * np.cos(a), np.broadcast_to(nr[:, 1][:, None], R.shape), nr[:, 0][:, None] * np.sin(a)], -1)
        uv = np.stack([np.stack(np.broadcast_arrays(*uvf(k, np.linspace(0, 1, seg + 1), prof[k, 0], prof[k, 1])), -1) for k in ru])
        g.grid(P, uv, mat, N=N * (-1 if flip else 1), C=C, flip=not flip, tag=tag)
    return g

def prism(g, poly, t, O, X, Y, face, rim, mat='m', bev=.003, C=None, tag='', two=True, tris=None):
    """flat shape cut from a board: polygon (x, y) in the plane X,Y at O, thickness t along Z = X x Y, bevelled rim.
    face(p2) -> uv for points of the flat sides; rim = Row for the edge"""
    poly = np.asarray(poly, float); n = len(poly); X, Y = unit(X), unit(Y); Z = np.cross(X, Y); O = np.asarray(O, float); q_ = np.roll(poly, -1, 0)
    if (poly[:, 0] * q_[:, 1] - poly[:, 1] * q_[:, 0]).sum() < 0: poly = poly[::-1]          # accept either direction
    e = np.roll(poly, -1, 0) - poly; en = unit(np.stack([e[:, 1], -e[:, 0]], 1)); pn = unit(en + np.roll(en, 1, 0)); k = 1 / np.maximum((pn * en).sum(1), .5)
    ins = poly - pn * (bev * k)[:, None]; w3 = lambda q, z: O + np.outer(q[:, 0], X) + np.outer(q[:, 1], Y) + Z * z
    if tris is None: tris = earcut(ins)
    d3 = lambda q: np.outer(q[:, 0], X) + np.outer(q[:, 1], Y)
    for sg in ((1, -1) if two else (1,)):
        I = tris if sg > 0 else tris[:, ::-1]; g.add(w3(ins, sg * t / 2), Z * sg, face(ins), I, mat, C, tag)
    idx = np.r_[np.arange(n), 0]; L = np.r_[0, np.cumsum(np.linalg.norm(e, axis=1))]; u = L / rim.tile
    sharp = (en * np.roll(en, 1, 0)).sum(1) < .75
    for i in range(n):   # each edge its own strip; soft corners share normals
        j = (i + 1) % n; na = en[i] if sharp[i] else pn[i]; nb = en[i] if sharp[j] else pn[j]
        A = np.stack([w3(np.stack([ins[i], ins[j]]), t / 2), w3(np.stack([poly[i], poly[j]]), t / 2 - bev), w3(np.stack([poly[i], poly[j]]), bev - t / 2)] + ([w3(np.stack([ins[i], ins[j]]), -t / 2)]), 1)
        nn = d3(np.stack([na, nb])); N = np.stack([np.stack([Z, Z]), nn, nn, np.stack([-Z, -Z])], 1)
        vv = lerp(rim.v0, rim.v1, np.clip(np.array([0, .04, .04 + min(.9, t / rim.h), min(1., .08 + t / rim.h)]), 0, 1))
        g.grid(A, np.stack(np.broadcast_arrays(np.array([u[i], L[i + 1] / rim.tile])[:, None], vv[None]), -1), mat, N=N, C=C, tag=tag)
    return g

def earcut(P):
    P = np.asarray(P, float); idx = list(range(len(P))); out = []
    cr = lambda a, b, c: (P[b, 0] - P[a, 0]) * (P[c, 1] - P[a, 1]) - (P[b, 1] - P[a, 1]) * (P[c, 0] - P[a, 0])
    guard = 0
    while len(idx) > 3 and guard < 10000:
        guard += 1; best = None
        for k in range(len(idx)):
            a, b, c = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            if cr(a, b, c) <= 1e-12: continue
            if any(cr(a, b, q) >= 0 and cr(b, c, q) >= 0 and cr(c, a, q) >= 0 for q in idx if q not in (a, b, c)): continue
            A, B, Cc = P[a], P[b], P[c]; ed = [np.linalg.norm(A - B), np.linalg.norm(B - Cc), np.linalg.norm(A - Cc)]; q = cr(a, b, c) / max(ed) ** 2
            if best is None or q > best[0]: best = (q, k)
        if best is None: break
        k = best[1]; out.append([idx[k - 1], idx[k], idx[(k + 1) % len(idx)]]); idx.pop(k)
    if len(idx) == 3: out.append(idx)
    return np.array(out)

def box(g, c, size, row, mat='m', bev=.004, R=None, u0=0., faces='tbslr', caps='ab', end=None, C=None, tag='', fit=True, flipv=False, axis=0, **k):
    """axis-aligned board: long axis = axis (0 x, 1 y, 2 z). size in x, y, z"""
    c = np.asarray(c, float); s = np.asarray(size, float); A = np.eye(3) if R is None else np.asarray(R, float); o = {0: (0, 1, 2), 1: (1, 2, 0), 2: (2, 1, 0)}[axis]
    T, U = A[:, o[0]], A[:, o[1]]; L, t, w = s[o[0]], s[o[1]], s[o[2]]
    return plank(g, c - T * L / 2, c + T * L / 2, w, t, U, row, mat, bev, u0=u0, faces=faces, caps=caps, end=end, C=C, tag=tag, fit=fit, flipv=flipv, **k)

# ---------- ambient occlusion ----------
def _hemi(n, seed=3):
    i = np.arange(n) + .5; r = np.sqrt(i / n); a = i * 2.399963; return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - i / n)], 1)
def occluder(geos, ground=None, extra=None):
    V, F, k = [], [], 0
    for g in geos:
        for q in g.p: V.append(q['P']); F.append(q['I'] + k); k += len(q['P'])
    if ground is not None:
        lo = np.min([v.min(0) for v in V], 0); hi = np.max([v.max(0) for v in V], 0); m = 6; V.append(np.array([[lo[0]-m, ground, lo[2]-m], [hi[0]+m, ground, lo[2]-m], [hi[0]+m, ground, hi[2]+m], [lo[0]-m, ground, hi[2]+m]])); F.append(np.array([[0, 2, 1], [0, 3, 2]]) + k); k += 4
    return BVHTree.FromPolygons(np.vstack(V).tolist(), np.vstack(F).tolist(), all_triangles=True, epsilon=0.)
def bake_ao(g, bvh, rays=40, dist=1.2, power=1., lo=.0, inset=.03, falloff=1., bias=.0015, insets={'wall': .075}):
    """openness 0..1 at every vertex, one array per patch. Sample points move in from the open edges of a patch (inset, metres), so that
    touching or lapped boards do not turn a whole board black"""
    H = _hemi(rays); out = []; rc = bvh.ray_cast; rng = np.random.default_rng(5); cache = {}
    for q in g.p:
        P, N, I = q['P'], q['N'], q['I']
        if not len(I): out.append(np.ones(len(P))); continue
        T = P[I]; f = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); ar = np.linalg.norm(f, axis=1); fn = f / np.maximum(ar, 1e-12)[:, None]; E = np.stack([np.linalg.norm(T[:, (i + 1) % 3] - T[:, i], axis=1) for i in range(3)], 1); hmin = ar / np.maximum(E.max(1), 1e-9)
        if 'off' in q: N = q['offN']; O = P + q['off'] + N * bias
        else:
            # open edges (used by one triangle) push their two vertices inwards, along the face that lies there
            e = np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), axis=1); _, inv, cnt = np.unique(e[:, 0] * len(P) + e[:, 1], return_inverse=True, return_counts=True); opn = cnt[inv.reshape(-1)] == 1; D_ = np.zeros_like(P); m = np.full(len(P), 1e9)
            for i in range(3):
                j = (i + 1) % 3; o_ = opn[i * len(I):(i + 1) * len(I)][:, None]; n = unit(np.cross(fn, T[:, j] - T[:, i])) * o_; np.add.at(D_, I[:, i], n); np.add.at(D_, I[:, j], n); np.minimum.at(m, I[:, i], hmin)
            cen = T.mean(1); val = np.concatenate([(unit(cen - T[:, i]) * D_[I[:, i]]).sum(1) for i in range(3)]); vi = np.concatenate([I[:, 0], I[:, 1], I[:, 2]]); od = np.argsort(val, kind='stable'); best = np.zeros(len(P), int); best[vi[od]] = np.tile(np.arange(len(I)), 3)[od]
            bn = fn[best]; D_ = D_ - (D_ * bn).sum(1, keepdims=True) * bn; L = np.linalg.norm(D_, axis=1); D_ = D_ / np.maximum(1, L / 1.42)[:, None]; m[m > 1e8] = 0; O = P + D_ * np.minimum(insets.get(q['tag'], inset), .38 * m)[:, None] + N * bias
        a = np.where(np.abs(N[:, 1:2]) < .9, [[0., 1., 0.]], [[1., 0., 0.]]); X = unit(np.cross(a, N)); Y = np.cross(N, X); res = np.empty(len(P))
        for i in range(len(P)):
            key = tuple(np.round(np.r_[O[i], N[i] * .1], 3))
            if key in cache: res[i] = cache[key]; continue
            th = rng.random() * 6.283; c, s = math.cos(th), math.sin(th); x, y, n = X[i] * c + Y[i] * s, Y[i] * c - X[i] * s, N[i]
            D = (H[:, :1] * x + H[:, 1:2] * y + H[:, 2:] * n).tolist(); o = Vector(O[i]); t = 0.
            for d in D:
                h = rc(o, Vector(d), dist)[3]
                if h is not None: t += (1 - h / dist) ** falloff
            res[i] = cache[key] = max(lo, 1 - t / rays) ** power
        out.append(res)
    return out
def apply_ao(g, ao, strength=1., tintdark=(1., .96, .9)):
    """multiply openness into the vertex colours, slightly warm in the dark corners"""
    td = np.asarray(tintdark, float)
    for q, a in zip(g.p, ao): k = lerp(1, a, strength)[:, None]; q['C'] = q['C'] * (k * lerp(td, 1., k))

# ---------- GLB ----------
def png(a, jpg=0):
    from PIL import Image
    a = np.clip(np.asarray(a) * 255 + .5, 0, 255).astype(np.uint8); b = io.BytesIO(); Image.fromarray(a).save(b, 'JPEG', quality=jpg, subsampling=0) if jpg else Image.fromarray(a).save(b, 'PNG', compress_level=1); return b.getvalue()
def shrink(b, w, h):
    """smaller copy of an encoded texture"""
    from PIL import Image
    o = io.BytesIO(); Image.open(io.BytesIO(b)).resize((w, h), Image.LANCZOS).save(o, 'PNG', compress_level=1); return o.getvalue()
class Mat:
    def __init__(s, name, color=None, normal=None, orm=None, mode='OPAQUE', cutoff=.5, double=False, rough=1., metal=1., factor=(1, 1, 1, 1), emissive=None, emissive_tex=None, nscale=1., ext=None, light=None):
        s.__dict__.update(name=name, color=color, normal=normal, orm=orm, mode=mode, cutoff=cutoff, double=double, rough=rough, metal=metal, factor=factor, emissive=emissive, emissive_tex=emissive_tex, nscale=nscale, ext=ext, light=light)
class Node:
    def __init__(s, name, geo=None, t=None, q=None, scale=None, children=(), cube=False, colors=True): s.name, s.geo, s.t, s.q, s.scale, s.children, s.cube, s.colors = name, geo, t, q, scale, list(children), cube, colors
def anchor(name, t, q=None): return Node(name, t=t, q=q)
def quat(axis, deg): a = unit(np.asarray(axis, float)) * math.sin(math.radians(deg) / 2); return [*a.tolist(), math.cos(math.radians(deg) / 2)]
def col(n, c, size, axis=None, deg=0.): return Node(f'COL_{n}', t=c, scale=size, q=quat(axis, deg) if axis is not None else None, cube=True)

def weld_prims(geo):
    by = {}
    for q in geo.p: by.setdefault(q['mat'], []).append(q)
    out = []
    for m, qs in by.items():
        k = 0; A = []; I = []
        for q in qs: A.append(np.hstack([q['P'], q['N'], q['UV'], q['C'], *([q['UV1']] if 'UV1' in q else [])])); I.append(q['I'] + k); k += len(q['P'])
        A = np.vstack(A).astype(np.float32); I = np.vstack(I); key = np.round(np.hstack([A[:, :3] * 1e5, A[:, 3:6] * 200, A[:, 6:8] * 2e4, A[:, 8:11] * 255, A[:, 11:] * 2e4])).astype(np.int64)
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1)[I]; A = A[first]
        I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; used = np.unique(I); re = np.full(len(A), -1); re[used] = np.arange(len(used)); out.append((m, A[used], re[I]))
    return out

def write_glb(file, nodes, mats, extras=None):
    J = dict(asset=dict(version='2.0', generator='abyss built kit'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[], textures=[], images=[], samplers=[dict(magFilter=9729, minFilter=9987, wrapS=10497, wrapT=10497)])
    B = bytearray(); imgs = {}
    def view(b, target=None):
        while len(B) % 4: B.append(0)
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), **(dict(target=target) if target else {}))); B.extend(b); return len(J['bufferViews']) - 1
    def acc(a, typ, ct, target, mm=False, normd=False):
        d = dict(bufferView=view(a.tobytes(), target), componentType=ct, count=len(a) if typ != 'SCALAR' else a.size, type=typ)
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        if normd: d['normalized'] = True
        J['accessors'].append(d); return len(J['accessors']) - 1
    def tex(b):
        if b is None: return None
        k = id(b)
        if k not in imgs: J['images'].append(dict(bufferView=view(b), mimeType='image/jpeg' if b[:2] == b'\xff\xd8' else 'image/png')); J['textures'].append(dict(source=len(J['images']) - 1, sampler=0)); imgs[k] = len(J['textures']) - 1
        return dict(index=imgs[k])
    mi = {}
    def material(name):
        if name in mi: return mi[name]
        m = mats[name]; p = dict(baseColorFactor=list(m.factor), metallicFactor=m.metal, roughnessFactor=m.rough); d = dict(name=m.name, pbrMetallicRoughness=p, doubleSided=m.double, alphaMode=m.mode)
        if m.mode == 'MASK': d['alphaCutoff'] = m.cutoff
        if m.color is not None: p['baseColorTexture'] = tex(m.color)
        if m.orm is not None: p['metallicRoughnessTexture'] = tex(m.orm); d['occlusionTexture'] = tex(m.orm)
        if m.light is not None: d['occlusionTexture'] = dict(**tex(m.light), texCoord=1)              # baked light, RGB, read by the game as 3 * rgb * rgb
        if m.normal is not None: d['normalTexture'] = dict(**tex(m.normal), scale=m.nscale)
        if m.emissive is not None: d['emissiveFactor'] = list(m.emissive)
        if m.emissive_tex is not None: d['emissiveTexture'] = tex(m.emissive_tex)
        J['materials'].append(d); mi[name] = len(J['materials']) - 1; return mi[name]
    cube = [None]
    def cube_mesh():
        if cube[0] is None:
            P, I = [], []
            for ax in range(3):
                for sg in (-1, 1):
                    u, v = [(1, 2), (2, 0), (0, 1)][ax]; k = len(P)
                    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = [0, 0, 0]; p[ax] = sg * .5; p[u] = a * .5; p[v] = b * .5; P.append(p)
                    I += [[k, k + 1, k + 2], [k, k + 2, k + 3]] if sg > 0 else [[k, k + 2, k + 1], [k, k + 3, k + 2]]
            J['meshes'].append(dict(name='COL', primitives=[dict(attributes=dict(POSITION=acc(np.array(P, np.float32), 'VEC3', 5126, 34962, True)), indices=acc(np.array(I, np.uint16).ravel(), 'SCALAR', 5123, 34963))])); cube[0] = len(J['meshes']) - 1
        return cube[0]
    def node(n):
        d = dict(name=n.name)
        if n.t is not None: d['translation'] = [float(x) for x in n.t]
        if n.q is not None: d['rotation'] = [float(x) for x in n.q]
        if n.scale is not None: d['scale'] = [float(x) for x in n.scale]
        if n.cube: d['mesh'] = cube_mesh()
        elif n.geo is not None:
            pr = []
            for m, A, I in weld_prims(n.geo):
                at = dict(POSITION=acc(A[:, :3].astype(np.float32), 'VEC3', 5126, 34962, True), NORMAL=acc(unit(A[:, 3:6]).astype(np.float32), 'VEC3', 5126, 34962))
                if mats.get(m) is not None: at['TEXCOORD_0'] = acc(A[:, 6:8].astype(np.float32), 'VEC2', 5126, 34962)
                if A.shape[1] > 11: at['TEXCOORD_1'] = acc(A[:, 11:13].astype(np.float32), 'VEC2', 5126, 34962)
                if n.colors: at['COLOR_0'] = acc(np.clip(A[:, 8:11], 0, 1).astype(np.float32), 'VEC3', 5126, 34962)
                q = dict(attributes=at, indices=acc(I.astype(np.uint32 if len(A) > 65535 else np.uint16).ravel(), 'SCALAR', 5125 if len(A) > 65535 else 5123, 34963))
                if mats.get(m) is not None: q['material'] = material(m)
                pr.append(q)
            J['meshes'].append(dict(name=n.name, primitives=pr)); d['mesh'] = len(J['meshes']) - 1
        i = len(J['nodes']); J['nodes'].append(d)
        if n.children: d['children'] = [node(c) for c in n.children]
        return i
    J['scenes'][0]['nodes'] = [node(n) for n in nodes]
    if extras: J['scenes'][0]['extras'] = extras
    while len(B) % 4: B.append(0)
    J['buffers'] = [dict(byteLength=len(B))]
    for k in ('textures', 'images', 'materials', 'samplers'):
        if not J[k] or (k == 'samplers' and not J['textures']): del J[k]
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(file, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B))
    return file
