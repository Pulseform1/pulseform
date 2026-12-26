# Plant textures: ringed palm bark, and one atlas with leaflet strips, stalks, coconut skins and frond cards that are drawn from
# the same leaflets as the modelled fronds, so the detail levels match in shape and colour.
import numpy as np
from tex import *
from tex import _rs
import ph
from kit import png, Patch, Row, sstep, lerp, unit

def bark_maps():
    """1024 x 512, 2 m of trunk (u) by one turn (v)"""
    rng = np.random.default_rng(3); S = scan('palm_tree_bark', 512, True); H = S['color'].shape[0]; W = S['color'].shape[1]
    r = strip(S, 1024, H, [(0, H * 2)], rng, seg=205, fade=46, xs=(int(W * .755), int(W * .90))); r['color'] = tone(r['color'], (.465, .425, .365), 1.05, .85, .15)
    ring = np.zeros((H, 1024)); x = 0
    while x < 1010: ring += np.exp(-((np.arange(1024)[None] - x - 5 * np.sin(np.arange(H)[:, None] / H * 2 * np.pi + x)) / 3.2) ** 2) * rng.uniform(.5, 1); x += rng.uniform(34, 62)
    r['color'] *= (1 - .30 * ring.clip(0, 1))[..., None]; r['normal'] = addn(r['normal'], slope(-ring * 4, .35)); m = sstep(.35, 1.1, fbm(H, 1024, 60, 30, rng)) * .28; r['color'] = lerp(r['color'], r['color'] * np.array([.80, .92, .68]), m[..., None]); r['ao'] = r['ao'] * (1 - .4 * ring.clip(0, 1))
    r = {k: _rs(np.asarray(v, np.float32), 1024, 512) for k, v in r.items()}; n = r['normal'] / np.linalg.norm(r['normal'], axis=-1, keepdims=True); orm = np.dstack([r['ao'], np.clip(r['rough'], .6, 1), 0 * r['ao']])
    return png(r['color']), png(n * .5 + .5), png(orm[::2, ::2])

W, H = 1024, 1024
GREEN = [(.335, .425, .150), (.375, .455, .165), (.300, .395, .150), (.425, .470, .180)]; DRY = [(.48, .385, .245), (.41, .325, .21)]
def leaf_strip(w, h, rgb, rng, dry=False):
    """one leaflet: u from stalk to tip, v across; folded along the midrib"""
    Y = (np.arange(h)[:, None] + .5) / h * 2 - 1; X = (np.arange(w)[None] + .5) / w; vein = fbm(h, w, 260, .9, rng, 3); blot = fbm(h, w, 60, 7, rng, 3); c = np.asarray(rgb) * (1 + .13 * vein + .10 * blot)[..., None]
    rib = np.exp(-(Y / .10) ** 2); c = lerp(c, np.array([.60, .58, .32]) if not dry else np.array([.60, .48, .32]), (rib * (.55 - .35 * X))[..., None]); tip = sstep(.80, 1.02, X + .06 * blot); edge = sstep(.80, 1., np.abs(Y) + .10 * blot)
    if dry: c = c * (1 - .35 * sstep(.2, 1.2, blot))[..., None]; c = lerp(c, np.array([.30, .22, .15]), (.5 * tip)[..., None])
    else: c = lerp(c, np.array([.50, .43, .20]), (.75 * tip)[..., None]); c = lerp(c, np.array([.46, .46, .20]), (.35 * edge)[..., None]); c = lerp(c, np.array([.42, .33, .18]), (sstep(1.0, 1.3, blot) * .7)[..., None])
    n = np.dstack([np.zeros((h, w)), np.broadcast_to(-.38 * np.sign(Y) * (1 - rib), (h, w)), np.ones((h, w))]); n = addn(n / np.linalg.norm(n, axis=-1, keepdims=True), slope(vein, .16)); return dict(color=np.clip(c, 0, 1), normal=n, rough=np.clip((.80 if dry else .47) + .06 * blot, 0, 1) * np.ones((h, w)), ao=np.clip(1 - .25 * rib, 0, 1) * np.ones((h, w)), metal=np.zeros((h, w)))
def stalk_strip(w, h, a, b, rng):
    v = fbm(h, w, 200, 1.4, rng, 3); X = (np.arange(w)[None] + .5) / w; c = lerp(np.asarray(a, float), np.asarray(b, float), sstep(0, .35, X)[..., None]) * (1 + .12 * v + .08 * fbm(h, w, 40, 6, rng))[..., None]; n = addn(np.dstack([np.zeros((h, w)), np.zeros((h, w)), np.ones((h, w))]), slope(v, .22)); return dict(color=np.clip(c, 0, 1) * np.ones((h, 1, 1)), normal=n, rough=np.full((h, w), .6), ao=np.ones((h, w)), metal=np.zeros((h, w)))

# leaflet layout along the blade, shared by the model and the cards (s = 0 at the first leaflet, 1 at the tip)
def leaf_len(s): return np.interp(s, [0, .06, .2, .42, .7, .9, 1.], [.36, .55, .80, .86, .68, .42, .26])
def leaf_ang(s): return np.interp(s, [0, .25, .6, .9, 1.], [68, 60, 50, 34, 16])          # degrees from the stalk
PET, BLADE = .17, .83                                                                      # share of the frond without / with leaflets
CARD_L, CARD_W = 5.0, 1.52                                                                  # metres covered by a frond card

def raster_card(w, h, strips, stalk, rng, n, width, gaps=0., droop=0., ss=2):
    """draw a flattened frond: leaflets as tapering blades, orthographic, premultiplied and filtered down"""
    Ws, Hs = w * ss, h * ss; col = np.zeros((Hs, Ws, 3)); nor = np.zeros((Hs, Ws, 3)); al = np.zeros((Hs, Ws)); rg = np.zeros((Hs, Ws)); ao = np.zeros((Hs, Ws)); px = Ws / CARD_L; py = Hs / CARD_W
    def tri(P, T, st, tilt, sh):
        x0, x1 = int(max(0, np.floor(P[:, 0].min()))), int(min(Ws - 1, np.ceil(P[:, 0].max()))); y0, y1 = int(max(0, np.floor(P[:, 1].min()))), int(min(Hs - 1, np.ceil(P[:, 1].max())))
        if x1 < x0 or y1 < y0: return
        Y, X = np.mgrid[y0:y1 + 1, x0:x1 + 1] + .5; a, b, c = P; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: return
        l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1; m = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6)
        if not m.any(): return
        uv = l0[..., None] * T[0] + l1[..., None] * T[1] + l2[..., None] * T[2]; hh, ww = st['rough'].shape; ui = np.clip((uv[..., 0] * ww).astype(int), 0, ww - 1); vi = np.clip((uv[..., 1] * hh).astype(int), 0, hh - 1); s_ = np.s_[y0:y1 + 1, x0:x1 + 1]
        col[s_][m] = (st['color'][vi, ui] * sh)[m]; nn = st['normal'][vi, ui]; q = unit(np.r_[P[-1] - (P[0] + P[1]) / 2, 0])
        w3 = nn[..., :1] * np.array([q[0], -q[1], 0]) + nn[..., 1:2] * np.array([q[1], q[0], 0]) + nn[..., 2:] * np.array([0, 0, 1.]) + np.asarray(tilt); nor[s_][m] = w3[m]; al[s_][m] = 1; rg[s_][m] = st['rough'][vi, ui][m]; ao[s_][m] = sh
    for q in range(2 * n):
        i, sd = divmod(int(q), 2); s = (i + .5 + rng.uniform(-.3, .3)) / n
        if rng.random() < gaps: continue
        l = leaf_len(s) * rng.uniform(.88, 1.08); a = np.radians(leaf_ang(s) + rng.normal(0, 4)); sg = 1 if sd else -1; b = np.array([(PET + BLADE * s) * CARD_L * .945, CARD_W / 2 + sg * .012]); d0 = np.array([np.cos(a), sg * np.sin(a)]); d1 = np.array([np.cos(a * .82), sg * np.sin(a * .82)]); lat = lambda d: np.array([-d[1], d[0]])
        wd = width * rng.uniform(.85, 1.15); mid = b + d0 * l * .45; tip = mid + d1 * l * .55; st = strips[rng.integers(len(strips))]; k = np.array([px, py]); P = [(b + lat(d0) * wd * .28) * k, (b - lat(d0) * wd * .28) * k, (mid + lat(d0) * wd * .5) * k, (mid - lat(d0) * wd * .5) * k, tip * k]
        T = np.array([[0, .22], [0, .78], [.45, 0], [.45, 1], [1, .5]]); tl = np.array([0, sg * -.22, 0]) + rng.normal(0, .16, 3) * [1, 1, 0]; sh = rng.uniform(.80, 1.06)
        for f in ((0, 1, 2), (1, 3, 2), (2, 3, 4)): tri(np.array([P[k_] for k_ in f]), T[list(f)], st, tl, sh)
    # stalk
    xs = np.linspace(0, CARD_L * .945, 24); r = np.interp(xs / CARD_L, [0, .05, PET, .6, 1], [.045, .030, .021, .012, .004]); c0 = CARD_W / 2
    for i in range(23):
        a, b, c, d = [np.array([xs[i] * px, (c0 - r[i]) * py]), np.array([xs[i] * px, (c0 + r[i]) * py]), np.array([xs[i + 1] * px, (c0 - r[i + 1]) * py]), np.array([xs[i + 1] * px, (c0 + r[i + 1]) * py])]; u0, u1 = xs[i] / CARD_L, xs[i + 1] / CARD_L
        tri(np.array([a, b, c]), np.array([[u0, 0], [u0, 1], [u1, 0]]), stalk, (0, 0, 0), 1.); tri(np.array([b, d, c]), np.array([[u0, 1], [u1, 1], [u1, 0]]), stalk, (0, 0, 0), 1.)
    # fill the empty part with the nearest leaf so that filtering does not pull in a dark fringe
    idx = distance_transform_edt(al < .5, return_distances=False, return_indices=True); g = lambda a: a[idx[0], idx[1]]; dn = lambda a: a.reshape(h, ss, w, ss, -1).mean((1, 3)).squeeze()
    nn = dn(g(nor)); nn = nn / np.linalg.norm(nn, axis=-1, keepdims=True); return dict(color=dn(g(col)), normal=nn, rough=dn(g(rg)), ao=lerp(.72, 1, dn(g(ao)).clip(0, 1)), metal=np.zeros((h, w)), alpha=dn(al))

def husk(w, h, rgb, rng, fibre=1.):
    f = fbm(h, w, 60, 1.1, rng, 3); b = fbm(h, w, 30, 26, rng, 3); c = np.asarray(rgb) * (1 + .22 * f * fibre + .14 * b)[..., None]; n = addn(np.dstack([np.zeros((h, w)), np.zeros((h, w)), np.ones((h, w))]), slope(f, .5 * fibre)); return dict(color=np.clip(c, 0, 1), normal=n, rough=np.full((h, w), .85 if fibre > .5 else .45), ao=np.clip(.9 + .1 * f, 0, 1), metal=np.zeros((h, w)))

def frond_atlas():
    rng = np.random.default_rng(8); L = {k: v.astype(np.float32).copy() for k, v in flat(H, W, (.33, .42, .15), .6).items()}; al = np.ones((H, W), np.float32); rows = {}; y = 4
    def put(r, x, yy):
        h, w = r['rough'].shape
        for k in L: L[k][yy:yy + h, x:x + w] = r[k]
        if 'alpha' in r: al[yy:yy + h, x:x + w] = r['alpha']
    lf = [leaf_strip(512, 36, c, rng) for c in GREEN]; dr = [leaf_strip(512, 36, c, rng, True) for c in DRY]; st = stalk_strip(1024, 24, (.46, .36, .16), (.47, .47, .19), rng); sd = stalk_strip(1024, 24, (.36, .27, .17), (.46, .35, .22), rng)
    for name, w, h, S, k, n, wd, gp in (('card', 1024, 312, lf, st, 56, .060, .02), ('dry', 1024, 312, dr, sd, 44, .060, .16)):
        c = raster_card(w, h, S, k, rng, n, wd, gp); put(c, 0, y); rows[name] = Patch(0, y / H, 1, (y + h) / H, CARD_L, CARD_W); y += h + 4
    c = raster_card(512, 156, lf, st, rng, 30, .122, 0.); put(c, 0, y); rows['far'] = Patch(0, y / H, .5, (y + 156) / H, CARD_L, CARD_W)
    c = raster_card(512, 156, dr, sd, rng, 26, .125, .1); put(c, 512, y); rows['far_dry'] = Patch(.5, y / H, 1, (y + 156) / H, CARD_L, CARD_W); y += 160
    def strips(items, k0):
        nonlocal y
        for i, s in enumerate(items): x = 512 * (i % 2); put(s, x, y); rows[f'leaf{k0 + i}'] = Patch((x + 2) / W, (y + 5) / H, (x + 510) / W, (y + 31) / H, 1, 1); y += 40 * (i % 2)
    def stalks(s, nme):
        nonlocal y
        put(s, 0, y); rows[nme] = Row((y + 3) / H, (y + 21) / H, .06, CARD_L); y += 28
    strips(lf, 0); stalks(st, 'stalk'); stalks(sd, 'stalk_dry'); strips(dr, 4)          # browns kept together so that small mip levels do not turn them green
    for i, (nme, c, f) in enumerate((('nut_brown', (.42, .32, .22), 1.), ('fibre', (.36, .29, .21), 1.4), ('nut_ripe', (.62, .50, .22), .4), ('nut_green', (.50, .53, .20), .25))): h = min(H - y - 4, 92); put(husk(250, h, c, rng, f), 256 * i, y); rows[nme] = Patch((256 * i + 4) / W, (y + 3) / H, (256 * i + 246) / W, (y + h - 3) / H, .25, .1)
    n = L['normal'] / np.linalg.norm(L['normal'], axis=-1, keepdims=True); orm = np.dstack([L['ao'], L['rough'], L['metal']]); print('frond atlas used', y + h)
    n = n.reshape(H // 2, 2, W // 2, 2, 3).mean((1, 3)); n /= np.linalg.norm(n, axis=-1, keepdims=True); return rows, png(np.dstack([L['color'], al])), png(n * .5 + .5), png(orm.reshape(H // 4, 4, W // 4, 4, 3).mean((1, 3)))

def banana_atlas():
    """1024 x 512: a green leaf (u from stalk to tip, v across), an old one, and strips for stem and dry leaf"""
    rng = np.random.default_rng(12); W, H = 1024, 512; L = {k: v.astype(np.float32).copy() for k, v in flat(H, W, (.36, .46, .17), .5).items()}; al = np.ones((H, W), np.float32); rows = {}
    def leaf(h, base, old):
        Y, X = np.mgrid[0:h, 0:W].astype(float); y = (Y + .5) / h * 2 - 1; x = (X + .5) / W; half = np.interp(x[0], [0, .02, .07, .20, .45, .70, .86, .95, .985, 1.], [.02, .25, .60, .90, .985, .93, .74, .46, .24, .0]); rag = .012 * fbm(1, W, 7, 1, rng, 3)[0] + .01 * fbm(1, W, 40, 1, rng, 2)[0]
        s = X - np.abs(y) ** 1.35 * h * .34; v = np.sin(s / 7.2 * 2 * np.pi) * .5 + np.sin(s / 2.9 * 2 * np.pi + 2 * fbm(h, W, 60, 60, rng)) * .25; big = fbm(h, W, 120, 60, rng, 4); band = np.interp(s % W, np.arange(W), fbm(1, W, 9, 1, rng, 3)[0]); rib = np.exp(-(y / .026) ** 2); rib2 = np.exp(-(y / .055) ** 2)
        c = np.asarray(base) * (1 + .055 * v + .10 * band + .10 * big)[..., None]; c = lerp(c, np.array([.56, .60, .30]), (rib * .85)[..., None]); e = sstep(.75, 1.02, np.abs(y) / np.maximum(half, .05)) ; br = sstep(.55, 1.2, e * 1.1 + .45 * band + .35 * big - (.35 if not old else -.25)); c = lerp(c, np.array([.42, .31, .17]) * (1 + .2 * band)[..., None], (br * .9)[..., None]); c = lerp(c, np.array([.55, .53, .22]), (.30 * sstep(.2, 1.2, big + .4 * band))[..., None])
        a = (np.abs(y) < half + rag).astype(float)
        for _ in range(26 if not old else 34):   # tears run in from the edge along the side veins
            sd = 1 if rng.random() < .5 else -1; s0 = rng.uniform(.10, .93) * W; dp = rng.uniform(.25, .85); w = rng.uniform(1.6, 5.5); t = np.abs(y); a = np.where((np.sign(y) == sd) & (np.abs(s - s0) < w * np.clip((t - dp) / (1 - dp), 0, 1) + .3 * (t > dp)) & (t > dp), 0, a)
        n = addn(np.dstack([np.zeros((h, W)), -.30 * np.sign(y) * rib2 * (1 - rib), np.ones((h, W))]), slope(v * .55 + rib * 2.5, .40)); return dict(color=np.clip(c, 0, 1), normal=n, rough=np.clip(.40 + .35 * br + .05 * big, 0, 1), ao=1 - .15 * rib2, metal=np.zeros((h, W)), alpha=a)
    y = 0
    for nme, h, b, o in (('leaf', 200, (.355, .47, .165), False), ('old', 170, (.43, .46, .19), True)):
        r = leaf(h, b, o); idx = distance_transform_edt(r['alpha'] < .5, return_distances=False, return_indices=True)
        for k in L: L[k][y:y + h] = r[k][idx[0], idx[1]]; L[k][y + h:y + h + 2] = L[k][y + h - 1]
        r['alpha'][:3] = 0; r['alpha'][-3:] = 0; r['alpha'][:, :3] = 0; r['alpha'][:, -3:] = 0; al[y:y + h] = r['alpha']; al[y + h:y + h + 2] = 0; rows[nme] = Patch(.001, (y + 1.) / H, .999, (y + h - 1.) / H, 2.2, .62); y += h + 2
    h = 66; f, b, d = fbm(h, W, 150, 2.2, rng, 4), fbm(h, W, 60, 24, rng, 4), fbm(h, W, 240, 9, rng, 3); c = np.array([.44, .47, .22]) * (1 + .14 * f)[..., None]; c = lerp(c, np.array([.36, .26, .16]) * (1 + .22 * f)[..., None], sstep(.0, .55, b + d * .8)[..., None]); c = lerp(c, np.array([.16, .12, .09]), (.6 * sstep(.8, 1.4, f + .6 * b))[..., None]); r = dict(color=np.clip(c, 0, 1), normal=addn(np.dstack([np.zeros((h, W)), np.zeros((h, W)), np.ones((h, W))]), slope(f * .9, .5)), rough=np.full((h, W), .62), ao=np.clip(.9 + .1 * f, 0, 1), metal=np.zeros((h, W)))
    for k in L: L[k][y:y + h] = r[k]
    rows['stem'] = Row((y + 2) / H, (y + h - 2) / H, .30, 2.0); y += h + 2; h = H - y; f, b = fbm(h, W, 70, 1.6, rng, 4), fbm(h, W, 50, 18, rng, 3); c = np.array([.44, .335, .21]) * (1 + .20 * f + .14 * b)[..., None]
    for k, q in dict(color=np.clip(c, 0, 1), normal=addn(np.dstack([np.zeros((h, W)), np.zeros((h, W)), np.ones((h, W))]), slope(f, .5)), rough=np.full((h, W), .85), ao=np.clip(.85 + .15 * f, 0, 1), metal=np.zeros((h, W))).items(): L[k][y:y + h] = q
    rows['dry'] = Row((y + 2) / H, (H - 2) / H, .20, 1.6); n = L['normal'] / np.linalg.norm(L['normal'], axis=-1, keepdims=True); orm = np.dstack([L['ao'], L['rough'], L['metal']]); return rows, png(np.dstack([L['color'], al])), png(n * .5 + .5), png(orm[::2, ::2])

def cached(name):
    import hashlib, pickle, inspect, tex, sys
    k = hashlib.md5((inspect.getsource(tex) + inspect.getsource(sys.modules[__name__])).encode()).hexdigest()[:10]; f = ph.RAW / f'{name}_{k}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    r = globals()[name](); f.write_bytes(pickle.dumps(r)); return r
if __name__ == '__main__':
    r = cached('frond_atlas'); open(ph.RAW / 'frond_color.png', 'wb').write(r[1]); open(ph.RAW / 'frond_normal.png', 'wb').write(r[2]); b = cached('bark_maps'); open(ph.RAW / 'bark_color.png', 'wb').write(b[0]); open(ph.RAW / 'bark_normal.png', 'wb').write(b[1])
