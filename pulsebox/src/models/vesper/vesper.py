"""Vesper, the moth thief. Original character. x: his left, y: up, z: front. metres. run: python vesper.py -> vesper.glb"""
import sys, time, numpy as np
from sculpt import *
OUT = {}; T0 = time.time()
TAG, TAGS, FINE = 'auto', {}, float(__import__('os').environ.get('DETAIL', '.42'))
_mesh = mesh
def mesh(f, lo, hi, res, tris=None, normal=None): return _mesh(f, lo, hi, res, (int(tris*FINE) if tris > 2500 else max(120, int(tris*min(1, FINE*1.9)))) if tris else None, normal)
def put(name, *q, tag=None):
    TAGS.setdefault(name, []).extend((tag or TAG, len(k[0])) for k in q); OUT[name] = join(([OUT[name]] if name in OUT else [])+list(q)); print(f'{time.time()-T0:5.1f}s {name} {len(OUT[name][1])}')
rng = np.random.default_rng(4)
# ---------------------------------------------------------------- pose
def mirror(c): return (-c[0], c[1], c[2])
HL, KL, AL = (.078, .940, 0), (.092, .530, .012), (.098, .10, -.030)
SL, EL, WL = (.180, 1.452, -.012), (.357, 1.232, -.026), (.520, 1.020, .007)
HR, KR, AR, SR, ER, WR = map(mirror, (HL, KL, AL, SL, EL, WL))
TORSO = [(.90, 0, -.002, .126, .098), (.97, 0, -.002, .134, .101), (1.05, 0, 0, .126, .095), (1.13, 0, 0, .115, .088), (1.24, 0, .003, .138, .104), (1.34, 0, .002, .158, .114), (1.42, 0, -.008, .155, .102), (1.47, 0, -.014, .10, .074), (1.51, 0, -.014, .056, .055)]
def torso(p, o=0):
    d = loft(p, TORSO); d = smin(d, cone(p, (0, 1.485, -.018), SR, .05, .052), .04); d = smin(d, cone(p, (0, 1.485, -.018), SL, .05, .052), .04); return d-o
def folds(p, a, b, at, wid, amp, n, tw=1.0, ph=0):
    """creases that wrap round a limb near a joint"""
    a, b = A(*a), A(*b); ab = b-a; L = np.sqrt(ab@ab); ax = ab/L; q = p-a; h = (q@ax)/L; r = q-(q@ax)[..., None]*ax; u = np.cross(ax, [.3, .1, 1]); u /= np.linalg.norm(u); w = np.cross(ax, u); th = np.arctan2(r@w, r@u)
    return amp*np.exp(-((h-at)/wid)**2)*((.5+.5*np.sin(h*n+np.sin(th+ph)*tw*1.5))**1.6-.4)*(.65+.35*np.sin(th*2+ph))
# ---------------------------------------------------------------- legs and boots
def leg(p, h, k, a):
    d = chain(p, [h, k], [.080, .055], .03); d = smin(d, chain(p, [k, a], [.055, .04], .02), .025); c = tuple(np.array(k)*.62+np.array(a)*.38+np.array([0, 0, -.018])); d = smin(d, ell(p, c, (.05, .11, .052)), .03)
    return d+folds(p, h, k, .95, .16, .0055, 34, 1.2)+folds(p, h, k, .12, .2, .006, 20, 1.6, 1)
def project(f, x, y, z0=.0, z1=.25):
    z = np.linspace(z0, z1, 500, dtype=np.float32); q = np.stack([np.full(500, x, np.float32), np.full(500, y, np.float32), z], -1); d = f(q); i = np.where(d > 0)[0]; return float(z[i[0]])
PEL = [(.885, -.004, -.002, .080, .070), (.915, -.004, -.002, .120, .092), (.955, -.004, -.002, .134, .100), (1.0, -.002, 0, .131, .097), (1.05, 0, 0, .124, .093)]
def trousers(p):
    d = smin(leg(p, HR, KR, AR), leg(p, HL, KL, AL), .014); d = smin(d, loft(p, PEL), .035)
    for s in (-1, 1): d = smin(d, ell(p, (s*.060-.004, .915, -.046), (.070, .074, .060)), .025)
    x, y = np.abs(p[..., 0]+.004), p[..., 1]; r = np.hypot(x-.012, y-.868); phi = np.arctan2(y-.868, x-.012)
    d = d-.0030*((.5+.5*np.sin(phi*6+.6))**1.5-.35)*np.exp(-((r-.085)/.038)**2)*step(-.01, .04, p[..., 2])          # creases fanning out from the leg split
    d = d+.0035*np.exp(-((x-.0)/.012)**2)*step(-.03, -.06, p[..., 2])*step(.86, .9, y)                                  # back seam
    return np.maximum(d-.002, y-1.012)
put('trousers', mesh(trousers, (-.25, .40, -.17), (.27, 1.03, .21), .003, 22000))
def seam(pts, w, front=1, n=8):
    """a stitched line lying on the trousers, given as x,y points seen from the front"""
    c = spline(pts, n, False); lo, hi = c.min(0)-.006, c.max(0)+.006
    def f(p):
        o = np.full(p.shape[:-1], 1., np.float32)
        for a, b in zip(c[:-1], c[1:]): e = b-a; t = np.clip(((p[..., 0]-a[0])*e[0]+(p[..., 1]-a[1])*e[1])/(e@e), 0, 1); o = np.minimum(o, np.hypot(p[..., 0]-a[0]-e[0]*t, p[..., 1]-a[1]-e[1]*t))
        return np.maximum(np.abs(trousers(p)-.0002)-.0011, o-w)
    return mesh(f, (lo[0], lo[1], .0), (hi[0], hi[1], .15), .0011, 1500)
put('seam', seam([(-.004, .985), (-.004, .93), (-.004, .885)], .0009), seam([(.018, .985), (.018, .935), (.012, .912), (-.004, .902)], .0009))
for s in (-1, 1): put('seam', seam([(s*.070-.004, .985), (s*.088-.004, .945), (s*.112-.004, .912)], .0013))
# side stripe, edged in gold
def side(p, h, k, a, s):
    y = p[..., 1]; J = np.array([(a[1], a[0], a[2]), (k[1], k[0], k[2]), (h[1], h[0], h[2]), (1.02, h[0]*.9, 0)]); cx, cz = np.interp(y, J[:, 0], J[:, 1]).astype(np.float32), np.interp(y, J[:, 0], J[:, 2]).astype(np.float32); return p[..., 2]-cz, (p[..., 0]-cx)*s
for h, k, a, s in ((HR, KR, AR, -1), (HL, KL, AL, 1)):
    x0, x1 = sorted((h[0]+s*.0, max(abs(h[0]), abs(k[0]))*s+s*.095)); lo, hi = (x0, .44, -.06), (x1, .985, k[2]+.05)
    def band(p, o, lo_, hi_): z, q = side(p, h, k, a, s); return np.maximum(np.maximum(np.maximum(np.abs(trousers(p)-o)-.0018, np.maximum(np.abs(z)-hi_, lo_-np.abs(z))), -q), p[..., 1]-.982)
    put('stripe', mesh(lambda p: band(p, .0008, -1, .0115), lo, hi, .0022, 3500)); put('trim', mesh(lambda p: band(p, .0014, .0105, .0133), lo, hi, .0016, 5000))
def boot(p, k, a, yaw):
    k, a = np.array(k), np.array(a); top = a+(k-a)*.83; d = chain(p, [tuple(a+(0, .0, 0)), tuple(top)], [.043, .061], .01); d = smin(d, ell(p, tuple(a+(k-a)*.6+(0, 0, -.016)), (.057, .12, .06)), .02)
    q = (p-A(*a))@rot('y', yaw); foot = chain(q, [(0, -.034, -.022), (0, -.040, .055), (0, -.058, .125), (0, -.070, .200)], [.045, .043, .037, .019], .02); heel = cone(q, (0, -.045, -.034), (0, -.075, -.036), .036, .03); d = smin(d, smin(foot, heel, .015), .03)
    d = d+folds(p, a, top, .06, .1, .004, 60, .8); sole = -.094-q[..., 1]; arch = length(np.stack([(q[..., 1]+.112)*1.0, (q[..., 2]-.035)], -1))-.032
    d = np.maximum(np.maximum(d, sole), -arch); return np.maximum(d, along(p, a, top)-1)
def soles(p, k, a, yaw):
    q = (p-A(*a))@rot('y', yaw); return np.maximum(np.maximum(boot(p, k, a, yaw)-.0035, q[..., 1]+.086), -.0975-q[..., 1])
for k, a, yaw in ((KR, AR, -11), (KL, AL, 11)):
    a0 = np.array(a); lo, hi = a0-(.13, .1, .12), a0+(.14, .38, .26); put('boots', mesh(lambda p: boot(p, k, a, yaw), lo, hi, .0026, 9000)); put('mint', mesh(lambda p: soles(p, k, a, yaw), lo, a0+(.14, -.07, .26), .0022, 1500))
    top = a0+(np.array(k)-a0)*.83; ax = (np.array(k)-a0)/np.linalg.norm(np.array(k)-a0)
    def cuff(p): h = (p-A(*top))@A(*ax); r = length(p-A(*top)-h[..., None]*A(*ax)); z = p[..., 2]-top[2]; e = .062+.018*step(-.06, .012, h); dip = .016*np.cos(np.arctan2(p[..., 0]-top[0], z)); return np.maximum(np.abs(r-e)-.0045, np.maximum(h-.012-dip, -.062-dip*1.7-h))
    put('boots', mesh(cuff, top-(.11, .11, .11), top+(.11, .07, .11), .002, 4500))
    s = a0+(np.array(k)-a0)*.2; put('gold', mesh(lambda p: np.maximum(np.abs(boot(p, k, a, yaw)-.002)-.0035, np.abs((p-A(*s))@A(*ax))-.008), s-(.08, .05, .08), s+(.08, .05, .08), .002, 1600))
# ---------------------------------------------------------------- waistcoat, shirt, belt
vest = lambda p: torso(p, .004)+.0022*np.abs(np.sin(p[..., 1]*52+np.abs(p[..., 0])*26))*step(1.22, 1.1, p[..., 1])*step(1.0, 1.08, p[..., 1])
neckV = lambda p: np.where(p[..., 2] > 0, (p[..., 1]-1.345)-np.abs(p[..., 0])*1.7, -1)
put('vest', mesh(lambda p: np.maximum(np.maximum(vest(p), neckV(p)*.5), np.maximum(p[..., 1]-1.47, (1.018-.034*np.clip(1-np.abs(np.abs(p[..., 0])-.045)/.05, 0, 1)*(p[..., 2] > 0))-p[..., 1])), (-.22, .97, -.14), (.22, 1.49, .14), .0032, 9000))
put('shirt', mesh(lambda p: np.maximum(torso(p, .0005), 1.28-p[..., 1]), (-.2, 1.27, -.12), (.2, 1.535, .13), .0035, 5000))
put('belt', mesh(lambda p: np.maximum(np.abs(torso(p, .006))-.004, np.abs(p[..., 1]-1.0-p[..., 0]*.08)-.017), (-.17, .96, -.13), (.17, 1.04, .13), .0025, 4000))
plane = lambda p: p[..., 1]-(.948+(p[..., 0]+.004)*.34-.012*step(0, .1, p[..., 2]))
put('strap', mesh(lambda p: np.maximum(np.abs(trousers(p)-.0035)-.0032, np.abs(plane(p))-.0115), (-.19, .86, -.16), (.19, 1.03, .16), .0024, 5000)); put('trim', mesh(lambda p: np.maximum(np.abs(trousers(p)-.0062)-.0014, np.abs(np.abs(plane(p))-.0088)-.0012), (-.19, .86, -.16), (.19, 1.03, .16), .0016, 8000))
def zat(x, y, f=trousers): return project(f, x, y, -.02, .22)
for x in (-.10, -.066, .062, .096): y = .948+(x+.004)*.34-.012; z = zat(x, y); put('gold', mesh(lambda p: ell(p, (x, y, z+.0065), (.0058, .0058, .0038)), (x-.009, y-.009, z-.002), (x+.009, y+.009, z+.014), .0011, 240))
bx, by = -.022, .930; b0 = zat(bx, by); put('gold', mesh(lambda p: np.maximum(np.abs(np.maximum(np.abs(p[..., 0]-bx)-.0135, np.abs(p[..., 1]-by-(p[..., 0]-bx)*.34)-.0145)+.002)-.0024, np.abs(p[..., 2]-b0-.008)-.003), (bx-.02, by-.025, b0-.002), (bx+.02, by+.025, b0+.016), .0011, 1500))
for drop, w in ((.052, .0024), (.082, .0020)):
    A0, A1 = (-.052, .975), (-.128, .955); pts = []
    for i in range(9): t = i/8; x = A0[0]+(A1[0]-A0[0])*t; y = A0[1]+(A1[1]-A0[1])*t-drop*4*t*(1-t); pts.append((x, y, zat(x, y)+.007))
    c = spline(pts, 5, False)
    for i in range(0, len(c)-2, 2): m, e = (c[i]+c[i+2])/2, (c[i+2]-c[i]); put('gold', strand([m-e*.62, m, m+e*.62], w*1.25, w, lambda q, i=i: np.array([0, 0, 1.]) if i % 4 else np.array([0, 1., .3]), 4, 6, lambda t: 1), tag='hch')
for y in (1.09, 1.145, 1.2, 1.255, 1.31):
    for s in (-1, 1):
        x = s*.022; z = np.linspace(.03, .2, 400, dtype=np.float32); q = np.stack([np.full(400, x, np.float32), np.full(400, y, np.float32), z], -1); zz = z[np.argmax(vest(q) > 0)]; put('gold', mesh(lambda p: ell(p, (x, y, zz), (.0068, .0068, .0045)), (x-.01, y-.01, zz-.01), (x+.01, y+.01, zz+.01), .0012, 260))
# ---------------------------------------------------------------- short tailcoat
def sleeve(p, s, e, w):
    d = chain(p, [s, e], [.061, .049], .02); d = smin(d, chain(p, [e, w], [.049, .042], .02), .018); return d+folds(p, s, e, .92, .2, .0085, 26, 1.5)+folds(p, e, w, .1, .2, .0075, 26, 1.4, 2)+folds(p, s, e, .12, .18, .006, 20, 1.6, 1)
OPEN = [(.98, .12), (1.06, .078), (1.13, .034), (1.18, .026), (1.24, .04), (1.33, .058), (1.42, .058), (1.5, .044)]
def coat(p):
    d = smin(torso(p, .014), sleeve(p, SR, ER, WR), .035); d = smin(d, sleeve(p, SL, EL, WL), .035)
    y = p[..., 1]; w = np.interp(y, [a for a, _ in OPEN], [b for _, b in OPEN]).astype(np.float32); d = smax(d, np.where(p[..., 2] > 0, w-np.abs(p[..., 0]), -1), .004)
    hem = 1.015+.055*step(.13, .02, np.abs(p[..., 0]))*(p[..., 2] > 0)-.03*step(0, -.1, p[..., 2]); d = np.maximum(d, np.where(np.abs(p[..., 0]) < .2, hem-y, -1)); neck = np.maximum(np.maximum(length(np.stack([p[..., 0], (p[..., 2]+.014)*1.05], -1))-.07, 1.44-y), -1); d = smax(d, -neck, .004)
    return np.maximum(d, -torso(p, .007)+np.where((np.abs(p[..., 0]) < .15), 0, -1))
put('coat', mesh(coat, (-.58, .94, -.17), (.58, 1.53, .17), .0034, 42000))
cs = lambda p: torso(p, .014)
lap = spline([(.024, 1.165), (.05, 1.24), (.098, 1.335), (.118, 1.375), (.094, 1.388), (.112, 1.418), (.088, 1.47), (.066, 1.48), (.066, 1.42), (.057, 1.33), (.034, 1.24)], 8)
put('satin', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(cs(p)-.0035)-.0032, poly(np.abs(p[..., 0]), p[..., 1], lap)), 1), (-.14, 1.14, .0), (.14, 1.5, .15), .0022, 7000))
line2 = lambda p: np.abs(poly(np.abs(p[..., 0]), p[..., 1], lap)+.005)-.0014
put('trim', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(cs(p)-.0068)-.0014, line2(p)), 1), (-.14, 1.14, .0), (.14, 1.5, .15), .0011, 7000))
for s, e, w in ((SR, ER, WR), (SL, EL, WL)):
    e, w = np.array(e), np.array(w); ax = (w-e)/np.linalg.norm(w-e); c = w-ax*.03
    def cf(p, o=0, lo=-.052, hi=.03, th=.0045): h = (p-A(*c))@A(*ax); r = length(p-A(*c)-h[..., None]*A(*ax)); return np.maximum(np.abs(r-(.0475+.016*step(.03, -.06, h)+o))-th, np.maximum(h-hi, lo-h))
    put('satin', mesh(cf, c-.09, c+.09, .0022, 5000)); put('gold', mesh(lambda p: cf(p, .004, -.0475, -.0435, .0022), c-.09, c+.09, .0016, 2500)); put('shirt', mesh(lambda p: cf(p, -.006, .0, .042, .004), c-.09, c+.09, .0022, 2000))
# standing collar
def collar(u, v): a = np.radians(u*142); h = .118-.05*abs(u)**3+.012*np.cos(a*2); r = 1+.32*v**1.6; pt = .035*max(0, abs(u)-.82)/.18; return (np.sin(a)*(.074*r+pt*v), 1.462+.028*(1-abs(u))+h*v+pt*v*.3, -.016-np.cos(a)*(.068*r)+pt*v)
o, i, r = grid([[collar(u, v) for v in np.linspace(0, 1, 14)] for u in np.linspace(-1, 1, 70)], thick=-.005); put('coat', o); put('satin', i, r)
# ---------------------------------------------------------------- moth-wing cape
# two wings. it comes out from under the collar, lies on the shoulders (yoke: walked down the outside of the coat) and only then falls. viewer.js (wing) paints it and has the same hem
HEM = [(0, .80), (.12, .87), (.24, .96), (.36, 1.0), (.5, .97), (.68, .87), (.85, .72), (1, .54)]
def hem(u): a = abs(u); return np.interp(a, [q[0] for q in HEM], [q[1] for q in HEM])+.19*np.exp(-((a-.36)/.075)**2)
def yoke(u, n=34, st=.008, off=.011):
    a = np.radians(u*104); p = np.array([np.sin(a)*.078, 1.500, -.016-np.cos(a)*.074]); f = lambda q: float(coat(np.asarray(q, np.float32)[None])[0]); o = np.array([np.sin(a), -.9, -np.cos(a)*.9-.30*abs(u)]); P = []
    for k in range(n):
        for _ in range(4): e = .002; g = np.array([f(p+d)-f(p-d) for d in np.eye(3)*e]); g /= np.linalg.norm(g)+1e-9; p = p-g*(f(p)-off)
        P.append(p); t = o-g*o.dot(g); p = p+t/(np.linalg.norm(t)+1e-9)*st
    return np.array(P)
def cape(u, v, Y):
    L = hem(u); s = L*v; a = np.radians(u*96); t = v**.9; fan = 1+1.55*t*(.7+.3*abs(u)); fold = np.cos(u*np.pi*5)*.046*t
    q = np.array([np.sin(a)*(.204*fan+fold), 1.497-.05*abs(u)**3-s*.965, -.034-np.cos(a)*(.094+.20*t+fold)-.018*(1-abs(u))-.05*t]); q[1] = max(q[1], .012); k = s/.008; i = min(int(k), len(Y)-2); y = Y[i]+(Y[i+1]-Y[i])*min(k-i, 1); w = np.clip((s-.09)/.17, 0, 1); w = w*w*(3-2*w); return y*(1-w)+q*w
CU, CV = 53, 18; US = np.linspace(-1, 1, CU); CG = np.array([[cape(u, v, Y) for v in np.linspace(0, 1, CV)] for u, Y in [(u, yoke(u)) for u in US]], np.float32); CT = np.array([[(u*.5+.5, hem(u)*v/1.25) for v in np.linspace(0, 1, CV)] for u in US], np.float32)
for s in (-1, 1): put('gold', mesh(lambda p: smin(ell(p, (s*.13, 1.452, .075), (.017, .017, .008)), ell(p, (s*.13, 1.452, .082), (.009, .009, .007)), .002), (s*.13-.03, 1.42, .05), (s*.13+.03, 1.48, .11), .0016, 900))
ch = [(-.13, 1.445, .087), (-.07, 1.398, .128), (0, 1.378, .152), (.07, 1.398, .128), (.13, 1.445, .087)]; put('gold', strand(ch, .0032, .0032, lambda c: np.array([0, 0, 1.]), 40, 6, lambda s: 1))
# ---------------------------------------------------------------- hands
def hand(p, w, fw, side, pose):
    """w wrist, fw fingers' direction, side: thumb direction. pose: list of 4 fingers (curl1, curl2, spread) + thumb"""
    f = A(*fw)/np.linalg.norm(fw); t = A(*side); t = t-f*(t@f); t /= np.linalg.norm(t); n = np.cross(t, f); W = A(*w); at = lambda a, b, c: W+f*a+t*b+n*c
    d = chain(p, [at(-.02, 0, 0), at(.02, 0, 0)], [.027, .0275], .01); pal = None
    for b in (-.0265, -.0088, .0098, .0280): c = cone(p, at(.014, b*.72, 0), at(.080, b, 0), .0142, .0112); pal = c if pal is None else smin(pal, c, .012)
    d = smin(d, pal, .02)
    for (b, L), (c1, c2, sp) in zip(((.0280, .084), (.0098, .092), (-.0088, .086), (-.0265, .069)), pose[:4]):
        q = at(.080, b, 0); a = 0; pts = [q]; dirv = lambda a: f*np.cos(a)+n*np.sin(a)+t*sp
        for part, cc in ((.46, c1), (.3, c2), (.24, c2*.7)): a += np.radians(cc); v = dirv(a); q = q+v/np.linalg.norm(v)*L*part; pts.append(q)
        d = smin(d, chain(p, [tuple(x) for x in pts], [.0092, .0084, .0078, .0062], .003), .003)
    th = pose[4]; d = smin(d, chain(p, [tuple(at(.02, .022, 0))]+[tuple(at(*x)) for x in th], [.0148, .0122, .0106, .0078], .008), .012); return d
R_POSE = [(5, 7, .15), (4, 6, .035), (5, 7, -.075), (6, 8, -.18), [(.045, .044, .006), (.075, .058, .012), (.099, .062, .020)]]
RD = tuple((np.array(WR)-np.array(ER))/np.linalg.norm(np.array(WR)-np.array(ER))); RS = (0, 0, 1)
rh = lambda p: hand(p, WR, RD, RS, R_POSE); w = np.array(WR); G = mesh(rh, w-(.16, .21, .07), w+(.05, .04, .11), .0018, 20000)
put('glove', G, tag='handR'); put('glove', (G[0]*np.float32([-1, 1, 1]), G[1][:, ::-1], G[2]*np.float32([-1, 1, 1])), tag='handL')
# calling card between two fingers
cdir = np.array(RD)/np.linalg.norm(RD); cx = np.array([0, 0, 1.]); cx -= cdir*(cx@cdir); cx /= np.linalg.norm(cx); cn = np.cross(cx, cdir); c0 = np.array(WR)+cdir*.203+cn*.004+cx*.016
card = np.array([[c0+cx*a+cdir*b+cn*(.10*a*a) for b in np.linspace(-.034, .034, 6)] for a in np.linspace(-.05, .05, 12)]); cuv = np.array([[(a, b) for b in np.linspace(0, 1, 6)] for a in np.linspace(0, 1, 12)], np.float32).reshape(-1, 2)
o, i, r = grid(card, cuv, .0012); put('card', o, i, tag='card')
# ================================================================ head, built facing front then turned
JAW = [(-.103, 0, .064, .009, .012), (-.0975, 0, .061, .0195, .020), (-.084, 0, .051, .033, .032), (-.064, 0, .036, .0475, .047), (-.04, 0, .021, .0605, .062), (-.01, 0, .010, .0665, .071), (.025, 0, .004, .071, .078), (.05, 0, 0, .072, .079)]
def face(p, nose=True):
    d = smin(loft(p, JAW, 2.15), ell(p, (0, .034, -.014), (.0775, .088, .097)), .03); ax = np.abs(p[..., 0]); q = np.stack([ax, p[..., 1], p[..., 2]], -1)
    d = smin(d, ell(q, (.037, -.036, .047), (.022, .02, .022)), .022); d = smax(d, -ell(q, (.032, -.001, .098), (.024, .0145, .0165)), .012)
    if nose: d = smin(d, chain(p, [(0, .008, .078), (0, -.02, .0885), (0, -.0365, .0965)], [.0045, .0052, .0058], .004), .013); d = smin(d, ell(q, (.0075, -.0405, .0855), (.0055, .0045, .006)), .007)
    d = smin(d, ell(p, (0, -.0615, .0815), (.016, .0045, .0055)), .008); d = smin(d, ell(p, (0, -.074, .0785), (.0135, .0045, .006)), .008); d = smin(d, ell(p, (0, -.0945, .073), (.013, .010, .010)), .012)
    ear = np.maximum(ell(q, (.077, -.012, -.012), (.0105, .031, .019)), -ell(q, (.0875, -.009, -.008), (.008, .021, .0115))); return smin(d, ear, .006)
neck = lambda p: smin(cone(p, (0, -.215, -.036), (0, -.06, -.016), .052, .046), ell(p, (0, -.127, .02), (.011, .014, .012)), .02)
smooth = lambda p: smin(loft(p, JAW, 2.15), ell(p, (0, .034, -.014), (.0775, .088, .097)), .05)
class HList(list):
    def append(self, q): super().append((q[0], q[1], TAG))
H = HList(); TAG = 'head'
fv, ft, fn = mesh(lambda p: smin(face(p), neck(p), .014), (-.1, -.2, -.125), (.1, .135, .115), .0019, max(26000, int(9000/FINE)))
k = (step(.02, .06, fv[:, 2])*step(-.115, -.10, fv[:, 1]))[:, None]; fn = fn*(1-.62*k)+grad(smooth, fv)*.62*k; fn /= length(fn)[:, None]
H.append(('skin', (fv, ft, fn)))
def flat(name, V, b, surf, also=None, gap=.0017):
    """a mark on the face, cut out like paper: its edge is the drawn curve itself, and it lies on the skin. (carving these out of a volume and thinning them is what used to chew their edges)"""
    from scipy.spatial import Delaunay
    def dense(P): P = np.asarray(P, np.float64); Q = np.roll(P, -1, 0); return np.concatenate([a+(c-a)*np.linspace(0, 1, max(1, int(np.ceil(np.hypot(*(c-a))/.0009))), endpoint=False)[:, None] for a, c in zip(P, Q)])
    P = dense(V); sd = lambda q: poly(q[:, 0].astype(np.float32), q[:, 1].astype(np.float32), np.asarray(V, np.float32)); ins = sd
    if also is not None: P2 = dense(also); s2 = lambda q: poly(q[:, 0].astype(np.float32), q[:, 1].astype(np.float32), np.asarray(also, np.float32)); P = np.concatenate([P[s2(P) < 1e-5], P2[sd(P2) < 1e-5]]); ins = lambda q: np.maximum(sd(q), s2(q))
    if len(P) < 3: return
    gx, gy = np.meshgrid(np.arange(P[:, 0].min(), P[:, 0].max(), gap), np.arange(P[:, 1].min(), P[:, 1].max(), gap)); g = np.stack([gx.ravel(), gy.ravel()], 1); g = g[ins(g) < -gap*.45] if len(g) else g; P = np.concatenate([P, g]); P = P[np.unique(np.round(P, 5), axis=0, return_index=True)[1]]
    T = Delaunay(P).simplices; T = T[ins(P[T].mean(1)) < 0]; a, c, d = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; ar = (c[:, 0]-a[:, 0])*(d[:, 1]-a[:, 1])-(c[:, 1]-a[:, 1])*(d[:, 0]-a[:, 0]); T = np.where((ar > 0)[:, None], T, T[:, ::-1])[np.abs(ar) > 1e-10]
    z = np.linspace(.120, .0, 320, dtype=np.float32); q = np.zeros((len(P), 320, 3), np.float32); q[..., :2] = P[:, None]; q[..., 2] = z; f = surf(q); k = np.clip(np.argmax(f < 0, 1), 1, 319); r = np.arange(len(P)); f0, f1 = f[r, k-1], f[r, k]; Z = z[k-1]+(z[k]-z[k-1])*f0/np.maximum(f0-f1, 1e-9); W_ = np.stack([P[:, 0], P[:, 1], Z], 1).astype(np.float32); n = grad(surf, W_); n = n/np.maximum(length(n)[:, None], 1e-6)
    H.append((name, (W_+n*b, T.astype(np.int32), n.astype(np.float32))))
def decal(name, V, lo, hi, a, b, surf=face, tris=900, res=.0006, mir=False): flat(name, V, b*.72, surf)
soft = lambda p: face(p, False)
for s in (1, -1):
    TAG = 'eyeL' if s > 0 else 'eyeR'; m = lambda L: [(s*x, y) for x, y in L]; X = .0325
    eye = spline([(X-.0195, -.0055), (X-.013, .0035), (X-.002, .0085), (X+.010, .0082), (X+.0195, .0035), (X+.0165, -.003), (X+.007, -.0088), (X-.006, -.0098), (X-.0145, -.0085)], 8)
    decal('white', m(eye), .05, .09, -.002, .0019, soft)
    look = -.0022; ix = s*X+look; clip = m(eye)
    def disc(name, cx, cy, rx, ry, b, tr=500):
        a = np.linspace(0, 2*np.pi, 44, endpoint=False); flat(name, np.stack([cx+np.cos(a)*rx, cy+np.sin(a)*ry], 1), b*.76, soft, clip)
    disc('iris2', ix, .0, .0088, .0108, .0024); disc('iris', ix, -.0018, .0076, .0082, .0027); disc('pupil', ix, .0004, .0036, .0050, .0030, 300); disc('shine', ix-.0032, .0042, .0021, .0024, .0034, 200); disc('shine', ix+.003, -.0046, .0011, .0012, .0034, 120)
    TAG = 'lidL' if s > 0 else 'lidR'; lash = spline([(X-.0215, -.0075), (X-.0145, .0042), (X-.002, .0101), (X+.011, .0100), (X+.0205, .0052), (X+.0275, .0068), (X+.0215, .0010), (X+.0185, .0028), (X+.0095, .0068), (X-.002, .0070), (X-.0125, .0022)], 7); decal('lash', m(lash), .035, .095, -.001, .0040, soft, 900)
    TAG = 'head'; decal('lash', m(spline([(X-.003, -.0102), (X+.007, -.0096), (X+.0165, -.0038), (X+.007, -.0106)], 7)), .045, .09, -.001, .0027, soft, 400)
TAG = 'head'; mouth = spline([(-.0165, -0.0655), (-.008, -0.0683), (.002, -0.0679), (.012, -0.0648), (.0205, -0.0595), (.0125, -0.0661), (.002, -0.0696), (-.008, -0.0698)], 8); decal('lips', mouth, .05, .1, -.002, .0019, face, 700, .0005)
decal('lips', spline([(-.006, -0.0785), (.001, -0.0795), (.008, -0.0783), (.001, -0.0802)], 6), .05, .1, -.002, .0014, face, 200, .0004)
# ---- the moth mask: dark, heavy-browed, narrow-eyed, all points
E = lambda p: ell(p, (0, .004, -.022), (.101, .19, .1135))
def sharp(*runs):
    """an outline of gentle curves that meet in hard corners"""
    return np.concatenate([spline(r, 8, False)[:-1] for r in runs])
MK = sharp([(0, .003), (.014, .018), (.038, .031), (.062, .046), (.080, .064), (.0935, .090)], [(.0935, .090), (.0925, .060), (.086, .036), (.0815, .024)], [(.0815, .024), (.088, .018), (.0945, .016)], [(.0945, .016), (.086, .004), (.0785, -.010)], [(.0785, -.010), (.079, -.030), (.071, -.071)], [(.071, -.071), (.066, -.046), (.055, -.030)], [(.055, -.030), (.049, -.036), (.041, -.048)], [(.041, -.048), (.037, -.034), (.026, -.0235)], [(.026, -.0235), (.017, -.0215), (.0085, -.024)], [(.0085, -.024), (.004, -.020), (0, -.018)])
HOLE = sharp([(.0105, -.0095), (.024, -.0005), (.040, .0066), (.0635, .0145)], [(.0635, .0145), (.056, .0020), (.044, -.0062), (.028, -.0112), (.0105, -.0095)])
BROW = sharp([(0, .0035), (.014, .0175), (.038, .0300), (.062, .0445), (.086, .070)], [(.086, .070), (.079, .045), (.066, .0225)], [(.066, .0225), (.040, .0100), (.022, .0015), (.0085, -.0085)], [(.0085, -.0085), (.004, -.008), (0, -.006)])
full, brow = (np.concatenate([q, (q*[-1, 1])[::-1]]) for q in (MK, BROW))
def mk(p, a, b, extra=None): x = np.abs(p[..., 0]); d = np.maximum(poly(p[..., 0], p[..., 1], full), -poly(x, p[..., 1], HOLE)); d = d if extra is None else extra(d, x, p[..., 1]); return np.where(p[..., 2] > -.02, np.maximum(np.maximum(a-E(p), E(p)-b), d), 1)
BX = ((-.102, -.076, -.02), (.102, .096, .108))
H.append(('mask', mesh(lambda p: mk(p, -.0008, .0032), *BX, .0011, 14000, normal=lambda p: mk(p, -.0008, .0032))))
# the brow is a thick plate that hangs over the eyes and throws them into shadow
def ridge(p): d = poly(p[..., 0], p[..., 1], brow); return np.where(p[..., 2] > -.02, np.maximum(np.maximum(.001-E(p), E(p)-.0034-.0062*step(0, -.0075, d)), d), 1)
H.append(('mask', mesh(ridge, *BX, .0010, 12000)))
H.append(('mask', mesh(lambda p: chain(p, [(0, .012, .0925), (0, -.012, .0965), (0, -.031, .1055), (0, -.041, .1085)], [.0072, .0066, .0050, .0008], .004), (-.012, -.046, .08), (.012, .024, .114), .0008, 2500)))
H.append(('trim', mesh(lambda p: mk(p, .0022, .0044, lambda d, x, y: np.maximum(np.abs(poly(x, y, full)+.0018)-.0012, -.002+0*x)), *BX, .0008, 12000)))
H.append(('trim2', mesh(lambda p: mk(p, .0022, .0046, lambda d, x, y: np.abs(poly(x, y, HOLE)-.0011)-.0010), (-.07, -.02, .03), (.07, .024, .105), .0007, 7000)))
# darkness around the eyes, behind the mask
H.append(('lash', mesh(lambda p: np.maximum(np.maximum(-.002-soft(p), soft(p)-.0009), poly(np.abs(p[..., 0]), p[..., 1], HOLE)-.004), (-.07, -.02, .02), (.07, .024, .1), .0008, 4000, normal=soft)))
# a second pair of eyes up on the wings, and claw marks down the cheeks
slit = lambda k, r: (lambda d, x, y: np.maximum(np.hypot(x-.0745-.012, (y-.040)+.012)-.0205*k, np.hypot(x-.0745+.012, (y-.040)-.012)-.0205*k)+r)
ex = lambda p, a, b, o: np.where(p[..., 2] > -.02, np.maximum(np.maximum(a-E(p), E(p)-b), o(0, np.abs(p[..., 0]), p[..., 1])), 1)
H.append(('trim2', mesh(lambda p: ex(p, .002, .0102, slit(1, 0)), (-.102, .015, -.02), (.102, .065, .08), .0007, 2500))); H.append(('lash', mesh(lambda p: ex(p, .002, .0107, slit(1, .0016)), (-.102, .015, -.02), (.102, .065, .08), .0007, 1500))); H.append(('gold', mesh(lambda p: ex(p, .002, .0112, lambda d, x, y: np.hypot(x-.0745, y-.040)-.0016), (-.102, .015, -.02), (.102, .065, .08), .0007, 500)))
claw = [[(.066, .006), (.071, -.014), (.0715, -.040)], [(.057, -.004), (.062, -.018), (.064, -.034)], [(.036, -.017), (.040, -.026), (.041, -.036)]]
def claws(d, x, y):
    o = np.full(x.shape, 1., np.float32)
    for v in claw:
        c = spline(v, 6, False); n = len(c)-1
        for i, (a, b) in enumerate(zip(c[:-1], c[1:])): e = b-a; t = np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e), 0, 1); o = np.minimum(o, np.hypot(x-a[0]-e[0]*t, y-a[1]-e[1]*t)-.0017*(1-(i+t)/n)-.0002)
    return np.maximum(o, d+.002)
H.append(('trim2', mesh(lambda p: mk(p, .002, .0042, claws), *BX, .0007, 5000)))
H.append(('gold', mesh(lambda p: smin(ell(p, (0, .0055, .1010), (.0034, .0100, .0035)), ell(p, (0, .013, .0985), (.0062, .0030, .004)), .003), (-.01, -.012, .088), (.01, .02, .108), .0007, 700)))
# feathered antennae, swept back over the hair
for s in (-1, 1):
    TAG = 'antR' if s < 0 else 'antL'; c = spline([(s*.007, .014, .091), (s*.026, .058, .108), (s*.058, .104, .094), (s*.092, .134, .048), (s*.122, .140, -.012)], 12, False); H.append(('gold', strand(c[::6], .0019, .0019, lambda q: np.array([0, 0, 1.]), 30, 6, lambda t: 1-.5*t)))
    for i in range(12, len(c)-1, 1):
        t = c[min(i+1, len(c)-1)]-c[i-1]; t /= np.linalg.norm(t); n = np.cross(t, [0, .3, 1]); n /= np.linalg.norm(n); L = .0165*np.sin(np.pi*min(1, (i-8)/(len(c)-6)))**.7
        for q in (-1, 1): e = c[i]+n*q*L+t*L*.75; H.append(('mint', strand([c[i], (c[i]+e)/2+t*.002, e], .0017, .0011, lambda z: np.array([0, 0, 1.]), 6, 5)))
# ---- hair
TAG = 'hair'
C = np.array([.0, .034, -.014]); Rr = np.array([.0775, .088, .097]); outw = lambda q: (q-C)/np.linalg.norm(q-C)
H.append(('hair', mesh(lambda p: np.maximum(ell(p, tuple(C), tuple(Rr+.007)), (.046-.76*(.082-p[..., 2]))-p[..., 1]), (-.1, -.11, -.13), (.1, .14, .1), .003, 5000)))
def lock(az0, az1, el0, el1, off, tip, w, th, n=4, bend=(0, 0, 0)):
    """a lock that follows the skull from the crown to the hairline, then leaves it by 'tip'"""
    pts = []
    for i in range(n): t = i/(n-1); a = np.radians(az0+(az1-az0)*t**1.3); e = np.radians(el0+(el1-el0)*t); d = np.array([np.sin(a)*np.cos(e), np.sin(e), np.cos(a)*np.cos(e)]); pts.append(C+d*(Rr+off*(1+.5*np.sin(np.pi*t))))
    q = pts[-1]; pts += [q+np.array(tip)*.5+np.array(bend), q+np.array(tip)]; H.append(('hair', strand(pts, w, th, outw, 22, 8)))
# back and sides, three layers from the bottom up
for lay, (el1, off, ln, w, cnt) in enumerate(((-44, .008, .075, .034, 9), (-22, .017, .082, .037, 9), (4, .026, .080, .038, 8))):
    for i in range(cnt):
        a = 74+(360-148)*(i+.5*(lay % 2)+.25)/cnt; j = rng.uniform(-1, 1, 5); r = np.radians(a); side = abs(np.cos(r)) < .5; e = el1+j[0]*7+(10 if side else 0); sw = 1 if a > 180 else -1
        tip = np.array([np.sin(r)*.030*(1+lay*.35)+sw*.010*j[4], -ln*(1+.3*j[1]), np.cos(r)*.030*(1+lay*.35)-(.022 if side else 0)]); lock(a+j[2]*10+sw*16, a, 76, e, off, tip, w*(1+.18*j[3]), .013, bend=(np.sin(r)*.012, .004, np.cos(r)*.012))
# crown sweep
for i in range(7): a = 100+160*(i+.5)/7; j = rng.uniform(-1, 1, 4); r = np.radians(a); lock(a*.3+126, a, 80, 26+6*j[0], .028, (np.sin(r)*.036, -.040+.014*j[1], np.cos(r)*.040), .036, .013, bend=(0, .010, 0))
# fringe, parted on his right and swept across
F = [(-34, -80, 22, (-.012, -.105, -.004), .024), (-30, -60, 26, (-.022, -.082, .004), .025), (-26, -40, 28, (-.020, -.066, .014), .024), (-20, -24, 30, (-.010, -.052, .020), .020), (-14, -4, 32, (.012, -.060, .020), .021), (-14, 14, 31, (.022, -.066, .017), .025), (-14, 32, 29, (.028, -.074, .010), .027), (-14, 52, 25, (.024, -.096, .002), .027), (-14, 72, 20, (.014, -.120, -.006), .025)]
for a0, a1, e, tip, w in [(-30, -50, 26, (-.010, -.060, .006), .026), (-22, -32, 28, (-.008, -.046, .012), .024), (-18, -14, 29, (-.004, -.040, .014), .022), (-14, 4, 29, (.004, -.044, .014), .022), (-14, 23, 28, (.012, -.050, .010), .024), (-14, 42, 26, (.012, -.062, .004), .026)]: lock(a0, a1, 78, e, .009, tip, w, .009, 5, bend=(0, .002, .004))
for k, (a0, a1, e, tip, w) in enumerate(F): lock(a0, a1, 78, e, .020+.0026*(k % 3), tip, w, .012, 5, bend=(tip[0]*.45, .006, .009))
for a0, a1, e, tip, w in [(-14, 16, 38, (.030, -.016, .020), .010), (-18, -20, 40, (-.022, -.012, .022), .009), (-14, 48, 36, (.040, -.022, .006), .011), (10, 120, 60, (.045, .012, -.02), .010), (-10, -120, 62, (-.042, .014, -.018), .010), (0, 175, 66, (.01, .02, -.05), .011)]: lock(a0, a1, 78, e, .029, tip, w, .006, 4, bend=(0, .008, 0))
# earring
TAG = 'ear'
H.append(('gold', mesh(lambda p: ell(p, (.081, -.048, -.008), (.0042, .0042, .0042)), (.072, -.056, -.016), (.09, -.04, 0), .001, 200))); H.append(('mint', mesh(lambda p: smin(ell(p, (.082, -.066, -.008), (.005, .012, .005)), ell(p, (.082, -.058, -.008), (.0035, .006, .0035)), .004), (.07, -.082, -.02), (.094, -.046, .004), .001, 400)))
TAG = 'auto'
for name, q, t in H: put(name, move(q, o=(0, 1.673, .004)), tag=t)
TAG = 'braid'
# the long thin tail of hair over his left shoulder, tied with a ribbon
tl = spline([(.040, 1.575, -.088), (.082, 1.565, -.035), (.112, 1.525, .050), (.106, 1.45, .118), (.104, 1.36, .137), (.098, 1.27, .140)], 14, False); fw = lambda c: np.array([.25, .15, 1.])
for k in range(3):
    ph = k*2*np.pi/3; pts = []
    for i in range(len(tl)): t = i/(len(tl)-1); a = t*2*np.pi*4.6+ph; g = .0095*(1-.35*t); sd = np.array([1, .05, 0]) if t > .35 else np.array([.8, .3, .4]); pts.append(tl[i]+sd*np.sin(a)*g+np.array([.2, 0, 1])*np.sin(2*a)*g*.42)
    put('hair', strand(pts, .0098, .0085, fw, len(pts)*3, 8, lambda s: 1-.35*s))
for dx, w in ((0, .010), (.008, .007), (-.008, .007)): put('hair', strand([(.098, 1.275, .14), (.097+dx, 1.235, .147), (.094+dx*2, 1.18, .146)], w, .007, fw, 14, 8, lambda s: (.6+1.1*s)*(1-s**3)+.01))
put('mint', mesh(lambda p: ell(p, (.098, 1.272, .140), (.0145, .009, .0135)), (.07, 1.25, .11), (.13, 1.29, .17), .0014, 700)); 
for s, e in ((1, (.130, 1.222, .148)), (-1, (.070, 1.226, .150))): put('mint', strand([(.098, 1.272, .150), ((.098+e[0])/2+s*.006, 1.256, .158), e], .008, .002, fw, 10, 6, lambda t: .5+.6*t))
TAG = 'crav'
# cravat and brooch
for dx, y1, w, z in ((-.012, 1.335, .021, .006), (.014, 1.318, .023, .010), (0, 1.36, .02, .015)):
    put('cravat', strand([(dx*.2, 1.478, .072+z), (dx*.6, 1.445, .096+z), (dx, 1.40, .110+z), (dx*1.4, y1, .118+z)], w, .008, lambda c: np.array([0, .2, 1.]), 20, 10, lambda s: (.45+.62*s**.7)*(1 if s < .84 else max(.02, (1-s)/.16))))
TAG = 'auto'
put('cravat', mesh(lambda p: smin(ell(p, (0, 1.495, .0), (.064, .036, .070)), ell(p, (0, 1.478, .074), (.024, .018, .016)), .014)+.002*np.sin(p[..., 1]*420), (-.08, 1.45, -.08), (.08, 1.54, .10), .0024, 4000))
put('gold', mesh(lambda p: np.maximum(ell(p, (0, 1.468, .104), (.0145, .017, .008)), -ell(p, (0, 1.468, .112), (.0105, .013, .006))), (-.02, 1.445, .092), (.02, 1.49, .12), .0011, 900)); put('gem', mesh(lambda p: ell(p, (0, 1.468, .107), (.0108, .0132, .0075)), (-.016, 1.45, .095), (.016, 1.487, .12), .0011, 600))
# moth buckle
bz = project(lambda p: torso(p, .010), 0, 1.0); W1 = spline([(0, .006), (.012, .016), (.034, .020), (.028, .004), (.022, -.004), (.020, -.020), (.008, -.012), (0, -.010)], 7); W1 = np.concatenate([W1[W1[:, 0] >= 0], (W1[W1[:, 0] >= 0]*[-1, 1])[::-1]])
put('gold', mesh(lambda p: smin(np.maximum(np.abs(p[..., 2]-bz-.002+p[..., 0]**2*6)-.0028, poly(p[..., 0], p[..., 1]-1.0, W1)), ell(p, (0, 1.0, bz+.004), (.0045, .013, .005)), .003), (-.04, .97, bz-.015), (.04, 1.03, bz+.015), .0012, 2500))
from rig import weights, BONES
W = {n: weights(OUT[n][0], [t for t, k in TAGS[n] for _ in range(k)], n, torso) for n in OUT}
np.savez_compressed(sys.argv[1] if len(sys.argv) > 1 else '/tmp/bl/vesper.npz', capegrid=CG, capeuv=CT, **{f'{n}__g': np.array([t for t, k in TAGS[n] for _ in range(k)]) for n in OUT}, **{f'{n}__{k}': v for n, q in OUT.items() for k, v in zip('vtnuji', tuple(q)+W[n])})
print('triangles', sum(len(q[1]) for q in OUT.values()), 'bones', len(BONES))
