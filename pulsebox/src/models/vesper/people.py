"""The four of them, in what they wear by day and what they wear in the tower: Vesper, Harrow, Gus and Rosette (called poppy in the code and in old saves). One skeleton (rig.py), so every move fits everybody.
Their clothes are cut as panels (panel, wrap, sleeve) instead of being carved: an edge is then a real edge, and a stripe or a check is part of the cloth, not a strip laid on top.
python people.py vesper|harrow|gus|poppy day|tower out.bin|out.npz
and Rowan, Harrow's older brother, who only ever wears what he went to work in: python people.py rowan day out.bin"""
import sys, os, json
WHO, KIND, FILE = sys.argv[1:4]; RO = WHO == 'rowan'; WHO = 'gus' if RO else WHO; DAY = KIND == 'day'; os.environ['DETAIL'] = '.17' if DAY else '.24'; here = os.path.dirname(os.path.abspath(__file__)); NS_ = globals()
VS, CS, PS = (open(os.path.join(here, f)).read().split('\n') for f in ('vesper.py', 'crew.py', 'plain.py'))
if RO:   # the same family, but not the same man: a longer, narrower face, a straighter nose, softer eyes, and nothing like the shoulders
    def as_(a, b): global CS; c = '\n'.join(CS); assert c.count(a) == 1, a; CS = c.replace(a, b).split('\n')
    as_('gus=(1.08, 1.12, -.02))[WHO]', 'gus=(1.04, .86, -.05))[WHO]')
    as_('gus=[(-.0300, -.0560), (-.018, -.0630), (0, -.0655), (.018, -.0630), (.0310, -.0545), (.022, -.0720), (0, -.0790), (-.022, -.0725)]', 'gus=[(-.0235, -.0650), (-.012, -.0672), (0, -.0668), (.012, -.0672), (.0240, -.0645), (.013, -.0700), (0, -.0712), (-.013, -.0702)]')
    as_('gus=[(-.100, 0, .060, .013, .015), (-.0940, 0, .056, .027, .026), (-.082, 0, .048, .041, .036), (-.064, 0, .034, .0540, .048), (-.04, 0, .020, .0650, .062), (-.01, 0, .010, .0690, .071)', 'gus=[(-.114, 0, .060, .016, .016), (-.1075, 0, .057, .030, .027), (-.093, 0, .049, .0440, .038), (-.070, 0, .034, .0565, .050), (-.04, 0, .020, .0655, .063), (-.01, 0, .010, .0690, .071)')
    as_('"[.0050, .0062, .0078], .004), .013); d = smin(d, ell(q, (.0110, -.0400, .0850), (.0080, .0056, .0070)), .007)"', '"[.0052, .0058, .0062], .004), .013); d = smin(d, ell(q, (.0080, -.0405, .0855), (.0058, .0046, .0060)), .007)"')
    as_('"(0, -.0610, .0825), (.019, .0062, .0072)"', '"(0, -.0625, .0812), (.016, .0045, .0055)"')
    as_('gus=[(.90, 1.12), (1.05, 1.18), (1.24, 1.08), (1.42, 1.02), (1.51, 1.02)]', 'gus=[(.90, 1.00), (1.05, .99), (1.24, 1.06), (1.42, 1.08), (1.47, 1.14), (1.51, 1.08)]'); as_("harrow=1.17, gus=1.12)[WHO]", "harrow=1.17, gus=1.02)[WHO]")
def cut(a, b=None, src=None):
    src = src or VS; i = next(k for k, l in enumerate(src) if l.startswith(a)); j = next(k for k, l in enumerate(src) if k > i and l.startswith(b)) if b else len(src); return '\n'.join(src[i:j])
def run(code, *swap):
    for x, y in swap: assert x in code, x; code = code.replace(x, y)
    exec(compile(code, 'cut', 'exec'), NS_)
sys.argv = ['vesper.py', FILE]
run(cut('import sys', '# ---------------------------------------------------------------- legs and boots')); run(cut('rng = ', '# ================================================================ POPPY', CS), ('gus=36)', 'gus=36, vesper=4)'), ('(1.51, 1.08)])' if RO else '(1.51, 1.02)])', ('(1.51, 1.08)]' if RO else '(1.51, 1.02)]')+', vesper=[(.9, 1), (1.05, 1), (1.24, .97), (1.42, .95), (1.51, 1)])'), (('gus=1.02)', 'gus=1.02, vesper=1)') if RO else ('gus=1.12)', 'gus=1.12, vesper=1)')), ('harrow=[(.90, 1.10), (1.05, 1.16), (1.24, 1.24), (1.42, 1.22), (1.47, 1.45), (1.51, 1.42)]', 'harrow=[(.90, 1.06), (1.05, 1.07), (1.13, 1.10), (1.24, 1.20), (1.36, 1.25), (1.42, 1.22), (1.47, 1.45), (1.51, 1.42)]')); run(cut('def slim(', '# ================================================================ HARROW', CS))
V_ = WHO == 'vesper'
if RO: G_ = False
LOOKS = {}
def wear(name, lit, shade): LOOKS[name] = (lit, shade)
Q = .62 if DAY else 1   # how finely the panels are ruled
N_ = lambda n: max(3, int(round(n*Q)))
pi = np.pi; ease = lambda a, b, x: step(a, b, np.asarray(x, float))
# ================================================================ cutting and sewing
def emit(name, V, T, N, tag=None):
    u, i = np.unique(T, return_inverse=True); put(name, (V[u].astype(np.float32), i.reshape(-1, 3).astype(np.int32), N[u].astype(np.float32)), tag=tag)
def panel(P, who, inner=None, thick=.005, closed=False, out=None, tag=None, rim=True):
    """a sheet of cloth from a grid of points. who: its colour, or who(i, j) for each square. inner: the colour of the lining (none: nobody will see it)"""
    P = np.asarray(P, np.float64).copy(); a, b = P.shape[:2]
    if closed: P[-1] = P[0]
    names = np.array([[who if isinstance(who, str) else who(i, j) for j in range(b-1)] for i in range(a-1)], object)
    def normals(P):
        du = np.gradient(np.concatenate([P[-2:-1], P, P[1:2]]), axis=0)[1:-1] if closed else np.gradient(P, axis=0); n = np.cross(du, np.gradient(P, axis=1)); l = np.linalg.norm(n, axis=-1, keepdims=True); r = P-P.mean(0, keepdims=True) if out is None else np.broadcast_to(np.asarray(out, float), P.shape); s = 1 if (n*r).sum() > 0 else -1
        return np.where(l > 1e-10, s*n/np.maximum(l, 1e-12), r/np.maximum(np.linalg.norm(r, axis=-1, keepdims=True), 1e-9)), s
    n, s = normals(P); I = np.arange(a*b).reshape(a, b); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1); V, M = P.reshape(-1, 3), n.reshape(-1, 3); W = V-M*thick
    for nm in dict.fromkeys(names.ravel()):
        k = q[names == nm]; t = np.concatenate([k[:, [0, 1, 2]], k[:, [0, 2, 3]]]); emit(nm, V, t if s > 0 else t[:, ::-1], M, tag)
    if inner: t = q.reshape(-1, 4); t = np.concatenate([t[:, [0, 1, 2]], t[:, [0, 2, 3]]]); emit(inner, W, t[:, ::-1] if s > 0 else t, -M, tag)
    if not rim or not (inner or thick > .0045): return
    E_ = [(I[i, 0], I[i+1, 0], I[i, 1], names[i, 0]) for i in range(a-1)]+[(I[i, -1], I[i+1, -1], I[i, -2], names[i, -1]) for i in range(a-1)]+([] if closed else [(I[0, j], I[0, j+1], I[1, j], names[0, j]) for j in range(b-1)]+[(I[-1, j], I[-1, j+1], I[-2, j], names[-1, j]) for j in range(b-1)])
    by = {}
    for p, r, back, nm in E_:
        d = V[p]-V[back]; d = d/(np.linalg.norm(d)+1e-12); c = [V[p], V[r], W[r], W[p]]
        if np.linalg.norm(V[p]-V[r]) < 1e-7: continue
        L = by.setdefault(nm, ([], [], [])); o = len(L[0]); f = np.cross(c[1]-c[0], c[2]-c[0])@d; L[0].extend(c); L[2].extend([d]*4); L[1].extend([[o, o+1, o+2], [o, o+2, o+3]] if f > 0 else [[o, o+2, o+1], [o, o+3, o+2]])
    for nm, (v, t, m) in by.items(): emit(nm, np.array(v), np.array(t), np.array(m), tag)
def find(f, O, D, r1=.44, n=170):
    """how far out along D from O the shape f begins (looking from outside)"""
    R = np.linspace(r1, 0, n, dtype=np.float32); d = f((O[..., None, :]+D[..., None, :]*R[:, None]).astype(np.float32)); k = np.clip(np.argmax(d < 0, -1), 1, n-1); a, b = np.take_along_axis(d, k[..., None]-1, -1)[..., 0], np.take_along_axis(d, k[..., None], -1)[..., 0]; return R[k-1]+(R[k]-R[k-1])*np.clip(a/np.where(np.abs(a-b) < 1e-9, 1, a-b), 0, 1)
def body(f, a, h, g=0):
    """a point on the shape f. a: round from the front, h: height; past 1.36 it goes over the shoulder to the neck (1.52)"""
    a, h = np.broadcast_arrays(np.asarray(a, float), np.asarray(h, float)); e = np.radians(np.maximum(h-1.36, 0)/.16*75); O = np.stack([0*a, np.minimum(h, 1.36), 0*a-.006], -1); D = np.stack([np.sin(a)*np.cos(e), np.sin(e), np.cos(a)*np.cos(e)], -1); return O+D*(find(f, O, D)+g)[..., None]
def wrap(f, who, gap, hem, top, cols, rows, inner=None, g=0, edge=.010, thick=.006, tag=None, puff=None, hemrow=.012):
    """a garment round the body, open at the front by gap(h) (in radians) on each side; hem(a), top(a) are heights"""
    T = np.concatenate([[0, edge], np.linspace(edge, 1-edge, N_(cols))[1:-1], [1-edge, 1]]); S_ = np.concatenate([[0, hemrow, hemrow*2.6], np.linspace(hemrow*2.6, 1, N_(rows))[1:]]); a0 = np.radians(8); P = []
    A_ = np.zeros((len(T), len(S_))); H_ = np.zeros_like(A_)
    for i, t in enumerate(T):
        ag = a0+t*(2*pi-2*a0); h0, h1 = float(hem(min(ag, 2*pi-ag))), float(top(min(ag, 2*pi-ag)))
        for j, s in enumerate(S_): h = h0+(h1-h0)*s; k = float(gap(h)); A_[i, j] = k+t*(2*pi-2*k); H_[i, j] = h
    P = body(f, A_, H_, g if puff is None else g+puff(A_, H_)); nc, nr = len(T)-1, len(S_)-1
    panel(P, who if isinstance(who, str) else (lambda i, j: who(i, j, nc, nr)), inner, thick, tag=tag); return P
def frame(path, n):
    c = spline(path, 12, False); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); L /= L[-1]; at = lambda t: np.stack([np.interp(t, L, c[:, k]) for k in range(3)], -1); return at
def sleeve(path, radii, ts, who, around=22, inner=None, thick=.005, bump=None, flat_=1.0, ref=(0, 0, 1), tag=None, dry=False):
    """a tube along a path. radii: (t, r) pairs. bump(t, th): how far the cloth stands off there"""
    at = frame(path, 0); ts = np.asarray(ts, float); C_ = at(ts); Tn = at(np.minimum(ts+.02, 1.0))-at(np.maximum(ts-.02, 0)); Tn /= np.linalg.norm(Tn, axis=1)[:, None]; r = np.array(radii, float); n = N_(around); th = np.linspace(0, 2*pi, n+1); P = np.zeros((n+1, len(ts), 3))
    for j, t in enumerate(ts):
        u = np.array(ref, float); u = u-Tn[j]*(u@Tn[j]); u /= np.linalg.norm(u); v = np.cross(Tn[j], u); R = np.interp(t, r[:, 0], r[:, 1])+(bump(t, th) if bump else 0); P[:, j] = C_[j]+(np.cos(th)*R*flat_)[:, None]*u+(np.sin(th)*R)[:, None]*v
    if not dry: panel(P, who, inner, thick, closed=True, tag=tag)
    return P
def ribbon(pts, across, w, name, n=14, thick=.004, tag=None, crown=.15, back=None):
    """a flat band along a path; across: which way its width runs"""
    c = spline(pts, max(2, n//(len(pts)-1)), False); k = len(c); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; P = []
    for i in range(k): b = np.array(across, float) if not callable(across) else np.array(across(i/(k-1)), float); b = b-T[i]*(b@T[i]); b /= np.linalg.norm(b); o = np.cross(T[i], b); W_ = w(i/(k-1)) if callable(w) else w; P.append([c[i]+b*W_*q+o*W_*crown*(1-q*q) for q in (-1, -.5, 0, .5, 1)])
    panel(np.array(P).transpose(1, 0, 2), name, back or name, thick, out=np.cross(T[k//2], b), tag=tag)
def ball(name, c, r, res=.0022, tris=300): c = np.array(c, float); r = np.array(r, float); put(name, mesh(lambda p: ell(p, tuple(c), tuple(r)), c-r-.004, c+r+.004, res, max(120, int(tris))))
def cutout(name, V, holes, b, surf, wall=0, gap=.0035):
    """a flat shape with holes, bent over a surface: its edges are the drawn curves themselves"""
    from scipy.spatial import Delaunay
    def dense(P): P = np.asarray(P, float); q = np.roll(P, -1, 0); return np.concatenate([a+(c-a)*np.linspace(0, 1, max(1, int(np.ceil(np.hypot(*(c-a))/.0016))), endpoint=False)[:, None] for a, c in zip(P, q)])
    L = [dense(V)]+[dense(h) for h in holes]; ins = lambda q: np.max([poly1(q[:, 0], q[:, 1], np.asarray(V, float))]+[-poly1(q[:, 0], q[:, 1], np.asarray(h, float)) for h in holes], 0); P = np.concatenate(L)
    gx, gy = np.meshgrid(np.arange(P[:, 0].min(), P[:, 0].max(), gap), np.arange(P[:, 1].min(), P[:, 1].max(), gap)); g = np.stack([gx.ravel(), gy.ravel()], 1); g = g[ins(g) < -gap*.4]; P = np.concatenate([P, g]); T = Delaunay(P).simplices; T = T[ins(P[T].mean(1)) < 0]; a, c, d = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; ar = (c[:, 0]-a[:, 0])*(d[:, 1]-a[:, 1])-(c[:, 1]-a[:, 1])*(d[:, 0]-a[:, 0]); T = np.where((ar > 0)[:, None], T, T[:, ::-1])[np.abs(ar) > 1e-10]
    lift = lambda P: (lambda W: (W, grad(surf, W)))(np.stack([P[:, 0], P[:, 1], find(surf, np.stack([P[:, 0], P[:, 1], 0*P[:, 0]-.02], -1), np.broadcast_to(np.array([0, 0, 1.]), (len(P), 3)), .20, 320)-.02], 1).astype(np.float32)); W, n = lift(P); n = n/np.maximum(length(n)[:, None], 1e-6); H.append((name, ((W+n*b).astype(np.float32), T.astype(np.int32), n.astype(np.float32))))
    if wall:
        for q, l in enumerate(L):
            W, n = lift(l); n = n/np.maximum(length(n)[:, None], 1e-6); m = len(l); o = W+n*b; i_ = W+n*(b-wall); k = np.arange(m); e = (k+1) % m; T = np.concatenate([np.stack([k, e, e+m], -1), np.stack([k, e+m, k+m], -1)]); v = np.concatenate([o, i_]); N = vnormals(v, T); c_ = l.mean(0); s = np.sign((N[:m, :2]*(l-c_)).sum())*(1 if q == 0 else -1); H.append((name, (v.astype(np.float32), (T if s > 0 else T[:, ::-1]).astype(np.int32), (N*s).astype(np.float32))))
def grow(V, d): V = np.asarray(V, float); t = np.roll(V, -1, 0)-np.roll(V, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None]+1e-12; n = np.stack([t[:, 1], -t[:, 0]], 1); ar = (V[:, 0]*np.roll(V[:, 1], -1)-np.roll(V[:, 0], -1)*V[:, 1]).sum(); return V+n*d*(1 if ar > 0 else -1)
def lettering(name, strokes, f, at_, size, w, g, tag=None):
    """thick block letters sewn on to a surface f. strokes: outlines in a 1 by 1 square"""
    for V in strokes:
        V = np.array(V, float)*size+np.array(at_); H0 = list(H); H.clear(); cutout(name, V, [], g, f, .004, .008); q = [h for h in H]; H[:] = H0
        for nm, m, t in q: put(nm, m, tag=tag)
def shoe(p, a, yaw, l=1, w=1): q = (p-A(a[0], 0, a[2]))@rot('y', yaw); return q
def trainers(up, sole, trim, lace, l=1.1, w=1.14, top=.150):
    for h, k, a, s, e, w_, sg in SIDES:
        yaw = sg*11; R = rot('y', yaw); loc = lambda p: (p-A(a[0], 0, a[2]))@R; back = lambda v: (np.asarray(v, float)@R.T+np.array([a[0], 0, a[2]])); lo, hi = np.array([a[0]-.12, -.006, a[2]-.12]), np.array([a[0]+.12, .19, a[2]+.27])
        U = lambda q: smin(smin(ell(q, (0, .050, .006), (.047*w, .058, .070)), ell(q, (0, .036, .112*l), (.050*w, .042, .078*l)), .045), cone(q, (0, .06, -.010), (0, .19, -.006), .045*w, .047*w), .030)
        put(up, mesh(lambda p: (lambda q: np.maximum(np.maximum(U(q), q[..., 1]-top-.10*(q[..., 2]-.01)), .024-q[..., 1]))(loc(p)), lo, hi, .0040, 9000 if DAY else 11000)); SO = lambda q, g=0: np.maximum(np.minimum(ell(q, (0, .02, .008), (.055*w+g, .09, .079+g)), ell(q, (0, .02, .106*l), (.058*w+g, .09, .091*l+g))), np.abs(q[..., 1]-.018)-.018)
        put(sole, mesh(lambda p: SO(loc(p)), lo, hi, .0036, 6500)); put(trim, mesh(lambda p: (lambda q: np.maximum(SO(q, .0022), np.abs(q[..., 1]-.020)-.0032))(loc(p)), lo, hi, .0030, 5000)); put(sole, mesh(lambda p: (lambda q: np.maximum(np.maximum(U(q)-.0030, .148*l-q[..., 2]+.10*np.abs(q[..., 0])), .02-q[..., 1]))(loc(p)), lo, hi, .0036, 3500))
        for i in range(4 if DAY else 5):   # laces
            z = .118*l-.021*i; y = np.array([[u, .20, z] for u in (-.022, -.011, 0, .011, .022)]); d = find(lambda p: U(p), y, np.broadcast_to(np.array([0, -1., 0]), y.shape), .19, 220); pts = [back((u[0], .20-r+.003, u[2]+.004*np.cos(j*pi))) for j, (u, r) in enumerate(zip(y, d))]; put(lace, strand(pts, .0040, .0034, lambda c: np.array([0, 1., .3]), 8, 6, even))
        ang = np.linspace(0, 2*pi, N_(20)+1); mid = back((0, top, -.008)); put(up, strand([back((np.sin(b)*.0485*w, top-.004+.10*(np.cos(b)*.050-.016), -.008+np.cos(b)*.0520)) for b in ang], .0150, .0110, lambda c: (np.asarray(c)-mid)*[1, 0, 1], N_(36), 8, even))
        pc = back((sg*(.0465*w), .098, -.010)); put(trim, mesh(lambda p: ell(p, tuple(pc), (.006, .017, .017)), pc-(.02, .024, .024), pc+(.02, .024, .024), .0028, 700)); put(up, strand([back((0, .125, .040)), back((0, .160, .052)), back((0, .182, .060))], .026, .007, lambda c: R@np.array([0, .3, 1.]), 10, 8, lambda t: 1-.35*t**4))
def shirtcollar(name, stand=(1.492, 1.540), r=(.062, .056), open_=.30, drop=.040, tip=.022, tag='chest', g=0):
    """a real collar: a band round the neck, folded over, with points at the front"""
    T = np.linspace(open_, 2*pi-open_, N_(30)); P = []
    for a in T:
        f = min(a, 2*pi-a); nr = float(ease(1.15, open_, f)); c = np.array([0, 0, -.016]); o = np.array([np.sin(a), 0, np.cos(a)*1.06]); y0, y1 = stand; dp = drop+tip*nr; dip = .016*float(ease(1.6, .2, f)); s = np.array([np.sin(a)*(-.010*nr), 0, 0])
        P.append([c+o*r[0]+[0, y0-dip, 0], c+o*r[1]+[0, y1-dip, 0], c+o*(r[1]+.0045)+[0, y1+.0035-dip, 0], c+o*(r[1]+.010)+[0, y1-.002-dip, 0], c+o*(r[1]+.019+g+.004*nr)+s+[0, y1-dip-dp*.5, 0], c+o*(r[1]+.028+g+.020*nr)+s*2+[0, y1-dip-dp, 0]])
    panel(np.array(P), name, name, .0032, tag=tag)
def bow(name, c, w, h, tails=.10, tag=None, turn=0, gem=None, n=2, face_=(0, 0, 1.), add=put, tz=0, M=None):
    """two soft loops, two tails and a knot"""
    c = np.array(c, float); R = np.array(rot('z', turn), float) if M is None else np.array(M, float)@np.array(rot('z', turn), float); F_ = np.array(face_, float) if M is None else R[:, 2]; o = lambda v: c+R@np.array(v, float); out = lambda q: F_
    for s in (-1, 1):
        add(name, strand([o((s*.004, 0, 0)), o((s*w*.40, h*.10, .010)), o((s*w*.80, h*.16, .006)), o((s*w, h*.16, -.004))], h*.62, h*.36, out, 20, 12, lambda t: (.20+.80*t**.8)*(1-t**9)**.6+.02), tag=tag)
        if n > 1: add(name, strand([o((s*.003, 0, -.004)), o((s*w*.36, -h*.22, .002)), o((s*w*.72, -h*.42, -.004))], h*.42, h*.22, out, 12, 8, lambda t: (.3+.8*np.sin(pi*min(1, t*.75)))*(1-t**7)+.02), tag=tag)
        if tails:   # cut on the slant
            TL = np.array([o((s*.004, -.004, .002)), o((s*w*.20, -tails*.45, .008+tz*.6)), o((s*w*(.30+.08*s), -tails, .002+tz))]); c_ = spline(TL, 8, False); P = []
            for i_, q_ in enumerate(c_): t_ = i_/(len(c_)-1); wd = h*.27*(.45+.75*t_); P.append([q_+R@np.array([v_*wd, -s*v_*wd*.55*t_**6, 0])+F_*wd*.18*(1-v_*v_) for v_ in (-1, -.5, 0, .5, 1)])
            if add is put: panel(np.array(P).transpose(1, 0, 2), name, name, .0035, out=F_, tag=tag)
            else: hp_(np.array(P).transpose(1, 0, 2), name, inner=name, thick=.0035, out=F_)
    add(gem or name, strand([o((0, h*.24, .004)), o((0, 0, .013)), o((0, -h*.24, .004))], h*.24, h*.20, out, 8, 8, lambda t: .75+.35*np.sin(pi*t)), tag=tag)
# ================================================================ heads (built where vesper.py builds his, then lifted into place)
if V_: run(cut('# ================================================================ head', '# ---- the moth mask'), ('.052, .046)', '.046, .041)')); C_ = None
else:
    s = cut('head = cut(', 'def holes(', CS); run(s, *([("run(head, ", "head = head.replace('.052, .046), ell(p, (0, -.127, .02), (.011, .014, .012))', '.043, .038), ell(p, (0, -.127, .016), (.006, .012, .008))'); head = head.replace('(X+.0205, .0052), (X+.0275, .0068), (X+.0215, .0010)', '(X+.0200, .0056), (X+.0244, .0074), (X+.0208, .0018)'); run(head, ")] if X_ else [] if H_ else [("run(head, ", "head = head.replace('.052, .046)', '.049, .044)').replace('(X+.0205, .0052), (X+.0275, .0068), (X+.0215, .0010)', '(X+.0198, .0050), (X+.0216, .0036), (X+.0206, .0014)'); run(head, ")]))
run(cut('def lines(', 'def on(', CS)); run(cut('def brows(', 'def shell(', CS)); hair = cut("TAG = 'hair'", '# back and sides'); run(hair[:hair.index("H.append(('hair'")]); run(cut('def lock(', '# back and sides'))
dirn = lambda az, el: np.array([np.sin(np.radians(az))*np.cos(np.radians(el)), np.sin(np.radians(el)), np.cos(np.radians(az))*np.cos(np.radians(el))])
def clear(P, gap=.0035):
    """push points out until they are clear of the head itself"""
    P = np.asarray(P, np.float64).copy(); s_ = P.shape; Q_ = P.reshape(-1, 3); d = Q_-C; d /= np.linalg.norm(d, axis=1)[:, None]
    for _ in range(4): f = face(Q_.astype(np.float32)); Q_ = Q_+d*np.maximum(gap-f, 0)[:, None]
    return Q_.reshape(s_)
def scalp(D0, line, off, grooves, deep=.0022, cols=120, rows=15, name='hair', swell=.008):
    """hair combed from the hairline to one place (a tie, or the crown). line: [(how far round, how low it grows)]"""
    D0 = np.array(D0, float)/np.linalg.norm(D0); u = np.cross(D0, [0, 0, 1.]); u /= np.linalg.norm(u); v = np.cross(D0, u); n = N_(cols); P = []; L = np.array(line, float)
    for i in range(n+1):
        th = 2*pi*i/n; k = np.cos(th)*u+np.sin(th)*v; ps = np.linspace(0, pi, 361); D = np.cos(ps)[:, None]*D0+np.sin(ps)[:, None]*k; el = np.degrees(np.arcsin(np.clip(D[:, 1], -1, 1))); az = np.abs(np.degrees(np.arctan2(D[:, 0], D[:, 2]))); bad = el < np.interp(az, L[:, 0], L[:, 1]); bad[:8] = False; end = ps[np.argmax(bad)] if bad.any() else pi; row = []
        for j in range(rows):
            t = j/(rows-1); p_ = end*t; d = np.cos(p_)*D0+np.sin(p_)*k; gv = deep*(2*abs(np.sin(th*grooves/2+1.2*np.sin(p_*2)))-1)*np.sin(pi*min(1, t*1.0+.04)); row.append(C+d*(Rr+off*(1-.60*t**7)+swell*np.sin(pi*t)**.8+gv))
        P.append(row)
    panel(clear(P), '_h', closed=True, thick=.001); q = OUT.pop('_h'); TAGS.pop('_h'); H.append((name, q[:3]))
def hp_(P, who, **k):
    names = set(); u = {}; old = {k_: OUT.get(k_) for k_ in list(OUT)}; ot = {k_: list(v_) for k_, v_ in TAGS.items()}; OUT.clear(); TAGS.clear(); panel(P, who, **k); got = dict(OUT); OUT.clear(); TAGS.clear(); OUT.update(old); TAGS.update(ot); [H.append((k_, v_[:3])) for k_, v_ in got.items()]
hp = hp_
def curl(pts, w, th, out=None, steps=26, seg=8, prof=None, name='hair'): H.append((name, strand(pts, w, th, out or outw, N_(steps), 6 if DAY else seg, prof or (lambda t: (.50+.62*np.sin(pi*min(1, t*.86+.10)))*(1-t**4)**.9+.006))))
def piece(pts, az, w, th, steps=30, prof=None, name='hair'):
    """a flat lock that keeps its width level and its face outwards however it curls"""
    r = np.radians(az); side = np.array([np.cos(r), 0, -np.sin(r)]); n = N_(steps); c = spline(pts, max(2, n//(len(pts)-1)), False); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; O_ = np.cross(T, side); O_ *= np.sign((O_[1]*(c[1]-C)).sum()) or 1; it = iter(O_); H.append((name, strand(pts, w, th, lambda q: next(it), n, 6 if DAY else 8, prof or (lambda t: (.62+.45*np.sin(pi*min(1, t*.80+.12)))*(1-t**3.2)**.85+.006))))
def fall(az0, az1, e0, e1, off, drop, out_, w, th=.012, sweep=0, curl_=0, steps=30, **k):
    """from the parting over the skull to the hairline, then hanging: drop down, out_ away from the head, sweep sideways, curl_ how much the end turns out"""
    P = [C+dirn(az0+(az1-az0)*t**1.2, e0+(e1-e0)*t)*(Rr+off*(.18+.82*float(ease(0, .55, t)))) for t in (0, .25, .5, .75, 1)]; r = np.radians(az1); n_ = np.array([np.sin(r), 0, np.cos(r)]); l = np.array([np.cos(r), 0, -np.sin(r)]); q = P[-1]
    P += [q+n_*out_*.75+l*sweep*.35+[0, -drop*.45, 0], q+n_*out_+l*sweep*.75+[0, -drop*.80, 0], q+n_*(out_+curl_)+l*sweep+[0, -drop, 0]]; P[:5] = list(clear(P[:5], .006)); piece(P, az1, w, th, steps, **k)
if X_:
    TAG = 'hair'; D0 = dirn(152, 40); LN = [(0, 40), (30, 38), (50, 24), (68, -2), (82, -8), (96, -15), (108, -32), (132, -44), (180, -46)]; scalp(D0, LN, .009, 22, .0024, 176, 18, swell=.006); tie = C+D0*(Rr+.020)
    # the fringe: parted over her left eye and swept across, in big soft pieces
    L_ = .0125   # each piece lies a little further out than the one before, so that they overlap cleanly
    for a0, a1, e1, drop, out_, sw, w in ((34, 50, 30, .064, .012, .012, .024), (32, 36, 34, .058, .017, .016, .025), (6, -50, 28, .082, .012, -.012, .027), (12, -36, 32, .070, .018, -.016, .028), (18, -18, 35, .064, .022, -.018, .029), (24, 0, 36, .058, .023, -.020, .029), (29, 17, 36, .052, .021, -.018, .024)): L_ += .0022; fall(a0, a1, 72, e1, L_, drop+.012, out_*.62, w, .011, sw, -.002)
    L_ += .0010; fall(27, 12, 70, 36, L_, .064, .012, .026, .011, -.006, -.002); L_ += .0010; fall(30, 27, 70, 35, L_, .066, .011, .024, .011, .004, -.002)
    for a0, a1, e1, drop, out_, sw, w in ((16, -27, 35, .078, .024, -.022, .015), (26, 8, 37, .066, .026, -.024, .014), (33, 43, 34, .070, .018, .018, .013)): L_ += .0024; fall(a0, a1, 66, e1, L_, drop+.006, out_*.55, w, .009, sw, -.002)
    for s in (-1, 1):   # long pieces either side of her face, curling in under the chin
        for a, ln, w, x in ((58, .150, .021, .010), (68, .195, .019, .004)): r = np.radians(a); b0 = C+dirn(s*a*.9, 30)*(Rr+.012); piece([C+dirn(s*a*.6, 62)*(Rr+.010), b0, np.array([s*.090, -.020, .036-.026*(a > 60)]), np.array([s*(.094+x*.4), -.020-ln*.5, .040-.022*(a > 60)]), np.array([s*(.084-x*.5), -.020-ln*.86, .050-.016*(a > 60)]), np.array([s*(.066-x*.5), -.020-ln, .062-.016*(a > 60)])], s*74, w, .011, 34)
    # the ponytail: high up on her left, full, and it flicks out at the end
    PT = [tie, tie+(.020, .046, -.052), tie+(.060, .054, -.104), tie+(.098, -.012, -.136), tie+(.112, -.122, -.140), tie+(.100, -.235, -.128), tie+(.102, -.325, -.124), tie+(.134, -.378, -.140)]; m = 10 if DAY else 13
    for i in range(m):
        a = 2*pi*i/m; j = rng.uniform(-1, 1, 5); o = np.array([np.cos(a), .10*np.sin(a), np.sin(a)]); f = np.array([.012, .030, .040, .046, .046, .040, .030, .016]); q = [np.array(PT[k])+o*f[k]*(1+.10*j[0])+np.array([0, (-.030*j[1]-.004)*(k/7)**2, 0]) for k in range(8)]; q[-1] = q[-1]+np.array([.034*np.cos(a)+.014*j[2], .022*j[3], .030*np.sin(a)]); curl(q, .034+.006*j[4], .017, lambda c, o=o: o+np.array([0, .02, .02]), 36, 8, lambda t: (.34+.80*np.sin(pi*min(1, t*.80+.10)))*(1-t**4)+.008)
    curl([np.array(p_) for p_ in PT[:7]], .044, .040, lambda c: np.array([1., .1, .4]), 24, 8, lambda t: .25+.85*np.sin(pi*min(1, t*.9+.06)))
    TAG = 'head'; up = np.array(tie)+D0*.008; Hput = lambda name, q, tag=None: H.append((name, q)); u_ = np.cross([0, 1., 0], D0); u_ /= np.linalg.norm(u_); BM = np.stack([u_, np.cross(D0, u_), D0], 1); bow('trim2', tie+D0*.004, .108, .074, .150, turn=0, add=Hput, M=BM); bow('trim2', tie+D0*.010, .072, .050, 0, turn=8, add=Hput, M=BM, n=1)
    H.append(('trim2', strand([tie+D0*.012+(u_*np.cos(b)+np.cross(D0, u_)*np.sin(b))*.024 for b in np.linspace(0, 2*pi, 21)], .013, .008, lambda c: np.asarray(c)-tie-D0*.012, 40, 8, even)))   # the band
    for y, z in ((.052, 0), (.040, .001)): b0 = C+dirn(47, 34-z*0+(y-.046)*600)*(Rr+.030); H.append(('gold', strand([b0+np.array([-.013, .005, .004]), b0+np.array([0, 0, .003]), b0+np.array([.012, -.006, -.004])], .0034, .0030, outw, 6, 6, even)))   # two hair grips
    for s_ in (1, -1):
        for x, y, r in ((.036, -.026, .00125), (.044, -.030, .00105), (.050, -.0245, .0011), (.030, -.0315, .0010)): t = np.linspace(0, 2*pi, 9, endpoint=False); flat('lips', np.stack([s_*x+np.cos(t)*r, y+np.sin(t)*r*.85], 1), .0008, soft)
    if DAY: brows([(.0150, .0240), (.027, .0288), (.041, .0296), (.053, .0250)], .0017, 'brow')
    else:   # a black domino, cut like a cat's eye, edged in gold
        run(cut('E = lambda p: ell', 'def sharp(')); run(cut('def sharp(', 'MK = sharp('))
        half = sharp([(0, .013), (.016, .023), (.036, .030), (.058, .036), (.068, .042), (.0775, .048)], [(.0775, .048), (.0815, .030), (.0830, .008)], [(.0830, .008), (.0730, -.017), (.0520, -.0275), (.0290, -.0255)], [(.0290, -.0255), (.013, -.0165), (0, -.0145)]); V = np.concatenate([half, (half*[-1, 1])[::-1]]); V = V[np.r_[True, np.linalg.norm(np.diff(V, axis=0), axis=1) > 1e-5]]
        eye_ = sharp([(.0110, -.0070), (.018, .0120), (.034, .0190), (.050, .0175), (.0625, .0215)], [(.0625, .0215), (.0600, .0010), (.0480, -.0150), (.0330, -.0185), (.0180, -.0150), (.0110, -.0070)]); eyes = [eye_, (eye_*[-1, 1])[::-1]]
        cutout('mask', V, eyes, .0040, E, .0060); cutout('trim', V, [grow(V, -.0024)], .0056, E, .0024)
        for e_ in eyes: cutout('trim', grow(e_, .0024), [e_], .0056, E, .0024)
        H.append(('gem', mesh(lambda p: ell(p, (0, .004, .0965), (.0052, .0085, .0036)), (-.010, -.008, .086), (.010, .016, .106), .0009, 700)))
if G_:
    CC, CR = np.array([0, .040, -.018]), np.array([.1045, .1100, .1210])
    def edge_(az):   # where the cap ends: higher in front, with the gap over the strap
        el = 60.
        for _ in range(14): d = dirn(az, el); z = CC[2]+d[2]*CR[2]; a_ = abs((az+180) % 360-180); y = .046+.23*(z+.02)+.036*np.sqrt(max(0, 1-(a_/27)**2)); el = np.degrees(np.arcsin(np.clip((y-CC[1])/CR[1], -.9, .98)))
        return el
    TAG = 'hair'; scalp((0, 1, -.1), [(0, 40), (38, 36), (56, 16), (72, 0), (86, -2), (100, -4), (116, -22), (140, -33), (180, -36)], .010, 26, .0024, 96, 11, swell=.002)
    def layer(a0, a1, el, n, long_, out_, flip, ph, off, cols=104, rows=9):   # one clean sheet that hangs out from under the cap and ends in points
        P = []
        for az in np.linspace(a0, a1, N_(cols)+1):
            u = (az-a0)/(a1-a0)*n+ph; q = 1-abs(2*(u % 1)-1); pt = q**.75; r = np.radians(az); n_ = np.array([np.sin(r), 0, np.cos(r)]); l_ = np.array([np.cos(r), 0, -np.sin(r)]); back = float(ease(70, 150, 180-abs(180-az))); L = (long_[0]+(long_[1]-long_[0])*back)*(.52+.48*pt); row = []
            for t in np.linspace(0, 1, rows): v = t; row.append(C+dirn(az, el)*(Rr+off)+n_*(out_*v**1.4+flip*v**4*pt+.0035*(pt-.5)*min(1, v*3))+l_*(.007*v**2*np.sin(int(u)*2.3))+[0, -L*(v-.30*v**5*pt*(flip > .012)), 0])
            P.append(row)
        hp(clear(P, .004), 'hair', inner='hair', thick=.007, out=(np.array(P)-C)*[1, .15, 1])
    layer(74, 286, 8, 11, (.052, .070), .020, .010, 0, .010); layer(78, 140, 14, 3, (.046, .050), .034, .018, 0, .015, 42); layer(220, 282, 14, 3, (.046, .050), .034, .018, 0, .015, 42)
    for s_, D_ in ((-1, ((64, .062, .016, .006), (80, .046, .019, .014), (54, .040, .012, .004))), (1, ((66, .056, .016, .008), (80, .052, .019, .012)))):
        for a, ln, w, o in D_: fall(s_*a, s_*a, 40, 14, .010, ln, o, w, .010, 0, .006, 24)
    for k_, (a, drop, w, sw, o) in enumerate(((13, .016, .022, .012, .012), (-12, .018, .022, -.010, .014), (2, .022, .022, .008, .018))): fall(a*.8, a, 54, 47, .007+.003*k_, drop, o, w, .010, sw, .006, 32)   # through the gap in the cap
    for a, drop, w, sw in ((-46, .034, .017, -.014), (-33, .030, .018, -.018), (36, .034, .018, .016), (49, .040, .017, .014)): fall(a, a, 52, 34, .010, drop, .014, w, .010, sw, .004, 20)
    TAG = 'head'; CAP = 'cap' if DAY else 'vest'; YEL = 'lining' if DAY else 'trim2'; n = 72 if DAY else 96; AZ = np.linspace(0, 360, n+1); dome = lambda az, el, g=0: CC+dirn(az, el)*(CR+g); seam = lambda az: -.0030*np.exp(-((((az+30) % 60)-30)/2.6)**2); P = np.array([[dome(az, 90-(90-edge_(az))*t, seam(az)*np.sin(pi*min(1, t*1.02))**.5+.003*np.sin(pi*t)) for t in [0, .1, .22, .34, .46, .58, .70, .82, .90, .95, 1]] for az in AZ])
    hp(P, lambda i, j: YEL if j == 9 else CAP, inner=CAP, thick=.005, closed=True); H.append((YEL, mesh(lambda p: ell(p, tuple(CC+[0, CR[1]+.002, 0]), (.012, .006, .012)), CC+[-.016, CR[1]-.008, -.016], CC+[.016, CR[1]+.012, .016], .0018, 400)))
    ST = np.linspace(-29, 29, 13); hp(np.array([[CC+dirn(az, edge_(29)+d-6*np.cos(np.radians(az*3)))*(CR+.003) for d in (-3.5, 0, 3.5)] for az in ST]), YEL, inner=YEL, thick=.0035, out=(0, .2, 1))   # the strap across his forehead
    U = np.linspace(-1, 1, N_(26)+1); PK = []
    for u in U:   # the peak, down the back of his neck
        az = 180+u*50; b0 = CC+dirn(az, edge_(az)+3)*(CR-.001); L = .100*(1-abs(u)**2.6*.62); PK.append([b0+np.array([np.sin(np.radians(az))*.10*v_*L/.100*.35, -.012*v_-.014*v_**2-.030*abs(u)**2*v_, -L*v_]) for v_ in (0, .2, .4, .6, .8, .93, 1)])
    hp(np.array(PK), lambda i, j: YEL if j == 5 else CAP, inner=CAP, thick=.0065, out=(0, 1, -.5))
    for k in (.55, .8): pass
    # his grin: lips round the edge, teeth inside, and a plaster over the nose
    g_ = spline([(-.0315, -.0540), (-.018, -.0605), (0, -.0630), (.018, -.0600), (.0325, -.0515), (.0270, -.0680), (.013, -.0800), (0, -.0830), (-.013, -.0805), (-.0265, -.0695)], 8); fc = lambda p: face(p, False)
    for i_ in range(len(H)-1, -1, -1):
        if H[i_][0] == 'lips': H.pop(i_)
    cutout('lash', g_, [grow(g_, -.0011)], .0022, fc, 0, .0024); cutout('iris2_', grow(g_, -.0008), [], .0012, fc, 0, .003); th_ = spline([(-.0290, -.0560), (-.017, -.0618), (0, -.0642), (.017, -.0612), (.0300, -.0536), (.0265, -.0632), (.014, -.0712), (0, -.0732), (-.014, -.0716), (-.0258, -.0645)], 8); cutout('white', th_, [], .0020, fc, 0, .003); tn = spline([(-.013, -.0790), (0, -.0762), (.013, -.0785), (.008, -.0806), (0, -.0815), (-.008, -.0808)], 7); cutout('lips', tn, [], .0018, fc, 0, .003)
    H[:] = [('mouth' if a_ == 'iris2_' else a_, b_, c_) for a_, b_, c_ in H]
    pl = spline([(-.0235, -.0245), (-.012, -.0195), (0, -.0180), (.012, -.0190), (.0240, -.0230), (.0250, -.0290), (.0235, -.0345), (.012, -.0318), (0, -.0308), (-.012, -.0322), (-.0230, -.0360), (-.0248, -.0300)], 5); cutout('white' if DAY else 'shirt', pl, [], .0024, lambda p: face(p), .0024, .003)
    for s_ in (1, -1):
        L_ = np.array([(.0130, .0185), (.028, .0275), (.045, .0290), (.061, .0210)] if s_ > 0 else [(.0130, .0215), (.028, .0335), (.045, .0375), (.061, .0305)]); c_ = spline(L_, 9, False); t = np.linspace(0, 1, len(c_)); d = np.gradient(c_, axis=0); d /= np.hypot(d[:, 0], d[:, 1])[:, None]; n_ = np.stack([-d[:, 1], d[:, 0]], 1)*(.0046*np.minimum(1, .72+t*3)*(1-.80*t**1.7))[:, None]; flat('lash', np.concatenate([c_+n_, (c_-n_)[::-1]])*[s_, 1], .0026, soft)
    if not DAY:   # old flying goggles
        run(cut('E = lambda p: ell', 'def sharp(')); zE = lambda x, y, g: float(find(lambda p: E(p)-g, np.array([[x, y, -.02]]), np.array([[0, 0, 1.]]), .2, 300)[0])-.02
        for s_ in (1, -1):
            ring_ = lambda rx, ry, g, q=33: [np.array([s_*.0365+np.cos(b)*rx, .001+np.sin(b)*ry, zE(s_*.0365+np.cos(b)*rx, .001+np.sin(b)*ry, g)]) for b in np.linspace(0, 2*pi, q)]
            H.append(('mask', strand(ring_(.0330, .0300, .004), .0062, .0085, lambda c: c-np.array([s_*.0365, .001, .04]), 64, 8, even))); H.append(('trim2', strand(ring_(.0298, .0268, .0115), .0028, .0028, Zf, 64, 6, even)))
            for b in (pi*.25, pi*.75, pi*1.25, pi*1.75): x_, y_ = s_*.0365+np.cos(b)*.0333, .001+np.sin(b)*.0303; z_ = zE(x_, y_, .012); H.append(('gold', mesh(lambda p: ell(p, (x_, y_, z_), (.0030, .0030, .0022)), (x_-.005, y_-.005, z_-.005), (x_+.005, y_+.005, z_+.005), .0011, 120)))
        H.append(('mask', strand([np.array([x_, .004+.003*np.cos(x_*300), zE(x_, .004, .007)]) for x_ in np.linspace(-.008, .008, 5)], .0050, .0050, Zf, 8, 7, even)))
        B_ = np.linspace(np.radians(44), np.radians(316), 33); hp(np.array([[np.array([np.sin(b)*.1035, .006+dy+.012*(1-np.cos(b))*.5, -.016+np.cos(b)*.1240]) for dy in (-.009, 0, .009)] for b in B_]), 'strap', inner='strap', thick=.004)
twice = lambda V: [V, (np.asarray(V)*[-1, 1])[::-1]]
def cleaned(V): V = np.asarray(V, float); return V[np.r_[True, np.linalg.norm(np.diff(V, axis=0), axis=1) > 1e-5]]
def stroke(L, w):   # a mark that starts thick and runs out to nothing
    c = spline(L, 8, False); t = np.linspace(0, 1, len(c)); d = np.gradient(c, axis=0); d /= np.hypot(d[:, 0], d[:, 1])[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1)*(w*(1-.94*t))[:, None]; return cleaned(np.concatenate([c+n, (c-n)[::-1]]))
if V_:
    TAG = 'hair'; scalp((0, 1, -.42), [(0, 33), (36, 30), (56, 18), (72, 4), (86, -4), (100, -10), (116, -28), (140, -42), (180, -48)], .010, 24, .0016, 120, 15, swell=.013)
    # shaggy, in layers from the nape up. every piece lies a little further out than its neighbour, and none of them stands off his head
    for lay, (e0, e1, drop, o0, w, n_, ot_) in enumerate(((66, -38, .058, .012, .031, 10, .010), (74, -18, .066, .017, .034, 10, .012), (82, 4, .070, .022, .036, 9, .013), (87, 24, .060, .026, .036, 7, .012))):
        for i in range(n_):
            a = 78+204*(i+.25+.5*(lay % 2))/n_; j = rng.uniform(-1, 1, 4); side_ = abs(a-180) > 62; fall(a+j[0]*5, a, e0, e1+j[1]*4+(6 if side_ else 0), o0+.0013*(i % 3), drop*(1+.16*j[2])*(1.10 if side_ else 1), ot_+.004*j[3], w, .011, (.010 if a > 180 else -.010)*(1 if side_ else .4), .006+.003*lay, 30)
    # the fringe: parted on his right and swept over to the left
    L_ = .0125
    for a0, a1, e1, drop, out_, sw, w in ((-34, -74, 22, .112, .006, -.004, .024), (-30, -56, 27, .088, .008, -.010, .025), (-24, -38, 31, .068, .010, -.012, .024), (-12, 64, 22, .118, .007, .006, .026), (-12, 46, 28, .096, .010, .014, .027), (-14, 28, 32, .078, .012, .016, .027), (-16, 10, 34, .064, .014, .014, .025), (-20, -8, 35, .054, .014, .006, .021)): L_ += .0016; fall(a0, a1, 82, e1, L_, drop, out_, w, .011, sw, .003)
    for a0, a1, e1, drop, out_, sw, w in ((-15, 36, 30, .092, .015, .020, .013), (-18, 1, 35, .070, .017, .010, .012), (-28, -46, 29, .086, .014, -.014, .012)): L_ += .0018; fall(a0, a1, 74, e1, L_, drop, out_, w, .008, sw, .006)
    for a, o, u in ((150, .020, .010), (205, .024, .014)): r = np.radians(a); n_ = np.array([np.sin(r), 0, np.cos(r)]); b0 = C+dirn(a, 58)*(Rr+.022); piece([b0-n_*.010, b0+n_*o*.4+[0, .004, 0], b0+n_*o+[0, u*.4, 0], b0+n_*o*1.5+[0, -.004, 0]], a, .010, .006, 14)   # two that never lie down
    if DAY: TAG = 'head'; brows([(.0125, .0190), (.026, .0250), (.040, .0270), (.054, .0200)], .0032)
    else:   # the moth: a dark mask with a heavy brow, gold along every edge, two false eyes up on the wings
        TAG = 'head'; run(cut('E = lambda p: ell', 'def mk(')); E = lambda p: ell(p, (0, .004, -.022), (.1045, .208, .1135)); full, brow, HOLE = cleaned(full), cleaned(brow), cleaned(HOLE); eyes = twice(HOLE)
        cutout('lash', grow(HOLE, .0045), [], .0005, soft); cutout('lash', grow(twice(HOLE)[1], .0045), [], .0005, soft)
        cutout('mask', full, eyes, .0036, E, .0055, .003); cutout('mask', brow, [], .0092, E, .0080, .003); cutout('trim', full, [cleaned(grow(full, -.0021))], .0050, E, .0024); cutout('trim', brow, [cleaned(grow(brow, -.0016))], .0104, E, .0020)
        for e_ in eyes: cutout('trim2', cleaned(grow(e_, .0022)), [e_], .0054, E, .0028)
        for s_ in (1, -1):
            m_ = lambda V: np.asarray(V)*[s_, 1]
            for L, w in (([(.0670, .004), (.0720, -.016), (.0718, -.044)], .0021), ([(.0575, -.006), (.0625, -.020), (.0640, -.036)], .0017), ([(.0370, -.0185), (.0405, -.027), (.0410, -.037)], .0014)): cutout('trim2', m_(stroke(L, w)), [], .0050, E, .0016)
        H.append(('mask', mesh(lambda p: chain(p, [(0, .014, .0940), (0, -.010, .0985), (0, -.029, .1062), (0, -.040, .1085)], [.0078, .0070, .0052, .0010], .004), (-.013, -.045, .08), (.013, .026, .116), .0009, 9000))); H.append(('gold', mesh(lambda p: ell(p, (0, .0085, .1035), (.0052, .0100, .0042)), (-.01, -.006, .094), (.01, .022, .110), .0008, 1500)))
        run(cut('# feathered antennae', '# ---- hair'))
if H_:
    def ridged(q): return q
    TAG = 'hair'; scalp(dirn(180, 4), [(0, 44), (30, 43), (48, 38), (60, 26), (72, 12), (84, 3), (98, 0), (114, -20), (140, -36), (180, -42)], .0065, 40, .0016, 160, 16, swell=.003)
    # swept straight back off his forehead: tall in front, close at the sides, and one bright streak
    def swept(phi, e0, rise, w, th, reach, name='hair', off=.008, drop=.020):
        f = np.radians(phi); P = []
        for k, t in enumerate(np.linspace(0, 1, 7)): q = np.radians(e0+(reach-e0)*t); g = f*(1-.30*t); d = np.array([np.sin(g), np.cos(g)*np.sin(q), np.cos(g)*np.cos(q)]); P.append(C+d*(Rr+(off if k else .001)+rise*np.sin(pi*min(1, t*1.35+.10))**.8*(1 if k else 0)))
        P.append(P[-1]+np.array([np.sin(f)*.010, -drop, -.006])); H.append((name, strand(P, w, th, lambda c: (np.asarray(c)-C), N_(34), 6 if DAY else 8, lambda t: (.66+.40*np.sin(pi*min(1, t*.9+.05)))*(1-t**5)**.9+.008)))
    for k, phi in enumerate((-66, -54, 66, 54, -42, 42)): swept(phi, 26-abs(phi)*.06, .008, .021, .012, 172, off=.009+.0012*(k % 3))
    for k, phi in enumerate((-31, 31, -20, 20, -10, 10, 0)): swept(phi, 33, .024+.0030*(k % 3), .0215, .015, 150-6*(k % 2), off=.013+.0016*k, drop=.030)
    for phi, w, o in ((25, .0085, .0275), (33, .0060, .0265)): swept(phi, 33, .0290, w, .008, 142, 'lining2' if DAY else 'trim2', o-.004, .034)
    for s in (-1, 1): fall(s*78, s*78, 40, 8, .006, .040, .003, .013, .007, 0, .001, 18)   # sideburns
    fall(-14, -26, 60, 36, .034, .058, .026, .0080, .006, -.012, -.006, 26)   # and one piece that will not stay back
    for i in range(6): u = (i-2.5)/2.5; b0 = C+dirn(180+u*7, -20)*(Rr+.004); piece([C+dirn(180+u*12, 0)*(Rr+.004), b0+[0, 0, -.004], b0+[u*.010, -.030, -.020], b0+[u*.022, -.064-.010*(i % 2), -.014]], 180, .0125, .010, 16)
    TAG = 'head'; bt_ = C+dirn(180, -20)*(Rr+.006); H.append(('lining2' if DAY else 'trim2', strand([bt_+np.array([np.sin(b)*.0175, -.006+.004*np.cos(b), np.cos(b)*.0125]) for b in np.linspace(0, 2*pi, 15)], .0052, .0052, Yf, 28, 7, even)))
    fl = lambda p: face(p, False)
    if DAY: brows([(.0130, .0130), (.028, .0176), (.045, .0190), (.064, .0125)], .0060)
    else:   # a plain iron mask: a heavy brow, and bars
        run(cut('E = lambda p: ell', 'def sharp(')); run(cut('def sharp(', 'MK = sharp('))
        W_ = sharp([(0, .0310), (.030, .0345), (.062, .0380), (.0890, .0430)], [(.0890, .0430), (.0945, .0150), (.0915, -.0180)], [(.0915, -.0180), (.0830, -.0350), (.0660, -.0400)], [(.0660, -.0400), (.0420, -.0330), (.0200, -.0230), (0, -.0210)]); full = cleaned(np.concatenate([W_, (W_*[-1, 1])[::-1]])); HO_ = cleaned(sharp([(.0120, -.0110), (.024, .0040), (.042, .0110), (.0640, .0145)], [(.0640, .0145), (.057, -.0010), (.043, -.0110), (.026, -.0135), (.0120, -.0110)])); eyes = twice(HO_)
        for e_ in eyes: cutout('lash', cleaned(grow(e_, .0045)), [], .0005, soft)
        cutout('mask', full, eyes, .0036, E, .0065, .003); cutout('strap', full, [cleaned(grow(full, -.0018))], .0050, E, .0024)
        for s_ in (1, -1):
            B_ = sharp([(.0020, .0130), (.026, .0225), (.056, .0290), (.0900, .0400)], [(.0900, .0400), (.0905, .0310), (.0885, .0240)], [(.0885, .0240), (.0560, .0165), (.030, .0105), (.0020, -.0050), (.0020, .0130)]); cutout('gold', cleaned(B_*[s_, 1]), [], .0124, E, .0090, .003)
            for x_ in (.0500, .0600, .0700): cutout('lash', np.array([(x_-.0019, -.0165), (x_+.0019, -.0165), (x_+.0019, -.0325), (x_-.0019, -.0325)])*[s_, 1], [], .0052, E, .0014)
        H.append(('mask', mesh(lambda p: chain(p, [(0, .014, .0900), (0, .002, .0955), (0, -.018, .1010), (0, -.030, .1040)], [.0090, .0082, .0076, .0062], .008), (-.024, -.042, .070), (.024, .046, .120), .0010, 7000)))
    cutout('lips', stroke([(.031, -.055), (.035, -.068), (.041, -.081)], .0013), [], .0008, fl)   # an old scar on his cheek
if RO:
    TAG = 'hair'; wear('hair', '#6b4229', '#2e1a16'); D0 = dirn(16, 74); scalp(D0, [(0, 46), (26, 43), (46, 32), (64, 8), (80, -2), (98, -8), (116, -28), (140, -42), (180, -46)], .010, 26, .0026, 120, 15, swell=.006)
    # past his jaw, parted off the middle, and tucked behind his ears when he remembers. each piece lies a little further out than the one before
    L_ = .0110; wave = lambda az, el0, pts, w, name='hair', th=.011: piece([C+dirn(az*.35+10, 70)*(Rr+.010), C+dirn(az*.8, el0)*(Rr+.016)]+[np.array(p) for p in pts], az, w, th, 34, name=name)
    for az, dr, o in ((180, .158, .010), (162, .162, .012), (-162, .156, .012), (145, .158, .012), (-145, .164, .012), (128, .152, .012), (-128, .150, .012), (112, .140, .010), (-112, .144, .010)):
        r = np.radians(az); n_ = np.array([np.sin(r), 0, np.cos(r)]); b_ = C+dirn(az, -6)*(Rr+.013); wave(az, 34, [b_, b_+n_*(o+.004)+[0, -dr*.34, 0], b_+n_*(o-.004)+[0, -dr*.62, 0], b_+n_*(o+.006)+[0, -dr*.84, 0], b_+n_*(o-.006)+[0, -dr, 0]], .0235)
    for s in (-1, 1):   # down in front of the ears and back behind them
        for a, x, dr, w in ((92, .0, .118, .020), (76, .003, .100, .017)):
            b_ = C+dirn(s*a, 14)*(Rr+.012); k = (.020 if a > 80 else .008); wave(s*a, 46, [b_, b_+[s*(.006+x), -.040, -k*.5], b_+[s*(.002+x), -.040-dr*.42, -k], b_+[s*(.010+x), -.040-dr*.74, -k*.8], b_+[s*(-.002+x), -.040-dr, -k*.2]], w)
    for a0, a1, e1, dr, out_, sw, w in ((20, 52, 30, .074, .014, .018, .020), (18, 40, 34, .060, .020, .022, .020), (14, -46, 31, .088, .013, -.014, .021), (12, -30, 34, .074, .020, -.022, .022), (12, -14, 37, .056, .025, -.030, .020)): L_ += .0022; fall(a0, a1, 72, e1, L_, dr, out_, w, .011, sw, .004)
    fall(14, 6, 70, 38, L_+.003, .062, .030, .0085, .007, -.014, .008)   # the one that is always in his eyes
    TAG = 'head'; brows([(.0140, .0150), (.028, .0192), (.043, .0190), (.059, .0120)], .0036); wear('lash', '#2a1a1c', '#120a0e')
    # (the few days without a razor are in the paint: beard in FACES, viewer.js)
    fl = lambda p: face(p, False)
    # round glasses, a bit big for him, and the pencil he draws on everything with
    wear('specs', '#3b3340', '#17131c'); wear('pencil', '#f0b53a', '#96641c'); wear('tipp', '#f3dcc0', '#a08470'); zf = lambda x, y: float(find(lambda p: fl(p), np.array([[x, y, 0.]]), np.array([[0, 0, 1.]]), .16, 300)[0])
    for s in (-1, 1):
        cx, cy, R0 = s*.0345, -.0035, .0228; z0 = zf(cx, cy+.004)+.0120; tilt = lambda x: -(abs(x)-.0345)*.24; ring_ = [(cx+np.cos(b)*R0, cy+np.sin(b)*R0*.94, z0+tilt(cx+np.cos(b)*R0)) for b in np.linspace(0, 2*pi, 25)]; H.append(('specs', strand(ring_, .0012, .0012, lambda c: np.array([0, 0, 1.]), 30, 5, even)))
        H.append(('specs', strand([(s*(.0345+R0), cy+.006, z0-R0*.24), (s*.0690, .000, .040), (s*.0785, -.001, .0), (s*.0780, -.012, -.022)], .0012, .0024, lambda c: np.array([s*1., 0, 0]), 22, 6, even)))
    H.append(('specs', strand([(-.0125, .004, zf(0, .004)+.0060), (0, .0075, zf(0, .0075)+.0050), (.0125, .004, zf(0, .004)+.0060)], .0012, .0012, lambda c: np.array([0, 0, 1.]), 10, 6, even)))
    a_, b_ = np.array([.0985, .036, .058]), np.array([.1010, .004, -.060]); H.append(('pencil', strand([a_+(b_-a_)*.14, a_+(b_-a_)*.5, b_], .0040, .0040, lambda c: np.array([0, 1., 0]), 10, 6, even))); H.append(('tipp', strand([a_, a_+(b_-a_)*.07, a_+(b_-a_)*.15], .0040, .0040, lambda c: np.array([0, 1., 0]), 6, 6, lambda t: .15+.85*t)))
# ================================================================ their clothes
TAG = 'auto'
def trunk(p, o=0, sx=.138):
    d = loft(p, TORSO)
    for m_ in (-1, 1): d = smin(d, cone(p, (0, 1.485, -.018), (m_*sx, 1.456, -.014), .050, .050), .04)
    return d-o
arm = lambda sd, inn=.045: [np.array(sd[3])+(np.array([-sd[6]*inn, .008, 0])), np.array(sd[3])*.72+np.array(sd[4])*.28, np.array(sd[4]), np.array(sd[4])*.45+np.array(sd[5])*.55, np.array(sd[5])+(np.array(sd[5])-np.array(sd[4]))*.04]
crease = lambda amp, at_=.52, wid=.10: lambda t, th: amp*np.exp(-((t-at_)/wid)**2)*np.sin(t*95+np.sin(th)*1.4)*(.6+.4*np.cos(th))
def sit(f, x, y, g=0, z1=.27): return float(find(lambda p: f(p)-g, np.array([[x, y, 0.]]), np.array([[0, 0, 1.]]), z1, 300)[0])
if X_:
    hips = lambda p, o: smin(trunk(p, o, .130), loft(p, [(.90, 0, -.002, .150+o, .122+o), (.98, 0, -.002, .138+o, .112+o), (1.06, 0, 0, .118+o, .094+o), (1.13, 0, 0, .100+o, .082+o)], 2.1), .03)
    bust = lambda p, o: smin(hips(p, o), ell(ab(p), (.052, 1.335, .062), (.058+o, .052+o, .046+o)), .035); fj = lambda p: bust(p, .014); fs_ = lambda p: bust(p, .005)
    if DAY: wear('blazer', '#2f2a3e', '#100d1c'); wear('lining', '#f2c44e', '#946028'); wear('tights', '#26212f', '#0c0a14'); wear('skirt', '#7a263a', '#331122'); wear('check', '#35203a', '#170c1e'); wear('metal', '#e3bd63', '#84522f'); wear('kicks', '#6a3226', '#2c1412'); wear('soles', '#3a2420', '#170c0c'); wear('tie', '#c23446', '#5e1129')
    n_ = dict(coat='blazer', trim='lining', red='tie', skirt='skirt', check='check', line='lining', legs='tights', gold='metal', shirt='tee') if DAY else dict(coat='coat', trim='trim', red='satin', skirt='trousers', check='plum', line='trim', legs='stripe', gold='gold', shirt='shirt')
    if DAY: wear('tee', '#fdfaf4', '#b6abbc')
    # legs
    for h, k, a, s, e, w, sg in SIDES: put(n_['legs'], mesh(lambda p: np.maximum(slim(p, h, k, a), p[..., 1]-.92), *box(h, a, .10), .0045, 9000 if DAY else 11000))
    # the skirt: knife pleats, woven in a check
    np_ = 16 if DAY else 20; fr = np.array([0, .10, .17, .21, .46, .52, .78, .90]); y0, y1 = (.640, 1.030) if DAY else (.655, 1.030); SK = np.array([(y0, .262, .236), (.80, .214, .184), (.92, .170, .136), (1.03, .121, .096)]) if not DAY else np.array([(y0, .250, .226), (.80, .204, .176), (.92, .164, .132), (1.03, .121, .096)]); B0 = [0, .012, .040, .046, .092, .098, .175, .181, .227, .233, .310, .316, .350]; ys = [y0+b for b in B0]+[y1]; AA = np.concatenate([(k+fr)/np_ for k in range(np_)]+[[1.]])*2*pi
    def fold(a, y): q = (a*np_/(2*pi)) % 1; t = float(ease(y1-.02, y0+.10, y)); return 1+t*(.075*(q/.78 if q < .78 else (1-q)/.22)-.030)+.016*t*np.sin(a*3+1)
    P = np.array([[(np.sin(a)*np.interp(y, SK[:, 0], SK[:, 1])*fold(a, y), y+.010*float(ease(y1, y0, y))*np.sin(a*3+.6), -.004+np.cos(a)*np.interp(y, SK[:, 0], SK[:, 2])*fold(a, y)) for y in ys] for a in AA]); vert = {2: 'line', 3: 'check'}; hor = {2: 'line', 3: 'check', 4: 'line', 7: 'check', 8: 'line', 6: 'skirt', 10: 'line', 11: 'check', 0: 'check'}
    def weave(i, j): c = i % 8; return n_['check'] if j == 0 else n_[hor.get(j, 'skirt')] if hor.get(j) == 'line' else n_['line'] if c == 2 else n_['check'] if (c == 3) or hor.get(j) == 'check' else n_['skirt']
    panel(P, weave, n_['check'], .004, closed=True, tag='skirt')
    if not DAY: AR_ = np.linspace(0, 2*pi, 109); panel(np.array([[(np.sin(a)*(np.interp(y, SK[:, 0], SK[:, 1])*.90+wv*np.cos(a*18)), y, -.004+np.cos(a)*(np.interp(y, SK[:, 0], SK[:, 2])*.90+wv*np.cos(a*18))) for y, wv in ((.740, 0), (.690, .004), (.648, .010), (.628, .013))] for a in AR_]), 'shirt', 'shirt', .003, closed=True, tag='skirt')   # a white frill under it
    if not DAY:   # the coat-tails lie on the skirt and move exactly as it does, so it can never come through them
        TA = np.linspace(66, 294, 77); rad = lambda y, c: float(.003+.009*ease(1.085, 1.0, y))+float(np.interp(y, [.20, .50, SK[0, 0]], [SK[0, c]*1.13, SK[0, c]*1.14, SK[0, c]*1.12]) if y < SK[0, 0] else np.interp(y, SK[:, 0], SK[:, c])*1.085)
        def tail_end(a): d = abs(a-180); return float(np.interp(d, [0, 3, 14, 34, 62, 92, 114], [.93, .80, .40, .285, .47, .74, .93]))
        P = []
        for a in TA:
            r = np.radians(a); e = tail_end(a); row = []
            for t in np.concatenate([np.linspace(0, .90, 13), [.955, .978, 1]]): y = 1.088+(e-1.088)*t; f = 1+.020*np.cos(r*14)*float(ease(1.0, .6, y)); row.append((np.sin(r)*rad(y, 1)*f, y, -.004+np.cos(r)*rad(y, 2)*f))
            P.append(row)
        panel(np.array(P), lambda i, j: 'trim' if j == 13 else 'coat', 'satin', .006, tag='skirt')
    # shirt and jacket
    AF = np.linspace(-1.25, 1.25, N_(26)); panel(np.array([[body(fs_, a, h) for h in np.linspace(1.0, 1.500, N_(16))] for a in AF]), n_['shirt'], thick=.002, out=(0, 0, 1)); shirtcollar(n_['shirt'], (1.488, 1.545), (.058, .050), .05, .034, .026)
    gapj = (lambda h: .012+.68*float(ease(1.20, 1.50, h))+.30*float(ease(1.04, .92, h))) if DAY else (lambda h: .014+.74*float(ease(1.19, 1.49, h))+.62*float(ease(1.13, .98, h)))
    hemj = (lambda a: .925) if DAY else (lambda a: 1.004-.046*float(ease(.3, 1.6, a))); topj = lambda a: 1.492+.018*float(ease(.7, 1.5, a)); wrap(fj, lambda i, j, c, r: n_['trim'] if i in (0, c-1) or j == 0 else n_['coat'], gapj, hemj, topj, 66, 26, n_['coat'], thick=.007)
    Rf = lambda h: float(np.linalg.norm(body(fj, 0., h)[[0, 2]])); hs = (1.200 if DAY else 1.185)+(1.466-(1.200 if DAY else 1.185))*np.array([0, .05, .12, .22, .34, .46, .56, .64, .70, .73, .755, .80, .88, 1])   # lapels: wide, with a notch, turned over
    for s in (-1, 1):
        P = []
        for h in hs: u = (h-hs[0])/(hs[-1]-hs[0]); wd = (.050 if DAY else .058)*np.interp(u, [0, .12, .34, .60, .70, .73, .755, .80, .88, 1], [.02, .34, .72, .98, 1.04, 1.02, .70, .72, .76, .66]); a0 = max(gapj(h)-.012, .002); P.append([body(fj, s*(a0+wd*v/max(Rf(h), .09)), h+.012*v*float(ease(.4, .7, u)), .0085+.0075*np.sin(pi*min(1, v*.9+.12))) for v in (0, .25, .5, .75, .90, 1)])
        panel(np.array(P), (lambda i, j: n_['trim'] if j == 4 else n_['red']) if not DAY else (lambda i, j: n_['trim'] if j == 4 else n_['coat']), n_['coat'], .004, out=(s*.3, 0, 1.))
    P = []   # and the jacket's own collar: up round the neck, folded, and lying on the shoulders all the way into the lapels
    for a in np.linspace(.98, 2*pi-.98, N_(44)): f = min(a, 2*pi-a); o = np.array([np.sin(a), 0, np.cos(a)*1.02]); q = np.array([0, 1.508+.020*float(ease(.8, 2.0, f)), -.016]); P.append([q+o*.064, q+o*.070+[0, .012, 0]]+[body(fj, a, h, g) for h, g in ((1.498, .015), (1.484, .012), (1.472, .010), (1.465, .009))])
    panel(np.array(P), lambda i, j: n_['trim'] if j == 4 else n_['red'] if not DAY else n_['coat'], n_['coat'], .004, tag='chest')
    for sd in SIDES:
        s, sg = np.array(sd[3]), sd[6]; pth = arm(sd); ga = lambda t, th: (.0030*np.cos(th*9)*np.exp(-((t-.16)/.10)**2) if not DAY else 0)+crease(.0036)(t, th)
        ts = np.concatenate([np.linspace(0, .86 if not DAY else .955, N_(24)), [.878, .97] if DAY else []]); ts = np.unique(ts); sleeve(pth, [(0, .050 if DAY else .054), (.09, .058 if DAY else .062), (.24, .053 if DAY else .055), (.52, .046), (.80, .044), (1, .047)], ts, (lambda i, j, m=len(ts): n_['trim'] if j == int(np.searchsorted(ts, .878))-0 and DAY and False else n_['coat']), 24, n_['coat'], .004, ga)
        if DAY: sleeve(pth, [(0, .0475), (1, .0490)], [.880, .892], n_['trim'], 24, None, .003); sleeve(pth, [(0, .0465), (1, .0465)], [.94, .985], n_['shirt'], 24, n_['shirt'], .003)
        else: sleeve(pth, [(.74, .058), (.78, .056), (.92, .050)], [.735, .752, .80, .86, .90], lambda i, j: 'trim' if j == 0 else 'satin', 26, 'satin', .005); sleeve(pth, [(.86, .043), (.94, .049), (1, .060)], [.86, .92, .965, .995], 'shirt', 40, 'shirt', .003, lambda t, th: .0050*float(ease(.88, 1, t))*np.cos(th*10))
    for y in ((1.165, 1.105, 1.045) if DAY else (1.165, 1.110)):
        for s in ((1,) if DAY else (-1, 1)): x = .022 if DAY else .036; ball(n_['gold'], (s*x, y, sit(fj, s*x, y)+.004), (.0105, .0105, .006))
    if DAY:   # a crest on the pocket
        cr = [(.074, 1.292), (.092, 1.297), (.110, 1.292), (.110, 1.264), (.092, 1.240), (.074, 1.264)]; H0 = list(H); H.clear(); cutout('lining', cr, [], .004, fj, .003, .009); cutout('tie', grow(cr, -.0045), [], .0062, fj, .002, .009); q = list(H); H[:] = H0; [put(a_, b_) for a_, b_, _ in q]
    bow(n_['red'], (0, 1.462, sit(fs_, 0, 1.455)+.014), .062 if DAY else .074, .034 if DAY else .042, (.10 if DAY else .105), gem=None if DAY else 'gem', tag='crav', n=1, tz=.030 if DAY else .034)
    if DAY: shoes_ = cut('def shoes(', 'def top(', PS); run(shoes_.replace('.0045, 1300', '.0036, 9000').replace('.0045, 700', '.0036, 5000')); shoes(.98, .98, .020, .074); hands('skin')
    else:
        for h, k, a, s, e, w, sg in SIDES:   # tall boots with a turned-down cuff
            a0, k0 = np.array(a), np.array(k); yaw = sg*11; bt = lambda p: np.maximum(boot(p, k, a, yaw)+.0030, p[..., 1]-.400); put('boots', mesh(bt, a0-(.13, .11, .14), a0+(.15, .34, .26), .0036, 16000)); put('mask', mesh(lambda p: np.maximum(boot(p, k, a, yaw)-.0022, p[..., 1]-.022), a0-(.14, .11, .15), a0+(.16, -.06, .27), .0034, 5000)); lg = [a0+(k0-a0)*t for t in (.55, .70, .85, 1.0)]; sleeve(lg, [(0, .058), (.20, .068), (.45, .075), (1, .070)], [.20, .23, .32, .42, .47], lambda i, j: 'trim' if j == 0 else 'satin', 26, 'satin', .005)
            for y in (.150, .205, .260, .315): c = a0+(k0-a0)*((y-.10)/.43); b = np.array([c[0]+sg*.034, y, c[2]+.2]); z = float(find(bt, np.array([[b[0], y, c[2]]]), np.array([[0, 0, 1.]]), .2, 300)[0])+c[2]; ball('gold', (b[0], y, z), (.0075, .0075, .005))
        hands('glove')
if G_:
    chest = lambda p, o: smin(trunk(p, o), loft(p, [(.92, 0, .002, .142+o, .120+o), (1.05, 0, .004, .142+o, .120+o), (1.20, 0, .004, .144+o, .118+o), (1.32, 0, .002, .150+o, .118+o)], 2.2), .035)
    if DAY: wear('jacket', '#2f2a3e', '#100d1c'); wear('lining', '#ffc83d', '#a8661f'); wear('denim', '#4a5068', '#1b1e30'); wear('kicks', '#e8542e', '#7c2020'); wear('soles', '#fdf9f0', '#b2a8b8'); wear('tee', '#2f9a6a', '#0f4840'); wear('cap', '#1f7a5a', '#0b3532'); wear('metal', '#d9dde8', '#6d7590'); wear('hood', '#c9ccd8', '#73768e'); wear('mouth', '#4a1420', '#4a1420')
    SO_, HO = ('soles', 'hood') if DAY else ('shirt', 'belt'); fh = lambda p: chest(p, .010)
    # a grey hoodie under whatever else he has on
    AF = np.linspace(-1.15 if DAY else -1.45, 1.15 if DAY else 1.45, N_(28)); hoodie = np.array([[body(fh, a, h) for h in np.concatenate([[.915, .945], np.linspace(.95, 1.490, N_(17))])] for a in AF]); panel(hoodie, HO if not DAY else (lambda i, j: 'tee'), thick=.003, out=(0, 0, 1))
    if not DAY: put(HO, mesh(lambda p: smax(smin(ell(p, (0, 1.468, -.140), (.118, .082, .058)), ell(ab(p), (.062, 1.515, -.040), (.044, .040, .084)), .040), -smin(ell(p, (0, 1.580, -.042), (.070, .086, .082)), ell(p, (0, 1.560, -.122), (.066, .066, .040)), .03), .012), (-.15, 1.36, -.23), (.15, 1.58, .08), .0046, 14000 if DAY else 16000), tag='chest')
    if not DAY: put('mask', strand([(0, 1.468+.082*np.sin(t), -.141-.0585*np.cos(t)) for t in np.radians(np.linspace(62, -45, 8))], .0030, .0030, lambda c: np.array([0, .3, -1.]), 20, 6, even), tag='chest')   # the seam down his hood
    if DAY: shirtcollar('cap', (1.490, 1.545), (.068, .063), .30, .034, .024)
    else: put(HO, strand([(np.sin(b)*.064, 1.512+.014*(-np.cos(b)), -.016+np.cos(b)*.069) for b in np.linspace(0, 2*pi, 25)], .0130, .0200, Yf, 40, 7, even), tag='chest')
    if not DAY:
        H0 = list(H); H.clear(); cutout(HO, [(-.105, .965), (.105, .965), (.105, 1.030), (.070, 1.105), (-.070, 1.105), (-.105, 1.030)], [], .007, fh, .006, .010); q = list(H); H[:] = H0; [put(a_, b_) for a_, b_, _ in q]   # the pocket of his hoodie
    for s in (() if DAY else (-1, 1)): zz = lambda y: sit(fh, s*.034, y)+.004; L_ = .10 if s > 0 else .13; put(SO_, strand([(s*.040, 1.478, zz(1.47)+.010), (s*.036, 1.430, zz(1.43)+.004), (s*.034, 1.462-L_, zz(1.462-L_)+.002)], .0042, .0042, Zf, 12, 6, even), tag='crav'); ball('metal' if DAY else 'gold', (s*.034, 1.455-L_, zz(1.455-L_)+.002), (.0052, .0100, .0052))
    fv = lambda p: smin(chest(p, .034 if not DAY else .026), ell(ab(p), (.140, 1.452, -.014), (.052, .050, .058)), .04); gapv = (lambda h: .34+.22*float(ease(1.25, 1.48, h))+.05*float(ease(1.05, .9, h))) if not DAY else (lambda h: .50+.22*float(ease(1.25, 1.48, h))+.12*float(ease(1.1, .9, h)))
    if not DAY:   # the team jacket: blouson body, striped rib at the hem, pale sleeves pushed up
        bl = lambda a, h: .016*np.sin(np.pi*np.clip((h-.985)/.16, 0, 1))+.0030*np.sin(h*75+np.sin(a*2)*1.5)*np.clip((1.15-h)/.15, 0, 1); wrap(fv, 'coat', gapv, lambda a: .985, lambda a: 1.488+.012*float(ease(.7, 1.5, a)), 58, 24, 'plum', thick=.008, puff=bl)
        rb = lambda p: chest(p, .026); Tn = np.linspace(0, 1, N_(150)+1); gp = gapv(.95); panel(np.array([[body(rb, gp+t*(2*pi-2*gp), h, .0022*np.cos(t*2*pi*56)) for h in (.930, .942, .950, .962, .970, .988)] for t in Tn]), lambda i, j: 'trim2' if j in (1, 3) else 'coat', 'coat', .006)
        P = []   # the collar, stood up, growing out of the neck of the jacket
        gt = gapv(1.476); A_ = np.linspace(gt, 2*pi-gt, N_(40)); B_ = body(fv, A_, 1.476, .004)
        for a, b_ in zip(A_, B_): f = min(a, 2*pi-a); o = np.array([np.sin(a), 0, np.cos(a)]); q = np.array([0, b_[1], -.016])+o*min(np.linalg.norm((b_-[0, 0, -.016])[[0, 2]]), .104); up_ = .034; P.append([q+o*.003*t+[0, up_*t-.004, 0] for t in (0, .3, .42, .58, .70, 1)])
        panel(np.array(P), lambda i, j: 'trim2' if j in (1, 3) else 'coat', 'coat', .007, tag='chest')
        for y in (1.40, 1.30, 1.20, 1.10, 1.02):
            for s in (-1, 1): a_ = gapv(y)+.085; q = body(fv, s*a_, y, .003+float(bl(a_, y))); ball('gold', q, (.0092, .0092, .0062))
        G1 = [[(1, .98), (.98, .66), (.70, .66), (.70, .74), (.32, .74), (.28, .68), (.28, .32), (.32, .26), (.70, .26), (.70, .38), (.54, .38), (.54, .58), (1, .58), (1, .16), (.84, 0), (.16, 0), (0, .16), (0, .84), (.16, 1)]]; lettering('trim2', G1, fv, (.102, 1.265), .070, 0, .004)
        for sd in SIDES:   # sleeves
            pth = arm(sd, .050); ts = np.linspace(0, .74, N_(24)); sleeve(pth, [(0, .060), (.10, .078), (.30, .078), (.52, .066), (.64, .073), (.74, .056)], ts, 'satin', 32, 'satin', .005, lambda t, th: crease(.0080)(t, th)+crease(.0045, .24, .10)(t, th)+crease(.0055, .68, .06)(t, th)); sleeve(pth, [(0, .054), (1, .054)], [.735, .755, .765, .785, .795, .815], lambda i, j: 'trim2' if j in (1, 3) else 'coat', 40, 'coat', .006, lambda t, th: .0018*np.cos(th*20))
            tf = np.linspace(0, .40, 90); D_ = sleeve(pth, [(0, .060), (.10, .078), (.30, .078), (.52, .066), (.64, .073), (.74, .056)], tf, '', 32, bump=lambda t, th: crease(.0080)(t, th)+crease(.0045, .24, .10)(t, th)+crease(.0055, .68, .06)(t, th), dry=True)   # piping, exactly where the sleeve comes out of the jacket
            in_ = fv(D_.astype(np.float32))-.0010 < 0; e0 = [D_[k, 89-np.argmax(in_[k][::-1])] for k in range(len(D_)-1)]; e0 = np.array([np.mean([e0[(k+d) % len(e0)] for d in (-1, 0, 1)], 0) for k in range(len(e0))]); m_ = e0.mean(0); put('trim2', strand(list(e0[::2])+[e0[0]], .0046, .0046, lambda c: np.asarray(c)-m_, 60, 6, even))
            e_, w_ = np.array(sd[4]), np.array(sd[5]); put('skin', mesh(lambda p: chain(p, [tuple(e_*.7+w_*.3), tuple(w_)], [.044, .032], .02), *box(sd[4], sd[5], .07), .0036, 6000)); sleeve([np.array(sd[3])*0+e_, e_*.5+w_*.5, w_+(w_-e_)*.10], [(0, .046), (.80, .043), (1, .046)], [.76, .80, .87, .91, .96], lambda i, j: 'strap' if j in (1, 2) else 'glove', 24, 'glove', .005)
        gl = lambda p: rh(p)-.0068; w = np.array(WR); G2 = mesh(gl, w-(.17, .22, .08), w+(.06, .05, .12), .0028, 24000)   # keeper's gloves, much too big
        for m_, tg in ((1, 'handR'), (-1, 'handL')): put('glove', G2 if m_ > 0 else (G2[0]*np.float32([-1, 1, 1]), G2[1][:, ::-1], G2[2]*np.float32([-1, 1, 1])), tag=tg)
        # long shorts, striped socks, knee pads
        for h, k, a, s, e, w, sg in SIDES:
            rows = [1.02, .96, .90, .84, .78, .72, .66, .615, .600, .580, .570]; cx = np.interp(rows, [.57, .75, .90, 1.02], [.102, .094, .074, .050]); rx = np.interp(rows, [.57, .75, .90, .97, 1.02], [.106, .100, .098, .094, .078]); rz = np.interp(rows, [.57, .75, .90, .97, 1.02], [.104, .106, .114, .112, .096]); n = N_(34); TH = np.linspace(0, 2*pi, n+1)
            P = np.array([[(sg*max(.0015, cx[j]+np.cos(t)*rx[j]*(1+.020*np.sin(t*5+y*18)*float(ease(.95, .6, y)))), y, .004*(1-(y-.57))+np.sin(t)*rz[j]*(1+.022*np.cos(t*4+y*22)*float(ease(.95, .6, y)))) for j, y in enumerate(rows)] for t in TH]); panel(P, lambda i, j: 'trim2' if j == 8 else 'shirt' if min(i, n-1-i) < max(1, N_(2)) and j < 8 else 'trousers', 'trousers', .006, closed=True)
            K, A0 = np.array(k), np.array(a); put('skin', mesh(lambda p: np.maximum(np.maximum(smin(chain(p, [h, k], [.070, .054], .03), chain(p, [k, a], [.054, .040], .02), .02), p[..., 1]-.70), .36-p[..., 1]), *box((h[0], .72, 0), (a[0], .34, 0), .10), .0045, 5000))
            leg = [A0+[0, .015, 0], A0*.72+K*.28, A0*.45+K*.55+[0, 0, -.006], A0*.10+K*.90]; ts = [0, .10, .20, .34, .48, .60, .66, .70, .76, .80, .86, .872, .93, .985, 1]; sleeve(leg, [(0, .044), (.12, .044), (.30, .050), (.58, .064), (.80, .060), (.86, .058), (.875, .064), (1, .063)], ts, lambda i, j: 'trim2' if j in (6, 8) else 'coat' if j in (7, 11, 12, 13) else 'shirt', 24, 'shirt', .005, lambda t, th: crease(.0035, .12, .10)(t, th))
            kc = K+[0, -.002, .050]; put('strap', mesh(lambda p: ell(p, tuple(kc), (.057, .078, .032)), kc-(.08, .10, .06), kc+(.08, .10, .06), .0032, 14000)); cp_ = kc+[0, 0, .012]; put('mask', mesh(lambda p: ell(p, tuple(cp_), (.045, .060, .034)), cp_-(.06, .08, .05), cp_+(.06, .08, .05), .0026, 14000))
            for dy in (-.040, .040): sleeve([K+[0, dy-.02, 0], K+[0, dy, 0], K+[0, dy+.02, 0]], [(0, .0685), (1, .0685)], [.28, .72], 'strap', 22, 'strap', .004)
        trainers('boots', 'shirt', 'trim2', 'shirt', 1.12, 1.20, .150)
        # a whistle, and the lid of a dustbin on his back
        TAG = 'crav'; zz = lambda x, y: sit(fh, x, y)+.004; put('strap', strand([(-.062, 1.49, .062), (-.044, 1.42, zz(-.044, 1.42)), (0, 1.345, zz(0, 1.345)+.002), (.044, 1.42, zz(.044, 1.42)), (.062, 1.49, .062)], .0040, .0040, Zf, 34, 6, even)); z0 = zz(0, 1.325)+.006; put('trim2', mesh(lambda p: smin(np.maximum(np.hypot(p[..., 0], p[..., 1]-1.322)-.0170, np.abs(p[..., 2]-z0)-.0085)-.0015, smax(smax(np.abs(p[..., 0]-.020)-.020, np.abs(p[..., 1]-1.333)-.0062, .003), np.abs(p[..., 2]-z0)-.0080, .003), .003), (-.026, 1.295, z0-.02), (.048, 1.350, z0+.02), .0020, 5000)); TAG = 'auto'
        lc = np.array([0, 1.225, -.222]); RR = [0, .030, .070, .098, .104, .112, .118, .150, .172, .178, .186, .205, .214, .220, .218]; dz = lambda r: -.034*(1-(r/.22)**2)-.0070*np.exp(-((r-.106)/.007)**2)-.0070*np.exp(-((r-.179)/.007)**2)+.010*float(ease(.206, .220, r)); TH = np.linspace(0, 2*pi, N_(44)+1); panel(np.array([[lc+[np.sin(t)*r, np.cos(t)*r, dz(r)] for r in RR] for t in TH]), lambda i, j: 'gold' if j in (3, 4, 5, 8, 9, 12, 13) else 'mask', 'mask', .006, closed=True, out=(0, 0, -1), tag='chest'); put('mask', strand([lc+[np.sin(t)*.220, np.cos(t)*.220, .006] for t in TH], .0075, .0075, Zf, 60, 7, even), tag='chest')
        put('strap', strand([lc+[-.052, 0, -.030], lc+[-.040, 0, -.068], lc+[.040, 0, -.068], lc+[.052, 0, -.030]], .0100, .0100, Yf, 22, 8, even), tag='chest'); [put('gold', mesh(lambda p: ell(p, tuple(lc+[s*.054, 0, -.036]), (.014, .014, .008)), lc+[s*.054-.018, -.018, -.05], lc+[s*.054+.018, .018, -.02], .0026, 300), tag='chest') for s in (-1, 1)]
    else:   # the school blazer worn all wrong: open, sleeves shoved up, tie at half mast
        wrap(fv, lambda i, j, c, r: 'lining' if i in (0, c-1) or j == 0 else 'jacket', gapv, lambda a: .900, lambda a: 1.490+.014*float(ease(.7, 1.5, a)), 50, 22, 'jacket', thick=.007, puff=lambda a, h: .0035*np.sin(h*60+np.sin(a*2)*1.5)*np.clip((1.15-h)/.2, 0, 1)); hs = 1.10+(1.482-1.10)*np.array([0, .05, .12, .22, .34, .46, .56, .64, .70, .73, .755, .80, .88, 1])
        for s in (-1, 1):
            P = []
            for h in hs: u = (h-hs[0])/(hs[-1]-hs[0]); wd = .054*np.interp(u, [0, .12, .34, .60, .70, .73, .755, .80, .88, 1], [.02, .34, .72, .98, 1.04, 1.02, .70, .72, .76, .66]); P.append([body(fv, s*(gapv(h)-.012+wd*v/.13), h+.012*v*float(ease(.4, .7, u)), .0085+.0075*np.sin(pi*min(1, v*.9+.12))) for v in (0, .3, .6, .90, 1)])
            panel(np.array(P), lambda i, j: 'lining' if j == 3 else 'jacket', 'jacket', .004, out=(s*.3, 0, 1.))
        P = []
        for a in np.linspace(.90, 2*pi-.90, N_(24)): f = min(a, 2*pi-a); o = np.array([np.sin(a), 0, np.cos(a)*1.02]); q = np.array([0, 1.510+.020*float(ease(.8, 2.2, f)), -.016]); P.append([q+o*.076, q+o*.083+[0, .014, 0], q+o*.093+[0, .002, 0], q+o*.112+[0, -.024, 0], q+o*.118+[0, -.032, 0]])
        panel(np.array(P), 'jacket', 'jacket', .005, tag='chest')
        tz_ = lambda x, y: sit(fh, x, y)+.006; TP = [(.004, 1.432, .010), (.006, 1.36, .015), (.010, 1.28, .019), (.013, 1.21, .022), (.014, 1.185, .012), (.0145, 1.165, .001)]; panel(np.array([[(x+v*w_, y, tz_(x, y)+.004*(1-v*v)) for x, y, w_ in TP] for v in (-1, -.5, 0, .5, 1)]), lambda i, j: 'jacket' if j == 1 else 'lining', 'lining', .003, out=(0, 0, 1), tag='crav'); put('lining', strand([(.002, 1.462, tz_(0, 1.46)+.004), (.004, 1.426, tz_(0, 1.43)+.004)], .017, .012, Zf, 8, 10, lambda t: 1.05-.42*t), tag='crav')
        cr = [(.082, 1.342), (.101, 1.347), (.120, 1.342), (.120, 1.313), (.101, 1.288), (.082, 1.313)]; H0 = list(H); H.clear(); cutout('lining', cr, [], .016, fv, .003, .009); cutout('tie', grow(cr, -.0045), [], .0182, fv, .002, .009); q = list(H); H[:] = H0; [put(a_, b_) for a_, b_, _ in q]; wear('tie', '#c23446', '#5e1129')
        put('lining', strand([(-.058, 1.500, .050), (-.034, 1.470, sit(fh, -.034, 1.46)+.004), (0, 1.450, sit(fh, 0, 1.45)+.006), (.034, 1.470, sit(fh, .034, 1.46)+.004), (.058, 1.500, .050)], .0075, .0035, Zf, 16, 6, even), tag='chest')
        for sd in SIDES:
            pth = arm(sd, .050); ts = np.linspace(0, .66, 15); sleeve(pth, [(0, .058), (.10, .074), (.30, .070), (.52, .062), (.66, .062)], ts, 'jacket', 24, 'jacket', .005, lambda t, th: crease(.0060)(t, th)+crease(.0045, .62, .05)(t, th)); sleeve(pth, [(.60, .068), (.70, .066)], [.625, .645, .675, .695], 'jacket', 24, 'jacket', .005); e_, w_ = np.array(sd[4]), np.array(sd[5]); put('skin', mesh(lambda p: chain(p, [tuple(e_), tuple(w_)], [.046, .032], .02), *box(sd[4], sd[5], .07), .0045, 4500)); sleeve([e_, e_*.5+w_*.5, w_], [(0, .038), (1, .038)], [.86, .90, .935, .97], lambda i, j: 'lining' if j == 1 else 'cap', 20, 'cap', .004)
        run(cut('def jeans(', 'def shoes(', PS).replace('.0055, 6200', '.0048, 22000')); jeans(.082, .068, .064, y0=.150, hip=1.0)
        for h, k, a, s, e, w, sg in SIDES: A0, K = np.array(a), np.array(k); sleeve([A0+[0, .02, 0], A0+(K-A0)*.12+[0, .01, 0], A0+(K-A0)*.30], [(0, .070), (1, .072)], [.24, .30, .62, .68], 'denim', 24, 'denim', .006); put('soles', mesh(lambda p: np.maximum(chain(p, [a, k], [.042, .050], .02), p[..., 1]-.22), *box(a, (a[0], .22, a[2]), .07), .0050, 2500))
        trainers('kicks', 'soles', 'lining', 'soles', 1.10, 1.16, .128); hands('skin')
def legs(rows, who, inner, tag=None, around=36, creaseat=(.50, .20), amp=.0045, clampy=.80):
    """a pair of trousers. rows: (height, how wide, how deep). each leg is a tube round the bones and they meet in the middle. who(i, j, n): colours, i counts from the outside seam"""
    INS = 'inseam' if DAY else 'satin' if V_ else 'stripe'   # the inside of the leg is always in shade
    n = N_(around); TH = np.linspace(0, 2*pi, n+1); q_ = spline([(y*1., x) for y, x, _ in rows], 3, False); z_ = spline([(y*1., z) for y, _, z in rows], 3, False); rows = [(a_[0], a_[1], b_[1]) for a_, b_ in zip(q_, z_)]
    for h, k, a, s, e, w, sg in SIDES:
        Y = np.array([a[1], k[1], h[1], 1.03]); X = np.array([abs(a[0]), abs(k[0]), abs(h[0]), abs(h[0])*.62]); Z = np.array([a[2], k[2], h[2], 0]); P = []; FLAT_ = []
        for t in TH:
            row = []; FLAT_.append([])
            for y, rx, rz in rows: f = sum(amp*np.exp(-((y-c)/.055)**2)*np.sin(y*105+np.sin(t+sg)*1.6)*(.6+.4*np.cos(t-1)) for c in creaseat); x = np.interp(y, Y, X)+np.cos(t)*(rx+f)*(1-(.24*float(ease(.88, .74, y)*ease(.40, .52, y)) if np.cos(t) < 0 else 0)); FLAT_[-1].append(y > clampy and x <= .0015); row.append((sg*max(.0015 if y > clampy else -9, x), y, np.interp(y, Y, Z)+np.sin(t)*(rz+f)))
            P.append(row)
        panel(np.array(P), (lambda i, j: INS if FLAT_[i][j] and FLAT_[i+1][j] and FLAT_[i][j+1] and FLAT_[i+1][j+1] else who if isinstance(who, str) else who(min(i, n-1-i), j, n)), inner, .005, closed=True, tag=tag)
def ringbelt(f, h, wide, who, g, a0=0, a1=2*pi, tilt=0, tag=None, thick=.005, cols=60):
    A_ = np.linspace(a0, a1, N_(cols)+1); H_ = np.array([-1, -.72, -.70, .70, .72, 1])*wide; panel(np.array([[body(f, a, h+q+tilt*np.sin(a), g) for q in H_] for a in A_]), who if isinstance(who, str) else (lambda i, j: who(j)), who if isinstance(who, str) else who(2), thick, closed=abs(a1-a0-2*pi) < 1e-6, tag=tag)
def behind(f): return lambda p: f(p*np.array([-1, 1, -1], np.float32))
def sewn(name, V, f, g, wall=.004, back=False, tag=None, gap=.008, holes=()):
    """a flat shape sewn on, in front or on his back"""
    H0 = list(H); H.clear(); cutout(name, cleaned(V), list(holes), g, behind(f) if back else f, wall, gap); q = list(H); H[:] = H0
    for a_, b_, _ in q: put(a_, (np.asarray(b_[0])*np.float32([-1, 1, -1]), b_[1], np.asarray(b_[2])*np.float32([-1, 1, -1])) if back else b_, tag=tag)
def lapels(f, gap, h0, h1, wide, who, back, R_=.13, g=.0085):
    hs = h0+(h1-h0)*np.array([0, .05, .12, .22, .34, .46, .56, .64, .70, .73, .755, .80, .88, 1])
    for s in (-1, 1):
        P = []
        for h in hs: u = (h-hs[0])/(hs[-1]-hs[0]); wd = wide*np.interp(u, [0, .12, .34, .60, .70, .73, .755, .80, .88, 1], [.02, .34, .72, .98, 1.04, 1.02, .70, .72, .76, .66]); P.append([body(f, s*(max(gap(h)-.012, .002)+wd*v/R_), h+.012*v*float(ease(.4, .7, u)), g+.0075*np.sin(pi*min(1, v*.9+.12))) for v in (0, .25, .5, .75, .90, 1)])
        panel(np.array(P), lambda i, j: who[1] if j == 4 else who[0], back, .004, out=(s*.3, 0, 1.))
def skirts(SK, who, inner, a0, a1, end, top=1.088, first=.003, flare=.009, trim=None, waves=14, tag='skirt', cols=76):
    """the part of a coat below the waist. it goes with the legs as one bell"""
    SK = np.array(SK); P = []; ts = np.concatenate([np.linspace(0, .90, N_(13)), [.955, .978, 1]])
    for a in np.linspace(a0, a1, N_(cols)+1):
        r = np.radians(a); e = float(end(abs(a-180))); row = []
        for t in ts: y = top+(e-top)*t; f = 1+.020*np.cos(r*waves)*float(ease(1.0, .6, y)); q = [first+flare*float(ease(top, 1.0, y))+float(np.interp(y, SK[:, 0], SK[:, c])) for c in (1, 2)]; row.append((np.sin(r)*q[0]*f, y, -.004+np.cos(r)*q[1]*f))
        P.append(row)
    nc, nr = len(P)-1, len(ts)-1; panel(np.array(P), (lambda i, j: trim if trim and (j == nr-2 or i in (0, nc-1)) else who), inner, .006, tag=tag)
if V_:
    slimhips = lambda p, o: smin(trunk(p, o, .146), loft(p, [(.90, 0, -.002, .146+o, .118+o), (.98, 0, -.002, .138+o, .110+o), (1.06, 0, 0, .124+o, .098+o), (1.13, 0, 0, .114+o, .090+o)], 2.1), .03); fw_ = lambda p: slimhips(p, .006)
    if DAY:   # a navy hoodie, undone, over a plain white shirt
        for k_, a_, b_ in (('denim', '#3a3f55', '#171927'), ('inseam', '#282b3c', '#11131d'), ('kicks', '#f2f0ee', '#a5a2b8'), ('soles', '#ffffff', '#b9b6cc'), ('tee', '#ffffff', '#b4b2cd'), ('hoodie', '#414a72', '#1b2038'), ('lining', '#79cdb0', '#357c6d'), ('metal', '#d5d9e6', '#7d8299'), ('laces', '#79cdb0', '#357c6d'), ('rib', '#343b5e', '#151a2f')): wear(k_, a_, b_)
        legs([(1.03, .080, .096), (.97, .092, .108), (.90, .094, .112), (.82, .088, .102), (.74, .080, .092), (.66, .073, .084), (.58, .067, .077), (.52, .063, .074), (.46, .060, .071), (.40, .057, .069), (.34, .054, .066), (.28, .052, .062), (.22, .051, .060), (.17, .052, .060), (.150, .053, .061), (.140, .053, .061), (.120, .053, .061)], lambda i, j, n: 'denim', 'denim')
        for h, k, a, s, e, w, sg in SIDES: put('tee', mesh(lambda p: np.maximum(chain(p, [a, k], [.040, .050], .02), p[..., 1]-.20), *box(a, (a[0], .20, a[2]), .07), .0050, 2500))
        AF = np.linspace(-1.2, 1.2, N_(28)); ft_ = lambda p: slimhips(p, .009); panel(np.array([[body(ft_, a, h, .0025*np.sin(h*60+a*3)*float(ease(1.2, 1.0, h))) for h in np.linspace(.940, 1.492, N_(20))] for a in AF]), 'tee', 'tee', .003, out=(0, 0, 1)); put('tee', strand([(np.sin(b)*.063, 1.500+.014*(-np.cos(b)), -.016+np.cos(b)*.068) for b in np.linspace(0, 2*pi, 25)], .0085, .0060, Yf, 40, 7, even), tag='chest')
        fh_ = lambda p: slimhips(p, .024); gph = lambda h: .30+.26*float(ease(1.22, 1.49, h))+.08*float(ease(1.08, .92, h)); bl = lambda a, h: .012*np.sin(pi*np.clip((h-.955)/.14, 0, 1))+.0028*np.sin(h*70+np.sin(a*2)*1.6)*np.clip((1.18-h)/.18, 0, 1)
        wrap(fh_, lambda i, j, c, r: 'metal' if i in (0, c-1) else 'hoodie', gph, lambda a: .955, lambda a: 1.486+.014*float(ease(.7, 1.5, a)), 58, 24, 'lining', thick=.007, puff=bl, edge=.006)
        fr = lambda p: slimhips(p, .018); gp = gph(.93); Tn = np.linspace(0, 1, N_(130)+1); panel(np.array([[body(fr, gp+t*(2*pi-2*gp), h, .0016*np.cos(t*2*pi*50)) for h in (.905, .918, .938, .958)] for t in Tn]), 'rib', 'rib', .006)
        for s in (-1, 1): V_p = [(s*.060, .965), (s*.150, .965), (s*.150, 1.030), (s*.118, 1.095), (s*.060, 1.105)]; sewn('hoodie', V_p, lambda p: fh_(p)-.010, .0055, .006, gap=.010)   # pockets
        put('hoodie', mesh(lambda p: smax(smin(ell(p, (0, 1.468, -.122), (.108, .080, .054)), ell(ab(p), (.066, 1.512, -.034), (.040, .042, .082)), .042), -smin(ell(p, (0, 1.580, -.040), (.070, .086, .084)), ell(p, (0, 1.558, -.108), (.062, .064, .038)), .03), .012), (-.15, 1.36, -.21), (.15, 1.58, .08), .0044, 15000), tag='chest'); put('lining', strand([(0, 1.468+.080*np.sin(t), -.1225-.0545*np.cos(t)) for t in np.radians(np.linspace(58, -40, 8))], .0026, .0026, lambda c: np.array([0, .3, -1.]), 20, 6, even), tag='chest')
        for s in (-1, 1): z_ = lambda x, y: sit(fh_, x, y)+.006; put('laces', strand([(s*.066, 1.480, .070), (s*.074, 1.440, z_(s*.074, 1.44)), (s*.078, 1.38, z_(s*.078, 1.38)), (s*.076, 1.30-.02*(s > 0), z_(s*.076, 1.30))], .0044, .0044, Zf, 16, 6, even), tag='chest'); ball('metal', (s*.076, 1.292-.02*(s > 0), z_(s*.076, 1.292)), (.0052, .0095, .0052))
        for sd in SIDES: pth = arm(sd, .040); ts = np.linspace(0, .93, N_(34)); sleeve(pth, [(0, .056), (.10, .069), (.28, .062), (.52, .056), (.74, .054), (.88, .056), (.93, .046)], ts, 'hoodie', 44, 'hoodie', .005, lambda t, th: crease(.0050)(t, th)+crease(.0050, .84, .08)(t, th)); sleeve(pth, [(0, .0475), (1, .0465)], [.925, .945, .985, 1.0], 'rib', 40, 'rib', .005, lambda t, th: .0014*np.cos(th*20))
        trainers('kicks', 'soles', 'lining', 'laces', 1.06, 1.06, .120); hands('skin')
    else:   # the moth thief: a cutaway tailcoat, a pale waistcoat, a wing down his back
        legs([(1.03, .080, .096), (.97, .090, .105), (.90, .091, .108), (.82, .085, .098), (.74, .077, .088), (.66, .070, .080), (.58, .063, .072), (.52, .059, .069), (.46, .057, .067), (.38, .054, .064)], lambda i, j, n: 'stripe' if i < 1 else 'trim' if i == 1 else 'trousers', 'trousers', around=52)
        for h, k, a, s, e, w, sg in SIDES:
            a0, k0 = np.array(a), np.array(k); yaw = sg*11; bt = lambda p: np.maximum(boot(p, k, a, yaw)+.0010, p[..., 1]-.420); put('boots', mesh(bt, a0-(.13, .11, .14), a0+(.15, .36, .26), .0036, 17000)); put('mint', mesh(lambda p: np.maximum(boot(p, k, a, yaw)-.0024, p[..., 1]-.020), a0-(.14, .11, .15), a0+(.16, -.06, .27), .0034, 5000)); lg = [a0+(k0-a0)*t for t in (.55, .75, .95, 1.10)]
            sleeve(lg, [(0, .060), (.30, .068), (.62, .078), (1, .080)], [.24, .27, .40, .54, .60], lambda i, j: 'gold' if j == 0 else 'boots', 28, 'satin', .006); sleeve([a0+(k0-a0)*t for t in (.10, .20, .30)], [(0, .0530), (1, .0515)], [.36, .50, .64], 'gold', 24, 'gold', .004); ball('gold', a0+(k0-a0)*.20+[0, 0, .055], (.0105, .0130, .0060))
        AF = np.linspace(-1.35, 1.35, N_(36)); wt = lambda a: 1.330+.075*min(1, abs(a)/.62)+.05*float(ease(.6, 1.2, abs(a))); wb = lambda a: .985-.030*np.exp(-((abs(a)-.26)/.16)**2)+.030*float(ease(.5, 1.3, abs(a))); fv_ = lambda p: slimhips(p, .009)
        panel(np.array([[body(fv_, a, wb(a)+(wt(a)-wb(a))*t) for t in np.concatenate([[0, .02], np.linspace(.02, .985, N_(15))[1:], [1]])] for a in AF]), lambda i, j: 'gold' if j in (0,) else 'vest', 'vest', .004, out=(0, 0, 1)); AF = np.linspace(-.9, .9, N_(20)); panel(np.array([[body(lambda p: slimhips(p, .003), a, h) for h in np.linspace(1.28, 1.500, 9)] for a in AF]), 'shirt', thick=.002, out=(0, 0, 1))
        put('vest', strand([body(fv_, 0., h, .001) for h in np.linspace(.99, 1.33, 9)], .0030, .0022, Zf, 18, 6, even))
        for y in (1.045, 1.105, 1.165, 1.225, 1.285):
            for s in (-1, 1): x = s*(.021+.012*float(ease(1.1, 1.3, y))); ball('gold', (x, y, sit(fv_, x, y)+.002), (.0078, .0078, .0048), .0016, 500)
        # the coat: open from the collar down, nipped at the waist, long behind
        fc_ = lambda p: slimhips(p, .018); gpc = lambda h: float(np.interp(h, [.98, 1.05, 1.12, 1.18, 1.25, 1.35, 1.44, 1.50], [1.02, .66, .44, .38, .42, .54, .62, .66]))
        wrap(fc_, lambda i, j, c, r: 'trim' if i in (0, c-1) or j == 0 else 'coat', gpc, lambda a: 1.030-.024*float(ease(.6, 1.6, a)), lambda a: 1.490+.014*float(ease(.7, 1.5, a)), 62, 24, 'satin', thick=.007)
        skirts([(.40, .205, .200), (.70, .188, .172), (.85, .172, .148), (.95, .158, .130), (1.03, .150, .121), (1.09, .143, .113)], 'coat', 'satin', 84, 276, lambda d: np.interp(d, [0, 3, 12, 30, 58, 96], [.92, .82, .640, .560, .760, 1.010]), 1.080, .004, .006, 'trim')
        lapels(fc_, gpc, 1.170, 1.462, .062, ('satin', 'trim'), 'satin')
        CO = lambda u, v: (lambda a, h, r, pt: (np.sin(a)*(.074*r+pt*v), 1.470+.022*(1-abs(u))+h*v+pt*v*.3, -.016-np.cos(a)*(.070*r)+pt*v))(np.radians(u*140), .104-.040*abs(u)**3+.012*np.cos(np.radians(u*280)), 1+.34*v**1.6, .040*max(0, abs(u)-.80)/.20)
        panel(np.array([[CO(u, v) for v in (0, .2, .4, .6, .78, .90, .955, 1)] for u in np.linspace(-1, 1, N_(64))]), lambda i, j: 'trim' if j == 6 else 'coat', 'satin', .006, tag='chest')
        for sd in SIDES:
            pth = arm(sd, .040); sleeve(pth, [(0, .057), (.09, .067), (.24, .059), (.52, .049), (.80, .045), (1, .047)], np.linspace(0, .88, N_(26)), 'coat', 26, 'coat', .005, crease(.0042)); sleeve(pth, [(.70, .063), (.78, .058), (.93, .050)], [.700, .716, .76, .82, .872, .886], lambda i, j: 'trim' if j in (0, 4) else 'satin', 28, 'satin', .006); sleeve(pth, [(.86, .0455), (1, .0480)], [.86, .93, .972, .985], 'shirt', 28, 'shirt', .003)
            e_, w_ = np.array(sd[4]), np.array(sd[5]); at = frame(pth, 0); c_ = at(.80); ball('gold', c_+np.array([sd[6]*.040, .032, .026]), (.0070, .0070, .0070), .0016, 400)
        ringbelt(fw_, 1.002, .019, lambda j: 'gold' if j in (1, 3) else 'belt', .004); fp = lambda p: slimhips(p, .012); ringbelt(fp, .950, .0125, lambda j: 'trim' if j in (1, 3) else 'strap', .004, tilt=.028, tag='hips'); sewn('gold', [(-.036, .955), (-.004, .955), (-.004, .925), (-.036, .925)], fp, .0120, .005, tag='hips', gap=.004, holes=[[(-.030, .949), (-.010, .949), (-.010, .931), (-.030, .931)]])
        for drop, w in ((.050, .0026), (.080, .0021)):   # two chains at his hip
            pts = [(lambda x, y: (x, y, sit(fp, x, max(y, .918))+.012))(-.052-.076*t, .962-.022*t-drop*4*t*(1-t)) for t in np.linspace(0, 1, 9)]; c = spline(pts, 5, False)
            for i in range(0, len(c)-2, 2): m, e = (c[i]+c[i+2])/2, (c[i+2]-c[i]); put('gold', strand([m-e*.62, m, m+e*.62], w*1.25, w, lambda q, i=i: np.array([0, 0, 1.]) if i % 4 else np.array([0, 1., .3]), 4, 6, even), tag='hips')
        W1 = spline([(0, .007), (.013, .018), (.040, .024), (.033, .005), (.026, -.005), (.023, -.024), (.009, -.014), (0, -.012)], 7); W1 = W1[W1[:, 0] >= 0]; sewn('gold', np.concatenate([W1, (W1*[-1, 1])[::-1]])+[0, 1.002], fw_, .0130, .007, gap=.005); ball('gem', (0, 1.002, sit(fw_, 0, 1.002)+.015), (.0050, .0090, .0040), .0014, 400)
        # the chain across his chest, the cravat and its stone
        zc = lambda x, y: sit(fc_, x, y)
        for s in (-1, 1): ball('gold', (s*.118, 1.440, zc(s*.118, 1.440)+.012), (.0170, .0170, .0085), .0020, 900); ball('gem', (s*.118, 1.440, zc(s*.118, 1.440)+.019), (.0080, .0080, .0050), .0014, 400)
        put('gold', strand([(-.118, 1.436, zc(-.118, 1.436)+.018), (-.066, 1.392, .150), (0, 1.372, .164), (.066, 1.392, .150), (.118, 1.436, zc(.118, 1.436)+.018)], .0034, .0034, Zf, 40, 6, even)); TAG = 'crav'; ln = 'cravat'
        for dx, y1, w, z in ((-.013, 1.325, .024, .002), (.015, 1.306, .026, .012), (0, 1.352, .023, .023)): put(ln, strand([(dx*.2, 1.478, .074+z), (dx*.6, 1.445, .098+z), (dx, 1.40, .114+z), (dx*1.4, y1, .124+z)], w, .009, lambda c: np.array([0, .2, 1.]), 22, 10, lambda s: (.42+.66*s**.7)*(1 if s < .90 else max(.02, (1-s)/.10)**.6)))
        TAG = 'auto'; panel(np.array([[(np.sin(b)*(.060+.006*np.sin(v*pi*3)**2), 1.472+.062*v-.010*np.cos(b)*(1-v), -.014+np.cos(b)*(.068+.006*np.sin(v*pi*3)**2)) for v in np.linspace(0, 1, 13)] for b in np.linspace(0, 2*pi, N_(36)+1)]), ln, ln, .004, closed=True, tag='chest')
        ball('gold', (0, 1.462, .118), (.0165, .0195, .0085), .0016, 1500); ball('gem', (0, 1.462, .1225), (.0118, .0145, .0085), .0014, 1200)
        hands('glove'); q_ = cut("TAG = 'braid'", "TAG = 'crav'"); run(q_)
if H_:
    big = lambda p, o: smin(smin(smin(trunk(p, o, .160), loft(p, [(.92, 0, .002, .138+o, .110+o), (1.02, 0, .003, .124+o, .100+o), (1.14, 0, .002, .132+o, .104+o), (1.28, 0, .002, .160+o, .118+o), (1.38, 0, -.002, .166+o, .120+o)], 2.3), .035), ell(ab(p), (.074, 1.368, .070), (.080+o, .056+o, .046+o)), .035), chain(ab(p), [(.045, 1.535, -.020), (.142, 1.466, -.016)], [.050+o, .052+o], .03), .04)
    thick_ = lambda k=1: [(0, .062*k), (.08, .088*k), (.20, .080*k), (.32, .071*k), (.46, .057*k), (.56, .055*k), (.66, .054*k), (.82, .046*k), (1, .041*k)]
    if DAY:   # a trucker jacket with a fleece collar, and boots
        for k_, a_, b_ in (('denim', '#39404f', '#151a24'), ('inseam', '#272c37', '#0f131a'), ('kicks', '#a8713f', '#52301f'), ('soles', '#e9dcc2', '#93847c'), ('tee', '#aeb4c0', '#5f6577'), ('jacket', '#9a4f30', '#47201c'), ('lining', '#efe4cf', '#9c8d84'), ('stitch', '#e0a04c', '#8e5a28'), ('metal', '#d9b25a', '#84522f'), ('lining2', '#f3d64e', '#98721c')): wear(k_, a_, b_)
        legs([(1.03, .088, .104), (.97, .100, .118), (.90, .104, .124), (.82, .099, .116), (.74, .092, .106), (.66, .085, .098), (.58, .079, .090), (.52, .076, .087), (.46, .074, .085), (.38, .072, .083), (.30, .071, .081), (.24, .071, .080), (.19, .072, .081)], lambda i, j, n: 'denim', 'denim', amp=.0060)
        for h, k, a, s, e, w, sg in SIDES: A0, K = np.array(a), np.array(k); sleeve([A0+[0, .05, 0], A0+(K-A0)*.20, A0+(K-A0)*.36], [(0, .080), (1, .079)], [.22, .27, .60, .66], 'denim', 26, 'denim', .006); put('lining', mesh(lambda p: np.maximum(chain(p, [a, k], [.050, .060], .02), p[..., 1]-.24), *box(a, (a[0], .24, a[2]), .08), .0050, 2500))
        AF = np.linspace(-1.3, 1.3, N_(28)); ft_ = lambda p: big(p, .010); panel(np.array([[body(ft_, a, h, .003*np.sin(h*55+a*3)*float(ease(1.2, 1.0, h))) for h in np.linspace(.940, 1.500, N_(20))] for a in AF]), 'tee', 'tee', .003, out=(0, 0, 1)); put('tee', strand([(np.sin(b)*.074, 1.512+.014*(-np.cos(b)), -.016+np.cos(b)*.078) for b in np.linspace(0, 2*pi, 25)], .0095, .0065, Yf, 40, 7, even), tag='chest')
        fj_ = lambda p: big(p, .030); gpj = lambda h: .40+.18*float(ease(1.24, 1.49, h))+.06*float(ease(1.08, .95, h)); bl = lambda a, h: .008*np.sin(pi*np.clip((h-.985)/.14, 0, 1))+.0030*np.sin(h*66+np.sin(a*2)*1.5)*np.clip((1.18-h)/.18, 0, 1)
        wrap(fj_, lambda i, j, c, r: 'stitch' if i in (1, c-2) else 'jacket', gpj, lambda a: .985, lambda a: 1.500+.012*float(ease(.7, 1.5, a)), 62, 26, 'lining', thick=.009, puff=bl, edge=.012)
        fb_ = lambda p: big(p, .029); gp = gpj(.95); Tn = np.linspace(0, 1, N_(70)+1); panel(np.array([[body(fb_, gp+t*(2*pi-2*gp), h) for h in (.930, .938, .942, .976, .980, .990)] for t in Tn]), lambda i, j: 'stitch' if j in (1, 3) else 'jacket', 'jacket', .008); ball('metal', body(fb_, gp+.055, .959, .007), (.0100, .0100, .0060))
        for s in (-1, 1):   # chest pockets with a pointed flap
            cx = s*.112; sewn('jacket', [(cx-.038, 1.330), (cx+.038, 1.330), (cx+.038, 1.250), (cx, 1.236), (cx-.038, 1.250)], fj_, .0050, .005); sewn('stitch', [(cx-.042, 1.342), (cx+.042, 1.342), (cx+.042, 1.318), (cx, 1.300), (cx-.042, 1.318)], fj_, .0085, .004); sewn('jacket', [(cx-.0395, 1.3395), (cx+.0395, 1.3395), (cx+.0395, 1.3195), (cx, 1.3028), (cx-.0395, 1.3195)], fj_, .0105, .003); ball('metal', (cx, 1.314, sit(fj_, cx, 1.314)+.012), (.0068, .0068, .0042), .0016, 400)
        P = []   # the fleece collar, folded down
        for a in np.linspace(.50, 2*pi-.50, N_(74)): f = min(a, 2*pi-a); o = np.array([np.sin(a), 0, np.cos(a)*1.02]); q = np.array([0, 1.518+.022*float(ease(.6, 2.0, f)), -.016]); w_ = lambda k: .0028*np.sin(a*38+k*2.1); P.append([q+o*.080, q+o*(.088+w_(0))+[0, .024, 0], q+o*(.104+w_(1))+[0, .024, 0]]+[body(fj_, a, h, g+w_(k)) for k, (h, g) in enumerate(((1.500, .034), (1.476, .030), (1.450, .026), (1.428, .016)))])
        panel(np.array(P), 'lining', 'lining', .006, tag='chest')
        for sd in SIDES: pth = arm(sd, .046); sleeve(pth, [(0, .064), (.08, .090), (.22, .084), (.46, .070), (.66, .068), (.88, .060)], np.linspace(0, .90, N_(34)), 'jacket', 46, 'jacket', .006, lambda t, th: crease(.0068)(t, th)+crease(.0050, .80, .07)(t, th)); sleeve(pth, [(0, .0630), (1, .0600)], [.885, .895, .901, .955, .961, .970], lambda i, j: 'stitch' if j in (1, 3) else 'jacket', 28, 'lining', .006)
        trainers('kicks', 'soles', 'stitch', 'lining', 1.16, 1.24, .170); hands('skin')
    else:   # the one who keeps the gate. a long dark coat, one iron shoulder, a wide belt, taped hands. nothing on him that is not needed
        legs([(1.03, .090, .106), (.97, .099, .116), (.90, .101, .120), (.82, .097, .113), (.74, .092, .105), (.66, .086, .098), (.58, .080, .091), (.52, .078, .089), (.46, .077, .087), (.40, .075, .084), (.34, .072, .080), (.28, .066, .073), (.245, .062, .068), (.22, .058, .063)], lambda i, j, n: 'trousers', 'trousers', amp=.0060, creaseat=(.52, .34))
        trainers('boots', 'strap', 'strap', 'strap', 1.14, 1.20, .215)
        for h, k, a, s, e, w, sg in SIDES:   # boots to the middle of the shin, with two straps
            A0, K = np.array(a), np.array(k); up = lambda u: A0+(K-A0)*u; sleeve([up(.10), up(.30), up(.52), up(.66)], [(0, .078), (.5, .083), (1, .090)], np.linspace(0, 1, 9), 'boots', 30, 'strap', .006)
            for u in (.30, .54): sleeve([up(u-.06), up(u), up(u+.06)], [(0, .0905), (1, .0935)], [.30, .70], 'strap', 28, 'strap', .004)
        ft_ = lambda p: big(p, .008); AF = np.linspace(-1.5, 1.5, N_(28)); panel(np.array([[body(ft_, a, h) for h in np.linspace(.985, 1.505, N_(18))] for a in AF]), 'shirt', thick=.002, out=(0, 0, 1))
        panel(np.array([[(np.sin(b)*(.074-.008*v+.0046*np.sin(v*pi*3)**2), 1.488+.100*v-.012*np.cos(b)*(1-v), -.014+np.cos(b)*(.082-.012*v+.0046*np.sin(v*pi*3)**2)) for v in np.linspace(0, 1, 15)] for b in np.linspace(0, 2*pi, N_(38)+1)]), 'shirt', 'shirt', .005, closed=True, tag='chest')
        # the coat: open down the front, turned back in blue, and a long way down behind him
        fj_ = lambda p: big(p, .026); gpj = lambda h: .24+.34*float(ease(1.14, 1.47, h)); wrap(fj_, lambda i, j, c, r: 'trim' if i in (1, c-2) else 'coat', gpj, lambda a: 1.030, lambda a: 1.500+.012*float(ease(.7, 1.5, a)), 62, 24, 'satin', thick=.008, puff=lambda a, h: .0024*np.sin(h*48+np.sin(a*2)*1.5)*np.clip((1.22-h)/.18, 0, 1), edge=.012)
        skirts([(.44, .262, .250), (.58, .240, .226), (.72, .234, .214), (.85, .218, .194), (.95, .203, .173), (1.03, .182, .149), (1.09, .170, .136)], 'coat', 'satin', 46, 314, lambda d: np.interp(d, [0, 2.5, 9, 60, 134], [.66, .60, .470, .455, .520]), 1.075, .003, .006, 'trim', 10, 'tails')
        lapels(fj_, gpj, 1.130, 1.455, .050, ('satin', 'trim'), 'satin', R_=.16)
        P = []   # a collar that stands up
        for a in np.linspace(.66, 2*pi-.66, N_(60)): f = min(a, 2*pi-a); o = np.array([np.sin(a), 0, np.cos(a)*1.02]); t_ = float(ease(.66, 2.4, f)); q = np.array([0, 1.500+.016*t_, -.016]); P.append([body(fj_, a, 1.482, .002), q+o*.108, q+o*.103+[0, .028, 0], q+o*(.108+.004*t_)+[0, .056+.020*t_, 0], q+o*(.118+.006*t_)+[0, .078+.036*t_, 0]])
        panel(np.array(P), lambda i, j: 'coat', 'satin', .007, tag='chest')
        fb_ = lambda p: big(p, .036); ringbelt(fb_, 1.055, .036, 'belt', .004); 
        for dy in (-.030, .030): ringbelt(fb_, 1.055+dy, .004, 'strap', .0075)
        sewn('gold', [(-.056, 1.100), (.056, 1.100), (.056, 1.010), (-.056, 1.010)], fb_, .0125, .009, gap=.005, holes=[[(x-.0085, 1.086), (x+.0085, 1.086), (x+.0085, 1.024), (x-.0085, 1.024)] for x in (-.033, 0, .033)])   # a gate for a buckle
        for sd in SIDES:   # the sleeves are pushed up to the elbow, and it is tape from there
            pth = arm(sd, .046); cr = lambda t, th: crease(.0066)(t, th)+crease(.0046, .20, .09)(t, th); sleeve(pth, [(0, .064), (.08, .090), (.22, .083), (.46, .070), (.60, .070)], np.linspace(0, .58, N_(26)), 'coat', 42, 'satin', .006, cr); sleeve(pth, [(0, .0735), (1, .0735)], [.545, .556, .600, .611], lambda i, j: 'trim' if j in (0, 2) else 'coat', 30, 'satin', .006)
            tw = lambda t, th: .0030*(1-((t*26+th/(2*pi)) % 1))**1.5; sleeve(pth, [(.55, .0600), (.68, .0585), (.82, .0500), (1.0, .0435)], np.linspace(.585, 1.0, N_(66)), 'cravat', 30, 'cravat', .005, tw)
        hands('skin'); f = A(*RD); wrap_ = mesh(lambda p: np.maximum(rh(p)-.0046-.0018*np.sin(((p-A(*WR))@f)*420), np.abs(((p-A(*WR))@f)-.040)-.046), W3-(.16, .21, .07), W3+(.05, .04, .11), .0026, 14000)
        for m, tag in ((1, 'handR'), (-1, 'handL')): put('cravat', wrap_ if m > 0 else (wrap_[0]*np.float32([-1, 1, 1]), wrap_[1][:, ::-1], wrap_[2]*np.float32([-1, 1, 1])), tag=tag)
        # one iron shoulder, in three plates that lie over each other, and the strap that holds it
        sd = [q for q in SIDES if q[3][0] < 0][0]; S0, E0 = np.array(sd[3]), np.array(sd[4]); dn = (E0-S0)/np.linalg.norm(E0-S0); out_ = np.array([-1., .25, 0]); out_ -= dn*(out_@dn); out_ /= np.linalg.norm(out_)
        for k_, (d_, r_, lo_, hi_) in enumerate(((.100, .100, .088, .112), (.056, .110, .044, .070), (.006, .122, -.20, .030))):
            c_ = S0+dn*d_+out_*.004; cap_ = lambda p, g=0: smax(smax(np.abs(ell(p, tuple(c_), (r_, r_*.98, r_*1.06))-g)-.0042, (p-S0)@dn-hi_-.028, .004), -((p-S0)@out_)-.008, .004); lo3 = c_-.16; hi3 = c_+.16
            put('gold', mesh(cap_ if k_ == 2 else (lambda p: smax(cap_(p), lo_-.016-(p-S0)@dn, .003)), lo3, hi3, .0036, 16000), tag='plate')
            put('trim', mesh(lambda p: np.maximum(cap_(p, .0030), np.abs((p-S0)@dn-hi_-.022)-.0045), lo3, hi3, .0034, 7000), tag='plate')
        fs2 = lambda p: big(p, .012); L_ = np.linspace(0, 1, 26); ribbon([body(fs2, -.62+1.30*t, 1.452-.375*t, .006) for t in L_], (.45, 1, 0), .021, 'strap', tag='trunk')
        # a shut gate on his back
        fvb = lambda p: big(p, .034); cy, hw, hb = 1.250, .078, .100; arc = lambda w, top: [(np.cos(t)*w, top+np.sin(t)*w) for t in np.linspace(0, pi, 19)]; G_ = np.array([(-hw, cy-hb), (hw, cy-hb)]+arc(hw, cy+.035)); hs_ = []
        for k_ in range(4):
            x0, x1 = -hw+.012+k_*.0355+.0015*k_, -hw+.012+k_*.0355+.0015*k_+.0255; R_ = hw-.012; ty = lambda x: cy+.035+np.sqrt(max(R_*R_-x*x, 0)); hs_ += [[(x0, cy-hb+.012), (x1, cy-hb+.012), (x1, cy-.020), (x0, cy-.020)], [(x0, cy-.008), (x1, cy-.008)]+[(x, ty(x)) for x in np.linspace(x1, x0, 6)]]
        sewn('trim2', G_, fvb, .0070, .006, True, 'trunk', .008, hs_)
# ================================================================ heads on, and out
if RO:   # what a night guard wears: a pale shirt with the sleeves rolled, a tie he has pulled loose, a knitted vest with a badge on it, keys
    for k_, a_, b_ in (('denim', '#4b4a58', '#1d1b28'), ('inseam', '#33323f', '#15131d'), ('kicks', '#4a3428', '#1f1411'), ('soles', '#2a2228', '#120d12'), ('tee', '#dfe6ee', '#8b94ac'), ('vest_', '#3f5f5a', '#1a2c30'), ('rib', '#2f4a47', '#132225'), ('tie', '#8d3f3a', '#421a20'), ('badge', '#e0b04a', '#8a5a24'), ('belt_', '#3a2822', '#170f0e'), ('metal', '#c9ced8', '#6f7488'), ('patch', '#e9dfc8', '#9c8f7c')): wear(k_, a_, b_)
    hp2 = lambda p, o: smin(trunk(p, o, .150), loft(p, [(.90, 0, -.002, .146+o, .118+o), (.98, 0, -.002, .138+o, .110+o), (1.06, 0, 0, .128+o, .100+o), (1.13, 0, 0, .124+o, .096+o)], 2.1), .03)
    legs([(1.03, .080, .096), (.97, .092, .108), (.90, .094, .112), (.82, .088, .103), (.74, .081, .093), (.66, .075, .086), (.58, .070, .080), (.52, .068, .078), (.46, .066, .076), (.38, .064, .074), (.30, .063, .073), (.22, .062, .072), (.15, .062, .073), (.115, .063, .075)], lambda i, j, n: 'denim', 'denim')
    fs = lambda p: hp2(p, .008); panel(np.array([[body(fs, a, h, .0025*np.sin(h*60+a*3)*float(ease(1.2, 1.0, h))) for h in np.linspace(1.10, 1.492, N_(18))] for a in np.linspace(-1.1, 1.1, N_(24))]), 'tee', 'tee', .003, out=(0, 0, 1)); shirtcollar('tee', (1.488, 1.540), (.065, .060), .34, .028, .042, g=.012)
    # the vest: a deep V in front, ribbed along every edge, no sleeves
    fv = lambda p: hp2(p, .021); gv = lambda h: .0015+.50*float(ease(1.245, 1.490, h)); knit = lambda a, h: .0011*np.cos(a*64)+.0022*np.sin(h*64+np.sin(a*2)*1.5)*np.clip((1.16-h)/.18, 0, 1)
    wrap(fv, lambda i, j, c, r: 'rib' if (i in (0, 1, c-1, c-2) and j > 7) else 'vest_', gv, lambda a: .955, lambda a: 1.486+.012*float(ease(.7, 1.5, a)), 74, 24, 'rib', thick=.006, puff=knit, edge=.016)
    Tn = np.linspace(0, 2*pi, N_(120)+1); panel(np.array([[body(lambda p: hp2(p, .024), t, h, .0014*np.cos(t*46)) for h in (.898, .912, .936, .964)] for t in Tn]), 'rib', 'rib', .006, closed=True, tag='hips')
    # the tie, knot down and a little to one side
    zt = lambda x, y: sit(fs, x, y)+.006; P = []
    for t in np.linspace(0, 1, 12): y = 1.446-.235*t; x = .006+.010*np.sin(t*2.2); w_ = float(np.interp(t, [0, .1, .75, .93, 1], [.011, .013, .024, .026, .003])); P.append([(x+q*w_, y, zt(x, y)+.0030*(1-q*q)+.003) for q in (-1, -.5, 0, .5, 1)])
    panel(np.array(P), 'tie', 'tie', .004, out=(0, 0, 1)); put('tie', strand([(.004, 1.470, zt(0, 1.47)+.006), (.006, 1.452, zt(0, 1.452)+.009), (.007, 1.438, zt(0, 1.438)+.006)], .0165, .0110, Zf, 8, 8, lambda t: 1-.42*t), tag='chest')
    for s in (-1, 1): put('tie', strand([(s*.060, 1.512, .030), (s*.040, 1.496, .066), (s*.006, 1.470, zt(0, 1.47)+.004)], .0085, .0040, lambda c: np.array([0, .4, 1.]), 10, 6, even), tag='chest')
    # a badge, a patch on the shirt pocket side, and a pen that has leaked
    sewn('badge', [(-.118+.022*np.sin(b)*(1+.20*np.cos(5*b)), 1.345+.022*np.cos(b)*(1+.20*np.cos(5*b))) for b in np.linspace(0, 2*pi, 61)[:-1]], fv, .0080, .005); sewn('patch', [(.084, 1.352), (.150, 1.352), (.150, 1.330), (.084, 1.330)], fv, .0060, .004)
    for sd in SIDES:   # sleeves rolled to the elbow, and his own arms from there
        pth = arm(sd, .040); cr = lambda t, th: crease(.0050)(t, th)+crease(.0040, .22, .09)(t, th); sleeve(pth, [(0, .054), (.10, .0655), (.28, .061), (.52, .057), (.60, .057)], np.linspace(0, .535, N_(26)), 'tee', 40, 'tee', .005, cr); sleeve(pth, [(0, .0610), (1, .0600)], [.505, .515, .555, .590, .600], 'tee', 28, 'tee', .006)
        sleeve(pth, [(0, .060), (.06, .0690), (.16, .0730), (.20, .0700)], [.046, .056, .080, .106, .116], 'rib', 46, 'rib', .006, lambda t, th: .0012*np.cos(th*22))   # the arm-hole, ribbed
        at_ = frame(pth, 0); put('skin', mesh(lambda p: chain(p, [tuple(at_(t)) for t in (.50, .64, .80, .92, 1.0)], [.0440, .0425, .0345, .0290, .0285], .012), np.minimum(at_(.5), at_(1.))-.06, np.maximum(at_(.5), at_(1.))+.06, .0046, 2600))
    trainers('kicks', 'soles', 'soles', 'soles', 1.10, 1.06, .120); hands('skin')
    # a ring of keys, and something to talk into
    kx = .118; kz = sit(lambda p: hp2(p, .012), kx, .900); put('metal', strand([(kx+np.cos(b)*.017, .868+np.sin(b)*.017, kz+.004) for b in np.linspace(0, 2*pi, 21)], .0022, .0022, Zf, 24, 6, even), tag='hips')
    for q, ln in ((-.35, .052), (.05, .060), (.42, .048)): put('metal', strand([(kx+q*.02, .856, kz+.006), (kx+q*.055, .856-ln, kz+.008)], .0058, .0016, Zf, 5, 6, even), tag='hips'); ball('badge', (kx+q*.018, .853, kz+.007), (.0080, .0075, .0025), .0018, 200)
    put('belt_', mesh(lambda p: np.max(np.abs(p-np.array([-.172, .925, .010]))-np.array([.012, .038, .020]), -1)-.004, (-.20, .86, -.04), (-.14, .99, .06), .0050, 500), tag='hips')
if not DAY:
    if V_: coat = lambda p: smin(slimhips(p, .026), smin(*[chain(p, [tuple(sd[3]), tuple(sd[4])], [.071, .058], .01) for sd in SIDES], .01), .02); NS_['coat'] = coat; run(cut('# two wings.', 'for s in (-1, 1): put('))
    else:
        CU, CV = (45, 15); hem = (lambda u: np.interp(abs(u), [0, .10, .45, .8, 1], [.66, .80, .98, .70, .34])) if X_ else (lambda u: .2); wide, spread, back = (80, .3, .05)
        def cape(u, v): a = np.radians(u*wide); L = hem(u)*v; t = v**.85; fan = 1+spread*t*(.75+.25*abs(u)); fold_ = np.cos(u*np.pi*7)*.030*t; return (np.sin(a)*(.158*fan+fold_), max((1.492 if not X_ else 1.085)-.04*abs(u)**3-L*(1-.06*t), .012), -.030-(.026 if X_ else 0)-np.cos(a)*(.088+back*t+fold_)-.010*(1-abs(u))-.04*t)
        run(cut('CG = np.array', 'c0 = np.array', CS)); run(cut('c0 = np.array', '# =====', CS))
    if V_: run(cut('c0 = np.array', '# =====', CS))
    OUT.pop('mouth', None)
TAG = 'auto'; HS = dict(poppy=1.17, gus=1.07 if RO else 1.11, vesper=1.12, harrow=1.07)[WHO]
def sound(q):
    """no triangle with a corner that came out as nothing, or that reaches across the room"""
    v, t = np.asarray(q[0], np.float32), np.asarray(q[1]); e = np.max([np.linalg.norm(v[t[:, i]]-v[t[:, (i+1) % 3]], axis=1) for i in range(3)], 0); ok = np.isfinite(e) & (e < .2); bad = ~np.isfinite(v).all(1); v = v.copy(); v[bad] = v[~bad][0]; n = np.nan_to_num(np.asarray(q[2], np.float32)); u, i = np.unique(t[ok], return_inverse=True); return (v[u], i.reshape(-1, 3).astype(np.int32), n[u])
for name, q, t in H: q = sound(q); name = 'pupil' if name == 'mouth' and not DAY else name; v = np.array(q[0], np.float32).copy(); v[:, :2] *= HS; v[:, 2] = (v[:, 2]+.02)*HS-.02; put(name, move((v,)+tuple(q[1:]), o=(0, 1.673, .004)), tag=t)
run(cut('from rig import')) if not DAY else run(cut('# ---------------------------------------------------------------- one small file', None, PS))
