"""Octopus, cuttlefish, giant squid, nautilus. Metres, +Z the way the animal looks or swims, +Y up."""
from kit import *


# ------------------------------------------------------------------ common octopus (Octopus vulgaris), arms spread over about 0.9 m
def octopus(path):
    """Sits on y = 0 with its arms spread. COLOR_0: R = breathing (mantle), G = how far along an arm (0 .. 1 at the tip), B = which arm (0 .. 1), A = siphon."""
    at = Atlas(1024, 512)
    # head and mantle in one bag: up out of the crown of arms, then back and down
    spine = Path([(0, .020, .018), (0, .055, .020), (0, .094, .016), (0, .124, -.004), (0, .139, -.040), (0, .139, -.088), (0, .126, -.140), (0, .110, -.178)], up=(0, 0, 1))
    RAD = [(0, .0430, .0430), (.10, .0440, .0440), (.22, .0400, .0410), (.33, .0345, .0385), (.42, .0325, .0370), (.52, .0410, .0480), (.64, .0535, .0640), (.76, .0545, .0665), (.87, .0430, .0530), (.95, .0250, .0305), (.99, .0095, .0115), (1, .0004, .0004)]
    bag = tube(spine, RAD)
    # arms: a heading that wanders and curls up at the end, over ground
    specs = [  # angle, wander, curl (turns, signed), length, lift of the tip
        (13, .50, 1.35, .640, .012), (50, -.75, -1.15, .600, .000), (104, .85, 1.55, .580, .034), (150, -.35, -.95, .605, .000),
        (-166, .70, 1.25, .590, .000), (-119, -.80, -1.45, .625, .018), (-60, .45, .90, .650, .000), (-22, -.90, -1.30, .625, .026)]
    AR = [(0, .0215, .0225), (.12, .0215, .0225), (.30, .0165, .0180), (.50, .0118, .0132), (.70, .0074, .0084), (.88, .0036, .0042), (.97, .0017, .0020), (1, .0004, .0004)]
    ar = table(AR)
    paths = []
    for i, (th, wn, cu, ln, up) in enumerate(specs):
        q = np.linspace(0, 1, 90)
        h = np.radians(th) + np.radians(38) * wn * np.sin(np.pi * 1.9 * q) * ss(.05, .5, q) + 2 * np.pi * cu * np.clip((q - .56) / .44, 0, 1) ** 2.0
        d = np.stack([np.sin(h), np.cos(h)], 1) * ln / 89
        xz = np.vstack([[0, 0], np.cumsum(d, 0)[:-1]]) + [np.sin(np.radians(th)) * .022, np.cos(np.radians(th)) * .022 + .012]
        rad = np.hypot(*(xz - [0, .012]).T)
        r1 = ar(q)[0]
        y = r1 * .80 + (.078 - r1 * .80) * (1 - ss(.02, .155, rad)) ** 1.25 + .010 * np.sin(q * 9 + i * 2.1) * ss(.3, .5, q) * ss(.95, .7, q) - .012 * (rad / .45) ** 2 + (up + .012 * (i % 2)) * ss(.72, 1., q)
        paths.append(Path(np.stack([xz[:, 0], y, xz[:, 1]], 1)[::4].tolist() + [[xz[-1, 0], y[-1], xz[-1, 1]]], up=(0, 1, 0)))
    soft = Soft(.0085)
    q = np.linspace(0, .45, 14)                                           # only the head grows into the arms, the mantle hangs free over them
    c, *_ = spine(q)
    soft.chain(c, np.mean(table(RAD)(q), 0))
    for p in paths:
        q = np.linspace(.0, .62, 16)
        soft.chain(p(q)[0], np.mean(ar(q), 0) * .97)

    def section(u, a, r1, r2):
        """Round above, flat below where the suckers sit."""
        c, s_ = np.cos(a), np.sin(a)
        return np.where(c > 0, r1 * c, r1 * .72 * np.sign(c) * np.abs(c) ** .55), r2 * np.sign(s_) * np.abs(s_) ** .85

    EYE = np.array([.0315, .1270, .0170])                                 # raised eyes on the sides of the head
    b = Patch(at, 'bag', (0, 0, 520, 264), bag, out='away', wrap=True)
    head = ss(.47, .36, b.u)
    b.move(coarse(lambda P: soft.join(P, 0)[0] - P, b.P0, 8) * head[..., None])
    P = b.P
    ex = np.stack([np.abs(P[..., 0]) - EYE[0], P[..., 1] - EYE[1], P[..., 2] - EYE[2]], -1)
    e = np.linalg.norm(ex / [1.0, 1., 1.15], axis=-1)
    b.lift(.0125 * bell(e, .0185) * ss(.004, .018, np.abs(P[..., 0])))    # eye turrets
    b.lift(-.0040 * bell(np.linalg.norm((P - [0, .150, .004]) / [1., 1., 1.6], axis=-1), .013) + .0035 * (fbm3(P * 34, 3, 9) - .5) * ss(.35, .6, b.u) * ss(1, .9, b.u))
    hull = Hull([(b, False)], 3)
    b.near, b.skin = hull.near, hull.skin

    # skin: pale cobbles in a dark net, clouds of rust and cream --------------------------------------------------------------
    def hide(P, scale=1., seed=3):
        f1, ed, rn = cobbles((P + .0016 * (fbm3(P * 130, 2, seed + 7)[..., None] - .5)) * (205 * scale), seed)
        g1, eg, rg = cobbles(P * (520 * scale), seed + 5)
        n, m = fbm3(P * 17, 4, seed + 1), fbm3(P * 42, 3, seed + 2)
        net = (1 - ss(.0, .22, ed)) * (.35 + .65 * ss(.35, .62, fbm3(P * 24, 3, seed + 4)))
        c = pwc([(0, '#6d4229'), (.35, '#93623d'), (.60, '#b58a5c'), (.82, '#cdb184'), (1, '#ddcaa4')], np.clip(.42 + 1.45 * (n - .5) + .22 * (rn - .5) + .60 * (m - .5), 0, 1))
        c = mix(c, '#7c3a26', ss(.56, .74, fbm3(P * 12, 3, seed + 9)) * .45)
        c = mix(c, '#432a1e', net * (.42 + .3 * m)); c = c * (1 - .12 * (1 - ss(.0, .16, eg)))[..., None]
        h = .00046 * ss(0, .40, ed) + .00016 * ss(0, .3, eg) + .0010 * (n - .5)
        return c, h, n, net
    c, h, n, net = hide(P)
    c = mix(c, c * .55, bell(e - .0145, .0060) * .55)                     # darker round the eyes
    c = mix(c, '#4a2c1f', ss(.55, .75, fbm3(P * [30, 9, 30], 3, 31)) * ss(.30, .12, b.u) * .45)
    fr = bell(np.linalg.norm((P - [0, .122, .043]) / [.7, 1., 1.], axis=-1), .0085)
    c = mix(c, '#e6d9b8', fr * .55 * (1 - net))                           # pale mark between the eyes
    fold = ss(-.004, .003, coarse(lambda P: (lambda a: a[0] - a[1:].min(0))(soft.each(P)), b.P, 6)) * head      # where the arms take over: plain and dark
    c = mix(c, '#5f3f2c', fold * .85)
    b.carve(h * (1 - fold))
    b.put(c, 1, .50 + .14 * net - .10 * (n - .5), 0, 1 - .30 * net)

    # one arm painted for all of them: u along, v round (0 = back, .5 = the sucker side)
    A = Patch(at, 'arm', (0, 272, 1024, 176), tube(paths[0], AR, section), out='away', wrap=True)
    L_ = paths[0].length
    u, v = A.u, A.v
    a = 2 * np.pi * v
    r1, r2 = ar(u)
    flat = np.stack([(u * L_), r2 * np.sin(a), r1 * np.cos(a)], -1) + [0, 0, 1.]            # pattern in the arm's own space, so it follows the curl
    c, h, n, net = hide(flat, 1.18, 12)
    under = ss(.05, -.35, np.cos(a))
    c = mix(c, mix('#d9c3a4', '#efe0c6', n), under * .92)
    band = ss(.52, .70, fbm(u * 26, a * .6 + 3, 3, 8)) * (1 - under)
    c = mix(c, '#5a3524', band * .55)
    # suckers: two rows that get smaller toward the tip
    lg = np.linspace(0, 1, 4000)
    w = ar(lg)[1]
    cnt = np.concatenate([[0], np.cumsum(L_ / 3999 / (np.maximum(w[1:], .0012) * .78))])
    k = np.interp(u, lg, cnt)
    sk, rim, cup = np.zeros(u.shape, F), np.zeros(u.shape, F), np.zeros(u.shape, F)
    for side in (-1, 1):
        ph = np.mod(k + .25 * side, 1) - .5
        va = .5 + side * .108                                             # position round the arm
        q = np.hypot(ph / .44, (v - va) / .070)
        sk = np.maximum(sk, 1 - ss(.88, 1.06, q)); rim = np.maximum(rim, bell(q - .80, .16)); cup = np.maximum(cup, 1 - ss(.30, .62, q))
    ok = ss(.02, .06, u) * ss(1., .97, u)
    c = mix(c, '#e9dcc8', sk * ok * .9); c = mix(c, '#b99a86', cup * ok * .75); c = mix(c, '#f6eee0', rim * ok * .5); c = mix(c, '#7a5a48', bell(np.abs(v - .5) - .19, .010) * ok * .35)
    A.carve(h * (1 - under) + ok * (.0011 * sk * (r2 / .02) + .0008 * rim * (r2 / .02) - .0022 * cup * (r2 / .02)))
    A.carve(A.R * (np.clip((r1 + r2) / .018, .15, 1) - 1)); A.own_relief(L_, 2 * np.pi * np.sqrt((r1 ** 2 + r2 ** 2) / 2) * .95)
    A.put(c, 1, .48 + .1 * net * (1 - under), 0, 1 - .30 * net * (1 - under) - .35 * cup * ok)
    ap = []
    for p in paths:                                                       # the other arms use the same picture
        q = Patch.__new__(Patch)
        q.__dict__.update(A.__dict__)
        q.fn = tube(p, AR, section)
        q.P0 = np.asarray(q.fn(u[::2, ::4], v[::2, ::4]), float)
        ap.append(q)

    # skin between the arms: from the middle of one arm to the middle of the next, so its edges are always inside them --------------------
    def web(i, t0=.02, t1=.265):
        p, q = paths[i], paths[(i + 1) % 8]

        def fn(u, v):
            u, v = np.asarray(u, float), np.asarray(v, float)
            t = t0 + (t1 - t0) * u * (1 - .42 * np.sin(np.pi * v))
            A, B = p(t)[0], q(t)[0]
            x = v[..., None]
            P = A * (1 - x) + B * x
            hang = (1 - np.abs(2 * v - 1) ** 2.4) * ss(.05, 1.1, u)          # high between the roots, then hanging between the arms
            P[..., 1] = np.maximum(P[..., 1] + ar(t)[0] * (.62 - .42 * u) - hang * np.minimum(np.linalg.norm(A - B, axis=-1) * .30, P[..., 1] * .9), .0015)
            return P
        return fn
    wide = web(0)
    W = Patch(at, 'web', (528, 176, 240, 88), wide, out=(0, 1, 0))
    c, h, n, net = hide(W.P0 * [1, .5, 1] + 2, 1., 21)
    c = mix(c, '#a57a5a', .25); c = c * (1 - .18 * np.sin(np.pi * W.v) * ss(1, .5, W.u))[..., None]
    c = mix(c, '#d2b48e', ss(.90, 1., W.u) * .5)
    W.carve(h * .7); W.put(c, 1, .5 + .12 * net, 0, 1 - .28 * net)

    # eyes: a pale iris with a flat black bar --------------------------------------------------------------------------------------
    u_, v_ = np.unravel_index(np.argmin(np.linalg.norm((b.P - (EYE + [.011, .003, .001])), axis=-1)), b.u.shape)
    p0, n0 = b.P[u_, v_], b.N[u_, v_]
    I = Eye(at, 'eye', (528, 0, 120, 120), (528, 128, 256, 40), b, p0, unit(n0 * .5 + [.9, .10, .12]), .0098, bulge=.62, lid=(1.70, .22), open_=.80, lift=-.10)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1, f2 = fbm(np.cos(an) * 7 + rr * 2, np.sin(an) * 7 + 5, 4, 4), vnoise(I.X * 30, I.Y * 30, 6)
    c = pwc([(0, '#d8b45e'), (.45, '#e4d29a'), (1, '#b98f4c')], np.clip(rr + .7 * (f1 - .5), 0, 1)) * (.72 + .5 * f1 + .12 * (f2 - .5))[..., None]
    c = mix(c, '#8a4a2a', ss(.55, .72, f1) * .5)
    bar = np.maximum(np.abs(I.X) / .66, np.abs(I.Y + .05 * np.cos(I.X * 3)) / .17)
    bar = (np.abs(I.X / .68) ** 4 + np.abs((I.Y + .04 * np.cos(I.X * 3)) / .165) ** 4) ** .25
    c = mix(c, '#5d3a20', bell(bar - 1.12, .14) * .6); c = mix(c, '#060505', 1 - ss(.92, 1.05, bar)); c = c * (1 - .55 * ss(.80, 1.05, rr))[..., None]
    I.ball.put(c, 1, .07, 0, 1 - .3 * ss(.8, 1, rr))
    c, h, n, net = hide(I.lid.P, 1.5, 3)
    I.lid.carve(h * .7)
    I.lid.put(mix(mix(hull.skin(I.lid.P, 3), c, ss(1, .6, I.lid.v) * .6), '#33201a', ss(.34, .04, I.lid.v) * .85), 1, .46, 0, 1 - .3 * ss(.3, 0, I.lid.v))

    # siphon and papillae
    sp = Path([(.026, .092, -.012), (.041, .087, .000), (.055, .083, .014), (.0625, .0830, .026)], up=(0, 1, 0))
    S = Patch(at, 'siphon', (792, 0, 120, 88), tube(sp, [(0, .0125, .0125), (.4, .0098, .0098), (.8, .0074, .0078), (.95, .0078, .0082), (1, .0070, .0074)]), out='away', wrap=True)
    c, h, n, net = hide(S.P, 1.5, 5)
    S.carve(h * .5); S.put(mix(mix(c, '#c9ab8c', .35), '#2a1a16', ss(.95, 1, S.u) * .9), 1, .5)
    flat_rect(at, 'pap', (792, 96, 64, 32), lambda u, v: (mix(mix('#6d4630', '#9a7049', fbm(u * 6, v * 6, 3, 3)), '#ad8258', bell(np.hypot(u - .5, v - .5), .16) * .7), .55))

    # meshes ---------------------------------------------------------------------------------------------------------------------------
    breath = lambda P, u, v: (np.clip((-.004 - P[:, 2]) / .05, 0, 1) * ss(.42, .60, u), 0, 0)
    L = [Mesh() for _ in range(3)]
    B0 = [.09, .14, .19, .235, .275, .31, .345, .385, .43, .48, .53, .585, .64, .70, .76, .82, .875, .92, .955, .98, 1]
    b.mesh(L[0], B0, 18, breath, fix=close_v, pole=(0, 1))
    b.mesh(L[1], [.09, .18, .26, .33, .42, .53, .66, .80, .92, 1], 10, breath, fix=close_v, pole=(0, 1), sig=(9, 9))
    b.mesh(L[2], [.09, .25, .42, .66, .90, 1], 5, breath, fix=close_v, pole=(0, 1), sig=(14, 14))
    t_web = lambda u, v: .02 + .245 * u * (1 - .42 * np.sin(np.pi * v))
    for i, q in enumerate(ap):
        w = lambda P, u, v, i=i: (0, np.clip(u, 0, 1) ** 1.6, (i + .5) / 8)

        def fix(P, N, u, v, i=i, how=(.5, .004)):
            P, N = close_v(P, N, u, v)
            k = u < .30
            t = ss(.30, .20, u[k])[:, None]
            J, g = soft.join(P[k], i + 1, 5, .02, *how)
            P[k] += (J - P[k]) * t
            N[k] = unit(N[k] * (1 - t) + g * t)
            return P, N
        # normals of this arm from its own shape, not from the painted one
        def point(u, v, sig=0, part=None, q=q):
            u, v = np.asarray(u, float), np.asarray(v, float)
            e = 2e-3
            ui = np.clip(u, .004, .992)
            du, dv = q.fn(ui + e, v) - q.fn(ui - e, v), q.fn(ui, v + e) - q.fn(ui, v - e)
            n = np.cross(du, dv)
            P = q.fn(u, v)
            c = paths[i](u)[0]
            return P, unit(n * np.sign(((P - c) * n).sum(-1, keepdims=True) + 1e-15))
        q.point = point
        U0 = np.concatenate([np.linspace(.03, .60, 13), np.linspace(.60, 1, 14)[1:]])
        q.mesh(L[0], U0, [0, .11, .23, .36, .5, .64, .77, .89, 1], w, fix=fix, bake=i == 0, pole=(0, 1))
        q.mesh(L[1], [.02, .11, .21, .32, .43, .53, .62, .70, .775, .84, .90, .95, 1], [0, .22, .5, .78, 1], w, fix=lambda *a, f=fix: f(*a, how=(.8, .007)), bake=False, pole=(0, 1))
        q.mesh(L[2], [0, .16, .38, .60, .74, .87, 1], [0, .35, .65, 1], w, fix=close_v, bake=False, pole=(0, 1))
        fw = web(i)

        def wp(u, v, fw=fw):
            u, v = np.asarray(u, float), np.asarray(v, float)
            e = 2e-3
            P = fw(u, v)
            n = unit(np.cross(fw(np.clip(u, .01, .99) + e, v) - fw(np.clip(u, .01, .99) - e, v), fw(u, np.clip(v, .01, .99) + e) - fw(u, np.clip(v, .01, .99) - e)))
            return P, n * np.where(n[..., 1:2] < 0, -1, 1)
        for m, us, vs in ((L[0], [0, .2, .4, .62, .82, 1], [0, .12, .27, .5, .73, .88, 1]), (L[1], [0, .4, .72, 1], [0, .25, .5, .75, 1]), (L[2], [.0, 1], [0, .5, 1])):
            U, V = (a.ravel() for a in np.meshgrid(us, vs))
            Pw, Nw = wp(U, V)
            t = (ss(.62, .30, U) * ss(0, .55, 1 - np.abs(2 * V - 1)))[:, None]             # near the head it is the skin of the notch between two arms
            d = soft.fuse(Pw, 6, .03); g = unit(soft.grad(Pw + d))
            low = .0005 + np.clip((.0045 - soft.each(Pw + d)[[i + 1, (i + 1) % 8 + 1]].min(0)) * .8, 0, .004)
            Pw, Nw = Pw + (d - g * low[:, None]) * t, unit(Nw * (1 - t) + g * t)
            W.emit(m, Pw, Nw, U, V, hull_idx(Pw, Nw, len(vs), len(us)), lambda P, u, v: (0, (t_web(u, v)) ** 1.6, (i + .5 + ss(.2, .8, v)) / 8 if i < 7 else (i + .5) / 8 * (1 - ss(.2, .8, v)) + .5 / 8 * ss(.2, .8, v)), bake=i == 0)
    I.mesh(L[0], 14, rings=(.5, 1.0), lids=(0, .15, .4, .7, 1)); I.mesh(L[1], 7, (1.,), None)
    S.mesh(L[0], 6, 8, lambda P, u, v: (0, 0, 0, u), fix=close_v); S.mesh(L[1], 2, 4, lambda P, u, v: (0, 0, 0, u), fix=close_v)
    pp = []
    for q, h, r in (((.0300, .1530, .0165), .0068, .0058), ((.0360, .1500, .0050), .0042, .0048), ((.024, .188, -.080), .0034, .0056), ((.033, .176, -.126), .0028, .0050), ((.012, .190, -.112), .0026, .0046), ((0, .194, -.062), .0032, .0056), ((0, .176, -.146), .0027, .0050)):
        a, n, _, _ = hull.near(np.array([q]))
        for f in ((1, FLIP) if q[0] > 0 else (1,)):
            pp.append((a[0] * f, n[0] * f, h, r))
    bw = lambda P, U, V: (np.clip((-.004 - P[:, 2]) / .05, 0, 1), 0, 0)
    domes(L[0], at, 'pap', [a for a, *_ in pp], [unit(n + [0, .3, 0]) for a, n, h, r in pp], [r for *_, r in pp], [h for a, n, h, r in pp], seg=7, w=bw)
    cones(L[1], at, 'pap', [a - n * .001 for a, n, h, r in pp], [a + unit(n + [0, .3, 0]) * h for a, n, h, r in pp], [r for *_, r in pp], seg=3, w=bw)
    a = np.arange(8) * np.pi / 4                                          # the dark inside of the siphon
    c, t, b_, s_ = (q[0] for q in sp(np.array([.90])))
    ring = c + (b_ * np.cos(a)[:, None] + s_ * np.sin(a)[:, None]) * .0072
    S.emit(L[0], np.vstack([c[None], ring]), np.tile(t, (9, 1)), np.full(9, .992), np.full(9, .5), np.stack([0 * a, 1 + np.arange(8), 1 + (np.arange(8) + 1) % 8], 1).astype(int), lambda P, u, v: (0, 0, 0, .9), bake=False)
    move = ('float b = sin(t * 1.5) * .5 + .5 * sin(t * 1.5 - .6); p += (p - vec3(0., .135, -.09)) * vec3(1., 1., .5) * sway.r * b * mix(.045, .10, k); '
            'float g = sway.g, f = t * .75 + sway.b * 43. - g * 3.2; p += vec3(sin(f), .55 + .45 * sin(f * .83 + 2.), cos(f * .91)) * g * g * mix(.022, .050, k); '
            'p.y += max(0., sin(t * .33 + sway.b * 21.)) * g * (1. - g) * .05; p.x += sway.a * b * .004; p *= 1.;')
    info = dict(common='Common octopus', latin='Octopus vulgaris', length=.9, speed=.12, move=move)
    return finish('octopus', [(f'octopus_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(1024, 512), osize=(256, 128), info=info)


# ------------------------------------------------------------------ common cuttlefish (Sepia officinalis), 35 cm with its arms
def cuttlefish(path):
    """COLOR_0: R = breathing (mantle), G = fin skirt (1 at the edge), B = along the arms, A = phase of an arm."""
    at = Atlas(512, 512)
    ORG = .046
    EYE = np.array([.0385, .0075, .0560])

    def hide(P, seed=3):
        """Sandy skin full of tiny colour cells. Returns colour, large and small noise."""
        n, m = fbm3(P * 26, 4, seed), fbm3(P * 110, 3, seed + 1)
        dc, rc = cells3(P * 620, seed + 2, .95)
        c = pwc([(0, '#7a6344'), (.4, '#a18a62'), (.7, '#bda680'), (1, '#d4c29c')], np.clip(.52 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
        c = mix(c, '#4d3522', (1 - ss(.18, .36, dc)) * (.25 + .45 * rc)); return c, n, m

    b = Body(at, (0, 0, 512, 228), 1., end=.2205, nose=None, org=ORG,
             top=[(0, .0290), (.006, .0325), (.03, .0372), (.06, .0390), (.10, .0378), (.14, .0328), (.17, .0258), (.195, .0168), (.209, .0095), (.217, .0045), (.2205, .0012)],
             bot=[(0, -.0215), (.006, -.0262), (.03, -.0312), (.06, -.0335), (.10, -.0320), (.14, -.0270), (.17, -.0208), (.195, -.0135), (.209, -.0080), (.217, -.0040), (.2205, -.0010)],
             wid=[(0, .0375), (.006, .0420), (.03, .0480), (.06, .0525), (.10, .0525), (.14, .0462), (.17, .0365), (.195, .0232), (.209, .0140), (.217, .0070), (.2205, .0016)],
             mid=.46, kt=.98, kb=.95, dens=[(0, 1.1), (.22, 1.)])
    s, x, y = b.s, b.P0[..., 0], b.P0[..., 1]
    # the free front edge: a blunt point over the neck, cut back below; rolled in like a collar
    f = ss(.055, 0, s)
    V = np.stack([0 * x, 0 * x, -.021 * f * ss(.012, -.020, y) - .009 * f * ss(.0, .042, x) * (y > 0)], -1)
    b.move(V.astype(F))
    q = np.clip(1 - s / .0055, 0, 1)
    b.move(-b.N0 * (.0040 * (1 - np.sqrt(np.maximum(1 - q * q, 0))))[..., None])
    n, m = fbm3(b.P0 * 26, 4, 3), fbm3(b.P0 * 110, 3, 4)
    b.lift(.0022 * (n - .5) + .0016 * bell(x, .012) * (y > 0) * ss(.02, .05, s) * ss(.21, .17, s)); b.finish_shape(2)
    P = b.P0
    c, n, m = hide(P)
    up = ss(-.004, .010, y)
    z = P[..., 2]
    # zebra: wavy bars that run out from a dark spindle along the back
    sp = np.abs(x) / np.maximum(.0165 * np.sqrt(np.clip(1 - ((s - .105) / .098) ** 2, 0, 1)), 1e-4)
    w1 = fbm(x * 46, s * 30, 4, 7) - .5
    bar = np.sin(2 * np.pi * (s / .0118 - .95 * np.abs(x) / .03 + 1.35 * w1 * 2 + .25 * np.sin(np.abs(x) * 260 + 6 * w1)))
    zeb = ss(-.10, .50, bar) * ss(1.0, 1.25, sp) * ss(.003, .012, y) * ss(.012, .03, s) * ss(.212, .195, s)
    c = mix(c, '#45301f', zeb * (.62 + .3 * m)); c = mix(c, '#e0d3b4', ss(.35, .9, -bar) * ss(1.0, 1.25, sp) * up * .32 * ss(.012, .03, s))
    c = mix(c, '#5b432c', ss(1.05, .7, sp) * .55 * (.6 + .6 * m)); c = mix(c, '#efe6cc', bell(sp - 1.08, .09) * .6 * (y > 0))
    dc, rc = cells3(P / .0135, 11, .9)
    dot = (1 - ss(.10, .19, dc)) * (rc < .45) * up
    c = mix(c, '#f3ecd6', dot * .85)
    c = mix(c, mix('#cfc8b0', '#bcd0c0', ss(.4, .65, n)), ss(.002, -.012, y) * .82)                 # pale, faintly green belly
    c = mix(c, '#4d3522', ss(.56, .70, fbm3(P * 60, 3, 19)) * ss(-.002, -.010, y) * ss(-.030, -.016, y) * .45)
    c = mix(c, '#f1ead6', bell(s - .0042, .0016) * .5); c = mix(c, '#3a2718', bell(s - .0085, .0030) * .30 * up)
    b.carve(.0009 * dot + .0005 * (m - .5) + .00025 * (fbm3(P * 420, 2, 6) - .5) - .0002 * zeb)
    b.put(c, 1, .44 + .1 * (m - .5), 0, 1 - .4 * ss(.004, 0, s))

    # head ------------------------------------------------------------------------------------------------------------------------------------
    hd = Body(at, (0, 232, 200, 132), 1., end=.080, nose=(0, -.0010), org=.092, name='head',
              top=[(.002, .0075), (.007, .0145), (.016, .0205), (.028, .0245), (.040, .0262), (.052, .0258), (.066, .0240), (.080, .0215)],
              bot=[(.002, -.0095), (.007, -.0165), (.016, -.0220), (.028, -.0255), (.040, -.0262), (.052, -.0250), (.066, -.0220), (.080, -.0185)],
              wid=[(.002, .0140), (.007, .0235), (.016, .0315), (.028, .0372), (.038, .0392), (.050, .0365), (.066, .0315), (.080, .0290)], mid=.5, kt=.86, kb=.9)
    P = hd.P0
    er = np.linalg.norm((P - EYE) / [1., .95, 1.1], axis=-1)
    hd.lift(.0085 * bell(er, .0150) - .0022 * bell(er, .0085) + .0016 * (fbm3(P * 40, 3, 8) - .5)); hd.finish_shape(2)
    c, n, m = hide(hd.P0, 9)
    c = mix(c, '#4d3522', ss(.50, .68, fbm3(P * 48, 3, 13)) * ss(-.006, .008, P[..., 1]) * .55)
    c = mix(c, '#e8ddc2', bell(er - .0165, .0022) * .35); c = mix(c, '#3b2819', bell(er - .0128, .0022) * .45)
    st = np.sin(np.arctan2(P[..., 0], P[..., 1] + .004) * 8 + 5 * (n - .5))
    c = mix(c, '#efe6cc', ss(.75, 1., st) * ss(.030, .005, hd.s) * .5); c = mix(c, mix('#cfc8b0', '#bcd0c0', n), ss(-.004, -.016, P[..., 1]) * .7)
    hd.carve(.0005 * (m - .5)); hd.put(c, 1, .44, 0, 1 - .35 * ss(.055, .080, hd.s) - .3 * bell(er - .0125, .003))

    # skirt, arms, siphon ---------------------------------------------------------------------------------------------------------------------------
    S0, S1 = .0085, .2160

    def skirt(u, v):
        """u front .. back, v root .. edge"""
        sa = S0 + (S1 - S0) * np.asarray(u, float)
        t_, b_ = b.top(sa), b.bot(sa)
        w = .0245 * np.clip(u / .10, 0, 1) ** .6 * np.clip((1.02 - u) / .05, 0, 1) ** .5 * (1 + .10 * np.sin(u * 34))
        dx = np.gradient(b.wid(np.linspace(S0, S1, 400)), np.linspace(S0, S1, 400))
        g = np.interp(sa, np.linspace(S0, S1, 400), ndimage.gaussian_filter1d(dx, 9))
        nx, nz = 1 / np.sqrt(1 + g * g), g / np.sqrt(1 + g * g)
        v = np.asarray(v, float)
        yy = b_ + (t_ - b_) * .46 + v * (.0040 * np.sin(u * 27.) - .0015) - .003 * v * v
        cut = -.009 * ss(.055, 0, sa)
        return np.stack([b.wid(sa) - .0020 + nx * w * v, yy, ORG - sa + cut + nz * w * v], -1)
    K_ = Patch(at, 'skirt', (0, 368, 512, 48), skirt, out=(0, 1, 0))
    u, v = K_.u, K_.v
    n, m = fbm(u * 30, v * 3, 4, 5), fbm(u * 140, v * 5, 3, 6)
    c = mix(pwc([(0, '#8f7a56'), (.5, '#a39478'), (1, '#b4ab98')], np.clip(v + .3 * (n - .5), 0, 1)), '#5f4a32', ss(.52, .70, m) * .45)
    c = mix(c, '#f0ead8', bell(v - .16, .045) * .75 + bell(v - .955, .035) * .6); c = mix(c, '#6d88a0', ss(.70, .92, v) * .30)
    K_.carve(.0003 * np.sin(u * 420) * ss(.1, .4, v)); K_.put(c, 1, .42, 0, 1 - .3 * ss(.12, 0, v))

    A = Patch(at, 'arm', (204, 232, 220, 52), lambda u, v: np.stack([0 * u, v * .05, u * .10], -1), out=(1, 0, 0))
    u, v = A.u, A.v                                                        # v: 0 the outer side .. 1 the inner side with the suckers
    n, m = fbm(u * 9, v * 4, 4, 5), fbm(u * 40, v * 16, 3, 6)
    c = pwc([(0, '#7f684a'), (.5, '#a48e68'), (1, '#c4ae88')], np.clip(.5 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
    c = mix(c, '#4a3524', ss(.1, .7, np.sin(u * 30 + 5 * (n - .5) * 2)) * ss(.62, .40, v) * .5); c = mix(c, '#f2ead6', bell(v - .30, .045) * ss(.02, .15, u) * ss(1., .85, u) * .85)
    dc, *_ = cells(u * 54, v * 9, 4, .5)
    c = mix(c, mix('#d9c8a8', '#f4ecdc', 1 - ss(.18, .30, dc)), ss(.70, .80, v))
    A.carve(.0004 * (m - .5) + .0005 * (1 - ss(.15, .4, dc)) * ss(.70, .80, v)); A.own_relief(.10, .05); A.put(c, 1, .44)
    I = Eye(at, 'eye', (204, 288, 76, 76), (284, 288, 140, 28), hd, EYE + [.0050, .0006, .0010], unit(np.array([1., .10, .28])), .0098, bulge=.50, lid=(1.55, .20), open_=.86, lift=.02)
    X, Y = I.X, I.Y
    rr, an = np.hypot(X, Y), np.arctan2(Y, X)
    f1 = fbm(np.cos(an) * 6 + rr * 2, np.sin(an) * 6 + 5, 4, 4)
    c = pwc([(0, '#8d7a4c'), (.5, '#c3ab70'), (1, '#7a6238')], np.clip(rr + .6 * (f1 - .5), 0, 1)) * (.75 + .5 * f1)[..., None]
    # the W: a sagging dark band with a peak in the middle
    w_ = np.abs(Y - (-.30 + 1.05 * np.abs(np.abs(X) - .37))) - (.115 + .05 * bell(np.abs(X) - .37, .16))
    W_ = np.maximum(w_, np.abs(X) - .70)
    c = mix(c, '#f4edd4', bell(W_ - .050, .038) * .85); c = mix(c, '#050504', ss(.020, -.020, W_)); c = mix(c, '#2d2010', ss(.86, 1.02, rr) * .8)
    I.ball.put(c, 1, .07)
    c, n, m = hide(I.lid.P, 15)
    I.lid.put(mix(mix(c, '#e8ddc2', bell(I.lid.v - .5, .2) * .4), '#2f2014', ss(.34, .05, I.lid.v) * .85), 1, .42, 0, 1 - .3 * ss(.3, 0, I.lid.v))
    hd.dab('#0d0a07', 1 - ss(.0050, .0078, np.linalg.norm((P - EYE) * [.25, 1.3, 1.], axis=-1)), .15)
    flat_rect(at, 'pap', (284, 320, 56, 24), lambda u, v: (mix(mix('#8a7350', '#c3ae86', fbm(u * 6, v * 6, 3, 3)), '#efe6cc', bell(np.hypot(u - .5, v - .5), .2) * .8), .5))
    sp_ = Path([(0, -.0195, .058), (0, -.0265, .074), (0, -.0300, .089), (0, -.0312, .098)], up=(0, 1, 0))
    Sf = Patch(at, 'siphon', (344, 320, 80, 44), tube(sp_, [(0, .0080, .0105), (.5, .0062, .0078), (.93, .0046, .0056), (1, .0038, .0046)]), wrap=True)
    c, n, m = hide(Sf.P0, 21); Sf.put(mix(mix(c, '#d5cdb6', .6), '#1b1410', ss(.955, .985, Sf.u)), 1, .45)

    # meshes ---------------------------------------------------------------------------------------------------------------------------------------------------
    nil = lambda P, u, v: (0, 0, 0)
    wb = lambda P, u, v: (np.sin(np.pi * np.clip((ORG - P[:, 2]) / .22, 0, 1)) ** .7, 0, 0)
    L = [Mesh() for _ in range(3)]
    b.mesh(L[0], b.u_of_s(np.array([0, .0022, .0065, .018, .034, .054, .076, .098, .120, .142, .162, .180, .195, .208, .216, .2200])), [0, .13, .26, .39, .50, .62, .75, .88, 1], wb, both=True, seam=True, sig=(1, 1), pole=(0, 1))
    b.mesh(L[1], b.u_of_s(np.array([0, .010, .050, .100, .150, .190, .2200])), [0, .24, .50, .75, 1], wb, both=True, seam=True, sig=(6, 6), pole=(0, 1))
    b.mesh(L[2], b.u_of_s(np.array([0, .070, .160, .2200])), [0, .50, 1], wb, both=True, seam=True, sig=(9, 9), pole=(0, 1))
    hd.mesh(L[0], hd.u_of_s(np.array([0, .004, .012, .022, .030, .038, .046, .056, .080])), [0, .16, .30, .42, .56, .70, .85, 1], nil, both=True, seam=True, sig=(1, 1), pole=(1, 0))
    hd.mesh(L[1], hd.u_of_s(np.array([0, .014, .036, .080])), [0, .32, .62, 1], nil, both=True, seam=True, sig=(5, 5), pole=(1, 0))
    hd.mesh(L[2], hd.u_of_s(np.array([0, .034, .080])), [0, .5, 1], nil, both=True, seam=True, sig=(8, 8), pole=(1, 0))
    wk = lambda P, u, v: (0, np.clip(v, 0, 1), 0)
    K_.mesh(L[0], 26, [0, .45, 1], wk, both=True); K_.mesh(L[1], 11, [0, 1], wk, both=True, bake=False); K_.mesh(L[2], 5, [0, 1], wk, both=True, bake=False)
    I.mesh(L[0], 14, (.5, 1.), (0, .3, .65, 1), nil); I.mesh(L[1], 7, (1.,), None, nil)
    Sf.mesh(L[0], [0, .5, .93, 1], 6, nil, fix=close_v)
    for i, (deg, ln, fat, dr) in enumerate(((20, .094, 1.0, 0.), (60, .092, .95, -.001), (108, .090, .95, -.003), (152, .096, 1.15, -.005))):
        a = np.radians(deg)
        r0 = np.array([np.sin(a) * .0215, np.cos(a) * .0150 - .001, .066])
        q = np.linspace(0, 1, 60)[:, None]
        tip = np.array([r0[0] * .42 + .0035, r0[1] * .42 - .0285, .066 + ln])
        md = np.array([r0[0] * 1.12, r0[1] * 1.0 - .0045, .066 + ln * .52])
        C_ = curve((r0, md, tip), 60)
        for lod, k, sides in ((0, [0, .14, .30, .48, .66, .82, .93, 1], 6), (1, [0, .45, .85, 1], 3), (2, [0, .55, 1], 3)):
            if lod == 2 and i in (1, 2):
                continue
            k = np.array(k)
            j = np.round(k * 59).astype(int)
            R = np.stack([pw([(0, .0092), (.3, .0088), (.6, .0070), (.85, .0040), (1, .0003)], k), pw([(0, .0110), (.3, .0112), (.6, .0094), (.85, .0054), (1, .0003)], k)], 1) * fat * (1, 1.1, 1.7)[lod]
            w = np.zeros((len(k), 4)); w[:, 2] = k ** 1.4; w[:, 3] = (i + .5) / 4 * .5
            for fl in (False, True):
                w2 = w.copy(); w2[:, 3] += .45 * fl
                stalk(L[lod], at, 'arm', C_[j], R, w2, sides, k, vs=(0, 2.), up=(np.sin(a), np.cos(a), 0), flip=fl)
    pp = [(q_, v_) for q_, v_ in ((.040, .20), (.066, .27), (.092, .18), (.118, .27), (.146, .19), (.168, .28), (.055, .37), (.130, .37))]
    B, N_ = b.point(b.u_of_s(np.array([p[0] for p in pp])), np.array([p[1] for p in pp]))
    domes(L[0], at, 'pap', B, N_ + [0, .25, 0], [.0030] * len(pp), [.0028] * len(pp), seg=5, both=True, w=lambda P, u, v: (np.sin(np.pi * np.clip((ORG - P[:, 2]) / .22, 0, 1)) ** .7, 0, 0))
    move = ('float b = sin(t * 2.2) * .5 + .5 * sin(t * 2.2 - .7); p *= vec3(1. + sway.r * .045 * b, 1. + sway.r * .06 * b, 1.); float f = p.z * 72. - sign(p.x) * .3; p.y += sway.g * (.0095 * sin(t * 5.5 + f) * mix(.7, 1.3, k)); p.z += sway.g * .003 * cos(t * 5.5 + f); '
            'float g = sway.b, h = sway.a * 6.28; p.x += g * (.0045 * sin(t * .8 + h) + .0020 * sin(t * 1.9 + h * 2.)); p.y += g * (.0050 * sin(t * .63 + h * 1.4) + .016 * k - .004); p.y += .0025 * sin(t * .9);')
    info = dict(common='Common cuttlefish', latin='Sepia officinalis', length=.35, speed=.25, move=move)
    return finish('cuttlefish', [(f'cuttlefish_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)
