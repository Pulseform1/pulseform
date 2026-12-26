"""Fishes built by hand: seahorse, lionfish, sardine, anemonefish, anglerfish. Metres, +Z the way they look, +Y up."""
from kit import *


# ------------------------------------------------------------------ lined seahorse (Hippocampus erectus), 14 cm, holding on to a blade of seagrass
def seahorse(path):
    """The blade stands on y = 0 at the origin. COLOR_0: R = the animal swaying on its tail (1 at the head), G = dorsal fin edge, B = pectoral fin edge."""
    at, mm = Atlas(512, 512), 1e-3
    th = np.linspace(0, 1, 34)
    turn = th * 2 * np.pi * 2.25
    R_ = np.interp(th, [0, .4, .85, 1], [6.3, 5.2, 4.5, 5.8])
    coil = np.stack([R_ * np.cos(turn), 37.6 - 9.6 * th ** .92 - 1.2 * ss(.88, 1, th), R_ * np.sin(turn)], 1)
    pts = [(0, 127, -21.5), (0, 120.5, -25.3), (0, 111, -26.8), (0, 100.5, -23.6), (0, 90, -19.9), (0, 80, -18.4), (0, 71, -19.6), (.2, 62, -22.2), (.9, 53.5, -22.8), (2.6, 46.2, -19.6), (4.9, 41., -12.6)] + coil[1:].tolist()
    spine = Path(np.array(pts) * mm, up=(0, 0, -1), n=900)
    Lb = spine.length / mm
    q = [(0, 4.4, 3.8), (8, 4.9, 4.1), (16, 5.7, 4.7), (24, 7.6, 5.6), (32, 10.4, 6.7), (40, 10.9, 6.9), (47, 9.2, 6.3), (53, 6.9, 5.5), (60, 5.5, 4.9), (75, 4.4, 4.1), (95, 3.3, 3.1), (115, 2.5, 2.4), (137, 1.7, 1.7), (157, 1.05, 1.05), (Lb - 1.2, .55, .55), (Lb, .06, .06)]
    RB = [(a / Lb, b * mm, c * mm) for a, b, c in q]
    trunk = lambda u: ss(60, 50, u * Lb)

    def sec(u, a, r1, r2):
        """Seven ridges along the trunk, four along the tail."""
        d = lambda deg, w: bell(np.abs(np.mod(np.degrees(a) + 180, 360) - 180) - deg, w)
        t = trunk(u)
        k = 1 + t * (.075 * d(33, 13) + .070 * d(84, 15) + .065 * d(128, 15) + .10 * d(180, 14) - .035) + (1 - t) * (.17 * (d(42, 17) + d(138, 17)) - .055)
        return r1 * np.cos(a) * k, r2 * np.sin(a) * k
    head = Path(np.array([(0, 123.8, -28.2), (0, 126.2, -21.5), (0, 125.2, -13.5), (0, 121.9, -6), (0, 118.6, 1.2), (0, 116.4, 7.6)]) * mm, up=(0, 1, 0))
    RH = [(u, a * mm, b * mm) for u, a, b in ((0, .2, .2), (.05, 3.3, 2.8), (.15, 5.6, 4.0), (.27, 6.5, 4.6), (.40, 6.1, 4.6), (.51, 4.6, 3.7), (.60, 3.1, 2.7), (.70, 2.45, 2.25), (.85, 2.3, 2.1), (.93, 2.65, 2.3), (.975, 2.5, 2.1), (.995, 1.2, 1.0), (1, .2, .2))]
    soft = Soft(1.7 * mm)
    q = np.linspace(0, .34, 14); soft.chain(spine(q)[0], np.mean(table(RB)(q), 0))
    q = np.linspace(.03, .99, 18); soft.chain(head(q)[0], np.mean(table(RH)(q), 0))
    how = dict(steps=5, reach=6 * mm, k=.5, most=1.0 * mm, gap=.7 * mm)

    # body -----------------------------------------------------------------------------------------------------------------------------------
    b = Patch(at, 'body', (0, 0, 512, 232), tube(spine, RB, sec), out='away', wrap=True)
    up = ss(.20, .10, b.u)
    b.move(coarse(lambda P: soft.join(P, 0, **how)[0] - P, b.P0, 6) * up[..., None])
    s, a = b.u * Lb, np.degrees(2 * np.pi * b.v)
    a = np.abs(np.mod(a + 180, 360) - 180)                                # 0 back .. 180 belly
    rings = list(np.linspace(6.5, 54, 11))
    while rings[-1] < Lb - 4:
        rings.append(rings[-1] + max(3.5 * (1 - (rings[-1] - 54) / (Lb - 30)), 1.35))
    rings = np.array(rings)
    j = np.clip(np.searchsorted(rings, s), 1, len(rings) - 1)
    near = np.where(np.abs(s - rings[j - 1]) < np.abs(s - rings[j]), j - 1, j)
    ds, gap = s - rings[near], np.gradient(rings)[near]
    size = np.interp(s, [0, 40, 60, 110, 140, Lb], [.8, 1., .85, .5, .32, .15])
    ring = bell(ds, .17 * gap)
    t = trunk(b.u)
    lines = [(33, 13), (84, 13), (128, 13), (180, 12)]
    ridge = np.maximum(t * np.maximum.reduce([bell(a - k, w * .6) for k, w in lines]), (1 - t) * np.maximum(bell(a - 42, 12), bell(a - 138, 12)))
    knob = np.maximum(t * np.maximum.reduce([bell(np.hypot(ds / .75, (a - k) / 7.5), 1.) for k, _ in lines]), (1 - t) * np.maximum(bell(np.hypot(ds / (.24 * gap), (a - 42) / 12), 1.), bell(np.hypot(ds / (.24 * gap), (a - 138) / 12), 1.) * .8))
    calm = ss(.0, 6., s)
    b.lift(mm * calm * size * (.42 * ring + .50 * knob - .20 * (1 - ring) * (1 - ridge)))
    hd = Patch(at, 'head', (0, 240, 320, 144), tube(head, RH), out='away', wrap=True)
    back = ss(.62, .50, hd.u)
    hd.move(coarse(lambda P: soft.join(P, 1, **how)[0] - P, hd.P0, 6) * back[..., None])
    hs, ha = hd.u, np.degrees(2 * np.pi * hd.v); ha = np.abs(np.mod(ha + 180, 360) - 180)
    EU, EA, ER = .425, 74., 1.95
    c0 = tube(head, RH)(np.array([EU]), np.array([EA / 360]))[0]
    e = np.linalg.norm((hd.P - c0) * np.where(hd.P[..., :1] > 0, 1, FLIP), axis=-1) / (ER * mm)
    e = np.minimum(np.linalg.norm(hd.P - c0, axis=-1), np.linalg.norm(hd.P - c0 * FLIP, axis=-1)) / (ER * mm)
    cheek = bell(np.hypot((hs - .235) / .105, (ha - 112) / 34), 1.)
    hd.lift(mm * (.75 * bell(e, 1.35) * ss(.3, .5, np.abs(hd.P[..., 0]) / (4 * mm)) - .55 * bell(e, .75) + .55 * cheek + .25 * bell(ha, 16) * ss(.30, .42, hs) * ss(.72, .55, hs) + .20 * bell(np.hypot((hs - .47) / .05, (ha - 28) / 14), 1)))
    hull = Hull([(b, False), (hd, False)], 3)
    for f in (b, hd):
        f.near, f.skin = hull.near, hull.skin

    # skin: ochre with thin wavy lines that follow the neck and run out from the eye, pale knobs ---------------------------------------------------------
    def hide(P, seed=3):
        n, m, g = fbm3(P * 75, 4, seed), fbm3(P * 330, 3, seed + 1), fbm3(P * 1500, 2, seed + 2)
        c = pwc([(0, '#5f3d1c'), (.30, '#8a5f27'), (.55, '#b18238'), (.8, '#c99d4e'), (1, '#d8b36a')], np.clip(.55 + 1.5 * (n - .5) + .5 * (m - .5), 0, 1))
        return c * (1 + .25 * (g - .5))[..., None], n, m, g
    c, n, m, g = hide(b.P)
    dark = ss(70, 10, a) * t + .5 * (1 - t) * ss(80, 20, a)
    c = mix(c, '#6d4720', dark * .45)
    saddle = np.maximum.reduce([bell(s - k, 3.2) for k in (22, 41, 64, 84, 104, 123)]) * ss(150, 60, a)
    c = mix(c, '#4d321b', saddle * .42 * (.5 + n))
    w = np.sin(2 * np.pi * (s / 1.45 + 1.1 * (fbm(s * .16, a * .035, 3, 5) - .5) * 2 + .4 * np.cos(np.radians(a) * 2)))
    lin = ss(.15, .75, w) * t * ss(.40, .60, fbm(s * .09, a * .02, 3, 6) + .10) * ss(26, 45, a)
    c = mix(c, '#e6cf92', lin * .52); c = mix(c, '#56381d', ss(-.2, -.8, w) * t * .22)
    c = mix(c, c * .66, (1 - ring) * (1 - ridge) * .30 * calm); c = mix(c, '#d9bb7c', ring * .16 + ridge * .10)
    c = mix(c, '#efe0b4', knob * .62 * ss(4, 9, s))
    b.carve(mm * (.12 * (m - .5) + .07 * (g - .5) + .05 * w * lin))
    b.put(c, 1, .56 + .12 * (m - .5), 0, 1 - .38 * (1 - ring) * (1 - ridge) * calm * size)
    c, n, m, g = hide(hd.P)
    phi = np.arctan2(hd.P[..., 1] - c0[1], hd.P[..., 2] - c0[2])
    rays = np.sin(phi * 13 + 3.5 * (n - .5) * 2) * ss(1.25, 1.6, e) * ss(4.6, 2.6, e)
    c = mix(c, '#e8d295', ss(.35, .8, rays) * .55 * ss(1.0, .8, hs)); c = mix(c, '#4f331a', ss(-.2, -.8, rays) * .35)
    c = mix(c, '#6d4720', ss(45, 5, ha) * .4)
    strp = np.sin(2 * np.pi * (hs * 15 + .4 * np.cos(np.radians(ha)) + .5 * n))
    c = mix(c, '#5c3c1e', ss(.2, .8, strp) * ss(.60, .68, hs) * ss(1., .93, hs) * .42)
    fan = np.sin(np.arctan2(ha - 100, (hs - .30) * 330) * 15) * cheek
    c = mix(c, '#e2c684', cheek * .22)
    edge = bell(np.hypot((hs - .235) / .125, (ha - 112) / 42) - 1.02, .10) * (hs < .30)
    c = mix(c, '#4a2f18', edge * .5)
    c = mix(c, '#4a2f18', bell(e - 1.25, .20) * .35)
    lip = bell(hs - .972, .007) * ss(60, 90, ha) + 0
    c = mix(c, '#3a2415', bell(np.hypot((hs - .985) / .010, 0 * ha), 1) * .8)
    hd.carve(mm * (.12 * (m - .5) + .07 * (g - .5) + .10 * fan - .20 * edge))
    hd.put(c, 1, .55 + .12 * (m - .5), 0, 1 - .30 * edge - .3 * bell(e - 1.2, .25))

    # fins, blade, spines -----------------------------------------------------------------------------------------------------------------------------------
    ub = lambda y: float(np.interp(-y, -(spine.p[:400, 1] / mm), spine.s[:400]))
    u0, u1 = ub(83.5), ub(70.5)

    def dorsal(u, v):
        """u: along the root, down the back; v: root .. edge"""
        k = u0 + (u1 - u0) * np.asarray(u, float)
        p, t_, bk, sd = spine(k)
        h = 8.6 * mm * (np.sin(np.pi * np.clip(u * .80 + .16, 0, 1)) ** .55)
        r1 = table(RB)(k)[0]
        ln = unit(bk + t_ * ((np.asarray(u, float) - .42) * .95)[..., None])
        return p + bk * (r1 * .90)[..., None] + ln * (v * h)[..., None] + sd * (np.sin(u * 9) * v * .35 * mm)[..., None]
    D_ = Patch(at, 'dorsal', (408, 240, 104, 76), dorsal, out=(1, 0, 0))
    ry = np.mod(D_.u * 18, 1) - .5
    n = fbm(D_.u * 9, D_.v * 5, 3, 4)
    c = pwc([(0, '#94692f'), (.4, '#bd9450'), (1, '#d6bb80')], np.clip(D_.v + .4 * (n - .5), 0, 1))
    c = mix(c, '#7b5528', bell(ry, .13) * .65); c = mix(c, '#5f3e1d', bell(D_.v - .80, .07) * .55)
    D_.carve(.12 * mm * bell(ry, .16)); D_.put(c, 1, .5)
    pc = tube(head, RH)(np.array([.115]), np.array([118 / 360]))[0]

    def pectoral(u, v):
        """u: fan angle, v: root .. edge"""
        g_ = np.radians(-68 + 136 * np.asarray(u, float))
        ax, ay = unit(np.array([.62, -.12, -.80])), np.array([0, 1., 0])
        r = (np.asarray(v, float) * 4.9 + .5) * mm * (1 - .18 * np.abs(np.sin(g_)) ** 2)
        return pc + ax * (np.cos(g_) * r)[..., None] + ay * (np.sin(g_) * r)[..., None] + np.array([.35, 0, .25]) * (.9 * mm * v * np.cos(g_ * 1.3))[..., None]
    F_ = Patch(at, 'pect', (408, 324, 72, 56), pectoral, out=(1, 0, .3))
    ry = np.mod(F_.u * 13, 1) - .5
    c = mix(pwc([(0, '#8a622c'), (1, '#c4a063')], F_.v), '#6b4720', bell(ry, .15) * .55)
    F_.carve(.10 * mm * bell(ry, .16)); F_.put(c, 1, .5)
    bl = Path(np.array([(0, -6, 0), (0, 14, 0), (0, 32, 0), (1.6, 49, 1.8), (7.5, 68, 8.), (17., 87, 17.), (29., 102, 26.), (41., 112, 34.)]) * mm, up=(1, 0, 0))

    def blade(u, v):
        p, t_, sd, nn = bl(u)
        w_ = 3.1 * mm * np.minimum(1, (1.0002 - np.asarray(u, float)) / .045) ** .5
        x = 2 * np.asarray(v, float) - 1
        return p + sd * (x * w_)[..., None] + nn * (.55 * mm * (1 - x * x))[..., None]
    G = Patch(at, 'blade', (0, 392, 512, 56), blade, out=(0, 0, 1))
    n, m = fbm(G.u * 24, G.v * 3, 4, 7), fbm(G.u * 90, G.v * 10, 3, 8)
    vn = bell(np.mod(G.v * 11, 1) - .5, .16)
    c = pwc([(0, '#4d6a2c'), (.5, '#67893a'), (1, '#87a24d')], np.clip(.5 + .9 * (n - .5) + .25 * vn - .1, 0, 1))
    c = mix(c, '#8a7a45', np.clip(ss(.90, 1.0, G.u + .1 * (n - .5)) + .5 * ss(.62, .72, n), 0, 1) * .8)
    dc, rc = cells(G.u * 150, G.v * 6, 9, .95)[:2]
    c = mix(c, '#c9c7ae', (1 - ss(.18, .34, dc)) * (rc < .30) * ss(.40, .55, fbm(G.u * 11, G.v * 2, 3, 10)) * .8)          # small growth on the leaf
    G.carve(mm * (.05 * vn + .08 * (m - .5))); G.put(c, 1, .45 + .1 * n)
    flat_rect(at, 'spike', (408, 388 - 4 + 68, 48, 24), lambda u, v: (pwc([(0, '#94692f'), (.5, '#b78c45'), (1, '#dcc48c')], np.clip(u + .3 * (fbm(u * 5, v * 5, 2, 3) - .5), 0, 1)), .5))

    # eye: gold with dark spokes
    I = Eye(at, 'eye', (328, 240, 72, 72), (328, 320, 72, 24), hd, c0 + np.array([.55, .1, .1]) * mm, unit(np.array([1., .16, .28])), ER * mm, bulge=.62, lid=(1.45, .16), lift=.12)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = fbm(np.cos(an) * 6 + rr, np.sin(an) * 6 + 5, 3, 4)
    c = pwc([(0, '#e8cf7a'), (.5, '#cda24a'), (1, '#8a5f27')], np.clip(rr + .5 * (f1 - .5), 0, 1))
    c = mix(c, '#5b3a1b', ss(.25, .9, np.sin(an * 9 + 2 * f1)) * ss(.45, .6, rr) * .6)
    c = mix(c, '#f3e4ab', bell(rr - .50, .04) * .8); c = mix(c, '#050403', 1 - ss(.42, .47, rr)); c = mix(c, '#3a2513', ss(.86, 1.0, rr) * .8)
    I.ball.put(c, 1, .07)
    c, n, m, g = hide(I.lid.P)
    I.lid.carve(mm * .1 * np.sin(I.lid.u * 2 * np.pi * 16) * ss(.2, .5, I.lid.v)); I.lid.put(mix(mix(c, '#e2c684', .25), '#3a2513', ss(.32, .05, I.lid.v) * .8), 1, .5, 0, 1 - .3 * ss(.3, 0, I.lid.v))
    hd.dab('#1a120b', 1 - ss(.55, .75, e), .15); hd.dab('#d8b65f', bell(e - .85, .14) * .8)

    # meshes ---------------------------------------------------------------------------------------------------------------------------------------------------
    grip = lambda s_: ss(96, 6, s_)
    wb = lambda P, u, v: (grip(u * Lb), 0, 0)
    one = lambda P, u, v: (1, 0, 0)
    L = [Mesh() for _ in range(3)]
    tr = rings[:11]
    S0 = np.concatenate([[.4, 3.4], np.sort(np.concatenate([tr, (tr[1:] + tr[:-1]) / 2])), rings[11:15], rings[15:25:1][::2], rings[25:-6][::3], [Lb - 6, Lb - 2.5, Lb]])
    S0 = np.unique(np.concatenate([S0, np.arange(94, Lb - 8, 3.0)])); S0 = S0[np.concatenate([[True], np.diff(S0) > 1.4])]
    vb = np.array([0, 33, 84, 128, 180, 232, 276, 327, 360]) / 360
    vt = np.array([0, 42, 90, 138, 180, 222, 270, 318, 360]) / 360

    def warp(U, V):
        k = trunk(U)
        i = np.arange(len(vb))[:, None] * np.ones(U.shape[1])
        return U, vb[:, None] * k + vt[:, None] * (1 - k)
    b.mesh(L[0], np.minimum(S0 / Lb, 1), vb, wb, warp=warp, fix=close_v, pole=(0, 1))
    S1 = np.concatenate([[.4, 6, 13, 21, 29, 36, 43, 50, 58, 68, 78, 88], np.linspace(95, Lb - 5, 14), [Lb]]) / Lb
    b.mesh(L[1], np.minimum(S1, 1), np.array([0, 60, 125, 180, 235, 300, 360]) / 360, wb, fix=close_v, pole=(0, 1), sig=(6, 6))
    b.mesh(L[2], np.concatenate([[.4, 12, 25, 40, 56, 76, 92], np.linspace(102, Lb - 12, 6), [Lb]]) / Lb, np.array([0, 100, 180, 260, 360]) / 360, wb, fix=close_v, pole=(0, 1), sig=(10, 10))
    hd.mesh(L[0], [0, .05, .12, .20, .28, .35, .425, .50, .56, .63, .72, .84, .93, .975, 1], np.array([0, 40, 74, 110, 150, 210, 250, 286, 320, 360]) / 360, one, fix=close_v, pole=(1, 1))
    hd.mesh(L[1], [0, .12, .28, .425, .56, .70, .93, 1], np.array([0, 74, 130, 230, 286, 360]) / 360, one, fix=close_v, pole=(1, 1), sig=(5, 5))
    hd.mesh(L[2], [0, .25, .60, 1], np.array([0, 120, 240, 360]) / 360, one, fix=close_v, pole=(1, 1), sig=(8, 8))
    I.mesh(L[0], 12, (.5, 1.), (0, .4, 1), one); I.mesh(L[1], 6, (1.,), None, one)
    wd = lambda P, u, v: (grip(60), np.clip(v, 0, 1), 0)
    D_.mesh(L[0], 9, [0, .5, 1], wd); D_.mesh(L[1], 3, [0, 1], wd, bake=False); D_.mesh(L[2], [0, .5, 1], [0, 1], wd, bake=False)
    wp = lambda P, u, v: (1, 0, np.clip(v, 0, 1))
    F_.mesh(L[0], 6, [0, 1], wp, both=True); F_.mesh(L[1], 2, [0, 1], wp, both=True, bake=False)
    nil = lambda P, u, v: (0, 0, 0)
    G.mesh(L[0], [0, .12, .22, .30, .38, .50, .62, .74, .86, .95, 1], [0, .5, 1], nil); G.mesh(L[1], [0, .3, .55, .8, .95, 1], [0, 1], nil, bake=False); G.mesh(L[2], [0, .4, .8, 1], [0, 1], nil, bake=False)

    def spikes(m, lod):
        """Knobs that stand out where the ridges cross the rings; crown, brow and cheek spines."""
        B, T, r = [], [], []
        for i, k in enumerate(rings[1:24 if lod == 0 else 11]):
            i += 1
            tk = i < 11
            for deg, h in (((33, 1.25), (84, 1.0), (128, .75)) if tk else ((42, 1.05), (138, .6))):
                if lod and deg != 33 or not tk and (i % 2 or deg == 138):
                    continue
                h = .85 * h * (1. if tk else np.interp(k, [54, 110], [.9, .45])) * (1.25 if i % 3 == 1 else .8)
                for sg in (1, -1):
                    p, nn = b.point(np.array([k / Lb]), np.array([(deg * sg % 360) / 360]))
                    B.append(p[0] - nn[0] * (1.3 if lod else .25) * mm); T.append(p[0] + unit(nn[0] + spine(np.array([k / Lb]))[1][0] * -.25) * h * mm * (.7 if lod else 1)); r.append(.55 * mm * min(1, h + .15))
        cones(m, at, 'spike', B, T, r, seg=3, w=lambda P, U, V: (grip(60 + (75 - P[:, 1] / mm) * 1.0), 0, 0))
        p, t_, u_, sd = (q[0] for q in head(np.array([.165])))
        top = p + u_ * 5.5 * mm
        B, T, r = [], [], []
        for a_, h, o in ((90, 2.5, .7), (18, 2.2, .75), (-54, 2.0, .75), (-126, 2.0, .75), (162, 2.2, .75)):               # the crown: five blunt points on a short stem
            d = sd * np.cos(np.radians(a_)) + t_ * -np.sin(np.radians(a_))
            B.append(top + d * .9 * mm - u_ * 1.2 * mm); T.append(top + d * 2.3 * mm + u_ * h * mm); r.append(1.55 * mm)
        cones(m, at, 'spike', B, T, r, seg=5 if lod == 0 else 3, rings=2 if lod == 0 else 1, w=lambda P, U, V: (1, 0, 0))
        if lod == 0:
            q = [((EU - .01, 40), (.35, 1., -.35), 1.9, .8), ((.31, 138), (.55, -1., -.35), 1.5, .8), ((.56, 0), (0, 1., .1), 1.2, .8), ((.20, 150), (.35, -1, -.3), 1.2, .7)]
            B, T, r = [], [], []
            for (u, deg), d, h, w_ in q:
                p, nn = hd.point(np.array([u]), np.array([deg / 360]))
                for f in ((1, FLIP) if deg else (1,)):
                    B.append((p[0] - nn[0] * .3 * mm) * f); T.append((p[0] + unit(np.array(d)) * h * mm) * f); r.append(w_ * mm)
            cones(m, at, 'spike', B, T, r, seg=4, w=lambda P, U, V: (1, 0, 0))
    spikes(L[0], 0); spikes(L[1], 1)
    move = ('float h = max(p.y, 0.) / .17, g = h * h * mix(.007, .016, k); p.x += g * sin(t * .8) + sway.r * .0035 * sin(t * .52 + 1.3); p.z += g * .7 * sin(t * .63 + 1.) + sway.r * .0030 * sin(t * .71); p.y += sway.r * .0010 * sin(t * 1.1); '
            'p.x += sway.g * .0016 * sin(t * 26. - p.y * 900.); p.x += sign(p.x) * sway.b * .0010 * sin(t * 30. - p.y * 1500.);')
    info = dict(common='Lined seahorse', latin='Hippocampus erectus', length=.14, speed=.02, move=move)
    return finish('seahorse', [(f'seahorse_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)


def ribbon(m, patch, root, d, across, length, width, bend, us, vs=(0, 1), w=None, both=False, fold=.12, u0=0., bake=False):
    """A long flat ray with its flag of skin, cut from the picture `patch` (u along, v from the ray to the free edge). root: where it starts, d: its
    direction, across: the side of the flag, width(u): metres, bend: offset of the tip (metres, 3)."""
    d, bend = unit(np.asarray(d, float)), np.asarray(bend, float)
    across = np.asarray(across, float); across = unit(across - d * (across @ d))
    U, V = (a.ravel() for a in np.meshgrid(us, vs))
    n0 = np.cross(d, across)

    def f(u, v):
        c = np.asarray(root, float) + d * (u * length)[:, None] + bend * (u ** 2)[:, None]
        return c + across * (width(u) * v)[:, None] + n0 * (width(u) * fold * np.sin(np.pi * v))[:, None]
    e = 1e-3
    P = f(U, V)
    N = unit(np.cross(f(U + e, V) - f(U - e, V), f(U, V + .05) - f(U, V - .05)) + 1e-12)
    patch.emit(m, P, N, u0 + (1 - u0) * U, V, hull_idx(P, N, len(vs), len(us)), w, both, bake)


# ------------------------------------------------------------------ red lionfish (Pterois volitans), 32 cm
def lionfish(path):
    """COLOR_0: R = free part of the dorsal spines and soft fins, G = along the pectoral rays, B = its own phase (0 .. 1).
    Rays and spots of the clear fins are cut out of the picture (alpha test)."""
    K, org, at = .254, .63, Atlas(512, 512)
    CS, ES, EY, ER = .100, .150, .040, .0275
    b = Jawed(at, (0, 0, 512, 208), K, end=1.0, nose=(0, -.012), org=org,
              top=[(.004, .006), (.012, .021), (.028, .040), (.050, .055), (.080, .067), (.110, .084), (.142, .106), (.175, .1150), (.205, .1170), (.240, .1275), (.285, .1440), (.35, .1600), (.43, .1690), (.52, .1660), (.61, .1500), (.70, .1240), (.79, .0930), (.87, .0700), (.93, .0610), (1., .0620)],
              bot=[(.004, -.030), (.012, -.043), (.030, -.058), (.060, -.076), (.10, -.096), (.15, -.119), (.21, -.140), (.28, -.156), (.36, -.166), (.45, -.166), (.54, -.156), (.63, -.137), (.72, -.110), (.80, -.083), (.87, -.066), (.93, -.0600), (1., -.0610)],
              wid=[(.004, .018), (.012, .028), (.030, .041), (.060, .055), (.10, .068), (.15, .079), (.21, .089), (.28, .096), (.36, .097), (.45, .091), (.54, .080), (.63, .066), (.72, .050), (.80, .036), (.87, .0260), (.93, .0190), (1., .0100)],
              mid=[(0, .50), (.10, .45), (.2, .44), (.4, .48), (1, .5)], kt=[(0, .9), (.12, .85), (.2, .9), (.4, 1.10), (1, 1.)], kb=[(0, .82), (.2, .84), (.4, .95), (1, 1.)], dens=[(0, 1.75), (.24, 1.6), (.36, 1.0), (1, .85)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    line = [(0, -.0130), (.020, -.0250), (.050, -.0400), (.080, -.0520), (CS, -.0590), (.14, -.066), (.3, -.05), (1, 0)]
    ang = np.radians(5.5)

    def jaw(P):
        S = org - P[..., 2] / K
        a = ang * ss(CS + .035, CS - .035, S)
        dy, dz = P[..., 1] + .058 * K, P[..., 2] - (org - CS - .015) * K
        return np.stack([0 * dy, dy * np.cos(a) - dz * np.sin(a) - dy, dy * np.sin(a) + dz * np.cos(a) - dz], -1)
    b.open_mouth(line, CS, lambda P: np.zeros(P.shape), jaw, lip=.0026, depth=.8)
    d = b.gape_d / K
    on = ss(CS + .006, CS - .006, s)
    re = np.hypot(s - ES, y - EY) / ER
    D = .0060 * bell(d - .010, .0085) * on + .0050 * bell(d + .009, .0080) * on
    D += .0105 * bell(np.hypot((s - ES + .004) / 1.35, y - EY - .036), .017) + .0045 * bell(re, 1.25) - .0085 * bell(np.hypot((s - .092) / 1.0, y - .048), .020)
    D += .0065 * bell(y - EY + .042 + .10 * (s - ES), .0085) * ss(.09, .13, s) * ss(.275, .23, s)              # bony ridge across the cheek
    D += .0050 * bell(np.hypot((s - .215) / 1.2, y - .086), .013) - .0050 * bell(np.hypot((s - .222) / 1.3, y - .055), .016)
    mx = np.hypot((s - CS - .004) / .8, (y + .062) / 1.6)
    D += .0065 * bell(mx, .013)                                                                              # broad end of the upper jaw
    gl = pw([(-.17, .300), (-.12, .322), (-.06, .336), (0., .338), (.05, .326), (.09, .300), (.13, .265)], y)
    D += .0055 * ss(-.045, 0, s - gl) * (s < gl) * ss(-.165, -.12, y) * ss(.115, .07, y)
    b.lift(K * D)
    b.finish_shape(3)

    # bars: wide maroon, narrow maroon, with thin white lines between them ---------------------------------------------------------------------
    P = b.P0
    n1, n2, n3 = fbm3(P * 26, 4, 3), fbm3(P * 110, 3, 4), fbm3(P * 560, 2, 6)
    MA, MB = '#6f2a1b', '#47170f'

    def bars(ph, wl, soft=.055):
        """Two white lines per period; wl: their half width as a share of the period."""
        f = np.mod(ph, 1)
        a = np.minimum(np.abs(f - .30), np.abs(f - .70))
        thin = np.minimum(np.abs(f - .5), .5 - np.abs(f - .5))
        return ss(wl + soft, wl - soft * .4, a), bell(thin, .040)
    tilt = pw([(0, -.55), (.07, -.35), (.12, .05), (.19, .52), (.32, .50), (.55, .20), (.8, .02), (1, -.05)], s)
    q = s + tilt * y + .30 * y * y * ss(.35, .5, s) + .020 * (fbm(s * 9, y * 9 + 3, 3, 9) - .5) * 2
    dens_ = [(0, 0), (.10, 2.7), (.24, 7.0), (.34, 9.4), (.60, 14.2), (.82, 18.4), (1.0, 22.4), (1.2, 26)]
    ph = pw(dens_, q)
    # near the eye the lines bend round it
    ex, ey_ = s - ES, y - EY
    ae = np.arctan2(ey_, -ex)
    near = np.exp(-np.maximum(re - 1.0, 0) / .75)
    ph = ph * (1 - near) + near * (1.2 + 5.0 * (np.abs(ae) / np.pi) ** .9)
    w_, th_ = bars(ph, pw([(0, .080), (.3, .062), (.6, .066), (1, .080)], s) * (1 + .9 * (n1 - .5)), .060)
    c = mix(pwc([(0, MB), (1, MA)], np.clip(.5 + 1.3 * (n1 - .5) + .5 * (n2 - .5), 0, 1)), '#8d4a34', ss(-.10, -.165, y) * .45)
    c = mix(c, '#a0604b', th_ * .30 * ss(.3, .6, n1 + .1))
    cream = pwc([(0, '#d9c4b0'), (1, '#f1e7da')], n1 + .15)
    c = mix(c, cream, w_ * (.93 - .15 * n2))
    c = mix(c, '#d2a893', ss(-.135, -.166, y) * ss(.05, .16, s) * ss(.72, .5, s) * .45)
    for sx, sy in ((.40, .075), (.47, .066), (.55, .054), (.63, .042), (.72, .026), (.81, .012), (.89, .004), (.345, -.004)):
        c = mix(c, '#f8f3ea', 1 - ss(.0042, .0072, np.hypot(s - sx, y - sy)))
    c = mix(c, '#35100b', bell(d, .0032) * on * .8); c = mix(c, c * .55, ss(0, .012, s - gl) * ss(.03, .012, s - gl) * ss(-.165, -.12, y) * ss(.11, .07, y) * .75)
    # scales: small, only felt in the light
    S_, _ = scales_(b.u * 128, b.v * 60)
    onb = ss(.31, .38, s)
    c = c * (1 + .10 * (n3 - .5) + .08 * (S_ - .5) * onb)[..., None]
    pore = 1 - ss(.10, .30, cells(b.u * 210, b.v * 90, 5, .9)[0])
    b.carve(K * (.0011 * (S_ - .5) * onb + .0010 * (n2 - .5) + .0009 * w_ - .0012 * pore * (1 - onb) * ss(.55, .7, n1)))
    b.put(c, 1, .46 + .08 * (n2 - .5), 0, 1 - .30 * bell(re - 1.1, .3) - .35 * np.clip(1 - np.abs(d) / .006, 0, 1) * on - .15 * (1 - S_) * onb)
    maws = [b.maw(at, 'palate', (436, 420, 76, 28), 0, [(0, .004), (.03, .012), (.08, .016), (.13, .002)], .15, .004), b.maw(at, 'floor', (436, 452, 76, 28), 1, [(0, -.004), (.03, -.012), (.08, -.016), (.13, -.002)], .15, .004)]
    for m_ in maws:
        m_.put(pwc([(0, '#d8b7a4'), (.3, '#b98a7a'), (.8, '#4a2420'), (1, '#160a09')], np.clip(m_.u * 1.3 + .25 * (fbm3(m_.P * 300, 2, 5) - .5), 0, 1)), 1, .35, 0, 1 - .8 * m_.u)

    # fins -------------------------------------------------------------------------------------------------------------------------------------------
    def flag(name, rect, seed, pect, L_=.46, W_=.030):
        """A long ray with its flag: banded, the free edge ragged."""
        q = Patch(at, name, rect, lambda u, v: np.stack([0 * u, v * W_ * K, u * L_ * K], -1), out=(1, 0, 0))
        u, v = q.u, q.v
        n = fbm(u * 14, v * 3, 4, seed)
        bd = np.sin(2 * np.pi * ((pw([(0, 0), (.35, 3.3), (.7, 5.4), (1, 6.6)], u) if pect else u * 7.2) + .10 * v + .35 * (n - .5)))
        k = ss(-.25, .25, bd + .15)
        pale = pwc([(0, '#d6bfa8'), (.5, '#e9ddce'), (1, '#f4eee4')], n)
        c = mix(pwc([(0, '#4a1a11'), (1, '#74311f')], n), pale, k)
        if pect:
            c = mix(c, mix(pale, '#a8785f', bell(bd - .6, .22) * .35), ss(.52, .80, u) * .82)
        c = mix(c, '#fbf7ef', ss(.95, 1.0, u) * .6)
        ry = bell(v - .055, .045)
        c = mix(c, mix('#b58a6a', c, .55), ry * .8)
        edge = 1 - ss(.0, .08, v - (.90 + .10 * n - .16 * ss(.35, .75, fbm(u * 26, 3.3, 3, seed + 3)) * ss(.1, .3, u)))
        q.carve(.0004 * ry + .00004 * (fbm(u * 60, v * 6, 2, seed + 2) - .5)); q.own_relief(L_ * K, W_ * K)
        q.put(c * (1 + .07 * (fbm(u * 70 - v * 6, v * 5, 2, seed + 6) - .5))[..., None], np.clip(edge, 0, 1), .5)
        return q
    fl = [flag('ray_a', (0, 212, 256, 28), 3, False), flag('ray_b', (0, 244, 256, 28), 14, False)]
    pr = [flag('pec_a', (0, 276, 256, 36), 5, True, .8, .040), flag('pec_b', (0, 316, 256, 36), 23, True, .8, .040)]

    def clear(name, rect, fn, rays, rows, spot, out=(1, 0, 0), base=.10, seed=1, solid=0., along=lambda u, v: (u, v), size=.19):
        """A clear soft fin: rays that fork toward the edge and rows of dark spots on them; u along the rays, v across."""
        q = Patch(at, name, rect, fn, out=out)
        u, v = along(q.u, q.v)
        f = v * rays
        i = np.floor(f)
        fork = ss(.45, .65, u) * .17
        r = np.minimum(np.abs(f - i - .5 - fork), np.abs(f - i - .5 + fork))
        ray = 1 - ss(.055, .120, r)
        g = u * rows + .5 * np.mod(i, 2) + .35 * hash2(i, 0 * i + 3, seed)
        j = np.floor(g)
        sp = np.hypot((g - j - .5) / spot, (f - i - .5) * 1.25)
        dot = (1 - ss(size * .9, size * 1.35, sp)) * (hash2(i, j, seed + 5) > .10) * ss(.10, .2, u)
        n = fbm(u * 9, v * 9, 3, seed)
        c = mix('#c9a68e', '#e6d6c4', n)
        c = mix(c, '#3a140d', np.clip(dot * 1.4, 0, 1) * .94)
        root = 1 - ss(base, base + .05, u + .03 * (n - .5))
        c = mix(c, '#5a2114', root * .9)
        a = np.clip(np.maximum.reduce([ray * ss(1.0, .985, u), dot, root, solid + 0 * u]), 0, 1)
        q.carve(.0003 * ray); q.put(c, a, .5)
        return q
    z_ = lambda s_: (org - s_) * K

    def caudal(u, v):
        a = np.radians(58 * (2 * np.asarray(v, float) - 1))
        r = .262 * (1 - .10 * np.abs(2 * v - 1) ** 2.5)
        return np.stack([.006 * K * np.sin(np.pi * u) * np.sin(5 * v), K * (-(2 * v - 1) * .058 + (-np.sin(a)) * r * u * .74), z_(.985) - K * r * u * np.cos(a * .72)], -1)
    ca = clear('caudal', (264, 212, 132, 132), caudal, 14, 7.5, .42, seed=4)

    def soft_d(u, v):
        """u along the rays, v front .. back"""
        s0 = .675 + .195 * np.asarray(v, float)
        h = .235 * np.sin(np.pi * np.clip(.20 + .68 * v, 0, 1)) ** .8
        a = np.radians(30 + 34 * v)
        return np.stack([.008 * K * np.sin(6 * v) * u, K * (b.top(s0) - .010 + h * u * np.cos(a)), z_(s0) - K * h * u * np.sin(a)], -1)
    sd = clear('dorsal2', (400, 212, 112, 92), soft_d, 11, 6.5, .42, seed=6)

    def anal(u, v):
        s0 = .665 + .170 * np.asarray(v, float)
        h = .230 * np.sin(np.pi * np.clip(.26 + .60 * v, 0, 1)) ** .8
        a = np.radians(24 + 36 * v)
        return np.stack([.008 * K * np.sin(5 * v + 1) * u, K * (b.bot(s0) + .010 - h * u * np.cos(a)), z_(s0) - K * h * u * np.sin(a)], -1)
    an_ = clear('anal', (400, 308, 112, 84), anal, 8, 6.5, .42, seed=8)

    def pelvic(u, v):
        """u along, v front .. back"""
        a = np.radians(14 + 58 * np.asarray(v, float))
        h = pw([(0, .30), (.25, .40), (.55, .42), (.85, .34), (1, .26)], v)
        ln = unit(np.stack([.42 - .20 * v, -np.cos(a), -np.sin(a)], -1))
        root = np.stack([.030 + 0 * a, b.bot(.355 + .035 * v) + .014, org - (.355 + .035 * v)], -1)
        return K * (root + ln * (h * u)[..., None] + np.stack([-.05 * u * u, 0 * u, -.04 * u * u], -1))
    pv = clear('pelvic', (264, 348, 132, 84), pelvic, 6, 9., .42, base=2., seed=10)
    n = fbm(pv.u * 7, pv.v * 5, 4, 11)
    f = pv.v * 6; r = np.abs(f - np.floor(f) - .5)
    c = mix(pwc([(0, '#35110b'), (1, '#642518')], n), '#8a4a35', bell(r, .09) * .6)
    dc, rc = cells(pv.u * 13, pv.v * 7.5, 4, .8)[:2]
    c = mix(c, '#f3ebdf', (1 - ss(.17, .27, dc)) * ss(.05, .2, pv.u) * (rc < .8))
    c = mix(c, '#c9a48c', ss(.93, 1., pv.u) * .6)
    cut = ss(.0, .05, (.80 + .20 * (1 - 2 * r)) - (pv.u + .05 * (n - .5)))
    pv.put(c, np.clip(cut + (pv.u < .6), 0, 1), .5)

    # pectoral fan: hinge, directions and lengths of 14 rays from the top one to the lowest
    H = lambda q: np.stack([K * (.092 - .022 * q), K * (-.010 - .118 * q), z_(.338 + .040 * q)], -1)
    TH, LN, LT = (lambda q: np.radians(pw([(0, 34), (.25, 6), (.5, -26), (.75, -62), (1, -100)], q))), (lambda q: K * pw([(0, .76), (.15, .86), (.35, .82), (.6, .64), (.8, .50), (1, .40)], q)), (lambda q: pw([(0, .62), (.3, .85), (.7, .85), (1, .55)], q))
    dirs = lambda q: unit(np.stack([LT(q), np.sin(TH(q)), -np.cos(TH(q))], -1))
    bow = lambda q: K * np.stack([-.10 + .02 * q, -.02 - .05 * q * 0, -.13 + .07 * q], -1)

    def palm(u, v):
        """u: from the hinge outwards, v: top .. lowest ray"""
        u, v = np.asarray(u, float), np.asarray(v, float)
        k = .40 * u
        return H(v) + dirs(v) * (LN(v) * k)[..., None] + bow(v) * (k ** 2)[..., None]
    F_ = Patch(at, 'palm', (0, 356, 160, 92), palm, out=(.4, 0, 1))
    n = fbm(F_.u * 6, F_.v * 9, 4, 12)
    f = F_.v * 13; r = np.abs(np.mod(f + .5, 1) - .5)
    c = pwc([(0, '#55200f'), (1, '#7d3422')], n)
    f2 = F_.v * 13 + .16 * np.sin(F_.u * 7 + 3 * n)
    ln2 = np.minimum(np.abs(np.mod(f2, 1) - .30), np.abs(np.mod(f2, 1) - .72))
    c = mix(c, '#ecdcca', ss(.11, .05, ln2) * (.25 + .75 * ss(.95, .55, F_.u)) * .9)
    c = mix(c, '#ecdcca', ss(-.1, .5, np.sin(2 * np.pi * (F_.u * 2.6 + .10 * np.mod(np.floor(f + .5), 3) + .4 * (n - .5)))) * ss(.45, .70, F_.u) * .8)
    c = mix(c, '#3a140d', ss(.30, .48, r) * .45)
    F_.carve(.0005 * bell(r, .10)); F_.put(c, np.clip(ss(.0, .05, 1.0 - .55 * ss(.08, .5, r) - F_.u), 0, 1), .5)
    # low web along the foot of the dorsal spines
    sb = np.linspace(.268, .662, 13)
    web = Patch(at, 'web', (168, 356, 88, 28), lambda u, v: np.stack([0 * u, K * (b.top(.262 + .43 * u) - .012 + v * .070 * (1 - .45 * u)), z_(.262 + .43 * u) - K * .03 * v], -1), out=(1, 0, 0))
    r = np.abs(np.mod(web.u * 12.5, 1) - .2)
    web.put(mix(pwc([(0, MB), (1, MA)], web.v * .6 + .4 * fbm(web.u * 30, web.v * 3, 3, 3)), '#e2cfbd', bell(np.mod(web.u * 12.5, 1) - .1, .09) * .8), np.clip(ss(.0, .08, .98 - .75 * ss(.0, .5, r) - web.v), 0, 1), .5)
    # skin flaps over the eye and round the mouth
    fp = Patch(at, 'flap', (168, 388, 88, 28), lambda u, v: np.stack([0 * u, (v - .5) * .012, u * .024], -1), out=(1, 0, 0))
    n = fbm(fp.u * 8, fp.v * 5, 3, 7)
    e = np.abs(fp.v - .5) - (.17 + .20 * np.sin(np.pi * np.clip(fp.u * .8 + .12, 0, 1)) + .10 * np.sin(fp.u * 34 + 4 * n))
    c = mix(pwc([(0, '#5a2114'), (1, '#8d4a34')], n), '#ecdccb', ss(-.1, .3, np.sin(fp.u * 24 + 3 * n + np.abs(fp.v - .5) * 9)) * .75)
    fp.put(c, 1 - ss(-.01, .05, e), .5)

    # eye: dark, crossed by the bar, ringed with broken white
    u0 = b.u_of_s(np.array([ES])); v0 = b.v_at(np.array([ES]), np.array([EY]))
    p0, n0 = b.point(u0, v0, 0, 0)
    I = Eye(at, 'eye', (168, 420, 76, 76), (248, 484, 128, 24), b, p0[0], unit(n0[0] + [.35, .10, .16]), K * ER, bulge=.50, lid=(1.42, .12), lift=-.05)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = fbm(np.cos(an) * 6 + rr, np.sin(an) * 6 + 5, 3, 4)
    c = pwc([(0, '#6d3825'), (.6, '#4c2015'), (1, '#2e100b')], np.clip((rr - .4) * 1.5 + .5 * (f1 - .5), 0, 1))
    c = mix(c, '#ecdccb', ss(.45, .9, np.sin(an * 11 + 5 * f1)) * ss(.55, .68, rr) * .70); c = mix(c, '#a8763f', bell(rr - .49, .030) * .55)
    c = mix(c, '#040506', 1 - ss(.43, .48, rr)); c = mix(c, '#2a0e09', ss(.88, 1., rr) * .8)
    I.ball.put(c, 1, .06)
    al = I.lid.u * 2 * np.pi
    I.lid.put(mix(mix(MB, '#ecdccb', ss(.1, .7, np.sin(al * 10 + 2 * f1.mean())) * .8), '#1d0906', ss(.34, .05, I.lid.v) * .85), 1, .45, 0, 1 - .3 * ss(.3, 0, I.lid.v))
    b.dab('#0a0606', 1 - ss(.40, .55, re), .15)

    # meshes -----------------------------------------------------------------------------------------------------------------------------------------------------------
    nil = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    S0 = [0, .003, .011, .027, .048, .072, CS + .001, .126, .150, .174, .200, .232, .268, .300, .325, .342, .375, .42, .47, .53, .59, .65, .71, .77, .83, .89, .945, 1.]
    b.mesh(L[0], b.u_of_s(np.array(S0)), ([0, .13, .30, .48, .66, .84, 1], [0, .18, .42, .70, 1]), nil, both=True, seam=True, sig=(2, 2), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array([0, .02, .06, CS + .001, .15, .21, .28, .335, .42, .53, .65, .77, .89, 1.])), ([0, .34, .68, 1], [0, .5, 1]), nil, both=True, seam=True, sig=(9, 9), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array([0, .04, CS + .001, .23, .42, .65, .85, 1.])), ([0, .55, 1], [0, 1]), nil, both=True, seam=True, sig=(14, 14), pole=(1, 0))
    for m_ in maws:
        mid = lambda P, N, u, v: (P * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1), unit(N * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1)))
        m_.mesh(L[0], (np.array([.004, .011, .027, .048, .072, CS + .001, .15]) - .004) / .146, (0, .4, 1), nil, both=True, pole=(0, 1), fix=mid)
    I.mesh(L[0], 14, (.5, 1.), (0, .4, 1), nil); I.mesh(L[1], 7, (1.,), None, nil)
    # dorsal spines, leaning forward in front, back behind, a little to each side in turn
    LS = [.25, .35, .43, .475, .49, .485, .465, .435, .39, .33, .255, .17, .20]
    lean = [-14, -4, 4, 11, 17, 23, 29, 35, 41, 47, 52, 56, 50]
    side = [0, 7, -7, 9, -9, 9, -9, 8, -8, 7, -7, 4, 0]
    wide = lambda k: (lambda u: k * K * pw([(0, .38), (.25, .55), (.6, .88), (.8, 1.), (.93, .72), (1, .05)], np.clip(u, 0, 1)))
    for i in range(13):
        a, sd_ = np.radians(lean[i]), np.radians(side[i])
        d_ = np.array([np.sin(sd_), np.cos(a), -np.sin(a)])
        root = np.array([0, K * (b.top(sb[i]) - .012), z_(sb[i])])
        ph_ = (i * .618) % 1
        w = lambda P, u, v, ph_=ph_: (np.clip(u, 0, 1), 0, ph_)
        ln, bd = LS[i] * K, K * np.array([np.sin(sd_) * .05, -.02, -.075 * LS[i] / .45])
        ribbon(L[0], fl[i % 2], root, d_, (0, -.35, -1), ln, wide(.036), bd, [0, .18, .36, .54, .70, .84, .94, 1], (0, .5, 1), w)
        ribbon(L[1], fl[i % 2], root, d_, (0, -.35, -1), ln, wide(.036), bd, [0, .4, .8, 1], (0, 1), w)
        if i % 2 == 0 and i < 12:
            ribbon(L[2], fl[0], root, d_, (0, -.35, -1), ln, wide(.060), bd, [0, .75, 1], (0, 1), w)
    wpe = lambda P, u, v: (0, np.clip(u, 0, 1), .5)
    q14 = (np.arange(14) + .0) / 13
    for i, q in enumerate(q14):
        dq = unit(dirs(np.array([min(q + .04, 1.)]))[0] - dirs(np.array([max(q - .04, 0.)]))[0])
        w = lambda P, u, v, q=q: (0, .25 + .75 * np.clip(u, 0, 1), q)
        k0 = .25
        root = H(np.array([q]))[0] + dirs(np.array([q]))[0] * LN(q) * k0 + bow(np.array([q]))[0] * k0 ** 2 + np.array([.2, 0, .9]) * .0006
        d_ = dirs(np.array([q]))[0] * LN(q) * (1 - k0) + bow(np.array([q]))[0] * 2 * k0 * (1 - k0)
        ln, bd = np.linalg.norm(d_), bow(np.array([q]))[0] * (1 - k0) ** 2
        pw_ = lambda u, q=q: K * pw([(0, .55), (.4, .85), (.75, 1.), (.93, .72), (1, .05)], np.clip(u, 0, 1)) * (.046 - .010 * q)
        ribbon(L[0], pr[i % 2], root, d_, dq, ln, pw_, bd, [0, .2, .4, .6, .78, .92, 1], (0, .5, 1), w, both=True, u0=k0)
        ribbon(L[1], pr[i % 2], root, d_, dq, ln, pw_, bd, [0, .4, .8, 1], (0, 1), w, both=True, u0=k0)
        if i in (0, 2, 4, 6, 8, 10, 13):
            ribbon(L[2], pr[0], root, d_, dq, ln, lambda u, f=pw_: f(u) * 1.5, bd, [0, .8, 1], (0, 1), w, both=True, u0=k0)
    for f_, us, vs, w, two in ((F_, ([0, .5, 1], [0, 1], [0, 1]), (np.linspace(0, 1, 14), np.linspace(0, 1, 7), [0, .35, 1]), lambda P, u, v: (0, .40 * u, v), True),
                               (ca, ([0, .35, .7, 1], [0, .5, 1], [0, 1]), (8, 4, 3), lambda P, u, v: (.55 * u, 0, .3 + .2 * v), False), (sd, ([0, .4, .75, 1], [0, .5, 1], [0, 1]), (6, 4, 2), lambda P, u, v: (.55 * u, 0, .1 + .3 * v), False),
                               (an_, ([0, .4, .75, 1], [0, .5, 1], [0, 1]), (5, 3, 2), lambda P, u, v: (.55 * u, 0, .6 + .3 * v), False), (pv, ([0, .3, .65, 1], [0, .5, 1], [0, 1]), (5, 3, 1), lambda P, u, v: (.45 * u, 0, .8 + .1 * v), True),
                               (web, ([0, .25, .5, .75, 1], [0, .5, 1], None), (1, 1, 1), nil, False)):
        for i in range(3):
            if us[i] is not None:
                f_.mesh(L[i], us[i], vs[i], w, both=two, bake=i == 0)
    for (sx, sy), dr, ln, wd in (((ES - .006, EY + .044), (.30, .95, .12), .105, .030), ((.022, .024), (.4, .3, .8), .038, .020), ((CS + .006, -.076), (.65, -.75, -.2), .062, .034), ((.155, -.098), (.6, -.75, -.3), .052, .032), ((.052, -.068), (.5, -.85, .1), .036, .024)):
        p, nn = b.point(b.u_of_s(np.array([sx])), b.v_at(np.array([sx]), np.array([sy])), 0, 1 if sy < -.06 else 0)
        for i, us in ((0, [0, .35, .7, 1]), (1, [0, 1])):
            ribbon(L[i], fp, p[0] - nn[0] * .002 - np.array([0, 0, .5]) * wd * K, dr, (0, 0, 1.), ln * K, lambda u, wd=wd: wd * K + 0 * u, K * np.array([.0, .0, -.02]), us, (0, 1), lambda P, u, v: (.5 * u, 0, .2), both=True)
    move = ('float s = .63 - p.z / .254, f = t * mix(1.6, 4.2, k) - s * 3.6, q = max(0., s - .35); p.x += sin(f) * q * q * mix(.008, .045, k); '
            'float g = sway.r * sway.r, h = sway.g * sway.g, c = sway.b * 6.28; p.x += g * (.0085 * sin(t * 1.7 + c * 3.) + .0045 * sin(t * 2.9 + c * 5.)); p.z += g * (.0050 * sin(t * 1.2 + c * 2.) - .020 * k); '
            'float e = sin(t * mix(.9, 1.8, k) - sway.b * 1.3 - sway.g * .9); p.z += h * (e * mix(.012, .026, k) - .045 * k); p.y += h * .011 * sin(t * mix(.9, 1.8, k) - sway.b * 1.3 + 1.2); p.x -= sign(p.x) * h * (e * .006 + .055 * k); p.y += .0022 * sin(t * .8);')
    info = dict(common='Red lionfish', latin='Pterois volitans', length=.32, speed=.18, move=move)
    return finish('lionfish', [(f'lionfish_LOD{i}', m) for i, m in enumerate(L)], at, path, cutoff=.4, nsize=(512, 512), osize=(256, 256), info=info)


def scales_(a, c):
    """Overlapping round scales (a along the body, c round it): height 0 .. 1 and a number per scale."""
    row = np.floor(c)
    f = c - row
    h, k = np.zeros(a.shape, F), np.zeros(a.shape, F)
    for o in (0, 1):                                                       # the scale in this row, then the one that reaches in from the next
        r = row + o
        x = a + .5 * np.mod(r, 2)
        i = np.floor(x)
        dx, dy = x - i - .5, f - o
        d = np.hypot(dx * 1.05, dy * .9)
        m = d < .62
        q = np.where(m, 1 - d / .62, 0) * .6 + .4 * m * (.5 + dx)
        k = np.where(q > h, hash2(i, r, 3), k); h = np.maximum(h, q)
    return h.astype(F), k


# ------------------------------------------------------------------ sardine (Sardina pilchardus), 18 cm: made to be drawn by the hundred
def sardine(path):
    """COLOR_0: R = swim bend. All solid, one small picture."""
    K, at = .18, Atlas(256, 128, s=4)
    b = Body(at, (0, 0, 256, 84), K, end=.865, nose=(0, .001),
             top=[(.003, .009), (.012, .018), (.030, .029), (.060, .042), (.10, .054), (.16, .067), (.24, .077), (.33, .081), (.42, .077), (.52, .067), (.62, .053), (.71, .039), (.78, .030), (.83, .0265), (.87, .028)],
             bot=[(.003, -.009), (.012, -.020), (.030, -.033), (.060, -.049), (.10, -.064), (.16, -.080), (.24, -.092), (.33, -.096), (.42, -.092), (.52, -.080), (.62, -.062), (.71, -.044), (.78, -.033), (.83, -.0285), (.87, -.030)],
             wid=[(.003, .009), (.012, .016), (.030, .024), (.060, .032), (.10, .039), (.16, .045), (.24, .049), (.33, .050), (.42, .046), (.52, .038), (.62, .028), (.71, .018), (.78, .011), (.83, .007), (.87, .003)],
             mid=[(0, .5), (.3, .56), (.87, .5)], kt=.95, kb=[(0, .9), (.15, 1.15), (.6, 1.2), (.87, 1.)], dens=[(0, 1.35), (.25, 1.1), (.87, .9)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    es, ey, er = .0700, .0085, .0215
    re = np.hypot(s - es, y - ey) / er
    gl = .205 - .30 * np.maximum(y - .01, 0) - .45 * np.maximum(-y - .02, 0)
    D = .0022 * ss(-.05, 0, s - gl) * (s < gl) * ss(.05, .035, y) - .0016 * bell(re, 1.1)
    b.lift(K * D); b.finish_shape(2)
    n, g = fbm3(b.P0 * 60, 3, 3), fbm3(b.P0 * 420, 2, 4)
    onb = ss(.195, .215, s - 0 * y)
    S_, rn = scales_(s * 62, b.v * 19)
    # back olive green to blue, a brassy line, bright flanks with a cold and a rosy sheen, white belly
    T = y - pw([(0, .010), (.06, .020), (.2, .036), (.4, .040), (.65, .022), (.87, .002)], s) + .006 * (n - .5)
    c = pwc([(0, '#e9ece9'), (.45, '#dfe5e6'), (1, '#c3d0d6')], np.clip(ss(-.10, .02, T) + .3 * (n - .5), 0, 1))
    c = mix(c, '#d9cfc4', bell(T + .022, .013) * .45 * ss(.15, .3, s)); c = mix(c, '#c2b98f', bell(T + .003, .0065) * .62)
    c = mix(c, pwc([(0, '#6f8f8a'), (.4, '#3f6468'), (1, '#243f49')], np.clip(ss(.0, .042, T) + .3 * (n - .5), 0, 1)), ss(-.0045, .010, T))
    for i, q in enumerate(np.linspace(.245, .60, 7)):
        c = mix(c, '#2c3f46', (1 - ss(.0045, .0095, np.hypot(s - q, T + .0065))) * (.62 - .05 * i))
    c = c * (1 + onb * (.26 * (S_ - .55) + .22 * (rn - .5)) + .08 * (g - .5))[..., None]
    hd = 1 - onb
    c = mix(c, '#b9c4c4', hd * ss(.012, -.01, T) * .35); c = mix(c, c * .62, bell(s - gl, .0040) * ss(.055, .04, y) * .8)
    st = np.sin(np.arctan2(y - .012, s - .125) * 26) * ss(.125, .150, s) * ss(gl, gl - .012, s) * ss(.01, -.02, y)
    c = c * (1 - .10 * np.clip(st, 0, 1))[..., None]
    c = mix(c, '#5c6b66', bell(np.hypot((s - .022 - .9 * np.clip(-y, 0, 1)) / 1., 0) , .0025) * ss(-.032, -.02, y) * ss(.002, -.004, y) * .7)
    ir = pwc([(0, '#e8e2c4'), (1, '#b9b79f')], np.clip(re, 0, 1))
    eye = mix(ir, '#07090b', 1 - ss(.46, .56, re)); eye = mix(eye, '#ffffff', 1 - ss(.10, .16, np.hypot(s - es + .20 * er, y - ey - .22 * er) / er))
    c = mix(c, '#7c8b88', bell(re - 1.08, .13) * .55); c = mix(c, eye, 1 - ss(.92, 1.02, re))
    b.carve(K * (.0022 * (S_ - .5) * onb))
    b.put(c, 1, np.where(re < 1, .08, .27 + .10 * ss(.0, .03, T)), .45 * ss(.03, -.01, T) * (re > 1), 1 - .22 * (1 - S_) * onb - .3 * bell(s - gl, .004) * ss(.055, .04, y))
    f_ = Patch(at, 'fin', (0, 88, 120, 40), lambda u, v: np.stack([0 * u, v * .02, -u * .02], -1), out=(1, 0, 0))
    r = np.sin(f_.v * 60) * .5 + .5
    c = pwc([(0, '#8f9f98'), (.5, '#b7c0b6'), (1, '#6f7f7c')], np.clip(f_.u + .25 * (fbm(f_.u * 5, f_.v * 9, 3, 3) - .5), 0, 1))
    f_.put(c * (.86 + .18 * r)[..., None], 1, .4); f_.own_relief(.02, .02)
    bend = lambda P: np.clip((.5 - P[:, 2] / K - .15) / .85, 0, 1) ** 1.6
    wb = lambda P, u, v: (bend(P), 0, 0)
    L = [Mesh() for _ in range(3)]
    uS = lambda q: b.u_of_s(np.array(q))
    b.mesh(L[0], uS([0, .010, .040, .085, .14, .205, .28, .37, .47, .57, .67, .76, .83, .862]), [0, .22, .46, .74, 1], wb, both=True, seam=True, pole=(1, 0))
    b.mesh(L[1], uS([0, .06, .20, .40, .65, .85]), [0, .48, 1], wb, both=True, seam=True, sig=(5, 5), pole=(1, 0))
    b.mesh(L[2], uS([0, .27, .865]), [0, .5, 1], wb, both=True, seam=True, sig=(8, 8), pole=(1, 1))

    def sheet(m, pts, uv, tri, both=False):
        """A flat piece of fin: corner points in lengths (x, y, s)."""
        q = np.array(pts, float)
        P = np.stack([q[:, 0], q[:, 1], .5 - q[:, 2]], 1) * K
        nn = np.cross(P[tri[0][1]] - P[tri[0][0]], P[tri[0][2]] - P[tri[0][0]]); nn = unit(nn * np.sign(nn[0] + 1e-12))
        uv = np.array(uv, float)
        f_.emit(m, P, np.tile(nn, (len(P), 1)), uv[:, 0], uv[:, 1], np.array(tri), wb, both, False)
    tail = [(0, .0, .850), (0, .028, .850), (0, .098, .985), (0, .085, 1.0), (0, .010, .905), (0, -.030, .850), (0, -.102, .985), (0, -.090, 1.0), (0, -.012, .905)]
    tuv = [(.1, .5), (.1, .3), (.9, .02), (1, .1), (.45, .45), (.1, .7), (.9, .98), (1, .9), (.45, .55)]
    sheet(L[0], tail, tuv, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (0, 8, 5), (5, 8, 6), (6, 8, 7), (0, 4, 8)])
    sheet(L[1], [tail[i] for i in (0, 1, 2, 5, 6)], [tuv[i] for i in (0, 1, 2, 5, 6)], [(0, 1, 2), (0, 4, 3)])
    sheet(L[2], [tail[i] for i in (0, 2, 4, 6)], [tuv[i] for i in (0, 2, 4, 6)], [(0, 1, 2), (0, 2, 3)])
    dors = [(0, .070, .345), (0, .142, .385), (0, .108, .435), (0, .070, .465)]
    sheet(L[0], dors, [(0, .1), (.9, .1), (.7, .6), (0, .9)], [(0, 1, 2), (0, 2, 3)]); sheet(L[1], [dors[i] for i in (0, 1, 3)], [(0, .1), (.9, .1), (0, .9)], [(0, 1, 2)])
    sheet(L[0], [(0, -.050, .655), (0, -.072, .680), (0, -.050, .800), (0, -.028, .800)], [(0, .1), (.6, .1), (.6, .9), (0, .9)], [(0, 1, 2), (0, 2, 3)])
    sheet(L[0], [(.014, -.088, .425), (.026, -.118, .462), (.006, -.090, .480)], [(0, .1), (.9, .3), (.1, .9)], [(0, 1, 2)], True)
    sheet(L[0], [(.040, -.052, .215), (.058, -.078, .290), (.050, -.088, .318), (.034, -.070, .232)], [(0, .1), (.6, .1), (1, .3), (0, .8)], [(0, 1, 2), (0, 2, 3)], True)
    move = 'float s = .5 - p.z / .18, q = max(0., s - .16), f = t * 15. - s * 5.4; p.x += sin(f) * (q * q * .025 + .0010) * mix(.4, 1.1, k); p.y += p.x * sin(t * .9) * .25;'
    info = dict(common='European sardine', latin='Sardina pilchardus', length=.18, speed=.8, move=move)
    return finish('sardine', [(f'sardine_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(256, 128), osize=(128, 64), info=info)


# ------------------------------------------------------------------ clown anemonefish (Amphiprion ocellaris), 9 cm. All solid.
def anemonefish(path):
    """COLOR_0: R = swim bend, G = pectoral fins (1 at the edge), B = free edge of the other fins."""
    K, at = .09, Atlas(512, 256)
    b = Body(at, (0, 0, 512, 160), K, end=.812, nose=(0, -.004),
             top=[(.003, .010), (.012, .026), (.030, .047), (.055, .070), (.09, .096), (.135, .122), (.19, .145), (.26, .161), (.34, .167), (.42, .162), (.50, .148), (.58, .125), (.655, .096), (.715, .075), (.76, .067), (.815, .068)],
             bot=[(.003, -.017), (.012, -.032), (.030, -.049), (.055, -.067), (.09, -.090), (.135, -.114), (.19, -.136), (.26, -.153), (.34, -.160), (.42, -.156), (.50, -.142), (.58, -.119), (.655, -.091), (.715, -.071), (.76, -.063), (.815, -.064)],
             wid=[(.003, .013), (.012, .026), (.030, .040), (.055, .052), (.09, .064), (.135, .074), (.19, .081), (.26, .084), (.34, .081), (.42, .073), (.50, .061), (.58, .047), (.655, .033), (.715, .022), (.76, .015), (.815, .006)],
             mid=[(0, .5), (.1, .52), (.4, .52), (.812, .5)], kt=[(0, .85), (.1, .9), (.3, 1.05), (.812, 1.)], kb=[(0, .85), (.1, .88), (.3, .98), (.812, 1.)], dens=[(0, 1.7), (.25, 1.4), (.35, 1.), (.812, .9)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    es, ey, er = .098, .036, .0245
    re = np.hypot(s - es, y - ey) / er
    ml = .030 + .10 * np.maximum(-.004 - y, 0)                             # corner of the small mouth
    mo = (y - (-.0065 - .30 * s))
    lip = ss(.040, .030, s)
    gl = pw([(-.15, .175), (-.11, .215), (-.05, .245), (0, .252), (.05, .240), (.09, .215)], y)
    D = .0055 * bell(mo - .0065, .0050) * lip + .0055 * bell(mo + .0065, .0050) * lip - .0050 * bell(mo, .0022) * lip
    D += .0045 * ss(-.045, 0, s - gl) * (s < gl) * ss(-.145, -.10, y) * ss(.09, .05, y) - .0030 * bell(re, 1.2) + .0025 * bell(np.hypot((s - es) / 1.4, y - ey - .030), .012)
    pre = bell(s - .172 - .6 * np.clip(-.03 - y, 0, .05), .004) * ss(-.09, -.05, y) * ss(.045, .02, y)
    b.lift(K * (D - .0020 * pre)); b.finish_shape(2)
    n, m, g = fbm3(b.P0 * 90, 4, 3), fbm3(b.P0 * 330, 3, 4), fbm3(b.P0 * 1300, 2, 5)
    # orange body, three white bars with thin black edges
    c = pwc([(0, '#c9430d'), (.4, '#e2600f'), (.75, '#f08019'), (1, '#f6a035')], np.clip(.46 + .9 * (n - .5) + .25 * (m - .5) + .28 * ss(.0, -.13, y) + .20 * ss(.20, .02, s) - .22 * ss(.08, .16, y), 0, 1))
    w1 = .0045 * (fbm(y * 40, s * 8, 3, 7) - .5) * 2
    B1 = np.abs(s - pw([(-.16, .175), (-.09, .205), (0, .240), (.06, .236), (.12, .212), (.17, .200)], y) - w1) - pw([(-.16, .024), (0, .036), (.10, .032), (.17, .026)], y)
    B2 = np.abs(s - pw([(-.16, .500), (-.08, .490), (-.02, .455), (.03, .452), (.09, .488), (.17, .520)], y) - w1) - pw([(-.16, .024), (-.07, .036), (0, .066), (.04, .062), (.10, .034), (.17, .026)], y)
    B3 = np.abs(s - pw([(-.07, .775), (0, .768), (.07, .775)], y) - .6 * w1) - .026
    d = np.minimum(np.minimum(B1, B2), B3)
    white = ss(.0020, -.0025, d)
    c = mix(c, '#1c100c', bell(d - .0055, .0052) * .95)
    c = mix(c, pwc([(0, '#dfe6ea'), (1, '#fbfbf7')], n + .15), white)
    S_, rn = scales_(s * 74, b.v * 30)
    onb = ss(0, .012, s - gl) * (1 - .3 * white)
    c = c * (1 + onb * (.13 * (S_ - .55) + .08 * (rn - .5)) + .08 * (g - .5))[..., None]
    c = mix(c, c * .62, bell(s - gl, .0045) * ss(-.145, -.10, y) * ss(.09, .05, y) * .8); c = mix(c, c * .75, pre * .7)
    c = mix(c, '#5a1c0c', bell(mo, .0032) * lip * .85); c = mix(c, '#f5a04a', bell(mo - .009, .005) * lip * .35)
    c = mix(c, '#a83a10', bell(re - 1.12, .16) * .6)
    b.carve(K * (.0030 * (S_ - .5) * onb + .0010 * (m - .5)))
    b.put(c, 1, .40 + .06 * (m - .5), 0, 1 - .25 * (1 - S_) * onb - .35 * bell(s - gl, .005) * ss(-.145, -.10, y) * ss(.09, .05, y) - .25 * bell(re - 1.1, .2))

    def sail(name, rect, fn, rays, edge, seed, out=(1, 0, 0), white_=None):
        """A solid fin: u along the rays, v across; orange, dark toward the edge with a thin pale rim."""
        q = Patch(at, name, rect, fn, out=out)
        n = fbm(q.u * 6, q.v * 8, 3, seed)
        r = np.abs(np.mod(q.v * rays, 1) - .5) * 2
        c = pwc([(0, '#c9450d'), (.6, '#e46814'), (1, '#ee8424')], np.clip(.30 + .45 * q.u + .6 * (n - .5), 0, 1))
        c = mix(c, '#f3a04a', ss(.75, .15, r) * .18); c = mix(c, '#a8380c', ss(.75, 1., r) * .30)
        if white_ is not None:
            c = mix(c, '#f6f6f0', white_(q))
        e = edge(q) + .05 * (n - .5)
        c = mix(c, '#140c0b', ss(.0, .06, e) * .97); c = mix(c, '#c9cdd2', ss(.955, .99, q.u) * .5)
        q.carve(K * .0022 * ss(.8, .2, r)); q.put(c, 1, .42, 0, 1 - .35 * ss(.14, 0, q.u))
        return q
    S0_, S1_ = .215, .700

    def dors(u, v):
        s0 = S0_ + (S1_ - S0_) * np.asarray(v, float)
        h = pw([(0, .020), (.06, .058), (.16, .076), (.34, .076), (.50, .060), (.62, .076), (.80, .112), (.93, .104), (1, .034)], v)
        a = np.radians(38 + 22 * v)
        return K * np.stack([.004 * np.sin(v * 16) * u, b.top(s0) - .010 + (h + .010) * u * np.cos(a) * 1.25, .5 - s0 - (h + .010) * u * np.sin(a)], -1)
    fD = sail('dorsal', (0, 164, 200, 44), dors, 25, lambda q: q.u - pw([(0, .55), (.4, .72), (.55, .78), (1, .80)], q.v), 3)

    def anal(u, v):
        s0 = .515 + .185 * np.asarray(v, float)
        h = .118 * np.sin(np.pi * np.clip(.15 + .74 * v, 0, 1)) ** .65
        a = np.radians(34 + 26 * v)
        return K * np.stack([.004 * np.sin(v * 9) * u, b.bot(s0) + .010 - (h + .010) * u * np.cos(a) * 1.15, .5 - s0 - (h + .010) * u * np.sin(a)], -1)
    fA = sail('anal', (0, 212, 120, 44), anal, 13, lambda q: q.u - .78, 5)

    def caud(u, v):
        q = 2 * np.asarray(v, float) - 1
        a = np.radians(62) * q
        r = .208 * (1 - .34 * np.abs(q) ** 2.6)
        return K * np.stack([.005 * np.sin(v * 9) * u, -.056 * q - r * u * np.sin(a) * .62, .5 - .800 - r * u * np.cos(a * .72)], -1)
    fC = sail('caudal', (204, 164, 108, 92), caud, 15, lambda q: q.u - .74 - .10 * np.cos((2 * q.v - 1) * 1.4), 7, white_=lambda q: 0 * q.u)
    hp = np.array([.0735, -.042, .5 - .300])

    def pect(u, v):
        a = np.radians(62 - 150 * np.asarray(v, float))
        r = .172 * np.sin(np.pi * np.clip(.11 + .74 * v, 0, 1)) ** .50
        ax, ay = unit(np.array([.55, .05, -.84])), unit(np.array([.12, 1., .10]))
        return K * (hp + ay * ((.036 - .072 * v) * (1 - u))[..., None] + (ax * np.cos(a)[..., None] + ay * np.sin(a)[..., None]) * (r * u)[..., None] + np.array([.55, 0, .2]) * (.030 * u * u)[..., None])
    fP = sail('pect', (316, 164, 104, 92), pect, 16, lambda q: q.u - .80, 9, out=(1, 0, .2))

    def pelv(u, v):
        a = np.radians(8 + 58 * np.asarray(v, float))
        r = .155 * np.sin(np.pi * np.clip(.36 + .48 * v, 0, 1)) ** .8
        root = np.stack([.030 + 0 * a, b.bot(.300 + .03 * v) + .012, .5 - .300 - .03 * v], -1)
        return K * (root + np.stack([.32 * r * u, -np.cos(a) * r * u, -np.sin(a) * r * u], -1))
    fV = sail('pelv', (124, 212, 76, 44), pelv, 6, lambda q: q.u - .70, 11, out=(1, 0, 0))
    u0 = b.u_of_s(np.array([es])); v0 = b.v_at(np.array([es]), np.array([ey]))
    p0, n0 = b.point(u0, v0)
    I = Eye(at, 'eye', (424, 164, 60, 60), (424, 228, 88, 20), b, p0[0], unit(n0[0] + [.25, .0, .10]), K * er, bulge=.45, lid=(1.35, .10), lift=-.04)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = fbm(np.cos(an) * 6 + rr, np.sin(an) * 6 + 5, 3, 4)
    c = pwc([(0, '#d0701e'), (.6, '#a8480f'), (1, '#5a200a')], np.clip((rr - .45) * 1.7 + .4 * (f1 - .5), 0, 1))
    c = mix(c, '#f0b04a', bell(rr - .53, .045) * .7); c = mix(c, '#060505', 1 - ss(.44, .50, rr))
    I.ball.put(c, 1, .06)
    I.lid.put(mix(b.skin(I.lid.P, 4), '#3a1408', ss(.4, .05, I.lid.v) * .75), 1, .42)
    b.dab('#0c0807', 1 - ss(.42, .60, re), .1); b.dab('#a8480f', bell(re - .75, .14) * .8)

    bend = lambda P: np.clip((.5 - P[:, 2] / K - .20) / .80, 0, 1) ** 1.6
    wb = lambda P, u, v: (bend(P), 0, 0)
    wf = lambda P, u, v: (bend(P), 0, u)
    wp = lambda P, u, v: (0, np.clip(u, 0, 1), 0)
    L = [Mesh() for _ in range(3)]
    uS = lambda q: b.u_of_s(np.array(q))
    b.mesh(L[0], uS([0, .004, .014, .028, .042, .065, .098, .135, .175, .215, .250, .29, .34, .40, .46, .52, .58, .64, .70, .755, .81]), [0, .13, .28, .43, .57, .72, .87, 1], wb, both=True, seam=True, sig=(1, 1), pole=(1, 0))
    b.mesh(L[1], uS([0, .02, .06, .14, .25, .38, .52, .66, .76, .81]), [0, .24, .5, .76, 1], wb, both=True, seam=True, sig=(7, 7), pole=(1, 0))
    b.mesh(L[2], uS([0, .08, .34, .62, .81]), [0, .5, 1], wb, both=True, seam=True, sig=(12, 12), pole=(1, 0))
    I.mesh(L[0], 10, (.55, 1.), (0, .5, 1), wb); I.mesh(L[1], 6, (1.,), None, wb)
    for f_, us, vs, w, two in ((fD, ([0, .5, 1], [0, 1], [0, 1]), (12, 5, 2), wf, False), (fA, ([0, .5, 1], [0, 1], [0, 1]), (5, 3, 1), wf, False), (fC, ([0, .5, 1], [0, 1], [0, 1]), (10, 4, 2), wf, False),
                               (fP, ([0, .5, 1], [0, 1], [0, 1]), (9, 4, 2), wp, True), (fV, ([0, .5, 1], [0, 1], None), (4, 2, 1), wp, True)):
        for i in range(3):
            if us[i] is not None:
                f_.mesh(L[i], us[i], vs[i], w, both=two, bake=i == 0)
    move = ('float s = .5 - p.z / .09, q = max(0., s - .12), f = t * 9. - s * 4.6; p.x += sin(f) * (q * q * .0155 + .0008) * mix(.55, 1.15, k) + sway.b * .0012 * sin(t * 6. - p.z * 190. + p.y * 60.); '
            'float g = sway.g * sin(t * 11. + sign(p.x) * 1.2); p.z += g * .0050; p.x += sign(p.x) * sway.g * .0022 * sin(t * 11. + sign(p.x) * 1.2 + 1.3); p.y += .0012 * sin(t * 2.1);')
    info = dict(common='Clown anemonefish', latin='Amphiprion ocellaris', length=.09, speed=.12, move=move)
    return finish('anemonefish', [(f'anemonefish_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 256), osize=(256, 128), info=info)


# ------------------------------------------------------------------ black seadevil, an anglerfish of the deep (Melanocetus johnsonii), 16 cm
def anglerfish(path):
    """Lengths in body lengths without the tail (K metres). The light of its lure is in the emissive picture, its place in the empty `lure`.
    COLOR_0: R = along the rod (1 at the lure), G = lower jaw (1 at the chin), B = free edge of the fins, A = pectoral fins."""
    K, org, at = .115, .70, Atlas(512, 512)
    CS, ES, EY, ER = .350, .235, .238, .0235
    LURE = np.array([0, .10, .11])
    b = Jawed(at, (0, 0, 512, 208), K, end=1.0, nose=(0, .035), org=org,
              top=[(.004, .066), (.014, .100), (.035, .150), (.065, .205), (.105, .262), (.155, .312), (.215, .352), (.29, .386), (.37, .402), (.46, .392), (.56, .345), (.66, .276), (.76, .200), (.85, .140), (.93, .104), (1., .092)],
              bot=[(.004, .000), (.014, -.036), (.035, -.088), (.065, -.146), (.105, -.206), (.155, -.262), (.215, -.312), (.29, -.358), (.38, -.386), (.47, -.378), (.57, -.330), (.67, -.246), (.77, -.166), (.86, -.112), (.93, -.088), (1., -.080)],
              wid=[(.004, .055), (.014, .094), (.035, .142), (.065, .184), (.105, .222), (.155, .254), (.215, .282), (.29, .305), (.38, .312), (.47, .294), (.57, .244), (.67, .174), (.77, .110), (.86, .066), (.93, .044), (1., .032)],
              mid=[(0, .5), (.2, .48), (1, .5)], kt=[(0, .85), (.3, .95), (1, 1.)], kb=[(0, .85), (.3, .95), (1, 1.)], dens=[(0, 1.6), (.40, 1.35), (.55, .9), (1, .75)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    line = [(0, .0350), (.03, .0290), (.08, .0170), (.16, -.0060), (.25, -.0340), (CS, -.0680), (.45, -.090), (.6, -.06), (1, 0)]

    def turn(P, ang, hy, hs, s0, s1):
        S = org - P[..., 2] / K
        a = np.radians(ang) * ss(s1, s0, S)
        dy, dz = P[..., 1] - hy * K, P[..., 2] - (org - hs) * K
        return np.stack([0 * dy, dy * np.cos(a) - dz * np.sin(a) - dy, dy * np.sin(a) + dz * np.cos(a) - dz], -1)
    b.open_mouth(line, CS, lambda P: turn(P, -13., -.04, .50, .16, .60), lambda P: turn(P, 27., -.105, CS + .03, CS - .16, CS + .17), lip=.0036, depth=.9)
    d = b.gape_d / K
    on = ss(CS + .012, CS - .012, s)
    re = np.hypot(s - ES, y - EY) / ER
    n0 = fbm3(b.P0 * 45, 4, 3)
    D = .016 * bell(d - .024, .020) * on + .013 * bell(d + .020, .017) * on + .012 * (n0 - .5) * ss(.02, .10, s)
    D += .016 * bell(np.hypot((s - ES) / 1.5, y - EY - .040), .030) - .003 * bell(re, 1.2) + .010 * bell(re - 1.9, .8)
    D += -.018 * bell(np.hypot((s - .36) / 1.2, (y - .10)), .055) + .014 * bell(np.hypot((s - .45) / 1.3, y + .05), .07)      # hollow behind the jaw, cheek
    D += -.016 * bell(np.hypot((s - .105) / 1.2, x / 1.2), .030) * (y > .2)                      # hollow at the foot of the rod
    gs = np.hypot((s - .590) / .020, (y + .175) / .034)
    D += -.020 * bell(gs, .8) + .008 * bell(gs - 1.5, .5)                                        # small gill opening behind the fin
    b.lift(K * D); b.finish_shape(3)

    # velvet black-brown skin, folds round the mouth, pale sense knobs in rows ------------------------------------------------------------------------
    P = b.P0
    def hide(P, seed=3):
        n, m, g = fbm3(P * 42, 4, seed), fbm3(P * 170, 3, seed + 1), fbm3(P * 900, 2, seed + 2)
        c = pwc([(0, '#1a1310'), (.4, '#2c211c'), (.7, '#40322a'), (1, '#5a483d')], np.clip(.46 + .9 * (n - .5) + .5 * (m - .5), 0, 1))
        return c * (1 + .35 * (g - .5))[..., None], n, m, g
    c, n, m, g = hide(P)
    arc = (b.v - b.vm[None]) * 1.
    fold = np.sin(2 * np.pi * (d / .021 + .9 * (fbm(s * 9, d * 14, 3, 5) - .5) * 2)) * ss(CS + .16, CS - .02, s) * ss(.035, .055, np.abs(d)) * ss(.17, .09, np.abs(d))
    crease = 1 - np.abs(2 * fbm3(P * 95, 3, 12) - 1)
    b.carve(K * (.0022 * fold + .0060 * (m - .5) + .0022 * (g - .5) - .0045 * crease ** 8))
    c = mix(c, '#120c0a', np.clip(-fold, 0, 1) * .55 + crease ** 9 * .35); c = mix(c, '#6a564a', np.clip(fold, 0, 1) ** 2 * .22)
    kn = np.zeros(s.shape, F)
    r_ = np.random.default_rng(6)
    rows = [[(ES + .085 * np.cos(a), EY + .075 * np.sin(a)) for a in np.linspace(.4, 5.9, 13)], [(q, pw(line, q) + .066 + .02 * np.sin(q * 30)) for q in np.linspace(.03, .33, 11)], [(q, pw(line, q) - .080) for q in np.linspace(.03, .40, 14)],
            [(q, .115 - .16 * (q - .42)) for q in np.linspace(.42, .96, 15)]]
    for row in rows:
        for a, h in row:
            kn = np.maximum(kn, (1 - ss(.0032, .0068, np.hypot(s - a, y - h + r_.normal(0, .002)))) * r_.uniform(.6, 1.))
    b.carve(K * .0060 * kn); c = mix(c, '#a08d7a', kn * .75)
    c = mix(c, '#70423a', bell(d, .0085) * on * .40); c = mix(c, '#0c0807', bell(re - 1.15, .4) * .6); c = mix(c, '#080505', (1 - ss(.6, 1.15, gs)) * .95)
    b.put(c, 1, .52 + .10 * (m - .5), 0, 1 - .5 * np.clip(-fold, 0, 1) - .3 * crease ** 8 - .6 * (1 - ss(.6, 1.3, gs)) - .3 * bell(re - 1.2, .3))
    maws = [b.maw(at, 'palate', (0, 212, 160, 68), 0, [(0, .015), (.05, .055), (.16, .085), (.30, .070), (.48, .010)], .52, .004), b.maw(at, 'floor', (0, 284, 160, 68), 1, [(0, -.015), (.05, -.050), (.16, -.080), (.30, -.070), (.48, -.010)], .52, .004)]
    for i, q in enumerate(maws):
        n, m = fbm3(q.P * 180, 3, 5), fbm3(q.P * 700, 2, 6)
        c = pwc([(0, '#6e4a44'), (.25, '#4a2d2a'), (.6, '#231313'), (1, '#070404')], np.clip(q.u * 1.15 + .4 * (n - .5), 0, 1))
        c = mix(c, '#231a16', ss(.16, .02, q.v) * .9)
        q.carve(.0012 * (n - .5) + .0004 * (m - .5) + (.0014 * bell(q.v - 1., .25) * ss(.1, .3, q.u) if i else 0)); q.put(c, 1, .34, 0, np.clip(1 - .9 * q.u, .08, 1))

    # fins: thick rays that stand free at their ends -------------------------------------------------------------------------------------------------------
    def fan(name, rect, root, dirs, ln, n, notch, bow, out=(1, 0, 0), seed=3):
        def fn(u, v):
            u, v = np.asarray(u, float), np.asarray(v, float)
            g_ = np.abs(np.mod(v * (n - 1) + .5, 1) - .5) * 2                 # 0 on a ray, 1 between two
            r = ln(v) * (1 - notch * g_ * ss(.3, 1., u))
            return K * (root(v) + dirs(v) * (r * u)[..., None] + bow * (u * u)[..., None] + np.array([.012, 0, 0]) * (np.sin(v * 9 + 1) * u)[..., None])
        q = Patch(at, name, rect, fn, out=out)
        r = np.abs(np.mod(q.v * (n - 1) + .5, 1) - .5) * 2
        nn = fbm(q.u * 6, q.v * 9, 4, seed)
        seg = np.mod(q.u * 13 + .3 * nn, 1)
        c = mix(pwc([(0, '#1a1310'), (.6, '#2a201b'), (1, '#3a2d26')], nn), '#6d594c', ss(.42, .12, r) * (.55 + .25 * ss(.3, .9, q.u))); c = mix(c, '#a5917e', ss(.42, .12, r) * ss(.80, .98, q.u) * .6)
        c = c * (1 - .15 * bell(seg - .5, .08) * ss(.42, .2, r))[..., None]
        q.carve(K * (.0055 * ss(.5, .05, r) - .002 * bell(seg - .5, .08) * ss(.42, .2, r))); q.put(c, 1, .5, 0, 1 - .4 * ss(.12, 0, q.u) - .2 * ss(.4, 1., r))
        q.cols = lambda k: np.linspace(0, 1, 2 * (n - 1) // k + 1)
        return q
    z_ = lambda q: org - q
    dirv = lambda a, side=0.: np.stack([side + 0 * a, np.sin(a), -np.cos(a)], -1)
    ca = fan('caudal', (164, 212, 148, 108), lambda v: np.stack([0 * v, .078 - .150 * v, z_(.975) + 0 * v], -1), lambda v: dirv(np.radians(34 - 68 * v)), lambda v: .395 - .060 * np.abs(2 * v - 1) ** 2, 9, .20, np.array([.02, 0, 0]))
    do = fan('dorsal', (316, 212, 140, 72), lambda v: np.stack([0 * v, b.top(.60 + .31 * v) - .012, z_(.60 + .31 * v)], -1), lambda v: dirv(np.radians(68 - 30 * v)), lambda v: .185 * np.sin(np.pi * np.clip(.22 + .55 * v, 0, 1)) ** .6, 13, .22, np.array([.015, 0, -.02]), seed=5)
    an_ = fan('anal', (460, 212, 52, 72), lambda v: np.stack([0 * v, b.bot(.775 + .125 * v) + .012, z_(.775 + .125 * v)], -1), lambda v: dirv(-np.radians(62 - 26 * v)), lambda v: .200 - .03 * v, 4, .18, np.array([.01, 0, -.02]), seed=6)
    pc = np.array([.262, -.105, z_(.560)])
    pe = fan('pect', (316, 288, 96, 72), lambda v: pc + np.stack([0 * v, .045 - .090 * v, -.006 * v], -1), lambda v: unit(np.stack([.95 + 0 * v, np.sin(np.radians(58 - 100 * v)), -np.cos(np.radians(58 - 100 * v)) * .95], -1)), lambda v: .150 + 0 * v, 12, .12, np.array([-.03, 0, -.04]), out=(1, 0, .5), seed=7)

    # rod and lure ---------------------------------------------------------------------------------------------------------------------------------------------
    u0 = b.u_of_s(np.array([.110]))
    p0 = b.point(u0, np.array([0.]), 0, 0)[0][0] * [0, 1, 1]
    rod = np.array([p0 - [0, .0040, .0010], p0 + [0, .0060, .0015], p0 + [0, .0200, .0070], p0 + (LURE - p0) * .62 + [0, .0090, -.0040], LURE - [0, .0053, .0037]])
    R_ = Patch(at, 'rod', (0, 356, 200, 36), lambda u, v: np.stack([0 * u, v * .008, u * .08], -1), out=(1, 0, 0))
    c, n, m, g = hide(np.stack([R_.u * .08, R_.v * .008, 0 * R_.u], -1), 23)
    c = mix(c, '#6d594c', ss(.6, 1., R_.u) * .5); c = mix(c, '#1a1310', bell(np.mod(R_.u * 17, 1) - .5, .12) * .4)
    gl = ss(.86, 1.0, R_.u)
    R_.own_relief(.08, .008); R_.put(mix(c, '#5f8f8a', gl * .6), 1, .45, 0, 1, em=(gl ** 2 * .30)[..., None] * hexc('#4fe0c8'))
    B_ = Patch(at, 'lure', (210, 332, 92, 60), lambda u, v: np.stack([0 * u, v * .02, u * .02], -1), out=(1, 0, 0))
    u, v = B_.u, B_.v
    n = fbm(u * 5, v * 7, 4, 9)
    vein = 1 - np.abs(2 * fbm(u * 6 + 3, v * 9, 3, 11) - 1)
    c = mix(pwc([(0, '#3f5f5a'), (.4, '#8fc7b8'), (.8, '#d6f3e4'), (1, '#8fb9ae')], u), '#4c6f69', vein ** 5 * .5)
    k = ss(.10, .42, u) * (1 - .45 * ss(.78, .98, u)) * (.62 + .55 * n) * (1 - .45 * vein ** 6)
    B_.own_relief(.02, .02); B_.put(c, 1, .25, 0, 1, em=np.clip(k, 0, 1)[..., None] * hexc('#6ff2dc'))
    flat_rect(at, 'tooth', (416, 288, 56, 28), lambda u, v: (pwc([(0, '#6b5a4c'), (.12, '#a89c86'), (.5, '#cfc8b6'), (1, '#e6e4da')], u) * (1 - .12 * np.abs(2 * v - 1))[..., None], .16))

    def teeth(m, up, n, seg, rings, part=1.):
        """Glassy fangs of very different length that lean into the mouth."""
        rng = np.random.default_rng(12 + up)
        S = .006 + .285 * (np.arange(n) + rng.uniform(.15, .85, n)) / n
        h = K * np.where(np.arange(n) % 3 == (1 if up else 0), rng.uniform(.115, .165, n), rng.uniform(.040, .085, n)) * (1 - 1.0 * (S / .36) ** 2) * (.82 if up else 1.) * part
        h = np.maximum(h, K * .022)
        a = b.lips(S, 0 if up else 1)
        inn = np.stack([-np.ones(n), 0 * S, -.6 * ss(.10, .0, S)], 1)
        a = a + unit(inn) * (.011 * K) + np.array([0, .003 if up else -.003, 0]) * K
        th = np.radians(-13. if up else 27.)
        dr = np.array([0, np.cos(th), np.sin(th)]) * (-1 if up else 1)
        dr = unit(dr + inn * [.22, 0, .30] + rng.normal(0, .06, (n, 3)))
        wt = (lambda P, U, V: (0, 0, 0)) if up else (lambda P, U, V: (0, jk(P), 0))
        cones(m, at, 'tooth', a - dr * (h * .10)[:, None], a + dr * h[:, None], np.minimum(h * .075 + K * .0045, K * .0125), seg=seg, both=True, bend=np.stack([.13 * h, 0 * h, .15 * h], 1), w=wt, rings=rings)

    # eye: small and dark, a pale blue lens
    e_u, e_v = b.u_of_s(np.array([ES])), b.v_at(np.array([ES]), np.array([EY]))
    p1, n1 = b.point(e_u, e_v, 0, 0)
    I = Eye(at, 'eye', (416, 320, 64, 64), (316, 364, 96, 24), b, p1[0], unit(n1[0] + [.3, .1, .25]), K * ER, bulge=.60, lid=(1.75, .24), lift=.38)
    rr = np.hypot(I.X, I.Y)
    c = pwc([(0, '#0c2430'), (.50, '#2c5a68'), (.60, '#0a1216'), (.8, '#4a382c'), (1, '#1a1310')], np.clip(rr, 0, 1))
    c = mix(c, '#7fa9b4', bell(np.hypot(I.X + .12, I.Y - .14), .20) * .55); I.ball.put(c, 1, .05)
    c, n, m, g = hide(I.lid.P, 31); I.lid.put(mix(c, '#0c0807', ss(.35, .05, I.lid.v) * .8), 1, .45, 0, 1 - .3 * ss(.3, 0, I.lid.v))

    # meshes -----------------------------------------------------------------------------------------------------------------------------------------------------
    S_ = lambda P: org - P[:, 2] / K
    jk = lambda P: ss(CS + .15, CS - .20, S_(P))
    wb = lambda P, u, v: (0, np.where(v > b.vm_(u) + 1e-7, jk(P), 0), 0)
    nil = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    S0 = [0, .004, .014, .032, .058, .090, .125, .165, .205, .235, .268, .305, CS + .001, .395, .445, .50, .56, .62, .69, .76, .83, .90, .96, 1.]
    b.mesh(L[0], b.u_of_s(np.array(S0)), ([0, .13, .28, .43, .58, .73, .87, 1], [0, .14, .32, .52, .74, 1]), wb, both=True, seam=True, sig=(2, 2), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array([0, .02, .06, .13, .22, CS + .001, .46, .58, .72, .87, 1.])), ([0, .26, .52, .78, 1], [0, .33, .66, 1]), wb, both=True, seam=True, sig=(9, 9), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array([0, .06, .20, CS + .001, .55, .80, 1.])), ([0, .5, 1], [0, .5, 1]), wb, both=True, seam=True, sig=(14, 14), pole=(1, 0))
    for part, q in enumerate(maws):
        w = (lambda P, u, v: (0, jk(P) * ss(.95, .6, u), 0)) if part else nil
        mid = lambda P, N, u, v: (P * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1), unit(N * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1)))
        us = (np.array([.004] + [k for k in S0 if .010 < k < .40] + [.52]) - .004) / .516
        q.mesh(L[0], us, (0, .15, .45, .75, 1), w, both=True, pole=(0, 1), fix=mid); q.mesh(L[1], (0, .12, .4, .7, 1), (0, .4, 1), w, both=True, pole=(0, 1), fix=mid, bake=False); q.mesh(L[2], (0, .4, 1), (0, 1), w, both=True, pole=(0, 1), fix=mid, bake=False)
    teeth(L[0], 1, 11, 5, 3); teeth(L[0], 0, 11, 5, 3); teeth(L[1], 1, 6, 3, 1, 1.05); teeth(L[1], 0, 6, 3, 1, 1.05); teeth(L[2], 0, 3, 3, 1, 1.2)
    I.mesh(L[0], 12, (.5, 1.), (0, .35, 1), nil); I.mesh(L[1], 6, (1.,), None, nil)
    tail = lambda P: ss(.55, 1.4, S_(P))
    wf = lambda P, u, v: (0, 0, np.clip(u, 0, 1) * .55)
    for q, w, two in ((ca, wf, False), (do, wf, False), (an_, wf, False), (pe, lambda P, u, v: (0, 0, 0, np.clip(u, 0, 1)), True)):
        q.mesh(L[0], [0, .5, 1], q.cols(1), w, both=two); q.mesh(L[1], [0, 1], q.cols(2), w, both=two, bake=False)
        q.mesh(L[2], [0, 1], [0, .5, 1] if q is ca else [0, 1], w, both=two, bake=False)
    tip = LURE
    for m, cnt, sides in ((L[0], 9, 6), (L[1], 5, 4), (L[2], 3, 3)):
        q = curve(rod, cnt); u = np.linspace(0, 1, cnt)
        w = np.zeros((cnt, 4)); w[:, 0] = u ** 1.2
        stalk(m, at, 'rod', q, pw([(0, .0030), (.10, .0021), (.5, .00125), (.9, .0010), (1, .0013)], u) * (1, 1.2, 1.8)[sides == 4 and 1 or sides == 3 and 2 or 0], w, sides, u, vs=(0, 2.), tip=False)
    ax = unit(np.array([0, .82, .57]))
    for m, t, sides in ((L[0], np.array([0, .10, .28, .50, .70, .84, .93, 1.]), 10), (L[1], np.array([0, .25, .60, .88, 1.]), 6), (L[2], np.array([0, .5, 1.]), 4)):
        rr_ = pw([(0, .0012), (.10, .0024), (.28, .0041), (.50, .0047), (.70, .0040), (.84, .0026), (.93, .0017), (1, .0002)], t) * (1, 1.1, 1.3)[(sides < 10) + (sides < 6)]
        w = np.zeros((len(t), 4)); w[:, 0] = 1
        stalk(m, at, 'lure', LURE - ax * .0060 + ax * (t * .0130)[:, None], rr_, w, sides, t, vs=(0, 2.), up=(0, -.57, .82))
    cones(L[0], at, 'lure', [LURE + np.array([0, .0006, -.0026]), LURE + np.array([0, .0029, -.0022])], [LURE + np.array([0, .0014, -.0068]), LURE + np.array([0, .0046, -.0058])], [.0021, .0018], seg=6, rings=2, flat=.45, side=(1, 0, 0), w=lambda P, U, V: (1, 0, 0))
    move = ('float r = sway.r * sway.r, j = smoothstep(.90, 1., sin(t * .7)); p.x += r * (.0050 * sin(t * 1.1) + .0030 * j * sin(t * 17.)); p.z += r * .0040 * sin(t * .8 + 1.); p.y += r * (.0030 * sin(t * 1.5) + .0030 * j * sin(t * 21.)); '
            f'float a = sway.g * (.10 * sin(t * .9) - .05 + .10 * k), hy = {-.105 * K:.4f}, hz = {(org - CS - .03) * K:.4f}; p.yz += vec2(-(p.z - hz) * a, (p.y - hy) * a); '
            f'float s = max(0., {(org - .5) * K:.4f} - p.z); p.x += s * s * sin(t * mix(1.6, 4., k) - s * 18.) * mix(1.1, 2.4, k); p.x += sway.b * .0040 * sin(t * 2.3 + p.y * 120. - p.z * 60.); '
            'p.z += sway.a * .0050 * sin(t * 3.1 + p.y * 70.); p.x += sign(p.x) * sway.a * .0030 * cos(t * 3.1 + p.y * 70.); p.y += .0012 * sin(t * .7);')
    info = dict(common='Black seadevil', latin='Melanocetus johnsonii', length=.16, speed=.08, move=move)
    return finish('anglerfish', [(f'anglerfish_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), anchors=[('lure', LURE), ('mouth', (b.lips(np.array([.004]), 0)[0] + b.lips(np.array([.004]), 1)[0]) / 2 * [0, 1, 1])], emissive=1.6, info=info)
