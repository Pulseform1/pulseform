"""The four of them on an ordinary evening: the same faces and the same skeleton, no masks, everyday clothes. light on purpose, because they only walk down a street in these.
python plain.py vesper|harrow out.bin   (Rosette and Gus: people.py)"""
import sys, os, json
WHO, FILE = sys.argv[1], sys.argv[2]; os.environ['DETAIL'] = '.15'; here = os.path.dirname(os.path.abspath(__file__)); NS_ = globals()
VS, CS = (open(os.path.join(here, f)).read().split('\n') for f in ('vesper.py', 'crew.py'))
def cut(a, b=None, src=None):
    src = src or VS; i = next(k for k, l in enumerate(src) if l.startswith(a)); j = next(k for k, l in enumerate(src) if k > i and l.startswith(b)) if b else len(src); return '\n'.join(src[i:j])
def run(code, *swap):
    for x, y in swap: assert x in code, x; code = code.replace(x, y)
    exec(compile(code, 'cut', 'exec'), NS_)
run(cut('import sys', '# ---------------------------------------------------------------- legs and boots'))
run(cut('rng = ', '# ================================================================ POPPY', CS), ('gus=36)', 'gus=36, vesper=4)'), ('(1.51, 1.02)])', '(1.51, 1.02)], vesper=[(.9, 1), (1.5, 1)])'), ('gus=1.12)', 'gus=1.12, vesper=1)'))
V_ = WHO == 'vesper'; FINE = 1; LOOKS = {}
def wear(name, lit, shade): LOOKS[name] = (lit, shade)
# ---------------------------------------------------------------- everyday things to wear, made once and cut to fit
def jeans(r0, r1, r2, y0=.118, hip=1):
    def f(p):
        d = None
        for h, k, a, s, e, w, sg in SIDES: q = smin(chain(p, [h, k], [r0, r1], .03), chain(p, [k, (a[0], y0-.02, a[2])], [r1, r2], .02), .025); q = q+folds(p, k, a, .90, .14, .0085, 30, 1.1, sg)+folds(p, h, k, .95, .16, .0055, 30, 1.2)+folds(p, h, k, .10, .2, .006, 20, 1.6, 1); q = np.maximum(q, .0025-sg*p[..., 0]-.03*step(.76, .86, p[..., 1])); d = q if d is None else np.minimum(d, q)
        d = smin(d, loft(p, [(y, 0, z, max(rx*hip, r0*.6), rz) for y, _, z, rx, rz in [(a, 0, c, x*1.03*float(shape(max(a, .9), BW)), z*1.05*BD) for a, _, c, x, z in PEL]]), .035)
        return np.maximum(np.maximum(d, p[..., 1]-1.03), y0-p[..., 1])
    put('denim', mesh(f, (-.27, .09, -.20), (.27, 1.04, .22), .0055, 6200))
def shoes(l=1, w=1, sole=.024, top=.115):
    for h, k, a, s, e, w_, sg in SIDES:
        A0 = np.array(a); R = rot('y', -sg*11); loc = lambda p: (p-A(a[0], 0, a[2]))@R.T
        up = lambda q: np.maximum(np.maximum(smin(smin(ell(q, (0, .050, .012), (.045*w, .052, .066)), ell(q, (0, .036, .105*l), (.047*w, .036, .074*l)), .035), cone(q, (0, .06, -.006), (0, .135, -.004), .043*w, .044*w), .025), q[..., 1]-top), sole-.004-q[..., 1])
        so = lambda q: np.maximum(np.minimum(ell(q, (0, .02, .012), (.052*w, .07, .072)), ell(q, (0, .02, .100*l), (.054*w, .07, .084*l))), np.abs(q[..., 1]-sole*.5)-sole*.5)
        lo, hi = (a[0]-.11, -.005, a[2]-.10), (a[0]+.11, .15, a[2]+.23); put('kicks', mesh(lambda p: up(loc(p)), lo, hi, .0045, 1300)); put('soles', mesh(lambda p: so(loc(p)), lo, hi, .0045, 700))
def top(name, o, rs, hem_, neck=1.505, open_=0, hole=.066, tris=7000, cuff=1.0, puff=0, cutw=(.150, .140, .118)):
    """anything with a body and two sleeves. o: how far it stands off, rs: three radii down the arm, open_: half the gap down the front"""
    def f(p):
        y = p[..., 1]; d = torso(p, o); d = smin(d, loft(p, [(hem_, 0, .002, cutw[0]*float(shape(.95, BW))+o, .116*BD+o), (hem_+.10, 0, .002, cutw[1]*float(shape(1.0, BW))+o, .108*BD+o), (1.16, 0, .002, cutw[2]*float(shape(1.13, BW))+o, .092*BD+o)], 2.1), .05)
        for h, k, a, s, e, w, sg in SIDES: e_, w_ = np.array(e), np.array(w); s_ = (s[0]*.95, s[1]-.022, s[2]); q = smin(chain(p, [s_, e], rs[:2], .02), chain(p, [e, tuple(e_+(w_-e_)*cuff)], rs[1:], .02), .02); q = q+folds(p, s, e, .92, .2, .0085, 24, 1.5)+folds(p, e, w, .18, .25, .008, 24, 1.4, 2); q = np.maximum(q, along(p, e, w)*.29-.29*cuff-.004+0*y if cuff < 1 else -9); d = smin(d, q, .035)
        d = d+puff*np.cos(y*34)*step(1.2, 1.0, y); d = np.maximum(np.maximum(d, hem_-y), y-neck-np.maximum(np.abs(p[..., 0])-.09, 0)); d = smax(d, -np.maximum(length(np.stack([p[..., 0], (p[..., 2]+.012)], -1))-hole, 1.44-y), .006)
        if open_: d = smax(d, np.where(p[..., 2] > 0, open_+.030*step(1.30, 1.48, y)-np.abs(p[..., 0]), -1), .006); d = np.maximum(d, -torso(p, o-.012)+np.where(np.abs(p[..., 0]) < .15, 0, -1))
        return d
    put(name, mesh(f, (-.61, hem_-.02, -.22), (.61, 1.57, .22), .0062, tris)); return f
def tee(name='tee', o=.006): f = lambda p: np.maximum(np.maximum(np.maximum(-.010-p[..., 2], np.abs(p[..., 0])-.105), np.maximum(np.maximum(torso(p, o), .985-p[..., 1]), p[..., 1]-1.50)), np.maximum(p[..., 1]-1.50, -np.maximum(length(np.stack([p[..., 0], p[..., 2]+.004], -1))-.060, 1.455-p[..., 1]))); put(name, mesh(f, (-.24, .97, -.18), (.24, 1.51, .20), .0055, 2200)); return f
ring = lambda name, y, r, th, z=-.012, tilt=.012: put(name, strand([(np.sin(b)*r*1.04, y-tilt*np.cos(b), z+np.cos(b)*r) for b in np.linspace(np.pi-.1, 3*np.pi+.1, 19)], th, th, Yf, 24, 6, even))
cuffs = lambda name, r, at=.93: [put(name, mesh(tube(np.array(e)+(np.array(w)-np.array(e))*at, np.array(w)+(np.array(w)-np.array(e))*.05, r, r*.94, .006), *box(e, w, .10), .0048, 420)) for h, k, a, s, e, w, sg in SIDES]
hands('skin')
if V_:   # the navy hoodie, undone, over a plain white shirt
    wear('denim', '#3a3f55', '#171927'); wear('kicks', '#f2f0ee', '#a5a2b8'); wear('soles', '#ffffff', '#b9b6cc'); wear('tee', '#ffffff', '#b4b2cd'); wear('hoodie', '#414766', '#1d2036'); wear('lining', '#79cdb0', '#357c6d'); wear('metal', '#d5d9e6', '#7d8299')
    jeans(.076, .054, .050); shoes(); tee(); f = top('hoodie', .020, [.070, .061, .055], .955, open_=.046, hole=.074); cuffs('hoodie', .050); TAG = 'trunk'
    put('hoodie', mesh(lambda p: smax(smin(ell(p, (0, 1.485, -.100), (.105, .062, .060)), ell(ab(p), (.074, 1.492, -.030), (.040, .046, .074)), .04), -ell(p, (0, 1.535, -.050), (.078, .062, .076)), .012), (-.13, 1.40, -.18), (.13, 1.56, .07), .0052, 1500))
    zz = lambda x, y: project(f, x, y, .02, .26)
    for s in (-1, 1): put('metal', strand([(s*(.049+.030*float(step(1.30, 1.48, np.array(y)))), y, zz(s*(.058+.030*float(step(1.30, 1.48, np.array(y)))), y)+.001) for y in np.linspace(.965, 1.40, 7)], .0035, .0035, Zf, 14, 4, even)); put('lining', strand([(s*.078, 1.452, zz(s*.085, 1.44)+.012), (s*.080, 1.38, zz(s*.085, 1.38)+.006), (s*.078, 1.29, zz(s*.085, 1.29)+.007)], .0048, .0048, Zf, 10, 5, even))
if H_:   # a work jacket, a grey shirt, boots that have seen things
    wear('denim', '#39404f', '#151a24'); wear('kicks', '#a8713f', '#52301f'); wear('soles', '#e9dcc2', '#93847c'); wear('tee', '#aeb4c0', '#5f6577'); wear('jacket', '#8d4a30', '#431d1c'); wear('lining', '#e8dcc6', '#93847c')
    jeans(.088, .074, .068, hip=.90); shoes(1.12, 1.18, .032, .150); tee(o=.010); top('jacket', .030, [.092, .083, .070], .895, neck=1.53, open_=.066, hole=.100, tris=7600, cutw=(.128, .134, .146)); cuffs('jacket', .060); TAG = 'trunk'
    for s in (-1, 1): put('lining', strand([(s*.004, 1.532, -.106), (s*.084, 1.526, -.058), (s*.110, 1.494, .030), (s*.097, 1.430, .108), (s*.081, 1.35, .140)], .040, .016, lambda c: np.array([c[0]*3, .9, c[2]+.3]), 14, 6, lambda t: 1-.55*t))
# ---------------------------------------------------------------- heads: the masks stay at home
TAG = 'auto'; FINE = .15; thin = lambda s: s.replace('22, 8)', '15, 7)').replace('26, 8,', '18, 7,')
if V_: run(cut('# ================================================================ head', '# ---- the moth mask')); HS = 1
else: s = cut('head = cut(', 'def holes(', CS); run(s[:s.index('kit = cut(')].replace("'# ---- the moth mask')", "'# ---- the moth mask')")); HS = dict(poppy=1.07, harrow=1.0, gus=1.05)[WHO]
run(cut('def lines(', 'def on(', CS)); run(cut('def brows(', 'def shell(', CS)); hair = cut("TAG = 'hair'", '# back and sides')
crew = lambda a, b: '\n'.join(l[4:] for l in cut(a, b, CS).split('\n'))
if V_:
    run(thin(cut('# ---- hair', '# earring'))); TAG = 'head'; brows([(.0125, .0185), (.026, .0245), (.040, .0265), (.054, .0195)], .0030)
if H_: run(thin(crew("    run(hair[:hair.index(\"H.append(('hair'\")]); H.append(('hair', mesh(lambda p: np.maximum(ell(p, tuple(C), tuple(Rr+.0065))", "    TAG = 'head'; shell('mask'"))); TAG = 'head'; brows([(.0130, .0134), (.028, .0174), (.045, .0186), (.063, .0130)], .0056)
TAG = 'auto'
for name, q, t in H: v = np.array(q[0], np.float32).copy(); v[:, :2] *= HS; v[:, 2] = (v[:, 2]+.02)*HS-.02; put(name, move((v,)+tuple(q[1:]), o=(0, 1.673, .004)), tag=t)
# ---------------------------------------------------------------- one small file: the same layout as pack.py, with each thing's two colours beside it
from rig import weights
BASE = dict(brow='7c2326', skin='f3d3c0', hair='cfc6ea', gold='d9a441', mint='7fe0bd', trim2='5fd0aa', white='ffffff', iris='4fd6a4', iris2='1b6b5c', pupil='10222a', shine='ffffff', lash='2a1c33', lips='a9605c'); head = []; blob = b''
for n in sorted(OUT):
    v, t, nn = OUT[n][:3]; nm = 'boots' if n in ('kicks', 'soles') else 'trousers' if n in ('denim', 'tights') else n; j, w = weights(v, [t_ for t_, k in TAGS[n] for _ in range(k)], nm, torso); lo, hi = v.min(0), v.max(0); q = np.round((v-lo)/np.maximum(hi-lo, 1e-9)*65535).astype(np.uint16); m = np.round(np.clip(nn, -1, 1)*127).astype(np.int8)
    blob += b''.join([np.concatenate([q, np.zeros((len(q), 1), np.uint16)], 1).tobytes(), np.concatenate([m, np.zeros((len(m), 1), np.int8)], 1).tobytes(), t.astype(np.uint32).tobytes(), j.tobytes(), w.tobytes()]); l = LOOKS.get(n); head.append(dict(n=n, c=l[0][1:] if l else BASE[n], s=l[1] if l else None, lo=lo.tolist(), hi=hi.tolist(), nv=len(v), nt=len(t), uv=False))
h = json.dumps(dict(parts=head)).encode(); h += b' '*(-len(h) % 4); open(FILE, 'wb').write(len(h).to_bytes(4, 'little')+h+blob); print(WHO, sum(p['nt'] for p in head), 'triangles', len(blob), 'bytes')
