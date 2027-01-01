"""Haren, the keeper of the moth cage (cage.js): a man with black hair combed back and a short, neat mustache, sitting behind his desk. he is nobody's portrait. seen from the waist up, so there are no legs.
python keeper.py out.bin      the file: how long the header is, the header (json: parts, and where each one turns), then for every part its points, normals, colours and triangles"""
import sys, json
from sculpt import *
P = {}; ORDER = []; PI = np.pi
SKIN, DARKER, LIP, HAIR, HAIR2, BROW = '#845337', '#6a4129', '#6f3b32', '#24222f', '#1b1924', '#16141d'
COAT, COAT2, TRIM, SHAWL, SHAWL2, SILVER, WHITE, INK = '#232a55', '#1a1f42', '#c7a04e', '#7d2f45', '#d8b26a', '#cfd4e4', '#efe8da', '#171327'
def col(h): return np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], np.float32)
def part(n, at): P[n] = dict(at=[float(x) for x in at], q=[]); ORDER.append(n)
def put(n, c, *qs):
    for q in qs: P[n]['q'].append((q[0], q[1], q[2], np.tile(col(c), (len(q[0]), 1)) if isinstance(c, str) else c(q[0])))
def box(p, c, h, r): q = np.abs(p-A(*c))-A(*h)+r; return length(np.maximum(q, 0))+np.minimum(q.max(-1), 0)-r
full = lambda t: 1
def ab(p): return np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
def ballm(c, r, n=200): c = np.array(c, float); r = np.array(r, float); return mesh(lambda p: ell(p, tuple(c), tuple(r)), c-r*1.2, c+r*1.2, float(r.max())/9, n)
# ---------------------------------------------------------------- the head. it is made round (0, 0, 0) and lifted into place at the end
part('head', (0, 1.215, -.030)); HC = A(0, 1.345, .010)
def face(p, holes=True):
    q = ab(p); d = smin(ell(p, (0, .038, -.014), (.0775, .094, .098)), ell(p, (0, -.040, .016), (.058, .080, .066)), .035); d = smin(d, ell(p, (0, -.103, .050), (.023, .017, .019)), .026)
    d = smin(d, cone(q, (.052, -.020, .050), (.066, -.006, .004), .015, .011), .020); d = smin(d, cone(q, (.012, .029, .0765), (.050, .031, .057), .0100, .0088), .014)
    d = smin(d, cone(q, (.030, -.085, .036), (.060, -.052, -.010), .016, .014), .025)
    d = smax(d, -ell(q, (.055, -.050, .062), (.018, .026, .016)), .020)
    if holes: d = smax(d, -ell(q, (.0315, .0045, .0885), (.0200, .0118, .0210)), .010)
    # the nose: long, and it grows out of his face. a wide root all the way down, with the ridge on top of it
    n = smin(cone(p, (0, .029, .079), (0, -.006, .1120), .0082, .0092), cone(p, (0, -.006, .1120), (0, -.0500, .1620), .0092, .0092), .016); n = smin(n, cone(p, (0, .016, .076), (0, -.040, .094), .0100, .0150), .018); n = smin(n, cone(p, (0, -.006, .096), (0, -.034, .128), .0095, .0100), .012); n = smin(n, cone(p, (0, -.026, .100), (0, -.042, .145), .0110, .0092), .012); # and solid between the two, or there is a hole right through it
    n = smin(n, cone(p, (0, -.0460, .0850), (0, -.0510, .1540), .0120, .0078), .014); n = smin(n, ell(q, (.0115, -.0480, .1000), (.0084, .0080, .0180)), .010); d = smin(d, n, .018)
    d = smin(d, ell(p, (0, -.0720, .072), (.026, .016, .013)), .014)
    return smax(d, -ell(q, (.0062, -.0585, .1120), (.0032, .0030, .0090)), .002)
def ear(p): q = ab(p); e = smax(ell(q, (.0800, -.004, -.016), (.0095, .0310, .0190)), -ell(q, (.0880, .000, -.013), (.0072, .0200, .0110)), .004); return smin(e, ell(q, (.0785, -.030, -.010), (.0062, .0095, .0085)), .006)
def shade(v):   # painted: a warmer nose and cheeks, darker round the eyes and where he shaves
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; c = np.tile(col(SKIN), (len(v), 1)); g = lambda a, b, s: np.exp(-(((x-a)/s[0])**2+((y-b)/s[1])**2))*(z > .02)
    def mix(c, k, h): k = np.clip(k, 0, 1)[:, None]; return c*(1-k)+col(h)*k
    c = mix(c, .50*g(.046, -.026, (.020, .014)), '#99533b'); c = mix(c, .40*g(0, -.048, (.013, .013)), '#99533b'); c = mix(c, .34*g(.032, .004, (.022, .015)), '#5c3424'); c = mix(c, .20*step(-.045, -.085, y)*(z > -.02), '#64432f')
    for y0, w in ((.066, .040), (.080, .034)): c = mix(c, .15*np.exp(-((y-y0-.10*x*x*8)/.0014)**2)*step(w, w*.6, x)*(z > .03), '#54301f')
    c = mix(c, .26*np.exp(-((x-.030-.30*(-.034-y))/.0022)**2)*step(-.030, -.040, y)*step(-.074, -.060, y)*(z > .03), '#54301f'); return c
hd = mesh(lambda p: smin(face(p), ear(p), .006), (-.10, -.135, -.13), (.10, .145, .184), .0021, 16500); put('head', shade, hd)
def surf(x, y, f=face): z = np.linspace(.19, -.02, 430, dtype=np.float32); d = f(np.stack([np.full_like(z, x), np.full_like(z, y), z], -1)); return float(z[np.argmax(d < 0)])
Zf = lambda c: np.array([c[0]*4, .1, 1.]); out = lambda c: np.asarray(c)-np.array([0, .02, -.01])
for s in (-1, 1):   # brows: heavy, going up at the ends
    for k, (dy, w) in enumerate(((0, .0050), (.0032, .0040), (-.0026, .0034))): put('head', BROW if k else HAIR2, strand([(s*x, y+dy, surf(s*x, y+dy, lambda p: face(p, False))+.0022) for x, y in ((.0115, .0255), (.024, .0335), (.040, .0375), (.054, .0345), (.0635, .0290))], w, .0042, Zf, 18, 6, lambda t: (.55+.65*np.sin(PI*min(1, .15+t*.7)))*(1-t**5)+.03))
    # the mustache: it grows out from under the nose, sweeps down over the lip, and turns up into a curl
    for k, (dy, dz, w, c, e) in enumerate(((0, .0020, .0084, HAIR, 1.0), (.0055, .0000, .0066, HAIR, .93), (-.0058, .0010, .0064, HAIR2, .95), (.0018, .0066, .0050, '#35344a', .97), (-.0030, .0060, .0040, '#2b2a3b', .99))):
        pt = [(.0015, -.0605), (.010, -.0610), (.020, -.0630), (.030, -.0660), (.0385, -.0665), (.0445, -.0630), (.0475, -.0580)]; zz = [.0925, .0915, .0880, .0825, .0770, .0735, .0720]; n = len(pt)
        q = [(s*(x*e), y+dy*(1-i/(n-1))**1.1, z+dz*(1-i/(n-1))+.004) for i, ((x, y), z) in enumerate(zip(pt, zz))]; put('head', c, strand(q, w, .0078 if k < 3 else .003, lambda c_: np.array([c_[0]*2, .15, 1.]), 54, 8, lambda t: (.62+.50*np.sin(PI*min(1, .10+t*1.4)))*(1-.72*step(.45, .95, t))*(1-t**14)+.02))
part('lip', (0, 1.215, -.030)); put('lip', LIP, strand([(-.020, -.0795, surf(-.020, -.0795)), (0, -.0810, surf(0, -.0810)+.0016), (.020, -.0795, surf(.020, -.0795))], .0048, .0036, Zf, 14, 6, lambda t: np.sin(PI*t)**.6+.02)); put('head', INK, strand([(x, -.0750+.0006*np.cos(x*200), surf(x, -.0750)+.0004) for x in np.linspace(-.021, .021, 7)], .0011, .0010, Zf, 14, 4, lambda t: np.sin(PI*t)**.5+.02))
# hair: silver, long on top and combed straight back, darker at the sides
comb = lambda p: np.arctan2(p[..., 0], p[..., 1]+.02)*30+6*np.sin(p[..., 2]*22+1)
def hairf(p):
    q = ab(p); d = smin(ell(p, (0, .046, -.024), (.0865, .0990, .1050)), ell(p, (.006, .098, .022), (.056, .040, .062)), .040); d = smin(d, ell(p, (0, -.004, -.082), (.066, .070, .048)), .03); g = np.abs(np.sin(comb(p)*.5)); d = d+.0030*(1-g)**2-.0006
    line = np.interp(p[..., 2], [-.13, -.07, -.030, -.012, .012, .030, .046, .075, .11], [-.070, -.066, -.030, .016, .022, .036, .058, .078, .084])+.012*np.exp(-((q[..., 0]-.046)/.013)**2)*(p[..., 2] > .02)
    return smax(d, (line-p[..., 1])*.75, .007)
def streak(v): k = .5+.5*np.sin(comb(v)*.5*2+1.3); e = np.clip((v[:, 1]-.02)/.07, 0, 1)*(.45+.55*k); return col(BROW)*(1-e)[:, None]+col('#34334a')*e[:, None]
put('head', streak, mesh(hairf, (-.105, -.09, -.15), (.105, .155, .115), .0021, 12000))
for s in (-1, 1): put('head', BROW, strand([(s*.0775, .030, .024), (s*.0795, .010, .022), (s*.0775, -.014, .021)], .0095, .0035, lambda c: np.array([c[0]*5, .1, 0]), 12, 6, lambda t: (1-t**4)*.9+.05))
for h_ in ('head', 'lip'): P[h_]['q'] = [(v+HC, t, n, c) for v, t, n, c in P[h_]['q']]
# ---------------------------------------------------------------- what he wears: a midnight jacket buttoned to the neck, and a wine red shawl over one shoulder with moths' eyes along its edge
part('body', (0, .70, 0)); S_ = [(.50, 0, -.03, .165, .120), (.66, 0, -.032, .160, .116), (.80, 0, -.026, .172, .122), (.95, 0, -.024, .194, .126), (1.05, 0, -.032, .196, .112), (1.115, 0, -.040, .140, .086), (1.150, 0, -.040, .078, .068)]
SH, EL, WR = (.196, 1.055, -.036), (.292, .872, .130), (.160, .874, .372)
def coat(p, g=0): q = ab(p); d = loft(p, S_, 2.25)-g; d = smin(d, cone(p*A(1, 1, 1), (0, 1.09, -.035), (0, 1.20, -.026), .070, .060)-g, .03); return smin(d, cone(q, (.12, 1.080, -.038), SH, .052, .062)-g, .035)
put('body', COAT, mesh(lambda p: smax(coat(p), p[..., 1]-1.165, .004), (-.30, .52, -.20), (.30, 1.20, .15), .0062, 6000)); put('body', DARKER, mesh(lambda p: cone(p, (0, 1.10, -.036), (0, 1.28, -.012), .052, .049), (-.07, 1.08, -.11), (.07, 1.30, .07), .006, 700))
R = []   # the standing collar, open a finger's width in front
for a in np.linspace(.16, 2*PI-.16, 45): R.append([(np.sin(a)*r, y-.010*np.cos(a)*(k > 0), -.034+np.cos(a)*r*1.02+.006*k) for k, (r, y) in enumerate(((.0725, 1.142), (.0665, 1.168), (.0635, 1.196)))])
for q, c in zip(grid(np.array(R)[::-1], thick=.007), (COAT, COAT2, TRIM)): put('body', c, q)
bz = lambda y, x=0: float(np.linspace(.2, -.03, 230)[np.argmax(coat(np.stack([np.full(230, x), np.full(230, y), np.linspace(.2, -.03, 230)], -1).astype(np.float32)) < 0)])
put('body', COAT2, strand([(.012, y, bz(y, .012)+.001) for y in np.linspace(1.130, .60, 14)], .004, .003, Zf, 30, 5, full))
for y in np.arange(1.110, .60, -.066): put('body', SILVER, ballm((-.004, y, bz(y, -.004)+.004), (.0098, .0098, .0062), 130))
put('body', SILVER, strand([(-.004, .978, bz(.978)+.010), (.040, .938, bz(.938, .04)+.008), (.085, .950, bz(.95, .085)+.008), (.108, .985, bz(.985, .108)+.006)], .0022, .0022, Zf, 26, 5, full))
# the shawl: from low on his left side, over his right shoulder, and down his back
def drape(path, w0, w1, n=46, m=17, side=1):
    c = spline(path, max(2, n//(len(path)-1)), False); T = np.gradient(c, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; G = []
    for i in range(len(c)):
        t = i/(len(c)-1); o = c[i]-np.array([0, min(c[i][1], 1.02), -.030]); o = o-T[i]*(o@T[i]); o /= np.linalg.norm(o); b = np.cross(T[i], o); w = w0+(w1-w0)*t; G.append([c[i]+b*w*u+o*(.0055*np.cos(u*9.4+t*3)-.030*u*u*(w/.10)) for u in np.linspace(-1, 1, m)])
    G = np.array(G, np.float32)
    for _ in range(8): d = coat(G.reshape(-1, 3)); q = grad(coat, G.reshape(-1, 3)); G = (G.reshape(-1, 3)+q*np.maximum(.013-d, 0)[:, None]).reshape(G.shape).astype(np.float32)
    G = G+np.array([[[0, 0, 0]]]); return G
G = drape([(.150, .640, .100), (.105, .780, .118), (.030, .920, .124), (-.060, 1.040, .098), (-.138, 1.140, .030), (-.150, 1.150, -.070), (-.110, 1.030, -.170), (-.080, .840, -.175), (-.070, .640, -.170)], .060, .100)
def paint(v, grid_uv):   # a gold edge, and a row of eyes like the ones on a moth's wing
    u, t = grid_uv[:, 0], grid_uv[:, 1]; c = np.tile(col(SHAWL), (len(v), 1)); e = np.abs(u); c[(e > .84)] = col(SHAWL2); c[(e > .70) & (e < .77)] = col('#4d1a30'); return c
a, b = G.shape[:2]; uv = np.stack(np.meshgrid(np.linspace(0, 1, a), np.linspace(-1, 1, b), indexing='ij'), -1).reshape(-1, 2)[:, ::-1]; o_, i_, r_ = grid(G, thick=.008); fl = 1 if ((o_[0]-A(0, .9, -.03))*o_[2]).sum() > 0 else -1
if fl < 0: o_, i_, r_ = grid(G[:, ::-1], thick=.008)
put('body', lambda v: paint(v, uv), o_); put('body', '#4d1a30', i_); put('body', SHAWL2, r_)
for i in range(3, a-3, 5):
    for j in (2, b-3):
        c, n = o_[0].reshape(a, b, 3)[i, j], o_[2].reshape(a, b, 3)[i, j]
        for r, h, k in ((.0105, SHAWL2, .0005), (.0072, INK, .0016), (.0032, '#e9e4ff', .0026)): u = np.cross(n, [0, 1, .01]); u /= np.linalg.norm(u); w = np.cross(n, u); th = np.linspace(0, 2*PI, 14, endpoint=False); v = np.concatenate([[c+n*(k+.0012)], [c+n*(k)+u*np.cos(x)*r+w*np.sin(x)*r for x in th]]).astype(np.float32); t = np.array([[0, x+1, (x+1) % 14+1] for x in range(14)]); t = t if np.cross(v[2]-v[1], v[0]-v[1])@n > 0 else t[:, ::-1]; put('body', h, (v, t.astype(np.int32), np.tile(n, (15, 1)).astype(np.float32)))
# ---------------------------------------------------------------- arms: they lie on the desk, whose top is at .840
for S, s in (('L', 1), ('R', -1)):
    m = lambda v: np.array([v[0]*s, v[1], v[2]], float); part('arm'+S, m(SH)); f = lambda p: smin(cone(p, m(SH), m(EL), .064, .054), cone(p, m(EL), m(WR), .053, .043), .02)+.0035*np.sin(length(p-A(*m(EL)))*95)*np.exp(-(length(p-A(*m(EL)))/.10)**2); lo, hi = np.minimum(m(SH), m(WR))-.10, np.maximum(m(EL), m(SH))+.10; hi[2] = WR[2]+.03
    ax = m(WR)-m(EL); ax /= np.linalg.norm(ax); cut = lambda p: (p-A(*m(WR)))@A(*ax); put('arm'+S, COAT, mesh(lambda p: smax(np.maximum(f(p), .8435-p[..., 1]), cut(p), .004), lo, hi, .0058, 3000))
    u = np.cross(ax, [0, 1, 0]); u /= np.linalg.norm(u); w = np.cross(u, ax); put('arm'+S, TRIM, *[strand([m(WR)-ax*d+(u*np.cos(b)+np.maximum(w[None]*np.sin(b), -9)[0]*.98)*(.0445+d*.04) for b in np.linspace(0, 2*PI, 28)], .0032, .0032, lambda c: np.asarray(c)-m(WR), 40, 5, full) for d in (.012, .024)]); put('arm'+S, WHITE, mesh(lambda p: smax(cone(p, m(WR)-ax*.02, m(WR)+ax*.012, .036, .035), -(.8435-p[..., 1])*-1, .001), m(WR)-.06, m(WR)+.06, .004, 400))
    part('hand'+S, m(WR)); W = A(*(m(WR)+ax*.004)); fw = np.array([-s*.42, 0, .91]); fw /= np.linalg.norm(fw); sd = np.array([fw[2], 0, -fw[0]])*(s)   # sd: towards the little finger
    H_ = lambda a, b, y: np.array(W, float)*[1, 0, 1]+fw*a+sd*b+np.array([0, y, 0]); L = []
    if S == 'L': FG = [[H_(.082, b, .872), H_(.082+l*.48, b*1.35, .884), H_(.082+l*.80, b*1.55, .868), H_(.082+l, b*1.62, .8505)] for b, l in ((-.026, .078), (-.008, .088), (.010, .080), (.026, .062))]; TH = [H_(.022, -.026, .868), H_(.052, -.052, .862), H_(.082, -.062, .8515)]
    else: PN = H_(.118, -.026, .846); FG = [[H_(.078, b, .888), H_(.112, b-.004, .902-.006*i), H_(.128, b-.012, .878-.004*i), H_(.118-.012*i, b-.016, .8585)] for i, b in enumerate((-.022, -.005, .011, .025))]; TH = [H_(.022, -.030, .876), H_(.062, -.052, .880), H_(.108, -.037, .872)]
    palm = lambda p: smin(cone(p, W+A(0, 0, 0), H_(.070, -.012, .876), .0250, .0215), cone(p, W, H_(.068, .016, .872), .0230, .0185), .014)
    def hand(p):
        d = np.maximum(palm(p), .842-p[..., 1])
        for F in FG: d = smin(d, chain(p, F, [.0112, .0098, .0088, .0072], .004), .0065)
        return smin(d, chain(p, TH, [.0140, .0112, .0088], .005), .010)
    c = H_(.075, 0, .87); put('hand'+S, SKIN, mesh(hand, c-A(.125, .05, .125), c+A(.125, .06, .125), .0027, 5200))
    rg = np.array(FG[2 if S == 'L' else 3][0])*.45+np.array(FG[2 if S == 'L' else 3][1])*.55; tt = np.array(FG[2 if S == 'L' else 3][1])-np.array(FG[2 if S == 'L' else 3][0]); tt /= np.linalg.norm(tt); a1 = np.cross(tt, [0, 1, 0]); a1 /= np.linalg.norm(a1); a2 = np.cross(a1, tt); put('hand'+S, SILVER, strand([rg+(a1*np.cos(b)+a2*np.sin(b))*.0118 for b in np.linspace(0, 2*PI, 20)], .0030, .0020, lambda c: np.asarray(c)-rg, 26, 5, full))
    if S == 'R':   # a pen made from a long feather
        tip = PN; up = np.array([-.30, .86, -.34]); up /= np.linalg.norm(up); put('handR', INK, strand([tip, tip+up*.05], .0024, .0024, Zf, 4, 6, lambda t: .15+.85*min(1, t*2))); put('handR', WHITE, strand([tip+up*.045, tip+up*.16, tip+up*.30+[-.012, 0, -.016]], .0026, .0026, Zf, 14, 6, lambda t: 1-.6*t)); put('handR', '#dfe3f2', strand([tip+up*.125, tip+up*.21+[-.010, 0, -.004], tip+up*.30+[-.026, 0, -.016], tip+up*.36+[-.052, -.006, -.034]], .021, .0022, lambda c: np.array([.55, .1, .80]), 26, 6, lambda t: np.sin(PI*min(1, .06+t*.94))**.6+.02))
b = b''; head = []
for n in ORDER:
    V, T, N, C, o = [], [], [], [], 0
    for v, t, nn, c in P[n]['q']: V.append(v); T.append(t+o); N.append(nn); C.append(c); o += len(v)
    V, T, N, C = (np.concatenate(x) for x in (V, T, N, C)); u, inv = np.unique(T, return_inverse=True); V, N, C, T = V[u], N[u], C[u], inv.reshape(-1, 3)
    lo, hi = V.min(0), V.max(0); q = np.round((V-lo)/(hi-lo)*65535).astype('<u2'); r = lambda x: x+b'\0'*(-len(x) % 4)
    head.append(dict(n=n, at=P[n]['at'], v=len(V), t=len(T), lo=lo.tolist(), hi=hi.tolist())); b += r(q.tobytes())+r(np.round(np.clip(N, -1, 1)*127).astype('i1').tobytes())+r(np.round(np.clip(C, 0, 1)*255).astype('u1').tobytes())+T.astype('<u4').tobytes(); print(n, len(V), len(T))
h = json.dumps(head).encode(); h += b' '*(-len(h) % 4); open(sys.argv[1], 'wb').write(len(h).to_bytes(4, 'little')+h+b); print(len(b))
