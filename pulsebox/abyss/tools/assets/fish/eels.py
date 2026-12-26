"""Eels: green moray, gulper eel, garden eels. s = distance behind the snout, y = height, in body lengths (z = (org - s) * K)."""
from kit import *


def eel_move(K, org, w, wave, head, grow, extra='', pre=''):
    """GLSL: a wave runs down the whole body, stronger with effort k; every section turns with it. head: amplitude at the snout, grow: how much
    more at the tail tip (both in lengths). pre runs before the bend (jaws, fins), extra after it."""
    return (f'float s = {org:.2f} - p.z / {K:.3f}, e = mix(.04, 1., k); {pre}'
            f'float f = t * {w:.2f} * mix(.55, 1., k) - s * {wave:.2f}, A = {K:.3f} * e * ({head:.4f} + {grow:.4f} * s), m = ({wave:.2f} * cos(f) * A - sin(f) * {K * grow:.4f} * e) / {K:.3f}, q = inversesqrt(1. + m * m); '
            f'p.z += s * {K * .10:.4f} * k; p.z -= p.x * m * q; p.x = sin(f) * A + p.x * q; {extra}')


# ------------------------------------------------------------------ green moray (Gymnothorax funebris), 1.6 m, straight along Z
def moray(path):
    """COLOR_0: R = fin edge (dorsal and anal), G = lower jaw (1 at the chin), B = throat (breathing)."""
    K, at, org = 1.6, Atlas(1024, 512), .5
    CS, ES, EY, ER = .0640, .0310, .0082, .0049
    HF = [(.082, 0), (.098, .0050), (.120, .0115), (.17, .0160), (.30, .0180), (.60, .0190), (.80, .0185), (.92, .0155), (.97, .0110), (.99, .0060), (1, .0016)]
    HA = [(.42, 0), (.45, .0045), (.52, .0085), (.70, .0108), (.85, .0112), (.93, .0104), (.97, .0084), (.99, .0050), (1, .0016)]

    def sec(s, th, x, y):
        up = th <= np.pi / 2
        xf = np.where(up, .0027, .0023) * pw([(0, 1), (.7, 1), (.9, .75), (1, .35)], s)
        return x, y + np.where(up, pw(HF, s), -pw(HA, s)) * np.exp(-(x / xf) ** 2)
    b = Jawed(at, (0, 0, 1024, 352), K, end=1., nose=(0, .0002), org=org, sec=sec,
              top=[(.0016, .0060), (.005, .0094), (.012, .0126), (.022, .0163), (.031, .0199), (.045, .0256), (.060, .0318), (.075, .0372), (.090, .0408), (.110, .0422), (.16, .0412), (.25, .0398), (.35, .0380), (.45, .0358), (.55, .0328), (.65, .0288), (.75, .0236), (.85, .0168), (.93, .0098), (.98, .0040), (1, .0006)],
              bot=[(.0016, -.0062), (.005, -.0098), (.012, -.0128), (.022, -.0156), (.031, -.0182), (.045, -.0228), (.060, -.0280), (.078, -.0340), (.100, -.0388), (.135, -.0412), (.18, -.0418), (.25, -.0414), (.35, -.0398), (.45, -.0374), (.55, -.0341), (.65, -.0297), (.75, -.0242), (.85, -.0172), (.93, -.0100), (.98, -.0040), (1, -.0006)],
              wid=[(.0016, .0056), (.005, .0086), (.012, .0112), (.022, .0134), (.031, .0154), (.045, .0188), (.060, .0226), (.074, .0258), (.085, .0282), (.105, .0304), (.135, .0316), (.18, .0308), (.25, .0296), (.35, .0276), (.45, .0246), (.55, .0208), (.65, .0166), (.75, .0124), (.85, .0080), (.93, .0042), (.98, .0016), (1, .0004)],
              mid=[(0, .5), (.05, .46), (.12, .47), (.3, .5), (1, .5)], kt=[(0, .85), (.05, .85), (.10, .80), (.2, .92), (.5, 1.), (1, 1.)], kb=[(0, .82), (.06, .82), (.14, .85), (.3, .95), (1, 1.)],
              dens=[(0, 3.6), (.075, 3.3), (.15, 2.4), (.22, .95), (1, .62)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    line = [(0, -.0002), (.004, -.0014), (.012, -.0030), (.022, -.0040), (.034, -.0056), (.048, -.0086), (CS, -.0128), (.080, -.0145), (.14, -.011), (.3, -.004), (1, 0)]
    hy, hs, ang = -.0105, CS + .010, np.radians(7.5)

    def jaw(P):
        S = org - P[..., 2] / K
        a = ang * ss(CS + .020, CS - .016, S)
        dy, dz = P[..., 1] - hy * K, P[..., 2] - (org - hs) * K
        return np.stack([0 * dy, dy * np.cos(a) - dz * np.sin(a) - dy + .0010 * K * np.sin(np.pi * np.clip(S / CS, 0, 1)) * -1., dy * np.sin(a) + dz * np.cos(a) - dz], -1)
    b.open_mouth(line, CS, lambda P: np.stack([0 * P[..., 0], .0014 * K * np.sin(np.pi * np.clip((org - P[..., 2] / K) / CS, 0, 1)), 0 * P[..., 0]], -1), jaw, lip=.0052, depth=.85)
    d = b.gape_d / K
    on = ss(CS + .004, CS - .004, s)
    # muscles of the jaw and nape, brow, gill opening
    gs, gy = .1330, -.0135
    rg = np.hypot((s - gs) / .0046, (y - gy) / .0060)
    re = np.hypot(s - ES, y - EY) / ER
    D = .0010 * bell(d - .0028, .0026) * on + .0008 * bell(d + .0026, .0022) * on
    D += .0010 * bell(np.hypot((s - ES) / 1.5, y - EY - .0075), .0040) - .0021 * bell(re, 1.25) + .0008 * bell(np.hypot((s - ES) / 1.6, y - EY + .0060), .0040)
    D += .0030 * bell(np.hypot((s - .083) / 1.3, y - .012), .015) - .0016 * bell(np.hypot((s - .058) / 1.2, y - .010), .010)
    D += -.0062 * bell(rg, .85) + .0016 * bell(rg - 1.65, .55) + .0034 * bell(np.hypot((s - .108) / 1.5, y + .024), .016)
    b.lift(K * D)
    b.finish_shape(3)

    # skin: fine ripples over the nape and flanks, folds that run together at the gill -----------------------------------------------
    P = b.P0
    n1, n2, n3 = fbm3(P * 5.5, 4, 3), fbm3(P * 26, 3, 4), fbm3(P * 150, 2, 6)
    z, arc = P[..., 2], b.v * b.section(b.s[0])[2][-1][None] * K
    w1, w2 = fbm(z * 55, arc * 26, 4, 7) - .5, fbm(z * 30, arc * 60, 3, 9) - .5
    rip = np.sin(2 * np.pi * (z / .0041 + 4.2 * w1 + 1.9 * w2 + .16 * np.sin(arc * 420 + 12 * w1)))
    rip = rip * (.30 + 1.2 * ss(.40, .62, fbm(z * 26, arc * 26, 3, 12)))
    amt = ss(.050, .085, s) * pw([(0, 1.), (.17, 1.), (.30, .62), (.7, .45), (1, .25)], s)
    r, ph = np.hypot((s - gs) / 1.25, y - gy), np.arctan2(y - gy, (gs - s))
    fan = np.sin(ph * 27. + 9. * (fbm(ph * 2.6, r * 70, 3, 5) - .5) * 2)
    fold = ss(.0065, .013, r) * ss(.066, .034, r) * ss(.30, -.12, ph) * ss(-2.3, -1.5, ph) * ss(gs + .012, gs - .002, s)
    pores = (1 - ss(.08, .30, cells(z * 420, arc * 420, 5, .95)[0])) * ss(.38, .66, fbm(z * 40, arc * 40, 3, 23))
    chaf = np.sin(2 * np.pi * (d * K / .0026 + 1.6 * (fbm(z * 60, arc * 160, 3, 18) - .5) * 2)) * ss(CS + .03, CS - .01, s) * ss(.0030, .0060, np.abs(d)) * ss(.45, .65, fbm(z * 50, arc * 90, 3, 19))
    crow = np.sin(np.arctan2(y - line_y(line, CS), s - CS + 1e-6) * 9.) * bell(np.hypot(s - CS - .008, y - line_y(line, CS) + .001), .007) * ss(CS - .002, CS + .004, s)
    fin = np.clip((np.abs(y) - np.where(y > 0, b.top(s), -b.bot(s))) / .006, 0, 1)
    ray = np.sin(2 * np.pi * (z / .0088 - np.abs(y) / .030)) * fin
    por = np.zeros(s.shape, F)
    for a, h in ((.0072, .0062), (.0135, .0054), (.0205, .0048), (.0275, .0044), (.0075, -.0052), (.0150, -.0068), (.0235, -.0085), (.0330, -.0110), (.0430, -.0142)):
        por = np.maximum(por, bell(np.hypot(s - a, d + (h if h > 0 else h)), .00062))
    hole = np.hypot(s - .0250, y - .0136) / .0013                              # rear nostril, above the front of the eye
    b.carve(.00017 * rip * amt * (1 - fold) * (1 - .6 * fin) + .00045 * fan * fold + .0005 * crow + .00022 * (n3 - .5) - .00007 * pores - .00009 * chaf * (d > 0) + .00014 * ray + .0005 * (n2 - .5) - .0007 * por - .0022 * bell(hole, .7) + .0007 * bell(hole - 1.5, .45))
    # colour: an even yellow-green, darker toward the tail, brownish round the snout
    c = pwc([(0, '#50521f'), (.35, '#6a6b29'), (.65, '#807d35'), (1, '#96914a')], np.clip(.52 + 1.15 * (n1 - .5) + .45 * (n2 - .5) - .16 * ss(.3, 1., s) + .10 * ss(.0, -.6, b.N0[..., 1]), 0, 1))
    c = mix(c, '#7d6c34', ss(.030, .004, s) * (.25 + .5 * n2) + .22 * ss(.55, .75, fbm3(P * 14, 3, 21)) * ss(.09, .03, s))
    c = mix(c, '#434b1a', np.clip(.5 - .5 * rip, 0, 1) ** 2 * amt * .34 * (1 - fold)); c = mix(c, '#45481c', np.clip(-fan, 0, 1) ** 1.5 * fold * .42); c = mix(c, '#434b1a', np.clip(-crow, 0, 1) * .5)
    c = mix(c, '#a3a650', ss(.25, 1., fin) * ss(.4, .7, n2) * .35); c = c * (1 + .05 * ray + .16 * (n3 - .5) - .10 * pores - .05 * np.clip(-chaf, 0, 1))[..., None]
    sc = strokes(z, P[..., 1], 16, 8, (-.6, .72, -.06, .07), (.012, .05), (.0006, .0013), 0., .9)
    c = mix(c, '#b4b47c', sc * .40); b.carve(-.0003 * sc)
    c = mix(c, '#2a2c14', por * .75); c = mix(c, '#1d1d12', (1 - ss(.55, 1.15, hole)) * .95); c = mix(c, '#5c5426', bell(hole - 1.7, .5) * .45)
    c = mix(c, '#14140e', (1 - ss(.62, 1.02, rg)) * .97); c = mix(c, '#4c4a20', bell(rg - 1.35, .35) * .55)
    c = mix(c, '#5b5a2a', bell(d, .0011) * on * .55); c = mix(c, '#3b3b22', bell(re - 1.0, .55) * .45)
    ao = 1 - .75 * (1 - ss(.6, 1.2, rg)) - .30 * np.clip(-fan, 0, 1) * fold - .35 * np.clip(1 - np.abs(d) / .0016, 0, 1) * on - .12 * np.clip(-rip, 0, 1) * amt
    b.R = (b.R * ss(.55, 1.05, rg)).astype(F)
    b.put(c, 1, .47 + .10 * (n2 - .5) + .06 * ss(.0, .5, rip) * amt, 0, ao)

    # mouth ---------------------------------------------------------------------------------------------------------------------------
    maws = [b.maw(at, 'palate', (0, 360, 256, 72), 0, [(0, .0010), (.012, .0040), (.035, .0062), (CS, .0060), (.085, .0010)], .092, .0008), b.maw(at, 'floor', (0, 436, 256, 72), 1, [(0, -.0010), (.012, -.0036), (.035, -.0055), (CS, -.0060), (.085, -.0010)], .092, .0008)]
    for q in maws:
        n, m = fbm3(q.P * 60, 3, 5), fbm3(q.P * 200, 2, 6)
        c = pwc([(0, '#a89a86'), (.35, '#8a7d70'), (.7, '#4c4240'), (1, '#1a1516')], np.clip(q.u * 1.05 + .3 * (n - .5), 0, 1))
        c = mix(c, '#7c7a3a', ss(.22, .02, q.v) * .8)
        c = mix(c, '#70635c', ss(.60, .80, np.sin(q.u * 60 + 6 * n) * .5 + .5) * .25)
        q.carve(.0007 * (n - .5) + .0002 * (m - .5)); q.put(c, 1, .32, 0, np.clip(1 - .9 * q.u - .15 * np.sin(np.pi * q.v), .1, 1))
    flat_rect(at, 'tooth', (264, 360, 40, 20), lambda u, v: (pwc([(0, '#b9ae98'), (.25, '#e4ddcb'), (1, '#f4f1e8')], u), .22))

    def teeth(m, up, big, small, seg):
        """Long fangs in front, a row of small ones along the jaw."""
        rng = np.random.default_rng(4 + up)
        S = np.concatenate([.0026 + .0165 * np.linspace(0, 1, big) ** 1.15 + (0 if up else .0012), np.linspace(.0225, CS - .012, small)])
        h = np.concatenate([np.array([.0034, .0050, .0046, .0052, .0036])[:big] * (1 if up else .85), np.full(small, .0016)]) * K * rng.uniform(.88, 1.1, len(S))
        a = b.lips(S, 0 if up else 1)
        t = unit(np.gradient(a, axis=0))
        inn = np.stack([-np.ones(len(S)), 0 * S, -.35 * ss(.012, .0, S)], 1)
        a = a + inn * (.0020 * K) + np.array([0, .0008 if up else -.0008, 0]) * K
        dr = unit(np.stack([-.16 + 0 * S, np.full(len(S), -1. if up else 1.), -.30 + 0 * S], 1) if up else np.stack([-.10 + 0 * S, 1. + 0 * S, -.20 + 0 * S], 1))
        wt = (lambda P, U, V: (0, 0, 0)) if up else (lambda P, U, V: (0, jk(P), 0))
        cones(m, at, 'tooth', a - dr * (h * .25)[:, None], a + dr * h[:, None], h * np.where(h > .004, .21, .30), seg=seg, both=True, bend=dr * 0 + np.array([0, 0, 1.]) * (h * .09)[:, None], w=wt, rings=2 if seg > 3 else 1)

    # eye: dark blue, with a pale ring round the pupil
    u0 = b.u_of_s(np.array([ES])); v0 = b.v_at(np.array([ES]), np.array([EY]))
    p0, n0 = b.point(u0, v0, 0, 0)
    I = Eye(at, 'eye', (312, 360, 104, 104), (312, 468, 224, 40), b, p0[0], unit(n0[0] + [.45, .05, .12]), K * ER, bulge=.52, lid=(1.60, .15), open_=1., lift=.06)
    rr, an = np.hypot(I.X, I.Y), np.arctan2(I.Y, I.X)
    f1 = .6 * fbm(np.cos(an) * 8 + rr, np.sin(an) * 8 + 5, 3, 4) + .4 * vnoise(an * 20, rr * 6, 6)
    c = pwc([(0, '#363d58'), (.5, '#272e48'), (1, '#171b2c')], np.clip((rr - .3) * 1.3 + .7 * (f1 - .5), 0, 1)) * (.65 + .7 * f1)[..., None]
    c = mix(c, '#7f7a5c', bell(rr - .47, .035) * .55); c = mix(c, '#040406', 1 - ss(.42, .46, rr)); c = mix(c, '#15162a', ss(.80, .98, rr))
    I.ball.put(c, 1, .06, 0)
    I.lid.carve(.0002 * np.sin(I.lid.v * 26 + 4 * fbm(I.lid.u * 30, I.lid.v * 3, 2, 3)))
    I.lid.put(mix(b.skin(I.lid.P, 4), '#2c2c18', ss(.34, .04, I.lid.v) * .85), 1, .36, 0, 1 - .3 * ss(.3, 0, I.lid.v))
    b.dab('#15182a', 1 - ss(.78, 1.0, re), .15)
    # tube-shaped front nostrils
    q = b.point(b.u_of_s(np.array([.0050])), b.v_at(np.array([.0050]), np.array([.0042])), 0, 0)
    p0, n0 = q[0][0], q[1][0]
    dr = unit(n0 + [.1, .35, .9])
    T = Patch(at, 'nostril', (424, 360, 64, 40), tube(Path([p0 - dr * .002, p0 + dr * .002, p0 + dr * .0062 + [0, .0006, 0]], up=(0, 1, 0)), [(0, .0026, .0026), (.5, .0018, .0018), (.93, .0016, .0016), (1, .0010, .0010)]), wrap=True)
    T.put(mix(mix('#7d6c34', '#8f8840', fbm3(T.P * 900, 2, 3)), '#171510', ss(.93, .97, T.u)), 1, .4)

    # meshes ----------------------------------------------------------------------------------------------------------------------------
    S_ = lambda P: org - P[:, 2] / K
    jk = lambda P: ss(CS + .022, CS - .014, S_(P))
    thr = lambda P: bell(np.hypot((S_(P) - .100) / 1.5, P[:, 1] / K + .022), .020)

    def wb(P, u, v):
        S = S_(P)
        f = np.where(P[:, 1] > 0, (P[:, 1] / K - b.top(S)) / np.maximum(pw(HF, S), .002), (-P[:, 1] / K + b.bot(S)) / np.maximum(pw(HA, S), .002))
        return (np.where(S > .09, np.clip(f, 0, 1), 0), np.where(v > b.vm_(u) + 1e-7, jk(P), 0), thr(P))
    L = [Mesh() for _ in range(3)]
    S0 = [0, .0010, .0034, .0080, .0145, .0215, .0265, .0310, .0360, .043, .052, CS + .001, .073, .083, .094, .106, .118, .1275, .1330, .1385, .148, .165, .19, .225, .265, .31, .36, .41, .46, .51, .56, .61, .66, .71, .76, .81, .855, .895, .93, .957, .978, .991, .9985]
    S1 = [0, .0035, .013, .026, .040, CS + .001, .080, .10, .125, .16, .21, .28, .36, .44, .52, .60, .68, .76, .83, .89, .935, .968, .990, .9985]
    S2 = [0, .010, .035, CS + .001, .11, .22, .38, .55, .72, .86, .95, .9985]

    def rows(up, lo, sides=2):
        """up: fractions between the foot of the dorsal fin and the gape line; lo: from there to the foot of the anal fin; sides: rows on a fin."""
        fb = [0, .5, 1][:sides + 1] if sides == 2 else [0, 1]
        m0 = lambda V, u: None

        def at_(U, part):
            S = b.s_of_u(U[0])
            _, _, L_ = b.section(S)
            n_ = np.maximum(L_[-1], 1e-4)
            vm, a = b.vm_(U[0]), np.clip((np.maximum(pw(HF, S), .0012) + .0040) / n_, 0, .30)
            z_ = np.maximum(1 - np.clip((np.maximum(pw(HA, S), .0012) + .0036) / n_, 0, .28), vm + (1 - vm) * .6)
            if part == 0:
                return np.stack([a * f for f in fb] + [a + (vm - a) * f for f in up])
            return np.stack([vm + (z_ - vm) * f for f in lo] + [1 - (1 - z_) * f for f in fb[::-1][1:]] if sides == 2 else [vm + (z_ - vm) * f for f in lo] + [np.ones(len(S))])
        n = (len(fb) + len(up), len(lo) + (len(fb) - 1))
        return at_, n
    for m, S, (at_, n), sig in ((L[0], S0, rows([.20, .42, .64, .85, 1], [0, .12, .34, .62, 1]), (2, 2)), (L[1], S1, rows([.36, .72, 1], [0, .30, .66, 1], 1), (10, 10)), (L[2], S2, rows([.6, 1], [0, .5, 1], 1), (18, 18))):
        for part in (0, 1):
            Patch.mesh(b, m, b.u_of_s(np.array(S)), np.linspace(0, 1, n[part]), wb, both=True, seam=True, sig=sig, warp=lambda U, V, part=part, at_=at_: (U, at_(U, part)), part=part, pole=(1, 1))
    I.mesh(L[0], 14, rings=(.5, 1.0), lids=(0, .15, .45, 1), w=lambda P, u, v: (0, 0, 0)); I.mesh(L[1], 7, (1.,), None, lambda P, u, v: (0, 0, 0))
    for part, q in enumerate(maws):
        w = (lambda P, u, v: (0, jk(P) * ss(.95, .75, u), 0)) if part else None
        mid = lambda P, N, u, v: (P * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1), unit(N * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1)))
        us = (np.array([.0008] + [k for k in S0 if .0020 < k < .080] + [.092]) - .0008) / (.092 - .0008)      # the same stations as the lips, so nothing gapes
        q.mesh(L[0], us, (0, .2, .55, 1), w, both=True, pole=(0, 1), fix=mid)
        q.mesh(L[1], (0, .3, .68, 1), (0, 1), w, both=True, pole=(0, 1), fix=mid)
    teeth(L[0], 1, 5, 6, 4); teeth(L[0], 0, 4, 6, 4); teeth(L[1], 1, 3, 0, 3)
    T.mesh(L[0], [0, .5, .93, 1], 5, lambda P, u, v: (0, 0, 0), both=True, fix=close_v)
    move = eel_move(K, org, 5.2, 8.2, .020, .048,
                    pre=(f'float b = sin(t * 1.35) * .5 + .5; p.y -= sway.g * max(0., p.z - {(org - hs) * K:.3f}) * (.115 * b - .06 + .10 * k); p.x *= 1. + sway.b * (.10 - .20 * b); p.y -= sway.b * .006 * (1. - b); p.x += sway.r * sin(t * 2.6 - s * 34.) * .006; '),
                    extra=(f'float h = clamp((p.z - .08) / .72, 0., 1.), g = (1. - k) * h * h; p.x += g * (sin(t * .47) * .055 + sin(t * .29 + 2.) * .035); p.y += g * (sin(t * .37 + 1.) * .030 + .010); p.z -= g * h * (.5 + .5 * sin(t * .23)) * .030;'))
    lipm = (b.lips(np.array([.002]), 0)[0] + b.lips(np.array([.002]), 1)[0]) / 2
    info = dict(common='Green moray', latin='Gymnothorax funebris', length=1.6, speed=.7, move=move)
    return finish('moray', [(f'moray_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(1024, 512), osize=(256, 128), info=info)


def line_y(line, s):
    return float(pw(line, s))


# ------------------------------------------------------------------ gulper or pelican eel (Eurypharynx pelecanoides), 90 cm
def gulper_eel(path):
    """COLOR_0: R = fin edge, G = lower jaw (1 at the chin), B = the loose pouch. The light organ at the end of the tail is in the emissive picture."""
    K, at, org = .90, Atlas(512, 512), .5
    CS, HS, ES, EY, ER = .118, .186, .0135, .0050, .0024                  # end of the slit, hinge of the jaws, eye
    HF = [(.235, 0), (.26, .0050), (.32, .0085), (.45, .0085), (.60, .0065), (.80, .0040), (.93, .0022), (.965, .0010), (1, .0004)]
    HA = [(.36, 0), (.39, .0045), (.46, .0070), (.60, .0058), (.80, .0036), (.93, .0020), (.965, .0010), (1, .0004)]

    def sec(s, th, x, y):
        up = th <= np.pi / 2
        xf = np.where(up, .0016, .0014) * pw([(0, 1), (.4, 1), (.7, .55), (1, .25)], s)
        return x, y + np.where(up, pw(HF, s), -pw(HA, s)) * np.exp(-(x / xf) ** 2)
    b = Jawed(at, (0, 0, 512, 176), K, end=1., nose=(0, .0010), org=org, sec=sec,
              top=[(.0012, .0044), (.004, .0066), (.010, .0088), (.020, .0100), (.040, .0108), (.070, .0125), (.105, .0155), (.145, .0200), (.185, .0245), (.225, .0258), (.27, .0235), (.33, .0185), (.41, .0135), (.52, .0092), (.66, .0060), (.80, .0040), (.92, .0026), (.968, .0024), (.982, .0032), (.993, .0026), (1, .0005)],
              bot=[(.0012, -.0022), (.004, -.0044), (.010, -.0072), (.020, -.0110), (.040, -.0178), (.070, -.0262), (.105, -.0335), (.145, -.0378), (.185, -.0375), (.225, -.0335), (.27, -.0270), (.33, -.0200), (.41, -.0138), (.52, -.0090), (.66, -.0058), (.80, -.0038), (.92, -.0024), (.968, -.0022), (.982, -.0030), (.993, -.0024), (1, -.0005)],
              wid=[(.0012, .0040), (.004, .0066), (.010, .0092), (.020, .0118), (.040, .0158), (.070, .0205), (.105, .0245), (.145, .0268), (.185, .0262), (.225, .0232), (.27, .0188), (.33, .0140), (.41, .0098), (.52, .0064), (.66, .0040), (.80, .0026), (.92, .0016), (.968, .0014), (.982, .0020), (.993, .0016), (1, .0003)],
              mid=[(0, .60), (.08, .50), (.25, .50), (1, .5)], kt=.92, kb=[(0, .85), (.2, .88), (.4, 1.), (1, 1.)], dens=[(0, 2.6), (.03, 2.4), (.22, 1.7), (.30, .9), (.9, .42), (1, .9)])
    s, x, y = b.s, b.P0[..., 0] / K, b.P0[..., 1] / K
    line = [(0, .0006), (.006, -.0006), (.020, -.0024), (.05, -.0046), (.085, -.0066), (CS, -.0086), (.150, -.0100), (.20, -.0090), (.3, -.003), (1, 0)]

    def turn(P, ang, hy, s0, s1):
        S = org - P[..., 2] / K
        a = np.radians(ang) * ss(s1, s0, S)
        dy, dz = P[..., 1] - hy * K, P[..., 2] - (org - HS) * K
        return np.stack([0 * dy, dy * np.cos(a) - dz * np.sin(a) - dy, dy * np.sin(a) + dz * np.cos(a) - dz], -1)

    def lower(P):
        """The lower jaw swings down; the pouch behind and below it fills like a sack."""
        S = org - P[..., 2] / K
        V = turn(P, 31., -.004, .075, .222)
        q = bell(S - .115, .052)
        dn = ss(-.006, -.030, P[..., 1] / K)
        return V + np.stack([np.sign(P[..., 0]) * K * .0135 * q * ss(.0, .012, np.abs(P[..., 0]) / K) * (1 - .4 * dn), -K * .0105 * q * dn, 0 * S], -1)
    b.open_mouth(line, CS, lambda P: turn(P, -11., .004, .02, .235), lower, lip=.0030, depth=.8)
    d = b.gape_d / K
    on = ss(CS + .006, CS - .006, s)
    re = np.hypot(s - ES, y - EY) / ER
    D = .0013 * bell(d - .0024, .0020) * on + .0011 * bell(d + .0024, .0020) * on + .0010 * bell(re - 1.5, .7) - .0007 * bell(re, .8)
    gs = np.hypot((s - .238) / .0052, (y + .0165) / .0070)
    D += -.0040 * bell(gs, .8) + .0014 * bell(gs - 1.5, .5)
    b.lift(K * D); b.finish_shape(3)
    # velvet black; the pouch thinner and browner with fine folds; a pale furrow along each side ---------------------------------------------------------------
    P = b.P0
    n1, n2, n3 = fbm3(P * 16, 4, 3), fbm3(P * 70, 3, 4), fbm3(P * 420, 2, 6)
    _, _, L_ = b.section(b.s[0])
    arc = b.v * L_[-1][None] * K
    pouch = ss(.262, .190, s) * ss(.0010, .0080, d) * ss(.004, .02, s)
    fl = np.sin(2 * np.pi * (d * K / .0052 + 1.5 * (fbm(P[..., 2] * 18, d * 90, 3, 5) - .5) * 2)) * pouch * ss(.004, .012, d)
    cr = 1 - np.abs(2 * fbm3(P * [55, 55, 24], 3, 12) - 1)
    c = pwc([(0, '#120d0c'), (.4, '#1f1816'), (.7, '#2e2522'), (1, '#40352f')], np.clip(.42 + .9 * (n1 - .5) + .5 * (n2 - .5), 0, 1))
    c = mix(c, pwc([(0, '#33261f'), (1, '#5d483c')], n1 + .25 * (n2 - .5)), pouch * .72)
    net = np.maximum(0, 1 - np.abs(2 * fbm3(P * [34, 34, 18], 4, 19) - 1) - .86) / .14
    c = mix(c, '#6b3a34', net * pouch * .45); c = mix(c, '#15100e', np.clip(-fl, 0, 1) * .45); c = mix(c, '#7a6353', np.clip(fl, 0, 1) ** 2 * .20)
    yl = pw([(.19, .0070), (.24, .0062), (.33, .0038), (.6, .0012), (1, 0)], s)
    fur = bell(y - yl, .0011 * pw([(.2, 1), (.5, .7), (1, .3)], s)) * ss(.185, .22, s) * ss(.965, .93, s)
    c = mix(c, '#b9aca0', fur * .62)
    fin = np.clip((np.abs(y) - np.where(y > 0, b.top(s), -b.bot(s))) / .004, 0, 1)
    c = mix(c, '#4a3d37', fin * .4)
    tp = ss(.972, .981, s) * ss(1.002, .994, s)
    c = mix(c, '#c86a6e', tp * .85); c = mix(c, '#8f7a6c', bell(d, .0011) * on * .40)
    c = mix(c, '#080505', (1 - ss(.55, 1.15, gs)) * .95); c = mix(c, '#0a0706', bell(re - 1.1, .4) * .5)
    b.carve(K * (.0008 * fl + .0008 * (n2 - .5) + .0004 * (n3 - .5) - .0007 * cr ** 8 * (1 - pouch) - .0009 * fur + .0006 * np.sin(2 * np.pi * s * 260) * fin))
    glow = np.clip(tp * (.65 + .7 * fbm(s * 300, b.v * 9, 3, 8)), 0, 1)
    b.put(c * (1 + .25 * (n3 - .5))[..., None], 1, .52 + .1 * (n2 - .5), 0, 1 - .4 * np.clip(-fl, 0, 1) - .6 * (1 - ss(.6, 1.3, gs)), em=glow[..., None] * hexc('#ff4f6a'))
    maws = [b.sleeve(at, 'palate', (0, 180, 200, 60), 0, .250, .0022), b.sleeve(at, 'floor', (0, 244, 200, 60), 1, .250, .0022)]
    for i, q in enumerate(maws):
        n, m = fbm3(q.P * 70, 4, 5), fbm3(q.P * 320, 2, 6)
        f = np.sin(2 * np.pi * (q.v * 9 + 1.2 * (fbm(q.u * 7, q.v * 5, 3, 4) - .5) * 2))
        c = pwc([(0, '#5a4038'), (.35, '#432e29'), (.65, '#231817'), (.85, '#080505')], np.clip(q.u + .35 * (n - .5), 0, 1))
        c = mix(c, '#1a1210', np.clip(-f, 0, 1) * .35 * i); c = mix(c, '#241b18', ss(.14, .02, q.v) * .8)
        q.carve(.0011 * f * i + .0009 * (n - .5) + .0003 * (m - .5)); q.put(c, 1, .36, 0, np.clip(1.1 - 1.1 * q.u, .06, 1))

    # eye: tiny, at the very tip of the head
    u0, v0 = b.u_of_s(np.array([ES])), b.v_at(np.array([ES]), np.array([EY]))
    p0, n0 = b.point(u0, v0, 0, 0)
    I = Eye(at, 'eye', (204, 180, 60, 60), (204, 244, 88, 20), b, p0[0], unit(n0[0] + [.4, .1, .35]), K * ER, bulge=.6, lid=(1.6, .20), lift=.10)
    rr = np.hypot(I.X, I.Y)
    c = pwc([(0, '#0b1418'), (.45, '#18272c'), (.55, '#5a6a6a'), (.7, '#2a2422'), (1, '#120d0c')], np.clip(rr, 0, 1))
    I.ball.put(mix(c, '#8fa6a8', bell(np.hypot(I.X + .12, I.Y - .15), .18) * .5), 1, .05); I.lid.put(mix(b.skin(I.lid.P, 4), '#0c0807', ss(.35, .05, I.lid.v) * .7), 1, .45)
    flat_rect(at, 'tooth', (268, 180, 40, 20), lambda u, v: (pwc([(0, '#8f8272'), (.4, '#cfc6b4'), (1, '#e8e4d8')], u), .25))
    pf = Patch(at, 'pect', (268, 204, 40, 32), lambda u, v: K * (np.array([.0215, -.0070, org - .232]) + np.stack([.010 * u, .0060 * (1 - 2 * v) * (.5 + .6 * u), -.017 * u], -1)), out=(1, 0, .3))
    pf.put(mix(mix('#2a211e', '#5a4a42', pf.u), '#120d0c', bell(np.mod(pf.v * 6, 1) - .5, .2) * .5), 1, .5)

    # meshes ------------------------------------------------------------------------------------------------------------------------------------------------------------
    S_ = lambda P: org - P[:, 2] / K
    jk = lambda P: ss(.222, .060, S_(P))
    po = lambda P: bell(S_(P) - .125, .060) * ss(.0, -.03, P[:, 1] / K)

    def wb(P, u, v):
        S = b.s_of_u(u)
        f = np.where(P[:, 1] > 0, (P[:, 1] / K - b.top(S)) / np.maximum(pw(HF, S), .001), (-P[:, 1] / K + b.bot(S)) / np.maximum(pw(HA, S), .001))
        low = v > b.vm_(u) + 1e-7
        return (np.where((S > .25) & (S < .96), np.clip(f, 0, 1), 0), np.where(low, jk(P), 0), np.where(low, po(P), 0))
    L = [Mesh() for _ in range(3)]
    S0 = [0, .0012, .0040, .0090, .0135, .0190, .028, .042, .060, .080, .100, CS + .0005, .136, .155, .174, .192, .208, .222, .238, .256, .276, .300, .330, .365, .405, .45, .50, .55, .60, .65, .70, .75, .80, .85, .90, .94, .966, .974, .983, .992, .9990]
    S1 = [0, .006, .022, .060, CS + .0005, .155, .192, .228, .270, .330, .41, .50, .60, .70, .80, .90, .966, .983, .9990]
    S2 = [0, .020, CS + .0005, .190, .27, .42, .62, .82, .975, .9990]

    def rows(up, lo, two):
        fb = [0, .5, 1] if two else [0, 1]

        def at_(U, part):
            S = b.s_of_u(U[0])
            n_ = np.maximum(b.section(S)[2][-1], 1e-4)
            vm, a = b.vm_(U[0]), np.clip((np.maximum(pw(HF, S), .0006) + .0020) / n_, 0, .30)
            z = np.maximum(1 - np.clip((np.maximum(pw(HA, S), .0006) + .0018) / n_, 0, .28), vm + (1 - vm) * .6)
            if part == 0:
                return np.stack([a * f for f in fb] + [a + (vm - a) * f for f in up])
            return np.stack([vm + (z - vm) * f for f in lo] + ([1 - (1 - z) * .5] if two else []) + [np.ones(len(S))])
        return at_, (len(fb) + len(up), len(lo) + (2 if two else 1))
    for m, S, (at_, n), sig in ((L[0], S0, rows([.34, .70, 1], [0, .14, .34, .58, .80, 1], True), (1, 1)), (L[1], S1, rows([.6, 1], [0, .30, .66, 1], False), (6, 6)), (L[2], S2, rows([1], [0, .5, 1], False), (12, 12))):
        for part in (0, 1):
            Patch.mesh(b, m, b.u_of_s(np.array(S)), np.linspace(0, 1, n[part]), wb, both=True, seam=True, sig=sig, warp=lambda U, V, part=part, at_=at_: (U, at_(U, part)), part=part, pole=(1, 1))
    nil = lambda P, u, v: (0, 0, 0)
    I.mesh(L[0], 10, (.55, 1.), (0, .4, 1), nil)
    for part, q in enumerate(maws):
        w = (lambda P, u, v: (0, jk(P), po(P))) if part else nil
        mid = lambda P, N, u, v: (P * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1), unit(N * np.where(v[:, None] >= 1 - 1e-9, [0, 1, 1], 1)))
        for m, S, vs, bk in ((L[0], S0, (0, .34, .70, 1) if not part else (0, .14, .34, .58, .80, 1), True), (L[1], S1, (0, .6, 1) if not part else (0, .30, .66, 1), False), (L[2], S2, (0, 1) if not part else (0, .5, 1), False)):
            us = (np.array([.001] + [k for k in S if .003 < k < .245] + [.250]) - .001) / .249
            q.mesh(m, us, vs, w, both=True, pole=(1, 1), fix=mid, bake=bk)
    for up in (0, 1):                                                     # a row of very small teeth
        S = np.linspace(.004, .098, 13)
        a = b.lips(S, 0 if up else 1)
        th = np.radians(-11. if up else 31.)
        dr = np.array([0, np.cos(th), np.sin(th)]) * (-1 if up else 1)
        h = K * .0030 * (1 - .4 * np.linspace(0, 1, 13))
        a = a + np.array([-1., 0, -.2]) * K * .0013
        cones(L[0], at, 'tooth', a - dr * K * .0004, a + (dr + [-.25, 0, -.2]) * h[:, None], h * .26, seg=3, both=True, w=(nil if up else (lambda P, U, V: (0, jk(P), po(P)))))
    pf.mesh(L[0], [0, 1], [0, .5, 1], nil, both=True)
    hz = (org - HS) * K
    move = eel_move(K, org, 3.4, 8.6, .006, .062,
                    pre=(f'float b = sin(t * .37 + .6), c = .5 + .5 * sin(t * .9), g = sway.g * (.05 * c - .10 + .42 * smoothstep(.86, 1., b)); float z0 = p.z - {hz:.3f}, y0 = p.y + .004; p.yz += vec2(-z0 * sin(g) - y0 * (1. - cos(g)), y0 * sin(g) - z0 * (1. - cos(g))); '
                         'float o = sway.b * (.10 * c + .55 * smoothstep(.88, 1., b)); p.y -= o * .045; p.x *= 1. + o * .60; p.x += sway.r * sin(t * 2.2 - s * 40.) * .003; '))
    info = dict(common='Gulper eel', latin='Eurypharynx pelecanoides', length=.90, speed=.25, move=move)
    lipm = (b.lips(np.array([.002]), 0)[0] + b.lips(np.array([.002]), 1)[0]) / 2 * [0, 1, 1]
    return finish('gulper_eel', [(f'gulper_eel_LOD{i}', m) for i, m in enumerate(L)], at, path, nsize=(512, 512), osize=(256, 256), anchors=[('tail_light', np.array([0, 0, (org - .983) * K])), ('mouth', lipm)], emissive=1.4, info=info)


# ------------------------------------------------------------------ spotted garden eel (Heteroconger hassi)
EEL_R = table([(0, .0005, .0005, -.0009), (.0012, .0027, .0028, -.0008), (.0030, .0041, .0040, -.0006), (.0060, .0050, .0046, -.0003), (.0125, .0056, .0050, 0), (.020, .0058, .0053, 0), (.030, .0060, .0056, 0),
               (.060, .0062, .0060, 0), (.12, .0066, .0065, 0), (.20, .0069, .0069, 0), (.55, .0071, .0071, 0)])       # behind the snout (m): half height, half width, shift upward
EEL_PARTS = (('head', 0, .034), ('upper', .034, .20), ('lower', .20, .52))


def eel_pictures(at):
    """One eel lies on the atlas in three pieces (v = 0 on its back) and is laid on stems of any shape."""
    for (nm, a, b), rect in zip(EEL_PARTS, ((0, 0, 248, 196), (0, 200, 512, 124), (0, 328, 512, 96))):
        def straight(u, v, a=a, b=b):
            d, w = a + np.asarray(u, float) * (b - a), 2 * np.pi * np.asarray(v, float)
            h, r, o = EEL_R(d)
            return np.stack([np.sin(w) * r, o + np.cos(w) * h, -d], -1)
        q = Patch(at, nm, rect, straight, out='away', wrap=True)
        P, d = q.P0, -q.P0[..., 2]
        x, y = np.abs(P[..., 0]), P[..., 1]
        back = ss(-.9, .9, y / EEL_R(d)[0])
        n, g = fbm3(P * [160, 160, 90], 4, 3), fbm3(P * 900, 3, 5)
        c = mix(pwc([(0, '#dcd6c2'), (.45, '#c9c0a2'), (1, '#a3966f')], np.clip(back + .5 * (n - .5), 0, 1)), '#ebe6d8', ss(.32, 0, back) * .7) * (1 + .12 * (g - .5))[..., None]
        # rows of small dark dots, larger and closer on the back; none on the snout
        q3 = np.stack([np.arctan2(P[..., 0], y) * .0064, EEL_R(d)[0] * 0, P[..., 2]], -1)
        dot = np.zeros(d.shape, F)
        for cs, seed, s0, s1 in (([.0021, .0021, .0031], 9, .25, .24), ([.0014, .0014, .0019], 17, .05, .20)):
            nr = max(1, round(2 * np.pi * .0064 / cs[0]))                  # the rows close round the body
            X = np.stack([np.cos(q3[..., 0] / .0064) * nr / 2 / np.pi, np.sin(q3[..., 0] / .0064) * nr / 2 / np.pi, q3[..., 2] / cs[2]], -1)
            e, rr = cells3(X + 60, seed, .66)
            size = (s0 + s1 * back + .12 * (rr - .5)) * ss(.0075, .019, d + .25 * np.maximum(y, 0))
            dot = np.maximum(dot, ss(size + .09, size - .06, e) * ss(.04, .12, size))
        big = np.zeros(d.shape, F)
        for z0, y0, rz, ry in ((.0285, .0008, .0030, .0024), (.0830, .0010, .0060, .0033), (.186, -.0010, .0048, .0030)):      # the three large spots
            k = np.hypot((d - z0) / rz, np.arctan2(y - y0, np.maximum(x, 1e-5)) * .0062 / ry) + .55 * (fbm3(P * 420, 3, 8) - .5)
            dot = dot * ss(1.0, 1.7, k); c = mix(c, '#f3efe3', bell(k - 1.35, .30) * .55); big = np.maximum(big, ss(1.06, .92, k))
        c = mix(c, mix('#4a4030', '#2a241c', np.clip(back + .4 * (rr - .5), 0, 1)), dot * .88); c = mix(c, '#0c0a09', big)
        if nm == 'head':
            c = mix(c, pwc([(0, '#d6c6a8'), (.6, '#bda586'), (1, '#9c8566')], np.clip(back + .7 * (n - .5) + .3 * (g - .5), 0, 1)), ss(.015, .005, d) * .80)
            m = -.0004 - .28 * d + 9 * d * np.maximum(d - .006, 0)             # the mouth slants down to under the eye
            mo = np.abs(y - m) * ss(.0112, .0096, d) + .004 * ss(.0096, .0112, d)
            c = mix(c, '#5b4634', ss(.00042, .00010, mo) * .85); c = mix(c, '#efe3cc', bell(y - m - .0007, .00045) * ss(.011, .008, d) * .45); c = mix(c, '#e9dcc4', bell(y - m + .0008, .00055) * ss(.011, .008, d) * .5)
            ey = np.hypot(d - .0122, y - .0013)
            c = mix(c, '#6f6248', bell(ey - .0030, .0007) * .75 * (x > .002)); c = mix(c, '#7d6a50', bell(np.hypot(d - .0052, y - .0022), .0005) * (x > .001) * .7)
            c = mix(c, '#b0a27e', bell(d - .0165 - .6 * np.abs(y), .0012) * ss(.002, -.004, y) * .4)
            po = np.minimum(np.hypot(d - .0075, y + .0030), np.minimum(np.hypot(d - .0040, y - .0032), np.hypot(d - .0082, y - .0040)))
            c = mix(c, '#4c3d2e', ss(.0004, .0002, po) * (x > .001) * .6)       # pores
            q.carve((-.00030 * ss(.0006, 0, mo) + .00018 * bell(y - m - .0007, .0006) * ss(.011, .008, d)) * ss(.0008, .0026, d) + .00020 * bell(ey - .0031, .0006) - .00025 * bell(d - .0165 - .6 * np.abs(y), .0009) * ss(.002, -.004, y))
        q.carve(.00006 * dot + .00012 * (n - .5) + .00005 * (g - .5))
        q.own_relief(b - a, np.maximum(2 * np.pi * EEL_R(d)[1], .008)); q.put(c, 1, .34 + .10 * (g - .5))
        if nm == 'head':                                                   # the far levels get painted eyes
            k = x > .002
            q.dab('#c9b23c', ss(.0027, .0023, ey) * k, .15); q.dab('#0a0908', ss(.0016, .0012, np.hypot((d - .0122) * .8, y - .0013)) * k, .15)

    def eye(u, v):
        X, Y = 2 * u - 1, 1 - 2 * v
        r, a = np.hypot(X, Y), np.arctan2(Y, X)
        f = fbm(np.cos(a) * 6 + 9, np.sin(a) * 6 + r * 2, 3, 3)
        c = pwc([(0, '#5f5018'), (.5, '#b39a30'), (1, '#dcc65c')], np.clip(.52 + 1.0 * (f - .5) - .7 * np.maximum(r - .6, 0) + .10 * Y - .25 * np.abs(Y) * ss(.4, .7, r), 0, 1))
        c = mix(c, '#3a3320', ss(.70, .82, r)); c = mix(c, '#8d8064', ss(.84, .96, r)); c = mix(c, '#eadb84', bell(np.hypot(X * .74, Y) - .40, .045) * .75)
        return mix(c, '#040405', ss(.38, .33, np.hypot(X * .74, Y))), .08
    flat_rect(at, 'eye', (252, 0, 60, 60), eye)

    def fin(u, v):                                                          # u along the back, v from the skin to the edge
        ray = np.sin(u * 700)
        c = mix(pwc([(0, '#a3987a'), (1, '#c3bba4')], v), '#7d745c', ss(.2, .9, ray) * .4 * (1 - .4 * v)); c = mix(c, '#4c4638', ss(.78, .95, v) * .6)
        return c, .5
    flat_rect(at, 'fin', (0, 428, 512, 14), fin)


class Cane:
    """The line of an eel that looks out of the sand: `below` under it, straight up for h, then bent forward in a circle of radius rho through the angle th, then
    straight again for `end`. The movement can bend it further or straighten it exactly."""

    def __init__(self, h, rho, th, end, below=.055):
        self.h, self.rho, self.th, self.below, self.above = h, rho, th, below, h + rho * th + end
        self.length = below + self.above

    def turn(self, d):
        """how much of the bend lies below the point d behind the snout (0 .. 1)"""
        return np.clip((self.above - d - self.h) / (self.rho * self.th), 0, 1)

    def __call__(self, u):
        s = np.asarray(u, float) * self.length - self.below
        a = np.clip((s - self.h) / self.rho, 0, self.th)
        e = s - self.h - self.rho * a
        y = self.h + self.rho * np.sin(a) + e * np.cos(a); z = self.rho * (1 - np.cos(a)) + e * np.sin(a)
        o = 0 * s
        return np.stack([o, y, z], -1), np.stack([o, np.cos(a), np.sin(a)], -1), np.stack([o, np.sin(a), -np.cos(a)], -1), np.stack([o + 1, o, o], -1)


def lay_eel(m, at, line, parts, sides, sway, eye=0, fin=(), fat=1.):
    """Puts an eel on `line` (a Path or a Cane, from below the sand to the snout). parts: distances behind the snout of the rings, per picture; sway(P, d) -> weights (n, 4)."""
    LN = line.length
    for (nm, a, b), ds in zip(EEL_PARTS, parts):
        ds = np.minimum(np.asarray(ds, float), LN)
        k = len(ds)
        if k < 2:
            continue
        D, V = np.meshgrid(ds, np.linspace(0, 1, sides + 1), indexing='ij')
        c, t, up, s = line(1 - D / LN)
        h, r, o = EEL_R(D)
        w = 2 * np.pi * V
        X = c + up * (o + np.cos(w) * h * fat)[..., None] + s * (np.sin(w) * r * fat)[..., None]
        sl = (EEL_R(D + 5e-4)[1] - EEL_R(np.maximum(D - 5e-4, 0))[1]) / 1e-3 * (D > 1e-6)
        N = unit(up * (np.cos(w) * r)[..., None] + s * (np.sin(w) * h)[..., None] + 1e-12)
        N = unit(N + t * np.clip(sl, 0, 3)[..., None]); N[D < 1e-6] = t[D < 1e-6]
        i = np.arange(k * (sides + 1)).reshape(k, sides + 1)
        q0, q1, q2, q3 = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel()
        I = np.concatenate([np.stack([q0, q1, q3], 1), np.stack([q0, q3, q2], 1)])
        X, N, d = X.reshape(-1, 3), N.reshape(-1, 3), D.ravel()
        f = (np.cross(X[I[:, 1]] - X[I[:, 0]], X[I[:, 2]] - X[I[:, 0]]) * N[I].sum(1)).sum(1) < 0
        I[f] = I[f][:, ::-1]
        if nm == 'head':                                                   # one point at the snout
            vv = V.copy(); vv[0] = V[0] + .5 / sides
            I = I[~((I < sides + 1).sum(1) == 2)]
        m.add(X, N, at.uv(nm, (d - a) / (b - a), (vv if nm == 'head' else V).ravel()), sway(X, d), I, False)
    if eye:
        c, t, up, s = line(1 - .0122 / LN)
        for sg in (1, -1):
            domes(m, at, 'eye', (c + up * .0013 * fat + s * sg * .0043 * fat)[None], (s * sg + up * .10 + t * .14)[None], .0033 * fat, .0019 * fat, eye, w=lambda P, u, v: tuple(sway(P, 0 * u + .012).T))
    if len(fin):
        d = np.asarray(fin, float)
        c, t, up, s = line(1 - d / LN)
        h = EEL_R(d)[0] * fat
        e = .0024 * np.sin(np.pi * np.clip((d - d[0]) / .06, 0, .5)) + .0004
        w = .0007 * np.sin(d * 260)[:, None]
        X = np.concatenate([c + up * (h * .90)[:, None], c + up * (h + e)[:, None] + s * w])
        k = len(d); i = np.arange(k - 1)
        I = np.concatenate([np.stack([i, i + 1, k + i + 1], 1), np.stack([i, k + i + 1, k + i], 1)])
        m.add(X, np.concatenate([unit(s + up * .8)] * 2), at.uv('fin', np.tile((d - d[0]) / (d[-1] - d[0]), 2), np.repeat([0., 1.], k)), sway(X, np.tile(d, 2)), I, False)


def garden_eel(path):
    """A single eel that looks out of the sand, for colonies: origin where it leaves the sand, about .40 m of it above. COLOR_0: R = how far a point is carried by the
    water, B = how much it straightens when the eel goes down (k = 1: out, k = 0: about to disappear)."""
    at = Atlas(512, 512)
    eel_pictures(at)
    H, RHO, TH = .22, .13, 1.15
    line = Cane(H, RHO, TH, .05)
    sway = lambda P, d: np.stack([np.clip((line.above - d) / line.above, 0, 1) ** 1.5, 0 * d, line.turn(d), 0 * d], 1)
    L = [Mesh() for _ in range(3)]
    LN = line.length
    lay_eel(L[0], at, line, [[0, .0012, .0032, .0065, .0125, .021, .034], [.034, .050, .068, .088, .110, .135, .165, .20], [.20, .27, .36, LN]], 8, sway, 8, [.040, .050, .068, .088, .110, .135, .165, .20, .27, .36, LN])
    lay_eel(L[1], at, line, [[0, .0032, .034], [.034, .075, .125, .20], [.20, .32, LN]], 5, sway); lay_eel(L[2], at, line, [[0, .034], [.034, .115, .20], [.20, LN]], 3, sway, fat=1.15)
    m0 = Mesh(); m0.add(*[np.concatenate(a) for a in (L[0].pos, L[0].nrm, L[0].uv, L[0].col)], np.concatenate(L[0].idx)[:1])
    move = (f'float m = clamp(k, .03, 1.) * (1. + .13 * sin(t * .7) + .06 * sin(t * 1.9 + 1.)), a = sway.b * {TH:.2f}, b = a * m, c = cos(b - a), s = sin(b - a); vec2 q = p.yz - vec2({H:.2f} + {RHO:.2f} * sin(a), {RHO:.2f} * (1. - cos(a))); '
            f'p.yz = vec2({H:.2f} + {RHO:.2f} / m * sin(b), {RHO:.2f} / m * (1. - cos(b))) + vec2(c * q.x - s * q.y, s * q.x + c * q.y); '
            'float r = sway.r * k, j = pow(max(0., sin(t * .9 + 3. * sin(t * .37))), 24.); p.x += r * (.030 * sin(t * .8) + .012 * sin(t * 1.9 + 1.)); '
            'p.z += r * (.018 * sin(t * .63 + 2.) + .008 * sin(t * 1.7) + .020 * j) - .022 * k * sin(3.14 * min(sway.r * 1.6, 1.)); p.y -= r * .006 * j;')
    info = dict(common='Spotted garden eel', latin='Heteroconger hassi', length=.40, speed=0, move=move)
    return finish('garden_eel', [(f'garden_eel_LOD{i}', m) for i, m in enumerate(L)], at, path, bake=m0, nsize=(512, 512), osize=(256, 256), info=info)


def garden_eels(path):
    """A patch of 14, about 1.3 m across, all looking the same way (+Z, into the current). COLOR_0: R = how far a point is carried by the water, G = a phase for every eel."""
    at = Atlas(512, 512)
    eel_pictures(at)
    rg = np.random.default_rng(4)
    S = []
    while len(S) < 14:
        a, r = rg.uniform(0, 2 * np.pi), .62 * np.sqrt(rg.uniform())
        q = np.array([np.sin(a) * r * 1.08, np.cos(a) * r * .92])
        if all(np.hypot(*(q - o)) > .20 for o in S):
            S.append(q)
    L = [Mesh() for _ in range(3)]
    for i, (x, z) in enumerate(S):
        tall, yaw, ph, f = rg.uniform(.25, .42), rg.normal(0, .25), rg.uniform(), rg.uniform(.90, 1.08)
        th, rho = rg.uniform(.75, 1.35), rg.uniform(.075, .14)
        cn = Cane(tall - .05 - rho * th, rho, th, .05, .05)
        u = np.linspace(0, 1, 26)
        q = cn(u)[0]
        up = np.clip((u * cn.length - cn.below) / cn.above, 0, 1)
        q[:, 2] -= rg.uniform(.05, .11) * tall * np.sin(np.pi * np.clip(up / .72, 0, 1)); q[:, 0] += tall * (rg.normal(0, .10) * up ** 1.6 + rg.normal(0, .035) * np.sin(np.pi * np.clip(up * 1.2, 0, 1)))
        c, s = np.cos(yaw), np.sin(yaw)
        line = Path(np.stack([x + q[:, 0] * c + q[:, 2] * s, q[:, 1], z + q[:, 2] * c - q[:, 0] * s], 1), up=(-s, 0, -c))
        sway = lambda P, d, ph=ph: np.stack([np.clip(np.maximum(P[:, 1], 0) / .40, 0, 1) ** 1.5, np.full(len(P), ph), 0 * d, 0 * d], 1)
        end = max(line.length, .2001)
        low = [.20, end] if end < .30 else [.20, (.20 + end) / 2, end]
        lay_eel(L[0], at, line, [[0, .0030, .0110, .034], [.034, .064, .096, .134, .20], low], 6, sway, 5, fat=f); lay_eel(L[1], at, line, [[0, .0045, .034], [.034, .10, .20], [.20, end]], 3, sway, fat=f * 1.1)
        c_, *_ = line(np.array([0, .62, 1.]))
        w = np.zeros((3, 4)); w[:, 0] = np.clip(np.maximum(c_[:, 1], 0) / .40, 0, 1) ** 1.5; w[:, 1] = ph
        stalk(L[2], at, 'upper', c_, [.0085, .0085, .0062], w, 3, [1, .5, .05], vs=(0, 2.))
    m0 = Mesh(); m0.add(*[np.concatenate(a) for a in (L[0].pos, L[0].nrm, L[0].uv, L[0].col)], np.concatenate(L[0].idx)[:1])
    move = ('float r = sway.r, h = sway.g * 6.28, u = t + sway.g * 40., e = mix(.5, 1., k), j = pow(max(0., sin(u * .9 + 3. * sin(u * .37))), 24.), d = sin(t * .8 + p.z * 2.); '
            'p.x += r * e * (.026 * d + .014 * sin(u * 1.9 + h)); p.z += r * e * (.018 * sin(t * .63 + p.x * 2.) + .009 * sin(u * 1.7) + .022 * r * j); p.y -= r * r * e * .006 * j;')
    info = dict(common='Spotted garden eels', latin='Heteroconger hassi', length=.40, speed=0, move=move)
    return finish('garden_eels', [(f'garden_eels_LOD{i}', m) for i, m in enumerate(L)], at, path, bake=m0, nsize=(512, 512), osize=(256, 256), info=info)
