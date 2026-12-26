"""The Snuffer, the shade Vesper fights: a jailer of lights. A candle-snuffer for a head, keys for claws, a birdcage for ribs with stolen moths inside, and a skirt of melted wax.  python shadow.py out.bin
built facing +z, its middle at the origin, about 2.9 tall"""
import sys, json, numpy as np
from sculpt import *
P = {}; ORDER = []
def part(n, parent, at): P[n] = dict(parent=parent, at=at, q=[]); ORDER.append(n)
def put(n, m, *qs):
    """m: 0 black shell, 1 tarnished brass, 2 burning light, 3 bone, 4 wax"""
    for q in qs: P[n]['q'].append((q[0], q[1], q[2], np.full(len(q[0]), m)))
Zf = lambda c: np.array([0, 0, 1.]); rng = np.random.default_rng(9); full = lambda s: 1-.0*s
mir = lambda q: (q[0]*np.float32([-1, 1, 1]), q[1][:, ::-1], q[2]*np.float32([-1, 1, 1]))
H = 1.12   # hip height
# ---- skirt: heavy wax that has run, set and run again
part('hips', None, (0, H, 0))
def skirt(p):
    y = p[..., 1]; t = np.clip((H+.06-y)/(H+.02), 0, 1); a = np.arctan2(p[..., 0], p[..., 2]); fold = np.cos(a*9+np.sin(y*5)*.7)*.030*t+np.cos(a*17+1)*.014*t
    R = .17+.16*t+.30*t**4+fold; r = np.sqrt((p[..., 0]/1.12)**2+(p[..., 2]+.05*t)**2); return np.maximum((r-R)*.75, np.maximum(y-H-.05, .0-y))
put('hips', 0, mesh(skirt, (-.9, -.01, -.85), (.9, H+.1, .85), .017, 9000))
for i in range(26):  # drips over the top
    a = 2*np.pi*i/26+rng.uniform(-.08, .08); L = rng.uniform(.16, .62); q = []
    for s in np.linspace(0, 1, 6): y = H+.05-L*s; t = np.clip((H+.06-y)/(H+.02), 0, 1); r = .19+.16*t+.30*t**4+.028; q.append((np.sin(a)*r*1.12, y, np.cos(a)*r-.05*t))
    put('hips', 4, strand(q, rng.uniform(.022, .036), .022, lambda c: np.array([c[0], .2, c[2]])/max(.01, np.hypot(c[0], c[2])), 14, 7, lambda s: .55+.6*s**3 if s < .93 else 1.15*(1-s)/.07+.05))
# a belt of padlocks on a chain
for i in range(30):
    a = 2*np.pi*i/30; c = np.array([np.sin(a)*.235*1.12, H-.055-.035*np.cos(a*3), np.cos(a)*.235]); tn = np.array([np.cos(a), 0, -np.sin(a)]); up = np.array([0, 1., 0]) if i % 2 else np.array([np.sin(a), 0, np.cos(a)]); ring = [tuple(c+tn*np.cos(b)*.030+up*np.sin(b)*.017) for b in np.linspace(0, 2*np.pi, 9)]; put('hips', 1, strand(ring, .0065, .0065, Zf, 16, 5, full))
for a, z in ((-38, 1.25), (6, .95), (47, 1.15), (150, 1.1)):
    r = np.radians(a); c = np.array([np.sin(r)*.30, H-.20, np.cos(r)*.27]); R = rot('y', a); lk = mesh(lambda p: smax(np.abs(p[..., 0])-.045*z, smax(np.abs(p[..., 1])-.040*z, np.abs(p[..., 2])-.017, .008), .012), (-.08, -.08, -.04), (.08, .08, .04), .006, 500); put('hips', 1, move((lk[0], lk[1], lk[2]), R, c)); put('hips', 0, move(strand([(-.028*z, .035*z, 0), (-.028*z, .075*z, 0), (0, .10*z, 0), (.028*z, .075*z, 0), (.028*z, .035*z, 0)], .008, .008, Zf, 14, 6, full), R, c)); put('hips', 2, move(mesh(lambda p: smin(np.hypot(p[..., 0], p[..., 1]-.008)-.010, np.maximum(np.abs(p[..., 0])-.005, np.abs(p[..., 1]+.012)-.014), .003)*1.+np.maximum(0, np.abs(p[..., 2]-.018)-.003)*4, (-.02, -.035, .01), (.02, .025, .026), .003, 150), R, c))
# ---- trunk: a bent spine carrying a birdcage
part('chest', 'hips', (0, H+.06, -.02)); cy, cz = H+.50, .05
put('chest', 0, chain_ := mesh(lambda p: chain(p, [(0, H, -.02), (0, H+.20, -.12), (0, H+.52, -.20), (0, H+.86, -.10), (0, H+.98, .10)], [.085, .062, .070, .085, .075], .04), (-.16, H-.12, -.36), (.16, H+1.12, .26), .010, 1600))
for i in range(9): t = i/8; y = H+.12+.78*t; z = -.115-.12*np.sin(np.pi*(t*.9+.08)); put('chest', 3, strand([(0, y+.02, z), (0, y+.01, z-.07), (0, y-.035, z-.13)], .030, .022, lambda c: np.array([1., 0, 0]), 8, 6))
ribs = lambda v: (.215*np.sin(np.pi*np.clip(v*.86+.10, 0, 1))**.62, cy-.34+.68*v)
for i in range(14):
    a = 2*np.pi*(i+.5)/14; put('chest', 1, strand([(np.sin(a)*ribs(v)[0]*1.05, ribs(v)[1], cz+np.cos(a)*ribs(v)[0]) for v in np.linspace(0, 1, 9)], .011, .011, Zf, 24, 6, full))
for v in (.0, .30, .66, 1.): r, y = ribs(v); put('chest', 1, strand([(np.sin(b)*r*1.05, y, cz+np.cos(b)*r) for b in np.linspace(0, 2*np.pi, 17)], .015 if v in (0, 1) else .010, .012, lambda c: np.array([0, 1., 0]), 32, 6, full))
put('chest', 0, mesh(lambda p: smax(ell(p, (0, cy-.36, cz), (.15, .05, .145)), p[..., 1]-cy+.335, .01), (-.18, cy-.43, cz-.17), (.18, cy-.31, cz+.17), .008, 700))
# hunched mantle: a torn black cape of wax over the shoulders
mant = lambda p: smin(ell(p, (0, H+.90, -.06), (.36, .15, .21)), ell(p, (0, H+.80, -.17), (.27, .22, .14)), .06)
put('chest', 0, mesh(mant, (-.42, H+.52, -.36), (.42, H+1.1, .2), .011, 3600))
for i in range(30):
    a = 2*np.pi*i/30+rng.uniform(-.06, .06); L = rng.uniform(.10, .34)*(1.3 if np.cos(a) < .2 else .62); r0 = np.array([np.sin(a)*.34, H+.90-.03*abs(np.sin(a)), -.06+np.cos(a)*.20]); o = np.array([np.sin(a), 0, np.cos(a)]); put('chest', 4, strand([r0+np.array([0, .05, 0])-o*.05, r0+o*.018, r0+o*.022-np.array([0, L*.55, 0]), r0+o*.012-np.array([0, L, 0])], rng.uniform(.026, .044), .024, lambda c, o=o: o, 14, 7, lambda s: .5+.55*s**2 if s < .93 else 1.05*(1-s)/.07+.04))
for x, z, h, w in ((-.24, -.04, .17, .034), (-.16, -.13, .27, .040), (.20, -.10, .22, .038), (.28, -.01, .12, .030), (.06, -.17, .15, .032)):  # dead candles on its back
    y = H+.97; put('chest', 4, mesh(lambda p: np.maximum(np.hypot(p[..., 0]-x, p[..., 2]-z)-w-.012*step(y+h*.3, y-.06, p[..., 1])-.004*np.sin(p[..., 1]*40), np.maximum(p[..., 1]-y-h, y-.10-p[..., 1])), (x-.07, y-.11, z-.07), (x+.07, y+h+.01, z+.07), .008, 500)); put('chest', 0, strand([(x, y+h-.01, z), (x+.004, y+h+.03, z), (x+.016, y+h+.045, z)], .005, .005, Zf, 6, 5, full))
# ---- head: the snuffer bell, tipped forward, a keyhole burning in it
hx, hy, hz = 0, H+1.02, .17; part('head', 'chest', (hx, hy, hz)); T = rot('x', 16); at = np.array([hx, hy, hz])
def bell(p):
    y = p[..., 1]; t = np.clip((.46-y)/.58, 0, 1); R = .030+.075*t+.085*t**2.2+.035*step(.86, 1., t); r = np.hypot(p[..., 0], p[..., 2]); return np.maximum(np.abs(r-R)*.85-.011, np.maximum(y-.47, -.125-y))
def key(p, g=0): x, y = p[..., 0], p[..., 1]; return np.minimum(np.hypot(x, y-.090)-.040, np.maximum(np.abs(x)-.016-.020*np.clip((.075-y)/.13, 0, 1), np.abs(y-.015)-.062))-g
fr = lambda p: p[..., 2] > 0
put('head', 1, move(mesh(lambda p: np.where(fr(p), np.maximum(bell(p), -key(p)), bell(p)), (-.25, -.14, -.25), (.25, .5, .25), .0085, 6500), T, at))
put('head', 2, move(mesh(lambda p: np.where(fr(p), np.maximum(np.maximum(np.hypot(p[..., 0], p[..., 2])-.135, .10-np.hypot(p[..., 0], p[..., 2])), key(p, .006)), 1), (-.07, -.07, 0), (.07, .16, .2), .0065, 700), T, at))
put('head', 0, move(mesh(lambda p: np.where(fr(p), np.maximum(np.abs(bell(p))-.007, np.abs(key(p)-.011)-.008), 1), (-.09, -.10, 0), (.09, .19, .24), .0060, 1200), T, at))
for y, r in ((-.105, .232), (.02, .140), (.30, .062)): put('head', 0, move(strand([(np.sin(b)*r, y, np.cos(b)*r) for b in np.linspace(0, 2*np.pi, 17)], .013, .010, lambda c: np.array([0, 1., 0]), 32, 6, full), T, at))
put('head', 1, move(strand([(0, .46, 0), (0, .53, -.02), (-.075, .60, -.02), (0, .69, -.02), (.075, .60, -.02), (0, .53, -.02)], .014, .014, Zf, 30, 7, full), T, at))
put('head', 0, move(mesh(lambda p: ell(p, (0, -.10, 0), (.165, .10, .165)), (-.18, -.21, -.18), (.18, .01, .18), .011, 700), T, at))
for i in range(11): a = 2*np.pi*i/11; L = rng.uniform(.07, .22); put('head', 4, move(strand([(np.sin(a)*.215, -.095, np.cos(a)*.215), (np.sin(a)*.222, -.11-L*.5, np.cos(a)*.222), (np.sin(a)*.215, -.11-L, np.cos(a)*.215)], .020, .018, lambda c: np.array([c[0], 0, c[2]+1e-3]), 10, 6, lambda s: .6+.5*s if s < .9 else 1.05*(1-s)/.1+.04), T, at))
# ---- arms: far too long, ending in rings of keys
def arm(s, L):
    A0 = (s*.30, H+.86, -.02); L1, L2 = .66, .70; part('u'+L, 'chest', A0); part('f'+L, 'u'+L, (A0[0], A0[1]-L1, A0[2])); part('h'+L, 'f'+L, (A0[0], A0[1]-L1-L2, A0[2])); o = np.float32(A0); m = lambda q, dy=0: ((q if s > 0 else mir(q))[0]+o+np.float32([0, dy, 0]), (q if s > 0 else mir(q))[1], (q if s > 0 else mir(q))[2])
    put('u'+L, 0, m(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -L1, 0), .052, .034), ell(p, (0, -.10, 0), (.085, .15, .080)), .04), (-.11, -L1-.05, -.11), (.11, .09, .11), .010, 1300)))
    for i in range(7): a = 2*np.pi*i/7; l = rng.uniform(.10, .26); put('u'+L, 4, m(strand([(np.sin(a)*.07, -.12, np.cos(a)*.07), (np.sin(a)*.082, -.16-l*.5, np.cos(a)*.08), (np.sin(a)*.074, -.17-l, np.cos(a)*.07)], .020, .016, lambda c: np.array([c[0], 0, c[2]+1e-3]), 10, 6, lambda t: .6+.5*t if t < .9 else 1.05*(1-t)/.1+.04)))
    put('f'+L, 3, m(mesh(lambda p: smin(ell(p, (0, 0, 0), (.046, .050, .046)), smin(cone(p, (.016, 0, 0), (.012, -L2, 0), .024, .020), cone(p, (-.018, 0, 0), (-.012, -L2, 0), .020, .016), .012), .02), (-.07, -L2-.04, -.07), (.07, .07, .07), .008, 1500), -L1))
    for y in (-.50, -.60): put('f'+L, 1, m(strand([(np.sin(b)*.050, y, np.cos(b)*.050) for b in np.linspace(0, 2*np.pi, 13)], .018, .010, lambda c: np.array([0, 1., 0]), 24, 6, full), -L1))
    d = -L1-L2; put('h'+L, 0, m(mesh(lambda p: smin(ell(p, (0, -.045, 0), (.060, .070, .038)), cone(p, (0, .02, 0), (0, -.03, 0), .026, .03), .02), (-.08, -.13, -.06), (.08, .06, .06), .007, 700), d))
    for x, l, sp in ((-.052, .27, -.22), (-.018, .34, -.06), (.018, .33, .07), (.052, .28, .22)):   # each finger is a key
        def kf(p, x=x, l=l, sp=sp):
            q = p-A(x, -.09, .0); c, sn = np.cos(sp), np.sin(sp); u = q[..., 0]*c+q[..., 1]*sn; v = -(-q[..., 0]*sn+q[..., 1]*c); z = q[..., 2]-.25*np.clip(v, 0, 1)**2*2.0; shaft = np.maximum(np.hypot(u, z)-.0105, np.maximum(-v, v-l)); bow = np.abs(np.hypot(u, v-.03)-.024)-.008; bow = np.maximum(bow, np.abs(z)-.010); bit = np.maximum(np.maximum(np.abs(u-.026)-.024, np.abs(z)-.008), np.maximum(l-.085-v, v-l+.008)); notch = np.maximum(np.abs(v-l+.045)-.010, .022-u); tip = cone(np.stack([u, v, z], -1), (0, l-.01, 0), (0, l+.05, 0), .0105, .002); return np.minimum(np.minimum(np.minimum(shaft, bow), np.maximum(bit, -notch)), tip)
        put('h'+L, 1, m(mesh(kf, (x-.14, -.09-l-.07, -.03), (x+.14, -.05, .10), .0062, 900), d))
for s, L in ((1, 'L'), (-1, 'R')): arm(s, L)
head = []; blob = b''; tot = 0
for n in ORDER:
    d = P[n]; o = 0; V, T, M, G = [], [], [], []
    for v, t, nn, m in d['q']: V.append(v); T.append(t+o); M.append(nn); G.append(m); o += len(v)
    v, t, nn, g = np.concatenate(V)-np.float32(d["at"]), np.concatenate(T), np.nan_to_num(np.concatenate(M)), np.concatenate(G); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/(hi-lo)*65535).astype(np.uint16); a = np.array(d['at'])-(np.array(P[d['parent']]['at']) if d['parent'] else 0)
    print(n, len(t)); blob += np.concatenate([q, g[:, None].astype(np.uint16)], 1).tobytes()+np.concatenate([np.round(np.clip(nn, -1, 1)*127).astype(np.int8), np.zeros((len(v), 1), np.int8)], 1).tobytes()+t.astype(np.uint32).tobytes(); head.append(dict(n=n, p=d['parent'], at=[round(float(x), 5) for x in a], lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t))); tot += len(t)
h = json.dumps(head).encode(); h += b' '*(-len(h) % 4); open(sys.argv[1], 'wb').write(len(h).to_bytes(4, 'little')+h+blob); print('shadow triangles', tot, 'bytes', len(blob))
