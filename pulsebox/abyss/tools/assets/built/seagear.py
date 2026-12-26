# Small things on the sea bed: `hydrophone` (listening tripod, 1.6 m) and `dry_tube` (35 cm, holds a page of the logbook).   python seagear.py [quick]
import hashlib, inspect, pickle, sys
import numpy as np
import ph, subtex, subthings as T, tex, wrecktex
from sub import *
from tex import Sheet
from subtex import enamel, metal
from wrecktex import growth
from wreck import Half
def sheet_():
    """512 x 512, 1 m x 1 m"""
    W = 512; rng = np.random.default_rng(71); s = Sheet(W, W, 512, 3); g = lambda r, a: growth({k: np.tile(v, (1, 2, 1) if v.ndim == 3 else (1, 2)) for k, v in r.items()}, rng, a, False, lumps=.5); cut = lambda r: {k: v[:, :W] for k, v in r.items()}
    s.row('yellow', cut(g(enamel(104, W, rng, (.78, .56, .11), wear=.80, edge=4, ew=.5), .10))); s.row('orange', cut(g(enamel(104, W, rng, (.97, .57, .20), wear=1.02, primer=(.96, .70, .42), under=(.95, .72, .46), um=0., rough=.38, dirt=.12), .05))); s.row('steel', cut(g(metal(52, W, rng, (.50, .52, .52), .42, .8, .6), .16))); s.row('black', cut(g(metal(46, W, rng, (.085, .09, .095), .7, 0., .4, .15), .02))); s.row('float', cut(g(enamel(60, W, rng, (.95, .52, .17), wear=.94, primer=(.85, .5, .28), under=(.88, .58, .36), um=0.), .26)))
    def lay(im): a = T.arr(im); return dict(color=a, normal=subtex.up(*a.shape[:2]), rough=np.full(a.shape[:2], .6), ao=np.ones(a.shape[:2]), metal=np.zeros(a.shape[:2]))
    w, h = 176, 84; im, d = T.sheet(w, h, (.86, .85, .78)); d.rectangle(T.P(3, 3, w - 3, h - 3), outline=T.rgb(.12, .13, .15), width=4); T.text(d, w / 2, 24, 'HYDROPHONE', 21, (.12, .13, .15), bold=1); T.text(d, 46, 57, 'No. 4', 21, (.65, .12, .08), bold=1); T.scribble(d, 84, 50, 166, 72, 11, (.14, .18, .36), 3); a = lay(im); a['color'] = T.age(a['color'], .5)
    w, h = 220, 84; im, d = T.sheet(w, h, (.84, .81, .69)); [d.line(T.P(0, y, w, y), fill=T.rgb(.66, .70, .68), width=1) for y in range(8, h, 9)]; T.scribble(d, 8, 12, w - 10, h - 6, 9, (.13, .15, .33), 3); b = lay(im); y = np.arange(h)[:, None] / (h - 1.); b['color'] = np.clip(T.age(b['color'], .4) * (.62 + .5 * np.sin(np.pi * y) ** .7)[..., None] + (.22 * np.exp(-((y - .24) / .05) ** 2))[..., None], 0, 1); b['rough'] = b['rough'] * 0 + .22
    w, h = 96, 84; im, d = T.sheet(w, h, (.86, .85, .78)); T.text(d, w / 2, 24, 'LOG', 27, (.12, .13, .15), bold=1); T.scribble(d, 10, 50, 86, 74, 12, (.14, .18, .36), 3); c = lay(im); c['color'] = T.age(c['color'], .5); s.patches([('label', a), ('window', b), ('log', c)]); print('gear sheet used', s.y, 'of', s.h); return s
def cached():
    f = ph.RAW / f'g_gear_{hashlib.md5((inspect.getsource(tex) + inspect.getsource(wrecktex) + inspect.getsource(T) + inspect.getsource(sheet_)).encode()).hexdigest()[:10]}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    s = sheet_(); r = (s.rows, *s.images(2)); f.write_bytes(pickle.dumps(r)); s.save(str(ph.RAW / 'g_gear')); return r
class G(Half):
    def __init__(s, rows, L): super().__init__(rows, L, 7, None, 0)
    def curved(s, k, o, ax, R, a0, w, h, off=.0012, n=6):
        """a label bent round a tube: o middle, ax = reading direction along the tube, a0 = angle of its middle"""
        ax = unit(np.asarray(ax, float)); u = unit(np.cross(ax, (0, 0, 1)) if abs(ax[2]) < .9 else np.array([1., 0, 0])); v = np.cross(ax, u); f = a0 + np.linspace(-h / 2, h / 2, n) / R; di = np.cos(f)[:, None] * u + np.sin(f)[:, None] * v; P = np.stack([o + di * (R + off) - ax * w / 2, o + di * (R + off) + ax * w / 2], 1); q = Geo(); q.grid(P, s.R[k].uv(np.broadcast_to([[0., 1.]], (n, 2)), np.broadcast_to(np.linspace(0, 1, n)[:, None], (n, 2))), 'parts', N=np.stack([di, di], 1)); orient(q); s.g += q
def hydrophone(rows, L):
    s = G(rows, L); n = s.n; Y = (0, 1, 0)
    for k in range(3):
        a = k * 2.094 + .35; e = np.array([math.cos(a), 0, math.sin(a)]); s.pole([e * .56 + [0, .03, 0], e * .33 + [0, .50, 0], e * .065 + [0, 1.07, 0]] if L == 0 else [e * .56, e * .065 + [0, 1.07, 0]], .017, 'steel', n(8, 4, 3)); s.ring([(.075, -.03), (.080, .012), (.030, .030)], n(12, 6, 4), 'black', e * .56, Y)
        if L < 2: a2 = a + 2.094; e2 = np.array([math.cos(a2), 0, math.sin(a2)]); s.pole([e * .345 + [0, .46, 0], e2 * .345 + [0, .46, 0]], .008, 'steel', n(5, 3)); s.pole([e * .345 + [0, .46, 0], [0, .46, 0]], .008, 'steel', n(5, 3))
        if L == 0: s.ring([(.028, -.02), (.028, .02)], 8, 'black', e * .33 + [0, .50, 0], unit(np.array([-e[0] * .265, .57, -e[2] * .265])))
    s.ring([(.0, 1.05), (.080, 1.05), (.095, 1.062), (.095, 1.10), (.080, 1.112), (0, 1.112)] if L < 2 else [(.09, 1.05), (.09, 1.11), (0, 1.11)], n(16, 8, 5), 'steel', (0, 0, 0), Y, hard=True)
    # the yellow recorder can between the legs
    s.ring([(.070, .17), (.092, .175), (.095, .20), (.095, .225), (.085, .232), (.085, .588), (.095, .595), (.095, .62), (.092, .645), (.070, .65), (0, .652)] if L == 0 else [(.088, .17), (.088, .65), (0, .65)], n(20, 9, 5), 'yellow', (0, 0, 0), Y, hard=[1, 3, 4, 5, 6, 8] if L == 0 else True); s.ring([(0, .17), (.085, .17)], n(14, 7, 4), 'black', (0, 0, 0), Y)
    if L < 2: s.curved('label', np.array([0, .40, 0]), (0, 1, 0), .085, -.7, .19, .092)
    if L == 0:
        for y in (.30, .50): s.ring([(.0875, y - .012), (.090, y - .010), (.090, y + .010), (.0875, y + .012)], 18, 'steel', (0, 0, 0), Y)
        s.pole(spline([(0, .65, 0), (.03, .74, .02), (.05, .88, .03), (.02, 1.05, .02)], 8), .008, 'black', 5); s.pole(spline([(.05, .17, .03), (.12, .06, .10), (.30, .015, .22), (.52, .012, .20), (.70, .012, .34), (.92, -.02, .38)], 14), .009, 'black', 5)
        for k in range(4): a = k * np.pi / 2 + .3; e = np.array([math.cos(a), 0, math.sin(a)]); s.pole([e * .052 + [0, 1.11, 0], e * .060 + [0, 1.20, 0], e * .030 + [0, 1.27, 0], [0, 1.28, 0]], .0045, 'steel', 4)
    s.ring([(.026, 1.11), (.026, 1.23), (.016, 1.25), (0, 1.253)] if L < 2 else [(.05, 1.11), (.02, 1.27)], n(10, 6, 3), 'black', (0, 0, 0), Y); s.pole([(0, 1.25, 0), (.012, 1.33, 0)], .006, 'black', n(5, 3, 3)); c = np.array([.014, 1.46, 0]); a = np.linspace(-np.pi / 2, np.pi / 2, n(9, 6, 4)); s.ring(np.stack([.14 * np.cos(a), .14 * np.sin(a)], 1), n(18, 10, 6), 'float', c, unit(np.array([.15, 1, .05])), hard=False)
    if L == 0: s.ring([(.1405, -.016), (.1435, -.012), (.1435, .012), (.1405, .016)], 18, 'black', c, unit(np.array([.15, 1, .05]))); s.ring([(.024, -.02), (.024, .012), (0, .014)], 8, 'steel', (0.066, 1.112, .0), Y)
    return s.g
LAMP = np.array([.066, 1.140, 0])
def dry_tube(rows, L):
    """lies on its side along X, y = 0 is the ground"""
    s = G(rows, L); o = np.array([0, .056, 0]); X = (1, 0, 0); n = s.n; s.ring([(.046, -.135), (.046, .135)], n(20, 9), 'orange', o, X, up=(0, 1, 0))
    for sg in (1, -1): s.ring([(.0, .175), (.040, .175), (.053, .168), (.055, .160), (.055, .132), (.050, .126), (.0465, .126)][::-1] if L == 0 else [(.055, .127), (.055, .175), (0, .175)], n(20, 8), 'black', o, (sg, 0, 0), up=(0, 1, 0), hard=[2, 5] if L == 0 else True)
    if L == 0:
        for sg in (1, -1):
            for k in range(14): a = k / 14 * 2 * np.pi; e = np.array([0, math.cos(a), math.sin(a)]); s.bx((-.013, -.004, -.0035), (.013, .004, .0035), 'black', at=o + e * .0555 + [sg * .147, 0, 0], R=np.stack([(1, 0, 0), e, np.cross((1, 0, 0), e)], 1), bev=0)
        for x in (-.098, .098): s.ring([(.0465, x - .009), (.0482, x - .007), (.0482, x + .007), (.0465, x + .009)], 20, 'steel', o, X, up=(0, 1, 0))
        t = np.linspace(0, 1, 13); P = np.stack([-.098 + .196 * t, .056 + .048 * np.cos(1.9 + 0 * t) + .012 * np.sin(np.pi * t), .048 * np.sin(1.9) + .085 * np.sin(np.pi * t) ** .8], 1); P[:, 1] = np.maximum(P[:, 1] - .025 * np.sin(np.pi * t), .006); s.pole(P, .0065, 'black', 5, squash=.35); s.curved('log', o + [-.055, 0, 0], X, .046, math.pi + .45, .062, .055)
    s.curved('window', o + [.028, 0, 0], X, .046, math.pi + .45, .098, .062, n=n(7, 3)); return s.g
def main():
    from lantern import glow, GPNG
    R, c, n, o = cached(); M = {'parts': Mat('sea_gear', c, n, o, double=False), 'glow': Mat('glow', factor=(.02, .02, .02, 1), emissive=(1, 1, 1), emissive_tex=GPNG, rough=.4, metal=0.)}
    for nm, f, lv in (('hydrophone', hydrophone, 3), ('dry_tube', dry_tube, 2)):
        G_ = [f(R, L) for L in range(lv)]; occ = occluder([G_[0]], ground=0.)
        for L, g in enumerate(G_): apply_ao(g, bake_ao(g, occ, 40 if L == 0 else 20, .6 if nm == 'hydrophone' else .10, 1. if nm == 'hydrophone' else .7, .15 if nm == 'hydrophone' else .35, bias=.0012 if L == 0 else .02, inset=.006), tintdark=(.94, .98, 1.))
        N = [Node(f'{nm}_LOD{L}', g) for L, g in enumerate(G_)]
        if nm == 'hydrophone': v = glow('green'); g = Geo(); around(g, [(.021, 0), (.022, .014), (.014, .028), (0, .032)], 10, 'glow', Row(.1, .1, 1, 1e9), (0, 0, 0), (0, 1, 0), hard=False, uvf=lambda a, l, q: (v[0], v[1])); N += [Node('lamp', g, t=LAMP - [0, .015, 0], colors=False)]
        F = ph.RAW / f'{nm}.glb'; write_glb(str(F), N, M); print(nm, [g.tris for g in G_], np.round(G_[0].bounds(), 3).tolist(), F.stat().st_size // 1024, 'kB')
if __name__ == '__main__': main()
