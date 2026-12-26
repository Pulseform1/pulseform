# Texture sheets of the research boat LANTERN: hull (outside), cabin (inside), things (papers, books, photographs, instruments), glow (all that shines).
# Everything here is painted by code; no scans.
import hashlib, inspect, pickle
import numpy as np
from scipy.ndimage import gaussian_filter
import ph, tex
from tex import Sheet, addn, fbm, flat, slope
from kit import lerp, png, shrink, sstep
W = 2048
def up(h, w=W): n = np.zeros((h, w, 3)); n[..., 2] = 1; return n
def g_(a, s): return gaussian_filter(a, s, mode=('nearest', 'wrap'))
def run_down(src, decay):
    """streaks: whatever is in src runs down and fades; decay per column"""
    o = np.empty_like(src); a = np.zeros(src.shape[1])
    for y in range(src.shape[0]): a = np.maximum(a * decay, src[y]); o[y] = a
    return o
def lay(c, h, rough, metal, ao=None, k=1.):
    H = h.shape[0]; return dict(color=np.clip(c, 0, 1), normal=addn(up(H, h.shape[1]), slope(h, k)), rough=np.clip(np.broadcast_to(rough, h.shape), .08, 1), ao=np.ones(h.shape) if ao is None else np.clip(ao, 0, 1), metal=np.clip(np.broadcast_to(metal, h.shape), 0, 1))
def enamel(h, w, rng, rgb, wear=.6, under=(.30, .20, .14), primer=(.46, .25, .17), rough=.42, edge=0., um=.35, dirt=.5, gr=1., old=None, ew=1.1):
    """chipped paint over primer over steel, worn along the edges of the strip when edge > 0 (pixels)"""
    big, fine, mid = fbm(h, w, 90, 40, rng, 4), fbm(h, w, 3, 3, rng, 3), fbm(h, w, 22, 14, rng, 4); f = .55 * big + .55 * mid + .22 * fine
    if edge: y = np.arange(h)[:, None]; d = np.minimum(y, h - 1 - y) / edge; f = f + ew * np.exp(-d ** 1.3) * (1 + .6 * fbm(h, w, 40, 200, rng))
    chip = sstep(wear, wear + .05, f); prim = sstep(wear - .16, wear - .12, f); c = np.asarray(rgb, float) * (1 + .05 * big + .022 * fine)[..., None]
    if old is not None: c = lerp(c, np.asarray(old, float) * (1 + .04 * fine)[..., None], sstep(.2, .32, fbm(h, w, 60, 40, rng, 4) * .8 - .25)[..., None])
    c = lerp(c, np.asarray(primer) * (1 + .1 * fine)[..., None], prim[..., None]); c = lerp(c, np.asarray(under) * (1 + .22 * mid + .12 * fine)[..., None], chip[..., None]); d_ = sstep(.0, 1.1, fbm(h, w, 60, 50, rng, 4)) * dirt; c = lerp(c, c * np.array([.60, .56, .47]), d_[..., None])
    s = g_(chip * .6 + prim * .4, .8); return lay(c, -s * 1.3 * gr + .10 * fine, lerp(rough + .10 * big + .04 * fine + .12 * d_, .78, np.maximum(chip, prim * .6)), chip * um, 1 - .25 * np.clip(4 * s * (1 - s), 0, 1))
def sheen(r, k, rng, tint=(1., .97, .90)):
    """painted reflections across the strip: a bright line, a softer one, a dark lower side"""
    h, w = r['rough'].shape; v = np.arange(h)[:, None] / (h - 1.); n = .8 + .35 * fbm(4, w, 160, 1, rng, 3)[1][None]; g = 1.1 * np.exp(-((v - .30) / .065) ** 2) * n + .42 * np.exp(-((v - .52) / .13) ** 2) - .34 * sstep(.55, .95, v) - .22 * np.exp(-(v / .07) ** 2); c = r['color']; r = dict(r); r['color'] = np.clip(c * (1 + k * .75 * g)[..., None] + (np.clip(g, 0, 9) * k * .16)[..., None] * np.asarray(tint), 0, 1); return r
def metal(h, w, rng, rgb, rough=.4, m=1., grime=.5, gr=.05, brushed=0., tarnish=(.16, .13, .10)):
    big, fine = fbm(h, w, 60, 26, rng, 4), fbm(h, w, 2.2 + 40 * brushed, 2.2 - 1.4 * brushed, rng, 2); k = sstep(-.1, 1.1, big + .4 * fine) * grime; c = np.asarray(rgb, float) * (1 + gr * fine + .06 * big)[..., None]; c = lerp(c, np.asarray(tarnish, float), (k * .75)[..., None]); return lay(c, fine * .3, rough + .32 * k + .05 * fine, m * (1 - .6 * k))
def rivet_line(r, xs, ys, rad, k=1.):
    """rivet or screw heads in the paint of the layer r (in place): relief, a dark ring, worn top"""
    h, w = r['rough'].shape; R = int(rad * 2.4) + 2; yy, xx = np.mgrid[-R:R + 1, -R:R + 1]
    for x, y in zip(xs, ys):
        fx, fy = x % 1, y % 1; d = np.hypot(xx - fx, yy - fy); hg = np.sqrt(np.clip(1 - (d / rad) ** 2, 0, 1)) * rad * .34; gy, gx = np.gradient(hg); ring = np.exp(-((d - rad - .6) / 1.1) ** 2); Y = int(y) + yy[:, 0]; ok = (Y >= 0) & (Y < h); Y = Y[ok]; X = (int(x) + xx[0]) % w; ix = np.ix_(Y, X)
        n = r['normal'][ix]; n = np.stack([n[..., 0] - gx[ok] * k, n[..., 1] + gy[ok] * k, n[..., 2]], -1); r['normal'][ix] = n / np.linalg.norm(n, axis=-1, keepdims=True); r['color'][ix] = np.clip(r['color'][ix] * (1 - .42 * ring[ok])[..., None] * (1 + .10 * (d < rad * .7)[ok])[..., None], 0, 1); r['ao'][ix] *= 1 - .4 * ring[ok]
    return r

GREEN, ORANGE, RUST, LEAD = (.375, .475, .435), (.86, .44, .14), np.array([.37, .19, .10]), np.array([.47, .24, .16])
def plating(h, rng, rgb=GREEN, rust=.5, growth=0., stripe=False):
    """one course of hull plates, 4 m long and two plates to the strip: welds on all edges, rivets along the frames, runs of rust and grime, chips down to red lead"""
    w = W; ppm = 512; y = np.arange(h)[:, None] * np.ones((1, w)); x = np.arange(w)[None] * np.ones((h, 1)); big, mid, fine = fbm(h, w, 200, 120, rng, 4), fbm(h, w, 34, 24, rng, 4), fbm(h, w, 2.6, 2.6, rng, 3); plate = (x > w / 2) * 1.; c = np.asarray(rgb, float) * (1 + .07 * big + .035 * mid + .02 * fine + .05 * (plate - .5))[..., None]
    c = lerp(c, np.array([.47, .55, .50]) * (1 + .03 * fine)[..., None], (.55 * sstep(.35, .5, .7 * mid + .5 * big))[..., None])                 # places touched up with a paler tin
    hgt = .08 * fine + 1.1 * big; seam = np.zeros((h, w)); weld = np.zeros((h, w)); rip = lambda t: 1 + .35 * np.sin(t / 2.1)
    for x0 in (0, w / 2): d = np.abs((x - x0 + w / 2) % w - w / 2) + 1.2 * fbm(h, w, 60, 60, rng, 1); weld = np.maximum(weld, np.exp(-(d / 3.2) ** 2) * rip(y)); seam = np.maximum(seam, np.exp(-(d / 7.) ** 2))
    for y0 in (0, h): d = np.abs(y - y0); weld = np.maximum(weld, np.exp(-(d / 3.2) ** 2) * rip(x)); seam = np.maximum(seam, np.exp(-(d / 7.) ** 2))
    if stripe is not False:
        lo, hi = stripe; e = sstep(-1.5, 1.5, y - lo - 2.5 * mid) * (1 - sstep(-1.5, 1.5, y - hi - 2.5 * mid)); c = lerp(c, np.asarray(ORANGE) * (1 + .08 * big + .04 * mid)[..., None], e[..., None]); hgt = hgt + .5 * e
    fx = [q for x0 in (0, w / 2) for q in (x0 - 17, x0 + 17)]; ry = np.arange(24, h - 16, 41.); RX, RY = np.repeat(fx, len(ry)), np.tile(ry, len(fx)); near = .55 * seam; f = .62 * mid + .30 * big + .22 * fine + near; prim, chip = sstep(.70 - .1 * rust, .74 - .1 * rust, f), sstep(.80 - .1 * rust, .84 - .1 * rust, f)
    c = lerp(c, LEAD * (1 + .12 * fine)[..., None], prim[..., None]); c = lerp(c, np.array([.25, .16, .11]) * (1 + .3 * mid + .15 * fine)[..., None], chip[..., None]); src = np.maximum(chip * (rng.random((h, w)) < .06), 0.); src[:6] = np.maximum(src[:6], (rng.random((1, w)) < .05) * 1.)
    for a, b in zip(RX, RY): src[int(b), int(a + rng.integers(-3, 4)) % w] = (rng.random() < .35 * rust + .1) * rng.uniform(.4, 1)
    dec = 1 - 1 / (30 + 190 * np.clip(fbm(1, w, 14, 1, rng, 1)[0] + .5, 0, 1.4)); st = g_(run_down(g_(src, (0, 1.0)) * 2.6, dec), (1.5, .8)); st = np.clip(st, 0, 1) * (1 - .75 * sstep(h * .82, h, y)); c = lerp(c, RUST * (1 + .2 * mid)[..., None], (st * (.30 + .55 * rust))[..., None])
    gs = np.zeros((h, w)); gs[2] = np.clip(fbm(1, w, 10, 1, rng, 3)[0] + .2, 0, 1); gd = g_(run_down(gs, .9935), (2, 2.4)); c = lerp(c, c * np.array([.50, .52, .46]), (np.clip(gd, 0, 1) * .55)[..., None])
    rg = .52 + .10 * big + .05 * fine; me = chip * .2
    if growth:
        m = sstep(.35 - growth * .8, 1.1 - growth * .6, .6 * big + .6 * mid + .5 * (y / h - .5)); gr = np.array([.20, .23, .12]); c = lerp(c, gr * (1 + .35 * mid + .25 * fine)[..., None], (m * .8)[..., None]); rg = lerp(rg, .92, m); hgt = hgt + 1.2 * m * (1 + fine)
        for _ in range(int(900 * growth)):                                                                                                                                              # barnacles, in patches
            a, b = rng.integers(0, w), rng.integers(6, h - 6)
            if .6 * mid[b, a] + .5 * big[b, a] < .25: continue
            R = rng.uniform(2.2, 5.5); q = int(R) + 2; yy, xx = np.mgrid[-q:q + 1, -q:q + 1]; d = np.hypot(xx, yy) / R; Y = np.clip(b + yy[:, 0], 0, h - 1); X = (a + xx[0]) % w; ix = np.ix_(Y, X); k = 1 - sstep(.8, 1.1, d); hh = np.where(d < .35, d * 2.2, 1.1 - d) * k; hgt[ix] = np.maximum(hgt[ix], hgt[ix] + hh * 2.6); c[ix] = lerp(c[ix], np.array([.62, .59, .50]) * (1 - .55 * (d < .3))[..., None], (k * .85)[..., None])
    s = g_(prim * .4 + chip * .6, .8); r = lay(c * (1 - .28 * seam * (1 - np.clip(weld, 0, 1)))[..., None], hgt + 2.4 * weld - 1.4 * s, lerp(rg, .82, np.maximum(prim * .5, np.maximum(chip, st * .7))), me, 1 - .35 * seam + .3 * np.clip(weld, 0, 1), .8)
    return rivet_line(r, RX, RY, 5.2, .9)
def decals(rng):
    """small plates screwed to the hull: vent, flood slots, signs"""
    import subthings as T
    def plate(w, h, c): im, d = T.panel(w, h, c, .06); d.rectangle(T.P(1.5, 1.5, w - 1.5, h - 1.5), outline=T.rgb(*[v * .62 for v in c]), width=3); [T.screw(d, x, y, 2.6) for x in (7, w - 7) for y in (7, h - 7)]; return im, d
    def fin(im, dark=None, rust=.6):
        a = T.arr(im); h, w = a.shape[:2]; hg = np.zeros((h, w)) if dark is None else -g_(dark, .8) * 3.; m = sstep(.45, 1.1, fbm(h, w, 9, 14, rng, 3)) * rust; a = lerp(a, RUST * (1 + .2 * fbm(h, w, 3, 3, rng))[..., None], m[..., None]); return lay(a, hg + .1 * fbm(h, w, 2, 2, rng), .6 + .2 * m, 0., None if dark is None else 1 - .75 * g_(dark, 1.2))
    out = []; w, h = 156, 104; im, d = plate(w, h, GREEN); dk = np.zeros((h, w))
    for i in range(7): y = 18 + i * 10.4; d.rectangle(T.P(18, y, w - 18, y + 5), fill=(8, 11, 11)); d.line(T.P(18, y + 6, w - 18, y + 6), fill=T.rgb(.56, .64, .58), width=2); dk[int(y):int(y) + 5, 18:w - 18] = 1
    out.append(('vent', fin(im, dk))); w = 220; im, d = plate(w, h, (.33, .42, .385)); dk = np.zeros((h, w)); Y, X = np.mgrid[0:h, 0:w]
    for x in (45, 110, 175): d.rounded_rectangle(T.P(x - 24, 36, x + 24, 68), 15 * T.Q, fill=(6, 9, 9), outline=T.rgb(.24, .27, .24), width=4); dk = np.maximum(dk, ((np.maximum(np.abs(X - x) - 8, 0) / 16) ** 2 + ((Y - 52) / 16) ** 2 < 1) * 1.)
    out.append(('slots', fin(im, dk, .9))); w = 250; h = 62; im, d = T.sheet(w, h, (.74, .55, .14)); d.rectangle(T.P(3, 3, w - 3, h - 3), outline=T.rgb(.08, .08, .08), width=4); d.polygon(T.P(28, 12, 44, 32, 34, 32, 34, 50, 22, 50, 22, 32, 12, 32), fill=T.rgb(.08, .08, .08)); T.text(d, 142, 31, 'WET ROOM', 27, (.08, .08, .08), bold=2); out.append(('wet', fin(im, None, .45))); w = 250; im, d = T.sheet(w, h, (.80, .78, .70)); d.rectangle(T.P(3, 3, w - 3, h - 3), outline=T.rgb(.62, .12, .08), width=5); T.text(d, 125, 31, 'MIND THE BLADES', 21, (.62, .12, .08), bold=2); out.append(('blades', fin(im, None, .5)))
    w, h = 250, 62; im, d = T.sheet(w, h, GREEN); [T.text(d, 24 + 50 * i, 31, str(k), 30, (.84, .82, .74), bold=2) for i, k in enumerate((2, 4, 6, 8, 10))]; out.append(('numbers', fin(im, None, .4))); return out
def hull_sheet():
    """2048 x 2048, 4 m x 4 m"""
    rng = np.random.default_rng(400); s = Sheet(W, W, 512, 4); s.row('plate', plating(543, rng, rust=.45)); s.row('low', plating(543, rng, rust=.8, growth=.55)); s.row('stripe', plating(154, rng, rust=.5, stripe=(44, 110)))
    s.row('letter', enamel(236, W, rng, (.80, .77, .67), wear=.62, dirt=.4)); s.row('trim', enamel(66, W, rng, (.34, .435, .40), wear=.60, edge=7, dirt=.55)); s.row('steel', metal(48, W, rng, (.40, .41, .40), .55, .85, .8, .08, tarnish=(.23, .15, .10))); s.row('yellow', enamel(48, W, rng, (.76, .56, .14), wear=.56, edge=5)); s.row('orange', enamel(48, W, rng, ORANGE, wear=.76, edge=4, ew=.6)); s.row('bronze', metal(40, W, rng, (.60, .42, .22), .34, 1., .55, tarnish=(.17, .22, .17))); s.row('rubber', metal(28, W, rng, (.05, .05, .052), .8, 0., .5, .2)); s.row('zinc', metal(40, W, rng, (.60, .62, .63), .6, .7, .7, .15, tarnish=(.55, .56, .54))); s.row('black', enamel(40, W, rng, (.09, .095, .10), wear=.66, edge=5)); s.patches(decals(rng)); print('hull sheet used', s.y, 'of', s.h); return s
def painted(h, rng, rgb, old, scuff=0., stain=.5, pitch=512, screws=61):
    """painted steel lining inside the boat: scratched paint (scan), a cover strip with screws every metre, an older colour where it is worn through, faint runs"""
    S = tex.strip(tex.scan('green_metal_rust', 512), W, h, [(0, 512)], rng, 500, 90); sc = S['color']; L = tex.lum(sc); d = L - g_(L, 14); warm = sstep(.05, .16, sc[..., 0] - .82 * sc[..., 1]); y = np.arange(h)[:, None] * np.ones((1, W)); x = np.arange(W)[None] * np.ones((h, 1)); big, mid, fine = fbm(h, W, 190, 110, rng, 4), fbm(h, W, 30, 20, rng, 4), fbm(h, W, 2.4, 2.4, rng, 3); rgb, old = np.asarray(rgb, float), np.asarray(old, float)
    c = rgb * (1 + .045 * big + .025 * mid + .014 * fine + 1.5 * d)[..., None]; c = lerp(c, rgb * np.array([.93, .89, .78]), (.55 * sstep(.1, 1., fbm(h, W, 120, 80, rng)))[..., None]); e = np.abs((x + pitch / 2) % pitch - pitch / 2); st = 1 - sstep(12.5, 14., e); edge = np.exp(-((e - 14.5) / 1.6) ** 2); hor = np.minimum(y, h - 1 - y)
    worn = .62 * mid + .30 * big + .25 * fine + .40 * np.exp(-((e - 13) / 7.) ** 2) + .30 * np.exp(-(hor / 6.) ** 2) + .55 * warm; o = sstep(.86, .91, worn); b = sstep(1.04, 1.09, worn); c = lerp(c, old * (1 + .05 * mid + .03 * fine)[..., None], o[..., None]); c = lerp(c, np.array([.33, .25, .19]) * (1 + .25 * mid + .1 * fine)[..., None], b[..., None])
    hg = 1.7 * st + .10 * fine - .5 * g_(o, .8) - .7 * g_(b, .8) + 1.0 * np.exp(-((hor - 1) / 2.4) ** 2); c = c * (1 - .34 * edge * (e > 13) - .10 * np.exp(-(hor / 2.5) ** 2))[..., None]
    sx = [q * pitch + a for q in range(W // pitch) for a in (0,)]; sy = np.arange(26, h - 12, float(screws)); X, Y = np.repeat(sx, len(sy)), np.tile(sy, len(sx)); src = np.zeros((h, W))
    for a, q in zip(X, Y): src[int(q) + 4, int(a + rng.integers(-2, 3)) % W] = (rng.random() < .45) * rng.uniform(.3, 1)
    src[2] = np.clip(fbm(1, W, 7, 1, rng, 3)[0] - .25, 0, 1); dec = 1 - 1 / (40 + 170 * np.clip(fbm(1, W, 12, 1, rng, 1)[0] + .5, 0, 1.4)); r_ = np.clip(g_(run_down(g_(src, (0, .9)) * 2.2, dec), (1.5, .8)), 0, 1) * (1 - .8 * sstep(h * .8, h, y)); c = lerp(c, c * np.array([.72, .56, .38]), (r_ * stain)[..., None])
    if scuff:
        m = np.zeros((h, W))
        for _ in range(int(70 * scuff)):                                                             # boots and boxes
            a, q, ln, wd = rng.uniform(0, W), h * (1 - rng.beta(1.2, 3.2)), rng.uniform(14, 90), rng.uniform(.8, 2.4); t = np.linspace(0, 1, int(ln)); yy = q + (t - .5) ** 2 * rng.uniform(-14, 14) + (t - .5) * rng.uniform(-9, 9); xx = a + t * ln
            for k in range(-2, 3): Yk = np.clip((yy + k).astype(int), 0, h - 1); m[Yk, xx.astype(int) % W] = np.maximum(m[Yk, xx.astype(int) % W], np.exp(-(k / wd) ** 2) * np.sin(np.pi * t) * rng.uniform(.3, .9))
        c = lerp(c, c * np.array([.45, .43, .40]), (g_(m, .5) * .8)[..., None]); c = c * (1 - .30 * sstep(.72, 1.05, y / h + .10 * mid))[..., None]
    r = lay(c, hg, .50 + .08 * big + .04 * fine + .10 * r_ + .2 * b - .06 * st, b * .3, 1 - .30 * edge, .9); r['normal'] = addn(r['normal'], np.stack([S['normal'][..., 0] * .5, S['normal'][..., 1] * .5, 0 * L], -1)); return rivet_line(r, X, Y, 4.4, .9)
def recolour(tid, h, rng, mean, contrast=1., sat=1., rough=None, ys=None, rot=False, seg=560, flat_=.4, nk=1., flipy=True, fade=70):
    S = tex.scan(tid, 512, rot); H = S['color'].shape[0]; r = tex.strip(S, W, h, ys or [(0, H)], rng, seg, fade, flipy); r = dict(r, color=tex.tone(r['color'], mean, contrast, sat, flat_), metal=np.zeros((h, W))); r = tex.nscale(r, nk); return r if rough is None else dict(r, rough=np.clip(rough + (r['rough'] - r['rough'].mean()) * .8, .15, 1))
def rings(r, rng, n, R=(20, 23), k=.35):
    """marks of wet mugs on a table top"""
    h, w = r['rough'].shape; Y, X = np.mgrid[0:h, 0:w]
    for _ in range(n): a, b, q = rng.uniform(0, w), rng.uniform(.1, .9) * h, rng.uniform(*R); dx = (X - a + w / 2) % w - w / 2; d = np.hypot(dx, Y - b); t = np.arctan2(Y - b, dx); m = np.exp(-((d - q) / 1.5) ** 2) * (.4 + .6 * np.sin(t + rng.uniform(0, 6)).clip(0, 1)); r['color'] = r['color'] * (1 - k * m)[..., None]
    return r
def cabin_sheet():
    """2048 x 2048, 4 m x 4 m: everything built in, painted, wooden or sewn inside the boat"""
    rng = np.random.default_rng(402); s = Sheet(W, W, 512, 4); s.row('cream', painted(384, rng, (.795, .76, .655), (.56, .63, .55), stain=.40)); s.row('green', painted(312, rng, (.365, .45, .39), (.575, .585, .49), scuff=1., stain=.35))
    r = recolour('wood_table_worn', 205, rng, (.455, .325, .225), 1.15, .82, .42); s.row('wood', rings(r, rng, 9)); s.row('planks', recolour('wood_cabinet_worn_long', 180, rng, (.45, .315, .20), .9, .72, .46, ys=[150], rot=True, seg=1024, flipy=False, nk=.8, fade=120))
    S = tex.scan('metal_plate', 512); hh = ph.load('metal_plate', 'height', '1k'); hh = tex._rs(hh, 256, 256); hh = (hh - hh.min()) / (np.ptp(hh) + 1e-6); r = tex.strip(dict(S, lift=hh.astype(np.float32)), W, 205, [(0, 256)], rng, 512, 60, False); up_ = sstep(.55, .8, r.pop('lift')); big, mid, fine = fbm(205, W, 150, 60, rng, 4), fbm(205, W, 26, 20, rng, 4), fbm(205, W, 2.5, 2.5, rng, 2); d = tex.lum(r['color']); d = d - g_(d, 10); c = np.array([.265, .305, .295]) * (1 + .10 * big + .06 * mid + 1.2 * d)[..., None]; wr = up_ * sstep(-.35, .5, .6 * big + .5 * mid); c = lerp(c, np.array([.52, .51, .48]) * (1 + .06 * fine)[..., None], (wr * .85)[..., None]); c = lerp(c, c * np.array([.55, .50, .42]), ((1 - up_) * sstep(-.1, .9, mid + .5 * big) * .6)[..., None]); s.row('floor', dict(r, color=np.clip(c, 0, 1), rough=np.clip(.62 - .22 * wr + .06 * fine, .2, 1), metal=wr * .7, ao=np.clip(r['ao'], .4, 1)))
    P = np.asarray(tex.Image.open(ph.path('wool_boucle', 'color', '2k')).convert('RGB').resize((158, 157), tex.Image.LANCZOS)) / 255.; N_ = np.asarray(tex.Image.open(ph.path('wool_boucle', 'normal', '2k')).convert('RGB').resize((158, 157), tex.Image.LANCZOS)) / 255. * 2 - 1; T = lambda a: np.asarray(tex.Image.fromarray((np.clip(np.tile(a, (1, 13, 1)), 0, 1) * 255).astype(np.uint8)).resize((W, 157), tex.Image.LANCZOS)) / 255.; P, N_ = T(P), T(N_ * .5 + .5) * 2 - 1; L = tex.lum(P); pk, yl = sstep(.03, .12, P[..., 0] - P[..., 1]) * sstep(.02, .06, P[..., 2] - P[..., 1] + .06), sstep(.12, .3, P[..., 0] - P[..., 2]); c = lerp(np.array([.075, .095, .15]), np.array([.70, .63, .50]), sstep(.12, .85, L)[..., None]); c = lerp(c, np.array([.56, .15, .11]) * (.6 + .7 * L)[..., None], (pk * .95)[..., None]); c = lerp(c, np.array([.70, .47, .12]) * (.6 + .7 * L)[..., None], (yl * .9)[..., None]); s.row('cloth', dict(color=c, normal=N_ / np.linalg.norm(N_, axis=-1, keepdims=True), rough=np.full(L.shape, .95), ao=np.ones(L.shape), metal=np.zeros(L.shape)))
    r = recolour('rough_linen', 66, rng, (.74, .70, .60), 1., .7, .95, flat_=.8); y = np.arange(66)[:, None]; m = np.clip(sum(np.exp(-((y - q) / 1.3) ** 2) for q in (10, 14, 33, 52, 56)), 0, 1); r['color'] = lerp(r['color'], np.array([.27, .36, .46]), (m * .75 * np.ones((1, W)))[..., None]); s.row('canvas', r); s.row('leather', recolour('fabric_leather_02', 66, rng, (.36, .215, .145), 1.2, .95, .48, ys=[(0, 180)], flat_=.3))
    h = 66; y, x = np.mgrid[0:h, 0:W]; big, fine = fbm(h, W, 90, 14, rng, 4), fbm(h, W, 5.5, 1.1, rng, 2); se = np.exp(-((y - 3) / 1.8) ** 2); zz = se * (np.sin(x / 2.6) > .1); c = np.array([.135, .15, .17]) * (1 + .22 * big + .16 * fine)[..., None]; c = lerp(c, np.array([.42, .45, .48]), (zz * .7)[..., None]); s.row('suit', lay(c, fine * .35 + se * 1.2 + zz, .70 + .1 * big, 0.))
    s.row('trim', enamel(56, W, rng, (.76, .72, .61), wear=.80, edge=4, dirt=.45, ew=.62)); s.row('steel', sheen(metal(46, W, rng, (.46, .475, .48), .36, 1., .5), .9, rng, (.9, .97, 1.))); s.row('brass', sheen(metal(46, W, rng, (.62, .43, .19), .28, 1., .45, tarnish=(.24, .15, .07)), 1.1, rng, (1., .90, .62))); s.row('dark', enamel(46, W, rng, (.13, .138, .145), wear=.84, edge=3, under=(.34, .33, .31), primer=(.20, .20, .20), dirt=.3, ew=.7)); s.row('yellow', sheen(enamel(46, W, rng, (.78, .56, .13), wear=.74, edge=4, ew=.7), .22, rng)); s.row('red', sheen(enamel(28, W, rng, (.56, .115, .08), wear=.82, edge=3, ew=.6), .4, rng)); print('cabin sheet used', s.y, 'of', s.h); return s
def cached(name, div=(1, 2, 4)):
    """rows and three PNGs of a sheet, rebuilt when the code changes. div = shrink colour, normal, data"""
    src = inspect.getsource(tex) + inspect.getsource(inspect.getmodule(cached)); f = ph.RAW / f'{name}_{hashlib.md5(src.encode()).hexdigest()[:10]}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    for old in ph.RAW.glob(name + '_*.pkl'): old.unlink()
    s = globals()[name](); r = (s.rows, *s.images(1)); f.write_bytes(pickle.dumps(r)); s.save(str(ph.RAW / name)); return r
if __name__ == '__main__':
    import sys
    for q in sys.argv[1:]: cached(q)
