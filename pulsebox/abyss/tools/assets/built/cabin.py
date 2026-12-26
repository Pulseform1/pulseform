# LANTERN from inside: lining, frames, floor with the pool, helm, lab, wet room, quarters, pipes. x + = port, z + = bow, y = 0 floor.
# Two materials: `cabin` (sheet with rows: cream green wood planks floor cloth canvas leather suit trim steel brass dark yellow red) and
# `things` (atlas: pictures by name, plain colours as c_<name>).
from sub import *
D = math.radians
class Room:
    """drawing tools: every name of a surface is a row of the cabin sheet, a picture of the atlas or a colour c_<name>"""
    def __init__(s, rows, th, L=0): s.R, s.T, s.L, s.g = rows, th, L, Geo(); s.rng = np.random.default_rng(55)
    def n(s, a, b): return (a, b)[s.L]
    def m(s, k):
        if k in s.R: return 'cabin', s.R[k], s.rng.random()
        p = s.T[k]; return 'things', Row(p.v0, p.v1, .01, 1e9), (p.u0 + p.u1) / 2
    def bx(s, lo, hi, row='trim', skip='', bev=.007, rows=None, **k):
        mt, r, u = s.m(row); return block(s.g, lo, hi, r, mt, skip, bev if s.L == 0 else 0, u0=u, rows={f: s.R[q] for f, q in (rows or {}).items()}, **k)
    def pole(s, pts, r, row='steel', sides=None, caps='', **k): mt, q, u = s.m(row); pole(s.g, pts, r, sides or s.n(7, 4), q, mt, u0=u, caps=caps, **k)
    def ring(s, prof, seg, row, o, d, **k): mt, q, u = s.m(row); around(s.g, prof, seg, mt, q, o, d, u0=u, **k)
    def pic(s, k, c, w, h, n, up=(0, 1, 0), back=None):
        """a flat picture facing n, its top towards up; back = colour of the other side"""
        M = basis(n, up); c = np.asarray(c, float); P = c + np.array([[M @ (-w / 2, h / 2, 0), M @ (w / 2, h / 2, 0)], [M @ (-w / 2, -h / 2, 0), M @ (w / 2, -h / 2, 0)]]); g = Geo(); g.grid(P, s.T[k].uv(np.array([[0, 1], [0, 1]]), np.array([[0, 0], [1, 1]])), 'things', N=np.broadcast_to(M[:, 2], P.shape))
        if back: _, r, u = s.m(back); g.grid(P[:, ::-1] - M[:, 2] * 5e-4, np.full((2, 2, 2), (u, r.v0)), 'things', N=np.broadcast_to(-M[:, 2], P.shape))
        orient(g); s.g += g
    def disc(s, k, c, r, n, up=(0, 1, 0), seg=16): M = basis(n, up); a = np.arange(seg) / seg * 2 * np.pi; e = np.stack([np.cos(a), np.sin(a)], 1); fan(s.g, np.asarray(c, float) + r * e @ M[:, :2].T, n, s.T[k].uv(.5 + .5 * e[:, 0], .5 - .5 * e[:, 1]), 'things')
    def slab(s, k, c, w, h, t, n, up=(0, 1, 0), side='c_paper', bev=.002, back=False):
        """a thin body with a picture on its face: frame, book, tray, panel"""
        M = basis(n, up); mt, r, u = s.m(side); block(s.g, (-w / 2, -h / 2, -t), (w / 2, h / 2, 0), r, mt, '' if back else 'a', bev if s.L == 0 else 0, R=M, at=c, u0=u); e = .94 if side in s.R else .985; s.pic(k, np.asarray(c, float) + M[:, 2] * .0012, w * e, h * e, n, up)
    def frame(s, k, c, w, h, n, up=(0, 1, 0), wood='planks'): s.slab(k, c, w, h, .018, n, up, wood, .004); 
    # ---- small things
    def cup(s, c, col='c_white', r=.042, h=.095, ang=0., fill='c_brown'):
        c = np.asarray(c, float); s.ring([(r * .92, 0), (r, .012), (r, h), (r * .90, h), (r * .88, h * .78)] if s.L == 0 else [(r, 0), (r, h), (0, h)], s.n(9, 5), col, c, (0, 1, 0), hard=[2, 3] if s.L == 0 else True)
        if s.L == 0: d = np.array([math.cos(ang), 0, math.sin(ang)]); s.pole(np.array([c + d * (r - .004) + [0, h * .80, 0], c + d * (r + .026) + [0, h * .74, 0], c + d * (r + .030) + [0, h * .45, 0], c + d * (r - .002) + [0, h * .24, 0]]), .006, col, 3); s.disc_(fill, c + [0, h * .80, 0], r * .89, seg=9)
    def disc_(s, col, c, r, n=(0, 1, 0), seg=10): _, q, u = s.m(col); M = basis(n, (0, 0, 1) if abs(n[1]) > .7 else (0, 1, 0)); a = np.arange(seg) / seg * 2 * np.pi; fan(s.g, np.asarray(c, float) + r * np.stack([np.cos(a), np.sin(a)], 1) @ M[:, :2].T, n, np.full((seg, 2), (u, q.v0)), 'things')
    def jar(s, c, r=.045, h=.12, col='c_glass', lid='c_mustard'): s.ring([(r, 0), (r, h * .74), (r * .72, h * .86)], s.n(9, 6), col, c, (0, 1, 0), hard=False); s.ring([(r * .78, h * .85), (r * .78, h), (0, h)], s.n(9, 6), lid, c, (0, 1, 0))
    def bottle(s, c, r=.034, h=.20, col='c_amber', cap='c_black'): s.ring([(r, 0), (r, h * .62), (r * .42, h * .78), (r * .38, h * .90)], s.n(8, 5), col, c, (0, 1, 0), hard=[1]); s.ring([(r * .5, h * .88), (r * .5, h), (0, h)], s.n(6, 5), cap, c, (0, 1, 0))
    def wheel(s, c, d, r=.09, row='red', t=.010, spokes=4, hub=.05):
        c, d = np.asarray(c, float), unit(np.asarray(d, float)); u = unit(np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0))); w = np.cross(d, u); m = 13 if r > .1 else 11; a = np.arange(m) / m * 2 * np.pi; s.pole(c + r * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w), t, row, 5 if r > .1 else 4, closed=True); s.pole([c - d * hub, c + d * .012], t * 1.3, 'steel', 5, caps='b')
        for i in range(spokes): b = (i + .5) / spokes * 2 * np.pi; s.pole([c, c + (r - t * .5) * (math.cos(b) * u + math.sin(b) * w)], t * .62, row, 3)
    def hose(s, pts, r=.012, col='c_black', n=12, sides=4, **k): s.pole(spline(pts, int(n * .75)), r, col, min(sides, 5), **k)
    def coil(s, c, d, R=.2, r=.014, turns=4, col='c_mustard', drop=.05, per=9):
        c, d = np.asarray(c, float), unit(np.asarray(d, float)); u = unit(np.cross((0, 1, 0), d) if abs(d[1]) < .9 else np.array([1., 0, 0])); w = np.cross(d, u); t = np.linspace(0, turns, int(turns * per) + 1); a = 2 * np.pi * t; k = R * (1 + .06 * np.sin(5 * t) + .05 * (t % 2 - 1)); s.pole(c + (k * np.cos(a))[:, None] * u + (k * np.sin(a) * 1.08 - drop * (t % 1))[:, None] * w + d * (r * 1.7 * (t % 2) + r)[:, None], r, col, 4)
    def pillow(s, c, size, R=None, row='canvas', n=5, puff=.62):
        """soft cushion: size = width, height, thickness; its flat side faces R[:, 2]"""
        w, h, t = np.asarray(size, float) / 2; M = np.eye(3) if R is None else np.asarray(R, float); mt, r, u = s.m(row); e = np.sin(np.linspace(-1, 1, n) * np.pi / 2) if n > 4 else np.linspace(-1, 1, n); X, Y = np.meshgrid(e, e[::-1]); k = np.clip((1 - X ** 4) * (1 - Y ** 4), 0, 1) ** puff; in_ = 1 - .07 * (np.abs(X) * np.abs(Y)) * 0 - .06 * (1 - np.abs(X * Y)) * (np.maximum(abs(X), abs(Y)) > .99); g = Geo()
        for sg in (1, -1): P = np.stack([X * w * in_, Y * h * in_, sg * t * k], -1) @ M.T + np.asarray(c, float); N = grid_normals(P); N = N * np.sign((N @ M[:, 2:3]) * sg + 1e-9); N = np.where(((np.abs(X) > .99) | (np.abs(Y) > .99))[..., None], unit((np.stack([X * (abs(X) > .99), Y * (abs(Y) > .99), 0 * X + sg * .4], -1)) @ M.T), N); g.grid(P, np.stack([u + (X + 1) * w / max(r.tile, 1e-6) if r.tile < 1e6 else X * 0 + u, lerp(r.v0, r.v1, np.clip((1 - Y) * h / max(r.h, 2 * h) if r.tile < 1e6 else (1 - Y) * .3, 0, 1))], -1), mt, N=N)
        orient(g); s.g += g
    def books(s, p, along, up, out, ks, h=.22, depth=.15):
        """a row of books standing at p; ks = numbers in the painted row of spines"""
        p, along, up, out = [np.asarray(v, float) for v in (p, along, up, out)]; x = 0; T = s.T['spines']
        for i, k in enumerate(ks):
            a, b, c = s.B[k % len(s.B)]; w = (b - a) * 2.0; hh = h * (.82 + .22 * s.rng.random()); dd = depth * (.85 + .2 * s.rng.random()); lean = 0; o = p + along * x; e = lambda q, y, z: o + along * q + up * y + out * z; g = Geo(); u0, u1 = lerp(T.u0, T.u1, a), lerp(T.u0, T.u1, b); m = (u0 + u1) / 2; vs = lerp(T.v0, T.v1, .5)
            flip = np.cross(up, out) @ along < 0; ua, ub = (u1, u0) if flip else (u0, u1)
            g.grid([[e(0, hh, dd), e(w, hh, dd)], [e(0, 0, dd), e(w, 0, dd)]], [[[ua, T.v0], [ub, T.v0]], [[ua, T.v1], [ub, T.v1]]], 'things', N=np.broadcast_to(out, (2, 2, 3))); pp = s.T['c_paper']; pc = ((pp.u0 + pp.u1) / 2, (pp.v0 + pp.v1) / 2)
            g.grid([[e(0, hh, 0), e(w, hh, 0)], [e(0, hh, dd), e(w, hh, dd)]], np.full((2, 2, 2), pc), 'things', N=np.broadcast_to(up, (2, 2, 3)))
            for q, sg in ((0, -1), (w, 1)): g.grid([[e(q, hh, 0), e(q, hh, dd)], [e(q, 0, 0), e(q, 0, dd)]], np.full((2, 2, 2), (lerp(u0, u1, .16), vs)), 'things', N=np.broadcast_to(along * sg, (2, 2, 3)))
            orient(g); s.g += g; x += w + .001
        return x

class Inside(Room):
    # ---- the room itself
    def lining(s):
        L = s.L; K = s.R; b = .40; wz = np.array(sorted({ZA, *[z + d for z in WINZ for d in (-b, 0, b)], -2.2, 2.4, 6.4, 7.42})); lz = np.array([ZA, -2.2, 2.4, 6.4, 7.42]) if L == 0 else np.array([ZA, -4.3, -2.2, 0, 2.4, 4.4, 6.4, 7.42]); dw = math.degrees(b / RI)
        for k, (a, c, row) in enumerate(((-34.3, -17.1, 'green'), (-17.1, 0, 'green'), (0, 25, 'cream'), (25, 46.7, 'cream'), (46.7, 68.4, 'cream'), (68.4, 90, 'cream'))):
            r = K[row]
            for sd in (1, -1):
                win = k == 2; ph = [0, 12.5 - dw, 12.5, 12.5 + dw, 25] if win else np.linspace(a, c, 3 if L == 0 else 2); f = np.radians(ph if sd > 0 else [180 - q for q in ph][::-1]); du = [.2, .7, .05, .55, .3, .8][k] + (.4 if sd < 0 else 0)
                uvf = lambda z, q, a=D(a), c=D(c), sd=sd, r=r, du=du: ((z if sd > 0 else -z) / 4 + du, lerp(r.v0, r.v1, np.clip((c - (q if sd > 0 else np.pi - q)) / (c - a), 0, 1)))
                shell(s.g, wz if win else lz, f, RI, 'cabin', uvf, [(z, D(12.5) if sd > 0 else D(167.5)) for z in WINZ] if win else (), WR, b, inside=True, nhole=s.n(16, 8), tag='wall')
        for zw in WINZ:                                                                                          # window tunnels with a brass ring and its screws
            for f in (D(12.5), D(167.5)):
                m = s.n(16, 8); t = np.arange(m + 1) / m * 2 * np.pi; pt = lambda R, h: np.stack([R * np.cos(f + h * np.sin(t) / R), CY + R * np.sin(f + h * np.sin(t) / R), zw + h * np.cos(t)], 1); d, o = hole_axis(zw, f); A, B = pt(RI, WR), pt(RO + .024, WR + .004); r = K['cream']; m_ = (A + B) / 2 - o; N = -unit(m_ - (m_ @ d)[:, None] * d); q = Geo(); q.grid(np.stack([A, B]), np.stack(np.broadcast_arrays((t / (2 * np.pi) * .48)[None], np.array([lerp(r.v0, r.v1, .33), lerp(r.v0, r.v1, .70)])[:, None]), -1), 'cabin', N=np.stack([N, N])); orient(q); s.g += q
                s.ring([(.383, -.03), (.383, .024), (.370, .036), (.306, .036), (.288, .016), (.288, -.02)] if L == 0 else [(.38, -.03), (.38, .03), (.286, .03), (.286, -.03)], s.n(18, 10), 'brass', o + d * RI, -d)
                if L == 0:
                    x = np.array([0, 0, 1.]); y = np.cross(d, x)
                    for a in np.arange(6) / 6 * 2 * np.pi + .5: s.ring([(.014, 0), (0, .009)], 5, 'steel', o + d * (RI - .036) + .345 * (math.cos(a) * x + math.sin(a) * y), -d)
        r = K['cream']; around(s.g, [(1.865, .03), (1.865, -.02), (1.94, -.05), (2.05, -.16), (2.06, -.20)] if L == 0 else [(1.865, .02), (2.06, -.18)], s.n(36, 24), 'cabin', r, (0, CY, 7.6), (0, 0, 1), up=(0, -1, 0), hard=False, uvf=lambda a, l, q: (a * 1.95 / 4, lerp(r.v0, r.v1, .35 + l / r.h)))
        ys = [0, .61, 1.22, 1.97, 2.72, 3.25]; g = Geo()
        for i, row in enumerate(('green', 'green', 'cream', 'cream', 'cream')):
            y = np.linspace(ys[i], ys[i + 1], 3 if i < 4 else 5); r = K[row]; x = np.array([np.linspace(hw(v, 2.12), -hw(v, 2.12), 7) for v in y]); q = np.stack([x, np.broadcast_to(y[:, None], x.shape), np.full(x.shape, ZA)], -1); g.grid(q, np.stack([-x / 4 + .3 + .21 * i, np.broadcast_to(lerp(r.v1, r.v0, np.linspace(0, min(1, (ys[i + 1] - ys[i]) / r.h), len(y)))[:, None], x.shape)], -1), 'cabin', N=np.broadcast_to((0, 0, 1.), q.shape), tag='wall', lm=np.stack([x, np.broadcast_to(y[:, None], x.shape)], -1), lk=s.kb)
        orient(g); s.g += g
        # closed round hatch in the stern wall: coaming, domed door, wheel, clamps
        s.ring([(.60, 0), (.60, .05), (.585, .065), (.53, .065), (.51, .05)], s.n(28, 12), 'trim', (0, CY, ZA), (0, 0, 1), up=(0, 1, 0)); s.ring([(.51, .02), (.50, .06), (.42, .10), (.20, .135), (0, .14)], s.n(28, 12), 'green', (0, CY, ZA), (0, 0, 1), up=(0, 1, 0), hard=[1])
        if L == 0:
            s.wheel((0, CY, ZA + .235), (0, 0, 1), .19, 'red', .014, 3, .11)
            for k in range(6): a = k * np.pi / 3 + .3; R = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]); s.bx((.455, -.028, .06), (.585, .028, .095), 'steel', '', .008, R=R, at=(0, CY, ZA))
    def ribs(s):
        for z in FRAMES:                                                                                            # web on both sides in wall paint, flange in trim
            r = s.R['cream']; sg = s.n(26, 16); f = lambda q, l, rr, z=z: (q * 1.9 / 4 + z * .3, lerp(r.v0, r.v1, .30 + (2.06 - rr) / r.h)); k = dict(up=(1, 0, 0), a0=D(-43), a1=D(223)); around(s.g, [(2.07, .05), (1.75, .05)], sg, 'cabin', r, (0, CY, z), (0, 0, 1), uvf=f, **k); around(s.g, [(1.75, -.05), (2.07, -.05)], sg, 'cabin', r, (0, CY, z), (0, 0, 1), uvf=f, **k)
            s.ring([(1.75, .05), (1.75, .085), (1.70, .085), (1.70, -.085), (1.75, -.085), (1.75, -.05)] if s.L == 0 else [(1.75, .085), (1.70, .085), (1.70, -.085), (1.75, -.085)], sg, 'trim', (0, CY, z), (0, 0, 1), **k)
        if s.L: return
        for z in (-5.6, -4.5, -3.35, -1.25, -.4, .45, 1.45, 3.2, 4.15, 5.1, 7.0): s.ring([(2.06, .018), (1.988, .018), (1.988, -.018), (2.06, -.018)], 17, 'trim', (0, CY, z), (0, 0, 1), up=(1, 0, 0), a0=D(27), a1=D(153))
        for sd in (1, -1):                                                                                          # wooden rail between the two paints, broken at the frames and behind tall things
            for a, b in ((-6.38, -2.30), (-1.34 if sd > 0 else -2.10, 2.30), (2.50, 6.30)): s.bx((sd * (RI - .028), CY - .038, a), (sd * (RI + .01), CY + .020, b), 'wood', 'r' if sd > 0 else 'l', .008)
        for z, k in ((2.4, 1), (-2.2, -1)): s.slab('lb_mind', (0, CY + 1.885, z - k * .054), .46, .105, .008, (0, 0, -k), side='c_black')
        for a, k in ((38, 0), (52, 1), (142, 2)): c = np.array([1.90 * math.cos(D(a)), CY + 1.90 * math.sin(D(a)), 6.4 - .052]); s.ring([(.132, 0), (.130, .038), (.108, .046), (.104, .030)], 16, 'brass', c, (0, 0, -1), up=(0, 1, 0)); s.disc(f'gauge{k}', c - [0, 0, .031], .106, (0, 0, -1), seg=16)
    def floor(s):
        r = s.R['floor']; g = Geo(); xs = [-1.7, -1.275, -.85, -.425, 0, .425, .85, 1.275, 1.7]
        for i in range(8):
            x0, x1 = xs[i], xs[i + 1]; mid = abs(x0 + x1) < 1.7
            for z0, z1 in (((ZA, -POOL[1]), (POOL[1], 7.42)) if mid else ((ZA, 7.42),)):
                z = np.linspace(z0, z1, max(2, int((z1 - z0) / (2.4 if s.L == 0 else 2)) + 1)); q = np.stack([np.stack([np.full(len(z), x), 0 * z, z], 1) for x in (x0, x1)]); g.grid(q, np.stack(np.broadcast_arrays((z / 4 + .37 * i)[None], np.array([r.v0, r.v1])[:, None]), -1), 'cabin', N=np.broadcast_to((0, 1., 0), q.shape), tag='floor', lm=q[..., [2, 0]], lk=s.kf)
        a = np.linspace(-.52, .52, s.n(9, 5)); fr = np.stack([np.sin(a) * 1.45 / math.sin(.52) * .86, 0 * a, 8.35 - (1 - np.cos(a)) * 1.6], 1); ring = np.vstack([[-1.7, 0, 7.42], [-1.45, 0, 7.6], fr, [1.45, 0, 7.6], [1.7, 0, 7.42]]); fan(g, ring, (0, 1, 0), np.stack([ring[:, 2] / 4, lerp(r.v0, r.v1, .5 + ring[:, 0] / 3.6)], 1), 'cabin', tag='floor'); g.p[-1].update(lm=ring[:, [2, 0]], lk=s.kf)
        k = s.R['green']; lo = [np.stack([ring[:, 0] * q, ring[:, 1] - d, 7.42 + (ring[:, 2] - 7.42) * w], 1) for q, d, w in ((1, 0, 1), (.99, .05, .99), (.80, .55, .55), (.55, .84, .12))]; q = np.stack(lo); N = grid_normals(q); N = N * np.sign((N * (q - np.array([0, .3, 7.3]))).sum(-1, keepdims=True)); h = Geo(); h.grid(q, np.stack(np.broadcast_arrays((np.linspace(0, .9, len(ring)))[None], lerp(k.v0, k.v1, np.array([0, .06, .8, 1.]))[:, None]), -1), 'cabin', N=N, tag='half'); orient(h); g += h; a = np.radians(np.linspace(-35.5, -144.5, 13)); q = np.stack([2.0 * np.cos(a), CY + 2.0 * np.sin(a), 0 * a + 7.44], 1); fan(g, q, (0, 0, 1), np.stack([q[:, 0] / 4 + .4, lerp(k.v1, k.v0, np.clip((q[:, 1] + .87) / .9, 0, 1))], 1), 'cabin', tag='half'); orient(g); s.g += g          # and the bulkhead behind it
    def pool(s):
        x, z = POOL; h, t = .16, .09; y0 = -1.21
        for sd in (1, -1): s.bx((sd * x, 0, -z - t), (sd * (x + t), h, z + t), 'yellow', 'd', .018); s.bx((-x, 0, sd * z), (x, h, sd * (z + t)), 'yellow', 'd' + 'lr', .018)
        g = Geo(); r = s.R['green']
        for y1, y2 in ((.002, -.60), (-.60, y0)):
            for n, p, w in (((-1, 0, 0), (x, 0), z), ((1, 0, 0), (-x, 0), z), ((0, 0, -1), (0, z), x), ((0, 0, 1), (0, -z), x)):
                t_ = np.linspace(-w, w, 2); a = np.cross((0, 1., 0), n); q = np.array([[np.array([p[0], y, p[1]]) + a * v for v in t_] for y in (y1, y2)]); g.grid(q, np.stack(np.broadcast_arrays((t_ / 4 + n[0] * .3 + n[2] * .1 + y1)[None], np.array([r.v0, r.v1])[:, None]), -1), 'cabin', N=np.broadcast_to(np.array(n, float), q.shape), tag='wall')
        orient(g); s.g += g
        for sd in (1, -1): s.pole([(sd * .24, -2.02, -1.10), (sd * .24, .10, -1.10), (sd * .24, .62, -1.13), (sd * .24, .84, -1.25), (sd * .24, .88, -1.38), (sd * .24, .78, -1.48), (sd * .24, 0., -1.50)] if s.L == 0 else [(sd * .24, -2.02, -1.10), (sd * .24, .75, -1.12), (sd * .24, .85, -1.45), (sd * .24, 0, -1.50)], .021, 'steel', s.n(8, 4), caps='a')
        for y in np.arange(-1.9, .1, .29): s.bx((-.24, y - .012, -1.145), (.24, y + .012, -1.065), 'steel', 'lr', bev=0)
        if s.L: return
        for sd in (1, -1):
            s.ring([(.045, 0), (.045, .012), (.024, .018)], 8, 'steel', (sd * .24, 0, -1.50), (0, 1, 0))
            for k in range(5): xx = .99 + .128 * k; s.bx((sd * xx, .006, -1.20), (sd * (xx + .098), .030, 1.24), 'planks', 'd', .005, tag='top')          # duckboards both sides
        s.hose([(-.90, .165, .75), (-1.0, .19, .5), (-.915, .17, .2), (-.93, .16, -.1), (-1.02, .05, -.3), (-1.20, .045, -.75), (-1.35, .05, -1.1), (-1.30, .16, -1.40)], .011, 'c_mustard', 22)
    # ---- helm
    def helm(s):
        L0 = s.L == 0; s.ring([(.20, 0), (.20, .025), (.075, .06), (.06, .36), (.14, .37)], s.n(14, 7), 'dark', (0, 0, 7.30), (0, 1, 0)); s.bx((-.25, .37, 7.08), (.25, .49, 7.56), 'leather', bev=.032); B = rotm((1, 0, 0), -9); s.bx((-.245, .46, 6.98), (.245, 1.10, 7.085), 'leather', bev=.034, R=B)
        for sd in (1, -1):                                                                                          # one console each side: cabinet, sloping panel, shelf behind it
            s.bx((sd * .62, 0, 7.06), (sd * 1.60, .66, 8.00), 'green', 'd', .012); n = unit(np.array([-sd * .47, .883, 0])); c = np.array([sd * .845, .805, 7.53]); s.slab('cons_l' if sd > 0 else 'cons_r', c, .84, .53, .27, n, (sd, 0, 0), 'dark', .008); s.bx((sd * 1.06, .64, 7.06), (sd * 1.60, .925, 8.00), 'green', 'd', .010, rows=dict(u='wood'))
        n = unit(np.array([0, -.80, -.60])); s.slab('over', (0, 2.42, 7.30), .98, .44, .11, n, (0, -.6, .8), 'dark', .010); s.bx((-.10, 0, 7.88), (.10, .70, 8.08), 'trim', 'd', .02)
        if not L0: return
        for x in (-.36, .36): s.pole([(x, 2.50, 7.36), (x, 2.92, 7.34)], .014, 'steel', 6)
        s.bx((-.135, 0, 7.84), (.135, .04, 8.12), 'dark', 'd', .01); s.ring([(.10, 0), (.10, .02), (.062, .05), (.055, .16), (.082, .175), (.082, .205), (.070, .21)], 16, 'brass', (0, .69, 8.04), (0, 1, 0)); s.disc('gauge0', (0, .895, 8.04), .070, (0, 1, 0), (0, 0, 1), 14)
        for sd in (1, -1): s.bx((sd * .255, .66, 7.10), (sd * .315, .70, 7.46), 'wood', bev=.012); s.pole([(sd * .27, .42, 7.16), (sd * .285, .66, 7.16)], .012, 'steel', 6); s.pole([(sd * .27, .42, 7.40), (sd * .285, .66, 7.40)], .012, 'steel', 6)
        s.bx((-.262, .80, 6.945), (.18, 1.135, 6.985), 'cloth', '', .014, R=B); s.bx((-.262, 1.075, 6.94), (.18, 1.125, 7.09), 'cloth', '', .018, R=B); s.bx((-.262, .86, 7.075), (.18, 1.10, 7.108), 'cloth', '', .012, R=B)                    # blanket over the back of the seat
        for i, col in enumerate(('c_red', 'c_black')): q = np.array([.60 + .0, .735, 7.90 + .075 * i]); s.pole([q, q + [-.045, .13, -.02 + .05 * i]], .008, 'steel', 5); s.ring([(0, -.02), (.018, -.012), (.018, .012), (0, .02)], 8, col, q + [-.049, .142, -.022 + .055 * i], (0, 1, 0), hard=False)
        s.cup((1.20, .925, 7.30), 'c_blue', ang=2.4); s.slab('photo2', (1.40, 1.012, 7.78), .20, .15, .012, (-.86, .35, -.36), side='planks'); s.pic('note0', (1.18, .9262, 7.62), .08, .08, (0, 1, 0), (.9, 0, .4)); s.jar((-1.30, .925, 7.72), .05, .13, 'c_glass', 'c_silver'); s.bx((-1.16, .925, 7.20), (-1.42, .960, 7.40), 'c_brown', 'd', .004, R=rotm((0, 1, 0), 14)); s.slab('log', (-1.27, .962, 7.30), .20, .28, .002, (0, 1, 0), (-.97, 0, -.22), 'c_paper', 0)
        for sd in (1, -1):                                                                                          # backs of the consoles, seen through the dome: louvres and cables
            for i in range(5): s.bx((sd * .74, .30 + .055 * i, 7.998), (sd * 1.14, .325 + .055 * i, 8.008), 'c_black', 'a', 0)
            s.hose([(sd * 1.28, .90, 8.0), (sd * 1.29, .70, 8.05), (sd * 1.24, .35, 8.06), (sd * 1.27, .02, 8.03)], .016, 'c_black', 9, 5); s.hose([(sd * 1.36, .90, 8.0), (sd * 1.36, .60, 8.04), (sd * 1.33, .30, 8.05), (sd * 1.36, .02, 8.02)], .012, 'c_orange', 9, 5)
        s.hose([(.46, 2.36, 7.40), (.47, 2.25, 7.42), (.46, 2.18, 7.42)], .0025, 'c_paper', 4, 3); a = np.arange(10) * np.pi / 5 + np.pi / 2; q = np.stack([np.where(np.arange(10) % 2, .021, .052) * np.cos(a), np.where(np.arange(10) % 2, .021, .052) * np.sin(a)], 1); _, r, u = s.m('c_orange')
        for sg in (1, -1): s.g.add(np.vstack([[.46, 2.135, 7.42 - sg * .010], np.c_[.46 + q[:, 0], 2.135 + q[:, 1], np.full(10, 7.42)]]), None, (u, r.v0), [[0, 1 + i, 1 + (i + 1) % 10][::sg] for i in range(10)], 'things'); f = s.g.p[-1]; nn = facet_normals(f['P'], f['I']); bad = nn[0][2] * -sg < 0; f['N'] = -nn if bad else nn; f['I'] = f['I'][:, ::-1] if bad else f['I']                    # a starfish on a string, for luck
        s.bx((-.55, .012, 6.42), (.55, .022, 7.00), 'c_dark', 'd', .004)
    # ---- lab
    def drawers(s, x0, x1, ys, z0, z1, sd, row='green'):
        """drawer fronts on the side facing the gangway (x0), with cup handles and cards"""
        for a, b in zip(ys, ys[1:]):
            s.bx((x0 - sd * .014, a + .012, z0 + .012), (x0 + sd * .004, b - .012, z1 - .012), row, 'r' if sd > 0 else 'l', .006); m = (z0 + z1) / 2; y = (a + b) / 2 + .015; s.pole([(x0 - sd * .012, y, m - .055), (x0 - sd * .036, y, m - .042), (x0 - sd * .036, y, m + .042), (x0 - sd * .012, y, m + .055)], .0065, 'brass', 4)
            if b - a > .11: s.bx((x0 - sd * .017, y - .058, m - .032), (x0 - sd * .010, y - .030, m + .032), 'c_paper', 'r' if sd > 0 else 'l', 0)
    def lab(s):
        L0 = s.L == 0; W = lambda lo, hi: s.bx(lo, hi, 'wood', '', .010, tag='top')
        W((.80, .715, 3.95), (2.0, .76, 6.15)); s.bx((.84, 0, 3.98), (1.90, .715, 4.55), 'green', 'udr'); s.bx((.84, 0, 5.58), (1.90, .715, 6.12), 'green', 'udr')                                                # research desk
        c, w, h = SCREEN; F = c[0] - .006                                                                                                                            # monitor: a deep bezel round the tube
        for lo, hi in (((F, .845, 4.655), (F + .10, .915, 5.345)), ((F, 1.345, 4.655), (F + .10, 1.415, 5.345)), ((F, .915, 4.655), (F + .10, 1.345, 4.715)), ((F, .915, 5.285), (F + .10, 1.345, 5.345))): s.bx(lo, hi, 'c_cream', '', .012)
        s.bx((F + .07, .87, 4.70), (F + .36, 1.37, 5.30), 'c_cream', 'l', .05); s.bx((F + .04, .76, 4.80), (F + .30, .85, 5.20), 'c_cream', 'd', .012)
        s.slab('keyboard', (1.20, .792, 5.02), .43, .17, .028, unit(np.array([-.09, 1., 0])), (1, 0, 0), 'c_cream', .004)
        s.bx((.95, 0, 2.62), (1.95, .95, 3.85), 'green', 'udr'); W((.93, .95, 2.60), (2.0, .99, 3.87)); W((-.85, .875, 3.95), (-2.02, .92, 6.15)); s.bx((-.89, 0, 3.98), (-1.95, .875, 6.12), 'green', 'udl'); s.slab('chart', (-1.375, .9225, 5.03), 1.50, .94, .001, (0, 1, 0), (-1, 0, 0), 'c_paper', 0)          # bench under the window, chart table
        s.bx((-.95, 0, 2.62), (-1.95, .70, 3.85), 'green', 'dl'); s.bx((-1.20, .70, 2.62), (-1.98, 1.02, 3.85), 'dark', 'udl'); n = unit(np.array([.80, .60, 0])); M = basis(n); s.slab('radio', (-1.085, .855, 2.98), .64, .37, .10, n, side='dark', bev=.006); s.slab('tape', (-1.085, .855, 3.54), .37, .37, .10, n, side='dark', bev=.006); W((-1.16, 1.00, 2.60), (-2.02, 1.03, 3.87))
        c, n = BOARD; M = basis(n); s.slab('cork', c, 2 * BW, 2 * BH, .02, n, side='c_brown'); fw = .045
        for lo, hi in (((-BW - fw, BH, -.022), (BW + fw, BH + fw, .016)), ((-BW - fw, -BH - fw, -.022), (BW + fw, -BH, .016)), ((-BW - fw, -BH, -.022), (-BW, BH, .016)), ((BW, -BH, -.022), (BW + fw, BH, .016))): s.bx(lo, hi, 'planks', '', .006, R=M, at=c)
        s.ring([(0, 0), (.17, 0), (.175, .02), (.175, .055), (.15, .065), (0, .066)], s.n(16, 8), 'leather', (.55, .44, 5.05), (0, 1, 0), hard=[1, 4]); s.ring([(.028, .06), (.028, .44)], s.n(8, 4), 'steel', (.55, 0, 5.05), (0, 1, 0))
        s.bx((1.70, 1.62, 4.05), (2.0, 1.645, 6.12), 'planks', 'r', .006)
        if not L0: return
        s.drawers(.84, 0, (.04, .26, .48, .70), 3.98, 4.55, 1); s.drawers(.84, 0, (.04, .37, .70), 5.58, 6.12, 1); s.drawers(-.89, 0, (.05, .19, .33, .47, .61, .75, .865), 4.02, 6.08, -1); s.drawers(.95, 0, (.05, .93), 2.64, 3.23, 1); s.drawers(.95, 0, (.05, .93), 3.25, 3.83, 1); s.drawers(-.95, 0, (.05, .36, .68), 2.64, 3.83, -1)
        for k in range(5): a = k * 2 * np.pi / 5; s.pole([(.55, .09, 5.05), (.55 + .19 * math.cos(a), .055, 5.05 + .19 * math.sin(a))], .013, 'steel', 5); s.ring([(0, -.022), (.022, -.022), (.022, .022), (0, .022)], 7, 'c_black', (.55 + .20 * math.cos(a), .024, 5.05 + .20 * math.sin(a)), (math.sin(a), 0, -math.cos(a)))
        # on the desk: papers, open notebook, pencils, mug, lamp, microscope, camera, shell, photograph
        y = .7625; s.pic('typed', (1.02, y, 4.62), .21, .297, (0, 1, 0), (.97, 0, .22)); s.pic('graph', (1.10, y + .001, 4.43), .21, .297, (0, 1, 0), (.98, 0, -.18)); s.pic('sketch', (.98, y + .002, 4.31), .21, .297, (0, 1, 0), (.92, 0, .38)); s.slab('notebook', (1.02, y + .017, 5.50), .36, .25, .018, (0, 1, 0), (.99, 0, -.10), 'c_brown', .003)
        s.pole([(.93, y + .026, 5.44), (1.03, y + .026, 5.60)], .0045, 'c_mustard', 5, caps='ab'); s.cup((1.24, .76, 5.72), 'c_red', ang=-2.2); s.cup((1.42, .76, 5.66), 'c_teal', .036, .10, fill='c_black')
        for k in range(5): a = k * 1.3; s.pole([(1.42 + .008 * math.cos(a), .78, 5.66 + .008 * math.sin(a)), (1.42 + .034 * math.cos(a), .93 + .012 * (k % 3), 5.66 + .034 * math.sin(a))], .004, ('c_red', 'c_mustard', 'c_blue', 'c_black', 'c_green')[k], 4, caps='b')
        s.ring([(.085, 0), (.085, .014), (.03, .024)], 16, 'brass', (1.68, .76, 4.28), (0, 1, 0)); s.pole([(1.68, .77, 4.28), (1.70, 1.06, 4.22), (1.42, 1.235, 4.40)], .0095, 'brass', 7); d = unit(np.array([-.22, -1., .10])); s.ring([(.030, -.10), (.042, -.07), (.095, .035), (.090, .036), (.040, -.062), (0, -.07)], 16, 'green', (1.40, 1.215, 4.41), d, hard=[2, 3, 4])
        q = np.array([1.52, .76, 5.95]); s.bx(q + [-.07, 0, -.09], q + [.07, .022, .09], 'dark', 'd', .006); s.pole([q + [.045, .02, 0], q + [.055, .16, 0], q + [.01, .27, 0]], np.array([.020, .018, .016]), 'dark', 7); s.bx(q + [-.055, .095, -.06], q + [.055, .108, .06], 'dark', '', .003); s.pole([q + [-.018, .13, 0], q + [-.018, .235, 0], q + [-.055, .335, 0]], np.array([.012, .017, .013]), 'brass', 8, caps='ab'); s.ring([(.022, -.012), (.022, .012), (0, .012)], 8, 'brass', q + [.05, .10, .028], (0, 0, 1))        # microscope
        q = np.array([1.12, .76, 6.02]); s.bx(q + [-.07, 0, -.05], q + [.07, .082, .045], 'c_black', 'd', .008); s.bx(q + [-.035, .080, -.035], q + [.035, .105, .03], 'c_silver', 'd', .006); s.ring([(.036, 0), (.036, .05), (.030, .055), (.026, .040), (0, .040)], 12, 'c_black', q + [-.0, .042, -.05], (0, 0, -1))                        # a camera
        s.slab('photo0', (1.70, .86, 5.72), .20, .15, .014, unit(np.array([-.92, .28, -.26])), side='planks'); s.pic('note0', (F - .001, 1.30, 5.317), .055, .055, (-1, 0, 0)); s.pic('note1', (F - .001, 1.20, 5.317), .055, .055, (-1, 0, 0), (0, 1, .1)); s.slab('photo6', (1.835, 1.715, 5.90), .16, .12, .010, unit(np.array([-.95, .2, -.2])), side='c_white')
        a = s.books((1.72, 1.645, 4.10), (0, 0, 1), (0, 1, 0), (-1, 0, 0), range(0, 11), .21, .15 * 0 + .13) if 0 else s.books((1.86, 1.645, 4.10), (0, 0, 1), (0, 1, 0), (-1, 0, 0), range(0, 13), .20, .14); s.bx((1.73, 1.645, 4.12 + a), (1.86, 1.675, 4.40 + a), 'c_blue', 'd', .003, R=rotm((0, 1, 0), 4)); s.bx((1.74, 1.675, 4.13 + a), (1.86, 1.702, 4.38 + a), 'c_mustard', 'd', .003, R=rotm((0, 1, 0), -5)); s.jar((1.80, 1.645, 5.42), .05, .15, 'c_glass', 'c_red'); s.jar((1.81, 1.645, 5.55), .042, .12, 'c_sky', 'c_silver')
        for z in (4.35, 5.1, 5.85): s.bx((1.90, 1.52, z - .012), (2.0, 1.62, z + .012), 'brass', 'r', .004)
        # under the port window: trays, bottles, tongs, jars with finds; prints drying on a line
        for i, (z, col) in enumerate(((2.80, 'c_white'), (3.10, 'c_red'), (3.40, 'c_grey'))):
            lo, hi = np.array([1.20, .99, z - .125]), np.array([1.54, 1.045, z + .125])
            for a, b in ((lo, (lo[0] + .012, hi[1], hi[2])), ((hi[0] - .012, lo[1], lo[2]), hi), (lo, (hi[0], hi[1], lo[2] + .012)), ((lo[0], lo[1], hi[2] - .012), hi)): s.bx(a, b, col, 'd', .003)
            s.bx((lo[0], .99, lo[2]), (hi[0], 1.006, hi[2]), 'c_teal' if i < 2 else 'c_dark', 'dlrfa', 0); i == 1 and s.pic('photo3', (1.36, 1.0075, 3.09), .17, .128, (0, 1, 0), (.9, 0, .43))
        for i, z in enumerate((2.70, 2.79, 2.89)): s.bottle((1.70 + .02 * (i % 2), .99, z), .036, .21 + .02 * (i % 2))
        for i, (z, x) in enumerate(((3.62, 1.72), (3.73, 1.62), (3.70, 1.78))): s.jar((x, .99, z), .048, .13 + .03 * (i % 2), ('c_glass', 'c_sky', 'c_glass')[i], ('c_silver', 'c_mustard', 'c_black')[i])
        for i, z in enumerate((2.74, 2.98, 3.22, 3.52, 3.72)): c = np.array([1.70 - .012 * (i % 2), 2.02 - .035 * math.sin(np.pi * (z - 2.52) / 1.36), z]); s.pic(('photo5', 'photo1', 'photo3', 'photo7', 'photo2')[i], c - [0, .075, 0], .20, .15, unit(np.array([-1., -.12, .10 * (-1) ** i])), back='c_white'); s.bx(c + [-.006, -.022, -.005], c + [.006, .018, .005], 'c_brown', '', 0)
        s.hose([(1.70, 2.03, 2.50), (1.69, 2.005, 2.95), (1.69, 2.0, 3.25), (1.70, 2.03, 3.88)], .0022, 'c_paper', 8, 3); s.slab('lb_darkroom', (.934, .88, 3.24), .20, .046, .004, (-1, 0, 0), side='c_black', bev=0)
        # chart table: dividers, ruler, pencil, magnifier, mug, rolled charts; a few notes along the edge of the cork
        s.pole([(-1.30, .93, 4.70), (-1.18, .935, 4.92)], .005, 'brass', 5, caps='a'); s.pole([(-1.30, .93, 4.70), (-1.16, .935, 4.84)], .005, 'brass', 5, caps='a'); s.ring([(0, -.01), (.012, -.008), (.012, .008), (0, .01)], 7, 'brass', (-1.30, .932, 4.70), (0, 1, 0)); s.bx((-1.10, .9235, 5.20), (-1.05, .930, 5.66), 'planks', 'd', .002, R=rotm((0, 1, 0), 24)); s.pole([(-1.42, .930, 5.05), (-1.30, .930, 5.17)], .0045, 'c_red', 5, caps='ab')
        a = np.arange(12) / 12 * 2 * np.pi; s.pole(np.stack([-1.52 + .055 * np.cos(a), 0 * a + .932, 5.34 + .055 * np.sin(a)], 1), .006, 'brass', 5, closed=True); s.pole([(-1.48, .932, 5.38), (-1.40, .932, 5.46)], .009, 'c_black', 6, caps='ab'); s.cup((-1.02, .922, 5.94), 'c_mustard', ang=.6)
        for i, (x, z, l, r) in enumerate(((-1.74, 5.88, .40, .030), (-1.80, 5.90, .46, .026), (-1.70, 5.95, .38, .024))): s.pole([(x, .952 + .02 * (i == 1) * 2, z - l), (x + .02, .952 + .02 * (i == 1) * 2, z + .10)], r, 'c_paper' if i else 'c_sky', 9, caps='ab')
        c, n = BOARD; M = basis(n); pin = lambda x, y, col: s.ring([(.007, 0), (.008, .010), (0, .014)], 6, col, c + M @ (x, y, .003), n)
        for i, (k, x, y, w_, h_, a) in enumerate((('note0', -.985, .37, .08, .08, .06), ('note2', -.975, -.36, .08, .08, -.08), ('note1', .975, .345, .08, .08, .05), ('typed', .94, -.27, .16, .226, -.03))): s.pic(k, c + M @ (x, y, .004), w_, h_, n, M @ (a, 1, 0)); pin(x, y + h_ * .42, ('c_red', 'c_blue', 'c_mustard', 'c_red')[i])
        # radio shelf: headphones, microphone, note pad, a second mug
        q = np.array([-1.45, 1.03, 2.86]); a = np.linspace(-.1, np.pi + .1, 11); s.pole(np.stack([q[0] + .02 + 0 * a, q[1] + .03 + .115 * np.sin(a) * .35, q[2] + .10 * np.cos(a)], 1) + np.stack([-.11 * np.sin(a), 0 * a, 0 * a], 1), .008, 'c_black', 5)
        for sg in (1, -1): s.ring([(0, -.018), (.034, -.018), (.040, -.006), (.040, .012), (.022, .020), (0, .020)], 10, 'c_black', q + [.02, .04, sg * .10], (0, .1, sg), hard=[1])
        s.pic('log', (-1.38, 1.0315, 3.46), .21, .297, (0, 1, 0), (-.98, 0, .2)); s.pole([(-1.33, 1.035, 3.40), (-1.44, 1.035, 3.50)], .0045, 'c_blue', 5, caps='ab'); s.cup((-1.56, 1.03, 3.70), 'c_cream', ang=1.9); s.ring([(.045, 0), (.045, .015), (.012, .022), (.009, .13)], 9, 'c_dark', (-1.62, 1.03, 3.16), (0, 1, 0)); s.ring([(0, -.03), (.022, -.022), (.026, .0), (.022, .026), (0, .032)], 9, 'c_silver', (-1.60, 1.185, 3.16), (.55, .8, 0), hard=False); s.slab('lb_oxygen', (-.955, .60, 3.24), .01, .01, .001, (1, 0, 0)) if 0 else None
    # ---- wet room
    def suit(s, z, arm, y1=2.12, leg=.60):
        """a wetsuit on its hanger, facing the pool"""
        x = -1.60; T = np.array([(2.055, .055, .046), (2.02, .10, .055), (1.975, .185, .062), (1.90, .205, .070), (1.72, .180, .074), (1.52, .150, .064), (1.36, .172, .070), (1.26, .165, .066)]); T[:, 0] += y1 - 2.12; mt, r, u = s.m('suit'); a = np.linspace(0, 2 * np.pi, 11); P = np.stack([np.stack([x + d * np.sin(a), np.full(11, y), z + w * np.cos(a)], 1) for y, w, d in T]); N = grid_normals(P, False, True); N = N * np.sign((N * (P - P[:, :-1].mean(1, keepdims=True))).sum(-1, keepdims=True)); g = Geo(); g.grid(P, np.stack(np.broadcast_arrays((u + .05 * np.arange(8))[:, None], lerp(r.v0, r.v1, .04 + .92 * np.abs(2 * (a / (2 * np.pi)) - 1))[None]), -1), mt, N=N); orient(g); s.g += g
        for sg in (1, -1):
            s.pole(np.array([(x, y1 - .115, z + sg * .165), (x + .012, y1 - .20, z + sg * .215), (x + .02, y1 - .42, z + sg * .232), (x + .03, y1 - .66, z + sg * .222)]), np.array([.052, .056, .046, .036]), arm, 7, squash=.8, caps='b'); s.pole(np.array([(x, y1 - .83, z + sg * .085), (x + .01, y1 - 1.05, z + sg * .092), (x + .02, y1 - 1.28, z + sg * .090), (x + .015, y1 - leg - .92, z + sg * .092)]), np.array([.080, .074, .058, .046]), 'suit', 7, squash=.85, caps='b')
            s.pole([(x, y1 - .045, z), (x, y1 - .10, z + sg * .16)], .009, 'planks', 4)
        s.pole([(x, y1 - .045, z), (x, y1 + .03, z), (x - .015, y1 + .065, z), (x - .03, y1 + .04, z)], .005, 'steel', 4)
    def fin(s, c, M, col):
        """swim fin: heel at c, blade along M[:, 1], its top side towards M[:, 2]"""
        y = np.array([0, .09, .20, .27]); w = np.array([.040, .050, .056, .062]); t = np.array([.030, .042, .034, .016]); g = Geo()
        for col_, y, w, t in (('c_black', y, w, t), (col, np.array([.23, .34, .58, .64]), np.array([.070, .095, .118, .104]), np.array([.012, .007, .004, .003]))):
            _, r, u = s.m(col_)
            for sg in (1, -1): P = np.stack([np.stack([w * e, y - (.035 * (abs(e) < .5) * (y > .6)), sg * t * k], 1) for e, k in ((-1, .3), (-.55, 1), (.55, 1), (1, .3))], 1); N = grid_normals(P); N = N * np.sign(N[..., 2:3] * sg); g.grid(P, np.stack(np.broadcast_arrays(u, lerp(r.v0, r.v1, np.array([.5, .1, .1, .5]))[None] + 0 * P[..., 0]), -1), 'things', N=N)
        orient(g); g.move(R=M).move(c); s.g += g; M_ = lambda *p: np.asarray(c, float) + M @ np.array(p)
        for e in (-1, 1): s.bx((e * .098 - .006, .27, -.010), (e * .098 + .006, .57, .012), 'c_black', '', 0, R=M @ rotm((0, 0, 1), -4.5 * e), at=c)
        s.pole([M_(-.040, .03, .015), M_(-.030, -.045, .02), M_(.030, -.045, .02), M_(.040, .03, .015)], .008, 'c_black', 4)
    def tank(s, z, col, x=1.765):
        s.ring([(.090, 0), (.100, .03), (.100, .53), (.078, .61), (.026, .665)] if s.L == 0 else [(.1, 0), (.1, .54), (.03, .66)], s.n(11, 6), col, (x, .345, z), (0, 1, 0), hard=False)
        if s.L: return
        s.ring([(.024, .655), (.024, .72), (0, .725)], 6, 'brass', (x, .345, z), (0, 1, 0)); s.ring([(.028, .040), (.028, .088), (0, .092)], 7, 'c_black', (x, 1.045, z), (0, 0, 1)); s.ring([(.1035, .20), (.1035, .25)], 11, 'c_black', (x, .345, z), (0, 1, 0))
    def wet(s):
        L0 = s.L == 0; s.bx((1.64, .305, -1.12), (1.98, .345, 1.06), 'planks', 'r', .008)
        for z, col in zip(np.linspace(-.94, .88, 6), ('yellow', 'yellow', 'c_silver', 'yellow', 'yellow', 'c_teal')): s.tank(z, col)
        s.pole([(-1.60, 2.17, -.50), (-1.60, 2.17, .86)], .016, 'steel', s.n(7, 4), caps='ab'); s.bx((-.85, .82, 1.38), (-1.98, .88, 2.28), 'wood', 'l', .012, tag='top'); s.ring([(0, 0), (.15, 0), (.16, .02), (.16, .05), (.14, .06), (0, .06)], s.n(14, 8), 'planks', (-.50, .52, 1.65), (0, 1, 0), hard=[1, 4])
        for x, z in ((-.89, 1.42), (-.89, 2.24)): s.bx((x, 0, z - .025), (x - .05, .82, z + .025), 'steel', 'du', .006)
        s.bx((-.92, .60, 1.46), (-1.80, .82, 2.20), 'green', 'ul', .008); s.bx((-.95, .16, 1.42), (-1.85, .19, 2.24), 'planks', 'l', .006)
        s.bx((1.20, .40, 1.38), (1.90, .45, 2.28), 'planks', 'r', .008); s.bx((1.10, .06, -2.08), (1.90, 1.93, -1.36), 'green', 'r', .012); s.bx((1.14, 0, -2.05), (1.76, .06, -1.39), 'dark', 'udr', 0); s.pole([(-1.42, .30, -2.05), (-1.42, .30, -1.39)], .17, 'red', s.n(14, 7), caps='ab', dome=.05 if L0 else 0, end=None); s.bx((-1.22, .46, -1.90), (-1.62, .74, -1.52), 'dark', 'd', .02)
        if not L0:
            for z in (-.30, .18, .66): s.bx((-1.67, .62, z - .19), (-1.53, 2.06, z + .19), 'suit')
            return
        # rack: legs, rails and straps; masks, snorkels, slate on the wall above
        for z in (-1.10, -.03, 1.04): s.bx((1.63, 0, z - .02), (1.67, 1.02, z + .02), 'steel', 'd', .006)
        for y in (.62, .86): s.pole([(1.655, y, -1.11), (1.655, y, 1.05)], .012, 'steel', 6, caps='ab')
        for i, z in enumerate((-.94, -.21, .52)): s.hose([(1.765, 1.06, z + .03), (1.69, 1.13, z + .10), (1.63, .98, z + .20), (1.60, .70, z + .17), (1.585, .52, z + .12)], .010, 'c_black', 11, 5); s.ring([(0, -.028), (.030, -.024), (.036, 0), (.030, .022), (0, .026)], 9, ('c_mustard', 'c_black', 'c_mustard')[i], (1.58, .50, z + .12), (-1, .1, .2), hard=False)
        wall = lambda y, off=.012: np.array([hw(y) - off, y, 0]); nw = lambda y: unit(np.array([-(hw(y)), CY - y, 0]))
        s.bx(wall(1.72, .03) + [0, -.02, -.42], wall(1.72, .03) + [.03, .02, .80], 'planks', 'r', .005)
        for i, (z, col) in enumerate(((-.34, 'c_black'), (-.10, 'c_teal'), (.62, 'c_mustard'))):
            p = wall(1.60, .075) + [0, 0, z]; a = np.arange(11) / 11 * 2 * np.pi; s.pole(p + np.stack([.02 * np.cos(2 * a), .052 * np.sin(a), .088 * np.cos(a)], 1), .016, col, 4, closed=True); s.disc_('c_sky', p + [.004, 0, 0], .078, (-1, 0, 0)); s.pole([p + [.03, .10, 0], p + [-.0, .125, 0]], .006, 'brass', 5, caps='b')
        s.hose([wall(1.70, .05) + [0, 0, .76], wall(1.5, .05) + [0, 0, .775], wall(1.36, .05) + [-.01, 0, .76], wall(1.32, .06) + [-.02, 0, .70], wall(1.36, .06) + [-.02, 0, .665]], .013, 'c_orange', 12, 6); s.slab('slate', wall(1.58, .045) + [0, 0, .24], .40, .285, .012, nw(1.58), side='planks', bev=.003); s.hose([wall(1.72, .05) + [0, 0, .10], wall(1.76, .055) + [0, 0, .24], wall(1.72, .05) + [0, 0, .38]], .003, 'c_paper', 5, 3)
        for z, arm in ((-.32, 'c_orange'), (.18, 'suit'), (.68, 'c_teal')): s.suit(z, arm)
        for z in (-.50, .86): s.pole([(-1.60, 2.17, z), (-1.74, 2.26, z)], .012, 'steel', 5)
        for i, z in enumerate((-.40, -.18, .58, .77)):                                                                                  # rubber boots
            c = np.array([-1.40, 0, z]); col = ('c_black', 'c_black', 'c_mustard', 'c_mustard')[i]; s.pole([c + [-.03, .02, 0], c + [-.03, .12, 0], c + [-.035, .30, 0]], np.array([.052, .044, .052]), col, 6, squash=.8); s.pole([c + [-.04, .042, 0], c + [.06, .042, 0], c + [.12, .034, .004 * (-1) ** i]], np.array([.048, .046, .030]), col, 6, caps='b', dome=.025)
        # workbench: vice, regulator in pieces, tins, tool box, tools on a board, lamp shade is not needed: the big lamp hangs close
        q = np.array([-.93, .88, 1.56]); s.bx(q + [-.09, 0, -.055], q + [.09, .035, .055], 'steel', 'd', .008); s.bx(q + [-.06, .03, -.045], q + [.02, .125, .045], 'c_teal', 'd', .012); s.bx(q + [-.052, .115, -.075], q + [-.012, .165, .075], 'steel', 'd', .006); s.bx(q + [.018, .115, -.075], q + [.055, .165, .075], 'steel', 'd', .006); s.bx(q + [.02, .055, -.04], q + [.07, .125, .04], 'c_teal', '', .010); s.pole([q + [.06, .085, 0], q + [.15, .085, 0]], .013, 'steel', 8, caps='b'); s.pole([q + [.135, .02, -.005], q + [.135, .15, .005]], .006, 'steel', 5, caps='ab')
        s.ring([(0, 0), (.036, .002), (.042, .02), (.036, .045), (0, .05)], 10, 'brass', (-1.22, .88, 1.90), (0, 1, 0)); s.hose([(-1.22, .90, 1.90), (-1.12, .89, 1.98), (-1.10, .888, 2.10), (-1.28, .888, 2.16), (-1.42, .888, 2.05)], .009, 'c_black', 14, 5); s.ring([(0, -.02), (.030, -.016), (.034, .006), (0, .020)], 9, 'c_mustard', (-1.44, .905, 2.04), (0, 1, .1), hard=False); s.pic('graph', (-1.08, .8815, 1.86), .21, .297, (0, 1, 0), (-.8, 0, .6))
        for i, (x, z, col) in enumerate(((-1.62, 1.50, 'c_red'), (-1.70, 1.62, 'c_silver'), (-1.66, 1.75, 'c_blue'))): s.ring([(.040, 0), (.040, .10 + .02 * i), (.036, .10 + .02 * i), (.035, .06), (0, .06)], 10, col, (x, .88, z), (0, 1, 0))
        for i in range(4): a = i * 1.7; s.pole([(-1.70, .95, 1.62), (-1.70 + .03 * math.cos(a), 1.09 + .015 * i, 1.62 + .03 * math.sin(a))], .0055, ('planks', 'c_red', 'planks', 'c_mustard')[i], 4, caps='b')
        n = unit(np.array([.985, -.17, 0])); c = np.array([-1.955, 1.47, 1.98]); M = basis(n); s.bx((-.27, -.27, -.012), (.27, .27, 0), 'planks', 'a', .004, R=M, at=c)                                                            # board with tools
        for i, (x, y, l, w, k, a) in enumerate(((-.20, .02, .30, .022, 'steel', 0), (-.13, .04, .25, .018, 'steel', 0), (-.07, .06, .21, .016, 'steel', 0), (.17, -.02, .16, .020, 'steel', 0), (.05, .06, .20, .014, 'steel', 0))):
            s.bx((x - w / 2, y - l / 2, .004), (x + w / 2, y + l / 2, .014), k, 'a', .003, R=M, at=c)
            if i < 3: [s.ring([(w * .5, .003), (w * 1.05, .003), (w * 1.05, .016), (w * .5, .016)], 8, k, c + M @ (x, y + e * l / 2, 0), n) for e in (1, -1)]
            else: s.bx((x - .016, y - l / 2 - .10, .002), (x + .016, y - l / 2, .030), 'c_red' if i == 3 else 'c_mustard', 'a', .006, R=M, at=c)
        s.bx((.115, .17, .004), (.225, .215, .036), 'steel', 'a', .005, R=M, at=c); s.bx((.158, -.14, .008), (.182, .18, .026), 'planks', 'a', .004, R=M, at=c)
        s.bx((-1.05, .19, 1.50), (-1.45, .37, 1.72), 'red', 'd', .010); s.pole([(-1.12, .37, 1.61), (-1.12, .42, 1.61), (-1.38, .42, 1.61), (-1.38, .37, 1.61)], .009, 'steel', 5); s.bx((-1.02, .19, 1.85), (-1.50, .42, 2.18), 'planks', 'd', .006); s.drawers(-.92, 0, (.61, .81), 1.52, 2.14, -1); s.ring([(.028, .06), (.028, .52)], 8, 'steel', (-.50, 0, 1.65), (0, 1, 0)); s.ring([(.17, 0), (.17, .02), (.05, .05), (.028, .10)], 14, 'dark', (-.50, 0, 1.65), (0, 1, 0))
        # bench with fins, towel, belt; crate below
        for x in (1.24, 1.66): [s.bx((x - .02, 0, z - .02), (x + .02, .40, z + .02), 'steel', 'du', .005) for z in (1.42, 2.24)]
        for c, y_, n, col in (((1.60, .505, 1.55), (.17, 1, .10), (-1, .17, 0), 'c_mustard'), ((1.58, .505, 1.80), (.19, 1, -.13), (-1, .19, .1), 'c_mustard'), ((1.36, .485, 2.10), (.10, .02, -1), (0, 1, .02), 'c_blue'), ((1.50, .53, 2.12), (-.16, .02, -1), (.05, 1, .03), 'c_blue')): y_ = unit(np.array(y_, float)); x_ = unit(np.cross(y_, n)); s.fin(c, np.stack([x_, y_, np.cross(x_, y_)], 1), col)
        s.bx((1.28, 0, 1.52), (1.70, .27, 2.08), 'planks', 'd', .008); s.coil((1.48, .272, 1.80), (0, 1, 0), .14, .012, 3, 'c_orange', 0)
        for i in range(5): s.bx((1.30 + .055 * i, .452, 1.42), (1.345 + .055 * i, .482, 1.475), 'c_grey', 'd', .008)
        # locker: two doors, vents, handles, stickers; a bag on top
        for z0, z1 in ((-2.06, -1.73), (-1.71, -1.38)):
            s.bx((1.088, .10, z0), (1.104, 1.90, z1), 'green', 'r', .006); m = (z0 + z1) / 2
            for y in (1.62, 1.66, 1.70, 1.74, .24, .28, .32): s.bx((1.082, y, m - .10), (1.090, y + .014, m + .10), 'c_black', 'r', 0)
        for z in (-1.755, -1.685): s.pole([(1.088, 1.02, z), (1.062, 1.03, z), (1.062, 1.15, z), (1.088, 1.16, z)], .008, 'brass', 5)
        s.pic('note2', (1.086, 1.40, -1.56), .09, .09, (-1, 0, 0), (0, 1, .08)); s.pic('photo4', (1.086, 1.36, -1.90), .18, .135, (-1, 0, 0), (0, 1, -.05)); s.bx((1.18, 1.93, -2.04), (1.62, 2.12, -1.42), 'canvas', 'd', .07); s.pole([(1.32, 2.11, -1.86), (1.34, 2.19, -1.80), (1.34, 2.19, -1.66), (1.32, 2.11, -1.60)], .012, 'leather', 5)
        # compressor: tank on feet, motor with fins, belt guard, gauges, yellow hose on the wall, first aid
        for z in (-1.96, -1.48): s.bx((-1.28, 0, z - .03), (-1.56, .17, z + .03), 'dark', 'd', .01)
        for i in range(5): s.bx((-1.205, .50 + .045 * i, -1.86), (-1.225, .515 + .045 * i, -1.56), 'c_grey', 'l', .003)
        s.ring([(0, 0), (.13, 0), (.13, .035), (.115, .045), (0, .045)], 16, 'yellow', (-1.42, .60, -1.52), (0, 0, 1)); s.pole([(-1.30, .74, -1.72), (-1.30, .86, -1.72)], .012, 'brass', 6)
        s.ring([(.055, 0), (.055, .022), (.048, .026), (.046, .018)], 14, 'brass', (-1.30, .90, -1.72), (1, .25, 0)); s.disc('gauge1', np.array([-1.30, .90, -1.72]) + .019 * unit(np.array([1, .25, 0])), .047, (1, .25, 0), seg=14); c = np.array([-1.86, 1.28, -1.74]); s.coil(c, unit(np.array([.99, -.06, 0])), .20, .013, 4.3, 'c_mustard', .05, 15); s.bx(c + [-.10, .17, -.03], c + [.07, .20, .03], 'steel', '', .005); s.slab('aid', (-1.84, 1.84, -1.74), .36, .27, .11, unit(np.array([.93, -.35, 0])), side='c_white', bev=.012); s.slab('lb_breathing2', (-1.217, .60, -1.71), .22, .05, .004, (1, 0, 0), side='c_black', bev=0) if 0 else None
        # cage lamp over the pool
        s.ring([(.19, .02), (.19, .05), (.12, .10), (.05, .12)], 16, 'yellow', (0, 2.66, 0), (0, 1, 0)); s.pole([(0, 2.77, 0), (0, 3.18, 0)], .016, 'steel', 6)
        for k in range(6): a = k * np.pi / 3; e = np.array([math.cos(a), 0, math.sin(a)]); s.pole([(0, 2.69, 0) + e * .175, (0, 2.60, 0) + e * .165, (0, 2.545, 0) + e * .09, (0, 2.53, 0) + e * .0], .005, 'yellow', 4)
    # ---- quarters
    def quarters(s):
        L0 = s.L == 0
        for y in (.32, 1.28): s.bx((-.92, y - .06, -6.30), (-.955, y + .16, -4.15), 'planks', '', .010); s.bx((-.955, y, -6.30), (-2.0, y + .05, -4.15), 'planks', 'l', .004); s.bx((-.962, y + .05, -6.27), (-1.98, y + .15, -4.18), 'canvas', 'l', .03)
        for y, a, b, row in ((.32, -5.72, -4.20, 'cloth'), (1.28, -5.60, -4.20, 'cloth')): s.bx((-.957, y + .12, a), (-1.95, y + .185, b), row, 'ld', .03); s.pillow((-1.40, y + .20, -6.05), (.62, .36, .15), basis((0, 1, .12), (0, 0, -1)), 'canvas') if L0 else None
        s.bx((-.90, 0, -4.17), (-2.0, 1.98, -4.12), 'planks', 'dl', .008); s.bx((-.96, 0, -6.30), (-1.95, .26, -4.17), 'green', 'udl', .0); s.bx((-1.05, 0, -4.10), (-1.90, .38, -2.42), 'green', 'dl', .008); s.bx((-1.03, .38, -4.10), (-2.0, .41, -2.42), 'planks', 'l', .005); s.bx((-1.05, .41, -4.08), (-1.94, .50, -2.44), 'leather', 'l', .03)
        s.bx((.95, .08, -4.55), (1.95, .86, -2.45), 'green', 'udr'); s.bx((1.0, 0, -4.55), (1.8, .08, -2.45), 'dark', 'udr', 0); s.bx((.92, .86, -4.57), (2.0, .90, -2.43), 'wood', 'r', .008, tag='top'); s.bx((1.02, .74, -5.86), (2.0, .78, -5.14), 'planks', 'r', .010, tag='top'); s.ring([(.20, 0), (.20, .02), (.04, .05), (.035, .74)], s.n(12, 6), 'steel', (1.36, 0, -5.5), (0, 1, 0))
        for z0, z1 in ((-6.32, -5.90), (-5.10, -4.68)): s.bx((1.0, 0, z0), (1.80, .37, z1), 'green', 'dr', .008); s.bx((.98, .37, z0 + .01), (1.90, .46, z1 - .01), 'leather', 'r', .03)
        s.bx((1.62, 1.56, -4.52), (2.02, 1.585, -3.52), 'planks', 'r', .005)
        if not L0: return
        for z in (-6.27, -4.19): s.bx((-.91, 0, z - .03), (-.97, 1.98, z + .03), 'planks', 'd', .010)
        s.bx((-.95, .17, -6.26), (-.965, .25, -4.20), 'planks', 'l', .004); s.drawers(-.962, 0, (.03, .25), -6.2, -5.25, -1, 'planks'); s.drawers(-.962, 0, (.03, .25), -5.2, -4.25, -1, 'planks')
        for y in (.95, 1.86):                                                                                                                                    # lamps and prints at the head of each bunk
            s.pole([(-1.86, y - .04, -6.375), (-1.86, y - .02, -6.30), (-1.84, y - .05, -6.24)], .008, 'brass', 5); s.ring([(.020, -.05), (.045, .02), (.040, .02), (.014, -.045)], 10, 'c_mustard' if y > 1 else 'c_red', (-1.84, y - .075, -6.22), unit(np.array([.25, -1, .3])))
        s.slab('photo1', (-1.52, .98, -6.385), .20, .15, .010, (0, 0, 1), side='c_white'); s.slab('photo7', (-1.28, 1.01, -6.385), .16, .12, .010, (0, 0, 1), (.05, 1, 0), 'c_white'); s.slab('photo6', (-1.45, 1.80, -6.385), .20, .15, .010, (0, 0, 1), (-.04, 1, 0), 'c_white')
        z = np.linspace(-6.22, -5.55, 13); x = -.94 + .028 * np.sin(np.arange(13) * 2.3); mt, r, u = s.m('canvas'); P = np.stack([np.stack([x, np.full(13, y), z], 1) for y in (1.94, 1.46)]); g = Geo(); uv = np.stack(np.broadcast_arrays((u + np.arange(13) * .02)[None], np.array([r.v0, r.v1])[:, None]), -1); N = grid_normals(P); N = N * np.sign(N[..., :1] + 1e-9); g.grid(P, uv, mt, N=N); g.grid(P - [.004, 0, 0], uv, mt, N=-N); orient(g); s.g += g; s.pole([(-.94, 1.955, -6.36), (-.94, 1.955, -4.18)], .009, 'brass', 6, caps='ab')          # curtain
        for y in (.62, .88, 1.14): s.bx((-.905, y, -4.60), (-.925, y + .035, -4.24), 'planks', 'l', .004); 
        # reading corner: cushions, a blanket, books, a ukulele on the bulkhead, photographs
        s.pillow((-1.76, .70, -3.88), (.42, .40, .17), rotm((0, 0, 1), 17) @ rotm((0, 1, 0), 96) @ rotm((0, 0, 1), 4), 'cloth'); s.pillow((-1.70, .68, -3.52), (.38, .36, .17), rotm((0, 0, 1), 22) @ rotm((0, 1, 0), 84) @ rotm((0, 0, 1), -9), 'c_mustard'); s.bx((-1.18, .50, -2.86), (-1.76, .56, -2.50), 'cloth', 'd', .02); s.bx((-1.30, .50, -3.30), (-1.46, .528, -3.08), 'c_blue', 'd', .004, R=rotm((0, 1, 0), 22)); s.slab('notebook', (-1.40, .512, -3.02), .30, .21, .012, (0, 1, 0), (-.9, 0, -.3), 'c_red', .002) if 0 else None
        o = np.array([-1.28, 1.42, -4.105]); a = np.linspace(0, 2 * np.pi, 17)[:-1]; R_ = lambda t: .088 + .018 * np.cos(2 * t) - .012 * np.sin(t); q = np.stack([R_(a) * np.cos(a), R_(a) * 1.18 * np.sin(a)], 1); g = Geo(); _, r, u = s.m('c_orange'); F = o + np.c_[q, np.full(16, .055)]; fan(g, F, (0, 0, 1), np.full((16, 2), (u, r.v0)), 'things'); W_ = np.stack([F, F - [0, 0, .055]]); W_ = np.concatenate([W_, W_[:, :1]], 1); _, r2, u2 = s.m('c_brown'); g.grid(W_, np.full((2, 17, 2), (u2, r2.v0)), 'things', N=np.broadcast_to(unit(np.c_[q, 0 * q[:, 0]])[np.r_[0:16, 0]], (2, 17, 3))); orient(g); s.g += g; s.disc_('c_black', o + [0, .028, .057], .026, (0, 0, 1)); s.bx(o + [-.017, .08, .042], o + [.017, .36, .064], 'c_brown', '', .003); s.bx(o + [-.026, .355, .036], o + [.026, .435, .058], 'c_brown', '', .004); [s.pole([o + [x, -.05, .068], o + [x, .37, .067]], .0012, 'c_paper', 3) for x in (-.010, -.0035, .0035, .010)]; s.bx(o + [-.028, -.062, .054], o + [.028, -.050, .066], 'c_black', '', .002)
        s.frame('photo5', (-1.62, 1.56, -4.112), .24, .18, (0, 0, 1)); s.frame('photo3', (-1.60, 1.30, -4.112), .22, .165, (0, 0, 1)); s.pic('calendar', (-1.02, 1.46, -4.118), .24, .33, (0, 0, 1))
        # galley: doors, sink, stove with a kettle, mugs on hooks, shelf, plant, towel
        for a, b in ((-4.53, -4.02), (-4.00, -3.49), (-3.47, -2.98), (-2.96, -2.47)): s.drawers(.95, 0, (.10, .66), a, b, 1); s.drawers(.95, 0, (.66, .85), a, b, 1)
        s.bx((1.14, .898, -4.36), (1.66, .912, -3.92), 'c_dark', 'd', .004)
        for z in (-4.25, -4.04): s.ring([(.085, 0), (.085, .008), (.03, .012), (0, .010)], 12, 'c_black', (1.40, .910, z), (0, 1, 0))
        c = np.array([1.40, .922, -4.25]); s.ring([(.078, 0), (.100, .012), (.104, .05), (.082, .105), (.046, .125), (.046, .130), (.0, .150)], 14, 'red', c, (0, 1, 0), hard=False); s.ring([(0, 0), (.012, .004), (.012, .018), (0, .024)], 7, 'c_black', c + [0, .148, 0], (0, 1, 0), hard=False); s.pole([c + [-.085, .06, .02], c + [-.135, .105, .032], c + [-.155, .135, .036]], np.array([.020, .013, .010]), 'red', 7); s.pole([c + [.0, .115, -.075], c + [0, .185, -.07], c + [0, .215, 0], c + [0, .185, .07], c + [0, .115, .075]], .008, 'c_black', 5)
        lo, hi = np.array([1.18, .80, -3.32]), np.array([1.60, .905, -2.92])                                                                                          # steel sink, standing a little proud
        for a, b in (((lo[0], .898, lo[2]), (lo[0] + .03, .908, hi[2])), ((hi[0] - .03, .898, lo[2]), (hi[0], .908, hi[2])), ((lo[0], .898, lo[2]), (hi[0], .908, lo[2] + .03)), ((lo[0], .898, hi[2] - .03), (hi[0], .908, hi[2]))): s.bx(a, b, 'steel', 'd', .003)
        s.bx((lo[0] + .02, .9005, lo[2] + .02), (hi[0] - .02, .902, hi[2] - .02), 'c_grey', 'dlrfa', 0); s.pole([(1.68, .90, -3.12), (1.68, 1.06, -3.12), (1.63, 1.12, -3.12), (1.52, 1.10, -3.12), (1.50, 1.06, -3.12)], .011, 'steel', 7); s.ring([(.030, 0), (.030, .02), (.012, .03)], 9, 'steel', (1.68, .90, -3.12), (0, 1, 0)); s.cup((1.72, .902, -2.98), 'c_sky', ang=2.8); s.bx((1.08, .90, -3.80), (1.34, .918, -3.46), 'planks', 'd', .004); s.ring([(0, 0), (.034, .006), (.040, .035), (.030, .062), (0, .068)], 9, 'c_orange', (1.20, .918, -3.66), (0, 1, 0), hard=False); s.ring([(0, 0), (.032, .006), (.038, .033), (.028, .058), (0, .064)], 9, 'c_mustard', (1.27, .918, -3.58), (0, 1, 0), hard=False)
        for i, z in enumerate((-4.42, -4.28, -4.14, -4.0)): s.pole([(1.68, 1.56, z), (1.68, 1.525, z), (1.665, 1.515, z), (1.655, 1.53, z)], .004, 'brass', 4); s.cup((1.665, 1.415, z), ('c_white', 'c_teal', 'c_mustard', 'c_red')[i], ang=0, fill='c_dark')
        x = s.books((1.86, 1.585, -4.48), (0, 0, 1), (0, 1, 0), (-1, 0, 0), range(14, 22), .20, .14)
        for i, z in enumerate((-4.12, -4.02, -3.92, -3.82)): s.jar((1.76, 1.585, z), .040, .115 + .02 * (i % 2), ('c_brown', 'c_cream', 'c_orange', 'c_green')[i], 'c_silver'); 
        s.ring([(.055, 0), (.055, .13), (0, .13)], 11, 'c_blue', (1.78, 1.585, -3.70), (0, 1, 0)); s.ring([(.058, .125), (.058, .145), (0, .155)], 11, 'c_blue', (1.78, 1.585, -3.70), (0, 1, 0))
        c = np.array([1.70, .90, -2.62]); s.ring([(.062, 0), (.088, .13), (.094, .13), (.094, .15), (.082, .15), (.078, .125), (0, .125)], 12, 'c_orange', c, (0, 1, 0)); r = np.random.default_rng(8)                                      # a trailing plant
        for i in range(9):
            a = i * 2.4; reach = r.uniform(.10, .24); drop = r.uniform(-.16, .20) if math.cos(a) < .3 else r.uniform(.05, .2); st = spline([c + [0, .13, 0], c + [reach * .5 * math.cos(a), .20 + max(drop, 0) * .6, reach * .5 * math.sin(a)], c + [reach * math.cos(a), .14 + drop, reach * math.sin(a)]], 7); s.pole(st, .003, 'c_green', 3)
            for k in (2, 3, 4, 5, 6): d = unit(np.array([math.cos(a + (-1) ** k * 1.1), .25, math.sin(a + (-1) ** k * 1.1)])); w = r.uniform(.040, .062); up_ = unit(np.array([.1 * r.normal(), 1, .1 * r.normal()])); n = unit(up_ - up_ @ d * d); sd = np.cross(d, n); p = st[k]; P = np.array([p, p + d * w * .8 + sd * w * .42 - n * .004, p + d * w * 1.7 - n * .012, p + d * w * .8 - sd * w * .42 - n * .004, p + d * w * .8 + n * .008]); T = s.T['leaf']; uv = T.uv(np.array([.5, 1, .5, 0, .5]), np.array([1, .5, 0, .5, .5])); I = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]; g = Geo(); g.add(P, n, uv, I, 'things'); g.add(P - n * .001, -n, uv, I, 'things'); orient(g); s.g += g
        s.pole([(.935, .60, -2.90), (.905, .60, -2.90), (.905, .60, -2.55), (.935, .60, -2.55)], .008, 'brass', 5); s.bx((.898, .24, -2.86), (.912, .612, -2.62), 'canvas', '', .004); s.bx((.893, .30, -2.859), (.899, .34, -2.621), 'c_red', 'r', 0)
        # table: chess, a mug, a book; clock, barometer and fish poster on the stern wall; rug
        s.slab('chess', (1.42, .795, -5.50), .34, .34, .014, (0, 1, 0), (.96, 0, .28), 'c_brown', .002); r = np.random.default_rng(3)
        for i in range(9): a, b = r.integers(0, 8, 2); q = np.array([(a - 3.5) * .039, 0, (b - 3.5) * .039]); R = basis((0, 1, 0), (.96, 0, .28)); p = np.array([1.42, .7965, -5.50]) + R[:, 0] * q[0] + R[:, 1] * q[2]; h = r.uniform(.028, .055); s.ring([(.012, 0), (.005, .012), (.008, h * .8), (0, h)], 5, 'c_cream' if i % 2 else 'c_brown', p, (0, 1, 0), hard=False)
        s.cup((1.18, .78, -5.24), 'c_green', ang=2.); s.bx((1.66, .78, -5.36), (1.82, .81, -5.16), 'c_red', 'd', .003, R=rotm((0, 1, 0), -12)); s.slab('poster', (1.02, 1.72, -6.385), .42, .56, .010, (0, 0, 1), side='planks', bev=.003); s.slab('photo4', (.98, 1.28, -6.385), .22, .165, .012, (0, 0, 1), side='planks'); c = np.array([0, 2.12, -6.40]); s.ring([(.125, 0), (.125, .04), (.112, .052), (.100, .052), (.097, .036)], 20, 'brass', c, (0, 0, 1), up=(0, 1, 0)); s.disc('gauge2', c + [0, 0, .037], .099, (0, 0, 1), seg=20); c = np.array([-.52, 1.98, -6.40]); s.ring([(.085, 0), (.085, .03), (.075, .038), (.066, .038), (.064, .026)], 16, 'brass', c, (0, 0, 1), up=(0, 1, 0)); s.disc('gauge1', c + [0, 0, .027], .066, (0, 0, 1), seg=16)
        s.slab('rug', (-.02, .012, -4.72), 1.5, .95, .010, (0, 1, 0), (1, 0, 0), 'c_red', .002)
        for sd in (1, -1): s.pole([(sd * .30 - .02, .0, -6.31), (sd * .30 - .02, .0, -6.31)], .01, 'c_black', 3) if 0 else None
    # ---- pipes, valves, trays along the ceiling
    def overhead(s):
        at = lambda a, r=1.86: (r * math.cos(D(a)), CY + r * math.sin(D(a)))
        for a, r, row, z1 in ((60, .042, 'trim', 7.38), (66.5, .024, 'brass', 7.38), (72, .018, 'c_teal', 7.0), (106, .020, 'steel', 7.38), (112, .046, 'steel', 6.2), (119.5, .026, 'red', 7.38)):
            x, y = at(a); s.pole([(x, y, ZA), (x, y, -2.2), (x, y, 2.4), (x, y, z1)] if z1 > 7 or row != 'steel' else [(x, y, ZA), (x, y, 2.4), (x, y, z1 - .25), (x * 1.04, y + .05, z1 - .08), (x * 1.08, y + .16, z1)], r, row, 7, tag='half')
            for z in (-5.1, -3.1, .75, 4.6) if r > .025 else (): s.ring([(r + .001, -.028), (r + .014, -.028), (r + .014, .028), (r + .001, .028)], 7, row if row in ('brass', 'red') else 'steel', (x, y, z), (0, 0, 1))
        for a, z, row, tag in ((60, 4.95, 'red', 'lb_ballast'), (119.5, 4.15, 'red', 'lb_hydraulics'), (112, -.55, 'red', 'lb_breathing2'), (66.5, .95, 'brass', 'lb_oxygen'), (60, -3.35, 'red', 'lb_fresh'), (112, -5.35, 'red', 'lb_bilge')):
            x, y = at(a); e = unit(np.array([-x, CY - y, 0])); s.ring([(.030, 0), (.030, .06), (.018, .07), (.014, .11)], 8, 'brass', (x, y, z), e); s.wheel(np.array([x, y, z]) + e * .135, e, .075, row, .008, 3, .03); s.slab(tag, np.array([x, y, z + .28]) + e * .055, .24, .055, .004, e, (0, 0, 1) if 0 else unit(np.cross((0, 0, 1) if x > 0 else (0, 0, -1), e)), 'c_black', 0)
        for sg in (1, -1): s.bx((sg * .10, 2.955, ZA), (sg * .115, 3.00, 7.3), 'steel', '', 0, tag='half')
        s.bx((-.10, 2.955, ZA), (.10, 2.962, 7.3), 'steel', '', 0, tag='half')
        for i, (x, col) in enumerate(((-.06, 'c_black'), (-.02, 'c_grey'), (.025, 'c_black'), (.06, 'c_orange'))): s.pole([(x, 2.985 + .006 * (i % 2), ZA), (x + .02, 2.985, 0.), (x, 2.985, 7.3)], .013, col, 5, tag='half')
        # lamp shades of the lab and the quarters, a small one at the helm
        for z, y, col in ((4.4, 2.70, 'green'), (-4.2, 2.70, 'c_red')): s.ring([(.03, .13), (.06, .115), (.215, -.02), (.208, -.022), (.055, .10), (0, .105)][::1], 20, col, (0, y, z), (0, -1, 0), hard=[2, 3]) if 0 else None; s.ring([(.215, -.03), (.10, .06), (.05, .10), (.035, .12), (0, .125)], 20, col, (0, y, z), (0, 1, 0), hard=False); s.ring([(0, .10), (.05, .085), (.10, .045), (.209, -.034), (.215, -.03)], 20, 'c_white', (0, y, z), (0, 1, 0), hard=False); s.pole([(0, y + .12, z), (0, 2.96, z)], .009, 'c_black', 5)
        s.ring([(.10, .04), (.10, .06), (.07, .085), (0, .09)], 14, 'brass', (0, 2.70, 6.85), (0, 1, 0)); s.pole([(0, 2.78, 6.85), (0, 2.96, 6.85)], .010, 'brass', 5)
        for k in range(4): a = k * np.pi / 2 + .4; e = np.array([math.cos(a), 0, math.sin(a)]); s.pole([(0, 2.74, 6.85) + e * .092, (0, 2.67, 6.85) + e * .075, (0, 2.645, 6.85) + e * 0.], .0045, 'brass', 4)
        p = festoon(); s.pole(p, .0045, 'c_black', 3)
BOARD = (np.array([-1.857, 1.679, 5.05]), unit(np.array([.962, -.274, 0]))); BW, BH = 1.05, .46
SCREEN = (np.array([1.594, 1.13, 5.0]), .57, .43)
def festoon():
    """string of small lamps through the quarters"""
    pts = []
    for a, b in (((1.32, 2.52, -6.36), (-.95, 2.74, -5.6)), ((-.95, 2.74, -5.6), (1.02, 2.70, -4.35)), ((1.02, 2.70, -4.35), (-1.02, 2.70, -3.35)), ((-1.02, 2.70, -3.35), (1.0, 2.70, -2.32))): t = np.linspace(0, 1, 10)[:-1]; pts.append(lerp(np.array(a), np.array(b), t[:, None]) - np.stack([0 * t, .13 * np.sin(np.pi * t), 0 * t], 1))
    return np.vstack([*pts, [[1.0, 2.70, -2.32]]])
def inside(rows, th, books, L):
    s = Inside(rows, th, L); s.B = books; s.kf, s.kb = next(KEY), next(KEY); s.lining(); s.ribs(); s.floor(); s.pool(); s.helm(); s.lab(); s.wet(); s.quarters()
    if L == 0: s.overhead()
    return s.g
def yoke(rows, th):
    """control wheel; origin = pivot in the column, the pilot sits towards -z"""
    s = Room(rows, th, 0); s.pole([(0, 0, .04), (0, .0, -.10), (0, .02, -.17)], .022, 'steel', 9, caps='a'); s.ring([(.040, -.02), (.040, .02), (.024, .03)], 12, 'c_black', (0, 0, -.03), (0, 0, -1)); s.bx((-.055, -.03, -.205), (.055, .055, -.165), 'dark', '', .012); s.disc_('brass' if 0 else 'c_mustard', (0, .012, -.2062), .020, (0, 0, -1), 12)
    for sd in (1, -1): s.pole([(sd * .04, .005, -.185), (sd * .13, -.012, -.19), (sd * .175, .02, -.195), (sd * .185, .085, -.20), (sd * .165, .15, -.21)], np.array([.013, .013, .017, .018, .016]), 'dark', 8, caps='b', dome=.01); s.bx((sd * .150, .150, -.222), (sd * .172, .166, -.204), 'c_red', '', .004)
    return s.g
