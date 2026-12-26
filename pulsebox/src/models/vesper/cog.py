"""The other three cognitos. Rigid pieces, each on its own joint, in the same file format as the Lantern Queen.
hush: Matron Hush, the owl who sits up until everyone is home.  gate: Old Gatebreaker, the wolf who wears the railings he tore up.  baro: the Upside Baroness, who hangs from the sky by an umbrella handle.
python cog.py hush|gate|baro out.bin      m: 0 body, 1 metal, 2 light, 3 pale, 4 second fur or feather, 5 cloth, 6 ink"""
import sys, json, numpy as np
from sculpt import *
WHO = sys.argv[1]; P = {}; ORDER = []; rng = np.random.default_rng(7)
def part(n, parent, at): P[n] = dict(parent=parent, at=at, q=[]); ORDER.append(n)
def put(n, m, *qs):
    for q in qs: P[n]['q'].append((q[0], q[1], q[2], np.full(len(q[0]), m)))
V_ = lambda *v: np.array(v, float); ab = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); full = lambda s: 1; Zf = lambda c: V_(0, 0, 1); Xf = lambda c: V_(1, 0, 0); Yf = lambda c: V_(0, 1, 0)
mir = lambda q: (q[0]*np.float32([-1, 1, 1]), q[1][:, ::-1], q[2]*np.float32([-1, 1, 1])); unit = lambda v: np.array(v, float)/max(1e-9, np.linalg.norm(v)); shift = lambda q, o: (q[0]+np.float32(o), q[1], q[2])
LEAF = lambda t: (.45+.62*np.sin(np.pi*min(1, t*.92+.10)))*(1-t**7)**.6+.004; SPIKE = lambda t: (1-t**1.6)*(.85+.25*t)+.01
def leaf(p, d, n, L, w, bend=0, th=.10, prof=LEAF, st=6, sg=6): p, d, n = np.array(p, float), unit(d), unit(n); return strand([p, p+d*L*.5+n*bend*L*.35, p+d*L+n*bend*L], w, w*th, lambda c: n, st, sg, prof)
def ringr(c, r, w, ax='z', a0=0, a1=2*np.pi, k=40, rz=None):
    rz = rz or r; b = np.linspace(a0, a1, k); f = {'z': lambda q: (np.sin(q)*r, np.cos(q)*rz, 0), 'y': lambda q: (np.sin(q)*r, 0, np.cos(q)*rz), 'x': lambda q: (0, np.sin(q)*r, np.cos(q)*rz)}[ax]; return strand([V_(*c)+V_(*f(q)) for q in b], w, w, {'z': Zf, 'y': Yf, 'x': Xf}[ax], k, 6, full)
def ball(c, r, tris=160): r = (r,)*3 if np.isscalar(r) else r; m = max(r); return mesh(lambda p: ell(p, c, r), V_(*c)-m*1.15, V_(*c)+m*1.15, m*.22, tris)
def surf(f, y, a, rmax=1.2):
    """where the ray from the middle of the body at height y, in direction a, comes out"""
    r = np.linspace(rmax, 0, 500, dtype=np.float32); q = np.stack([np.sin(a)*r, np.full(500, y, np.float32), np.cos(a)*r], -1)[None]; d = f(q)[0]; i = int(np.argmax(d < 0)); c = V_(np.sin(a)*r[i], y, np.cos(a)*r[i]); return c, grad(f, np.float32(c)[None])[0].astype(float)
def project(f, x, y, z0=.0, z1=.25):
    z = np.linspace(z0, z1, 500, dtype=np.float32); q = np.stack([np.full(500, x, np.float32), np.full(500, y, np.float32), z], -1); d = f(q); i = np.where(d > 0)[0]; return float(z[i[0]])

# ================================================================ MATRON HUSH
if WHO == 'hush':
    egg = lambda p: loft(p, [(-.74, 0, .02, .15, .14), (-.60, 0, .02, .36, .33), (-.34, 0, .01, .485, .44), (-.02, 0, 0, .515, .47), (.28, 0, 0, .455, .42), (.54, 0, 0, .36, .33), (.76, 0, 0, .25, .23)], 2.0)
    part('hips', None, (0, 0, 0)); put('hips', 0, mesh(lambda p: egg(p)+.012, (-.56, -.78, -.52), (.56, .8, .52), .022, 2600)); door = lambda x, y: np.maximum(np.abs(x)-.165, y-.12-np.sqrt(np.maximum(0, .165**2-x*x))*1.05) if False else np.where(y > .13, np.hypot(x, y-.13)-.175, np.maximum(np.abs(x)-.175, -.47-y))
    for j in range(11):   # rows of feathers from the feet up, each row over the one below
        y = -.60+j*.115; n = int(15+12*np.sin(np.pi*(j+1.6)/12.5))
        for i in range(n):
            a = 2*np.pi*(i+.5*(j % 2))/n; c, nn = surf(egg, y+.075, a); L = .235*(1+.10*rng.uniform(-1, 1))
            if c[2] > 0 and door(c[0], c[1]-.10) < .05: continue
            t = unit(V_(0, -1, 0)-nn*(V_(0, -1, 0)@nn)); m = 4 if (c[2] > .05 and abs(c[0]) < .33 and j < 9) else 0; put('hips', m, leaf(c-nn*.004, t+nn*.16, nn, L, .078, -.05, .16, st=5))
            if m == 0 and (i+j) % 3 == 0: put('hips', 1, leaf(c+t*L*.62+nn*.036, t+nn*.05, nn, .075, .020, 0, .3, st=3, sg=4))
    # the clock case in her chest
    fz = lambda x, y: float(surf(egg, y, np.arctan2(x, .44))[0][2])
    fr = [(-.175, -.47), (-.175, -.17), (-.175, .13)]+[(np.sin(b)*.175, .13+np.cos(b)*.175) for b in np.linspace(-np.pi/2, np.pi/2, 13)[1:-1]]+[(.175, .13), (.175, -.17), (.175, -.47), (0, -.485), (-.175, -.47)]; F3 = [V_(x, y, fz(x, y)+.022) for x, y in fr]
    put('hips', 1, strand(F3, .024, .026, Zf, 90, 8, full), strand([q*V_(1.24, 1.0, 1)+V_(0, .034 if q[1] > 0 else -.028, -.018) for q in F3], .014, .016, Zf, 80, 6, full))
    put('hips', 6, mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(egg(p)-.002)-.008, door(p[..., 0], p[..., 1])), 1), (-.2, -.5, .2), (.2, .33, .52), .012, 1500))
    put('hips', 1, ball((0, .345, fz(0, .345)+.03), (.034, .042, .026)), *[ball((s*.215, -.49, fz(s*.2, -.47)+.01), (.030, .040, .026)) for s in (-1, 1)])
    for k in range(12): b = 2*np.pi*k/12; x, y = np.sin(b)*.112, .13+np.cos(b)*.112; put('hips', 1, strand([(x*.86, .13+(y-.13)*.86, fz(x, y)+.012), (x*1.1, .13+(y-.13)*1.1, fz(x, y)+.012)], .0075, .006, Zf, 3, 5, full))
    part('pend', 'hips', (0, .13, .445)); pz = .452; put('pend', 1, strand([(0, .13, pz), (0, -.10, pz+.004), (0, -.26, pz+.004)], .0085, .0065, Zf, 6, 6, full), ringr((0, -.31, pz+.006), .074, .013)); put('pend', 2, ball((0, -.31, pz+.004), (.062, .062, .020), 300)); put('pend', 1, ball((0, .13, pz), .020))
    # the shawl: three scalloped layers, knotted under the chin with a bell
    for lay, (y0, dy, g, m) in enumerate(((.40, .20, .052, 5), (.50, .18, .072, 5), (.60, .16, .088, 5))):
        G = [[None]*5 for _ in range(97)]
        for u in range(97):
            a = 2*np.pi*u/96+np.pi; sc = abs(np.sin(a*8+lay*.8)); lift = .10*np.exp(-((a-2*np.pi)/.55)**2) if True else 0
            for v in range(5): t = v/4; y = y0+.10-t*(dy*(.72+.38*sc))+lift*(1-t)*.0; c, nn = surf(egg, min(.75, y), a); G[u][v] = c+nn*(g*(.55+.45*t)+.018*t*sc)
        o, inn, rim = grid(G, thick=-.012); put('hips', m, o, inn); put('hips', 1 if lay != 1 else 4, rim)
        for k in range(16):
            a = (np.pi/2+k*np.pi-lay*.8)/8+np.pi; y = y0+.10-dy*1.13; c, nn = surf(egg, y, a); put('hips', 1, ball(c+nn*(g+.020), .0165, 60))
    kz = fz(0, .56)+.085; put('hips', 3, *[leaf((s*.02, .545, kz+.004), (s*1, q, -.10), (s*.15, 0, 1), .235, .066, .10, .30, LEAF, 9, 8) for s in (-1, 1) for q in (.42, -.16)], *[strand([(s*.012, .53, kz), (s*.060, .43, kz+.028), (s*.105, .325, kz+.014)], .036, .012, Zf, 9, 6, lambda t: .55+.65*t) for s in (-1, 1)]); part('bell', 'hips', (0, .53, kz+.03)); put('bell', 1, mesh(lambda p: np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2]-kz-.03)-(.020+.034*step(.52, .43, p[..., 1])+.010*step(.445, .425, p[..., 1])))-.008, np.maximum(p[..., 1]-.515, .425-p[..., 1])), (-.09, .40, kz-.06), (.09, .54, kz+.12), .007, 900), ball((0, .52, kz+.03), .022), ball((0, .425, kz+.03), .016))
    # ---- head: a great flat face in the shape of a heart
    part('head', 'hips', (0, .74, 0)); hc = V_(0, 1.02, -.02); skull = lambda p: smin(ell(p, tuple(hc), (.395, .315, .315)), ell(p, (0, .78, 0), (.27, .16, .25)), .08); put('head', 0, mesh(skull, (-.45, .60, -.4), (.45, 1.4, .4), .018, 3000))
    for j, (el, n, L) in enumerate(((-34, 24, .19), (-12, 26, .19), (12, 25, .19), (36, 20, .18), (60, 13, .17))):
        for i in range(n):
            a = 2*np.pi*(i+.5*(j % 2))/n; e = np.radians(el); d = V_(np.sin(a)*np.cos(e), np.sin(e), np.cos(a)*np.cos(e)); c = hc+d*V_(.395, .315, .315)
            if c[2] > .10 and abs(c[0]) < .36 and c[1] < 1.22: continue
            nn = unit(d/V_(.395, .315, .315)); t = unit(V_(0, -1, -.25)-nn*(V_(0, -1, -.25)@nn)); put('head', 0 if (i+j) % 4 else 4, leaf(c-t*.03, t+nn*.18, nn, L, .062, -.05, .16, st=4))
    HT = spline([(0, 1.185), (.10, 1.285), (.235, 1.275), (.325, 1.165), (.330, 1.00), (.265, .855), (.135, .745), (0, .685), (-.135, .745), (-.265, .855), (-.330, 1.00), (-.325, 1.165), (-.235, 1.275), (-.10, 1.285)], 7); heart = lambda p: poly(p[..., 0], p[..., 1], HT)
    dish = lambda p: p[..., 2]-(.315-.62*(p[..., 0]**2+(p[..., 1]-1.0)**2)-.030*np.exp(-((np.abs(p[..., 0])-.150)**2+(p[..., 1]-1.045)**2)/.010)+.035*np.exp(-(p[..., 0]/.035)**2)*step(1.2, 1.02, p[..., 1])); put('head', 3, mesh(lambda p: smax(smax(dish(p), heart(p), .02), .13-p[..., 2]+0*p[..., 0], .01), (-.36, .66, .10), (.36, 1.31, .37), .0085, 7000)); dz = lambda x, y: float(.315-.62*(x*x+(y-1.0)**2)-.030*np.exp(-((abs(x)-.150)**2+(y-1.045)**2)/.010)+.035*np.exp(-(x/.035)**2)*(y < 1.1))
    for i in range(len(HT)):   # the ruff of short feathers round the face
        if i % 2: continue
        q = HT[i]; d = unit(q-V_(0, 1.0)); z = dz(*q)-.02; put('head', 4 if i % 4 else 1, leaf((q[0]*.97, 1+(q[1]-1)*.97, z), (d[0], d[1], -.30), (d[0]*.25, d[1]*.25, 1), .115, .036, 0, .28, st=4))
    for s in (-1, 1):   # brows of fine lines raying from the beak
        for k in range(9): a = np.radians(14+k*17); r0, r1 = .150, .150+.050+.035*np.sin(k*1.1)**2; x0, y0, x1, y1 = s*(.150+np.cos(a)*r0), 1.045+np.sin(a)*r0*.98, s*(.150+np.cos(a)*r1), 1.045+np.sin(a)*r1; put('head', 1, strand([(x0, y0, dz(x0, y0)+.004), (x1, y1, dz(x1, y1)+.004)], .0065, .005, Zf, 3, 5, lambda t: 1-.7*t)) if poly1(np.float32([x1]), np.float32([y1]), HT)[0] < -.012 else None
        ec = V_(s*.150, 1.045, dz(.150, 1.045)+.026); put('head', 1, ringr(ec, .130, .0185, k=44), ringr(ec+V_(0, 0, .006), .103, .0055, k=36)); put('head', 2, mesh(lambda p: np.maximum(np.hypot(p[..., 0]-ec[0], p[..., 1]-ec[1])-.122, np.abs(p[..., 2]-ec[2]+.004)-.010), ec-V_(.14, .14, .03), ec+V_(.14, .14, .03), .009, 500))
        for k in range(12): b = 2*np.pi*k/12; d = V_(np.sin(b), np.cos(b), 0); put('head', 6, strand([ec+d*(.078 if k % 3 == 0 else .088)+V_(0, 0, .010), ec+d*.099+V_(0, 0, .010)], .0075 if k % 3 == 0 else .0042, .004, Zf, 3, 5, full))
        for nm, L, w in (('hr', .056, .0120), ('mn', .088, .0085)):
            N = nm+('L' if s > 0 else 'R'); part(N, 'head', tuple(ec)); z = V_(0, 0, .018 if nm == 'hr' else .024); put(N, 6, strand([ec-V_(0, .018, 0)+z, ec+V_(0, L*.5, 0)+z, ec+V_(0, L, 0)+z], w, .004, Zf, 6, 6, lambda t: (.6+.5*np.sin(np.pi*t))*(1-t**6)+.02)); put(N, 1, ball(ec+z, .013, 80))
        put('head', 0, strand([ec+V_(-s*.145, -.020, .030), ec+V_(-s*.10, .070, .052), ec+V_(0, .118, .050), ec+V_(s*.110, .088, .030), ec+V_(s*.165, .030, .0)], .034, .020, Zf, 18, 7, lambda t: .35+.75*np.sin(np.pi*min(1, t*.95+.05))))   # heavy, kind eyelids
    put('head', 1, mesh(lambda p: smax(smin(chain(p, [(0, 1.02, .345), (0, .945, .385), (0, .875, .378), (0, .835, .345)], [.022, .038, .028, .006], .02), ell(p, (0, .955, .355), (.030, .055, .040)), .02), -(np.abs(p[..., 1]-.905-.4*(p[..., 2]-.38))-.0022), .003), (-.07, .80, .28), (.07, 1.06, .45), .0065, 1300))
    for s in (-1, 1):   # ear tufts
        for k in range(5): put('head', 0 if k % 2 else 4, leaf((s*(.215+.030*k), 1.235-.018*k, .06-.05*k), (s*(.32+.13*k), 1.0-.16*k, -.12-.08*k), (s*.2, .2, 1), .34-.045*k, .042, .10, .28))
    # ---- the nightcap, with a bell on its long tail
    part('cap', 'head', (0, 1.27, -.05)); cap = lambda p: smin(ell(p, (0, 1.265, -.060), (.255, .150, .235)), chain(p, [(.0, 1.33, -.06), (-.06, 1.47, -.07), (-.17, 1.565, -.08)], [.17, .125, .092], .06), .05); put('cap', 5, mesh(lambda p: np.maximum(cap(p)+.0045*np.cos(np.arctan2(p[..., 0], p[..., 2]+.06)*18), 1.245-p[..., 1]+.10*(p[..., 2]+.06)), (-.32, 1.15, -.35), (.30, 1.70, .22), .014, 4200))
    for i in range(30): a = 2*np.pi*i/30; put('cap', 4, ball((np.sin(a)*.250, 1.250+.10*np.cos(a)*.235+.012*rng.uniform(-1, 1), -.060+np.cos(a)*.232), (.040, .042, .040), 90))
    part('cap2', 'cap', (-.17, 1.565, -.08)); put('cap2', 5, mesh(lambda p: chain(p, [(-.17, 1.565, -.08), (-.30, 1.565, -.085), (-.41, 1.47, -.085)], [.092, .070, .052], .04)+.003*np.sin(p[..., 0]*90), (-.50, 1.38, -.2), (-.05, 1.70, .05), .012, 1600)); part('cap3', 'cap2', (-.41, 1.47, -.085)); put('cap3', 5, mesh(lambda p: chain(p, [(-.41, 1.47, -.085), (-.455, 1.35, -.08), (-.462, 1.24, -.075)], [.052, .034, .018], .03), (-.53, 1.20, -.16), (-.33, 1.54, -.01), .010, 900)); put('cap3', 1, ringr((-.462, 1.215, -.075), .024, .007, k=16)); put('cap3', 2, ball((-.462, 1.150, -.075), .050, 400)); put('cap3', 1, ringr((-.462, 1.150, -.075), .052, .008, 'y', k=24))
    # ---- wings, built straight out to the side: a shoulder, an arm and a hand
    A1, A2, A3 = V_(.36, .50, -.06), V_(.90, .50, -.06), V_(1.42, .50, -.06)
    for s, S in ((1, 'L'), (-1, 'R')):
        m = (lambda q: q) if s > 0 else mir; at = lambda v: (s*v[0], v[1], v[2]); part('w1'+S, 'hips', at(A1)); part('w2'+S, 'w1'+S, at(A2)); part('w3'+S, 'w2'+S, at(A3)); n0 = V_(0, .12, 1)
        put('w1'+S, 0, m(mesh(lambda p: cone(p, A1-V_(.05, 0, 0), A2, .115, .078), A1-.18, A2+.13, .016, 900))); put('w2'+S, 0, m(mesh(lambda p: cone(p, A2, A3, .078, .052), A2-.12, A3+.10, .014, 800))); put('w3'+S, 0, m(mesh(lambda p: cone(p, A3, A3+V_(.17, -.02, 0), .052, .030), A3-.08, A3+V_(.24, .08, .08), .010, 500)))
        for nm, a, b, k, L0, L1 in (('w1', A1, A2, 7, .86, .98), ('w2', A2, A3, 8, .98, 1.10)):
            for i in range(k):
                t = (i+.4)/k; q = a+(b-a)*t; L = L0+(L1-L0)*t; d = V_(.10+.10*(nm == 'w2')*(1+t), -1, 0); z = .007*(i % 2)
                put(nm+S, 0, m(leaf(q+V_(0, -.03, -.045-z), d, n0, L, .066, -.05, .13, st=8))); put(nm+S, 3 if i % 2 else 4, m(leaf(q+V_(0, -.03, -.018)+unit(d)*L*.70+V_(0, 0, -.006-z), d, n0, L*.27, .052, -.02, .12, st=4))); put(nm+S, 1, m(strand([q+V_(0, -.10, -.020-z), q+V_(0, -.10, -.030-z)+unit(d)*L*.5], .0055, .005, Zf, 4, 5, lambda t: 1-.6*t)))
            for r, (L, w, mm, zz) in enumerate(((.46, .062, 4, .006), (.30, .056, 5, .040), (.17, .050, 0, .072))):
                for i in range(k+1): t = (i+.5*(r % 2))/k; q = a+(b-a)*min(t, 1.02); put(nm+S, mm, m(leaf(q+V_(0, .03-.02*r, zz), V_(.12, -1, .02), n0, L, w, -.03, .16, st=5)))
        for i in range(8):   # the fingers
            t = i/7; an = np.radians(-80+80*t); d = V_(np.cos(an), np.sin(an), 0); q = A3+V_(.02+.16*t, -.02, -.045-.008*(i % 2)); L = 1.12-.36*t*t; put('w3'+S, 0, m(leaf(q, d, n0, L, .070, -.06, .13, st=8))); put('w3'+S, 3 if i % 2 else 4, m(leaf(q+d*L*.72+V_(0, 0, .018), d, n0, L*.25, .054, -.02, .12, st=4))); put('w3'+S, 1, m(strand([q+d*.12+V_(0, 0, .02), q+d*L*.62+V_(0, 0, .010)], .0055, .005, Zf, 4, 5, lambda t: 1-.6*t)))
        for i in range(6): t = i/5; an = np.radians(-84+78*t); d = V_(np.cos(an), np.sin(an), 0); put('w3'+S, 5 if i % 2 else 4, m(leaf(A3+V_(.02+.13*t, 0, .006), d, n0, .40-.08*t, .058, -.03, .16, st=5)))
        # ---- feet, and what she carries
        L = 'leg'+S; part(L, 'hips', (s*.17, -.58, .04)); lc = V_(s*.17, -.58, .04); put(L, 4, mesh(lambda p: smin(ell(p, lc+V_(0, -.03, 0), (.115, .150, .115)), cone(p, lc, lc+V_(0, -.20, .01), .09, .045), .03), lc-V_(.15, .30, .15), lc+V_(.15, .16, .15), .013, 1000)); put(L, 1, strand([lc+V_(0, -.18, .01), lc+V_(0, -.30, .015)], .030, .030, Zf, 5, 8, full))
        for d in ((-.45, .85), (0, 1), (.45, .85), (0, -.9)): f = lc+V_(0, -.30, .015); e = V_(d[0], 0, d[1]); put(L, 1, strand([f, f+e*.055+V_(0, .012, 0), f+e*.105+V_(0, -.028, 0), f+e*.098+V_(0, -.072, 0)], .024, .024, lambda c: V_(0, 1, .01), 12, 7, lambda t: 1.0-.15*t if t < .6 else (1-.95*((t-.6)/.4))*.9+.02))
    for i in range(7): a = (i-3)/3; put('hips', 0 if i % 2 else 4, leaf((a*.10, -.50, -.30), (a*.45, -1, -.42), (0, -.25, -1), .74-.10*abs(a), .085, -.05, .13, st=7)); put('hips', 1, leaf(V_(a*.10, -.50, -.31)+unit((a*.45, -1, -.42))*.56, (a*.45, -1, -.42), (0, -.25, -1), .10, .03, 0, .3, st=3))
    part('cradle', 'hips', (0, -.90, .055)); cz = .055; moonf = lambda p: np.maximum(np.hypot(p[..., 0], p[..., 1]+1.20)-.36, .325-np.hypot(p[..., 0], p[..., 1]+1.06)); put('cradle', 1, *[strand([(s*.17, -.90, cz), (s*.235, -1.0, cz), (s*.300, -1.055, cz)], .0085, .0085, Zf, 10, 6, full) for s in (-1, 1)]); put('cradle', 3, mesh(lambda p: smax(moonf(p), np.abs(p[..., 2]-cz)-.085*step(.0, -.06, moonf(p))-.010, .012), (-.40, -1.60, cz-.12), (.40, -.95, cz+.12), .012, 3500)); put('cradle', 2, mesh(lambda p: ell(p, (0, -1.305, cz), (.130, .112, .105)), (-.16, -1.45, cz-.14), (.16, -1.16, cz+.14), .016, 700)); put('cradle', 5, mesh(lambda p: np.maximum(ell(p, (0, -1.335, cz), (.175, .115, .125)), p[..., 1]+1.305+.018*np.sin(p[..., 0]*46)), (-.2, -1.48, cz-.15), (.2, -1.26, cz+.15), .013, 1300)); put('cradle', 1, *[ball((x, y, cz+.075), (.020, .020, .010), 60) for x, y in ((-.22, -1.40), (.22, -1.40), (0, -1.51))])

# ================================================================ OLD GATEBREAKER
if WHO == 'gate':
    fur = lambda n, m, c, d, nn, L, w, b=.05: put(n, m, leaf(c, d, nn, L, w, b, .42, SPIKE, 4, 5))
    part('hips', None, (0, 0, 0)); hip = lambda p: smin(ell(p, (0, 0, -.02), (.215, .205, .27)), ell(p, (0, .10, .22), (.20, .19, .24)), .08); put('hips', 0, mesh(hip, (-.30, -.27, -.34), (.30, .36, .50), .015, 2600))
    part('chest', 'hips', (0, .16, .26)); C = V_(0, .44, .42)
    barrel = lambda p: smin(smin(ell(p, (0, .38, .42), (.375, .345, .370)), ell(ab(p), (.265, .56, .40), (.215, .205, .225)), .10), smin(ell(p, (0, .60, .30), (.24, .20, .26)), ell(ab(p), (.13, .30, .70), (.155, .135, .10)), .06), .09); put('chest', 0, mesh(barrel, (-.55, -.05, -.02), (.55, .85, .88), .018, 4200))
    ribs = lambda y, s: strand([(s*.03, y, surfz(0.03, y)), (s*.17, y+.025, surfz(.17, y+.025)-.002), (s*.30, y+.07, surfz(.30, y+.07)-.010)], .020, .014, Zf, 12, 6, lambda t: 1-.6*t)
    surfz = lambda x, y: project(lambda p: barrel(p), x, y, .3, .95)
    for y in (.17, .105, .04): put('chest', 1, *[ribs(y, s) for s in (-1, 1)])
    # fur in big wedges: over the shoulders, down the back, under the chest
    for j in range(8):
        for i in range(15):
            a = np.radians(-100+200*(i+.5*(j % 2))/14); e = np.radians(82-j*21); d = V_(np.sin(a)*np.cos(e*.55), np.cos(a), -np.sin(e)*.75); d = unit(d); r = np.linspace(.9, 0, 400, dtype=np.float32); q = np.float32(V_(0, .42, .36))+r[:, None]*np.float32(d); k = int(np.argmax(barrel(q[None])[0] < 0)); c = q[k].astype(float); nn = grad(barrel, np.float32(c)[None])[0].astype(float)
            if c[2] > .62 or c[1] < .22: continue
            back = V_(c[0]*.6, -.35-.3*(1-nn[1]), -1); back = unit(back-nn*(back@nn)*.75); fur('chest', 4 if (i*3+j) % 5 == 0 else 0, c-nn*.02, back+nn*.38, nn, .25+.08*rng.uniform(-1, 1), .070, .06)
    def coat_(d, L, w, up, m): d = unit(d); rr = np.linspace(.9, 0, 400, dtype=np.float32); q = np.float32(V_(0, .42, .36))+rr[:, None]*np.float32(d); c = q[int(np.argmax(barrel(q[None])[0] < 0))].astype(float); nn = grad(barrel, np.float32(c)[None])[0].astype(float); t = V_(*up); t = unit(t-nn*(t@nn)); fur('chest', m, c-nn*.02, t+nn*.30, nn, L, w)
    for j in range(5):
        for i in range(8-j): x = (i-(7-j)/2)/4.2; coat_(V_(x*.95, .30-.24*j, 1), .235, .064, (x*.45, -1, 0), 4 if j == 0 or (i+j) % 4 == 0 else 0)
    for j in range(5):
        for i in range(9): x = (i+.5*(j % 2)-4)/3.6; coat_(V_(x, .55-.30*j, -1), .26, .070, (x*.3, -1, -.5), 4 if (i*2+j) % 7 == 0 else 0)
    for j in range(5):
        for i in range(9): a = np.radians(-88+176*(i+.5*(j % 2))/8); z = .22-.13*j; c = V_(np.sin(a)*.20, .02+np.cos(a)*.20+(.08 if j < 2 else 0), z); nn = unit(V_(np.sin(a), np.cos(a), 0)); fur('hips', 4 if (i+j*2) % 6 == 0 else 0, c-nn*.02, V_(nn[0]*.3, -.25, -1)+nn*.32, nn, .22, .062)
    for i in range(22): a = np.radians(-80+160*i/21); lay = i % 3; c = V_(np.sin(a)*.30, .17-.05*lay-.10*np.cos(a), .52+np.cos(a)*.20); fur('chest', 4 if i % 4 == 0 else 0, c, V_(np.sin(a)*.25, -1, .10), V_(np.sin(a), 0, np.cos(a)), .24, .058)
    # ---- the collar he broke, with what is left of the leash and the lock
    nk0, nk1 = V_(0, .56, .66), V_(0, .60, .86); nax = unit(nk1-nk0); part('neck', 'chest', tuple(nk0)); neck = lambda p: cone(p, tuple(nk0-nax*.06), tuple(nk1), .225, .165); put('neck', 0, mesh(neck, (-.28, .28, .42), (.28, .88, 1.06), .016, 1300)); ex, ey = V_(1, 0, 0), np.cross(nax, V_(1, 0, 0)); cc = nk0+nax*.085; put('neck', 1, *[strand([cc+nax*o+(ex*np.sin(b)+ey*np.cos(b))*r for b in np.linspace(.35, 2*np.pi-.35, 40)], w, w2, lambda c: unit(c-cc-nax*((c-cc)@nax)), 60, 8, full) for o, r, w, w2 in ((0, .235, .044, .016), (.040, .242, .010, .012), (-.040, .242, .010, .012))])
    for k in range(9): b = .55+k*(2*np.pi-1.1)/8; d = ex*np.sin(b)+ey*np.cos(b); put('neck', 1, strand([cc+d*.24, cc+d*.30, cc+d*.345], .028, .028, lambda c: nax, 6, 7, SPIKE))
    part('lock', 'neck', tuple(cc-V_(0, .245, -.02))); lc = cc-V_(0, .245, -.02); put('lock', 1, strand([lc+V_(-.040, -.055, 0), lc+V_(-.042, .0, 0), lc+V_(0, .035, 0), lc+V_(.050, .012, .012), lc+V_(.085, -.030, .02)], .011, .011, Zf, 20, 7, full), mesh(lambda p: smax(smax(np.abs(p[..., 0]-lc[0])-.068, np.abs(p[..., 1]-lc[1]+.110)-.058, .02), np.abs(p[..., 2]-lc[2])-.028, .012), lc-V_(.09, .19, .05), lc+V_(.09, -.03, .05), .008, 900)); put('lock', 2, ball(lc+V_(0, -.10, .026), (.015, .017, .010), 80), strand([lc+V_(0, -.105, .028), lc+V_(0, -.142, .028)], .010, .006, Zf, 4, 5, lambda t: .6+.6*t))
    # ---- head, low and forward
    part('head', 'neck', tuple(nk1)); H0 = V_(0, .64, .96)
    skull = lambda p: smin(smin(ell(p, H0, (.172, .150, .190)), smin(chain(p, [(0, .645, 1.08), (0, .605, 1.22), (0, .580, 1.345)], [.108, .083, .060], .03), ell(ab(p), (.080, .61, 1.04), (.075, .070, .11)), .03), .035), ell(ab(p), (.062, .735, 1.095), (.062, .032, .080)), .022)
    sock = lambda p: ell(ab(p), (.092, .688, 1.148), (.046, .020, .050)); put('head', 0, mesh(lambda p: smax(smax(skull(p), -sock(p), .010), .548-p[..., 1]-.10*(1.2-p[..., 2])*0+(.02*step(1.25, 1.36, p[..., 2])), .012), (-.22, .46, .74), (.22, .84, 1.44), .0095, 6500)); put('head', 2, *[mesh(lambda p: np.maximum(ell(p, (s*.090, .688, 1.140), (.040, .016, .042)), .0), (s*.090-.05, .66, 1.08), (s*.090+.05, .72, 1.20), .007, 200) for s in (-1, 1)]); put('head', 6, mesh(lambda p: smin(ell(p, (0, .605, 1.392), (.040, .028, .030)), ell(p, (0, .585, 1.385), (.018, .030, .022)), .01), (-.06, .54, 1.34), (.06, .65, 1.44), .008, 300))
    for s in (-1, 1):
        for x, z, L in ((.052, 1.350, .092), (.066, 1.275, .042), (.072, 1.225, .050), (.078, 1.170, .040), (.082, 1.115, .044), (.024, 1.385, .032)): put('head', 3, strand([(s*x, .562, z), (s*x*1.02, .562-L*.5, z+.006), (s*x*.98, .562-L, z-.004)], .017 if L < .08 else .021, .015, Zf, 6, 6, SPIKE))
        for k, (y, z, L) in enumerate(((.74, .98, .17), (.70, .94, .20), (.63, .94, .23), (.55, .95, .21), (.50, .97, .17))): fur('head', 4 if k == 2 else 0, V_(s*.150, y, z), V_(s*.62, (y-.66)*1.6, -.75), V_(s, .2, .4), L, .058)
        ear = [(s*.105, .765, .93), (s*.150, .895, .885), (s*.185, 1.010, .835)] if s > 0 else [(s*.105, .765, .93), (s*.150, .880, .885), (s*.195, .945, .850)]; put('head', 0, strand(ear, .066, .026, lambda c: V_(-s*.25, .1, 1), 12, 8, lambda t: (.92+.25*np.sin(np.pi*t))*(1-t**(3 if s > 0 else 9))+.02)); put('head', 5, strand([V_(*q)+V_(0, -.005, .020) for q in ear], .040, .012, lambda c: V_(-s*.25, .1, 1), 10, 6, lambda t: (.9+.25*np.sin(np.pi*t))*(1-t**2.4)*.95+.01))
        put('head', 1, strand([(s*.030, .738, 1.235), (s*.075, .775, 1.12), (s*.150, .790, 1.00)], .024, .013, Yf, 12, 7, lambda t: (.6+.5*np.sin(np.pi*t))*(1-t**8)+.02))   # iron brows
    for k in range(9): z = 1.05-.045*k; put('head', 4 if k % 3 == 1 else 0, leaf((0+.03*rng.uniform(-1, 1), .785-.004*k, z), (.12*(-1)**k, .55, -1), (0, 1, .3), .20+.012*k, .056, .05, .42, SPIKE, 4, 5))
    put('head', 1, strand([(.060, .655, 1.27), (.048, .672, 1.20), (.036, .694, 1.13)], .008, .006, Yf, 5, 5, lambda t: np.sin(np.pi*min(1, t+.1))+.05))
    part('jaw', 'head', (0, .545, 1.03)); jawf = lambda p: smin(chain(p, [(0, .525, 1.03), (0, .505, 1.17), (0, .512, 1.315)], [.086, .062, .044], .03), ell(ab(p), (.055, .53, 1.06), (.045, .045, .09)), .02); put('jaw', 0, mesh(lambda p: smax(jawf(p), p[..., 1]-.535, .012), (-.13, .40, .92), (.13, .56, 1.39), .0095, 1700)); put('jaw', 5, mesh(lambda p: ell(p, (0, .532, 1.19), (.038, .013, .120)), (-.05, .51, 1.05), (.05, .56, 1.33), .008, 300))
    for s in (-1, 1):
        for x, z, L in ((.036, 1.325, .070), (.052, 1.255, .034), (.058, 1.200, .040), (.064, 1.140, .034)): put('jaw', 3, strand([(s*x, .528, z), (s*x*1.05, .528+L*.5, z+.004), (s*x, .528+L, z)], .014, .013, Zf, 6, 6, SPIKE))
        for k in range(3): fur('jaw', 0, V_(s*.055, .485, 1.05+.06*k), V_(s*.2, -1, -.55), V_(s, -.4, 0), .13-.02*k, .040)
    # ---- the railings: a whole length of fence wrenched round his shoulders like a mane
    part('gate', 'chest', (0, .56, .22)); G0 = V_(0, .40, .20)
    BAR = [(-104, .88), (-84, 1.02), (-64, 1.20), (-45, 1.10), (-27, 1.36), (-9, 1.28), (9, 1.50), (27, 1.22), (45, 1.34), (64, 1.05), (84, 1.14), (104, .82)]; tipz = lambda a: -.42-.10*np.cos(np.radians(a))
    def bar(a, r): d = V_(np.sin(np.radians(a)), np.cos(np.radians(a)), 0); w = .05*np.sin(a*.7); return G0+d*r*V_(1, .92, 0)+V_(0, 0, .05+tipz(a)*(r/1.2)**1.3)+V_(np.cos(np.radians(a)), -np.sin(np.radians(a)), 0)*w*np.sin(r*3)
    for i, (a, L) in enumerate(BAR):
        put('gate', 1, strand([bar(a, r) for r in np.linspace(.20, L, 6)], .0205, .0205, Zf, 18, 6, full)); e, d = bar(a, L), unit(bar(a, L)-bar(a, L-.1)); o = unit(np.cross(d, V_(0, 0, 1)))
        if i in (3, 8): put('gate', 1, strand([e, e+d*.05+o*.03], .021, .021, Zf, 3, 6, lambda t: 1-.7*t))   # snapped short
        else: put('gate', 1, strand([e-d*.01, e+d*.075, e+d*.21], .062, .024, lambda c: np.cross(o, d), 12, 8, lambda t: (.25+.9*np.sin(np.pi*min(1, t*1.25+.05)) if t < .42 else (1-(t-.42)/.58)*1.12)+.01), ball(e-d*.012, .034, 90), *[strand([e+d*.012, e+d*.045+o*q*.060, e+d*.012+o*q*.088], .013, .013, lambda c: np.cross(o, d), 8, 6, lambda t: 1-.6*t) for q in (-1, 1)])
        if i % 3 == 1: put('gate', 2, strand([e+d*.085+np.cross(o, d)*q*.026, e+d*.165+np.cross(o, d)*q*.014] if True else [], .016, .006, lambda c: np.cross(o, d), 4, 5, lambda t: 1-.8*t)) if (q := 1) else None
    for rr, a0, a1 in ((.44, -108, 108), (.80, -90, 20), (.80, 33, 90)): put('gate', 1, strand([bar(a, rr)+V_(0, 0, .012) for a in np.linspace(a0, a1, 22)], .034, .013, Zf, 60, 6, full))
    for a, r, q in ((-55, .62, 1), (-18, .62, -1), (18, .62, 1), (55, .62, -1)):   # curls of ironwork between the bars
        c = bar(a, r)+V_(0, 0, .01); d = unit(bar(a, r+.05)-bar(a, r-.05)); o = unit(np.cross(d, V_(0, 0, 1))); put('gate', 1, strand([c+d*(.135-.030*b)*np.cos(b*q)+o*(.105-.020*b)*np.sin(b*q) for b in np.linspace(0, 4.4, 22)], .0125, .0125, Zf, 30, 6, full))
    part('hinge', 'gate', tuple(bar(104, .80))); hg = bar(104, .80); put('hinge', 1, *[strand([hg+V_(.02+.11*k, 0, 0), hg+V_(.02+.11*k, -.62, 0)], .016, .016, Zf, 4, 6, full) for k in range(3)], *[strand([hg+V_(0, -y, 0), hg+V_(.26, -y-.01, 0)], .012, .026, Zf, 4, 6, full) for y in (.06, .50)])   # a loose end, still swinging
    # ---- limbs. arms he could pull a wall down with, and wolf legs
    def limb(n, par, at, L1, L2, r, s, hand):
        o = V_(*at); T = lambda q: shift(q if s > 0 else mir(q), o); part('u'+n, par, at); part('f'+n, 'u'+n, tuple(o-V_(0, L1, 0))); part('h'+n, 'f'+n, tuple(o-V_(0, L1+L2, 0)))
        put('u'+n, 0, T(mesh(lambda p: smin(cone(p, (0, .02, 0), (0, -L1, 0), r[0], r[1]), ell(p, (.02, -L1*.40, .01), (r[0]*1.10, L1*.42, r[0]*1.05)), .04), (-r[0]*1.5, -L1-r[1]*1.3, -r[0]*1.5), (r[0]*1.5, r[0]*1.4, r[0]*1.5), .014, 1500))); q = shift(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -L2, 0), r[1], r[3]), ell(p, (.012, -L2*.42, -.01), (r[2], L2*.42, r[2]*.95)), .04), (-r[2]*1.4, -L2-r[3]*1.4, -r[2]*1.4), (r[2]*1.4, r[1]*1.3, r[2]*1.4), .013, 1500), V_(0, -L1, 0)); put('f'+n, 0, T(q))
        for j in range(4):
            for i in range(9): a = 2*np.pi*(i+.5*(j % 2))/9; nn = V_(np.sin(a), 0, np.cos(a)); rr = r[0]*(1.0-.10*j); fur('u'+n, 4 if (i+j) % 7 == 0 else 0, V_(*(T((np.float32([nn*rr+V_(0, .03-j*L1*.22, 0)]), np.zeros((1, 3), int), np.zeros((1, 3))))[0][0])), V_(nn[0]*.32*s, -1, nn[2]*.32), V_(nn[0]*s, .2, nn[2]), .19, .062)
        for j in range(3):
            for i in range(8): a = 2*np.pi*(i+.5*(j % 2))/8; nn = V_(np.sin(a), 0, np.cos(a)); rr = r[2]*(.98-.08*j); fur('f'+n, 4 if (i+j) % 6 == 0 else 0, o+V_(nn[0]*rr*s, -L1-.03-j*L2*.20, nn[2]*rr), V_(nn[0]*.36*s, -1, nn[2]*.36), V_(nn[0]*s, .2, nn[2]), .18, .056)
        hand(n, o-V_(0, L1+L2, 0), s)
    def fist(n, c, s):
        T = lambda q: shift(q if s > 0 else mir(q), c); put('h'+n, 0, T(mesh(lambda p: smin(ell(p, (0, -.09, .01), (.105, .105, .075)), cone(p, (0, .01, 0), (0, -.06, 0), .066, .085), .03), (-.14, -.22, -.11), (.14, .10, .12), .012, 900)))
        for k, x in enumerate((-.075, -.026, .026, .075)): put('h'+n, 0, T(strand([(x, -.145, .03), (x*1.25, -.215, .055), (x*1.30, -.265, .10)], .034, .034, Zf, 7, 7, full))); put('h'+n, 3, T(strand([(x*1.30, -.255, .09), (x*1.36, -.330, .125), (x*1.30, -.385, .195)], .027, .024, Zf, 8, 6, SPIKE)))
        put('h'+n, 0, T(strand([(-.09, -.06, .03), (-.145, -.125, .07), (-.125, -.175, .11)], .034, .034, Zf, 7, 7, full))); put('h'+n, 3, T(strand([(-.128, -.165, .10), (-.110, -.225, .150), (-.075, -.245, .20)], .025, .022, Zf, 7, 6, SPIKE)))
        cu = c+V_(0, .10, 0); put('f'+n, 1, *[strand([cu+V_(np.sin(b)*rr, y, np.cos(b)*rr) for b in np.linspace(0, 2*np.pi, 25)], w, w2, lambda q: unit((q-cu)*V_(1, 0, 1)), 36, 7, full) for y, rr, w, w2 in ((0, .108, .058, .016), (.055, .112, .012, .014), (-.055, .112, .012, .014))]); prev = 'f'+n; q0 = cu+V_(s*.115, -.01, 0)
        for k in range(5):   # what is left of the chain
            nm = f'c{k}{n}'; part(nm, prev, tuple(q0)); pts = [q0+V_(0, -.045, 0)+((V_(np.sin(b)*.030, np.cos(b)*.052, 0)) if k % 2 else V_(0, np.cos(b)*.052, np.sin(b)*.030)) for b in np.linspace(0, 2*np.pi if k < 4 else 4.3, 17)]; put(nm, 1, strand(pts, .0115, .0115, Zf if k % 2 else Xf, 24, 6, full)); prev = nm; q0 = q0+V_(0, -.082, 0)
    def paw(n, c, s):
        T = lambda q: shift(q if s > 0 else mir(q), c); put('h'+n, 0, T(mesh(lambda p: smin(ell(p, (0, -.035, .075), (.085, .055, .115)), cone(p, (0, .02, 0), (0, -.03, .02), .055, .062), .03), (-.12, -.11, -.09), (.12, .10, .22), .011, 800)))
        for x in (-.055, 0, .055): put('h'+n, 0, T(ball((x, -.045, .165), (.034, .034, .048), 90))); put('h'+n, 3, T(strand([(x, -.040, .195), (x*1.1, -.045, .245), (x*1.1, -.082, .275)], .021, .019, Yf, 6, 6, SPIKE)))
    for s, S in ((1, 'L'), (-1, 'R')): limb('1'+S, 'chest', (s*.44, .56, .42), .50, .52, (.150, .100, .130, .078), s, fist); limb('2'+S, 'hips', (s*.165, -.04, -.06), .40, .44, (.135, .075, .078, .045), s, paw)
    pr = 'hips'; tp = [V_(0, .06, -.26), V_(0, .06, -.50), V_(0, .06, -.74), V_(0, .06, -.98)]
    for k in range(3):
        nm = f'tail{k}'; part(nm, pr, tuple(tp[k])); pr = nm; put(nm, 0, strand([tp[k]+V_(0, 0, .03), tp[k+1]], .055-.012*k, .055-.012*k, Yf, 5, 8, full))
        for j in range(3):
            for i in range(8): a = 2*np.pi*(i+.5*(j % 2))/8; nn = V_(np.sin(a), np.cos(a), 0); fur(nm, 4 if (k == 2 and i % 2) or (i+j) % 7 == 0 else 0, tp[k]+V_(0, 0, -.08*j)+nn*(.045-.010*k), nn*.38+V_(0, 0, -1), nn, .24+.05*np.sin(np.pi*(k+1)/4), .058)

# ================================================================ THE UPSIDE BARONESS. sculpted the right way up; she is turned over when she is shown
if WHO == 'baro':
    part('hips', None, (0, 0, 0)); belly = lambda p: loft(p, [(-.10, 0, 0, .125, .105), (0, 0, 0, .142, .112), (.09, 0, 0, .112, .092), (.17, 0, .002, .082, .072), (.26, 0, .002, .092, .078)], 2.1); put('hips', 5, mesh(belly, (-.17, -.13, -.14), (.17, .29, .14), .009, 1500)); N = 10
    # the skirt is an umbrella: ribs, panels and a scalloped edge
    def can(a, v, g=0): k = N*a/(2*np.pi); f = k-np.floor(k); sag = np.sin(np.pi*f); r = .115+.50*np.sin(v*1.30)**1.05-.045*sag*v; y = .035-.60*v**1.55+.085*sag*v**3; return V_(np.sin(a)*(r+g), y, np.cos(a)*(r+g)*.96)
    G = [[can(a, v) for v in np.linspace(0, 1, 13)] for a in np.linspace(0, 2*np.pi, N*8+1)]; part('skirt', 'hips', (0, 0, 0)); o, inn, rim = grid(G[::-1], thick=.008); put('skirt', 0, o); put('skirt', 5, inn); put('skirt', 3, rim)
    for i in range(N): a = 2*np.pi*i/N; put('skirt', 1, strand([can(a, v, .006) for v in np.linspace(.04, 1, 9)], .0085, .0085, lambda c: unit(c*V_(1, .4, 1)), 20, 6, full)); e = can(a, 1.0, .006); put('skirt', 1, strand([e, e+unit(can(a, 1, 0)-can(a, .9, 0))*.055], .012, .012, Zf, 4, 6, lambda t: 1-.4*t)); put('skirt', 2, ball(e+unit(can(a, 1, 0)-can(a, .9, 0))*.070, .019, 90))
    for v0, m, w in ((.80, 3, .010), (.86, 5, .018)): put('skirt', m, *[strand([can(a, v0+.0*a, .007) for a in np.linspace(2*np.pi*i/N, 2*np.pi*(i+1)/N, 8)], w, .004, lambda c: unit(c*V_(1, .5, 1)), 12, 5, full) for i in range(N)])
    for lay in range(2): put('skirt', 3, *[leaf((np.sin(a)*(.30-.06*lay), -.10-.05*lay, np.cos(a)*(.29-.06*lay)), (np.sin(a)*.42, -1, np.cos(a)*.42), (np.sin(a), .3, np.cos(a)), .42+.04*lay, .10, 0, .10, lambda t: .75+.35*t-.4*t**6, 5, 5) for a in 2*np.pi*(np.arange(14)+.5*lay)/14])   # petticoat
    put('hips', 1, ringr((0, .030, 0), .128, .013, 'y', k=36, rz=.108)); put('hips', 5, *[strand([(s*.01, .05, -.115), (s*.10, .12, -.175), (s*.17, .05, -.17), (s*.09, -.01, -.16), (s*.01, .045, -.115)], .040, .014, lambda c: V_(0, 0, -1), 20, 7, full) for s in (-1, 1)])
    # ---- chest, corset, ruff
    part('chest', 'hips', (0, .24, 0)); bust = lambda p: smin(loft(p, [(.20, 0, .002, .080, .070), (.30, 0, .004, .105, .088), (.42, 0, .002, .140, .098), (.52, 0, -.004, .148, .088), (.59, 0, -.010, .098, .068), (.66, 0, -.012, .040, .040), (.74, 0, -.012, .036, .036)], 2.1), ell(ab(p), (.055, .415, .052), (.060, .058, .052)), .035); put('chest', 5, mesh(lambda p: smax(bust(p)-.006, p[..., 1]-.475-.5*np.abs(np.abs(p[..., 0])-.055), .01), (-.2, .17, -.14), (.2, .56, .15), .0075, 2600)); put('chest', 3, mesh(lambda p: np.maximum(bust(p), .40-p[..., 1]), (-.18, .38, -.13), (.18, .77, .14), .0085, 1800))
    bz = lambda x, y: project(lambda p: bust(p)-.006, x, y, .01, .2)
    for i in range(5): y = .235+.044*i; w = .020+.004*i; put('chest', 3, *[strand([(-s*w, y, bz(w, y)+.004), (s*w, y+.036, bz(w, y+.036)+.004)], .0052, .004, Zf, 4, 5, full) for s in (-1, 1)])
    for s in (-1, 1): put('chest', 1, strand([(s*.034, .215, bz(.034, .215)+.003), (s*.042, .34, bz(.042, .34)+.003), (s*.060, .455, bz(.06, .455)+.003)], .006, .005, Zf, 10, 5, full)); put('chest', 0, strand([(s*.078, .22, bz(.07, .22)-.02), (s*.108, .35, .045), (s*.125, .47, .05)], .016, .008, lambda c: V_(s*.6, 0, 1), 10, 6, full))
    for lay, (y, r, m) in enumerate(((.628, .235, 3), (.655, .195, 0))):   # the ruff: a folded paper plate, twice
        G = [[V_(np.sin(a)*(.045+(r-.045)*v), y+.045*v**2+.028*v*np.cos(a*22+lay), np.cos(a)*(.045+(r-.045)*v)*.95-.010) for v in np.linspace(0, 1, 5)] for a in np.linspace(0, 2*np.pi, 22*6+1)]; o, inn, rim = grid(G, thick=.006); put('chest', m, o, inn); put('chest', 1 if lay == 0 else 5, rim)
    put('chest', 1, ball((0, .600, .078), (.024, .030, .014), 150)); put('chest', 2, ball((0, .600, .088), (.014, .019, .010), 80))
    # ---- head
    part('head', 'chest', (0, .72, -.012)); hy = .895; put('head', 0, mesh(lambda p: ell(p, (0, hy+.025, -.022), (.120, .125, .118)), (-.15, .74, -.17), (.15, 1.08, .12), .012, 1500))
    face = lambda p: smin(loft(p, [(.752, 0, .050, .010, .012), (.782, 0, .040, .034, .034), (.825, 0, .026, .066, .058), (.88, 0, .012, .092, .078), (.94, 0, .004, .100, .084), (.995, 0, -.004, .084, .076), (1.03, 0, -.014, .046, .050)], 2.0), chain(p, [(0, .885, .086), (0, .858, .096)], [.006, .007], .01), .02); put('head', 3, mesh(lambda p: np.where(p[..., 2] > -.02, face(p), 1), (-.12, .74, -.02), (.12, 1.05, .13), .0052, 4200, normal=face)); fzf = lambda x, y: project(face, x, y, .0, .2)
    dom = spline([(0, .905), (.025, .918), (.055, .934), (.100, .952), (.130, .985), (.118, .925), (.100, .888), (.068, .866), (.036, .872), (.014, .890)], 6); put('head', 0, mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(face(p)-.003)-.0042, poly(np.abs(p[..., 0]), p[..., 1], dom)), 1), (-.14, .85, 0), (.14, 1.0, .13), .0048, 2400, normal=face))   # the domino
    put('head', 1, *[strand([V_(s*x, y, fzf(min(x, .094), y)+(.007 if x < .094 else .004)-max(0, x-.094)*1.1) for x, y in ((.0, .905), (.026, .920), (.056, .937), (.100, .955), (.130, .986), (.119, .925), (.100, .887), (.068, .864), (.036, .870), (.013, .889), (0, .890))], .0042, .0036, Zf, 44, 5, full) for s in (-1, 1)])
    eye = spline([(.016, .900), (.040, .927), (.076, .936), (.098, .930), (.084, .896), (.052, .878), (.028, .880)], 7); put('head', 2, mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(face(p)-.0065)-.0030, np.maximum(poly(np.abs(p[..., 0]), p[..., 1], eye), p[..., 1]-.914-.10*np.abs(p[..., 0]))), 1), (-.11, .87, 0), (.11, .94, .12), .0040, 900, normal=face)); put('head', 6, *[ball((s*.056, .900, fzf(.056, .900)+.009), (.0085, .0135, .005), 60) for s in (-1, 1)], *[strand([(s*.018, .904, fzf(.018, .904)+.008), (s*.052, .920, fzf(.052, .920)+.010), (s*.098, .930, fzf(.095, .93)+.008), (s*.122, .950, fzf(.098, .945)+.004)], .0068, .005, Zf, 12, 5, lambda t: .7+.5*np.sin(np.pi*t)-.6*t**5) for s in (-1, 1)])
    put('head', 5, mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(face(p)-.0010)-.0030, poly(p[..., 0], p[..., 1], spline([(-.030, .812), (-.012, .806), (0, .809), (.012, .806), (.030, .812), (.014, .792), (0, .788), (-.014, .792)], 6))), 1), (-.04, .775, 0), (.04, .825, .13), .0034, 500, normal=face)); put('head', 3, *[strand([(s*.0135, .806, fzf(.013, .806)+.003), (s*.0130, .786, fzf(.013, .79)+.006)], .0055, .004, Zf, 4, 5, SPIKE) for s in (-1, 1)]); put('head', 6, ball((.046, .800, fzf(.046, .80)+.001), .0048, 50))
    for s, S in ((1, 'L'), (-1, 'R')):   # ears like sails
        part('ear'+S, 'head', (s*.095, .985, -.03)); e = [(s*.080, .965, -.030), (s*.165, 1.055, -.035), (s*.255, 1.165, -.060), (s*.330, 1.310, -.095)]; put('ear'+S, 0, strand(e, .105, .018, lambda c: V_(-s*.28, -.15, 1), 18, 8, lambda t: (.62+.46*np.sin(np.pi*min(1, t*1.15)))*(1-t**2.2)+.01)); put('ear'+S, 5, strand([V_(*q)+V_(0, 0, .014) for q in e], .080, .008, lambda c: V_(-s*.28, -.15, 1), 16, 7, lambda t: (.58+.46*np.sin(np.pi*min(1, t*1.15)))*(1-t**1.8)+.01)); put('ear'+S, 1, *[strand([(s*.105, .995, -.010), (s*(.105+q[0])/2+s*.01, (.995+q[1])/2, -.008), (s*q[0], q[1], -.060)], .005, .004, Zf, 8, 5, lambda t: 1-.6*t) for q in ((.290, 1.245), (.265, 1.110), (.165, 1.155))]); put('ear'+S, 1, ringr((s*.232, 1.080, -.03), .022, .005, k=16)); put('ear'+S, 2, leaf((s*.236, 1.10, -.028), (s*.05, 1, 0), (0, 0, 1), .085, .014, 0, .8, SPIKE, 5, 6))
    for k in range(15):   # hair turned to icicles, hanging the way things ought to fall
        a = 2*np.pi*k/15; r = .070+.030*(k % 2); L = .50+.26*np.cos(a+np.pi)*-.4+.14*rng.uniform(-1, 1); nm = f'hair{k % 3}'
        if nm not in P: part(nm, 'head', (0, 1.02, -.03))
        b = V_(np.sin(a)*r, 1.005, -.03+np.cos(a)*r); w = V_(np.sin(a), 0, np.cos(a)); put(nm, 4, strand([b, b+w*.045+V_(0, L*.30, 0), b+w*.030+V_(0, L*.66, 0), b+w*.012+V_(0, L, 0)], .034, .026, lambda c, w=w: w, 12, 6, lambda t: (.75+.38*np.sin(np.pi*min(1, t*1.6)))*(1-t**1.7)+.006)); put(nm, 2, strand([b+w*.050+V_(0, L*.30, 0), b+w*.050+V_(0, L*.58, 0)], .008, .005, lambda c, w=w: w, 4, 5, lambda t: np.sin(np.pi*min(1, t+.05))+.03)) if k % 3 == 0 else None
    for k in range(9): a = np.radians(-66+132*k/8); q = V_(np.sin(a)*.104, .985+.045*np.cos(a), -.02+np.cos(a)*.090); put('head', 4, strand([q, q+V_(np.sin(a)*.012, -.020, .016), q+V_(np.sin(a)*.018, -.058-.018*(k % 2), .010)], .021, .012, lambda c: V_(np.sin(a), .2, np.cos(a)), 8, 6, lambda t: (.8+.3*np.sin(np.pi*t))*(1-t**2)+.01))
    put('head', 1, ringr((0, 1.012, -.022), .108, .008, 'y', k=36, rz=.106), *[strand([(np.sin(a)*.108, 1.012, -.022+np.cos(a)*.106), (np.sin(a)*.128, 1.012+h, -.022+np.cos(a)*.126)], .012, .006, lambda c, a=a: V_(np.sin(a), 0, np.cos(a)), 5, 6, SPIKE) for a, h in ((0, .115), (.42, .080), (-.42, .080), (.82, .055), (-.82, .055))]); put('head', 2, ball((0, 1.040, .092), (.011, .016, .008), 60))
    # ---- long arms in evening gloves
    for s, S in ((1, 'L'), (-1, 'R')):
        o = V_(s*.150, .545, -.004); T = lambda q: shift(q if s > 0 else mir(q), o); L1, L2 = .36, .38; n = '1'+S; part('u'+n, 'chest', tuple(o)); part('f'+n, 'u'+n, tuple(o-V_(0, L1, 0))); part('h'+n, 'f'+n, tuple(o-V_(0, L1+L2, 0)))
        puff = lambda p: ell(p, (.012, -.028, 0), (.080, .078, .076))+.0075*np.cos(np.arctan2(p[..., 0]-.012, p[..., 2])*10); put('u'+n, 5, T(mesh(puff, (-.10, -.13, -.10), (.13, .08, .10), .009, 1300))); put('u'+n, 3, T(mesh(lambda p: cone(p, (0, 0, 0), (0, -L1*.55, 0), .034, .028), (-.05, -.26, -.05), (.05, .05, .05), .009, 300))); put('u'+n, 0, T(mesh(lambda p: cone(p, (0, -L1*.50, 0), (0, -L1, 0), .031, .025), (-.05, -L1-.04, -.05), (.05, -.13, .05), .008, 400))); put('u'+n, 1, T(ringr((0, -L1*.50, 0), .033, .006, 'y', k=20)))
        put('f'+n, 0, T(shift(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -L2, 0), .025, .017), ell(p, (0, -L2*.3, -.003), (.030, .10, .028)), .015), (-.05, -L2-.03, -.05), (.05, .04, .05), .008, 700), V_(0, -L1, 0)))); put('f'+n, 5, T(shift(strand([(.020, -.02, -.022), (.030, -.10, -.030), (.022, -.19, -.028)], .010, .006, lambda c: V_(.5, 0, -1), 7, 5, full), V_(0, -L1, 0))))
        H = V_(0, -L1-L2, 0); put('h'+n, 0, T(shift(mesh(lambda p: ell(p, (0, -.035, 0), (.026, .042, .014)), (-.035, -.085, -.02), (.035, .015, .02), .006, 300), H)))
        for x, l in ((-.018, .085), (-.006, .100), (.007, .096), (.019, .078)): put('h'+n, 0, T(shift(strand([(x, -.062, 0), (x*1.2, -.062-l*.55, .010), (x*1.1, -.062-l, .030)], .0078, .0075, Zf, 7, 5, lambda t: 1-.35*t), H))); put('h'+n, 2, T(shift(strand([(x*1.1, -.055-l, .028), (x*1.1, -.085-l, .046)], .0066, .006, Zf, 4, 5, SPIKE), H)))
        put('h'+n, 0, T(shift(strand([(-.022, -.018, .004), (-.040, -.050, .018), (-.036, -.080, .032)], .0085, .008, Zf, 7, 5, lambda t: 1-.4*t), H)))
        # ---- legs, in stockings, crossed at the ankle round the handle
        o2 = V_(s*.062, -.06, 0); T2 = lambda q: shift(q if s > 0 else mir(q), o2); n = '2'+S; K1, K2 = .46, .46; part('u'+n, 'hips', tuple(o2)); part('f'+n, 'u'+n, tuple(o2-V_(0, K1, 0))); part('h'+n, 'f'+n, tuple(o2-V_(0, K1+K2, 0)))
        put('u'+n, 3, T2(mesh(lambda p: cone(p, (0, .02, 0), (0, -K1, 0), .062, .038), (-.08, -K1-.05, -.08), (.08, .09, .08), .011, 700))); put('f'+n, 3, T2(shift(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -K2, 0), .038, .022), ell(p, (0, -K2*.32, -.012), (.042, .13, .044)), .02), (-.06, -K2-.03, -.07), (.06, .05, .06), .010, 700), V_(0, -K1, 0))))
        for k in range(5): put('u'+n, 0, T2(ringr((0, -.10-.076*k, 0), .062-.0046*k, .015, 'y', k=22)))
        for k in range(5): y = -.05-.076*k; r = .040+.006*np.sin(np.pi*min(1, (k+.8)/3.4))-.0035*k; put('f'+n, 0, T2(shift(ringr((0, y, -.006 if 0 < k < 3 else 0), r, .015, 'y', k=22), V_(0, -K1, 0))))
        F0 = V_(0, -K1-K2, 0); put('h'+n, 5, T2(shift(mesh(lambda p: smin(chain(p, [(0, .03, 0), (0, -.02, .006), (0, -.060, .060), (0, -.078, .130)], [.030, .033, .029, .012], .02), cone(p, (0, -.02, -.025), (0, -.085, -.032), .022, .008), .012), (-.05, -.11, -.07), (.05, .08, .17), .008, 900), F0))); put('h'+n, 1, T2(shift(ringr((0, .030, 0), .034, .007, 'y', k=20), F0))); put('h'+n, 2, T2(shift(ball((0, -.030, .062), .013, 60), F0)))
    # ---- the handle she hangs from: it comes out of the sky and hooks round her ankles
    part('crook', None, (0, -1.02, .03)); q = [(0, -4.2, -.10), (0, -2.6, -.10), (0, -1.55, -.10), (0, -1.16, -.10), (0, -.985, -.065), (0, -.93, .035), (0, -.985, .135), (0, -1.12, .165)]; put('crook', 0, strand(q, .040, .040, Xf, 60, 10, full)); put('crook', 1, ball((0, -1.135, .168), .054, 200), *[ringr((0, y, -.10), .046, .012, 'y', k=24) for y in (-1.22, -1.30, -2.2, -2.28, -3.2)]); put('crook', 5, strand([(np.sin(t*1.0)*.046, -1.36-.026*t, -.10+np.cos(t*1.0)*.046) for t in np.linspace(0, 30, 90)], .014, .006, lambda c: unit((c-V_(0, 0, -.10))*V_(1, 0, 1)), 120, 5, full))
    # ---- her parasol, shut, with a tip of ice. along y, held near the top
    part('par', None, (0, 0, 0)); put('par', 1, strand([(0, .40, 0), (0, .10, 0), (0, -.80, 0)], .010, .010, Zf, 10, 7, full), strand([(0, .40, 0), (0, .465, .010), (0, .490, .050), (0, .455, .085), (0, .415, .080)], .014, .014, Xf, 20, 7, full)); put('par', 0, mesh(lambda p: np.maximum(np.hypot(p[..., 0], p[..., 2])-(.016+.060*np.maximum(0, np.sin(np.pi*np.clip((p[..., 1]+.70)/.78, 0, 1)))**.8+.012*np.cos(np.arctan2(p[..., 0], p[..., 2])*8+p[..., 1]*9)*step(-.7, -.4, p[..., 1])), np.maximum(p[..., 1]-.06, -.68-p[..., 1])), (-.11, -.72, -.11), (.11, .10, .11), .009, 2600)); put('par', 5, *[ringr((0, y, 0), r, .008, 'y', k=26) for y, r in ((-.05, .072), (-.10, .077))]); put('par', 3, *[leaf((np.sin(a)*.052, .035, np.cos(a)*.052), (np.sin(a)*.8, .55, np.cos(a)*.8), (np.sin(a)*-.5, 1, np.cos(a)*-.5), .065, .030, 0, .2, LEAF, 4, 5) for a in 2*np.pi*np.arange(10)/10]); put('par', 2, strand([(0, -.66, 0), (0, -.86, 0), (0, -1.20, 0)], .030, .030, Zf, 10, 6, lambda t: (.6+.5*np.sin(np.pi*min(1, t*2)))*(1-t)+.01), *[strand([(np.sin(a)*.012, -.70, np.cos(a)*.012), (np.sin(a)*.055, -.80, np.cos(a)*.055), (np.sin(a)*.065, -.90, np.cos(a)*.065)], .012, .012, lambda c, a=a: V_(np.sin(a), 0, np.cos(a)), 5, 5, SPIKE) for a in 2*np.pi*np.arange(5)/5])

for n in ORDER:
    for q in P[n]['q']:
        if not (np.isfinite(q[0]).all() and np.isfinite(q[2]).all()): print('  bad numbers in', n, int((~np.isfinite(q[0])).sum()), int((~np.isfinite(q[2])).sum()))
head = []; blob = b''; tot = 0
for n in ORDER:
    d = P[n]; o = 0; V, T, M, G = [], [], [], []
    for v, t, nn, m in d['q']: V.append(v); T.append(t+o); M.append(nn); G.append(m); o += len(v)
    v, t, nn, g = np.concatenate(V)-np.float32(d['at']), np.concatenate(T), np.concatenate(M), np.concatenate(G); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/np.maximum(hi-lo, 1e-6)*65535).astype(np.uint16); a = np.array(d['at'])-(np.array(P[d['parent']]['at']) if d['parent'] else 0)
    blob += np.concatenate([q, g[:, None].astype(np.uint16)], 1).tobytes()+np.concatenate([np.round(np.clip(nn, -1, 1)*127).astype(np.int8), np.zeros((len(v), 1), np.int8)], 1).tobytes()+t.astype(np.uint32).tobytes(); head.append(dict(n=n, p=d['parent'], at=[round(float(x), 5) for x in a], lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t))); tot += len(t)
h = json.dumps(head).encode(); h += b' '*(-len(h) % 4); open(sys.argv[2], 'wb').write(len(h).to_bytes(4, 'little')+h+blob); print(WHO, 'triangles', tot, 'bytes', len(blob), 'parts', len(ORDER))
