"""Animals without a backbone that sit, stand or crawl: anemone, spiny lobster, giant isopod, tube worms. Metres, +Z the way they look, +Y up."""
from kit import *


# ------------------------------------------------------------------ magnificent sea anemone (Heteractis magnifica), 45 cm across the arms
def anemone(path):
    """Its foot is on y = 0. The arms stand in a cushion that is painted with more arms in the shade. COLOR_0: R = how far a point is carried by
    the water (0 at the foot .. .35 at the tips of the arms), G = a phase for every arm."""
    at = Atlas(512, 512)
    prof = np.array([(0, .146), (.037, .149), (.074, .146), (.104, .137), (.126, .122), (.137, .104), (.137, .086), (.126, .073), (.107, .066), (.088, .064)])
    arc = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(prof, axis=0).T))])
    fr, fy = PchipInterpolator(arc / arc[-1], prof[:, 0]), PchipInterpolator(arc / arc[-1], prof[:, 1])

    def cap(q, a):
        """Point of the cushion: q = way from the middle over the edge to the underside (0 .. 1), a = direction."""
        q, a = np.asarray(q, float), np.asarray(a, float)
        g = np.clip(q / .6, 0, 1) ** 2
        r = fr(np.clip(q, 0, 1)) * (1 + g * (.07 * np.sin(2 * a + 1.) + .055 * np.sin(3 * a + 2.6)))
        y = fy(np.clip(q, 0, 1)) + g * (.013 * np.sin(3 * a + .7) + .007 * np.sin(5 * a + 2.1)) + .007 * np.sin(q * 9 * np.cos(a) + 1.) * np.sin(q * 9 * np.sin(a)) * ss(.8, .5, q)
        return np.stack([np.sin(a) * r, y, np.cos(a) * r], -1)
    # pictures -------------------------------------------------------------------------------------------------------------------------------
    ramp = ([(0, '#6b5539'), (.45, '#8a7350'), (.70, '#99835b'), (.82, '#a69663'), (.92, '#b4b06b'), (1, '#c3c482')], [(0, '#645a42'), (.45, '#82795a'), (.70, '#8e8a64'), (.82, '#96996a'), (.92, '#a2ad72'), (1, '#b7c68c')])
    for nm, rect, seed, rp in (('arm_a', (0, 0, 192, 60), 3, ramp[0]), ('arm_b', (0, 64, 192, 60), 11, ramp[1]), ('arm_c', (0, 128, 192, 60), 17, ramp[0]), ('arm_d', (0, 192, 192, 60), 19, ramp[1])):
        q = Patch(at, nm, rect, lambda u, v: np.stack([0 * u, v * .03, u * .08], -1), out=(1, 0, 0))
        u, v = q.u, q.v
        n, g = fbm(u * 9, v * 3, 4, seed), fbm(u * 60, v * 16, 3, seed + 1)
        c = pwc(rp, np.clip(u + .10 * (n - .5) * ss(1., .7, u), 0, 1)) * (1 + .16 * (n - .5) + .10 * (g - .5))[..., None]
        c = c * (pw([(0, .42), (.25, .58), (.50, .80), (.72, .95), (.85, 1.), (1, 1.)], u) * (.74 if seed > 12 else 1.))[..., None]      # deep between the arms it is dark, and the short ones stand in the shade
        q.own_relief(.08, .03); q.put(c, 1, .58, 0, pw([(0, .3), (.3, .5), (.6, .85), (.85, 1), (1, 1)], u) * (.7 if seed > 12 else 1.))
    D = Patch(at, 'cap', (196, 0, 316, 316), lambda u, v: cap(np.hypot(u * 2 - 1, 1 - v * 2), np.arctan2(u * 2 - 1, 1 - v * 2)), out='away')
    x, y = D.u * 2 - 1, 1 - D.v * 2
    rr = np.hypot(x, y)
    f1, rn, *_ = cells(x * 21 + 60, y * 21 + 60, 5, .75)
    n = fbm(x * 5 + 9, y * 5, 4, 8)
    k = ss(.56, .30, f1)
    c = mix('#2a2215', '#3a301e', n)
    c = mix(c, mix('#5a4a2c', '#575a34', (rn < .42).astype(F)), k * .35)
    mo = ss(.075, .055, np.hypot(x, y * 1.6))
    c = mix(c, '#6e4a3a', mo); c = mix(c, '#2a120e', ss(.045, .02, np.hypot(x, y * 2.4)))
    D.carve(.0014 * k * (1 - mo)); D.put(c * pw([(0, 1), (.62, 1), (.8, .6), (1, .3)], rr)[..., None], 1, .55, 0, .45 + .5 * k)
    # for the far level: the whole shape with all its arms in one skin
    pf2 = np.array([(0, .240), (.08, .236), (.15, .212), (.198, .172), (.216, .125), (.198, .085), (.150, .062)])
    ar2 = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pf2, axis=0).T))]); ar2 = ar2 / ar2[-1]
    f2r, f2y = PchipInterpolator(ar2, pf2[:, 0]), PchipInterpolator(ar2, pf2[:, 1])

    def far(u, v):
        q, a = np.clip(np.hypot(u * 2 - 1, 1 - v * 2), 0, 1), np.arctan2(u * 2 - 1, 1 - v * 2)
        r = f2r(q) * (1 + np.clip(q / .6, 0, 1) ** 2 * (.07 * np.sin(2 * a + 1.) + .055 * np.sin(3 * a + 2.6)))
        return np.stack([np.sin(a) * r, f2y(q) + .013 * np.sin(3 * a + .7) * np.clip(q / .6, 0, 1) ** 2, np.cos(a) * r], -1)
    Z = Patch(at, 'far', (0, 420, 92, 92), far, out='away')
    fx, fy_ = Z.u * 2 - 1, 1 - Z.v * 2
    g1, gn, _, ox, oy = cells(fx * 12 + 60, fy_ * 12 + 60, 9, .8)
    rad = np.maximum(np.hypot(fx, fy_), 1e-4)
    along = (ox * fx + oy * fy_) / rad                                    # each arm: a bright tip outside, its shaded stem toward the middle
    c = mix('#3b3120', mix(pwc(ramp[0], .55 + .5 * along), pwc(ramp[1], .55 + .5 * along), (gn < .42).astype(F)), ss(.62, .40, np.abs(ox * fy_ - oy * fx) / rad * 1.5 + .25 * np.maximum(-along, 0)))
    Z.carve(.010 * ss(.6, .1, g1)); Z.put(c * ss(1.05, .72, rad)[..., None], 1, .6)
    CO = [(-.02, .092), (.0, .088), (.010, .081), (.028, .077), (.046, .082), (.066, .098)]

    def column(u, v):
        """u round, v from under the cushion down to the foot"""
        a, t = 2 * np.pi * np.asarray(u, float), 1 - np.asarray(v, float)
        q = pw([(0, -.02), (1, .068)], t)
        r = pw(CO, q) * (1 + .035 * np.sin(a * 7 + 1) * np.sin(np.pi * t) + .06 * np.sin(2 * a + 1.) * t)
        return np.stack([np.sin(a) * r, q + .010 * np.sin(3 * a + .7) * t, np.cos(a) * r], -1)
    C_ = Patch(at, 'column', (0, 320, 512, 96), column, out='away')
    u, v = C_.u, C_.v
    n, g = fbm(u * 14, v * 5, 4, 5), fbm(u * 90, v * 20, 3, 6)
    row = np.mod(u * 46, 1) - .5
    wart = bell(np.hypot(row * 1.1, np.mod(v * 11 + .5 * np.mod(np.floor(u * 46), 2), 1) - .5), .24) * ss(.85, .55, v)
    c = pwc([(0, '#5c4f86'), (.5, '#7a6da3'), (1, '#988cba')], np.clip(.55 + 1.1 * (n - .5) + .25 * (g - .5) - .15 * v, 0, 1))
    c = mix(c, '#b3a9cc', wart * .5); c = mix(c, '#4c4470', np.abs(row) ** 3 * 3.2 * ss(1, .5, v)); c = mix(c, '#6d6257', ss(.80, .97, v + .08 * (n - .5)) * .75)
    c = c * pw([(0, .25), (.25, .55), (.55, .92), (.85, .9), (1, .55)], v)[..., None]
    C_.carve(.0016 * wart + .0010 * (n - .5) - .0010 * np.abs(row) ** 3 * 8 * ss(1, .5, v)); C_.put(c, 1, .5, 0, pw([(0, .3), (.4, .8), (.9, .9), (1, .5)], v))

    # arms --------------------------------------------------------------------------------------------------------------------------------------
    def arms(m, N, kinds, seed, fat=1., long=1., q0=.10):
        """kinds: [(share, stations along the arm, length)]; spread evenly over the cushion like the seeds of a sunflower"""
        rg = np.random.default_rng(seed)
        qs = np.linspace(0, .80, 400)
        area = np.cumsum(np.maximum(fr(qs), 0) + 1e-4); area = np.interp(q0, qs, area) + (area[-1] - np.interp(q0, qs, area)) * (np.arange(N) + .5) / N
        q, a = np.interp(area, np.cumsum(np.maximum(fr(qs), 0) + 1e-4), qs), np.arange(N) * 2.399963 + rg.normal(0, .06, N)
        e = 3e-3
        p = cap(q, a)
        n = unit(np.cross(cap(q + e, a) - cap(q - e, a), cap(q, a + e) - cap(q, a - e)))
        n *= np.where((n * (p - [0, .098, 0])).sum(1, keepdims=True) < 0, -1, 1)
        lean = np.stack([noise3(p * 12 + 31 * k, 5 + k) - .5 for k in range(3)], 1) * 2.0      # neighbours lean the same way
        lean = lean - n * (lean * n).sum(1, keepdims=True)
        d = unit(n + lean * .42 + rg.normal(0, .12, (N, 3)) + np.array([0, .10, 0]))
        pick = rg.permutation(N)
        for j in range(N):
            w0 = pick[j] / N
            for share, us, lk, sides in kinds:
                w0 -= share
                if w0 < 0:
                    break
            us = np.array(us, float)
            pf = pw([(0, .0066), (.35, .0060), (.66, .0057), (.90, .0072), (.955, .0068), (.980, .0050), (1, .0002)], us) * fat
            ln = .090 * lk * long * rg.uniform(.88, 1.14)
            t = us[:, None]
            Q = p[j] - n[j] * .010 + d[j] * ln * t + (lean[j] * .60 + rg.normal(0, .13, 3) - np.array([0, .42 * q[j] ** 3, 0])) * ln * t ** 2 + rg.normal(0, .022, 3) * ln * np.sin(2 * np.pi * t)
            Q[:, 1] = np.maximum(Q[:, 1], .012 + .25 * np.minimum(Q[:, 1], 0))
            w = np.zeros((len(us), 4)); w[:, 0] = .35 * np.clip((us - .15) / .85, 0, 1) ** 1.2; w[:, 1] = rg.uniform()
            dark = lk < .9
            stalk(m, at, ('arm_d' if dark else 'arm_b') if rg.uniform() < .42 else ('arm_c' if dark else 'arm_a'), Q, pf * rg.uniform(.88, 1.14), w, sides, us, rg.uniform(), soft=.45)
    L = [Mesh() for _ in range(3)]
    nil = lambda P, u, v: (0, 0, 0)
    arms(L[0], 224, [(.44, [0, .34, .67, .90, .980, 1], 1.06, 4), (.56, [.05, .955, 1], .82, 3)], 5)
    arms(L[1], 84, [(1., [.05, .95, 1], 1.02, 3)], 5, 1.45)
    arms(L[2], 26, [(1., [.35, .95, 1], 1.12, 3)], 5, 2.1, q0=.2)

    def lid(m, qs, na, bake, D=D):
        a = np.arange(na) * 2 * np.pi / na
        q = np.concatenate([[0.], np.repeat(qs, na)]); A = np.concatenate([[0.], np.tile(a, len(qs))])
        U, V = (q * np.sin(A) + 1) / 2, (1 - q * np.cos(A)) / 2
        P, N = D.point(U, V)
        i, j = np.arange(na), (np.arange(na) + 1) % na
        I = [np.stack([0 * i, 1 + i, 1 + j], 1)] + [t for k in range(len(qs) - 1) for t in (np.stack([1 + k * na + i, 1 + (k + 1) * na + i, 1 + (k + 1) * na + j], 1), np.stack([1 + k * na + i, 1 + (k + 1) * na + j, 1 + k * na + j], 1))]
        D.emit(m, P, N, U, V, np.concatenate(I), nil, False, bake)
    lid(L[0], [.32, .58, .76, .98], 12, True); lid(L[1], [.5, .75, .98], 8, False); lid(L[2], [.42, .74, 1.], 8, True, Z)

    def shut(P, N, u, v):
        P, N = P.copy(), N.copy()
        a, b = u <= 1e-9, u >= 1 - 1e-9
        P[b] = P[a]; N[a] = N[b] = unit(N[a] + N[b])
        return P, N
    C_.mesh(L[0], 14, [0, .35, .70, 1], nil, fix=shut); C_.mesh(L[1], 8, [0, 1], nil, fix=shut, bake=False)
    move = ('float w = sway.r, a = sway.g * 6.28, d = sin(t * .62 + p.x * 5. + p.z * 3.); p.x += w * (.080 * d + .030 * sin(t * 1.3 + a) + .016 * sin(t * 2.3 + a * 2.)) * mix(.7, 1.3, k); '
            'p.z += w * (.045 * d + .030 * cos(t * 1.1 + a * 1.7)) * mix(.7, 1.3, k); p.y -= w * .030 * abs(d);')
    info = dict(common='Magnificent sea anemone', latin='Heteractis magnifica', length=.45, speed=0, move=move)
    return finish('anemone', [(f'anemone_LOD{i}', m) for i, m in enumerate(L)], at, path, bake=L[0].join(L[2]), nsize=(512, 512), osize=(256, 256), info=info)


def leaf(at, name, rect, root, d, across, L_, wid, bow=0., cup=0., out=None):
    """A flat rounded leaf (tail fan, gill plate): u along from the root, v across. wid: [(u, half width)] in metres."""
    d = unit(np.array(d, float)); a = np.array(across, float); a = unit(a - d * (a @ d)); n = np.cross(a, d)
    root = np.asarray(root, float)

    def fn(u, v):
        u, x = np.asarray(u, float), 2 * np.asarray(v, float) - 1
        w = pw(wid, u)
        return root + d * (u * L_ - .10 * L_ * x * x * ss(.5, 1, u))[..., None] + a * (x * w)[..., None] + n * (bow * u * u + cup * x * x * u)[..., None]
    return Patch(at, name, rect, fn, out=n if out is None else out)


# ------------------------------------------------------------------ Caribbean spiny lobster (Panulirus argus), 40 cm without the feelers
def lobster(path):
    """Stands on y = 0. COLOR_0: R = along the big feelers (1 at the tip), G = along a leg (1 at the foot), B = phase of that leg or feeler, A = small feelers."""
    at = Atlas(512, 512)
    ORG = .165
    b = Body(at, (0, 0, 268, 172), 1., end=.160, nose=(0, .0745), org=ORG,
             top=[(.002, .0815), (.008, .0895), (.020, .0985), (.040, .1060), (.060, .1095), (.066, .1085), (.074, .1105), (.095, .1130), (.115, .1130), (.135, .1110), (.150, .1085), (.156, .1050), (.160, .0960)],
             bot=[(.002, .0670), (.008, .0560), (.020, .0480), (.040, .0420), (.070, .0390), (.100, .0395), (.125, .0430), (.145, .0480), (.156, .0540), (.160, .0610)],
             wid=[(.002, .0130), (.008, .0215), (.020, .0290), (.040, .0360), (.062, .0400), (.090, .0428), (.115, .0428), (.135, .0412), (.150, .0390), (.156, .0370), (.160, .0300)],
             mid=.50, kt=.90, kb=.72, dens=[(0, 1.25), (.16, 1.)])
    s, x, y = b.s, b.P0[..., 0], b.P0[..., 1]
    P = b.P0
    n, m, g = fbm3(P * 30, 4, 3), fbm3(P * 120, 3, 4), fbm3(P * 600, 2, 6)
    groove = bell(s - .066 + .35 * np.maximum(.100 - y, 0), .0030) * ss(.055, .070, y)            # the neck groove round the carapace
    rear = bell(s - .1465, .0030) * ss(.050, .060, y)
    keel = bell(x, .0045) * ss(.07, .10, s) * ss(.145, .13, s) * (y > .09)
    b.lift(-.0028 * groove - .0020 * rear + .0010 * keel + .0016 * (n - .5) + .0018 * bell(np.hypot((s - .108) / 1.7, (x - .020) / 1.), .012) * (y > .08))
    b.finish_shape(2)
    fr = ss(.060, .030, s)
    f1, ed, rn = cobbles((P + .006 * (fbm3(P * 45, 3, 9)[..., None] - .5)) * [38, 30, 27], 5, .8)
    net = (1 - ss(.035, .110, ed)) * ss(.055, .075, s)
    net = np.maximum(net, bell(x, .0022) * ss(.068, .08, s) * (y > .09))
    c = pwc([(0, '#4d2a1c'), (.4, '#7a4228'), (.7, '#99593a'), (1, '#b27850')], np.clip(.45 + 1.0 * (n - .5) + .5 * (m - .5) + .25 * ss(.09, .05, y), 0, 1))
    c = mix(c, '#9c8a6d', fr * (.35 + .5 * ss(.45, .65, m)))
    c = mix(c, '#e3cfa2', net * (.75 + .2 * m)); c = mix(c, '#3a1f16', bell(ed - .19, .05) * ss(.06, .08, s) * .4)
    lat = ss(.066, .050, y)
    c = mix(c, '#d2b98c', lat * .5)
    dc, rc = cells3(P / .0052, 7, .9)
    pit = (1 - ss(.16, .32, dc)) * (1 - net)
    c = mix(c, '#2c1711', pit * .55 * (1 - lat)); c = mix(c, '#c98f55', ss(.32, .42, dc) * ss(.55, .45, dc) * .25 * (1 - lat))
    c = mix(c, c * .55, groove * .7 + rear * .5)
    b.carve(-.00055 * pit + .0010 * (m - .5) + .0003 * (g - .5) + .0004 * net)
    b.put(c * (1 + .12 * (g - .5))[..., None], 1, .40 + .12 * (m - .5), 0, 1 - .45 * groove - .35 * rear - .25 * pit)

    # abdomen: six plates, each lying over the next -------------------------------------------------------------------------------------------------
    Z0, SG = .020, .0245
    top_, bot_, wd_ = (lambda z: pw([(-.150, .0560), (-.125, .0700), (-.095, .0890), (-.060, .1010), (-.020, .1070), (.020, .1060)], z)), (lambda z: pw([(-.150, .0400), (-.110, .0430), (-.060, .0500), (.020, .0560)], z)), (lambda z: pw([(-.150, .0245), (-.125, .0285), (-.095, .0330), (-.055, .0368), (-.010, .0385), (.020, .0375)], z))
    rows_t, rows_w, rows_b, ST = [], [], [], []
    for i in range(7):
        z0, z1 = Z0 - SG * i, Z0 - SG * (i + 1) if i < 6 else Z0 - SG * 6 - .010
        for z, o in ((z0 - 1e-5, -.0034), (z0 - .30 * (z0 - z1), -.0012), (z0 - .72 * (z0 - z1), .0006), (z1 + 2e-4, .0002)):
            rows_t.append((Z0 - z, top_(z) + o)); rows_w.append((Z0 - z, wd_(z) + o * .9)); rows_b.append((Z0 - z, bot_(z)))
            ST.append(Z0 - z)
    ab = Body(at, (272, 0, 240, 172), 1., end=ST[-1], nose=None, org=Z0, top=rows_t, bot=rows_b, wid=rows_w, mid=.42, kt=.95, kb=.55, name='abdomen')
    sa, xa, ya = ab.s, ab.P0[..., 0], ab.P0[..., 1]
    P = ab.P0
    i_ = np.clip(np.floor(sa / SG), 0, 6); f = sa / SG - i_
    n, m, g = fbm3(P * 34, 4, 13), fbm3(P * 130, 3, 14), fbm3(P * 600, 2, 16)
    up = np.clip((ya - bot_(Z0 - sa)) / (top_(Z0 - sa) - bot_(Z0 - sa)), 0, 1)
    gv = bell(f - .56, .045) * ss(.25, .45, up)
    ab.carve(-.0016 * gv + .0008 * (m - .5) + .0003 * (g - .5) - .0010 * ss(.12, 0, f) + .0012 * bell(f - .96, .05)); ab.finish_shape(2)
    c = pwc([(0, '#4a281b'), (.4, '#74402a'), (.7, '#93583a'), (1, '#ad7650')], np.clip(.42 + 1.0 * (n - .5) + .5 * (m - .5) + .3 * ss(.45, .15, up), 0, 1))
    c = mix(c, '#2e1812', bell(f - .80, .05) * .6); c = mix(c, '#e0c78c', bell(f - .90, .050) * .85); c = mix(c, '#7a3520', ss(.955, 1., f) * .6)
    c = mix(c, '#35201a', gv * .7)
    ang = np.arctan2(xa, ya - .062)
    for seg, a0, r0, k0 in [(1, .62, .0050, 1.), (5, .60, .0042, 1.)] + [(j, a, .0017, .9) for j in range(6) for a in (.22, .95, 1.25)]:
        d = np.hypot((f - .34) * SG, (ang - a0) * .040)
        c = mix(c, '#1d110d', ss(r0 * 1.75, r0 * 1.2, d) * (i_ == seg) * .75); c = mix(c, '#f0e2b4', ss(r0 * 1.12, r0 * .85, d) * (i_ == seg) * k0)
    c = mix(c, '#c8a873', ss(.30, .12, up) * .5)
    ab.put(c * (1 + .12 * (g - .5))[..., None], 1, .40 + .1 * (m - .5), 0, 1 - .6 * ss(.16, 0, f) - .35 * gv)

    # leaves: tail fan, side points, swimmerets ----------------------------------------------------------------------------------------------------------------
    def fan(q, seed):
        u, v = q.u, q.v
        n, g = fbm(u * 6, v * 6, 4, seed), fbm(u * 40, v * 40, 2, seed + 1)
        rib = np.sin((v - .5) * (46 - 16 * u) * 2)
        e = np.minimum(np.minimum(v, 1 - v) * 1.6, 1 - u) + .015 * (n - .5)
        c = pwc([(0, '#8e4a2a'), (.25, '#9a6a3c'), (.5, '#6f7440'), (.75, '#4f5f3a'), (1, '#4a5636')], np.clip(u + .3 * (n - .5), 0, 1))
        c = mix(c, '#e2c878', ss(.20, .165, e) * ss(.095, .125, e) * ss(.12, .3, u)); c = mix(c, '#16130f', ss(.105, .085, e) * ss(.020, .035, e) * ss(.1, .25, u)); c = mix(c, '#c79c5a', ss(.03, .01, e))
        c = mix(c, '#d9a05a', bell(v - .5, .035) * ss(.8, .5, u) * .55)
        q.carve(.0005 * rib * ss(.15, .4, u) + .0006 * bell(v - .5, .04) * ss(.9, .6, u))
        q.put(c * (1 - .10 * np.clip(rib, 0, 1) + .1 * (g - .5))[..., None], 1, .42, 0, 1 - .3 * ss(.15, 0, u))
        return q
    back = np.array([0, -.52, -1.])
    W1, W2 = [(0, .009), (.25, .0165), (.55, .0205), (.82, .0200), (.95, .0150), (1, .0085)], [(0, .007), (.2, .0135), (.5, .0205), (.8, .0215), (.94, .0165), (1, .0090)]
    tel = fan(leaf(at, 'telson', (0, 176, 96, 84), (0, .0530, -.1330), back, (1, 0, 0), .066, W1, bow=-.006, cup=-.003, out=(0, 1, 0)), 3)
    ur = [fan(leaf(at, 'uro_a', (100, 176, 100, 84), (.0115, .0500, -.1350), unit(back) + [.42, -.04, .04], (1, -.12, .4), .066, W2, bow=-.006, cup=-.003, out=(0, 1, 0)), 4),
          fan(leaf(at, 'uro_b', (204, 176, 100, 84), (.0190, .0470, -.1330), unit(back) + [1.05, -.10, .16], (1, -.22, 1.), .062, W2, bow=-.007, cup=-.003, out=(0, 1, 0)), 5)]
    pl = Patch(at, 'side', (308, 176, 56, 40), lambda u, v: np.stack([0 * u, -u * .02, -v * .02], -1), out=(1, 0, 0))
    c = mix(pwc([(0, '#93583a'), (.5, '#c09050'), (1, '#e0c78c')], pl.u + .2 * (fbm(pl.u * 6, pl.v * 6, 3, 5) - .5)), '#2e1812', bell(pl.v - .14, .07) * .6)
    pl.put(c, 1, .42)
    sw = leaf(at, 'swim', (308, 220, 56, 40), (.0165, .0500, Z0 - SG * 1.5), (.30, -1., -.35), (-.35, 0, 1.), .030, [(0, .003), (.3, .0085), (.6, .0100), (.85, .0080), (1, .0025)], bow=.004, cup=.002, out=(1, 0, 0))
    e = np.minimum(np.minimum(sw.v, 1 - sw.v) * 1.3, 1 - sw.u)
    sw.put(mix(mix('#cda549', '#a8893f', sw.u + .3 * fbm(sw.u * 5, sw.v * 5, 3, 4) - .15), '#17120e', ss(.17, .11, e)), 1, .45)

    # rods: legs, feelers, horns -------------------------------------------------------------------------------------------------------------------------------------
    def rod(name, rect, paint, lu, lv):
        q = Patch(at, name, rect, lambda u, v: np.stack([0 * u, v * lv, u * lu], -1), out=(1, 0, 0))
        c, h = paint(q.u, q.v)
        q.carve(h); q.own_relief(lu, lv); q.put(c, 1, .42)
        return q

    def p_leg(u, v):
        """Stripes along the leg: v = 0 front .. 1 back; joints orange, tips dark."""
        n, g = fbm(u * 20, v * 3, 3, 3), fbm(u * 80, v * 9, 2, 4)
        c = pwc([(0, '#b5662a'), (.20, '#c9803a'), (.30, '#26384e'), (.46, '#31507a'), (.55, '#1e2c40'), (.64, '#dcb878'), (.78, '#c0722e'), (1, '#8e4a22')], np.clip(v + .05 * (n - .5), 0, 1))
        c = mix(c, '#d9964a', np.maximum(bell(u - .445, .030), bell(u - .535, .022)) * .75); c = mix(c, '#c98a48', ss(.10, .0, u) * .6)
        c = mix(c, '#7a4220', ss(.55, .75, u) * .45); c = mix(c, '#3a2214', ss(.88, .97, u) * .75)
        return c * (1 + .2 * (g - .5))[..., None], .0004 * np.sin(v * 9 * np.pi) * ss(.9, .8, u) + .0003 * (g - .5)
    rod('leg', (0, 264, 300, 36), p_leg, .20, .036)

    def p_whip(u, v):
        n, g = fbm(u * 30, v * 3, 3, 3), fbm(u * 200, v * 9, 2, 4)
        ring = np.mod(u * 74, 1)
        c = pwc([(0, '#a8705c'), (.3, '#94563f'), (.7, '#7c4432'), (1, '#6a3a2c')], np.clip(u + .3 * (n - .5), 0, 1))
        c = mix(c, '#c79c86', bell(ring - .2, .10) * .35); c = mix(c, '#2e1812', bell(ring - .62, .07) * .5)
        th = bell(np.hypot((ring - .5) / .22, (np.mod(v * 5 + .5 * np.mod(np.floor(u * 74), 2), 1) - .5) / .26), 1.)
        return mix(c, '#e6cfae', th * .55), .0005 * th - .0003 * bell(ring - .62, .08)
    rod('whip', (0, 304, 512, 28), p_whip, .52, .04)

    def p_base(u, v):
        n, m = fbm(u * 9, v * 6, 4, 3), fbm(u * 40, v * 24, 3, 4)
        c = pwc([(0, '#5b4a48'), (.45, '#9a8478'), (.7, '#b9a08a'), (1, '#d8c5a4')], np.clip(.5 + 1.1 * (n - .5) + .8 * (m - .5), 0, 1))
        c = mix(c, '#6f7aa8', ss(.52, .70, fbm(u * 7, v * 5 + 9, 3, 8)) * .45); dc = cells(u * 20, v * 9, 6, .9)[0]
        c = mix(c, '#d8863e', (1 - ss(.12, .24, dc)) * .7); c = mix(c, '#241712', bell(dc - .30, .05) * .35 + bell(np.mod(u * 3, 1) - .0, .03) * .8 + bell(np.mod(u * 3, 1) - 1., .03) * .8)
        return c, .0012 * (1 - ss(.10, .30, dc)) + .0010 * (m - .5)
    rod('base', (304, 264, 148, 36), p_base, .085, .075)

    def p_horn(u, v):
        n = fbm(u * 5, v * 4, 3, 3)
        k = u + .06 * (n - .5)
        c = mix('#b98a5a', '#f1e9d2', np.clip(bell(k - .32, .10) + bell(k - .72, .09), 0, 1)); c = mix(c, '#15100e', np.clip(bell(k - .52, .08) + ss(.84, .93, k), 0, 1) * .93)
        return c, .0004 * (n - .5)
    rod('horn', (456, 264, 56, 36), p_horn, .05, .03)

    def p_thin(u, v):
        n = fbm(u * 26, v * 2, 3, 9)
        return mix(pwc([(0, '#c9a765'), (.35, '#8a6a3c'), (.6, '#3d2a22'), (1, '#2a1a18')], u), '#1c1412', ss(.55, .7, n) * .4), 0 * u
    rod('thin', (368, 176, 144, 16), p_thin, .2, .008)
    flat_rect(at, 'spine', (368, 196, 64, 24), lambda u, v: (pwc([(0, '#a8703f'), (.35, '#c98f4a'), (.6, '#efe3c0'), (.8, '#f4eddb'), (1, '#1c1412')], u), .35))
    flat_rect(at, 'eye', (436, 196, 48, 24), lambda u, v: (mix(mix('#080809', '#1d2026', ss(.5, 1., u)), '#7a5a3a', ss(.24, .14, u)), .08))

    # meshes -------------------------------------------------------------------------------------------------------------------------------------------------------------
    nil = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    b.mesh(L[0], b.u_of_s(np.array([0, .0025, .008, .017, .029, .043, .056, .066, .076, .092, .110, .128, .1425, .1475, .154, .1595])), [0, .10, .21, .33, .45, .57, .70, .84, 1], nil, both=True, seam=True, sig=(1, 1), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array([0, .008, .028, .064, .100, .140, .157])), [0, .22, .46, .70, 1], nil, both=True, seam=True, sig=(5, 5), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array([0, .020, .090, .153])), [0, .35, .72, 1], nil, both=True, seam=True, sig=(9, 9), pole=(1, 0))
    ab.mesh(L[0], ab.u_of_s(np.array(ST)), [0, .17, .34, .51, .68, 1], nil, both=True, seam=True)
    ab.mesh(L[1], ab.u_of_s(np.array([q for i in range(7) for q in (ST[i * 4], ST[i * 4 + 3])])), [0, .30, .64, 1], nil, both=True, seam=True, bake=False)
    ab.mesh(L[2], ab.u_of_s(np.array([ST[0], ST[13], ST[-1]])), [0, .36, .70, 1], nil, both=True, seam=True, bake=False)
    for i in range(1, 6):                                                 # side points of the plates
        z0, z1 = Z0 - SG * i - .002, Z0 - SG * (i + 1)
        q, nn = ab.point(ab.u_of_s(np.array([Z0 - z0, Z0 - z1])), np.array([.655, .655]))
        q = q - nn * .0010
        tip = np.array([(q[0, 0] + q[1, 0]) / 2 + .0050, min(q[0, 1], q[1, 1]) - .0185, z1 - .0045])
        md = np.array([(q[0, 0] + q[1, 0]) / 2 + .0055, (q[0, 1] + q[1, 1]) / 2 - .008, (z0 + z1) / 2 - .001])
        for lod in (0, 1):
            V_ = np.array([q[0], q[1], tip, md]) if lod == 0 else np.array([q[0], q[1], tip])
            I_ = np.array([(0, 1, 3), (1, 2, 3), (0, 3, 2)]) if lod == 0 else np.array([(0, 1, 2)])
            pl.emit(L[lod], V_, np.tile(unit(np.array([1., .15, 0])), (len(V_), 1)), np.array([0, 0, 1, .45])[:len(V_)], np.array([.1, .9, .8, .5])[:len(V_)], I_, nil, True, False)
        if i < 5:
            sw.mesh(L[0], [0, .35, .75, 1], [0, .5, 1], nil, both=True, bake=i == 1, shift=np.array([-.0008 * (i - 1), -.0030 * (i - 1), -SG * (i - 1)]))
    tel.mesh(L[0], [0, .3, .6, .85, 1], [0, .25, .5, .75, 1], nil); tel.mesh(L[1], [0, .6, 1], [0, 1], nil, bake=False); tel.mesh(L[2], [0, 1], [0, 1], nil, bake=False)
    for q in ur:
        q.mesh(L[0], [0, .3, .6, .85, 1], [0, .33, .67, 1], nil, both=True); q.mesh(L[1], [0, .6, 1], [0, 1], nil, both=True, bake=False); q.mesh(L[2], [0, 1], [0, 1], nil, both=True, bake=False)
    rg = np.random.default_rng(4)
    foot = [(.150, .232), (.168, .168), (.170, .090), (.160, .010), (.142, -.066)]
    for sd in (1, -1):
        fl = dict(flip=sd < 0)
        for i, (fx, fz) in enumerate(foot):
            fx, fz = fx + rg.normal(0, .006), fz + rg.normal(0, .008)
            h = np.array([.0150, .0520, .126 - .0245 * i])
            K_ = lambda k, y: np.array([h[0] + (fx - h[0]) * k, y, h[2] + (fz - h[2]) * k])
            ky = .096 - .004 * abs(i - 2) + rg.normal(0, .003)
            pts = np.array([h, K_(.20, .0505), K_(.38, .5 * (.056 + ky)), K_(.585, ky), K_(.62, ky - .001), K_(.715, ky - .010), K_(.745, ky - .018), K_(.875, .040), K_(.955, .015), K_(.978, .009), K_(1., .0002)])
            rr = np.array([.0080, .0068, .0050, .0050, .0056, .0052, .0045, .0036, .0029, .0022, .0004])
            us = np.array([0, .09, .26, .425, .45, .525, .55, .74, .87, .91, 1])
            ph = ((i * .5 + (0 if sd > 0 else .5)) % 1) * .999
            w = np.stack([0 * us, us ** 1.5, 0 * us + ph, 0 * us], 1)
            stalk(L[0], at, 'leg', pts, rr, w, 5, us, vs=(0, 2.), **fl)
            k = [0, 3, 5, 8, 10]
            stalk(L[1], at, 'leg', pts[k], rr[k] * 1.1, w[k], 3, us[k], vs=(0, 2.), **fl)
            k = [0, 4, 10]
            stalk(L[2], at, 'leg', pts[k], rr[k] * 1.5, w[k], 3, us[k], vs=(0, 2.), **fl)
        mp = np.array([(.0060, .0560, .1420), (.0125, .0470, .1560), (.0140, .0420, .1720), (.0100, .0500, .1830), (.0060, .0600, .1850)])          # the pair of small legs at the mouth
        us = np.array([0, .2, .5, .75, 1.]); wm = np.zeros((5, 4)); wm[:, 3] = .25 * us; wm[:, 2] = .4
        stalk(L[0], at, 'leg', mp, [.0060, .0056, .0046, .0040, .0006], wm, 5, us, vs=(0, 2.), **fl)
        # thick feeler bases, then the whips
        bp = np.array([(.0155, .0745, .148), (.0220, .0745, .166), (.0350, .0750, .184), (.0400, .0757, .189), (.0540, .0800, .203), (.0600, .0820, .208), (.0720, .0870, .217), (.0800, .0900, .223)])
        br = np.array([.0100, .0128, .0118, .0128, .0112, .0118, .0096, .0070])
        us = np.array([0, .16, .31, .35, .64, .68, .92, 1.])
        wv = np.zeros((8, 4)); wv[:, 0] = [0, 0, .005, .01, .02, .03, .05, .06]; wv[:, 2] = .2 if sd > 0 else .7
        stalk(L[0], at, 'base', bp, br, wv, 7, us, vs=(0, 2.), tip=False, **fl); k = [0, 2, 5, 7]; stalk(L[1], at, 'base', bp[k], br[k] * 1.08, wv[k], 4, us[k], vs=(0, 2.), tip=False, **fl)
        up_ = 1 if sd > 0 else .8
        wh = np.array([bp[-1], (.108, .1010, .248), (.166, .100 + .040 * up_, .296), (.240, .100 + .100 * up_, .334), (.322, .100 + .172 * up_, .350 + .012 * sd), (.404, .100 + .250 * up_, .344 + .030 * sd)])
        for lod, cnt, sides in ((0, 11, 5), (1, 6, 3), (2, 3, 3)):
            q = curve(wh, cnt); u = np.linspace(0, 1, cnt)
            if lod == 2:                                                  # far away the whip starts right at the head
                q, u = np.vstack([bp[0], q]), np.append(0, u); cnt += 1
            w = np.zeros((cnt, 4)); w[:, 0] = .06 + .94 * u; w[:, 2] = .2 if sd > 0 else .7
            w[0, 0] *= lod < 2
            stalk(L[lod], at, 'whip', q, (.0066 * (1 - u) ** .8 + .0009) * (1, 1.25, 1.7)[lod], w, sides, u, vs=(0, 2.), **fl)
        for j, (dx, dy) in enumerate(((.030, .035), (.062, .008))):       # small forked feelers
            pts = np.array([(.0060, .0790, .160), (.0085, .0870, .182), (.0125, .0960, .205), (.0125 + dx * .5, .100 + dy, .250), (.0125 + dx * 1.3, .096 + dy * 1.3, .300), (.0125 + dx * 2.1, .080 + dy * 1.1, .340)])
            for lod, cnt in ((0, 8), (1, 4)):
                q = curve(pts, cnt); u = np.linspace(0, 1, cnt)
                w = np.zeros((cnt, 4)); w[:, 3] = np.clip((u - .25) / .75, 0, 1); w[:, 2] = .3 * j + (.1 if sd > 0 else .55)
                stalk(L[lod], at, 'thin', q, pw([(0, .0030), (.3, .0026), (.36, .0015), (1, .0006)], u) * (1, 1.5)[lod], w, 3, u, vs=(0, 2.), **fl)
        # horns over the eyes, eyes on stalks
        hr = np.array([(.0135, .0900, .144), (.0150, .1010, .153), (.0162, .1100, .166), (.0168, .1150, .180), (.0165, .1165, .193)])
        z4 = np.zeros((5, 4))
        stalk(L[0], at, 'horn', hr, [.0068, .0058, .0046, .0030, .0002], z4, 6, [0, .3, .55, .78, 1.], vs=(0, 2.), **fl); stalk(L[1], at, 'horn', hr[[0, 2, 4]], [.0072, .0050, .0002], z4[:3], 3, [0, .55, 1.], vs=(0, 2.), **fl)
        e0 = np.array([.0155, .0870, .1535]); ed_ = unit(np.array([.62, .30, .55]))
        t = np.array([0, .30, .42, .62, .82, .95, 1.]); er = np.array([.0036, .0036, .0060, .0074, .0062, .0034, .0002])
        stalk(L[0], at, 'eye', e0 + ed_ * (t * .0170)[:, None], er, np.zeros((7, 4)), 8, t, **fl); stalk(L[1], at, 'eye', e0 + ed_ * (t[[0, 3, 6]] * .0170)[:, None], er[[0, 3, 6]], np.zeros((3, 4)), 4, t[[0, 3, 6]], **fl)

    def spines(m, lod):
        """Rows of forward-pointing spines on the front of the shell and on the feeler bases."""
        B, T, r = [], [], []
        rows = [(.0185, .12, .0080), (.031, .10, .0062), (.045, .105, .0054), (.0225, .24, .0080), (.036, .25, .0062), (.052, .26, .0056), (.030, .37, .0068), (.046, .40, .0058), (.080, .16, .0040), (.084, .30, .0044), (.090, .42, .0044), (.100, .20, .0034), (.106, .34, .0036), (.122, .25, .0032), (.126, .40, .0034), (.013, .30, .0062), (.016, .44, .0066)]
        for i, (s0, v0, h) in enumerate(rows):
            if lod and h < .006:
                continue
            p, nn = b.point(b.u_of_s(np.array([s0])), np.array([v0]))
            B.append(p[0] - nn[0] * .0015); T.append(p[0] + unit(nn[0] * .7 + [0, .1, 1.]) * h * 1.15); r.append(h * .30)
        n0 = len(B)
        cones(m, at, 'spine', B, T, r, seg=4 if lod == 0 else 3, both=True)
        if lod == 0:
            B, T, r = [], [], []
            for (x0, y0, z0), dr, h in (((.026, .0860, .172), (-.2, .8, .7), .0075), ((.036, .0865, .186), (0, .8, .7), .0085), ((.052, .0905, .203), (.2, .9, .5), .0075), ((.066, .0945, .215), (.3, .9, .4), .0060), ((.030, .0790, .189), (-.6, .2, 1), .0085), ((.050, .0830, .212), (-.5, .2, 1), .0080), ((.066, .0880, .224), (-.5, .1, 1), .0065), ((.026, .0660, .182), (-.5, -.5, 1), .0060), ((.046, .0880, .189), (.7, .7, -.1), .0065)):
                p = np.array([x0, y0, z0]); d = unit(np.array(dr, float))
                B.append(p - d * .002); T.append(p + d * h); r.append(h * .28)
            cones(m, at, 'spine', B, T, r, seg=3, both=True)
    spines(L[0], 0); spines(L[1], 1)
    move = ('float a = sway.r * sway.r, h = sway.b * 6.28, w = smoothstep(.5, 1.1, k); p.x += a * (.060 * sin(t * .55 + h) + .022 * sin(t * 1.3 + h * 2.)); p.y += a * .050 * sin(t * .43 + h * 1.7); p.z += a * .060 * sin(t * .5 + h * .6 + 1.); '
            'float f = t * 7. + h, g = sway.g; p.z += g * w * .026 * sin(f); p.y += g * w * .020 * max(0., cos(f)); p.y += (1. - g) * (1. - a) * (.0014 * sin(t * 1.1) + .003 * w * sin(t * 14.)); '
            'float c = sway.a * sway.a; p.xy += c * vec2(.012 * sin(t * 2.1 + h), .016 * sin(t * 3.4 + h * 3.)) + c * .012 * step(.93, sin(t * 1.7 + h)) * vec2(sin(t * 40.), 0.);')
    info = dict(common='Caribbean spiny lobster', latin='Panulirus argus', length=.40, speed=.12, move=move)
    return finish('lobster', [(f'lobster_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)
