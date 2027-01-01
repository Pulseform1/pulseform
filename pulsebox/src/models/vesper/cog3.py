"""Three tall ones, for later: long coats, stilts for legs, and nobody's face. cog3.js moves them and cog2.html is the page to look at them on. same file format, joints and materials as cog.py, and the hands and limbs of cog2.py.
lamp: the Long Lamplighter, whose head is the lamp, and who puts them out as well as lighting them.  bell: Sexton Vane, a bell for a head, six more on a yoke, and the key to somewhere.  stitch: Madame Selvedge, a tailor. her shears come apart.
python cog3.py lamp|bell|stitch out.bin      m: 0 body, 1 metal, 2 light, 3 pale, 4 second colour, 5 coat, 6 ink"""
import os; CP2 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cog2.py')).read(); exec(CP2[CP2.index('import os'):CP2.index('# ================================================================ THE WINTER USHER')])
PI = np.pi; box = lambda p, c, h, r=.004: np.maximum(np.maximum(np.abs(p[..., 0]-c[0])-h[0], np.abs(p[..., 1]-c[1])-h[1]), np.abs(p[..., 2]-c[2])-h[2])
def block(n, m, c, h, tris=60): c = V_(*c); h = V_(*h); k = np.array([[x, y, z] for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); plate(n, m, [c+q*h for q in k])
def plate(n, m, pts):
    """anything flat-sided: the hull of some corners, with hard edges"""
    from scipy.spatial import ConvexHull
    P_ = np.array(pts, float); H = ConvexHull(P_); v, t, nn = [], [], []
    for s, e in zip(H.simplices, H.equations): a, b, c = P_[s]; s = s if np.cross(b-a, c-a)@e[:3] > 0 else s[::-1]; o = len(v); v += [P_[i] for i in s]; nn += [e[:3]]*3; t.append([o, o+1, o+2])
    put(n, m, (np.array(v, np.float32), np.array(t, np.int32), np.array(nn, np.float32)))
def blade(n, m, rows, me=1, edge=2):
    """a blade standing along y, its flat to x. rows: (y, z of the back, z of the edge, half thickness). it is thick at the back and nothing at the edge, and it has a bevel"""
    for (y0, b0, e0, h0), (y1, b1, e1, h1) in zip(rows, rows[1:]):
        k0, k1 = b0+(e0-b0)*.62, b1+(e1-b1)*.62; plate(n, m, [(s*h, y, z) for y, b, k, h in ((y0, b0, k0, h0), (y1, b1, k1, h1)) for s in (-1, 1) for z in (b, k)]); plate(n, me, [(s*h*.98, y, k) for y, k, h in ((y0, k0, h0), (y1, k1, h1)) for s in (-1, 1)]+[(0, y0, e0), (0, y1, e1)])
def buckle(n, c, d, nn, L=.085, w=.013, m=3):
    """a strap lying across the edge of something, and the buckle on it"""
    c, d, nn = V_(*c), unit(d), unit(nn); u = np.cross(nn, d); f = lambda a, b, o: c+d*a+u*b+nn*o; B = lambda m_, a0, a1, b0, b1, o0, o1: plate(n, m_, [f(a, b, o) for a in (a0, a1) for b in (b0, b1) for o in (o0, o1)]); B(m, -L*.55, L*.62, -w, w, .002, .010); r = w*1.65; t = .0045
    for a0, a1, b0, b1 in ((-L*.34, -L*.34+t*1.7, -r, r), (.004, .004+t*1.7, -r, r), (-L*.34, .010, -r, -r+t*1.7), (-L*.34, .010, r-t*1.7, r)): B(1, a0, a1, b0, b1, .008, .019)
    for a in (.24, .44): put(n, 6, ball(f(L*a, 0, .010), .0036, 20))
def torso(vest=6, coat=5, w=1.0, top=.52, rows=4, gap=.040, lap=1):
    """long and thin: hips, a waist that is hardly there, a chest like a shield, and the top half of the coat over it"""
    part('hips', None, (0, 0, 0)); pel = lambda p: loft(p, [(-.13, 0, 0, .088, .078), (-.05, 0, -.004, .110, .092), (.05, 0, 0, .098, .080), (.14, 0, .002, .084, .070), (.23, 0, .002, .088, .072)], 2.2); put('hips', 0, mesh(pel, (-.14, -.15, -.12), (.14, .26, .12), .009, 700))
    part('chest', 'hips', (0, .16, 0)); bd = lambda p: loft(p, [(.02, 0, 0, .118, .098), (.10, 0, .002, .100, .083), (.20, 0, .004, .094*w, .080), (.33, 0, .008, .140*w, .104), (.45, 0, .004, .176*w, .108), (.535, 0, -.006, .138*w, .082), (.60, 0, -.008, .056, .054), (.70, 0, .0, .044, .046)], 2.3); fz = lambda x, y: project(bd, abs(x), y, .0, .22)
    put('chest', vest, mesh(lambda p: np.maximum(bd(p), np.maximum(.02-p[..., 1], p[..., 1]-.66)), (-.2, 0, -.14), (.2, .70, .16), .010, 1400)); g = lambda p: gap+.115*np.clip((p[..., 1]-.24)/.30, 0, 1)**1.5
    put('chest', coat, mesh(lambda p: smax(smax(bd(p)-.013, np.where(p[..., 2] > 0, g(p)-np.abs(p[..., 0]), -1), .005), np.maximum(p[..., 1]-.565, .03-p[..., 1]), .005), (-.22, .0, -.15), (.22, .60, .17), .0085, 2300))
    ge = lambda y: gap+.115*np.clip((y-.24)/.30, 0, 1)**1.5
    for s in (-1, 1):
        put('chest', 1, strand([(s*ge(y), y, fz(ge(y), y)+.015) for y in np.linspace(.045, .545, 11)], .0062, .0058, Zf, 26, 5, full))
        for k in range(rows): y = .10+.095*k; x = ge(y)+.026+.006*k; c = V_(s*x, y, fz(x, y)+.014); put('chest', 1, ball(c, (.0155, .0155, .010), 90), ringr(c+V_(0, 0, .003), .0145, .004, k=14))
    for x in (-.022, 0, .022): put('chest', 1 if x == 0 else 0, strand([(x*(1+.6*k/9), y, fz(x, y)+.002) for k, y in enumerate(np.linspace(.06, .50, 10))], .0040 if x else .0055, .004, Zf, 18, 5, full))   # a zip, and a rib to each side of it
    return bd, fz
def belt(m=3, y=.055, r=.112, rz=.094, w=.022): put('hips', m, strand([V_(np.sin(b)*r, y-.010*np.cos(b), np.cos(b)*rz) for b in np.linspace(0, 2*PI, 40)], w, .009, out_, 44, 6, full))
def coat(N, L0, L1, F, m=5, lin=4, rim=1, gapa=.42, point=.0, n0='p', over=.80, side=None, straps=6, ms=3, wave=.030):
    """the bottom half of it: N wide pieces, each hung from the waist on its own. the two in front are cut back, and buckled all the way down"""
    for i in range(N):
        a0 = gapa+(2*PI-2*gapa)*(i+.5)/N; h_ = (2*PI-2*gapa)/N*over; n = f'{n0}{i}'
        def pan(a, v, g=0): bk = .5-.5*np.cos(a); L = L0+(L1-L0)*bk; r = .112+.052*min(1, v*7)**.8+F*v**1.25; return V_(np.sin(a)*(r+g), .085-L*v, np.cos(a)*(r*.88+g)-.12*v*v*bk)
        part(n, 'hips', tuple(pan(a0, 0))); fold = lambda u, v: wave*v*np.cos(u*PI*1.0)+.004*(i % 2)+.012*u*v; lead = -1 if i == 0 else 1 if i == N-1 else 0
        pt = lambda u, v, g=0: pan(a0+h_*u, v+point*max(0, v-.72)/.28*(1-abs(u))+(.10*max(0, v-.5)*2*(1+lead*u)*.5*(-1) if lead else 0), g+fold(u, v)); sh = [[pt(u, v) for v in np.linspace(0, 1, 25)] for u in np.linspace(-1, 1, 15)][::-1]; o, inn, rm = grid(sh, thick=.011); put(n, side(i) if side else m, o); put(n, lin, inn); put(n, rim, rm)
        put(n, rim, strand([pt(u, .985, .004) for u in np.linspace(-1, 1, 13)], .007, .005, out_, 18, 5, full))
        if not lead: put(n, 6 if (side(i) if side else m) != 6 else 0, strand([pt(0, v, .004) for v in np.linspace(.03, .97, 9)], .0042, .003, out_, 14, 4, full))
        else:
            e = lead; put(n, rim, strand([pt(e*.985, v, .004) for v in np.linspace(.0, .99, 10)], .0085, .006, out_, 18, 5, full))
            for k in range(straps): v = .20+.68*k/max(1, straps-1); c = pt(e*.88, v, .004); d = pt(e, v)-pt(e*.8, v); a = pt(e*.88, v+.02)-pt(e*.88, v-.02); buckle(n, c, d, np.cross(a, d)*(1 if np.cross(a, d)@out_(c) > 0 else -1), .115-.004*k, .0145, ms)
def collar(h=.17, m=5, lin=4, y=.535, r=.080, open_=.55, flare=.07, dip=.0):
    for s in (-1, 1):
        f = lambda u, v, g=0: V_(s*np.sin(open_+(PI-open_)*u)*(r+flare*v+g), y+(h*(.72+.45*(1-u)**2)-dip*u)*v+.012*np.sin(u*PI), np.cos(open_+(PI-open_)*u)*(r*.92+flare*.9*v+g)-.010); g_ = [[f(u, v) for v in np.linspace(0, 1, 6)] for u in np.linspace(0, 1, 16)]; o, inn, rm = grid(g_ if s > 0 else g_[::-1], thick=.010); put('chest', m, o); put('chest', lin, inn); put('chest', 1, rm)
def sleeve(s, S, L1=.40, L2=.42, m=5, ink=6, shut=True, x=.178, cap=1, cuffm=None):
    """an arm that is too long, in a sleeve that is tight and has a seam, with a cuff turned back"""
    n = '1'+S; T, E, H = limb(n, s, 'chest', (s*x, .485, -.004), L1, L2, (.043, .035, .023), m, m); U = lambda q: T(shift(q, E))
    put('u'+n, 1, T(strand([(np.sin(a)*.0425, -L1*.55+.012*np.cos(a*3), np.cos(a)*.0425) for a in np.linspace(0, 2*PI, 26)], .0065, .004, out_, 30, 5, full))); put('u'+n, ink, T(strand([(.030, -.05, .034), (.034, -L1*.5, .028), (.030, -L1*.95, .022)], .009, .005, out_, 10, 5, full)))
    cf = lambda a, v, g=0: V_(np.sin(a)*(.030+.026*v+g), -L2+.045+.14*v+.028*v*np.cos(a), np.cos(a)*(.030+.026*v+g)); o, inn, rm = grid([[cf(a, v) for v in np.linspace(0, 1, 5)] for a in np.linspace(0, 2*PI, 25)], thick=.007); put('f'+n, cuffm if cuffm is not None else 3, U(o)); put('f'+n, 4, U(inn)); put('f'+n, 1, U(rm)); [put('f'+n, 1, U(ball(cf(a, .55, .007), .008, 36))) for a in (1.2, 1.75, 2.3)]
    put('f'+n, m, U(ball((0, .0, -.012), (.040, .050, .040), 160)))
    if cap:
        for k in range(cap): c = V_(.004+.010*k, .010-.050*k, 0); put('u'+n, 3 if k == 0 else m, T(mesh(lambda p: np.maximum(np.abs(ell(p, tuple(c), (.070-.004*k, .066, .068-.004*k)))-.0055, c[1]-.020-p[..., 1]), c-.10, c+.10, .009, 420))); put('u'+n, 1, T(strand([V_(np.sin(a)*(.068-.004*k), c[1]-.020, np.cos(a)*(.066-.004*k))+V_(c[0], 0, 0) for a in np.linspace(0, 2*PI, 28)], .0065, .005, out_, 32, 5, full)))
    fist('h'+n, T, H, ink, 1.12, .018) if shut else hand('h'+n, T, H, ink, 1, 1.1, 1.25, 1.1)
    put('h'+n, 1, T(shift(ringr((0, .014, 0), .028, .006, 'y', k=16), H))); return T, E, H
def stilt(s, S, L1=.66, L2=.62, m0=6, m1=3, spike=1, foot='blade'):
    """a leg with no foot: a knee, a long greave with a seam, and a point to stand on"""
    n = '2'+S; T, K, F = limb(n, s, 'hips', (s*.060, -.055, 0), L1, L2, (.056, .042, .026), m0, m0); U = lambda q: T(shift(q, K)); W = lambda q: T(shift(q, F))
    put('f'+n, m1, U(mesh(lambda p: np.maximum(smin(cone(p, (0, -.03, 0), (0, -L2, 0), .053, .034), ell(p, (0, -.17, -.016), (.055, .15, .060)), .02), p[..., 1]+.030-.055*np.clip(p[..., 2]/.05, -1, 1)), (-.08, -L2-.04, -.09), (.08, .06, .09), .009, 900)))
    put('f'+n, 6, U(strand([(0, -.03, .054), (0, -L2*.5, .052), (0, -L2*.97, .036)], .010, .004, Zf, 12, 5, full))); put('f'+n, 1, U(strand([(.057*np.sin(a), -.030+.052*np.cos(a), .058*np.cos(a)) for a in np.linspace(0, 2*PI, 28)], .0085, .0055, out_, 32, 5, full)), U(ringr((0, -L2*.93, 0), .038, .009, 'y', k=20)))
    plate('f'+n, 1, [U((V_(*q)[None], None, None))[0][0] if False else q for q in []]) if False else None
    kn = [(0, .085, .058), (.040, .020, .046), (-.040, .020, .046), (0, -.085, .066), (0, .015, .094)]; q0 = V_(s*.060, -.055, 0)+K; plate('f'+n, 1, [q0+V_(*k) for k in kn])
    f0 = V_(s*.060, -.055, 0)+F
    if foot == 'blade': plate('h'+n, m1, [f0+V_(*q) for q in ((-.036, .030, -.050), (.036, .030, -.050), (-.036, .010, -.054), (.036, .010, -.054), (-.034, .022, .070), (.034, .022, .070), (-.030, -.004, .076), (.030, -.004, .076))]); plate('h'+n, spike, [f0+V_(*q) for q in ((-.026, .012, -.034), (.026, .012, -.034), (-.022, .0, .050), (.022, .0, .050), (0, -.230, .086), (0, -.120, .094))]); plate('h'+n, 6, [f0+V_(*q) for q in ((-.018, .006, -.052), (.018, .006, -.052), (-.016, -.030, -.030), (.016, -.030, -.030), (0, -.020, -.094))])
    if foot == 'boot':   # a real one: a heel, a sole, and a long toe that turns up
        V8 = lambda x, y, z: f0+V_(x, y, z); sh = lambda p: smin(smin(cone(p, f0+V_(0, .055, -.004), f0+V_(0, -.02, 0), .036, .040), chain(p, [tuple(f0+V_(0, -.030, .0)), tuple(f0+V_(0, -.052, .085)), tuple(f0+V_(0, -.062, .150))], [.041, .037, .029], .02), .02), ell(p, tuple(f0+V_(0, -.045, -.022)), (.036, .036, .038)), .016)
        put('h'+n, m1, mesh(lambda p: np.maximum(sh(p), (f0[1]-.080)-p[..., 1]), f0+V_(-.07, -.10, -.08), f0+V_(.07, .11, .20), .007, 900)); put('h'+n, 1, strand([V8(0, -.064, .150), V8(0, -.060, .190), V8(0, -.030, .222)], .027, .017, lambda c: V_(0, 1, 0), 8, 8, lambda t: 1-.96*t**1.4))
        out_l = [(np.sin(b)*(.040 if np.cos(b) < 0 else .043), (.030+np.cos(b)*.070) if np.cos(b) < 0 else .030+np.cos(b)*.145) for b in np.linspace(0, 2*PI, 22)[:-1]]; plate('h'+n, 6, [V8(x, y, z) for x, z in out_l for y in (-.100 if z < .0 else -.092, -.076)]); plate('h'+n, 6, [V8(x, y, z) for x in (-.034, .034) for y, z0, z1 in ((-.100, -.046, .010), (-.080, -.050, .018)) for z in (z0, z1)])
        put('h'+n, 1, strand([(f0[0]+np.sin(a)*.043, f0[1]+.040+.010*np.cos(a), f0[2]+np.cos(a)*.042) for a in np.linspace(0, 2*PI, 24)], .010, .006, lambda c: unit((c-f0)*V_(1, 0, 1)), 26, 6, full)); buckle('h'+n, f0+V_(0, -.012, .052), (1, 0, 0), (0, .75, .66), .085, .013, 3)
    if foot == 'pin': put('h'+n, spike, W(strand([(0, .03, 0), (0, -.05, .004), (0, -.23, .030)], .024, .024, Zf, 9, 8, lambda t: 1-.97*t**1.2)), W(ringr((0, .004, 0), .032, .008, 'y', k=18))); put('h'+n, 2, W(ball((0, -.03, .026), (.007, .013, .006), 40)))
    if foot == 'hoof': plate('h'+n, spike, [f0+V_(*q) for q in ((-.030, .02, -.036), (.030, .02, -.036), (-.030, .02, .040), (.030, .02, .040), (-.046, -.090, .110), (.046, -.090, .110), (-.040, -.230, .060), (.040, -.230, .060), (0, -.230, .150), (-.030, -.200, -.030), (.030, -.200, -.030))])
    return T, K, F
def ribbon(id, k, at, L, w, m, lin, d=(0, 0, -1), rim=1, end=1, holes=0):
    """something long that is never still: k joints one after another, straight out behind"""
    d = unit(d); prev = 'chest'
    for i in range(k):
        a_, b_ = V_(*at)+d*L*i, V_(*at)+d*L*(i+1); n = f'{id}{i}'; part(n, prev, tuple(a_)); prev = n; wd = lambda v: w*(1+.35*(i+v)/k)*(1 if i < k-1 or not end else 1-.96*max(0, v-.45)/.55); o, inn, rm = grid([[a_+(b_-a_)*v*1.05+V_(u*wd(v), .008*np.cos(u*2), 0) for v in np.linspace(0, 1, 6)] for u in np.linspace(-1, 1, 5)][::-1], thick=.007); put(n, m, o); put(n, lin, inn); put(n, rim, rm); [put(n, 1, ball(a_+d*L*v+V_(0, .010, 0), (.007, .004, .007), 24)) for v in (.3, .8)] if holes else None

# ================================================================ THE LONG LAMPLIGHTER: he has been doing this road for four hundred years. his head is the lamp. the thing on the end of the pole is for putting them out
if WHO == 'lamp':
    bd, fz = torso(vest=6, coat=5, rows=5); belt(3); buckle('hips', (0, .046, .098), (1, 0, 0), (0, 0, 1), .12, .024, 3); coat(8, 1.02, 1.30, .50, straps=7); collar(.115, open_=.62, flare=.075)
    for s in (-1, 1): put('chest', 3, strand([(s*.070, .555, fz(.07, .54)+.018), (s*.110, .44, fz(.11, .44)+.018), (s*.118, .28, fz(.118, .28)+.016)], .015, .006, Zf, 14, 6, full)); buckle('chest', (s*.112, .40, fz(.112, .40)+.018), (0, -1, 0), (s*.2, 0, 1), .10, .015, 3)
    put('chest', 4, *[leaf((s*.012, .545, .070), (s*.5, -1, .35), (0, .3, 1), .15, .030, 0, .18, SKIRT, 7, 6) for s in (-1, 1)]); put('chest', 1, ball((0, .545, .082), (.020, .020, .012), 90))
    part('head', 'chest', (0, .675, .004)); hx = lambda k, r, y: V_(np.sin(2*PI*k/6+PI/6)*r, y, np.cos(2*PI*k/6+PI/6)*r); y0, y1, y2 = .735, .765, .985; r1, r2 = .072, .118
    put('head', 6, strand([(0, .64, 0), (0, .70, 0), (0, .74, 0)], .032, .032, Zf, 6, 9, full)); plate('head', 1, [hx(k, r, y) for k in range(6) for r, y in ((.040, y0-.022), (.082, y0+.010), (.080, y1))]); plate('head', 1, [hx(k, r, y) for k in range(6) for r, y in ((.128, y2), (.128, y2+.020))])
    for k in range(6): a, b = hx(k, r1, y1), hx(k, r2, y2); put('head', 1, strand([a, (a+b)/2, b], .0095, .0095, out_, 5, 6, full)); c, d = hx(k, r1+.002, y1+.055), hx(k+1, r1+.002, y1+.055); put('head', 1, strand([c*V_(1.12, 1, 1.12), d*V_(1.12, 1, 1.12)], .0050, .0050, out_, 3, 5, full)) if k != 5 else None
    fl = lambda p: smin(chain(p, [(0, .80, 0), (0, .850, .004), (.006, .905, 0), (-.004, .968, 0)], [.030, .054, .034, .004], .02), chain(p, [(.030, .84, 0), (.044, .90, -.004), (.034, .940, 0)], [.026, .017, .002], .015), .015); part('flame', 'head', (0, .790, 0)); put('flame', 2, mesh(fl, (-.08, .75, -.08), (.09, .99, .08), .0055, 1100)); put('head', 1, ringr((0, .782, 0), .032, .008, 'y', k=18))
    for s in (-1, 1): put('flame', 6, strand([(s*.010, .846, project(fl, .010, .846, .0, .1)+.002), (s*.024, .860, project(fl, .024, .860, 0, .1)+.003), (s*.040, .880, project(fl, .038, .876, 0, .1)-.002)], .0090, .006, Zf, 10, 6, LEAF))
    brim = lambda a, v, g=0: V_(np.sin(a)*(.10+.135*v), y2+.028-.050*v+.012*np.cos(2*a)*v+g+.085*v*v*(.5-.5*np.cos(a))**3, np.cos(a)*(.10+(.115+.30*(.5-.5*np.cos(a))**3)*v)); o, inn, rm = grid([[brim(a, v) for v in np.linspace(0, 1, 7)] for a in np.linspace(2*PI, 0, 49)], thick=.010); put('head', 5, o); put('head', 4, inn); put('head', 1, rm); put('head', 1, strand([brim(a, 1) for a in np.linspace(0, 2*PI, 50)], .0065, .006, out_, 60, 5, full))
    for lv, (ra, ya, rb, yb, m) in enumerate(((.112, y2+.020, .076, y2+.110, 5), (.084, y2+.110, .072, y2+.130, 1), (.066, y2+.130, .018, y2+.225, 5), (.026, y2+.222, .022, y2+.240, 1))): plate('head', m, [hx(k, r, y) for k in range(6) for r, y in ((ra, ya), (rb, yb))])
    put('head', 1, ringr((0, y2+.275, 0), .034, .0075, k=22), strand([(0, y2+.305, 0), (0, y2+.345, 0), (0, y2+.40, 0)], .012, .012, Zf, 6, 6, SPIKE)); [put('head', 1, strand([hx(k, .112, y2+.022), hx(k, .096, y2+.07), hx(k, .076, y2+.112)], .0055, .0055, out_, 5, 5, full)) for k in range(6)]
    for s, S in ((1, 'L'), (-1, 'R')): sleeve(s, S, shut=True, cap=2); stilt(s, S, L1=.71, L2=.70, foot='boot')
    ribbon('sc', 6, (.040, .60, -.095), .20, .058, 4, 4, holes=0); ribbon('sd', 5, (-.050, .59, -.095), .19, .040, 3, 3, holes=1)
    # ---- the pole
    n = 'pole'; part(n, None, (0, 0, 0)); put(n, 6, strand([(0, -1.02, 0), (0, 0, 0), (0, .98, 0)], .0155, .0155, Zf, 14, 9, full)); put(n, 1, *[ringr((0, y, 0), .0205, .0075, 'y', k=16) for y in (-1.0, -.62, -.58, -.16, .16, .50, .54, .92)]); put(n, 3, *[strand([(np.sin(b)*.0175, -.14+.28*b/40, np.cos(b)*.0175) for b in np.linspace(0, 40, 90)], .0065, .003, out_, 100, 4, full)])
    put(n, 1, strand([(0, -1.0, 0), (0, -1.10, 0), (0, -1.26, 0)], .024, .024, Zf, 7, 7, lambda t: (.8+.5*np.sin(PI*min(1, t*1.6)))*(1-t**2)+.02))
    for (r, w, a0, a1, sgn) in ((.36, .115, -.35, 2.25, 1),):   # a long crescent, sharp on the outside
        c = V_(0, .74, -.06); st = 15; sec = [(b, w*np.sin(PI*(k+.6)/(st+.2))**.75) for k, b in enumerate(np.linspace(a0, a1, st))]
        for (b0, w0), (b1, w1) in zip(sec, sec[1:]):
            P0 = lambda b, r_, x: c+V_(x, np.cos(b)*r_*1.12, np.sin(b)*r_); plate(n, 1, [P0(b, r-q, s*.0105) for b, w_ in ((b0, w0), (b1, w1)) for q in (w_*.45, w_) for s in (-1, 1)]); plate(n, 3, [P0(b, r-w_*.45, s*.0104) for b, w_ in ((b0, w0), (b1, w1)) for s in (-1, 1)]+[P0(b, r, 0) for b in (b0, b1)])
        for b in (.45, 1.15): e = c+V_(0, np.cos(b)*(r-.10)*1.12, np.sin(b)*(r-.10)); put(n, 1, strand([(0, e[1]*.5+.46, 0), (0, (e[1]+.9)/2, e[2]*.5), e], .011, .010, Xf, 9, 6, full))
    for y, z in ((.90, -.03), (.80, -.05)): put(n, 1, strand([(0, y-.05, 0), (0, y+.02, z*2.2), (0, y+.12, z*4)], .014, .012, Xf, 8, 6, SPIKE))
    put(n, 1, strand([(0, .96, 0), (0, 1.02, 0), (0, 1.06, 0)], .026, .026, Zf, 6, 8, lambda t: .6+.6*t)); put(n, 2, mesh(lambda p: chain(p, [(0, 1.07, 0), (0, 1.115, 0), (.004, 1.20, 0)], [.020, .034, .002], .01), (-.05, 1.03, -.05), (.05, 1.22, .05), .006, 300))

# ================================================================ SEXTON VANE: he rings them in and he locks up after. there is a crack in his head, and that is where the light gets out
if WHO == 'bell':
    def bell(n, at, r, h, m, crack=False):
        """a bell hanging from its top"""
        at = V_(*at); pr = [(0, .30), (.05, .52), (.16, .60), (.45, .66), (.72, .76), (.90, .92), (1.0, 1.0)]; V = lambda a, i, g=0: at+V_(np.sin(a)*(pr[i][1]*r+g), -pr[i][0]*h, np.cos(a)*(pr[i][1]*r+g)); o, inn, rm = grid([[V(a, i) for i in range(len(pr))] for a in np.linspace(2*PI, 0, 25)], thick=r*.07); put(n, m, o); put(n, 6, inn); put(n, 1, rm); [put(n, 1, strand([at+V_(np.sin(a)*(q*r+.002), -v*h, np.cos(a)*(q*r+.002)) for a in np.linspace(0, 2*PI, 26)], w, w*.8, out_, 30, 5, full)) for v, q, w in ((.18, .605, r*.035), (.66, .735, r*.030), (.985, 1.0, r*.055))]; put(n, 1, ball(at+V_(0, .0, 0), (r*.30, r*.10, r*.30), 60), ringr(at+V_(0, r*.14, 0), r*.14, r*.045, k=14))
    bd, fz = torso(vest=3, coat=5, w=1.10, rows=4, gap=.050); belt(6, w=.026); put('hips', 1, ringr((0, .046, .104), .036, .010, k=24)); put('hips', 4, ball((0, .046, .104), (.028, .028, .010), 120)); coat(7, .92, 1.38, .46, straps=5, lin=4, ms=6, point=.10, wave=.040); collar(.085, open_=.75, flare=.075, m=5, lin=3)
    for s in (-1, 1): put('chest', 6, strand([(s*.15, .52, fz(.12, .50)+.010), (s*.04, .40, fz(.04, .40)+.020), (-s*.085, .24, fz(.085, .24)+.018)], .014, .006, Zf, 16, 6, full))
    put('chest', 1, ringr((0, .378, fz(0, .378)+.026), .030, .009, k=22)); put('chest', 2, ball((0, .378, fz(0, .378)+.022), (.020, .020, .010), 80))
    # ---- his head
    part('head', 'chest', (0, .665, .004)); top, H_, R_ = 1.045, .325, .150; prof = [(0, .0), (.012, .30), (.05, .50), (.16, .60), (.42, .66), (.70, .76), (.90, .93), (1.0, 1.02)]; from scipy.interpolate import PchipInterpolator as PI_; q_ = np.array(prof); rad = PI_(q_[:, 0], q_[:, 1]); hp_ = lambda a, v, g=0: V_(np.sin(a)*(rad(v)*R_+g), top-H_*v, np.cos(a)*(rad(v)*R_+g)); o, inn, rm = grid([[hp_(a, v) for v in np.concatenate([[0, .012, .03], np.linspace(.06, 1, 13)])] for a in np.linspace(2*PI, 0, 41)], thick=.012); put('head', 4, o); put('head', 6, inn); put('head', 1, rm)
    for v, w in ((.14, .008), (.20, .005), (.74, .006), (.985, .013)): put('head', 1, strand([hp_(a, v, .002) for a in np.linspace(0, 2*PI, 44)], w, w*.8, out_, 54, 6, full))
    put('head', 6, mesh(lambda p: ell(p, (0, .80, 0), (.082, .16, .082)), (-.10, .62, -.10), (.10, .98, .10), .012, 400))
    cr = [(-.10, .985), (.05, .84), (-.10, .70), (.08, .56), (-.04, .44), (.10, .30), (.03, .20)]; crw = lambda k: (.24, .21, .20, .17, .13, .08, .01)[k]   # the crack, from the rim up
    G = []
    for (k, (a, v)), (b, w) in zip(enumerate(cr[:-1]), cr[1:]):
        for t in np.linspace(0, 1, 5)[:-1]: q = crw(k)*(1-t)+crw(k+1)*t; G.append([hp_(a+(b-a)*t+q*u, v+(w-v)*t, .0055) for u in (-1, 0, 1)])
    G.append([hp_(cr[-1][0], cr[-1][1], .0055)]*3); G = np.array(G); put('head', 2, grid(G, thick=.002)[0]); [put('head', 1, strand([g[j]+out_(g[j])*.001 for g in G], .0050, .0045, out_, 40, 5, full)) for j in (0, 2)]
    for s in (-1, 1): put('head', 6, strand([hp_(s*(.44+.44*t), .60-.13*t, .004) for t in np.linspace(-.12, 1.12, 7)], .021, .004, out_, 14, 6, LEAF)); put('head', 2, strand([hp_(s*(.46+.38*t), .60-.12*t, .008) for t in np.linspace(0, 1, 7)], .0125, .005, out_, 14, 6, LEAF))
    put('head', 1, ringr((0, top+.036, 0), .034, .011, k=22), ringr((.0, top+.022, 0), .046, .009, 'x', k=22), ball((0, top+.004, 0), (.050, .014, .050), 90)); part('tongue', 'head', (0, .86, 0)); put('tongue', 1, ball((0, .85, 0), (.012, .012, .012), 40))
    # ---- the yoke, and what hangs from it
    part('yoke', 'chest', (0, .560, -.200)); put('chest', 1, *[strand([(s*.085, .50, -.075), (s*.10, .55, -.15), (s*.11, .565, -.215)], .016, .014, Zf, 9, 7, full) for s in (-1, 1)]); Y_ = lambda x: V_(x, .560+.16*x*x, -.225-.16*x*x); put('yoke', 6, strand([Y_(x) for x in np.linspace(-.72, .72, 13)], .034, .026, Zf, 40, 8, lambda t: .55+.55*np.sin(PI*t))); put('yoke', 1, *[strand([Y_(x)+V_(0, np.cos(b)*.036, np.sin(b)*.030) for b in np.linspace(0, 2*PI, 20)], .009, .005, Xf, 24, 5, full) for x in (-.68, -.44, -.20, .20, .44, .68)]); [put('yoke', 1, strand([Y_(s*.70), Y_(s*.76)+V_(0, .03, 0), Y_(s*.80)+V_(0, .12, 0)], .020, .016, Zf, 8, 7, SPIKE)) for s in (-1, 1)]
    for i, x in enumerate((-.68, -.44, -.17, .17, .44, .68)):
        k = abs(x); c = Y_(x)+V_(0, -.030, 0); n = f'b{i}'; part(n, 'yoke', tuple(c)); L = (.14, .34, .20)[(0 if k < .3 else 1 if k < .5 else 2)]; r = (.088, .125, .105)[(0 if k < .3 else 1 if k < .5 else 2)]
        for j in range(int(L/.034)): put(n, 1, ringr(c+V_(0, -.017-.034*j, 0), .013, .0042, 'z' if j % 2 else 'x', k=12, rz=.021))
        bell(n, c+V_(0, -L-.02, 0), r, r*1.75, 4 if i % 2 else 1); put(n, 1, ball(c+V_(0, -L-.02-r*1.80, 0), r*.20, 60)); put(n, 2, strand([c+V_(np.sin(a)*(r*.70), -L-.02-r*.84, np.cos(a)*(r*.70)) for a in np.linspace(0, 2*PI, 20)], r*.045, r*.03, out_, 24, 4, full))
    for s, S in ((1, 'L'), (-1, 'R')): sleeve(s, S, shut=True, cap=1, x=.192, m=5, cuffm=3, ink=6); stilt(s, S, m0=6, m1=3, foot='hoof', spike=1)
    ribbon('sc', 5, (0, .125, -.112), .21, .060, 3, 6, end=1)
    # ---- the key
    n = 'key'; part(n, None, (0, 0, 0)); put(n, 1, strand([(0, -.26, 0), (0, .3, 0), (0, 1.42, 0)], .024, .024, Zf, 18, 9, full)); put(n, 3, strand([(0, -.13, 0), (0, .13, 0)], .0245, .0245, Zf, 6, 10, full)); put(n, 6, *[ringr((0, y, 0), .0275, .005, 'y', k=16) for y in (-.12, -.06, 0, .06, .12)]); put(n, 1, *[ringr((0, y, 0), .034, .012, 'y', k=20) for y in (-.17, .18, .22, .60, 1.40)])
    for a in (0, 2*PI/3, 4*PI/3): put(n, 1, ringr((0, -.40+np.cos(a+PI)*.105, np.sin(a+PI)*.105), .092, .022, 'x', k=30))
    put(n, 2, ball((0, -.40, 0), (.024, .040, .040), 160)); put(n, 1, strand([(0, -.57, 0), (0, -.62, 0), (0, -.70, 0)], .020, .020, Zf, 6, 7, SPIKE))
    out = [(.68, .02, .30), (.80, .02, .34), (.80, .02, .20), (.86, .02, .20), (.86, .02, .37), (1.00, .02, .40), (1.00, .02, .24), (1.06, .02, .24), (1.06, .02, .42), (1.24, .02, .45), (1.42, .02, .28)]
    for (y0, b0, e0), (y1, b1, e1) in zip(out, out[1:]):
        if y1 > y0: blade(n, 4, [(y0, b0, e0, .017), (y1, b1, e1, .017 if y1 < 1.4 else .012)], 3)
    put(n, 1, strand([(0, .66, .02), (0, .62, .10), (0, .67, .30)], .016, .016, Xf, 12, 7, full), strand([(0, 1.42, 0), (0, 1.52, .02), (0, 1.66, .06)], .024, .020, Xf, 8, 7, SPIKE)); [put(n, 2, ringr((s*.0185, y, .13), .026, .005, 'x', k=18)) for y in (.93, 1.16) for s in (-1, 1)]
    for y in (.30, .40, .50): put(n, 1, strand([(0, y, -.02), (0, y+.03, -.07), (0, y+.10, -.11)], .013, .012, Xf, 7, 6, SPIKE))

# ================================================================ MADAME SELVEDGE: she can see what is wrong with the way you are put together, and she has brought her shears
if WHO == 'stitch':
    bd, fz = torso(vest=3, coat=5, w=.90, rows=4, gap=.030); belt(4, w=.024); buckle('hips', (0, .046, .098), (1, 0, 0), (0, 0, 1), .13, .026, 6); coat(8, .62, 1.12, .44, straps=4, ms=6, lin=4, side=lambda i: 5 if i % 2 == 0 else 6, point=.05); collar(.135, open_=.80, flare=.085, m=6, lin=4)
    # ---- measuring tapes, hanging under the coat
    for i in range(6):
        a0 = .42+(2*PI-.84)*(i+1.5)/8; c = V_(np.sin(a0)*.122, .060, np.cos(a0)*.108); L = 1.02+.18*(i % 2); prev = 'hips'
        for j in range(3):
            n = f't{i}{j}'; at_ = lambda v: c+V_(np.sin(a0)*.10*v, -L*v, np.cos(a0)*.10*v); part(n, prev, tuple(at_(j/3))); prev = n; e = V_(np.cos(a0), 0, -np.sin(a0)); w = .036; o, inn, rm = grid([[at_((j+v*1.03)/3)+e*u*w for v in np.linspace(0, 1, 4)] for u in (-1, -.33, .33, 1)], thick=.005); put(n, 3, o); put(n, 3, inn); put(n, 1, rm); nn = out_(c)
            for k in range(9): v = (j+(k+.5)/9)/3; q = at_(v)+nn*.0035; l = w*(1.0 if k % 3 == 1 else .5); plate(n, 6, [q+e*(w-x)*1.0+V_(0, y, 0)+nn*z for x in (0, l) for y in (-.0022, .0022) for z in (0, .002)])
        put(n, 1, ball(at_(1.0), (.020, .012, .014), 50))
    put('chest', 4, *[strand([(s*.030, .10+.075*k, fz(.03, .10+.075*k)+.012), (-s*.030, .145+.075*k, fz(.03, .145+.075*k)+.013)], .0048, .004, Zf, 4, 5, full) for k in range(5) for s in (-1, 1)])
    put('chest', 6, mesh(lambda p: cone(p, (0, .60, -.004), (0, .775, .004), .037, .033), (-.06, .55, -.06), (.06, .83, .06), .008, 260))   # and a neck, for it to be on
    # ---- her head: an ivory egg with a needle's eye in it, and a reel of thread for a hat
    part('head', 'chest', (0, .675, .004)); hy = .835; hd = lambda p: smin(smin(ell(p, (0, hy+.030, -.008), (.080, .098, .092)), ell(p, (0, hy-.040, .022), (.056, .078, .066)), .035), chain(p, [(0, hy+.02, .080), (0, hy-.03, .094)], [.010, .006], .01), .02); put('head', 3, mesh(hd, (-.10, hy-.14, -.12), (.10, hy+.15, .12), .0065, 2600)); hz = lambda x, y: project(hd, x, y, 0, .2)
    put('head', 2, mesh(lambda p: np.maximum(np.where(p[..., 2] > 0, np.abs(hd(p)-.001)-.0035, 1), ell(p*V_(1, 1, 0)+V_(0, 0, 0), (0, hy+.022, 0), (.0145, .062, .1))), (-.03, hy-.06, .04), (.03, hy+.10, .12), .0032, 500)); put('head', 6, strand([V_(np.sin(b)*.0225, hy+.022+np.cos(b)*.078, hz(np.sin(b)*.0225, hy+.022+np.cos(b)*.078)+.001) for b in np.linspace(0, 2*PI, 34)], .0095, .004, Zf, 46, 6, full)); put('head', 1, strand([V_(np.sin(b)*.0165, hy+.022+np.cos(b)*.070, hz(np.sin(b)*.0165, hy+.022+np.cos(b)*.070)+.003) for b in np.linspace(0, 2*PI, 34)], .0055, .005, Zf, 46, 6, full))
    for s in (-1, 1): put('head', 4, strand([(s*x, y, hz(x, y)+.003) for x, y in ((.030, hy+.012), (.044, hy+.020), (.062, hy+.018))], .0050, .004, Zf, 10, 5, SKIRT)); [put('head', 4, strand([(s*x-.006*s, hy+.010-.004, hz(x, hy+.01)+.004), (s*x+.004*s, hy+.030, hz(x, hy+.03)+.004)], .0028, .003, Zf, 4, 5, full)) for x in (.036, .046, .056)]
    put('head', 4, strand([(x, hy-.066-.004*np.cos(x*90), hz(abs(x), hy-.066)+.002) for x in np.linspace(-.020, .020, 5)], .0032, .003, Zf, 9, 5, full), *[strand([(x, hy-.076, hz(abs(x), hy-.074)+.003), (x, hy-.058, hz(abs(x), hy-.058)+.003)], .0022, .003, Zf, 3, 5, full) for x in (-.014, 0, .014)])
    for i in range(16): a = np.radians(75+210*i/15); c = V_(np.sin(a)*.074, hy+.055, -.010+np.cos(a)*.084); put('head', 6 if i % 3 else 4, leaf(c, (np.sin(a)*.42, -1, np.cos(a)*.45), (np.sin(a), .1, np.cos(a)),   .115+.02*(i % 2), .030, .10, .3, SKIRT, 7, 6))
    ax = unit((.28, 1, -.10)); e1 = unit(np.cross(ax, (0, 0, 1))); e2 = np.cross(e1, ax); hc = V_(.028, hy+.108, -.022); W_ = lambda a, r, y: hc+ax*y+(e1*np.sin(a)+e2*np.cos(a))*r
    part('hat', 'head', tuple(hc))
    def disc(r0, y0, r1, y1, m, k=22): plate('hat', m, [W_(2*PI*i/k, r, y) for i in range(k) for r, y in ((r0, y0), (r1, y1))])
    disc(.148, -.004, .148, .010, 1); disc(.142, .010, .130, .022, 5); disc(.060, .020, .060, .175, 6); disc(.110, .172, .118, .184, 5); disc(.120, .184, .120, .194, 1); put('hat', 1, ball(hc+ax*.200, (.022, .014, .022), 60)); put('hat', 4, strand([W_(b, .070+.016*np.sin(PI*min(1, max(0, (b/88))))+.004*np.sin(b*3.1), .032+.134*(.5-.5*np.cos(b*.11*2))) for b in np.linspace(0, 88, 330)], .0085, .0075, lambda c: unit(c-hc-ax*((c-hc)@ax)), 330, 5, full))
    nd = unit((1, .22, .25)); nc = hc+ax*.10; put('hat', 1, strand([nc-nd*.20, nc, nc+nd*.30], .0085, .0085, Zf, 9, 7, lambda t: 1-.95*max(0, t-.6)/.4), ringr(nc-nd*.225, .020, .006, k=18, rz=.012))
    # ---- arms. one shoulder is a pincushion
    for s, S in ((1, 'L'), (-1, 'R')):
        T, E, H = sleeve(s, S, shut=True, cap=0, x=.160, m=6 if s > 0 else 5, cuffm=3, ink=6); stilt(s, S, m0=3, m1=6, foot='pin', L1=.68, L2=.64)
        if s < 0:
            put('u1R', 4, T(mesh(lambda p: ell(p, (.022, .020, 0), (.092, .080, .088))-.006*np.cos(6*np.arctan2(p[..., 0]-.022, p[..., 2])), (-.09, -.08, -.11), (.14, .12, .11), .010, 800))); r_ = np.random.default_rng(3)
            for i in range(13): a, b = r_.uniform(0, 2*PI), r_.uniform(.10, 1.25); d = V_(np.sin(b)*np.sin(a), np.cos(b), np.sin(b)*np.cos(a)); d = unit(d+V_(.75, .25, 0)); c = V_(.022, .020, 0)+d*.070; put('u1R', 1, T(strand([c, c+d*.085], .0032, .0032, Zf, 3, 5, full))); put('u1R', (2, 3, 1)[i % 3], T(ball(c+d*.092, .0115, 50)))
            put('u1R', 1, T(strand([(np.sin(a)*.072+.004, -.050, np.cos(a)*.070) for a in np.linspace(0, 2*PI, 28)], .010, .007, out_, 32, 5, full)))
        else:
            for k in range(3): c = V_(.012, .014-.060*k, 0); r = (.086-.014*k, .052, .082-.013*k); put('u1L', (5, 6, 5)[k], T(mesh(lambda p: ell(p, tuple(c), r)-.004*np.cos(9*np.arctan2(p[..., 0], p[..., 2])), c-.12, c+.12, .010, 520))); put('u1L', 1, T(strand([(np.sin(a)*(.066-.010*k)+.010, c[1]-.032, np.cos(a)*(.064-.010*k)) for a in np.linspace(0, 2*PI, 26)], .0065, .005, out_, 28, 5, full)))
    ribbon('sc', 7, (-.03, .60, -.09), .19, .032, 4, 4, rim=4); ribbon('sd', 6, (.05, .58, -.09), .21, .024, 4, 4, rim=4)
    # ---- half a pair of shears each
    for S in 'LR':
        n = 'blade'+S; g = 1 if S == 'L' else -1; part(n, None, (0, 0, 0)); put(n, 6, strand([(0, -.10, 0), (0, .10, 0)], .0185, .0185, Zf, 5, 9, full)); put(n, 1, *[ringr((0, y, 0), .0215, .0065, 'y', k=16) for y in (-.10, .10)]); put(n, 1, strand([(0, .10, 0), (0, .20, -.006), (0, .34, .016)], .022, .020, Xf, 9, 8, full))
        put(n, 5 if S == 'R' else 4, strand([V_(0, -.225+np.cos(b)*.135, -.050+np.sin(b)*.098) for b in np.linspace(.35, 2*PI+.10, 30)], .0215, .0195, Xf, 46, 8, full)); put(n, 1, strand([(0, -.10, 0), (0, -.13, -.02)], .022, .022, Xf, 4, 7, full))
        blade(n, 1, [(.30, -.045, .050, .013), (.40, -.062, .085, .016), (.62, -.055, .098, .015), (1.00, -.030, .088, .012), (1.30, .004, .066, .009), (1.52, .040, .046, .003)], 3); put(n, 1, *[ball((x*.017, .40, .010), (.010, .034, .034), 110) for x in (-1, 1)]); put(n, 2, *[ball((x*.026, .40, .010), (.004, .015, .015), 40) for x in (-1, 1)]); put(n, 4, *[strand([(x*.0155, .50, -.018), (x*.0135, .85, -.006), (x*.0105, 1.20, .016)], .007, .003, Xf, 8, 5, full) for x in (-1, 1)])

# their heads are too big for them, which is what makes them look a long way up
k = dict(lamp=1.34, bell=1.16, stitch=1.20)[WHO]; c = np.float32([0, .700, 0]); P['head']['q'] = [((v-c)*k+c, t, nn, m) for v, t, nn, m in P['head']['q']]
for o in ('tongue', 'flame', 'hat'):
    if o in P: P[o]['q'] = [((v-c)*k+c, t, nn, m) for v, t, nn, m in P[o]['q']]; P[o]['at'] = tuple((np.array(P[o]['at'])-c)*k+c)
exec(CP[CP.index('\nfor n in ORDER:'):])
