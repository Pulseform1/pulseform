"""The rest of the crew: Poppy, Harrow and Gus. They share Vesper's skeleton, so every move fits, and his face as a starting point; body, face, hair, clothes and mask are their own.
No two may share an outline.   python crew.py poppy|harrow|gus out.npz"""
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
rng = np.random.default_rng(dict(poppy=12, harrow=23, gus=36)[WHO]); X_, H_, G_ = WHO == 'poppy', WHO == 'harrow', WHO == 'gus'
Zf = lambda c: np.array([0, 0, 1.]); Yf = lambda c: np.array([0, 1., .2]); even = lambda s: 1; ab = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1); W3 = np.array(WR)
# ---------------------------------------------------------------- the body itself
def shape(y, rows): return np.interp(y, [r[0] for r in rows], [r[1] for r in rows])
BW = dict(poppy=[(.90, 1.04), (.97, 1.05), (1.05, .98), (1.13, .86), (1.24, .85), (1.34, .86), (1.42, .84), (1.51, .84)], harrow=[(.90, 1.10), (1.05, 1.16), (1.24, 1.24), (1.42, 1.22), (1.47, 1.45), (1.51, 1.42)], gus=[(.90, 1.12), (1.05, 1.18), (1.24, 1.08), (1.42, 1.02), (1.51, 1.02)])[WHO]
BD = dict(poppy=.94, harrow=1.17, gus=1.12)[WHO]; TORSO = [(y, a, b, rx*float(shape(y, BW)), rz*BD) for y, a, b, rx, rz in TORSO]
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
# ================================================================ POPPY: a dancer's tailcoat over a school skirt
def slim(p, h, k, a): return smin(chain(p, [h, k], [.068, .046], .03), smin(chain(p, [k, a], [.045, .032], .02), ell(p, tuple(np.array(k)*.62+np.array(a)*.38+np.array([0, 0, -.014])), (.040, .10, .042)), .02), .02)
def pleats(SK, n=22, y1=1.02, name='trousers', lines_=((.020, .026, 'trim'), (.070, .104, 'plum'), (.150, .156, 'trim'), (.200, .234, 'plum'), (.280, .286, 'trim'))):
    """a pleated skirt. SK: how wide it is at each height"""
    R_ = np.array(SK); y0 = R_[0, 0]
    def f(a, y, g=0): k = [np.interp(y, R_[:, 0], R_[:, c]) for c in (2, 3, 4)]; t = float(step(y1-.02, y0+.12, np.array(y))); saw = 2*((a*n/(2*np.pi)) % 1)-1; w = 1+.055*t*(1-2*abs(saw))+.02*t*np.sin(a*3+1); return (np.sin(a)*(k[1]*w+g), y+.012*t*np.sin(a*3+.6), k[0]+np.cos(a)*(k[2]*w+g))
    ys = np.linspace(y1, y0, 9); aa = np.linspace(np.pi, -np.pi, n*4+1); o, i, r = grid([[f(a, y) for y in ys] for a in aa], thick=.007); put(name, o, r, tag='skirt'); put('satin', i, tag='skirt')
    for d0, d1, nm in lines_: o, i, r = grid([[f(a, y, .0024) for y in (y0+d1, y0+d0)] for a in aa], thick=.0016); put(nm, o, tag='skirt')
    for q in range(n):   # and down the pleats, so that it is a plaid
        for da, wa, nm in ((.10, .020, 'trim'), (.62, .055, 'plum')): b = np.linspace(q+da+wa, q+da-wa, 3)*2*np.pi/n; o, i, r = grid([[f(a, y, .0030) for y in np.linspace(y1-.01, y0+.004, 9)] for a in b], thick=.0014); put(nm, o, tag='skirt')
if X_:
    for h, k, a, s, e, w, sg in SIDES:
        put('stripe', mesh(lambda p: np.maximum(slim(p, h, k, a), p[..., 1]-.95), *box(h, a, .10), .0036, 8000)); a0 = np.array(a); yaw = sg*11
        bt = lambda p: np.maximum(boot(p, k, a, yaw)-.0010, p[..., 1]-.425); put('boots', mesh(bt, a0-(.13, .11, .14), a0+(.15, .36, .26), .0040, 7000)); put('trim2', mesh(lambda p: np.maximum(boot(p, k, a, yaw)-.0060, np.abs(p[..., 1]-.412)-.016), a0-(.13, -.27, .14), a0+(.15, .36, .2), .0040, 1500))
        for y in (.17, .235, .30): c = np.array([a[0]+(k[0]-a[0])*(y-a[1])/(k[1]-a[1]), y, 0]); z = project(bt, c[0], y, .0, .2); put('gold', mesh(lambda p: ell(p, (c[0], y, z+.001), (.008, .008, .005)), (c[0]-.012, y-.012, z-.01), (c[0]+.012, y+.012, z+.01), .0018, 200))
    pleats([(.665, 0, -.006, .262, .236), (.80, 0, -.004, .212, .180), (.92, 0, -.002, .168, .132), (1.02, 0, 0, .124, .098)])
    def arm_(p, s, e, w, g=0): e_, w_ = np.array(e), np.array(w); return smin(chain(p, [(s[0]*.96, s[1]-.010, s[2]), e], [.060+g, .047+g], .02), chain(p, [e, tuple(e_+(w_-e_)*.90)], [.047+g, .041+g], .02), .02)+folds(p, s, e, .92, .2, .0055, 24, 1.5)+folds(p, e, w, .15, .2, .005, 24, 1.4, 2)
    LAP = lambda y: .010+.070*step(1.22, 1.46, y)+.075*step(1.12, .96, y)
    def jacket(p):   # buttoned once, at the waist
        x, y = np.abs(p[..., 0]), p[..., 1]; d = torso(p, .016); d = smin(d, loft(p, [(.955, 0, -.002, .150, .118), (1.03, 0, 0, .138, .108), (1.13, 0, .002, .112, .092)], 2.1), .04)
        for h, k, a, s, e, w, sg in SIDES: d = smin(d, arm_(p, s, e, w), .028)
        d = np.maximum(np.maximum(d, .960-y), y-1.505-np.maximum(x-.09, 0)); d = np.maximum(d, -torso(p, .004)); return smax(d, np.where(p[..., 2] > 0, LAP(y)-x, -1), .005)
    put('coat', mesh(jacket, (-.60, .93, -.19), (.60, 1.54, .20), .0040, 32000)); put('shirt', mesh(lambda p: np.maximum(np.maximum(torso(p, .008), 1.0-p[..., 1]), np.maximum(p[..., 1]-1.515, np.maximum(np.abs(p[..., 0])-.12, .0-p[..., 2]))), (-.14, .98, -.02), (.14, 1.53, .19), .0040, 5000))
    zj = lambda x, y, g=0: project(lambda p: torso(p, .016+g), x, y, .02, .24)
    for s in (-1, 1):   # lapels, and gold down both edges
        put('satin', strand([(s*.060, 1.512, -.070), (s*.088, 1.505, .006), (s*(LAP(1.44)+.018), 1.435, zj(s*.08, 1.435)+.006), (s*(LAP(1.33)+.020), 1.33, zj(s*.06, 1.33)+.006), (s*(LAP(1.22)+.006), 1.215, zj(s*.02, 1.215)+.004)], .025, .0060, lambda c: np.array([c[0]*2.5, .15, max(c[2], .02)*2+.1]), 26, 6, lambda t: (.6+.6*np.sin(np.pi*min(1, t*1.15)))*(1-t**6)+.02))
        put('trim', strand([(s*(LAP(y)+.001), y, zj(s*(LAP(y)+.004), y)+.001) for y in np.linspace(1.20, .965, 8)], .0036, .0036, Zf, 16, 5, even))
    for y in (1.165, 1.115): put('gold', mesh(lambda p: ell(p, (.026, y, zj(.026, y)+.004), (.0105, .0105, .006)), (.010, y-.016, .07), (.042, y+.016, .2), .0018, 350), mesh(lambda p: ell(p, (-.026, y, zj(-.026, y)+.004), (.0105, .0105, .006)), (-.042, y-.016, .07), (-.010, y+.016, .2), .0018, 350))
    for h, k, a, s, e, w, sg in SIDES: e_, w_ = np.array(e), np.array(w); put('satin', mesh(tube(e_+(w_-e_)*.74, e_+(w_-e_)*.93, .0475, .0540, .0045), *box(e, w, .10), .0036, 2400)); put('trim', mesh(tube(e_+(w_-e_)*.72, e_+(w_-e_)*.75, .0490, .0490, .0035), *box(e, w, .10), .0034, 900))
    TAG = 'crav'; z0 = zj(0, 1.45)+.022
    R20 = lambda s: rot('z', s*14)
    for s in (-1, 1):   # a big soft bow at the neck: two full loops with a crease in each, and two tails
        c = np.array([s*.039, 1.472, z0+.004]); lp = lambda p: (lambda q: ell(q, (0, 0, 0), (.040, .020, .012))+.0045*np.exp(-(q[..., 1]*90)**2)*np.clip(1-np.abs(q[..., 0])*16, 0, 1))((p-A(*c))@R20(s).T); put('satin', mesh(lp, c-(.06, .045, .03), c+(.06, .045, .03), .0028, 1800)); put('satin', strand([(s*.004, 1.458, z0), (s*.024, 1.405, z0+.012), (s*.036, 1.335, z0+.004)], .019, .0045, Zf, 14, 6, lambda t: .5+.7*t))
    put('gem', mesh(lambda p: ell(p, (0, 1.462, z0+.008), (.014, .014, .009)), (-.02, 1.44, z0-.01), (.02, 1.484, z0+.025), .002, 400)); TAG = 'auto'; hands('glove')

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
# ================================================================ GUS: a varsity jacket, knee pads, and the lid of a dustbin
if G_:
    def baggy(p):
        d = None
        for h, k, a, s, e, w, sg in SIDES: q = smin(chain(p, [(h[0]*1.05, h[1], h[2]), k], [.086, .070], .03), chain(p, [k, (a[0]*1.04, .15, a[2])], [.070, .066], .02), .03)+folds(p, k, a, .86, .22, .013, 26, 1.0, sg)+folds(p, h, k, .92, .16, .008, 24, 1.3)+folds(p, h, k, .10, .2, .006, 20, 1.6, 1); q = np.maximum(q, .0035-sg*p[..., 0]-.03*step(.76, .86, p[..., 1])); d = q if d is None else np.minimum(d, q)
        return np.maximum(np.maximum(smin(d, loft(p, [(y, 0, z, rx*1.12, rz*1.14) for y, _, z, rx, rz in PEL]), .035), p[..., 1]-1.02), .120-p[..., 1])
    put('trousers', mesh(baggy, (-.29, .10, -.20), (.29, 1.04, .23), .0044, 22000))
    for h, k, a, s, e, w, sg in SIDES:
        a0 = np.array(a); yaw = sg*11; bt = lambda p: np.maximum(boot(p, k, a, yaw)-.0150, p[..., 1]-.190); put('boots', mesh(bt, a0-(.15, .11, .15), a0+(.17, .11, .30), .0040, 5500)); put('shirt', mesh(lambda p: np.maximum(np.maximum(boot(p, k, a, yaw)-.0225, p[..., 1]-.040), -p[..., 1]), a0-(.16, .11, .16), a0+(.18, -.04, .32), .0038, 2600))
        for i in range(4): y = .078+.026*i; z = project(bt, a[0]+sg*.012, y, .0, .25)+.002; put('shirt', strand([(a[0]+sg*.012-.022, y+.004, z-.006), (a[0]+sg*.012, y-.003, z+.003), (a[0]+sg*.012+.022, y+.004, z-.006)], .0044, .0036, Zf, 10, 6, even))
        kc = np.array([k[0], k[1]-.004, k[2]+.062]); put('trim2', mesh(lambda p: smin(ell(p, (k[0], k[1]-.004, k[2]+.060), (.056, .076, .030)), ell(p, (k[0], k[1]-.004, k[2]+.084), (.036, .050, .016)), .008), kc-(.08, .10, .06), kc+(.08, .10, .06), .0034, 2200)); put('strap', *[mesh(tube(np.array(k)+(0, dy+.010, .002), np.array(k)+(0, dy-.010, .002), .080, .080, .0045), np.array(k)-(.1, .09, .1), np.array(k)+(.1, .09, .1), .0040, 900) for dy in (-.045, .045)])
    HB = [(.93, 0, .0, .166, .136), (.985, 0, .002, .186, .156), (1.08, 0, .006, .194, .166), (1.22, 0, .006, .190, .158), (1.36, 0, -.002, .180, .140), (1.45, 0, -.012, .130, .104), (1.51, 0, -.014, .080, .076)]
    gap = lambda y: .052+.030*step(1.30, 1.48, y)
    def body_(p): return smin(loft(p, HB, 2.2), torso(p, .024), .03)
    def varsity(p): x, y = np.abs(p[..., 0]), p[..., 1]; d = np.maximum(body_(p)+.004*np.cos(y*38)*step(1.25, 1.0, y), np.maximum(.965-y, y-1.515)); d = np.maximum(d, -(body_(p)+.012)); return smax(d, np.where(p[..., 2] > 0, gap(y)-x, -1), .006)
    put('coat', mesh(varsity, (-.24, .93, -.22), (.24, 1.54, .22), .0044, 24000))
    for h, k, a, s, e, w, sg in SIDES:   # pale sleeves, pushed up, with a striped cuff
        e_, w_ = np.array(e), np.array(w); end = e_+(w_-e_)*.52; slv = lambda p: smin(chain(p, [(s[0]*.86, s[1]-.014, s[2]), e], [.078, .068], .03), chain(p, [e, tuple(end)], [.068, .061], .02), .02)+folds(p, s, e, .92, .24, .009, 24, 1.5)+folds(p, e, w, .2, .3, .009, 24, 1.3, 2)
        put('satin', mesh(lambda p: np.maximum(np.maximum(slv(p), .150-np.abs(p[..., 0])-.25*(1.46-p[..., 1])), -(p-A(*s))@A(*((np.array(e)-np.array(s))/np.linalg.norm(np.array(e)-np.array(s))))-.030), *box(s, end, .11), .0044, 9000)); put('coat', mesh(tube(end-(w_-e_)*.06, end+(w_-e_)*.10, .064, .060, .0070, 0, 1, lambda t, a: .0022*np.cos(a*26)), *box(e, w, .10), .0036, 3200)); put('trim2', mesh(tube(end-(w_-e_)*.0, end+(w_-e_)*.04, .0690, .0685, .0040), *box(e, w, .10), .0040, 900))
        put('skin', mesh(lambda p: chain(p, [tuple(end-(w_-e_)*.1), w], [.044, .034], .02), *box(end, w, .07), .0036, 2600)); put('strap', mesh(tube(e_+(w_-e_)*.86, e_+(w_-e_)*.96, .0405, .0385, .0050), *box(e, w, .08), .0032, 900))
    put('coat', mesh(lambda p: np.maximum(np.maximum(np.abs(loft(p, HB, 2.2)-.002)-.007+.0025*np.cos(np.arctan2(p[..., 0], p[..., 2])*52), np.abs(p[..., 1]-.948)-.026), np.where(p[..., 2] > 0, .046-np.abs(p[..., 0]), -1)), (-.21, .91, -.18), (.21, .99, .19), .0040, 4500)); put('trim2', mesh(lambda p: np.maximum(np.maximum(np.abs(loft(p, HB, 2.2)-.007)-.0060, np.abs(p[..., 1]-.948)-.0065), np.where(p[..., 2] > 0, .046-np.abs(p[..., 0]), -1)), (-.21, .93, -.18), (.21, .965, .19), .0036, 1800))
    put('shirt', mesh(lambda p: np.maximum(np.maximum(smin(torso(p, .012), loft(p, [(.93, 0, .004, .150, .128), (1.10, 0, .010, .150, .132)], 2.2), .04)+folds(p, (0, 1.4, .1), (0, .95, .1), .9, .3, .006, 20, 1.2), .925-p[..., 1]), np.maximum(p[..., 1]-1.500, np.maximum(np.abs(p[..., 0])-.14+.09*step(1.38, 1.47, p[..., 1]), -.02-p[..., 2]))), (-.16, .91, -.04), (.16, 1.52, .20), .0042, 7000)); TAG = 'trunk'
    zb = lambda x, y, g=0: project(lambda p: body_(p)-g, x, y, .02, .26)
    for s in (-1, 1):   # collar up, a letter on one side, poppers down the front
        put('coat', strand([(s*.002, 1.528, -.092), (s*.050, 1.526, -.076), (s*.080, 1.516, -.026), (s*.088, 1.494, .030), (s*.086, 1.462, .076), (s*.080, 1.425, zb(s*.09, 1.42)+.002)], .0230, .0125, lambda c: np.array([c[0]*2.2, .5, c[2]+.12]), 26, 7, lambda t: 1-.45*t**3)); put('trim2', strand([(s*.002, 1.546, -.088), (s*.047, 1.544, -.072), (s*.074, 1.534, -.024), (s*.081, 1.512, .030), (s*.079, 1.480, .076)], .0052, .0085, lambda c: np.array([c[0]*2.2, .5, c[2]+.12]), 24, 6, lambda t: 1-.6*t**4))
        for y in (1.36, 1.26, 1.16, 1.06): put('gold', mesh(lambda p: ell(p, (s*.072, y, zb(s*.072, y)+.002), (.0085, .0085, .005)), (s*.072-.012, y-.012, .05), (s*.072+.012, y+.012, .24), .0018, 220))
    lt = [(.106, 1.335), (.150, 1.335), (.150, 1.315), (.127, 1.315), (.127, 1.275), (.139, 1.275), (.139, 1.289), (.129, 1.289), (.129, 1.303), (.152, 1.303), (.152, 1.258), (.106, 1.258)]; put('trim2', mesh(lambda p: np.where(p[..., 2] > 0, np.maximum(np.abs(body_(p)-.0022)-.0032, poly(p[..., 0], p[..., 1], lt)), 1), (.09, 1.24, 0), (.17, 1.35, .22), .0026, 1200))
    TAG = 'crav'; put('strap', strand([(-.064, 1.50, .050), (-.050, 1.43, .118), (0, 1.375, .152), (.050, 1.43, .118), (.064, 1.50, .050)], .0042, .0042, Zf, 34, 5, even)); put('gold', mesh(lambda p: np.minimum(ell(p, (0, 1.350, .160), (.016, .016, .009)), smax(smax(np.abs(p[..., 0]-.014)-.018, np.abs(p[..., 1]-1.359)-.0065, .003), np.abs(p[..., 2]-.160)-.007, .003)), (-.02, 1.33, .14), (.036, 1.372, .18), .0022, 700))
    TAG = 'chest'; lc = np.array([0, 1.215, -.215]); rr = lambda p: np.hypot(p[..., 0]-lc[0], p[..., 1]-lc[1])   # the lid
    put('mask', mesh(lambda p: np.maximum(np.abs(p[..., 2]-(lc[2]-.026*(1-np.clip(rr(p)/.215, 0, 1)**2)-.0055*np.cos(rr(p)*118)))-.0062, rr(p)-.212), lc-(.23, .23, .06), lc+(.23, .23, .03), .0046, 9000)); put('strap', strand([lc+np.array([np.sin(b)*.212, np.cos(b)*.212, .002]) for b in np.linspace(0, 2*np.pi, 33)], .0105, .0105, Zf, 60, 7, even), *[strand([lc+np.array([np.sin(b)*r_, np.cos(b)*r_, -.026*(1-(r_/.215)**2)-.006]) for b in np.linspace(0, 2*np.pi, 29)], .0030, .0030, Zf, 50, 5, even) for r_ in (.105, .165)], strand([lc+np.array([-.045, 0, -.030]), lc+np.array([-.036, 0, -.066]), lc+np.array([.036, 0, -.066]), lc+np.array([.045, 0, -.030])], .0095, .0095, Yf, 22, 7, even)); TAG = 'auto'; hands('skin')

# ---------------------------------------------------------------- capes (Harrow and Gus have none, but the cloth code wants a sheet)
CU, CV = (45, 15)
if X_: hem = lambda u: np.interp(abs(u), [0, .10, .45, .8, 1], [.70, .82, 1.02, .74, .42]); wide, spread, back = 66, 1.05, .30
if G_ or H_: hem = lambda u: .2; wide, spread, back = 80, .3, .05
def cape(u, v): a = np.radians(u*wide); L = hem(u)*v; t = v**.85; fan = 1+spread*t*(.75+.25*abs(u)); fold = np.cos(u*np.pi*7)*.032*t; return (np.sin(a)*(.200*fan+fold), max((1.492 if not X_ else 1.120)-.04*abs(u)**3-L*(1-.06*t), .012), -.030-(.040 if X_ else 0)-np.cos(a)*(.094+back*t+fold)-.016*(1-abs(u))-.04*t)
CG = np.array([[cape(u, v) for v in np.linspace(0, 1, CV)] for u in np.linspace(-1, 1, CU)], np.float32); CT = np.array([[(u*.5+.5, hem(u)*v/1.25) for v in np.linspace(0, 1, CV)] for u in np.linspace(-1, 1, CU)], np.float32)
c0 = np.array(WR); card = np.array([[c0+np.array([a, b, 0])*.01 for b in (0, 1)] for a in (0, 1)]); o, i, r = grid(card, np.zeros((4, 2), np.float32), .0004); put('card', o, tag='card')
# ================================================================ heads
head = cut('# ================================================================ head', '# ---- the moth mask')
EY = dict(poppy=(1.20, 1.30, .09), harrow=(.97, .66, .08), gus=(1.08, 1.12, -.02))[WHO]
MOUTH = dict(poppy=[(-.0215, -.0622), (-.011, -.0655), (-.004, -.0645), (0, -.0655), (.004, -.0645), (.011, -.0655), (.0215, -.0622), (.012, -.0715), (0, -.0735), (-.012, -.0715)], harrow=[(-.0235, -.0672), (-.012, -.0668), (0, -.0672), (.012, -.0668), (.0245, -.0660), (.013, -.0690), (0, -.0696), (-.013, -.0692)],
    gus=[(-.0300, -.0560), (-.018, -.0630), (0, -.0655), (.018, -.0630), (.0310, -.0545), (.022, -.0720), (0, -.0790), (-.022, -.0725)])[WHO] if WHO == 'gus' else dict(x=[(-.0115, -.0622), (-.005, -.0655), (0, -.0640), (.005, -.0655), (.0115, -.0622), (.0065, -.0700), (0, -.0712), (-.0065, -.0700)], poppy=[(-.0150, -.0612), (-.007, -.0652), (0, -.0640), (.007, -.0652), (.0165, -.0600), (.008, -.0702), (0, -.0714), (-.008, -.0702)], harrow=[(-.0235, -.0672), (-.012, -.0668), (0, -.0672), (.012, -.0668), (.0245, -.0660), (.013, -.0690), (0, -.0696), (-.013, -.0692)])[WHO]
JAWS = dict(gus=[(-.100, 0, .060, .013, .015), (-.0940, 0, .056, .027, .026), (-.082, 0, .048, .041, .036), (-.064, 0, .034, .0540, .048), (-.04, 0, .020, .0650, .062), (-.01, 0, .010, .0690, .071), (.025, 0, .004, .0720, .078), (.05, 0, 0, .072, .079)],
    harrow=[(-.114, 0, .060, .027, .019), (-.1080, 0, .057, .041, .029), (-.094, 0, .048, .0560, .040), (-.070, 0, .034, .0675, .052), (-.04, 0, .020, .0720, .065), (-.01, 0, .010, .0725, .072), (.025, 0, .004, .0735, .079), (.05, 0, 0, .074, .080)],
    poppy=[(-.092, 0, .062, .009, .012), (-.0870, 0, .059, .021, .021), (-.076, 0, .050, .036, .034), (-.060, 0, .036, .0510, .048), (-.04, 0, .021, .0635, .062), (-.01, 0, .010, .0690, .071), (.025, 0, .004, .072, .078), (.05, 0, 0, .072, .079)])[WHO]
m0 = 'mouth = spline([(-.0165, -0.0655)'; i = head.index(m0); j = head.index('], 8)', i); head = head[:i]+f'mouth = spline({MOUTH}, 8)'+head[j+5:]
i = head.index('JAW = ['); j = head.index('\n', i); head = head[:i]+f'JAW = {JAWS}'+head[j:]
NOSE = dict(gus=("[.0045, .0052, .0058], .004), .013); d = smin(d, ell(q, (.0075, -.0405, .0855), (.0055, .0045, .006)), .007)", "[.0050, .0062, .0078], .004), .013); d = smin(d, ell(q, (.0110, -.0400, .0850), (.0080, .0056, .0070)), .007)"),
    harrow=("[.0045, .0052, .0058], .004), .013)", "[.0066, .0076, .0082], .004), .013)"), poppy=("(0, -.0365, .0965)], [.0045, .0052, .0058], .004), .013)", "(0, -.0345, .0925)], [.0036, .0040, .0048], .004), .012)"))[WHO]
LIPS = dict(gus=("(0, -.0615, .0815), (.016, .0045, .0055)", "(0, -.0610, .0825), (.019, .0062, .0072)"), harrow=("(0, -.0945, .073), (.013, .010, .010)", "(0, -.1000, .068), (.024, .012, .011)"), poppy=("(0, -.0945, .073), (.013, .010, .010)", "(0, -.0850, .073), (.010, .008, .009)"))[WHO]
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
def ponytail(q0, path, n, r, name='hair', tip='cravat', w=.030):
    """a bunch of thick locks that leave one tie together, swell, and curl in at the end"""
    P0 = np.array(path, float); a_ = np.linspace(0, 2*np.pi, n, endpoint=False)
    for i, a in enumerate(a_):
        j = rng.uniform(-1, 1, 4); o = np.array([np.cos(a), .15*np.sin(a), np.sin(a)]); pts = [P0[0]+o*.010]+[P0[k]+o*r*np.sin(np.pi*min(.92, (k+.35)/len(P0)))*(1+.20*j[0])+np.array([0, -.016*j[1], 0]) for k in range(1, len(P0)-1)]+[P0[-1]+o*r*.55+np.array([.030*j[2], -.030*abs(j[1]), .018*j[3]])]
        H.append((name, strand(pts, w*(1+.18*j[3]), .016, lambda c, o=o: o+np.array([0, .05, .1]), 30, 8, lambda t: (.45+.75*np.sin(np.pi*min(1, t*.9+.12)))*(1-t**5)+.01)))
if X_:   # a plain dark domino, cut like a cat's eye, and all that red hair tied over one shoulder
    MK = sharp([(0, .012), (.014, .021), (.034, .027)], [(.034, .027), (.060, .034), (.080, .043), (.0930, .044)], [(.0930, .044), (.0920, .024), (.0880, .004)], [(.0880, .004), (.0740, -.018), (.0520, -.028), (.0280, -.026)], [(.0280, -.026), (.012, -.018), (0, -.020)]); HOLE = holes(.0250, .0190, .0005, .10); run(cut('full, brow =', '# the brow is a thick plate'), ('for q in (MK, BROW)', 'for q in (MK, MK)')); run(cut("H.append(('trim', mesh(lambda p: mk(p, .0022, .0044", '# a second pair of eyes'))
    marks('trim2', [[(.058, .024), (.072, .031), (.086, .038)], [(.066, .014), (.078, .020), (.088, .028)]], .0024); H.append(('gem', mesh(lambda p: ell(p, (0, .006, .0985), (.0050, .0075, .004)), (-.008, -.004, .088), (.008, .016, .106), .0009, 300)))
    run(hair[:hair.index("H.append(('hair'")]); H.append(('hair', mesh(lambda p: np.maximum(ell(p, tuple(C), tuple(Rr+.0085)), (.046-.80*(.082-p[..., 2]))-p[..., 1]), (-.1, -.12, -.13), (.1, .14, .1), .0034, 3500))); run(cut('def lock(', '# back and sides'))
    for a in np.linspace(96, 264, 11): j = rng.uniform(-1, 1, 2); r = np.radians(a); lock(a*.5+90, a, 80, -34+j[0]*3, .016, (.030-np.sin(r)*.030, -.020, -.006), .030, .012, 5, bend=(.006, -.004, -.010))   # combed round to the tie
    for a, e in ((-36, 24), (-27, 26), (-18, 28), (-9, 30), (1, 30), (11, 29), (21, 27), (31, 24)): lock(-22+a*.20, a, 80, e, .016+.0022*(int(a) % 2), (.010+a*.0004, -.052+.010*(a == -9), .008), .0235, .011, 5, bend=(.006, 0, .011))   # a straight, heavy fringe
    for s in (-1, 1):
        for a, ln, w in ((46, .074, .020), (58, .118, .021), (68, .150, .018)): lock(s*24, s*a, 78, 16, .014, (s*.004, -ln, .014), w, .011, 5, bend=(s*.010, 0, .012))
    tie = np.array([.066, -.070, -.074]); ponytail(tie, [tie, (.118, -.098, -.050), (.150, -.170, .024), (.140, -.255, .092), (.112, -.335, .118), (.098, -.395, .124)], 9, .034)
    ponytail(tie, [tie, (.112, -.092, -.056), (.142, -.160, .016), (.136, -.240, .084), (.114, -.310, .112)], 5, .014, w=.034)
    TAG = 'head'; b0 = tie+np.array([.004, .010, -.012])
    for u, v in ((np.array([-.052, .034, -.030]), 1), (np.array([.050, .044, -.028]), 1)): H.append(('trim2', strand([b0, b0+u*.6+np.array([0, .012, 0]), b0+u*1.15, b0+u*.75+np.array([0, -.026, -.004]), b0], .020, .0060, lambda c: np.array([.2, .2, -1.]), 24, 6, lambda t: .5+.75*np.sin(np.pi*t))))
    for u in ((-.026, -.080, -.026), (.012, -.100, -.034)): H.append(('trim2', strand([b0, b0+np.array(u)*.5+np.array([0, 0, -.014]), b0+np.array(u)], .017, .0042, lambda c: np.array([.1, .1, -1.]), 14, 6, lambda t: .5+.6*t)))
    H.append(('trim2', mesh(lambda p: ell(p, tuple(b0), (.015, .015, .013)), b0-.02, b0+.02, .002, 400)))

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
if G_:   # swimming goggles, a cap on backwards, and whatever the cap could not hold
    G0 = lambda s: np.array([s*.0345, .0015, .0]); lens = lambda p: np.hypot((np.abs(p[..., 0])-.0345)/1.12, p[..., 1]-.0015)
    H.append(('mask', mesh(lambda p: on(p, .000, .0125, np.abs(lens(p)-.0300)-.0048), (-.085, -.045, .02), (.085, .045, .115), .0012, 6000))); H.append(('trim2', mesh(lambda p: on(p, .0105, .0150, np.abs(lens(p)-.0300)-.0026), (-.085, -.045, .02), (.085, .045, .118), .0012, 3000)))
    H.append(('mask', mesh(lambda p: on(p, .002, .0085, np.maximum(np.abs(p[..., 0])-.010, np.abs(p[..., 1]-.004)-.0042)), (-.014, -.004, .06), (.014, .012, .115), .0012, 400))); H.append(('strap', strand([(np.sin(b)*(.0905 if abs(np.sin(b)) > .7 else .092), .010+.012*(np.cos(b) < 0), -.012+np.cos(b)*.104) for b in np.linspace(np.radians(56), np.radians(304), 25)], .0036, .0090, lambda c: np.array([0, 1., 0]), 44, 6, even)))
    run(hair[:hair.index("H.append(('hair'")]); H.append(('hair', mesh(lambda p: np.maximum(ell(p, tuple(C), tuple(Rr+.007)), (.060-.86*(.082-p[..., 2]))-p[..., 1]), (-.1, -.12, -.13), (.1, .14, .1), .0036, 3000))); run(cut('def lock(', '# back and sides'))
    for i in range(15): a = 70+220*(i+.5)/15; r = np.radians(a); j = rng.uniform(-1, 1, 3); lock(a, a, 40, -26+j[0]*8, .010, (np.sin(r)*(.018+.010*j[1]), -.034, np.cos(r)*.018), .024, .011, 4, bend=(np.sin(r)*.010, .006, np.cos(r)*.010))
    for a, t in ((-50, (-.018, -.030, .010)), (-36, (-.022, -.022, .024)), (-23, (-.014, -.012, .036)), (-10, (.010, .004, .038)), (4, (.026, -.006, .036)), (18, (.030, -.016, .028)), (32, (.030, -.024, .018)), (47, (.020, -.034, .010))): lock(a, a, 48, 22, .002, t, .0200, .0110, 4, bend=(t[0]*.2, .014, .012))   # a fringe that has got out under the cap
    for s in (-1, 1): lock(s*60, s*74, 40, 6, .009, (s*.006, -.048, .006), .018, .010, 4, bend=(s*.006, 0, .004))
    TAG = 'head'; dome = lambda p, g=0: ell(p, (0, .040, -.020), (.1040+g, .1080+g, .1200+g)); tilt = lambda p: .048+.34*(p[..., 2]+.02)*.62
    H.append(('plum', mesh(lambda p: np.maximum(np.maximum(dome(p), -dome(p, -.007)), tilt(p)-p[..., 1]), (-.115, -.02, -.15), (.115, .16, .12), .0032, 9000)))
    H.append(('trim2', mesh(lambda p: np.maximum(np.abs(dome(p)-.0012)-.0026, np.abs(p[..., 1]-tilt(p)-.008)-.0080), (-.12, -.02, -.15), (.12, .13, .12), .0032, 4000)))
    H.append(('plum', mesh(lambda p: np.maximum(np.abs(p[..., 1]-(-.002-.30*(p[..., 2]+.12)*-1*.55-9*np.abs(p[..., 0])**2.2*.32))-.0052, np.maximum(np.hypot(p[..., 0]/.082, (p[..., 2]+.118)/.088)-1, p[..., 2]+.112)*.08), (-.09, -.09, -.215), (.09, .05, -.10), .0030, 2600)))   # the peak, behind him
    H.append(('trim2', mesh(lambda p: ell(p, (0, .149, -.020), (.011, .006, .011)), (-.014, .138, -.036), (.014, .158, -.004), .0018, 300)))
    for u in range(6): a = u*np.pi/3; H.append(('strap', strand([np.array([0, .040, -.020])+np.array([np.sin(a)*np.cos(e)*.1046, np.sin(e)*.1086, np.cos(a)*np.cos(e)*.1206]) for e in np.radians(np.linspace(28, 86, 8))], .0013, .0013, lambda c: c, 14, 4, even)))

    PLASTER = lambda p: np.where(p[..., 2] > .05, np.maximum(np.abs(face(p)-.0010)-.0014, smax(np.abs((p[..., 1]+.028)-.10*p[..., 0])-.0068, np.abs(p[..., 0])-.0225, .004)), 1); H.append(('white', mesh(PLASTER, (-.028, -.042, .05), (.028, -.014, .115), .0009, 900)))
    H.append(('shirt', mesh(lambda p: np.where(p[..., 2] > .03, np.maximum(np.abs(face(p)-.0012)-.0012, poly(p[..., 0], p[..., 1], spline([(-.0262, -.0592), (-.012, -.0648), (0, -.0662), (.012, -.0648), (.0268, -.0580), (.018, -.0702), (0, -.0742), (-.018, -.0704)], 8))), 1), (-.030, -.080, .03), (.030, -.050, .11), .0009, 900)))   # all his teeth
TAG = 'auto'; HS = dict(poppy=1.10, harrow=1.0, gus=1.05)[WHO]
for name, q, t in H: v = np.array(q[0], np.float32).copy(); v[:, :2] *= HS; v[:, 2] = (v[:, 2]+.02)*HS-.02; put(name, move((v,)+tuple(q[1:]), o=(0, 1.673, .004)), tag=t)
run(cut('from rig import'))
