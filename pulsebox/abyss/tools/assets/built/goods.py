# Small things that dress the houses and the market: crates, jars, tins, sacks, coils, lanterns, hanging nets
import numpy as np
from kit import *

def vlerp(ro, a): return lerp(ro.v0, ro.v1, a)
def turned(s, prof, row, c, seg=10, hard=None, col=(1, 1, 1), tile=.6, v=(.1, .9), axis=None, u0=None, mat='timber', sq=(1, 1, 1)):
    """lathe whose colour comes from one strip of the timber sheet"""
    q = Geo(); ro = s.R[row]; prof = np.asarray(prof, float); L = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; seg = seg if s.L == 0 else max(4, seg // 2); u = s.rng.random() if u0 is None else u0
    if s.L and len(prof) > 5: k = sorted({0, len(prof) // 3, 2 * len(prof) // 3, len(prof) - 1}); prof, L, hard = prof[k], L[k], None
    if isinstance(ro, Patch): f = lambda k, a, r, y: (lerp(ro.u0, ro.u1, .05 + .9 * (1 - np.abs(2 * a - 1))), lerp(ro.v0, ro.v1, .05 + .9 * L[k] / max(L[-1], 1e-6)) + 0 * a)
    else: f = lambda k, a, r, y: (u + L[k] / tile + 0 * a, vlerp(ro, v[0] + (v[1] - v[0]) * (1 - np.abs(2 * ((a * 2) % 1) - 1))))
    lathe(q, prof, seg, f, mat, hard=hard, C=np.asarray(col, float), tag='goods'); orient(q); q.move(scale=sq)
    if axis is not None: q.move(R=axis)
    q.move(c); s.g += q

def crate(s, c, w, h, d, ry=0., fill=None, row='plank_c', slats=3, tint=(1, 1, 1), bev=.002):
    """open slatted box, base centre at c"""
    q = Geo(); t = .014
    if s.L == 2: return
    sh = h / slats
    for i in range(slats):
        y = (i + .5) * sh; ww = sh - (.012 if s.hi else 0)
        for sg in (-1, 1):
            s.board((-w / 2, y, sg * d / 2), (w / 2, y, sg * d / 2), ww, t, (0, 0, sg), row, 1, bev, s.tint(.8, 1., tint), g=q, crook=.001, twist=.3, caps='ab' if s.hi else ''); s.board((sg * (w / 2 - t / 2), y, -d / 2 + t / 2), (sg * (w / 2 - t / 2), y, d / 2 - t / 2), ww, t, (sg, 0, 0), row, 1, bev, s.tint(.8, 1., tint), g=q, crook=.001, twist=.3, caps='', faces='tbs' if bev else 'tb')
    if s.hi and bev:
        for sx in (-1, 1):
            for sz in (-1, 1): s.board((sx * (w / 2 - .022), .0, sz * (d / 2 - .022)), (sx * (w / 2 - .022), h - .01, sz * (d / 2 - .022)), .03, .03, (0, 0, sz), row, 1, .002, s.tint(.7, .9), g=q)
    s.board((-w / 2 + t, .012, 0), (w / 2 - t, .012, 0), d - t, .012, UP, row, 1, 0, s.tint(.55, .7), g=q, faces='t', caps='')
    for p in q.p: p['tag'] = 'goods'
    M = rotm(UP, ry); q.move(c, M); s.g += q
    if fill: n0 = len(s.g.p); fill(); z = Geo(); z.p = s.g.p[n0:]; z.move(c, M)

def sack(s, c, r=.22, h=.42, ry=0., slump=.10, tied=True, col=(1, 1, 1)):
    q = Geo(); ro = s.R['hessian']; seg = 11 if s.hi else 5; t = np.array([0, .04, .16, .38, .62, .80, .90, .94, 1.0]) if s.hi else np.array([0, .16, .62, 1.]); rr = np.interp(t, [0, .04, .16, .38, .62, .80, .90, .94, 1.], [.72, .93, 1.05, 1.08, .98, .70, .24, .20, .34] if tied else [.72, .93, 1.05, 1.08, 1.0, .95, .92, .92, .9]) * r; a = np.linspace(0, 2 * np.pi, seg + 1); rng = s.rng; ph_ = rng.uniform(0, 6, 3)
    w = 1 + slump * .6 * np.sin(2 * a + ph_[0])[None] * np.sin(np.pi * t)[:, None] + .05 * np.sin(5 * a + ph_[1])[None] * sstep(.3, .9, t)[:, None]; P = np.stack([rr[:, None] * w * np.cos(a) + slump * .3 * r * t[:, None] ** 2, np.broadcast_to((t * h)[:, None], w.shape), rr[:, None] * w * np.sin(a)], -1); u = np.abs(np.linspace(-1, 1, seg + 1)); q.grid(P, ro.uv(np.broadcast_to(.03 + .94 * u, w.shape), np.broadcast_to(t[:, None], w.shape)), 'timber', C=s.tint(.8, 1., col), wrap_j=True, tag='goods')
    if not tied: fan(q, P[-1, :-1] - [0, .03, 0], UP, s.R['straw'].uv(.5 + .3 * np.cos(a[:-1]), .5 + .3 * np.sin(a[:-1])), 'timber', s.tint(.8, 1., col), 'goods')
    z = q.p[0]; mid = np.stack([P[..., 0].mean(1), P[..., 1].mean(1), P[..., 2].mean(1)], 1)[:, None]; o = P - mid; o[..., 1] = 0; flipn = np.sum(z['N'].reshape(P.shape)[1:-1] * o[1:-1], -1).mean() < 0
    if flipn: z['N'] *= -1
    orient(q)
    q.move(c, rotm(UP, ry)); s.g += q
    if tied and s.hi: s.rope(np.asarray(c, float) + rotm(UP, ry) @ np.zeros(3) + (np.stack([np.cos(a) * .22 * r + slump * .26 * r, 0 * a + h * .92, np.sin(a) * .22 * r], 1)[:-1]) @ rotm(UP, ry).T, .006, 4, True)

def jar(s, c, r=.05, h=.13, glass=(.55, .62, .56), k=6):
    turned(s, [(r * .98, 0), (r, h * .72), (r * .72, h * .86), (r * .78, h * .87)] if k < 8 else [(r * .94, 0), (r, h * .06), (r, h * .72), (r * .72, h * .86), (r * .78, h * .87)], 'white', c, k, None, np.asarray(glass)); turned(s, [(r * .80, h * .87), (r * .78, h * .985), (.001, h)], 'rust', c, k, [1], (.95, .85, .7))
def tin(s, c, r=.045, h=.11, col=(.7, .4, .3), row='white', k=7):
    """tin can: rolled rims, a painted body and a paper band round the middle"""
    if not s.hi: return turned(s, [(r, 0), (r, h), (r * .95, h - .002), (.001, h - .004)], row, c, k, [1, 2], col)
    n, b, u, col = 11, r * .985, .37, np.asarray(col, float); metal, paper = (.60, .585, .55), np.array([.86, .80, .66]) * (.9 + .1 * col); lo, hi = h * .26, h * .70
    turned(s, [(r, 0), (r * 1.03, .003), (r * 1.03, .007), (b, .010)], row, c, n, None, metal); turned(s, [(b, .010), (b, lo)], row, c, n, None, col, u0=u); turned(s, [(b, lo), (r * 1.004, lo + .001), (r * 1.004, hi - .001), (b, hi)], row, c, n, None, paper, u0=u); turned(s, [(b, hi), (b, h - .010)], row, c, n, None, col, u0=u)
    turned(s, [(b, h - .010), (r * 1.03, h - .007), (r * 1.03, h - .002), (r * .96, h - .001), (r * .93, h - .005), (.001, h - .005)], row, c, n, [3, 4], metal, u0=u); turned(s, [(r * 1.009, (lo + hi) / 2 - h * .055), (r * 1.009, (lo + hi) / 2 + h * .055)], row, c, n, None, col * .72, u0=u)
def bottle(s, c, r=.037, h=.27, col=(.20, .30, .18), k=6):
    """bottle with a paper label and a cork"""
    if not s.hi: return turned(s, [(r, 0), (r, h * .56), (r * .42, h * .74), (r * .40, h), (.001, h)], 'white', c, k, [3], col)
    n, u = 11, .61; turned(s, [(r * .90, 0), (r, h * .03), (r, h * .54), (r * .86, h * .62), (r * .46, h * .73), (r * .40, h * .80), (r * .40, h * .93), (r * .50, h * .935), (r * .50, h * .965), (r * .40, h * .97)], 'white', c, n, [6, 7, 8], col)
    turned(s, [(r * 1.012, h * .15), (r * 1.012, h * .43)], 'white', c, n, None, (.84, .78, .64), u0=u); turned(s, [(r * 1.022, h * .24), (r * 1.022, h * .33)], 'white', c, n, None, (.46, .24, .17), u0=u); turned(s, [(r * .36, h * .96), (r * .38, h * 1.02), (.001, h * 1.022)], 'white', c, n, [1], (.52, .37, .23), u0=u)
def coil(s, c, r=.16, n=5, turns=4, rr=.011, up=UP, ry=0.):
    if s.L == 2: return
    q = []; M = np.eye(3); u = unit(np.asarray(up, float)); X = unit(np.cross(u, [.2, .1, 1.])); Z = np.cross(X, u); N = int(11 * turns) if s.hi else 8
    for i in range(N): f = i / N; a = f * (turns if s.hi else 1) * 2 * np.pi; k = int(f * turns); q.append(np.asarray(c, float) + (X * np.cos(a) + Z * np.sin(a)) * (r * (1 - .10 * (k % 2)) + rr * .8 * np.sin(a * 1.7)) + u * ((rr * 1.7 * k if s.hi else rr * turns * .8) + rr))
    s.rope(np.array(q), rr if s.hi else rr * 2.2, 4, not s.hi)

def lantern(s, c, k=1., wire=.0):
    """hurricane lantern hanging from the point c (top of its handle). Returns the flame position"""
    c = np.asarray(c, float); I = 'iron'; b = c - UP * (.36 * k + wire); L = s.L
    if L == 2: turned(s, [(.03, .0), (.07, .04), (.06, .2), (.02, .28)], 'iron', tuple(b), 8, None, (.9, .8, .7)); return b + UP * .13 * k
    turned(s, np.array([(.001, 0), (.074, 0), (.078, .006), (.078, .030), (.060, .046), (.030, .052)]) * k, I, tuple(b), 10, [1, 3], (1.6, 1.3, 1.1)); turned(s, np.array([(.030, .052), (.046, .075), (.056, .110), (.050, .150), (.036, .182), (.034, .190)]) * k, 'white', tuple(b), 10, None, (.98, .90, .70)); turned(s, np.array([(.040, .186), (.052, .190), (.056, .200), (.040, .222), (.042, .236), (.050, .240), (.028, .262), (.001, .266)]) * k, I, tuple(b), 10, [2], (1.6, 1.3, 1.1))
    if s.hi:
        for sg in (1, -1): pole(s.g, spline(b + np.array([(sg * .070, .024, 0), (sg * .088, .05, 0), (sg * .088, .15, 0), (sg * .072, .205, 0), (sg * .044, .232, 0)]) * k, 6), .0052 * k, 4, s.R['iron_row'], 'timber', s.R['iron_row'].u0 + .01, tag='goods')
        for y in (.112,): a = np.linspace(0, 2 * np.pi, 11)[:-1]; r_ = np.interp(y, [.075, .11, .15], [.047, .0575, .0515]); pole(s.g, b + np.stack([np.cos(a) * r_, 0 * a + y, np.sin(a) * r_], 1) * k, .0020 * k, 3, s.R['iron_row'], 'timber', s.R['iron_row'].u0 + .01, closed=True, tag='goods')
        a = np.linspace(0, np.pi, 8); pole(s.g, b + np.stack([np.cos(a) * .078, .205 + np.sin(a) * .155, 0 * a], 1) * k, .0024 * k, 3, s.R['iron_row'], 'timber', s.R['iron_row'].u0 + .01, tag='goods')
        if wire: s.rope([c + UP * 0, c - UP * wire], .004, 4)
    return b + UP * .115 * k

def net_drape(s, pts_top, drop, rng, sag=.12, n=14, rows=None, col=(1, 1, 1), swing=.10, u0=0., out=(0, 0, 1), roll=.05, scale=1.):
    """net hanging from a line of points, gathered at the top, folds growing downwards. drop = (left, right) lengths"""
    p = spline(pts_top, n + 1) if s.L == 0 else spline(pts_top, 5 if s.L == 1 else 2); m = len(p) - 1; L = arclen(p); f = np.linspace(0, 1, m + 1); ro = s.R['net']; dr = lerp(drop[0], drop[1], f) * (1 + (.10 * np.sin(f * 17 + rng.uniform(0, 6)) if s.L == 0 else 0)); k = int(np.ceil(max(drop) / (.35 * scale))); out = np.asarray(out, float); q = Geo(); X = unit(p[-1] - p[0]); a0, a1 = rng.uniform(0, 6, 2)
    sub = 2 if s.L == 0 else 1
    for i in range(k):
        t = np.linspace(i, i + 1, sub + 1) / k; w = lambda t_: out * (swing * t_ ** .8 * np.sin(L * 9 + a0 + 1.5 * t_) + .5 * swing * t_ * np.sin(L * 21 + a1))[:, None] + X * (.05 * t_ * np.sin(L * 7 + a1))[:, None]
        P = np.stack([p - UP * (dr * t_)[:, None] + w(t_) for t_ in t], 0); v = np.linspace(0, 1, sub + 1); q.grid(P, np.stack(np.broadcast_arrays((u0 + L / scale * 1.25)[None], lerp(ro.v0, ro.v1, v)[:, None]), -1), 'cloth', C=np.asarray(col, float), tag='net')
    s.g += q
    if roll and s.L < 2: b = s.R['bunch']; pole(s.g, p + out * .0, np.interp(f, [0, .1, .5, .9, 1], [roll * .5, roll, roll * 1.25, roll, roll * .5]), 7 if s.hi else 4, b, 'cloth', rng.random(), squash=.8, C=np.asarray(col, float) * .9, tag='net', caps='ab' if s.hi else '')
    return p, dr
def floats(s, pts, r=.038, cols=((1., .52, .34), (.95, .90, .72), (.62, .75, .72))):
    for i, p in enumerate(pts):
        if s.L == 0: turned(s, [(.001, -r), (r * .6, -r * .8), (r * .97, -r * .3), (r * .97, r * .3), (r * .6, r * .8), (.001, r)], 'paint_a', tuple(p), 8, None, cols[i % len(cols)], v=(.2, .8))
        elif s.L == 1: turned(s, [(.001, -r), (r, 0), (.001, r)], 'white', tuple(p), 8, None, np.array(cols[i % len(cols)]) * .9)
