# STATION FOUR: two tube modules on legs joined by a tunnel, the +x one crushed as if by a hand and torn open at its +z end.   python station.py [quick] [bake] [s=samples]
# Outside: station_LOD0..2. Inside: interior_LOD0 with baked light in its second UV set, interior_LOD1 (torn end and what shows from outside).
import sys, time
import lightmap, ph, stationtex
from sub import *
from wreck import Half, sheet, dense, ragged, blob, glyphs, inside, quat_m
D = math.radians; CYS, RS, RN, XA, XB, ZT, TR, HL = 2.55, 1.30, 1.20, -2.65, 2.65, -1.55, .82, 3.5       # axis height, radii outside and inside, places of the modules, z and radius of the tunnel, half length
FLOOR = CYS - .78
STEP = (.30, .62, 1.3)
def crush(P):
    """the grip: four fingers over the top of the module from its far side, a thumb from below"""
    P = np.asarray(P, float); x, y, z = P[:, 0] - XB, P[:, 1] - CYS, P[:, 2]; r = np.hypot(x, y); f = np.degrees(np.arctan2(y, x)); g = lambda v, c, s: np.exp(-((v - c) / s) ** 2); d = np.zeros(len(P))
    for i, (zc, a0, dep) in enumerate(((-.12, 74, .30), (.66, 84, .41), (1.44, 86, .43), (2.18, 76, .33))): sl = zc + .0035 * (f - 60); d = np.maximum(d, dep * g(z, sl, .27) * sstep(-8, 42, f) * (1 - sstep(a0 + 40, a0 + 78, f)))
    th = f + 58; d = np.maximum(d, .40 * g(z, .95, .50) * g(th, 0, 30)); d = d + .13 * g(z, 1.05, 1.35) * (sstep(-30, 40, f) * (1 - sstep(120, 175, f)) + .5 * g(th, 0, 50)); k = np.clip(r / RS, 0, 1.4); s = 1 - d / RS * np.where(k > .55, 1, sstep(.1, .55, k)); q = P.copy(); q[:, 0], q[:, 1] = XB + x * s, CYS + y * s; return q, d
def deform(g):
    for q in g.p:
        P, N = q['P'], q['N']; a = np.where(np.abs(N[:, 1:2]) < .9, [[0., 1., 0.]], [[1., 0., 0.]]); u = unit(np.cross(a, N)); v = np.cross(N, u); e = 2e-3; Q, d = crush(P); n = np.cross(crush(P + u * e)[0] - Q, crush(P + v * e)[0] - Q); q['N'] = unit(np.where(((n * N).sum(1) < 0)[:, None], -n, n)); q['P'] = Q
        if q['tag'] in ('skin', 'stripe'): k = sstep(.10, .42, d)[:, None]; q['C'] = q['C'] * lerp(np.ones(3), np.array([.80, .66, .52]), k * .8)
    return g
class St(Half):
    """uv of the skin: 3.2 m tile"""
    def __init__(s, rows, th, L, seed): super().__init__(rows, L, seed, None, 0); s.T = th
    def m(s, row):
        if row in s.R: return ('parts', s.R[row]) if row != 'plate' else ('plate', Row(0, 1, 3.2, 3.2))
        if row == 'plate': return 'plate', Row(0, 1, 3.2, 3.2)
        p = s.T[row]; return 'things', Row(p.v0, p.v1, .01, 1e9, p.u0, p.u1)
    def pole(s, pts, r, row='steel', sides=None, caps='', **k): pts, r = rungs(pts, r) if s.L < 2 else (pts, r); mt, q = s.m(row); pole(s.g, pts, r, sides or s.n(7, 4, 3), q, mt, u0=(q.u0 + q.u1) / 2 if mt == 'things' else s.rng.random(), caps=caps, **k)
    def bx(s, lo, hi, row='steel', R=None, at=None, bev=.012, skip='', **k): mt, q = s.m(row); block(s.g, lo, hi, q, mt, skip, bev if s.L == 0 else 0, R=R, at=at, u0=(q.u0 + q.u1) / 2 if mt == 'things' else s.rng.random(), **k)
    def ring(s, prof, seg, row, o, d, **k): mt, q = s.m(row); around(s.g, prof, seg, mt, q, o, d, u0=(q.u0 + q.u1) / 2 if mt == 'things' else s.rng.random(), **k)
    def pic(s, k, c, w, h, n, up=(0, 1, 0), mt='things'):
        M = basis(n, up); c = np.asarray(c, float); P = c + np.array([[M @ (-w / 2, h / 2, 0), M @ (w / 2, h / 2, 0)], [M @ (-w / 2, -h / 2, 0), M @ (w / 2, -h / 2, 0)]]); g = Geo(); t = s.T if mt == 'things' else s.R; g.grid(P, t[k].uv(np.array([[0, 1], [0, 1]]), np.array([[0, 0], [1, 1]])), mt, N=np.broadcast_to(M[:, 2], P.shape)); orient(g); s.g += g
    def tube(s, xc, R, z0, z1, holes=(), inward=False, tear=None, C=(1, 1, 1), step=None, arc=(-90, 270)):
        """skin of a module; holes = (z, angle, radius); tear = ragged line at the +z end as (z, angle)"""
        F = lambda a, b: np.stack([xc + R * np.cos(b / R), CYS + R * np.sin(b / R), a + 0 * b], -1); b0, b1 = D(arc[0]) * R, D(arc[1]) * R; end = [(z, D(a) * R) for z, a in tear] if tear is not None else [(z1, b0), (z1, b1)]; poly = np.array([(z0, b1), (z0, b0), *end]); n = s.n(24, 14, 8); H = [np.stack([z + r * np.cos(t := np.arange(n) / n * 2 * np.pi), (D(a) * R + r * np.sin(t))], 1) for z, a, r in holes]; k = len(s.g.p)
        s.surf(F, poly, H, step or STEP[s.L], C, (0,) if tear is not None and s.L == 0 else (), 3.2, None, np.array([xc, CYS, 0]), flip=inward, bent=lambda b: b[:, 0] > 1.9); return s.g.p[k]
    def tunnel(s, R, r, inward, x0, x1, C=(1, 1, 1)):
        n = s.n(24, 14, 8); t = np.linspace(0, 2 * np.pi, n + 1); e = lambda xc, sg: np.stack([xc + sg * R * np.cos(np.sin(t) * r / R), CYS + R * np.sin(np.sin(t) * r / R), ZT + r * np.cos(t)], 1); A, B = e(x0, 1), e(x1, -1); xs = np.linspace(0, 1, s.n(5, 3, 2)); P = np.stack([lerp(A, B, x) for x in xs]); N = unit(np.stack([0 * t, np.sin(t), np.cos(t)], 1)) * (-1 if inward else 1); g = Geo(); g.grid(P, np.stack(np.broadcast_arrays((t * r / 3.2)[None], (xs * 2.8 / 3.2)[:, None]), -1), 'plate', N=np.broadcast_to(N, P.shape), C=np.broadcast_to(np.array(C, float), P.shape), tag='skin'); orient(g); s.g += g
    def port(s, xc, z, a, r=.20):
        d = np.array([math.cos(D(a)), math.sin(D(a)), 0]); o = np.array([xc, CYS, z]) + d * (RS - .01); s.ring([(r + .075, -.03), (r + .075, .035), (r + .055, .05), (r + .008, .05), (r - .008, .02), (r - .008, -.06)] if s.L == 0 else [(r + .075, -.03), (r + .07, .05), (r, .04)], s.n(14, 8, 6), 'bronze', o, d); s.dark(o - d * .02, d, r + .004)
        if s.L == 0: x = np.array([0, 0, 1.]); y = np.cross(d, x); [s.ring([(.016, 0), (.012, .014), (0, .016)], 5, 'steel', o + d * .045 + (r + .036) * (math.cos(b) * x + math.sin(b) * y), d) for b in np.arange(6) / 6 * 2 * np.pi]
    def suit(s, x, z, y1, col='c_orange'):
        """an empty survival suit on its hook, flat against the wall"""
        T = [(0, .05, .045), (-.05, .10, .06), (-.11, .19, .07), (-.24, .20, .09), (-.45, .18, .09), (-.62, .19, .085), (-.72, .18, .08)]; mt, r = s.m(col); u = (r.u0 + r.u1) / 2; a = np.linspace(0, 2 * np.pi, 11); P = np.stack([np.stack([x - .02 + .10 * (dy < -.4) + d * np.sin(a), np.full(11, y1 + dy), z + w * np.cos(a)], 1) for dy, w, d in T]); N = grid_normals(P, False, True); N = N * np.sign((N * (P - P[:, :-1].mean(1, keepdims=True))).sum(-1, keepdims=True)); g = Geo(); g.grid(P, np.stack(np.broadcast_arrays(u, lerp(r.v0, r.v1, .5 + .5 * np.cos(a))[None] + 0 * P[..., 0]), -1), mt, N=N); orient(g); s.g += g
        for sg in (1, -1):
            s.pole(np.array([(x - .02, y1 - .10, z + sg * .17), (x - .05, y1 - .30, z + sg * .245), (x - .06, y1 - .52, z + sg * .25), (x - .06, y1 - .66, z + sg * .23)]), np.array([.055, .060, .050, .036]), col, 7, squash=.8, caps='b'); s.pole(np.array([(x + .07, y1 - .68, z + sg * .09), (x + .03, y1 - .84, z + sg * .10), (x - .03, y1 - 1.0, z + sg * .10), (x - .08, y1 - 1.12, z + sg * .11)]), np.array([.085, .080, .066, .058]), col, 7, squash=.85); s.pole([(x - .08, y1 - 1.10, z + sg * .11), (x - .10, y1 - 1.16, z + sg * .11), (x - .22, y1 - 1.17, z + sg * .12)], np.array([.060, .058, .040]), 'c_black', 7, caps='b')
        s.pole([(x - .08, y1 - .30, z - .195), (x - .085, y1 - .32, z), (x - .08, y1 - .30, z + .195)], .016, 'c_silver', 4); s.pole([(x, y1 - .01, z), (x + .03, y1 + .06, z)], .012, 'c_black', 4)
    def dark(s, o, d, r, C=(.09, .15, .17), n=14, row='rack', tag=''): q = s.R[row]; M = basis(d, (0, 0, 1) if abs(d[1]) > .8 else (0, 1, 0)); a = np.arange(n) / n * 2 * np.pi; fan(s.g, np.asarray(o, float) + r * np.stack([np.cos(a), np.sin(a)], 1) @ M[:, :2].T, d, np.full((n, 2), (.3, lerp(q.v0, q.v1, .5))), 'parts', C, tag)
TEAR = [(2.75, -90), (3.35, -72), (2.6, -50), (3.1, -28), (2.2, -8), (2.9, 14), (3.4, 32), (2.5, 52), (3.0, 78), (2.15, 100), (2.8, 122), (3.45, 146), (2.7, 168), (3.2, 192), (2.35, 214), (3.05, 236), (2.6, 254), (2.75, 270)]
PORTS_A, PORTS_B = ((-2.35, 163), (-.15, 163), (2.05, 163), (1.55, 17)), ((-2.35, 17), (-.55, 17))
def outside(rows, th, L):
    A, B = St(rows, th, L, 3), St(rows, th, L, 4); rg = np.random.default_rng(6)
    A.tube(XA, RS, -HL, HL, [(z, a, .205) for z, a in PORTS_A] + [(ZT, 0, TR)] if L < 2 else []); tear = np.array(TEAR); tear = ragged(tear * [1, .0227], rg, (.12, .07)) / [1, .0227] if L == 0 else tear[:: (1, 1, 2)[L]] if L < 2 else np.vstack([tear[::2], tear[-1:]]); B.tube(XB, RS, -HL, HL, [(z, a, .205) for z, a in PORTS_B] + [(ZT, 180, TR)] if L < 2 else [], tear=tear, step=(.25, .5, 1.0)[L])
    cap = lambda s, xc, z, sg, open_=0.: s.ring([(RS, 0), (RS - .02, .12), (RS - .16, .30), (RS - .48, .45), (open_, .52)], s.n(28, 16, 9), 'plate', (xc, CYS, z), (0, 0, sg), up=(0, 1, 0), hard=False, uvf=lambda a, l, r: (.5 + (1.24 - l) * np.cos(a) / 3.2, .5 + (1.24 - l) * np.sin(a) / 3.2))
    cap(A, XA, HL, 1, .50); cap(A, XA, -HL, -1); cap(B, XB, -HL, -1); e = np.array([XA, CYS, HL + .52])
    if L < 2:                                                                    # large window in the end of A, hatch with wheel in the other end
        A.ring([(.60, -.05), (.60, .05), (.57, .08), (.48, .08), (.46, .03)], A.n(20, 12), 'bronze', e, (0, 0, 1)); A.dark(e + [0, 0, .02], (0, 0, 1.), .48, n=18)
        for s, x in ((A, XA), (B, XB)): c = np.array([x, CYS, -HL - .50]); s.ring([(.58, -.05), (.58, .05), (.55, .07), (.50, .07), (.44, .12), (.18, .17), (0, .18)], s.n(20, 12), 'orange', c, (0, 0, -1), hard=[3]); a_ = np.arange(14) / 14 * 2 * np.pi; s.pole(c + np.stack([.21 * np.cos(a_), .21 * np.sin(a_), 0 * a_ - .28], 1), .016, 'steel', s.n(5, 3), closed=True); [s.pole([c + [0, 0, -.14], c + [.21 * math.cos(b), .21 * math.sin(b), -.28]], .011, 'steel', s.n(4, 3)) for b in (.3, 2.4, 4.5)]
        for s, x, zs in ((A, XA, (-3.3, -.62, .75, 3.3)), (B, XB, (-3.3, -.62, .27, 1.05, 1.81))): [s.ring([(RS - .02, -.035), (RS + .085, -.035), (RS + .085, .035), (RS - .02, .035)], s.n(40, 20), 'steel', (x, CYS, z), (0, 0, 1)) for z in zs]
        for s, x, sg in ((A, XA, 1), (B, XB, -1)): t = np.linspace(0, 2 * np.pi, s.n(24, 14) + 1)[:-1]; R, r = RS + .02, TR + .03; s.pole(np.stack([x + sg * R * np.cos(np.sin(t) * r / R), CYS + R * np.sin(np.sin(t) * r / R), ZT + r * np.cos(t)], 1), .045, 'steel', s.n(6, 4), closed=True)
    A.tunnel(RS, TR, False, XA, XB); [A.ring([(TR - .02, -.05), (TR + .07, -.05), (TR + .09, 0), (TR + .07, .05), (TR - .02, .05)], A.n(24, 12), 'orange' if i == 1 else 'steel', (x, CYS, ZT), (1, 0, 0)) for i, x in enumerate((-.62, 0, .62)) if L < 2]
    for z, a in PORTS_A if L < 2 else (): A.port(XA, z, a)
    for z, a in PORTS_B if L < 2 else (): B.port(XB, z, a)
    def stripe(s, xc, a0, a1, z0, z1, row='orange', off=.006):                   # painted bands and the big number, laid on the skin
        n = s.n(40 if off > .01 else 8, 12, 2); zs = np.linspace(z0, z1, n); f = np.radians(np.linspace(a0, a1, 3)); P = np.stack([np.stack([xc + (RS + off) * np.cos(f), CYS + (RS + off) * np.sin(f), 0 * f + z], 1) for z in zs]); r = rows[row]; q = Geo(); q.grid(P, np.stack(np.broadcast_arrays((zs / 4)[:, None], np.linspace(r.v0, r.v1, 3)[None]), -1), 'parts', N=np.broadcast_to(np.stack([np.cos(f), np.sin(f), 0 * f], 1), P.shape), tag='stripe'); orient(q); s.g += q
    for a0, a1 in ((-13, -3), (183, 193)): stripe(A, XA, a0, a1, -HL + .02 if a0 > 0 else -.55, HL - .02) if a0 > 0 or L < 2 else None
    stripe(B, XB, -13, -3, -HL + .02, 2.1, off=.016); r = rows['blue']
    for s, xc, sd, zc in ((A, XA, -1, 1.0), (B, XB, 1, .85)):                    # the station's number, one metre high; on B the grip has bent it
        H = .98; sw = .17; pc = [[(.52 - 0, 0), (.52 + sw, 0), (.52 + sw, H), (.52, H)], [(0, .24), (.52, .24), (.52, .24 + sw), (.0, .24 + sw)], [(.52 + sw, .24), (.84, .24), (.84, .24 + sw), (.52 + sw, .24 + sw)], [(.0, .24 + sw), (.20, .24 + sw), (.52, .78), (.52, H)]]
        for p in pc if L < 2 else ():
            p = np.array(p); n = s.n(5, 2) if sd < 0 else s.n(9, 4); of = .008 if sd < 0 else .034; t = np.linspace(0, 1, n); G = (p[0][None, None] * (1 - t)[:, None, None] + p[1][None, None] * t[:, None, None]) * (1 - t)[None, :, None] + (p[3][None, None] * (1 - t)[:, None, None] + p[2][None, None] * t[:, None, None]) * t[None, :, None]; u, v = G[..., 0] - .42, G[..., 1] - H / 2; a = D(28) + v / RS; q = Geo(); nn = np.stack([sd * np.cos(a), np.sin(a), 0 * a], -1); P = np.stack([xc + sd * (RS + of) * np.cos(a), CYS + (RS + of) * np.sin(a), zc - sd * u], -1); q.grid(P, np.stack([u / 4 + .3, lerp(r.v1, r.v0, np.clip((v + H / 2) / H, .02, .98))], -1), 'parts', N=nn, tag='stripe'); orient(q); s.g += q
    if L < 2 and True: B.g.p = [q for q in B.g.p]
    deform(B.g)
    # legs, feet, braces, trays with ballast
    def frame(s, x, z, bad=False):
        s.bx((x - 1.05, CYS - RS - .10, z - .10), (x + 1.05, CYS - RS + .12, z + .10), 'yellow', bev=.02)
        for sd in (1, -1):
            top, foot = np.array([x + sd * .92, CYS - RS + .02, z]), np.array([x + sd * 1.45, .06, z + (.0 if not bad else .25)])
            if bad and sd > 0: k = lerp(top, foot, .5) + [.42, -.05, .28]; foot = foot + [.35, 0, .3]; s.pole([top, lerp(top, k, .9), k, lerp(k, foot, .15), foot], .075, 'yellow', s.n(8, 5, 3))
            else: s.pole([top, foot], .075, 'yellow', s.n(8, 5, 3))
            s.ring([(.10, .10), (.30, .05), (.32, -.12)], s.n(12, 7, 4), 'steel', foot, (0, 1, 0)); L < 2 and s.bx((-.13, -.07, -.13), (.13, .06, .13), 'steel', at=foot + [0, .10, 0], R=np.eye(3), bev=.015)
        if L < 2 and not bad: a, b = lerp(np.array([x + .92, CYS - RS, z]), np.array([x + 1.45, .06, z]), .75), np.array([x - .92, CYS - RS, z]); s.pole([a, b], .032, 'steel', s.n(6, 3)); s.pole([a * [-1, 1, 1] + [2 * x, 0, 0], b * [-1, 1, 1] + [2 * x, 0, 0]], .032, 'steel', s.n(6, 3))
    frame(A, XA, -2.45); frame(A, XA, 2.3); frame(B, XB, -2.45); frame(B, XB, 2.0, True)
    for x in (XA + .75, XA - .75) if L < 2 else (): A.pole([(x, CYS - RS - .02, -2.45), (x, CYS - RS - .02, 2.3)], .04, 'steel', A.n(6, 3))
    if L < 2:
        A.bx((XA - .62, .62, -.95), (XA + .62, .70, .95), 'steel'); [A.pole([(XA + a, .66, b), (XA + a, CYS - RS + .02, b)], .025, 'steel', A.n(5, 3)) for a in (-.56, .56) for b in (-.88, .88)]; [A.bx((XA - .5 + .34 * i, .70, -.75 + .5 * j), (XA - .22 + .34 * i, .88, -.36 + .5 * j), 'rack', bev=.02) for i in range(3) for j in range(3) if (i, j) != (1, 2)]
        # access trunk with its ladder under A, closed
        c = np.array([XA, 0, 1.45]); A.ring([(0, 1.0), (.46, 1.0), (.50, 1.03), (.50, 1.42)], A.n(18, 10), 'orange', c, (0, 1, 0)); [A.pole([c + [x, .02, .64], c + [x, 1.95, .62], c + [x, 2.35, .95]][:2], .022, 'steel', A.n(6, 3)) for x in (-.2, .2)]; [A.pole([c + [-.2, y, .64], c + [.2, y, .64]], .015, 'steel', A.n(5, 3)) for y in np.arange(.25, 1.3, .29)]
    # sign on the back of A, cage ladder over the top, bottles, air pipes
    if L < 2:
        A.bx((-.98, -.215, -.035), (.98, .215, 0), 'steel', R=basis((-.94, .34, 0)), at=(XA - 1.62, CYS + 1.28, -1.1), bev=.008); A.pic('sign', np.array([XA - 1.62, CYS + 1.28, -1.1]) + unit(np.array([-.94, .34, 0])) * .004, 1.92, .415, (-.94, .34, 0), mt='parts'); [A.pole([(XA - 1.60, CYS + 1.10, z), (XA - .98, CYS + .82, z)], .022, 'steel', A.n(5, 3)) for z in (-1.8, -.4)]
        for s, x, ys in ((A, XA, 1), (B, XB, -1)):
            if s is A: [s.pole([(x + sx * .9, CYS + .98, z), (x + sx * .9, CYS + 1.62, z)], .02, 'yellow', s.n(5, 3)) for sx in (1, -1) for z in (-3.1, -1.4, .3, 2.0, 3.2)]; [s.pole([(x + sx * .9, CYS + 1.60, -3.1), (x + sx * .9, CYS + 1.62, .2), (x + sx * .9, CYS + 1.58, 3.2)], .02, 'yellow', s.n(5, 3)) for sx in (1, -1)]
        A.pole(spline([(XA + .9, CYS + .95, 2.6), (XA + 1.5, CYS + .98, .4), (.0, CYS + 1.05, -.45), (XB - 1.35, CYS + .75, -.3)], A.n(12, 5)), .035, 'black', A.n(6, 3)); A.pole(spline([(XA + .8, CYS + 1.02, 2.4), (XA + 1.4, CYS + 1.10, .2), (.1, CYS + 1.2, -.7), (XB - 1.2, CYS + .9, -.8), (XB - .9, CYS + .6, -.4)], A.n(12, 5)), .022, 'orange', A.n(5, 3))
        for i, (z, y, fall) in enumerate(((-2.0, 0, 0), (-1.7, 0, 0), (-1.4, 0, 0), (-1.1, 0, 0), (-.35, 0, 1))): o, d = (np.array([XA - 1.95, .06, z]), (0, 1, 0)) if not fall else (np.array([XA - 2.2, .13, z]), unit(np.array([-.5, .02, 1.]))); A.ring([(.10, 0), (.125, .03), (.125, 1.18), (.09, 1.30), (.035, 1.36), (.035, 1.44), (0, 1.44)] if L == 0 else [(.125, 0), (.125, 1.2), (0, 1.4)], A.n(10, 6), ('yellow', 'orange', 'yellow', 'steel', 'yellow')[i], o, d)
        [A.pole([(XA - 1.78, y, -2.2), (XA - 1.78, y, -.9)], .02, 'steel', A.n(5, 3)) for y in (.35, 1.05)]; [A.pole([(XA - 1.78, .0, z), (XA - 1.78, 1.15, z)], .024, 'steel', A.n(5, 3)) for z in (-2.2, -.9)]
    # lamp mast: three rails, zigzag, two heads, one hanging from its cable
    m = np.array([.15, 0, 3.55]); tr = [np.array([math.cos(a), 0, math.sin(a)]) for a in (.5, 2.6, 4.7)]; top = 5.4; A.n(1, 1, 0) and [A.pole([m + e * .55, m + e * .16 + [0, 1.3, 0], m + e * .13 + [0, top, 0]], .026, 'steel', A.n(6, 3)) for e in tr]; L == 2 and A.pole([m, m + [0, top, 0]], .10, 'steel', 3)
    if L == 0: ys = np.arange(1.35, top, .42); [A.pole([m + tr[i % 3] * .13 + [0, y, 0], m + tr[(i + 1) % 3] * .13 + [0, y + .42 if y + .42 < top else y, 0]], .010, 'steel', 4) for i, y in enumerate(ys)]
    if L < 2:
        A.bx(m + [-.60, top, -.05], m + [.60, top + .08, .05], 'steel'); lo, ld = LAMP; h = lambda s, o, d, r=.17: s.ring([(0, -.26), (r * .6, -.25), (r * .95, -.10), (r, 0), (r * 1.08, 0), (r * 1.08, .03), (r * .92, .03), (r * .90, 0)], s.n(14, 8), 'yellow', o, d, hard=[3, 4, 5, 6]); h(A, lo, ld); A.pole([m + [.45, top + .04, 0], lo - ld * .12 + [0, .10, 0]], .025, 'steel', A.n(6, 3)); q = m + [-.5, top - .95, .16]; h(A, q, unit(np.array([-.2, -1, .25]))); A.pole(spline([m + [-.45, top + .02, 0], m + [-.62, top - .4, .1], q + [.02, .24, -.05]], A.n(7, 4)), .012, 'black', A.n(4, 3)); A.dark(q + unit(np.array([-.2, -1, .25])) * .004, unit(np.array([-.2, -1, .25])), .155, n=10)
        A.pole(spline([m + [.1, top - .1, .1], m + [.25, 2.2, .2], m + [.4, .3, .1], m + [-.9, .04, -.9], (XA + .95, .5, 2.3), (XA + .9, CYS - .95, 2.3)], A.n(20, 9)), .016, 'black', A.n(4, 3))
    # cable drums, one upright, one flat; the cable to the hydrophones; crates; a torn end that hangs down
    def drum(s, o, d, row='wood'): s.ring([(.0, -.36), (.78, -.36), (.78, -.29), (.55, -.29)], s.n(18, 9, 6), row, o, d, hard=True); s.ring([(.55, .29), (.78, .29), (.78, .36), (0, .36)], s.n(18, 9, 6), row, o, d, hard=True); s.ring([(.55, -.29), (.60, -.19), (.55, -.10), (.61, .0), (.56, .09), (.60, .19), (.55, .29)] if L == 0 else [(.58, -.29), (.58, .29)], s.n(18, 9, 6), 'black', o, d, hard=False)
    drum(A, np.array([.35, .72, 5.6]), unit(np.array([1., .05, .35]))); drum(A, np.array([-1.35, .33, 5.05]), unit(np.array([.08, 1, -.05])))
    if L < 2: t = np.linspace(0, 1, A.n(26, 10)); A.pole(np.stack([.75 + 3.6 * t + .5 * np.sin(5 * t), .10 + .25 * np.exp(-t * 14), 6.0 + 5.2 * t - .8 * np.sin(4 * t)], 1), .028, 'black', A.n(5, 3)); A.bx((-.36, 0, -.27), (.36, .42, .27), 'wood', at=(1.95, -.04, 5.2), R=rotm((0, 1, 0), 24) @ rotm((0, 0, 1), 5)); A.bx((-.30, 0, -.22), (.30, .30, .22), 'orange', at=(2.75, -.03, 4.75), R=rotm((0, 1, 0), -38))
    if L == 0:
        for i, (x, z, w, h_, ry, rx) in enumerate(((2.1, 4.1, 1.0, .7, 20, 9), (3.7, 4.4, .8, 1.0, -35, -12), (4.4, 2.6, .9, .6, 60, 15))): M = rotm((0, 1, 0), ry) @ rotm((1, 0, 0), rx); A.surf(lambda u, v, M=M, x=x, z=z: np.stack([u, .10 * np.sin(u * 3) + .06, v], -1) @ M.T + [x, .02, z], blob((0, 0), 1., rg, 9, .25) * [w / 2, h_ / 2], [], .35, (.95, .93, .9), (), 3.2, (0, 1, 0))
        for a, l, k in ((60, 1.3, .3), (108, 1.7, -.2), (140, 1.0, .25), (20, .9, .1)): p = np.array([XB + 1.18 * math.cos(D(a)), CYS + 1.18 * math.sin(D(a)), 2.5]); p = crush(p[None])[0][0]; A.pole(spline([p, p + [.02, -.25, .55], p + [k * .6, -.6 * l, .75], p + [k, -l, .7]], 8), .014, 'black', 4)
    # the dark inside, for the levels without an interior
    if L == 2: B.dark((XB, CYS, 2.2), (0, 0, 1.), 1.05, (.05, .07, .08), 10); A.ring([(.30, -.02), (.30, .04), (0, .04)], 6, 'rack', e, (0, 0, 1))
    g = A.g; g += B.g; A.g = g
    O = A.out; xb = lambda x: x
    for x, n in ((XA, 'a'), (XB, 'b')):
        for i, (w, y0, y1) in enumerate(((.66, -1.30, -1.05), (1.10, -1.05, -.62), (1.30, -.62, .62), (1.10, .62, 1.05), (.66, 1.05, 1.30))):
            if n == 'a': O(f'a{i}', (x - w, CYS + y0, -HL - .4), (x + w, CYS + y1, HL + .45))
        if n == 'b':                                                             # walls only, so that one can swim inside
            for sd, a, b, t in ((1, -HL - .4, 2.5, 'far'), (-1, -HL - .4, ZT - TR, 'near1'), (-1, ZT + TR, 2.5, 'near2')): O(f'b_{t}', (x + sd * 1.12, CYS - .75, a), (x + sd * 1.36, CYS + .75, b)); O(f'b_{t}_low', (x + sd * .80, CYS - 1.15, a), (x + sd * 1.16, CYS - .72, b)); O(f'b_{t}_top', (x + sd * .66, CYS + .72, a), (x + sd * 1.14, CYS + 1.12, b))
            O('b_floor', (x - .95, CYS - 1.32, -HL - .4), (x + .95, FLOOR + .02, 2.7)); O('b_roof', (x - .75, CYS + 1.02, -HL), (x + .75, CYS + 1.34, 2.2)); O('b_roof_grip', (x - .35, CYS + .70, .35), (x + .75, CYS + 1.15, 1.75)); O('b_end', (x - 1.1, CYS - 1.1, -HL - .5), (x + 1.1, CYS + 1.1, -HL - .02))
    A.boxes = [b for b in A.boxes if not (b[0].startswith('a') and b[0][1:].isdigit())]
    for sd, a, b, t in ((-1, -HL, HL, 'far'), (1, -HL, ZT - TR, 'near1'), (1, ZT + TR, HL, 'near2')): O(f'a_{t}', (XA + sd * 1.12, CYS - .75, a), (XA + sd * 1.36, CYS + .75, b)); O(f'a_{t}_low', (XA + sd * .80, CYS - 1.15, a), (XA + sd * 1.16, CYS - .72, b)); O(f'a_{t}_top', (XA + sd * .66, CYS + .72, a), (XA + sd * 1.14, CYS + 1.12, b))
    O('a_floor', (XA - .95, CYS - 1.32, -HL), (XA + .95, FLOOR + .02, HL)); O('a_roof', (XA - .75, CYS + 1.02, -HL), (XA + .75, CYS + 1.34, HL)); [O(f'a_end{i}', (XA - 1.1, CYS - 1.1, min(z, z + e_)), (XA + 1.1, CYS + 1.1, max(z, z + e_))) for i, (z, e_) in enumerate(((HL + .02, .5), (-HL - .02, -.5)))]
    for t, y0, y1 in (('low', -1.02, -.70), ('top', .70, 1.02)): O(f'tunnel_{t}', (-1.45, CYS + y0, ZT - .9), (1.45, CYS + y1, ZT + .9))
    for t, z in (('aft', ZT - .80), ('fore', ZT + .80)): O(f'tunnel_{t}', (-1.45, CYS - .75, z - .11), (1.45, CYS + .75, z + .11))
    for n, x, z in (('a1', XA, -2.45), ('a2', XA, 2.3), ('b1', XB, -2.45), ('b2', XB, 2.0)): [O(f'leg_{n}{k}', (x + sd * 1.18 - .22, 0, z - .16), (x + sd * 1.18 + .22, 1.3, z + .16)) for k, sd in (('p', 1), ('s', -1))]; O(f'foot_{n}', (x - 1.75, 0, z - .30), (x + 1.75, .16, z + .30))
    f = FLOOR; O('in_desk', (XA - 1.2, f, -.95), (XA - .58, f + .74, 1.60)); O('in_racks', (XA - 1.2, f, -2.78), (XA - .64, f + .98, -1.54)); O('in_bunk', (XA + .50, f, .28), (XA + 1.2, f + .56, 2.56)); O('in_panel', (XA - .96, f + .54, -HL), (XA - .08, f + 1.06, -HL + .38)); O('in_b_rack', (XB + .56, f, -3.22), (XB + 1.2, f + .98, -2.58)); O('in_b_chest', (XB + .36, f, -.55), (XB + 1.1, f + .46, .60)); O('in_b_box', (XB - 1.1, f, .12), (XB - .62, f + .56, .72))
    O('ballast', (XA - .62, .60, -.95), (XA + .62, .90, .95)); O('trunk', (XA - .5, 1.0, .95), (XA + .5, 1.45, 1.95)); O('bottles', (XA - 2.1, 0, -2.2), (XA - 1.76, 1.45, -.9)); O('mast', m + [-.20, 0, -.20], m + [.20, top, .20]); O('drum_a', (-.15, 0, 4.85), (.85, 1.5, 6.4)); O('drum_b', (-2.1, 0, 4.3), (-.6, .70, 5.8)); return A
LAMP = (np.array([.62, 5.22, 3.62]), unit(np.array([.42, -1., -.52])))
def room(rows, th, L):
    """inside of both modules and the tunnel, everything that a diver sees by lamp light"""
    A, B = St(rows, th, L, 13), St(rows, th, L, 14); rg = np.random.default_rng(16); pale = (.86, .93, .86); arc = (-41, 221)
    if L == 1:
        B.tube(XB, 1.05, -HL, 2.05, [], True, None, (.5, .56, .54), .5, (-90, 270)); deform(B.g); return B
    A.tube(XA, RN, -HL, HL, [(z, a, .20) for z, a in PORTS_A] + [(ZT, 0, TR - .07)], True, None, pale, .34, arc); B.tube(XB, RN, -HL, HL, [(z, a, .20) for z, a in PORTS_B] + [(ZT, 180, TR - .07)], True, [(z - .12, a) for z, a in TEAR if arc[0] < a < arc[1]][:0] or [(2.45, arc[0]), (2.9, -20), (2.2, 5), (2.7, 32), (2.2, 60), (2.75, 85), (2.15, 110), (2.8, 145), (2.3, 175), (2.9, 200), (2.45, arc[1])], pale, .27, arc); A.tunnel(RN, TR - .07, True, XA, XB, (.8, .86, .82))
    hf = math.sqrt(RN ** 2 - .78 ** 2)
    for s, x, z1 in ((A, XA, HL + .1), (B, XB, 2.55)):
        n = 9; r = rows['grate']; g = Geo(); zs = np.linspace(-HL - .1, z1, n if s is A else 25); xs = [-hf, -hf / 2, 0, hf / 2, hf]
        for i in range(4): P = np.array([[(x + a, FLOOR, z) for z in zs] for a in (xs[i], xs[i + 1])]); g.grid(P, np.stack(np.broadcast_arrays((zs / 4 + .3 * i)[None], np.array([r.v0, r.v1])[:, None]), -1), 'parts', N=np.broadcast_to((0, 1., 0), P.shape), tag='floor')
        orient(g); s.g += g
        for z in ((-HL, HL) if s is A else (-HL,)): sg = 1 if z < 0 else -1; s.ring([(RN + .01, 0), (RN - .12, -.20), (.50 if z > 0 else .0, -.36)], 26, 'plate', (x, CYS, z), (0, 0, sg), up=(0, 1, 0), hard=False, uvf=lambda a, l, q: (.5 + q * np.cos(a) / 3.2, .5 + q * np.sin(a) / 3.2), C=np.broadcast_to(np.array(pale), (3, 27, 3)))
        for z in np.arange(-2.95, z1 - .3, 1.18): s.ring([(RN + .01, .025), (RN - .055, .025), (RN - .055, -.025), (RN + .01, -.025)], 22, 'steel', (x, CYS, z), (0, 0, 1), up=(1, 0, 0), a0=D(24), a1=D(156))
    for s, x, P_ in ((A, XA, PORTS_A), (B, XB, PORTS_B)):
        for z, a in P_: d = np.array([math.cos(D(a)), math.sin(D(a)), 0]); o = np.array([x, CYS, z]) + d * RN; s.ring([(.27, -.02), (.27, .02), (.25, .035), (.20, .03), (.195, -.05)], 14, 'bronze', o, -d); s.dark(o + d * .05, -d, .205, (.6, .95, 1.), row='desk', tag='sky')
    A.ring([(.60, -.03), (.60, .03), (.56, .05), (.49, .04), (.48, -.04)], 20, 'bronze', (XA, CYS, HL + .33), (0, 0, -1)); A.dark((XA, CYS, HL + .37), (0, 0, -1.), .50, (.6, .95, 1.), 18, 'desk', 'sky')
    for x in (XA, XB): t = np.linspace(0, 2 * np.pi, 25)[:-1]; R, r = RN - .012, TR - .05; sg = 1 if x < 0 else -1; A.pole(np.stack([x + sg * R * np.cos(np.sin(t) * r / R), CYS + R * np.sin(np.sin(t) * r / R), ZT + r * np.cos(t)], 1), .035, 'orange', 5, closed=True)
    # A: work place on the far side. Desk, terminal, lamp, papers, the long strip on the wall
    f = FLOOR; xw = XA - 1.17; A.bx((xw - .02, f + .70, -.95), (xw + .62, f + .74, 1.60), 'desk', tag='top'); [A.bx((xw + .56, f, z - .02), (xw + .60, f + .70, z + .02), 'steel', bev=0) for z in (-.90, .35, 1.55)]; A.bx((XA - .98, f, .55), (xw + .56, f + .70, 1.05), 'rack', bev=.01); [A.bx((xw + .555, f + .06 + .21 * i, .57), (xw + .572, f + .25 + .21 * i, 1.03), 'desk', 'l' if 0 else None, bev=0) for i in range(3)]
    y = f + .742; c = np.array([xw + .22, y, -.15]); A.bx(c + [-.20, .05, -.24], c + [.10, .42, .24], 'c_cream', bev=.03); A.bx(c + [.10, .03, -.26], c + [.16, .44, .26], 'c_cream', bev=.012); A.bx(c + [-.12, 0, -.16], c + [.10, .05, .16], 'c_cream', bev=.01); A.bx(c + [.158, .08, -.20], c + [.163, .39, .20], 'c_black', bev=0); A.pic('keyboard', c + [.31, .03, .02], .43, .17, (.09, 1, 0), (-1, 0, 0)); A.bx(c + [.225, .0, -.195], c + [.395, .027, .235], 'c_cream', bev=.004)
    for k, dx, dz, a in (('typed', .42, .74, .2), ('graph', .28, .52, -.3), ('log', .38, 1.28, .12), ('sketch', .20, 1.02, .5)): A.pic(k, (xw + dx, y + .002 + .001 * (k == 'graph'), dz), .21, .297, (0, 1, 0), (-1, 0, a))
    DL = np.array([xw + .30, y + .36, .88]); A.ring([(.07, 0), (.07, .012), (.02, .02)], 12, 'c_dark', (xw + .12, y, .98), (0, 1, 0)); A.pole([(xw + .12, y + .01, .98), (xw + .08, y + .26, 1.02), (xw + .24, y + .44, .92)], .008, 'c_silver', 5); A.ring([(.022, -.08), (.03, -.05), (.075, .025), (.07, .026), (.03, -.045), (0, -.05)], 12, 'c_teal', DL, unit(np.array([.18, -1, -.10])), hard=[2, 3, 4]); A.cup = None
    A.ring([(.038, 0), (.040, .09), (.035, .09), (.034, .02), (0, .02)], 9, 'c_white', (xw + .50, y, 1.44), (0, 1, 0)); A.pic('photo0', (xw + .075, y + .14, 1.36), .20, .15, unit(np.array([1, .35, -.25]))); w = lambda a, r=RN - .012: np.array([XA + r * math.cos(D(a)), CYS + r * math.sin(D(a)), 0]); nw = lambda a: -np.array([math.cos(D(a)), math.sin(D(a)), 0])
    for i in range(6): a, b = lerp(-.95, 1.60, i / 6), lerp(-.95, 1.60, (i + 1) / 6); T_ = th['trace']; sag = lambda q: .02 * math.sin(q * 5); g = Geo(); P = np.array([[w(141) + [0, sag(z), z] for z in (b, a)], [w(156.5) + [.012, sag(z), z] for z in (b, a)]]); u = lambda z: (1.60 - z) / 2.55; g.grid(P, T_.uv(np.array([[u(b), u(a)]] * 2), np.array([[0, 0], [1, 1]])), 'things', N=np.broadcast_to(nw(148), P.shape)); orient(g); A.g += g
    A.pic('photo1', w(171) + [.01, 0, 1.22], .20, .15, nw(171)); A.pic('sketch', w(172) + [.012, 0, .55], .19, .27, nw(172), (0, 1, .08))
    s_ = unit(np.array([.85, .25, .4])); q = np.array([XA + .28, f + .13, .85]); A.bx((-.22, .20, -.22), (.22, .26, .22), 'c_blue', at=q, R=rotm((0, 1, 0), 30) @ rotm((1, 0, 0), 84), bev=.02); A.bx((-.20, .30, -.26), (.20, .72, -.21), 'c_blue', at=q, R=rotm((0, 1, 0), 30) @ rotm((1, 0, 0), 84), bev=.02); [A.pole([q + rotm((0, 1, 0), 30) @ rotm((1, 0, 0), 84) @ np.array(v) for v in ((0, .20, 0), (0, -.10, 0), (.22 * math.cos(k * 1.257), -.14, .22 * math.sin(k * 1.257)))], .016, 'c_dark', 5) for k in range(5)]                         # the chair lies on its side
    # A: life support at the -z end, racks, locker with two hooks, bunk, pipes, emergency lamp
    A.bx((XA - .95, f + .55, -HL + .02), (XA - .10, f + 1.05, -HL + .38), 'rack', R=rotm((0, 1, 0), 0), bev=.015); A.pic('panel', (XA - .525, f + .80, -HL + .384), .80, .45, (0, 0, 1)); A.bx((XA - .98, f, -2.75), (xw + .55, f + .98, -2.18), 'rack', bev=.012); A.pic('rack', (xw + .553, f + .50, -2.465), .54, .92, (1, 0, 0)); A.bx((XA - .98, f, -2.13), (xw + .55, f + .98, -1.56), 'rack', bev=.012); A.pic('rack', (xw + .553, f + .50, -1.845), .54, .92, (1, 0, 0))
    A.bx((XA + .42, f + .38, .30), (XA + 1.12, f + .46, 2.55), 'desk', bev=.01); A.bx((XA + .44, f + .46, .34), (XA + 1.10, f + .56, 2.50), 'foam', bev=.03); [A.bx((XA + .44, f, z - .025), (XA + .49, f + .38, z + .025), 'steel', bev=0) for z in (.36, 1.45, 2.48)]; A.bx((XA + .52, f + .54, 2.05), (XA + 1.02, f + .64, 2.44), 'c_grey', bev=.04)
    for z, tag in ((-.42, 'vale'), (-.12, 'spare')): p = np.array([XA + 1.085, CYS + .46, z]); A.pole([p, p + [-.05, -.02, 0], p + [-.06, .03, 0]], .008, 'bronze', 5); A.pic(tag, (XA + 1.020, CYS + .585, z), .17, .053, unit(np.array([-.88, -.48, 0])))
    A.suit(XA + .96, -.12, CYS + .40)                                          # one suit left; the other hook is bare
    for a, r, row in ((62, .035, 'steel'), (72, .022, 'orange'), (112, .045, 'plate'), (121, .02, 'blue')): p = np.array([XA + 1.09 * math.cos(D(a)), CYS + 1.09 * math.sin(D(a)), 0]); A.pole([p + [0, 0, -HL], p, p + [0, 0, HL]], r, row, 7, tag='half'); q = np.array([XB + 1.06 * math.cos(D(a)), CYS + 1.06 * math.sin(D(a)), 0]); B.pole([q + [0, 0, z] for z in np.linspace(-HL, 2.2, 22)], r, row, 6, tag='half')
    A.bx((XA - .09, CYS + 1.06, .18), (XA + .09, CYS + 1.13, .52), 'c_dark', bev=.01); [A.pole([(XA + sx * .07, CYS + 1.06, z), (XA + sx * .07, CYS + .985, z), (XA - sx * .0, CYS + .975, z)], .005, 'c_silver', 4) for sx in (1, -1) for z in (.24, .35, .46)]
    # B: what the grip left. Bent racks, a locker on its side, hanging cables, a glove, plates of insulation
    B.bx((XB + .55, f, -3.2), (XB + .98, f + .98, -2.6), 'rack', bev=.012); B.pic('rack', (XB + .547, f + .50, -2.9), .54, .92, (-1, 0, 0)); B.bx((XB + .34, f + .04, -.6), (XB + .80, f + .48, .6), 'desk', R=rotm((0, 1, 0), 10) @ rotm((0, 0, 1), 14), bev=.012); B.bx((XB - 1.0, f, .1), (XB - .62, f + .62, .75), 'rack', R=rotm((1, 0, 0), -12) @ rotm((0, 1, 0), -14), bev=.012)
    for i, (x, z, w_, h_, a) in enumerate(((.2, 1.9, .7, .5, 20), (-.4, 2.2, .5, .6, -30), (.5, .1, .5, .4, 50), (-.15, -.6, .45, .3, 10))): B.bx((-w_ / 2, 0, -h_ / 2), (w_ / 2, .035, h_ / 2), 'foam', at=(XB + x, f + .03 + .02 * i, z), R=rotm((0, 1, 0), a) @ rotm((0, 0, 1), 6 * (-1) ** i), bev=.008)
    for i, (a, z, l) in enumerate(((95, -.9, .55), (70, .2, .7), (105, .9, .5), (88, 1.7, .8), (120, 2.0, .6), (60, -2.0, .45))): p = np.array([XB + 1.12 * math.cos(D(a)), CYS + 1.12 * math.sin(D(a)), z]); B.pole(spline([p, p + [.05, -l * .4, .10], p + [.10 * (-1) ** i, -l, .05], p + [.16 * (-1) ** i, -l * .8, .16]], 8), .012, ('black', 'orange', 'blue')[i % 3], 4)
    B.bx((XB - .45, f, -2.6), (XB - .05, f + .30, -2.1), 'c_orange', R=rotm((0, 1, 0), 24), bev=.02); [B.pic(k, (XB + dx, f + .006, dz), .21, .297, (0, 1, 0), (1, 0, a)) for k, dx, dz, a in (('log', -.2, -1.2, .4), ('graph', .28, -.3, -.8), ('typed', -.35, 1.35, .2))]
    deform(B.g); A.g += B.g; A.desk_lamp = DL; return A
def lamps(DL):
    from lantern import glow, G
    g = Geo(); import lantern as La
    La.lens(g, LAMP[0] + LAMP[1] * .012, LAMP[1], .155, 'white', 12); v = glow('amber'); around(g, [(.0, -.055), (.045, -.05), (.055, 0), (.045, .02)], 8, 'glow', Row(.1, .1, 1, 1e9), (XA, CYS + 1.035, .35), (0, 1, 0), hard=False, uvf=lambda a, l, q: (v[0], v[1])); d = unit(np.array([.18, -1, -.10])); La.lens(g, DL + d * .012, d, .055, 'warm', 10)
    n = np.array([0, 0, 1.]); c = np.array([XA - .525, FLOOR + .80, -HL + .384]); [La.lens(g, c + np.array([(112 + 15 * i - 115) / 230 * .80, (65 - 86) / 130 * .45, .003]), n, .010, 'red' if i in (0, 1, 3, 4) else 'amber', 6, .004) for i in (0, 1, 3, 4, 6)]; [La.lens(g, (XA - 1.17 + .555, FLOOR + y, z), (1, 0, 0), .008, k, 6, .003) for y, z, k in ((.72, -2.40, 'green'), (.44, -2.43, 'red'), (.30, -1.80, 'amber'))]; return g
def main():
    T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:5.0f}s', *a, flush=True); _, sc, sn, so = stationtex.cached('skin'); R, pc, pn, po = stationtex.cached('parts'); TH, tc = stationtex.cached('papers'); say('sheets'); quick = 'quick' in sys.argv
    out = [outside(R, TH, L) for L in (0, 1, 2)]; ins = room(R, TH, 0); far_ = room(R, TH, 1); lm = lamps(ins.desk_lamp); say('outside', [h.g.tris for h in out], 'inside', ins.g.tris, far_.g.tris, 'lamps', lm.tris)
    rho, ids = lightmap.layout([ins.g], 1024, rho=80.); say(f'light map {rho:.1f} texels per metre, {(ids > 0).mean():.0%} used, {ids.max()} charts'); f = ph.RAW / 'station_light.npy'; DL = ins.desk_lamp
    if 'bake' in sys.argv:
        BK = [('ball', (XA, CYS + .955, .35), None, .05, (1., .55, .22), 26), ('spot', tuple(DL + np.array([.004, -.012, 0])), (.18, -1, -.10), (.02, 130), (1., .72, .45), 12), ('area', (XB, CYS, 3.6), (0, 0, -1), (2., 2.), (.13, .42, .55), 13), ('area', (XA, CYS, HL + .30), (0, 0, -1), (.8, .8), (.13, .42, .55), 5), ('area', (XA - .5, FLOOR + .62, -HL + .46), (0, 0, 1), (.4, .05), (1., .12, .06), .7)]
        for x, P_ in ((XA, PORTS_A), (XB, PORTS_B)):
            for z, a in P_: d = np.array([math.cos(D(a)), math.sin(D(a)), 0]); BK.append(('area', tuple(np.array([x, CYS, z]) + d * (RN - .02)), tuple(-d), (.30, .30), (.13, .42, .55), 1.3))
        a = lightmap.bake([ins.g], {'plate': sc, 'parts': pc, 'things': tc}, BK, ((0, 0, 0), 0), ids, 1024, int(next((v[2:] for v in sys.argv if v.startswith('s=')), 128))); np.save(f, a.astype(np.float32)); say('baked')
    Lg = np.load(f).astype(float) if f.exists() else np.ones((1024, 1024, 3)) * .4; Lg = lightmap.smooth(lightmap.denoise(Lg, ids), ids, 1, .45) + .006; sky = [q for q in ins.g.p if q['tag'] == 'sky']; [Lg.__setitem__((slice((b := (q['UV1'] * 1024))[:, 1].min().astype(int) - 2, b[:, 1].max().astype(int) + 3), slice(b[:, 0].min().astype(int) - 2, b[:, 0].max().astype(int) + 3)), (.03, .12, .18)) for q in sky]; say('light median', np.round(np.median(Lg[ids > 0], 0), 3), '99%', np.round(np.percentile(Lg[ids > 0], 99, axis=0), 2)); lp = lightmap.encode(Lg); lightmap.to_vertices(far_.g, [ins.g], Lg)
    if not quick:
        occ = occluder([out[0].g], ground=0.)
        for L, h in enumerate(out): apply_ao(h.g, bake_ao(h.g, occ, 40 if L == 0 else 20, 2.4, 1.05, .10, bias=.008 if L == 0 else .09, inset=.06, insets={'skin': .09}), tintdark=(.92, .98, 1.)); say('ao', L)
    for h in out:
        for q in h.g.p: up_ = np.clip(q['N'][:, 1:2], 0, 1) ** 2; lo = np.clip(1 - q['P'][:, 1:2] / .6, 0, 1); q['C'] = np.clip(q['C'] * lerp(np.ones(3), np.array([.80, .79, .68]), up_ * .75) * lerp(np.ones(3), np.array([.82, .80, .70]), lo * .7), 0, 1)       # silt on whatever faces up
    ins.g.p = [dict(q, mat={'plate': 'plate_in', 'parts': 'parts_in', 'things': 'things'}[q['mat']]) for q in ins.g.p]; far_.g.p = [dict(q, mat={'plate': 'plate_in', 'parts': 'parts_in', 'things': 'things'}[q['mat']]) for q in far_.g.p]
    N = [*[Node(f'station_LOD{L}', h.g) for L, h in enumerate(out)], Node('interior_LOD0', ins.g, colors=False), Node('interior_LOD1', far_.g), Node('lamps', lm, colors=False)]
    for n, lo, hi, ax, dg in out[0].boxes: N.append(tbox('OUT_' + n, lo, hi, ax, dg))
    xw = XA - 1.17; q = lambda d: face(np.asarray(d, float)); N += [anchor('desk', (XA - .30, FLOOR + .95, .35), q((-1, 0, 0))), anchor('page', (xw + .38, FLOOR + .748, .98), q((0, 1, 0))), anchor('lamp', LAMP[0], q(LAMP[1])), anchor('torn', (XB, CYS, 2.9), q((0, 0, 1))), anchor('lamp_in', (XA, CYS + .97, .35), q((0, -1, 0))), anchor('desk_lamp', DL, q((.18, -1, -.10)))]
    from lantern import GPNG; mk = lambda n, c, nn, o, l=None, **k: Mat(n, c, nn, o, light=l, **k); mats = dict(plate=mk('station_skin', sc, sn, so, double=True), parts=mk('station_parts', pc, pn, po, double=True), plate_in=mk('station_skin_in', sc, sn, so, lp, double=True), parts_in=mk('station_parts_in', pc, pn, po, lp, double=True), things=Mat('things', tc, rough=.8, metal=0., light=lp, double=True), glow=Mat('glow', factor=(.02, .02, .02, 1), emissive=(1, 1, 1), emissive_tex=GPNG, rough=.4, metal=0.))
    o = ph.RAW / 'station_four.glb'; write_glb(str(o), N, mats); say('written', o.stat().st_size // 1024, 'kB', 'OUT', sum(n.cube for n in N))
if __name__ == '__main__': main()
