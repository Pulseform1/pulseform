"""The rest of the crew: Tawny (owl), Harrow (wolf), Pip (bat). They share Vesper's skeleton, so every move fits, and his face as a starting point; body, face, hair, clothes and mask are their own.
No two may share an outline.   python crew.py tawny|harrow|pip out.npz"""
import sys, os
WHO, FILE = sys.argv[1], sys.argv[2]; os.environ.setdefault('DETAIL', '.20'); sys.argv = ['vesper.py', FILE]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vesper.py')).read().split('\n'); NS_ = globals()
def cut(a, b=None):
    """the lines of vesper.py from the one starting with a up to the one starting with b"""
    i = next(k for k, l in enumerate(src) if l.startswith(a)); j = next(k for k, l in enumerate(src) if k > i and l.startswith(b)) if b else len(src); return '\n'.join(src[i:j])
def run(code, *swap):
    for x, y in swap: assert x in code, x; code = code.replace(x, y)
    exec(compile(code, 'vesper.py', 'exec'), NS_)
run(cut('import sys', '# ---------------------------------------------------------------- legs and boots'))
rng = np.random.default_rng(dict(tawny=11, harrow=23, pip=35)[WHO]); T_, H_, P_ = WHO == 'tawny', WHO == 'harrow', WHO == 'pip'
Zf = lambda c: np.array([0, 0, 1.]); Yf = lambda c: np.array([0, 1., .2]); even = lambda s: 1; ab = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); W3 = np.array(WR)
# ---------------------------------------------------------------- the body itself
def shape(y, rows): return np.interp(y, [r[0] for r in rows], [r[1] for r in rows])
BW = dict(tawny=[(.90, 1.16), (.97, 1.17), (1.05, 1.08), (1.13, .96), (1.24, .93), (1.34, .92), (1.42, .90), (1.51, .92)], harrow=[(.90, 1.10), (1.05, 1.16), (1.24, 1.24), (1.42, 1.22), (1.47, 1.45), (1.51, 1.42)], pip=[(.90, .92), (1.2, .88), (1.42, .86), (1.51, .84)])[WHO]
BD = dict(tawny=1.0, harrow=1.17, pip=.90)[WHO]; TORSO = [(y, a, b, rx*float(shape(y, BW)), rz*BD) for y, a, b, rx, rz in TORSO]
if T_: torso0 = torso; torso = lambda p, o=0: smin(torso0(p, o), ell(ab(p), (.060, 1.305, .066), (.058+o, .060+o, .050+o)), .035)
if H_: torso0 = torso; torso = lambda p, o=0: smin(smin(torso0(p, o), ell(ab(p), (.074, 1.375, .072), (.080+o, .058+o, .044+o)), .03), chain(ab(p), [(.045, 1.535, -.020), (.165, 1.470, -.014)], [.052+o, .066+o], .03), .04)
base = cut('# ---------------------------------------------------------------- legs and boots', "put('trousers'"); run(base); boots_ = cut('def boot(', 'for k, a, yaw in ((KR, AR, -11)'); run(boots_)
def tube(a, b, r0, r1, thick=.004, lo=0, hi=1, wob=None):
    a, b = np.array(a, float), np.array(b, float); L = np.linalg.norm(b-a); ax = (b-a)/L
    def f(p):
        h = (p-A(*a))@A(*ax)/L; q = p-A(*a)-(h*L)[..., None]*A(*ax); r = length(q); R = r0+(r1-r0)*np.clip(h, 0, 1); R = R+(wob(h, np.arctan2(q[..., 0], q[..., 2]+1e-6)) if wob else 0); return np.maximum(np.abs(r-R)-thick, np.maximum((lo-h)*L, (h-hi)*L))
    return f
def box(a, b, m): a, b = np.array(a), np.array(b); return np.minimum(a, b)-m, np.maximum(a, b)+m
SIDES = ((HR, KR, AR, SR, ER, WR, -1), (HL, KL, AL, SL, EL, WL, 1))
def ruff(name, n, rows, ln, w, y0, dy, r0, dr, lift, drop, feather, front=.60, th=.006, jag=.25, zc=-.016, wide=1.45):
    for j in range(rows):
        for i in range(n):
            a = 2*np.pi*(i+.5*(j % 2))/n; c, s = np.cos(a), np.sin(a)
            if c > front: continue
            L = ln*(1+jag*rng.uniform(-1, 1)); r = r0+dr*j; sh = wide if abs(s) > .5 else min(wide, 1.12); p0 = np.array([s*r*sh, y0-dy*j-.020*abs(s)**2, zc+c*r*.92]); o = np.array([s*1.1, lift, c]); o = o/np.linalg.norm(o)
            put(name, strand([p0, p0+o*L*.5+np.array([0, -L*drop*.2, 0]), p0+o*L*(1-.4*drop)+np.array([0, -L*drop, 0])], w*(1+.2*rng.uniform(-1, 1)), th, lambda q, o=o: o+np.array([0, .5, 0]), 9, 6, (lambda t: (.6+.5*np.sin(np.pi*min(1, t*1.05)))*(1-t**5)+.01) if feather else (lambda t: (1-t**1.5)*(.8+.3*t)+.01)))
run(cut('# ---------------------------------------------------------------- hands', "put('glove', G"), ('20000', '15000'))
def hands(name):
    for m, tag in ((1, 'handR'), (-1, 'handL')): put(name, G if m > 0 else (G[0]*np.float32([-1, 1, 1]), G[1][:, ::-1], G[2]*np.float32([-1, 1, 1])), tag=tag)
# ================================================================ TAWNY: everything about her is round
if T_:
    for h, k, a, s, e, w, sg in SIDES:   # soft shoes, mostly hidden
        a0 = np.array(a); put('boots', mesh(lambda p: np.maximum(smin(smin(cone(p, tuple(a0+(0, .10, 0)), tuple(a0), .046, .042), ell(p, (a[0]+sg*.012, .034, .040), (.050, .044, .112)), .03), ell(p, (a[0]+sg*.018, .030, .105), (.047, .036, .050)), .02), -p[..., 1]), a0-(.09, .11, .1), a0+(.1, .12, .22), .0034, 3000))
    SK = [(.085, 0, -.012, .315, .300), (.30, 0, -.012, .268, .250), (.55, 0, -.010, .224, .204), (.78, 0, -.006, .190, .162), (.93, 0, -.002, .166, .130), (1.04, 0, 0, .142, .108), (1.10, 0, 0, .128, .100)]
    R_ = np.array(SK)
    def fold_(a, y, g=0): k = [np.interp(y, R_[:, 0], R_[:, c]) for c in (2, 3, 4)]; t = float(step(1.06, .35, np.array(y))); w = 1+(.060*t)*np.cos(a*18)+.012*t*np.sin(a*5+1); return (np.sin(a)*(k[1]*w+g), y, k[0]+np.cos(a)*(k[2]*w+g))
    ys = np.concatenate([np.linspace(1.085, .90, 8), np.linspace(.84, .10, 14)]); aa = np.linspace(np.pi, -np.pi, 18*8+1)
    o, i, r = grid([[fold_(a, y) for y in ys] for a in aa], thick=.010); put('trousers', o, r, tag='skirt'); put('satin', i, tag='skirt')
    for y0, y1 in ((.128, .152), (.172, .180)): o, i, r = grid([[fold_(a, y, .0030) for y in (y1, y0)] for a in aa], thick=.002); put('trim', o, tag='skirt')
    # a big soft jumper with a rolled neck and sleeves like bells
    knit = lambda p: .0016*np.sin(p[..., 0]*210)*np.exp(-(p[..., 2] < -.4)) + .0030*np.sin(p[..., 1]*95)
    def jumper(p):
        d = torso(p, .017); y = p[..., 1]; d = smin(d, loft(p, [(1.00, 0, .002, .162, .126), (1.05, 0, .002, .176, .138), (1.12, 0, .002, .160, .128)], 2.1), .05); return np.maximum(np.maximum(d+.0026*np.cos(np.arctan2(p[..., 0], p[..., 2])*34), 1.005-y), y-1.505)
    put('vest', mesh(jumper, (-.25, .98, -.18), (.25, 1.52, .19), .0040, 17000))
    for h, k, a, s, e, w, sg in SIDES:
        e_, w_ = np.array(e), np.array(w); d_ = (w_-e_)/np.linalg.norm(w_-e_); put('vest', mesh(lambda p: smin(chain(p, [s, e], [.066, .056], .02), cone(p, e, tuple(e_+(w_-e_)*.30), .056, .058), .02), *box(s, e_+(w_-e_)*.3, .10), .0040, 6500))
        bell = tube(e_+(w_-e_)*.12, w_+d_*.030, .054, .122, .0045, 0, 1, lambda t, a: .012*np.clip(t, 0, 1)*np.cos(a*9)+.012*np.clip(t, 0, 1)**4); put('vest', mesh(bell, *box(e, w_+d_*.03, .16), .0042, 9000)); put('satin', mesh(lambda p: bell(p)-.0016 if False else np.maximum(tube(e_+(w_-e_)*.12, w_+d_*.030, .0475, .1150, .0030, .25, .985, lambda t, a: .012*np.clip(t, 0, 1)*np.cos(a*9)+.012*np.clip(t, 0, 1)**4)(p), -9), *box(e, w_+d_*.03, .16), .0044, 5000))
        put('trim', mesh(tube(e_+(w_-e_)*.12, w_+d_*.030, .0565, .1245, .0030, .93, 1.0, lambda t, a: .012*np.clip(t, 0, 1)*np.cos(a*9)+.012*np.clip(t, 0, 1)**4), *box(e, w_+d_*.03, .17), .0040, 3500))
    for y, r in ((1.505, .078), (1.535, .072), (1.562, .064)): put('vest', strand([(np.sin(b)*r*1.02, y+.006*np.cos(b), -.012+np.cos(b)*r) for b in np.linspace(np.pi-.12, 3*np.pi+.12, 25)], .019, .019, Yf, 48, 8, even))
    # a teal pinafore front, and the satchel she keeps everyone alive out of
    def bib(p): x, y = np.abs(p[..., 0]), p[..., 1]; return np.where(p[..., 2] > 0, np.maximum(np.abs(jumper(p)-.004)-.0045, np.maximum(x-.078-.030*step(1.25, 1.05, y)+.010*step(1.27, 1.31, y), np.maximum(y-1.315, 1.012-y))), 1)
    TAG = 'trunk'; put('coat', mesh(bib, (-.14, 1.0, 0), (.14, 1.33, .2), .0036, 6000)); put('trim', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(jumper(p)-.0085)-.0016, np.abs(np.hypot(p[..., 0]*1.0, (p[..., 1]-1.165)*1.15)-.030)-.0035), 1), (-.06, 1.10, 0), (.06, 1.22, .2), .0022, 1500))
    for s in (-1, 1): z = lambda y, x: project(lambda p: jumper(p)-.006, x, y, .02, .24); put('coat', strand([(s*.066, 1.305, z(1.305, s*.066)), (s*.074, 1.40, z(1.40, s*.074)+.002), (s*.084, 1.475, z(1.46, s*.084)-.004), (s*.088, 1.505, -.010), (s*.080, 1.44, -.112)], .017, .0045, lambda c: np.array([0, .4, 1.]) if c[2] > .02 else np.array([0, 1., -.4]), 26, 6, even)); put('gold', mesh(lambda p: ell(p, (s*.066, 1.300, z(1.30, s*.066)+.004), (.0125, .0125, .006)), (s*.066-.018, 1.28, .08), (s*.066+.018, 1.32, .20), .0018, 400))
    TAG = 'hips'; sx, sy, sz = -.215, .905, .055; rb = lambda p: smax(smax(np.abs(p[..., 0]-sx)-.040, np.abs(p[..., 1]-sy)-.075, .02), np.abs(p[..., 2]-sz)-.100, .03); put('strap', mesh(rb, (sx-.06, sy-.1, sz-.13), (sx+.06, sy+.1, sz+.13), .0044, 4000)); put('strap', mesh(lambda p: np.maximum(rb(p)-.007, sy+.004-p[..., 1]+.3*np.abs(p[..., 2]-sz)**1.0*.2), (sx-.07, sy-.03, sz-.14), (sx+.07, sy+.1, sz+.14), .0044, 3000))
    put('shirt', mesh(lambda p: np.maximum(np.minimum(np.maximum(np.abs(p[..., 1]-sy+.030)-.0075, np.abs(p[..., 2]-sz)-.024), np.maximum(np.abs(p[..., 2]-sz)-.0075, np.abs(p[..., 1]-sy+.030)-.024)), np.abs(p[..., 0]-sx+.044)-.005), (sx-.06, sy-.07, sz-.04), (sx-.03, sy+.01, sz+.04), .0026, 700)); TAG = 'auto'
    st = [(-.200, .985, .020), (-.150, 1.10, .145), (-.02, 1.27, .178), (.085, 1.41, .135), (.130, 1.495, .020), (.095, 1.44, -.106), (-.03, 1.25, -.128), (-.160, 1.06, -.098), (-.205, .985, .0)]; put('strap', strand(st, .0135, .0042, lambda c: np.array([c[0]*.6, .1, c[2]]), 60, 6, even))
    hands('skin'); TAG = 'trunk'; ruff('plum', 24, 4, .098, .023, 1.480, .030, .094, .022, .25, .75, True); ruff('cravat', 20, 1, .070, .018, 1.505, .02, .088, .02, .40, .60, True); TAG = 'auto'
# ================================================================ HARROW: a wall with arms
if H_:
    def cargo(p):
        d = None
        for h, k, a, s, e, w, sg in SIDES:
            h_ = (h[0]*1.08, h[1], h[2]); k_ = (k[0]*1.10, k[1], k[2]); q = chain(p, [h_, k_], [.090, .072], .03); q = smin(q, chain(p, [k_, (a[0]*1.06, .165, a[2])], [.072, .072], .02), .03); q = q+folds(p, k, a, .86, .22, .0150, 26, 1.0, sg)+folds(p, h, k, .92, .16, .0095, 24, 1.3)+folds(p, h, k, .10, .2, .006, 20, 1.6, 1); q = np.maximum(q, .0035-sg*p[..., 0]-.03*step(.76, .86, p[..., 1])); d = q if d is None else np.minimum(d, q)
        d = smin(d, loft(p, [(y, 0, z, rx*1.12, rz*1.14) for y, _, z, rx, rz in PEL]), .035); return np.maximum(np.maximum(d, p[..., 1]-1.02), .115-p[..., 1])
    put('trousers', mesh(cargo, (-.29, .10, -.20), (.29, 1.04, .23), .0044, 26000))
    for h, k, a, s, e, w, sg in SIDES:
        c = np.array([sg*.182, .690, .004]); pk = lambda p, g=0: smax(smax(np.abs((p[..., 0]-c[0]))-.024-g, np.abs(p[..., 1]-c[1])-.082-g*.4, .012), np.abs(p[..., 2]-c[2])-.066-g, .014); put('trousers', mesh(pk, c-(.05, .11, .1), c+(.05, .11, .1), .0044, 1800)); put('stripe', mesh(lambda p: np.maximum(pk(p, .005), np.abs(p[..., 1]-c[1]-.062)-.024), c-(.05, .0, .1), c+(.05, .11, .1), .0044, 1600)); put('gold', mesh(lambda p: ell(p, (c[0]+sg*.030, c[1]+.050, c[2]), (.006, .009, .009)), c+(-.045, .035, -.015), c+(.045, .065, .015), .002, 200))
        a0 = np.array(a); yaw = sg*11   # big boots, laced, on a thick sole
        bt = lambda p: np.maximum(np.minimum(boot(p, k, a, yaw)-.0125, 9), p[..., 1]-.245); put('boots', mesh(bt, a0-(.15, .11, .15), a0+(.17, .17, .29), .0040, 6500)); put('mint', mesh(lambda p: np.maximum(np.maximum(boot(p, k, a, yaw)-.0205, p[..., 1]-.036), -p[..., 1]), a0-(.15, .11, .15), a0+(.17, -.05, .30), .0036, 2600))
        top = np.array([a[0], .245, a[2]+.004]); put('boots', strand([top+np.array([np.sin(b)*.074, 0, np.cos(b)*.074]) for b in np.linspace(0, 2*np.pi, 21)], .017, .017, Yf, 40, 7, even))
        for i in range(4): y = .100+.030*i; z = project(lambda p: bt(p), a[0]+sg*.012, y, .0, .25)+.002; put('mint', strand([(a[0]+sg*.012-.024, y+.004, z-.007), (a[0]+sg*.012, y-.003, z+.003), (a[0]+sg*.012+.024, y+.004, z-.007)], .0042, .0036, Zf, 10, 6, even))
    put('belt', mesh(lambda p: np.maximum(np.abs(torso(p, .012))-.006, np.abs(p[..., 1]-1.0)-.022), (-.22, .96, -.17), (.22, 1.04, .17), .0034, 3000)); put('gold', mesh(lambda p: np.maximum(np.maximum(np.abs(p[..., 0])-.034, np.abs(p[..., 1]-1.0)-.024), np.abs(p[..., 2]-project(lambda q: torso(q, .018), 0, 1.0))-.006), (-.04, .97, .08), (.04, 1.03, .18), .0026, 500))
    def arm(p, s, e, w):   # deltoid, biceps, forearm
        s, e, w = map(np.array, (s, e, w)); f = lambda t: tuple(s+(e-s)*t); g = lambda t: tuple(e+(w-e)*t); d = chain(p, [tuple(s), f(.35), f(.72), tuple(e)], [.078, .070, .060, .047], .025); d = smin(d, ell(p, f(.10), (.082, .088, .080)), .02); d = smin(d, ell(p, tuple(np.array(f(.48))+(0, 0, .016)), (.052, .076, .054)), .02); return smin(d, chain(p, [tuple(e), g(.28), g(1.0)], [.050, .060, .036], .025), .02)
    for h, k, a, s, e, w, sg in SIDES:
        e_, w_ = np.array(e), np.array(w)
        put('cravat', mesh(lambda p: np.maximum(np.maximum(arm(p, s, e, w)-.0105-.0030*np.abs(np.sin((along(p, e, w)*24+np.arctan2(p[..., 2]-e[2], (p[..., 0]-e[0])*sg)*.5))), (.50-along(p, e, w))*.29), (along(p, e, w)-1.06)*.29), *box(e, w, .09), .0034, 9000))
    def top_(p):
        d = np.maximum(torso(p, .0075), -9)
        for h, k, a, s, e, w, sg in SIDES: d = smin(d, arm(p, s, e, w)-.0060+folds(p, s, e, .92, .2, .0075, 24, 1.5)+folds(p, e, w, .1, .2, .0065, 24, 1.4, 2), .03)
        return np.maximum(np.maximum(d, 1.0-p[..., 1]), np.maximum(p[..., 1]-1.515, np.maximum(along(p, ER, WR), along(p, EL, WL))-.97 if False else -9))
    put('shirt', mesh(top_, (-.60, .98, -.19), (.60, 1.53, .20), .0042, 30000))
    for y, r_ in ((1.512, .078), (1.534, .073), (1.554, .068)): put('shirt', strand([(np.sin(b)*r_, y+.005*np.cos(b), -.014+np.cos(b)*r_) for b in np.linspace(np.pi-.12, 3*np.pi+.12, 25)], .0145, .0145, Yf, 48, 7, even))
    hands('skin')   # taped knuckles
    f = A(*RD); t = A(0, 0, 1.); t = t-f*(t@f); t /= np.linalg.norm(t); wrap = mesh(lambda p: np.maximum(rh(p)-.0042-.0016*np.sin(((p-A(*WR))@f)*420), np.abs(((p-A(*WR))@f)-.046)-.036), W3-(.16, .21, .07), W3+(.05, .04, .11), .0028, 5000)
    for m, tag in ((1, 'handR'), (-1, 'handL')): put('cravat', wrap if m > 0 else (wrap[0]*np.float32([-1, 1, 1]), wrap[1][:, ::-1], wrap[2]*np.float32([-1, 1, 1])), tag=tag)
    # a quilted vest, thick as a mattress, never done up
    TAG = 'trunk'
    def vest_(p):
        y, x = p[..., 1], np.abs(p[..., 0]); q = np.abs(np.sin((y-1.02)*np.pi/.082))**.55; d = torso(p, .030+.026)-.0; d = d+.026*(1-q); d = np.maximum(d, -torso(p, .012)); d = smax(d, np.where(p[..., 2] > 0, .006+.062*step(1.34, 1.47, y)-x, -1), .010); d = smax(d, -(np.hypot(x-.300, y-1.405)-.122), .012); return np.maximum(smax(d, (y-1.552+.30*x)*.95, .022), 1.005-y)
    put('coat', mesh(vest_, (-.30, .98, -.24), (.30, 1.55, .24), .0046, 32000)); put('trim2', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.maximum(np.abs(torso(p, .046))-.012, np.abs(np.abs(p[..., 0])-.0125-.062*step(1.34, 1.47, p[..., 1]))-.0055), np.maximum(1.02-p[..., 1], p[..., 1]-1.46)), 1), (-.16, 1.0, 0), (.16, 1.48, .24), .0032, 4000))
    ruff('plum', 22, 3, .088, .036, 1.548, .020, .094, .012, .62, .34, False, .84, .024, .25, -.016, 1.16); ruff('cravat', 18, 2, .076, .032, 1.566, .016, .082, .012, .95, .18, False, .84, .022, .25, -.016, 1.12)
    # a chain he still wears, because now it is his
    TAG = 'crav'
    for i in range(17): u = i/16*2-1; c = np.array([u*.080, 1.470-.075*(1-u*u), .086+.052*(1-u*u)**.6]); b_ = np.linspace(0, 2*np.pi, 13); d1 = np.array([1., .15*u, 0]); d1 /= np.linalg.norm(d1); d2 = np.array([0, 1., 0]) if i % 2 else np.array([0, .2, 1.]); put('gold', strand([c+d1*np.cos(b)*.0125+d2*np.sin(b)*.0080 for b in b_], .0034, .0034, lambda q: np.array([.3, .2, 1.]), 20, 5, even))
    TAG = 'auto'
# ================================================================ PIP: mostly hoodie
if P_:
    for h, k, a, s, e, w, sg in SIDES:
        put('trousers', mesh(lambda p: np.maximum(smin(chain(p, [h, k], [.066, .046], .03), smin(chain(p, [k, a], [.046, .034], .02), ell(p, tuple(np.array(k)*.62+np.array(a)*.38+np.array([0, 0, -.014])), (.041, .10, .043)), .02), .02), p[..., 1]-.90), *box(h, a, .10), .0036, 7000))
        put('stripe', mesh(lambda p: np.maximum(np.abs(smin(chain(p, [h, k], [.066, .046], .03), smin(chain(p, [k, a], [.046, .034], .02), ell(p, tuple(np.array(k)*.62+np.array(a)*.38+np.array([0, 0, -.014])), (.041, .10, .043)), .02), .02)-.0015)-.0036, np.maximum(-np.sin((p[..., 1]-.40)*2*np.pi/.082)*.013, p[..., 1]-.86)), *box(h, a, .10), .0034, 12000))
        a0 = np.array(a); yaw = sg*11   # platform boots two sizes too big
        bt = lambda p: np.maximum(boot(p, k, a, yaw)-.0170, p[..., 1]-.200); put('boots', mesh(bt, a0-(.15, .11, .15), a0+(.17, .12, .30), .0040, 5500)); put('shirt', mesh(lambda p: np.maximum(np.maximum(boot(p, k, a, yaw)-.0250, p[..., 1]-.046), -p[..., 1]), a0-(.16, .11, .16), a0+(.18, -.04, .32), .0038, 2600))
        for y in (.215, .245): put('mint', strand([(a[0]+np.sin(b)*(.062+.003*np.sin(b*7)), y, a[2]+np.cos(b)*(.062+.003*np.sin(b*7))) for b in np.linspace(0, 2*np.pi, 29)], .013, .013, Yf, 56, 6, even))
        put('satin', mesh(lambda p: np.maximum(np.maximum(cone(p, h, (h[0]+sg*.012, .735, .004), .108, .112)+.005*np.cos(np.arctan2(p[..., 2], p[..., 0]-h[0])*10), .765-p[..., 1]), p[..., 1]-1.0), (min(sg*.0, sg*.23), .74, -.15), (max(sg*.0, sg*.23), 1.02, .15), .0042, 5000))
    HB = [(.93, 0, .0, .150, .122), (.955, 0, .0, .152, .124), (.985, 0, .002, .186, .154), (1.08, 0, .004, .196, .162), (1.22, 0, .004, .186, .152), (1.36, 0, -.002, .172, .134), (1.45, 0, -.012, .125, .100), (1.51, 0, -.014, .078, .074)]
    def hood_body(p):
        d = loft(p, HB, 2.15)
        for h, k, a, s, e, w, sg in SIDES: e_, w_ = np.array(e), np.array(w); d = smin(d, chain(p, [(s[0]*.80, s[1]-.012, s[2]), e], [.084, .078], .03), .05); d = smin(d, chain(p, [e, tuple(e_+(w_-e_)*.86)], [.080, .078], .03), .02); d = d+folds(p, e, w, .75, .25, .010, 24, 1.2)+folds(p, s, e, .9, .2, .008, 24, 1.5)
        return d
    put('coat', mesh(lambda p: np.maximum(hood_body(p), .962-p[..., 1]), (-.60, .93, -.20), (.60, 1.53, .20), .0046, 34000))
    put('coat', mesh(lambda p: np.maximum(np.maximum(np.abs(loft(p, HB, 2.15)-.002)-.007+.0025*np.cos(np.arctan2(p[..., 0], p[..., 2])*52), .925-p[..., 1]), p[..., 1]-.972), (-.20, .91, -.17), (.20, .99, .17), .0040, 4500))
    for h, k, a, s, e, w, sg in SIDES:   # cuffs that swallow the hands
        e_, w_ = np.array(e), np.array(w); d_ = (w_-e_)/np.linalg.norm(w_-e_); put('coat', mesh(tube(e_+(w_-e_)*.82, w_+d_*.095, .072, .052, .0062, 0, 1, lambda t, a: .0024*np.cos(a*24)), *box(e_+(w_-e_)*.8, w_+d_*.1, .09), .0036, 5000))
        for i in (.30, .52): put('trim2', mesh(tube(e_, w_, .0835, .0835, .0040, i, i+.12), *box(e, w, .10), .0044, 1600))
    # pouch, zip, drawstrings, and a grin across the front
    z0 = lambda x, y, g=0: project(lambda p: hood_body(p)-g, x, y, .02, .26)
    put('coat', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(hood_body(p)-.008)-.010, np.maximum(np.abs(p[..., 1]-1.055)-.055, np.abs(p[..., 0])-.105+.45*np.maximum(p[..., 1]-1.055, 0))), 1), (-.13, .98, 0), (.13, 1.13, .22), .0042, 3000))
    tooth = [(-.074+.0212*i, 1.262-.012*np.cos((i-3.5)*.42)) for i in range(8)]; grin = np.concatenate([[(x, y) for x, y in tooth], [(.074+.012, 1.292), (0, 1.268), (-.074-.012, 1.292)]])
    put('lash', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(hood_body(p)-.0008)-.0024, poly(p[..., 0], p[..., 1], spline([(-.092, 1.292), (-.05, 1.262), (0, 1.250), (.05, 1.262), (.092, 1.292), (.052, 1.234), (0, 1.212), (-.052, 1.234)], 8))), 1), (-.11, 1.19, 0), (.11, 1.31, .2), .0026, 3000))
    for i in range(7): x = -.063+.021*i; y = 1.2545+.55*x*x*4; put('shirt', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(hood_body(p)-.0022)-.0024, poly(p[..., 0], p[..., 1], [(x-.0095, y+.003), (x+.0095, y+.003), (x, y-.021)])), 1), (x-.014, y-.026, 0), (x+.014, y+.008, .2), .0018, 260))
    TAG = 'crav'
    for s in (-1, 1): put('shirt', strand([(s*.040, 1.470, z0(s*.04, 1.45)+.010), (s*.046, 1.40, z0(s*.046, 1.40, .006)), (s*.050, 1.325, z0(s*.05, 1.325, .006))], .0062, .0062, Zf, 16, 6, even), strand([(s*.050, 1.335, z0(s*.05, 1.33, .006)), (s*.051, 1.300, z0(s*.05, 1.30, .008))], .0105, .0105, Zf, 6, 6, even))
    TAG = 'chest'   # the umbrella, strapped across her back
    U0, U1 = np.array([-.20, 1.02, -.215]), np.array([.17, 1.60, -.190]); ud = (U1-U0)/np.linalg.norm(U1-U0); put('mask', mesh(lambda p: (lambda t: np.maximum(cone(p, tuple(U0), tuple(U0+(U1-U0)*.72), .008, .040)+.0065*np.cos(np.arctan2(((p-A(*U0))@A(ud[1], -ud[0], 0)), p[..., 2]+.2)*8)*np.clip(t, 0, 1), t-.735))(along(p, tuple(U0), tuple(U1))), *box(U0, U1, .07), .0040, 4500))
    put('gold', strand([U0-ud*.045, U0], .006, .006, Zf, 6, 6, lambda t: .3+.7*t), strand([U0+(U1-U0)*.70, U1, U1+ud*.05+np.array([.030, .004, 0]), U1+ud*.02+np.array([.066, -.030, 0])], .0092, .0092, Zf, 26, 7, even)); put('trim2', mesh(lambda p: np.maximum(np.abs(cone(p, tuple(U0), tuple(U0+(U1-U0)*.72), .008, .040)-.004)-.006, np.abs(along(p, tuple(U0), tuple(U1))-.42)-.018), *box(U0, U1, .07), .0036, 900)); TAG = 'auto'
    hands('skin')
# ---------------------------------------------------------------- capes (Harrow has none, but the cloth code wants a sheet)
CU, CV = (45, 15)
if T_: hem = lambda u: np.interp(abs(u), [0, .3, .6, .85, 1], [1.12, 1.10, 1.0, .78, .56])+.030*abs(np.sin(u*np.pi*5.5)); wide, spread, back = 104, 1.55, .24
if P_: hem = lambda u: np.interp(abs(u), [0, .5, .8, 1], [.50, .56, .58, .50])-.120*np.sin(np.pi*((u*2.5+.5) % 1))+.05; wide, spread, back = 96, 2.3, .16
if H_: hem = lambda u: .2; wide, spread, back = 80, .3, .05
def cape(u, v): a = np.radians(u*wide); L = hem(u)*v; t = v**.85; fan = 1+spread*t*(.75+.25*abs(u)); fold = np.cos(u*np.pi*7)*.032*t; return (np.sin(a)*(.200*fan+fold), max((1.492 if not P_ else 1.440)-.04*abs(u)**3-L*(1-.06*t), .012), -.030-(.045 if P_ else 0)-np.cos(a)*(.094+back*t+fold)-.016*(1-abs(u))-.04*t)
CG = np.array([[cape(u, v) for v in np.linspace(0, 1, CV)] for u in np.linspace(-1, 1, CU)], np.float32); CT = np.array([[(u*.5+.5, hem(u)*v/1.25) for v in np.linspace(0, 1, CV)] for u in np.linspace(-1, 1, CU)], np.float32)
c0 = np.array(WR); card = np.array([[c0+np.array([a, b, 0])*.01 for b in (0, 1)] for a in (0, 1)]); o, i, r = grid(card, np.zeros((4, 2), np.float32), .0004); put('card', o, tag='card')
# ================================================================ heads
head = cut('# ================================================================ head', '# ---- the moth mask')
EY = dict(tawny=(1.14, 1.20, .03), harrow=(.97, .66, .08), pip=(1.24, 1.42, .05))[WHO]
MOUTH = dict(tawny=[(-.0215, -.0622), (-.011, -.0655), (-.004, -.0645), (0, -.0655), (.004, -.0645), (.011, -.0655), (.0215, -.0622), (.012, -.0715), (0, -.0735), (-.012, -.0715)], harrow=[(-.0235, -.0672), (-.012, -.0668), (0, -.0672), (.012, -.0668), (.0245, -.0660), (.013, -.0690), (0, -.0696), (-.013, -.0692)],
    pip=[(-.0115, -.0622), (-.005, -.0655), (0, -.0640), (.005, -.0655), (.0115, -.0622), (.0065, -.0700), (0, -.0712), (-.0065, -.0700)])[WHO]
JAWS = dict(tawny=[(-.100, 0, .060, .013, .015), (-.0940, 0, .056, .027, .026), (-.082, 0, .048, .041, .036), (-.064, 0, .034, .0540, .048), (-.04, 0, .020, .0650, .062), (-.01, 0, .010, .0690, .071), (.025, 0, .004, .0720, .078), (.05, 0, 0, .072, .079)],
    harrow=[(-.114, 0, .060, .027, .019), (-.1080, 0, .057, .041, .029), (-.094, 0, .048, .0560, .040), (-.070, 0, .034, .0675, .052), (-.04, 0, .020, .0720, .065), (-.01, 0, .010, .0725, .072), (.025, 0, .004, .0735, .079), (.05, 0, 0, .074, .080)],
    pip=[(-.092, 0, .062, .009, .012), (-.0870, 0, .059, .021, .021), (-.076, 0, .050, .036, .034), (-.060, 0, .036, .0510, .048), (-.04, 0, .021, .0635, .062), (-.01, 0, .010, .0690, .071), (.025, 0, .004, .072, .078), (.05, 0, 0, .072, .079)])[WHO]
m0 = 'mouth = spline([(-.0165, -0.0655)'; i = head.index(m0); j = head.index('], 8)', i); head = head[:i]+f'mouth = spline({MOUTH}, 8)'+head[j+5:]
i = head.index('JAW = ['); j = head.index('\n', i); head = head[:i]+f'JAW = {JAWS}'+head[j:]
NOSE = dict(tawny=("[.0045, .0052, .0058], .004), .013); d = smin(d, ell(q, (.0075, -.0405, .0855), (.0055, .0045, .006)), .007)", "[.0050, .0062, .0078], .004), .013); d = smin(d, ell(q, (.0110, -.0400, .0850), (.0080, .0056, .0070)), .007)"),
    harrow=("[.0045, .0052, .0058], .004), .013)", "[.0066, .0076, .0082], .004), .013)"), pip=("(0, -.0365, .0965)], [.0045, .0052, .0058], .004), .013)", "(0, -.0345, .0925)], [.0036, .0040, .0048], .004), .012)"))[WHO]
LIPS = dict(tawny=("(0, -.0615, .0815), (.016, .0045, .0055)", "(0, -.0610, .0825), (.019, .0062, .0072)"), harrow=("(0, -.0945, .073), (.013, .010, .010)", "(0, -.1000, .068), (.024, .012, .011)"), pip=("(0, -.0945, .073), (.013, .010, .010)", "(0, -.0850, .073), (.010, .008, .009)"))[WHO]
run(head, ("m = lambda L: [(s*x, y) for x, y in L]; X = .0325", f"X = .0325; m = lambda L: [(s*(X+(x-X)*{EY[0]}), y*{EY[1]}+(x-X)*{EY[2]}) for x, y in L]"), ('look = -.0022', 'look = 0'), ('.0088, .0108, .0024', f'{.0088*min(EY[0],1.16)}, {.0108*EY[1]}, .0024'), ('.0076, .0082, .0027', f'{.0076*min(EY[0],1.16)}, {.0082*EY[1]}, .0027'), NOSE, LIPS, *([('(X+.0205, .0052), (X+.0275, .0068), (X+.0215, .0010)', '(X+.0198, .0050), (X+.0212, .0034), (X+.0206, .0014)'), ('(0, -.06, -.016), .052, .046)', '(0, -.055, -.016), .070, .064)')] if H_ else []))
kit = cut('E = lambda p: ell(p, (0, .004', 'MK = sharp('); run(kit)
def holes(rx, ry, cy, tilt, n=26): a = np.linspace(0, 2*np.pi, n, endpoint=False); return np.stack([.0335+np.cos(a)*rx, cy+np.sin(a)*ry+np.cos(a)*rx*tilt], 1)
def lines(L, w0):
    C = [spline(v, 5, False) for v in L]
    def f(x, y):
        o = np.full(x.shape, 1., np.float32)
        for c in C:
            for i, (a, b) in enumerate(zip(c[:-1], c[1:])): e = b-a; t = np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e), 0, 1); o = np.minimum(o, np.hypot(x-a[0]-e[0]*t, y-a[1]-e[1]*t)-w0*(1-.8*(i+t)/(len(c)-1)))
        return o
    return f
def on(p, a, b, d): return np.where(p[..., 2] > -.02, np.maximum(np.maximum(a-E(p), E(p)-b), d), 1)
def marks(name, L, w): f = lines(L, w); H.append((name, mesh(lambda p: on(p, .002, .0044, np.maximum(f(np.abs(p[..., 0]), p[..., 1]), poly(p[..., 0], p[..., 1], full)+.002)), *BX, .0009, 5000)))
def brows(L, w, name='lash'):
    c = spline(L, 9, False); t = np.linspace(0, 1, len(c)); d = np.gradient(c, axis=0); d /= np.hypot(d[:, 0], d[:, 1])[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1)*(w*np.minimum(1, .72+t*3)*(1-.86*t**1.7))[:, None]; V = np.concatenate([c+n, (c-n)[::-1]])
    for s in (1, -1): flat(name, V*[s, 1], .0026, soft)
def shell(name, pts, rs, inner=None, inw=.6, flat=.45):
    """a tall ear: a thin hollow leaf that opens forward"""
    for s in (-1, 1):
        q = [np.array([s*x, y, z]) for x, y, z in pts]; H.append((name, strand(q, max(rs), max(rs)*flat, lambda c: np.array([-s*.25, .05, -1.]), 18, 10, lambda t: np.interp(t, np.linspace(0, 1, len(rs)), np.array(rs)/max(rs))+.02)))
        if inner: q2 = [c+np.array([s*.0005, 0, max(rs)*flat*.62]) for c in q]; H.append((inner, strand([q2[0]*.9+q2[1]*.1]+q2[1:-1]+[q2[-1]*.8+q2[-2]*.2], max(rs)*inw, max(rs)*flat*.25, lambda c: np.array([s*.25, .0, 1.]), 16, 8, lambda t: np.interp(t, np.linspace(0, 1, len(rs)), np.array(rs)/max(rs))*(1-t**4)+.02)))
hair = cut("TAG = 'hair'", '# back and sides')
if T_:   # a pale heart of feathers round two great eyes, with a small hooked beak
    MK = sharp([(0, .030), (.016, .046), (.040, .058), (.066, .054), (.0900, .034), (.0990, .004), (.0930, -.026), (.0720, -.047), (.0450, -.053), (.0200, -.044)], [(.0200, -.044), (.009, -.036), (0, -.038)]); HOLE = holes(.0255, .0185, -.0005, .03); run(cut('full, brow =', '# the brow is a thick plate'), ('for q in (MK, BROW)', 'for q in (MK, MK)')); run(cut("H.append(('trim', mesh(lambda p: mk(p, .0022, .0044", '# a second pair of eyes'))
    H.append(('gold', mesh(lambda p: smin(chain(p, [(0, .014, .096), (0, -.002, .100), (0, -.020, .109), (0, -.034, .1105), (0, -.0430, .1040)], [.0040, .0070, .0086, .0058, .0010], .004), ell(p, (0, -.024, .100), (.010, .013, .010)), .006), (-.018, -.050, .078), (.018, .026, .124), .0009, 2600)))
    H.append(('trim2', mesh(lambda p: on(p, .002, .0066, np.abs(np.hypot((np.abs(p[..., 0])-.0335)/1.30, p[..., 1]+.0005)-.0262)-.0030), (-.10, -.05, 0), (.10, .05, .108), .0010, 4000)))
    marks('trim', [[(.0335+np.cos(a)*.0325*1.2, np.sin(a)*.0325), (.0335+np.cos(a+.10)*.050*1.2, np.sin(a+.10)*.050)] for a in np.linspace(0, 2*np.pi, 25)[:-1]], .0018)
    for s in (-1, 1):
        for i, (a, ln) in enumerate(((20, .040), (42, .048), (64, .044), (-4, .036))): r = np.radians(a); b = np.array([s*(.066+.024*np.cos(r)), .030+.030*np.sin(r), .058-.02*np.cos(r)]); H.append(('cravat' if i % 2 else 'trim2', strand([b, b+np.array([s*np.cos(r)*ln*.5, np.sin(r)*ln*.5, .004]), b+np.array([s*np.cos(r)*ln, np.sin(r)*ln, -.010])], .0100, .0028, Zf, 10, 6, lambda t: (.55+.6*np.sin(np.pi*min(1, t*1.05)))*(1-t**4)+.01)))
    H.append(('gem', mesh(lambda p: ell(p, (0, .034, .092), (.0060, .0100, .005)), (-.009, .020, .082), (.009, .048, .102), .0009, 300)))
    run(hair[:hair.index("H.append(('hair'")]); TAG = 'head'; q0 = lambda p: (p-A(0, .070, -.034))
    def afro(p):
        q = q0(p); r = length(q/A(.172, .160, .160)); b = .5*(np.sin(p[..., 0]*150+np.sin(p[..., 1]*90)*1.4)*np.sin(p[..., 1]*140+np.sin(p[..., 2]*95)*1.4)*np.sin(p[..., 2]*145+np.sin(p[..., 0]*85)*1.4)); d = (r-1)*.155-.0150*b; keep = smax(ell(p, (0, -.052, .100), (.088, .122, .092)), -9, .001); d = smax(d, -keep, .014); return smax(d, -.062-p[..., 1]+.5*np.maximum(p[..., 2], 0), .02)
    H.append(('hair', mesh(afro, (-.20, -.11, -.22), (.20, .25, .16), .0052, 42000)))
    for i, (x, y, z, r_) in enumerate(((-.150, .150, .040, 25), (-.128, .186, .020, 12))): b = np.array([x, y, z]); H.append(('trim2' if i else 'plum', strand([b, b+np.array([-.022, .060, -.010]), b+np.array([-.052, .124, -.040])], .017, .0036, Zf, 14, 6, lambda t: (.5+.65*np.sin(np.pi*min(1, t*1.05)))*(1-t**4)+.01)))
    TAG = 'ear'; run(cut("H.append(('gold', mesh(lambda p: ell(p, (.081, -.048", "TAG = 'auto'"))
if H_:   # a wolf's brow and cheeks over the eyes; the mouth is his own
    MK = sharp([(0, .038), (.018, .043), (.040, .050), (.062, .062)], [(.062, .062), (.076, .054), (.0890, .044)], [(.0890, .044), (.0860, .024), (.0960, .008)], [(.0960, .008), (.0860, .000), (.0900, -.020)], [(.0900, -.020), (.0780, -.018), (.0740, -.042)], [(.0740, -.042), (.0600, -.033), (.0430, -.038)], [(.0430, -.038), (.0300, -.032), (.0150, -.034), (0, -.032)])
    HOLE = sharp([(.0115, -.0100), (.024, .0035), (.042, .0105), (.0610, .0135)], [(.0610, .0135), (.056, -.0010), (.042, -.0095), (.025, -.0115), (.0115, -.0100)]); run(cut('full, brow =', '# the brow is a thick plate'), ('for q in (MK, BROW)', 'for q in (MK, MK)')); run(cut("H.append(('trim', mesh(lambda p: mk(p, .0022, .0044", '# a second pair of eyes'))
    H.append(('mask', mesh(lambda p: smin(chain(p, [(0, .030, .0880), (0, .008, .0940), (0, -.014, .1010), (0, -.029, .1055)], [.0090, .0100, .0092, .0066], .010), ell(p, (0, -.029, .1010), (.0120, .0062, .0100)), .006), (-.022, -.042, .070), (.022, .044, .118), .0011, 4000)))
    for s in (-1, 1): H.append(('mask', strand([(s*.010, .012, .0945), (s*.028, .0215, .0935), (s*.048, .0275, .0835), (s*.066, .0300, .0690)], .0068, .0052, Zf, 18, 7, lambda t: (.5+.7*np.sin(np.pi*min(1, t*1.1+.05)))*(1-t**5)+.02)))
    marks('trim2', [[(.030, .036), (.050, .044), (.068, .050)], [(.066, -.004), (.076, -.010), (.086, -.013)], [(.056, -.018), (.066, -.025), (.072, -.034)]], .0026)
    H.append(('lips', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(face(p)-.0006)-.0014, lines([[(.030, -.056), (.034, -.068), (.041, -.080)]], .0014)(p[..., 0], p[..., 1])), 1), (.022, -.088, .0), (.050, -.048, .1), .0008, 300)))
    run(hair[:hair.index("H.append(('hair'")]); H.append(('hair', mesh(lambda p: np.maximum(ell(p, tuple(C), tuple(Rr+.0065)), (.046-.80*(.080-p[..., 2]))-p[..., 1]), (-.1, -.11, -.13), (.1, .14, .1), .0032, 4000)))
    run(cut('def lock(', '# back and sides'))
    def sweep(phi, t0, t1, w, off, flick, name='hair', lift=.010, th=.011):   # combed from the brow, over the crown, down to the nape
        f = np.radians(phi); pts = []
        for i in range(6): t = i/5; q = np.radians(t0+(t1-t0)*t); g = f*(1-.38*t); d = np.array([np.sin(g), np.cos(g)*np.sin(q), np.cos(g)*np.cos(q)]); pts.append(C+d*(Rr+(off+lift*np.sin(np.pi*min(1, t*1.4)))*(1 if i else 0)-(0 if i else .004)))
        pts.append(pts[-1]+np.array(flick)); H.append((name, strand(pts, w, th, outw, 26, 8, lambda s: (.72+.36*min(1, s/.22))*(1-s**5)**.9+.01)))
    for phi in np.linspace(-74, 74, 13): sweep(phi, 24-abs(phi)*.12, 196, .0215, .012, (np.sin(np.radians(phi))*.010, -.026, .004), lift=.012)
    for phi in np.linspace(-56, 56, 9): j = rng.uniform(-1, 1, 3); sweep(phi+j[0]*2, 28-abs(phi)*.10, 180+j[1]*8, .0215, .020, (np.sin(np.radians(phi))*.014, -.032, -.004), lift=.020)
    for phi in np.linspace(-34, 34, 5): j = rng.uniform(-1, 1, 3); sweep(phi+j[0]*2, 31, 150+j[1]*10, .0215, .029, (np.sin(np.radians(phi))*.016, -.026, -.014), lift=.028)
    for phi, w in ((20, .0085), (29, .0062)): sweep(phi, 31, 158, w, .0385, (.008, -.028, -.012), 'trim2', .028, .007)
    for s in (-1, 1): sweep(s*84, 8, 170, .020, .008, (s*.004, -.026, .0)); lock(s*70, s*80, 22, -14, .005, (s*.002, -.040, .004), .012, .007, 5, bend=(s*.003, 0, .003))
    lock(-10, -22, 66, 32, .030, (-.014, -.046, .010), .0085, .006, 5, bend=(-.012, .004, .012))
    for i in range(5): u = (i-2)/2; H.append(('hair', strand([(u*.016, -.012, -.100), (u*.012, -.040, -.118), (u*.024, -.078, -.136), (u*.028, -.112-.010*(i % 2), -.128)], .0135, .0110, lambda c: np.array([0, 0, -1.]), 16, 7, lambda t: (.55+.6*np.sin(np.pi*min(1, t*1.1)))*(1-t**3)+.01)))
    H.append(('trim2', strand([(np.sin(b)*.0165, -.041+.006*np.cos(b), -.119+np.cos(b)*.0135) for b in np.linspace(0, 2*np.pi, 15)], .0055, .0045, Yf, 28, 6, even)))
    TAG = 'head'; shell('mask', [(.052, .090, .008), (.072, .130, .002), (.092, .174, -.012), (.100, .206, -.026)], [.028, .031, .018, .002], 'glove')
if P_:   # a white domino with bat's wings for brows, under a hood with ears
    MK = sharp([(0, .016), (.014, .026), (.028, .024)], [(.028, .024), (.048, .036), (.072, .042), (.0960, .036)], [(.0960, .036), (.0880, .014), (.0900, -.008)], [(.0900, -.008), (.0780, -.012), (.0720, -.034)], [(.0720, -.034), (.0600, -.028), (.0480, -.040)], [(.0480, -.040), (.0380, -.030), (.0220, -.032)], [(.0220, -.032), (.012, -.020), (0, -.024)]); HOLE = holes(.0265, .0200, .0005, .08); run(cut('full, brow =', '# the brow is a thick plate'), ('for q in (MK, BROW)', 'for q in (MK, MK)')); run(cut("H.append(('trim', mesh(lambda p: mk(p, .0022, .0044", '# a second pair of eyes'))
    marks('trim2', [[(.060, .020), (.074, .028), (.090, .032)], [(.062, -.012), (.072, -.004), (.084, .000)], [(.030, -.030), (.026, -.024), (.020, -.020)]], .0026)
    decal('white', [(.0040, -.0668), (.0085, -.0660), (.0068, -.0722)], .05, .1, -.002, .0026, face, 120, .0004)
    for s in (-1, 1):
        for x, y in ((.030, -.047), (.040, -.044), (.035, -.052)): H.append(('lips', mesh(lambda p: np.maximum(np.abs(face(p)-.0004)-.0010, np.hypot(p[..., 0]-s*x, p[..., 1]-y)-.0014), (s*x-.003, y-.003, .03), (s*x+.003, y+.003, .1), .0006, 60)))
    run(hair[:hair.index("H.append(('hair'")]); H.append(('hair', mesh(lambda p: np.maximum(ell(p, tuple(C), tuple(Rr+.007)), (.046-.76*(.082-p[..., 2]))-p[..., 1]), (-.1, -.11, -.13), (.1, .14, .1), .0036, 3000))); run(cut('def lock(', '# back and sides'))
    for a in (-66, -52, -38, -25, -12, 0): lock(a*.4, a, 78, 25-abs(a)*.08, .014, (np.sin(np.radians(a))*.004, -.050-(.030 if a < -30 else 0), .004), .021, .011, 5, bend=(np.sin(np.radians(a))*.004, 0, .012))
    for a, e, tip, w in ((12, 30, (.018, -.046, .012), .023), (26, 28, (.024, -.052, .008), .024), (42, 24, (.022, -.060, .002), .024), (58, 18, (.014, -.074, 0), .024)): lock(a*.2, a, 78, e, .018, tip, w, .012, 5, bend=(tip[0]*.5, .004, .010))
    for s in (-1, 1):
        for a, ln, w in ((50, .118, .021), (60, .140, .021)): lock(s*30, s*a, 74, 8, .009, (-s*.006, -ln, .016), w, .011, 5, bend=(s*.004, 0, .012))
    TAG = 'head'
    def hood(p):
        q = p-A(0, .030, -.026); d = ell(q, (0, 0, 0), (.130, .138, .146)); d = smin(d, ell(p, (0, .085, -.120), (.070, .070, .080)), .05); d = smin(d, cone(p, (0, -.10, -.045), (0, -.17, -.050), .108, .112), .04); return d
    def hoodie(p): d = np.maximum(np.abs(hood(p))-.0062, -.190-p[..., 1]); face_ = np.maximum(np.hypot(p[..., 0]/.092, (p[..., 1]+.004)/.122)-1, 0*p[..., 0]); return np.maximum(d, np.where(p[..., 2] > -.030, (1-np.hypot(p[..., 0]/.094, (p[..., 1]+.012)/.118))*.09, -1))
    H.append(('coat', mesh(hoodie, (-.16, -.20, -.24), (.16, .20, .15), .0040, 24000)))
    rimp = [(np.sin(b)*.0965, -.012+np.cos(b)*.1205, 0) for b in np.linspace(0, 2*np.pi, 41)]; rimz = lambda x, y: (lambda z: float(z[np.argmin(np.abs(hood(np.stack([np.full(300, x, np.float32), np.full(300, y, np.float32), z], -1))))]))(np.linspace(-.02, .16, 300, dtype=np.float32))
    rim_ = [np.array([x, y, rimz(x, y)]) for x, y, _ in rimp]; H.append(('coat', strand(rim_, .0115, .0115, lambda c: np.array([c[0], c[1], .02]), 80, 7, even)))
    for i in range(-4, 5):
        b = i*.215; x, y = np.sin(b)*.090, -.012+np.cos(b)*.114; z = rimz(np.sin(b)*.0965, -.012+np.cos(b)*.1205); H.append(('shirt', strand([(x*1.02, y+.004, z+.004), (x*.95, y-(.020 if abs(i) in (1, 2) else .014), z+.006)], .0092, .0040, Zf, 6, 6, lambda t: 1-.96*t)))
    for s in (-1, 1):   # button eyes, one of them cross-stitched
        c = np.array([s*.074, .112, .0]); c[2] = rimz(c[0], c[1]); n_ = np.array([float(hood(A(*(c+e))[None])[0]-hood(A(*(c-e))[None])[0]) for e in np.eye(3)*.004]); n_ /= np.linalg.norm(n_); c = c+n_*.0085; H.append(('trim2', mesh(lambda p: np.maximum(length(p-A(*c))-.0165, np.abs((p-A(*c))@A(*n_))-.0045), c-.02, c+.02, .0014, 700))); H.append(('lash', mesh(lambda p: np.maximum(length(p-A(*c))-.0068, np.abs((p-A(*c))@A(*n_))-.0062), c-.02, c+.02, .0012, 300)))
    shell('coat', [(.062, .108, -.030), (.120, .146, -.022), (.176, .186, -.030), (.226, .236, -.052)], [.052, .076, .046, .003], 'satin', .74, .20)
    for s in (-1, 1):
        for tx, ty in ((.210, .222), (.186, .150), (.150, .196)): H.append(('trim2', strand([(s*.086, .122, -.006), (s*(.086+tx)/2, (.122+ty)/2+.004, -.004), (s*tx, ty, -.030)], .0042, .0036, Zf, 10, 5, lambda t: 1-.5*t)))
TAG = 'auto'; HS = dict(tawny=1.03, harrow=1.0, pip=1.17)[WHO]
for name, q, t in H: v = np.array(q[0], np.float32).copy(); v[:, :2] *= HS; v[:, 2] = (v[:, 2]+.02)*HS-.02; put(name, move((v,)+tuple(q[1:]), o=(0, 1.673, .004)), tag=t)
run(cut('from rig import'))
