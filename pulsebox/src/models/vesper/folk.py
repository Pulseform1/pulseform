"""The people in the street: ordinary, faceless, and only ever photographed (folkbake.cjs turns them into flat pictures).   python folk.py blazer|suit|coat|parka|cardigan out.bin
They are cut on the same skeleton as everybody else so that they can walk."""
import sys, os
KIND, OUTF = sys.argv[1], sys.argv[2]; BODY = dict(blazer='tawny', suit='harrow', coat='vesper', parka='vesper', cardigan='tawny')[KIND]
sys.argv = ['plain.py', BODY, OUTF]; here = os.path.dirname(os.path.abspath(__file__)); PL = open(os.path.join(here, 'plain.py')).read(); __file__ = os.path.join(here, 'plain.py')
i = PL.index("# ---------------------------------------------------------------- everyday things to wear"); j = PL.index("hands('skin')\nif V_:"); exec(compile(PL[:j], 'plain.py', 'exec'), globals())
hands('skin'); MAIN = ('#ff00ff', None)   # whatever is this colour gets its own colour for every person in the street
SKIN, DARK = '#e8c3a4', '#2b2a35'; wear('skin', SKIN, None)
def skirt(name, y1, w, flare=1.0):
    R_ = np.array([(y1, 0, -.008, w*flare, w*.86*flare), (.72, 0, -.006, w*.94, w*.80), (.93, 0, -.004, .172, .136), (1.05, 0, 0, .142, .110)])
    def f(a, y): k = [np.interp(y, R_[:, 0], R_[:, c]) for c in (2, 3, 4)]; t = float(step(1.0, y1, np.array(y))); g = 1+.028*t*np.cos(a*14); return (np.sin(a)*k[1]*g, y, k[0]+np.cos(a)*k[2]*g)
    o, i_, r = grid([[f(a, y) for y in np.linspace(1.04, y1, 12)] for a in np.linspace(np.pi, -np.pi, 85)], thick=.008); put(name, o, r, tag='skirt')
def legs(name, r=1.0):
    for h, k, a, s, e, w, sg in SIDES: put(name, mesh(lambda p: smin(chain(p, [h, k], [.070*r, .050*r], .03), smin(chain(p, [k, (a[0], .07, a[2])], [.050*r, .036*r], .02), ell(p, tuple(np.array(k)*.62+np.array(a)*.38+np.array([0, 0, -.016])), (.044*r, .10, .047*r)), .02), .02), *box(h, a, .11), .005, 2200))
def long_coat(name, y1, o=.030, open_=.030, w=.205):
    def f(p):
        y = p[..., 1]; d = smin(torso(p, o), loft(p, [(y1, 0, -.004, w, w*.86), (.75, 0, -.002, w*.95, w*.80), (.95, 0, 0, .176, .144), (1.15, 0, .002, .146, .118)], 2.2), .05); d = d+.006*np.cos(np.arctan2(p[..., 0], p[..., 2])*9)*step(1.0, .7, y)
        d = np.maximum(np.maximum(d, y1-y), y-1.10); d = smax(d, np.where(p[..., 2] > 0, open_+.5*np.maximum(.95-y, 0)*.12-np.abs(p[..., 0]), -1), .006); return np.maximum(d, -(d+.016))
    put(name, mesh(f, (-.27, y1-.02, -.25), (.27, 1.12, .25), .0062, 5000), tag='skirt')
def lapels(name, o, y0=1.18, w=.040):
    f = lambda p: torso(p, o); zz = lambda x, y: project(f, x, y, .0, .26)
    for s in (-1, 1): put(name, strand([(s*x, y, zz(s*x, y)+.004) for x, y in ((.030, y0), (.052, y0+.10), (.074, y0+.19), (.082, 1.445))]+[(s*.076, 1.505, .010), (s*.040, 1.520, -.070)], w, .005, lambda c: np.array([c[0]*2.5, .25, max(c[2], -.02)+.12]), 22, 6, lambda t: .35+.9*np.sin(np.pi*min(1, .08+t*.80))))
bag_ax = np.array(RD); bag_t = np.array([0, 0, 1.]); bag_t = bag_t-bag_ax*(bag_t@bag_ax); bag_t /= np.linalg.norm(bag_t); bag_n = np.cross(bag_t, bag_ax)
def handbag(name, drop=.20, hw=.150, hh=.105, th=.050, taper=.18, handle=True):
    c = np.array(WR)+bag_ax*(.075+drop+hh); q = lambda p: np.stack([(p-A(*c))@A(*bag_t), (p-A(*c))@A(*bag_ax), (p-A(*c))@A(*bag_n)], -1)
    def f(p): u = q(p); return smax(smax(np.abs(u[..., 0])-hw-taper*u[..., 1]*.6, np.abs(u[..., 1])-hh, .03), np.abs(u[..., 2])-th*(.72+.5*(u[..., 1]+hh)/(2*hh)), .03)
    put(name, mesh(f, c-.24, c+.24, .0062, 1500), tag='handR')
    if handle: put(name, strand([c+bag_t*x+bag_ax*y for x, y in ((-hw*.62, -hh*.8), (-hw*.52, -hh-drop*.55), (0, -hh-drop-.012), (hw*.52, -hh-drop*.55), (hw*.62, -hh*.8))], .010, .010, lambda c_: bag_n, 22, 5, even), tag='handR')
def bob(p, C_=(0, .040, -.018), R0=(.098, .104, .114), low=-.055, side=.058, wav=.010, front=.040):
    q = ell(p, C_, R0)+wav*np.sin(p[..., 1]*70+np.arctan2(p[..., 0], p[..., 2]+.02)*3)*np.sin(np.arctan2(p[..., 0], p[..., 2]+.02)*7); q = smin(q, loft(p, [(low, 0, -.030, .090, .070), (0, 0, -.026, .100, .092), (.05, 0, -.020, .098, .100)], 2.2), .04); keep = np.maximum(np.maximum(.030-p[..., 2]*.9, np.abs(p[..., 0])-side-.22*np.maximum(-p[..., 1], 0)), p[..., 1]-front-.25*np.abs(p[..., 0])); return smax(smax(q, -keep, .012), low-p[..., 1], .02)
def phone(name):
    m = lambda v: np.array([-v[0], v[1], v[2]]); ax, tt, nn = m(bag_ax), m(bag_t), m(bag_n); nn = nn if nn[0] > 0 else -nn; c = m(np.array(WR))+ax*.112-nn*.026; q = lambda p: np.stack([(p-A(*c))@A(*tt), (p-A(*c))@A(*ax), (p-A(*c))@A(*nn)], -1)
    def f(p): u = np.abs(q(p)); return smax(smax(u[..., 0]-.040, u[..., 1]-.078, .008), u[..., 2]-.007, .003)
    put(name, mesh(f, c-.11, c+.11, .0042, 500), tag='handL')
# ---------------------------------------------------------------- who is about
if KIND == 'blazer':
    wear('main', *MAIN); wear('inner', '#25242e', None); wear('low', '#4b4f61', None); wear('hose', '#4a3a37', None); wear('kicks', '#3b2723', None); wear('soles', '#2a1c1a', None); wear('bag', '#c08a70', None)
    legs('hose'); shoes(.95, .92, .012, .075); skirt('low', .50, .185); tee('inner', .012); top('main', .024, [.068, .058, .052], .900, open_=.046, hole=.090, tris=8000, cutw=(.156, .146, .124)); lapels('main', .030); handbag('bag', .20, .165, .115, .055); HAIR = '#2e2523'; hair_ = lambda p: bob(p)
if KIND == 'suit':
    wear('phone', '#16151c', None); phone('phone')
    wear('main', *MAIN); wear('inner', '#dcdfe8', None); wear('denim', '#30344a', None); wear('kicks', '#231e22', None); wear('soles', '#151216', None); wear('tie', '#7c3b41', None); wear('bag', '#33292a', None)
    jeans(.086, .066, .062, hip=.88); shoes(1.10, 1.0, .018, .100); tee('inner', .012); top('main', .024, [.084, .070, .058], .880, open_=.030, hole=.080, tris=8000, cutw=(.140, .134, .134)); lapels('main', .032, 1.16, .046); ring('inner', 1.512, .076, .013); zz = lambda y: project(lambda p: torso(p, .014), 0, y, .0, .26)
    put('tie', strand([(0, y, zz(y)+.006) for y in (1.475, 1.40, 1.30, 1.20)], .021, .005, Zf, 10, 5, lambda t: .55+.5*t)); handbag('bag', .035, .185, .125, .040, 0); HAIR = '#1f1c22'; hair_ = lambda p: bob(p, (0, .036, -.020), (.089, .101, .110), -.030, .064, .005, .054)
if KIND == 'coat':
    wear('main', *MAIN); wear('inner', '#e6dccb', None); wear('denim', '#2c2f3d', None); wear('kicks', '#5a3a2b', None); wear('soles', '#33211b', None); wear('bag', '#d9cfa6', None)
    jeans(.074, .052, .046); shoes(1, .95, .016, .130); tee('inner', .010); top('main', .028, [.072, .062, .058], 1.02, open_=.034, hole=.086, tris=6500); long_coat('main', .52); lapels('main', .036, 1.10, .050); TAG = 'chest'
    put('bag', mesh(lambda p: smax(smax(np.abs(p[..., 0]-.255)-.050, np.abs(p[..., 1]-1.000)-.150, .02), np.abs(p[..., 2]+.01)-.165, .02), (.18, .82, -.20), (.33, 1.18, .18), .0062, 1200)); [put('bag', strand([(.235, 1.13, z*.8), (.215, 1.36, z*.7), (.150, 1.520, z*.25)], .011, .006, lambda c: np.array([1., .3, 0]), 14, 5, even)) for z in (-.11, .11)]; TAG = 'auto'
    HAIR = '#4a342a'; hair_ = lambda p: smin(bob(p, low=-.10, wav=.004, front=.034), np.maximum(loft(p, [(-.33, 0, -.092, .070, .022), (-.18, 0, -.088, .096, .040), (0, 0, -.070, .096, .060)], 2.2), p[..., 1]-.02), .03)
if KIND == 'parka':
    wear('phone', '#16151c', None); phone('phone')
    wear('main', *MAIN); wear('inner', '#d8d5dc', None); wear('denim', '#3a4a70', None); wear('kicks', '#d9d6d8', None); wear('soles', '#f3f1ef', None); wear('bag', '#5b564e', None)
    jeans(.084, .062, .058); shoes(); tee('inner', .010); top('main', .036, [.084, .074, .066], .860, open_=.022, hole=.080, tris=8000, cutw=(.156, .150, .140)); cuffs('main', .056); TAG = 'trunk'; put('main', mesh(lambda p: smax(smin(ell(p, (0, 1.500, -.095), (.120, .066, .070)), ell(ab(p), (.086, 1.500, -.020), (.040, .050, .080)), .04), -ell(p, (0, 1.560, -.040), (.084, .070, .084)), .012), (-.15, 1.40, -.19), (.15, 1.59, .08), .0060, 1500)); TAG = 'chest'
    put('bag', mesh(lambda p: smax(smax(np.abs(p[..., 0])-.140, np.abs(p[..., 1]-1.235)-.195, .05), np.abs(p[..., 2]+.225)-.070, .05), (-.17, 1.02, -.32), (.17, 1.46, -.13), .0066, 1600)); [put('bag', strand([(s*.105, 1.43, -.16), (s*.115, 1.525, -.02), (s*.110, 1.42, .125), (s*.135, 1.26, .11), (s*.150, 1.12, -.10)], .020, .006, lambda c: np.array([c[0], .4, c[2]*3]), 22, 5, even)) for s in (-1, 1)]; TAG = 'auto'
    HAIR = '#26201f'; hair_ = lambda p: bob(p, (0, .042, -.016), (.094, .106, .112), -.005, .062, .012, .034)
if KIND == 'cardigan':
    wear('main', *MAIN); wear('inner', '#8c8793', None); wear('denim', '#5e5560', None); wear('kicks', '#4c3a36', None); wear('soles', '#2f2422', None); wear('bag', '#8f7f52', None)
    jeans(.092, .080, .078, .085, hip=1.02); shoes(.95, 1, .016, .10); tee('inner', .014); top('main', .034, [.078, .070, .064], .840, open_=.050, hole=.080, tris=8000, cutw=(.166, .158, .138)); ring('inner', 1.510, .070, .016); handbag('bag', .13, .150, .140, .060, .10); HAIR = '#8d8892'; hair_ = lambda p: bob(p, (0, .044, -.020), (.100, .108, .112), -.030, .060, .013, .046)
# ---------------------------------------------------------------- a head with nobody in it: the shape of a face, no eyes, no mouth
TAG = 'chest'; put('main', mesh(lambda p: chain(ab(p), [(.062, 1.500, -.030), (.150, 1.462, -.020)], [.030, .058], .02), (-.23, 1.38, -.12), (.23, 1.55, .06), .0060, 1200)); TAG = 'auto'   # nobody's shoulders are as square as a hero's
wear('hair', HAIR, None); run(cut('JAW = [', 'soft = lambda p: face(p, False)')); H[:] = [q for q in H if q[0] == 'skin']; TAG = 'head'; FINE = 1
H.append(('hair', mesh(hair_, (-.14, -.36, -.17), (.14, .17, .13), .0042, 4200))); TAG = 'auto'
for name, q, t in H: put(name, move(q, o=(0, 1.673, .004)), tag=t)
print('BAG', json.dumps([list(map(float, x)) for x in (np.array(WR)+bag_ax*.075, bag_t, bag_ax, bag_n)]))   # folkbake.cjs hangs the bag straight down from here
k = PL.index("# ---------------------------------------------------------------- one small file"); exec(compile(PL[k:], 'plain.py', 'exec'), globals())
