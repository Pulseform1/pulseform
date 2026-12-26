# Building parts for the houses: boards, plank walls with openings, poles, lashings, thatch courses, corrugated iron, doors, shutters, steps
import numpy as np
from kit import *
import sheets, ph

def load(thatch=True, iron=False, cloth=False, paint=None):
    """texture sheets and materials shared by the buildings"""
    R, c, n, o = sheets.cached('timber_sheet'); R = dict(R); M = {'timber': Mat('timber', c, n, o)}
    if thatch: r, c, n, o = sheets.cached('thatch_sheet'); R.update(r); M['thatch'] = Mat('thatch', c, n, o, mode='MASK', cutoff=.5, double=True)
    if iron: r, c, n, o = sheets.cached('iron_sheet', *([paint] if paint else [])); R.update(r); M['iron'] = Mat('iron', c, n, o, double=True)
    if cloth: r, c, n, o = sheets.cached('cloth_sheet'); R.update(r); M['cloth'] = Mat('cloth', c, n, o, mode='MASK', cutoff=.36, double=True)
    return R, M

class Yard:
    """collects geometry for one detail level"""
    def __init__(s, R, L, seed=1): s.R, s.L, s.g, s.rng = R, L, Geo(), np.random.default_rng(seed); s.hi = L == 0
    def tint(s, lo=.82, hi=1., c=(1, 1, 1)): k = s.rng.uniform(lo, hi); return np.asarray(c, float) * np.array([k, k * s.rng.uniform(.975, 1.0), k * s.rng.uniform(.94, 1.0)])
    def board(s, a, b, w, t, up, row='plank_a', seg=1, bev=.003, c=None, faces='tbslr', caps='ab', g=None, crook=.004, twist=1.2, **k):
        """one sawn board with small random warp; simple box faces below LOD0"""
        r = s.rng; g = s.g if g is None else g
        if s.hi: plank(g, a, b, w, t, up, s.R[row], 'timber', bev, seg, r.random(), flipv=r.random() < .5, bow=r.normal(0, crook), crook=r.normal(0, crook), twist=r.normal(0, twist), end=s.R['end'], C=s.tint() if c is None else np.asarray(c, float), faces=faces, caps=caps, rng=r, **{'tag': row, **k})
        else: r.random(3); plank(g, a, b, w, t, up, s.R[row], 'timber', 0, 1, r.random(), end=s.R['end'], C=s.tint() if c is None else np.asarray(c, float), faces=faces, caps=caps if s.L == 1 else '', **k)
    def beam(s, a, b, w, h, up=UP, row='beam', seg=2, c=None, **k): s.board(a, b, w, h, up, row, seg, .008, s.tint(.8, 1.) if c is None else c, crook=.006, **k)
    def pole(s, pts, r, row='pole', sides=8, n=5, caps='ab', c=None, rough=.05, bend=.012, u0=None, g=None):
        """round timber with a little wobble"""
        g = s.g if g is None else g; p = np.asarray(pts, float); q = s.rng
        if s.hi:
            if len(p) == 2 and n > 2: t = np.linspace(0, 1, n)[:, None]; L = np.linalg.norm(p[1] - p[0]); p = p[0] + (p[1] - p[0]) * t + q.normal(0, bend, (n, 3)) * np.minimum(1, L / 2) * np.r_[0, np.ones(n - 2), 0][:, None]
        else: sides, caps = (5 if s.L == 1 else 3), ''; q.random()
        rr = np.interp(np.linspace(0, 1, len(p)), np.linspace(0, 1, len(r)), r) if np.iterable(r) else np.full(len(p), r); pole(g, p, rr, sides, s.R[row], 'timber', q.random() if u0 is None else u0, caps=caps, end=s.R['end'], C=s.tint(.8, 1.) if c is None else np.asarray(c, float), rough=rough * .5 if s.hi else 0, rng=q, tag='pole', vrep=max(1, int(round(2 * np.pi * float(np.max(rr)) / (2.3 * s.R[row].h)))) if s.hi else 1)
    def rope(s, pts, r=.007, sides=5, closed=False, g=None, c=None):
        if s.L < 2: pole(s.g if g is None else g, pts, r, sides if s.hi else 3, s.R['rope'], 'timber', s.rng.random(), closed=closed, mirror=False, C=c, tag='rope')
    def lash(s, c, axis, r, w=.05, turns=2, k=7):
        """rope wound round a pole joint"""
        if not s.hi: return
        ax = unit(np.asarray(axis, float)); a = unit(np.cross(ax, [.3, .8, .5])); b = np.cross(ax, a); t = np.linspace(0, 2 * np.pi, k); ro = s.R['rope']; pr = []; d = w / turns
        for i in range(turns): x = -w / 2 + d * i; pr += [(x, 0), (x + d * .25, d * .42), (x + d * .75, d * .42)]
        pr.append((w / 2, 0)); pr = np.array(pr); P = np.asarray(c, float) + ax * pr[None, :, :1] + (np.cos(t)[:, None, None] * a + np.sin(t)[:, None, None] * b) * (r + .003 + pr[None, :, 1:]); rad = np.cos(t)[:, None, None] * a + np.sin(t)[:, None, None] * b; sl = np.tile([-.9, -.2, .2], turns); sl = np.r_[sl, .9]; N = unit(rad + ax * sl[None, :, None]); v = np.r_[np.tile([.0, .35, .65], turns), 1.]; g0 = len(s.g.p)
        s.g.grid(P, np.stack(np.broadcast_arrays((t * r * 1.3 / ro.tile * 1. + s.rng.random())[:, None], lerp(ro.v0, ro.v1, v)[None]), -1), 'timber', N=N, C=s.tint(.8, 1.), tag='lash'); q = Geo(); q.p = s.g.p[g0:]; orient(q)
    def nail(s, c, n, r=.006, patch='iron', k=5):
        if not s.hi: return
        n = unit(np.asarray(n, float)); a = unit(np.cross(n, [.3, .9, .4])); b = np.cross(n, a); t = np.arange(k) * 2 * np.pi / k; c = np.asarray(c, float); ring = c + (np.outer(np.cos(t), a) + np.outer(np.sin(t), b)) * r; p = s.R[patch]
        s.g.add(np.vstack([ring, c + n * r * .45]), unit(np.vstack([(ring - c) / r * .8 + n * .6, n])), p.uv(np.r_[.5 + .06 * np.cos(t), .5], np.r_[.5 + .1 * np.sin(t), .5]), [[k, i, (i + 1) % k] for i in range(k)], 'timber', np.r_[np.full(k, .7), 1.][:, None] * np.ones(3), 'nail')

    def wall(s, p0, p1, y0, y1, out, holes=(), rows=('plank_a', 'plank_b', 'plank_a', 'plank_c'), t=.022, wr=(.15, .215), seg=2, top=None, odd=(), jag=.018, c0=(1, 1, 1), g=None, caps=''):
        """upright boards from p0 to p1 (x, z). holes = (s0, s1, ya, yb) along the wall. top(s) = height of the upper edge. odd = (chance, row, tint) for salvaged boards"""
        r = s.rng; p0, p1 = np.array([p0[0], 0, p0[1]], float), np.array([p1[0], 0, p1[1]], float); L = np.linalg.norm(p1 - p0); d = (p1 - p0) / L; out = np.array([out[0], 0, out[1]], float); x = 0.; f = top or (lambda q: y1)
        if s.L == 2: wr = (.55, .75)
        cuts = sorted({h[0] for h in holes} | {h[1] for h in holes} | {L})
        while x < L - .01:
            w = min(r.uniform(*wr), L - x); nx = [q for q in cuts if q > x + .01][0]
            if x + w > nx - .07: w = nx - x
            a, b = x, x + w; m = (a + b) / 2; gap = r.uniform(.0005, .0032) if s.L == 0 else 0; spans = [(y0 + r.normal(0, jag) * .5, f(m) + (r.normal(0, jag) if top is None else 0))]
            for h in holes:
                if m > h[0] and m < h[1]: spans = [q for lo, hi_ in spans for q in ((lo, min(hi_, h[2])), (max(lo, h[3]), hi_)) if q[1] - q[0] > .05]
            row, c = rows[r.integers(len(rows))], s.tint(.8, 1., c0)
            for ch, rw, tn in odd:
                if r.random() < ch: row, c = rw, s.tint(.85, 1., tn)
            off = out * r.normal(0, .0025)
            for lo, hi_ in spans:
                A, B = p0 + d * m + UP * lo + off, p0 + d * m + UP * hi_ + off
                if s.L == 0: tk = t * r.uniform(.85, 1.1); u = r.random(); n = max(1, int(round((hi_ - lo) / 1.15))) if seg else 1; k = dict(u0=u, flipv=r.random() < .5, end=s.R['end'], C=c, rng=r); q = s.g if g is None else g; plank(q, A, B, w - gap, tk, out, s.R[row], 'timber', .003, n, faces='ts', caps=caps, bow=r.normal(0, .0025), crook=r.normal(0, .0025), twist=r.normal(0, .7), tag='wall', **k); plank(q, A, B, w - gap, tk, out, s.R[row], 'timber', 0, n, faces='b', caps='', tag='wall', **k)
                else: s.board(A, B, w, t, out, row, 1, 0, c, faces='tb', caps='', g=g)
            x += w

    def lapped(s, p0, p1, y0, y1, out, tint, cut=None, holes=(), inner=True, rows=('paint_a', 'paint_b'), e=(.175, .35, 1.2), shade=(.80, 1.)):
        """boards lying flat, each lapped over the one below. cut(y) -> (f0, f1, d0, d1): share of the wall kept at height y and how fast both ends move with y; holes = (s0, s1, ya, yb)"""
        r = s.rng; g = s.g; R = s.R; p0, p1, out = np.array([p0[0], 0, p0[1]], float), np.array([p1[0], 0, p1[1]], float), np.array([out[0], 0, out[1]], float); W = np.linalg.norm(p1 - p0); T = (p1 - p0) / W; e = e[s.L]; n = int(np.ceil((y1 - y0) / e - .02)); up = unit(out + UP * (.085 if s.hi else 0)); sy = np.sign(np.cross(up, T)[1])
        ys = [y0 + i * e for i in range(n)] + [y1]
        for i in range(n):
            y, h = ys[i], ys[i + 1] - ys[i]
            if h < .03: continue
            m = y + h / 2; f0, f1, d0, d1 = cut(m) if cut else (0, 1, 0, 0); spans = [(max(0, f0) * W, min(1, f1) * W, d0 * sy if f0 > 0 else 0, d1 * sy if f1 < 1 else 0)]
            for ho in holes:
                if y + h > ho[2] + .05 and y < ho[3] - .05: spans = [q for a, b, k0, k1 in spans for q in ((a, min(b, ho[0]), k0, 0), (max(a, ho[1]), b, 0, k1)) if q[1] - q[0] > .05]
            for a, b, k0, k1 in spans:
                if b - a < .06: continue
                A, B = p0 + T * a + UP * m, p0 + T * b + UP * m; row = rows[0] if r.random() < .6 else rows[1]; u = r.random(); k = dict(u0=u, end=R['end'], tag='wall', skew=(k0, k1)); sg = max(1, int(round((b - a) / 2.4)))
                if s.hi:
                    plank(g, A + out * .008, B + out * .008, h + .018, .019, up, R[row], 'timber', .003, sg, faces='ts', caps='ab' if k0 or k1 else '', C=s.tint(*shade, tint), **k)
                    if inner: plank(g, A + out * .008, B + out * .008, h + .018, .019, up, R['plank_a'], 'timber', 0, sg, faces='b', caps='', C=s.tint(.8, 1.), **k)
                else:
                    plank(g, A, B, h, .02, out, R[row], 'timber', 0, 1, faces='t', caps='', C=s.tint(shade[0] * .9, shade[1] * .86, tint), **k)
                    if inner: plank(g, A, B, h, .02, out, R['plank_a'], 'timber', 0, 1, faces='b', caps='', C=s.tint(.8, 1.), **k)
    def corrugated(s, o, across, down, w, l, c=(1, 1, 1), pitch=.076, amp=.0095, seg=2, sag=.01, row='roof_iron', mat='iron'):
        """one sheet of roofing: corner o, unit vectors across and down the slope"""
        r = s.rng; X, Y = unit(np.asarray(across, float)), unit(np.asarray(down, float)); Z = unit(np.cross(Y, X)); Z = Z if Z[1] > 0 else -Z; ro = s.R[row]; n = int(round(w / pitch)) * 4 if s.L == 0 else (3 if s.L == 1 else 1); x = np.linspace(0, w, n + 1); y = np.linspace(0, l, (seg if s.L == 0 else 1) + 1); h = np.cos(x / pitch * 2 * np.pi) * amp if s.L == 0 else 0 * x
        u0, v0 = r.random(2); sk = r.normal(0, .010); c = np.asarray(c, float) * (1 if s.L == 0 else .74); P = np.asarray(o, float) + X * x[None, :, None] + Y * y[:, None, None] + Z * (h[None, :] + (sag * -np.sin(np.pi * y / l) + r.normal(0, .004, len(y)))[:, None])[..., None] + Y * (sk * x / w)[None, :, None]
        dh = -np.sin(x / pitch * 2 * np.pi) * amp * 2 * np.pi / pitch if s.L == 0 else 0 * x; N = unit(Z[None] - X[None] * dh[:, None]); N = np.broadcast_to(N[None], P.shape); uv = np.stack(np.broadcast_arrays((u0 + x / 2.)[None, :], (v0 + y / 2.)[:, None]), -1); g0 = len(s.g.p); s.g.grid(P, uv, mat, N=N, C=s.tint(.85, 1., c), tag='iron'); q = Geo(); q.p = s.g.p[g0:]; orient(q)
        if s.L == 0:
            for yy in (.10, l - .08):
                for k in range(1, int(w / pitch), 4): s.nail(np.asarray(o, float) + X * k * pitch + Y * yy + Z * (amp + .001), Z, .009, 'rust')

    def thatch(s, eave, ridge, along, half, n=9, H=.56, lift=.065, seg=14, tint=(1, 1, 1), droop=.10, fringe=2, taper=0.):
        """courses of reed on one slope. eave, ridge = points on the centre line of the slope; along = unit vector of the eave; half = half length (at the eave)"""
        r = s.rng; e, t_ = np.asarray(eave, float), np.asarray(ridge, float); D = unit(t_ - e); L = np.linalg.norm(t_ - e); X = unit(np.asarray(along, float)); Z = unit(np.cross(X, D)); Z = Z if Z[1] > 0 else -Z
        if s.L: n, seg, H, fringe = (4, 4, L / 4 * 1.35, 1) if s.L == 1 else (4, 1, L / 4 * 1.3, 0)
        st = L / n; f = np.linspace(-1, 1, seg + 1); rows = [s.R['course0'], s.R['course1']]
        items = [(i * st, 0) for i in range(n)] + [(-.0 - .02 * k, k + 1) for k in range(fringe)]
        for k, (d, fr) in enumerate(items):
            ro = rows[k % 2]; hl = lerp(half, half - taper, min(1, d / L)); hu = lerp(half, half - taper, min(1, (d + H) / L)); j = lambda a: r.normal(0, a, seg + 1) if s.L == 0 else np.zeros(seg + 1); ed = np.exp(-((1 - np.abs(f)) * half / .16) ** 2) * (1 if s.L == 0 else 0); u = r.random() + (f + 1) / 2 * 2 * half / ro.tile
            low = e + D * (d - .07)[..., None] if np.ndim(d) else e + D * (d - .07); q = []
            if fr == 0: prof = [(H, .012, 0.), (H * .42, lift * .95, .56), (0., lift * .8, 1.)] if s.L < 2 else [(H, .012, 0.1), (0., lift * .8, 1.)]
            else: prof = [(.34, .05 - .03 * fr, .30), (.10, .045 - .03 * fr, .62), (-.05 + .02 * fr, -.09 - .02 * fr, 1.)]       # hanging fringe that closes the eave
            for a, b, v in prof: hx = lerp(hl, hu, a / H if H else 0); dn = (1 - a / H); q.append(low + X * (f * hx + j(.006))[:, None] + D * (a + j(.018) * dn)[:, None] + Z * (b + j(.010) * dn - ed * droop * (.35 + .65 * dn))[:, None])
            P = np.stack(q, 0); vv = np.array([lerp(ro.v0, ro.v1, v) for *_, v in prof]); N = np.broadcast_to(unit(Z + UP * .1), P.shape).copy(); N[-1] = unit(Z - D * .5); N = unit(N + X * (f * ed * .9)[None, :, None]); g0 = len(s.g.p); C = np.ones(P.shape) * s.tint(.86, 1., tint) * np.array([.72, .94, 1.] if fr == 0 and s.L < 2 else [.85, .97, .92] if s.L < 2 else [.75, 1.])[:, None, None]
            s.g.grid(P, np.stack(np.broadcast_arrays(u[None], vv[:, None]), -1), 'thatch', N=N, C=C, tag='thatch'); w = Geo(); w.p = s.g.p[g0:]; orient(w)
    def lining(s, eave, ridge, along, half, n=8, seg=6, taper=0.):
        """the underside of the thatch, in bands, facing down into the room"""
        if s.L == 2: n, seg = 1, 1
        elif s.L == 1: n, seg = 4, 2
        e, t_ = np.asarray(eave, float), np.asarray(ridge, float); X = unit(np.asarray(along, float)); D = t_ - e; f = np.linspace(-1, 1, seg + 1); Z = unit(np.cross(X, D)); Z = Z if Z[1] < 0 else -Z; q = Geo()
        for i in range(n): ro = s.R[f'course{i % 2}']; P = np.stack([e + D * a + X * f[:, None] * (half - taper * a) + Z * o for a, o in ((i / n, .0), ((i + 1) / n, .028 if s.hi else 0))], 0); q.grid(P, np.stack(np.broadcast_arrays((s.rng.random() + f * half / ro.tile)[None], lerp(ro.v0, ro.v1, np.array([.74, .12]))[:, None]), -1), 'thatch', N=np.broadcast_to(Z, P.shape), C=s.tint(.75, .9), tag='lining')
        orient(q); s.g += q
    def ridge(s, a, b, r=.15, sticks=5, tint=(.92, .92, .92)):
        """rolled bundle over the ridge with crossed sticks"""
        a, b = np.asarray(a, float), np.asarray(b, float); T = unit(b - a); S = unit(np.cross(UP, T)); n = 9 if s.hi else 2; k = 7 if s.hi else (4 if s.L == 1 else 2); t = np.linspace(0, 1, n); an = np.linspace(-.12, np.pi + .12, k + 1); rr = r * (1 + (s.rng.normal(0, .05, n) if s.hi else 0 * t)); P = a + (b - a) * t[:, None, None] + (S * np.cos(an)[:, None] * 1.25 + UP * np.sin(an)[:, None])[None] * rr[:, None, None]; N = np.broadcast_to(unit(S * np.cos(an)[:, None] + UP * np.sin(an)[:, None])[None], P.shape); ro = s.R['bundle']; L = np.linalg.norm(b - a); g0 = len(s.g.p)
        s.g.grid(P, np.stack(np.broadcast_arrays((t * L / ro.tile)[:, None], lerp(ro.v0, ro.v1, np.abs(np.linspace(-1, 1, k + 1)))[None]), -1), 'thatch', N=N, C=np.asarray(tint, float), tag='thatch'); q = Geo(); q.p = s.g.p[g0:]; orient(q)
        if s.L < 2:
            for x in np.linspace(.08, .92, sticks):
                c = a + (b - a) * x + UP * (r * .95)
                for sg in (1, -1): s.pole([c + S * sg * .50 - UP * .42 + T * .03 * sg, c - S * sg * .14 + UP * .13 + T * .03 * sg], (.018, .013), 'bamboo', 6, 2)
            if s.hi: s.rope([a + (b - a) * x + S * .155 * 1.3 + UP * .04 + UP * .004 * np.sin(9 * x) for x in np.linspace(.04, .96, 8)], .007); s.rope([a + (b - a) * x - S * .155 * 1.3 + UP * .04 for x in np.linspace(.04, .96, 8)], .007)

    def shutter(s, hinge, X, Y, w, h, tint, ledges=2, n=None, g=None, back=False, row=None):
        """plank leaf with ledges and strap hinges: corner `hinge`, X across, Y up; the good face looks along X x Y"""
        X, Y = unit(np.asarray(X, float)), unit(np.asarray(Y, float)); Z = np.cross(X, Y); o = np.asarray(hinge, float); n = n or max(2, int(round(w / .17))); wd = w / n; g = s.g if g is None else g
        if s.L == 2: s.board(o + X * w / 2, o + X * w / 2 + Y * h, w, .025, Z, row or 'paint_a', c=np.asarray(tint, float) * .9, faces='tb', caps='', g=g); return
        for i in range(n): c = o + X * (i + .5) * wd; s.board(c + Y * s.rng.normal(0, .004), c + Y * (h + s.rng.normal(0, .004)), wd - .004, .022, Z, row or ('paint_a' if s.rng.random() < .6 else 'paint_b'), 2 if h > 1.4 else 1, .003, s.tint(.84, 1., tint), crook=.0015, twist=.4, g=g)
        zs = -1 if not back else 1
        for k in range(ledges):
            y = lerp(.14, .86, k / max(1, ledges - 1)) * h; s.board(o + X * .03 + Y * y + Z * zs * .022, o + X * (w - .03) + Y * y + Z * zs * .022, .10, .022, Z * zs, row or 'paint_b', 1, .004, s.tint(.8, .95, tint), crook=0, twist=0, g=g)
            if s.hi:
                I = s.R['iron_row']; a = o + Y * y - Z * zs * .0125; plank(g, a - X * .015, a + X * min(.34, w * .62), .036, .004, -Z * zs, I, 'timber', .0012, 1, I.u0 + .01, fit=False, taper=.55, C=np.ones(3) * .9)
                for q in (.05, .5, .9): s_ = a + X * min(.34, w * .62) * q - Z * zs * .002; g0 = s.g; s.g = g; s.nail(s_, -Z * zs, .0065, 'rust', 6); s.g = g0
                pole(g, [a - X * .016 - Y * .03, a - X * .016 + Y * .03], .008, 6, I, 'timber', I.u0 + .02, caps='ab')
        return Z

    def frame(s, c, X, w, h, out, t=.10, d=.05, tint=(1, 1, 1), sill=True, row='paint_a'):
        """trim boards round an opening whose lower middle is c"""
        X, out = unit(np.asarray(X, float)), unit(np.asarray(out, float)); c = np.asarray(c, float)
        if s.L == 2: return
        for sg in (-1, 1): a = c + X * sg * (w / 2 + t / 2 - .012); s.board(a - UP * (.0 if not sill else .02), a + UP * (h + t * .9), t, d * .5, out, row, 1, .004, s.tint(.85, 1., tint))
        s.board(c + UP * (h + t / 2 - .012) - X * (w / 2 + t + .02) + out * .004, c + UP * (h + t / 2 - .012) + X * (w / 2 + t + .02) + out * .004, t, d * .5, out, row, 1, .004, s.tint(.85, 1., tint))
        if sill: s.board(c - UP * .012 - X * (w / 2 + t + .015) + out * .03, c - UP * .012 + X * (w / 2 + t + .015) + out * .03, d + .11, .03, UP, row, 1, .005, s.tint(.85, 1., tint))

    def steps(s, top, out, X, w, n, rise, run, row='floor', t=.04):
        """n loose treads on two side boards going down along `out` from the platform edge at `top`"""
        top, out, X = np.asarray(top, float), unit(np.asarray(out, float)), unit(np.asarray(X, float))
        a, b = top - UP * (rise * .85) + out * .01, top - UP * (rise * (n + 1) - .02) + out * (run * (n + .35))
        for sg in (-1, 1): s.beam(a + X * sg * (w / 2 - .07), b + X * sg * (w / 2 - .07), .05, .20, unit(np.cross(b - a, X)) * (1 if np.cross(b - a, X)[1] > 0 else -1), 'beam', 1)
        for i in range(n):
            c = top - UP * (rise * (i + 1) + t / 2) + out * (run * (i + .5) + .02)
            for k, dz in ((0, -run * .245), (1, run * .245)): s.board(c + out * dz - X * (w / 2 + s.rng.uniform(0, .03)), c + out * dz + X * (w / 2 + s.rng.uniform(0, .03)), run * .47, t, UP, row, 2, .006, s.tint(.84, 1.), crook=.003)

    def ao(s, bvh=None, ground=None, rays=44, dist=2.4, strength=.95, power=1., lo=.10, falloff=.8, extra=(), foot=(.62, .9)):
        """openness from the building itself; the sand is bright, so it only darkens the last bit above the ground (foot = factor, height)"""
        q = Geo(); q.p = [p for p in s.g.p if p['tag'] != 'thatch']; a = bake_ao(q, bvh or occluder([s.g, *extra], ground), rays, dist, power, lo, falloff=falloff, bias=.0015 if s.L == 0 else .055); a = [x * lerp(foot[0], 1, sstep(-.05, foot[1], p['P'][:, 1])) for x, p in zip(a, q.p)]; apply_ao(q, a, strength)
    def count(s):
        d = {}
        for p in s.g.p: d[p['tag'] or p['mat']] = d.get(p['tag'] or p['mat'], 0) + len(p['I'])
        return d
