# market: open-fronted trading post, 7 x 5 m. Low platform, shop under an iron lean-to roof, striped awning over the porch, counter, stocked shelves
import numpy as np
from kit import *
from carpentry import *
from goods import *
import ph

FY = .36; OCHRE, BLUE, CREAM = (1., .88, .66), (.60, .78, .82), (.97, .96, .93); CT = FY + 1.0; CZ = .52
roof_y = lambda z: 3.40 - (.62 - z) * .20

def build(L, R):
    s = Yard(R, L, 31); g = s.g; r = s.rng; hi = L == 0
    # ---- platform
    if L < 2:
        for z in (-2.35, 0, 2.38): s.beam((-3.52, FY - .09, z), (3.52, FY - .09, z), .14, .12, UP, 'beam', 2, s.tint(.6, .8))
        for z in (-2.35, 2.38):
            for x in (-3.3, -1.1, 1.1, 3.3): s.pole([(x, -.5, z), (x, FY - .14, z)], .10, 'pole', 8, 2, '', s.tint(.6, .8))
    if hi:
        x = -3.5
        while x < 3.49:   # boards run front to back
            w = min(r.uniform(.17, .20), 3.5 - x); cut = r.uniform(-.9, 1.2)
            for a, b in ((-2.48, cut - .002), (cut + .002, 2.52 + r.normal(0, .012))): s.board((x + w / 2, FY - .016, a), (x + w / 2, FY - .016, b), w - .005, .032, UP, 'floor', 2, .004, s.tint(.80, .98, (1, .98, .94)), faces='ts' if x < -3.45 or x + w > 3.45 else 't', caps='b' if b > 2 else '', crook=.002, twist=.4)
            x += w
        D = R['dark']; P = np.array([[[-3.45, FY - .031, z], [3.45, FY - .031, z]] for z in (-2.45, 2.44)]); g.grid(P, np.broadcast_to(D.uv(.5, .5), (2, 2, 2)), 'timber', N=np.broadcast_to(UP, P.shape), flip=True)
    else:
        n = 16 if L == 1 else 6
        for i in range(n): w = 7. / n; x = -3.5 + (i + .5) * w; plank(g, (x, FY - .016, -2.48), (x, FY - .016, 2.52), w, .032, UP, R['floor'], 'timber', 0, 1, r.random(), faces='tr' if i == n - 1 else ('tl' if i == 0 else 't'), caps='b', C=s.tint(.82, .95))
    for i in range(7 if hi else 3): w = 3.0 / (1 if True else 1); break
    for dz in (0, .155): s.board((-1.55, .165 + .0, 2.62 + dz), (1.55, .165, 2.62 + dz), .15, .04, UP, 'floor', 3, .006, s.tint(.84, 1.))
    if L < 2:
        for x in (-1.35, 0, 1.35): s.beam((x, .08, 2.50), (x, .08, 2.76), .09, .13, UP, 'beam', 1, s.tint(.6, .8))
    # ---- shop walls (boards lying flat, lapped) and posts
    def lapped(p0, p1, y0, y1, out, tint, top=None, vis='tb', sk_=0):
        sk = (0, 0)
        p0, p1, out = np.array([p0[0], 0, p0[1]], float), np.array([p1[0], 0, p1[1]], float), np.array([out[0], 0, out[1]], float); y = y0; e = .175 if L == 0 else (.35 if L == 1 else 1.2); n = int(np.ceil((y1 - y0) / e))
        for i in range(n):
            y = y0 + i * e; h = min(e, y1 - y); a, b = p0 + UP * (y + h / 2), p1 + UP * (y + h / 2); up = unit(out + UP * .085)
            if h < .04: continue
            if top is not None:   # cut back where the roof slopes down
                f = top(y + h / 2); a = p0 + (p1 - p0) * max(0, f[0]) + UP * (y + h / 2); b = p0 + (p1 - p0) * min(1, f[1]) + UP * (y + h / 2); sk = (-1 / .20 * sk_ if f[0] > 0 else 0, -1 / .20 * sk_ if f[1] < 1 else 0)
            if np.linalg.norm(b - a) < .06 or (b - a) @ (p1 - p0) < 0: continue
            row = 'paint_a' if r.random() < .6 else 'paint_b'
            if hi: u = r.random(); c = s.tint(.80, 1., tint); k = dict(u0=u, end=R['end'], C=c, tag='wall', skew=sk); plank(g, a + out * .008, b + out * .008, h + .018, .019, up, R[row], 'timber', .003, 3, faces='ts', caps='ab', **k); plank(g, a + out * .008, b + out * .008, h + .018, .019, up, R['plank_a'], 'timber', 0, 2, faces='b', caps='', **dict(k, C=s.tint(.8, 1.)))
            else: plank(g, a, b, h, .02, out, R[row], 'timber', 0, 1, r.random(), faces='t', caps='', C=s.tint(.72, .86, tint), skew=sk); plank(g, a, b, h, .02, out, R['plank_a'], 'timber', 0, 1, r.random(), faces='b', caps='', C=s.tint(.8, 1.), skew=sk)
    top = roof_y(-2.45) - .06; lapped((3.42, -2.45), (-3.42, -2.45), FY - .12, top, (0, -1), OCHRE)
    zc = lambda y: np.clip((y + .06 - 3.40) / .20 + .62, -2.45, .42)
    lapped((3.45, -2.45), (3.45, .42), FY - .12, roof_y(.42) - .06, (1, 0), OCHRE, top=lambda y: ((zc(y) + 2.45) / 2.87 * (y > top), 1.), sk_=1); lapped((-3.45, .42), (-3.45, -2.45), FY - .12, roof_y(.42) - .06, (-1, 0), OCHRE, top=lambda y: (0., 1 - (zc(y) + 2.45) / 2.87 * (y > top)), sk_=-1)
    if L < 2:
        for x in (-3.38, 3.38):
            for z in (-2.38, .36): s.beam((x, FY, z), (x, roof_y(z) - .08, z), .11, .11, (0, 0, 1), 'beam', 2)
        for x in (-1.1, 1.1): s.beam((x, FY, -2.39), (x, top, -2.39), .09, .09, (0, 0, 1), 'beam', 2)
        s.beam((-3.5, roof_y(.36) - .14, .36), (3.5, roof_y(.36) - .14, .36), .10, .16, UP, 'beam', 4); s.beam((-3.45, top - .02, -2.38), (3.45, top - .02, -2.38), .09, .11, UP, 'beam', 3)
        for x in np.linspace(-3.2, 3.2, 8 if hi else 4): s.beam((x, roof_y(.72) - .055, .72), (x, roof_y(-2.8) - .055, -2.8), .055, .09, (0, 1, -.2), 'beam', 2)
        for x, z in ((-3.462, .43), (3.462, .43), (-3.462, -2.46), (3.462, -2.46)): s.board((x, FY - .12, z), (x, roof_y(z) - .08, z), .12, .024, (np.sign(x), 0, 0), 'paint_a', 2, .004, s.tint(.85, 1., CREAM))
    # ---- iron roof
    x = -3.72; k = 0; D = unit([0, -.20, -1]); wd = .83 if L < 2 else 3.72
    while x < 3.70: s.corrugated((x, roof_y(.74) + .004 * (k % 2), .74), unit([1, r.normal(0, .003), 0]), D, wd + .05, 3.62 + r.uniform(-.04, .04), s.tint(.78, 1.), seg=1); x += wd; k += 1
    # ---- porch poles and awning
    PX = (-3.36, -1.15, 1.15, 3.36); ay = lambda t: 3.13 - .53 * t; az = lambda t: .56 + 2.02 * t
    if L < 2:
        for x in PX: s.pole([(x, FY - .02, 2.36), (x + r.normal(0, .015), ay(.90) - .045, 2.36)], (.052, .045), 'pole', 9, 5, ''); hi and s.lash((x, ay(.9) - .09, 2.36), (0, 1, .1), .046, .07)
        s.pole([(-3.62, ay(.90) - .055, 2.37), (3.62, ay(.90) - .055, 2.37)], .04, 'bamboo', 8, 7); s.pole([(-3.6, ay(.03) - .03, .62), (3.6, ay(.03) - .03, .62)], .03, 'bamboo', 7, 6)
        for x in PX: s.pole([(x, ay(.03) - .06, .60), (x, ay(.9) - .035, 2.37)], .026, 'bamboo', 7, 4)
    else:
        for x in PX[::3]: s.pole([(x, FY, 2.36), (x, ay(.9), 2.36)], .05, 'pole')
    ro = R['canvas']; n = 28 if hi else (8 if L == 1 else 2); m = 7 if hi else (3 if L == 1 else 1); X = np.linspace(-3.55, 3.55, n + 1); t = np.linspace(0, 1, m + 1); bay = 1 - np.abs(np.interp(X, [-3.55, -3.36, -2.25, -1.15, 0, 1.15, 2.25, 3.36, 3.55], [1, 1, 0, 1, 0, 1, 0, 1, 1])); sag = np.sin(np.pi * t)[:, None] ** .8 * (.045 + .075 * bay[None]) + (.03 * bay[None] * sstep(.6, 1, t)[:, None])
    P = np.stack([np.broadcast_to(X, (m + 1, n + 1)), ay(t)[:, None] - sag + (.006 * np.sin(X * 11)[None] if hi else 0), np.broadcast_to(az(t)[:, None], (m + 1, n + 1))], -1); V = .02 + t * .885; ed = .055 * (1 - bay)
    dv = np.array([.885 + .02, 1.]) if not hi else np.array([.905, .95, 1.]); drop = (dv - .905) / .095 * .20; sw = .03 * np.sin(X * 5.1 + .6) * 1 + .02 * np.sin(X * 13); Pv = np.stack([np.stack([X, P[-1, :, 1] - d * 1., P[-1, :, 2] + sw * d / .20 + .012 * (d > 0)], -1) for d in drop], 0)
    q = Geo(); uv = lambda v: np.stack(np.broadcast_arrays((X / 2.56 + .13)[None], lerp(ro.v0, ro.v1, v)[:, None]), -1); q.grid(P, uv(V), 'cloth', tag='cloth'); q.grid(Pv, uv(dv), 'cloth', tag='cloth')
    for p in q.p: p['N'] *= np.sign(p['N'][:, 1].mean() + .3 * p['N'][:, 2].mean())
    orient(q); g += q
    if hi: s.rope([(x, ay(1.0) + .004 - .045 * (1 - abs(((x + 3.36) % 2.21) / 1.105 - 1)) ** .8 * 0 - np.interp(x, X, sag[-1]), az(1.) + .004) for x in np.linspace(-3.55, 3.55, 16)], .007, 4)
    # ---- counter
    for a, b, f in (((-2.62, CZ), (1.62, CZ), 1),):
        x0, x1 = a[0], b[0]; n = 22 if hi else (8 if L == 1 else 2); w = (x1 - x0) / n
        for i in range(n): x = x0 + (i + .5) * w; s.board((x, FY + .005, CZ + .24), (x, CT - .05, CZ + .24), w - (.004 if hi else 0), .022, (0, 0, 1), 'paint_a' if r.random() < .5 else 'paint_b', 1, .003, s.tint(.80, 1., BLUE), faces='tb' if not hi else 'tbs', caps='', crook=.001, twist=.3)
        for i, (z, w) in enumerate(((CZ - .20, .235), (CZ + .045, .235), (CZ + .27, .20))): s.board((x0 - .10, CT - .02, z), (x1 + .10, CT - .02, z), w, .042, UP, 'plank_c', 5, .007, s.tint(.86, 1., (1, .97, .9)), crook=.001, twist=.1)
        if L < 2:
            for x in (x0 + .03, -1.2, .2, x1 - .03): s.beam((x, FY, CZ - .26), (x, CT - .045, CZ - .26), .07, .07, (0, 0, 1), 'beam', 1); s.beam((x, FY, CZ + .19), (x, CT - .045, CZ + .19), .07, .07, (0, 0, 1), 'beam', 1)
            for x, sg in ((x0, -1), (x1, 1)):
                for i in range(3): s.board((x + sg * .012, FY + .02, CZ - .20 + i * .18), (x + sg * .012, CT - .05, CZ - .20 + i * .18), .176, .022, (sg, 0, 0), 'paint_b', 1, .003, s.tint(.80, 1., BLUE), caps='')
            s.board((x0, FY + .42, CZ - .05), (x1, FY + .42, CZ - .05), .42, .022, UP, 'plank_b', 2, .003, s.tint(.6, .7))
            s.board((x0, FY + .06, CZ + .258), (x1, FY + .06, CZ + .258), .11, .02, (0, 0, 1), 'paint_b', 3, .004, s.tint(.85, 1., CREAM)); s.board((x0, CT - .10, CZ + .258), (x1, CT - .10, CZ + .258), .08, .02, (0, 0, 1), 'paint_b', 3, .004, s.tint(.85, 1., CREAM))
    # ---- shelves along the back and one side
    SY = (FY + .55, FY + 1.02, FY + 1.47, FY + 1.90)
    for y in SY:
        s.board((-3.25, y, -2.18), (3.25, y, -2.18), .36, .03, UP, 'plank_b', 4, .004, s.tint(.8, .95), crook=.004); s.board((3.18, y, -1.92), (3.18, y, -.55), .34, .03, UP, 'plank_b', 2, .004, s.tint(.8, .95)) if L < 2 else None
    if L < 2:
        for x in (-3.27, -1.12, 1.12, 3.0): s.beam((x, FY, -2.01), (x, SY[-1] + .16, -2.01), .06, .045, (0, 0, 1), 'beam', 2)
        s.beam((3.03, FY, -.56), (3.03, SY[-1] + .16, -.56), .06, .045, (1, 0, 0), 'beam', 2)
    if L == 0:
        T = ((.72, .30, .22), (.85, .72, .38), (.30, .45, .50), (.55, .60, .40), (.86, .84, .78), (.45, .28, .20))
        nc = 0
        for j, y in enumerate(SY):
            x = -3.05; y += .016
            while x < 2.85:
                if min(abs(x - q) for q in (-1.12, 1.12)) < .10: x += .12; continue
                k = r.random(); z = -2.18 + r.uniform(-.04, .05)
                if j == 0 and k < .55: w = r.uniform(.34, .5); crate(s, (x + w / 2, y, z), w, r.uniform(.2, .28), .30, r.normal(0, 4), row='plank_b', slats=2, bev=0); x += w + .06
                elif k < .25:
                    c = T[r.integers(6)]
                    for i in range(r.integers(2, 4)): tin(s, (x + .05, y, z + r.uniform(-.02, .04)), .042, .105, c); (r.random() < .2) and tin(s, (x + .05, y + .105, z), .042, .105, c); x += .095
                    x += .06
                elif k < .48:
                    for i in range(r.integers(2, 4)): jar(s, (x + .055, y, z + r.uniform(-.03, .05)), .05, r.uniform(.12, .17), (r.uniform(.45, .75), r.uniform(.45, .62), r.uniform(.28, .5))); x += .118
                    x += .05
                elif k < .66:
                    for i in range(r.integers(2, 5)): bottle(s, (x + .04, y, z + r.uniform(-.04, .05)), .036, r.uniform(.23, .29), ((.18, .28, .17), (.32, .20, .10), (.50, .58, .55))[r.integers(3)]); x += .088
                    x += .06
                elif k < .76 and nc < 2: coil(s, (x + .13, y, z), .11, turns=3, rr=.010); x += .30; nc += 1
                elif k < .92 and j < 3: w = r.uniform(.26, .36); s.board((x, y + .075, z), (x + w, y + .075, z), .22, .15, UP, 'paint_b', 1, .006, s.tint(.7, .95, T[r.integers(6)]), crook=0, twist=0); x += w + .07
                else: x += .24
        for z, y in ((-1.55, SY[1]), (-1.05, SY[1]), (-1.4, SY[2]), (-.9, SY[2])): crate(s, (3.18, y + .016, z), .28, .20, .36, r.normal(0, 3), row='plank_c', slats=2, bev=0)
        for z in (-1.7, -1.45, -1.2, -.95, -.75): jar(s, (3.18 + r.uniform(-.05, .05), SY[3] + .016, z), .055, .16, (r.uniform(.45, .75), .5, .35))
    elif L == 1:
        for y in SY:
            for x in np.arange(-2.8, 2.9, .62): w = r.uniform(.25, .45); h = r.uniform(.12, .26); plank(g, (x, y + h / 2, -2.18), (x + w, y + h / 2, -2.18), .24, h, UP, R['white'] if False else R['paint_b'], 'timber', 0, 1, r.random(), faces='ts', caps='ab', C=s.tint(.5, .9, ((.72, .30, .22), (.85, .72, .38), (.30, .45, .50), (.55, .60, .40))[r.integers(4)]))
    # ---- on and round the counter
    if L < 2:
        crate(s, (-2.12, CT, CZ + .02), .52, .15, .40, 4, row='plank_b', slats=1 if L else 2); crate(s, (-2.75, FY, 1.75), .62, .34, .46, 12, row='plank_c'); crate(s, (-2.70, FY + .345, 1.72), .52, .26, .40, -8, row='plank_a')
        for x, z, a in ((-3.05, 1.12, 20), (-2.55, 1.10, -30), (3.0, 1.95, 70)): sack(s, (x, FY, z), .20, .46, a, .12, x != -2.55)
        if hi:
            coil(s, (2.42, FY, 1.95), .20, turns=5, rr=.013)
            for i in range(4): jar(s, (-.95 + i * .13, CT + .001, CZ - .14 + .02 * (i % 2)), .05, .15, ((.72, .50, .30), (.70, .62, .35), (.60, .34, .26), (.62, .66, .50))[i], 10)
            for x, z in ((1.15, CZ - .1), (1.27, CZ - .16), (1.36, CZ - .06)): bottle(s, (x, CT + .001, z), .037, .26, (.20, .30, .19), 9)
            for i in range(7): turned(s, [(.001, -.075), (.055, -.060), (.082, 0), (.055, .062), (.001, .080)], 'hessian', (-2.29 + .16 * (i % 3) + r.normal(0, .01), CT + .10 + .10 * (i > 5), CZ - .07 + .15 * ((i // 3) % 2)), 8, None, (.72, .60, .48), axis=rotm((r.random(), 0, r.random()), 70))
            scale(s, (.42, CT, CZ))
    # ---- nets, floats, lanterns
    rn = np.random.default_rng(7); W_ = np.array([.92, 1., .95])
    p, d = net_drape(s, [(3.40, 2.60, 2.30), (3.42, 2.48, 1.60), (3.40, 2.62, .85)], (1.15, 1.45), rn, n=12, out=(1, 0, 0), swing=.09, col=W_)
    p2, d2 = net_drape(s, [(-3.36, ay(.9) - .12, 2.33), (-2.8, ay(.9) - .17, 2.31), (-2.25, ay(.9) - .12, 2.33)], (1.25, .55), rn, n=10, out=(0, 0, 1), swing=.07, col=W_)
    if L < 2: floats(s, [p[i] - UP * d[i] * f + np.array([.03, 0, 0]) for i, f in ((1, .45), (3, .75), (len(p) - 2, .55), (len(p) // 2, .28))]); floats(s, [p2[i] - UP * d2[i] * f + np.array([0, 0, .03]) for i, f in ((1, .6), (len(p2) // 2, .5))])
    F = []
    for x in (-1.72, 1.72):
        y = ay(.45) - .16; F.append(lantern(s, (x, y - .02, 1.45), 1.15, .10))
    if L < 2: s.pole([(-3.5, ay(.45) - .12, 1.45), (3.5, ay(.45) - .12, 1.45)], .022, 'bamboo', 7, 6)
    # ---- props of the sign on the roof edge
    if L < 2:
        for x in (-1.15, 1.15): s.beam((x, roof_y(.55) - .05, .62), (x, 4.12, .62), .06, .05, (0, 0, 1), 'beam', 1); s.beam((x, 4.00, .60), (x, roof_y(-.5) + .02, -.5), .05, .04, (0, 1, 1), 'beam', 1)
    return s, F

def scale(s, c):
    """old balance scale"""
    c = np.asarray(c, float); I = s.R['iron_row']; w = lambda p, r, k=6, **o: pole(s.g, np.asarray(p, float) + c, r, k, I, 'timber', I.u0 + .02, tag='goods', **o); s.board(c + [-.17, .018, 0], c + [.17, .018, 0], .15, .036, UP, 'plank_c', 1, .005, np.array([.8, .6, .45]))
    w([(0, .03, 0), (0, .06, 0), (0, .24, 0), (0, .27, 0)], [.022, .010, .008, .004], 8); w([(-.17, .235, 0), (-.09, .255, 0), (0, .25, 0), (.09, .245, 0), (.17, .215, 0)], [.004, .006, .007, .006, .004], 6)
    for sg, y in ((-1, .235), (1, .215)):
        for a in (0, 2.1, 4.2): w([(sg * .17, y, 0), (sg * .17 + .062 * np.cos(a), y - .13, .062 * np.sin(a))], .0014, 3)
        turned(s, [(.001, 0), (.045, .002), (.068, .012), (.072, .018), (.066, .016), (.001, .006)], 'rust', tuple(c + [sg * .17, y - .146, 0]), 12, [3], (1.2, .95, .62))

def sign(R):
    """blank painted board, origin in its centre, face to +Z"""
    s = Yard(R, 0, 5); w, h = 2.72, .58
    for i in range(3): s.board((-w / 2, (i - 1) * h / 3, 0), (w / 2, (i - 1) * h / 3, 0), h / 3 - .003, .026, (0, 0, 1), 'paint_a', 4, .003, s.tint(.92, 1., CREAM), crook=.001, twist=.2)
    for y in (-h / 2 - .02, h / 2 + .02): s.board((-w / 2 - .07, y, .012), (w / 2 + .07, y, .012), .085, .04, (0, 0, 1), 'paint_b', 3, .006, s.tint(.85, 1., BLUE), crook=.002, twist=.2)
    for x in (-w / 2 - .02, w / 2 + .02): s.board((x, -h / 2, .010), (x, h / 2, .010), .08, .038, (0, 0, 1), 'paint_b', 1, .006, s.tint(.85, 1., BLUE))
    for x in (-1.15, 1.15): s.beam((x, -h / 2, -.03), (x, h / 2, -.03), .07, .035, (0, 0, -1), 'beam', 1)
    apply_ao(s.g, bake_ao(s.g, occluder([s.g]), 32, .3, 1., .3), .8); return s.g

def collision():
    B = [((0, -.02, 0), (7.04, .76, 5.04)), ((0, 1.75, -2.30), (7.0, 2.8, .52)), ((-3.43, 1.75, -1.0), (.14, 2.8, 3.0)), ((3.28, 1.75, -1.25), (.44, 2.8, 1.75)), ((3.43, 1.75, -1.0), (.14, 2.8, 3.0)), ((-.5, FY + .5, CZ + .04), (4.5, 1.0, .72))] + [((x, 1.45, 2.36), (.13, 2.2, .13)) for x in (-3.36, -1.15, 1.15, 3.36)] + [((-2.72, FY + .3, 1.55), (.85, .62, 1.15)), ((3.42, 1.7, 1.55), (.10, 2.0, 1.5))]
    N = [col(i, c, z) for i, (c, z) in enumerate(B)]; n = len(N); a = np.degrees(np.arctan(.20)); N.append(col(n, (0, roof_y(-1.05) + .02, -1.05), (7.5, .10, 3.66), (1, 0, 0), -a)); b = np.degrees(np.arctan(.18 / .28)); ln = np.hypot(.36, .56); N.append(col(n + 1, (0, .18 - .10 * np.cos(np.radians(b)), 2.52 + .28 - .10 * np.sin(np.radians(b))), (3.1, .20, ln + .04), (1, 0, 0), b)); return N

def main(out):
    R, M = load(False, True, True); Q = [build(L, R) for L in (0, 1, 2)]; S = [q[0] for q in Q]; F = Q[0][1]; bvh = occluder([S[0].g])
    for s in S: s.ao(bvh, rays=44, dist=2.2, strength=.80, lo=.10, falloff=.75, foot=(.75, .5))
    sg = sign(R); print(S[0].count()); print('market', [s.g.tris for s in S], 'sign', sg.tris, *[np.round(b, 2) for b in S[0].g.bounds()])
    write_glb(out, [Node(f'market_LOD{s.L}', s.g) for s in S] + [Node('sign', t=(0, 3.86, .68), children=[Node('sign_mesh', sg)]), anchor('trader', (-.3, FY, -.55)), anchor('counter', (-.05, CT + .001, CZ + .12)), anchor('lamp_1', F[0]), anchor('lamp_2', F[1])] + collision(), M)
if __name__ == '__main__': main(str(ph.RAW / 'market.glb'))
