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
        d = unit(n + lean * .26 + rg.normal(0, .12, (N, 3)) + np.array([0, .10, 0]))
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
    pl.own_relief(.02, .02); pl.put(c, 1, .42)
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
    def plates(P, N, u, v):
        """At the step between two plates every edge is lit like the plate it belongs to."""
        q = ab.s_of_u(u)
        c = np.round(q / SG) * SG
        k = (np.abs(q - c) < 8e-4) & (c > .01) & (c < SG * 6.5)
        N = N.copy()
        N[k] = ab.point(ab.u_of_s(c[k] + np.where(q[k] > c[k], .0032, -.0032)), v[k])[1]
        N[k & ((v <= 1e-9) | (v >= 1 - 1e-9)), 0] = 0
        return P, unit(N)
    ab.calm(np.abs(sa - np.round(sa / SG) * SG) < 1.1e-3)
    ab.mesh(L[0], ab.u_of_s(np.array(ST)), [0, .17, .34, .51, .68, 1], nil, both=True, seam=True, fix=plates)
    ab.mesh(L[1], ab.u_of_s(np.array([q for i in range(7) for q in (ST[i * 4], ST[i * 4 + 3])])), [0, .30, .64, 1], nil, both=True, seam=True, fix=plates, bake=False)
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


# ------------------------------------------------------------------ giant isopod (Bathynomus giganteus), 35 cm
def isopod(path):
    """Stands on y = 0. COLOR_0: R = along the long feelers, G = along a leg (1 at the foot), B = phase of that leg or feeler."""
    at, ORG = Atlas(512, 512), .175
    # plates: head, seven of the trunk, five short ones, tail plate
    cut = np.cumsum([0, .036] + [.0270] * 7 + [.0112] * 5 + [.0690])
    T_ = [(0, .0300), (.006, .0385), (.016, .0475), (.036, .0590), (.08, .0705), (.14, .0770), (.20, .0745), (.25, .0650), (.285, .0545), (.32, .0410), (.342, .0290), (.35, .0225)]
    B_ = [(0, .0215), (.02, .0170), (.06, .0145), (.2, .0140), (.3, .0160), (.35, .0190)]
    W_ = [(0, .0150), (.004, .0270), (.010, .0370), (.020, .0465), (.036, .0555), (.06, .0660), (.10, .0770), (.15, .0815), (.20, .0800), (.24, .0735), (.27, .0665), (.29, .0630), (.315, .0600), (.333, .0520), (.344, .0370), (.35, .0200)]
    rt, rw, ST = [], [], []
    for i in range(len(cut) - 1):
        a, c = cut[i], cut[i + 1]
        n_ = 9 if i in (0, len(cut) - 2) else 4
        for f in np.linspace(0, 1, n_):
            s_ = a + (c - a) * f + (1e-5 if f == 0 else -2e-4 if f == 1 and i < len(cut) - 2 else 0)
            o = 0 if i == 0 and f < .9 else (-.0030 * (1 - ss(0, .30, f)) if i else 0) + .0010 * ss(.6, 1., f) * (i < len(cut) - 2)
            rt.append((s_, pw(T_, s_) + o)); rw.append((s_, pw(W_, s_) + o * .8)); ST.append(s_)
    ST = np.array(ST)
    b = Body(at, (0, 0, 512, 208), 1., end=cut[-1], nose=None, org=ORG, top=rt, wid=rw, bot=B_, mid=.16, kt=.94, kb=.30, dens=[(0, 1.25), (.05, 1.1), (.35, 1.)])
    s, x, y = b.s, b.P0[..., 0], b.P0[..., 1]
    P = b.P0
    i_ = np.clip(np.searchsorted(cut, s, side='right') - 1, 0, len(cut) - 2)
    a_, w_ = cut[i_], (cut[1:] - cut[:-1])[i_]
    f = (s - a_) / w_
    out_ = np.abs(x) / np.maximum(b.wid(s), 1e-4)                          # 0 middle of the back .. 1 side
    top_ = y > pw(B_, s) + .004
    n, m, g = fbm3(P * 26, 4, 3), fbm3(P * 110, 3, 4), fbm3(P * 640, 2, 6)
    dc, rc = cells3(P / .0030, 7, .95)
    pit = (1 - ss(.14, .34, dc)) * top_ * (.4 + .6 * ss(.35, .6, n))
    trunk = (i_ >= 1) & (i_ <= 7)
    cox = trunk * bell(out_ - .885, .010) * ss(.05, .2, f)                # line of the side plates
    rim = np.maximum(ss(.90, .975, f) * (i_ < 13), 0)
    kl = bell(x, .0035) * (i_ == 13) * ss(.05, .2, f)
    tail = (i_ == 13)
    b.lift(.0012 * kl + .0009 * (n - .5) * top_ - .0008 * (i_ == 0) * bell(s - .029, .004)); b.finish_shape(2)
    b.carve(-.00050 * pit + .00055 * bell(f - .93, .03) * (i_ < 13) - .0016 * ss(.10, 0, f) * (i_ > 0) - .0011 * cox + .0006 * (m - .5) + .0002 * (g - .5))
    c = pwc([(0, '#574c53'), (.4, '#75686d'), (.7, '#8f8182'), (1, '#a89997')], np.clip(.50 + .9 * (n - .5) + .45 * (m - .5) + .12 * ss(.5, 1., out_), 0, 1))
    c = mix(c, '#a08a68', ss(.52, .74, fbm3(P * [16, 16, 40], 4, 12)) * .42)
    c = mix(c, '#5c5058', pit * .55); c = mix(c, '#b69a6c', rim * .72); c = mix(c, '#4a3d3c', bell(f - .885, .022) * (i_ < 13) * .35)
    c = mix(c, '#40343a', ss(.12, 0, f) * (i_ > 0) * .70); c = mix(c, '#5c4d4c', cox * .65)
    c = mix(c, '#b39b74', ss(.93, .99, out_) * .45 * top_); c = mix(c, '#cbbfbb', kl * .35)
    c = mix(c, '#a8958a', (~top_) * .75)
    sc = strokes(P[..., 2], P[..., 0], 26, 5, (-.17, .17, 0, .08), (.004, .022), (.0004, .0009), 0., 1.2)
    c = mix(c, '#d8cfc9', sc * .45 * top_)
    b.put(c * (1 + .10 * (g - .5))[..., None], 1, .36 + .12 * (m - .5) + .1 * rim, 0, 1 - .45 * ss(.12, 0, f) * (i_ > 0) - .22 * pit - .3 * cox)

    # eyes: long triangles of facets under the rim of the head ---------------------------------------------------------------------------------------------
    def eye(u, v):
        """u from the middle outwards, v top .. bottom"""
        u, v = np.asarray(u, float), np.asarray(v, float)
        sa = .0016 + .0215 * u ** 1.15
        xw = b.wid(sa)
        h0, h1 = .0315 + .0075 * u, .0285 - .0050 * u
        yy = h0 + (h1 - h0) * v
        bul = .0028 * np.sin(np.pi * np.clip(u * .9 + .07, 0, 1)) ** .6 * np.sin(np.pi * np.clip(v * .8 + .1, 0, 1)) ** .7
        nx = np.clip(u * 1.1, 0, 1); nz = np.sqrt(1 - nx ** 2 * .9)
        return np.stack([xw + nx * bul - .0006, yy, ORG - sa + nz * bul], -1)
    E_ = Patch(at, 'eye', (0, 212, 200, 72), eye, out=(.6, 0, 1))
    hx = E_.u * 62, E_.v * 17
    dc, r1, *_ = cells(hx[0] + .5 * np.mod(np.floor(hx[1]), 2), hx[1], 5, .12)
    ed = np.minimum(np.minimum(E_.u, 1 - E_.u) * 5, np.minimum(E_.v, 1 - E_.v) * 2.4)
    sh = fbm(E_.u * 3, E_.v * 2, 3, 8)
    c = mix(pwc([(0, '#17110d'), (.5, '#4a3a22'), (1, '#a08850')], np.clip(.25 + .55 * sh + .35 * (r1 - .5), 0, 1)), '#0a0706', ss(.30, .50, dc) * .8)
    c = mix(c, '#5a4a46', ss(.10, .02, ed))
    E_.carve(.00035 * ss(.5, .1, dc)); E_.put(c, 1, .12, 0, 1 - .3 * ss(.2, 0, ed))

    # side plates, tail leaves --------------------------------------------------------------------------------------------------------------------------------------
    def shell(q, seed, dark=0.):
        n, m = fbm(q.u * 5, q.v * 5, 4, seed), fbm(q.u * 26, q.v * 26, 3, seed + 1)
        e = np.minimum(np.minimum(q.v, 1 - q.v) * 1.4, 1 - q.u)
        c = pwc([(0, '#695d62'), (.5, '#8c7e80'), (1, '#aa9d99')], np.clip(.5 + .9 * (n - .5) + .6 * (m - .5), 0, 1))
        c = mix(c, '#b69a6c', ss(.12, .03, e) * .7); c = mix(c, '#5a4d50', ss(.14, 0, q.u) * .6)
        q.carve(.0006 * (m - .5) + .0008 * bell(e - .10, .03)); q.put(c, 1, .40, 0, 1 - .45 * ss(.18, 0, q.u))
        return q
    pl = shell(Patch(at, 'side', (204, 212, 72, 56), lambda u, v: np.stack([0 * u, -u * .014, -v * .026], -1), out=(1, 0, 0)), 5)
    pl.R = pl.R * .2; pl.own_relief(.014, .026)
    W1 = [(0, .006), (.25, .0125), (.6, .0165), (.88, .0140), (1, .0070)]
    ur = [shell(leaf(at, 'uro_a', (280, 212, 90, 56), (.0350, .0255, ORG - .300), (.42, -.10, -1.), (1, .1, .4), .052, W1, bow=-.004, cup=-.002, out=(0, 1, 0)), 6), shell(leaf(at, 'uro_b', (374, 212, 90, 56), (.0430, .0230, ORG - .296), (.95, -.14, -1.), (1, .1, .9), .044, W1, bow=-.004, cup=-.002, out=(0, 1, 0)), 7)]

    def rod(name, rect, paint, lu, lv):
        q = Patch(at, name, rect, lambda u, v: np.stack([0 * u, v * lv, u * lu], -1), out=(1, 0, 0))
        c, h = paint(q.u, q.v)
        q.carve(h); q.own_relief(lu, lv); q.put(c, 1, .42)

    def p_leg(u, v):
        n, m = fbm(u * 16, v * 3, 3, 3), fbm(u * 70, v * 12, 3, 4)
        c = pwc([(0, '#8c7a72'), (.5, '#a8958a'), (1, '#c2b2a4')], np.clip(.5 + .8 * (n - .5) + .6 * (m - .5), 0, 1))
        for j in (.16, .47, .60, .84):
            c = mix(c, '#8a6450', bell(u - j, .016) * .45); c = mix(c, '#5a3e34', bell(u - j - .012, .006) * .6)
        c = mix(c, '#b98a62', ss(.84, .9, u) * .6); c = mix(c, '#3a241c', ss(.955, .99, u) * .85)
        return c, .00012 * (m - .5)
    rod('leg', (0, 292, 256, 36), p_leg, .10, .03)

    def p_feel(u, v):
        n, g = fbm(u * 20, v * 3, 3, 9), fbm(u * 90, v * 6, 2, 4)
        r = np.mod(u * 52, 1)
        c = mix(pwc([(0, '#b3a097'), (.3, '#c09a72'), (1, '#8a5f45')], u + .2 * (n - .5)), '#5a3a2e', bell(r - .5, .12) * .45 * ss(.26, .32, u))
        for j in (.085, .175, .275):
            c = mix(c, '#7a5040', bell(u - j, .010) * .75)
        return c, .0003 * bell(r, .2)
    rod('feeler', (260, 292, 252, 24), p_feel, .17, .02)
    flat_rect(at, 'spine', (468, 212, 44, 24), lambda u, v: (pwc([(0, '#a0949b'), (.5, '#b69a6c'), (1, '#6a4a34')], u), .4))
    fc = Patch(at, 'face', (204, 332, 120, 72), lambda u, v: np.stack([(v - .5) * .040 * (1 - .45 * u), .0300 - .0215 * u, ORG - .0010 + .0050 * np.sin(np.pi * np.clip(u * .8 + .15, 0, 1)) * np.cos((v - .5) * 2.2) - .004 * u], -1), out=(0, 0, 1))
    n, m = fbm(fc.u * 6, fc.v * 6, 4, 5), fbm(fc.u * 30, fc.v * 30, 3, 6)
    c = pwc([(0, '#75676a'), (.5, '#97877f'), (1, '#b3a394')], np.clip(.5 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
    ln = np.maximum.reduce([bell(fc.v - .5, .018) * ss(.45, .6, fc.u), bell(fc.u - .34 - .5 * (fc.v - .5) ** 2, .022), bell(fc.u - .66 + .7 * (fc.v - .5) ** 2, .022)])
    c = mix(c, '#4a3230', ln * .85); fc.carve(-.0010 * ln + .00015 * (m - .5) + .0012 * bell(np.hypot(fc.u - .17, (fc.v - .5) * 1.4), .12)); fc.put(c, 1, .42, 0, 1 - .5 * ln)

    # meshes ----------------------------------------------------------------------------------------------------------------------------------------------------------------
    nil = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    def plates(P, N, u, v):
        """At the step between two plates every edge is lit like the plate it belongs to."""
        q = b.s_of_u(u)
        c = cut[np.argmin(np.abs(q[:, None] - cut[None]), 1)]
        k = (np.abs(q - c) < 8e-4) & (c > .01) & (c < .34)
        N = N.copy()
        N[k] = b.point(b.u_of_s(c[k] + np.where(q[k] > c[k], .0032, -.0032)), v[k])[1]
        N[k & ((v <= 1e-9) | (v >= 1 - 1e-9)), 0] = 0
        return P, unit(N)
    b.calm(np.min(np.abs(s[..., None] - cut[1:-1]), -1) < 1.1e-3)
    b.mesh(L[0], b.u_of_s(np.unique(np.concatenate([[0, .003, .008, .015, .024], ST[8:9]] + [ST[9 + 4 * k:13 + 4 * k][[0, 1, 3]] for k in range(7)] + [ST[37 + 4 * k:41 + 4 * k][[0, 3]] for k in range(5)] + [[cut[-2] + 2e-5, .296, .314, .330, .342, .3499]]))), [0, .13, .26, .39, .51, .61, .68, .80, 1], nil, both=True, seam=True, fix=plates)
    b.mesh(L[1], b.u_of_s(np.unique(np.concatenate([[0, .010, .034]] + [[cut[k] + 1e-5, cut[k + 1] - 2e-4] for k in range(1, 8)] + [[cut[8] + 1e-5, .255, .281, .315, .3499]]))), [0, .24, .46, .64, 1], nil, both=True, seam=True, fix=plates, bake=False)
    b.mesh(L[2], b.u_of_s(np.array([0, .036, .12, .21, .29, .3499])), [0, .36, .65, 1], nil, both=True, seam=True, bake=False)
    E_.mesh(L[0], [0, .12, .28, .46, .64, .82, 1], [0, .33, .67, 1], nil, both=True); E_.mesh(L[1], [0, .5, 1], [0, 1], nil, both=True, bake=False)
    fc.mesh(L[0], [0, .2, .45, .7, 1], [0, .25, .5, .75, 1], nil); fc.mesh(L[1], [0, 1], [0, .5, 1], nil, bake=False)
    for k in range(1, 8):
        z0, z1 = ORG - cut[k] - .001, ORG - cut[k + 1]
        q, nn = b.point(b.u_of_s(np.array([cut[k] + .001, cut[k + 1] - 1e-3])), np.array([.555, .555]))
        q = q - nn * .0008
        dn = np.array([[.0040, -.0088, -.0010], [.0052, -.0098, -.0040 - .0011 * k]])
        V_ = np.stack([q[0], q[1], q[0] + dn[0], q[1] + dn[1], (q[0] + q[1]) / 2 + [.0044, -.0042, -.001]])
        I_ = np.array([(0, 1, 4), (1, 3, 4), (3, 2, 4), (2, 0, 4)])
        for lod in (0, 1):
            j = I_ if lod == 0 else np.array([(0, 1, 3), (0, 3, 2)])
            pl.emit(L[lod], V_ if lod == 0 else V_[:4], np.tile(unit(np.array([1., .25, 0])), (5 - lod, 1)), np.array([0, 0, 1, 1, .5])[:5 - lod], np.array([.04, .96, .04, .96, .5])[:5 - lod], j, nil, True, False)
    for q in ur:
        q.mesh(L[0], [0, .3, .65, .9, 1], [0, .33, .67, 1], nil, both=True); q.mesh(L[1], [0, .6, 1], [0, 1], nil, both=True, bake=False)
    sa = np.concatenate([np.linspace(.322, .3499, 200), np.linspace(.3499, .322, 200)])      # teeth on the edge of the tail plate, evenly along its outline
    ox = b.wid(sa) * np.append(np.ones(200), -np.ones(200)); oz = ORG - sa
    al = np.concatenate([[0], np.cumsum(np.hypot(np.diff(ox), np.diff(oz)))]); k = np.interp(np.linspace(0, al[-1], 13), al, np.arange(400.))
    q = np.stack([np.interp(k, np.arange(400.), w) for w in (ox, oz)], 1)
    d = np.stack([np.interp(k + 9, np.arange(400.), w) - np.interp(k - 9, np.arange(400.), w) for w in (ox, oz)], 1)
    d = unit(np.stack([-d[:, 1], 0 * k + .12, d[:, 0]], 1) * [1, 1, 1]); d = unit(d * np.where((d * np.stack([q[:, 0], 0 * k, q[:, 1] - (ORG - .30)], 1)).sum(1, keepdims=True) < 0, [-1, 1, -1], 1) + [0, 0, -.55])
    B0 = np.stack([q[:, 0], pw(B_, ORG - q[:, 1]) + .0042, q[:, 1]], 1)
    cones(L[0], at, 'spine', B0 - d * .0030, B0 + d * .0085, np.full(13, .0028), seg=4); cones(L[1], at, 'spine', (B0 - d * .003)[::2], (B0 + d * .0095)[::2], np.full(7, .0034), seg=3)
    rg = np.random.default_rng(4)
    for sd in (1, -1):
        fl = dict(flip=sd < 0)
        for i in range(7):
            z = ORG - cut[i + 1] - .015
            if i < 3:                                                     # the front three are hooks that reach forward
                fz, fx, kz = z + .034 + .004 * i, .072 + .010 * i, z + .010
            else:
                fz, fx, kz = z + .006 - .024 * (i - 3), .104 + .004 * (i - 3), z - .003 - .011 * (i - 3)
            fz, fx = fz + rg.normal(0, .004), fx + rg.normal(0, .004)
            h = np.array([.034, .0210, z]); kn = np.array([.55 * fx + .026, .0305 + .003 * (i > 2) + rg.normal(0, .0015), kz])
            ft = np.array([fx, .0004, fz])
            md = kn + (ft - kn) * .42 + [.004, .0045, 0]
            pts = np.array([h, h + (kn - h) * .38 + [0, -.001, 0], h + (kn - h) * .80, kn, md + (kn - md) * .55, md, md + (ft - md) * .45 + [.001, .0012, 0], md + (ft - md) * .74 + [.0008, .0006, 0], ft])
            rr = np.array([.0072, .0062, .0058, .0056, .0054, .0044, .0036, .0026, .0004])
            us = np.array([0, .16, .40, .48, .57, .66, .80, .90, 1])
            w = np.stack([0 * us, us ** 1.5, 0 * us + ((i * .28 + (0 if sd > 0 else .5)) % 1) * .999, 0 * us], 1)
            stalk(L[0], at, 'leg', pts, rr, w, 5, us, vs=(0, 2.), **fl)
            k = [0, 3, 5, 8]; stalk(L[1], at, 'leg', pts[k], rr[k] * 1.1, w[k], 3, us[k], vs=(0, 2.), **fl)
            if i % 2 == 0:
                k = [0, 3, 8]; stalk(L[2], at, 'leg', pts[k], rr[k] * 1.5, w[k], 3, us[k], vs=(0, 2.), **fl)
        ph = .2 if sd > 0 else .7
        A2 = np.array([(.0120, .0240, .1735), (.0230, .0205, .1830), (.0340, .0200, .1880), (.0480, .0215, .1870), (.0680, .0230, .1720), (.0860, .0220 + .002 * sd, .1420), (.0960, .0190, .1050), (.1020, .0150, .0680 + .006 * sd)])
        A1 = np.array([(.0090, .0270, .1745), (.0170, .0265, .1860), (.0270, .0275, .1930), (.0400, .0290, .1950), (.0560, .0290, .1920)])
        for lod, cnt, sides in ((0, 13, 5), (1, 6, 3), (2, 3, 3)):
            u = np.linspace(0, 1, cnt); w = np.zeros((cnt, 4)); w[:, 0] = np.clip((u - .15) / .85, 0, 1); w[:, 2] = ph
            stalk(L[lod], at, 'feeler', curve(A2, cnt), pw([(0, .0048), (.26, .0036), (.30, .0024), (1, .0005)], u) * (1, 1.2, 1.8)[lod], w, sides, u, vs=(0, 2.), **fl)
            if lod < 2:
                c_ = (7, 3)[lod]; u = np.linspace(0, 1, c_); w = np.zeros((c_, 4)); w[:, 0] = .45 * np.clip((u - .15) / .85, 0, 1); w[:, 2] = ph + .1
                stalk(L[lod], at, 'feeler', curve(A1, c_), pw([(0, .0036), (.3, .0028), (.36, .0017), (1, .0004)], u), w, sides, u, vs=(0, 2.), **fl)
    move = ('float a = sway.r * sway.r, h = sway.b * 6.28, w = smoothstep(.5, 1.1, k); p.x += a * (.010 * sin(t * .9 + h) + .005 * sin(t * 2.3 + h * 2.)); p.y += a * (.009 * sin(t * .7 + h * 1.7) + .004 * sin(t * 1.9)); p.z += a * .008 * sin(t * .8 + h); '
            'float f = t * 6. + h, g = sway.g; p.z += g * w * .013 * sin(f); p.y += g * w * .010 * max(0., cos(f)); p.y += (1. - g) * (.0008 * sin(t * .8) + .0012 * w * sin(t * 12.)); p.x += g * (1. - w) * .0010 * sin(t * .6 + h * 3.);')
    info = dict(common='Giant isopod', latin='Bathynomus giganteus', length=.35, speed=.06, move=move)
    return finish('isopod', [(f'isopod_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)


# ------------------------------------------------------------------ vent tube worms (Riftia pachyptila), a cluster 1.2 m high
def tubeworms(path):
    """The cluster stands on y = 0, its tubes go on a little below. COLOR_0: R = how far a point is carried by the water (0 at the foot, about .3 at the
    rim of a tube, .75 at the tip of a plume), G = a phase for every worm."""
    at = Atlas(512, 512)
    # pictures -------------------------------------------------------------------------------------------------------------------------------
    for nm, rect, seed in (('tube', (0, 0, 512, 112), 3), ('tube_b', (0, 116, 512, 84), 21)):
        q = Patch(at, nm, rect, lambda u, v: np.stack([0 * u, v * .06, u], -1), out=(1, 0, 0))
        u, v = q.u, q.v
        n, m, g = fbm(u * 9, v * 1.6, 4, seed), fbm(u * 46, v * 5, 3, seed + 1), fbm(u * 210, v * 16, 2, seed + 2)
        ph = u * 21 + .9 * (n - .5) + .10 * np.sin(np.pi * v)                # growth: the tube is a stack of slightly flared pieces
        pm = np.mod(ph, 1)
        fl = pm ** 4 * ss(1., .90, pm)
        c = pwc([(0, '#a89f8e'), (.4, '#cdc5b3'), (.8, '#e6e0d0'), (1, '#f2eee2')], np.clip(.44 + .9 * (n - .5) + .8 * (m - .5) + .28 * u, 0, 1))
        old = ss(.70, .08, u + .34 * (n - .5) + .16 * (m - .5))               # rust and soot of the vent on the lower part
        c = mix(c, pwc([(0, '#3a2c22'), (.5, '#7b5434'), (1, '#b08a5a')], np.clip(.5 + 1.3 * (m - .5) + .4 * (g - .5), 0, 1)), old * .82)
        c = mix(c, '#54473a', ss(.60, .72, fbm(u * 26, v * 4, 3, seed + 5)) * ss(.95, .5, u) * .55)
        c = mix(c, '#d9c68a', ss(.64, .74, fbm(u * 15 + 9, v * 3, 3, seed + 7)) * ss(.5, .25, np.abs(u - .35)) * .5)
        c = c * (1 - .24 * (bell(pm - .02, .055) + bell(pm - 1.02, .055)) + .05 * (g - .5))[..., None]
        lim = np.zeros(u.shape, F)                                          # limpets
        rg = np.random.default_rng(seed)
        for _ in range(11):
            a, b, s = rg.uniform(.04, .97), rg.uniform(.06, .94), rg.uniform(.0035, .0062)
            d = np.hypot((u - a), (v - b) * .06) / s
            k = ss(1.05, .85, d)
            rib = np.sin(np.arctan2((v - b) * .06, u - a) * 13)
            c = mix(c, mix('#a08a6c', '#d3c2a2', np.clip(1.1 - d, 0, 1) + .25 * rib * np.clip(d, 0, 1) + .3 * (g - .5)), k * .85); c = mix(c, '#5a4c3e', bell(d - 1.08, .10) * .45)
            lim = np.maximum(lim, np.clip(1 - d, 0, 1))
        c = c * pw([(0, .35), (.08, .6), (.25, .92), (.45, 1), (1, 1)], u)[..., None]
        q.carve(.0009 * fl + .0008 * (m - .5) + .0011 * lim); q.own_relief(.95, .06); q.put(c, 1, .55, 0, pw([(0, .3), (.2, .8), (.4, 1), (1, 1)], u))
    LP = .215                                                               # one plume, along +Y; its pale middle shows in the furrows at v = 0 and v = .5
    pr = table([(0, .0125), (.05, .0185), (.13, .0240), (.30, .0290), (.52, .0312), (.72, .0285), (.87, .0208), (.96, .0112), (1, .0006)])

    def plume(u, v):
        u, a = np.asarray(u, float), 2 * np.pi * np.asarray(v, float)
        r = pr(u)[0]
        f = 1 - (.46 * np.exp(-((np.mod(a + np.pi, 2 * np.pi) - np.pi) / .34) ** 2) + .24 * np.exp(-((a - np.pi) / .30) ** 2)) * ss(1.02, .9, u) * ss(0, .1, u)
        return np.stack([np.sin(a) * r * f * 1.16, u * LP, np.cos(a) * r * f * .98], -1)
    for nm, rect, seed, dk in (('plume', (0, 204, 268, 304), 5, 1.), ('plume_b', (272, 204, 240, 304), 13, .82)):
        q = Patch(at, nm, rect, plume, out='away', wrap=True)
        u, v = q.u, q.v
        n, m = fbm(u * 7, np.sin(2 * np.pi * v) * 2 + 3, 4, seed), fbm(u * 30, v * 34, 3, seed + 1)
        s = np.abs(np.mod(v * 2, 1) - .5) * 2                                 # 0 at the side, 1 at a furrow
        front = np.abs(np.mod(v + .5, 1) - .5) < .25
        core = np.where(front, ss(.80, .93, s + .05 * (m - .5)), ss(.88, .97, s + .05 * (m - .5)) * .8) * ss(.02, .10, u)
        lay = u * 46 + 5.5 * s ** 1.4 + 1.1 * (n - .5) + .5 * (fbm(u * 4, v * 22, 2, seed + 3) - .5)   # leaflets rise from the middle to the sides
        r1, i = np.abs(np.mod(lay, 1) - .5) * 2, np.floor(lay)
        fine = fbm(lay * 4.2, s * 6 + 20 * front, 2, seed + 4)
        h = hash2(i, 0 * i + front, seed)
        c = pwc([(0, '#4a0709'), (.35, '#860f12'), (.65, '#b01c1a'), (1, '#d2473a')], np.clip(.86 - .68 * r1 ** 1.6 + .34 * (h - .5) + .55 * (fine - .5) + .25 * (n - .5), 0, 1))
        c = mix(c, '#e07a66', ss(.35, .05, r1) * ss(.55, .75, fine) * .45)
        c = mix(c, pwc([(0, '#c98a7c'), (.5, '#e6bfb0'), (1, '#f4e2d6')], np.clip(.55 + 1.1 * (m - .5), 0, 1)), np.maximum(core, ss(.965, .99, u) * .8))
        c = mix(c, '#3a0c0b', bell(s - .84, .05) * front * .5); c = mix(c, '#5a1a12', ss(.09, .02, u) * .85)
        c = c * (dk * pw([(0, .45), (.06, .6), (.16, .9), (.3, 1), (1, 1)], u))[..., None]
        q.carve(.0016 * (1 - r1 ** 1.6) * (1 - core) + .0005 * (fine - .5) + .0012 * (n - .5))
        P = q.P0; q.own_relief(LP, np.maximum(2 * np.pi * pr(u)[0] * 1.02, .02)); q.put(c, 1, .45, 0, np.clip(1 - .5 * r1 ** 2 * (1 - core), 0, 1) * pw([(0, .4), (.12, .9), (.3, 1), (1, 1)], u))

    # the worms: old tall ones in the middle, short ones round them --------------------------------------------------------------------------------------------------
    N = 20
    rg = np.random.default_rng(11)
    j = np.arange(N)
    ang, rel = j * 2.399963 + rg.normal(0, .15, N), np.sqrt((j + .5) / N)
    base = np.stack([np.cos(ang), np.sin(ang)], 1) * (rel * .165)[:, None]
    H = np.clip(1.00 - .40 * rel ** 2.2 + rg.normal(0, .10, N), .34, 1.0); H[[13, 16, 18]] = [.30, .42, .24]; H[0] = .985
    top = base * (1.5 + 1.2 * H[:, None]) + rg.normal(0, .050, (N, 2))
    for _ in range(300):                                                   # plumes and tubes do not stand in each other
        for k_ in range(N):
            d = top[k_] - np.delete(top, k_, 0); dh = np.abs(H[k_] - np.delete(H, k_)); l = np.linalg.norm(d, axis=1) + 1e-6
            top[k_] += (d / l[:, None] * np.maximum(.105 * ss(.34, .10, dh) + .060 * ss(.05, .3, dh) - l, 0)[:, None]).sum(0) * .3
    L = [Mesh() for _ in range(3)]
    tmp = []
    for us, nv in (([0, .10, .30, .55, .80, .94, 1], [0, .06, .17, .28, .41, .5, .59, .72, .83, .94, 1]), ([0, .30, .75, 1], [0, .1, .3, .5, .7, .9, 1]), ([0, .45, 1], [0, .333, .667, 1])):
        tmp.append([])
        for nm in ('plume', 'plume_b'):
            m = Mesh()
            q = Patch.__new__(Patch); q.at, q.name, q.fn, q.wrap, q.sg = at, nm, plume, True, 1.
            u, v = at.grid(nm); q.P0 = plume(u, v); n_ = normals(q.P0); q.sg = np.sign((n_ * (q.P0 - [0, LP / 2, 0])).sum()); q.N0 = q.N = (n_ * q.sg).astype(F); q.D = np.zeros(u.shape, F); q.V = None
            q.mesh(m, us, nv, lambda P, u, v: (u, 0, 0), fix=close_v, pole=(0, 1)); tmp[-1].append(m.arrays())
    for k_ in range(N):
        b, t, h = base[k_], top[k_], H[k_]
        s = np.linspace(0, 1, 60)
        wob = rg.normal(0, .024, 2)
        xz = b + (t - b) * (1 - (1 - s[:, None]) ** 1.7) + wob * np.sin(np.pi * s[:, None]) + wob[::-1] * .5 * np.sin(2 * np.pi * s[:, None])
        C = np.stack([xz[:, 0], -.05 + (h + .05) * s, xz[:, 1]], 1)
        fat = rg.uniform(.88, 1.12) * (.72 + .28 * ss(.2, .7, h))
        ph, nm = rg.uniform(), 'tube' if rg.uniform() < .55 else 'tube_b'
        r0 = lambda y: .30 * np.clip(y, 0, 1) ** 1.6
        top_t = unit(C[-1] - C[-4])
        lp = rg.uniform(.80, 1.08) * (.55 + .45 * ss(.2, .8, h))
        if k_ == 0:
            lp = 1.
        roll, bend = rg.uniform(0, 2 * np.pi), rg.normal(0, .035, 3) * [1, 0, 1]
        for lod in range(3):
            if lod == 2 and k_ in (12, 13, 15, 16, 18, 19):
                continue
            st, sides = (([0, .28, .56, .82, .965, 1], 6), ([0, .55, 1], 4), ([0, 1], 3))[lod]
            st = np.array(st, float)
            Q = np.stack([np.interp(st, s, C[:, i]) for i in range(3)], 1)
            R = pw([(0, .0150), (.28, .0180), (.56, .0198), (.82, .0212), (.965, .0215), (1, .0262)], st) * fat * (1, 1.08, 1.3)[lod]
            w = np.zeros((len(st), 4)); w[:, 0] = r0(Q[:, 1]); w[:, 1] = ph
            stalk(L[lod], at, nm, Q, R, w, sides, 1 - (1 - st) * np.clip((h + .05) / 1.03, 0, 1), 0., tip=False, up=(np.cos(roll * 3), 0, np.sin(roll * 3)), vs=(0, 2.))
            P, Nn, uv, col, idx = tmp[lod][k_ % 3 == 0]
            e1 = unit(np.cross(top_t, [np.cos(roll), 0, np.sin(roll)])); e2 = np.cross(e1, top_t)
            y = P[:, 1:2] * lp
            wd = fat * (.70 + .30 * lp) * (1, 1.05, 1.35)[lod]
            X = C[-1] - top_t * .016 + e1 * P[:, :1] * wd + e2 * P[:, 2:] * wd + top_t * y + bend * (y / LP) ** 2
            nn = unit(e1 * Nn[:, :1] + e2 * Nn[:, 2:] + top_t * Nn[:, 1:2])
            cw = np.zeros((len(P), 4)); cw[:, 0] = r0(h) + .45 * col[:, 0] ** 1.3; cw[:, 1] = ph
            L[lod].add(X, nn, uv, cw, idx.astype(int), lod == 0)
    move = ('float w = sway.r, a = sway.g * 6.28, d = sin(t * .55 + p.x * 4. + p.z * 2.); p.x += w * (.055 * d + .022 * sin(t * 1.3 + a) + .010 * sin(t * 2.9 + a * 2. + p.y * 14.)) * mix(.7, 1.4, k); '
            'p.z += w * (.030 * d + .022 * cos(t * 1.1 + a * 1.7) + .010 * sin(t * 3.3 + a + p.y * 11.)) * mix(.7, 1.4, k); p.y -= w * .012 * abs(d);')
    info = dict(common='Giant tube worms', latin='Riftia pachyptila', length=1.2, speed=0, move=move)
    return finish('tubeworms', [(f'tubeworms_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)
