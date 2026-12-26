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
        c = pwc([(0, '#5c452b'), (.4, '#806443'), (.7, '#9c8058'), (1, '#b89d74')], np.clip(.52 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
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
    c = mix(c, '#35210f', zeb * (.66 + .3 * m)); c = mix(c, '#d6c49c', ss(.35, .9, -bar) * ss(1.0, 1.25, sp) * up * .30 * ss(.012, .03, s))
    c = mix(c, '#4a331e', ss(1.05, .7, sp) * (.35 + .75 * ss(.40, .62, fbm3(P * 70, 4, 23)))); c = mix(c, '#e3d5b0', bell(sp - 1.08, .06) * .42 * (y > 0))
    dc, rc = cells3(P / .0135, 11, .9)
    dot = (1 - ss(.07, .14, dc)) * (rc < .40) * up
    c = mix(c, '#f3ecd6', dot * .85)
    c = mix(c, mix('#b9b096', '#a5bcaa', ss(.4, .65, n)), ss(.002, -.012, y) * .80)                 # pale, faintly green belly
    c = mix(c, '#4d3522', ss(.56, .70, fbm3(P * 60, 3, 19)) * ss(-.002, -.010, y) * ss(-.030, -.016, y) * .45)
    c = mix(c, '#e3d5b0', bell(s - .0040, .0012) * .4); c = mix(c, '#3a2718', bell(s - .0085, .0030) * .30 * up)
    b.carve(.0009 * dot + .0005 * (m - .5) + .00025 * (fbm3(P * 420, 2, 6) - .5) - .0002 * zeb)
    b.put(c, 1, .44 + .1 * (m - .5), 0, 1 - .4 * ss(.004, 0, s))

    # head ------------------------------------------------------------------------------------------------------------------------------------
    hd = Body(at, (0, 232, 200, 132), 1., end=.080, nose=(0, -.0010), org=.092, name='head',
              top=[(.002, .0075), (.007, .0145), (.016, .0205), (.028, .0245), (.040, .0262), (.052, .0258), (.066, .0240), (.080, .0215)],
              bot=[(.002, -.0095), (.007, -.0165), (.016, -.0220), (.028, -.0255), (.040, -.0262), (.052, -.0250), (.066, -.0220), (.080, -.0185)],
              wid=[(.002, .0140), (.007, .0235), (.016, .0315), (.028, .0372), (.038, .0392), (.050, .0365), (.066, .0315), (.080, .0290)], mid=.5, kt=.86, kb=.9)
    P = hd.P0
    er = np.linalg.norm((P - EYE) / [1., .95, 1.1], axis=-1)
    hd.lift(.0085 * bell(er, .0150) - .0040 * bell(er, .0095) + .0016 * (fbm3(P * 40, 3, 8) - .5)); hd.finish_shape(2)
    c, n, m = hide(hd.P0, 9)
    c = mix(c, '#4d3522', ss(.50, .68, fbm3(P * 48, 3, 13)) * ss(-.006, .008, P[..., 1]) * .55)
    c = mix(c, '#e8ddc2', bell(er - .0165, .0022) * .35); c = mix(c, '#3b2819', bell(er - .0128, .0022) * .45)
    st = np.sin(np.arctan2(P[..., 0], P[..., 1] + .004) * 8 + 5 * (n - .5))
    c = mix(c, '#efe6cc', ss(.75, 1., st) * ss(.030, .005, hd.s) * .5); c = mix(c, mix('#b9b096', '#a5bcaa', n), ss(-.004, -.016, P[..., 1]) * .7)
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
    c = mix(pwc([(0, '#7d6643'), (.5, '#8d7b5c'), (1, '#9c917c')], np.clip(v + .3 * (n - .5), 0, 1)), '#5f4a32', ss(.52, .70, m) * .45)
    c = mix(c, '#e8dfc6', bell(v - .16, .040) * .65 + bell(v - .955, .035) * .5); c = mix(c, '#6d88a0', ss(.70, .92, v) * .30)
    K_.carve(.0003 * np.sin(u * 420) * ss(.1, .4, v)); K_.put(c, 1, .42, 0, 1 - .3 * ss(.12, 0, v))

    A = Patch(at, 'arm', (204, 232, 220, 52), lambda u, v: np.stack([0 * u, v * .05, u * .10], -1), out=(1, 0, 0))
    u, v = A.u, A.v                                                        # v: 0 the outer side .. 1 the inner side with the suckers
    n, m = fbm(u * 9, v * 4, 4, 5), fbm(u * 40, v * 16, 3, 6)
    c = pwc([(0, '#5f482d'), (.5, '#84694a'), (1, '#a88e66')], np.clip(.5 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
    c = mix(c, '#4a3524', ss(.1, .7, np.sin(u * 30 + 5 * (n - .5) * 2)) * ss(.62, .40, v) * .5); c = mix(c, '#f2ead6', bell(v - .30, .045) * ss(.02, .15, u) * ss(1., .85, u) * .85)
    dc, *_ = cells(u * 54, v * 9, 4, .5)
    c = mix(c, mix('#d9c8a8', '#f4ecdc', 1 - ss(.18, .30, dc)), ss(.70, .80, v))
    A.carve(.0004 * (m - .5) + .0005 * (1 - ss(.15, .4, dc)) * ss(.70, .80, v)); A.own_relief(.10, .05); A.put(c, 1, .44)
    p0, n0, _, _ = hd.near((EYE + [.012, .001, .002])[None])
    I = Eye(at, 'eye', (204, 288, 76, 76), (284, 288, 140, 28), hd, p0[0], unit(n0[0] + [.6, .05, .20]), .0098, bulge=.48, lid=(1.62, .20), open_=.84, lift=.06)
    X, Y = I.X, I.Y
    rr, an = np.hypot(X, Y), np.arctan2(Y, X)
    f1 = fbm(np.cos(an) * 6 + rr * 2, np.sin(an) * 6 + 5, 4, 4)
    c = pwc([(0, '#8d7a4c'), (.5, '#c3ab70'), (1, '#7a6238')], np.clip(rr + .6 * (f1 - .5), 0, 1)) * (.75 + .5 * f1)[..., None]
    # the W: a sagging dark band with a peak in the middle
    w_ = np.abs(Y - (-.14 + .21 * np.cos(2 * np.pi * X / .76) - .05 * bell(X, .2))) - (.095 + .055 * bell(np.abs(X) - .38, .16))
    W_ = np.maximum(w_, np.abs(X) - .72)
    c = mix(c, '#f4edd4', bell(W_ - .050, .038) * .85); c = mix(c, '#050504', ss(.020, -.020, W_)); c = mix(c, '#2d2010', ss(.86, 1.02, rr) * .8)
    I.ball.put(c, 1, .07)
    c, n, m = hide(I.lid.P, 15)
    I.lid.put(mix(mix(c, '#e8ddc2', bell(I.lid.v - .5, .2) * .4), '#2f2014', ss(.34, .05, I.lid.v) * .85), 1, .42, 0, 1 - .3 * ss(.3, 0, I.lid.v))
    hd.dab('#0d0a07', 1 - ss(.0050, .0078, np.linalg.norm((P - EYE) * [.25, 1.3, 1.], axis=-1)), .15)
    flat_rect(at, 'pap', (284, 320, 56, 24), lambda u, v: (mix(mix('#6b5334', '#9c8058', fbm(u * 6, v * 6, 3, 3)), '#c9b48a', bell(np.hypot(u - .5, v - .5), .2) * .7), .5))
    sp_ = Path([(0, -.0195, .058), (0, -.0265, .074), (0, -.0300, .089), (0, -.0312, .098)], up=(0, 1, 0))
    Sf = Patch(at, 'siphon', (344, 320, 80, 44), tube(sp_, [(0, .0080, .0105), (.5, .0062, .0078), (.93, .0046, .0056), (1, .0038, .0046)]), wrap=True)
    c, n, m = hide(Sf.P0, 21); Sf.put(mix(mix(c, '#d5cdb6', .6), '#1b1410', ss(.955, .985, Sf.u)), 1, .45)

    # meshes ---------------------------------------------------------------------------------------------------------------------------------------------------
    nil = lambda P, u, v: (0, 0, 0)
    wb = lambda P, u, v: (np.sin(np.pi * np.clip((ORG - P[:, 2]) / .22, 0, 1)) ** .7, 0, 0)
    L = [Mesh() for _ in range(3)]
    b.mesh(L[0], b.u_of_s(np.array([0, .0022, .0065, .018, .034, .054, .076, .098, .120, .142, .162, .180, .195, .208, .216, .2200])), [0, .13, .26, .39, .50, .62, .75, .88, 1], wb, both=True, seam=True, sig=(1, 1), pole=(0, 1))
    b.mesh(L[1], b.u_of_s(np.array([0, .008, .030, .060, .095, .130, .165, .195, .2200])), [0, .20, .36, .50, .68, .84, 1], wb, both=True, seam=True, sig=(6, 6), pole=(0, 1))
    b.mesh(L[2], b.u_of_s(np.array([0, .050, .110, .170, .2200])), [0, .30, .55, 1], wb, both=True, seam=True, sig=(9, 9), pole=(0, 1))
    hd.mesh(L[0], hd.u_of_s(np.array([0, .004, .012, .022, .030, .038, .046, .056, .080])), [0, .16, .30, .42, .56, .70, .85, 1], nil, both=True, seam=True, sig=(1, 1), pole=(1, 0))
    hd.mesh(L[1], hd.u_of_s(np.array([0, .012, .028, .040, .080])), [0, .26, .48, .74, 1], nil, both=True, seam=True, sig=(5, 5), pole=(1, 0))
    hd.mesh(L[2], hd.u_of_s(np.array([0, .034, .080])), [0, .5, 1], nil, both=True, seam=True, sig=(8, 8), pole=(1, 0))
    wk = lambda P, u, v: (0, np.clip(v, 0, 1), 0)
    K_.mesh(L[0], 34, [0, .45, 1], wk, both=True); K_.mesh(L[1], 11, [0, 1], wk, both=True, bake=False); K_.mesh(L[2], 5, [0, 1], wk, both=True, bake=False)
    I.mesh(L[0], 14, (.5, 1.), (0, .3, .65, 1), nil); I.mesh(L[1], 7, (1.,), None, nil)
    Sf.mesh(L[0], [0, .5, .93, 1], 6, nil, fix=close_v)
    for i, (deg, ln, fat, dr) in enumerate(((20, .094, 1.0, 0.), (60, .092, .95, -.001), (108, .090, .95, -.003), (152, .096, 1.15, -.005))):
        a = np.radians(deg)
        r0 = np.array([np.sin(a) * .0185, np.cos(a) * .0120 - .001, .056])
        q = np.linspace(0, 1, 60)[:, None]
        tip = np.array([r0[0] * .45 + .0035, r0[1] * .5 - .0285, .066 + ln])
        md = np.array([r0[0] * 1.28, r0[1] * 1.25 - .0045, .066 + ln * .45])
        C_ = curve((r0, md, tip), 60)
        for lod, k, sides in ((0, [0, .14, .30, .48, .66, .82, .93, 1], 6), (1, [0, .35, .65, .90, 1], 4), (2, [0, .55, 1], 3)):
            if lod == 2 and i == 1:
                continue
            k = np.array(k)
            j = np.round(k * 59).astype(int)
            R = np.stack([pw([(0, .0092), (.3, .0088), (.6, .0070), (.85, .0040), (1, .0003)], k), pw([(0, .0110), (.3, .0112), (.6, .0094), (.85, .0054), (1, .0003)], k)], 1) * fat * (1, 1.1, 1.7)[lod]
            w = np.zeros((len(k), 4)); w[:, 2] = k ** 1.4; w[:, 3] = (i + .5) / 4 * .5
            for fl in (False, True):
                w2 = w.copy(); w2[:, 3] += .45 * fl
                stalk(L[lod], at, 'arm', C_[j], R, w2, sides, k, vs=(0, 2. if lod < 2 else .8), up=(-np.sin(a), -np.cos(a), 0), flip=fl)
    pp = [(q_, v_) for q_, v_ in ((.040, .20), (.066, .27), (.092, .18), (.118, .27), (.146, .19), (.168, .28), (.055, .37), (.130, .37))]
    B, N_ = b.point(b.u_of_s(np.array([p[0] for p in pp])), np.array([p[1] for p in pp]))
    domes(L[0], at, 'pap', B, N_ + [0, .25, 0], [.0030] * len(pp), [.0019] * len(pp), seg=5, both=True, w=lambda P, u, v: (np.sin(np.pi * np.clip((ORG - P[:, 2]) / .22, 0, 1)) ** .7, 0, 0))
    move = ('float b = sin(t * 2.2) * .5 + .5 * sin(t * 2.2 - .7); p *= vec3(1. + sway.r * .045 * b, 1. + sway.r * .06 * b, 1.); float f = p.z * 72. - sign(p.x) * .3; p.y += sway.g * (.0095 * sin(t * 5.5 + f) * mix(.7, 1.3, k)); p.z += sway.g * .003 * cos(t * 5.5 + f); '
            'float g = sway.b, h = sway.a * 6.28; p.x += g * (.0045 * sin(t * .8 + h) + .0020 * sin(t * 1.9 + h * 2.)); p.y += g * (.0050 * sin(t * .63 + h * 1.4) + .016 * k - .004); p.y += .0025 * sin(t * .9);')
    info = dict(common='Common cuttlefish', latin='Sepia officinalis', length=.35, speed=.25, move=move)
    return finish('cuttlefish', [(f'cuttlefish_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)


# ------------------------------------------------------------------ giant squid (Architeuthis dux), 9 m from the tip of the mantle to the end of the long tentacles
def giant_squid(path):
    """Swims mantle first: +Z is the pointed end with the fins, the arms trail behind. The origin is the middle of the whole length.
    COLOR_0: R = mantle (pump), G = way along an arm in shares of the longest tentacle (0 .. 1), B = phase of that arm, A = fin edge."""
    at, Z0 = Atlas(1024, 512), 4.5

    def hide(P, seed=3, k=1.):
        """Wine-red skin, in places worn to silver, with fine wrinkles."""
        n, m, g = fbm3(P * 3.4 * k, 4, seed), fbm3(P * 15 * k, 3, seed + 1), fbm3(P * 80 * k, 2, seed + 2)
        c = pwc([(0, '#4a1812'), (.35, '#702a1e'), (.65, '#94442f'), (1, '#b56a50')], np.clip(.46 + 1.0 * (n - .5) + .5 * (m - .5), 0, 1))
        sl = ss(.55, .72, fbm3(P * [6 * k, 6 * k, 2.6 * k], 4, seed + 5)) * (.4 + .6 * ss(.4, .6, m))
        c = mix(c, pwc([(0, '#a88a7c'), (1, '#d8c3b4')], m), sl * .50)
        dc, rc = cells3(P * 42 * k, seed + 7, .95)
        c = mix(c, '#3a0f0b', (1 - ss(.12, .30, dc)) * .35 * rc)
        return c * (1 + .18 * (g - .5))[..., None], n, m, g, sl
    r_ = [(.012, .014), (.05, .030), (.12, .052), (.25, .086), (.42, .119), (.65, .152), (.90, .174), (1.15, .185), (1.40, .186), (1.60, .180), (1.72, .172), (1.76, .165)]
    b = Body(at, (0, 0, 512, 208), 1., end=1.76, nose=(0, 0), org=Z0, top=[(a, .97 * q) for a, q in r_], bot=[(a, -.97 * q) for a, q in r_], wid=[(a, 1.04 * q) for a, q in r_], mid=.5, kt=1., kb=1., dens=[(0, .8), (1.76, 1.1)])
    s, x, y = b.s, b.P0[..., 0], b.P0[..., 1]
    f = ss(1.50, 1.76, s)
    b.move(np.stack([0 * x, 0 * x, -.060 * f * bell(np.hypot(x, np.minimum(y - .10, 0) * 2), .060) * (y > 0) - .025 * f * bell(np.abs(x) - .11, .05) * (y < 0)], -1).astype(F))      # three points of the collar
    q = np.clip(1 - (1.76 - s) / .030, 0, 1)
    b.move(-b.N0 * (.022 * (1 - np.sqrt(np.maximum(1 - q * q, 0))))[..., None])
    b.lift(.006 * (fbm3(b.P0 * 5, 3, 3) - .5) * ss(.1, .4, s) + .004 * bell(x, .03) * (y > 0) * ss(.3, .6, s)); b.finish_shape(3)
    P = b.P0
    c, n, m, g, sl = hide(P)
    up = ss(-.12, .10, y)
    c = c * (.86 + .22 * up)[..., None]
    an = np.arctan2(x, y)
    wr = 1 - np.abs(2 * fbm(P[..., 2] * 26, an * 7, 4, 9) - 1)            # wrinkles that run round it
    lw = 1 - np.abs(2 * fbm(P[..., 2] * 5, an * 30, 3, 12) - 1)
    b.carve(-.0012 * wr ** 7 - .0008 * lw ** 8 + .0024 * (m - .5) + .0008 * (g - .5))
    c = mix(c, c * .62, wr ** 8 * .38 + lw ** 9 * .22); c = mix(c, '#d8c3b4', bell(1.76 - s, .010) * .5)
    sc = strokes(P[..., 2], an * .18, 22, 8, (2.7, 4.5, -.5, .5), (.05, .28), (.0018, .0042), 0., .8)
    c = mix(c, '#d9c6b8', sc * .5); b.carve(-.0012 * sc)
    b.put(c, 1, .40 + .10 * (m - .5) - .06 * sl, 0, 1 - .15 * wr ** 7 - .4 * ss(1.735, 1.76, s))

    # head ------------------------------------------------------------------------------------------------------------------------------------------------
    ZH = Z0 - 1.62
    hr = [(0, .100), (.05, .115), (.12, .133), (.20, .144), (.28, .141), (.36, .124), (.44, .108), (.50, .100)]
    hd = Body(at, (516, 0, 240, 208), 1., end=.50, nose=None, org=ZH, name='head', top=[(a, .92 * q) for a, q in hr], bot=[(a, -.92 * q) for a, q in hr], wid=hr, mid=.5, kt=.95, kb=.95)
    EYE = np.array([.138, .012, ZH - .235]); ER = .074
    P = hd.P0
    er = np.linalg.norm((P - EYE) / [1.4, 1, 1], axis=-1)
    hd.lift(.030 * bell(er, .095) - .014 * bell(er, .055) + .006 * (fbm3(P * 12, 3, 5) - .5)); hd.finish_shape(2)
    P = hd.P
    c, n, m, g, sl = hide(P, 11, 1.3)
    ra = np.arctan2(P[..., 1] - EYE[1], P[..., 2] - EYE[2])
    fold = np.sin(2 * np.pi * (er / .0125 + 1.2 * (fbm(np.cos(ra) * 3 + er * 20, np.sin(ra) * 3, 3, 4) - .5) * 2)) * ss(.078, .088, er) * ss(.150, .105, er)
    hd.carve(.0022 * fold + .0024 * (m - .5) + .0008 * (g - .5)); c = mix(c, c * .55, np.clip(-fold, 0, 1) * .55); c = mix(c, '#c9ab9a', bell(er - .083, .006) * .45)
    c = mix(c, c * .7, ss(.10, .0, hd.s))
    hd.put(c, 1, .42 + .1 * (m - .5), 0, 1 - .5 * ss(.14, .06, hd.s) - .25 * np.clip(-fold, 0, 1))

    # fins: two rounded lobes at the pointed end ----------------------------------------------------------------------------------------------------------------
    def lobe(u, v):
        """u front .. back along the mantle, v root .. edge"""
        u, v = np.asarray(u, float), np.asarray(v, float)
        sa = .030 + .660 * u
        w = .235 * np.sin(np.pi * np.clip(.04 + .90 * u, 0, 1)) ** .75 + .012
        rt = b.wid(sa) - .010
        sweep = .09 * v * (1 - 2 * u) * .6 - .10 * v * v
        return np.stack([rt + w * v, b.top(sa) * .52 * (1 - v) + .020 * v + .030 * np.sin(u * 6.) * v * v, Z0 - sa + sweep], -1)
    K_ = Patch(at, 'fin', (760, 0, 264, 148), lobe, out=(0, 1, 0))
    c, n, m, g, sl = hide(K_.P, 21, 1.2)
    st = np.sin(2 * np.pi * (K_.u * 34 + 1.4 * (fbm(K_.u * 8, K_.v * 3, 3, 4) - .5) * 2))
    K_.carve(.0022 * st * ss(.05, .3, K_.v) + .0016 * (m - .5)); K_.put(mix(c, '#b98a78', ss(.6, 1., K_.v) * .35) * (1 + .05 * st)[..., None], 1, .42, 0, 1 - .35 * ss(.12, 0, K_.v))

    # arms, tentacles, clubs -----------------------------------------------------------------------------------------------------------------------------------------
    def limb(name, rect, lu, lv, cnt, size, inner, seed):
        """v: 0 the outer side .. 1 the inner side with two rows of suckers"""
        q = Patch(at, name, rect, lambda u, v: np.stack([0 * u, v * lv, u * lu], -1), out=(1, 0, 0))
        u, v = q.u, q.v
        c, n, m, g, sl = hide(np.stack([0 * u, v * lv, u * lu], -1), seed, 1.6)
        t = u * cnt
        dc = np.full(u.shape, 9., F)
        for k, vv in ((0, inner + (1 - inner) * .30), (.5, inner + (1 - inner) * .80)):
            i = np.floor(t + k); dc = np.minimum(dc, np.hypot((t + k - i - .5) / .46, (v - vv) / ((1 - inner) * .25)))
        i_ = ss(inner - .04, inner + .02, v)
        c = mix(c, mix('#c9a492', '#e4cfc0', n), i_ * .85)
        disc_, rim, cup = 1 - ss(size * .92, size * 1.05, dc), bell(dc - size * .80, .13), 1 - ss(size * .30, size * .62, dc)
        ok = ss(.01, .05, u) * ss(1., .97, u)
        c = mix(c, '#ecdccf', disc_ * ok * .8); c = mix(c, '#7a4a3c', cup * ok * .8); c = mix(c, '#fbf4ea', rim * ok * .6)
        w = 1 - np.abs(2 * fbm(u * lu * 20, v * 6, 3, seed + 3) - 1)
        q.carve(.0020 * (m - .5) * (1 - i_) - .0016 * w ** 7 * (1 - i_) + ok * (.0100 * disc_ + .0050 * rim - .0120 * cup) * (lv / .36)); q.own_relief(lu, lv)
        q.put(c, 1, .40 + .08 * (m - .5), 0, 1 - .45 * cup * ok - .15 * w ** 7)
    limb('arm', (0, 212, 768, 64), 2.8, .32, 78, .95, .60, 31)
    limb('tent', (0, 280, 1024, 24), 6.0, .13, 10, .2, 1.2, 37)
    limb('club', (772, 212, 252, 64), .80, .26, 15, 1.0, .52, 41)
    fu = Path([(0, -.120, ZH - .12), (0, -.150, ZH - .22), (0, -.156, ZH - .33), (0, -.150, ZH - .42)], up=(0, 1, 0))
    Fu = Patch(at, 'funnel', (504, 356, 150, 80), tube(fu, [(0, .062, .080), (.45, .050, .064), (.92, .036, .046), (1, .030, .040)]), out='away', wrap=True)
    c, n, m, g, sl = hide(Fu.P, 51, 1.4)
    Fu.carve(.002 * (m - .5)); Fu.put(mix(mix(c, '#c9a492', .35), '#140807', ss(.965, .985, Fu.u)), 1, .42)

    # the eye, as big as a dinner plate ---------------------------------------------------------------------------------------------------------------------------------------
    p0, n0, _, _ = hd.near((EYE + [.06, 0, 0])[None])
    I = Eye(at, 'eye', (0, 308, 200, 200), (204, 308, 296, 44), hd, p0[0], unit(n0[0] + [.8, .04, -.06]), ER, bulge=.40, lid=(1.34, .13), open_=.97, lift=-.06)
    X, Y = I.X, I.Y
    rr, an = np.hypot(X, Y), np.arctan2(Y, X)
    f1 = .65 * fbm(np.cos(an) * 10 + rr * 3, np.sin(an) * 10 + 5, 4, 4) + .35 * fbm(an * 26, rr * 3, 3, 6)
    PR = .60
    c = pwc([(0, '#5a4a36'), (.35, '#a08a62'), (.65, '#d6c7a0'), (1, '#8a7452')], np.clip((rr - PR) / (1 - PR) * .9 + .55 * (f1 - .5), 0, 1)) * (.72 + .56 * f1)[..., None]
    c = mix(c, '#c9d2cc', bell(rr - PR - .055, .022) * .55); c = mix(c, '#2a1d14', bell(rr - PR - .012, .020) * .8)
    deep = pwc([(0, '#0d1a22'), (.7, '#060a0e'), (1, '#020303')], rr / PR)
    c = mix(c, deep, 1 - ss(PR - .012, PR + .010, rr))
    c = mix(c, '#3a5a68', bell(np.hypot(X + .16, Y - .20), .15) * .35 * (rr < PR)); c = mix(c, '#1d120d', ss(.90, 1.03, rr) * .85)
    I.ball.put(c, 1, .04, 0, 1 - .4 * ss(.86, 1.02, rr))
    a, v = I.lid.u * 2 * np.pi, I.lid.v
    c, n, m, g, sl = hide(I.lid.P, 61, 3.)
    fd = np.sin(2 * np.pi * (v * 3.2 + .35 * fbm(np.cos(a) * 4 + 3, np.sin(a) * 4 + v, 3, 8))) * ss(.06, .2, v) * ss(1., .75, v)
    I.lid.carve(.0030 * fd + .002 * (m - .5))
    I.lid.put(mix(mix(hd.skin(I.lid.P, 4), c, .6), '#1d0c09', ss(.26, .03, v) * .9) * (1 + .10 * fd)[..., None], 1, .34, 0, 1 - .4 * ss(.22, 0, v) - .15 * np.clip(-fd, 0, 1))
    hd.dab('#070809', 1 - ss(ER * .62, ER * .78, er), .08); hd.dab('#b8a57c', bell(er - ER * .86, ER * .12) * .8)

    # meshes -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
    pump = lambda P, u, v: (ss(.0, .75, (Z0 - P[:, 2]) / 1.76) * ss(1.80, 1.45, Z0 - P[:, 2]) * .6 + ss(.3, 1.2, Z0 - P[:, 2]) * .4, 0, 0)
    nil = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    b.mesh(L[0], b.u_of_s(np.array([0, .012, .05, .12, .21, .31, .42, .54, .67, .81, .95, 1.09, 1.23, 1.37, 1.50, 1.61, 1.70, 1.745, 1.7595])), [0, .125, .25, .375, .5, .625, .75, .875, 1], pump, both=True, seam=True, sig=(2, 2), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array([0, .06, .25, .50, .82, 1.15, 1.45, 1.70, 1.7595])), [0, .25, .5, .75, 1], pump, both=True, seam=True, sig=(8, 8), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array([0, .30, .90, 1.75])), [0, .34, .67, 1], pump, both=True, seam=True, sig=(14, 14), pole=(1, 0))
    hd.mesh(L[0], hd.u_of_s(np.array([0, .06, .11, .155, .195, .235, .275, .315, .36, .42, .50])), [0, .14, .27, .39, .50, .61, .73, .86, 1], nil, both=True, seam=True, sig=(1, 1))
    hd.mesh(L[1], hd.u_of_s(np.array([0, .13, .235, .34, .50])), [0, .26, .5, .74, 1], nil, both=True, seam=True, sig=(5, 5)); hd.mesh(L[2], hd.u_of_s(np.array([0, .23, .50])), [0, .5, 1], nil, both=True, seam=True, sig=(9, 9))
    wk = lambda P, u, v: (0, 0, 0, np.clip(v, 0, 1))
    K_.mesh(L[0], 13, [0, .3, .65, 1], wk, both=True); K_.mesh(L[1], 6, [0, .5, 1], wk, both=True, bake=False); K_.mesh(L[2], 3, [0, 1], wk, both=True, bake=False)
    I.mesh(L[0], 24, (.42, .78, 1.), (0, .08, .24, .45, .70, 1), nil); I.mesh(L[1], 10, (1.,), (0, .4, 1), nil)
    Fu.mesh(L[0], [0, .4, .92, 1], 9, nil, fix=close_v); Fu.mesh(L[1], [0, 1], 5, nil, fix=close_v, bake=False)
    LT = 7.10
    ZA = ZH - .415
    rg = np.random.default_rng(3)
    for i in range(8):
        a = np.radians((i + .5) * 45)
        rad = np.array([np.sin(a), np.cos(a), 0]); tan = np.array([np.cos(a), -np.sin(a), 0])
        ln = (2.45, 2.80, 2.70, 2.95, 2.90, 2.65, 2.85, 2.40)[i]
        q = np.linspace(0, 1, 120)[:, None]
        ph = rg.uniform(0, 6.28)
        C = rad * .066 + np.array([0, 0, ZA]) + np.array([0, 0, -1.]) * ln * (q - .02) * .985 + rad * (.10 * np.sin(np.pi * q * .8) + .20 * q ** 1.5) + tan * (.17 * q ** 1.2 * np.sin(q * 6.2 + ph)) + rad * (.10 * q ** 1.4 * np.sin(q * 5.1 + ph * 2.3)) + np.array([0, -.10, 0]) * q ** 2
        fat = 1.12 if i in (2, 5) else 1.
        for lod, k, sides in ((0, np.concatenate([[0, .03, .075], np.linspace(.14, .93, 14), [.97, 1]]), 8), (1, np.array([0, .08, .20, .34, .49, .64, .79, .92, 1]), 5), (2, np.array([0, .30, .65, 1]), 3)):
            j = np.round(k * 119).astype(int)
            R = pw([(0, .052), (.05, .053), (.25, .044), (.5, .032), (.75, .018), (.92, .0085), (1, .0012)], k) * fat * (1, 1.05, 1.3)[lod]
            w = np.zeros((len(k), 4)); w[:, 1] = np.clip(k * ln / LT, 0, 1); w[:, 2] = (i + .5) / 10
            stalk(L[lod], at, 'arm', C[j], R, w, sides, k, vs=(0, 2. if lod < 2 else 1.1), up=-rad)                 # suckers face the middle
    for i, sg in enumerate((1, -1)):
        q = np.linspace(0, 1, 300)[:, None]
        ph = (1.1, 3.6)[i]
        C = np.array([sg * .052, -.030, ZA + .04]) + np.array([0, 0, -1.]) * LT * q * .985 + np.array([sg, 0, 0]) * (.10 * np.sin(np.pi * q) + .22 * q + .30 * q * np.sin(q * 8.5 + ph)) + np.array([0, 1., 0]) * (-.30 * q + .22 * q * np.sin(q * 7.1 + ph * 1.7))
        kc = 1 - .80 / LT
        for lod, n1_, n2_, sides in ((0, 20, 11, 6), (1, 9, 5, 4), (2, 4, 2, 3)):
            k = np.linspace(0, kc, n1_)
            w = np.zeros((n1_, 4)); w[:, 1] = k; w[:, 2] = .85 + .1 * i
            stalk(L[lod], at, 'tent', C[np.round(k * 299).astype(int)], pw([(0, .026), (.1, .021), (1, .017)], k / kc) * (1, 1.15, 1.7)[lod], w, sides, k / kc, vs=(0, 2.), tip=False)
            t = np.linspace(0, 1, n2_ + 1); k = kc + (1 - kc) * t
            w = np.zeros((len(k), 4)); w[:, 1] = k; w[:, 2] = .85 + .1 * i
            R = np.stack([pw([(0, .017), (.12, .024), (.35, .036), (.65, .030), (.88, .013), (1, .001)], t), pw([(0, .017), (.12, .032), (.35, .052), (.65, .042), (.88, .016), (1, .001)], t)], 1) * (1, 1.05, 1.3)[lod]
            stalk(L[lod], at, 'club', C[np.round(k * 299).astype(int)], R, w, max(sides, 4) + 2 * (lod == 0), t, vs=(0, 2.), up=(-sg * .8, .6, 0))
    move = ('float c = sin(t * 1.7), j = pow(.5 + .5 * c, 3.) * mix(.5, 1., k); p.xy *= 1. - sway.r * (.16 * j - .03); p.z += .10 * sin(t * 1.7 - .9) * mix(.3, 1., k) * (1. - sway.g); '
            'float g = sway.g, h = sway.b * 37., f = t * .95 - g * 7.; p.xy *= 1. + g * (.9 - g) * (.55 - .85 * j); p.x += pow(g, 1.25) * (.42 * sin(f + h) + .20 * sin(t * 1.6 - g * 12. + h * 2.)); p.y += pow(g, 1.25) * (.36 * sin(f * .87 + h * 1.6 + 1.) + .14 * sin(t * 1.4 - g * 11. + h)); '
            'float a = sway.a; p.y += a * a * .11 * sin(t * 2.1 + p.z * 5.); p.x -= sign(p.x) * a * a * .03 * (1. + sin(t * 2.1 + p.z * 5.));')
    info = dict(common='Giant squid', latin='Architeuthis dux', length=9., speed=.9, move=move)
    e0 = I.c + I.n * .02
    return finish('giant_squid', [(f'giant_squid_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(1024, 512), osize=(256, 128), anchors=[('eye_l', e0), ('eye_r', e0 * FLIP)], info=info)


# ------------------------------------------------------------------ chambered nautilus (Nautilus pompilius), 22 cm with its arms
def nautilus(path):
    """The shell is a logarithmic spiral round the X axis. COLOR_0: R = along an arm (1 at the tip), G = phase of the arm, B = hood and funnel (breathing)."""
    at = Atlas(512, 512)
    R0, GROW, A0, AX = .1080, np.log(3.2) / (2 * np.pi), np.radians(-62), np.array([0, .0215, -.0140])       # size at the lip, growth, where the lip stands, axis
    TH = 2 * np.pi * .80

    def shell(u, v):
        """u: from the lip back along the spiral, v: from the keel over the flank to the middle of the coil"""
        u, v = np.asarray(u, float), np.asarray(v, float)
        th = u * TH
        R = R0 * np.exp(-GROW * th)
        W, c = .405 * R, .43 * R
        be = np.clip(v / .62, 0, 1) * np.pi / 2
        k = np.clip((v - .62) / .38, 0, 1)
        rho = c + (R - c) * np.cos(be) ** .92 - (c - .020 * R) * k
        x = W * np.sin(be) ** .95 * (1 - .20 * k ** 1.6)
        # the lip runs forward on the flanks and has a shallow bay at the keel, where the funnel lies
        a = A0 - th + np.exp(-th / .22) * (.12 * np.sin(np.pi * np.clip(v / .8, 0, 1)) - .05 * np.exp(-(v / .22) ** 2) + .16 * ss(.55, 1., v))
        return np.stack([x, rho * np.sin(a), rho * np.cos(a)], -1) + AX
    S = Patch(at, 'shell', (0, 0, 512, 216), shell, out=(1, 0, 0))
    S.sg = float(np.sign((normals(S.P0) * (S.P0 - AX)).sum() + 1e-30)); S.N0 = (normals(S.P0) * S.sg).astype(F); S.N = S.N0
    u, v = S.u, S.v
    th = u * TH
    n, m, g = fbm(th * 2.2, v * 5, 4, 3), fbm(th * 9, v * 16, 3, 4), fbm(th * 60, v * 70, 2, 6)
    lines = th + .10 * np.sin(np.pi * v) - .12 * v                          # growth lines follow the lip
    gl = .5 * np.sin(lines * 150 + 5 * n) + (fbm(lines * 38, v * 2.2, 3, 8) - .5) * 2.6
    S.carve(.000035 * gl + .00008 * (m - .5) + .0012 * ss(.94, 1., v))
    c = pwc([(0, '#dccfb8'), (.5, '#ece2ce'), (1, '#f7f1e5')], np.clip(.6 + .8 * (n - .5) + .3 * (m - .5) + .06 * gl, 0, 1))
    # rust coloured flames on the older part only: narrow at the middle of the coil, broad on the flank, some over the keel
    streak = fbm(lines * 46, v * 2.4, 3, 12) - .5
    bend = .80 * np.sin(np.pi * np.clip(v * 1.1, 0, 1)) - 1.5 * v ** 1.6 + .62 * (fbm(th * 1.9 + 4, v * 3.4, 3, 9) - .5) * 2 + .16 * (fbm(th * 7, v * 9, 2, 19) - .5) * 2
    ph = th * 4.6 + bend
    i = np.floor(ph); fr = np.abs(ph - i - .5) * 2
    h1, h2, h3 = hash2(i, 0 * i + 1, 5), hash2(i, 0 * i + 2, 7), hash2(i, 0 * i + 3, 9)
    old = ss(1.00, 1.75, th + .55 * (h1 - .5) + .75 * ss(.25, .8, v))
    end = ss(.02, .22, v + .22 * (h3 - .55) + .10 * (n - .5))               # most of them stop short of the keel
    wd = (.24 + .36 * np.sin(np.pi * np.clip(v / .92, 0, 1) ** .62)) * (.45 + .95 * h2) * (.55 + .9 * fbm(th * 3 + 7 * h1, v * 6, 2, 15)) * old * end
    fork = bell((ph - i - .5) * 2 - .55 * (h1 - .5) * ss(.45, .1, v), .10 + .08 * h3) * (h1 > .45) * ss(.42, .24, v)     # the broad ones split towards the keel
    flame = ss(.09, -.09, fr - wd + .55 * streak) * ss(.985, .95, v) * ss(0, .25, old * end) * (1 - .9 * fork)
    c = mix(c, pwc([(0, '#74321a'), (.5, '#9a4a26'), (1, '#b7693c')], np.clip(.45 + .8 * (m - .5) + .5 * (n - .5) + 1.3 * streak, 0, 1)), flame * np.clip(.96 - .5 * ss(.05, .3, streak), 0, 1))
    film = ss(3.72, 4.0, th + .30 * (n - .5) + .25 * ss(.2, .8, v) - .1)    # the dark film behind the hood
    c = mix(c, '#241c1a', film * .94)
    c = mix(c, '#b9a890', ss(.93, .985, v) * .6 * (1 - film)); c = mix(c, '#8d7a62', bell(th - .015, .02) * .45); c = c * (1 + .06 * (g - .5))[..., None]
    S.put(c, 1, .24 + .10 * (m - .5) + .2 * film, 0, 1 - .25 * ss(.95, 1., v))

    # the animal -------------------------------------------------------------------------------------------------------------------------------------------------
    rot = lambda y, z: AX + np.array([0, y, z])                            # offsets from the axis of the shell

    def flesh(P, seed=3):
        n, m, g = fbm3(P * 60, 4, seed), fbm3(P * 260, 3, seed + 1), fbm3(P * 1100, 2, seed + 2)
        c = pwc([(0, '#8a6244'), (.4, '#ab8360'), (.75, '#cbab8a'), (1, '#e3cfb2')], np.clip(.5 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
        return c * (1 + .12 * (g - .5))[..., None], n, m, g
    # centre line, half height and half width of the head: it fills the opening from the lip up to the hood
    hs = np.array([(-.016, -.016, .026, .0270), (-.019, .000, .036, .0325), (-.022, .020, .044, .0390), (-.026, .040, .0425, .0395), (-.033, .058, .0350, .0345), (-.038, .072, .0245, .0250), (-.0405, .0805, .0140, .0145), (-.041, .0835, .0005, .0005)])
    hq = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(hs[:, :2], axis=0).T))]); hq = hq / hq[-1]
    hp = Path([rot(a, b) for a, b in hs[:, :2]], up=(0, 1, 0))
    hd = Patch(at, 'head', (0, 220, 200, 120), tube(hp, [(q, h, w) for q, (h, w) in zip(hq, hs[:, 2:])]), out='away', wrap=True)
    c, n, m, g = flesh(hd.P)
    st = np.sin(2 * np.pi * (hd.v * 22 + .3 * (n - .5)))
    fr = ss(.50, .80, hd.u)
    hd.carve(.0011 * st * fr * ss(.98, .84, hd.u) + .0006 * (m - .5) * ss(1., .9, hd.u))
    c = mix(c, '#7a4a30', ss(.52, .66, fbm3(hd.P * [70, 70, 34], 4, 23)) * .62); c = mix(c, '#efe1c9', ss(.60, .72, fbm3(hd.P * 75, 4, 27)) * .5)
    c = mix(c, '#4a2f22', np.clip(-st, 0, 1) * fr * .6); c = mix(c, '#43291d', ss(.86, .97, hd.u) * .8)
    hd.put(c, 1, .42, 0, 1 - .4 * np.clip(-st, 0, 1) * fr - .4 * ss(.8, 1., hd.u) - .5 * ss(.2, 0, hd.u))

    MID = table([(0, .0490, .0205), (.10, .0520, .0245), (.24, .0465, .0380), (.42, .0345, .0530), (.60, .0190, .0660), (.78, .0010, .0770), (.92, -.0150, .0845), (1, -.0235, .0870)])
    EDG = table([(0, .0345, .0015, .0010), (.10, .0395, -.0015, .0070), (.24, .0430, -.0010, .0215), (.42, .0425, -.0010, .0400), (.60, .0360, -.0050, .0560), (.78, .0260, -.0130, .0710), (.92, .0140, -.0210, .0820), (1, .0040, -.0250, .0865)])

    def hood(u, v):
        """The leathery shield over the opening. u: from the back edge on the coil to the tip in front, v: across"""
        u, s = np.asarray(u, float), (2 * np.asarray(v, float) - 1)
        m0, m1 = MID(u); w, e0, e1 = EDG(u)
        q = np.maximum(np.cos(s * np.pi / 2), 0) ** .78
        return AX + np.stack([w * np.sin(s * np.pi / 2), e0 + (m0 - e0) * q, e1 + (m1 - e1) * q], -1)
    Hd = Patch(at, 'hood', (204, 220, 180, 120), hood, out=(0, 1, .4))
    n, m = fbm3(Hd.P0 * 55, 4, 13), fbm3(Hd.P0 * 230, 3, 14)
    dc, rc = cells3(Hd.P0 / .0046, 7, .9)
    wart = ss(.55, .15, dc)
    Hd.lift(.0014 * (n - .5)); Hd.carve((.00050 * wart + .0005 * (m - .5)) * ss(1., .86, Hd.u))
    c = pwc([(0, '#5a2c1a'), (.45, '#874626'), (.8, '#a7663e'), (1, '#c08658')], np.clip(.46 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
    bl = ss(.525, .60, fbm3(Hd.P0 * [62, 62, 40], 4, 21) + .10 * ss(.6, 1., np.abs(2 * Hd.v - 1)))
    c = mix(c, '#ecdcc2', bl * .85); c = mix(c, '#efe3cf', wart * (1 - bl) * .28); c = mix(c, c * .70, (1 - wart) * .30); c = mix(c, '#d8b894', bell(np.abs(2 * Hd.v - 1) - .97, .025) * .6)
    Hd.put(c, 1, .48 + .1 * (m - .5), 0, 1 - .22 * (1 - wart) - .25 * ss(.06, 0, Hd.u))
    # one arm: the first 40 % is its fleshy sheath, the rest the ringed arm that comes out of it
    A = Patch(at, 'arm', (388, 220, 124, 44), lambda u, v: np.stack([0 * u, v * .008, u * .07], -1), out=(1, 0, 0))
    u, v = A.u, A.v
    n, m = fbm(u * 8, v * 3, 3, 5), fbm(u * 50, v * 8, 3, 6)
    ring, sh = np.sin(u * 190), ss(.405, .385, u)
    c = mix(pwc([(0, '#a98867'), (.5, '#c4a583'), (1, '#dcc3a2')], np.clip(.5 + .9 * (m - .5) + .5 * (n - .5) + .25 * (u - .6), 0, 1)) * (1 + .10 * ring)[..., None], pwc([(0, '#7c5136'), (.5, '#a9805c'), (1, '#d6b894')], np.clip(.42 + 1.1 * (n - .5) + .5 * (m - .5), 0, 1)), sh)
    c = mix(c, '#663d28', ss(.1, .8, np.sin(u * 62 + 4 * n)) * sh * .62); c = mix(c, '#3a2418', bell(u - .397, .010) * .8); c = c * pw([(0, .34), (.07, .42), (.17, .86), (.27, 1), (1, 1)], u)[..., None]
    A.carve(.00009 * ring * (1 - sh) + .0002 * (m - .5) * sh); A.own_relief(.07, .010); A.put(c, 1, .40, 0, pw([(0, .35), (.2, .8), (.38, 1), (.41, .7), (.46, 1), (1, 1)], u))
    fp = Path([rot(-.0640, .026), rot(-.0690, .046), rot(-.0740, .066), rot(-.0730, .083)], up=(0, 1, 0))
    Fu = Patch(at, 'funnel', (388, 268, 124, 60), tube(fp, [(0, .0235, .0370), (.25, .0205, .0300), (.55, .0130, .0165), (.93, .0080, .0100), (1, .0066, .0085)]), out='away', wrap=True)
    c, n, m, g = flesh(Fu.P, 31); Fu.carve(.0004 * (m - .5)); Fu.put(mix(mix(c, '#dcc6a6', .45), '#1d1210', ss(.955, .985, Fu.u)), 1, .42)
    hull = Hull([(hd, False)], 2); hd.near, hd.skin = hull.near, hull.skin

    e = Hd.point(np.linspace(0, 1, 60), np.zeros(60))[0]                    # shade under the edge of the hood
    d = np.minimum(cKDTree(e).query(hd.P.reshape(-1, 3))[0], cKDTree(e * FLIP).query(hd.P.reshape(-1, 3))[0]).reshape(hd.u.shape)
    hd.dab('#3a2418', .75 * ss(.0065, .0005, d))

    # the eye: no lens, only a slit in a dark disc, with a furrow down to its rim
    p0, n0, _, _ = hd.near(rot(-.0235, .0440)[None] + [[.060, 0, 0]])
    I = Eye(at, 'eye', (0, 344, 120, 120), (124, 344, 220, 40), hd, p0[0], unit(n0[0] + [1.1, .05, .12]), .0112, bulge=.30, lid=(1.32, .16), open_=1., lift=.12)
    X, Y = I.X, I.Y
    rr, an = np.hypot(X, Y), np.arctan2(Y, X)
    f1 = fbm(np.cos(an) * 7 + rr * 3, np.sin(an) * 7 + 5, 4, 4)
    c = pwc([(0, '#543422'), (.5, '#835739'), (1, '#ab815a')], np.clip(rr * .8 + .7 * (f1 - .5) + .1, 0, 1))
    c = mix(c, '#d9c4a2', ss(.60, .75, np.sin(an * 24 + 6 * f1) * .5 + .5) * ss(.55, .85, rr) * .3)
    sl = np.hypot(X / .30, (Y - .02) / .085); gr = bell(X - .06 * np.sin(Y * 4), .030) * ss(-.02, -.10, Y) * ss(1.02, .9, rr)
    c = mix(c, '#3a2217', bell(sl - 1.5, .5) * .6 + gr * .85); c = mix(c, '#050302', 1 - ss(.92, 1.08, sl)); c = mix(c, '#2a1710', ss(.90, 1.02, rr) * .7)
    I.ball.carve(-.0011 * (1 - ss(.8, 1.3, sl)) - .0007 * gr); I.ball.put(c, 1, .22, 0, 1 - .4 * (1 - ss(.9, 1.4, sl)))
    c, n, m, g = flesh(I.lid.P, 41); I.lid.put(mix(mix(c, '#e3cfb2', bell(I.lid.v - .45, .2) * .4), '#3a2016', ss(.24, .03, I.lid.v) * .8), 1, .42, 0, 1 - .3 * ss(.3, 0, I.lid.v))
    hd.dab('#20120c', 1 - ss(.0080, .0105, np.minimum(np.linalg.norm(hd.P - p0[0], axis=-1), np.linalg.norm(hd.P - p0[0] * FLIP, axis=-1))), .2)

    # meshes ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
    nil = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    sm = lambda P, N, u, v: (P * np.where(v[:, None] <= 1e-9, [0, 1, 1], 1), unit(N * np.where(v[:, None] <= 1e-9, [0, 1, 1], 1)))
    S.mesh(L[0], np.concatenate([[0, .012, .036], np.linspace(.072, 1, 25)]), [0, .11, .23, .35, .47, .60, .76, 1], nil, both=True, fix=sm)
    S.mesh(L[1], np.concatenate([[0, .04], np.linspace(.115, 1, 11)]), [0, .20, .42, .66, 1], nil, both=True, fix=sm, bake=False); S.mesh(L[2], np.linspace(0, .9, 8), [0, .32, .66, 1], nil, both=True, fix=sm, bake=False)
    wb = lambda P, u, v: (0, 0, np.sin(np.pi * np.clip(u, 0, 1)) ** .8)
    hd.mesh(L[0], [.12, .34, .54, .72, .86, .96, 1], 12, nil, fix=close_v, pole=(0, 1)); hd.mesh(L[1], [.12, .45, .75, 1], 6, nil, fix=close_v, pole=(0, 1), bake=False); hd.mesh(L[2], [.1, .6, 1], 4, nil, fix=close_v, pole=(0, 1), bake=False)
    Hd.mesh(L[0], [0, .10, .24, .40, .56, .72, .88, 1], [0, .10, .24, .38, .5, .62, .76, .90, 1], wb); Hd.mesh(L[1], [0, .15, .5, .8, 1], [0, .2, .5, .8, 1], wb, bake=False); Hd.mesh(L[2], [0, .5, 1], [0, .25, .75, 1], wb, bake=False)
    I.mesh(L[0], 14, (.5, 1.), (0, .3, .65, 1), nil); I.mesh(L[1], 7, (1.,), None, nil)
    Fu.mesh(L[0], [.05, .28, .55, .94, 1], 9, lambda P, u, v: (0, 0, .5 * u), fix=close_v); Fu.mesh(L[1], [.1, 1], 4, lambda P, u, v: (0, 0, .5 * u), fix=close_v, bake=False)
    rg = np.random.default_rng(6)
    ax = unit(np.array([0, -.16, 1.]))
    tn = []
    for ring_, cnt, r1, z1, tilt in ((0, 13, .0270, .061, 50), (1, 12, .0200, .072, 34), (2, 8, .0110, .080, 18)):       # rings of arms round the mouth, the outer ones spread most
        for j in range(cnt):
            free = (1.30, 1.05, .70)[ring_]                                   # the hood lies above
            a = free + (2 * np.pi - 2 * free) * (j + .5 + rg.uniform(-.2, .2)) / cnt
            tn.append((ring_, a, r1 * rg.uniform(.92, 1.08), z1, np.radians(tilt) * rg.uniform(.75, 1.25)))
    for k_, (ring_, a, r1, z1, tl) in enumerate(tn):
        rad = np.array([np.sin(a) * 1.08, np.cos(a), 0])
        d = unit(ax * np.cos(tl) + rad * np.sin(tl))
        Q = rot(-.0385, z1) + rad * r1 + d * np.linspace(-.03, .03, 121)[:, None]
        p, n_ = hd.near(Q)[:2]
        base = Q[np.argmax(((Q - p) * n_).sum(-1) > 0)] - d * .0045        # where the arm comes out of the head
        ln = rg.uniform(.056, .082) * (.92, 1., .95)[ring_]
        q = np.linspace(0, 1, 40)[:, None]
        side = unit(np.cross(d, rg.normal(0, 1, 3)))
        cv = np.clip(q - .36, 0, 1) / .64                                    # the sheath is stiff, the arm in it is limp
        C = base + d * ln * q + side * ln * (.07 * np.sin(np.pi * cv) * rg.uniform(-1, 1) + .22 * cv ** 2 * rg.uniform(-1, 1)) + np.array([0, -1., .1]) * ln * cv ** 2 * rg.uniform(.02, .26)
        for lod, kk, sides in ((0, [0, .20, .39, .41, .56, .72, .87, 1], 4), (1, [0, .39, .42, 1], 3), (2, [0, .5, 1], 3)):
            if lod == 1 and k_ % 5 in (1, 3) or lod == 2 and k_ % 4:
                continue
            kk = np.array(kk)
            w = np.zeros((len(kk), 4)); w[:, 0] = np.clip((kk - .15) / .85, 0, 1) ** 1.3; w[:, 1] = rg.uniform()
            stalk(L[lod], at, 'arm', C[np.round(kk * 39).astype(int)], pw([(0, .0042), (.20, .0040), (.39, .0027), (.41, .00155), (.64, .00135), (.87, .00105), (1, .0004)], kk) * (1, 1.15, 1.7)[lod], w, sides, kk, vs=(0, 2.))
    move = ('float a = .055 * sin(t * 1.45) * mix(.5, 1.3, k), j = pow(.5 + .5 * sin(t * 1.45 + 1.2), 3.); '
            'float g = sway.r, h = sway.g * 6.28; p.x += g * (.0060 * sin(t * .9 + h) + .0030 * sin(t * 2.1 + h * 2.)); p.y += g * (.0060 * sin(t * .75 + h * 1.6) + .0030 * sin(t * 1.8 + h)); p.z += g * .0050 * sin(t * .6 + h * 2.3) - g * j * .008 * k; '
            'p.y += sway.b * .0016 * sin(t * 1.45); p.yz += vec2(p.z, -p.y) * a; p.z -= .006 * j * k; p.y += .0030 * sin(t * .7);')
    info = dict(common='Chambered nautilus', latin='Nautilus pompilius', length=.22, speed=.12, move=move)
    return finish('nautilus', [(f'nautilus_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)
