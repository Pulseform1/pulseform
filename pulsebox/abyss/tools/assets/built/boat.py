# rowboat: 4.3 m clinker dinghy. The hull is one smooth lofted surface; every strake, rib, stringer and knee is fitted to it.
import sys
import numpy as np
from scipy.interpolate import RectBivariateSpline, PchipInterpolator
from kit import *
import sheets, ph

NS = 8; T = .011; LAP = .02; RIB = .012                       # strakes a side, plank, overlap, rib thickness
VK = np.r_[0, .150, .285, .410, .530, .645, .760, .878, 1.]   # strake edges (share of the girth from keel to gunwale)
ST = np.array([[1.50, -.105], [1.70, -.062], [1.86, .025], [1.975, .155], [2.045, .31], [2.085, .455], [2.105, .575]])   # stem rabbet (z, y)
U = np.array([0, .15, .30, .45, .55, .65, .75, .85, .93, 1.])
def loft():
    uu = np.linspace(0, 1, 85); vv = np.linspace(0, 1, 49); f = lambda y: PchipInterpolator(U, y)(uu)
    B = f([.50, .622, .700, .736, .736, .705, .625, .475, .285, .0165]); YS = f([.432, .378, .346, .333, .336, .354, .392, .455, .515, .575])
    K = f([-.060, -.106, -.126, -.133, -.133, -.131, -.126, -.119, -.111, -.105])
    p1x = f([.56, .60, .63, .64, .62, .56, .46, .34, .24, .10]); p1y = f([.07, .04, .025, .02, .03, .05, .09, .17, .25, .33]); p2x = f([.95, .97, .98, .985, .98, .95, .88, .76, .64, .5]); p2y = f([.36, .32, .29, .28, .30, .34, .42, .52, .60, .67])
    ds = arclen(np.c_[ST, np.zeros(len(ST))]); fz, fy = PchipInterpolator(ds / ds[-1], ST[:, 0]), PchipInterpolator(ds / ds[-1], ST[:, 1]); t = np.linspace(0, 1, 160)[:, None]
    X, Y, Z = (np.zeros((85, 49)) for _ in range(3))
    for i, u in enumerate(uu):
        q = 3 * (1 - t) ** 2 * t * np.array([p1x[i], p1y[i]]) + 3 * (1 - t) * t * t * np.array([p2x[i], p2y[i]]) + t ** 3 * np.array([1., 1.]); D = YS[i] - K[i]
        r = q * [B[i] - .0165, D]; s = arclen(np.c_[r, np.zeros(160)]); s /= s[-1]; x = np.interp(vv, s, r[:, 0]) + .0165; y = np.interp(vv, s, r[:, 1]); k = sstep(.80, 1, u); ys = (fy(vv) - ST[0, 1]) / (ST[-1, 1] - ST[0, 1]) * D
        X[i] = x; Y[i] = K[i] + lerp(y, ys, k); Z[i] = lerp(-2.03 - .10 * vv ** .9, fz(vv), u)
    return [RectBivariateSpline(uu, vv, A, kx=3, ky=3, s=1e-6) for A in (X, Y, Z)]
F = loft()
def S(u, v): u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); return np.stack([f.ev(u, v) for f in F], -1)
def SN(u, v): u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float)); du = np.stack([f.ev(u, v, 1, 0) for f in F], -1); dv = np.stack([f.ev(u, v, 0, 1) for f in F], -1); return unit(np.cross(dv, du))
_g = np.linspace(0, 1, 400)
def u_at(z, v=1.):
    zz = S(_g, np.full(400, v))[:, 2]; return np.interp(z, zz, _g)
def inner_x(z, y, off=T + RIB):
    """half breadth inside the ribs at height y"""
    u = u_at(z, .7)
    for _ in range(3): p = S(np.full(400, u), _g); v = np.interp(y, p[:, 1], _g); u = u_at(z, v)
    p = S(u, v) - SN(u, v) * off; return p[0]
def floor_y(z, x, off=T + RIB):
    u = u_at(z, .2); p = S(np.full(400, u), _g) - SN(np.full(400, u), _g) * off; k = p[:, 1] < p[:, 1].min() + .3; return np.interp(abs(x), p[k, 0], p[k, 1])
def sheer(z): u = u_at(z, 1.); return S(u, 1.)

def mirror(build, g, *a):
    for sd in (1, -1):
        q = Geo(); build(q, sd, *a)
        if sd < 0: q.move(scale=(-1, 1, 1))
        g += q

def build(L, R):
    """L = detail level 0..2, R = sheet rows"""
    g = Geo(); rng = np.random.default_rng(4); hi = L == 0; E = R['end']
    shade = lambda a=.88, b=1.: np.array([1, 1, 1.]) * rng.uniform(a, b)
    if L == 2: return hull2(R)
    nu = 23 if hi else 14; us = np.linspace(0, 1, nu); us = us + .045 * np.sin(2 * np.pi * us) * -.5
    # ---- planking
    def strakes(q, sd):
        for k in range(NS):
            vlo, vhi = VK[k] - (LAP if k else 0), VK[k + 1]; f = (1 - .8 * sstep(.86, 1, us))[:, None]
            Pl, Ph, Nl, Nh = S(us, vlo), S(us, vhi), SN(us, vlo), SN(us, vhi); Pl[:, 0] = np.maximum(Pl[:, 0], .012); t = T * (f if k else 1)
            ol = Pl + Nl * (t if k else 0); oh = Ph; W = unit(oh - ol); Tn = tangents(ol); Nf = unit(np.cross(W, Tn)); il, ih = ol - Nf * T, oh - Nf * T
            out = 'green_a' if k < 4 or k == NS - 1 else ('white_a' if (k + sd) % 2 else 'white_b'); inn = 'white_b' if (k + (sd > 0)) % 2 else 'white_a'
            ro, ri = R[out], R[inn]; u0, u1 = rng.random(2); s = arclen(ol) / ro.tile; c = shade(.9); y = lambda p: p[..., 1]
            def dirt(P): return (np.ones(P.shape[:2])[..., None] * c) * lerp(np.array([.60, .62, .50]), np.ones(3), sstep(.01, .085, np.abs(P[..., 1] - .02) + (P[..., 1] < 0) * .035)[..., None])
            if hi:
                r = .0025; P = np.stack([oh, ol + W * r, ol - Nf * r, il], 1); N = np.stack([Nf, Nf, -W, -W], 1); v = np.array([ro.v0, lerp(ro.v0, ro.v1, .985), ro.v1, lerp(ro.v1, ro.v0, .07)])
            else: P = np.stack([oh, ol, il], 1); N = np.stack([Nf, unit(Nf - W * .5), -W], 1); v = np.array([ro.v0, ro.v1, lerp(ro.v1, ro.v0, .07)])
            q.grid(P, np.stack(np.broadcast_arrays((u0 + s)[:, None], v[None]), -1), 'boat', N=N, C=dirt(P), flip=True, tag='out')
            c2 = shade(.9)
            if hi: P = np.stack([oh, ih + Nf * .0025, ih - W * .0025, il], 1); N = np.stack([W, W, -Nf, -Nf], 1); v = np.array([lerp(ri.v1, ri.v0, .06), ri.v1, lerp(ri.v1, ri.v0, .015), ri.v0])
            else: P = np.stack([ih, il], 1); N = np.stack([-Nf, -Nf], 1); v = np.array([ri.v1, ri.v0])
            bil = lerp(np.array([.60, .56, .47]), np.ones(3), sstep(-.13, .10, P[..., 1])[..., None])
            q.grid(P, np.stack(np.broadcast_arrays((u1 + s)[:, None], v[None]), -1), 'boat', N=N, C=bil * c2, flip=False, tag='in')
            if hi: ring = np.stack([oh[0], ol[0], il[0], ih[0]]); fan(q, ring, (0, 0, -1), E.uv([.1, .9, .9, .1], [.1, .1, .3, .3]), 'boat')
    mirror(strakes, g)
    # ---- ribs, bent over the lands of the planking
    zr = np.linspace(-1.80, 1.62, 14 if hi else 8)
    def ribs(q, sd):
        for z in zr:
            u = u_at(z, .7); vs = np.r_[.045, VK[1:-1], .992] if hi else np.r_[.1, VK[2], VK[4], VK[6], .99]; j = rng.normal(0, .003); p = S(np.full(len(vs), u), vs); n = SN(np.full(len(vs), u), vs); p = p - n * (T + RIB / 2 - .001); p[:, 2] += j * np.linspace(-1, 1, len(vs))
            w, h, r = .0115, RIB / 2, .003; pr = [(w, -h), (w, h - r), (w - r, h), (r - w, h), (-w, h - r), (-w, -h)] if hi else [(w, -h), (w, h), (-w, h), (-w, -h)]; nr = [(1, 0), (.9, .3), (.25, 1), (-.25, 1), (-.9, .3), (-1, 0)] if hi else [(1, .1), (.5, .8), (-.5, .8), (-1, .1)]
            Tn = tangents(p); Up = unit(-n); Sd = unit(np.cross(Up, Tn)); ro = R['honey']; c = shade(.78, .95); v = np.linspace(ro.v0, ro.v1, len(pr)) if hi else np.linspace(ro.v0, ro.v1, 4); y = np.array([lerp(.6, 1, sstep(-.12, .08, a)) for a in p[:, 1]])
            sweep(q, p, pr, unit(np.array(nr, float)), v, rng.random() + arclen(p) / ro.tile, 'boat', S=Sd, U=Up, open_prof=True, C=np.ones((len(vs), len(pr), 3)) * c * y[:, None, None], tag='rib')
            if hi:   # clenched copper nails, one per land
                for vv in VK[2:-1]:
                    a = S(u, vv - .012) - SN(u, vv - .012) * (T + RIB); nail(q, a, -SN(u, vv), .0048, R['copper'], 5)
    mirror(ribs, g)
    # ---- keel, forefoot and stem in one curved timber
    zz = np.r_[-2.045, -1.5, -.8, 0, .8, 1.2]; inn = np.array([[z, S(u_at(z, 0.), 0.)[1] + .012] for z in zz] + [[a - .012, b + .012] for a, b in ST] + [[2.112, .64]]); 
    out = np.array([[-2.055, -.178], [-1.5, -.18], [-.8, -.18], [0, -.18], [.8, -.18], [1.25, -.176], [1.56, -.158], [1.775, -.108], [1.94, -.012], [2.055, .125], [2.118, .295], [2.150, .45], [2.165, .585], [2.170, .655]])
    if hi:
        rs = lambda q: spline(np.c_[q, 0 * q[:, 0]], 90)[:, :2]; a, b_ = rs(inn), rs(out); ks = np.r_[[0, 11, 24, 38], np.arange(46, 90, 2), 89].astype(int); f = lambda q: np.interp(np.linspace(0, 1, 90), arclen(np.c_[q, 0 * q[:, 0]]) / arclen(np.c_[q, 0 * q[:, 0]])[-1], np.arange(90))
        inn, out = a[ks], b_[ks]
    k = len(inn); hw = np.r_[np.full(6, .021), np.linspace(.021, .0225, k - 6)]; c = .004 if hi else 0
    if not hi: sel = [0, 3, 5, 7, 9, 11, 13]; inn, out, hw = inn[sel], out[sel], hw[sel]; k = len(sel)
    p3 = lambda q, x: np.stack([np.broadcast_to(x, len(q)), q[:, 1], q[:, 0]], 1); d = unit(out - inn); dep = np.linalg.norm(out - inn, axis=1); ro = R['oak']; s = arclen(p3(out, 0.)) / ro.tile
    if hi: P = np.stack([p3(inn, -hw), p3(out - d * c, -hw), p3(out, -hw + c), p3(out, hw - c), p3(out - d * c, hw), p3(inn, hw), p3(inn, -hw)], 1); D3 = p3(d, 0.); X3 = np.broadcast_to([1., 0, 0], D3.shape); N = np.stack([-X3, -X3, D3, D3, X3, X3, -D3], 1); vv = [.95, .12, .0, .30, .42, .98, .7]
    else: P = np.stack([p3(inn, -hw), p3(out, -hw), p3(out, hw), p3(inn, hw)], 1); D3 = p3(d, 0.); X3 = np.broadcast_to([1., 0, 0], D3.shape); N = np.stack([-X3, unit(D3 - X3), unit(D3 + X3), X3], 1); vv = [.95, .1, .35, .98]
    wet = lerp(np.array([.55, .60, .48]), np.ones(3), sstep(-.05, .12, P[..., 1])[..., None]); g.grid(P, np.stack(np.broadcast_arrays(s[:, None], lerp(ro.v0, ro.v1, np.array(vv))[None]), -1), 'boat', N=N, C=wet, tag='keel', flip=False)
    fan(g, np.stack([p3(inn[-1:], -hw[-1:])[0], p3(out[-1:], -hw[-1:])[0], p3(out[-1:], hw[-1:])[0], p3(inn[-1:], hw[-1:])[0]]), (0, 1, .1), E.uv([.2, .2, .8, .8], [.2, .8, .8, .2]), 'boat'); fan(g, np.stack([p3(inn[:1], -hw[:1])[0], p3(out[:1], -hw[:1])[0], p3(out[:1], hw[:1])[0], p3(inn[:1], hw[:1])[0]]), (0, 0, -1), E.uv([.2, .2, .8, .8], [.2, .8, .8, .2]), 'boat')
    if hi:   # iron band down the stem
        q0 = int(np.argmax(out[:, 1] > -.15)); b = p3(out[q0:], 0.) + D3[q0:] * .001; I = R['iron']; sweep(g, b, [(-.011, 0), (-.007, .0035), (.007, .0035), (.011, 0)], unit(np.array([(-.8, .5), (-.3, 1), (.3, 1), (.8, .5)])), np.linspace(I.v0, I.v0 + (I.v1 - I.v0) * .22, 4), I.u0 + (I.u1 - I.u0) * np.linspace(0, 1, len(b)), 'boat', S=np.broadcast_to([1., 0, 0], b.shape), U=D3[q0:], open_prof=True, flip=True, tag='iron')
        for i in range(1, len(b), 3): nail(g, b[i] + D3[q0 + i] * .003, D3[q0 + i], .004, I, 5)
        # keelson inside
        z = np.linspace(-1.9, 1.5, 9); yy = np.array([S(u_at(a, 0.), 0.)[1] for a in z]) + .010; pt = np.stack([0 * z, yy, z], 1); sweep(g, pt, [(.045, -.01), (.045, .008), (-.045, .008), (-.045, -.01)], unit(np.array([(1, .1), (.3, 1), (-.3, 1), (-1, .1)])), np.linspace(ro.v0, ro.v1, 4), arclen(pt) / ro.tile, 'boat', up=UP, open_prof=True, C=np.full((9, 4, 3), .7))
    # ---- transom
    transom(g, R, rng, hi)
    # ---- gunwale: rubbing strake outside, inwale inside the rib heads
    zg = np.r_[np.linspace(-2.13, 1.4, 17 if hi else 7), np.linspace(1.55, 2.075, 7 if hi else 3)]; ug = np.array([u_at(a, 1.) for a in zg]); G = S(ug, 1.); Nh = SN(ug, 1.) * [1, 0, 1]; Nh = unit(Nh)
    def gun(q, sd):
        ro = R['honey']
        for w, h, off, y0, vs in ((.027, .040, .0135 - .001, -.014, 0), (.019, .036, -(T + RIB + .0095), -.013, 1)):
            c = G + Nh * off + UP * y0; e = zg <= (2.2 if off > 0 else 1.60); c = c[e]; c[0, 2] += 0 if off > 0 else .035
            if off < 0: u = u_at(1.655, 1.); c = np.vstack([c, S(u, 1.) + unit(SN(u, 1.) * [1, 0, 1]) * off + UP * (y0 - .003)])
            if hi: pr, nr = rnd_rect(w, h, .006); nr = unit(np.array([(-.45, -1), (.45, -1), (1, -.4), (1, .5), (.45, 1), (-.45, 1), (-1, .5), (-1, -.4)])); pv = np.array([0, .25, .32, .55, .62, .88, .94, .5, 0]) * .97 + .015
            else: pr = np.array([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]); nr = unit(np.array([(-1, -.6), (1, -.6), (.8, 1), (-.8, 1)])); pv = np.array([0, .3, .6, .95, 0])
            Tn = tangents(c); Ub = np.broadcast_to(UP, c.shape); Sb = unit(np.cross(Ub, Tn)); sweep(q, c, pr, nr, lerp(ro.v0, ro.v1, pv), rng.random() + arclen(c) / ro.tile, 'boat', S=Sb, U=unit(np.cross(Tn, Sb)), C=np.ones((len(c), len(pr) + 1, 3)) * shade(.92), tag='gun')
            for i, sg in ((0, -1), (-1, 1)): fan(q, c[i] + Sb[i] * pr[:, :1] + UP * pr[:, 1:], Tn[i] * sg, E.uv(.5 + pr[:, 0] / .1, .5 + pr[:, 1] / .1), 'boat')
    mirror(gun, g)
    # ---- riser that carries the seats
    def riser(q, sd):
        z = np.linspace(-2.0, 1.72, 13 if hi else 6); y = np.interp(z, [-2, -1.2, 0, 1, 1.75], [.137, .125, .118, .148, .20]); p = np.array([[inner_x(a, b) - .006, b, a] for a, b in zip(z, y)]); ro = R['oak']; w, h = .006, .019
        pr = [(w, -h), (-w, -h), (-w, h), (w, h)]; sweep(q, p, pr[::-1], unit(np.array([(.2, 1), (-1, .4), (-1, -.4), (.2, -1)])), np.linspace(ro.v0, ro.v1, 4), rng.random() + arclen(p) / ro.tile, 'boat', up=UP, open_prof=True, C=np.full((len(z), 4, 3), .82), tag='riser')
    mirror(riser, g)
    # ---- seats
    def seat(z0, z1, y, row, seg, vs=None, u0=.5, c=1., t=.024):
        """board across the boat, ends cut to the planking"""
        ro = R[row]; xs = [inner_x(z, y - t / 2) - .004 for z in (z0, z1)]; r = .0045 if hi else 0; f = np.linspace(-1, 1, seg + 1); h = t / 2
        a, b = ro.v0, ro.v1
        if vs: a, b = lerp(ro.v0, ro.v1, vs[0]), lerp(ro.v0, ro.v1, vs[1])
        k = (b - a) / (z1 - z0); sag = .0025 * (f ** 2 - 1); x_at = lambda z: lerp(xs[0], xs[1], (z - z0) / (z1 - z0))
        def st(pts, nr, vv, uo=0.):
            P = np.stack([np.stack([f * x_at(z), y - h + yy + sag, np.full(seg + 1, z)], 1) for z, yy in pts], 1); N = np.broadcast_to(np.array([[0, n[1], n[0]] for n in nr], float), P.shape); g.grid(P, np.stack(np.broadcast_arrays((u0 + uo + P[:, :1, 0] / ro.tile), np.array(vv)[None]), -1), 'boat', N=N, C=np.full(P.shape, c), tag='seat', flip=False)
        if hi: st([(z0, h - r), (z0 + r, h), (z1 - r, h), (z1, h - r)], [(-1, 0), (0, 1), (0, 1), (1, 0)], [a, a + r * k, b - r * k, b]); st([(z1, r - h), (z0, r - h)], [(0, -1)] * 2, [b, a], .3); st([(z0, r - h), (z0, h - r)], [(-1, 0)] * 2, [a + (t - 2 * r) * k, a]); st([(z1, h - r), (z1, r - h)], [(1, 0)] * 2, [b, b - (t - 2 * r) * k])
        else: st([(z0, -h), (z0, h), (z1, h), (z1, -h)], [(-1, .2), (-.3, 1), (.3, 1), (1, .2)], [a + .1 * (b - a), a, b, b - .1 * (b - a)])
        if hi:
            for sg in (-1, 1):
                for z in (lerp(z0, z1, .22), lerp(z0, z1, .78)): nail(g, (sg * (x_at(z) - .03), y + .0002, z), UP, .0052, R['iron'], 6)
        return x_at
    TH = dict(rower=(-.135, .100, .158), bow=(.985, 1.185, .196))
    seat(*TH['rower'], 'thwart', 8 if hi else 2); seat(*TH['bow'], 'thwart', 6 if hi else 2, u0=.93, c=.96)
    for z0, z1, vs, uu in ((-1.985, -1.800, None, .13), (-1.793, -1.595, None, .62)): seat(z0, z1, .176, 'thwart', 5 if hi else 2, u0=uu, c=.95)
    # bow sheets: bare boards forward of the bow seat
    zb = 1.195
    for w in ((.135, .128, .13, .12) if hi else (.27, .24)): seat(zb, zb + w - .007, .1945 + (zb - 1.19) * .06, 'floor', 2 if hi else 1, u0=rng.random(), c=rng.uniform(.8, .97), t=.016); zb += w
    # ---- floor boards
    n = 6; yf = {}
    for i in range(n):
        x = (i - (n - 1) / 2) * .101; a, b = [(-1.60, 1.42), (-1.62, 1.28), (-1.56, .92)][int(abs(i - 2.5))]; a += rng.uniform(-.02, .02); b += rng.uniform(-.03, .03); seg = 7 if hi else 3; z = np.linspace(a, b, seg + 1); ro = R['floor']; w, t = .0935, .013
        y = np.array([max(floor_y(q, abs(x) + w / 2), floor_y(q, .02)) for q in z]) + t / 2 + .002; y = np.maximum(y, -.099); pt = np.stack([np.full(seg + 1, x), y, z], 1); r = .003 if hi else 0; h = t / 2; yf[i] = (z, y + h)
        if hi: pr, nr = rnd_rect(w, t, r); pr, nr = pr[2:8], nr[2:8]; nr = nr * 1.; pv = [.04, 0, .03, .97, 1, .96]; order = slice(None)
        else: pr = np.array([(w / 2, -h), (w / 2, h), (-w / 2, h), (-w / 2, -h)]); nr = unit(np.array([(1, .1), (.3, 1), (-.3, 1), (-1, .1)])); pv = [.08, 0, 1, .92]
        cc = rng.uniform(.8, 1.) * np.array([1, .985, .96]); sweep(g, pt, pr, nr, lerp(ro.v0, ro.v1, np.array(pv)), rng.random() + arclen(pt) / ro.tile, 'boat', up=UP, open_prof=True, C=np.broadcast_to(cc, (seg + 1, len(pr), 3)), tag='floor')
        if hi:
            for e, sg in ((0, -1), (-1, 1)): q = pt[e] + np.array([[a_, b_, 0] for a_, b_ in rnd_rect(w, t, r)[0]]); fan(g, q, (0, 0, sg), E.uv(.5 + (q[:, 0] - x) / .17, .5 + (q[:, 1] - pt[e, 1]) / .12), 'boat')
            for zz_ in (a + .05, -.72 + .28, .62, b - .05):
                for sx in (-.028, .028): nail(g, (x + sx, np.interp(zz_, z, y) + h + .0002, zz_), UP, .0042, R['iron'], 5)
    fy = lambda z: float(np.interp(z, *yf[2]))
    # stretcher for the feet
    if hi:
        z = -.76; y = fy(z); plank(g, (-.27, y + .036, z), (.27, y + .036, z), .034, .05, (0, .5, .87), R['oak'], 'boat', .005, 2, .2, end=E)
        for sx in (-.2, .2): plank(g, (sx, y + .009, z - .07), (sx, y + .009, z + .05), .04, .018, UP, R['oak'], 'boat', .003, 1, rng.random(), end=E)
    # ---- knees
    knees(g, R, rng, hi, TH)
    if hi: pole(g, [(0, fy(-.02), -.02), (0, .135, -.02)], .021, 8, R['oak'], 'boat', .3)   # post under the seat
    # ---- rowlocks
    def lock(q, sd):
        z = -.42; p = sheer(z); x = p[0] - .004; y = p[1] + .006; plank(q, (x, y + .012, z - .135), (x, y + .012, z + .135), .062, .024, UP, R['oak'], 'boat', .007 if hi else 0, 1, rng.random(), end=E, C=np.ones(3) * .95); I = R['iron_row']; c = np.array([x, y + .024, z])
        if hi:
            plank(q, c + [0, .0015, -.045], c + [0, .0015, .045], .034, .003, UP, I, 'boat', .0012, 1, I.u0 + .02, fit=False)
            for dz in (-.034, .034): nail(q, c + [0, .003, dz], UP, .005, R['copper'], 6)
            pole(q, [c + [0, .002, 0], c + [0, .010, 0], c + [0, .0145, 0]], [.013, .012, .0085], 8, I, 'boat', I.u0 + .01, mirror=True)
        o = c + [0, .052, 0]; path = np.array([(0, .052, -.052), (0, .030, -.0435), (0, .004, -.0385), (0, -.018, -.030), (0, -.0315, -.015), (0, -.036, 0), (0, -.0315, .015), (0, -.018, .030), (0, .004, .0385), (0, .030, .0435), (0, .052, .052)])
        rr = np.array([.0052, .0062, .0066, .0070, .0076, .0082, .0076, .0070, .0066, .0062, .0052])
        if not hi: path, rr = path[[0, 2, 5, 8, 10]], rr[[0, 2, 5, 8, 10]]
        pole(q, o + path, rr, 7 if hi else 4, I, 'boat', I.u0 + .02, caps='ab', dome=.004 if hi else 0)
        q.lock = o
    mirror(lock, g)
    # ---- bow ring and painter
    I = R['iron_row']; rc = np.array([0, .372, 2.142])
    if hi:
        a = np.linspace(0, 2 * np.pi, 13)[:-1]; pole(g, rc + np.stack([.026 * np.cos(a), -.018 + .026 * np.sin(a), .008 + 0 * a], 1), .0048, 6, I, 'boat', I.u0 + .02, closed=True); a = np.linspace(0, 2 * np.pi, 9)[:-1]; pole(g, rc + np.stack([0 * a, .008 * np.cos(a) + .006, .008 * np.sin(a)], 1), .0036, 5, I, 'boat', I.u0 + .02, closed=True)
    rope(g, R, rng, hi, rc); return g

def nail(g, c, n, r, patch, k=5):
    n = unit(np.asarray(n, float)); a = unit(np.cross(n, [.3, .9, .4])); b = np.cross(n, a); t = np.arange(k) * 2 * np.pi / k; c = np.asarray(c, float); ring = c + (np.outer(np.cos(t), a) + np.outer(np.sin(t), b)) * r; P = np.vstack([ring, c + n * r * .42])
    N = unit(np.vstack([(ring - c) / r * .8 + n * .6, n])); uv = patch.uv(np.r_[.5 + .2 * np.cos(t), .5], np.r_[.5 + .2 * np.sin(t), .5]); I = [[k, i, (i + 1) % k] for i in range(k)]; g.add(P, N, uv, I, 'boat', np.r_[np.full(k, .62), 1.][:, None] * np.ones(3), 'nail')

def transom(g, R, rng, hi):
    v = np.linspace(0, 1, 13 if hi else 6); e = S(0., v) + SN(0., v) * T * .06; n = unit(np.array([0, -(e[0, 2] - e[-1, 2]), -(e[-1, 1] - e[0, 1])])); top = lambda x: .470 - .75 * (x / .5) ** 2 * .038
    ys = np.r_[e[0, 1] + .002, .10, .26, top(0.)] if hi else np.r_[e[0, 1] + .002, .2, top(0.)]; z_at = lambda y: np.interp(y, e[:, 1], e[:, 2]); th = .024; xe = lambda y: np.interp(y, e[:, 1], e[:, 0])
    for side, nn, off, rows in ((0, n, 0., ('green_a', 'white_a', 'green_a')), (1, -n, th, ('white_b', 'white_a', 'white_b'))):
        for b in range(len(ys) - 1):
            ro = R[rows[b % 3]]; y = np.linspace(ys[b], ys[b + 1], (4 if b == 0 else 3) if hi else 2); f = np.linspace(-1, 1, 7 if hi else 3); P = np.zeros((len(y), len(f), 3)); last = b == len(ys) - 2
            for i, a in enumerate(y):
                x = f * xe(min(a, .43)); yy = np.full(len(f), a)
                if last: yy = ys[b] + (np.minimum(top(x), 9) - ys[b]) * (a - ys[b]) / (ys[b + 1] - ys[b])
                P[i] = np.stack([x, yy, z_at(0.) + (yy - 0.) * (e[-1, 2] - e[0, 2]) / (e[-1, 1] - e[0, 1])], 1) - n * off
            uv = np.stack([.2 + b * .37 + P[..., 0] / ro.tile, np.broadcast_to(lerp(ro.v0, ro.v1, 1 - (y - ys[b]) / (ys[b + 1] - ys[b]))[:, None], P.shape[:2])], -1); c = lerp(np.array([.62, .64, .52]), np.ones(3), sstep(0, .10, P[..., 1])[..., None]); g.grid(P, uv, 'boat', N=np.broadcast_to(nn, P.shape), C=c, flip=side == 1, tag='transom')
    x = np.linspace(-1, 1, 9 if hi else 3) * xe(.43); yy = top(x); a = np.stack([x, yy, z_at(0.) + yy * (e[-1, 2] - e[0, 2]) / (e[-1, 1] - e[0, 1])], 1); ro = R['oak']
    pr = [(-.004, -.004), (0, .003), (th, .003), (th + .004, -.004)]; P = np.stack([a - n * q + UP * h for q, h in pr], 1); g.grid(P, np.stack(np.broadcast_arrays(x[:, None] / ro.tile, np.linspace(ro.v0, ro.v1, 4)[None]), -1), 'boat', N=np.broadcast_to(unit(np.array([n + UP * .4, UP + n * .4, UP - n * .4, -n + UP * .4]))[None], P.shape), flip=False, tag='rim')
    if hi:   # pad for a motor clamp
        for sg, o in ((1, .0065), (-1, -th - .0065)): c = np.array([0, .385, z_at(0.) + .385 * (e[-1, 2] - e[0, 2]) / (e[-1, 1] - e[0, 1])]) + n * o; plank(g, c - [.13, 0, 0], c + [.13, 0, 0], .13, .018, n * sg, R['oak'], 'boat', .005, 1, .4, end=R['end'])

_e = S(0., np.array([0., 1.])); MOTOR = (0, .474, float(np.interp(.0, _e[:, 1], _e[:, 2]) + .474 * (_e[1, 2] - _e[0, 2]) / (_e[1, 1] - _e[0, 1])) + .012)   # middle of the transom edge
def knees(g, R, rng, hi, TH):
    E = R['end']; rim = R['oak']; b = .004 if hi else 0
    def upright(z, y0, arm, x_off=0.):
        """standing knee: seat top y0 up to the inwale"""
        for sd in (1, -1):
            top = sheer(z)[1] - .034; ys = np.linspace(y0, top, 4 if hi else 2); xs = np.array([inner_x(z, y) - .001 for y in ys]); a = np.linspace(0, 1, 6 if hi else 3)[1:-1]
            p0, p1 = np.array([xs[-1] - .040, top]), np.array([xs[0] - arm, y0 + .012]); ctrl = np.array([xs[0] - .058, y0 + .058]); cv = ((1 - a) ** 2)[:, None] * p0 + (2 * a * (1 - a))[:, None] * ctrl + (a ** 2)[:, None] * p1
            poly = np.vstack([np.stack([xs, ys], 1), p0, cv, p1, [xs[0] - arm, y0]]); ro = R['oak']; f = lambda q: np.stack([.1 + (q[:, 0] - q[:, 1]) * .7 / ro.tile + z, lerp(ro.v0, ro.v1, np.clip(.5 + (q[:, 0] + q[:, 1] - xs[0] - y0) * .7 / ro.h * .8, .03, .97))], 1); q = Geo(); prism(q, poly, .028, (0, 0, z), (1, 0, 0), (0, 1, 0), f, rim, 'boat', b, C=np.ones(3) * rng.uniform(.85, 1.), tag='knee')
            if sd < 0: q.move(scale=(-1, 1, 1))
            g.__iadd__(q)
    upright(-.095, TH['rower'][2], .15); upright(.062, TH['rower'][2], .15)
    if hi: upright(1.085, TH['bow'][2], .12); upright(-1.70, .176, .13)
    # breasthook and quarter knees, level with the gunwale
    def flatk(poly, fy, t=.026, wide=False):
        ro = R['oak']; poly = np.array(poly, float); f = (lambda q: np.stack([.5 + q[:, 0] / 4., lerp(R['thwart'].v0, R['thwart'].v1, np.clip(.97 - (q[:, 1] - 1.64) / .44, .02, .98))], 1)) if wide else lambda q: np.stack([.3 + q[:, 0] / ro.tile, lerp(ro.v0, ro.v1, np.clip(.5 + (q[:, 1] - poly[:, 1].mean()) / ro.h * .30, .03, .97))], 1); q = Geo(); prism(q, poly, t, (0, 0, 0), (1, 0, 0), (0, 0, 1), f, rim, 'boat', b, tag='knee', C=np.ones(3) * .97)
        for p in q.p: p['P'][:, 1] = -p['P'][:, 1] * 0 + p['P'][:, 1] + fy(p['P'][:, 0], p['P'][:, 2])
        g.__iadd__(q)
    zz = np.linspace(1.64, 2.055, 6 if hi else 3); pts = np.array([sheer(z) for z in zz]); nn = np.array([unit(SN(u_at(z, 1.), 1.) * [1, 0, 1]) for z in zz]); ins = pts - nn * (T + .002); L = [(p[0], p[2]) for p in ins]; L = [(max(a, .006), b_) for a, b_ in L]; a = np.linspace(-1, 1, 7 if hi else 3)[1:-1]; aft = [(x * L[0][0] * .84, 1.64 + .13 * (1 - abs(x) ** 1.8)) for x in a]
    poly = [(-x, z) for x, z in L][::-1]; poly = [(x, z) for x, z in L] + poly + aft; flatk(poly, lambda x, z: np.interp(z, zz, pts[:, 1]) - .008, wide=True)
    for sd in (1, -1):
        z0 = -2.092; zz2 = np.linspace(z0, -1.90, 3); pp = np.array([sheer(z) for z in zz2]); x_in = pp[:, 0] - (T + RIB + .019); pl = [(x_in[0], zz2[0]), (x_in[1], zz2[1]), (x_in[2], zz2[2]), (x_in[2] - .024, zz2[2]), (x_in[1] - .055, zz2[1] - .035), (x_in[0] - .115, z0 + .036), (x_in[0] - .17, z0 + .022), (x_in[0] - .17, z0)]
        q0 = len(g.p); 
        if sd > 0: flatk(pl, lambda x, z: np.interp(z, zz2, pp[:, 1]) - .010)
        else: flatk([(-a_, b_) for a_, b_ in pl][::-1], lambda x, z: np.interp(z, zz2, pp[:, 1]) - .010)

def rope(g, R, rng, hi, ring):
    ro = R['rope']; r = .0065; c = np.array([.0, .216, 1.485]); y0 = c[1]
    if not hi:
        a = np.linspace(0, 2 * np.pi, 11)[:-1]; pole(g, c + np.stack([.115 * np.cos(a), 0 * a + .006, .105 * np.sin(a)], 1), .024, 5, ro, 'boat', closed=True, squash=.7); lead = spline([ring + [0, -.02, .02], (.035, .60, 2.13), (.04, .60, 1.95), (.02, .33, 1.68), (.09, .22, 1.56)], 8); pole(g, lead, r, 3, ro, 'boat'); return
    pts = []; turns = 5.4; n = int(turns * 17)
    for i in range(n):
        f = i / n; a = f * turns * 2 * np.pi + .9; k = int(f * turns); rad = [.150, .128, .142, .108, .124, .095][min(k, 5)] + .010 * np.sin(a * 1.7 + k); lift = [0, .002, .0125, .0125, .024, .026][min(k, 5)]; pts.append([c[0] + rad * np.cos(a) + .012 * np.sin(k * 2.1), y0 + r + lift + .0025 * np.sin(a * 2.3), c[2] + rad * .93 * np.sin(a) + .010 * np.cos(k * 1.3)])
    lead = [ring + [.0, -.020, .012], ring + [.012, .06, .05], (.034, .55, 2.178), (.045, .626, 2.110), (.062, .598, 2.02), (.098, .582, 1.90), (.112, .557, 1.79), (.114, .47, 1.735), (.11, .32, 1.70), (.125, .232, 1.63)]; p = np.vstack([lead, np.array(pts)]); q = spline(p, 26 + n - 8); pole(g, q, r, 5, ro, 'boat', caps='b', mirror=False, tag='rope')
    # hitch on the ring and a whipped tail
    a = np.linspace(0, 1, 15); h = ring + np.stack([.011 * np.cos(a * 15), -.012 + .030 * a, .016 + .011 * np.sin(a * 15)], 1); pole(g, h, r * .85, 5, ro, 'boat', caps='ab', mirror=False, tag='rope')

def hull2(R):
    """far level: painted shell with seats"""
    g = Geo(); us = np.linspace(0, 1, 13)
    def side(q, sd):
        for (a, b, rn, inn) in ((0, .30, 'green_a', 'white_a'), (.30, .54, 'green_a', 'white_b'), (.54, .72, 'white_a', 'white_a'), (.72, .88, 'white_b', 'white_b'), (.88, 1., 'green_a', 'white_a')):
            P = np.stack([S(us, b), S(us, a)], 1); P[:, 1, 0] = np.maximum(P[:, 1, 0], .02); ro = R[rn]; s = arclen(P[:, 0]) / ro.tile; N = np.stack([SN(us, b), SN(us, a)], 1); q.grid(P, np.stack(np.broadcast_arrays((s + b)[:, None], np.array([ro.v0, ro.v1])[None]), -1), 'boat', N=N, flip=True, C=np.full(P.shape, .92))
        for a, b in ((.0, .56), (.56, 1.)):
            P = np.stack([S(us, b) - SN(us, b) * T, S(us, a) - SN(us, a) * T], 1); ro = R['white_b']; q.grid(P, np.stack(np.broadcast_arrays((arclen(P[:, 0]) / ro.tile)[:, None], np.array([ro.v1, ro.v0])[None]), -1), 'boat', N=-np.stack([SN(us, b), SN(us, a)], 1), C=lerp(.42, .85, sstep(-.05, .33, P[..., 1]))[..., None] * np.ones(3))
        G = S(us, 1.); n = unit(SN(us, 1.) * [1, 0, 1]); ro = R['honey']; P = np.stack([G - n * .042 + UP * .004, G + n * .027 + UP * .004, G + n * .027 - UP * .034], 1); q.grid(P, np.stack(np.broadcast_arrays((arclen(G) / ro.tile)[:, None], np.array([ro.v0, ro.v1, ro.v0])[None]), -1), 'boat', N=np.stack([np.broadcast_to(UP, G.shape), unit(n + UP), n], 1), flip=True)
    mirror(side, g); ro = R['oak']; c = [(-2.05, -.18), (0, -.18), (1.25, -.176), (1.775, -.108), (2.055, .125), (2.165, .62)]; i = [(-2.03, -.05), (0, -.12), (1.25, -.11), (1.70, -.05), (1.97, .155), (2.11, .62)]
    for sg in (-1, 1): P = np.stack([np.array([(sg * .02, y, z) for z, y in i]), np.array([(sg * .016, y, z) for z, y in c])], 1); g.grid(P, np.stack(np.broadcast_arrays(np.linspace(0, 2, 6)[:, None], np.array([ro.v0, ro.v1])[None]), -1), 'boat', N=np.broadcast_to([sg * 1., 0, 0], P.shape), flip=sg > 0, C=np.full(P.shape, .7))
    transom(g, R, np.random.default_rng(1), False)
    for z0, z1, y, rn, c in ((-.135, .10, .158, 'thwart', .95), (.985, 1.70, .20, 'floor', .85), (-1.985, -1.595, .176, 'thwart', .9), (-1.5, .95, -.058, 'floor', .55)):
        x0, x1 = (inner_x(z0, y) - .004, inner_x(z1, y) - .004) if y > 0 else (inner_x(z0, y) * .9, inner_x(z1, y) * .9); ro = R[rn]; P = np.array([[(-x0, y, z0), (x0, y, z0)], [(-x1, y, z1), (x1, y, z1)]]); uv = np.array([[(.5 - x0 / 2, ro.v0), (.5 + x0 / 2, ro.v0)], [(.5 - x1 / 2, ro.v1), (.5 + x1 / 2, ro.v1)]]) if y > 0 else np.array([[(.0, ro.v0), (.0, ro.v1)], [(1.3, ro.v0), (1.3, ro.v1)]]); g.grid(P, uv, 'boat', N=np.broadcast_to(UP, P.shape), C=np.full(P.shape, c), flip=True)
    return g

def oar(R, sd, blade):
    """loom along x, pivot at the leather. The blade stands upright (squared); turn about x to feather"""
    g = Geo(); ro = R['honey']; x = np.array([-.62, -.60, -.545, -.49, -.475, -.44, -.30, -.10, .15, .45, .75, .98, 1.10]); r = np.array([.0135, .0165, .0175, .0165, .0185, .0215, .0225, .0225, .0222, .0208, .0190, .0172, .0150]); pole(g, np.stack([x, 0 * x, 0 * x], 1), r, 9, ro, 'boat', .13 if sd > 0 else .57, caps='a', end=R['end'], dome=.006, C=np.where((x < -.48)[:, None, None], .86, 1.) * np.ones((13, 10, 3)))
    L = R['leather_row']; xl = np.linspace(-.13, .15, 6); pole(g, np.stack([xl, 0 * xl, 0 * xl], 1), np.array([.0242, .0258, .0258, .0258, .0258, .0242]), 9, L, 'boat', L.u0 + .01, vspan=(.05, .95)); xb = np.array([-.085, -.082, -.066, -.063]); pole(g, np.stack([xb, 0 * xb, 0 * xb], 1), [.026, .0345, .0345, .026], 10, L, 'boat', L.u0 + .04, vspan=(.2, .8), C=np.full((4, 11, 3), .85))
    for a in (-.128, .146): xx = np.array([a - .006, a, a + .006]); pole(g, np.stack([xx, 0 * xx, 0 * xx], 1), [.0235, .0268, .0235], 8, R['rope'], 'boat')
    n = 10; t = np.linspace(0, 1, n); xb = lerp(1.00, 1.68, t); hw = curve([0, .12, .3, .55, .8, .95, 1], [.0165, .024, .050, .0675, .0725, .0695, .062], t); tc = curve([0, .15, .5, .85, 1], [.0168, .0155, .0095, .0062, .0055], t); te = curve([0, .15, .4, 1], [.012, .007, .0040, .0034], t); fr = np.array([-1, -.55, -.18, 0, .18, .55, 1]); hh = np.array([0, .30, .82, 1, .82, .30, 0]); bow = .018 * t ** 2; B = R[blade]
    for s in (1, -1):
        P = np.stack([np.stack([xb, f * hw, s * (te + (tc - te) * k) + bow], 1) for f, k in zip(fr, hh)], 1); P[-1, :, 0] += .012 * (1 - fr ** 2); g.grid(P, B.uv(np.broadcast_to(.02 + .96 * t[:, None], (n, 7)) if s > 0 else .02 + .96 * np.broadcast_to(t[:, None], (n, 7)), np.broadcast_to(.5 + .49 * fr[None] * np.clip(hw / .0725, .3, 1)[:, None], (n, 7))), 'boat', flip=s < 0)
    for f in (1, -1): e = np.stack([np.stack([xb, f * hw, s * te + bow], 1) for s in (1, -1)], 1); g.grid(e, B.uv(np.broadcast_to(.02 + .96 * t[:, None], (n, 2)), np.full((n, 2), .985 if f > 0 else .015)), 'boat', N=np.broadcast_to([0, f * 1., 0], e.shape), flip=f < 0)
    e = np.stack([np.stack([np.full(7, xb[-1]) + .012 * (1 - fr ** 2), fr * hw[-1], s * (te[-1] + (tc[-1] - te[-1]) * hh) + bow[-1]], 1) for s in (1, -1)], 1); g.grid(e, R['copper'].uv(np.broadcast_to(np.linspace(.1, .9, 7)[:, None], (7, 2)), np.broadcast_to([[.3, .6]], (7, 2))), 'boat', N=np.broadcast_to([1., 0, 0], e.shape), flip=True)
    if sd < 0: g.move(scale=(-1, 1, 1))
    return g

def water_mask():
    g = Geo(); us = np.linspace(.0, .995, 30); P = S(us, .985) - SN(us, .985) * T * .5; A = np.stack([P * [-1, 1, 1], P * [0, 1, 1], P], 1); g.grid(A, np.zeros(A.shape[:2] + (2,)), 'mask', N=np.broadcast_to(UP, A.shape), flip=True); return g

def main(out):
    R, col_, nor, orm = sheets.cached('boat_sheet'); m = {'boat': Mat('boat', col_, nor, orm), 'mask': None}
    G = [build(L, R) for L in (0, 1, 2)]; bvh = occluder([G[0]])
    for L, g in enumerate(G):
        if L < 2: ao = bake_ao(g, bvh if L == 0 else occluder([g]), rays=56 if L == 0 else 40, dist=.42, power=1.15, lo=.12); apply_ao(g, ao, .92)
    o = [oar(R, 1, 'blade_a'), oar(R, -1, 'blade_b')]; wm = water_mask()
    p = sheer(-.42); lx, ly = p[0] - .004, p[1] + .006 + .024 + .052
    for g, n in zip(G, ('LOD0', 'LOD1', 'LOD2')): print('hull', n, g.tris)
    print('oar', o[0].tris, 'mask', wm.tris, 'bounds', *[np.round(b, 3) for b in G[0].bounds()], 'lock', lx, ly)
    N = [Node('hull_LOD0', G[0]), Node('hull_LOD1', G[1]), Node('hull_LOD2', G[2]), Node('oar_r', t=(lx, ly, -.42), children=[Node('oar_r_mesh', o[0])]), Node('oar_l', t=(-lx, ly, -.42), children=[Node('oar_l_mesh', o[1])]), Node('water_mask', wm, colors=False),
         anchor('seat_rower', (0, .158, -.02)), anchor('seat_stern', (0, .176, -1.78)), anchor('seat_bow', (0, .196, 1.09)), anchor('oarlock_l', (-lx, ly, -.42)), anchor('oarlock_r', (lx, ly, -.42)), anchor('bow_ring', (0, .354, 2.150)), anchor('lantern', (-.03, sheer(1.885)[1] + .005, 1.885)), anchor('bucket', (.17, -.085, -1.15)), anchor('motor', MOTOR)]
    write_glb(out, N, m); return G
if __name__ == '__main__': main(str(ph.RAW / 'rowboat.glb'))
