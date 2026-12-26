# village: small props for the beach and the docks, two detail levels each, all in one file
import numpy as np
from kit import *
from carpentry import *
from goods import *
import ph

WHITE, SEA, CORAL, SUN = (.95, .94, .91), (.50, .70, .68), (.90, .52, .42), (.95, .80, .48)

def mooring_post(s):
    s.pole([(0, -.6, 0), (.005, .10, 0), (.01, .55, .005), (.012, .98, .005), (.012, 1.06, .005)], np.array([.145, .142, .134, .130, .108]), 'pole', 14, 5, 'b', (.92, .9, .86), rough=.035)
    if s.hi:
        c = v3(.011, .93, .005); pole(s.g, c + np.array([[0, -.03, 0], [0, -.028, 0], [0, .028, 0], [0, .03, 0]]), [.128, .137, .136, .127], 14, s.R['iron_row'], 'timber', s.R['iron_row'].u0 + .01, C=np.full(3, .9)); t = np.linspace(0, 1, 62); a = t * 3.35 * 2 * np.pi; r = .150 + .006 * np.sin(a * 1.3)
        p = np.stack([r * np.cos(a) + .008, .56 + .105 * t + .010 * np.sin(a * .7), r * np.sin(a)], 1); tail = np.array([(.17, .55, -.10), (.20, .42, -.13), (.215, .22, -.15), (.24, .06, -.17), (.33, .016, -.20), (.47, .015, -.13), (.52, .015, .02)]); s.rope(spline(np.vstack([tail[::-1], p]), 76), .0155, 6)
    elif s.L == 1: a = np.linspace(0, 2 * np.pi, 9)[:-1]; pole(s.g, np.stack([.150 * np.cos(a), 0 * a + .61, .150 * np.sin(a)], 1), .035, 4, s.R['rope'], 'timber', closed=True)
def rope_coil(s):
    if s.L: a = np.linspace(0, 2 * np.pi, 13)[:-1]; pole(s.g, np.stack([.27 * np.cos(a), 0 * a + .055, .27 * np.sin(a)], 1), .062, 6, s.R['rope'], 'timber', closed=True, squash=.9); return
    q = []; n = 15 * 9; r = s.rng
    for i in range(n): f = i / n; a = f * 9 * 2 * np.pi; k = int(f * 9); lay = k // 3; q.append((( .33 - .034 * (k % 3) if lay % 2 == 0 else .262 + .034 * (k % 3)) * np.cos(a) + .006 * np.sin(a * 1.7), .017 + .030 * lay + .004 * np.sin(a * 2.3), (.33 - .034 * (k % 3) if lay % 2 == 0 else .262 + .034 * (k % 3)) * np.sin(a) + .006 * np.cos(a * 1.3)))
    q += [(.30, .080, .22), (.42, .05, .26), (.55, .018, .20), (.66, .017, .06), (.60, .017, -.10), (.70, .017, -.24)]; s.rope(spline(np.array(q), n + 20), .0165, 6)
def signpost(s):
    s.pole([(0, -.5, 0), (.01, .6, 0), (.0, 1.5, .01), (.012, 2.38, 0)], np.array([.062, .058, .054, .048]), 'pole', 9, 4, 'b', (.9, .88, .84))
    for y, deg, w, tint, row in ((2.06, 12, .92, WHITE, 'paint_a'), (1.76, 158, .84, SEA, 'paint_b'), (1.46, -28, .80, SUN, 'paint_a')):
        a = np.radians(deg); X = v3(np.cos(a), 0, -np.sin(a)); Z = np.cross(X, UP); h = .20; poly = [(-.20, -h / 2), (w - .17, -h / 2), (w - .03, 0), (w - .17, h / 2), (-.20, h / 2), (-.165, 0)]; ro = s.R[row]; u = s.rng.random(); o = UP * y + Z * .072; q = Geo()
        if s.L == 0: prism(q, poly, .026, o, X, UP, lambda p: np.stack([u + p[:, 0] / ro.tile, lerp(ro.v0, ro.v1, .5 - p[:, 1] / h * .98)], 1), Row(lerp(ro.v0, ro.v1, .9), ro.v1, .05, ro.tile), 'timber', .004, C=s.tint(.9, 1., tint))
        else:
            for sg in (1, -1): fan(q, o + Z * .013 * sg + np.outer(np.array(poly)[:5, 0], X) + np.outer(np.array(poly)[:5, 1], UP), Z * sg, np.stack([u + np.array(poly)[:5, 0] / ro.tile, lerp(ro.v0, ro.v1, .5 - np.array(poly)[:5, 1] / h)], 1), 'timber', s.tint(.85, .95, tint))
        s.g += q
        for dy in (-.05, .05): s.nail(o + Z * .013 + UP * dy + X * .01, Z, .008, 'rust', 6)
    s.lash((0, 1.26, 0), (0, 1, 0), .056, .05)
def net_rack(s):
    W = 1.55
    for x in (-W, W):
        for sg in (-1, 1): s.pole([(x + .02 * sg, -.15, sg * .72), (x + .02 * sg, 1.98, -sg * .10)], (.042, .034), 'pole', 7, 4, 'b')
        s.pole([(x, .55, -.60), (x, .55, .60)], .026, 'pole', 6, 2, 'ab'); s.lash((x, 1.80, 0), (1, .2, 0), .06, .07)
    s.pole([(-W - .28, 1.86, 0), (0, 1.80, .01), (W + .28, 1.86, 0)], .038, 'pole', 8, 3, 'ab')
    rn = np.random.default_rng(3); net_drape(s, [(-1.45, 1.86, .06), (-.7, 1.83, .06), (0, 1.80, .07), (.7, 1.83, .06), (1.45, 1.86, .06)], (1.45, 1.20), rn, n=16, swing=.10, roll=0); p, d = net_drape(s, [(-1.45, 1.86, -.05), (-.7, 1.83, -.05), (0, 1.80, -.05), (.7, 1.83, -.05), (1.45, 1.86, -.05)], (.90, 1.30), rn, n=14, out=(0, 0, -1), swing=.10, roll=.052)
    floats(s, [(-1.1, .62, .30), (-.35, .52, .22), (.55, .74, .26), (1.2, .80, .18), (-.8, 1.0, -.16), (.9, .60, -.24)])
def crab_pot(s):
    L_, W, H = .78, .46, .36; q = s.rng
    for x in (np.linspace(-L_ / 2, L_ / 2, 3) if s.L < 2 else ()):
        a = np.linspace(0, np.pi, 9 if s.hi else 4); s.pole(np.stack([0 * a + x, .02 + H * np.sin(a) ** .9, W / 2 * np.cos(a)], 1), .011, 'pole', 5, 9, 'ab'); s.board((x, .014, -W / 2 - .01), (x, .014, W / 2 + .01), .035, .024, UP, 'plank_b', 1, .002)
    for i in range(7 if s.hi else 3): z = lerp(-W / 2 + .03, W / 2 - .03, i / (6 if s.hi else 2)); s.board((-L_ / 2 - .02, .034, z), (L_ / 2 + .02, .034, z), .045 if s.hi else .16, .012, UP, 'plank_b', 1, .002 if s.hi else 0)
    n = 9 if s.hi else 5
    for i in range(n): a = lerp(.10, np.pi - .10, i / (n - 1)); c = v3(0, .02 + (H + .012) * np.sin(a) ** .9, (W / 2 + .010) * np.cos(a)); up = unit([0, np.sin(a), np.cos(a) * 1.2]); s.board(c - v3(L_ / 2 + .02, 0, 0), c + v3(L_ / 2 + .02, 0, 0), .036 if s.hi else .055, .010, up, 'plank_a', 1, .002 if s.hi else 0, caps='ab' if s.hi else '')
    ro = s.R['net']; a = np.linspace(0, np.pi, 9 if s.hi else 5)
    for sg in (-1, 1):   # knotted ends with a funnel
        k = 3 if s.hi else 1; P = np.array([[(sg * (L_ / 2 - .16 * t), .02 + lerp(H * np.sin(b) ** .9, .17 + .06 * np.sin(b), t), lerp(W / 2 * np.cos(b), .075 * np.cos(b), t)) for b in a] for t in np.linspace(0, 1, k + 1)]); uv = np.stack([P[..., 2] * 2.1 + .5, ro.v0 + (ro.v1 - ro.v0) * np.clip(P[..., 1] / .40, 0, 1)], -1); s.g.grid(P, uv, 'cloth', N=np.broadcast_to([sg * 1., 0, 0], P.shape), tag='net')
    if s.hi: s.rope(spline([(-.39, .30, .13), (-.52, .36, .10), (-.50, .20, .30), (-.36, .02, .42), (-.05, .012, .46), (.18, .012, .36)], 22), .007, 5); s.rope(spline([(-.39, .30, -.13), (-.50, .37, -.02), (-.52, .36, .10)], 8), .007, 5)
def fish(s, c, l, ry, tint):
    """split, sun-dried fish hanging by the tail"""
    g = s.g; pr = np.array([(0, .085), (.045, .050), (.095, .017), (.17, .030), (.36, .088), (.58, .112), (.79, .092), (.93, .050), (1., .010)]) if s.hi else np.array([(0, .08), (.10, .015), (.5, .115), (1., .02)]); n = len(pr); M = rotm(UP, ry); y = -pr[:, 0] * l; w = pr[:, 1] * l * 1.25; bow = .035 * np.sin(pr[:, 0] * 2.6) * l; c = np.asarray(c, float); p = s.R['white']
    for sg in (1, -1):
        P = np.stack([np.stack([-w, y, bow], 1), np.stack([0 * w, y, bow + .018 * l * sg * np.sin(np.pi * pr[:, 0])], 1), np.stack([w, y, bow], 1)], 1) @ M.T + c; C = np.stack([np.full(n, .72), np.full(n, .55), np.full(n, .72)], 1)[..., None] * np.asarray(tint) * lerp(1.12, .8, pr[:, 0])[:, None, None] * 1.25; q = Geo(); q.grid(P, p.uv(np.broadcast_to([[.1, .5, .9]], (n, 3)), np.broadcast_to(pr[:, :1], (n, 3))), 'timber', N=np.broadcast_to(M @ v3(0, 0, sg), P.shape), C=np.clip(C, 0, 1), tag='goods'); orient(q); g += q
def fish_rack(s):
    W = 1.35
    for x in (-W, W): s.pole([(x, -.2, -.30), (x, 1.92, -.26)], (.045, .038), 'pole', 7, 4, 'b'); s.pole([(x, -.2, .30), (x, 1.92, .26)], (.045, .038), 'pole', 7, 4, 'b'); s.pole([(x, 1.72, -.40), (x, 1.72, .40)], .03, 'pole', 6, 2, 'ab'); s.pole([(x, .35, -.40), (x, .35, .40)], .026, 'pole', 6, 2, 'ab')
    for z in (-.28, 0, .28): s.pole([(-W - .2, 1.775, z), (W + .2, 1.775 + s.rng.normal(0, .01), z)], .020, 'bamboo', 6, 5, 'ab')
    if s.hi: [s.lash((x, 1.74, z), (0, 1, .2), .04, .05) for x in (-W, W) for z in (-.27, .27)]
    r = s.rng
    for z in (-.28, 0, .28):
        for x in np.linspace(-1.12, 1.12, 7 if s.hi else 5):
            if r.random() < .16: continue
            l = r.uniform(.34, .48); fish(s, (x + r.normal(0, .03), 1.755, z), l, r.normal(0, 24) + (180 if r.random() < .5 else 0), (r.uniform(.72, .86), r.uniform(.56, .68), r.uniform(.36, .46)))
            s.hi and s.rope([(x, 1.80, z), (x, 1.745, z)], .004, 3)
def hammock(s):
    X = 1.72
    for sg in (-1, 1): s.pole([(sg * (X + .10), -.5, 0), (sg * (X - .02), 1.75, 0)], (.07, .058), 'pole', 9, 4, 'b'); s.lash((sg * X, 1.40, 0), (0, 1, 0), .066, .06)
    n, m = (16, 6) if s.hi else (6, 2); t = np.linspace(-1, 1, n + 1); w = np.linspace(-1, 1, m + 1); half = .40 * (1 - .55 * np.abs(t) ** 3.5); y = .66 + .50 * np.abs(t) ** 2.1; cup = .24 * (1 - .35 * np.abs(t)); P = np.stack([np.broadcast_to((t * 1.12)[:, None], (n + 1, m + 1)), y[:, None] + cup[:, None] * np.abs(w)[None] ** 2.2 + (.008 * np.sin(t * 25)[:, None] * w[None] if s.hi else 0), half[:, None] * w[None] * (1 - .12 * np.abs(w)[None])], -1); ro = s.R['canvas']; q = Geo()
    q.grid(P, np.stack(np.broadcast_arrays((.31 + w * .20)[None], lerp(ro.v0, ro.v1, .05 + (t + 1) * .40)[:, None]), -1), 'cloth', C=np.array([.86, .95, .93]), tag='cloth'); [p.__setitem__('N', p['N'] * np.sign(p['N'][:, 1].mean())) for p in q.p]; orient(q); s.g += q
    for sg in (-1, 1):
        e = P[-1 if sg > 0 else 0]; k = v3(sg * (X - .28), 1.305, 0); s.rope([k, v3(sg * (X - .06), 1.40, 0)], .011, 5)
        for p in (e if s.hi else e[[0, -1]]): s.rope([p, (p + k) / 2 - UP * .012, k], .0045, 3)
def campfire_logs(s):
    r = s.rng; n = 6
    for i in range(n): a = i / n * 2 * np.pi + r.normal(0, .12); d = v3(np.cos(a), 0, np.sin(a)); l = r.uniform(.42, .54); a0, a1 = d * l + UP * .036, d * .055 + UP * r.uniform(.20, .27); k = np.linspace(0, 1, 5 if s.hi else 2)[:, None]; pts = a0 + (a1 - a0) * k + r.normal(0, .006, (len(k), 3)) * np.sin(np.pi * k); rr = np.linspace(r.uniform(.040, .052), .030, len(pts)); ro = s.R['beam']; k = len(pts); sd = 8 if s.hi else 5; C = lerp(1., .16, sstep(.25, .85, np.linspace(0, 1, k)))[:, None, None] * np.ones((k, sd + 1, 3)) * [1, .97, .95]; pole(s.g, pts, rr, sd, ro, 'timber', r.random(), caps='ab' if s.hi else 'a', end=s.R['end'], C=C, rough=.05, rng=r)
    for i in range(4 if s.hi else 2): a = r.uniform(0, 6.28); d = v3(np.cos(a), 0, np.sin(a)); e = v3(-np.sin(a), 0, np.cos(a)); s.pole([d * .10 - e * .20 + UP * .024, d * .12 + e * .19 + UP * .03], (.026, .022), 'beam', 6, 3, 'ab', (.24, .23, .22))
    a = np.linspace(0, 2 * np.pi, 15 if s.hi else 8); R_ = np.array([.0005, .16, .30]); P = np.stack([(R_[:, None] * (1 + .12 * np.sin(3 * a) * (R_[:, None] > .1))) * np.cos(a), np.broadcast_to([[.030], [.018], [-.004]], (3, len(a))), (R_[:, None] * (1 + .12 * np.sin(3 * a) * (R_[:, None] > .1))) * np.sin(a)], -1); q = Geo(); q.grid(P, s.R['white'].uv(.5 + P[..., 0] * 1.2, .5 + P[..., 2] * 1.2), 'timber', C=np.array([.25, .24, .23])[None, None] * np.array([.12, .42, .95])[:, None, None] * np.ones(P.shape), tag='ash'); [p.__setitem__('N', p['N'] * np.sign(p['N'][:, 1].mean())) for p in q.p]; orient(q); s.g += q
def dock_ladder(s):
    H = 3.05
    for x in (-.25, .25): s.beam((x, -.0, 0), (x + s.rng.normal(0, .004), H, 0), .075, .055, (0, 0, 1), 'pole', 5, (.92, .90, .86))
    for i in range(9): y = .22 + i * .30; s.board((-.285, y, .0), (.285, y, .0), .085, .035, unit([0, 1, .08]), 'plank_b' if i % 3 else 'plank_a', 2, .007, s.tint(.82, 1.)); [s.nail((x, y + .018, .01), (0, 1, 0), .006, 'rust', 5) for x in (-.255, .255)]
    if s.L == 0:
        for x in (-.25, .25): s.lash((x, 2.92, 0), (0, 1, 0), .048, .06)
def pennants(s):
    n = 25 if s.hi else 9; f = np.linspace(-1, 1, n); y = lambda q: -.46 * (1 - q ** 2); r = s.rng; s.rope(np.stack([f * 3., y(f), 0 * f], 1), .0055, 4); cols = (CORAL, SUN, SEA, WHITE, (.62, .72, .80), (.80, .62, .46)); ro = s.R['canvas']
    for i in range(15):
        c = lerp(-.93, .93, i / 14); w, h = .115, r.uniform(.27, .31); a, b = c - w / 3, c + w / 3; tw = r.normal(0, .05); p0, p1 = v3(a * 3, y(a), 0), v3(b * 3, y(b), 0); u0 = (int(r.integers(4)) * 2 + 1) / 16 + .012; col = np.asarray(cols[i % 6]) * r.uniform(.88, 1.)
        if s.hi: m = (p0 * .72 + p1 * .28 - UP * h * .45 + v3(0, 0, tw)), (p0 * .28 + p1 * .72 - UP * h * .45 + v3(0, 0, tw * 1.3)); e = (p0 + p1) / 2 - UP * h + v3(0, 0, tw * 2.2); P = [p0, p1, m[0], m[1], e]; I = [[0, 2, 1], [1, 2, 3], [2, 4, 3]]; uv = [(0, 0), (1, 0), (.28, .45), (.72, .45), (.5, 1)]
        else: P = [p0, p1, (p0 + p1) / 2 - UP * h + v3(0, 0, tw * 2)]; I = [[0, 2, 1]]; uv = [(0, 0), (1, 0), (.5, 1)]
        uv = np.array(uv); s.g.add(P, (0, 0, 1), np.stack([u0 + uv[:, 0] * .038, lerp(ro.v0, ro.v1, .08 + .05 * (i % 7) + uv[:, 1] * .09)], 1), I, 'cloth', col, 'cloth')
def torch_post(s):
    s.pole([(0, -.45, 0), (.008, .6, 0), (-.004, 1.62, .004)], np.array([.030, .028, .025]), 'bamboo', 8, 3, '', (.95, .93, .9)); c = v3(-.004, 1.60, .004)
    turned(s, [(.026, -.06), (.045, .02), (.070, .13), (.076, .19)], 'straw', tuple(c), 10, None, (.85, .72, .52)); turned(s, [(.076, .185), (.081, .19), (.081, .21), (.070, .212)], 'rope', tuple(c), 10, [1, 2], (.9, .8, .65)); turned(s, [(.064, .10), (.064, .205), (.054, .255), (.026, .285), (.001, .290)], 'hessian', tuple(c), 9, None, (.20, .18, .17))
    s.lash(c - UP * .05, (0, 1, 0), .030, .06); s.lash(c - UP * .34, (0, 1, 0), .028, .04)
def oar_one(s, p, d, up, tint):
    d, up = unit(np.asarray(d, float)), unit(np.asarray(up, float)); p = np.asarray(p, float); L = 2.25; x = np.array([0, .02, .10, .14, .20, .70, 1.30, 1.62, 1.75]); r = np.array([.013, .0165, .0165, .019, .0215, .022, .020, .017, .015]); k = slice(None) if s.hi else [0, 4, 8]; s.pole(p + d * x[k][:, None], r[k], 'pole', 8, 2, 'a', (1., .95, .84), rough=.01, u0=s.rng.random())
    side = np.cross(up, d); t = np.linspace(0, 1, 8 if s.hi else 3); hw = np.interp(t, [0, .15, .35, .7, .95, 1], [.016, .026, .056, .072, .068, .060]); th = np.interp(t, [0, .3, 1], [.015, .009, .005]); ro = s.R['paint_a']; f = np.array([-1, -.4, 0, .4, 1]) if s.hi else np.array([-1, 1.])
    for sg in (1, -1): P = np.stack([p + np.outer(1.62 + t * (L - 1.62), d) + side * (hw * a)[:, None] + up * (sg * th * (1 - .75 * abs(a)))[:, None] for a in f], 1); q = Geo(); q.grid(P, np.stack(np.broadcast_arrays((.1 + t * .16)[:, None], lerp(ro.v0, ro.v1, .5 + .47 * f)[None]), -1), 'timber', N=np.broadcast_to(up * sg, P.shape), C=lerp(np.array([.9, .8, .66]), np.asarray(tint, float), sstep(.12, .3, t)[:, None, None]) * np.ones(P.shape), tag='goods'); orient(q); s.g += q
    if s.hi: pole(s.g, p + d * np.array([.68, .69, .87, .88])[:, None], [.0225, .0255, .0255, .0225], 8, s.R['iron_row'], 'timber', s.R['iron_row'].u0 + .02, C=np.array([.95, .72, .55]))
def oar_pair(s): oar_one(s, (-1.10, .024, -.10), (1, .0, .10), (0, 1, 0), SEA); oar_one(s, (-1.02, .062, .16), (1, -.012, -.15), (.02, 1, 0), WHITE)
def surf_float(s):
    for c, r, tint in (((0, .098, 0), .10, (.20, .47, .38)), ((.185, .068, .06), .068, (.30, .52, .54)), ((.05, .055, .175), .055, (.42, .50, .26))):
        c = np.array(c); q = Geo(); big = r > .08; n = (16 if big else 12) if s.hi else 8; t = np.linspace(0, np.pi, (11 if big else 8) if s.hi else 6); lathe(q, np.stack([np.maximum(np.sin(t), 1e-3) * r, -np.cos(t) * r], 1), n, lambda k, a, r_, y: (a, 0 * a), 'float', C=np.asarray(tint), tag='glass'); orient(q); q.move(c); s.g += q
        if s.hi:
            q = Geo(); lathe(q, [(.001, -.010), (.016, -.008), (.018, .002), (.010, .010), (.001, .012)], 8, lambda k, a, r_, y: (a, 0 * a), 'float', C=np.asarray(tint) * .7, tag='glass'); orient(q); q.move(c + UP * r * .98); s.g += q
            m = 4 if big else 3; a = np.linspace(0, 2 * np.pi, 14)[:-1]
            for k in range(m): M = rotm(unit([np.cos(k * np.pi / m), .0, np.sin(k * np.pi / m)]), 90); s.rope(c + (np.stack([np.cos(a), 0 * a, np.sin(a)], 1) * (r + .003)) @ M.T, .0036, 3, True)
            for h in ((-.55, .1, .68) if big else (.05, .66)): rr = np.sqrt(1 - h * h) * (r + .004); s.rope(c + np.stack([rr * np.cos(a), 0 * a + h * r, rr * np.sin(a)], 1), .0036, 3, True)
    if s.hi: s.rope(spline([(0, .20, 0), (.05, .22, .02), (.13, .15, .03), (.18, .14, .06), (.24, .06, .13), (.30, .008, .20), (.24, .008, .30), (.12, .008, .30)], 24), .006, 5)
NAMES = ['mooring_post', 'rope_coil', 'signpost', 'net_rack', 'crab_pot', 'fish_rack', 'hammock', 'campfire_logs', 'dock_ladder', 'pennants', 'torch_post', 'oar_pair', 'surf_float']

def main(out):
    R, M = load(False, False, True); M['float'] = Mat('float_glass', factor=(1, 1, 1, .72), mode='BLEND', rough=.07, metal=0.); t = M['timber']; t.color, t.normal, t.orm = shrink(t.color, 1024, 1024), shrink(t.normal, 1024, 1024), shrink(t.orm, 512, 512); N = []
    for i, n in enumerate(NAMES):
        S = []
        for L in (0, 1): s = Yard(R, L, 100 + i); globals()[n](s); S.append(s)
        bvh = occluder([S[0].g], 0. if n != 'pennants' else None)
        for s in S:
            keep = [p for p in s.g.p if p['tag'] == 'glass']; s.g.p = [p for p in s.g.p if p['tag'] != 'glass']; s.ao(bvh, rays=36, dist=.6, strength=.75 if n != 'pennants' else 0., lo=.15, falloff=.9, foot=(.8, .3) if n not in ('pennants', 'rope_coil', 'oar_pair', 'surf_float', 'campfire_logs') else (1., 1.)); s.g.p += keep; N.append(Node(f'{n}_LOD{s.L}', s.g))
        print(n, [s.g.tris for s in S], *[np.round(b, 2) for b in S[0].g.bounds()])
    N.append(anchor('torch_post_flame', (-.004, 1.90, .004))); write_glb(out, N, M)
if __name__ == '__main__': main(str(ph.RAW / 'village.glb'))
