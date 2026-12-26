"""Whales, and the leviathan. s = distance behind the snout, y = height, in body lengths (z = (org - s) * K)."""
from kit import *


def beat(length, org, w, amp, still, wave=3.0, extra=''):
    """GLSL: the tail beats up and down, the wave starts behind s = still; every section turns with it. amp: height at the fluke tips in lengths."""
    n = f'{1 / (1 - still) ** 2:.3f}'
    return (f'float s = {org:.3f} - p.z / {length:.2f}, q = max(0., s - {still:.2f}), f = t * {w:.3f} - s * {wave:.2f}, a = {length * amp:.3f} * mix(.55, 1.2, k) * {n}, A = a * q * q, '
            f'm = ({wave:.2f} * cos(f) * A - sin(f) * a * 2. * q) / {length:.2f}, r = inversesqrt(1. + m * m); p.z -= p.y * m * r; p.y = sin(f) * A + p.y * r; {extra}')


# ------------------------------------------------------------------ the leviathan, 60 m. Our own animal: nothing like it is known.
def leviathan(path):
    """COLOR_0: R = swim bend (0 at the head .. 1 at the flukes), G = flippers (0 root .. 1 tip), B = lower jaw (0 .. 1 at the chin), A = eyelids (1 at the rim)."""
    K, at, org = 60., Atlas(1024, 1024), .5
    CS, EYE_S, EYE_Y = .205, .2205, -.0040                                # mouth corner, eye
    b = Jawed(at, (0, 0, 1024, 344), K, end=.965, nose=(0, -.002), org=org,
              top=[(.0025, .0120), (.010, .0225), (.025, .0325), (.05, .0415), (.09, .0520), (.14, .0625), (.20, .0720), (.27, .0780), (.34, .0785), (.42, .0735), (.50, .0655), (.58, .0560), (.66, .0460), (.74, .0365), (.82, .0280), (.88, .0218), (.925, .0165), (.955, .0098), (.97, .0060)],
              bot=[(.0025, -.0170), (.010, -.0300), (.025, -.0425), (.05, -.0545), (.09, -.0665), (.14, -.0760), (.20, -.0820), (.27, -.0845), (.34, -.0825), (.42, -.0750), (.50, -.0645), (.58, -.0525), (.66, -.0410), (.74, -.0310), (.82, -.0232), (.88, -.0185), (.925, -.0145), (.955, -.0090), (.97, -.0056)],
              wid=[(.0025, .0215), (.010, .0390), (.025, .0530), (.05, .0640), (.09, .0725), (.14, .0765), (.20, .0775), (.27, .0785), (.34, .0770), (.42, .0705), (.50, .0605), (.58, .0485), (.66, .0370), (.74, .0268), (.82, .0190), (.88, .0142), (.925, .0112), (.955, .0085), (.97, .0060)],
              mid=[(0, .50), (.05, .47), (.14, .45), (.30, .48), (.6, .5), (.97, .5)], kt=[(0, .85), (.05, .82), (.15, .92), (.30, 1.02), (.6, 1.06), (.97, 1.)], kb=[(0, .80), (.08, .80), (.30, .90), (.6, 1.), (.97, 1.)],
              dens=[(0, 1.5), (.24, 1.45), (.32, .95), (.97, .80)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    # the mouth: a long gape that rises over the heavy lower lip and falls to its corner under the eye
    line = [(0, -.0030), (.012, -.0010), (.035, .0040), (.070, .0070), (.105, .0045), (.145, -.0050), (.180, -.0165), (CS, -.0250), (.23, -.0300), (.30, -.0300), (.97, -.0040)]
    ang = np.radians(2.7)

    def jaw(P, a=ang):
        """Turns the lower jaw down about a hinge behind the corner; the throat follows softly."""
        S = org - P[..., 2] / K
        w = ss(CS, CS - .110, S)
        hy, hz = -.024 * K, (org - CS - .012) * K
        dy, dz = P[..., 1] - hy, P[..., 2] - hz
        c, q = np.cos(a * w), np.sin(a * w)
        return np.stack([0 * dy, dy * c - dz * q - dy, dy * q + dz * c - dz], -1)

    def snout(P):
        S = org - P[..., 2] / K
        return np.stack([0 * S, .0026 * K * ss(CS, 0, S) ** 1.3, 0 * S], -1)
    b.open_mouth(line, CS, snout, jaw, lip=.60, depth=.80)
    d = b.gape_d / K
    # broad forms: heavy lips, brow over the eye, hollow behind the jaw, spine ridge with worn knuckles, muscle along the flank
    on = ss(CS + .012, CS - .010, s)
    D = .0050 * bell(d - .0100, .0080) * on * ss(0, .02, s) + .0028 * bell(d + .0070, .0062) * on * ss(0, .02, s)
    es, ey = s - EYE_S, y - EYE_Y
    re = np.hypot(es / 1.35, ey)
    D += .0036 * bell(np.hypot(es / 1.9, ey - .0115), .0085) + .0020 * bell(np.hypot(es / 2.0, ey + .0105), .0075) - .0034 * bell(re, .0060)
    D -= .0030 * bell((s - .268) / 1., .020) * bell(y - .004, .030)
    bl = fbm3(b.P0 / 7.5, 3, 5) - .5
    D += .0050 * bl * ss(.03, .12, s)
    rnd = np.random.default_rng(21)
    kq = np.arange(.400, .915, .0290)
    kq = kq + rnd.normal(0, .0035, len(kq))
    kn = [(q, rnd.uniform(.50, 1.10)) for q in kq]
    H = np.zeros(s.shape, F)
    for q, h in kn:
        H = H + h * bell(s - q, .0098)
    ridge = ss(.33, .42, s) * ss(.955, .88, s) * (.50 + .50 * H)
    b.lift(K * D)
    b.D = b.D + 0
    V = np.zeros(b.P0.shape, F)
    V[..., 1] = K * .0112 * ridge * (bell(x, .0064) * .75 + bell(x, .0150) * .25) * (y > 0)
    b.Vs = tuple(q + V for q in b.Vs)
    b._upd()
    b.finish_shape(3)

    # throat folds: long grooves from the chin to the middle of the belly, forking here and there --------------------------------
    _, _, Lg = b.section(b.s[0])
    arc = (1 - b.v) * Lg[-1][None] * K                                    # metres from the middle of the belly
    wob = 1.3 * (fbm(b.s * 13, arc * .16, 3, 7) - .5) + .10 * (fbm(b.s * 70, arc * .5, 2, 8) - .5)
    ph = (arc + wob) / .58
    lim = pw([(0, .0), (.02, 1.2), (.06, 4.4), (.15, 6.2), (.26, 7.4), (.40, 6.2), (.50, 3.0), (.54, .5)], s) + .55 * (np.mod(np.floor(ph) * .618, 1) - .5)
    fold = ss(lim + .2, lim - .9, arc) * ss(.012, .035, s) * ss(.545, .47, s)
    gr = np.abs(np.mod(ph, 1) - .5) * 2                                   # 1 in the groove
    groove = ss(.62, 1., gr)
    b.carve(fold * (.050 * (1 - gr ** 2.6) - .095 * groove))
    # skin: pits, creases, scars
    n1, n2, n3 = fbm3(b.P0 / 9., 4, 3), fbm3(b.P0 / 1.6, 4, 4), fbm3(b.P0 / .45, 2, 6)
    wr = 1 - np.abs(2 * fbm3(b.P0 / [.9, .9, 3.6], 3, 12) - 1)            # shallow wrinkles that run with the body, deeper where it bends
    bendy = np.clip(bell(s - .245, .040) + .8 * bell(np.hypot((s - .315) / 1.4, y + .035), .030) + .25, 0, 1)
    crease = wr ** 7 * bendy * ss(.010, .040, x)
    z = b.P0[..., 2]
    gash = strokes(z, b.P0[..., 1], 17, 31, (-22, 24, -3.2, 4.4), (2.5, 9.0), (.045, .10), 0., .45, .35) * np.clip(1.6 * fbm3(b.P0 / .9, 2, 33) - .25, 0, 1)
    rake = np.zeros(s.shape, F)
    for i in range(6):
        cz, cy, L_, a = rnd.uniform(-20, 20), rnd.uniform(-2.0, 3.6), rnd.uniform(1.4, 3.0), rnd.normal(0, .6)
        for j in range(rnd.integers(3, 6)):
            dx, dy = z - cz + .28 * j * np.sin(a), b.P0[..., 1] - cy - .28 * j * np.cos(a)
            t, q = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a) - .05 * dx * dx / L_
            rake = np.maximum(rake, bell(q, .050) * ss(L_, L_ * .5, np.abs(t)) * rnd.uniform(.4, .9))
    suck = np.zeros(s.shape, F)
    for i in range(9):                                                    # rings left by the arms of something else that lives down there
        cz, cy, a, k, R0 = rnd.uniform(10, 27), rnd.uniform(-2.6, 3.2), rnd.uniform(0, 6.28), rnd.uniform(-.35, .35), rnd.uniform(.14, .26)
        for j in range(rnd.integers(2, 7)):
            R = R0 * .90 ** j * rnd.uniform(.85, 1.1)
            cz += np.cos(a) * R * rnd.uniform(1.9, 3.2); cy += np.sin(a) * R * rnd.uniform(1.9, 3.2); a += k
            g = np.arctan2(b.P0[..., 1] - cy, z - cz) + rnd.uniform(0, 6)
            suck = np.maximum(suck, bell(np.hypot(z - cz, b.P0[..., 1] - cy) - R, .045) * (.35 + .65 * ss(-.7, .4, np.sin(g))) * rnd.uniform(.3, .85))
    pit = 1 - ss(.10, .24, cells3(b.P0 / .62, 9, .9)[0])
    # patches of old growth on the chin, the brow and the ridge
    grow = np.clip(ss(.58, .80, n1 + .30 * bell(s - .012, .02) + .22 * ridge * bell(x, .02) + .18 * bell(np.hypot(es / 2.2, ey - .022), .012)) * ss(.40, .62, n2 + .10), 0, 1) * ss(.42, .58, fbm3(b.P0 / 4., 3, 17))
    dc, rc = cells3(b.P0 / .19, 11, .95)
    barn = grow * ss(.50, .62, fbm3(b.P0 / .24, 3, 19)) * (.55 + .45 * (1 - ss(.2, .5, dc)))
    b.carve(.050 * (n2 - .5) + .018 * (n3 - .5) - .060 * crease * (1 - fold) - .040 * gash - .028 * rake - .022 * suck - .022 * pit * ss(.5, .6, n1) + .045 * barn)

    bh = np.hypot((s - .152 - .9 * (x - .0060)) / .0085, (x - .0060 - .0020 * np.sin((s - .152) / .0085 * 1.5)) / .0011) * (1 + 9 * (y < 0))
    b.carve(-.26 * (1 - ss(.5, 1.15, bh)) + .07 * bell(np.maximum(bh - 1.1, 0), .9) * (bh > 1.))
    lp = np.mod(s / .0066 + .5, 1) - .5
    sense = bell(np.hypot(lp * .0066, d + .0135 + .0016 * np.sin(np.floor(s / .0066 + .5) * 2.4)), .0011) * ss(CS - .02, CS - .05, s) * ss(.008, .02, s)
    b.carve(-.06 * sense)

    # colour: pale grey-blue, darker above, clouded and scarred -------------------------------------------------------------------
    def tone(P, up):
        """up: 0 belly .. 1 back"""
        a, c, e = fbm3(P / 9., 4, 3), fbm3(P / 1.6, 4, 4), fbm3(P / .45, 2, 6)
        q = pwc([(0, '#aab3b3'), (.22, '#97a4a9'), (.48, '#768791'), (.75, '#566670'), (1, '#3f4d57')], np.clip(up + .62 * (a - .5) + .20 * (c - .5), 0, 1))
        q = mix(q, '#8b8f7c', ss(.60, .78, a) * ss(.5, .9, up) * .28)
        return q * (1 + .20 * (c - .5) + .12 * (e - .5))[..., None]
    up = np.clip(.5 + (y - pw([(0, .010), (.25, .012), (.6, .004), (.97, 0)], s)) / .085, 0, 1)
    c = tone(b.P0, up)
    c = mix(c, c * [.74, .77, .82], fold * groove * .9); c = mix(c, c * 1.10 + .02, fold * (1 - ss(.0, .55, gr)) * .5)
    c = mix(c, c * .66, crease * .60 * (1 - fold)); c = mix(c, c * .74, pit * ss(.5, .6, n1) * .40); c = mix(c, c * .45, sense * .8); c = mix(c, '#14171a', (1 - ss(.55, 1.1, bh)) * .9)
    streak = fbm3(b.P0 / [.55, 5.0, .55], 3, 44)                          # long stains that run down the flanks
    c = c * (1 + .20 * (streak - .5) * ss(-.4, .3, b.N0[..., 1] + .5))[..., None]
    c = mix(c, '#bfcacc', gash * .60); c = mix(c, '#b3bfc3', rake * .42); c = mix(c, '#b9c4c6', suck * .42)
    c = mix(c, '#7f7f70', grow * .45); c = mix(c, '#bdbaa8', barn * .55)
    lipd = bell(d - .0045, .0060) * on * (d > 0) + bell(d + .0030, .0040) * on * (d <= 0)
    c = mix(c, '#5a666d', lipd * .55)
    c = mix(c, '#3c3537', np.clip(1 - np.abs(b.gape_d) / .22, 0, 1) * on * .85)
    # painted eye for the far levels
    pe = np.hypot(es / (.0052), ey / (.0034))
    c = mix(c, c * .42, bell(np.maximum(pe - .9, 0), .55) * .75); c = mix(c, '#0b0d10', 1 - ss(.80, 1.05, pe))

    # rows of faint lights ------------------------------------------------------------------------------------------------------
    marks = []                                                            # (s, y, half length, half height, brightness)
    q = .272
    while q < .915:
        marks.append((q, pw([(.27, .0135), (.40, .0110), (.60, .0065), (.92, .0020)], q) + rnd.normal(0, .0007), rnd.uniform(.0020, .0031) * (1 - .3 * ss(.6, .9, q)), rnd.uniform(.0009, .0014), rnd.choice([rnd.uniform(.55, 1), rnd.uniform(.15, .4)], p=[.8, .2])))
        q += rnd.uniform(.0098, .0128)
    q = .245
    while q < .53:
        marks.append((q, pw([(.245, -.0440), (.35, -.0480), (.53, -.0330)], q) + rnd.normal(0, .0009), rnd.uniform(.0012, .0019), rnd.uniform(.0007, .0010), rnd.uniform(.25, .75)))
        q += rnd.uniform(.0085, .0130)
    yl = pw(line, np.linspace(0, CS, 200))
    q = .018
    while q < .196:
        marks.append((q, float(np.interp(q, np.linspace(0, CS, 200), yl)) - .0165 + rnd.normal(0, .0009), rnd.uniform(.0010, .0015), rnd.uniform(.0007, .0010), rnd.uniform(.2, .7)))
        q += rnd.uniform(.0085, .0125)
    glow, core = np.zeros(s.shape, F), np.zeros(s.shape, F)
    for a, h, l, w, e in marks:
        m = (np.abs(s - a) < .02) & (np.abs(y - h) < .02)
        r = np.hypot((s[m] - a) / l, (y[m] - h) / w)
        core[m] = np.maximum(core[m], (1 - ss(.55, 1.05, r)) * e)
        glow[m] = np.maximum(glow[m], np.exp(-np.maximum(r - .6, 0) / .55) * e * .30)
    em = mix('#1f8f9a', '#8ff0dc', core)[..., :] * np.maximum(core, glow)[..., None]
    c = mix(c, '#b7dcd6', core * .55)
    b.carve(.05 * core)
    ao = 1 - .45 * fold * groove - .25 * crease - .70 * np.clip(1 - np.abs(b.gape_d) / .30, 0, 1) * on - .20 * ss(-.2, -1, b.N0[..., 1])
    b.put(c, 1, .58 + .10 * (n2 - .5) - .06 * gash, 0, ao, em=em)

    # the eye and the skin round it, finely made ----------------------------------------------------------------------------------
    us0 = b.u_of_s(np.array([.1905, .1990, .2075, .2160, .2250, .2340, .2435, .2520]))
    vm = b.vm_(us0)
    yy = np.array([.0265, .0165, .0065, -.0040, -.0135])                  # rows of the body mesh that frame it, as heights
    u0, u1 = us0[0], us0[-1]

    def frame_v(u, j):
        """v of frame row j (may be fractional) at u: rows of constant height, so the panel is square to the eye."""
        S = b.s_of_u(u)
        h = np.interp(j, np.arange(len(yy)), yy)
        return b.v_at(S, h)

    def panel(a, e):
        a, e = np.asarray(a, float), np.asarray(e, float)
        sh = np.broadcast(a, e).shape
        a, e = np.broadcast_to(a, sh).ravel(), np.broadcast_to(e, sh).ravel()
        u = u0 + (u1 - u0) * a
        v = frame_v(u, e * (len(yy) - 1))
        return b.point(u, v, 0, 0)[0].reshape(sh + (3,))
    ep = Patch(at, 'eyeskin', (0, 352, 560, 372), lambda a, e: _table2(panel, a, e), out=(1, 0, 0))
    X, Y = -(ep.P0[..., 2] - (org - EYE_S) * K), ep.P0[..., 1] - EYE_Y * K                     # metres behind and above the eye
    rx, ry = .44, .30
    A = np.arctan2(Y / ry, X / rx)
    R = np.hypot(X / rx, Y / ry)
    edge = np.minimum(np.minimum(ep.u, 1 - ep.u) * 5.5, np.minimum(ep.v, 1 - ep.v) * 4.2) + .30 * (fbm(ep.u * 9, ep.v * 7, 3, 71) - .5)
    keep = ss(.12, 1, edge) * (np.minimum(np.minimum(ep.u, 1 - ep.u), np.minimum(ep.v, 1 - ep.v)) > .012)
    m1, m2, m3 = fbm3(ep.P0 / 1.0, 4, 51), fbm3(ep.P0 / .22, 3, 52), fbm3(ep.P0 / .055, 2, 53)
    # folds that ring the eye, wider outward, with crow's feet at both corners
    ringw = R + .55 * (m1 - .5) + .10 * (m2 - .5)
    rings = np.sin(2 * np.pi * np.sqrt(np.maximum(ringw, .01)) * 3.1) * ss(1.05, 1.5, R) * np.exp(-np.maximum(R - 1.6, 0) / 1.9)
    feet = (1 - np.abs(2 * fbm(A * 6 + .6 * R, R * .35, 3, 55) - 1)) ** 5 * np.exp(-np.maximum(R - 1.2, 0) / 2.4) * (.35 + .65 * np.abs(np.cos(A)) ** 2) * ss(1.1, 1.6, R)
    web = 1 - np.abs(2 * fbm3(ep.P0 / [.30, .30, .42], 4, 57) - 1)
    fine = ss(.84, .99, web) ** 1.5
    near = np.exp(-np.maximum(R - 1.5, 0) / 1.5)
    ep.lift(keep * (.075 * rings * .55 + .10 * bell(np.hypot(X / 1.7, Y - .62), .42) + .06 * bell(np.hypot(X / 1.5, Y + .52), .30) - .10 * bell(R, 1.05)))
    ep.carve(keep * (.030 * rings - .034 * feet + near * (-.012 * fine + .005 * (m3 - .5)) + (.006 + .014 * near) * (m2 - .5)))
    up = np.clip(.5 + (ep.P0[..., 1] / K - .012) / .085, 0, 1)
    c = tone(ep.P0, up)
    c = c * (1 + .20 * rings - .32 * feet - .20 * fine * near + (.08 + .22 * near) * (m2 - .5) + .16 * near * (m3 - .5))[..., None]
    c = mix(c, c * [.62, .62, .66], np.exp(-np.maximum(R - 1.0, 0) / .55) * .80)
    c = mix(c, '#aab5b6', ss(.60, .80, m1) * .18)
    sc = strokes(X, Y, 15, 61, (-1.6, 1.7, -1.2, 1.4), (.5, 2.2), (.010, .030), .3, .8, .3)
    c = mix(c, '#c0cbcc', sc * .55 * (R > 1.25)); ep.carve(-.012 * sc * (R > 1.25) * keep)
    d1, _, _, _, _ = cells(X * 11, Y * 11, 5, .9)
    pore = (1 - ss(.10, .22, d1)) * ss(1.5, 2.2, R) * near
    c = mix(c, c * .55, pore * .5); ep.carve(-.008 * pore * keep)
    # a small arc of lights over the brow
    em, co = np.zeros(X.shape + (3,), F), np.zeros(X.shape, F)
    for i in range(7):
        a = np.radians(152 - 20.5 * i)
        cx, cy, e = 1.18 * np.cos(a), .98 * np.sin(a) + .02, (.35, .6, .9, 1., .85, .6, .3)[i]
        q = np.hypot((X - cx) * np.cos(a - 1.57) + (Y - cy) * np.sin(a - 1.57), ((Y - cy) * np.cos(a - 1.57) - (X - cx) * np.sin(a - 1.57)) * 1.9) / .062
        co = np.maximum(co, (1 - ss(.6, 1.05, q)) * e)
        em = np.maximum(em, mix('#1f8f9a', '#8ff0dc', 1 - ss(.3, 1.0, q)) * (np.maximum(1 - ss(.55, 1.05, q), .30 * np.exp(-np.maximum(q - .6, 0) / .7)) * e)[..., None])
    c = mix(c, '#b7dcd6', co * .55); ep.carve(.010 * co)
    # fade into the coarse skin of the body along the rim
    uu, jj = u0 + (u1 - u0) * ep.u, ep.v * (len(yy) - 1)
    under = sample(np.stack([blur(b.rgb[..., k], 1.4) for k in range(3)], -1), uu, _grid_v(frame_v, uu, jj))
    c = mix(under, c, keep)
    ep.carve(sample(blur(b.R, 2.6), uu, _grid_v(frame_v, uu, jj)) * (1 - keep))       # as soft as the body can show it next door
    ep.put(c, 1, .50 + .16 * (m2 - .5) - .10 * bell(R - 1, .3), 0, 1 - .30 * keep * np.clip(feet + fine * .5, 0, 1) - .35 * bell(R - 1.05, .35), em=em)
    hull = Hull([(ep, True), (b, True)], 3)

    # eyeball and lids
    hb = types.SimpleNamespace(near=hull.near)
    i0 = np.unravel_index(np.argmin(X ** 2 + Y ** 2), X.shape)
    p0, n0 = ep.P[i0], np.array([.955, -.05, .29])
    I = Eye(at, 'eye', (568, 352, 208, 208), (568, 568, 456, 88), hb, p0 + [.035, 0, 0], n0, rx, bulge=.40, lid=(1.62, .17), open_=.70, lift=-.05)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = fbm(np.cos(an) * 14 + rr * .8, np.sin(an) * 14 + 5, 4, 4)
    f2 = vnoise(an * 46, rr * 7, 6) * .5 + vnoise(an * 21, rr * 4, 7) * .5
    pup = np.hypot(I.X / .50, (I.Y + .09 * np.cos(I.X * 2.8)) / .255)     # a wide, soft-cornered pupil
    t = np.clip((rr - .24) / .52, 0, 1)
    c = pwc([(0, '#4a3a22'), (.22, '#6e5832'), (.45, '#56564a'), (.75, '#3c4d56'), (1, '#222d33')], np.clip(t + .34 * (f1 - .5), 0, 1)) * (.55 + .9 * f1 * .6 + .55 * (f2 - .25))[..., None]
    c = mix(c, '#a88a50', ss(.62, .84, f2) * bell(rr - .40, .15) * .40)
    c = mix(c, '#030405', 1 - ss(.90, 1.10, pup)); c = mix(c, c * .5, bell(pup - 1.12, .16) * .6)
    white = ss(.74, .88, rr + .05 * (f1 - .5))
    vein = ss(.90, .985, 1 - np.abs(2 * fbm(I.X * 7, I.Y * 7, 3, 9) - 1)) * white
    c = mix(c, mix('#6f665f', '#8d857b', f1), white * .85); c = mix(c, '#6e3f3b', vein * .45); c = c * (1 - .55 * ss(.86, 1.1, rr))[..., None]
    I.ball.carve(.004 * (f1 - .5) * (1 - white) * ss(1., 1.4, pup))
    glint = np.clip(bell(rr - .40, .13) * ss(.55, .85, f2) * (pup > 1.05), 0, 1)
    I.ball.put(c, 1, .05 + .12 * white, 0, 1 - .35 * ss(.8, 1.1, rr), em=mix('#0d3b40', '#3fa79f', glint) * (.10 * glint)[..., None])
    a, v = I.lid.u * 2 * np.pi, I.lid.v
    n, n_ = fbm(np.cos(a) * 6 + v, np.sin(a) * 6 + 3, 4, 8), fbm(np.cos(a) * 34 + 4 * v, np.sin(a) * 34 + 9, 3, 14)
    fl = np.sin(2 * np.pi * (v * 3.4 + .55 * (n - .5))) * ss(.06, .22, v) * ss(1.0, .7, v)
    cr = (1 - np.abs(2 * fbm(np.cos(a) * 14 + .8 * v, np.sin(a) * 14 + 6, 3, 15) - 1)) ** 4
    I.lid.carve(.013 * fl - .010 * cr * ss(.1, .3, v) + .003 * (n_ - .5))
    c = tone(I.lid.P0, np.full(v.shape, .42, F)) * (1 + .26 * fl - .35 * cr * ss(.1, .3, v) + .25 * (n_ - .5))[..., None]
    c = mix(c, c * [.60, .60, .64], np.exp(-v / .6)); c = mix(c, '#4a3b3d', ss(.17, .04, v) * .85); c = mix(c, '#8c7a78', bell(v - .065, .03) * .35)
    c = mix(c, hull.skin(I.lid.P, 5), ss(.62, .98, v))
    I.lid.put(c, 1, .44 - .26 * ss(.16, .02, v) + .1 * (n_ - .5), 0, 1 - .45 * ss(.12, 0, v) - .22 * np.clip(-fl, 0, 1))

    # inside the mouth ------------------------------------------------------------------------------------------------------------------
    maws = []
    for nm, rect, part, h in (('palate', (784, 352, 240, 100), 0, [(0, 0), (.012, .003), (.04, .009), (.12, .017), (.21, .014), (.262, .006)]), ('tongue', (784, 460, 240, 100), 1, [(0, 0), (.010, -.0015), (.03, -.0040), (.07, .0030), (.14, .0050), (.21, .0010), (.262, -.004)])):
        q = b.maw(at, nm, rect, part, h, .262)
        n, n_ = fbm(q.u * 14, q.v * 6, 4, 3 + part), fbm(q.u * 60, q.v * 22, 3, 4)
        c = pwc([(0, '#2f2527'), (.5, '#443537'), (1, '#5c4a4a')], n) * (.8 + .4 * n_)[..., None]
        rg = np.sin(q.u * 300 + 4 * n) * ss(.15, .5, q.v) * (part == 0)
        c = mix('#665b5a', c, ss(0, .12, q.v)) * (1 - .93 * ss(.22, .80, q.u + .30 * q.v))[..., None]
        q.carve(.012 * rg + .08 * (n - .5))
        q.put(c * (1 + .05 * rg)[..., None], 1, .42, 0, 1 - .8 * ss(.05, .6, q.u + .4 * q.v))
        maws.append(q)

    # teeth: old, uneven, some worn to stumps, some missing
    flat_rect(at, 'tooth', (784, 664, 120, 60), lambda u, v: (mix(pwc([(0, '#463d31'), (.18, '#6b6150'), (.5, '#918873'), (.85, '#aba38f'), (1, '#9c937d')], np.clip(u + .20 * (fbm(u * 5, v * 9, 3, 2) - .5), 0, 1)), '#54483a', ss(.62, .86, fbm(u * 3, v * 26, 3, 5)) * .55) * (.82 + .36 * fbm(u * 24, v * 30, 2, 7))[..., None], .38))

    def teeth(m, part, rings=2, seg=5, every=1):
        r = np.random.default_rng(77 + part)
        q, S, H, B = .0042 if part else .0030, [], [], []
        while q < .186:
            t = q / .186
            h = (.34 + .16 * np.sin(np.pi * min(t * 1.5, 1))) * r.choice([r.uniform(.45, .85), r.uniform(.8, 1.25), r.uniform(1.4, 1.9)], p=[.45, .42, .13]) * (1 - .45 * t)
            if r.random() > .20:
                S.append(q); H.append(h); B.append(r.uniform(.070, .100) * (.72 + .75 * h))
            q += r.uniform(.0046, .0092)
        S, H, B = np.array(S)[::every], np.array(H)[::every], np.array(B)[::every]
        P = b.lips(S, part)
        sg = -1. if part == 0 else 1.
        inn = unit(np.stack([-P[:, 0], 0 * S, -np.full(len(S), 6.) * np.exp(-S / .03)], 1))
        base = P + inn * (.26 + .03 * r.normal(0, 1, len(S)))[:, None] + [0, -sg * .10, 0]
        dr = unit(np.stack([-inn[:, 0] * .16 + r.normal(0, .15, len(S)), np.full(len(S), sg), -inn[:, 2] * .10 + r.normal(0, .20, len(S))], 1))
        tip = base + dr * (H + .12)[:, None]
        cones(m, at, 'tooth', base, tip, B, seg=seg, both=True, rings=rings, bend=inn * (-.05 * H)[:, None] + np.stack([0 * S, 0 * S, -.05 * H], 1), w=jw if part else None)

    # flippers, flukes --------------------------------------------------------------------------------------------------------------------
    scl = lambda rows: [(r,) + tuple(K * q for q in v) for r, *v in rows]
    rr_ = np.linspace(0, 1, 41)
    kb = lambda r, sd: .0016 * (vnoise(r * 15, r * 0 + 3, sd) - .5) * 2 * ss(.12, .3, r) * ss(1, .9, r)
    le = [(r, float(pw([(0, -.014), (.10, .000), (.30, .0010), (.52, .0085), (.72, .0230), (.84, .0375), (.92, .0500), (.97, .0610), (1, .0730)], r) + kb(r, 3) * 2.2), float(pw([(0, -.022), (.10, 0), (.30, .050), (.52, .105), (.72, .149), (.84, .172), (.92, .1840), (.97, .1895), (1, .1910)], r))) for r in rr_]
    te = [(r, float(pw([(0, .058), (.10, .0640), (.30, .0800), (.52, .0880), (.72, .0935), (.84, .0950), (.92, .0925), (.97, .0860), (1, .0745)], r) + kb(r, 9) * 2.0), float(pw([(0, -.022), (.10, 0), (.30, .046), (.52, .098), (.72, .142), (.84, .1655), (.92, .1800), (.97, .1880), (1, .1911)], r))) for r in rr_]
    fins = {}
    fS = (np.cos(np.radians(33)), -np.sin(np.radians(33)), -.22)
    for nm, rect, f in (('flip_t', (0, 732, 330, 140), 1), ('flip_b', (338, 732, 330, 140), -1)):
        fins[nm] = Fin(at, nm, rect, b, scl(le), scl(te), scl([(0, .0150), (.10, .0135), (.35, .0088), (.7, .0050), (.93, .0028), (.985, .0016), (1, .0006)]), o=K * np.array([.0600, -.0430, org - .3000]), S=fS, C=(0, .10, -1), face=(0, f, 0),
                       bow=lambda r, c: K * (.012 * r ** 2 - .006 * np.sin(np.pi * c) * r), fil=K * .0100, prof=(.5, .85), sink=.10)
    hw = np.linspace(0, 1, 61)
    rag = lambda r: .0036 * (vnoise(r * 26, r * 0, 5) - .5) * 2 * ss(.08, .2, r) + .0060 * bell(r - .47, .022) - .0030 * bell(r - .80, .03)
    fl_le = [(r, float(pw([(0, -.012), (.08, -.0040), (.25, .0050), (.5, .0190), (.75, .0380), (.92, .0560), (1, .0700)], r)), float(pw([(0, -.004), (.08, .004), (.25, .036), (.5, .078), (.75, .118), (.92, .143), (1, .1510)], r))) for r in hw]
    fl_te = [(r, float(pw([(0, .0480), (.08, .0560), (.16, .0660), (.30, .0700), (.5, .0715), (.75, .0725), (.92, .0735), (1, .0708)], r) - rag(r)), float(pw([(0, -.004), (.08, .004), (.25, .036), (.5, .078), (.75, .118), (.92, .143), (1, .1512)], r))) for r in hw]
    for nm, rect, f in (('fluke_t', (0, 880, 330, 140), 1), ('fluke_b', (338, 880, 330, 140), -1)):
        fins[nm] = Fin(at, nm, rect, b, scl(fl_le), scl(fl_te), scl([(0, .0110), (.10, .0092), (.3, .0060), (.6, .0036), (.9, .0016), (1, .0005)]), o=K * np.array([0, .0004, org - .9200]), S=(1, 0, 0), C=(0, 0, -1), face=(0, f, 0),
                       bow=lambda r, c: K * (.010 * r ** 2 - .004 * np.sin(np.pi * c) * r), fil=K * .0085, prof=(.5, .95), sink=.10)
    for nm, f in fins.items():
        P = f.P
        n1, n2 = fbm3(P / 3.2, 4, 3), fbm3(P / .8, 3, 4)
        c = tone(P, np.full(f.u.shape, .72 if nm[-1] == 't' else .30, F))
        q = strokes(f.u * 11, f.v * 4.4, 7, 90 + ord(nm[2]) + ord(nm[-1]), (1.5, 10.5, .3, 4.0), (.8, 3.4), (.030, .060), 1.2, .7, .2)
        c = mix(c, '#b9c4c6', q * .45)
        e = np.minimum(f.te, f.le) / K
        c = mix(c, c * .70, ss(.0045, 0, f.te / K + .003 * (n1 - .5)) * .7)
        gr = ss(.014, .002, f.le / K) * ss(.15, .4, f.u) * ss(.42, .60, n1)
        dc, rc = cells3(P / .34, 13, .85)
        bn = gr * (1 - ss(.26, .44, dc))
        c = mix(mix(c, '#8f8b78', gr * .45), '#cfcbb8', bn * .85)
        f.carve(.030 * (n2 - .5) - .03 * q + .05 * bn + .012 * np.sin(f.u * 95 + 5 * n1) * ss(.5, .9, f.v))
        f.put(mix(b.skin(P, 4), c, ss(0, .012, f.root / K)), 1, .58 + .1 * (n2 - .5), 0, 1 - .25 * np.exp(-f.root / (K * .006)))

    # meshes ---------------------------------------------------------------------------------------------------------------------------------
    S_ = lambda P: org - P[:, 2] / K
    bend = lambda P: np.clip((S_(P) - .25) / .75, 0, 1) ** 2
    jk = lambda P: ss(CS + .05, 0, S_(P)) * 1.
    wb = lambda P, u, v: (bend(P), 0, np.where(v > b.vm_(u) + 1e-7, jk(P), 0) * ss(CS + .06, CS - .01, S_(P)), 0)
    jw = lambda P, u, v: (0, 0, jk(P), 0)
    wf = lambda P, u, v: (bend(P), np.clip(u, 0, 1) ** 1.4, 0, 0)
    wl = lambda P, u, v: (0, 0, 0, np.clip(1 - v / .85, 0, 1) ** .8)
    L = [Mesh() for _ in range(3)]
    sf = b.s_of_u(us0)
    S0 = np.array([0, .0012, .0045, .010, .018, .028, .040, .054, .070, .087, .104, .121, .138, .155, .1720] + list(sf) + [.262, .278, .296, .315, .335, .355, .376, .398] + sorted(list(kq) + list((kq[1:] + kq[:-1]) / 2)) + [.914, .926, .938, .950, .9645])
    # rows above: heights chosen so that the frame of the eye panel falls on grid lines
    ur, lr = np.array([0, .035, .10, .20, .32, .45, .57, .69, .80, .90, .965, 1]), np.array([0, .035, .10, .20, .32, .44, .56, .68, .79, .89, 1])
    nu = len(S0)
    uS = b.u_of_s(S0)
    fr = np.array([[float(b.v_at(q, h)) for h in yy] for q in sf])       # (8, 5) absolute v of the frame
    c0_, c1_ = 15, 15 + len(sf) - 1
    j0 = 6                                                                # first frame row in ur

    def place(U, V):
        """Bends rows j0 .. j0+4 to the frame inside the eye's columns, and eases them back outside."""
        vmc = b.vm_(U[0])
        for c in range(nu):
            k = min(max(c - (c0_ - 5), 0) / 5, 1) * min(max((c1_ + 5) - c, 0) / 5, 1)
            if k <= 0:
                continue
            q = fr[min(max(c - c0_, 0), len(sf) - 1)]
            if not (c0_ <= c <= c1_):
                q = np.array([float(b.v_at(S0[c], h)) for h in yy])
            old = V[:, c].copy()
            new = old.copy()
            new[j0:j0 + 5] = old[j0:j0 + 5] + (q - old[j0:j0 + 5]) * ss(0, 1, k)
            hi, lo = new[j0], new[j0 + 4]
            new[1:j0] = hi * old[1:j0] / old[j0]
            new[j0 + 4:] = np.interp(np.arange(j0 + 4, len(old)), [j0 + 4, len(old) - 1], [lo, vmc[c]])
            V[:, c] = new
        return U, V
    # the frame reaches below the end of the gape line, so behind the corner the slit is pushed down with it: use the rows of one side only
    for part, vs in ((0, ur), (1, lr)):
        def warp(U, V, part=part):
            q = b.vm_(U)
            V = V * q if part == 0 else q + (1 - q) * V
            return place(U, V) if part == 0 else (U, V)
        Patch.mesh(b, L[0], uS, vs, wb, both=True, seam=True, sig=(2, 2), warp=warp, part=part, pole=(1, 0), hole=None if part else (c0_, c1_, j0, j0 + 4))
    S1 = [0, .0035, .011, .024, .042, .066, .094, .125, .156, .185, .205, .225, .25, .28, .315, .35, .385] + list(np.arange(.42, .92, .029)) + [.925, .955, .9645]
    S2 = [0, .006, .022, .055, .10, .155, .205, .25, .31, .38, .46, .55, .65, .75, .84, .92, .9645]
    b.mesh(L[1], b.u_of_s(np.array(S1)), ([0, .045, .16, .32, .50, .68, .84, .96, 1], [0, .06, .22, .42, .62, .82, 1]), wb, both=True, seam=True, sig=(20, 14), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array(S2)), ([0, .22, .5, .8, 1], [0, .28, .56, .8, 1]), wb, both=True, seam=True, sig=(40, 30), pole=(1, 0))

    # eye panel: its rim follows the straight edges of the coarser cells round it
    ea, ee = np.linspace(0, 1, 22), np.linspace(0, 1, 17)

    def rim(P, N, u, v):
        P, N = P.copy(), N.copy()
        ug = (us0 - u0) / (u1 - u0)
        vg = np.linspace(0, 1, len(yy))
        for k, fixed, grid, run in ((v <= 1e-9, 0., ug, u), (v >= 1 - 1e-9, 1., ug, u), (u <= 1e-9, 0., vg, v), (u >= 1 - 1e-9, 1., vg, v)):
            if grid is ug:
                q = [b.point(us0, frame_v(us0, np.full(len(us0), fixed * (len(yy) - 1.))), (2, 2), 0)[i] for i in (0, 1)]
            else:
                w = np.full(len(yy), u0 + (u1 - u0) * fixed)
                q = [b.point(w, frame_v(w, np.arange(len(yy)) * 1.), (2, 2), 0)[i] for i in (0, 1)]
            for i, A in enumerate((P, N)):
                A[k] = np.stack([np.interp(run[k], grid, q[i][:, j]) for j in range(3)], 1)
        return P, unit(N)
    ep.mesh(L[0], ea, ee, lambda P, u, v: (bend(P), 0, 0, 0), both=True, fix=rim)
    for a0, e0_ in ((ea, 0 * ea), (ea, 0 * ea + 1), (0 * ee, ee), (0 * ee + 1, ee)):       # a hem behind the rim, so no gap can open between fine and coarse skin
        P, N = ep.point(a0, e0_)
        P, N = rim(P, N, a0, e0_)
        o = np.stack([0 * a0, (e0_ == 0) * 1. - (e0_ == 1), (a0 == 0) * 1. - (a0 == 1)], 1)
        o = unit(o - N * (o * N).sum(1, keepdims=True))                   # along the skin
        n = len(a0)
        q = np.arange(n - 1)
        ep.emit(L[0], np.concatenate([P, P + o * .07 - N * .045]), np.concatenate([N, N]), np.tile(a0, 2), np.tile(e0_, 2), np.concatenate([np.stack([q, q + 1, q + n], 1), np.stack([q + 1, q + n + 1, q + n], 1)]), None, both=True, bake=False)
    I.mesh(L[0], 26, rings=(.40, .75, 1.0), lids=(0, .07, .18, .32, .50, .74, 1), w=wl)
    for part, q in enumerate(maws):
        w = (lambda P, u, v: (0, 0, jk(P) * (1 - u), 0)) if part else None
        mid = lambda P, N, u, v: (P * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1), unit(N * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1)))
        q.mesh(L[0], (0, .05, .12, .22, .34, .48, .62, .74, .84, .93, 1), (0, .12, .36, .7, 1), w, both=True, pole=(0, 1), fix=mid)
        q.mesh(L[1], (0, .15, .45, .78, 1), (0, .4, 1), w, both=True, pole=(0, 1), fix=mid)
        q.mesh(L[2], (0, .5, 1), (0, 1), w, both=True, pole=(0, 1), fix=mid)
    teeth(L[0], 0); teeth(L[0], 1); teeth(L[1], 0, 1, 3, 2); teeth(L[1], 1, 1, 3, 2)
    for nm, f in fins.items():
        flk = nm[:3] == 'flu'
        f.mesh(L[0], [0, .03, .08, .15, .23, .32, .41, .50, .59, .68, .77, .85, .915, .96, .988, 1], (0, .03, .11, .26, .46, .68, .87, 1), wf if not flk else wb0(bend))
        f.mesh(L[1], [0, .08, .22, .40, .58, .76, .92, 1], (0, .10, .42, .8, 1), wf if not flk else wb0(bend), sink=.25)
        f.mesh(L[2], [0, .3, .7, 1], (0, .35, 1), wf if not flk else wb0(bend), sink=.6)
    ey_y = float(I.c[1])
    move = beat(K, org, .62, .060, .27, 2.6,
                extra=(f'float g = sin(t * .31 - 1.) * .5 + sin(t * .62 - s * 2.6 + .6) * .5; p.y += g * sway.g * 1.5 * mix(.6, 1.1, k); p.z -= (g * .5 + .3) * sway.g * .9; '
                       f'p.y -= sway.b * (.30 + .30 * sin(t * .23) + 1.2 * max(0., k - .8)); '
                       f'float e = pow(max(0., sin(t * .23 + 2.)), 14.); p.y += ({ey_y:.3f} - p.y) * sway.a * e; p.x += sign(p.x) * sway.a * e * .07;'))
    info = dict(common='The Bloop', latin='unknown to science', length=60., speed=2.4, move=move)
    lipm = (b.lips(np.array([.002]), 0)[0] + b.lips(np.array([.002]), 1)[0]) / 2
    e0 = I.c + I.n * .16
    an_ = [('eye_l', e0), ('eye_r', e0 * FLIP), ('mouth', lipm * [0, 1, 1])]
    return finish('leviathan', [(f'leviathan_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(1024, 1024), osize=(256, 256), anchors=an_, info=info)


# ------------------------------------------------------------------ bottlenose dolphin (Tursiops truncatus), 2.6 m
def dolphin(path):
    """COLOR_0: R = swim bend (0 at the head .. 1 at the flukes), G = flippers (0 root .. 1 tip)."""
    K, at, org = 2.6, Atlas(1024, 512), .5
    CS = .1165
    b = Jawed(at, (0, 0, 1024, 312), K, end=.985, nose=(0, -.0010), org=org,
              top=[(.0022, .0072), (.007, .0104), (.016, .0126), (.030, .0145), (.0375, .0168), (.0430, .0268), (.052, .0382), (.064, .0470), (.082, .0555), (.105, .0622), (.130, .0665), (.145, .0682), (.17, .0735), (.22, .0828), (.30, .0922), (.38, .0962), (.45, .0955), (.52, .0895), (.60, .0775), (.68, .0632), (.76, .0492), (.83, .0385), (.89, .0305), (.935, .0235), (.965, .0125), (.985, .0050)],
              bot=[(.0022, -.0084), (.007, -.0124), (.016, -.0156), (.034, -.0186), (.052, -.0232), (.072, -.0312), (.10, -.0430), (.13, -.0545), (.17, -.0672), (.22, -.0785), (.30, -.0885), (.37, -.0912), (.45, -.0868), (.52, -.0768), (.60, -.0628), (.68, -.0502), (.76, -.0402), (.83, -.0328), (.89, -.0268), (.935, -.0208), (.965, -.0112), (.985, -.0045)],
              wid=[(.0022, .0078), (.007, .0122), (.016, .0158), (.030, .0184), (.0400, .0205), (.050, .0282), (.062, .0372), (.080, .0470), (.105, .0565), (.135, .0650), (.17, .0728), (.22, .0815), (.29, .0888), (.37, .0912), (.44, .0868), (.52, .0755), (.60, .0600), (.68, .0445), (.76, .0312), (.83, .0218), (.89, .0155), (.935, .0110), (.965, .0072), (.985, .0040)],
              mid=[(0, .46), (.05, .42), (.10, .42), (.25, .47), (.6, .5), (.985, .5)], kt=[(0, .85), (.035, .85), (.06, .90), (.13, .95), (.35, 1.), (.7, 1.15), (.9, 1.35), (.985, 1.)], kb=[(0, .85), (.06, .85), (.15, .92), (.35, .98), (.7, 1.15), (.9, 1.35), (.985, 1.)],
              dens=[(0, 2.4), (.14, 2.3), (.24, 1.2), (.985, .85)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    # a closed mouth that turns up at the corner; the crease between beak and melon
    line = [(0, -.0010), (.020, -.0042), (.045, -.0098), (.070, -.0152), (.090, -.0172), (.106, -.0156), (CS, -.0120), (.13, -.0100), (.2, -.008), (.985, 0)]
    zero = lambda P: np.zeros(P.shape)
    b.open_mouth(line, CS, zero, zero, lip=.0085, depth=.85)
    d = b.gape_d / K
    on = ss(CS + .003, CS - .004, s)
    es, ey, er = .1385, -.0128, .0060
    re = np.hypot((s - es) / 1.25, y - ey) / er
    D = .0014 * bell(d - .0040, .0034) * on + .0010 * bell(d + .0034, .0028) * on
    D += -.0022 * bell(s - .0390 - .010 * np.clip(1 - b.h, 0, 1) ** 1.5, .0032) * ss(.30, .62, b.h)
    D += .0014 * bell(np.hypot((s - es) / 1.6, y - ey - .0052), .0050) - .0010 * bell(re, 1.1) + .0007 * bell(np.hypot((s - es) / 1.7, y - ey + .0055), .0040)
    D += .0030 * bell(np.hypot((s - .205) / 1.5, y + .040), .022)                                # shoulder
    b.lift(K * D)
    bs = np.hypot((s - .1335 - 42 * x * x) / .0022, x / .0098)                                   # blowhole: a crescent, horns forward
    b.lift(K * (.0016 * bell(np.hypot((s - .1325) / .012, x / .017), 1.) * (y > 0)))
    b.finish_shape(3)
    hole = (1 - ss(.65, 1.15, bs)) * (y > 0)
    P = b.P
    n, n2, g = fbm3(P * 2.6, 4, 3), fbm3(P * [16, 16, 7], 3, 5), fbm3(P * 90, 2, 6)
    ear = bell(np.hypot(s - .162, y + .0135), .0009)
    rk = np.zeros(s.shape, F)
    rnd = np.random.default_rng(12)
    for i in range(9):                                                                           # rake marks from the teeth of others
        cz, cy, L_, a = rnd.uniform(-.75, .70), rnd.uniform(-.06, .19), rnd.uniform(.06, .16), rnd.normal(.3, .5)
        for j in range(rnd.integers(3, 6)):
            dx, dy = P[..., 2] - cz + .0115 * j * np.sin(a), P[..., 1] - cy - .0115 * j * np.cos(a)
            t, q = dx * np.cos(a) + dy * np.sin(a), -dx * np.sin(a) + dy * np.cos(a) - 1.2 * dx * dx
            rk = np.maximum(rk, bell(q, .0016) * ss(L_, L_ * .5, np.abs(t)) * rnd.uniform(.4, 1.))
    b.carve(-.0050 * hole - .0004 * rk + .0007 * (n2 - .5) - .0012 * ear + .00025 * (g - .5))
    # colour: dark cape, grey flanks, a pale belly that reaches up the throat; soft stripes at eye and flipper
    cape = pw([(0, .010), (.05, .024), (.10, .030), (.16, .033), (.25, .034), (.35, .038), (.45, .046), (.55, .046), (.70, .026), (.85, .012), (.985, .004)], s) + .010 * (n - .5)
    bel = pw([(0, -.0060), (.05, -.0150), (.10, -.0225), (.14, -.0330), (.20, -.0600), (.30, -.0580), (.42, -.0490), (.55, -.0415), (.68, -.0340), (.80, -.0310), (.985, -.034)], s) + .012 * (n - .5)
    c = pwc([(0, '#c4beb7'), (1, '#d8d3cc')], n)
    c = mix(c, pwc([(0, '#747a80'), (1, '#868b90')], n), ss(-.018, .014, y - bel))
    c = mix(c, pwc([(0, '#3b4147'), (1, '#4b5157')], n), ss(-.015, .014, y - cape))
    c = mix(c, '#666c72', bell((y - cape + .004 + .4 * (s - .56)) / 1., .010) * ss(.42, .56, s) * ss(.80, .66, s) * .5)      # the pale sweep behind the fin
    c = mix(c, '#4d5359', bell(y - ey + .0005 - .035 * (s - es), .0042) * ss(.045, .09, s) * ss(.150, .125, s) * .60)            # beak to eye
    c = mix(c, '#565c62', bell(y - pw([(.14, -.0140), (.205, -.0430)], s), .0062) * ss(.140, .150, s) * ss(.215, .195, s) * .5)   # eye to flipper
    c = mix(c, '#41464d', bell(re - .4, .9) * .55)
    c = mix(c, '#c9b9b3', bell(d - .0022, .0022) * on * .35)
    c = c * (1 + .13 * (n2 - .5) + .05 * (g - .5))[..., None]
    c = mix(c, c * 1.18 + .05, rk * .55); c = mix(c, c * .45, ear * .7)
    c = mix(c, '#2f3237', np.clip(1 - np.abs(b.gape_d) / .0030, 0, 1) * on * .85); c = mix(c, '#14161a', hole * .95)
    c = mix(c, c * .62, bell(s - .0390 - .010 * np.clip(1 - b.h, 0, 1) ** 1.5, .0026) * ss(.35, .62, b.h) * .5)
    b.put(c, 1, .40 + .08 * (n2 - .5), 0, 1 - .35 * bell(re - .9, .5) - .30 * hole - .4 * np.clip(1 - np.abs(b.gape_d) / .006, 0, 1) * on)

    scl = lambda rows: [(r,) + tuple(K * q for q in v) for r, *v in rows]
    fins = {}
    fins['dors'] = Fin(at, 'dors', (0, 320, 248, 184), b, scl([(0, -.040, -.026), (.12, -.004, .001), (.35, .036, .0310), (.58, .066, .0610), (.78, .0910, .0835), (.91, .1120, .0950), (.97, .1240, .0985), (1, .1340, .0990)]),
                       scl([(0, .124, -.030), (.12, .1290, -.006), (.22, .1260, .0060), (.35, .1185, .0270), (.58, .1130, .0560), (.78, .1175, .0785), (.91, .1255, .0920), (.97, .1310, .0970), (1, .1345, .0992)]),
                       scl([(0, .0150), (.15, .0110), (.4, .0070), (.8, .0030), (1, .0006)]), o=K * np.array([0, .0925, org - .4350]), S=(0, 1, 0), face=(1, 0, 0), fil=K * .016, sink=.003)
    fS = unit(np.array([.70, -.62, -.30]))
    fl = (scl([(0, -.008, -.022), (.12, .0000, .0000), (.32, .0030, .0340), (.55, .0140, .0790), (.76, .0350, .1130), (.89, .0530, .1300), (.96, .0660, .1370), (1, .0780, .1395)]),
          scl([(0, .0500, -.022), (.12, .0560, .0000), (.32, .0660, .0280), (.55, .0690, .0690), (.76, .0735, .1060), (.89, .0790, .1270), (.96, .0815, .1355), (1, .0790, .1397)]), scl([(0, .0105), (.12, .0095), (.4, .0062), (.8, .0030), (1, .0006)]))
    for nm, rect, f in (('flip_t', (256, 320, 248, 88), 1), ('flip_b', (256, 416, 248, 88), -1)):
        fins[nm] = Fin(at, nm, rect, b, *fl, o=K * np.array([.0560, -.0420, org - .2050]), S=fS, C=(0, .06, -1), face=(0, f, 0), bow=lambda r, c: K * (.010 * r ** 2 - .003 * np.sin(np.pi * c) * r), fil=K * .0095, prof=(.5, .95), sink=.003)
    fk = (scl([(0, -.014, -.004), (.08, -.004, .003), (.25, .0100, .0290), (.5, .0270, .0640), (.74, .0460, .0960), (.89, .0610, .1130), (.96, .0720, .1190), (1, .0830, .1210)]),
          scl([(0, .0450, -.004), (.05, .0500, .000), (.12, .0630, .0080), (.22, .0715, .0230), (.40, .0735, .0490), (.6, .0730, .0760), (.8, .0755, .1010), (.92, .0800, .1140), (.97, .0830, .1190), (1, .0838, .1212)]), scl([(0, .0120), (.1, .0090), (.3, .0056), (.7, .0026), (1, .0005)]))
    for nm, rect, f in (('fluke_t', (512, 320, 232, 88), 1), ('fluke_b', (512, 416, 232, 88), -1)):
        fins[nm] = Fin(at, nm, rect, b, *fk, o=K * np.array([0, .0006, org - .9180]), S=(1, 0, 0), face=(0, f, 0), bow=lambda r, c: K * (.006 * r ** 2 - .002 * np.sin(np.pi * c) * r), fil=K * .0075, prof=(.5, .95), sink=.003)
    for nm, f in fins.items():
        n, g = fbm3(f.P * 5, 4, 7), fbm3(f.P * 70, 2, 8)
        c = pwc([(0, '#3f454b'), (1, '#565c62')], n) if nm != 'fluke_b' else pwc([(0, '#7a8085'), (1, '#94999c')], n)
        if nm == 'fluke_b':
            c = mix(c, '#4f555b', np.clip(ss(.022, .004, f.te / K) + ss(.014, .003, f.le / K), 0, 1) * .85)
        if nm == 'flip_b':
            c = mix(c, '#8a8f93', ss(.5, .1, f.u) * .5)
        q = strokes(f.u * .36, f.v * .16, 6, 7 + len(nm) + ord(nm[-1]), (.05, .34, .02, .14), (.03, .09), (.0008, .0014), 1.2, .5, .2)
        c = mix(c, c * 1.2 + .05, q * .5)
        f.carve(.0004 * (n - .5) - .0003 * q)
        f.put(mix(b.skin(f.P, 5), c, ss(-.004 if nm == 'flip_t' else 0, .012, f.root / K)) * (1 + .06 * (g - .5))[..., None], 1, .42, 0, 1 - .18 * np.exp(-f.root / (K * .010)))

    u0 = b.u_of_s(np.array([es])); v0 = b.v_at(np.array([es]), np.array([ey]))
    p0, n0 = b.point(u0, v0, 0, 0)
    I = Eye(at, 'eye', (752, 320, 112, 112), (752, 440, 264, 48), b, p0[0], unit(n0[0] + [.25, -.08, .15]), K * er, bulge=.50, lid=(1.70, .17), open_=.66, lift=-.10)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = fbm(np.cos(an) * 9 + rr, np.sin(an) * 9 + 5, 3, 4)
    pup = np.hypot(I.X / .46, (I.Y + .16 * np.cos(I.X * 3.0)) / .24)
    c = pwc([(0, '#4b3826'), (.5, '#33281f'), (1, '#1c1a19')], np.clip(rr + .3 * (f1 - .5), 0, 1)) * (.7 + .6 * f1)[..., None]
    c = mix(mix(c, '#050506', 1 - ss(.88, 1.10, pup)), '#5a5250', ss(.78, .95, rr) * .6)
    I.ball.put(c, 1, .07, 0)
    a, v = I.lid.u * 2 * np.pi, I.lid.v
    fd = np.sin(2 * np.pi * (v * 2.2 + .3 * fbm(np.cos(a) * 3 + 3, np.sin(a) * 3 + v, 3, 8))) * ss(.08, .25, v) * ss(1., .7, v)
    I.lid.carve(.0006 * fd)
    I.lid.put(mix(b.skin(I.lid.P, 4), '#2b2d31', ss(.40, .05, v) * .85) * (1 + .12 * fd)[..., None], 1, .34, 0, 1 - .3 * ss(.3, 0, v))

    S_ = lambda P: org - P[:, 2] / K
    bend = lambda P: np.clip((S_(P) - .25) / .75, 0, 1) ** 2
    wb = lambda P, u, v: (bend(P), 0, 0)
    wf = lambda P, u, v: (bend(P), np.clip(u, 0, 1) ** 1.4, 0)
    wl = lambda P, u, v: (0, 0, 0)
    L = [Mesh() for _ in range(3)]
    S0 = [0, .0010, .0040, .0095, .018, .028, .0350, .0385, .0425, .050, .061, .075, .090, .105, .1185, .132, .148, .170, .198, .232, .270, .312, .356, .402, .450, .498, .546, .594, .642, .690, .736, .780, .820, .856, .888, .916, .940, .962, .984]
    S1 = [0, .004, .015, .030, .039, .046, .062, .085, .1165, .15, .20, .27, .35, .43, .51, .59, .67, .75, .82, .88, .93, .965, .984]
    S2 = [0, .010, .035, .048, .085, .1165, .19, .32, .46, .60, .74, .87, .95, .984]
    b.mesh(L[0], b.u_of_s(np.array(S0)), ([0, .06, .16, .29, .43, .58, .73, .88, 1], [0, .10, .25, .43, .63, .84, 1]), wb, both=True, seam=True, sig=(2, 2), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array(S1)), ([0, .12, .37, .65, .88, 1], [0, .25, .55, .82, 1]), wb, both=True, seam=True, sig=(12, 14), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array(S2)), ([0, .5, 1], [0, .45, 1]), wb, both=True, seam=True, sig=(22, 20), pole=(1, 0))
    for nm, f in fins.items():
        w = wf if nm[:3] == 'fli' else wb
        f.mesh(L[0], [0, .04, .10, .19, .30, .42, .55, .68, .80, .89, .95, .985, 1], (0, .035, .13, .32, .58, .82, 1), w)
        f.mesh(L[1], [0, .12, .34, .60, .82, .95, 1], (0, .13, .48, 1), w, sink=.010)
        f.mesh(L[2], [0, .45, .85, 1], (0, .35, 1), w, sink=.03)
    I.mesh(L[0], 16, rings=(.5, 1.0), lids=(0, .12, .32, .62, 1), w=wl); I.mesh(L[1], 7, (1.,), None, wl)
    info = dict(common='Common bottlenose dolphin', latin='Tursiops truncatus', length=2.6, speed=2.2,
                move=beat(K, org, 5.6, .085, .22, 3.4, extra='p.y += (sin(f + 1.2) * .5 - .25) * sway.g * .06 * k; p.z -= sway.g * sway.g * .03 * k;'))
    return finish('dolphin', [(f'dolphin_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(1024, 512), osize=(256, 128), info=info)


# ------------------------------------------------------------------ humpback whale (Megaptera novaeangliae), 13 m
def humpback(path):
    """COLOR_0: R = swim bend (0 at the head .. 1 at the flukes), G = flippers (0 root .. 1 tip)."""
    K, at, org = 13., Atlas(1024, 1024), .5
    CS = .2150
    b = Jawed(at, (0, 0, 1024, 440), K, end=.985, nose=(0, -.0015), org=org,
              top=[(.0025, .0060), (.010, .0105), (.030, .0165), (.06, .0225), (.10, .0305), (.14, .0400), (.18, .0510), (.22, .0605), (.26, .0690), (.32, .0800), (.40, .0875), (.48, .0880), (.55, .0830), (.62, .0745), (.70, .0590), (.78, .0445), (.85, .0345), (.90, .0285), (.94, .0215), (.968, .0120), (.985, .0050)],
              bot=[(.0025, -.0120), (.010, -.0250), (.028, -.0410), (.055, -.0545), (.10, -.0680), (.15, -.0785), (.20, -.0870), (.26, -.0950), (.33, -.0995), (.40, -.0975), (.48, -.0885), (.55, -.0755), (.62, -.0610), (.70, -.0465), (.78, -.0350), (.85, -.0275), (.90, -.0225), (.94, -.0170), (.968, -.0100), (.985, -.0045)],
              wid=[(.0025, .0120), (.010, .0240), (.028, .0405), (.055, .0560), (.10, .0705), (.15, .0810), (.20, .0885), (.26, .0960), (.33, .1005), (.40, .0980), (.48, .0875), (.55, .0735), (.62, .0580), (.70, .0430), (.78, .0305), (.85, .0215), (.90, .0162), (.94, .0118), (.968, .0076), (.985, .0040)],
              mid=[(0, .52), (.05, .50), (.12, .46), (.25, .46), (.6, .5), (.985, .5)], kt=[(0, .80), (.10, .85), (.22, .95), (.40, 1.05), (.65, 1.12), (.85, 1.3), (.985, 1.)], kb=[(0, .80), (.10, .82), (.30, .90), (.6, 1.), (.85, 1.25), (.985, 1.)],
              dens=[(0, 1.6), (.24, 1.45), (.36, 1.), (.985, .85)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    line = [(0, -.0030), (.03, -.0040), (.07, -.0060), (.11, -.0095), (.145, -.0150), (.175, -.0225), (.200, -.0330), (CS, -.0420), (.24, -.0520), (.30, -.0560), (.985, -.01)]
    ln = lambda S: pw(line, S)

    def upper(P):
        """The upper jaw is a flat, narrow wedge that sits inside the lips of the lower one."""
        S, Y = org - P[..., 2] / K, P[..., 1] / K
        k = ss(CS + .012, CS - .055, S) * ss(0, .02, S) * np.exp(-np.maximum(Y - ln(S), 0) / .030)
        return np.stack([-P[..., 0] * .150 * k, .0010 * K * k, 0 * S], -1)

    def lower(P):
        S, Y = org - P[..., 2] / K, P[..., 1] / K
        k = ss(CS + .004, CS - .070, S) * ss(.0, .05, S) * np.exp(-np.maximum(ln(S) - Y, 0) / .012)
        return np.stack([P[..., 0] * .030 * k, .0052 * K * k, 0 * S], -1)
    b.open_mouth(line, CS, upper, lower, lip=.080, depth=.8)
    d = b.gape_d / K
    on = ss(CS + .006, CS - .008, s)
    es, ey, er = .2230, -.0265, .0046
    re = np.hypot((s - es) / 1.3, y - ey) / er
    D = .0024 * bell(d - .0080, .0070) * on - .0016 * bell(re, 1.5) + .0022 * bell(np.hypot((s - es) / 2.0, y - ey - .0085), .0070) + .0016 * bell(np.hypot((s - es) / 2., y - ey + .0085), .0060)
    D += .0062 * bell(np.hypot((s - .196) / .020, x / .0200), 1.) * (y > 0) - .0030 * bell(np.hypot((s - .222) / .012, x / .014), 1.) * (y > 0)      # splash guard
    D += .0045 * bell(np.hypot((s - .018) / .020, (y + .032) / .014), 1.) * ss(.03, .0, x)       # knob of the chin
    D += .0030 * bell(np.hypot((s - .305) / 1.6, y + .052), .030)
    kn = np.zeros(s.shape, F)
    rnd = np.random.default_rng(4)
    for q in np.arange(.715, .925, .0205):
        kn = np.maximum(kn, rnd.uniform(.5, 1.) * bell(s - q - rnd.normal(0, .002), .0062))
    b.lift(K * D)
    V = np.zeros(b.P0.shape, F)
    V[..., 1] = K * (.0050 * kn * bell(x, .0060) + .0060 * bell(s - .628, .040) * bell(x, .012)) * (y > 0)
    b.Vs = tuple(q + V for q in b.Vs); b._upd()
    b.finish_shape(3)

    # throat pleats: broad, from the chin to the navel
    _, _, Lg = b.section(b.s[0])
    arc = (1 - b.v) * Lg[-1][None] * K
    wob = (.34 * (fbm(b.s * 9, arc * .5, 3, 7) - .5) + .05 * (fbm(b.s * 60, arc * 1.5, 2, 8) - .5)) * ss(.0, .6, arc)
    ph = (arc + wob) / .205
    lim = pw([(0, 0), (.015, .35), (.05, 1.02), (.12, 1.42), (.20, 1.72), (.28, 1.95), (.40, 1.55), (.52, .95), (.60, .10)], s) + .20 * (np.mod(np.floor(ph) * .618, 1) - .5)
    fold = ss(lim + .06, lim - .20, arc) * ss(.012, .030, s) * ss(.600, .52, s + .06 * (np.mod(np.floor(ph) * .382, 1) - .5))
    gr = np.abs(np.mod(ph, 1) - .5) * 2
    groove = ss(.66, 1., gr)
    P = b.P0
    n1, n2, n3 = fbm3(P / 2.4, 4, 3), fbm3(P / .5, 4, 4), fbm3(P / .11, 2, 6)
    sc = strokes(P[..., 2], P[..., 1], 26, 31, (-5.5, 5.5, -.9, .95), (.3, 1.3), (.009, .018), 0., .5, .3) * np.clip(1.6 * fbm3(P / .3, 2, 33) - .25, 0, 1) * ss(.012, .035, x)
    # flakes and barnacles: chin, lips, here and there on the body
    grow = np.clip(1.25 * bell(np.hypot((s - .016) / .026, (y + .030) / .020), 1.) + .8 * bell(d - .012, .006) * on * ss(.45, .6, n2) + .8 * ss(.66, .76, n1) * ss(.55, .7, n2), 0, 1)
    dc, rc = cells3(P / .072, 11, .9)
    barn = grow * (1 - ss(.24, .50, dc)) * (rc > .30)
    b.carve(fold * (.012 * (1 - gr ** 2.4) - .030 * groove) + .010 * (n2 - .5) + .004 * (n3 - .5) - .006 * sc + .014 * barn)
    nost = np.hypot((s - .2085) / .0095, (x - .0040 - .32 * (s - .200)) / .00105) * (1 + 9 * (y < 0))
    hole = 1 - ss(.55, 1.15, nost)
    b.carve(-.05 * hole + .012 * bell(np.maximum(nost - 1.1, 0), .9) * (nost > 1))

    def dark(P):
        a, c, e = fbm3(P / 2.4, 4, 3), fbm3(P / .5, 4, 4), fbm3(P / .11, 2, 6)
        q = pwc([(0, '#1c2024'), (.5, '#2b3035'), (1, '#42474b')], np.clip(a + .35 * (c - .5), 0, 1))
        return q * (1 + .22 * (e - .5))[..., None], a, c, e
    c, *_ = dark(P)
    low = pw([(0, -.030), (.05, -.040), (.12, -.052), (.20, -.062), (.30, -.066), (.42, -.066), (.55, -.058), (.65, -.046), (.985, -.030)], s)
    wh = ss(-.004, -.016, y - low + .046 * (n1 - .5) + .020 * (n2 - .5)) * ss(.72, .58, s + .10 * (n1 - .5))
    wh = np.maximum(wh, ss(.62, .70, fbm3(P / 1.1, 4, 41)) * ss(-.02, -.05, y) * ss(.75, .55, s) * .9)
    w = mix('#c9c8c2', '#e4e3dd', n2) * (1 + .10 * (n3 - .5))[..., None]
    w = mix(w, '#6c6f70', groove * fold * .85)
    c = mix(c, w, np.clip(wh, 0, 1) * (1 - .55 * groove * fold))
    c = mix(c, c * .66, fold * groove * .7)
    c = mix(c, '#8f9699', sc * .42); c = mix(c, '#8d8a7c', grow * .35); c = mix(c, '#d6d2c2', barn * .85)
    c = mix(c, '#0c0d0f', hole * .95)
    c = mix(c, '#191b1e', np.clip(1 - np.abs(b.gape_d) / .040, 0, 1) * on * .9)
    c = mix(c, c * .55, bell(re - .7, .9) * .6); c = mix(c, '#07080a', 1 - ss(.7, 1.1, re))
    b.put(c, 1, .52 + .10 * (n2 - .5), 0, 1 - .40 * fold * groove - .5 * np.clip(1 - np.abs(b.gape_d) / .07, 0, 1) * on - .3 * hole - .15 * ss(-.2, -1, b.N0[..., 1]))

    # fins ------------------------------------------------------------------------------------------------------------
    scl = lambda rows: [(r,) + tuple(K * q for q in v) for r, *v in rows]
    kr = np.array([.145, .235, .325, .410, .500, .590, .680, .765, .845, .915])
    ka = np.array([.0092, .0055, .0062, .0088, .0060, .0062, .0056, .0056, .0048, .0040])
    g = np.linspace(0, 1, 121)
    knob = sum(a * bell(g - q, .0205) for q, a in zip(kr, ka))
    le = [(q, float(pw([(0, -.012), (.08, .000), (.25, .0040), (.45, .0120), (.65, .0265), (.82, .0445), (.92, .0580), (.97, .0690), (1, .0820)], q) - k + .0030 * ss(.1, .2, q)), float(pw([(0, -.028), (.08, 0), (.25, .058), (.45, .128), (.65, .198), (.82, .2570), (.92, .2900), (.97, .3035), (1, .3080)], q))) for q, k in zip(g, knob)]
    te = [(q, float(pw([(0, .064), (.08, .0720), (.25, .0810), (.45, .0820), (.65, .0850), (.82, .0900), (.92, .0925), (.97, .0910), (1, .0832)], q) + .0016 * (vnoise(np.array(q * 18.), np.array(3.), 5) - .5)), float(pw([(0, -.028), (.08, 0), (.25, .054), (.45, .120), (.65, .190), (.82, .2500), (.92, .2850), (.97, .3010), (1, .3083)], q))) for q in g]
    th = scl([(0, .0170), (.08, .0155), (.3, .0105), (.6, .0070), (.88, .0040), (.97, .0024), (1, .0008)])
    fins = {}
    for nm, rect, f in (('flip_t', (0, 448, 560, 136), 1), ('flip_b', (0, 592, 560, 136), -1)):
        fins[nm] = Fin(at, nm, rect, b, scl(le), scl(te), th, o=K * np.array([.0740, -.0520, org - .2980]), S=(.86, -.40, -.34), C=(0, .10, -1), face=(0, f, 0),
                       bow=lambda r, c: K * (.030 * r ** 2 - .034 * r ** 4 - .006 * np.sin(np.pi * c) * r), fil=K * .0130, prof=(.5, .9), sink=.02)
    ser = lambda r: (.0026 * np.abs(np.mod(r * 17 + .6 * vnoise(r * 9, r * 0, 5), 1) - .5) * 2 + .0030 * (vnoise(r * 24, r * 0, 6) - .5)) * ss(.10, .2, r) * ss(1., .95, r)
    fk = ([(q, float(pw([(0, -.014), (.07, -.0040), (.22, .0095), (.45, .0270), (.68, .0440), (.86, .0600), (.95, .0740), (1, .0890)], q)), float(pw([(0, -.004), (.07, .003), (.22, .036), (.45, .084), (.68, .126), (.86, .155), (.95, .1655), (1, .1680)], q))) for q in g],
          [(q, float(pw([(0, .050), (.04, .0560), (.10, .0740), (.20, .0830), (.40, .0800), (.60, .0790), (.80, .0815), (.92, .0875), (.97, .0905), (1, .0898)], q) - ser(np.array(q))), float(pw([(0, -.004), (.04, .000), (.10, .008), (.20, .026), (.40, .066), (.60, .106), (.80, .1400), (.92, .1590), (.97, .1658), (1, .1682)], q))) for q in g])
    for nm, rect, f in (('fluke_t', (0, 736, 408, 148), 1), ('fluke_b', (416, 736, 408, 148), -1)):
        fins[nm] = Fin(at, nm, rect, b, scl(fk[0]), scl(fk[1]), scl([(0, .0125), (.1, .0095), (.3, .0060), (.7, .0028), (1, .0005)]), o=K * np.array([0, .0004, org - .9150]), S=(1, 0, 0), face=(0, f, 0),
                       bow=lambda r, c: K * (.010 * r ** 2 - .003 * np.sin(np.pi * c) * r), fil=K * .0085, prof=(.5, .95), sink=.02)
    fins['dors'] = Fin(at, 'dors', (568, 448, 176, 104), b, scl([(0, -.034, -.016), (.15, -.006, .0010), (.45, .0230, .0080), (.75, .0450, .0162), (.92, .0590, .0204), (1, .0690, .0212)]), scl([(0, .060, -.018), (.15, .0710, -.0030), (.45, .0690, .0062), (.75, .0680, .0140), (.92, .0695, .0194), (1, .0694, .0214)]),
                       scl([(0, .0100), (.2, .0078), (.6, .0044), (1, .0008)]), o=K * np.array([0, .0800, org - .6150]), S=(0, 1, 0), face=(1, 0, 0), fil=K * .011, sink=.02)
    for nm, f in fins.items():
        c, n1, n2, n3 = dark(f.P)
        rag = .5 * (n1 - .5) + .30 * (n2 - .5)
        if nm in ('flip_b', 'flip_t'):
            w = mix('#d2d2cd', '#eceae4', n2) * (1 + .08 * (n3 - .5))[..., None]
            k = (ss(.10, .22, f.u + .35 * rag) * ss(.0010, .0070, f.le / K + .012 * rag)) if nm == 'flip_b' else ss(.52, .72, fbm3(f.P / .9, 4, 45) + .30 * (f.u - .35) + .20 * ss(.4, .9, f.v)) * .92
            c = mix(c, w, np.clip(k, 0, 1))
        elif nm == 'fluke_b':
            w = mix('#d6d6d1', '#efeee8', n2)
            k = ss(.006, .020, f.te / K + .030 * rag) * ss(.004, .016, f.le / K + .024 * rag) * ss(.03, .12, f.u + .2 * rag)
            c = mix(c, w, np.clip(k, 0, 1))
        q = strokes(f.u * 4., f.v * 1.0, 14, 17 + len(nm) + ord(nm[-1]), (.3, 3.9, .05, .95), (.3, 1.4), (.008, .016), 1.1, .7, .2)
        c = mix(c, '#7c8184' if nm[-1] == 'b' else '#a7adaf', q * .5)
        gr_ = np.clip(ss(.0085, .001, f.le / K) * ss(.08, .16, f.u) * ss(.40, .62, n2 + .2) * (nm[:3] == 'fli') + ss(.90, .97, f.u) * ss(.02, 0, np.minimum(f.te, f.le) / K) * (nm != 'dors') * .8, 0, 1)
        dc, rc = cells3(f.P / .072, 13, .9)
        bn = gr_ * (1 - ss(.24, .50, dc)) * (rc > .3)
        c = mix(mix(c, '#8d8a7c', gr_ * .35), '#d6d2c2', bn * .85)
        f.carve(.006 * (n2 - .5) + .012 * bn - .004 * q)
        f.put(mix(b.skin(f.P, 5), c, ss(0, .014, f.root / K)), 1, .52, 0, 1 - .2 * np.exp(-f.root / (K * .008)))

    # eye and knobs -----------------------------------------------------------------------------------------------------------
    p0, n0 = b.point(b.u_of_s(np.array([es])), b.v_at(np.array([es]), np.array([ey])), 0, 0 if ey > ln(es) else 1)
    I = Eye(at, 'eye', (752, 448, 104, 104), (864, 448, 160, 40), b, p0[0], unit(n0[0] + [.35, -.05, .15]), K * er, bulge=.46, lid=(1.80, .20), open_=.68, lift=-.05)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = fbm(np.cos(an) * 9 + rr, np.sin(an) * 9 + 5, 3, 4)
    pup = np.hypot(I.X / .44, (I.Y + .10 * np.cos(I.X * 3.0)) / .22)
    c = pwc([(0, '#5a4630'), (.5, '#3c3128'), (1, '#1d1b1b')], np.clip(rr + .3 * (f1 - .5), 0, 1)) * (.7 + .6 * f1)[..., None]
    c = mix(mix(c, '#050506', 1 - ss(.88, 1.10, pup)), '#8c8783', ss(.72, .86, rr) * .8) * (1 - .5 * ss(.88, 1.1, rr))[..., None]
    I.ball.put(c, 1, .07, 0)
    a, v = I.lid.u * 2 * np.pi, I.lid.v
    fd = np.sin(2 * np.pi * (v * 2.6 + .5 * fbm(np.cos(a) * 4 + 3, np.sin(a) * 4 + v, 3, 8))) * ss(.08, .25, v) * ss(1., .7, v)
    I.lid.carve(.0045 * fd)
    I.lid.put(mix(b.skin(I.lid.P, 4), '#15171a', ss(.40, .05, v) * .8) * (1 + .28 * fd)[..., None], 1, .44, 0, 1 - .3 * ss(.3, 0, v))
    at.rect['knob'] = (864, 496, 72, 72)
    ku, kv = at.grid('knob')
    q = np.hypot(ku - .5, kv - .5) * 2
    n = fbm(ku * 6, kv * 6, 3, 5)
    c = mix(mix('#24282c', '#33383c', n), '#575c5f', ss(.75, .1, q) * .55)
    dc = cells(ku * 7, kv * 7, 4, .8)[0]
    c = mix(c, '#c9c5b6', (1 - ss(.2, .42, dc)) * ss(.62, .3, q) * ss(.5, .6, n) * .8)
    at.put('knob', c, 1., .74, 0., 1 - .25 * ss(.6, 1, q), nhi=np.dstack([ku * 0, ku * 0, ku * 0 + 1])); at.flat = ['knob']
    KP, KN, KR = [], [], []
    rnd = np.random.default_rng(9)

    def put(S, Y, part, r):
        P, N = b.point(b.u_of_s(np.array([S])), b.v_at(np.array([S]), np.array([Y])), 0, part)
        KP.append(P[0]); KN.append(N[0]); KR.append(r)
    for q in np.arange(.016, .178, .0165):                                # along the rim of the upper jaw
        put(q + rnd.normal(0, .0015), ln(q) + .0115 + .010 * q + rnd.normal(0, .0009), 0, rnd.uniform(.060, .082))
    for q in np.arange(.030, .150, .0240):                                # a second row further in
        put(q + rnd.normal(0, .002), ln(q) * .3 + b.top(q) * .72, 0, rnd.uniform(.045, .060))
    for q in np.arange(.012, .165, .0185):                                # below the lower lip
        put(q + rnd.normal(0, .002), ln(q) - .0165 - .004 * (rnd.random() < .5), 1, rnd.uniform(.055, .078))
    for S, Y in ((.0065, -.0205), (.0115, -.0290), (.0230, -.0360)):
        put(S, Y, 1, rnd.uniform(.060, .085))
    KP, KN, KR = np.array(KP), np.array(KN), np.array(KR)
    MS = np.arange(.024, .165, .0200)
    MP, MN = b.point(b.u_of_s(MS), 0 * MS, 0, 0)
    MP[:, 0] = 0; MN[:, 0] = 0

    S_ = lambda P: org - P[:, 2] / K
    bend = lambda P: np.clip((S_(P) - .27) / .73, 0, 1) ** 2
    wb, wl = (lambda P, u, v: (bend(P), 0, 0)), (lambda P, u, v: (0, 0, 0))
    wf = lambda P, u, v: (bend(P), np.clip(u, 0, 1) ** 1.4, 0)
    L = [Mesh() for _ in range(3)]
    S0 = [0, .0012, .0045, .010, .018, .029, .043, .060, .079, .098, .117, .136, .154, .171, .185, .198, .210, .2225, .236, .252, .270, .290, .313, .338, .364, .392, .420, .449, .478, .507, .536, .565, .594, .622, .650, .678] + list(np.arange(.704, .93, .01025)) + [.938, .950, .962, .974, .984]
    S1 = [0, .004, .014, .032, .06, .095, .13, .165, .195, .215, .24, .28, .33, .385, .44, .50, .56, .615, .665, .72, .775, .83, .88, .925, .96, .984]
    S2 = [0, .010, .035, .085, .15, .215, .28, .36, .45, .55, .65, .76, .86, .94, .984]
    b.mesh(L[0], b.u_of_s(np.array(S0)), ([0, .05, .14, .26, .40, .55, .70, .84, .94, 1], [0, .06, .17, .30, .44, .58, .72, .86, 1]), wb, both=True, seam=True, sig=(2, 2), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array(S1)), ([0, .10, .32, .60, .86, 1], [0, .16, .42, .70, 1]), wb, both=True, seam=True, sig=(20, 16), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array(S2)), ([0, .28, .68, 1], [0, .33, .68, 1]), wb, both=True, seam=True, sig=(34, 28), pole=(1, 0))
    mids = np.sort(np.concatenate([[0, .04, .09], kr, (kr[1:] + kr[:-1]) / 2, [.955, .985, 1]]))
    for nm, f in fins.items():
        w = wf if nm[:3] == 'fli' else wb
        r0 = float(np.mean(f.fo.R0(np.linspace(.2, .8, 5))))
        us = np.unique(np.clip((mids - r0) / (1 - r0), 0, 1) ** (1 / 1.12)) if nm[:3] == 'fli' else [0, .04, .10, .18, .27, .36, .45, .54, .63, .72, .80, .87, .93, .97, 1] if nm[:3] == 'flu' else [0, .12, .32, .55, .78, .93, 1]
        f.mesh(L[0], us, (0, .03, .11, .28, .52, .78, 1), w)
        f.mesh(L[1], [0, .10, .26, .44, .62, .80, .94, 1], (0, .12, .45, 1), w, sink=.06)
        f.mesh(L[2], [0, .34, .72, 1], (0, .35, 1), w, sink=.15)
    I.mesh(L[0], 14, rings=(.5, 1.0), lids=(0, .12, .32, .62, 1), w=wl)
    domes(L[0], at, 'knob', KP, KN, KR * 1.18, KR * .50, 8, both=True, sink=.05); domes(L[0], at, 'knob', MP, MN, .074, .032, 8, sink=.05)
    domes(L[1], at, 'knob', KP[::2], KN[::2], KR[::2] * 1.3, KR[::2] * .7, 4, both=True)
    info = dict(common='Humpback whale', latin='Megaptera novaeangliae', length=13., speed=1.7,
                move=beat(K, org, 1.45, .085, .26, 3.0, extra='float g = sin(t * .72 - sway.g * 1.1); p.y += g * sway.g * .75 * mix(.6, 1.1, k); p.z -= (cos(t * .72) * .5 + .3) * sway.g * .5;'))
    return finish('humpback', [(f'humpback_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(1024, 1024), osize=(256, 256), info=info)


def wb0(bend):
    return lambda P, u, v: (bend(P), 0, 0, 0)


def _table2(f, a, e, n=(161, 121)):
    """A costly surface evaluated on a lattice and interpolated smoothly."""
    if np.size(a) < 4000:
        return f(a, e)
    A, E = np.meshgrid(np.linspace(0, 1, n[0]), np.linspace(0, 1, n[1]))
    T = f(A, E)
    c = [np.asarray(e) * (n[1] - 1), np.asarray(a) * (n[0] - 1)]
    return np.stack([ndimage.map_coordinates(T[..., k], c, order=3, mode='nearest') for k in range(3)], -1)


def _grid_v(f, U, J, n=(81, 61)):
    a, e = np.linspace(U.min(), U.max(), n[0]), np.linspace(0, J.max(), n[1])
    A, E = np.meshgrid(a, e)
    T = f(A.ravel(), E.ravel()).reshape(A.shape)
    return ndimage.map_coordinates(T, [(J / J.max()) * (n[1] - 1), (U - U.min()) / (U.max() - U.min()) * (n[0] - 1)], order=1, mode='nearest')
