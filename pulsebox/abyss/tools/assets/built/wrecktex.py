# Surfaces of things that lie on the sea bed for years: riveted plates (repeat both ways) and a sheet of strips. Scans from Poly Haven, relief and growth painted in.
import inspect, hashlib, pickle
import numpy as np
from scipy.ndimage import gaussian_filter
import ph, tex, subtex
from tex import Sheet, addn, fbm, flat, slope, lum
from subtex import rivet_line, enamel, metal
from kit import lerp, png, shrink, sstep
W = 1024; PPM = 256
def gw(a, s): return gaussian_filter(a, s, mode='wrap')
def swrap(h, k=1.): return np.stack([-(np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * k, np.zeros_like(h)], -1)
def tiled(tid, n, roll=(0, 0), flip=False, w=W):
    """scan shrunk so that n copies fill the tile"""
    q = w // n; S = {k: np.asarray(v) for k, v in tex.scan(tid, 256).items()}; r = {}
    for k, v in S.items(): a = tex._rs(v, q, q); a = a[:, ::-1] if flip else a; a = np.tile(a, (n, n, 1) if a.ndim == 3 else (n, n)); a = a if a.shape[0] == w else tex._rs(a, w, w); a = np.roll(a, roll, (0, 1)); r[k] = np.clip(a, -1, 1) * ([-1, 1, 1] if flip and k == 'normal' else 1)
    r['normal'] = r['normal'] / np.maximum(np.linalg.norm(r['normal'], axis=-1, keepdims=True), 1e-6); return r
def blend(A, B, m): r = {k: lerp(A[k], B[k], m[..., None] if A[k].ndim == 3 else m) for k in A}; r['normal'] /= np.linalg.norm(r['normal'], axis=-1, keepdims=True); return r
_crust = {}
def crust():
    """fine pattern of a crusted rock: how much crust (0..1), its light and dark, its relief"""
    if not _crust:
        S = tiled('mossy_rock', 1); c = S['color']; L = lum(c); d = L - gw(L, 24); g = c[..., 1] - c[..., 2]; T = tiled('coral_mud_01', 2, (77, 31)); L2 = lum(T['color']); _crust.update(m=sstep(.055, .14, g - gw(g, 90) * .5), d=d / (d.std() + 1e-6), n=S['normal'], m2=sstep(.1, .9, (L2 - gw(L2, 30)) / (L2.std() + 1e-6) + .3), n2=T['normal'])
    return _crust
def growth(r, rng, amount=.5, wy=True, seed=0, lumps=1.):
    """what settles on steel and wood: a dark film, turf, thin crusts in ochre, grey and dull mauve, oysters and tube worms, a few sponges"""
    h, w = r['rough'].shape; f = lambda sx, sy, o=4: fbm(max(h, 256), w, sx, sy, rng, o, True)[:h]; big, mid, fine = f(120, 90), f(26, 24), f(2.2, 2.2, 2); c = r['color']; hg = np.zeros((h, w)); film = sstep(.35 - amount, 1.3 - amount * .7, big + .45 * mid); y0, x0 = rng.integers(0, W, 2); C = {k: np.roll(v, (-y0, -x0), (0, 1))[:h, :w] for k, v in crust().items()}
    c = lerp(c, c * .50 + np.array([.085, .088, .058]) * (1 + .3 * fine)[..., None], (film * .75)[..., None]); turf = sstep(.75 - amount * .55, 1.0 - amount * .5, .50 * mid + .55 * f(60, 60) + .30 * fine + .10 * C['d']); c = lerp(c, np.array([.185, .20, .115]) * (1 + .30 * fine + .25 * mid)[..., None], (turf * .8)[..., None]); hg += turf * (1. + .9 * fine)
    a = f(150, 130); tone_ = lerp(np.array([.42, .385, .285]), np.array([.40, .295, .29]), sstep(-.15, .35, a)[..., None]); tone_ = lerp(tone_, np.array([.33, .335, .30]), sstep(.1, .5, f(90, 90))[..., None]); m = C['m'] * sstep(.12 - amount * .7, .62 - amount * .5, .7 * f(80, 70) + .4 * mid); c = lerp(c, tone_ * (1 + .16 * C['d'])[..., None], (np.clip(m, 0, 1) * .72)[..., None]); m2 = C['m2'] * sstep(.55 - amount * .45, .85 - amount * .4, f(44, 40) + .25 * mid); c = lerp(c, np.array([.53, .49, .39]) * (1 + .13 * C['d'])[..., None], (m2 * .7)[..., None]); hg += m * .5 + m2 * 1.2
    nn = r['normal'] + np.stack([C['n'][..., 0] * m * .9 + C['n2'][..., 0] * m2, C['n'][..., 1] * m * .9 + C['n2'][..., 1] * m2, 0 * m], -1); nn = nn / np.linalg.norm(nn, axis=-1, keepdims=True); n = int(620 * amount * lumps * h * w / 1048576); mid_ = [(rng.integers(0, w), rng.integers(0, h)) for _ in range(max(2, n // 14))]
    for _ in range(n):
        kind = rng.random(); q0 = mid_[rng.integers(len(mid_))]; a, b = [int(v + rng.normal(0, 34)) for v in q0]; b = b % h if wy else int(np.clip(b, 0, h - 1)); a %= w
        R = rng.uniform(1.8, 4.6) if kind < .80 else rng.uniform(4, 9); q = int(R * 1.3) + 2; yy, xx = np.mgrid[-q:q + 1, -q:q + 1]; t = rng.uniform(0, 6.28); u, v = xx * np.cos(t) + yy * np.sin(t), (yy * np.cos(t) - xx * np.sin(t)) * rng.uniform(1.05, 1.6); th = np.arctan2(v, u); d = np.hypot(u, v) / R * (1 + .07 * np.sin(2 * th + t) + .05 * np.sin(int(rng.integers(3, 8)) * th + 2 * t)); k = 1 - sstep(.80, 1.10, d); Y, X = b + yy[:, 0], (a + xx[0]) % w; Y, ok = (Y % h, slice(None)) if wy else (Y[(Y >= 0) & (Y < h)], (Y >= 0) & (Y < h)); ix = np.ix_(Y, X); d, k = d[ok], k[ok]
        if kind < .80: col, hh = np.array([.61, .575, .475]) * rng.uniform(.62, 1.02), (1.15 - d) * 2.4 * k + np.sin(d * 9) * .35 * k                                                       # oysters, in groups
        elif kind < .92: col, hh = np.array([[.60, .30, .11], [.56, .43, .15], [.40, .15, .11]][rng.integers(3)]) * rng.uniform(.75, 1.), np.sqrt(np.clip(1 - d ** 2, 0, 1)) * R * .45      # sponge crusts
        else: col, hh = np.array([.56, .54, .47]), (np.abs(d - .6) < .25) * 2.0; k = k * (np.abs(d - .6) < .3)                                                                              # worm tubes in rings
        c[ix] = lerp(c[ix], col * (1 - .40 * sstep(.45, 1., d))[..., None], (k * .85)[..., None]); hg[ix] = np.maximum(hg[ix], hh)
    st = (lambda q: swrap(q, .8)) if wy else (lambda q: slope(q, .8)); return dict(color=np.clip(c, 0, 1), normal=addn(nn, st(gw(hg, .6))), rough=np.clip(lerp(r['rough'], .94, np.maximum(film * .7, turf)), .3, 1), ao=np.clip(r['ao'] * (1 - .25 * sstep(.2, 1.2, gw(hg, 4) - hg)), 0, 1), metal=r['metal'] * (1 - film) * .3)
def plates(seed=1, paint=(.225, .245, .235), amount=.55):
    """4 x 4 m, four strakes with laps and rivets, staggered butts, rust through the last of the paint"""
    rng = np.random.default_rng(seed); S1, S2 = tiled('rusty_metal_04', 2, (40, 90)), tiled('rusty_metal_05', 3, (10, 200), True); f = lambda sx, sy, o=4: fbm(W, W, sx, sy, rng, o, True); big, mid, fine = f(150, 120), f(30, 26), f(2, 2, 2); R = blend(S1, S2, sstep(-.25, .35, big)); c = R['color']; L = lum(c); sat = c.max(-1) - c.min(-1); pale = sstep(.30, .42, L) * (1 - sstep(.14, .26, sat)); rust = tex.tone(c, (.300, .195, .135), 1.0, .86); c = lerp(rust, np.asarray(paint) * (1 + 1.1 * (L - .42) + .06 * mid)[..., None], (pale * .72)[..., None]); orange = sstep(.45, 1., f(18, 40)); c = lerp(c, np.array([.45, .26, .125]) * (1 + .2 * fine)[..., None], (orange * (1 - pale) * .55)[..., None])
    y, x = np.mgrid[0:W, 0:W].astype(float); hg = .5 * fine * .3; k = (y // 256).astype(int); up_ = (k % 2 == 0) * 1.; e = np.minimum(y % 256, 255 - y % 256); hg += 4.2 * np.where(up_ > 0, sstep(-1.5, 1.5, e + 12), 1 - sstep(-1.5, 1.5, e - 12)) if False else 0.; lap = np.where(up_ > 0, 1., 1 - sstep(10.5, 13.5, e)); hg = hg + 3.4 * lap; edge = np.exp(-((e - 13.5) / 2.) ** 2) * (up_ == 0)
    bx = np.where(up_ > 0, 256, 768) + 0 * x; d = np.abs((x - bx + 512) % 512 - 256 if False else (x - bx + W / 2) % W - W / 2); d2 = np.abs((x - bx - 512 + W / 2) % W - W / 2); d = np.minimum(d, d2); butt = np.exp(-(d / 1.6) ** 2); hg -= 1.8 * butt; c = c * (1 - .42 * edge - .40 * butt)[..., None]; r = dict(color=np.clip(c, 0, 1), normal=addn(R['normal'] * [.8, .8, 1], swrap(gw(hg, .5), .9)), rough=np.clip(R['rough'], .55, 1), ao=np.clip(R['ao'] - .3 * edge - .3 * butt, .3, 1), metal=np.zeros((W, W)) + .15 * (1 - pale))
    xs, ys = [], []
    for j in range(4):
        for off in (7, 249): q = np.arange(8, W, 20.); xs += q.tolist(); ys += [j * 256 + off] * len(q)
        for b in ((256, 768)): q = np.arange(28, 236, 20.); xs += [b - 7] * len(q) + [b + 7] * len(q); ys += (j * 256 + q).tolist() * 2
    keep = rng.random(len(xs)) > .16; r = rivet_line(r, np.array(xs)[keep], np.array(ys)[keep], 3.6, 1.); src = np.zeros((W, W))
    for a, b in zip(np.array(xs)[~keep], np.array(ys)[~keep]): src[int(b) % W, int(a) % W] = 1.
    st = np.clip(gw(subtex.run_down(np.tile(gw(src, (0, 1.)) * 2.4, (2, 1)), 1 - 1 / (20 + 130 * np.clip(fbm(1, W, 9, 1, rng, 1)[0] + .5, 0, 1.4)))[W:], (1.5, .9)), 0, 1); r['color'] = lerp(r['color'], np.array([.50, .245, .09]), (st * .6)[..., None]); return growth(r, rng, amount)
def orm(r): return np.dstack([r['ao'], r['rough'], r['metal']])
def row_of(tid, h, rng, mean, contrast=1., sat=1., ys=None, rot=False, seg=420, flat_=.4, nk=1., flipy=True, w=W, ppm=256, fade=50): S = tex.scan(tid, ppm, rot); H = S['color'].shape[0]; r = tex.strip(S, w, h, ys or [(0, H)], rng, seg, fade, flipy); r = dict(r, color=tex.tone(r['color'], mean, contrast, sat, flat_), metal=np.zeros((h, w))); return tex.nscale(r, nk)
def wreck_parts():
    """1024 x 1024, 4 m x 4 m: decks, upper works, frames, funnel, cargo"""
    rng = np.random.default_rng(31); s = Sheet(W, W, 256, 3); g = lambda r, a, l=1.: growth(r, rng, a, False, lumps=l)
    r = row_of('old_planks_02', 256, rng, (.30, .27, .215), 1.2, .55, nk=1.3); s.row('deck', g(r, .55)); r = row_of('rusty_metal_05', 230, rng, (.31, .205, .145), 1.1, .85, nk=1.); w_ = row_of('rusty_metal_04', 230, rng, (.40, .36, .30), 1.2, .5); L = lum(w_['color']); m = sstep(.36, .46, L + .10 * fbm(230, W, 40, 30, rng)); c = lerp(r['color'], np.array([.80, .77, .65]) * (.55 + .9 * L)[..., None], (m * .92)[..., None]); r = dict(r, color=c); xs = np.arange(10, W, 22.); rivet_line(r, np.r_[xs, xs], np.r_[xs * 0 + 9, xs * 0 + 221], 3., 1.); s.row('white', g(r, .42))
    r = row_of('rusty_metal_05', 92, rng, (.295, .19, .13), 1.2, .88); s.row('frame', g(r, .50, 1.6)); r = row_of('rusty_metal_04', 118, rng, (.40, .36, .30), 1.2, .5); L = lum(r['color']); m = sstep(.34, .42, L + .10 * fbm(118, W, 40, 30, rng)); c = lerp(tex.tone(r['color'], (.30, .175, .11)), np.array([.66, .46, .14]) * (.55 + .95 * L)[..., None], (m * .93)[..., None]); s.row('gold', g(dict(r, color=c), .34)); s.row('crate', g(row_of('rough_wood', 80, rng, (.34, .27, .19), 1.2, .7, seg=300), .40)); s.row('bronze', g(metal(60, W, rng, (.30, .36, .28), .6, .5, .6, .1, tarnish=(.20, .30, .25)), .30)); s.row('rope', g(metal(30, W, rng, (.30, .27, .19), .95, 0., .5, .3), .5, .6)); s.row('silt', g(row_of('coral_mud_01', 100, rng, (.52, .47, .37), .9, .7), .10, .5)); print('wreck parts used', s.y, 'of', s.h); return s
def cached(name, *a):
    src = ''.join(inspect.getsource(m) for m in (tex, subtex, inspect.getmodule(cached))) + repr(a); f = ph.RAW / f'w_{name}_{hashlib.md5(src.encode()).hexdigest()[:10]}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    for o in ph.RAW.glob(f'w_{name}_*.pkl'): o.unlink()
    q = globals()[name](*a); r = (None, png(q['color']), png(q['normal'] * .5 + .5), shrink(png(orm(q)), W // 2, W // 2)) if isinstance(q, dict) else (q.rows, *q.images(2)); f.write_bytes(pickle.dumps(r)); (ph.RAW / f'w_{name}.png').write_bytes(r[1]); return r
if __name__ == '__main__':
    import sys
    for q in sys.argv[1:]: cached(q)
