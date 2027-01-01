"""The Lantern Queen, the spirit Vesper calls: an insect empress in hinged armour. Every piece is rigid and hangs from its own joint.  python queen.py out.bin"""
import sys, json, numpy as np
from sculpt import *
P = {}; ORDER = []
def part(n, parent, at): P[n] = dict(parent=parent, at=at, q=[]); ORDER.append(n)
def put(n, m, *qs):
    """m: 0 dark shell, 1 gold, 2 burning light, 3 pale mask, 4 fur"""
    for q in qs: P[n]['q'].append((q[0], q[1], q[2], np.full(len(q[0]), m)))
ab = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); Zf = lambda c: np.array([0, 0, 1.]); full = lambda s: 1-.0*s
mir = lambda q: (q[0]*np.float32([-1, 1, 1]), q[1][:, ::-1], q[2]*np.float32([-1, 1, 1]))
# ---- waist and gown: overlapping plates, then long torn panels that the viewer sways
part('hips', None, (0, 0, 0))
for i, (y, rx, rz) in enumerate(((.02, .155, .125), (.095, .128, .108), (.165, .112, .098), (.23, .118, .102))):
    f = lambda p, y=y, rx=rx, rz=rz: np.maximum(np.abs(np.sqrt((p[..., 0]/rx)**2+(p[..., 2]/rz)**2)-1-(.035-(p[..., 1]-y))*1.6)*min(rx, rz)-.011, np.maximum(p[..., 1]-y-.036+np.abs(p[..., 0])*.12, y-.040-np.maximum(0, .06-np.abs(p[..., 0]))*.5-p[..., 1])); put('hips', 0, mesh(f, (-.2, y-.09, -.18), (.2, y+.06, .18), .006, 1500))
put('hips', 0, mesh(lambda p: cone(p, (0, .0, 0), (0, .3, 0), .10, .09), (-.12, -.12, -.12), (.12, .4, .12), .01, 500))
put('hips', 1, mesh(lambda p: np.maximum(np.abs(np.sqrt((p[..., 0]/.17)**2+(p[..., 2]/.14)**2)-1)*.14-.010, np.abs(p[..., 1]+.035+p[..., 2]*.25)-.013), (-.21, -.1, -.18), (.21, .03, .18), .005, 1500))
put('hips', 2, mesh(lambda p: ell(p, (0, -.078, .150), (.030, .046, .016)), (-.04, -.13, .12), (.04, -.02, .18), .004, 400)); put('hips', 1, mesh(lambda p: np.maximum(ell(p, (0, -.078, .145), (.042, .062, .018)), -ell(p, (0, -.078, .16), (.030, .046, .03))), (-.06, -.15, .11), (.06, -.0, .19), .004, 900))
part('gown', 'hips', (0, 0, 0)); rng = np.random.default_rng(4); N = 13
for lay in range(2):
    for i in range(N):
        a = 2*np.pi*(i+.5*lay)/N; L = (1.75 if lay else 1.35)*(1+.16*np.sin(i*2.4+lay))*(1-.12*np.cos(a)); w = .125+.02*lay; ca, sa = np.cos(a), np.sin(a); G = []
        for u in np.linspace(-1, 1, 5):
            col = []
            for v in np.linspace(0, 1, 15): r = (.135-.02*lay)+.20*v**.8+.10*v*v; tw = w*(1+1.1*v)*(1-np.clip((v-.55)/.45, 0, 1)**1.6*.97); b = a+u*tw/(.16+r); rr = r+.018*(1-u*u); col.append((np.sin(b)*rr*1.12, -.04-L*v-(.05*(1-abs(u)))*v, np.cos(b)*rr-.10*v*v))
            G.append(col)
        o, inn, rim = grid(G, thick=.010); put('gown', 0, o, inn); put('gown', 1 if lay == 0 else 0, rim)
# ---- chest
part('chest', 'hips', (0, .27, 0))
bust = lambda p: smin(loft(p, [(.24, 0, 0, .100, .088), (.34, 0, .004, .140, .112), (.46, 0, .004, .185, .130), (.58, 0, -.004, .195, .122), (.68, 0, -.012, .135, .095), (.75, 0, -.016, .055, .055)], 2.2), ell(ab(p), (.075, .47, .075), (.082, .088, .070)), .05)
put('chest', 0, mesh(bust, (-.24, .22, -.2), (.24, .78, .2), .0065, 4000))
for y, w, z in ((.40, .15, .118), (.345, .125, .108), (.295, .105, .096)):
    for s in (1, -1): put('chest', 1, strand([(s*.012, y+.004, z+.018), (s*w*.6, y+.012, z-.004), (s*w, y+.035, z*.35)], .010, .008, Zf, 14, 6))
put('chest', 2, mesh(lambda p: np.maximum(np.hypot(p[..., 0], p[..., 1]-.545)-.052, np.abs(p[..., 2]-.135)-.012), (-.07, .47, .11), (.07, .62, .16), .004, 900)); put('chest', 1, mesh(lambda p: np.maximum(np.abs(np.hypot(p[..., 0], p[..., 1]-.545)-.060)-.008, np.abs(p[..., 2]-.137)-.016), (-.08, .46, .11), (.08, .63, .165), .004, 1400))
for s in (1, -1):   # winged shoulder plates
    for k in range(3): f = lambda p, k=k: smax(np.abs(ell(p, (.215+.02*k, .66-.035*k, -.005), (.115-.008*k, .085, .105)))-.006, -(p[..., 1]-(.655-.045*k)+(p[..., 0]-.2)*.55), .01); m = mesh(f, (.06, .52, -.14), (.36, .78, .14), .0065, 1500); put('chest', 0 if k else 1, m if s > 0 else mir(m))
    put('chest', 1, strand([(s*.25, .70, .0), (s*.33, .80, -.02), (s*.36, .95, -.06)], .022, .016, Zf, 12, 8))
FULL = lambda t: 1; SPK = lambda t: (1-t**1.6)*(.85+.25*t)+.01; BZ = lambda x, y: float((lambda z: z[np.where(bust(np.stack([np.full(400, x, np.float32), np.full(400, y, np.float32), z], -1)) > 0)[0][0]])(np.linspace(.0, .3, 400, dtype=np.float32)))
for s in (1, -1):   # gold drawn over the armour: branches from the moon in her chest up to the shoulders and down to the waist
    for pts, w in (([(.058, .580), (.095, .612), (.130, .622), (.165, .600)], .0085), ([(.060, .530), (.110, .520), (.145, .475), (.140, .420)], .0085), ([(.040, .495), (.062, .450), (.055, .390), (.030, .330)], .0070), ([(.110, .520), (.135, .545), (.160, .545)], .0055)): put('chest', 1, strand([(s*x, y, BZ(x, y)+.004) for x, y in pts], w, .006, Zf, 16, 6, lambda t: .55+.6*np.sin(np.pi*min(1, t*1.05))))
    for x, y in ((.165, .600), (.140, .420), (.160, .545)): put('chest', 2, mesh(lambda p, x=x, y=y: ell(p, (s*x, y, BZ(x, y)+.004), (.0105, .0105, .006)), (s*x-.02, y-.02, BZ(x, y)-.015), (s*x+.02, y+.02, BZ(x, y)+.022), .004, 90))
    for k in range(4): b = np.array([s*(.176-.012*k), .56-.055*k, .015-.012*k]); put('chest', 4, strand([b, b+np.array([s*.050, -.030, -.03]), b+np.array([s*(.085-.008*k), -.105, -.07])], .020, .008, lambda c: np.array([s*1., .3, .4]), 8, 6, SPK))   # small wings under the arms
def over(p):  # a feather that would go through a shoulder plate lies on top of it instead
    p = np.array(p, float); d = 1-((abs(p[0])-.215)/.135)**2-((p[2]+.005)/.125)**2
    if d > 0: p[1] = max(p[1], .66+.098*np.sqrt(d)+.010)
    return p
for i in range(34):  # the ruff: thick fur round the neck, as moths have
    for lay in range(3):
        a = 2*np.pi*(i+lay/3)/34; c, s = np.cos(a), np.sin(a); j = rng.uniform(-1, 1, 3); r = .085+.028*lay; e = .115+.05*lay+.02*j[0]; put('chest', 4, strand([over(p) for p in ((s*r, .745-.02*lay, c*r*.9-.012), (s*(r+e*.6), .745-.03*lay+.045-.03*lay+.01*j[1], c*(r+e*.6)*.92-.012), (s*(r+e), .70-.045*lay+.015*j[2], c*(r+e)*.92-.012))], .019, .012, lambda q: np.array([0, 1., 0]), 4, 4))
# ---- head: a pale blank mask, a crown of thorns and a ring moon behind
part('head', 'chest', (0, .76, -.012)); hy = .93
put('head', 0, mesh(lambda p: smin(ell(p, (0, hy+.02, -.03), (.098, .125, .115)), cone(p, (0, .74, -.015), (0, .86, -.015), .04, .04), .03), (-.13, .7, -.17), (.13, 1.1, .11), .006, 2500))
face = lambda p: smin(loft(p, [(.775, 0, .055, .010, .014), (.81, 0, .045, .034, .034), (.86, 0, .030, .062, .054), (.92, 0, .018, .083, .070), (.985, 0, .008, .086, .074), (1.04, 0, -.005, .066, .062), (1.075, 0, -.016, .026, .034)], 2.0), chain(p, [(0, .97, .076), (0, .900, .094), (0, .855, .078)], [.008, .011, .007], .014), .034)
eye = spline([(.014, .905), (.034, .932), (.066, .957), (.083, .962), (.070, .925), (.046, .902), (.026, .896)], 8)
hole = lambda p, g=0: poly(np.abs(p[..., 0]), p[..., 1], eye)-g
put('head', 3, mesh(lambda p: np.where(p[..., 2] > -.0, np.maximum(np.maximum(np.abs(face(p)+.004)-.005, -hole(p)), -p[..., 2]+.012), 1), (-.11, .76, -.0), (.11, 1.09, .13), .0030, 7000, normal=face)); put('head', 0, mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(face(p)+.012)-.003, hole(p, .003)), 1), (-.1, .88, 0), (.1, .98, .12), .0040, 1500, normal=face)); put('head', 1, mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(face(p)-.0035)-.0030, np.abs(hole(p)-.003)-.0032), 1), (-.11, .87, 0), (.11, .99, .12), .0026, 3000, normal=face))
for a, L, w in ((0, .27, .020), (24, .21, .017), (-24, .21, .017), (50, .16, .014), (-50, .16, .014)): r = np.radians(a); d = np.array([np.sin(r), np.cos(r), 0]); b = np.array([0, 1.0, .02])+d*np.array([.075, .055, 0]); put('head', 1, strand([b, b+d*L*.5+np.array([0, 0, -.015]), b+d*L+np.array([0, 0, -.07])], w, .012, Zf, 12, 6))
put('head', 1, mesh(lambda p: np.maximum(np.maximum(np.hypot(p[..., 0], p[..., 1]-1.03)-.300, .262-np.hypot(p[..., 0], p[..., 1]-1.075)), np.abs(p[..., 2]+.115)-.009), (-.32, .70, -.14), (.32, 1.36, -.09), .0058, 2400))
for k in range(12): a = 2*np.pi*(k+.5)/12; put('head', 2, mesh(lambda p: ell(p, (np.sin(a)*.345, 1.03+np.cos(a)*.345, -.115), (.012, .012, .008)), (np.sin(a)*.345-.016, 1.03+np.cos(a)*.345-.016, -.128), (np.sin(a)*.345+.016, 1.03+np.cos(a)*.345+.016, -.102), .005, 120))
for s in (1, -1):   # feathered antennae
    c = spline([(s*.025, 1.05, .035), (s*.12, 1.22, .10), (s*.29, 1.40, .10), (s*.50, 1.50, .0), (s*.68, 1.47, -.14)], 12, False); put('head', 1, strand(c[::6], .008, .008, Zf, 30, 6, lambda t: 1-.6*t))
    for i in range(8, len(c)-1, 2): t = c[i+1]-c[i-1]; t /= np.linalg.norm(t); n = np.cross(t, [0, .3, 1]); n /= np.linalg.norm(n); L = .095*np.sin(np.pi*min(1, (i-5)/(len(c)-4)))**.7; [put('head', 4, strand([c[i], c[i]+n*q*L*.55+t*L*.3, c[i]+n*q*L+t*L*.8], .017, .004, Zf, 2, 3)) for q in (-1, 1)]
# ---- arms: upper pair long and armoured, lower pair slim. built pointing down from the joint
def arm(n, par, at, L1, L2, k, s):
    part('u'+n, par, at); part('f'+n, 'u'+n, (at[0], at[1]-L1, at[2])); part('h'+n, 'f'+n, (at[0], at[1]-L1-L2, at[2])); o = np.array(at); T = lambda q: (q[0]+np.float32(o), q[1], q[2]); m = lambda q: T(q if s > 0 else mir(q))
    put('u'+n, 0, m(mesh(lambda p: smin(cone(p, (0, 0, 0), (0, -L1*.85, 0), .050*k, .030*k), ell(p, (.006, -L1*.35, 0), (.058*k, L1*.30, .055*k)), .02), (-.09, -L1-.04, -.09), (.09, .08, .09), .0065, 1500)))
    put('f'+n, 1, m(mesh(lambda p: ell(p, (0, 0, 0), (.040*k, .040*k, .040*k)), (-.06, -.06, -.06), (.06, .06, .06), .007, 350)))
    put('f'+n, 0, m(mesh(lambda p: smin(cone(p, (0, -.03, 0), (0, -L2, 0), .036*k, .020*k), ell(p, (.004, -L2*.36, -.006), (.054*k, L2*.30, .050*k)), .02), (-.09, -L2-.04, -.09), (.09, .04, .09), .0065, 1500))); put('f'+n, 1, m(strand([(.045*k, -L2*.55, -.01), (.075*k, -L2*.25, -.03), (.12*k, .06, -.08)], .022*k, .012*k, lambda c: np.array([1., 0, 0]), 10, 6)))
    ring = lambda y, r, w: strand([(np.sin(b)*r, y, np.cos(b)*r) for b in np.linspace(0, 2*np.pi, 24)], w, .006*k, lambda c: np.array([c[0], 0, c[2]])/max(1e-6, float(np.hypot(c[0], c[2]))), 28, 6, FULL)
    put('u'+n, 1, m(ring(-L1*.16, .058*k, .010*k)), m(ring(-L1*.62, .049*k, .006*k)), m(ring(-L1*.68, .046*k, .006*k))); put('u'+n, 1, m(strand([(.046*k, -L1*.20, .030*k), (.052*k, -L1*.40, .034*k), (.034*k, -L1*.60, .030*k)], .0062*k, .006*k, lambda c: np.array([.7, 0, .7]), 10, 5, FULL)))
    put('f'+n, 1, m(ring(-L2*.86, .030*k, .015*k)), m(ring(-L2*.74, .035*k, .005*k)), *[m(strand([(q_*.018*k, -L2*.70, .036*k), (q_*.030*k, -L2*.42, .050*k), (0, -L2*.16, .046*k)], .0055*k, .005*k, Zf, 10, 5, FULL)) for q_ in (-1, 1)]); put('f'+n, 2, m(mesh(lambda p: ell(p, (0, -L2*.42, .046*k), (.010*k, .026*k, .010*k)), (-.02, -L2*.42-.04, .046*k-.02), (.02, -L2*.42+.04, .046*k+.02), .005, 120)))
    put('f'+n, 4, *[m(strand([(.020*k, -L2*(.12+.16*j), -.036*k), (.038*k, -L2*(.06+.15*j), -.085*k), (.050*k, L2*(.06-.13*j), -(.150-.025*j)*k)], .020*k, .007*k, lambda c: np.array([1., .3, 0]), 8, 6, SPK)) for j in range(4)])   # feathers along the forearm
    f = lambda p: smin(cone(p, (0, -.01, 0), (0, -.075*k, 0), .020*k, .030*k), ell(p, (0, -.065*k, 0), (.036*k, .045*k, .020*k)), .01); put('h'+n, 0, m(mesh(f, (-.06, -.14, -.06), (.06, .04, .06), .005, 700)))
    for x, l in ((-.026, .10), (-.009, .125), (.010, .12), (.027, .095)): put('h'+n, 3, m(strand([(x*k, -.09*k, 0), (x*1.25*k, -(.09+l*.5)*k, .022*k), (x*1.2*k, -(.09+l)*k, .058*k)], .011*k, .010*k, Zf, 10, 6)))
    put('h'+n, 3, m(strand([(-.03*k, -.04*k, .01*k), (-.055*k, -.085*k, .04*k), (-.045*k, -.125*k, .07*k)], .012*k, .011*k, Zf, 10, 6)))
for s, L in ((1, 'L'), (-1, 'R')): arm('1'+L, 'chest', (s*.235, .635, 0), .42, .43, 1.12, s); arm('2'+L, 'chest', (s*.175, .435, .03), .32, .33, .82, s)
# ---- the moon scythe: a staff with a crescent, and a lantern hung from its horn. staff runs along y, blade towards +z
part('scythe', 'hips', (0, 0, 0)); I = 0
def rod(y0, y1, r0, r1, n=12, k=12):  # a true round staff: cut out of a block it comes out wavy
    a = np.arange(k)/k*2*np.pi; c = np.stack([np.cos(a), 0*a, np.sin(a)], -1); v = np.concatenate([c*(r0+(r1-r0)*i/n)+[0, y0+(y1-y0)*i/n, 0] for i in range(n+1)]).astype(np.float32); t = np.array([f for i in range(n) for j in range(k) for A, B in [(i*k+j, i*k+(j+1) % k)] for f in ((A, A+k, B), (B, A+k, B+k))], np.int32); return v, t, np.tile(c, (n+1, 1)).astype(np.float32)
put('scythe', 0, rod(-1.25, 1.20, .018, .020))
put('scythe', 1, strand([(0, -1.22, 0), (0, -1.36, .0), (0, -1.55, .03)], .030, .014, lambda c: np.array([1., 0, 0]), 10, 8), *[mesh(lambda p, y=y: ell(p, (0, y, 0), (.034, .022, .034)), (-.04, y-.03, -.04), (.04, y+.03, .04), .006, 250) for y in (-1.18, -.45, .35, 1.0, 1.12)])
moon = lambda p, e=0: np.maximum(np.hypot(p[..., 2]-.30, p[..., 1]-1.02)-.62-e, .60-e-np.hypot(p[..., 2]-.42, p[..., 1]-.80))
put('scythe', 3, mesh(lambda p: np.maximum(moon(p), np.abs(p[..., 0])-.004-.014*step(0, -.08, moon(p))), (-.03, .3, -.4), (.03, 1.72, 1.02), .0085, 3000)); put('scythe', 1, mesh(lambda p: np.maximum(np.abs(np.hypot(p[..., 2]-.30, p[..., 1]-1.02)-.60)-.014, np.maximum(np.abs(p[..., 0])-.021, moon(p, .004))), (-.035, .3, -.4), (.035, 1.72, 1.02), .0085, 1800))
part('lamp', 'scythe', (0, 1.22, .80)); lx, ly, lz = 0, 1.22, .80
put('lamp', 1, strand([(0, ly, lz), (0, ly-.07, lz), (0, ly-.14, lz)], .006, .006, Zf, 8, 6, full), mesh(lambda p: smin(cone(p, (0, ly-.15, lz), (0, ly-.20, lz), .008, .055), ell(p, (0, ly-.40, lz), (.055, .016, .055)), .004), (-.08, ly-.45, lz-.08), (.08, ly-.12, lz+.08), .006, 900), *[strand([(np.sin(a)*.05, ly-.20, lz+np.cos(a)*.05), (np.sin(a)*.072, ly-.30, lz+np.cos(a)*.072), (np.sin(a)*.05, ly-.40, lz+np.cos(a)*.05)], .007, .007, Zf, 8, 5, full) for a in np.arange(6)*np.pi/3])
put('lamp', 2, mesh(lambda p: ell(p, (0, ly-.30, lz), (.045, .075, .045)), (-.06, ly-.40, lz-.06), (.06, ly-.20, lz+.06), .006, 500))
head = []; blob = b''; tot = 0
for n in ORDER:
    d = P[n]; o = 0; V, T, M, G = [], [], [], []
    for v, t, nn, m in d['q']: V.append(v); T.append(t+o); M.append(nn); G.append(m); o += len(v)
    v, t, nn, g = np.concatenate(V)-np.float32(d['at']), np.concatenate(T), np.concatenate(M), np.concatenate(G); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/(hi-lo)*65535).astype(np.uint16); a = np.array(d['at'])-(np.array(P[d['parent']]['at']) if d['parent'] else 0)
    print(n, len(t)); blob += np.concatenate([q, g[:, None].astype(np.uint16)], 1).tobytes()+np.concatenate([np.round(np.clip(nn, -1, 1)*127).astype(np.int8), np.zeros((len(v), 1), np.int8)], 1).tobytes()+t.astype(np.uint32).tobytes(); head.append(dict(n=n, p=d['parent'], at=[round(float(x), 5) for x in a], lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t))); tot += len(t)
h = json.dumps(head).encode(); h += b' '*(-len(h) % 4); open(sys.argv[1], 'wb').write(len(h).to_bytes(4, 'little')+h+blob); print('queen triangles', tot, 'bytes', len(blob))
