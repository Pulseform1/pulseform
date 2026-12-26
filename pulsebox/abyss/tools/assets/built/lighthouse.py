# lighthouse: 24 m whitewashed stone tower with a faded red band, stone terrace with steps, iron gallery and glazed lantern room
import numpy as np
from kit import *
from carpentry import *
from goods import turned
import sheets, ph

DY = 1.44; TOP = 18.30; LAMP = 20.72; RED = (.74, .25, .195); BAND = (8.65, 11.95)
prof_r = lambda y: np.interp(y, [-1.4, DY, 3.2, 6, 10, 14, TOP], [2.86, 2.78, 2.62, 2.42, 2.19, 2.01, 1.88])

def drum(s, ys, rf, mat, row, seg, tint=None, u0=0., vmode='tile', shift=None, hard=None, inside=False, a0=0., a1=2 * np.pi, tag='stone'):
    """stretch of round wall: v follows height so that the courses stay level, u is snapped to whole repeats round the tower"""
    ro = s.R[row]; a = np.linspace(a0, a1, seg + 1); ys = np.asarray(ys, float); r = rf(ys) if callable(rf) else np.asarray(rf, float); P = np.stack([r[:, None] * np.sin(a), np.broadcast_to(ys[:, None], (len(ys), seg + 1)), r[:, None] * np.cos(a)], -1); per = 2 * np.pi * r.mean(); k = max(1, round(per / ro.tile)); dy = np.gradient(ys) if len(ys) > 1 else 1; dr = np.gradient(r)
    nn = unit(np.stack([dy, -dr], 1)); N = np.stack([nn[:, :1] * np.sin(a), np.broadcast_to(nn[:, 1:], (len(ys), seg + 1)), nn[:, :1] * np.cos(a)], -1) * (-1 if inside else 1); L = arclen(np.stack([r, ys, 0 * r], 1)) + ys[0]; C = np.ones(P.shape) if tint is None else tint(P, a)
    q = Geo(); q.grid(P, np.stack(np.broadcast_arrays((u0 + a / (2 * np.pi) * k)[None], (-L / ro.h)[:, None]), -1), mat, N=N, C=C, tag=tag); orient(q); s.g += q
def ring(s, pts, mat, row, seg, tint=(1, 1, 1), hard=True, tag='stone', a0=0., a1=2 * np.pi, k=None):
    """turned stone moulding: profile (r, y) from below to above with flat faces"""
    pts = np.asarray(pts, float); ro = s.R[row]; a = np.linspace(a0, a1, seg + 1); L = arclen(np.c_[pts, 0 * pts[:, 0]]); rep = k or max(1, round(2 * np.pi * pts[:, 0].max() / ro.tile)); q = Geo()
    for i in range(len(pts) - 1):
        p = pts[i:i + 2]; d = unit(p[1] - p[0]); n = np.array([d[1], -d[0]]); P = np.stack([p[:, :1] * np.sin(a), np.broadcast_to(p[:, 1:], (2, seg + 1)), p[:, :1] * np.cos(a)], -1); N = np.stack([n[0] * np.sin(a), np.full(seg + 1, n[1]), n[0] * np.cos(a)], -1)[None]; q.grid(P, np.stack(np.broadcast_arrays((a / (2 * np.pi) * rep)[None], (-L[i:i + 2] / ro.h + .13 * i)[:, None]), -1), mat, N=np.broadcast_to(N, P.shape), C=np.asarray(tint, float), tag=tag)
    orient(q); s.g += q
def block(s, a, b, w, t, up, tint=(1, 1, 1), bev=.02, mat='stone', row='stone', **k): plank(s.g, a, b, w, t, up, s.R[row], mat, bev if s.hi else 0, 1, s.rng.random(), fit=False, vshift=s.rng.random(), C=s.tint(.86, 1., tint), tag='stone', **k)

def build(L, R):
    s = Yard(R, L, 9); r = s.rng; hi = L == 0; seg = (40, 20, 10)[L]
    # ---- terrace: battered wall, coping, flagged top
    drum(s, [-1.3, .1, DY - .20] if L < 2 else [-1.3, DY], lambda y: np.interp(y, [-1.3, DY - .2], [4.30, 3.92]), 'stone', 'stone', seg, lambda P, a: lerp(np.array([.62, .66, .52]), np.ones(3), sstep(-.2, 1.1, P[..., 1])[..., None]))
    if L < 2: ring(s, [(3.92, DY - .20), (4.06, DY - .20), (4.08, DY - .16), (4.08, DY - .02), (4.05, DY)], 'stone', 'stone', seg, (1., 1., .98))
    a = np.linspace(0, 2 * np.pi, seg + 1); rr = np.array([4.05, 3.3, 2.7]) if hi else np.array([4.05, 2.7]); P = np.stack([rr[:, None] * np.sin(a), np.full((len(rr), seg + 1), DY), rr[:, None] * np.cos(a)], -1); q = Geo(); q.grid(P, P[..., [0, 2]] / 2., 'stone', N=np.broadcast_to(UP, P.shape), C=np.ones(P.shape) * [1., .99, .96], tag='stone'); orient(q); s.g += q
    # ---- steps with side walls
    n = 8; rise, run = DY / n, .30; z0 = 3.90; w = 2.0
    if L < 2:
        for i in range(n): y = DY - rise * i; block(s, (-w / 2, y - rise * .75 + .0, z0 + run * (i + .5) - .02), (w / 2, y - rise * .75, z0 + run * (i + .5) - .02), run + .05, rise * 1.5, UP, bev=.014, faces='tr' if L else 'trs', caps='')
    else: Q = np.array([[(-w / 2, DY, z0), (w / 2, DY, z0)], [(-w / 2, 0, z0 + n * run), (w / 2, 0, z0 + n * run)]]); g_ = Geo(); g_.grid(Q, Q[..., [0, 2]] / 2, 'stone', N=np.broadcast_to(unit([0, 1, .6]), Q.shape), C=np.full(Q.shape, .85)); orient(g_); s.g += g_
    ang = np.arctan2(rise, run)
    for sx in (-1, 1):
        x = sx * (w / 2 + .15); poly = [(3.55, -.8), (z0 + n * run + .25, -.8), (z0 + n * run + .25, .34), (z0 + n * run - .02, .34), (z0 + .12, DY + .22), (3.55, DY + .22)]; ro = R['stone']; q = Geo(); prism(q, poly, .30, (x, 0, 0), (0, 0, 1), (0, 1, 0), lambda p: np.stack([p[:, 0] / 2, -p[:, 1] / 2], 1), Row(0, .5, 1., 2.), 'stone', .018 if hi else 0, C=np.array([.92, .92, .88]), tag='stone'); s.g += q
        if hi: block(s, (x, DY + .235, 3.50), (x, DY + .235, z0 + .10), .36, .07, UP); block(s, (x, DY + .225, z0 + .08), (x, .365, z0 + n * run - .02), .36, .07, unit([0, 1, np.tan(ang) * 1.])); block(s, (x, .365, z0 + n * run - .06), (x, .365, z0 + n * run + .29), .38, .09, UP)
    # ---- tower in lifts of two metres; every lift turns the texture so that the pattern never lines up
    ys = [DY, 3.3, 5.2, 7.0, BAND[0], 10.3, BAND[1], 13.9, 15.9, TOP] if L < 2 else [DY, 5.2, BAND[0], BAND[1], TOP]; bump = np.array([r.uniform(0, 1) for _ in range(12)]); ph_ = r.uniform(0, 6.3, 6)
    for i in range(len(ys) - 1):
        y0, y1 = ys[i], ys[i + 1]; red = y0 >= BAND[0] - .01 and y1 <= BAND[1] + .01; k = r.uniform(.93, 1.)
        def tint(P, a, red=red, k=k):
            y = P[..., 1]; c = np.ones(P.shape) * k; damp = 1 - sstep(DY, DY + 2.6, y + .5 * np.sin(3 * a + ph_[0]) + .3 * np.sin(7 * a + ph_[1])); c = lerp(c, c * np.array([.68, .74, .56]), (.75 * damp)[..., None]); st = (.5 + .5 * np.sin(9 * a + ph_[2] + .6 * np.sin(4 * a + ph_[3]))) ** 3 * sstep(TOP - 5.2, TOP, y); c = lerp(c, c * np.array([.74, .60, .46]), (.55 * st)[..., None])
            if red: f = .5 + .5 * np.sin(5 * a + ph_[4] + y * 1.3); c = c * lerp(np.array(RED), np.array([.86, .44, .355]), (.40 * f)[..., None])
            return c
        m = (3 if hi else 2) if L < 2 else 2; drum(s, np.linspace(y0, y1, m), prof_r, 'masonry', 'masonry', seg, tint, u0=bump[i])
    if L < 2:
        for y, h, o in ((DY, .30, .10), (BAND[0], .16, .05), (BAND[1], .16, .05), (TOP - .62, .14, .05)): rr = prof_r(y); ring(s, [(rr - .05, y - (.0 if y == DY else h / 2)), (rr + o, y - (0 if y == DY else h / 2)), (rr + o, y + h * .4), (rr + o * .5, y + h * .52), (rr - .06, y + h * .56)], 'masonry', 'masonry', seg, (.94, .95, .90) if y != DY else (.72, .76, .62))
    # ---- cornice and gallery deck
    ring(s, [(1.82, TOP - .02), (1.95, TOP), (2.03, TOP + .12), (2.22, TOP + .16), (2.28, TOP + .30)] if L < 2 else [(1.88, TOP), (2.30, TOP + .30)], 'masonry', 'masonry', seg, (.86, .82, .74)); ring(s, [(2.2, TOP + .30), (2.72, TOP + .30), (2.74, TOP + .33), (2.74, TOP + .43), (2.70, TOP + .45), (1.2, TOP + .45)] if L < 2 else [(2.2, TOP + .30), (2.72, TOP + .30), (2.72, TOP + .45), (1.2, TOP + .45)], 'stone', 'stone', seg, (.85, .84, .80)); GY = TOP + .45
    if hi:
        for k in range(20): t = k / 20 * 2 * np.pi; d = v3(np.sin(t), 0, np.cos(t)); s.beam(d * 1.86 + UP * (TOP + .20), d * 2.60 + UP * (TOP + .24), .13, .16, UP, 'beam', 1, (.62, .60, .58), faces='brl', caps='b')
    I = R['iron_row']; iron = lambda p, rad, sides, c=(1, 1, 1), **k: pole(s.g, p, rad, sides, I, 'timber', I.u0 + .01, C=np.asarray(c, float), tag='iron', **k); dark = np.array([.95, .9, .88])
    m = 24 if hi else (12 if L == 1 else 0); t = np.arange(m) / max(m, 1) * 2 * np.pi; c_ = lambda rad, y: np.stack([rad * np.sin(t), 0 * t + y, rad * np.cos(t)], 1)
    if L < 2:
        for k in range(0, m, 1 if hi else 2): d = v3(np.sin(t[k]), 0, np.cos(t[k])); iron([d * 2.62 + UP * GY, d * 2.62 + UP * (GY + 1.08)], .019, 5 if hi else 3, dark); hi and turned(s, [(.001, 0), (.032, .02), (.036, .045), (.02, .075), (.001, .085)], 'iron', tuple(d * 2.62 + UP * (GY + 1.07)), 7)
        for y, rad in ((GY + 1.05, .022), (GY + .70, .013), (GY + .36, .013)): iron(c_(2.62, y), rad, 5 if hi else 3, dark, closed=True)
        if hi:
            t2 = (np.arange(72) + .5) / 72 * 2 * np.pi
            for q in t2: d = v3(np.sin(q), 0, np.cos(q)); iron([d * 2.62 + UP * (GY + .02), d * 2.62 + UP * (GY + 1.04)], .0085, 3, dark)
    else: Q = np.stack([np.stack([2.62 * np.sin(a), 0 * a + y, 2.62 * np.cos(a)], 1) for y in (GY + 1.05, GY + .98)]); q = Geo(); q.grid(Q, np.broadcast_to(R['iron'].uv(.5, .5), Q.shape[:2] + (2,)), 'timber', N=np.broadcast_to(np.stack([np.sin(a), 0 * a, np.cos(a)], 1), Q.shape)); orient(q); s.g += q
    # ---- lantern room
    sg = (20, 10, 8)[L]; M = 10 if L < 2 else 8; ring(s, [(1.40, GY), (1.46, GY), (1.46, GY + .10), (1.40, GY + .13), (1.38, GY + .86), (1.47, GY + .90), (1.47, GY + .98), (1.20, GY + .99)] if L < 2 else [(1.42, GY), (1.42, GY + .98)], 'masonry', 'masonry', sg, (.95, .95, .93)); g0, g1 = GY + .98, GY + 2.98; t = (np.arange(M) + .5) / M * 2 * np.pi; c_ = lambda rad, y: np.stack([rad * np.sin(t), 0 * t + y, rad * np.cos(t)], 1)
    if L < 2:
        for q in t: d = v3(np.sin(q), 0, np.cos(q)); iron([d * 1.36 + UP * (g0 - .02), d * 1.36 + UP * g1], .030 if hi else .035, 6 if hi else 3, (.95, .93, .9))
        for y, rad in ((g0 + .02, .034), (g0 + .68, .018), (g0 + 1.34, .018), (g1 - .02, .036)): iron(c_(1.36, y), rad, 5 if hi else 3, (.95, .93, .9), closed=True)
    else:
        for q in np.arange(6) / 6 * 2 * np.pi: d = v3(np.sin(q), 0, np.cos(q)); iron([d * 1.36 + UP * g0, d * 1.36 + UP * g1], .05, 3, (.7, .68, .65))
    a = np.r_[t, t[0] + 2 * np.pi]; Q = np.stack([np.stack([1.35 * np.sin(a), 0 * a + y, 1.35 * np.cos(a)], 1) for y in (g0, g1)]); i = np.arange(M)
    for k in i: q = Geo(); q.grid(Q[:, k:k + 2], np.zeros((2, 2, 2)), 'glass', N=np.broadcast_to(unit([np.sin((a[k] + a[k + 1]) / 2), 0, np.cos((a[k] + a[k + 1]) / 2)]), (2, 2, 3)), tag='glass'); orient(q); s.g += q
    # roof: ribbed iron cap with vent and lightning rod
    rp = np.array([(1.10, g1 - .02), (1.62, g1 - .06), (1.66, g1 - .02), (1.60, g1 + .05), (1.30, g1 + .34), (.92, g1 + .60), (.50, g1 + .82), (.24, g1 + .92), (.22, g1 + 1.02), (.30, g1 + 1.06), (.32, g1 + 1.20), (.22, g1 + 1.32), (.05, g1 + 1.40)]) if L < 2 else np.array([(1.66, g1 - .04), (.92, g1 + .60), (.24, g1 + 1.0), (.02, g1 + 1.4)]); ro = R['masonry']; q = Geo(); lathe(q, rp, sg, lambda k, a_, rad, y: (a_ * 2 + 0 * a_, 0 * a_ + y / 2.), 'masonry', C=np.array([.70, .27, .22]), hard=[1, 2, 7] if L < 2 else None, tag='roof'); orient(q); s.g += q
    if hi:
        for q in np.arange(M) / M * 2 * np.pi: d = v3(np.sin(q), 0, np.cos(q)); pole(s.g, d * rp[3:8, :1] + UP * (rp[3:8, 1:] + .012), .022, 4, Row(0, .1, .2, 4.), 'masonry', q, C=np.array([.60, .22, .18]), tag='roof')
    iron([(0, g1 + 1.36, 0), (0, g1 + 1.70, 0), (0, 24.0, 0)], [.028, .02, .006], 6 if L < 2 else 3, dark, caps='b'); L < 2 and turned(s, [(.001, 0), (.05, .02), (.07, .07), (.05, .12), (.001, .14)], 'iron', (0, g1 + 1.52, 0), 10)
    # ---- portal and door
    pz = 2.78
    if L < 2:
        for sx in (-1, 1): block(s, (sx * .80, DY, pz - .02), (sx * .80, DY + 2.30, pz - .02), .34, .46, (0, 0, 1), faces='tbslr')
        block(s, (-1.10, DY + 2.44, pz), (1.10, DY + 2.44, pz), .30, .54, (0, 0, 1)); ro = R['stone']; q = Geo(); prism(q, [(-1.18, 0), (1.18, 0), (1.18, .10), (0, .62), (-1.18, .10)], .62, (0, DY + 2.59, pz), (1, 0, 0), (0, 1, 0), lambda p: np.stack([p[:, 0] / 2, -p[:, 1] / 2], 1), Row(0, .35, .7, 2.), 'stone', .02 if hi else 0, C=np.array([.95, .94, .9]), tag='stone'); s.g += q
        s.shutter((-.62, DY + .02, pz + .10), (1, 0, 0), UP, 1.24, 2.26, (.64, .25, .20), ledges=3, n=6); s.board((-.66, DY + .015, pz + .1), (.66, DY + .015, pz + .1), .22, .05, UP, 'beam', 1)
        if hi: a_ = np.linspace(0, 2 * np.pi, 13)[:-1]; iron(np.stack([.42 + .055 * np.sin(a_), DY + 1.06 + .055 * np.cos(a_), pz + .135 + 0 * a_], 1), .008, 5, closed=True); s.nail((.42, DY + 1.12, pz + .115), (0, 0, 1), .026, 'iron', 8)
    else: plank(s.g, (0, DY, pz + .05), (0, DY + 2.5, pz + .05), 1.7, .1, (0, 0, 1), R['stone'], 'stone', 0, 1, 0, faces='tlr', caps='b', fit=False); plank(s.g, (0, DY, pz + .12), (0, DY + 2.2, pz + .12), 1.2, .02, (0, 0, 1), R['paint_b'], 'timber', 0, 1, 0, faces='t', caps='', C=np.array([.65, .28, .23]))
    # ---- windows, winding up with the stair
    for k, (y, deg) in enumerate(((4.9, 62), (7.35, 158), (9.9, 0), (12.9, 250), (15.6, 24), (6.2, 292))):
        q = np.radians(deg); d = v3(np.sin(q), 0, np.cos(q)); X = np.cross(UP, d); ww, hh = .52, .92; c = d * (prof_r(y) - .008) + UP * y; tl = unit(UP - d * ((prof_r(y) - prof_r(y + 1)))); D = unit(np.cross(X, tl)); D = D if D @ d > 0 else -D
        if L == 2: plank(s.g, c + D * .03, c + D * .03 + tl * hh, ww, .02, D, R['iron_row'], 'timber', 0, 1, R['iron_row'].u0, faces='t', caps='', fit=False, C=np.full(3, .3)); continue
        P = np.array([[c - X * ww / 2 + D * .035, c + X * ww / 2 + D * .035], [c - X * ww / 2 + D * .035 + tl * hh, c + X * ww / 2 + D * .035 + tl * hh]]); g_ = Geo(); g_.grid(P, np.broadcast_to(R['dark'].uv(.5, .5), (2, 2, 2)), 'timber', N=np.broadcast_to(D, P.shape), tag='pane'); orient(g_); s.g += g_
        for sx in (-1, 1): block(s, c + X * sx * (ww / 2 + .08) + D * .02, c + X * sx * (ww / 2 + .08) + tl * (hh + .02) + D * .02, .17, .20, D, (1.0, 1.0, .96), .014, 'masonry', 'masonry', caps='')
        block(s, c - X * (ww / 2 + .24) + tl * (hh + .10) + D * .03, c + X * (ww / 2 + .24) + tl * (hh + .10) + D * .03, .19, .24, D, (1, 1, .97), .014, 'masonry', 'masonry'); block(s, c - X * (ww / 2 + .24) - tl * .05 + D * .06, c + X * (ww / 2 + .24) - tl * .05 + D * .06, .10, .30, D, (.95, .94, .88), .014, 'stone', 'stone')
        if hi: s.board(c + D * .05, c + tl * hh + D * .05, .032, .03, D, 'paint_a', 1, .004, (.95, .95, .92), faces='ts', caps=''); [s.board(c - X * ww / 2 + tl * hh * f + D * .05, c + X * ww / 2 + tl * hh * f + D * .05, .032, .03, D, 'paint_a', 1, .004, (.95, .95, .92), faces='ts', caps='') for f in (.02, .5, .98)]
    if hi:   # lightning strap
        q = np.radians(200); y = np.linspace(DY + .2, TOP + .1, 14); d = v3(np.sin(q), 0, np.cos(q)); iron(d * (prof_r(y) + .018)[:, None] + UP * y[:, None], .010, 3)
    return s

def lens(R):
    """drum lens with four bull's-eyes in a brass frame, centre at the origin, turns about y"""
    g = Geo(); s = Yard(R, 0, 3); s.g = g; b = lambda p, rad, k=5, **o: pole(g, p, rad, k, R['rust_row'], 'timber', R['rust_row'].u0 + .02, C=np.array([1., .85, .55]), tag='brass', **o)
    pr = [(.36, -.62)]
    for i in range(8): y = -.60 + i * .150; rr = .44 + .09 * (1 - abs(i - 3.5) / 4.); pr += [(rr - .03, y), (rr + .034, y + .070), (rr - .03, y + .140)]
    pr.append((.36, .62)); lathe(g, pr, 20, lambda k, a, r, y: (a, 0 * a), 'lens', hard=[i for i in range(1, len(pr) - 1) if (i - 1) % 3 != 1], tag='lens')
    for k in range(4):
        q = k * np.pi / 2; d = v3(np.sin(q), 0, np.cos(q)); o = Geo(); lathe(o, [(.30, 0), (.27, .035), (.235, .025), (.21, .055), (.165, .045), (.14, .070), (.09, .085), (.001, .092)], 12, lambda k_, a, r, y: (a, 0 * a), 'lens', tag='lens'); o.move(R=np.stack([np.cross(d, UP), d, UP], 1)); orient(o); o.move(d * .50); g += o; a = np.linspace(0, 2 * np.pi, 15)[:-1]; b(d * .515 + np.outer(np.cos(a), np.cross(d, UP)) * .31 + np.outer(np.sin(a), UP) * .31, .016, 4, closed=True)
        e = v3(np.sin(q + np.pi / 4), 0, np.cos(q + np.pi / 4)); b([e * .43 - UP * .66, e * .575 - UP * .15, e * .575 + UP * .15, e * .43 + UP * .66], .014, 5)
    a = np.linspace(0, 2 * np.pi, 19)[:-1]
    for y, rr in ((-.65, .47), (.65, .47)): b(np.stack([rr * np.sin(a), 0 * a + y, rr * np.cos(a)], 1), .024, 5, closed=True)
    turned(s, [(.001, -1.02), (.30, -1.02), (.30, -.96), (.12, -.90), (.12, -.74), (.42, -.70), (.44, -.65), (.001, -.65)], 'rust', (0, 0, 0), 16, [1, 2, 5, 6], (.9, .75, .5)); turned(s, [(.44, .65), (.40, .70), (.16, .78), (.001, .80)], 'rust', (0, 0, 0), 16, None, (.9, .75, .5)); q = Geo(); q.p = [p for p in g.p if p['mat'] == 'lens']; orient(q); return g

def collision():
    N = []; k = 0
    for i in range(6): a = i * 30.; N.append(col(k, (0, DY / 2 - .4, 0), (2 * 4.05 * np.sin(np.radians(15)) * 1.02, DY + .8, 2 * 4.05 * np.cos(np.radians(15))), UP, a)); k += 1
    for i in range(4): N.append(col(k, (0, 4.4, 0), (2 * 2.72 * np.sin(np.radians(22.5)), 6., 2 * 2.72 * np.cos(np.radians(22.5))), UP, i * 45.)); k += 1
    N.append(col(k, (0, 13., 0), (3.3, 11.4, 3.3))); N.append(col(k + 1, (0, TOP + .22, 0), (4.6, .46, 4.6))); N.append(col(k + 2, (0, 20.7, 0), (2.3, 4., 2.3))); k += 3
    ln = np.hypot(2.4, DY); an = np.degrees(np.arctan2(DY, 2.4)); N.append(col(k, (0, DY / 2 - .10 * np.cos(np.radians(an)), 3.90 + 1.2 - .10 * np.sin(np.radians(an))), (2.0, .20, ln + .05), (1, 0, 0), an)); k += 1
    for sx in (-1, 1): N.append(col(k, (sx * 1.15, DY / 2 + .10, 4.45), (.30, DY + .24, 1.5))); N.append(col(k + 1, (sx * 1.15, .25, 5.85), (.30, .9, 1.5))); k += 2
    N.append(col(k, (0, DY + 1.3, 2.75), (2.2, 2.6, .5))); return N

def main(out):
    R, M = load(False); t = M['timber']; t.color, t.normal, t.orm = shrink(t.color, 1024, 512), shrink(t.normal, 1024, 512), shrink(t.orm, 512, 256); r, c, n, o = sheets.cached('masonry_sheet'); R.update(r); M['masonry'] = Mat('masonry', c, n, o); r, c, n, o = sheets.cached('stone_sheet'); R.update(r); M['stone'] = Mat('stone', c, n, o)
    M['glass'] = Mat('glass', factor=(.62, .74, .74, .20), mode='BLEND', rough=.06, metal=0., double=True); M['lens'] = Mat('lens', factor=(.80, .90, .84, 1.), rough=.10, metal=.0)
    S = [build(L, R) for L in (0, 1, 2)]; lamp = lens(R); bvh = occluder([S[0].g])
    for s in S:
        g = s.g; keep = [p for p in g.p if p['tag'] == 'glass']; g.p = [p for p in g.p if p['tag'] != 'glass']; s.ao(bvh, rays=40, dist=2.0, strength=.85, lo=.15, falloff=.8, foot=(.7, .6)); g.p += keep
    print(S[0].count()); print('tower', [s.g.tris for s in S], 'lamp', lamp.tris, *[np.round(b, 2) for b in S[0].g.bounds()])
    write_glb(out, [Node(f'tower_LOD{s.L}', s.g) for s in S] + [Node('lamp', t=(0, LAMP, 0), children=[Node('lamp_mesh', lamp)]), anchor('light', (0, LAMP, 0))] + collision(), M)
if __name__ == '__main__': main(str(ph.RAW / 'lighthouse.glb'))
