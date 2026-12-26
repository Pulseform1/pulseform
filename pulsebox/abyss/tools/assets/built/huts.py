# hut_a: board house with a gable front under rusty iron. hut_b: woven-mat house under a hipped thatch roof. Both on stilts with a closed door and a deck.
import sys
import numpy as np
from kit import *
from carpentry import *
from goods import *
import sheets, ph

def underfloor(s, xs, zs, FY, foot=-1.5, r=.095, brace=True, deep=.6):
    """stilts, bearers and crossed braces"""
    if s.L == 2:
        for x in (xs[0], xs[-1]):
            for z in (zs[0], zs[-1]): s.pole([(x, foot, z), (x, FY - .05, z)], r, 'pole', c=np.full(3, .7))
        return
    for z in zs:
        for x in xs: s.pole([(x + s.rng.normal(0, .02), foot, z + s.rng.normal(0, .02)), (x, FY - .20, z)], (r * 1.1, r * .9), 'pole', 8, 4, '', s.tint(.66, .86))
        s.pole([(xs[0] - .28, FY - .13, z), (xs[-1] + .28, FY - .13, z)], .07, 'pole', 7, 4, 'ab', s.tint(.62, .8))
    if brace:
        for z in (zs[0], zs[-1]):
            for a, b in ((xs[0], xs[1]), (xs[-1], xs[-2])): s.pole([(a, -.1, z + .10), (b, FY - .25, z + .10)], .035, 'pole', 6, 3, 'ab', s.tint(.6, .8))
        s.pole([(xs[0] - .10, FY - .28, zs[0]), (xs[0] - .10, -.05, zs[1])], .035, 'pole', 6, 3, 'ab', s.tint(.6, .8)); s.pole([(xs[-1] + .10, -.05, zs[0]), (xs[-1] + .10, FY - .28, zs[1])], .035, 'pole', 6, 3, 'ab', s.tint(.6, .8))
def deck(s, x0, x1, z0, z1, FY, along='x', row='floor', edge=True):
    """boards with a dark underside"""
    r = s.rng; g = s.g; R = s.R; L = s.L; n = 0; a, b = (z0, z1) if along == 'x' else (x0, x1); q = a; step = (.17, .42, 1.5)[L]
    while q < b - .01:
        w = min(r.uniform(.9, 1.1) * step, b - q); w = b - q if b - q - w < .06 else w; j = r.normal(0, .015, 2) if L == 0 else (0, 0); m = q + w / 2; last = q + w > b - .02; first = q < a + .01
        A, B = ((x0 + j[0], FY - .016, m), (x1 + j[1], FY - .016, m)) if along == 'x' else ((m, FY - .016, z0 + j[0]), (m, FY - .016, z1 + j[1])); s.board(A, B, w - (.005 if L == 0 else 0), .032, UP, row, 2 if L == 0 else 1, .004, s.tint(.78, .98), faces='ts' if (last or first) else 't', caps='ab' if edge and L < 2 else '', crook=.002, twist=.4)
        if L == 0: plank(g, A, B, w, .034, UP, R['plank_b'], 'timber', 0, 1, r.random(), faces='b', caps='', C=np.full(3, .5))
        q += w
def rails(s, pts, y, h=.92, posts=(), kind='pole', rr=.03):
    if s.L == 2: return
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = np.array([a[0], y, a[1]], float), np.array([b[0], y, b[1]], float); d = unit(b - a) * .07
        for k in (1., .52): s.pole([a - d + UP * h * k, b + d + UP * h * k], rr * (1 if k == 1 else .8), kind, 6, 3)
    for p in posts: s.pole([(p[0], y - .1, p[1]), (p[0], y + h + .05, p[1])], rr * 1.15, kind, 6, 3)

def hut_a(L, R):
    s = Yard(R, L, 41); r = s.rng; hi = L == 0; FY = 1.5; TP = FY + 2.12; tan = np.tan(np.radians(29)); X, Zb, Zf, Zd = 2.2, -1.9, 1.5, 2.85; WALL, TRIM, DOORC = (1., .815, .72), (.96, .97, .94), (.44, .68, .66)
    underfloor(s, (-2.05, 0, 2.05), (-1.75, .35, 2.65), FY); deck(s, -X - .05, X + .05, Zf - .1, Zd, FY); ry = lambda x: TP + (X - abs(x)) * tan
    if hi: ro = R['plank_b']; [plank(s.g, (-X, FY - .10, z), (X, FY - .10, z), .3, .03, UP, ro, 'timber', 0, 1, r.random(), faces='b', caps='', C=np.full(3, .5)) for z in np.arange(Zb + .15, Zf, .3)]
    else: plank(s.g, (-X, FY - .10, (Zb + Zf) / 2), (X, FY - .10, (Zb + Zf) / 2), Zf - Zb, .03, UP, R['plank_b'], 'timber', 0, 1, 0, faces='b', caps='', C=np.full(3, .5))
    # walls: lapped boards, faded coral; front and back run up into the gable
    top = TP + X * tan - .10; f = lambda y: max(0., (y - TP + .02) / tan / (2 * X)); gab = lambda y: (f(y), 1 - f(y), 1 / tan, -1 / tan); dr = (-1.42, -.52); wn = (.62, 1.42)
    s.lapped((-X, Zf), (X, Zf), FY - .16, top, (0, 1), WALL, cut=gab, inner=False, holes=((dr[0] + X, dr[1] + X, 0, FY + 2.0),) if hi else ()); s.lapped((X, Zb), (-X, Zb), FY - .16, top, (0, -1), WALL, cut=gab, inner=False); s.lapped((X, Zf), (X, Zb), FY - .16, TP, (1, 0), WALL, inner=False); s.lapped((-X, Zb), (-X, Zf), FY - .16, TP, (-1, 0), WALL, inner=False)
    if L < 2:
        for x in (-1, 1):
            for z in (Zb, Zf): zz = z + .018 * np.sign(z); s.board((x * (X - .045), FY - .2, zz + .010 * np.sign(z)), (x * (X - .045), TP + .02, zz + .010 * np.sign(z)), .115, .022, (0, 0, np.sign(z)), 'paint_a', 2, .004, s.tint(.88, 1., TRIM)); s.board((x * (X + .028), FY - .2, z - .045 * np.sign(z) + .02 * np.sign(z)), (x * (X + .028), TP - .02, z - .045 * np.sign(z) + .02 * np.sign(z)), .115, .022, (x, 0, 0), 'paint_a', 2, .004, s.tint(.88, 1., TRIM))
    # door and shuttered windows, all closed
    dc = (dr[0] + dr[1]) / 2; dw = dr[1] - dr[0]; s.shutter((dr[0] + .005, FY + .01, Zf + .012), (1, 0, 0), UP, dw - .01, 1.98, DOORC, ledges=3, n=5); s.frame((dc, FY, Zf + .024), (1, 0, 0), dw, 1.99, (0, 0, 1), sill=False, tint=TRIM); hi and s.nail((dr[1] - .10, FY + 1.02, Zf + .036), (0, 0, 1), .024, 'iron', 9)
    if hi: P = np.array([[[dr[0] - .02, FY, Zf - .02], [dr[1] + .02, FY, Zf - .02]], [[dr[0] - .02, FY + 2.02, Zf - .02], [dr[1] + .02, FY + 2.02, Zf - .02]]]); s.g.grid(P, np.broadcast_to(R['dark'].uv(.5, .5), (2, 2, 2)), 'timber', N=np.broadcast_to([0., 0, 1], P.shape), flip=True)
    def window(c, X_, out, w=.80, h=.86):
        c, X_, out = np.array(c, float), unit(np.array(X_, float)), np.array(out, float); s.frame(c + out * .024, X_, w, h, out, tint=TRIM)
        for sg in (0, 1): s.shutter(c - X_ * w / 2 + X_ * (w / 2) * sg + out * (.026 + .003 * sg) + X_ * .003, X_, UP, w / 2 - .006, h, DOORC)
    window((sum(wn) / 2, FY + .92, Zf), (1, 0, 0), (0, 0, 1)); window((X, FY + .92, -.25), (0, 0, -1), (1, 0, 0)); L < 2 and window((-X, FY + .92, -.25), (0, 0, 1), (-1, 0, 0)); L < 2 and window((.2, FY + .92, Zb), (-1, 0, 0), (0, 0, -1))
    # roof
    zf, zb = Zd + .14, Zb - .28; ln = (X + .40) / np.cos(np.radians(29)); D = lambda sg: unit([sg, -tan, 0]); wd = .83 if L < 2 else (zf - zb)
    for sg in (1, -1):
        z = zb; k = 0
        while z < zf - .1: s.corrugated((0, ry(0) + .085 + .004 * (k % 2), z), unit([r.normal(0, .003), 0, 1]), D(sg), min(wd + .05, zf - z + .03), ln + r.uniform(-.03, .03), s.tint(.80, 1.), seg=1); z += wd; k += 1
    if L < 2:
        t = np.linspace(0, 1, 6 if hi else 2); q = Geo(); ro = R['roof_iron']; pr = [(-.19, -.19 * tan + .022), (-.02, .018), (.02, .018), (.19, -.19 * tan + .022)]; P = np.array([[(x, ry(0) + .085 + y + (r.normal(0, .004) if hi else 0), lerp(zb - .03, zf + .03, a)) for x, y in pr] for a in t]); q.grid(P, np.stack(np.broadcast_arrays((t * 2.6)[:, None], np.array([0, .09, .11, .2])[None]), -1), 'iron', C=np.full(3, .82), tag='iron'); [p.__setitem__('N', p['N'] * np.sign(p['N'][:, 1].mean())) for p in q.p]; orient(q); s.g += q
        for x in (-X - .02, X + .02): s.beam((x, TP - .02, zb + .1), (x, TP - .02, zf - .1), .08, .10, UP, 'beam', 3)
        for z in (zf - .05, zb + .05): s.beam((-X - .34, ry(X + .34) + .02, z), (-.0, ry(0) + .02, z), .035, .14, unit([-tan, 1, 0]), 'paint_b', 2, s.tint(.85, 1., TRIM)); s.beam((X + .34, ry(X + .34) + .02, z), (.0, ry(0) + .02, z), .035, .14, unit([tan, 1, 0]), 'paint_b', 2, s.tint(.85, 1., TRIM))
        for z in (np.linspace(zb + .5, zf - .5, 5) if hi else ()): [s.beam((sg * (X + .36), ry(X + .36) + .0, z), (0, ry(0) + .0, z), .05, .08, unit([sg * tan, 1, 0]), 'beam', 1, faces='brl') for sg in (-1, 1)]
        for x in (-2.12, 2.12): s.pole([(x, FY - .15, Zd - .15), (x, TP - .05, Zd - .15)], (.058, .05), 'pole', 8, 4)
        s.beam((-X, TP - .02, Zd - .15), (X, TP - .02, Zd - .15), .07, .10, UP, 'beam', 3)
    if L < 2:   # stove pipe
        b = np.array([1.15, ry(1.15), -1.0]); turned(s, [(.075, -.1), (.075, 1.0), (.082, 1.0), (.082, 1.03)], 'rust', tuple(b), 10, [1], (.75, .62, .55)); turned(s, [(.15, 1.08), (.09, 1.16), (.001, 1.21)], 'rust', tuple(b), 10, None, (.7, .55, .48)); hi and turned(s, [(.20, .02), (.10, .16), (.076, .20)], 'iron', tuple(b), 10, None, (1.2, 1.1, 1.05))
    st = 7; s.steps((1.35, FY, Zd), (0, 0, 1), (1, 0, 0), .95, st if L < 2 else 3, FY / (st + 1) if L < 2 else FY / 4, .25 if L < 2 else .5); rails(s, [(.80, Zd - .08), (-2.12, Zd - .08), (-2.12, Zf + .1)], FY, posts=((.80, Zd - .08), (-.65, Zd - .08))); rails(s, [(2.12, Zd - .08), (2.12, Zf + .1)], FY)
    # things people leave about
    rn = np.random.default_rng(3); net_drape(s, [(-2.12, FY + .95, 2.60), (-2.14, FY + .90, 2.1), (-2.12, FY + .95, 1.68)], (.95, .75), rn, n=8, out=(-1, 0, 0), swing=.05)
    if L < 2:
        crate(s, (-1.75, FY, 2.35), .55, .30, .42, 14, row='plank_c', slats=3); coil(s, (-1.05, FY, 2.45), .17, turns=4, rr=.012); lantern(s, (-.28, FY + 1.98, Zf + .16), 1., .02); hi and s.beam((-.28, FY + 1.99, Zf), (-.28, FY + 1.99, Zf + .20), .03, .03, UP, 'beam', 1)
        floats(s, [(-2.17, FY + .55, 2.35), (-2.17, FY + .42, 1.9)]); crate(s, (-1.2, .0, -.9), .7, .4, .5, -10, row='plank_b')
    d = FY / 8 / .25; a = np.arctan2(FY / 8, .25); LN = np.hypot(2.0, FY)
    B = [((0, FY / 2 - .25, .45), (4.5, FY + .5, 4.72)), ((0, FY + 1.1, -.2), (4.46, 2.25, 3.46))] + [((x, FY + 1.0, Zd - .15), (.13, 2.1, .13)) for x in (-2.12, 2.12)] + [((-.66, FY + .46, Zd - .08), (3.0, .95, .10)), ((-2.12, FY + .46, 2.15), (.10, .95, 1.3)), ((2.12, FY + .46, 2.15), (.10, .95, 1.3))]; N = [col(i, c, z) for i, (c, z) in enumerate(B)]; n = len(N)
    N += [col(n, (sg_ * (X + .40) / 2, (ry(0) + ry(X + .40)) / 2 + .04, (zf + zb) / 2), (ln, .08, zf - zb), (0, 0, 1), -sg_ * 29) for sg_ in (1,)] + [col(n + 1, (-(X + .40) / 2, (ry(0) + ry(X + .40)) / 2 + .04, (zf + zb) / 2), (ln, .08, zf - zb), (0, 0, 1), 29), col(n + 2, (1.35, FY / 2 - .1 * np.cos(a), Zd + 1.0 - .1 * np.sin(a)), (.95, .20, LN + .06), (1, 0, 0), np.degrees(a))]
    return s, N, [anchor('doorstep', (dc, FY, Zf + .4)), anchor('lamp', (-.28, FY + 1.62, Zf + .16))]

def hut_b(L, R):
    s = Yard(R, L, 57); r = s.rng; hi = L == 0; FY = 1.25; H = 2.05; TP = FY + H; X, Zb, Zf, Zd = 1.9, -1.9, 1.5, 2.75; pit = np.radians(43); tan = np.tan(pit); TRIM = (.62, .78, .74)
    underfloor(s, (-1.8, 0, 1.8), (-1.75, .2, 2.55), FY, r=.09); deck(s, -X - .08, X + .08, Zf - .1, Zd, FY, along='z', row='plank_b'); plank(s.g, (-X, FY - .08, (Zb + Zf) / 2), (X, FY - .08, (Zb + Zf) / 2), Zf - Zb, .03, UP, R['plank_b'], 'timber', 0, 1, 0, faces='b', caps='', C=np.full(3, .5))
    dr = (.35, 1.20); wv = R['weave']
    def mat(p0, p1, y0, y1, out, n=4):
        """slightly slack panels of plaited mat"""
        p0, p1 = np.array([p0[0], 0, p0[1]], float), np.array([p1[0], 0, p1[1]], float); W = np.linalg.norm(p1 - p0); m = max(1, int(round(W / .8))) * (3 if hi else 1); k = n if hi else 1; a = np.linspace(0, 1, m + 1); b = np.linspace(0, 1, k + 1); o = np.array([out[0], 0, out[1]], float); bul = (r.normal(0, .012, (k + 1, m + 1)) * np.sin(np.pi * b)[:, None] + .012 * np.abs(np.sin(a * m / 3 * np.pi))[None] * np.sin(np.pi * b)[:, None]) if hi else np.zeros((k + 1, m + 1)); P = p0 + (p1 - p0) * a[None, :, None] + UP * lerp(y0, y1, b)[:, None, None] + o * bul[..., None]
        q = Geo(); u0 = r.random(); q.grid(P, np.stack(np.broadcast_arrays((u0 + a * W / 1.9)[None], (-lerp(y0, y1, b) / 1.9 + .3)[:, None]), -1), 'weave', C=s.tint(.86, 1.), tag='mat', N=np.broadcast_to(o, P.shape)); orient(q); s.g += q
    mat((-X, Zf), (dr[0], Zf), FY, TP, (0, 1)); mat((dr[1], Zf), (X, Zf), FY, TP, (0, 1)); mat((dr[0], Zf), (dr[1], Zf), FY + 1.95, TP, (0, 1)); mat((X, Zf), (X, Zb), FY, TP, (1, 0)); mat((X, Zb), (-X, Zb), FY, TP, (0, -1)); mat((-X, Zb), (-X, Zf), FY, TP, (-1, 0))
    bam = lambda a, b, rad, **k: s.pole([a, b], rad, 'bamboo', 7, 3, **k)
    if L < 2:   # cane frame outside the mats
        for x, z in ((-X, Zf), (X, Zf), (X, Zb), (-X, Zb)): s.pole([(x, FY - .25, z), (x, TP + .12, z)], .062, 'pole', 8, 4)
        for x in (-.75, dr[0] - .04, dr[1] + .04): bam((x, FY - .06, Zf + .035), (x, TP + .05, Zf + .035), .032)
        for x in (-.63, .63): bam((x, FY - .06, Zb - .035), (x, TP + .05, Zb - .035), .032)
        for x in (-X - .035, X + .035): bam((x, FY - .06, -.2), (x, TP + .05, -.2), .032)
        for y in (FY + .06, FY + 1.02, TP - .05):
            for a, b in (((-X - .1, y, Zf + .06), (dr[0] - .04 if y < TP - .3 else X + .1, y, Zf + .06)), ((X + .06, y, Zf + .1), (X + .06, y, Zb - .1)), ((X + .1, y, Zb - .06), (-X - .1, y, Zb - .06)), ((-X - .06, y, Zb - .1), (-X - .06, y, Zf + .1))): bam(a, b, .026)
            if y < TP - .3: bam((dr[1] + .04, y, Zf + .06), (X + .1, y, Zf + .06), .026)
        if hi:
            for x, z in ((-X, Zf), (X, Zf), (X, Zb), (-X, Zb)): s.lash((x, FY + 1.02, z), (0, 1, 0), .066, .07); s.lash((x, TP - .05, z), (0, 1, 0), .064, .07)
    # door of planks on a cane frame, mat flap over the window
    s.shutter((dr[0] + .01, FY + .01, Zf + .012), (1, 0, 0), UP, dr[1] - dr[0] - .02, 1.93, TRIM, ledges=3, n=5); hi and s.nail((dr[1] - .10, FY + 1.0, Zf + .036), (0, 0, 1), .022, 'iron', 9)
    def flap(c, X_, out, w=.86, h=.74, ang=16):
        c, X_, out = np.array(c, float), unit(np.array(X_, float)), np.array(out, float); a = np.radians(ang); Yd = -UP * np.cos(a) + out * np.sin(a); o = c + UP * h + out * .07; Z = unit(np.cross(X_, -Yd)); Z = Z if Z @ out > 0 else -Z; P = np.array([[o - X_ * w / 2, o + X_ * w / 2], [o - X_ * w / 2 + Yd * h, o + X_ * w / 2 + Yd * h]]); uv = np.array([[(0, 0), (w / 1.9, 0)], [(0, h / 1.9), (w / 1.9, h / 1.9)]]) + .37
        for sg in (1, -1): q = Geo(); q.grid(P + Z * .006 * sg, uv, 'weave', N=np.broadcast_to(Z * sg, P.shape), C=np.full(3, .95), tag='mat'); orient(q); s.g += q
        if L < 2:
            P0 = np.array([[c - X_ * w / 2 + out * .02, c + X_ * w / 2 + out * .02], [c - X_ * w / 2 + UP * h + out * .02, c + X_ * w / 2 + UP * h + out * .02]]); q = Geo(); q.grid(P0, np.broadcast_to(R['dark'].uv(.5, .5), (2, 2, 2)), 'timber', N=np.broadcast_to(out, P0.shape)); orient(q); s.g += q
            for e in (0, 1): bam(tuple(o - X_ * (w / 2 + .05) + Yd * h * e + Z * .02), tuple(o + X_ * (w / 2 + .05) + Yd * h * e + Z * .02), .02)
            for e in (-1, 1): bam(tuple(o + X_ * e * w / 2 + Yd * (-.03) + Z * .02), tuple(o + X_ * e * w / 2 + Yd * (h + .03) + Z * .02), .018)
            bam(tuple(c - X_ * (w / 2 + .05) + out * .05), tuple(c + X_ * (w / 2 + .05) + out * .05), .022)
    flap((-1.32 + .25, FY + 1.05, Zf), (1, 0, 0), (0, 0, 1), .80, .70, 34); flap((X, FY + 1.05, -.95), (0, 0, -1), (1, 0, 0), ang=20); flap((-X, FY + 1.05, .55), (0, 0, 1), (-1, 0, 0)); flap((0, FY + 1.05, Zb), (-1, 0, 0), (0, 0, -1), ang=12)
    # hipped thatch: four slopes with rolled hips, the front one drawn out over the deck
    ov = .62; cz = (Zb + Zf) / 2; hx, hz = X + ov, (Zf - Zb) / 2 + ov; ye = TP + .10 - ov * tan; rid = hx - hz + .55; yr = ye + hz * tan
    s.thatch((0, ye, cz + hz), (0, yr, cz), (1, 0, 0), hx, n=8, fringe=2, taper=hx - rid, droop=.0); s.thatch((0, ye, cz - hz), (0, yr, cz), (1, 0, 0), hx, n=8, fringe=2, taper=hx - rid, droop=.0); s.thatch((hx, ye, cz), (rid, yr, cz), (0, 0, 1), hz, n=8, fringe=2, taper=hz - .02, droop=.0, seg=10); s.thatch((-hx, ye, cz), (-rid, yr, cz), (0, 0, 1), hz, n=8, fringe=2, taper=hz - .02, droop=.0, seg=10)
    for sg in (1, -1): s.lining((0, ye + .01, cz + sg * (hz - .03)), (0, yr - .04, cz), (1, 0, 0), hx - .04, 5, 3, taper=hx - .04 - rid); s.lining((sg * (hx - .03), ye + .01, cz), (sg * rid, yr - .04, cz), (0, 0, 1), hz - .04, 5, 2, taper=hz - .05)
    s.ridge((-rid - .16, yr + .07, cz), (rid + .16, yr + .07, cz), .15, 3)
    if L < 2:
        b = R['bundle']
        for sx in (-1, 1):
            for sz in (-1, 1): p = np.linspace(np.array([sx * (hx - .02), ye + .02, cz + sz * (hz - .02)]), np.array([sx * rid, yr + .06, cz]), 7 if hi else 3); pole(s.g, p + (r.normal(0, .012, p.shape) if hi else 0), np.linspace(.105, .085, len(p)) * (1 + (r.normal(0, .06, len(p)) if hi else 0)), 8 if hi else 4, b, 'thatch', r.random(), C=np.full(3, .93), tag='thatch', caps='a')
    # lean-to of canvas over the deck
    ro = R['canvas']; n = 10 if hi else 3; a = np.linspace(-1.75, 1.75, n + 1); t = np.linspace(0, 1, 5 if hi else 2); y0, y1, z0, z1 = ye + .22, ye - .10, cz + hz - .30, Zd + .25; P = np.stack([np.broadcast_to(a, (len(t), n + 1)), lerp(y0, y1, t)[:, None] - .10 * np.sin(np.pi * t)[:, None] * (1 - np.abs(a / 1.75)[None] ** 3) - .05 * t[:, None] * (1 - np.abs(a / 1.75)[None] ** 2), np.broadcast_to(lerp(z0, z1, t)[:, None], (len(t), n + 1))], -1)
    if L < 2:
        q = Geo(); q.grid(P, np.stack(np.broadcast_arrays((a / 2.56 + .5)[None], lerp(ro.v0, ro.v1, .18 + t * .42)[:, None]), -1), 'cloth', C=np.array([.80, .92, .88]), tag='cloth'); [p.__setitem__('N', p['N'] * np.sign(p['N'][:, 1].mean())) for p in q.p]; orient(q); s.g += q
        bam((-1.85, y1 - .02, z1), (1.85, y1 - .02, z1), .026)
        for x in (-1.75, 1.75): s.pole([(x, FY - .15, z1 - .30), (x, y1 - .0, z1 - .06)], .045, 'pole', 7, 4); hi and s.lash((x, y1 - .06, z1 - .07), (0, 1, 0), .047, .06)
    st = 6; s.steps((-1.05, FY, Zd), (0, 0, 1), (1, 0, 0), .95, st if L < 2 else 3, FY / (st + 1) if L < 2 else FY / 4, .25 if L < 2 else .43, row='plank_b'); rails(s, [(-.48, Zd - .08), (1.92, Zd - .08), (1.92, Zf + .12)], FY, posts=((-.48, Zd - .08), (.7, Zd - .08), (1.92, Zd - .08)), kind='bamboo', rr=.027)
    if L < 2: rails(s, [(-1.92, Zd - .08), (-1.92, Zf + .12)], FY, posts=((-1.92, Zd - .08), (-1.60, Zd - .08)), kind='bamboo', rr=.027)
    if L < 2:
        sack(s, (1.55, FY, 1.85), .19, .42, 30); coil(s, (.95, FY, 2.35), .16, turns=4, rr=.012); lantern(s, (-1.65, FY + 1.80, Zf + .22), 1., .06); crate(s, (1.52, FY, 2.38), .46, .28, .38, 8, row='plank_a')
        rn = np.random.default_rng(5); net_drape(s, [(1.95, FY + .95, 2.55), (1.98, FY + .88, 2.1), (1.95, FY + .95, 1.7)], (1.2, .85), rn, n=8, out=(1, 0, 0), swing=.06); floats(s, [(1.99, FY + .4, 2.4), (1.99, FY + .2, 2.05)])
    a_ = np.arctan2(FY / 7, .25); run = 1.75; LN = np.hypot(run, FY)
    B = [((0, FY / 2 - .25, .425), (3.96, FY + .5, 4.65)), ((0, FY + 1.05, -.2), (3.9, 2.15, 3.46))] + [((x, FY + .95, z1 - .2), (.12, 1.9, .12)) for x in (-1.75, 1.75)] + [((.72, FY + .46, Zd - .08), (2.45, .95, .10)), ((1.92, FY + .46, 2.1), (.10, .95, 1.2)), ((-1.92, FY + .46, 2.1), (.10, .95, 1.2))]; N = [col(i, c, z) for i, (c, z) in enumerate(B)]; n = len(N); m = (hz) / np.cos(pit)
    N += [col(n + i, (0, (ye + yr) / 2 + .05, cz + sg * hz / 2), (2 * hx - 1.0, .22, m), (1, 0, 0), sg * 43.) for i, sg in enumerate((1, -1))] + [col(n + 2, (-1.05, FY / 2 - .1 * np.cos(a_), Zd + run / 2 - .1 * np.sin(a_)), (.95, .20, LN + .06), (1, 0, 0), np.degrees(a_))]
    return s, N, [anchor('doorstep', (sum(dr) / 2, FY, Zf + .4)), anchor('lamp', (-1.65, FY + 1.40, Zf + .22))]

def main(which):
    for nme in which:
        R, M = load(nme == 'hut_b', nme == 'hut_a', True)
        t = M['timber']; t.color, t.normal, t.orm = shrink(t.color, 1024, 1024), shrink(t.normal, 1024, 1024), shrink(t.orm, 512, 512); t = M['cloth']; t.color, t.normal, t.orm = shrink(t.color, 512, 512), shrink(t.normal, 512, 512), shrink(t.orm, 256, 256)
        if nme == 'hut_b': r, c, n, o = sheets.cached('weave_sheet'); R.update(r); M['weave'] = Mat('weave', shrink(c, 512, 512), shrink(n, 512, 512), shrink(o, 256, 256))
        Q = [globals()[nme](L, R) for L in (0, 1, 2)]; S = [q[0] for q in Q]; bvh = occluder([S[0].g])
        for s in S: s.ao(bvh, rays=40, dist=2.0, strength=.85, lo=.12, falloff=.75, foot=(.7, .8))
        print(S[0].count()); print(nme, [s.g.tris for s in S], *[np.round(b, 2) for b in S[0].g.bounds()]); write_glb(str(ph.RAW / f'{nme}.glb'), [Node(f'{nme}_LOD{s.L}', s.g) for s in S] + Q[0][2] + Q[0][1], M)
if __name__ == '__main__': main(sys.argv[1:] or ['hut_a', 'hut_b'])
