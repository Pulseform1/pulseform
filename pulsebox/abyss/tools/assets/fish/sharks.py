"""Sharks and rays. s = distance behind the snout and y = height above the line from snout to tail root, both in body lengths."""
from kit import *
from kit import _outline as outline_

def shark_move(length, w, flex):
    """GLSL: a wave that runs down the body and grows toward the tail; every section turns with it, so nothing is sheared."""
    return (f'float s = .5 - p.z / {length:.2f}, f = t * {w:.2f} - s * 5.6, a = {length:.2f} * mix(.55, 1.25, k), A = a * (.016 - .078 * s + .150 * s * s), '
            f'm = (5.6 * cos(f) * A - sin(f) * a * (.300 * s - .078)) / {length:.2f}, q = inversesqrt(1. + m * m); p.z -= p.x * m * q; p.x = sin(f) * A + p.x * q; '
            f'p.y += sin(t * {w * .5:.2f} + 1.) * sway.g * {flex:.3f};')


def shark_skin(P, up, seed, k=1.):
    """Dermal denticles: a soft grain that runs along the body, over broad cloudy patches. Returns large, small, streaks."""
    n = fbm3(P * [3.2 * k, 3.2 * k, 2.2 * k], 4, seed)
    g = fbm3(P * [150 * k, 150 * k, 70 * k], 2, seed + 1)
    st = fbm3(P * [26 * k, 26 * k, 3.4 * k], 3, seed + 2)
    return n, g, st


# ------------------------------------------------------------------ grey reef shark (Carcharhinus amblyrhynchos), 1.9 m
def reef_shark(path):
    """COLOR_0: R = swim bend (0 at the head .. 1 at the tail tip), G = give of the pectoral and pelvic fins (0 root .. 1 tip)."""
    K, at = 1.9, Atlas(1024, 1024)
    b = Body(at, (0, 0, 1024, 480), K, end=.835, nose=(0, 0),
             top=[(.004, .0085), (.014, .0165), (.03, .0245), (.055, .0335), (.10, .0480), (.17, .0700), (.25, .0920), (.32, .1065), (.37, .1105), (.42, .1070), (.48, .0960), (.55, .0780), (.62, .0580), (.68, .0412), (.73, .0288), (.77, .0215), (.80, .0200), (.84, .0200)],
             bot=[(.004, -.0070), (.014, -.0125), (.03, -.0172), (.050, -.0212), (.066, -.0262), (.085, -.0375), (.11, -.0452), (.17, -.0512), (.25, -.0542), (.35, -.0560), (.45, -.0545), (.55, -.0480), (.62, -.0385), (.68, -.0290), (.73, -.0225), (.77, -.0195), (.80, -.0190), (.84, -.0190)],
             wid=[(.003, .0100), (.012, .0205), (.028, .0315), (.05, .0410), (.075, .0485), (.10, .0540), (.14, .0605), (.19, .0650), (.26, .0700), (.33, .0715), (.42, .0675), (.50, .0580), (.58, .0445), (.65, .0318), (.70, .0232), (.74, .0168), (.775, .0122), (.81, .0060), (.84, .0014)],
             mid=[(0, .42), (.05, .42), (.12, .44), (.30, .47), (.60, .50), (.84, .50)], kt=[(0, .92), (.06, .86), (.15, .92), (.32, 1.08), (.5, 1.05), (.7, 1.0), (.84, 1.)], kb=[(0, .80), (.05, .62), (.10, .66), (.2, .80), (.35, .84), (.6, .95), (.84, 1.)],
             dens=[(0, 1.7), (.10, 1.9), (.24, 1.5), (.34, 1.0), (.84, .85)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    under = ss(-.1, -.5, b.N0[..., 1])

    # mouth: a parabola under the head, slightly open
    xc = .0455
    e = np.clip(x / xc, 0, 1.4)
    sm = .0655 + .0330 * e ** 2.3
    gap = .0092 * np.clip(1 - e ** 2.6, 0, 1) ** .7
    low = (y < b.bot(s) + .55 * (b.top(s) - b.bot(s)))
    q = (s - sm) / np.maximum(gap, 1e-5)
    m_in = ((q > 0) & (q < 1) & (e < 1) & low).astype(F)
    d_up, d_lo = s - sm, s - sm - gap
    on = low * (1 - ss(.95, 1.04, e))
    lipu, lipl = bell(d_up + .0022, .0030) * (d_up < 0) + (d_up >= 0) * bell(d_up, .0008), bell(d_lo - .0030, .0036)
    b.lift(K * (-.0125 * blur(m_in * np.sin(np.pi * np.clip(q, 0, 1)) ** .6, 1.2) + on * (.0010 * lipu + .0014 * lipl)))
    # brow over the eye, slight hollow behind it, cheek
    ey, es, er = .0105, .0535, .0074
    re = np.hypot(s - es, y - ey) / er
    b.lift(K * (.0010 * bell(np.hypot((s - es) / 1.6, y - ey - .0085), .0075) - .0012 * bell(re, 1.3)))
    b.finish_shape()

    # gill slits: five overlapping flaps
    G, gl = np.zeros(s.shape, F), np.zeros(s.shape, F)
    for i, g in enumerate((.1700, .1835, .1965, .2085, .2195)):
        y0, h = .0205 - .0015 * i, .0185 - .0010 * abs(i - 1.5)
        k = (y - y0) / h
        line = g + .0042 * k * k + .0016 * k
        d = s - line
        w = np.sqrt(np.clip(1 - np.abs(k) ** 3, 0, 1))
        G += w * (.0016 * np.where(d < 0, ss(-.0125, 0, d), 0) - .0030 * bell(d - .0006, .0011) - .0012 * np.where(d >= 0, np.exp(-d / .004), 0))
        gl = np.maximum(gl, w * bell(d - .0005, .0009))
    b.carve(K * G)
    # nostrils on the lower side of the snout, pores, labial furrow, precaudal pits
    nd = np.stack([s - .0265, (x - .0225)], -1)
    a = .7
    nx, ny = nd[..., 0] * np.cos(a) + nd[..., 1] * np.sin(a), -nd[..., 0] * np.sin(a) + nd[..., 1] * np.cos(a)
    nos = (y < .0) * np.clip(1 - (nx / .0052) ** 2, 0, 1) * bell(ny + 40 * nx * nx, .0011)
    b.carve(K * (-.0030 * nos + .0008 * (y < 0) * bell(np.hypot(nx, ny), .006)))
    por = np.zeros(s.shape, F)
    dc, r1, r2, _, _ = cells(b.u * 330, b.v * 105, 5, .9)
    por = (1 - ss(.10, .20, dc)) * (r1 < .16) * ss(.115, .06, s) * ss(.95, .6, b.h)
    fur = low * bell(np.hypot(s - .0990, x - .0480), .0022)
    lat = bell(y - (b.bot(s) + (b.top(s) - b.bot(s)) * pw([(.1, .70), (.3, .66), (.6, .60), (.8, .55)], s)), .0009) * ss(.12, .2, s) * ss(.82, .7, s)
    b.carve(K * (-.0006 * por - .0010 * fur - .00008 * lat))
    pit = bell(np.hypot((s - .782) / .010, (b.h - 1) / .09), 1.)
    b.carve(-K * .0030 * pit)

    # colour: warm grey back, white belly, a pale wedge along the flank between them
    n, g, st = shark_skin(b.P, None, 3)
    line = pw([(0, -.0015), (.03, -.0035), (.06, -.0050), (.11, -.0085), (.165, -.0140), (.205, -.0290), (.262, -.0360), (.30, -.0270), (.36, -.0230), (.45, -.0215), (.58, -.0130), (.70, -.0080), (.84, -.0100)], s)
    wv = .0050 * (fbm(b.P[..., 2] * 7, y * 30, 3, 9) - .5) * 2 + .0016 * (st - .5) * 2
    dl = y - line + wv
    top = ss(-.0065, .0100, dl)
    back = pwc([(0, '#8f8b80'), (.30, '#7f7b71'), (.60, '#6c6860'), (1, '#57544e')], np.clip(ss(-.005, .075, y - line) + .22 * (n - .5), 0, 1))
    belly = pwc([(0, '#d8d5cb'), (1, '#eeece5')], np.clip(n * .5 + .5 * under, 0, 1))
    c = mix(belly, back, top)
    wedge = bell(y - pw([(.24, .0120), (.34, .0080), (.62, .0120)], s), .0062) * ss(.25, .34, s) * ss(.66, .50, s)
    c = mix(c, '#b6b1a4', wedge * .50)
    c = mix(c, '#74706a', bell(y - line - .0065, .0058) * ss(.25, .34, s) * ss(.68, .52, s) * .35)
    c = c * (1 + .16 * (n - .5) + .09 * (g - .5) + .10 * (st - .5) * top)[..., None]
    c = mix(c, c * .72, bell(b.N[..., 1] - 1, .35)[..., None] * .35)      # darkest along the ridge of the back
    sc = strokes(b.P[..., 2], b.P[..., 1], 26, 11, (-.45, .75, -.05, .16), (.02, .10), (.0006, .0014), 0., .5)
    c = mix(c, c * 1.22 + .03, sc * .55 * top); b.carve(-.0005 * sc)
    c = mix(c, '#4b4742', np.clip(gl * 1.15, 0, 1) * .85)
    c = c * (1 - .22 * np.clip(-G / .003, 0, 1))[..., None]
    c = mix(c, '#2b2623', nos * .9); c = mix(c, c * .55, por * .55)
    c = c * (1 - .045 * lat)[..., None]
    gum = m_in * ss(.0, .25, q)
    c = mix(c, '#b98f86', on * (bell(d_up - .0002, .0014) + bell(d_lo, .0013)) * (e < 1) * .55)
    c = mix(c, '#2a1614', gum * .96)
    c = c * (1 - .15 * fur)[..., None]
    ao = 1 - .75 * m_in * ss(0, .3, q) - .35 * np.clip(gl, 0, 1) - .30 * bell(re - 1.2, .5) - .10 * under
    b.put(c, 1, .50 + .10 * (g - .5) - .06 * under, 0, ao)

    grey = lambda P, sd: shark_skin(P, None, sd)
    # fins ----------------------------------------------------------------
    pec = dict(le=[(0, -.010, -.030), (.10, .0000, .0000), (.30, .0190, .0430), (.55, .0480, .0930), (.80, .0830, .1370), (.93, .1050, .1560), (1, .1190, .1625)],
               te=[(0, .056, -.030), (.10, .0610, -.0030), (.17, .0800, .0100), (.24, .0850, .0230), (.36, .0790, .0450), (.55, .0860, .0880), (.80, .1000, .1330), (.93, .1120, .1555), (1, .1200, .1630)],
               th=[(0, .0072), (.10, .0070), (.35, .0052), (.7, .0030), (.93, .0014), (1, .0006)])
    scl = lambda d: {k: [(r,) + tuple(K * q for q in v) for r, *v in rows] for k, rows in d.items()}
    dih = np.radians(17)
    o = K * np.array([.0490, -.0165, .5 - .2050])
    S = (np.cos(dih), -np.sin(dih), -.06)
    droop = lambda r, c: -K * .016 * r ** 2.2 + K * .0030 * np.sin(np.pi * c) * r
    fins = {}
    for nm, rect, f in (('pec_t', (0, 488, 400, 196), 1), ('pec_b', (408, 488, 400, 196), -1)):
        fins[nm] = Fin(at, nm, rect, b, **scl(pec), o=o, S=S, C=(0, -.10, -1), face=(0, f, 0), bow=droop, fil=K * .0095, sink=.002)
    pel = dict(le=[(0, -.006, -.016), (.2, .001, .002), (.5, .0130, .0165), (.8, .0275, .0300), (1, .0380, .0375)], te=[(0, .030, -.016), (.2, .0370, .0010), (.32, .0560, .0045), (.42, .0560, .0110), (.6, .0470, .0200), (.85, .0410, .0330), (1, .0390, .0385)],
               th=[(0, .0040), (.4, .0028), (1, .0006)])
    for nm, rect, f in (('pel_t', (0, 860, 168, 100), 1), ('pel_b', (176, 860, 168, 100), -1)):
        fins[nm] = Fin(at, nm, rect, b, **scl(pel), o=K * np.array([.0260, -.0390, .5 - .5480]), S=(.80, -.60, 0), face=(0, f, 0), fil=K * .0050, sink=.0015)
    med = dict(
        d1=((816, 488, 200, 196), (0, .0930, .5 - .3450), 1, dict(le=[(0, -.030, -.028), (.16, .0010, .0030), (.40, .0270, .0320), (.65, .0530, .0610), (.85, .0730, .0820), (.95, .0850, .0920), (1, .0930, .0950)],
             te=[(0, .078, -.034), (.16, .0980, -.0040), (.22, .1130, -.0010), (.28, .1090, .0080), (.42, .0990, .0240), (.65, .0940, .0560), (.85, .0945, .0800), (.95, .0955, .0905), (1, .0950, .0945)], th=[(0, .0080), (.2, .0062), (.6, .0036), (1, .0008)])),
        d2=((352, 860, 136, 84), (0, .0420, .5 - .6760), 1, dict(le=[(0, -.012, -.012), (.2, .0010, .0015), (.6, .0170, .0190), (.9, .0275, .0300), (1, .0320, .0325)], te=[(0, .026, -.016), (.2, .0340, -.0040), (.32, .0540, .0000), (.42, .0500, .0060), (.6, .0390, .0130), (.85, .0345, .0270), (1, .0335, .0325)], th=[(0, .0036), (.4, .0024), (1, .0005)])),
        an=((496, 860, 136, 84), (0, -.0285, .5 - .6720), -1, dict(le=[(0, -.010, -.012), (.2, .0010, .0010), (.6, .0230, .0180), (.9, .0385, .0320), (1, .0440, .0345)], te=[(0, .028, -.014), (.2, .0350, -.0025), (.32, .0570, .0005), (.42, .0540, .0060), (.6, .0420, .0130), (.85, .0440, .0280), (1, .0450, .0345)], th=[(0, .0036), (.4, .0024), (1, .0005)])))
    for nm, (rect, o_, up, d) in med.items():
        fins[nm] = Fin(at, nm, rect, b, **scl(d), o=K * np.array(o_), S=(0, up, 0), face=(1, 0, 0), fil=K * (.0085 if nm == 'd1' else .0050), sink=.002)
    # tail fin: one crescent from the upper tip to the lower tip; the body runs out inside it
    cau = dict(le=[(0, .2180, .1395), (.06, .1950, .1245), (.18, .1450, .0935), (.32, .0850, .0560), (.44, .0350, .0270), (.52, .0060, .0100), (.58, -.0010, -.0050), (.64, .0020, -.0200), (.74, .0200, -.0520), (.86, .0450, -.0890), (.95, .0650, -.1130), (1, .0800, -.1235)],
               te=[(0, .2190, .1385), (.035, .2130, .1240), (.07, .2010, .1110), (.10, .1800, .1080), (.13, .1770, .0990), (.18, .1690, .0850), (.32, .1290, .0410), (.44, .0980, .0070), (.52, .0850, -.0100), (.58, .0800, -.0230), (.64, .0770, -.0390), (.74, .0745, -.0660), (.86, .0745, -.0970), (.95, .0785, -.1170), (1, .0810, -.1240)],
               th=[(0, .0008), (.06, .0018), (.18, .0034), (.32, .0052), (.46, .0078), (.56, .0085), (.64, .0068), (.75, .0040), (.9, .0018), (1, .0007)])
    fins['cau'] = Fin(at, 'cau', (0, 692, 744, 160), b, **scl(cau), o=K * np.array([0, 0, .5 - .7800]), S=(0, 1, 0), face=(1, 0, 0), root=False, prof=(.55, 1.0))

    for nm, f in fins.items():
        n, g, st = grey(f.P, 3)
        yk = f.P[..., 1] / K
        r = f.u
        bk = pwc([(0, '#827e74'), (.5, '#726e66'), (1, '#625e57')], np.clip(.35 + .5 * n + .25 * r, 0, 1))
        sk = b.skin(f.P)
        te = f.te / K
        if nm == 'pec_b':
            c = mix('#e4e1d8', '#d9d5ca', n)
            c = mix(c, '#2e2b29', np.clip(ss(.80, .97, r + .10 * (n - .5)) + ss(.0060, .0010, te) * ss(.25, .55, r) * .8, 0, 1) * .92)
        elif nm == 'pel_b':
            c = mix(mix('#dedbd1', '#cfcbc0', n), '#3a3633', np.clip(ss(.62, .95, r) + ss(.008, .002, te) * ss(.3, .5, r), 0, 1) * .85)
        elif nm == 'cau':
            c = mix(bk, '#8d897f', ss(.030, -.01, np.abs(yk)) * .3)
            w = pw([(0, .030), (.10, .016), (.3, .0165), (.5, .0150), (.62, .0220), (.8, .040), (1, .07)], r) * (1 + .5 * (n - .5))
            c = mix(c, '#24211f', ss(1.25, .55, te / w) * .93)
            c = mix(c, '#3a3734', bell(f.le / K, .0022) * .5)
        else:
            dark = {'pec_t': np.clip(ss(.70, 1., r) * .75 + ss(.012, .002, te) * ss(.2, .5, r) * .6, 0, 1), 'd1': ss(.55, 1.05, r) * .25, 'pel_t': np.clip(ss(.55, .95, r) + ss(.010, .002, te) * ss(.3, .5, r), 0, 1) * .8,
                    'd2': np.clip(ss(.45, .85, r) + ss(.010, .002, te) * ss(.2, .4, r), 0, 1) * .85, 'an': np.clip(ss(.45, .85, r) + ss(.010, .002, te) * ss(.2, .4, r), 0, 1) * .85}[nm]
            c = mix(mix(bk, '#e0ddd3', ss(.3, 0, r) * .6) if nm == 'an' else bk, '#2f2c2a', dark)
            if nm == 'd1':
                c = mix(c, '#bdb8ac', ss(.0052, .0012, te + .0015 * (n - .5)) * ss(.30, .55, r) * .75)
        if f.rooted:
            c = mix(sk, c, ss(-.002 if nm == 'pec_t' else 0., .012 if nm == 'pec_t' else .016, f.root / K + .006 * (n - .5)))
        else:
            c = mix(b.skin(f.P), c, ss(.004, .034, f.P[..., 2] * -1 / K - .28 + np.abs(yk) * .9))
        c = c * (1 + .14 * (n - .5) + .08 * (g - .5))[..., None]
        rib = np.sin(r * 190 + 4 * n) * ss(.25, .7, f.v) * ss(.1, .3, r)  # ceratotrichia: faint ribs toward the edge
        f.carve(.00009 * rib + .0003 * (g - .5))
        ao = 1 - .30 * np.exp(-f.root / (K * .010)) if f.rooted else 1.
        f.put(c * (1 - .015 * rib)[..., None], 1, .50 + .08 * (g - .5), 0, ao)

    # eye: silver-green, upright slit ------------------------------------
    u0, v0 = float(b.u_of_s(es)), float(b.v_at(es, ey))
    c0, n0 = b.point(np.array([u0]), np.array([v0]))
    I = Eye(at, 'eye', (816, 692, 112, 112), (816, 812, 200, 40), b, c0[0], unit(n0[0] + [.35, 0, .05]), K * er, bulge=.46, lid=(1.50, .13), open_=.94, lift=-.10)
    ex, ey_ = I.X, I.Y
    rr, an = np.hypot(ex, ey_), np.arctan2(ey_, ex)
    fib = .6 * fbm(np.cos(an) * 9 + rr, np.sin(an) * 9 + 5, 3, 4) + .4 * vnoise(an * 22, rr * 5, 6)
    iris = pwc([(0, '#6d6a4c'), (.45, '#a9a681'), (.75, '#c9c8ac'), (1, '#8d8c74')], np.clip(rr + .5 * (fib - .5), 0, 1)) * (.75 + .5 * fib)[..., None]
    slit = np.hypot(ex / (.20 + .05 * np.abs(ey_)), ey_ / .66)
    iris = mix(iris, '#2e2c22', bell(slit - 1.05, .16) * .7)
    iris = mix(iris, '#050608', 1 - ss(.90, 1.02, slit))
    iris = mix(iris, '#1a1816', ss(.86, .98, rr))
    I.ball.put(iris, 1, .10, .25 * ss(1.05, 1.2, slit) * (rr < .9))
    n = fbm(I.lid.u * 40, I.lid.v * 6, 3, 8)
    c = b.skin(I.lid.P) * (1 + .15 * (n - .5))[..., None]
    c = mix(c, '#26221f', ss(.30, .04, I.lid.v) * .85)
    I.lid.put(mix(c, '#d8d4c8', bell(I.lid.v - .50, .13) * .22), 1, .42, 0, 1 - .35 * ss(.35, 0, I.lid.v))

    # teeth
    flat_rect(at, 'tooth', (936, 692, 48, 24), lambda u, v: (pwc([(0, '#c9bfae'), (.3, '#ebe6da'), (1, '#f7f5ee')], u), .25))
    row = np.argmin(np.abs(b.P0[..., 2] / K - (.5 - sm)) + 9 * (~low) + 9 * (e > .97), 1)     # texel column of the lip on every row

    def jaw(m, n, up):
        t = (np.arange(n) + .5) / n * .84
        xx = xc * t
        sg = .0655 + .0330 * t ** 2.3 + (0 if up else .0092 * np.clip(1 - t ** 2.6, 0, 1) ** .7)
        base, _, _, _ = b.near(K * np.stack([xx, b.bot(sg) + .004, .5 - sg], 1))
        yb = np.interp(sg, b.s[0], b.bot(b.s[0])) * K
        base = np.stack([K * xx * .985, np.maximum(base[:, 1], yb) + (.0020 if up else .0008 + .0030 * t ** 2) * K, K * (.5 - sg)], 1)
        h = K * (.0068 if up else .0050) * (1 - .55 * t) * np.random.default_rng(5 + up).uniform(.82, 1.12, n)
        d = unit(np.stack([-.10 * t, (-1. if up else .92) + 0 * t, -(.62 if up else -.16) + 0 * t], 1))
        cones(m, at, 'tooth', base - d * (h * .35)[:, None], base + d * (h * .80)[:, None], h * .34, seg=3, both=True, flat=.55, side=(0, 0, 1))

    # meshes ---------------------------------------------------------------
    bend = lambda z: np.clip((.5 - z / K - .10) / .90, 0, 1) ** 1.7
    wb = lambda P, u, v: (bend(P[:, 2]), 0, 0)
    wf = lambda P, u, v: (bend(P[:, 2]), np.clip(u, 0, 1) ** 1.5, 0)
    # u of the mouth line on each row, for the rows that cross it
    H = b.P.shape[0]
    cross = np.array([np.interp(0, (b.s[i] - sm[i])[k], b.s[i][k]) if (k := (b.s[i] > .05) & (b.s[i] < .115)).any() and e[i][np.argmin(np.abs(b.s[i] - sm[i]))] < 1.0 and i > H * .5 else np.nan for i in range(H)])
    first = int(np.flatnonzero(~np.isnan(cross))[0])
    vc = (first + .5) / H

    def mouth_warp(cols):
        reg = np.linspace(.0615, .1030, len(cols))

        def warp(U, V):
            v = V[:, 0]
            sc = np.interp(v, (np.arange(first, H) + .5) / H, cross[first:])
            xr = np.array([np.interp(q, b.s[0], b.P0[min(int(a * H), H - 1), :, 0] / K) for a, q in zip(v, sc)])
            gp = .0092 * np.clip(1 - np.clip(xr / xc, 0, 1) ** 2.6, 0, 1) ** .7
            k = ss(vc - .16, vc + .02, v)
            off = np.stack([sc - .0035, sc - .0002, sc + gp * .42, sc + gp * 1.0 + .0006, sc + gp + .0070], 1)
            for j, col in enumerate(cols):
                U[:, col] = b.u_of_s(reg[j] * (1 - k) + off[:, j] * k)
            return U, V
        return warp
    L = [Mesh() for _ in range(3)]
    st0 = [0, .0012, .0050, .0120, .0220, .0340, .0470] + list(np.linspace(.0615, .1030, 5)) + [.122, .148, .176, .204, .235, .270, .305, .340, .375, .412, .450, .490, .530, .570, .610, .648, .684, .716, .745, .772, .800, .832]
    st1 = [0, .0045, .018, .040, .066, .098, .14, .19, .245, .31, .375, .45, .53, .60, .67, .73, .785, .832]
    st2 = [0, .010, .045, .11, .21, .32, .43, .56, .69, .80]
    rows = lambda n: (lambda v: .72 * v + .28 * (.5 - .5 * np.cos(np.pi * v)))(np.linspace(0, 1, n + 1))
    v14 = np.array(sorted(list(rows(12) * vc * .995) + list(vc + (1 - vc) * np.array([.10, .24, .40, .58, .78, 1.]))))
    b.mesh(L[0], b.u_of_s(np.array(st0)), v14, wb, both=True, seam=True, sig=(2, 2), warp=mouth_warp([7, 8, 9, 10, 11]), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array(st1)), rows(10), wb, both=True, seam=True, sig=(26, 16), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array(st2)), rows(4), wb, both=True, seam=True, sig=(50, 40), pole=(1, 0))
    V0, V1, V2 = (0, .035, .13, .30, .55, .80, 1), (0, .10, .45, 1), (0, .35, 1)
    dens = dict(pec_t=(9, 4, 2), pec_b=(9, 4, 2), pel_t=(5, 2, 1), pel_b=(5, 2, 1), d1=(8, 4, 2), d2=(5, 2, 1), an=(5, 2, 1))
    small = ('pel_t', 'pel_b', 'd2', 'an')
    for nm, f in fins.items():
        if nm == 'cau':
            f.mesh(L[0], [0, .035, .07, .10, .13, .18, .25, .32, .38, .44, .50, .56, .62, .68, .74, .80, .86, .92, .97, 1], (0, .04, .14, .32, .55, .80, 1), wb)
            f.mesh(L[1], [0, .07, .12, .22, .34, .44, .52, .60, .72, .86, 1], (0, .14, .5, 1), wb)
            f.mesh(L[2], [0, .12, .36, .52, .66, 1], (0, .4, 1), wb)
            continue
        for m, k, vs in zip(L, dens[nm], (V0, V1, V2)):
            if nm in small:
                vs = {7: (0, .06, .35, .70, 1), 4: (0, .4, 1), 3: (0, 1)}[len(vs)]
            us = np.linspace(0, 1, k + 1) if k < 3 else np.concatenate([[0, .30 / k, .75 / k], np.linspace(1.5 / k, 1, k - 2)]) if k > 6 else np.concatenate([[0, .5 / k], np.linspace(1.3 / k, 1, k - 1)])
            f.mesh(m, us, vs, wf if nm[0] == 'p' else wb, sink=None if m is L[0] else K * (.004 if m is L[1] else .012))
    I.mesh(L[0], 14, w=wb); I.mesh(L[1], 7, (1.0,), None, wb)
    jaw(L[0], 11, True); jaw(L[0], 9, False)
    info = dict(common='Grey reef shark', latin='Carcharhinus amblyrhynchos', length=1.9, speed=.8, move=shark_move(1.9, 4.2, .030))
    return finish('reef_shark', [(f'reef_shark_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)


# ------------------------------------------------------------------ reef manta (Mobula alfredi), 4.2 m across
def manta(path):
    """Lengths in disc widths. The disc is one upper and one lower skin that carry the trunk; the head is a body of its own that runs into them.
    COLOR_0: R = wing beat (0 at the body .. 1 at the wing tip), G = tail sway (0 .. 1 at its end), B = curl of the head fins (0 .. 1)."""
    K, at, org = 4.2, Atlas(1024, 1024), .225
    shape = dict(top=[(0, .0120), (.0015, .0165), (.005, .0215), (.012, .0265), (.03, .0335), (.06, .0420), (.10, .0520), (.15, .0600), (.21, .0625), (.28, .0560), (.35, .0400), (.41, .0240), (.45, .0150), (.48, .0098), (.50, .0080)],
                 bot=[(0, -.0260), (.0015, -.0305), (.005, -.0345), (.012, -.0375), (.03, -.0400), (.07, -.0430), (.13, -.0455), (.20, -.0440), (.28, -.0360), (.35, -.0240), (.41, -.0140), (.45, -.0095), (.48, -.0078), (.50, -.0070)],
                 wid=[(0, .0880), (.0015, .0940), (.005, .0995), (.012, .1045), (.03, .1100), (.06, .1150), (.10, .1180), (.16, .1170), (.23, .1080), (.30, .0890), (.36, .0660), (.41, .0420), (.445, .0240), (.475, .0125), (.50, .0085)],
                 mid=[(0, .42), (.06, .40), (.15, .42), (.35, .42), (.5, .5)], kt=[(0, .42), (.03, .52), (.08, .90), (.15, 1.), (.5, 1.)], kb=[(0, .42), (.03, .50), (.08, .80), (.15, 1.), (.5, 1.)],
                 qt=[(0, 1.), (.04, 1.), (.09, 1.5), (.16, 2.3), (.32, 2.4), (.42, 1.6), (.48, 1.)], qb=[(0, 1.), (.05, 1.), (.12, 1.4), (.30, 1.8), (.42, 1.4), (.48, 1.)])
    ref = Body(Atlas(64, 64), (0, 0, 8, 8), 1., end=.50, nose=None, **shape)      # the trunk as a formula
    CUT = .056                                                            # where the head hands over to the disc
    duck = lambda s, v: v * (1 - .30 * ss(CUT - .002, CUT + .045, s))
    sh = dict(shape)
    for k in ('top', 'bot'):
        sh[k] = [(a, float(duck(a, pw(shape[k], a)))) for a in np.concatenate([[0, .0008, .0015, .003, .005, .008], np.linspace(.012, .11, 50)])]
    b = Body(at, (516, 0, 508, 176), K, end=.104, org=org, dens=[(0, 1.5), (.05, 1.2), (.104, .7)], nose=None, name='head', **{**sh, 'wid': [(a, float(w * (1 - .12 * ss(CUT, CUT + .045, a)))) for a, w in shape['wid'] if a < .11]})
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    side = np.abs(b.N0[..., 0])
    # the lower jaw is a little shorter; the upper lip hangs slightly in the middle
    f = np.exp(-s / .016) * ss(.050, .030, s)
    V = np.zeros(b.P0.shape, F)
    V[..., 2] = -K * .0110 * f * ss(-.004, -.024, y) * (1 - (x / .1) ** 2 * .7)
    V[..., 1] = K * f * (-.0035 * ss(0, .012, y) * bell(x, .050) + .0030 * ss(-.012, -.024, y) * bell(x, .045))
    b.move(V)
    es, ey = .0385, -.0010                                                # eye on the side of the head, on a swelling
    re = np.hypot(s - es, y - ey)
    b.lift(K * .0050 * bell(re, .0170) * ss(.25, .7, side) * ss(CUT, CUT - .010, s))

    # the disc -------------------------------------------------------------------------------------------------
    LE = [(0, .0550), (.100, .0555), (.116, .0570), (.135, .0610), (.180, .0790), (.250, .1070), (.330, .1370), (.400, .1620), (.455, .1850), (.486, .2030), (.500, .2160)]
    TE = [(0, .4720), (.020, .4640), (.045, .4480), (.108, .4030), (.160, .3570), (.228, .3090), (.300, .2740), (.365, .2550), (.420, .2430), (.460, .2330), (.486, .2240), (.500, .2170)]
    TH = [(0, .0350), (.08, .0370), (.12, .0330), (.16, .0240), (.21, .0165), (.29, .0098), (.39, .0050), (.465, .0020), (.500, .0004)]
    pk = (.5 / 1.55) ** .5 * (1.05 / 1.55) ** 1.05

    def disc(up):
        def fn(u, v):
            u, v = np.asarray(u, float), np.clip(np.asarray(v, float), 0, 1)
            X = .5 * (u if up else 1 - 2 * u)                             # the lower skin runs from the left tip to the right one
            a = np.clip(np.abs(X), 0, .5)
            l, t = pw(LE, a), pw(TE, a)
            S, r = l + (t - l) * v, a / .5
            Yc = -.0020 + .050 * r ** 2.2 - .0100 * np.sin(np.pi * v) * r - .012 * v * ss(.2, .9, r) * (1 - r) ** .5
            w = pw(TH, a) * v ** .5 * (1 - v) ** 1.05 / pk
            if up:
                Y = smax(Yc + w, np.where(a < ref.wid(S), ref.height(S, a, True), -1.), .016)
            else:
                Y = -smax(-(Yc - .80 * w), np.where(a < ref.wid(S), -ref.height(S, a, False), -1.), .016)
            return np.stack([X, Y, org - S], -1) * K
        return fn
    dt, db = Patch(at, 'disc_t', (0, 0, 508, 440), disc(True), out=(0, 1, 0)), Patch(at, 'disc_b', (0, 448, 1024, 568), disc(False), out=(0, -1, 0))
    # gill slits: five long flaps on each side of the belly
    X, S = np.abs(db.P0[..., 0]) / K, org - db.P0[..., 2] / K
    G, gl = np.zeros(X.shape, F), np.zeros(X.shape, F)
    for i in range(5):
        g0, h = .0980 + .0245 * i, .0290 - .0020 * i
        k = (X - .0640 + .0030 * i) / h
        d = S - g0 - .0060 * k * np.abs(k) ** .6 * (1 if i < 3 else .6) - .0045 * k * k
        w = np.sqrt(np.clip(1 - np.abs(k) ** 3, 0, 1))
        G += w * (.0016 * np.where(d < 0, ss(-.018, 0, d), 0) - .0034 * bell(d - .0008, .0016) - .0010 * np.where(d >= 0, np.exp(-d / .006), 0))
        gl = np.maximum(gl, w * bell(d - .0006, .0014))
    db.carve(K * G)
    skin = Hull([(b, True), (dt, True), (db, False)])
    b.near = skin.near

    rnd = np.random.default_rng(8)
    dots = [(rnd.normal(0, .034), rnd.uniform(.105, .200), rnd.uniform(.0028, .0060)) for _ in range(17)] + [(rnd.normal(0, .040), rnd.uniform(.225, .345), rnd.uniform(.0035, .0100)) for _ in range(20)] + \
           [(rnd.choice([-1, 1]) * rnd.uniform(.10, .20), rnd.uniform(.19, .30), rnd.uniform(.0025, .0060)) for _ in range(9)]

    def upper(P):
        """Near-black back with pale, soft-edged shoulder bars that sweep out and back from behind the eyes."""
        X, S = np.abs(P[..., 0]) / K, org - P[..., 2] / K
        n, g, st = fbm3(P * 2.2, 4, 3), fbm3(P * 60, 2, 4), fbm3(P * [9, 9, 1.6], 3, 5)
        c = pwc([(0, '#14171b'), (.45, '#1d2126'), (.75, '#292d31'), (1, '#373a3b')], np.clip(n + .35 * (st - .5), 0, 1))
        a = S - pw([(0, .130), (.05, .104), (.10, .092), (.16, .112), (.22, .158), (.30, .215)], X) + .024 * (n - .5)
        bar = ss(-.016, .010, a) * np.exp(-(np.maximum(a, 0) / pw([(0, .016), (.05, .034), (.12, .062), (.22, .046)], X)) ** 1.5) * ss(.012, .055, X) * ss(.29, .15, X)
        c = mix(c, '#a9aba6', np.clip(bar * (.66 + .9 * (n - .5) + .35 * (st - .5)), 0, 1) * .80)
        c = mix(c, '#83868a', ss(.052, .004, S) * ss(.02, .06, X) * .45)
        return c * (1 + .22 * (g - .5))[..., None], n, g, st

    def lower(P):
        n, g = fbm3(P * 2.4, 4, 13), fbm3(P * 50, 2, 14)
        c = pwc([(0, '#d6d4ca'), (.5, '#e9e7de'), (1, '#f3f1ea')], n)
        return c * (1 + .08 * (g - .5))[..., None], n, g
    c, n, g, st = upper(dt.P)
    xk = dt.P[..., 0] / K
    dt.carve(.0006 * (g - .5) + .00012 * np.sin(xk * 520 + 9 * n) * ss(.45, .85, dt.v) * ss(.13, .2, xk))
    dt.put(c, 1, .52 + .08 * (g - .5), 0, 1)
    c, n, g = lower(db.P)
    te, le = (pw(TE, X) - S), (S - pw(LE, X))
    wx, ws = .0030 * (fbm3(db.P * 6, 3, 41) - .5) * 2, .0030 * (fbm3(db.P * 6, 3, 42) - .5) * 2
    m = np.zeros(X.shape, F)
    for a, d, q in dots:
        m = np.maximum(m, 1 - ss(.70, 1.12, np.hypot(db.P[..., 0] / K - a + wx, S - d + ws) / q))
    c = mix(c, '#4d5053', m * .88)
    r = X / .5
    e = ss(.050, .0, te + .030 * (n - .5)) * pw([(0, .80), (.3, .75), (.7, .9), (1, 1)], r) + ss(.86, 1.0, r + .06 * (n - .5)) * .7 + ss(.006, .0, le) * .45 * ss(.26, .4, r) * ss(1., .9, r)
    c = mix(c, '#4e5254', np.clip(e, 0, 1) * .80)
    rib = np.sin(X * 520 + 3 * n) * ss(.45, .85, db.v) * ss(.26, .4, r)
    c = mix(c, '#c0bfb8', np.clip((.5 + .5 * rib) * ss(.3, .7, db.v) * ss(.2, .4, r), 0, 1) * .18)
    c = mix(c, '#4a4643', np.clip(gl * 1.1, 0, 1) * .85) * (1 - .25 * np.clip(-G / .0034, 0, 1))[..., None]
    db.carve(.0003 * rib + .0006 * (g - .5))
    db.put(c, 1, .56 + .08 * (g - .5), 0, 1 - .4 * gl)
    # head: the white of the belly runs up the cheek to below the eye; a dark bar crosses the eye
    up, n, g, st = upper(b.P)
    dn = lower(b.P)[0]
    edge = pw([(0, -.0060), (.02, .0030), (.036, .0040), (.050, .0060), (.058, -.0020), (.12, -.0040)], s)
    t = ss(edge - .0035, edge + .0035, y + .0045 * (n - .5))
    c = mix(dn, up, t)
    c = mix(c, '#1b1e22', bell(np.hypot((s - es - .004) / 1.5, y - ey - .004), .0088) * .85)
    c = mix(c, '#8d8f8e', bell(s - .001, .0035) * (1 - t) * .55)
    spir = bell(np.hypot((s - .0535) / .0040, (y - .0150) / .0016), 1.)
    c = mix(c, (.02, .02, .025), spir * .9)
    b.carve(-K * .0030 * spir + .0006 * (g - .5))
    b.put(c, 1, .53 + .08 * (g - .5), 0, 1 - .25 * bell(re - .008, .004))

    # the mouth: a wide sleeve that goes dark, with pale bars of the gill arches ------------------------
    def sleeve(u, v):
        u, v = np.asarray(u, float), np.asarray(v, float)
        q = u ** 1.2
        P, _ = b.point(np.zeros(u.shape), np.clip(v, 0, 1))
        c = np.array([0, -.0085 * K, 0])
        w = pw([(0, 1.), (.10, .96), (.35, 1.02), (.7, .95), (.92, .70), (1, .02)], q)
        h = pw([(0, 1.), (.10, .92), (.35, 1.20), (.7, 1.10), (.92, .75), (1, .02)], q)
        Q = c + (P - c) * np.stack([w, h, 0 * w + 1], -1)
        Q[..., 2] = P[..., 2] - K * .125 * q
        return Q
    mo = Patch(at, 'mouth', (516, 184, 200, 120), sleeve, out=1)
    mid = mo.P.mean(0, keepdims=True) * [0, 1, 1]
    if ((mo.P - mid) * mo.N0 * [1, 1, 0]).sum() > 0:                      # lit from inside
        mo.sg, mo.N0 = -1., -mo.N0
        mo._upd()
    bars = (.5 + .5 * np.cos(mo.u * 2 * np.pi * 6)) ** 3 * ss(.25, .45, mo.u) * ss(.45, .62, mo.v)
    c = mix(mix('#c9c6bc', '#6d6a68', ss(.0, .22, mo.u)), '#0b0c0f', ss(.10, .80, mo.u))
    mo.put(mix(c, '#7d6f68', bars * .5 * ss(1, .6, mo.u)), 1, .6, 0, 1 - .75 * ss(0, .6, mo.u))

    # head fins: paddles beside the mouth, half unrolled, tips turned in ---------------------------------------
    scl = lambda rows: [(r,) + tuple(K * q for q in v) for r, *v in rows]
    le = [(0, -.004, -.020), (.147, -.0010, .0000), (.33, -.0050, .0250), (.586, -.0070, .0600), (.842, -.0030, .0950), (.897, -.0008, .1025), (.952, .0040, .1100), (.982, .0092, .1140), (.996, .0142, .1160), (1, .0182, .1165)]
    te = [(0, .0300, -.020), (.147, .0330, .0000), (.33, .0390, .0250), (.586, .0425, .0600), (.842, .0400, .0950), (.897, .0384, .1025), (.952, .0337, .1100), (.982, .0283, .1140), (.996, .0230, .1160), (1, .0188, .1166)]
    th = [(0, .0100), (.2, .0080), (.5, .0052), (.85, .0036), (.96, .0026), (.99, .0016), (1, .0006)]
    curl = lambda r, c: K * (-.016 * r ** 2 - .010 * r ** 3.5 + ((.010 * r + .0045) * np.sin(np.pi * c) - .014 * r * c * c) * (1 - r ** 7))
    lobes = {}
    for nm, rect, d in (('lobe_o', (724, 184, 296, 60), 1), ('lobe_i', (724, 252, 296, 60), -1)):
        w = lobes[nm] = Fin(at, nm, rect, b, scl(le), scl(te), scl(th), o=K * np.array([.0950, .0040, org - .0120]), S=(.10, -.22, .97), C=(.18, -.97, -.24), face=(d, 0, 0), bow=curl, fil=K * .010, prof=(.5, .8), sink=.003)
        n, g = fbm3(w.P * 7, 4, 23), fbm3(w.P * 60, 2, 24)
        r = w.u + .10 * (n - .5)
        if d > 0:
            c = mix(mix('#e7e5dc', '#c9c8c0', n), '#17191d', ss(.52, .80, r))
            c = mix(c, '#22262a', ss(.40, .05, w.v + .15 * (n - .5)) * ss(.0, .25, r) * .85)
        else:
            c = mix(mix('#dcdad0', '#a9a9a4', n), '#1c1f23', ss(.66, .90, r))
        c = mix(c, '#2a2d30', ss(.006, .0, np.minimum(w.te, w.le) / K) * .5)
        w.put(mix(skin.skin(w.P, 4), c, ss(0, .010, w.root / K)) * (1 + .12 * (g - .5))[..., None], 1, .52, 0, 1)

    # tail, small fin on its root, pelvic fins ------------------------------------------------------------------
    tp = Path(K * np.array([(0, .0005, org - .455), (0, .0010, org - .55), (0, -.0010, org - .68), (0, -.0045, org - .82), (0, -.0100, org - .955)]))
    tail = Patch(at, 'tail', (516, 320, 508, 28), tube(tp, [(0, .0095 * K, .0115 * K), (.06, .0070 * K, .0074 * K), (.15, .0048 * K, .0050 * K), (.35, .0030 * K, .0030 * K), (.75, .0016 * K, .0016 * K), (1, .0005 * K, .0005 * K)]), wrap=True)
    n = fbm(tail.u * 60, tail.v * 5, 3, 8)
    tail.put(mix(mix('#16191d', '#33363a', n), '#8f908c', bell(tail.v - .5, .16) * ss(.25, .0, tail.u) * .6), 1, .55)
    dors = Fin(at, 'dorsal', (516, 356, 112, 84), b, scl([(0, -.010, -.010), (.2, .002, .004), (.6, .024, .0230), (.9, .041, .0370), (1, .052, .0400)]), scl([(0, .046, -.010), (.2, .0520, .0010), (.6, .0560, .0150), (.9, .0580, .0330), (1, .0530, .0402)]),
               scl([(0, .0042), (.5, .0026), (1, .0006)]), o=K * np.array([0, .0140, org - .4180]), S=(0, 1, 0), face=(1, 0, 0), fil=K * .007, sink=.003)
    c, n, g, st = upper(dors.P)
    dors.put(mix(c, '#4a4e52', .25 * n), 1, .54)
    pel = {}
    for nm, rect, d in (('pel_t', (636, 356, 96, 84), 1), ('pel_b', (740, 356, 96, 84), -1)):
        w = pel[nm] = Fin(at, nm, rect, b, scl([(0, .004, -.012), (.25, .004, .000), (.6, .022, .009), (.9, .046, .014), (1, .060, .012)]), scl([(0, .036, -.012), (.25, .050, -.007), (.6, .064, -.001), (.9, .068, .006), (1, .061, .012)]),
                                 scl([(0, .0040), (.5, .0026), (1, .0006)]), o=K * np.array([.0160, -.0010, org - .4350]), S=(1, 0, 0), face=(0, d, 0), root=False, sink=.003)
        c, n, g, st = upper(w.P)
        if d < 0:
            c = mix(lower(w.P)[0], '#565a5c', ss(.15, .7, w.u + .2 * (n - .5)) * .85)
        w.put(c, 1, .54)

    # eye --------------------------------------------------------------------------------------------------------
    u0, v0 = float(b.u_of_s(es)), float(b.v_at(es, ey))
    c0, n0 = b.point(np.array([u0]), np.array([v0]))
    I = Eye(at, 'eye', (844, 356, 84, 84), (936, 356, 88, 40), b, c0[0], unit(n0[0] + [.2, .06, .25]), K * .0062, bulge=.62, lid=(1.60, .16), open_=.88, lift=-.06)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    fib = .6 * fbm(np.cos(an) * 8 + rr, np.sin(an) * 8 + 5, 3, 4) + .4 * vnoise(an * 20, rr * 5, 6)
    c = pwc([(0, '#2a241c'), (.5, '#4d4333'), (.8, '#6b6250'), (1, '#3a352c')], np.clip(rr + .5 * (fib - .5), 0, 1)) * (.75 + .5 * fib)[..., None]
    pup = np.hypot(I.X / .62, (I.Y + .12 * np.cos(I.X * 2.4)) / .40)
    c = mix(mix(c, '#06070a', 1 - ss(.92, 1.04, pup)), '#101114', ss(.86, .98, rr))
    I.ball.put(c, 1, .10, .10)
    n = fbm(I.lid.u * 40, I.lid.v * 6, 3, 8)
    I.lid.put(mix(skin.skin(I.lid.P), '#0e1013', ss(.55, .10, I.lid.v) * .9) * (1 + .3 * (n - .5))[..., None], 1, .45, 0, 1 - .3 * ss(.35, 0, I.lid.v))

    # meshes -----------------------------------------------------------------------------------------------------
    zero = lambda P, u, v: (0, 0, 0)
    flap = lambda P, u, v: (np.clip((np.abs(P[:, 0]) / K - .060) / .440, 0, 1) ** 1.25, 0, 0)
    sway = lambda P, u, v: (0, np.clip((-P[:, 2] / K + org - .47) / .485, 0, 1) ** 1.2, 0)
    curlw = lambda P, u, v: (0, 0, np.clip(u, 0, 1) ** 1.6)
    L = [Mesh() for _ in range(3)]
    rows = lambda n: (lambda v: .6 * v + .4 * (.5 - .5 * np.cos(np.pi * v)))(np.linspace(0, 1, n + 1))
    XS = ([0, .035, .070, .095, .108, .118, .130, .148, .172, .20, .232, .268, .305, .342, .378, .412, .442, .467, .486, .496, .5], [0, .045, .085, .108, .125, .155, .20, .25, .31, .375, .43, .475, .495, .5], [0, .07, .112, .14, .24, .36, .46, .5])
    CS = ((0, .008, .03, .07, .13, .21, .31, .43, .57, .72, .87, 1), (0, .03, .11, .25, .43, .67, 1), (0, .10, .36, 1))
    HS = ([0, .0014, .005, .011, .020, .031, .043, .056, .072, .100], [0, .005, .022, .056, .10], [0, .02, .10])

    def edges(up):
        """One line along the rim, lit from the front; the middle line stays in the middle."""
        def fix(P, N, u, v):
            P, N = P.copy(), N.copy()
            a = np.abs(P[:, 0]) / K
            k = (v <= 1e-6) & (a > .118)
            N[k] = unit(N[k] * [1, 0, 1] + [0, .02 * (1 if up else -1), 0])
            k = a < 1e-6
            P[k, 0] = 0; N[k, 0] = 0
            return P, unit(N)
        return fix
    for i, m in enumerate(L):
        sg = ((2, 2), (12, 10), (24, 24))[i]
        xs, cs = np.array(XS[i]) / .5, CS[i]
        dt.mesh(m, xs, cs, flap, both=True, sig=sg, fix=edges(True))
        db.mesh(m, np.concatenate([(1 - xs[::-1]) / 2, (1 + xs[1:]) / 2]), cs, flap, sig=sg, fix=edges(False))
        b.mesh(m, b.u_of_s(np.array(HS[i])), rows((14, 8, 4)[i]), zero, both=True, seam=True, sig=((2, 2), (16, 20), (30, 40))[i])
        mo.mesh(m, ((0, .06, .20, .42, .72, .94, 1), (0, .25, .9, 1), (0, .8, 1))[i], rows((14, 8, 4)[i]), zero, both=True, seam=True, pole=(0, 1))
    for w in lobes.values():
        w.mesh(L[0], [0, .05, .13, .24, .36, .49, .62, .74, .84, .91, .96, .988, 1], (0, .07, .24, .50, .78, 1), curlw)
        w.mesh(L[1], [0, .15, .45, .75, 1], (0, .3, 1), curlw, sink=.01)
        w.mesh(L[2], [0, .5, 1], (0, 1), curlw, sink=.02)
    tail.mesh(L[0], np.linspace(0, 1, 17) ** 1.15, 6, sway, fix=close_v); tail.mesh(L[1], 7, 3, sway, fix=close_v); tail.mesh(L[2], 3, 2, sway, fix=close_v)
    dors.mesh(L[0], (0, .10, .35, .65, .88, 1), (0, .10, .45, .8, 1), zero); dors.mesh(L[1], (0, .5, 1), (0, .4, 1), zero, sink=.01); dors.mesh(L[2], (0, 1), (0, 1), zero, sink=.02)
    for w in pel.values():
        w.mesh(L[0], (0, .25, .5, .75, .92, 1), (0, .15, .55, 1), zero); w.mesh(L[1], (0, .5, 1), (0, .5, 1), zero)
    I.mesh(L[0], 14, w=zero); I.mesh(L[1], 7, (1.,), None, zero)
    move = ('float r = sway.r, a = t * 1.9, H = .55 + .55 * k, w = r * r * (1.6 - .6 * r); p.y += H * (sin(a - r * 1.35) * w - .09 * sin(a)); '
            'p.y += (p.z - .3) * cos(a - r * 1.2) * w * .16 * H; p.x *= 1. - .055 * w * H * H * (1. + .5 * sin(a - 1.)); '
            'p.y += sin(a - 1.6 - sway.g * 1.8) * sway.g * .16 * H; p.x += sin(t * .8 - sway.g * 2.2) * sway.g * .16 + sin(t * .9 + p.z) * sway.b * .02 * sign(p.x); p.y += sin(t * 1.1) * sway.b * .025;')
    info = dict(common='Reef manta ray', latin='Mobula alfredi', length=4.6, speed=.9, move=move)
    return finish('manta', [(f'manta_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)


# ------------------------------------------------------------------ scalloped hammerhead (Sphyrna lewini), 3 m
def hammerhead(path):
    """The hammer and the trunk are one skin: in front the sections run out into a thick plate. COLOR_0 as for the reef shark."""
    K, at = 3.0, Atlas(1024, 1024)
    ES, EY, ER = .0455, .0068, .0056                                      # eyes on the ends of the hammer

    def sec(s, th, x, y):
        t, b_, w = top_(s), bot_(s), wid_(s)
        k = ss(.130, .088, s)
        e = np.minimum(.0092, (t - b_) * .46)
        ym = np.clip(.0062 + 0 * s, b_ + e, t - e)
        X = w * np.sin(th)
        q = np.clip(X / np.maximum(w, 1e-9), 0, 1)
        r = np.sqrt(np.maximum(1 - q ** 7, 0)); g = np.exp(-(X / (.042 + .25 * np.maximum(s - .06, 0))) ** 2)
        Y = np.where(th <= np.pi / 2, ym + e * r + (t - ym - e) * g * r, ym - e * r - (ym - e - b_) * g * r)
        return x * (1 - k) + X * k, y * (1 - k) + Y * k
    top = [(.0015, .0100), (.006, .0148), (.015, .0190), (.030, .0232), (.050, .0274), (.075, .0322), (.10, .0392), (.14, .0520), (.19, .0670), (.25, .0800), (.30, .0850), (.35, .0835), (.42, .0760), (.50, .0645), (.58, .0520), (.65, .0400), (.70, .0310), (.735, .0245), (.77, .0205), (.80, .0190), (.84, .0190)]
    bot = [(.0015, .0010), (.006, -.0035), (.015, -.0070), (.030, -.0108), (.050, -.0165), (.070, -.0245), (.090, -.0335), (.12, -.0435), (.17, -.0525), (.24, -.0575), (.32, -.0580), (.40, -.0545), (.50, -.0465), (.58, -.0380), (.65, -.0295), (.70, -.0235), (.735, -.0200), (.77, -.0180), (.80, -.0175), (.84, -.0180)]
    wid = [(.0010, .0200), (.004, .0400), (.010, .0620), (.018, .0850), (.026, .1050), (.033, .1210), (.040, .1310), (.050, .1360), (.061, .1345), (.070, .1260), (.077, .1080), (.083, .0850), (.088, .0680), (.094, .0565), (.102, .0510), (.120, .0500), (.15, .0535), (.19, .0590), (.25, .0640), (.32, .0645), (.40, .0595), (.50, .0485), (.58, .0360), (.65, .0255), (.70, .0185), (.735, .0142), (.77, .0105), (.80, .0060), (.84, .0014)]
    top_, bot_ = outline_(top, bot, (0, .0055)); wid_ = outline_(wid, [(a, -c) for a, c in wid], (0, 0))[0]
    b = Body(at, (0, 0, 1024, 480), K, end=.812, nose=(0, .0055), top=top, bot=bot, wid=wid, sec=sec,
             mid=[(0, .42), (.10, .42), (.30, .46), (.60, .50), (.84, .50)], kt=[(0, .92), (.15, .92), (.32, 1.10), (.5, 1.05), (.84, 1.)], kb=[(0, .8), (.12, .72), (.2, .80), (.35, .86), (.6, .95), (.84, 1.)],
             dens=[(0, .42), (.03, .60), (.06, .55), (.10, .70), (.13, 1.5), (.24, 1.45), (.34, 1.0), (.84, .85)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    under = ss(-.1, -.5, b.N0[..., 1])
    # scallops of the front edge: one notch in the middle, one half way, one at the nostril
    notch = .0058 * bell(x, .0100) + .0062 * bell(x - .0540, .0095) + .0060 * bell(x - .1015, .0070) - .0022 * bell(x - .029, .013) - .0022 * bell(x - .078, .013)
    f = ss(.050, .004, s - .22 * x * x / .136)
    b.move(np.stack([0 * x, 0 * x, -K * notch * f], -1))
    # mouth under the head, slightly open
    xc = .0400
    e = np.clip(x / xc, 0, 1.4)
    sm = .0790 + .0300 * e ** 2.2
    gap = .0080 * np.clip(1 - e ** 2.6, 0, 1) ** .7
    low = y < b.bot(s) + .5 * (b.top(s) - b.bot(s))
    q = (s - sm) / np.maximum(gap, 1e-5)
    m_in = ((q > 0) & (q < 1) & (e < 1) & low).astype(F)
    d_up, d_lo = s - sm, s - sm - gap
    on = low * (1 - ss(.95, 1.04, e))
    lipu, lipl = bell(d_up + .0022, .0030) * (d_up < 0) + (d_up >= 0) * bell(d_up, .0008), bell(d_lo - .0030, .0036)
    re = np.linalg.norm((b.P0 / K - [.1352, EY, .5 - ES]) * [1.5, 1., 1.], axis=-1) / ER
    b.lift(K * (.0016 * bell(re, 1.9) - .0010 * bell(re, .8)
                + .0016 * bell(np.hypot((s - .040) / 1.5, (x - .075) / 2.), .014) * (y > .006) - .0014 * bell(np.hypot(s - .062, (x - .070) / 2.2), .012)))
    b.carve(K * (-.0050 * blur(m_in * np.sin(np.pi * np.clip(q, 0, 1)) ** .6, 1.2) + on * (.0010 * lipu + .0014 * lipl)))
    b.finish_shape()
    G, gl = np.zeros(s.shape, F), np.zeros(s.shape, F)
    for i, g in enumerate((.1800, .1945, .2085, .2205, .2305)):
        y0, h = .0125 - .0012 * i, .0215 - .0012 * abs(i - 1.5)
        k = (y - y0) / h
        d = s - (g + .0042 * k * k + .0016 * k)
        w = np.sqrt(np.clip(1 - np.abs(k) ** 3, 0, 1))
        G += w * (.0016 * np.where(d < 0, ss(-.0125, 0, d), 0) - .0030 * bell(d - .0006, .0011) - .0012 * np.where(d >= 0, np.exp(-d / .004), 0))
        gl = np.maximum(gl, w * bell(d - .0005, .0009))
    b.carve(K * G)
    fe = b.P[..., 2] / K                                                  # nostril slit and the groove that runs inwards from it along the front edge
    edge = np.abs(y - .0035)
    nos = bell(np.hypot((x - .1040) / 2.4, edge / 1.2), .0026) * ss(.055, .035, s)
    gr_ = bell(y - .0025, .0012) * ss(.052, .066, x) * ss(.104, .098, x) * ss(.05, .03, s)
    b.carve(K * (-.0022 * nos - .0008 * gr_))
    por = (1 - ss(.10, .20, cells(b.u * 420, b.v * 150, 5, .9)[0])) * (cells(b.u * 420, b.v * 150, 5, .9)[1] < .20) * ss(.105, .08, s) * (y < .004)
    lat = bell(y - (b.bot(s) + (b.top(s) - b.bot(s)) * pw([(.1, .70), (.3, .66), (.6, .60), (.8, .55)], s)), .0009) * ss(.14, .2, s) * ss(.82, .7, s)
    pit = bell(np.hypot((s - .752) / .010, (b.h - 1) / .09), 1.)
    b.carve(K * (-.0006 * por - .00008 * lat - .0030 * pit))
    # colour: bronze grey, white below
    n, g, st = shark_skin(b.P, None, 5)
    line = pw([(0, .0030), (.05, .0010), (.09, -.0060), (.13, -.0120), (.18, -.0180), (.23, -.0290), (.30, -.0270), (.40, -.0230), (.50, -.0200), (.60, -.0130), (.72, -.0080), (.84, -.0100)], s)
    dl = y - line + .0060 * (fbm(b.P[..., 2] * 5, y * 30, 3, 9) - .5) * 2 + .0018 * (st - .5) * 2
    up = ss(-.0075, .0110, dl)
    back = pwc([(0, '#968d78'), (.30, '#847b67'), (.60, '#6f6755'), (1, '#575144')], np.clip(ss(-.005, .080, y - line) + .22 * (n - .5) + .35 * ss(.12, .05, s), 0, 1))
    c = mix(pwc([(0, '#d6d1c3'), (1, '#eeebe2')], np.clip(n * .5 + .5 * under, 0, 1)), back, up)
    c = mix(c, '#8d8574', ss(.115, .070, s) * (1 - up) * ss(.05, .11, x) * .45)                       # the ends of the hammer are dusky below
    c = c * (1 + .16 * (n - .5) + .09 * (g - .5) + .10 * (st - .5) * up)[..., None]
    c = mix(c, c * .74, bell(b.N[..., 1] - 1, .35)[..., None] * .35)
    sc = strokes(b.P[..., 2], b.P[..., 1], 30, 17, (-.75, 1.2, -.10, .24), (.03, .15), (.0009, .0020), 0., .5)
    c = mix(c, c * 1.22 + .03, sc * .50 * up); b.carve(-.0007 * sc)
    c = mix(c, '#4b463c', np.clip(gl * 1.15, 0, 1) * .85); c = c * (1 - .22 * np.clip(-G / .003, 0, 1))[..., None]
    c = mix(c, '#2b2620', nos * .85); c = mix(c, c * .6, gr_ * .7); c = mix(c, c * .5, por * .6); c = c * (1 - .045 * lat)[..., None]
    c = mix(c, '#b98f86', on * (bell(d_up - .0002, .0014) + bell(d_lo, .0013)) * (e < 1) * .55); c = mix(c, '#2a1614', m_in * ss(0, .25, q) * .96)
    b.put(c, 1, .50 + .10 * (g - .5) - .06 * under, 0, 1 - .75 * m_in * ss(0, .3, q) - .35 * np.clip(gl, 0, 1) - .30 * bell(re - 1.2, .5) - .10 * under)

    # fins ---------------------------------------------------------------------------------------------------------------------------------------
    scl = lambda d: {k: [(r,) + tuple(K * q for q in v) for r, *v in rows] for k, rows in d.items()}
    pec = dict(le=[(0, -.010, -.030), (.10, .0000, .0000), (.30, .0140, .0380), (.55, .0360, .0810), (.80, .0640, .1180), (.93, .0830, .1345), (1, .0940, .1400)],
               te=[(0, .060, -.030), (.10, .0650, -.0030), (.17, .0840, .0090), (.24, .0880, .0210), (.36, .0800, .0410), (.55, .0790, .0780), (.80, .0830, .1160), (.93, .0905, .1342), (1, .0950, .1405)], th=[(0, .0072), (.10, .0068), (.35, .0050), (.7, .0029), (.93, .0014), (1, .0006)])
    pel = dict(le=[(0, -.006, -.016), (.2, .001, .002), (.5, .0130, .0165), (.8, .0260, .0300), (1, .0350, .0365)], te=[(0, .036, -.016), (.2, .0430, .0010), (.32, .0620, .0045), (.42, .0600, .0110), (.6, .0500, .0200), (.85, .0410, .0325), (1, .0362, .0375)], th=[(0, .0040), (.4, .0028), (1, .0006)])
    droop = lambda r, c: -K * .014 * r ** 2.2 + K * .0030 * np.sin(np.pi * c) * r
    fins = {}
    for nm, rect, f in (('pec_t', (0, 488, 400, 196), 1), ('pec_b', (408, 488, 400, 196), -1)):
        fins[nm] = Fin(at, nm, rect, b, **scl(pec), o=K * np.array([.0420, -.0290, .5 - .2200]), S=(np.cos(.33), -np.sin(.33), -.10), C=(0, -.08, -1), face=(0, f, 0), bow=droop, fil=K * .0085, sink=.003)
    for nm, rect, f in (('pel_t', (0, 860, 168, 100), 1), ('pel_b', (176, 860, 168, 100), -1)):
        fins[nm] = Fin(at, nm, rect, b, **scl(pel), o=K * np.array([.0250, -.0360, .5 - .5080]), S=(.78, -.62, 0), face=(0, f, 0), fil=K * .0050, sink=.0025)
    med = dict(
        d1=((816, 488, 200, 196), (0, .0730, .5 - .3000), 1, dict(le=[(0, -.030, -.034), (.14, .0010, .0030), (.36, .0230, .0400), (.60, .0490, .0830), (.80, .0680, .1130), (.92, .0810, .1270), (1, .0900, .1320)],
             te=[(0, .078, -.040), (.14, .0960, -.0030), (.20, .1120, .0000), (.26, .1070, .0090), (.40, .0950, .0300), (.60, .0860, .0720), (.80, .0855, .1060), (.92, .0895, .1240), (1, .0915, .1318)], th=[(0, .0080), (.2, .0062), (.6, .0036), (1, .0008)])),
        d2=((352, 860, 136, 84), (0, .0350, .5 - .6550), 1, dict(le=[(0, -.012, -.012), (.2, .0010, .0015), (.6, .0140, .0140), (.9, .0240, .0225), (1, .0290, .0245)], te=[(0, .024, -.016), (.2, .0320, -.0050), (.30, .0640, -.0060), (.38, .0560, .0000), (.58, .0400, .0070), (.85, .0320, .0195), (1, .0305, .0246)], th=[(0, .0036), (.4, .0024), (1, .0005)])),
        an=((496, 860, 136, 84), (0, -.0265, .5 - .6400), -1, dict(le=[(0, -.010, -.012), (.2, .0010, .0010), (.6, .0220, .0170), (.9, .0380, .0300), (1, .0450, .0330)], te=[(0, .044, -.014), (.2, .0520, -.0040), (.30, .0770, -.0020), (.40, .0680, .0030), (.6, .0500, .0080), (.85, .0460, .0230), (1, .0462, .0332)], th=[(0, .0036), (.4, .0024), (1, .0005)])))
    for nm, (rect, o_, u_, d) in med.items():
        fins[nm] = Fin(at, nm, rect, b, **scl(d), o=K * np.array(o_), S=(0, u_, 0), face=(1, 0, 0), fil=K * (.0085 if nm == 'd1' else .0050), sink=.003)
    cau = dict(le=[(0, .2480, .1580), (.06, .2210, .1420), (.18, .1640, .1060), (.32, .0960, .0640), (.44, .0390, .0290), (.52, .0060, .0100), (.58, -.0010, -.0050), (.64, .0030, -.0190), (.74, .0190, -.0480), (.86, .0410, -.0800), (.95, .0570, -.0990), (1, .0680, -.1070)],
               te=[(0, .2490, .1570), (.035, .2440, .1430), (.07, .2330, .1290), (.10, .2090, .1240), (.13, .2050, .1140), (.18, .1910, .0950), (.32, .1370, .0450), (.44, .0960, .0080), (.52, .0820, -.0100), (.58, .0770, -.0220), (.64, .0730, -.0360), (.74, .0685, -.0590), (.86, .0650, -.0850), (.95, .0668, -.1010), (1, .0690, -.1075)],
               th=[(0, .0008), (.06, .0018), (.18, .0034), (.32, .0052), (.46, .0078), (.56, .0085), (.64, .0068), (.75, .0040), (.9, .0018), (1, .0007)])
    fins['cau'] = Fin(at, 'cau', (0, 692, 744, 160), b, **scl(cau), o=K * np.array([0, 0, .5 - .7480]), S=(0, 1, 0), face=(1, 0, 0), root=False, prof=(.55, 1.0))
    for nm, f in fins.items():
        n, g, st = shark_skin(f.P, None, 5)
        r, te = f.u, f.te / K
        bk = pwc([(0, '#8b8270'), (.5, '#7a7261'), (1, '#686152')], np.clip(.35 + .5 * n + .25 * r, 0, 1))
        if nm in ('pec_b', 'pel_b'):
            c = mix('#e2dfd5', '#d6d2c6', n)
            c = mix(c, '#2f2b26', np.clip(ss(.74, .93, r + .12 * (n - .5)), 0, 1) * (.92 if nm == 'pec_b' else .5))
        elif nm == 'cau':
            c = mix(bk, '#4b463c', ss(.22, .10, r) * .45 + ss(.012, .002, te) * .4)
        else:
            c = mix(bk, '#4b463c', ss(.75, 1., r) * .4 + ss(.008, .002, te) * ss(.2, .5, r) * .35)
        c = mix(b.skin(f.P), c, ss(-.006 if nm == 'pec_t' else 0, .005 if nm == 'pec_t' else .016, f.root / K + .006 * (n - .5))) if f.rooted else mix(b.skin(f.P), c, ss(.004, .034, -f.P[..., 2] / K - .248 + np.abs(f.P[..., 1] / K) * .9))
        c = c * (1 + .14 * (n - .5) + .08 * (g - .5))[..., None]
        rib = np.sin(r * 190 + 4 * n) * ss(.25, .7, f.v) * ss(.1, .3, r)
        f.carve(.00012 * rib + .0004 * (g - .5))
        f.put(c * (1 - .015 * rib)[..., None], 1, .50 + .08 * (g - .5), 0, 1 - .30 * np.exp(-f.root / (K * .010)) if f.rooted else 1.)

    # eyes ---------------------------------------------------------------------------------------------------------------------------------------------
    p0, n0, _, _ = b.near(K * np.array([[.150, EY, .5 - ES + .004]]))
    I = Eye(at, 'eye', (816, 692, 112, 112), (816, 812, 200, 40), b, p0[0], unit(n0[0] + [.8, .05, .30]), K * ER, bulge=.62, lid=(1.45, .16), open_=.94, lift=-.10)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    fib = .6 * fbm(np.cos(an) * 9 + rr, np.sin(an) * 9 + 5, 3, 4) + .4 * vnoise(an * 22, rr * 5, 6)
    iris = pwc([(0, '#75694a'), (.45, '#b5a67e'), (.75, '#cfc6a6'), (1, '#8d836a')], np.clip(rr + .5 * (fib - .5), 0, 1)) * (.75 + .5 * fib)[..., None]
    slit = np.hypot(I.X / (.24 + .05 * np.abs(I.Y)), I.Y / .62)
    iris = mix(iris, '#2e2c22', bell(slit - 1.05, .16) * .7); iris = mix(iris, '#050608', 1 - ss(.90, 1.02, slit)); iris = mix(iris, '#1a1816', ss(.86, .98, rr))
    I.ball.put(iris, 1, .10)
    I.lid.put(mix(b.skin(I.lid.P), '#26221d', ss(.30, .04, I.lid.v) * .85), 1, .42, 0, 1 - .35 * ss(.35, 0, I.lid.v))
    b.dab('#17140f', 1 - ss(.70, .95, re), .15)
    flat_rect(at, 'tooth', (936, 692, 48, 24), lambda u, v: (pwc([(0, '#c9bfae'), (.3, '#ebe6da'), (1, '#f7f5ee')], u), .25))

    def jaw(m, n, up):
        t = (np.arange(n) + .5) / n * .84
        xx = xc * t
        sg = .0790 + .0300 * t ** 2.2 + (0 if up else .0080 * np.clip(1 - t ** 2.6, 0, 1) ** .7)
        base, _, _, _ = b.near(K * np.stack([xx, b.bot(sg) + .004, .5 - sg], 1))
        base = np.stack([K * xx * .985, base[:, 1] + (.0014 if up else .0008) * K, K * (.5 - sg)], 1)
        h = K * (.0048 if up else .0036) * (1 - .55 * t) * np.random.default_rng(5 + up).uniform(.82, 1.12, n)
        d = unit(np.stack([-.10 * t, (-1. if up else .92) + 0 * t, -(.62 if up else -.16) + 0 * t], 1))
        cones(m, at, 'tooth', base - d * (h * .35)[:, None], base + d * (h * .80)[:, None], h * .34, seg=3, both=True, flat=.55, side=(0, 0, 1))

    # meshes ----------------------------------------------------------------------------------------------------------------------------------------------
    bend = lambda z: np.clip((.5 - z / K - .10) / .90, 0, 1) ** 1.7
    wb = lambda P, u, v: (bend(P[:, 2]), 0, 0)
    wf = lambda P, u, v: (bend(P[:, 2]), np.clip(u, 0, 1) ** 1.5, 0)
    L = [Mesh() for _ in range(3)]
    st0 = [0, .0014, .0050, .0110, .0185, .0265, .0335, .0400, .0470, .0550, .0625, .0695, .0755, .0805, .0850, .0895, .0950, .1030, .1140, .130, .150, .175, .200, .230, .265, .300, .340, .380, .425, .470, .515, .560, .605, .645, .682, .715, .745, .775, .795, .8115]
    st1 = [0, .006, .020, .034, .047, .061, .073, .083, .092, .104, .135, .18, .24, .31, .38, .46, .54, .61, .68, .74, .78, .802]
    st2 = [0, .014, .048, .074, .092, .16, .30, .46, .62, .74, .795]
    b.mesh(L[0], b.u_of_s(np.array(st0)), [0, .07, .16, .26, .36, .44, .49, .54, .62, .72, .81, .90, 1], wb, both=True, seam=True, sig=(2, 2), pole=(1, 0))
    b.mesh(L[1], b.u_of_s(np.array(st1)), [0, .16, .34, .47, .56, .72, .88, 1], wb, both=True, seam=True, sig=(10, 8), pole=(1, 0))
    b.mesh(L[2], b.u_of_s(np.array(st2)), [0, .28, .50, .76, 1], wb, both=True, seam=True, sig=(16, 12), pole=(1, 0))
    V0, V1, V2 = (0, .035, .13, .30, .55, .80, 1), (0, .10, .45, 1), (0, .35, 1)
    dens = dict(pec_t=(8, 4, 2), pec_b=(8, 4, 2), pel_t=(5, 2, 1), pel_b=(5, 2, 1), d1=(8, 4, 2), d2=(5, 2, 1), an=(5, 2, 1))
    for nm, f in fins.items():
        if nm == 'cau':
            f.mesh(L[0], [0, .035, .07, .10, .13, .18, .25, .32, .38, .44, .50, .56, .62, .68, .74, .80, .86, .92, .97, 1], (0, .04, .14, .32, .55, .80, 1), wb)
            f.mesh(L[1], [0, .07, .12, .22, .34, .44, .52, .60, .72, .86, 1], (0, .14, .5, 1), wb)
            f.mesh(L[2], [0, .12, .36, .52, .66, 1], (0, .4, 1), wb)
            continue
        for m, k, vs in zip(L, dens[nm], (V0, V1, V2)):
            if nm in ('pel_t', 'pel_b', 'd2', 'an'):
                vs = {7: (0, .06, .35, .70, 1), 4: (0, .4, 1), 3: (0, 1)}[len(vs)]
            us = np.linspace(0, 1, k + 1) if k < 3 else np.concatenate([[0, .30 / k, .75 / k], np.linspace(1.5 / k, 1, k - 2)]) if k > 6 else np.concatenate([[0, .5 / k], np.linspace(1.3 / k, 1, k - 1)])
            f.mesh(m, us, vs, wf if nm[0] == 'p' else wb, sink=None if m is L[0] else K * (.004 if m is L[1] else .012))
    I.mesh(L[0], 14, w=wb); I.mesh(L[1], 7, (1.0,), None, wb)
    jaw(L[0], 9, True); jaw(L[0], 7, False)
    info = dict(common='Scalloped hammerhead', latin='Sphyrna lewini', length=3.0, speed=1.0, move=shark_move(3.0, 3.6, .045))
    return finish('hammerhead', [(f'hammerhead_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), info=info)


SHARKS = dict(reef_shark=reef_shark, manta=manta, hammerhead=hammerhead)
