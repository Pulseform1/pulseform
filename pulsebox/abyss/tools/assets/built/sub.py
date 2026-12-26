# Frame of the research boat LANTERN and helpers for round, plated, riveted things. Metres; y = 0 floor, +Z bow, +X port.
import math
import numpy as np
from kit import *

CY, RI, RO = 1.15, 2.05, 2.30                     # middle line of the pressure hull, inside and outside radius
ZF, ZA = 7.46, -6.40                              # fore end of the tube, face of the stern bulkhead
FRAMES = (6.4, 2.4, -2.2)                         # ring frames between the rooms
WINZ, WPHI, WR = (-5.2, -3.05, -.9, 1.25, 3.4), math.radians(12.5), .30       # round windows: places along the boat, height as an angle, glass radius
DOME, DR = np.array([0, 1.15, 7.6]), 1.9
POOL = (.85, 1.20)                                # half opening of the floor pool
def hw(y, R=RI): return math.sqrt(max(0., R * R - (y - CY) ** 2))
def face(d, up=(0, 1, 0)):
    """quaternion that turns +Z to d (and +Y as near to up as it goes)"""
    z = unit(np.asarray(d, float)); u = np.asarray(up, float); u = u if abs(z @ u) < .99 else np.array([0, 0, 1.]); x = unit(np.cross(u, z)); y = np.cross(z, x); m = np.stack([x, y, z], 1); t = np.trace(m)
    if t > 0: s = math.sqrt(t + 1) * 2; q = [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(m))); j, k = (i + 1) % 3, (i + 2) % 3; s = math.sqrt(m[i, i] - m[j, j] - m[k, k] + 1) * 2; q = [0, 0, 0, 0]; q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    return [float(v) for v in q]
def tbox(name, lo, hi, axis=None, deg=0.):
    """collision box from two corners (before turning)"""
    lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float); return Node(name, t=(lo + hi) / 2, scale=hi - lo, q=quat(axis, deg) if axis is not None else None, cube=True)

def shell(g, zs, phis, R, mat, uvf, holes=(), hr=0., hb=0., inside=False, C=None, tag='', cy=lambda z: CY, nhole=16):
    """wall of a tube about the z axis: P = (R cos phi, cy + R sin phi, z). holes = [(z, phi)], each a round opening of radius hr in a square cell of half width hb.
    zs must hold z +- hb and phis phi, phi +- hb / R of every hole. uvf(z, phi) -> u, v"""
    zs, phis = np.asarray(zs, float), np.asarray(phis, float); Rf = R if callable(R) else (lambda z: np.full_like(np.asarray(z, float), R)); sg = -1 if inside else 1
    def pt(z, f): z, f = np.broadcast_arrays(np.asarray(z, float), np.asarray(f, float)); r = Rf(z); return np.stack([r * np.cos(f), np.vectorize(cy)(z) + r * np.sin(f), z], -1)
    def nr(z, f): z, f = np.broadcast_arrays(np.asarray(z, float), np.asarray(f, float)); d = (Rf(z + 1e-3) - Rf(z - 1e-3)) / 2e-3; return unit(np.stack([np.cos(f), np.sin(f), -d], -1)) * sg
    Z, F = np.meshgrid(zs, phis, indexing='ij'); P, N = pt(Z, F), nr(Z, F); uv = np.stack(np.broadcast_arrays(*uvf(Z, F)), -1); ni, nj = Z.shape; I = []; lk = next(KEY); flat_ = lambda z, f: np.stack(np.broadcast_arrays(np.asarray(z, float), np.asarray(f, float) * float(Rf(np.float64(zs.mean())))), -1).reshape(-1, 2)
    inh = lambda z, f: any(abs(z - a) < hb - 1e-4 and abs(f - b) * Rf(np.float64(a)) < hb - 1e-4 for a, b in holes)
    for i in range(ni - 1):
        for j in range(nj - 1):
            if holes and inh((zs[i] + zs[i + 1]) / 2, (phis[j] + phis[j + 1]) / 2): continue
            a, b, c, d = i * nj + j, i * nj + j + 1, (i + 1) * nj + j, (i + 1) * nj + j + 1; I += [[a, b, d], [a, d, c]]
    Cf = lambda P_: None if C is None else (C(P_) if callable(C) else C); q = Geo(); q.add(P.reshape(-1, 3), N.reshape(-1, 3), uv.reshape(-1, 2), I, mat, None if C is None else np.broadcast_to(Cf(P), P.shape).reshape(-1, 3), tag, flat_(Z, F), lk)
    for a, b in holes:
        if not (zs[0] - 1e-6 <= a - hb and a + hb <= zs[-1] + 1e-6 and phis[0] - 1e-6 <= b - hb / Rf(np.float64(a)) and b + hb / Rf(np.float64(a)) <= phis[-1] + 1e-6): continue
        r0 = float(Rf(np.float64(a))); t = np.arange(nhole) / nhole * 2 * np.pi; cz, cf = a + hr * np.cos(t), b + hr * np.sin(t) / r0; sq = [(hb, 0), (hb, hb), (0, hb), (-hb, hb), (-hb, 0), (-hb, -hb), (0, -hb), (hb, -hb)]; sz, sf = np.array([a + x for x, _ in sq]), np.array([b + y / r0 for _, y in sq]); z, f = np.r_[cz, sz], np.r_[cf, sf]; k = nhole // 8; T = []
        for i in range(8):
            o0, o1 = nhole + i, nhole + (i + 1) % 8
            for m in range(k): c0, c1 = (i * k + m) % nhole, (i * k + m + 1) % nhole; T.append([c0, o0, c1]) if m < (k + 1) // 2 else T.append([c0, o1, c1])
            T.append([(i * k + (k + 1) // 2) % nhole, o0, o1])
        p = pt(z, f); q.add(p, nr(z, f), np.stack(np.broadcast_arrays(*uvf(z, f)), -1), T, mat, None if C is None else np.broadcast_to(Cf(p), p.shape), tag, flat_(z, f), lk)
    orient(q); g += q; return g
def hole_axis(zw, phi): return np.array([math.cos(phi), math.sin(phi), 0.]), np.array([0, CY, zw])
def around(g, prof, seg, mat, row, axis_o, axis_d, up=(0, 0, 1), C=None, rep=1, tag='', hard=True, a0=0., a1=2 * np.pi, u0=0., uvf=None):
    """turned part about any axis: profile (radius, distance along the axis), flat faces when hard. Texture: u round the ring, v along the profile"""
    prof = np.asarray(prof, float); o, d = np.asarray(axis_o, float), unit(np.asarray(axis_d, float)); x = unit(np.asarray(up, float) - np.asarray(up, float) @ d * d); y = np.cross(d, x); a = np.linspace(a0, a1, seg + 1); rad = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y; L = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; Lt = max(L[-1], 1e-6); q = Geo()
    runs = [(i, i + 2) for i in range(len(prof) - 1)] if hard is True else ([(0, len(prof))] if not hard else [(p, n + 1) for p, n in zip([0, *hard], [*hard, len(prof) - 1])])
    for i0, i1 in runs:
        p = prof[i0:i1]; dd = np.gradient(p, axis=0) if len(p) > 2 else np.repeat([p[1] - p[0]], 2, 0); nn = unit(np.stack([dd[:, 1], -dd[:, 0]], 1)); P = o + rad[None] * p[:, 0][:, None, None] + d * p[:, 1][:, None, None]; N = rad[None] * nn[:, 0][:, None, None] + d * nn[:, 1][:, None, None]
        cap = isinstance(row, Row) and p[:, 0].min() < .35 * p[:, 0].max() and np.ptp(p[:, 1]) < .3 * np.ptp(p[:, 0]) and row.tile < 1e6                 # flat lids get the texture laid across, not wound round
        if uvf: uv = np.stack(np.broadcast_arrays(*uvf(a[None] - a0, L[i0:i1][:, None], p[:, 0][:, None])), -1)
        elif cap: uv = np.stack([u0 + p[:, 0][:, None] * np.cos(a)[None] / row.tile, lerp(row.v0, row.v1, .5 + p[:, 0][:, None] * np.sin(a)[None] / max(row.h, 2.1 * p[:, 0].max()))], -1)
        elif isinstance(row, Patch): uv = row.uv(np.broadcast_to(.04 + .92 * (1 - np.abs(2 * ((np.linspace(0, 1, seg + 1) * rep) % 1) - 1))[None], P.shape[:2]), np.broadcast_to((.05 + .9 * L[i0:i1] / Lt)[:, None], P.shape[:2]))
        else: uv = np.stack(np.broadcast_arrays((u0 + (a - a0) * prof[:, 0].max() / row.tile)[None], lerp(row.v0, row.v1, .03 + .94 * np.clip(L[i0:i1] / max(row.h, Lt), 0, 1))[:, None]), -1)
        q.grid(P, uv, mat, N=N, C=C, tag=tag)
    orient(q); g += q; return g
DIRS = dict(u=(0, 1, 0), d=(0, -1, 0), r=(1, 0, 0), l=(-1, 0, 0), f=(0, 0, 1), a=(0, 0, -1))     # sides of a box: up, down, right +x, left -x, fore, aft
def block(g, lo, hi, row, mat, skip='', bev=.008, R=None, at=None, u0=0., C=None, rows=None, tag='', div=0., vat=0.):
    """box with softened edges and true-scale texture on each side; rows = {side: other row}; bevels take the worn rim of the row.
    R turns it about its middle, at = where its own origin goes (then lo, hi are in its own frame)"""
    lo, hi = np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float); c, z = (lo + hi) / 2, (hi - lo) / 2; b = min(bev, z.min() * .8) if bev > .0045 else 0.; q = Geo(); M = np.eye(3) if R is None else np.asarray(R, float)
    W3 = (lambda p: c + (p - c) @ M.T) if at is None else (lambda p: np.asarray(at, float) + p @ M.T)
    fs = [f for f in DIRS if f not in skip]; nrm = {f: np.array(DIRS[f], float) for f in fs}; fr = {}
    for f in fs:
        n = nrm[f]; k = int(np.argmax(np.abs(n))); up_ = np.array([0, 1., 0]) if k != 1 else (np.array([1., 0, 0]) if z[2] >= z[0] else np.array([0, 0, 1.])); rt = np.cross(up_, n); a, h = abs(rt) @ z, abs(up_) @ z; r = (rows or {}).get(f, row); sc = min(1., r.h / (2 * h)); a_, h_ = a - b, h - b; nu, nv = max(1, int(math.ceil(2 * a_ / div))) if div else 1, max(1, int(math.ceil(2 * h_ / div))) if div else 1; key = next(KEY); fr[f] = (key, lambda p, rt=rt, up_=up_, a_=a_, h_=h_: np.stack([np.clip((p - c) @ rt, -a_, a_), -np.clip((p - c) @ up_, -h_, h_)], -1))
        X, Y = np.linspace(-a_, a_, nu + 1), np.linspace(h_, -h_, nv + 1); P = c + n * z[k] + X[None, :, None] * rt + Y[:, None, None] * up_; U = np.broadcast_to((u0 + (X + a) / r.tile)[None], P.shape[:2]); V = np.broadcast_to((r.v0 + (r.v1 - r.v0) * np.clip(vat + (h - Y) * sc / r.h, 0, 1))[:, None], P.shape[:2]); q.grid(W3(P.reshape(-1, 3)).reshape(P.shape), np.stack([U, V], -1), mat, N=np.broadcast_to(M @ n, P.shape), C=C, tag='half' if f == 'd' else tag, lm=fr[f][1](P), lk=key)
    if b > 0:
        for i, f in enumerate(fs):
            for e in fs[i + 1:]:
                n, m = nrm[f], nrm[e]
                if abs(n @ m) > .5: continue
                t = np.cross(n, m); T = abs(t) @ z - b; r = (rows or {}).get(f, row); p = lambda s_, x, y: c + n * (z @ abs(n) - y) + m * (z @ abs(m) - x) + t * s_ * T; P = np.array([[p(-1, b, 0), p(1, b, 0)], [p(-1, 0, b), p(1, 0, b)]]); uv = np.stack(np.broadcast_arrays((u0 + np.array([0, 2 * T]) / r.tile)[None], np.array([lerp(r.v0, r.v1, .01), lerp(r.v0, r.v1, .05)])[:, None]), -1); q.grid(W3(P.reshape(-1, 3)).reshape(2, 2, 3), uv, mat, N=np.array([[M @ n] * 2, [M @ m] * 2]), C=C, tag=tag, lm=fr[f][1](P), lk=fr[f][0])
        for a in 'ud':
            for d in 'lr':
                for e in 'fa':
                    if a in fs and d in fs and e in fs: s_ = nrm[a] + nrm[d] + nrm[e]; v = c + s_ * z; P = np.array([v - (nrm[d] + nrm[e]) * b, v - (nrm[a] + nrm[e]) * b, v - (nrm[a] + nrm[d]) * b]); q.add(W3(P), np.array([M @ nrm[a], M @ nrm[d], M @ nrm[e]]), np.tile([[u0, lerp(row.v0, row.v1, .02)]], (3, 1)), [[0, 1, 2]], mat, C, tag, fr[a][1](P), fr[a][0])
    orient(q); g += q; return g
def rungs(pts, r):
    """a long straight bar gets two more rings just outside its joints; without them the occlusion inside the joints would darken all of it"""
    p = np.asarray(pts, float)
    if len(p) != 2: return p, r
    l = np.linalg.norm(p[1] - p[0]); f = min(.3, .16 / max(l, 1e-6)); a, b = np.broadcast_to(np.asarray(r, float), (2,)); return (np.array([p[0], lerp(*p, f), lerp(*p, 1 - f), p[1]]), np.array([a, lerp(a, b, f), lerp(a, b, 1 - f), b])) if l > .35 and max(a, b) >= .03 else (p, r)
def basis(n, up=(0, 1, 0)):
    """columns: right (as seen from the front), up, n"""
    n = unit(np.asarray(n, float)); u = np.asarray(up, float); x = unit(np.cross(u, n)); return np.stack([x, np.cross(n, x), n], 1)
