# Wreck of the MARIGOLD, a 34 m cargo steamer broken in two through the hold.   python wreck.py [quick]
# Each half is modelled upright in its own frame (z = 0 at the break, growing towards the end of the ship; y = 0 keel; x sideways), then leaned and sunk into the sand.
import sys, time
from scipy.spatial import Delaunay, cKDTree
import ph, wrecktex
from sub import *
D = math.radians; DK, FC = 3.9, 5.75                                         # height of the main deck and of the forecastle deck above the keel
SEC = np.array([(0, 0), (1.3, 0), (2.35, .07), (2.95, .30), (3.32, .74), (3.47, 1.35), (3.5, 2.1), (3.5, 3.0), (3.5, 3.9)], float); ST = np.r_[0, np.cumsum(np.hypot(*np.diff(SEC, axis=0).T))]; GT = float(ST[-1])
def sec(T): T = np.asarray(T, float); return np.interp(T, ST, SEC[:, 0]), np.where(T > GT, DK + T - GT, np.interp(T, ST, SEC[:, 1]))
def girth(y): return float(np.interp(y, SEC[:, 1] + np.arange(9) * 1e-6, ST)) if y < DK else GT + y - DK
def bowf(U, T):
    x, y = sec(T); U = np.asarray(U, float); a = np.clip(U / 16.5, 0, 1); h = np.clip(y / DK, 0, 1); a0, p = lerp(.20, .50, h), lerp(1.55, 2.2, h); k = 1 - np.clip((a - a0) / (1 - a0), 0, 1) ** p; x = x * k * (1 + .14 * np.clip(y - DK, 0, 2.5) / 2. * sstep(.45, .85, a)); return np.stack([x, y * (1 + .10 * a * a) + .9 * np.clip((a - .80) / .2, 0, 1) ** 2 * (1 - h), U * (1 + a * a * ((14.4 + .47 * y) / 16.5 - 1))], -1)
def sternf(U, T):
    x, y = sec(T); U = np.asarray(U, float); a = np.clip(U / 16., 0, 1); h = np.clip(y / DK, 0, 1.4); lo = 1 - np.clip((a - .28) / .58, 0, 1) ** 1.7; hi = np.sqrt(np.clip(1 - np.clip((a - .66) / .34, 0, 1) ** 2, 0, 1)); return np.stack([x * lerp(lo, hi, sstep(.45, .80, h)), y * (1 + .06 * a * a), U], -1)
def inside(P, poly):
    x, y = P[:, 0], P[:, 1]; r = np.zeros(len(P), bool); j = len(poly) - 1
    for i in range(len(poly)): (a, b), (c, d) = poly[i], poly[j]; r ^= ((b > y) != (d > y)) & (x < (c - a) * (y - b) / (d - b + 1e-12) + a); j = i
    return r
def dense(poly, step): out = []; poly = np.asarray(poly, float); [out.extend(lerp(a, b, np.linspace(0, 1, max(1, int(round(np.hypot(*(b - a)) / step))) + 1)[:-1, None])) for a, b in zip(poly, np.roll(poly, -1, 0))]; return np.array(out)
def blob(c, r, rng, n=11, rag=.32, sq=1.):
    """ragged hole"""
    a = np.arange(n) / n * 2 * np.pi + rng.uniform(0, .5); k = 1 + rag * rng.uniform(-1, 1, n); return np.stack([c[0] + r * k * np.cos(a) * sq, c[1] + r * k * np.sin(a)], 1)
def sheet(poly, holes, step, rng, cuts=()):
    """triangles over a polygon with holes: flat points, triangles, the outlines"""
    B = [dense(poly, step * .5)] + [dense(h, step * .42) for h in holes]; lo, hi = B[0].min(0), B[0].max(0); gx, gy = np.arange(lo[0] + step * .5, hi[0], step), np.arange(lo[1] + step * .5, hi[1], step * .9); X, Y = np.meshgrid(gx, gy); X = X + (np.arange(len(gy)) % 2)[:, None] * step * .5; q = np.stack([X.ravel(), Y.ravel()], 1) + rng.uniform(-.12, .12, (X.size, 2)) * step; b = np.vstack(B); ok = inside(q, poly) & (cKDTree(b).query(q)[0] > step * .40)
    for h in holes: ok &= ~inside(q, h)
    P = np.vstack([b, q[ok]]); I = Delaunay(P).simplices; c = P[I].mean(1); ar = np.abs(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])) if P.shape[1] == 3 else np.abs((P[I[:, 1], 0] - P[I[:, 0], 0]) * (P[I[:, 2], 1] - P[I[:, 0], 1]) - (P[I[:, 1], 1] - P[I[:, 0], 1]) * (P[I[:, 2], 0] - P[I[:, 0], 0])); ok = inside(c, poly) & (ar > 1e-4)
    for h in holes: ok &= ~inside(c, h)
    return P, I[ok], B
def ragged(line, rng, amp=(.26, .13), closed=False):
    """breaks the pieces of a torn edge into smaller, irregular ones"""
    p = np.asarray(line, float)
    for a in amp:
        q = np.vstack([p, p[:1]]) if closed else p; d = np.diff(q, axis=0); L = np.hypot(*d.T)[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(L, 1e-6); m = q[:-1] + d * rng.uniform(.35, .65, (len(d), 1)) + n * rng.normal(0, a, (len(d), 1)) * np.minimum(1, L); p = np.vstack([np.stack([q[:-1], m], 1).reshape(-1, 2)] + ([] if closed else [q[-1:]]))
    return p
STEP = (.80, 1.35, 2.6)
class Half:
    def __init__(s, rows, L, seed, f, end): s.R, s.L, s.g, s.f, s.end = rows, L, Geo(), f, end; s.rng = np.random.default_rng(seed); s.boxes = []; s.pts = {}
    def n(s, *a): return a[min(s.L, len(a) - 1)]
    def m(s, row): return ('plate', Row(0, 1, 4., 4.)) if row == 'plate' else ('parts', s.R[row])
    def pole(s, pts, r, row='frame', sides=None, caps='', **k): pts, r = rungs(pts, r) if s.L < 2 else (pts, r); mt, q = s.m(row); pole(s.g, pts, r, sides or s.n(7, 4, 3), q, mt, u0=s.rng.random(), caps=caps, **k)
    def bx(s, lo, hi, row='frame', R=None, at=None, bev=.02, skip='', **k): mt, q = s.m(row); block(s.g, lo, hi, q, mt, skip, bev if s.L == 0 else 0, R=R, at=at, u0=s.rng.random(), **k)
    def ring(s, prof, seg, row, o, d, **k): mt, q = s.m(row); around(s.g, prof, seg, mt, q, o, d, u0=s.rng.random(), **k)
    def out(s, n, lo, hi, axis=None, deg=0.): s.boxes.append((n, np.minimum(lo, hi).astype(float), np.maximum(lo, hi).astype(float), axis, deg))
    def surf(s, F, poly, holes, step, C=(1, 1, 1), curl=(), uv=4., out_=None, ref=None, drop=None, flip=False, bent=None):
        """a sheet of plates bent over the surface F(a, b) -> xyz; curl = numbers of the outlines whose edges are torn and bent (0 = the outer one)"""
        holes = [ragged(h, s.rng, (.10,), True) if s.L == 0 and i + 1 in curl else h for i, h in enumerate(holes)]; P, I, B = sheet(poly, holes, step, s.rng); Q = F(P[:, 0], P[:, 1]); e = 1e-3; N = unit(np.cross(F(P[:, 0], P[:, 1] + e) - Q, F(P[:, 0] + e, P[:, 1]) - Q) + 1e-12); ref = np.array([0, 2., 0]) if ref is None else ref; o = Q - ref; o[:, 2] = 0; sg = np.sign((N * (o if out_ is None else np.asarray(out_, float))).sum(1)); med = 1. if np.median(sg) >= 0 else -1.; N = N * med * (-1 if flip else 1)
        if drop is not None: I = I[~drop(P[I].mean(1), Q[I].mean(1))]
        q = Geo(); q.add(Q, N, np.stack([P[:, 0] / uv, -P[:, 1] / uv], 1), I, 'plate', C, 'skin'); orient(q); s.g += q; k = 0
        for j, b in enumerate(B):
            n = len(b); i = np.arange(k, k + n); k += n
            if j not in curl or s.L == 2: continue
            c = b.mean(0) if j else None; nxt, prv = np.roll(b, -1, 0), np.roll(b, 1, 0); t = unit(nxt - prv); d = np.stack([t[:, 1], -t[:, 0]], 1); inn = inside(b + d * .05, poly) & ~(np.any([inside(b + d * .05, h) for h in holes], 0) if holes else np.zeros(n, bool)); d = np.where(inn[:, None], -d, d); use = np.ones(n, bool) if j else (bent(b) if bent else (b[:, 0] < poly[:, 0].min() + 3.2)) & (np.abs(t[:, 0]) < .995)
            dd = unit(F(b[:, 0] + d[:, 0] * .01, b[:, 1] + d[:, 1] * .01) - Q[i]); w = np.convolve(np.r_[(r := s.rng.normal(0, 1, n))[-2:], r, r[:2]], np.ones(5) / 5, 'valid'); a = Q[i] + dd * (.05 + .09 * s.rng.random(n))[:, None] + N[i] * (.13 * w)[:, None]; idx = np.arange(n); j2 = np.roll(idx, -1); T = np.array([[p, r_, r_ + n] if z else [p, r_ + n, p + n] for p, r_ in zip(idx, j2) for z in (0, 1) if use[p] and use[r_] and np.hypot(*(b[p] - b[r_])) < step * 1.5])
            if len(T): g = Geo(); g.add(np.vstack([Q[i], a]), np.vstack([N[i], unit(N[i] + dd * .7)]), np.vstack([b, b + d * .12]) * [1 / uv, -1 / uv], T, 'plate', np.array(C) * .72); s.g += g
        return P, I
    def ribs(s, us, top, off=.0, broken={}, gaps=()):
        """frames inside the plating: web and flange; gaps = (side, u, t, radius) of the holes one can swim through, where the frames are gone"""
        r = s.R['frame']; web = .17
        for sd in (1, -1):
            for k, u in enumerate(us):
                t1 = broken.get((k, sd), top(u) if callable(top) else top); parts = [(.9, t1)]
                for q, gu, gt, gr in gaps:
                    if q == sd and abs(u - gu) < gr: h = math.sqrt(gr * gr - (u - gu) ** 2) + .06; parts = [v for a_, b_ in parts for v in ((a_, min(b_, gt - h)), (max(a_, gt + h), b_)) if v[1] - v[0] > .15]
                for ta, tb in parts: s.rib(rows_=r, u=u, T=np.linspace(ta, tb, max(3, int(round(s.n(8, 5) * (tb - ta) / 6.5)) + 1) if len(parts) > 1 else s.n(8, 5)), sd=sd, off=off, web=web, bent=(k, sd) in broken)
    def rib(s, rows_, u, T, sd, off, web, bent):
                r = rows_; e = 1e-3; P = s.f(np.full(len(T), u), T); A = s.f(np.full(len(T), u), T + e) - P; n = unit(np.cross(A, [0, 0, 1.])); n = n * np.sign((n * (P - [0, 2.2, 0]) * [1, 1, 0]).sum(1))[:, None]; m = np.array([sd, 1, 1]); a, b = P - n * off, P - n * (off + web); c = b + np.array([0, 0, .09]); bend = np.array([0, 0, 1.]) * (.9 if bent else 0) * np.linspace(0, 1, len(T))[:, None] ** 3; u0 = s.rng.random(); q = Geo(); arc = arclen(P)
                q.grid(np.stack([a + bend, b + bend]) * m, np.stack(np.broadcast_arrays((arc / 4 + u0)[None], np.array([r.v0, lerp(r.v0, r.v1, .6)])[:, None]), -1), 'parts'); q.grid(np.stack([b + bend, c + bend]) * m, np.stack(np.broadcast_arrays((arc / 4 + u0)[None], np.array([lerp(r.v0, r.v1, .6), r.v1])[:, None]), -1), 'parts'); s.g += q
    def rusticles(s, pts, down, ln=(.12, .55), r=(.016, .042)):
        """dripping rust under edges; down = the world's down in the frame of this half"""
        if s.L: return
        q = s.R['frame']; down = np.asarray(down, float); u = unit(np.cross(down, (.3, .1, 1))); w = np.cross(down, u)
        for p in np.asarray(pts, float): l, a = s.rng.uniform(*ln) * s.rng.uniform(.5, 1), s.rng.uniform(*r); an = np.arange(4) / 4 * 2 * np.pi + s.rng.uniform(0, 1.5); c = np.cos(an)[:, None] * u + np.sin(an)[:, None] * w; k = np.vstack([p - down * .02 + c * a, p + down * l * .55 + c * a * .75, [p + down * l + u * s.rng.normal(0, .02)]]); I = [[i, (i + 1) % 4, 4 + i] for i in range(4)] + [[(i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)] + [[4 + i, 4 + (i + 1) % 4, 8] for i in range(4)]; g = Geo(); u0 = s.rng.random(); g.add(k, np.vstack([c, c, [down]]), np.stack([u0 + np.r_[an, an, 0] * .01, np.r_[np.full(4, lerp(q.v0, q.v1, .2)), np.full(4, lerp(q.v0, q.v1, .55)), lerp(q.v0, q.v1, .8)]], 1), I, 'parts', (1.05, .82, .62)); orient(g); s.g += g
    def port(s, F, U, T, sd, r=.15):
        """round window with its bronze ring, black inside"""
        e = 1e-3; P = F(U, T); n = unit(np.cross(F(U, T + e) - P, F(U + e, T) - P)); n = n * np.sign(n[0]); m = np.array([sd, 1, 1]); P, n = P * m, n * m; s.ring([(r + .055, -.03), (r + .055, .025), (r + .01, .045), (r - .005, .0)], s.n(12, 6), 'bronze', P, n); a = np.arange(10) / 10 * 2 * np.pi; x = unit(np.cross((0, 1, 0), n)); y = np.cross(n, x); q = s.R['frame']; fan(s.g, P + n * .012 + r * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y), n, np.full((10, 2), (.2, lerp(q.v0, q.v1, .5))), 'parts', (.10, .12, .12))
    def stringers(s, F, sd, ts, u0, u1, hu, ht, r=1.2):
        for t in ts:
            h = math.sqrt(max(0, r * r - (t - ht) ** 2)); segs = [(u0, hu - h), (hu + h, u1)] if h else [(u0, u1)]
            for a, b in segs:
                if b - a > .4: u = np.linspace(a, b, max(2, int(round((b - a) / s.n(1.1, 2.2))) + 1)); P = F(u, np.full(len(u), t)); s.pole((P - [.16, 0, 0]) * [sd, 1, 1], .055, 'frame', s.n(4, 3), caps='ab')
    def wall(s, o, X, Y, w, h, opens=(), row='white', strip=1.0, rim=.09, cut=(), C=(1, 1, 1)):
        """thin wall w x h from the corner o with rectangular openings (x0, y0, x1, y1); cut = cells to leave out"""
        o, X, Y = [np.asarray(v, float) for v in (o, X, Y)]; n = unit(np.cross(X, Y)); r = s.R[row]; ns = max(1, int(round(h / strip))); st = h / ns; xs = sorted({0., w, *[v for q in opens for v in (q[0], q[2])]}); ys = sorted({*np.linspace(0, h, ns + 1).round(6).tolist(), *[v for q in opens for v in (q[1], q[3])]}); xs = [x for x in xs if 0 <= x <= w]; ys = [y for y in ys if 0 <= y <= h]; q = Geo(); u0 = s.rng.random()
        for a, b in zip(xs, xs[1:]):
            for c, d in zip(ys, ys[1:]):
                m = ((a + b) / 2, (c + d) / 2)
                if b - a < 1e-4 or d - c < 1e-4 or any(p[0] < m[0] < p[2] and p[1] < m[1] < p[3] for p in opens): continue
                k = int(m[1] / st); v = lambda y: lerp(r.v1, r.v0, np.clip((y - k * st) / st, .01, .99)); P = np.array([[o + X * a + Y * d, o + X * b + Y * d], [o + X * a + Y * c, o + X * b + Y * c]]); q.grid(P, [[[a / 4 + u0 + .3 * k, v(d)], [b / 4 + u0 + .3 * k, v(d)]], [[a / 4 + u0 + .3 * k, v(c)], [b / 4 + u0 + .3 * k, v(c)]]], 'parts', N=np.broadcast_to(n, (2, 2, 3)), C=np.broadcast_to(np.array(C, float), (2, 2, 3)), tag='wall')
        if s.L == 0:
            f = s.R['frame']
            for a, c, b, d in opens:
                e = [(a, c), (b, c), (b, d), (a, d)]
                for (x0, y0), (x1, y1) in zip(e, e[1:] + e[:1]):
                    if y0 == y1 == 0: continue
                    A, B = o + X * x0 + Y * y0, o + X * x1 + Y * y1; nn = unit(np.cross(B - A, n)); q.grid([[A + n * .03, B + n * .03], [A - n * rim, B - n * rim]], [[[0, f.v0], [.2, f.v0]], [[0, f.v1], [.2, f.v1]]], 'parts', N=np.broadcast_to(nn, (2, 2, 3)))
        s.g += q
def glyphs(word, H, s):
    """letters as flat convex pieces"""
    Q = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; out = []; x = 0.
    def arc(c, r, a0, a1, n, w=1.): a = np.radians(np.linspace(a0, a1, n + 1)); o = [(c[0] + r * w * math.cos(t), c[1] + r * math.sin(t)) for t in a]; i = [(c[0] + (r * w - s) * math.cos(t), c[1] + (r - s) * math.sin(t)) for t in a]; return [[i[k], o[k], o[k + 1], i[k + 1]] for k in range(n)]
    def A(): w, a = H * .88, s * 1.1; m = H / (w / 2 - s / 2); yi = m * (w / 2 - a); X = lambda y: a + y / m; p = [(0, 0), (a, 0), (w / 2, yi), (w / 2, H), (w / 2 - s / 2, H)]; return [p, [(w - q, y) for q, y in p][::-1], [(X(.2 * H), .2 * H), (w - X(.2 * H), .2 * H), (w - X(.38 * H), .38 * H), (X(.38 * H), .38 * H)]], w
    G = dict(M=lambda: ([Q(0, 0, s, H), Q(H * .95 - s, 0, H * .95, H), [(s, H), (s, H * .68), (H * .475, H * .22), (H * .475, H * .52)], [(H * .95 - s, H), (H * .475, H * .52), (H * .475, H * .22), (H * .95 - s, H * .68)]], H * .95), A=A, I=lambda: ([Q(0, 0, s, H)], s), L=lambda: ([Q(0, 0, s, H), Q(s, 0, H * .62, s)], H * .62),
             R=lambda: ([Q(0, 0, s, H), Q(s, H - s, H * .45, H), Q(s, H * .40, H * .45, H * .40 + s), *arc((H * .45, H * .70), H * .30, -90, 90, 4), [(H * .34, H * .40), (H * .57, H * .40), (H * .82, 0), (H * .59, 0)]], H * .82), O=lambda: (arc((H * .42, H * .5), H * .5, 0, 360, 10, .84), H * .84),
             G=lambda: (arc((H * .42, H * .5), H * .5, 45, 360, 9, .84) + [Q(H * .42, H * .38, H * .84 - s * .5, H * .38 + s)], H * .84), D=lambda: ([Q(0, 0, s, H), Q(s, 0, H * .32, s), Q(s, H - s, H * .32, H), *arc((H * .32, H * .5), H * .5, -90, 90, 6)], H * .82))
    for k in word: ps, w = G[k](); out += [[(x + a, b) for a, b in p] for p in ps]; x += w + s * 1.05
    return out, x - s * 1.05

def pose(yaw, pitch, roll, t, half_turn=False): return rotm((0, 1, 0), yaw + (180 if half_turn else 0)) @ rotm((1, 0, 0), pitch) @ rotm((0, 0, 1), roll), np.asarray(t, float)
BOW, STERN = pose(7, -2.0, -17, (-.6, -.30, 4.3)), pose(-11, 5.0, 30, (.8, .10, -4.4), True)
def bow(rows, L):
    s = Half(rows, L, 11, bowf, 16.5); st = STEP[L]; rg = np.random.default_rng(5)
    top = lambda u: GT + np.interp(u, [0, 8.5, 9.0, 17], [.80, .80, 2.35, 2.45]); edge = lambda k: [(1.6, .02), (1.0, .8), (1.9, 1.5), (.7, 2.3), (1.3, 3.0), (.35, 3.7), (1.0, 4.6), (.5, 5.4), (1.7, 6.1), (1.1, GT), (1.9, GT + .5), (2.2, GT + .80)] if k > 0 else [(.9, .02), (1.6, .9), (.6, 1.9), (1.5, 2.7), (2.3, 3.4), (1.7, 4.3), (.8, 5.0), (1.4, 5.9), (.5, GT), (1.2, GT + .80)]
    big = {1: (5.0, 4.5), -1: (11.6, 5.3)}
    for sd in (1, -1):
        poly = np.array(edge(sd)[::-1] + [(16.5, .02), (16.5, top(16.5)), (9.0, top(9.0)), (8.5, top(8.5))][::1]); tear = ragged(edge(sd), rg) if L == 0 else np.array(edge(sd)); poly = np.vstack([tear, [(8.5, top(8.5)), (9.0, top(9.0)), (16.5, top(16.5)), (16.5, .02)]]); holes = [blob(big[sd], 1.12, rg, 12, .20)] + ([blob((3.2, 6.35), .42, rg, 8), blob((12.4, 5.2), .60, rg, 9, .4), blob((8.1, 3.3), .5, rg, 9, .35), blob((14.2, 7.9), .30, rg, 7)] if sd > 0 else [blob((5.8, 5.6), .62, rg, 9, .35), blob((7.4, 3.4), .40, rg, 8), blob((3.9, 4.1), .33, rg, 7), blob((13.9, 7.2), .28, rg, 7)])[:4 if L == 0 else 1]
        F = lambda u, t, sd=sd: bowf(u, t) * [sd, 1, 1]; s.surf(F, poly, holes, st, curl=(0, *range(1, len(holes) + 1)))
    if L < 2: s.ribs(np.arange(-.75, 15.6, 1.1 if L == 0 else 2.2), lambda u: GT + (1.75 if u > 9 else 0) - .05, .012, {(0, 1): 3.1, (0, -1): 4.2, (1, 1): 5.2}, [(sd, *big[sd], 1.18) for sd in (1, -1)])
    # stem bar, keel, rubbing strake
    t = np.linspace(.0, top(16.5), s.n(9, 5, 3)); s.pole(bowf(np.full(len(t), 16.5), t) * [0, 1, 1] + [0, 0, .02], .075, 'frame', s.n(6, 4, 3)); u = np.linspace(-.4, 16.4, s.n(14, 7, 3))
    if L < 2:
        for sd in (1, -1): s.pole(bowf(u, np.full(len(u), GT)) * [sd, 1, 1] + [sd * .03, 0, 0], .065, 'frame', s.n(5, 3)); u2 = np.linspace(9.1, 16.4, s.n(9, 5)); s.pole(bowf(u2, np.full(len(u2), GT + 2.42)) * [sd, 1, 1], .05, 'frame', s.n(5, 3)); s.pole(bowf(np.linspace(1.3, 8.6, s.n(5, 3)), np.full(s.n(5, 3), GT + .82)) * [sd, 1, 1], .05, 'frame', s.n(5, 3))
    # decks: open hatch over the hold, forecastle deck; hold floor
    xh = lambda z, T: float(np.interp(z, (q := bowf(np.linspace(0, 16.5, 60), np.full(60, T)))[:, 2], q[:, 0])); yd = lambda z, y: y * (1 + .10 * np.clip(z / 16.5, 0, 1) ** 2)
    def deck(y, z0, z1, holes, T, rag=None, curl=(), C=(1, 1, 1), n=9, x_=.02):
        zs = np.linspace(z0, z1, n); r = [(xh(z, T) - x_, z) for z in zs]; e = rag or [(-r[0][0], z0)]; poly = np.array(r + [(-a, b) for a, b in r[::-1]] + (rag or [])); s.surf(lambda a, b: np.stack([a, yd(b, y) + 0 * a, b], -1), poly, holes, st, C, curl, out_=(0, 1, 0))
    deck(DK, .9 if L < 2 else 1.0, 9.0, [np.array([(-2.1, 0), (2.1, 0), (2.1, 6.4), (-2.1, 6.4)]) + [0, .901 if L < 2 else 1.001]] if False else [np.array([(-2.1, 1.3), (2.1, 1.3), (2.1, 6.4), (-2.1, 6.4)])], GT, None); deck(FC, 8.8, 16.2, [blob((.9, 11.8), .5, rg, 8)] if L < 2 else [], GT + FC - DK, None, (1,), n=8)
    s.surf(lambda a, b: np.stack([a, .42 + 0 * a, b], -1), np.array([(-2.9, 1.2), (-1.4, .5), (.2, 1.5), (1.6, .3), (2.9, .9), (2.75, 7.6), (-2.75, 7.6)]), [], st, (.8, .78, .72), (), out_=(0, 1, 0))
    if L < 2:                                                                    # the plates between break and hatch are gone; coaming round the rest of the hatch
        for sd in (1, -1): s.bx((sd * 2.1, DK - .25, 1.3), (sd * 2.16, DK + .55, 6.4), 'plate', bev=.01)
        s.bx((-2.16, DK - .25, 6.4), (2.16, DK + .55, 6.46), 'plate', bev=.01)
    # bulkheads: end of the hold, front of the forecastle with its doorway
    bw = lambda z, y0, y1, n=5: [(xh(z, girth(y)) - .03, y) for y in np.linspace(y0, y1, n)]
    p = bw(7.6, .35, DK); s.surf(lambda a, b: np.stack([a, b, 7.6 + 0 * a], -1), np.array(p + [(-a, b) for a, b in p[::-1]]), [], st * 1.2, (.85, .83, .78), (), out_=(0, 0, -1)); x = xh(8.85, GT + 1) - .03; s.wall((-x, yd(8.85, DK), 8.85), (1, 0, 0), (0, 1, 0), 2 * x, FC - DK + .03, [(x - .3, 0, x + 1.05, 1.62)] if L < 2 else [], 'white', .95)
    # bits on deck: hatch boards, winch, mast stump, windlass, bitts, bell, anchor, ladder, broken rail
    s.pole([(0, DK - .3, 7.7), (.02, DK + 1.6, 7.72), (.10, DK + 2.2, 7.78)] if L < 2 else [(0, DK, 7.7), (.1, DK + 2.2, 7.7)], np.array([.17, .165, .12]) if L < 2 else .16, 'crate', s.n(9, 5, 3)); s.pts['mast'] = (0, DK + 2.2, 7.8)
    if L < 2:
        for i, (z, a) in enumerate(((6.05, 0), (5.72, 3), (5.36, -4), (4.2, 12))): s.bx((-2.3, DK + .55, z - .15), (2.3, DK + .61, z + .15), 'crate', R=rotm((0, 1, 0), a) @ rotm((0, 0, 1), 2.5 * (i == 3)), bev=.01)
        for sd in (1, -1): s.bx((sd * 1.05, DK, 7.05), (sd * 1.12, DK + .78, 7.55), 'frame', bev=.01)
        s.ring([(.26, -1.0), (.26, -.92), (.15, -.9), (.15, .9), (.26, .92), (.26, 1.0)], s.n(12, 6), 'frame', (0, DK + .52, 7.3), (1, 0, 0)); s.ring([(0, 1.08), (.13, 1.08), (.15, 1.30), (0, 1.32)], s.n(9, 5), 'frame', (0, DK + .52, 7.3), (1, 0, 0))
        y = yd(12.4, FC); s.ring([(0, -.95), (.20, -.95), (.24, -.80), (.14, -.72), (.14, .72), (.24, .80), (.20, .95), (0, .95)], s.n(12, 6), 'frame', (0, y + .45, 13.2), (1, 0, 0)); [s.bx((e - .06, y, 13.0), (e + .06, y + .62, 13.45), 'frame', bev=.015) for e in (-.45, .45)]
        for sd in (1, -1):
            for z in (10.3, 10.75): s.ring([(.09, 0), (.09, .42), (.12, .44), (.12, .50), (0, .51)], s.n(9, 5), 'frame', (sd * 1.75, yd(z, FC), z), (0, 1, 0))
    if L == 0:
        y = yd(9.4, FC); c = np.array([0, y, 9.35]); s.pole([c + [-.32, 0, 0], c + [-.32, 1.0, 0], c + [-.18, 1.22, 0], c + [.18, 1.22, 0], c + [.32, 1.0, 0], c + [.32, 0, 0]], .035, 'frame', 6); s.ring([(.235, -.02), (.225, .02), (.165, .12), (.135, .26), (.11, .33), (.05, .37), (0, .38)], 16, 'bronze', c + [0, .72, 0], (0, 1, 0), hard=False); s.ring([(0, .30), (.09, .30), (.15, .12), (.215, 0), (.235, -.02)], 16, 'bronze', c + [0, .72, 0], (0, 1, 0), hard=False); s.pole([c + [0, .92, 0], c + [0, .68, 0]], np.array([.012, .032]), 'frame', 6, caps='b')
        for i, z in enumerate((10.2, 11.4, 12.6, 13.8, 14.9)):                      # rail posts, some bent or gone
            for sd in (1, -1):
                if (i, sd) in ((1, 1), (3, -1)): continue
                p = np.array([sd * (xh(z, GT + 2.4) - .06), yd(z, FC) + .55, z]); b = rg.uniform(-.18, .18); s.pole([p, p + [b * .4, .5, 0], p + [b, .92, b]], .022, 'frame', 5)
        for sd in (1, -1): q = [np.array([sd * (xh(z, GT + 2.4) - .06), yd(z, FC) + 1.42, z]) for z in np.linspace(10.2, 12.4 if sd > 0 else 13.6, 6)]; s.pole(np.array(q) + np.c_[np.zeros(6), .10 * np.sin(np.arange(6) * 1.7), np.zeros(6)], .018, 'frame', 4)
        a0 = bowf(14.6, GT + 1.0) * [1, 1, 1]; s.ring([(.24, -.06), (.27, .03), (.20, .07), (.16, .02)], 12, 'frame', a0, unit(np.array([.85, -.1, .35]))); q = a0 + [.14, -.18, .06]; s.pole([q, q + [.10, -1.25, .04]], .055, 'frame', 7, caps='ab'); s.bx((-.62, -.10, -.07), (.62, .06, .07), 'frame', R=rotm((0, 1, 0), 68), at=q + [.11, -1.25, .04], bev=.03)          # anchor in its hawse
        for sd in (1, -1): e = q + [.11, -1.22, .04] + rotm((0, 1, 0), 68) @ np.array([sd * .55, 0, 0]); s.pole([e, e + [.05, .32, 0], e + [.02, .55, 0]], np.array([.07, .06, .015]), 'frame', 5, squash=.6)
        for x_ in (-.17, .17): s.pole([(x_ + 1.2, .42, 7.52), (x_ + 1.2, DK + .2, 7.50)], .025, 'frame', 5)
        for y in np.arange(.75, DK, .36): s.pole([(1.03, y, 7.51), (1.37, y, 7.51)], .017, 'frame', 4)
        # cargo in the hold, slid to the low side
        for i, (x, z, a, e, row) in enumerate(((-1.95, 6.6, 8, .78, 'crate'), (-1.2, 6.9, -12, .70, 'crate'), (-2.1, 5.5, 25, .74, 'crate'), (-1.9, 6.55, 14, .62, 'crate'), (-.6, 5.9, 40, .6, 'crate'))): y = .42 + (.80 if i == 3 else 0); s.bx((x - e / 2, y, z - e / 2), (x + e / 2, y + e * .92, z + e / 2), row, R=rotm((0, 1, 0), a) @ rotm((0, 0, 1), -4 + 3 * i), bev=.02)
        for i, (x, z, a) in enumerate(((.7, 6.8, 0), (1.35, 6.5, 0), (-.9, 4.2, 1), (-2.3, 3.6, 1))): d = (0, 1, 0) if not a else unit(np.array([.3, 0, 1 - 2 * (i % 2)])); s.ring([(0, 0), (.27, 0), (.285, .03), (.27, .06), (.27, .40), (.285, .43), (.27, .46), (.27, .80), (.285, .83), (.27, .85), (0, .83)], 12, 'gold' if i % 3 == 0 else 'frame', (x, .42 if not a else .70, z), d, hard=[1, 10 - 1])
    if L < 2:
        for sd in (1, -1):
            for u_ in (10.1, 12.2, 14.1): s.port(bowf, u_, GT + .55, sd)
            s.stringers(bowf, sd, (2.9, 5.0), 1.6, 13.5, *big[sd])
    if L == 0:
        dn = BOW[0].T @ np.array([0, -1., 0])
        for sd in (1, -1):
            for z in np.arange(1.45, 7, 1.1): s.bx((sd * 2.12, DK - .20, z), (sd * (xh(z, GT) - .10), DK - .04, z + .06), 'frame', bev=0)
            z = np.linspace(1.5, 16, 34) + rg.uniform(-.2, .2, 34); s.rusticles(bowf(np.clip(z, 0, 16.4), np.full(34, GT)) * [sd, 1, 1] + [sd * .03, -.05, 0], dn); z = rg.uniform(1.4, 6.3, 10); s.rusticles(np.stack([np.full(10, sd * 2.13), np.full(10, DK - .26), z], 1), dn, (.15, .7))
        s.rusticles(np.stack([rg.uniform(-2.6, 2.6, 12), np.full(12, FC - .02), np.full(12, 8.84)], 1), dn); s.rusticles(np.stack([np.linspace(-2, 2, 8), np.full(8, DK - .24), np.full(8, 6.43)], 1), dn, (.2, .8))
    # the name on both bows
    ps, w = glyphs('MARIGOLD', .46, .085); z0 = 10.55; r = rows['gold']
    for sd in (1, -1) if L < 2 else ():
        for p in ps:
            p = np.array(p); U = z0 + (w - p[:, 0] if sd > 0 else p[:, 0]) * (4.2 / w); T = GT + 1.12 + p[:, 1]; P = bowf(U, T) * [sd, 1, 1]; e = 1e-3; n = unit(np.cross(bowf(U, T + e) - bowf(U, T), bowf(U + e, T) - bowf(U, T))) * [sd, 1, 1]; n = n * np.sign(n[:, :1] * sd); q = Geo(); k = len(p); q.add(P + n * .035, n, np.stack([p[:, 0] / 4 + .1 * sd + .3, lerp(r.v1, r.v0, .04 + .92 * p[:, 1] / .46)], 1), [[0, i, i + 1] for i in range(1, k - 1)], 'parts', (1.12, 1.1, 1.05)); L == 0 and [q.add(np.array([P[i] - n[i] * .01, P[(i + 1) % k] - n[i] * .01, P[(i + 1) % k] + n[(i + 1) % k] * .035, P[i] + n[i] * .035]), None, np.full((4, 2), (.3, lerp(r.v0, r.v1, .5))), [[0, 1, 2], [0, 2, 3]], 'parts') for i in range(k)]; s.g += q
    # boxes for swimmers
    x_ = lambda z, T=5.0: xh(z, T)
    for sd, nm in ((1, 'port'), (-1, 'star')):
        hz = (3.9, 6.1) if sd > 0 else (10.5, 12.7); hy = [float(sec(big[sd][1] + k * 1.06)[1]) for k in (-1, 1)]                       # the box leaves the hole open: its lower and upper edge as heights
        for i, (a, b) in enumerate(((1.2, 3.9), (3.9, 6.1), (6.1, 8.4), (8.4, 10.5), (10.5, 12.7), (12.7, 14.6), (14.6, 16.6))):
            xa, xb = x_(a), x_(b); m, ln = (xa + xb) / 2, math.hypot(b - a, xb - xa); dg = sd * math.degrees(math.atan2(xb - xa, b - a)); hi = DK + .8 if b < 8.5 else 6.4
            for y0, y1 in (((-.2, hy[0]), (hy[1], hi)) if (a, b) == hz else ((-.2, hi),)): s.out(f'bow_{nm}{i}{"u" if y0 > 0 else ""}', (sd * m - .20, y0, (a + b) / 2 - ln / 2), (sd * m + .20, y1, (a + b) / 2 + ln / 2), (0, 1, 0), dg)
        s.out(f'bow_deck_{nm}', (sd * 2.1, DK - .15, 1.3), (sd * 3.5, DK + .02, 6.4))
    s.out('bow_floor', (-3.0, -.3, .8), (3.0, .45, 7.6)); s.out('bow_floor2', (-1.9, -.3, 7.6), (1.9, .6, 12.5)); s.out('bow_bulkhead', (-3.3, .2, 7.5), (3.3, DK, 7.7)); s.out('bow_deck_mid', (-3.4, DK - .15, 6.4), (3.4, DK + .05, 9.2)); s.out('bow_fc_a', (-3.2, FC - .1, 8.8), (3.2, FC + .1, 11.8)); s.out('bow_fc_b', (-2.4, FC, 11.8), (2.4, FC + .25, 14.2)); s.out('bow_fc_c', (-1.2, FC + .1, 14.2), (1.2, FC + .4, 16.4)); s.out('bow_deck_f', (-3.0, DK, 9.2), (3.0, DK + .15, 12.2)); s.out('bow_front_a', (-3.3, DK, 8.75), (-.3, FC, 8.95)); s.out('bow_front_b', (1.05, DK, 8.75), (3.3, FC, 8.95)); s.out('bow_front_c', (-.3, DK + 1.62, 8.75), (1.05, FC, 8.95)); s.out('bow_winch', (-1.3, DK, 7.0), (1.3, DK + .8, 7.6)); s.out('bow_mast', (-.18, DK, 7.55), (.18, DK + 2.2, 7.9)); s.out('bow_windlass', (-1., FC, 12.9), (1., FC + .85, 13.5))
    s.pts.update(bell=((0, yd(9.4, FC) + .85, 9.35), (0, 0, -1)), hold=((0, 1.7, 4.6), (0, 0, 1)), name=(bowf(z0 + 2.1, GT + 1.35), unit(np.array([.93, .05, .35])))); return s
def stern(rows, L):
    s = Half(rows, L, 23, sternf, 16.); st = STEP[L]; rg = np.random.default_rng(9); top = GT + .80
    edge = {1: [(1.3, .02), (.6, 1.0), (1.5, 1.9), (2.2, 2.7), (1.2, 3.5), (.5, 4.3), (1.4, 5.2), (.8, 6.0), (1.9, GT), (1.2, top)], -1: [(.8, .02), (1.5, .8), (.4, 1.7), (1.2, 2.6), (.7, 3.5), (1.9, 4.2), (1.1, 5.1), (2.0, 5.9), (1.3, GT), (2.1, top)]}
    for sd in (1, -1):
        tear = ragged(edge[sd], rg) if L == 0 else np.array(edge[sd]); poly = np.vstack([tear, [(16., top), (16., 4.9), (14.4, 4.2), (13.9, .02)]]); holes = [blob((8.6, 4.4) if sd > 0 else (3.6, 4.8), 1.10, rg, 12, .2)] + ([blob((4.2, 5.6), .5, rg, 9, .35), blob((11.6, 5.7), .38, rg, 8), blob((5.8, 3.2), .32, rg, 7)] if sd > 0 else [blob((9.4, 5.3), .55, rg, 9, .35), blob((7.0, 3.4), .42, rg, 8), blob((12.6, 6.0), .3, rg, 7)])[:3 if L == 0 else 0]
        s.surf(lambda u, t, sd=sd: sternf(u, t) * [sd, 1, 1], poly, holes, st, curl=(0, *range(1, len(holes) + 1)))
    if L < 2: s.ribs(np.arange(-.7, 14.0, 1.1 if L == 0 else 2.2), GT - .05, .012, {(0, 1): 4.4, (0, -1): 2.9, (1, -1): 5.0}, [(1, 8.6, 4.4, 1.16), (-1, 3.6, 4.8, 1.16)])
    q = sternf(np.linspace(0, 16, 60), np.full(60, GT)); xh = lambda z, T=GT: float(np.interp(z, (w := sternf(np.linspace(0, 16, 60), np.full(60, T)))[:, 2], w[:, 0])); yd = lambda z, y=DK: y * (1 + .06 * np.clip(z / 16., 0, 1) ** 2)
    def deck(y, z0, z1, holes, C=(1, 1, 1), n=11): r = [(xh(z) - .02, z) for z in np.linspace(z0, z1, n)]; s.surf(lambda a, b: np.stack([a, yd(b, y) + 0 * a, b], -1), np.array(r + [(-a, b) for a, b in r[::-1]]), holes, st, C, (), out_=(0, 1, 0))
    deck(DK, 1.0, 15.9, [np.array([(-2.1, 1.35), (2.1, 1.35), (2.1, 4.9), (-2.1, 4.9)]), np.array([(-1.15, 9.0), (1.15, 9.0), (1.15, 11.2), (-1.15, 11.2)])] if L < 2 else [np.array([(-2.1, 1.35), (2.1, 1.35), (2.1, 4.9), (-2.1, 4.9)])])
    s.surf(lambda a, b: np.stack([a, .42 + 0 * a, b], -1), np.array([(-2.9, .9), (-1.2, 1.5), (.3, .6), (1.7, 1.3), (2.9, .5), (2.6, 7.), (1.5, 11.4), (-1.5, 11.4), (-2.6, 7.)]), [], st, (.8, .78, .72), (), out_=(0, 1, 0))
    bw = lambda z, y0, y1, n=5: [(xh(z, girth(y)) - .03, y) for y in np.linspace(y0, y1, n)]; p = bw(6.2, .35, DK); s.surf(lambda a, b: np.stack([a, b, 6.2 + 0 * a], -1), np.array(p + [(-a, b) for a, b in p[::-1]]), [blob((.6, 1.75), 1.05, rg, 11, .2)] if L < 2 else [], st, (.85, .83, .78), (1,), out_=(0, 0, -1))
    if L < 2:
        for sd in (1, -1): s.bx((sd * 2.1, DK - .25, 1.35), (sd * 2.16, DK + .55, 4.9), 'plate', bev=.01)
        s.bx((-2.16, DK - .25, 4.9), (2.16, DK + .55, 4.96), 'plate', bev=.01)
    # deck house, boat deck, wheelhouse (its port side torn open), casing with the stump of the funnel
    y0, h1 = DK + .02, 2.15; z0, z1, hw_ = 5.9, 12.9, 2.45; win = lambda *xs: [(x, 1.05, x + .55, 1.60) for x in xs]
    s.wall((hw_, y0, z0), (-1, 0, 0), (0, 1, 0), 2 * hw_, h1, [(.7, 0, 1.75, 1.85), (3.0, 1.0, 3.6, 1.6)] if L < 2 else []); s.wall((-hw_, y0, z1), (1, 0, 0), (0, 1, 0), 2 * hw_, h1, [(1.9, 0, 3.1, 1.85)] if L < 2 else []); s.wall((hw_, y0, z1), (0, 0, -1), (0, 1, 0), z1 - z0, h1, win(.8, 2.0, 5.6) + [(3.4, 0, 4.7, 1.85)] if L < 2 else []); s.wall((-hw_, y0, z0), (0, 0, 1), (0, 1, 0), z1 - z0, h1, win(.7, 1.9, 4.6, 5.8) if L < 2 else [])
    y1 = y0 + h1
    if L == 2: s.bx((-hw_ - .3, y1, z0 - .3), (hw_ + .3, y1 + .08, z1 + .3), 'deck')
    else: s.surf(lambda a, b: np.stack([a, y1 + .0 * a, b], -1), np.array([(-hw_ - .35, z0 - .35), (hw_ + .35, z0 - .35), (hw_ + .35, z1 + .35), (-hw_ - .35, z1 + .35)]), [np.array([(-.75, 9.35), (.75, 9.35), (.75, 10.85), (-.75, 10.85)]), blob((1.5, 11.7), .5, rg, 9, .35)], st, (1.05, 1.03, 1.), (2,), out_=(0, 1, 0)); [s.bx((x - .05, y1 + .04, z0 - .35), (x + .19, y1 + .075, 9.0), 'deck', bev=.0) for x in np.arange(-2.7, 2.6, .27) if rg.random() < .55 and abs(x + .1) > 1.95]
    a, b, h2, w2 = 6.1, 9.0, 2.12, 1.75; s.wall((w2, y1, a), (-1, 0, 0), (0, 1, 0), 2 * w2, h2, [(.22, .98, 1.10, 1.72), (1.31, .98, 2.19, 1.72), (2.40, .98, 3.28, 1.72)] if L < 2 else [], strip=1.06); s.wall((-w2, y1, a), (0, 0, 1), (0, 1, 0), b - a, h2, [(.25, .98, 1.15, 1.72), (1.45, 0, 2.45, 1.86)] if L < 2 else [], strip=1.06); s.wall((-w2, y1, b), (1, 0, 0), (0, 1, 0), 2 * w2, h2, [(2.2, .98, 3.0, 1.62)] if L < 2 else [], strip=1.06)
    if L < 2:                                                                    # what is left of the port side: a post, the sill, a hanging sheet
        s.bx((w2 - .04, y1, a), (w2 + .04, y1 + h2, a + .28), 'white', bev=.01); s.bx((w2 - .04, y1, b - .35), (w2 + .04, y1 + h2, b), 'white', bev=.01); s.surf(lambda u, v: np.stack([w2 + .02 + .45 * (h2 - v) ** 2 * .35, y1 + v, a + u], -1), np.array([(.28, h2), (.28, 1.55), (.7, 1.25), (1.1, 1.6), (1.6, 1.42), (2.1, 1.7), (2.55, 1.5), (2.55, h2)]), [], .5, (1.1, 1.08, 1.02), (), out_=(1, 0, 0)) if L == 0 else None
        s.surf(lambda u, v: np.stack([u, y1 + h2 + .02 - .05 * u + .0 * v, v], -1), np.array([(-w2 - .3, a - .35), (w2 + .3, a - .35), (w2 + .35, 7.4), (1.0, 7.9), (1.3, 8.6), (.5, b + .3), (-w2 - .3, b + .3)]), [], st, (1.05, 1.03, 1.), (0,), out_=(0, 1, 0))
    else: s.bx((-w2 - .2, y1 + h2, a - .2), (w2 + .2, y1 + h2 + .08, b + .2), 'deck')
    c = (0, y1, 10.1); s.ring([(.86, 0), (.86, .55), (.90, .60), (.76, .60)] if L < 2 else [(.86, 0), (.80, .6)], s.n(20, 10, 6), 'gold', c, (0, 1, 0)); L < 2 and s.ring([(.70, .62), (.66, -1.4)], s.n(14, 8), 'frame', c, (0, 1, 0))
    # counter stern: rail round the taffrail, rudder, propeller and its shaft
    if L < 2: a_ = np.linspace(-1, 1, s.n(17, 9)); u = 16. - 8.5 * np.abs(a_) ** 1.8; P = sternf(np.minimum(u, 15.995), np.full(len(u), top)) * np.stack([np.sign(a_), 0 * a_ + 1, 0 * a_ + 1], 1); s.pole(P, .055, 'frame', s.n(5, 3)); P2 = P + [0, .55, 0]; s.pole(P2[2:-5] if L == 0 else P2[1:-3], .024, 'frame', s.n(5, 3)); L == 0 and [s.pole([P[i], P2[i]], .02, 'frame', 4) for i in range(2, 12)]
    s.bx((-.07, .35, 14.95), (.07, 3.3, 15.85), 'plate', bev=.03); s.pole([(0, 1.35, 13.4), (0, 1.35, 14.75)], .13, 'frame', s.n(9, 5, 3)); s.pole([(0, .1, 13.8), (0, .12, 15.6)], .10, 'frame', s.n(6, 4, 3)); s.pole([(0, .2, 14.9), (0, 4.0, 14.95)], .07, 'frame', s.n(6, 4, 3)); c = np.array([0, 1.35, 14.55]); s.ring([(0, -.24), (.13, -.20), (.19, -.05), (.18, .12), (.10, .26), (0, .30)], s.n(12, 6, 4), 'bronze', c, (0, 0, 1), up=(0, 1, 0), hard=False); r = rows['bronze']
    for k in range(4):
        A = rotm((0, 0, 1), 90 * k + 18); R_ = np.array([.14, .38, .68, .95, 1.10, 1.16])[:: s.n(1, 1, 5)]; ch = np.array([.24, .42, .56, .50, .30, .06])[:: s.n(1, 1, 5)]; pit = np.radians([58, 46, 34, 27, 24, 23])[:: s.n(1, 1, 5)]; f = np.array([-.5, -.17, .17, .5]) if L < 2 else np.array([-.5, .5]); P = np.stack([np.stack([R_[i] * np.sin(f * ch[i] * math.cos(pit[i]) / R_[i]), R_[i] * np.cos(f * ch[i] * math.cos(pit[i]) / R_[i]), f * ch[i] * math.sin(pit[i])], 1) for i in range(len(R_))]); q = Geo(); q.grid(P, np.stack(np.broadcast_arrays((R_ / 4 + .2 * k)[:, None], lerp(r.v0, r.v1, .5 + f * .9)[None]), -1), 'parts'); q.move(R=A).move(c); s.g += q
    if L == 0:
        # inside the wheelhouse: wheel, telegraph, chart shelf with a drawer; engine room: boiler; davits, cowls, skylight frame, ladder
        c = np.array([-.15, y1 + 1.02, 6.95]); a_ = np.arange(16) / 16 * 2 * np.pi; tl = rotm((1, 0, 0), 0); s.pole(c + np.stack([.42 * np.cos(a_), .42 * np.sin(a_), 0 * a_], 1), .028, 'crate', 6, closed=True); [s.pole([c, c + .58 * np.array([math.cos(b_), math.sin(b_), 0])], np.array([.024, .018]), 'crate', 5, caps='b') for b_ in np.arange(8) * np.pi / 4]; s.ring([(0, -.05), (.09, -.05), (.09, .05), (0, .05)], 9, 'bronze', c, (0, 0, 1)); s.pole([c + [0, 0, -.02], c + [0, 0, -.28]], .05, 'frame', 7); s.bx(c + [-.11, -1.02, -.42], c + [.11, .12, -.22], 'crate')
        q = np.array([.95, y1, 6.75]); s.ring([(.12, 0), (.055, .10), (.05, .86), (.15, .90)], 9, 'bronze', q, (0, 1, 0)); s.ring([(0, -.07), (.16, -.07), (.16, .07), (0, .07)], 14, 'bronze', q + [0, 1.02, 0], (1, 0, .2)); s.pole([q + [.02, 1.02, 0], q + [.06, 1.30, .06]], .016, 'bronze', 5, caps='b'); s.bx((-1.68, y1 + .74, 8.0), (-.35, y1 + .80, 8.9), 'crate'); s.bx((-1.64, y1 + .52, 8.12), (-.42, y1 + .74, 8.88), 'crate'); s.bx((-1.55, y1, 8.2), (-1.47, y1 + .52, 8.8), 'crate'); s.bx((-.52, y1, 8.2), (-.44, y1 + .52, 8.8), 'crate')
        s.ring([(0, -1.45), (.95, -1.45), (1.12, -1.38), (1.15, -1.3), (1.15, 1.3), (1.12, 1.38), (.95, 1.45), (0, 1.45)], 18, 'frame', (0, 1.72, 9.2), (0, 0, 1), hard=[1, 3, 4, 6]); [s.ring([(.30, -.02), (.30, .05), (.24, .07), (0, .07)], 12, 'frame', (x, 1.25, 7.72), (0, 0, -1)) for x in (-.48, .48)]
        for sd in (1, -1):
            for z in (11.3, 12.6): p = np.array([sd * 2.62, y1, z]); s.pole([p, p + [0, 1.25, 0], p + [sd * .22, 1.72, 0], p + [sd * .75, 1.86, 0], p + [sd * .98, 1.70, 0]] if (sd, z) != (1, 12.6) else [p, p + [0, .9, 0], p + [sd * .5, 1.1, .5]], np.array([.055, .05, .045, .04, .035]) if (sd, z) != (1, 12.6) else .05, 'frame', 7, caps='b')
        for x, z, a in ((1.55, 9.7, 40), (-1.5, 9.4, 160)): p = np.array([x, y1, z]); d = np.array([math.sin(D(a)), 0, math.cos(D(a))]); s.pole([p, p + [0, .75, 0], p + [0, .98, 0] + d * .08, p + [0, 1.08, 0] + d * .30], np.array([.13, .13, .15, .24]), 'white', 10)
        for x_ in (-.17, .17): s.pole([(x_ + 2.55, y0 + .1, 12.2), (x_ + 2.6, y1 + .7, 12.2)], .022, 'frame', 5)
        for y in np.arange(y0 + .4, y1 + .5, .34): s.pole([(2.38, y, 12.2), (2.74, y, 12.2)], .016, 'frame', 4)
        for i, (x, z, a, e) in enumerate(((1.7, 5.2, 14, .7), (1.95, 4.3, -20, .62), (.9, 5.4, 35, .56))): s.bx((x - e / 2, .42, z - e / 2), (x + e / 2, .42 + e * .9, z + e / 2), 'crate', R=rotm((0, 1, 0), a) @ rotm((0, 0, 1), 5))
        for i, z in enumerate((3.2, 3.95)): s.ring([(0, 0), (.27, 0), (.285, .03), (.27, .06), (.27, .80), (.285, .83), (0, .83)], 12, 'gold' if i else 'frame', (1.9, .72, z), unit(np.array([.4, 0, 1])), hard=[1, 5])
    if L < 2:
        for sd in (1, -1):
            for u_ in (6.9, 10.6, 12.0): s.port(sternf, u_, girth(3.0), sd)
            s.stringers(sternf, sd, (2.9, 5.0), 1.6, 12.2, *((8.6, 4.4) if sd > 0 else (3.6, 4.8)))
        for x_, r_ in ((-.0, .30), (.0, .40), (.0, .50)): i = int(r_ * 10) - 3; z = 11.35 + .85 * i; s.ring([(r_ * .9, -.02), (r_, 0), (r_, .62), (r_ + .05, .64), (r_ + .05, .70), (0, .72)], s.n(12, 6), 'frame', (0, 2.05, z), (0, 1, 0)); [s.pole([(sx * r_ * .8, .5, z), (sx * r_ * .55, 2.05, z)], .055, 'frame', s.n(5, 3)) for sx in (1, -1)]; s.pole([(0, 2.05, z), (0, 1.5, z), (.10 * (i - 1), .9, z)], .04, 'bronze', s.n(6, 3))
        s.pole([(0, .92, 10.9), (0, 1.0, 13.4)], .09, 'frame', s.n(8, 4)); s.ring([(.0, -.05), (.62, -.05), (.62, .05), (0, .05)], s.n(16, 8), 'frame', (0, .95, 10.95), (0, 0, 1))
    if L == 0:
        dn = STERN[0].T @ np.array([0, -1., 0])
        for sd in (1, -1):
            for z in np.arange(1.45, 5.6, 1.1): s.bx((sd * 2.12, DK - .20, z), (sd * (xh(z) - .10), DK - .04, z + .06), 'frame', bev=0)
            z = np.linspace(1.6, 15, 30) + rg.uniform(-.2, .2, 30); s.rusticles(sternf(z, np.full(30, GT)) * [sd, 1, 1] + [sd * .02, -.05, 0], dn); s.rusticles(np.stack([np.full(14, sd * (hw_ + .33)), np.full(14, y1 - .02), rg.uniform(z0 - .2, z1 + .2, 14)], 1), dn); s.rusticles(np.stack([np.full(9, sd * 2.13), np.full(9, DK - .26), rg.uniform(1.4, 4.8, 9)], 1), dn, (.15, .7))
        s.rusticles(np.stack([rg.uniform(-2.6, 2.6, 12), np.full(12, y1 - .02), np.full(12, z0 - .33)], 1), dn); s.rusticles(np.stack([rg.uniform(-1.9, 1.9, 10), np.full(10, y1 + h2), np.full(10, 5.77)], 1), dn, (.1, .35)); s.rusticles(np.stack([np.linspace(-2, 2, 8), np.full(8, DK - .24), np.full(8, 4.93)], 1), dn, (.2, .8))
    for sd, nm in ((1, 'port'), (-1, 'star')):
        hz = (7.5, 9.7) if sd > 0 else (2.5, 4.7); hy = [float(sec((4.4 if sd > 0 else 4.8) + k * 1.04)[1]) for k in (-1, 1)]; x_ = lambda z: xh(z, 5.0)
        for i, (a, b) in enumerate(((1.1, 2.5), (2.5, 4.7), (4.7, 7.5), (7.5, 9.7), (9.7, 11.6), (11.6, 13.4))):
            xa, xb = x_(a), x_(b); m, ln = (xa + xb) / 2, math.hypot(b - a, xb - xa); dg = sd * math.degrees(math.atan2(xb - xa, b - a))
            for y0_, y1_ in (((-.2, hy[0]), (hy[1], DK + .8)) if (a, b) == hz else ((-.2, DK + .8),)): s.out(f'stern_{nm}{i}{"u" if y0_ > 0 else ""}', (sd * m - .20, y0_, (a + b) / 2 - ln / 2), (sd * m + .20, y1_, (a + b) / 2 + ln / 2), (0, 1, 0), dg)
        s.out(f'stern_deck_{nm}', (sd * 2.1, DK - .15, 1.3), (sd * 3.5, DK + .02, 4.9))
        for i, (a, b) in enumerate(((z0, z1),)): s.out(f'stern_house_{nm}', (sd * hw_ - .08, y0, a), (sd * hw_ + .08, y1, b if sd < 0 else 8.1)); sd > 0 and s.out('stern_house_port2', (hw_ - .08, y0, 9.6), (hw_ + .08, y1, z1))
    s.out('stern_floor', (-3., -.3, .6), (3., .45, 7.)); s.out('stern_floor2', (-1.9, -.3, 7.), (1.9, .45, 11.5)); s.out('stern_bulk_a', (-3.3, .2, 6.1), (-.55, DK, 6.3)); s.out('stern_bulk_b', (1.7, .2, 6.1), (3.3, DK, 6.3)); s.out('stern_bulk_c', (-.55, 2.8, 6.1), (1.7, DK, 6.3)); s.out('stern_deck_a', (-3.4, DK - .15, 4.9), (3.4, DK + .05, 9.0)); s.out('stern_deck_b', (-3.0, DK - .1, 11.2), (3.0, DK + .15, 15.6)); [s.out(f'stern_deck_{k}', (sd * 1.15, DK - .12, 9.), (sd * 3.3, DK + .08, 11.2)) for k, sd in (('c', 1), ('d', -1))]
    s.out('stern_front_a', (.75, y0, z0 - .08), (1.75 - .0 - .0, y1, z0 + .08)) if 0 else None; s.out('stern_front_a', (-hw_, y0, z0 - .08), (.70, y1, z0 + .08)); s.out('stern_front_b', (1.75, y0, z0 - .08), (hw_, y1, z0 + .08)); s.out('stern_back_a', (-hw_, y0, z1 - .08), (-.55, y1, z1 + .08)); s.out('stern_back_b', (.65, y0, z1 - .08), (hw_, y1, z1 + .08)); s.out('stern_boatdeck_a', (-hw_ - .35, y1 - .06, z0 - .35), (hw_ + .35, y1 + .08, 9.35)); s.out('stern_boatdeck_b', (-hw_ - .35, y1 - .06, 10.85), (hw_ + .35, y1 + .08, z1 + .35)); s.out('stern_casing', (-.9, y1, 9.2), (.9, y1 + .7, 11.0)); s.out('stern_boiler', (-1.15, .5, 7.75), (1.15, 2.87, 10.65))
    s.out('stern_wh_front', (-w2, y1, 6.02), (w2, y1 + .98, 6.18)); s.out('stern_wh_front2', (-w2, y1 + 1.72, 6.02), (w2, y1 + h2, 6.18)); s.out('stern_wh_star', (-w2 - .08, y1, 6.1), (-w2 + .08, y1 + h2, 7.55)); s.out('stern_wh_star2', (-w2 - .08, y1, 8.55), (-w2 + .08, y1 + h2, 9.0)); s.out('stern_wh_back', (-w2, y1, 8.92), (w2, y1 + h2, 9.08)); s.out('stern_wh_roof', (-w2 - .3, y1 + h2 - .02, 5.75), (w2 + .3, y1 + h2 + .12, 7.6)); s.out('stern_wh_roof2', (-w2 - .3, y1 + h2 - .02, 7.6), (.7, y1 + h2 + .12, 9.3)); s.out('stern_wh_shelf', (-1.7, y1, 8.0), (-.35, y1 + .8, 8.95)); s.out('stern_wheel', (-.6, y1, 6.6), (.3, y1 + 1.4, 7.05)); s.out('stern_rudder', (-.15, .1, 14.8), (.15, 3.9, 15.9)); s.out('stern_prop', (-.6, .2, 14.2), (.6, 2.5, 14.85)); s.out('stern_run', (-.35, .0, 13.4), (.35, 3.0, 14.4)); s.out('stern_counter', (-2.2, 3.0, 13.4), (2.2, DK + .8, 15.4))
    s.pts.update(wheelhouse=((.35, y1 + 1.15, 7.55), (0, 0, -1)), page=((-1.0, y1 + .812, 8.42), (0, 1, 0)), propeller=((0, 1.35, 14.75), (0, 0, 1))); return s
def debris(rows, L):
    """what lies around on the sand, in world coordinates: funnel, mast, cargo, plates, ribs"""
    s = Half(rows, L, 41, None, 0); rg = np.random.default_rng(12); n = s.n
    o, d = np.array([6.0, .42, -9.6]), unit(np.array([.42, .05, .90])); f = lambda pr, row, sg=n(18, 9): s.ring(pr, sg, row, o, d); f([(.70, -.1), (.72, 0), (.74, 1.35)], 'frame'); f([(.74, 1.35), (.76, 1.38), (.76, 2.35), (.74, 2.38)], 'gold'); f([(.74, 2.38), (.73, 4.3), (.78, 4.34), (.78, 4.44), (.70, 4.46)] if L == 0 else [(.74, 2.38), (.73, 4.4)], 'frame'); f([(.68, 4.46), (.67, .0)], 'frame'); 
    if L == 0:                                                                   # the company's flower on the funnel
        up_ = unit(np.array([-.55, .84, 0]) - d * (np.array([-.55, .84, 0]) @ d)); rt = np.cross(d, up_); c = o + d * 1.86; at = lambda x, y, h=.785: c + d * y + (up_ * math.cos(x / .77) + rt * math.sin(x / .77)) * h; r = rows['white']; v = lerp(r.v0, r.v1, .5)
        for i in range(12): a = i * np.pi / 6; q = [at(R_ * math.cos(a + e), R_ * math.sin(a + e)) for R_, e in ((.13, -.22), (.30, -.20), (.36, 0), (.30, .20), (.13, .22))]; s.g.add(np.array(q), up_, [[.25 + .012 * k, v] for k in range(5)], [[0, 1, 2], [0, 2, 3], [0, 3, 4]], 'parts', (1.1, .62, .26))
        a = np.arange(10) * np.pi / 5; s.g.add(np.array([at(.12 * math.cos(b), .12 * math.sin(b), .79) for b in a]), up_, np.full((10, 2), (.3, v)), [[0, i, i + 1] for i in range(1, 9)], 'parts', (.42, .22, .12))
    a, b = np.array([-3.6, 4.6, 8.6]), np.array([-5.4, .12, -.8]); p = spline([a, lerp(a, b, .5) + [0, .12, 0], b], n(6, 3)); s.pole(p, np.linspace(.15, .09, len(p)), 'crate', n(9, 4), caps='ab'); m = lerp(a, b, .62); x_ = unit(np.cross(b - a, (0, 1, .2))); s.pole([m - x_ * 1.4, m + x_ * 1.6], .05, 'crate', n(7, 3), caps='ab')                                                                  # fallen mast with its cross tree
    if L == 0:
        for e, sag in ((-1.3, .5), (1.5, .35)): q = m + x_ * e; s.pole(spline([q, lerp(q, a, .5) - [0, sag, 0], a - [0, .3, 0]], 7), .014, 'rope', 4); s.pole(spline([q, q + [.3 * e, -.9, -.6], q + [.5 * e, .02 - q[1] + .04, -1.6]], 6), .014, 'rope', 4)
    for i, (x, z, e, ry, tz) in enumerate(((1.6, 1.4, .74, 20, 12), (-1.4, -1.0, .66, -35, -20), (2.6, 2.4, .60, 50, 6), (-2.7, 2.2, .70, 8, 30), (3.6, -1.8, .72, 70, -9))[:n(5, 3)]): s.bx((-e / 2, -e * .22, -e / 2), (e / 2, e * .70, e / 2), 'crate', R=rotm((0, 1, 0), ry) @ rotm((0, 0, 1), tz), at=(x, .0, z))
    for i, (x, z, ry, up_) in enumerate(((.6, 3.0, 40, 0), (-.7, 1.9, 120, 0), (3.3, .4, 0, 1), (-3.9, .4, 75, 0), (1.0, -2.6, 10, 0))[:n(5, 3)]): s.ring([(0, 0), (.27, 0), (.285, .03), (.27, .06), (.27, .40), (.285, .43), (.27, .46), (.27, .80), (.285, .83), (0, .83)] if L == 0 else [(0, 0), (.28, 0), (.28, .83), (0, .83)], n(12, 6), 'gold' if i % 2 == 0 else 'frame', (x, -.12 if up_ else .16, z), (0.1, 1, 0) if up_ else unit(np.array([math.sin(D(ry)), .12, math.cos(D(ry))])), hard=True if L else [1, 8])
    for i, (x, z, w, h, ry, rx, y) in enumerate(((-.4, .5, 2.4, 1.7, 25, 8, .10), (2.2, -3.4, 2.0, 1.5, -40, -14, .18), (-3.4, -3.0, 2.6, 1.6, 70, 22, .30), (4.6, 3.2, 1.7, 1.3, 15, -18, .12))[:n(4, 2)]):                                      # torn plates
        M = rotm((0, 1, 0), ry) @ rotm((1, 0, 0), rx); poly = blob((0, 0), 1., rg, 10, .22) * [w / 2, h / 2]; s.surf(lambda u, v, M=M, x=x, y=y, z=z, w=w: np.stack([u, .10 * np.sin(u * 2.2) + .05 * v, v], -1) @ M.T + [x, y, z], poly, [], n(.8, 1.6), (1, 1, 1), (), out_=(0, 1, 0))
    if L == 0:
        for i, (x, z, ry, lean) in enumerate(((1.9, .2, 10, 20), (-1.9, 3.4, 100, -35), (-2.3, -2.2, 60, 10), (.2, -3.6, -20, 40))):                           # ribs that fell outwards
            t = np.linspace(.8, 5.6, 8); x2, y2 = sec(t); M = rotm((0, 1, 0), ry) @ rotm((0, 0, 1), 55 + lean); P = np.stack([x2 - 1.8, y2 - .8, 0 * t], 1) @ M.T; P = P - [0, P[:, 1].min() + .12, 0] + [x, 0, z]; dz = M @ np.array([0, 0, .12]); r = rows['frame']; nn = unit(np.cross(np.gradient(P, axis=0), dz)); q = Geo(); q.grid(np.stack([P, P + nn * .15]), np.stack(np.broadcast_arrays((arclen(P) / 4)[None], np.array([r.v0, lerp(r.v0, r.v1, .6)])[:, None]), -1), 'parts'); q.grid(np.stack([P + nn * .15, P + nn * .15 + dz * .7]), np.stack(np.broadcast_arrays((arclen(P) / 4)[None], np.array([lerp(r.v0, r.v1, .6), r.v1])[:, None]), -1), 'parts'); s.g += q
        t = np.linspace(0, 1, 26); s.pole(np.stack([4.4 - 3.2 * t + .4 * np.sin(9 * t), .05 + 0 * t, 6.8 - 4.5 * t + .5 * np.cos(7 * t)], 1), .045 + .018 * (np.arange(26) % 2), 'frame', 5)                                                               # anchor chain
        c = np.array([-4.6, .05, -3.8]); s.bx((-.95, -.1, -.02), (.95, .55, .03), 'crate', R=rotm((0, 1, 0), 30) @ rotm((1, 0, 0), -60), at=c, bev=.01)
        for i in range(7): x, z = rg.uniform(-3.5, 3.5), rg.uniform(-4, 4); s.ring([(.12, 0), (.15, .08), (.14, .14), (.13, .14), (.13, .02), (0, .02)], 9, 'gold', (x, .0, z), unit(np.array([rg.normal(0, .6), 1, rg.normal(0, .6)])))        # enamel pots, part of her last cargo
    s.boxes += [('debris_funnel', np.array([-.75, -.75, -.1]), np.array([.75, .75, 4.4]), 'M', (basis(d), o)), ('debris_mast', *(lambda c_, l_: (np.array([-.15, -.15, -l_ / 2]), np.array([.15, .15, l_ / 2]), 'M', (basis(unit(b - a)), c_)))((a + b) / 2, np.linalg.norm(b - a)))]; return s

def quat_m(M): return face(M[:, 2], M[:, 1])
def main():
    T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:5.0f}s', *a, flush=True); rows, pc, pn, po = wrecktex.cached('wreck_parts'); _, tc, tn, to = wrecktex.cached('plates'); say('sheets'); H = {}
    for nm, f, (M, t) in (('bow', bow, BOW), ('stern', stern, STERN)):
        for L in (0, 1, 2): h = f(rows, L); h.g.move(R=M).move(t); H[nm, L] = h
    for L in (0, 1): H['debris', L] = debris(rows, L)
    say({f'{k[0]}{k[1]}': (h.g.tris, *[np.round(v, 1).tolist() for v in h.g.bounds()]) for k, h in H.items()})
    if 'quick' not in sys.argv:
        occ = {L: occluder([H[k, L].g for k in ('bow', 'stern', 'debris')], ground=0.) for L in (0, 1)}
        for (k, L), h in H.items(): apply_ao(h.g, bake_ao(h.g, occ[0] if L else occ[0], 36 if L == 0 else 20, 3., 1.05, .10, bias=.012 if L == 0 else .12, inset=.10, insets={'skin': .12, 'wall': .12}), tintdark=(.92, .98, 1.)); say('ao', k, L)
    for h in H.values():                                                          # silt and turf settle on what faces up; undersides stay dark
        for q in h.g.p: up_ = np.clip(q['N'][:, 1], 0, 1)[:, None]; lo = np.clip(1 - q['P'][:, 1:2] / .8, 0, 1); q['C'] = np.clip(q['C'] * lerp(np.ones(3), np.array([1.10, 1.09, .98]), up_ * .8) * lerp(np.ones(3), np.array([.86, .84, .74]), lo * .7), 0, 1)
    N = [*[Node(f'wreck_{k}_LOD{L}', H[k, L].g) for k in ('bow', 'stern') for L in (0, 1, 2)], *[Node(f'debris_LOD{L}', H['debris', L].g) for L in (0, 1)]]
    for k, (M, t) in (('bow', BOW), ('stern', STERN), ('debris', (np.eye(3), np.zeros(3)))):
        for n, lo, hi, ax, dg in H[k, 0].boxes: R, c = (dg[0], dg[0] @ ((lo + hi) / 2) + dg[1]) if isinstance(ax, str) else (rotm(ax, dg) if ax is not None else np.eye(3), (lo + hi) / 2); Q = M @ R; N.append(Node('OUT_' + n, t=M @ c + t, scale=hi - lo, q=quat_m(Q), cube=True))
        for n, v in H[k, 0].pts.items():
            if n != 'mast': N.append(anchor(n, M @ np.asarray(v[0], float) + t, face(M @ np.asarray(v[1], float))))
    mats = {'plate': Mat('wreck_plate', tc, tn, to, double=True), 'parts': Mat('wreck_parts', pc, pn, po, double=True)}; f = ph.RAW / 'wreck_marigold.glb'; write_glb(str(f), N, mats); say('written', f.stat().st_size // 1024, 'kB'); print({n.name: np.round(n.t, 2).tolist() for n in N if n.geo is None and not n.cube}, 'OUT', sum(n.cube for n in N))
if __name__ == '__main__': main()
