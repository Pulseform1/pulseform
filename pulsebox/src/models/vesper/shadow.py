"""The Snuffer, the shade Vesper fights: a jailer of lights. A skull that hides under a candle-snuffer, keys for claws, a birdcage for ribs with stolen moths inside, shoulders of run wax and a torn shroud.  python shadow.py out.bin
built facing +z on the floor, about 3.1 tall. every piece hangs from its own joint; the pieces named skirt and cape are cloth, swayed by the viewer"""
import sys, json, numpy as np
from sculpt import *
mesh_ = mesh
def mesh(f, lo, hi, res, tris=None, normal=None): return mesh_(f, lo, hi, res, int(tris*.64) if tris else tris, normal)
P = {}; ORDER = []
def part(n, parent, at): P[n] = dict(parent=parent, at=at, q=[]); ORDER.append(n)
def put(n, m, *qs):
    """m: 0 black shell, 1 tarnished brass, 2 burning light, 3 bone, 4 wax, 5 shroud"""
    for q in qs: P[n]['q'].append((q[0], q[1], q[2], np.full(len(q[0]), m)))
Zf = lambda c: np.array([0, 0, 1.]); rng = np.random.default_rng(12); full = lambda s: 1-.0*s; ab = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
mir = lambda q: (q[0]*np.float32([-1, 1, 1]), q[1][:, ::-1], q[2]*np.float32([-1, 1, 1])); at_ = lambda q, o: (q[0]+np.float32(o), q[1], q[2])
def ringy(r0, y, z, w, th, n=20, sx=1.): return strand([(np.sin(b)*r0*sx, y, z+np.cos(b)*r0) for b in np.linspace(0, 2*np.pi, n+1)], w, th, lambda c: np.array([0, 1., 0]), n*2, 6, full)
def melt(base, runs, k=.045):
    """wax: a body with runs that melt into it, each ending in a heavy bead"""
    def f(p):
        d = base(p)
        for pts, r in runs: d = smin(d, chain(p, pts, [r*1.25]+[r*.82]*(len(pts)-2)+[r*1.12], .01), k)
        return d
    return f
H = 1.18
# ---------------------------------------------------------------- hips, belt, and locks on chains
part('hips', None, (0, H, 0))
runs = []; HR = lambda t: .150+.15*t+.10*t*t
for i in range(21):
    a = 2*np.pi*(i+.5)/21+rng.uniform(-.09, .09); L = rng.uniform(.22, .62)*(1.1 if i % 3 else .62); runs.append(([(np.sin(a)*HR(t*L/.6)*1.08, H+.02-L*t, np.cos(a)*HR(t*L/.6)*.96-.03*t) for t in (0, .35, .7, 1)], rng.uniform(.024, .040)))
def lap(p): t = np.clip((H+.06-p[..., 1])/.36, 0, 1.3); return np.maximum(np.sqrt((p[..., 0]/1.08)**2+((p[..., 2]+.03*t)/.96)**2)-HR(t*.6)-.018, np.maximum(p[..., 1]-H-.075, H-.17-.10*np.sin(np.arctan2(p[..., 0], p[..., 2])*4+1)-p[..., 1]))*.85
put('hips', 4, mesh(melt(lap, runs, .055), (-.52, H-.72, -.50), (.52, H+.16, .46), .0125, 12000))
put('hips', 0, mesh(lambda p: cone(p, (0, H-.25, -.02), (0, H+.12, -.03), .13, .11), (-.16, H-.42, -.18), (.16, H+.25, .14), .012, 500))
for i in range(26):
    a = 2*np.pi*i/26; c = np.array([np.sin(a)*.262*1.08, H-.035-.030*np.cos(a*3), np.cos(a)*.232-.01]); tn = np.array([np.cos(a), 0, -np.sin(a)]); up = np.array([0, 1., 0]) if i % 2 else np.array([np.sin(a), 0, np.cos(a)]); put('hips', 1, strand([tuple(c+tn*np.cos(b)*.037+up*np.sin(b)*.020) for b in np.linspace(0, 2*np.pi, 9)], .0085, .0085, Zf, 16, 5, full))
for k, (a, L, z) in enumerate(((-46, .20, 1.45), (10, .12, 1.15), (54, .28, 1.3), (128, .18, 1.2), (-128, .24, 1.2))):   # padlocks that swing
    r = np.radians(a); c = np.array([np.sin(r)*.30, H-.055, np.cos(r)*.262]); n = f'k{k}'; part(n, 'hips', tuple(c)); Rm = rot('y', a)
    for i in range(int(L/.045)): y = -.02-i*.045; e = np.array([1., 0, 0]) if i % 2 else np.array([0, 0, 1.]); put(n, 1, at_(strand([tuple(e*np.cos(b)*.013+np.array([0, y+np.sin(b)*.028, 0])) for b in np.linspace(0, 2*np.pi, 9)], .0065, .0065, lambda c: np.array([.3, 0, 1.]), 14, 5, full), c))
    o = np.array([0, -L-.10*z, 0]); body = mesh(lambda p: smax(np.abs(p[..., 0])-.052*z, smax(np.abs(p[..., 1])-.046*z, np.abs(p[..., 2])-.022*z, .012), .016), (-.1, -.09, -.05), (.1, .09, .05), .006, 700); put(n, 1, move(move(body, o=o), Rm, c)); put(n, 0, move(strand([(-.032*z, -L-.062*z, 0), (-.033*z, -L-.02*z, 0), (0, -L+.012*z, 0), (.033*z, -L-.02*z, 0), (.032*z, -L-.062*z, 0)], .010*z, .010*z, Zf, 16, 7, full), Rm, c))
    put(n, 2, move(move(mesh(lambda p: np.maximum(np.minimum(np.hypot(p[..., 0], p[..., 1]-.010)-.013, np.maximum(np.abs(p[..., 0])-.006, np.abs(p[..., 1]+.012)-.018)), np.abs(p[..., 2]-.022*z)-.004), (-.02, -.035, .01), (.02, .028, .045), .0035, 200), o=o), Rm, c))
# the shroud: long torn panels in two layers
part('skirt', 'hips', (0, H, 0)); N = 13
for lay in range(2):
    for i in range(N):
        a = 2*np.pi*(i+.5*lay)/N; L = (H-.03 if lay else .78)*(1+.05*np.sin(i*2.1+lay)); w = .155+.03*lay; G = []
        for u in np.linspace(-1, 1, 6):
            col = []
            for v in np.linspace(0, 1, 15): r = (.175-.025*lay)+.15*v**.9+.27*v**3; tear = 1-np.clip((v-.62)/.38, 0, 1)**1.8*(.95 if (i+lay) % 2 else .62); tw = w*(1+1.35*v)*tear; b = a+u*tw/(.15+r); rr = r+.022*(1-u*u)*(1-v*.3)+.018*np.sin(v*9+i); col.append((np.sin(b)*rr*1.1, H+.02-L*v+(.06*abs(u)*v), np.cos(b)*rr-.06*v*v))
            G.append(col)
        o, inn, rim = grid(G, thick=.010); put('skirt', 5, o, inn); put('skirt', 5 if lay else 0, rim)
# ---------------------------------------------------------------- waist, ribs that are a birdcage
part('waist', 'hips', (0, H+.06, -.04)); part('chest', 'waist', (0, H+.30, -.12)); cy, cz = H+.52, .085
put('waist', 0, mesh(lambda p: chain(p, [(0, H+.02, -.03), (0, H+.18, -.12), (0, H+.36, -.19)], [.088, .062, .066], .03), (-.12, H-.08, -.29), (.12, H+.46, .08), .010, 900))
put('chest', 0, mesh(lambda p: chain(p, [(0, H+.34, -.18), (0, H+.60, -.235), (0, H+.86, -.17), (0, H+.98, -.02)], [.066, .075, .095, .085], .03), (-.14, H+.24, -.35), (.14, H+1.1, .10), .010, 1300))
sp = spline([(0, H+.06, -.10), (0, H+.20, -.185), (0, H+.40, -.265), (0, H+.60, -.315), (0, H+.80, -.27)], 4, False)
for i, c in enumerate(sp[1:]): n = 'waist' if c[1] < H+.32 else 'chest'; s = .8+.5*np.sin(np.pi*i/len(sp)); put(n, 3, strand([(0, c[1]+.022, c[2]+.03), (0, c[1]+.012, c[2]-.045*s), (0, c[1]-.055*s, c[2]-.125*s)], .034*s, .026, lambda c: np.array([1., 0, 0]), 9, 7), mesh(lambda p: ell(p, (0, c[1], c[2]+.01), (.060*s, .024, .040)), (-.08, c[1]-.03, c[2]-.05), (.08, c[1]+.03, c[2]+.06), .008, 220))
rb = lambda v: (.245*np.sin(np.pi*np.clip(v*.84+.115, 0, 1))**.58, cy-.36+.72*v)
for i in range(15):
    a = 2*np.pi*(i+.5)/15; b = .020*np.sin(i*2.3); put('chest', 1, strand([(np.sin(a+b*np.sin(v*7))*rb(v)[0]*1.08, rb(v)[1], cz+np.cos(a+b*np.sin(v*7))*rb(v)[0]) for v in np.linspace(0, 1, 10)], .0125, .0125, Zf, 27, 7, full))
for v, w in ((0, .020), (.27, .012), (.50, .014), (.76, .012), (1., .020)): r, y = rb(v); put('chest', 1, ringy(r, y, cz, w, .014, 22, 1.08))
put('chest', 0, mesh(lambda p: smax(ell(p, (0, cy-.38, cz), (.175, .055, .165)), p[..., 1]-cy+.352, .012), (-.2, cy-.46, cz-.19), (.2, cy-.33, cz+.19), .008, 800))
# a little door, chained shut
for x in (-.075, .075): put('chest', 1, strand([(x, cy-.17, cz+.245), (x*1.02, cy, cz+.258), (x, cy+.17, cz+.245)], .015, .012, Zf, 12, 6, full))
for y in (-.17, .17): put('chest', 1, strand([(-.08, cy+y, cz+.243), (0, cy+y+(.03 if y > 0 else -.0), cz+.256), (.08, cy+y, cz+.243)], .015, .012, Zf, 12, 6, full))
put('chest', 1, mesh(lambda p: smax(np.hypot(p[..., 0]-.075, p[..., 1]-cy)-.042, np.abs(p[..., 2]-cz-.268)-.014, .008), (.02, cy-.06, cz+.24), (.13, cy+.06, cz+.30), .0055, 500)); put('chest', 2, mesh(lambda p: np.maximum(np.hypot(p[..., 0]-.075, p[..., 1]-cy)-.012, np.abs(p[..., 2]-cz-.284)-.004), (.05, cy-.02, cz+.27), (.10, cy+.02, cz+.295), .004, 90))
# ---------------------------------------------------------------- shoulders: a landslide of wax, with candles stood in it
CAN = [(-.36, H+1.02, -.06, .20, .044), (-.24, H+1.04, -.17, .33, .050), (-.12, H+1.02, -.24, .16, .040), (.09, H+1.03, -.25, .25, .046), (.22, H+1.05, -.15, .14, .042), (.33, H+1.03, -.10, .29, .048), (.43, H+.97, .0, .12, .036)]
runs = []
for i in range(30):
    a = 2*np.pi*i/30+rng.uniform(-.07, .07); fr = np.cos(a) > .35; L = rng.uniform(.10, .30) if fr else rng.uniform(.18, .52); e = np.array([np.sin(a)*(.40 if abs(np.sin(a)) > .6 else .36), H+.93-.05*abs(np.sin(a)), -.08+np.cos(a)*.185]); o = np.array([np.sin(a), 0, np.cos(a)]); runs.append(([tuple(e+np.array([0, .04, 0])-o*.03), tuple(e+o*.020-np.array([0, L*.45, 0])), tuple(e+o*.012-np.array([0, L, 0]))], rng.uniform(.024, .042)))
def slab(p):
    d = smin(ell(p, (0, H+.93, -.10), (.37, .13, .20)), ell(ab(p), (.355, H+.93, -.04), (.150, .125, .150)), .09); d = smin(d, ell(p, (0, H+.76, -.22), (.27, .26, .125)), .08)
    for x, y, z, h, w in CAN: d = smin(d, np.maximum(np.hypot(p[..., 0]-x, p[..., 2]-z)-w-.030*np.clip((y+.08-p[..., 1])/.10, 0, 1)**2, np.maximum(p[..., 1]-y-h, y-.1-p[..., 1])), .022)
    return d
put('chest', 4, mesh(melt(slab, runs, .04), (-.60, H+.30, -.46), (.60, H+1.42, .22), .0125, 21000))
for x, y, z, h, w in CAN: put('chest', 0, strand([(x, y+h-.015, z), (x+.004, y+h+.03, z), (x+.014, y+h+.05, z+.004)], .0065, .0065, Zf, 7, 5, full), mesh(lambda p: np.maximum(np.hypot(p[..., 0]-x, p[..., 2]-z)-w*.72, np.abs(p[..., 1]-y-h)-.004), (x-w, y+h-.01, z-w), (x+w, y+h+.01, z+w), .007, 120))
P['chest']['pts'] = [(x+.014, y+h+.05, z) for x, y, z, h, w in CAN]
# a ragged cape down its back
part('cape', 'chest', (0, H+.93, -.20))
for i in range(9):
    u0 = (i-4)/4; L = 1.42*(1-.16*abs(u0))*(1+.10*np.sin(i*2.7)); G = []
    for u in np.linspace(-1, 1, 5):
        col = []
        for v in np.linspace(0, 1, 15): a = (u0*1.02+u*.17*(1+.5*v)*(1-np.clip((v-.6)/.4, 0, 1)**1.7*(.96 if i % 2 else .6))); r = .30+.16*v+.10*v*v; col.append((np.sin(a)*r*1.12, H+.96-.05*abs(u0)-L*v+.05*abs(u)*v, -.10-np.cos(a)*r*.72-.05*np.sin(v*7+i)*v-.03*(i % 2)))
        G.append(col)
    o, inn, rim = grid(G, thick=.010); put('cape', 5, o, inn); put('cape', 0, rim)
# ---------------------------------------------------------------- neck and head
part('neck', 'chest', (0, H+.99, -.02)); part('head', 'neck', (0, H+1.10, .20)); hx = np.array([0, H+1.10, .20])
put('neck', 0, mesh(lambda p: chain(p, [(0, H+.95, -.06), (0, H+1.08, .04), (0, H+1.13, .18)], [.080, .060, .055], .02), (-.1, H+.85, -.16), (.1, H+1.22, .26), .009, 700))
for t in np.linspace(.1, .9, 5): c = np.array([0, H+1.0+.15*t**.7, -.05+.21*t]); put('neck', 3, strand([(0, c[1]+.05, c[2]+.01), (0, c[1]+.095, c[2]-.035), (0, c[1]+.10, c[2]-.085)], .024, .020, lambda c: np.array([1., 0, 0]), 8, 6))
E3 = np.array
def skull(p):
    q = p-hx.astype(np.float32); a = ab(q); d = smin(ell(q, (0, .055, .02), (.118, .130, .150)), loft(q, [(-.135, 0, .150, .045, .040), (-.09, 0, .135, .062, .060), (-.03, 0, .100, .082, .085), (.04, 0, .060, .100, .10)], 2.2), .04)
    d = smin(d, ell(a, (.078, -.020, .125), (.030, .020, .034)), .02); d = smax(d, -ell(a, (.045, .028, .185), (.034, .036, .050)), .012); d = smax(d, -chain(a, [(.004, -.040, .215), (.013, -.068, .210)], [.010, .014], .004), .008); d = smax(d, -ell(a, (.098, -.060, .085), (.030, .050, .060)), .02); return d
put('head', 3, mesh(skull, hx-E3([.15, .19, .16]), hx+E3([.15, .20, .24]), .0062, 7000)); put('head', 2, mesh(lambda p: ell(ab(p-hx.astype(np.float32)), (.045, .026, .152), (.019, .021, .014)), hx+E3([-.07, -.0, .13]), hx+E3([.07, .06, .175]), .005, 400))
teeth = lambda n, r, y, ln, par, sg: [put(par, 4, strand([hx+E3([np.sin(a)*r*.95, y, .125+np.cos(a)*r*.95]), hx+E3([np.sin(a)*r, y+sg*L*.5, .130+np.cos(a)*r]), hx+E3([np.sin(a)*r*.94, y+sg*L, .128+np.cos(a)*r*.96])], .0105, .010, lambda c: np.array([c[0], 0, c[2]-hx[2]-.1]), 8, 6, lambda s: 1-.62*s**1.5)) for a, L in zip(np.linspace(-1.25, 1.25, n), ln*(1+.35*np.sin(np.arange(n)*2.4)))]
teeth(11, .056, -.122, .058, 'head', -1)
part('jaw', 'head', tuple(hx+E3([0, -.045, .05])))
put('jaw', 3, mesh(lambda p: (lambda q, a: smax(smin(chain(a, [(.088, -.035, .045), (.078, -.150, .070), (.045, -.195, .150), (0, -.205, .185)], [.018, .022, .021, .024], .02), ell(q, (0, -.212, .172), (.030, .022, .024)), .015), -ell(q, (0, -.13, .10), (.052, .055, .070)), .01))(p-hx.astype(np.float32), ab(p-hx.astype(np.float32))), hx+E3([-.13, -.26, 0]), hx+E3([.13, 0, .24]), .0062, 2600)); teeth(9, .050, -.182, .050, 'jaw', 1)
# the bell. it hinges at the back, so it can lift off the skull like a visor
part('bell', 'head', tuple(hx+E3([0, .03, -.15]))); T = rot('x', 13); o = hx+E3([0, .085, .035])
def bell(p):
    y = p[..., 1]; t = np.clip((.52-y)/.66, 0, 1); R = .032+.060*t+.105*t**2.0+.050*step(.84, 1., t)+.004*np.sin(t*40)*step(.35, .5, t)*(1-step(.8, .86, t)); a = np.arctan2(p[..., 0], p[..., 2]); R = R*(1+.030*np.sin(a*2+y*9)*t-.05*np.exp(-((a-1.9)/.35)**2-((y-.08)/.07)**2)); return np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2])-R)*.85-.012, np.maximum(y-.53, -.14-y))
def key(p, g=0): x, y = p[..., 0], p[..., 1]; return np.minimum(np.hypot(x, y-.125)-.040, np.maximum(np.abs(x)-.016-.022*np.clip((.11-y)/.13, 0, 1), np.abs(y-.045)-.066))-g
fr = lambda p: p[..., 2] > 0
put('bell', 1, move(mesh(lambda p: np.where(fr(p), np.maximum(bell(p), -key(p)), bell(p)), (-.29, -.155, -.29), (.29, .55, .29), .0085, 9500), T, o)); put('bell', 0, move(mesh(lambda p: np.where(fr(p), np.maximum(np.abs(bell(p))-.007, np.abs(key(p)-.012)-.009), 1), (-.1, -.08, 0), (.1, .22, .25), .0060, 1500), T, o))
put('bell', 2, move(mesh(lambda p: np.where(fr(p), np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2])-.105)-.012, key(p, .010)), 1), (-.08, -.05, 0), (.08, .20, .2), .0065, 700), T, o))
for y, r, w in ((-.125, .262, .018), (.035, .166, .010), (.215, .100, .010), (.40, .062, .012)): put('bell', 0, move(ringy(r, y, 0, w, .012), T, o))
put('bell', 1, move(strand([(0, .51, 0), (0, .575, -.01), (-.075, .64, -.01), (-.05, .73, -.01), (.05, .73, -.01), (.075, .64, -.01), (0, .575, -.01)], .016, .016, Zf, 34, 8, full), T, o))
runs = [([(np.sin(a)*.100*(1+.55*t*t), .30-L*t, np.cos(a)*.100*(1+.55*t*t)) for t in (0, .5, 1)], r) for a, L, r in ((.55, .26, .022), (1.5, .36, .026), (2.4, .24, .020), (3.3, .38, .026), (4.3, .22, .022), (5.35, .33, .024))]; put('bell', 4, move(mesh(melt(lambda p: np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2])-.078)-.022, np.abs(p[..., 1]-.335)-.05), runs, .03), (-.24, -.12, -.24), (.24, .42, .24), .0085, 4500), T, o))
# ---------------------------------------------------------------- arms, and hands whose fingers are keys
def arm(s, L):
    A0 = np.array([s*.40, H+.91, -.03]); L1, L2 = .66, .70; part('u'+L, 'chest', tuple(A0)); part('f'+L, 'u'+L, tuple(A0-[0, L1, 0])); part('h'+L, 'f'+L, tuple(A0-[0, L1+L2, 0])); m = lambda q, dy=0: at_(q if s > 0 else mir(q), A0+[0, dy, 0])
    runs = [([(np.sin(a)*.062, -.06, np.cos(a)*.062), (np.sin(a)*.078, -.10-l*.5, np.cos(a)*.074), (np.sin(a)*.064, -.10-l, np.cos(a)*.060)], r) for a, l, r in ((0, .22, .020), (1.1, .34, .024), (2.0, .20, .019), (3.0, .30, .024), (4.1, .24, .020), (5.2, .38, .022))]
    put('u'+L, 0, m(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -L1, 0), .050, .034), ell(p, (0, -.22, .012), (.056, .17, .058)), .03), (-.1, -L1-.05, -.1), (.1, .08, .1), .009, 1100))); put('u'+L, 4, m(mesh(melt(lambda p: ell(p, (0, -.05, 0), (.095, .085, .090)), runs, .035), (-.13, -.55, -.13), (.13, .06, .13), .0095, 3600)))
    put('f'+L, 3, m(mesh(lambda p: smin(smin(ell(p, (0, .005, 0), (.050, .054, .050)), ell(p, (0, .02, -.052), (.026, .034, .034)), .02), smin(cone(p, (.020, 0, 0), (.014, -L2, 0), .024, .021), cone(p, (-.022, 0, .004), (-.014, -L2, 0), .021, .017), .010), .02), (-.08, -L2-.04, -.1), (.08, .08, .08), .0078, 1900), -L1))
    put('f'+L, 1, m(mesh(lambda p: np.maximum(np.maximum(np.abs(np.hypot(p[..., 0]/1.05, p[..., 2])-.056-.020*step(-.62, -.40, p[..., 1])-.018*step(-.42, -.36, p[..., 1]))-.007, np.maximum(p[..., 1]+.34-.05*np.cos(np.arctan2(p[..., 0], p[..., 2])*3), -.645-p[..., 1])), -np.where(p[..., 2] > 0, np.minimum(np.hypot(p[..., 0], p[..., 1]+.46)-.014, np.maximum(np.abs(p[..., 0])-.007, np.abs(p[..., 1]+.49)-.026)), 1)), (-.13, -.66, -.13), (.13, -.26, .13), .0072, 3000), -L1)); [put('f'+L, 0, m(ringy(r, y, 0, .013, .010, 16), -L1)) for y, r in ((-.635, .062), (-.545, .068))]
    d = -L1-L2; put('h'+L, 0, m(mesh(lambda p: smin(smin(cone(p, (0, .02, 0), (0, -.04, 0), .030, .034), ell(p, (0, -.085, .002), (.066, .066, .034)), .02), ell(p, (.045*s*0+.0, -.12, .004), (.070, .028, .028)), .015), (-.09, -.16, -.06), (.09, .06, .06), .0068, 1100), d)); put('h'+L, 3, *[m(mesh(lambda p: ell(p, (x, -.130, .012), (.017, .020, .020)), (x-.022, -.155, -.012), (x+.022, -.105, .036), .006, 160), d) for x in (-.054, -.018, .018, .054)])
    F = [(-.056, -.135, .30, -.20, 0), (-.019, -.142, .37, -.05, 0), (.019, -.142, .36, .07, 0), (.056, -.135, .30, .22, 0), (.066, -.055, .24, .75, 1)]
    for i, (x, y, l, sp, th) in enumerate(F):
        if th: x = -.066   # thumbs point inwards
        n = f'{L}{i}'; b = A0+[s*x, d+y, .004]; part(n, 'h'+L, tuple(b)); sg = -.8 if th else sp; Rz = rot('z', np.degrees(sg)); mm = lambda q: at_((move(q, Rz) if s > 0 else mir(move(q, Rz))), b)
        cz_ = lambda v: .10*np.clip(v, 0, 1)*1.2-.0+(-.55*np.clip(v-.10, 0, 1)**2)
        put(n, 3, mm(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -l*.40, cz_(l*.40)), .0165, .0125), ell(p, (0, -l*.42, cz_(l*.42)), (.017, .017, .017)), .01), (-.03, -l*.5, -.03), (.03, .03, .08), .0055, 420)))
        def kf(p, l=l):
            u, v, z = p[..., 0], -p[..., 1], p[..., 2]; z = z-cz_(v); sh = np.maximum(np.hypot(u, z)-.0115, np.maximum(l*.42-v, v-l)); bow = np.maximum(np.abs(np.hypot(u, v-l*.50)-.026)-.009, np.abs(z)-.011); bit = np.maximum(np.maximum(np.abs(u-.030)-.027, np.abs(z)-.0085), np.maximum(l-.095-v, v-l+.008)); no = np.minimum(np.maximum(np.abs(v-l+.052)-.010, .024-u), np.maximum(np.abs(v-l+.078)-.006, .036-u)); tip = cone(np.stack([u, v, z], -1), (0, l-.02, 0), (0, l+.075, 0), .0125, .0015); return np.minimum(np.minimum(np.minimum(sh, bow), np.maximum(bit, -no)), tip)
        put(n, 1, mm(mesh(kf, (-.05, -l-.085, -.06), (.07, -l*.36, .10), .0060, 900)))
for s, L in ((1, 'L'), (-1, 'R')): arm(s, L)
head = []; blob = b''; tot = 0
for n in ORDER:
    d = P[n]; o = 0; V, T, M, G = [], [], [], []
    for v, t, nn, m in d['q']: V.append(v); T.append(t+o); M.append(nn); G.append(m); o += len(v)
    v, t, nn, g = np.concatenate(V)-np.float32(d['at']), np.concatenate(T), np.nan_to_num(np.concatenate(M)), np.concatenate(G); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/(hi-lo)*65535).astype(np.uint16); a = np.array(d['at'])-(np.array(P[d['parent']]['at']) if d['parent'] else 0)
    blob += np.concatenate([q, g[:, None].astype(np.uint16)], 1).tobytes()+np.concatenate([np.round(np.clip(nn, -1, 1)*127).astype(np.int8), np.zeros((len(v), 1), np.int8)], 1).tobytes()+t.astype(np.uint32).tobytes(); head.append(dict(n=n, p=d['parent'], at=[round(float(x), 5) for x in a], lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t), **({'pts': [[round(float(c-w), 4) for c, w in zip(pt, d['at'])] for pt in d['pts']]} if 'pts' in d else {}))); tot += len(t)
h = json.dumps(head).encode(); h += b' '*(-len(h) % 4); open(sys.argv[1], 'wb').write(len(h).to_bytes(4, 'little')+h+blob); print('shadow', len(ORDER), 'pieces', tot, 'triangles', len(blob), 'bytes', {h['n']: h['nt'] for h in head if h['nt'] > 3000})
