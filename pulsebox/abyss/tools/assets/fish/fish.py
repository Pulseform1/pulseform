"""Parametric fish: outline curves + widths + head features + fins -> three detail levels and one painted atlas.

Body coordinates used by the species files: s = distance behind the snout (0 snout, 1 tail tip), y = height, both in body lengths.
World: +Z nose, +Y up, +X the fish's left side; z = 0.5 - s. The body strip of the atlas has u from snout to tail and v from the
middle of the back (0) to the middle of the belly (1); both sides share it. Fin patches have u from the first ray to the last and
v from the fin base to its edge. The parameters are explained at DEFAULTS and fin() at the end of the file.
"""
import types
import numpy as np
from core import *

HAIR = 1e-6
FLIP = np.array([-1., 1, 1])


def half_outline(top, bot, nose=(0, 0), n=3000):
    """Upper and lower outline as functions of s, from one spline that runs round the snout."""
    c = spline([tuple(p) for p in reversed(bot)] + [tuple(nose)] + [tuple(p) for p in top], n)
    k = int(np.argmin(c[:, 0]))
    c[:, 0] -= c[k, 0]
    f = lambda q: (np.maximum.accumulate(q[:, 0]) + np.arange(len(q)) * 1e-9, q[:, 1])
    (su, yu), (sl, yl) = f(c[k:]), f(c[:k + 1][::-1])
    return (lambda s: np.interp(s, su, yu)), (lambda s: np.interp(s, sl, yl))


class Fish:
    def __init__(self, sp):
        self.sp = sp = dict(DEFAULTS, **sp)
        self.end = sp['end']
        yo = sp['y0'] = (max(p[1] for p in sp['top']) + min(p[1] for p in sp['bot'])) / 2 if sp['y0'] is None else sp['y0']
        self.sh = lambda pts: [(p[0], p[1] - yo) for p in pts]            # species heights -> model heights
        self.top, self.bot = half_outline(self.sh(sp['top']), self.sh(sp['bot']), (sp['nose'][0], sp['nose'][1] - yo))
        w, _ = half_outline(sp['wid'], [(a, -b) for a, b in sp['wid']])
        self.wid = lambda s: np.maximum(w(s), 0)
        self.gs = float(np.mean([p[0] for p in sp['gill']]))
        self._blur = None
        self.layout()
        self.surface()
        self.features()
        self.body_scales()

    # ------------------------------------------------------------ mapping
    def bend(self, s):
        """Swim-bend weight: still head, free tail."""
        return np.clip((np.asarray(s, float) - .12) / .88, 0, 1) ** self.sp['bend']

    def layout(self):
        sp, self.at = self.sp, Atlas()
        hb, px = sp['hb'], sp['eye'].get('px', 96)
        self.at.rect['body'] = (0, 0, 1024, hb)
        self.fins = {f['k']: f for f in sp['fins']}
        items = {}
        for k, f in self.fins.items():
            q = np.array([t[1:3] for t in f['tips']], float)
            tip = np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
            b = np.array(f['base'], float)
            if f['mount'] == 'median':
                root = b[1] - b[0] if k != 'caudal' else self.top(self.end) - self.bot(self.end)
                edge = self.top if f['side'] > 0 else self.bot
                lead = max(q[:, 0]) - self.end if k == 'caudal' else max(np.hypot(.6 * (x - (b[0] + (b[1] - b[0]) * t[0])), y - sp['y0'] - edge(b[0] + (b[1] - b[0]) * t[0])) for t, (x, y) in zip(f['tips'], q))
            else:
                root, lead = np.linalg.norm(b[1] - b[0]), np.hypot(*q.T).max()
            g = f.get('texel', (1, 1))
            items[k] = (max((tip + root) / 2, .06) * g[0], max(lead, .05) * g[1])
        for k, (x, y, w, h) in shelves(items, 1024, 512 - hb - 8, px).items():
            self.at.rect[k] = (x, y + hb + 8, w, h)
        if sp['quills']:                                                  # a small ivory strip next to the eye for the spines
            x, y, w, h = self.at.rect['eye']
            self.at.rect['eye'], self.at.rect['quill'] = (x, y, w - 16, h - 16), (x + w - 8, y, 8, h)
        # u <-> s: tight round the snout, denser on the head than on the tail
        c, a = sp['cap'], sp['dense']
        u = np.linspace(0, 1, 6001)
        g = u * u / (u + c) * (1 + a * u)
        self._u, self._s = u, g / g[-1] * self.end

    def s_of_u(self, u):
        return np.interp(u, self._u, self._s)

    def u_of_s(self, s):
        return np.interp(s, self._s, self._u)

    def section(self, s, m=361):
        """Cross-section outlines at stations s: x, y and running arc length, each (m, len(s))."""
        sp = self.sp
        k = lambda n: pw(sp[n], s) if isinstance(sp[n], list) else np.full(len(s), float(sp[n]))
        t, b, w, mid, kt, kb = self.top(s), self.bot(s), self.wid(s), k('mid'), k('kt'), k('kb')
        yc = b + (t - b) * mid
        th = np.linspace(0, np.pi, m)[:, None]
        c, sn, up = np.cos(th), np.maximum(np.sin(th), 0), th <= np.pi / 2
        y = np.where(up, yc + (t - yc) * c, yc + (yc - b) * c)
        x = w * np.where(up, sn ** kt, sn ** kb)
        L = np.vstack([np.zeros((1, len(s))), np.cumsum(np.hypot(np.diff(x, axis=0), np.diff(y, axis=0)), 0)])
        return x, y, L

    def base_at(self, u, v):
        """Smooth body surface at scattered (u, v) points."""
        s = self.s_of_u(u)
        x, y, L = self.section(s)
        X = np.array([np.interp(v[i] * L[-1, i], L[:, i], x[:, i]) for i in range(len(s))])
        Y = np.array([np.interp(v[i] * L[-1, i], L[:, i], y[:, i]) for i in range(len(s))])
        X[(v <= 0) | (v >= 1)] = 0
        return np.stack([X, Y, .5 - s], 1)

    def on_skin(self, s, y):
        """Side-view points -> 3-D points on the left flank (any array shape)."""
        s, y = np.asarray(s, float), np.asarray(y, float)
        q, inv = np.unique(s.ravel(), return_inverse=True)
        x, yy, _ = self.section(q)
        X, fy = np.zeros(s.size), y.ravel()
        for i in range(len(q)):
            m = inv == i
            X[m] = np.interp(-fy[m], -yy[:, i], x[:, i])
        return np.stack([X.reshape(s.shape), y, .5 - s], -1)

    def skin_normal(self, s, y):
        i = int(np.clip(self.u_of_s(s) * self.S.shape[1], 0, self.S.shape[1] - 1))
        return self.N0[int(np.argmin(np.abs(self.Y[:, i] - y))), i]

    def surface(self):
        H, W = self.at.shape('body')
        self.u, self.v = self.at.grid('body')
        s = self.s_of_u(self.u[0])
        x, y, L = self.section(s)
        self.girth, v = L[-1], self.v[:, 0]
        X = np.stack([np.interp(v * L[-1, i], L[:, i], x[:, i]) for i in range(W)], 1)
        Y = np.stack([np.interp(v * L[-1, i], L[:, i], y[:, i]) for i in range(W)], 1)
        self.S, self.X, self.Y = np.repeat(s[None], H, 0).astype(F), X.astype(F), Y.astype(F)
        self.P0 = np.dstack([X, Y, .5 - self.S]).astype(F)
        self.N0 = self.mirror_blur(normals(self.P0), 3, True)
        t, b = self.top(s), self.bot(s)
        self.T = ((Y - b) / np.maximum(t - b, 1e-6)).astype(F)             # 0 belly .. 1 back
        self.up = self.N0[..., 1]
        self.al = np.cumsum(np.linalg.norm(np.gradient(self.P0, axis=1), axis=2), 1).astype(F)   # distance from the snout over the skin
        self.D = np.zeros((H, W), F)       # soft shapes: lips, gill cover, eye socket (in the mesh and in the normal map)
        self.R = np.zeros((H, W), F)       # crisp relief (normal map only)

    def mirror_blur(self, A, sig, unit_=False):
        """Blur that treats the other half of the body as the mirrored continuation. sig in texels, one number or (v, u)."""
        sig = (sig, sig) if np.isscalar(sig) else sig
        p = int(max(sig[0] * 3, 1)) + 1
        out = []
        for k in range(3):
            B = np.concatenate([A[p - 1::-1, :, k], A[..., k], A[:-p - 1:-1, :, k]], 0)
            if k == 0:
                B[:p] *= -1; B[-p:] *= -1
            out.append(blur(B, sig)[p:-p])
        B = np.stack(out, -1)
        return unit(B) if unit_ else B

    # ------------------------------------------------------------ head features
    def features(self):
        sp, S, Y, D, R = self.sp, self.S, self.Y, self.D, self.R
        zero = np.zeros(S.shape, F)
        # gill cover: raised plate that drops away behind its edge
        g, h = self.sh(sp['gill']), sp['gill_h']
        top, bot = (g[0][0] - .35 * (g[1][0] - g[0][0]) - .02, g[0][1] + .12), (g[-1][0] - .06, g[-1][1] - .10)
        ex = np.array(sorted([(p[1], p[0]) for p in [bot] + g[::-1] + [top]]))
        self.dh = (S - np.interp(Y, ex[:, 0], ex[:, 1])).astype(F)       # > 0 behind the head
        self.head = 1 - ss(-.004, .004, self.dh)
        self.dg, t = curve_dist(S, Y, g, reach=.09)
        self.gf = ss(0, .12, t) * (1 - ss(.86, 1, t))
        d, beh = self.dg, (self.dg > 0) * np.exp(-np.maximum(self.dg, 0) / .022)
        D += h * .5 * self.gf * np.where(d <= 0, ss(-.055, 0, d), np.exp(-np.maximum(d, 0) / .010))
        R -= h * .55 * self.gf * ss(0, .003, d) * beh
        if sp['preop']:
            self.dp, t = curve_dist(S, Y, self.sh(sp['preop']), reach=.05)
            self.pf = ss(0, .15, t) * (1 - ss(.8, 1, t))
            d = self.dp
            D += h * .22 * self.pf * np.where(d <= 0, ss(-.03, 0, d), np.exp(-np.maximum(d, 0) / .008))
            R -= h * .28 * self.pf * ss(0, .003, d) * (d > 0) * np.exp(-np.maximum(d, 0) / .012)
        else:
            self.dp, self.pf = zero + 1, zero
        # mouth: a slit with an upper jaw plate that widens toward the corner and ends round behind it, and a lower lip
        m = sp['mouth']
        w, (w0, w1), wl, (hu, hl) = m.get('w', .0011), m.get('jaw', (.006, .011)), m.get('lip', .005), m.get('h', (.0017, .0015))
        q = np.array(self.sh(m['line']))
        past = q[-1] + unit(q[-1] - q[-2]) * m.get('past', .8) * w1 - [0, .15 * w1]
        q = spline(np.vstack([q, past]), 500)
        tm = 1 - np.linalg.norm(past - np.array(self.sh(m['line'][-1:]))[0]) / np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
        self.dm, t = curve_dist(S, Y, q, reach=.06)
        d, cap = self.dm, np.sqrt(np.clip(1 - np.clip((t - .62 * tm) / (1 - .62 * tm), 0, 1) ** 2, 0, 1))
        W = (w0 + (w1 - w0) * ss(0, .8 * tm, t)) * cap + HAIR
        L = wl * np.sqrt(np.clip(1 - np.clip((t - .5 * tm) / (.55 * tm), 0, 1) ** 2, 0, 1)) + HAIR
        self.jaw = (d > 0) * (1 - ss(.75, 1.05, d / W))                   # upper jaw plate
        self.lip = (d <= 0) * (1 - ss(.7, 1.05, -d / L))
        self.mf, self.mt = (1 - ss(.90 * tm, tm, t)).astype(F), t / tm
        hump = lambda x: np.maximum(np.sin(np.pi * np.clip(x, 0, 1)), 0) ** .7
        D += np.where(d > 0, hu * hump(d / W) * (.4 + .6 * cap), hl * hump(-d / L))
        self.fold = ((d > 0) * bell(d - W, .0012) * ss(.10, .45, self.mt) + .45 * (d <= 0) * bell(d + L, .0014) * ss(.1, .4, self.mt) * (1 - ss(.9, 1.1, self.mt))).astype(F) * (cap > .02)
        R -= .0008 * self.fold * m.get('fold', 1.) + self.mf * m.get('depth', .0020) * bell(d, w)
        # eye socket
        e = sp['eye']
        self.ec, self.er = self.sh([e['c']])[0], e['r']
        er = self.er
        self.ex, self.ey = ((S - self.ec[0]) / er).astype(F), ((Y - self.ec[1]) / er).astype(F)
        r = self.re = np.hypot(self.ex, self.ey)
        D -= er * .30 * (1 - ss(.72, 1.06, r))
        D += er * .05 * bell(r - 1.35, .28)
        R += er * (.045 * bell(r - 1.13, .09) - .03 * bell(r - 1.34, .07))
        # nostrils
        self.nos = zero.copy()
        for x, y, k in sp['nostrils'] if sp['nostrils'] is not None else [(-1.62, .55, .10), (-1.95, .45, .07)]:
            q = np.hypot(self.ex - x, (self.ey - y) * 1.3)
            self.nos = np.maximum(self.nos, 1 - ss(k * .4, k, q))
            R += er * (.018 * bell(q - k * 1.2, k * .5) - .05 * (1 - ss(k * .3, k, q)))
        # fleshy root of the pectoral fin
        self.proot = zero
        if 'pectoral' in self.fins and self.fins['pectoral']['mount'] == 'flank':
            b = np.array(self.sh(self.fins['pectoral']['base']))
            c, half = b.mean(0), np.linalg.norm(b[1] - b[0]) / 2
            ax = (b[1] - b[0]) / (2 * half)
            p1, p2 = (S - c[0]) * ax[0] + (Y - c[1]) * ax[1], (S - c[0]) * ax[1] - (Y - c[1]) * ax[0]
            self.proot = (1 - ss(.2, 1.35, np.hypot(p1 / (half * 1.3), p2 / (half * .8 + .005)))).astype(F)
            D += .0024 * self.proot * sp['root_h']
        # shallow groove along the middle of the side; lateral line
        self.axis_y = pw(self.sh(sp['axis']), S[0])
        D -= sp['septum'] * ss(0, .06, self.dh) * bell(Y - self.axis_y, .010) * (1 - ss(self.end - .1, self.end, S))
        self.dl, self.lt = curve_dist(S, Y, self.sh(sp['ll']), reach=.05) if sp['ll'] else (zero + 1, zero)
        self.lf = ss(0, .02, self.lt) * (1 - ss(.985, 1, self.lt))
        for fn in sp['sculpt']:
            fn(self)

    # ------------------------------------------------------------ scales
    def lattice(self, S, b):
        """Overlapping scales on a lattice that follows the body: rows run along the body axis and close up toward the tail.
        S: distance behind the snout, b: distance above the body axis, over the skin. e = 0 at a scale's free edge, growing forward."""
        k = self.sp['scale']
        prof = k.get('size', [(0, .62), (self.gs, .95), (self.gs + .12, 1.08), (.55, 1.), (self.end, .66)])
        L0 = (self.end - self.gs) / k['n']
        s0 = np.linspace(0, 1.05, 3000)
        z0 = L0 * pw(prof, s0)
        size = np.interp(S, s0, z0).astype(F)
        U = np.interp(S, s0, np.cumsum(1 / z0) * (s0[1] - s0[0]))
        V = b / (size * k.get('aspect', 2.2))
        U = U + k.get('slant', 0.) * V + .16 * (vnoise(S * 26, b * 26, 5) - .5)
        V = V + .10 * (vnoise(S * 22 + 9, b * 22, 6) - .5)
        r0, j0, best = k.get('round', 1.05), np.floor(2 * V), None
        for j in (j0, j0 + 1):
            dv = V - j / 2
            f = np.sqrt(np.clip(1 - (2 * dv) ** 2, 0, 1))
            off = .5 * np.mod(j, 2)
            R = r0 + .10 * (hash2(np.floor(U), j, 3) - .5)
            i = np.ceil(U - R * f - off)
            c = (i + off, i + off + R * f - U, dv, i, j)
            best = c if best is None else tuple(np.where(best[0] <= c[0], p, q) for p, q in zip(best, c))
        cu, e, dv, i, j = best
        o = types.SimpleNamespace(e=e.astype(F), dv=(2 * dv).astype(F), du=(U - cu).astype(F), size=size, U=U, r1=hash2(i, j, 11), r2=hash2(i, j, 12), r3=hash2(i, j, 13))
        o.edge = (1 - ss(0, .16, o.e)).astype(F)
        h = (1 - np.clip(o.e, 0, 1.2) * .8) * (1 - .25 * o.dv ** 2)
        if k.get('rings'):                                                 # growth rings on very large scales
            h = h + .035 * np.sin(np.hypot(o.du - .2, o.dv * 1.1) * 42) * ss(.1, .3, o.e)
        h = h + k.get('tilt', .12) * ((o.r1 - .5) * o.du + (o.r2 - .5) * o.dv)      # no two lie quite flat: they flash one by one
        o.h = (k.get('relief', .085) * size * h).astype(F)
        return o

    def body_scales(self):
        k = self.sp['scale']
        n = self.S.shape[1]
        self.v_ax = np.array([np.interp(-self.axis_y[i], -self.Y[:, i], self.v[:, 0]) for i in range(n)])
        self.arc = ((self.v_ax[None] - self.v) * self.girth[None]).astype(F)
        o = self.sc = self.lattice(self.S, self.arc)
        # where scales show: the body, optionally cheeks and nape; not the lips, the throat or round the eye
        front = ss(self.ec[0] - .2 * self.er, self.ec[0] + 1.6 * self.er, self.S)
        cheek = k.get('head', .5) * ss(1.35, 1.9, self.re) * front
        nape = k.get('nape', 1.) * ss(self.ec[0] + .2 * self.er, self.ec[0] + 2.5 * self.er, self.S) * ss(self.ec[1] + 1.2 * self.er, self.ec[1] + 2.2 * self.er, self.Y)
        o.m = np.maximum(np.maximum(ss(-.004, .014, self.dh), cheek), nape) * (1 - .6 * self.proot) * (1 - self.gf * bell(self.dg, .004)) * (1 - self.jaw)
        o.m = (o.m * k.get('show', 1.)).astype(F)
        self.R += o.h * o.m
        # the skin ends in a scalloped edge that lies over the root of the tail fin
        t = np.clip((self.Y - (self.top(self.end) + self.bot(self.end)) / 2) / (self.top(self.end) - self.bot(self.end)) * 2, -1, 1)
        far = self.S - np.minimum(o.du, 1.2) * o.size + self.sp['tail_edge'] * .02 * (1 - t * t)
        self.cut = 1 - ss(-.0015, .0015, far - (self.end - .016) - .008 * (o.r2 - .5))
        # pores of the lateral line
        p = np.mod(o.U, 1)
        self.pore = (self.lf * bell(self.dl, o.size * .25) * (.35 + .65 * ss(.15, .45, p) * (1 - ss(.65, .9, p)))).astype(F)
        self.R += k.get('relief', .085) * o.size * .9 * self.pore * k.get('ll_relief', 1.)

    def head_detail(self):
        """Bone texture, pores and blotches that keep the bare parts of the head from looking like plastic."""
        k, x, y = self.sp['head_k'], self.al, self.arc
        bare = np.clip(1 - self.sc.m, 0, 1) * (1 - ss(.0, .03, self.dh)) * ss(1.1, 1.35, self.re)
        g = self.sh(self.sp['gill'])
        a, r = np.arctan2(self.Y - g[0][1] + .006, self.S - g[0][0] + .05), np.hypot(self.Y - g[0][1], self.S - g[0][0] + .05)
        plate = ss(-.085, -.05, self.dg) * (self.dg < 0) * ss(.0, .01, self.dp) * self.gf * ss(.01, .04, r)
        self.R += k * .0006 * (vnoise(a * 26, r * 14, 71) - .5) * plate      # lines fanning over the gill cover
        n, n2 = fbm(x * 34, y * 34, 3, 72) - .5, fbm(x * 90, y * 90, 2, 73) - .5
        self.R += k * bare * (.0011 * n + .0004 * n2)
        d, _, b, _, _ = cells(x * 85, y * 85, 74, .8)
        pore = (1 - ss(.08, .15, d)) * (b < .30) * bare * (1 - ss(-.085, -.06, self.dg) * self.gf)
        self.R -= .0004 * k * pore
        self.rgb = self.rgb * (1 + k * bare * (.26 * n + .12 * n2) - .30 * k * pore + .10 * k * plate * (vnoise(a * 26, r * 14, 71) - .5))[..., None]
        self.rough = self.rough + k * bare * (.16 * n + .06 * n2)
        self.metal = self.metal * (1 - .25 * k * bare * ss(-.05, .25, n))
        self.over(self.gf * bell(self.dg + .003, .002) * .30, self.rgb * .6 + .38)   # thin pale skin along the gill opening

    def scale_tone(self, rgb, o, m):
        """Every scale a little different; rims catch dirt or light; shade where a scale slips under the one in front."""
        k = self.sp['scale']
        rgb = rgb * (1 + m * k.get('vary', .10) * (o.r1 - .5) * 2)[..., None]
        tint = np.stack([(o.r2 - .5), (o.r3 - .5) * .6, -(o.r2 - .5)], -1) * k.get('tint', .035)
        rgb = rgb + tint * m[..., None] * rgb
        soft = 1 - .45 * ss(.55, .95, rgb.mean(-1))
        rgb = rgb * (1 + (k.get('rim', -.22) * o.edge + k.get('root', -.14) * ss(.45, 1.0, o.e)) * m * soft)[..., None]
        return rgb

    # ------------------------------------------------------------ painting
    def over(self, mask, color):
        self.rgb = mix(self.rgb, color, np.asarray(mask, F))

    def mul(self, mask, k):
        self.rgb = self.rgb * (1 + (np.asarray(k, F) - 1) * np.asarray(mask, F)[..., None])

    def eye_color(self, x, y, seed=3):
        """Iris and pupil in eye radii (x toward the tail, y up). Returns rgb, roughness, metal."""
        e = self.sp['eye']
        r, a = np.hypot(x, y), np.arctan2(y, x)
        pr = e.get('pupil', .5)
        rp = r / (1 + e.get('gap', .10) * ss(.2, 1, -np.cos(a)))          # the pupil runs to a soft point toward the snout
        inn, out, up = (rgb_(c) for c in e['iris'])
        fib = .7 * fbm(x * 5.5 + 3, y * 5.5, 4, seed) + .3 * fbm(np.cos(a) * 7 + rp, np.sin(a) * 7 + 5, 3, seed + 2)
        fine = .6 * vnoise(x * 26, y * 26, seed + 1) + .4 * vnoise(a * 24, rp * 4, seed + 1)
        rgb = mix(inn, out, np.clip(ss(pr, .95, rp) * 1.1 + (fib - .5) * 1.1, 0, 1))
        rgb = mix(rgb, up, ss(.15, .85, y + (fib - .5) * .5) * e.get('shade', .8))
        rgb = rgb * ((.66 + .60 * (.65 * fib + .35 * fine)) * (1 - .30 * ss(-.45, -.95, y)))[..., None]
        if e.get('ring') is not None:
            rgb = mix(rgb, e['ring'], bell(rp - pr - .03, .03) * e.get('ring_k', .8) * (.6 + .8 * fib))
        rgb = mix(rgb, e.get('rim', (.03, .03, .035)), ss(.89, 1., r + (fib - .5) * .05))
        rgb = mix(rgb, e.get('pupil_c', (.012, .014, .02)), 1 - ss(pr - .025, pr + .015, rp))
        metal = e.get('metal', .35) * ss(pr, pr + .05, rp) * (1 - ss(.86, .95, r))
        return rgb, np.full(r.shape, .06, F), metal

    def paint(self):
        sp, at, S, o = self.sp, self.at, self.S, self.sc
        self.rgb = np.full(S.shape + (3,), .5, F)
        self.metal, self.rough, self.em = np.zeros(S.shape, F), np.full(S.shape, .34, F), None
        sp['paint'](self)
        cf = self.fins['caudal']['col']
        if not callable(cf) or self.fins['caudal'].get('tail_c'):         # skin takes on the fin colour toward its edge
            self.over(ss(self.end - .05, self.end, S) * .5, self.fins['caudal'].get('tail_c', cf))
        k = sp['scale']
        self.rgb = self.scale_tone(self.rgb, o, o.m)
        self.head_detail()
        # age, slime and small marks
        n = fbm(self.al * 14, self.arc * 14, 4, 21) - .5
        g = fbm(self.al * 230, self.arc * 230, 2, 22) - .5
        self.rgb = self.rgb * ((1 + sp['mottle'] * 2 * n) * (1 + sp['grain'] * 2 * g))[..., None]
        self.R += .0022 * sp['grain'] * g * (1 - .7 * o.m)
        for q in range(sp['nicks']):                                      # a few scraped scales
            r = np.random.default_rng(100 + q)
            x, y, a = r.uniform(.3, .75), r.uniform(-.1, .1), r.uniform(-.6, .6)
            dx, dy = (S - x) * np.cos(a) + (self.arc - y) * np.sin(a), -(S - x) * np.sin(a) + (self.arc - y) * np.cos(a)
            m = bell(dx, r.uniform(.006, .016)) * bell(dy, .0016) * ss(.35, .6, o.r1)
            self.rgb = mix(self.rgb, self.rgb * .55 + .30, m * .6)
        # openings and folds
        self.mul(self.fold * .8, sp['fold_k'])
        md = sp['mouth'].get('w', .0011)
        self.over(self.mf * bell(self.dm, md * 1.1), sp['gape'])
        if getattr(self, 'teeth', None) is not None:                      # jaws apart: dark gap, then the teeth
            self.over(self.gap, sp['gape'])
            self.over(self.teeth * .95, '#ebe7d8')
            self.metal = self.metal * (1 - self.gap)
        beh = (self.dg > 0) * self.gf
        self.mul(beh * np.exp(-np.maximum(self.dg, 0) / .010) * .5, .62)
        self.over(beh * np.exp(-np.maximum(self.dg, 0) / .0018) * sp['gill_dark'], sp['gill_c'])
        self.mul(self.pf * (self.dp > 0) * np.exp(-np.maximum(self.dp, 0) / .003), .74)
        self.over(self.nos * .85, (.05, .04, .04))
        self.mul(self.pore * k.get('ll_mask', 1.), k.get('ll', .62))
        # painted eye (seen on the far detail levels; the near one has a glass dome over it)
        rgb, rr, me = self.eye_color(self.ex, self.ey)
        rm = 1 - ss(.97, 1.03, self.re)
        self.mul(bell(np.maximum(self.re - 1, 0), .09) * (1 - rm), sp['eye'].get('lid', .42))
        self.rgb = mix(self.rgb, rgb, rm)
        self.rough = mix(self.rough * (1 + .22 * (o.r3 - .5) * o.m + .15 * g), rr, 1 - ss(.80, .90, self.re))   # matt at the edge: it peeks out beside the dome
        self.metal = np.clip(mix(self.metal * (1 - .5 * o.edge * o.m), me, rm), 0, 1)
        h = self.D + self.R
        self.ao = np.clip(1 - 130 * np.maximum(blur(h, 7) - h, 0) - 60 * np.maximum(blur(self.D, 16) - self.D, 0), .3, 1) * (1 - .12 * ss(-.2, -1, self.up))
        at.put('body', self.rgb, self.cut, np.clip(self.rough, .05, 1), self.metal, mix(self.ao, 1., rm), self.P0, h, em=self.em)
        self._blur = np.stack([blur(self.rgb[..., k], (3, 12)) for k in range(3)], -1)
        for f in self.fins.values():
            self.paint_fin(f)
        self.paint_eye()
        if sp['quills']:
            u, v = at.grid('quill')
            rgb = pwc([(0, '#5a4632'), (.18, '#b9a684'), (.6, '#efe8d6'), (1, '#d9cfb8')], v) * (.80 + .4 * bell(u - .5, .3))[..., None]
            at.put('quill', rgb, 1, .35, 0., 1., nhi=np.dstack([u * 0, u * 0, u * 0 + 1]))

    # ------------------------------------------------------------ fins
    def fin_surface(self, f, a, r):
        """Fin surface at (a: first ray 0 .. last ray 1, r: base 0 .. edge 1)."""
        tp = np.array(f['tips'], float)
        a1 = np.clip(a, 0, 1)
        ts, ty = (PchipInterpolator(tp[:, 0], tp[:, c])(a1) for c in (1, 2))
        bow = np.interp(a1, *zip(*f['bow'])) if isinstance(f.get('bow'), list) else f.get('bow', 0.)
        arch = 4 * r * (1 - r) * bow
        wave = np.sin(a1 * f.get('waves', 2.2) * np.pi + f.get('phase', .6)) * r * r
        if f['mount'] == 'median':
            if f['k'] == 'caudal':
                yt, yb = self.top(self.end - .006), self.bot(self.end - .006)
                bs, by = np.full(a.shape, self.end - f.get('embed', .03)), (yt + yb) / 2 + (yt - yb) * (.5 - a1) * .97
            else:
                bs = f['base'][0] + (f['base'][1] - f['base'][0]) * a1
                by = (self.top(bs) if f['side'] > 0 else self.bot(bs)) - f['side'] * f.get('embed', .008)
            dx, dy = ts - bs, ty - self.sp['y0'] - by
            x = f.get('wave', .004) * wave + f.get('lean', 0.) * r
            return np.stack([x, by + dy * r + dx * arch, .5 - (bs + dx * r - dy * arch)], -1)
        # paired fins: a short base line on the skin; tips are measured from its middle (x backward, y up) in the fin's own flat plane
        b = np.array(self.sh(f['base']), float)
        q = self.on_skin(b[:, 0], b[:, 1])
        mid, root = (q[0] + q[1]) / 2, q[0] + (q[1] - q[0]) * a1[..., None]
        sag = f.get('wave', .006) * wave
        if f['mount'] == 'keel':                                          # pelvic fins and wings: the plane hangs from the body axis
            t = np.radians(f.get('splay', 25.)) + np.radians(f.get('curl', 0.)) * r
            r0 = np.stack([mid[2] - root[..., 2], root[..., 1] - mid[1]], -1)
            d = np.stack([ts, ty], -1) - r0
            c = r0 + d * r[..., None] + np.stack([-d[..., 1], d[..., 0]], -1) * arch[..., None]
            x = mid[0] * f.get('inset', .8) - c[..., 1] * np.sin(t) + sag * np.cos(t)
            return np.stack([x, mid[1] + f.get('embed', .004) + c[..., 1] * np.cos(t) + sag * np.sin(t), mid[2] - c[..., 0]], -1)
        e1 = unit(q[0] - q[1])                                            # up along the base
        n = unit(np.mean([self.skin_normal(*p) for p in b], 0))
        n = unit(n - e1 * np.dot(n, e1))
        back = np.cross(e1, n)
        back = unit(back if back[2] < 0 else -back)
        op = np.radians(f.get('open', 35.)) + np.radians(f.get('curl', -12.)) * r
        r0 = np.stack([(root - mid) @ back, (root - mid) @ e1], -1)
        d = np.stack([ts, ty], -1) - r0
        c = r0 + d * r[..., None] + np.stack([-d[..., 1], d[..., 0]], -1) * arch[..., None]
        return mid - n * f.get('embed', .004) + back * (c[..., 0] * np.cos(op))[..., None] + e1 * c[..., 1:] + n * (c[..., 0] * np.sin(op) + sag)[..., None]

    def skin_at(self, s, y):
        """Painted skin colour at side-view points."""
        i = np.clip((self.u_of_s(s) * self.S.shape[1]).astype(int), 0, self.S.shape[1] - 1)
        return self._blur[[np.argmin(np.abs(self.Y[:, c] - q)) for c, q in zip(i, y)], i]

    def paint_fin(self, f):
        at, k = self.at, f['k']
        a, r = at.grid(k)
        P = self.fin_surface(f, a, r)
        ns, nr = f['rays']
        n, spl = ns + nr - 1, f.get('split', ns / max(ns + nr, 1))
        q = np.where(a < spl, a / max(spl, 1e-6) * ns, ns + (a - spl) / max(1 - spl, 1e-6) * (nr - 1)) if ns and nr else a * n
        q = q + .05 * (vnoise(a * 9, r * 3, 41) - .5) * r
        x, i = np.mod(q + .5, 1) - .5, np.floor(q + .5)
        soft = (i >= ns).astype(F)
        # soft rays split twice on their way out
        fk = f.get('fork', .30)
        y1 = np.abs(np.abs(x) - soft * .25 * ss(fk, 1.05, r))
        y2 = np.abs(y1 - soft * .125 * ss(fk + .3, 1.1, r))
        wr = f.get('ray_w', .16) * (1 - .45 * r) * np.where(soft > 0, 1, f.get('spine_w', 1.35))
        ray, ridge = 1 - ss(wr * .45, wr, y2), np.sqrt(np.clip(1 - (y2 / wr) ** 2, 0, 1))
        seg = soft * ray * (.5 + .5 * np.sin(r * f.get('segs', 70) * np.pi + hash2(i, i * 0, 5) * 6)) * ss(.15, .4, r)
        c = types.SimpleNamespace(a=a, r=r, q=q, ray=ray, soft=soft, i=i, P=P, s=.5 - P[..., 2], y=P[..., 1], x=x, fish=self, seg=seg, n=n, ns=ns)
        # skin colour and scales carried onto the fin root
        a0, med = a[0], f['mount'] == 'median'
        scaled = f.get('scaled', 0.)
        if k == 'caudal':
            yt, yb = self.top(self.end - .006), self.bot(self.end - .006)
            bc = self.skin_at(np.full(len(a0), self.end - .012), yt + (yb - yt) * np.clip(a0, .04, .96))
        elif med:
            bs = f['base'][0] + (f['base'][1] - f['base'][0]) * a0
            edge = self.top(bs) if f['side'] > 0 else self.bot(bs)
            bc = self.skin_at(bs, edge)
            if scaled:
                sg = f['side']
                ey = self.top(c.s) if sg > 0 else self.bot(c.s)
                dist = sg * (c.y - ey)
                b = sg * (np.interp(c.s, self.S[0], self.girth * (self.v_ax if sg > 0 else 1 - self.v_ax)) + dist)
        else:
            t = np.array(self.sh(f['base']), float)
            p = t[0] + (t[1] - t[0]) * a0[:, None]
            bc = self.skin_at(p[:, 0], p[:, 1])
        c.skin = np.repeat(bc[None], a.shape[0], 0)
        col, root = f['col'], f.get('root', .16)
        rgb = col(c) if callable(col) else np.broadcast_to(rgb_(col), a.shape + (3,)).copy()
        rgb = mix(c.skin, rgb, ss(root * .3, root, r + .06 * (vnoise(q * 1.7, r * 6, 44) - .5)))
        # rays, joints, thin skin between them
        rc = f.get('ray_c')
        rayrgb = rgb * f.get('ray_k', 1.18) if rc is None else mix(rgb, rc, .75)
        mem = rgb * (f.get('mem_k', .86) * (1 + .20 * (fbm(q * 2.2, r * 22, 3, 47) - .5)))[..., None]
        rgb = mix(mem, rayrgb, ray * (.9 - .25 * r))
        rgb = rgb * ((1 - .13 * seg) * (1 + .22 * (fbm(a * 7, r * 5, 3, 48) - .5)))[..., None]
        h = f.get('relief', .0011) * (ridge * (1 - .6 * r) * (1 + .25 * seg) + .15 * fbm(q * 2, r * 30, 2, 51))
        ao, metal, rough = 1 - .45 * bell(r, .07) * med * (k != 'caudal') - .12 * (1 - ray) * (1 - r), f.get('metal', 0.), f.get('rough', .42) + .08 * (1 - ray)
        if k != 'caudal':
            rgb = rgb * (1 - .30 * bell(r, root * .7))[..., None]
        if scaled:
            o = self.lattice(c.s, b)
            m = ss(.004, -.004, dist - o.du * o.size - scaled * (.8 + .4 * o.r2)) * f.get('scaled_k', 1.)
            if 'bare' in f:                                               # a scaleless margin
                m = m * ss(f['bare'] * .7, f['bare'], np.linalg.norm(P - P[-1:], axis=-1))
            base = mix(c.skin, rgb, f.get('scaled_mix', .0))
            if 'scale_col' in f:
                base = f['scale_col'](c, o, base)
            rgb = mix(rgb, self.scale_tone(base, o, np.ones(a.shape, F)), m)
            h = h * (1 - m) + (o.h + .0004) * m
            metal, rough = metal + (self.metal[:, -40:].mean() - metal) * m, mix(rough, .36, m)
        # ragged edge: spines stand proud of their skin, soft rays end in small steps
        p = np.mod(q, 1)
        spiny = (np.floor(q) < ns).astype(F) if ns else np.zeros(a.shape, F)
        e = 1 - spiny * f.get('notch', .22 if med else 0.) * np.where(p < .93, (p / .93) ** .75, (1 - p) / .07) * (1 - .15 * vnoise(q, q * 0, 9))
        e = e - (1 - spiny) * f.get('fray', .035) * ((1 - np.abs(np.cos(np.pi * p * 2))) * .55 + .9 * vnoise(q * 1.3, q * 0 + 3, 50) ** 2)
        if 'edge' in f:
            e = f['edge'](c, e)
        alpha = np.clip(.5 - (r - e) * f.get('sharp', 60), 0, 1)
        if 'alpha' in f:
            alpha = alpha * f['alpha'](c)
        at.put(k, np.clip(rgb, 0, 1), alpha, rough, metal, ao, P.astype(F), np.asarray(h, F), em=f['em'](c) if 'em' in f else None)

    # ------------------------------------------------------------ eye
    EYE = 1.10

    def eye_dome(self, x, y):
        """A low glass dome sitting on the skin; x, y in eye radii."""
        e, R = self.sp['eye'], self.er
        n = unit(self.skin_normal(*self.ec) * .75 + np.array([.25, 0, 0]))
        h = e.get('bulge', .38)
        Rs = (1 + h * h) / (2 * h)
        z = np.sqrt(np.maximum(Rs * Rs - (x * x + y * y), .02)) - (Rs - h) + e.get('lift', .05)
        return self.on_skin(self.ec[0] + x * R, self.ec[1] + y * R) + n * (z * R)[..., None]

    def paint_eye(self):
        a, r = self.at.grid('eye')
        x, y = (a * 2 - 1) * self.EYE, (1 - 2 * r) * self.EYE
        rgb, ro, me = self.eye_color(x, y)
        q = np.hypot(x, y)
        n = normals(self.eye_dome(x, y))
        n = n if n[len(n) // 2, len(n) // 2, 0] > 0 else -n
        fn = self.sp['eye_em']
        self.at.put('eye', rgb, np.clip(.5 + (1 - q) * 30, 0, 1), ro, me, 1 - .4 * ss(.8, 1, q), nhi=n, em=fn(self, x, y) if fn else None)

    # ------------------------------------------------------------ meshes
    def stations(self, n, head):
        s = np.linspace(0, self.end, 4000)
        r = 1 + head * (1.9 * np.exp(-s / .035) + .55 * np.exp(-s / .14) + .45 * bell(s - self.gs, .05)) + .7 * bell(s - self.end, .05)
        c = np.concatenate([[0], np.cumsum((r[1:] + r[:-1]) / 2)])
        return np.interp(np.linspace(0, c[-1], n + 1), c, s)

    def rows(self, s, nv, near):
        """v of the vertex rows at one station; near the snout one row follows the mouth line, with rows on both lips."""
        v = np.linspace(0, 1, nv + 1)
        v = .8 * v + .2 * (.5 - .5 * np.cos(np.pi * v))                    # a little closer together at back and belly
        m = self.sp['mouth']
        q = spline(self.sh(m['line']), 200)
        s0, s1 = q[0, 0], q[-1, 0]
        if not near or s > s1 + .05:
            return v
        i = int(np.clip(self.u_of_s(s) * self.S.shape[1], 0, self.S.shape[1] - 1))
        o = np.argsort(q[:, 0])
        ym = np.interp(np.clip(s, s0, s1), q[o, 0], q[o, 1])
        vm = float(np.clip(np.interp(-ym, -self.Y[:, i], self.v[:, 0]), .12, .88))
        half = np.clip(.0065 / max(self.girth[i], .02), .03, .11)
        j = int(np.clip(round(vm * nv), 2, nv - 2))
        k = PchipInterpolator([0, j - 1, j, j + 1, nv], [0, vm - half, vm, vm + half, 1])(np.arange(nv + 1))
        return v + (k - v) * (1 - ss(s1 - .005, s1 + .05, s))

    def push(self, mesh, P, n, uv, col, idx, bake=True, both=False):
        """Adds triangles wound to agree with their normals; both: also the mirrored copy for the other side."""
        g = np.cross(P[idx[:, 1]] - P[idx[:, 0]], P[idx[:, 2]] - P[idx[:, 0]])
        bad = (g * n[idx].sum(1)).sum(1) < 0
        idx = idx.copy()
        idx[bad] = idx[bad][:, ::-1]
        mesh.add(P, n, uv, col, idx, bake)
        if both:
            mesh.add(P * FLIP, n * FLIP, uv, col, idx[:, ::-1], False)

    def mesh_body(self, mesh, ns, nv, head, sig, near=False):
        s = self.stations(ns, head) if np.isscalar(ns) else np.array(ns) * self.end
        if near:
            s = np.insert(s, 1, s[1] * .16)                               # a small ring round the tip of the snout
        V = np.stack([self.rows(q, nv, near) for q in s], 1).ravel()
        U = np.repeat(self.u_of_s(s)[None], nv + 1, 0).ravel()
        D = blur(self.D, sig)
        N = self.mirror_blur(normals(self.mirror_blur(self.P0 + self.N0 * D[..., None], sig)), sig, True)
        P = self.base_at(U, V) + sample(self.N0, U, V) * sample(D, U, V)[:, None]
        n = sample(N, U, V)
        edge, first, last = (V <= 0) | (V >= 1), U <= 0, U >= 1
        P[edge | last, 0] = 0; n[edge, 0] = 0
        P[first] = P[first].mean(0) * [0, 1, 1]; n[first] = [0, 0, 1]
        if near:
            P[first, 2] = .5 - .7 * s[1]                                  # lips meet in a blunt front, not a beak
        col = np.stack([self.bend(self.s_of_u(U)), 0 * U, 0 * U], 1)
        n, c = unit(n), len(s)
        idx = hull_idx(P, n, nv + 1, c)
        # the first column is one point: every wedge there gets its own copy of it, textured from the middle of the wedge
        tip = idx % c == 0
        idx, tip = idx[tip.sum(1) < 2], tip[tip.sum(1) < 2]
        idx = np.where(tip, (np.where(tip, nv, idx // c).min(1) * c)[:, None], idx)
        V[first] = np.append((V[first][1:] + V[first][:-1]) / 2, 1)
        self.push(mesh, P, n, self.at.uv('body', U, V), col, idx, both=True)

    def columns(self, f, n):
        """n + 1 positions along a fin that keep its edge closest to the true curve."""
        a = np.linspace(0, 1, 241)
        T, M = self.fin_surface(f, a, np.ones(241)), self.fin_surface(f, a, np.full(241, .5))
        pick = [0, 240]
        while len(pick) < n + 1:
            best = (-1, 0)
            for i, j in zip(pick, pick[1:]):
                if j - i < 6:
                    continue
                t = np.linspace(0, 1, j - i + 1)[:, None]
                d = sum(np.linalg.norm(Q[i:j + 1] - (Q[i] + (Q[j] - Q[i]) * t), axis=1) * w for Q, w in ((T, 1.), (M, .5)))
                k = np.linalg.norm(T[j] - T[i]) * .03 + d.max()
                best = max(best, (k, i + (int(np.argmax(d)) if d.max() > 1e-4 else (j - i) // 2)))
            if best[0] < 0:
                break
            pick = sorted(set(pick + [best[1]]))
        return a[pick]

    def mesh_fin(self, mesh, f, na, nr):
        A, R = np.meshgrid(self.columns(f, na), np.linspace(0, 1, nr + 1) ** f.get('rowp', 1.))
        P, e = self.fin_surface(f, A, R).reshape(-1, 3), 2e-3
        Pa = self.fin_surface(f, np.clip(A + e, 0, 1), R) - self.fin_surface(f, np.clip(A - e, 0, 1), R)
        Pr = self.fin_surface(f, A, np.clip(R + e, 0, 1)) - self.fin_surface(f, A, np.clip(R - e, 0, 1))
        n = unit(np.cross(Pr, Pa)).reshape(-1, 3)
        col = np.stack([self.bend(.5 - P[:, 2]), f.get('flutter', 1.) * R.ravel(), np.zeros(A.size)], 1)
        self.push(mesh, P, n, self.at.uv(f['k'], A.ravel(), R.ravel()), col, grid_idx(*A.shape), both=f['mount'] != 'median')

    def mesh_eye(self, mesh, seg=14, rings=(.5, .84, 1.04)):
        t = np.arange(seg) * 2 * np.pi / seg
        x, y = (np.concatenate([[0.]] + [q * g(t) for q in rings]) for g in (np.cos, np.sin))
        i, j = np.arange(seg), (np.arange(seg) + 1) % seg
        idx = [np.stack([0 * i, 1 + i, 1 + j], 1)]
        for k in range(len(rings) - 1):
            o, p = 1 + k * seg, 1 + (k + 1) * seg
            idx += [np.stack([o + i, p + i, p + j], 1), np.stack([o + i, p + j, o + j], 1)]
        e = 1e-3
        n = unit(np.cross(self.eye_dome(x + e, y) - self.eye_dome(x - e, y), self.eye_dome(x, y + e) - self.eye_dome(x, y - e)))
        n = n * np.sign(n[0, 0])
        col = np.stack([self.bend(np.full(len(x), self.ec[0])), 0 * x, 0 * x + 1], 1)
        uv = lambda x, y: self.at.uv('eye', (x / self.EYE + 1) / 2, (1 - y / self.EYE) / 2)
        P = self.eye_dome(x, y)
        self.push(mesh, P, n, uv(x, y), col, np.concatenate(idx), both=True)
        # a dark skirt from under the rim down into the skin, so nothing shows through the gap from the side
        c, g = np.cos(t), np.sin(t)
        Q = np.concatenate([self.eye_dome(c * .985, g * .985) - n[0] * .015 * self.er, self.eye_dome(c, g) - n[0] * .20 * self.er])
        o = unit(unit(Q[:seg] - P[0]) + n[0] * .8)
        k = np.repeat([.965, .98], seg)
        self.push(mesh, Q, np.concatenate([o, o]), uv(np.tile(c, 2) * k, np.tile(g, 2) * k), col[:2 * seg], np.concatenate([np.stack([i, seg + i, seg + j], 1), np.stack([i, seg + j, j], 1)]), bake=False, both=True)

    def build(self):
        self.paint()
        H, px = self.S.shape[0], self.S.shape[1] / 30
        ns, nv = self.sp['grid']
        L = [Mesh() for _ in range(3)]
        self.mesh_body(L[0], ns, nv, 1., (H / nv * .22, px * .16), near=True)
        self.mesh_body(L[1], 13, 4, .7, (H / 16, px * .8))
        self.mesh_body(L[2], self.sp['far'], 2, 0, (H / 9, px * 1.2))
        for f in self.fins.values():
            for m, k in zip(L, ('n0', 'n1', 'n2')):
                if f[k]:
                    self.mesh_fin(m, f, *f[k])
        self.mesh_eye(L[0])
        for fn in self.sp['extra']:
            fn(self, L)
        self.at.bake(L[0])
        self.lods = L
        return self

    def write(self, path):
        i = self.sp['id']
        write_glb(path, [(f'{i}_LOD{k}', m) for k, m in enumerate(self.lods)], self.at.textures(), material=i, emissive=self.sp['emissive'])
        return [m.tris() for m in self.lods]


# ---------------------------------------------------------------- defaults and the fin helper
DEFAULTS = dict(
    y0=None,              # height that becomes y = 0 of the model (None: middle of the deepest part)
    nose=(0, 0),          # tip of the snout; `top` and `bot` run from there to `end`, the end of the body under the tail fin
    end=.80, bend=1.6,    # exponent of the swim-bend weight
    hb=272,               # height of the body strip in the 512 px atlas
    cap=.035, dense=.35,  # how much of the strip goes to the snout and the head
    mid=.55,              # height of the widest point, 0 belly .. 1 back (number or [(s, value)])
    kt=1.1, kb=1.05,      # roundness of the back and belly: < 1 boxy, 1 ellipse, > 1 sharp-edged
    septum=.0012, gill_h=.0055, preop=None, nostrils=None, ll=None, root_h=1.,
    sculpt=[], extra=[], eye_em=None, emissive=1.,
    tail_edge=0.,         # shape of the skin edge on the tail fin: > 0 hollow in the middle, < 0 bulging
    quills=False,         # reserve atlas space for the porcupinefish's spines
    grid=(30, 9),         # body mesh: stations x rows per side
    far=(0, .045, .20, .46, .78, 1),   # stations of the farthest detail level, as fractions of the body
    gape=(.16, .05, .045), gill_dark=.85, gill_c=(.10, .05, .045), fold_k=.6, mottle=.05, grain=.03, nicks=3,
    head_k=1.)            # strength of bone lines, pores and blotches on the bare head

COUNTS = dict(caudal=((14, 3), (6, 1), (4, 1)), dorsal=((16, 2), (6, 1), (3, 1)), dorsal2=((9, 2), (4, 1), (2, 1)), anal=((9, 2), (4, 1), (2, 1)), pectoral=((6, 3), (3, 1), (1, 1)), pelvic=((6, 2), (2, 1), None))


def fin(k, base, tips, rays, col, **o):
    """One fin. base: (s0, s1) along the outline, or two points on the skin for pectoral and pelvic fins; tips: [(a, s, y)] ends of the
    rays, a = 0 first ray .. 1 last (for paired fins measured from the middle of the base: x backward, y up);
    rays: (spines, soft rays); col: colour or function of the fin context."""
    n = COUNTS[k]
    if k == 'pelvic':
        if rays[0]:                                                       # the spine lies along the first soft ray
            tips = [(0, .76 * tips[1][1], .80 * tips[1][2])] + list(tips[1:])
        t = np.array(tips, float)                                         # opened like a fan: 'drop' degrees away from the belly, 'fan' times wider
        an, ln = np.arctan2(-t[:, 2], t[:, 1]), np.hypot(t[:, 1], t[:, 2])
        an = an[0] + (an - an[0]) * o.pop('fan', 1.9) + np.radians(o.pop('drop', 22.))
        tips = list(zip(t[:, 0], ln * np.cos(an), -ln * np.sin(an)))
    d = dict(k=k, base=base, tips=tips, rays=rays, col=col, mount='median' if k in ('caudal', 'dorsal', 'dorsal2', 'anal') else 'keel' if k == 'pelvic' else 'flank', side=-1 if k == 'anal' else 1, n0=n[0], n1=n[1], n2=n[2])
    d.update(o)
    return d
