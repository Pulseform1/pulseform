# Texture work: resampling Poly Haven scans to one texel density, long tileable plank strips without visible repeats, worn paint,
# rope, end grain, and packing it all into one sheet (colour, OpenGL normal, ORM).
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
import ph
from kit import Row, Patch, sstep, lerp, png
SIZE = dict(green_rough_planks=1.5, wood_peeling_paint_weathered=.8, raw_plank_wall=1.9, rough_wood=.5, weathered_brown_planks=1.8, old_planks_02=2., weathered_planks=2., wood_planks_grey=1.5, blue_painted_planks=1.,
            weathered_peeling_timber=1.1, worn_planks=1.4, medieval_wood=2., rusty_metal_02=1., rust_coarse_01=2.2, brown_leather=.4, hessian_230=.3, rough_linen=.3, reed_roof_04=2.5, reed_roof_03=2.5, thatch_roof_angled=.5, bamboo_wall=2.,
            bamboo_wall_03=1.9, rusty_corrugated_iron=2., worn_corrugated_iron=1.8, corrugated_iron=1.1, palm_tree_bark=1.3, palm_bark=1.9, white_rough_plaster=1., coast_sand_rocks_02=2., stone_block_wall=2.1, rusty_painted_metal=2.2, green_metal_rust=1., wood_trunk_wall=1.2,
            old_stone_wall_02=2.1, worn_mossy_plasterwall=1.8, bamboo_wall_02=1.7, castle_brick_02_white=2.5, white_sandstone_blocks_02=2.,
            wood_table_worn=.55, wood_cabinet_worn_long=1., metal_plate=.5, metal_plate_02=2., wool_boucle=.315, fabric_leather_02=.5, rusty_metal_04=2., rusty_metal_05=1.25, rusty_metal_03=1.35, rusty_metal_sheet=2., rusty_metal_grid=1.8,
            mossy_rock=3., coral_mud_01=2., coral_ground_02=2., coral_fort_wall_01=1.36, coral_fort_wall_02=1., coral_fort_wall_03=1.1, coral_gravel=2.)
_c = {}
def _rs(a, w, h):
    if a.ndim == 2: return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((w, h), Image.LANCZOS))
    return np.stack([_rs(a[..., k], w, h) for k in range(a.shape[2])], -1)
def scan(tid, ppm, rot=False, res='2k'):
    """a scan resampled to ppm pixels per metre: dict of color (sRGB 0..1), normal (-1..1), rough, ao, metal. rot turns the grain by 90 degrees"""
    k = (tid, ppm, rot, res)
    if k in _c: return _c[k]
    while len(_c) > 3: _c.pop(next(iter(_c)))          # keep memory low: other jobs share the machine
    c = ph.load(tid, 'color', res); n = ph.load(tid, 'normal', res) * 2 - 1; m = ph.load(tid, 'arm', res); s = SIZE[tid]; w = max(8, int(round(s * ppm)))
    if n.shape[:2] != c.shape[:2]: n = _rs(n, c.shape[1], c.shape[0])
    if m.shape[:2] != c.shape[:2]: m = _rs(m, c.shape[1], c.shape[0])
    if rot:   # a quarter turn: image x' = y, y' = W - x
        c, m, n = [np.rot90(a, 1).copy() for a in (c, m, n)]; n = np.stack([-n[..., 1], n[..., 0], n[..., 2]], -1)
    if w != c.shape[1]: pad = 8; c, n, m = [np.clip(_rs(a, w, w), -1, 1.) for a in (c, n, m)]
    n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
    _c[k] = {a: b.astype(np.float32) for a, b in dict(color=np.clip(c, 0, 1), normal=n, ao=np.clip(m[..., 0], 0, 1), rough=np.clip(m[..., 1], 0, 1), metal=np.clip(m[..., 2], 0, 1)).items()}; return _c[k]

def fbm(h, w, sx, sy, rng, oct=3, wy=False):
    """smooth noise, tileable in x, about -1..1; sx, sy = feature size in pixels"""
    o = np.zeros((h, w)); amp = 1; tot = 0
    for k in range(oct):
        n = gaussian_filter(rng.standard_normal((h, w)), (max(sy / 2 ** k, .3), max(sx / 2 ** k, .3)), mode=('wrap' if wy else 'nearest', 'wrap')); n /= n.std() + 1e-9; o += n * amp; tot += amp ** 2; amp *= .55
    return o / np.sqrt(tot) * .5
def strip(S, w, h, ys, rng, seg=620, fade=70, flipy=True, xs=None):
    if isinstance(S, list): return _strips(S, w, h, ys, rng, seg, fade, flipy, xs)
    return _strips([S], w, h, [ys], rng, seg, fade, flipy, xs)
def _strips(SS, w, h, YS, rng, seg, fade, flipy, xs):
    """a w x h strip, tileable in x, stitched from random windows of a scan. ys = list of allowed top rows in the scan (already at this density) or (lo, hi) ranges"""
    n = max(2, int(round(w / seg))); e = [w * k / n for k in range(n + 1)]; x = np.arange(w); L = w / n
    jit = [gaussian_filter(rng.standard_normal(h), 2.5, mode='wrap') * 34 for _ in range(n)]; circ = lambda q: (q + w / 2) % w - w / 2
    out = {k: np.zeros((h, w) + v.shape[2:], np.float32) for k, v in SS[0].items()}
    for k in range(n):
        S, ys = SS[k % len(SS)], YS[k % len(SS)]; H, W = S['color'].shape[:2]; y = ys[rng.integers(len(ys))]; y0 = int(rng.integers(int(y[0]), max(int(y[0]) + 1, int(y[1]) - h + 1))) if isinstance(y, tuple) else int(y)
        fx, fy = rng.random() < .5, flipy and rng.random() < .5; t = circ(x - e[k] - L / 2)
        wt = sstep(-fade / 2, fade / 2, t[None] + L / 2 + jit[k][:, None]) * (1 - sstep(-fade / 2, fade / 2, t[None] - L / 2 + jit[(k + 1) % n][:, None]))
        yy = (y0 + (h - 1 - np.arange(h) if fy else np.arange(h))) % H; xx = (int(rng.integers(*(xs or (0, W)))) + (-t if fx else t).astype(int)) % W
        for key, v in S.items():
            c = v[yy][:, xx]
            if key == 'normal': c = c * np.array([-1 if fx else 1, -1 if fy else 1, 1])
            out[key] += (c * (wt[..., None] if c.ndim == 3 else wt)).astype(np.float32)
    out['normal'] /= np.maximum(np.linalg.norm(out['normal'], axis=-1, keepdims=True), 1e-6); return out
def lum(c): return c @ np.array([.3, .59, .11])
def tone(c, mean=None, contrast=1., sat=1., flat=0., keep=1.):
    """move a colour image to a new average (sRGB), scale its contrast and saturation, flatten large blotches"""
    m = c.reshape(-1, 3).mean(0); d = c - m
    if flat: lo = np.stack([gaussian_filter(d[..., k], (40, 60), mode=('nearest', 'wrap')) for k in range(3)], -1); d = d - lo * flat
    g = lum(d)[..., None]; d = g + (d - g) * sat; t = m if mean is None else np.asarray(mean, float); return np.clip(t + d * contrast * (lum(t) / max(lum(m), 1e-3)) ** .5, 0, 1)
def slope(h, k=1.):
    gy, gx = np.gradient(h); wrap = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; return np.stack([-wrap * k, gy * k, np.zeros_like(h)], -1)
def addn(n, s): r = np.stack([n[..., 0] + s[..., 0], n[..., 1] + s[..., 1], n[..., 2]], -1); return r / np.linalg.norm(r, axis=-1, keepdims=True)
def mix(A, B, m):
    """layer B over A where m = 1"""
    r = {k: lerp(A[k], B[k], m[..., None] if A[k].ndim == 3 else m).astype(np.float32) for k in ('color', 'normal', 'rough', 'ao', 'metal')}; r['normal'] /= np.linalg.norm(r['normal'], axis=-1, keepdims=True); return r
def layer(S, color=None, rough=None, metal=None, **k): r = dict(S); r['color'] = S['color'] if color is None else color; r['rough'] = S['rough'] if rough is None else np.broadcast_to(rough, S['rough'].shape); r['metal'] = S['metal'] if metal is None else np.broadcast_to(metal, S['rough'].shape); return r
def nscale(S, k): n = S['normal'] * np.array([k, k, 1]); return dict(S, normal=n / np.linalg.norm(n, axis=-1, keepdims=True))
def edge_dist(h, w): y = np.arange(h)[:, None] * np.ones((1, w)); return np.minimum(y, h - 1 - y)

def peel_mask(S): c = S['color']; return 1 - sstep(.02, .16, c[..., 0] - c[..., 2])          # paint = 1, bare wood = 0 in wood_peeling_paint_weathered

def paint_over(wood, cover, rgb, rng, S=None, fade=.5, rough=.58, thick=.9, dirt=.5, crack=None):
    """a coat of old paint: cover 0..1 (1 = paint), slight chalky variation, raised edge, dark line of dirt along the flaked rim"""
    h, w = cover.shape; big = fbm(h, w, 160, 40, rng); fine = fbm(h, w, 14, 1.2, rng, 2); rgb = np.asarray(rgb, float)
    c = rgb * (1 + .05 * big + .035 * fine)[..., None]; c = lerp(c, c.mean(-1, keepdims=True) * np.array([1.03, 1., .95]) * 1.04, (fade * .35 * sstep(-.3, .9, big))[..., None])
    if S is not None: c = c * (1 + .9 * (lum(S['color']) - gaussian_filter(lum(S['color']), 12, mode=('nearest', 'wrap'))))[..., None]
    p = dict(color=np.clip(c, 0, 1), normal=(wood if S is None else S)['normal'], rough=np.clip(rough + .06 * big + .05 * fine, .2, 1), ao=np.ones((h, w)), metal=np.zeros((h, w)))
    p = nscale(p, .55); r = mix(wood, p, cover); soft = gaussian_filter(cover, 1.6, mode=('nearest', 'wrap')); rim = np.clip(4 * soft * (1 - soft), 0, 1) ** 1.5
    r['normal'] = addn(r['normal'], slope(gaussian_filter(cover, .7, mode=('nearest', 'wrap')), thick)); r['color'] = r['color'] * (1 - dirt * .42 * rim * (1 - .5 * cover))[..., None]; r['ao'] = r['ao'] * (1 - .25 * rim); return r
def wear_cover(h, w, rng, edge=10., amount=.0, mid=0., nx=46, sides=(1, 1), rag=1.):
    """1 where paint survives: ragged loss along the plank edges plus flaked patches stretched along the grain"""
    n = fbm(h, w, nx, 2.4, rng, 4); big = fbm(h, w, 190, 14, rng); y = np.arange(h)[:, None] * np.ones((1, w)); d = np.minimum(np.where(sides[0], y, 1e9), np.where(sides[1], h - 1 - y, 1e9))
    lim = edge * (1 + .9 * rag * n + .8 * rag * big); c = sstep(-.8, .8, d - lim); f = n * .6 + big * .55; c = c * (1 - sstep(.0, .09, f - (1.05 - amount))); return c
def rivets(r, xs, y, rad, rgb=(.42, .3, .2), rust=.5, proud=1.6, metal=.55):
    """small domed nail heads with a dark ring and a faint stain"""
    h, w = r['rough'].shape; Y, X = np.mgrid[0:h, 0:w]; r = {k: v.copy() for k, v in r.items()}
    for x in xs:
        for yy in (y if np.iterable(y) else [y]):
            dx = (X - x + w / 2) % w - w / 2; d = np.hypot(dx, Y - yy); m = 1 - sstep(rad - .7, rad + .5, d); ring = np.exp(-((d - rad - .8) / 1.1) ** 2); st = np.exp(-(d / (rad * 2.6)) ** 2) * rust
            hgt = np.sqrt(np.clip(1 - (d / (rad + .3)) ** 2, 0, 1)) * proud; r['color'] = lerp(r['color'], r['color'] * np.array([.78, .58, .42]), st[..., None] * .8); r['color'] = lerp(r['color'], np.array(rgb) * (1 + .25 * (1 - d / rad).clip(0, 1))[..., None], m[..., None]); r['color'] *= (1 - .5 * ring)[..., None]
            r['normal'] = addn(lerp(r['normal'], np.array([0, 0, 1.]), m[..., None]), slope(hgt, .55)); r['metal'] = lerp(r['metal'], metal, m); r['rough'] = lerp(r['rough'], .52, m); r['ao'] = r['ao'] * (1 - .5 * ring)
    return r
def rope_tex(h, w, rng, strands=3, turns=None, rgb=(.62, .53, .38), dirt=.4):
    """laid rope: u along the rope, v round it; tileable both ways"""
    Y, X = np.mgrid[0:h, 0:w] / np.array([h, 1])[:, None, None]; turns = turns or round(w / (h * 1.05)); p = (Y * strands + X * turns / w * 1.) % 1.
    hh = np.sqrt(np.clip(1 - (2 * p - 1) ** 2, 0, 1)); fib = np.sin((p * 9 + X / w * turns * 14 - Y * 5) * 2 * np.pi) * .5 + .5; n = fbm(h, w, 5, 1.2, rng, 2); ao = sstep(0, .55, hh)
    c = np.asarray(rgb) * (.62 + .42 * ao + .10 * (fib - .5) + .10 * n)[..., None]; c = lerp(c, c * np.array([.72, .68, .62]), (dirt * sstep(-.2, 1., fbm(h, w, 60, 30, rng)))[..., None])
    def wrapn(a): a = np.vstack([a[-2:], a, a[:2]]); return slope(a, 1.)[2:-2]
    n3 = addn(np.dstack([np.zeros((h, w)), np.zeros((h, w)), np.ones((h, w))]), wrapn(hh * h * .10 + fib * .35)); return dict(color=np.clip(c, 0, 1), normal=n3, rough=np.full((h, w), .92), ao=.45 + .55 * ao, metal=np.zeros((h, w)))
def end_grain(h, w, rng, rgb=(.5, .42, .32)):
    Y, X = np.mgrid[0:h, 0:w].astype(float); cx, cy = w * .42, h * 1.35; r = np.hypot(X - cx, Y - cy) + fbm(h, w, 26, 26, rng) * 7; ph_ = r / 3.4 + 1.4 * np.sin(r / 23.) ; ring = (ph_ % 1.) ** 2
    ang = np.arctan2(Y - cy, X - cx) + fbm(h, w, 40, 40, rng) * .03; cr = np.zeros((h, w))
    for k in range(9): a0 = rng.uniform(-np.pi * .95, -np.pi * .05); r0 = rng.uniform(.2, .9) * h; cr = np.maximum(cr, np.exp(-((ang - a0) * r / rng.uniform(.8, 1.8)) ** 2) * sstep(r0, r0 + 25, r) * rng.uniform(.4, 1))
    c = np.asarray(rgb) * (1.02 - .20 * ring + .07 * fbm(h, w, 2, 2, rng, 2) + .10 * fbm(h, w, 40, 40, rng) - .6 * cr)[..., None]; hh = -ring * .5 - cr * 2.2
    return dict(color=np.clip(c, 0, 1), normal=addn(np.dstack([np.zeros((h, w)), np.zeros((h, w)), np.ones((h, w))]), slope(hh, .4)), rough=np.full((h, w), .92), ao=1 - .5 * cr, metal=np.zeros((h, w)))
def salt(S, rng, k=.3, rgb=(.74, .73, .69), nx=90, ny=9):
    """pale dried-salt bloom, streaked along the grain"""
    h, w = S['rough'].shape; m = sstep(.15, 1.1, fbm(h, w, nx, ny, rng, 4) + .5 * fbm(h, w, 240, 40, rng)) * k; return dict(S, color=lerp(S['color'], np.asarray(rgb), m[..., None]), rough=np.clip(S['rough'] + m * .1, 0, 1))
def grime(S, rng, k=.35, rgb=(.17, .14, .10), nx=70, ny=30):
    h, w = S['rough'].shape; m = sstep(.0, 1.2, fbm(h, w, nx, ny, rng, 4) + (1 - S['ao']) * 1.2) * k; return dict(S, color=lerp(S['color'], S['color'] * np.asarray(rgb) * 3., m[..., None]))
def patch(S, w, h, x0=0, y0=0):
    H, W = S['color'].shape[:2]; yy, xx = (y0 + np.arange(h)) % H, (x0 + np.arange(w)) % W; return {k: v[yy][:, xx].copy() for k, v in S.items()}
def flat(h, w, rgb, rough=.7, metal=0.): return dict(color=np.broadcast_to(np.asarray(rgb, float), (h, w, 3)).copy(), normal=np.broadcast_to(np.array([0, 0, 1.]), (h, w, 3)).copy(), rough=np.full((h, w), rough), ao=np.ones((h, w)), metal=np.full((h, w), metal))

class Sheet:
    """stack strips and patches into one texture sheet w x h pixels; ppm = pixels per metre"""
    def __init__(s, w, h, ppm, pad=5): s.w, s.h, s.ppm, s.pad = w, h, ppm, pad; s.y = 0; s.L = flat(h, w, (.4, .35, .3)); s.L = {k: v.astype(np.float32).copy() for k, v in s.L.items()}; s.rows = {}
    def _put(s, r, y, x=0, wrap=True):
        h, w = r['rough'].shape
        for k in s.L: v = r[k]; s.L[k][y:y + h, x:x + w] = v; p = s.pad; s.L[k][max(0, y - p):y, x:x + w] = v[:1]; e = min(s.h, y + h + p); s.L[k][y + h:e, x:x + w] = v[-1:]
    def row(s, name, r, height=None):
        h, w = r['rough'].shape; assert w == s.w, (name, w); y = s.y + s.pad; assert y + h + s.pad <= s.h, (name, 'sheet full', y + h); s._put(r, y); s.y = y + h + s.pad; e = .75 / s.h
        s.rows[name] = Row(y / s.h + e, (y + h) / s.h - e, height or h / s.ppm, s.w / s.ppm); return s.rows[name]
    def patches(s, items):
        """items: list of (name, layer) laid side by side in one band"""
        hm = max(r['rough'].shape[0] for _, r in items); y = s.y + s.pad; assert y + hm <= s.h, ('sheet full', y + hm); x = 0
        for name, r in items:
            h, w = r['rough'].shape; assert x + w <= s.w, (name, 'band full', x + w); q = {k: np.pad(v, ((0, 0), (0, 0)) if v.ndim == 2 else ((0, 0), (0, 0), (0, 0))) for k, v in r.items()}
            s._put(q, y, x); g = 2.5; s.rows[name] = Patch((x + g) / s.w, (y + g) / s.h, (x + w - g) / s.w, (y + h - g) / s.h, w / s.ppm, h / s.ppm); s.rows[name + '_row'] = Row((y + g) / s.h, (y + h - g) / s.h, h / s.ppm, s.w / s.ppm, (x + g) / s.w, (x + w - g) / s.w); x += w
        s.y = y + hm + s.pad
    def __getitem__(s, k): return s.rows[k]
    def images(s, orm_div=2, nk=1.):
        L = s.L; n = L['normal'] * np.array([nk, nk, 1]); n = n / np.linalg.norm(n, axis=-1, keepdims=True); orm = np.dstack([L['ao'], L['rough'], L['metal']])
        if orm_div > 1: orm = np.asarray(Image.fromarray((np.clip(orm, 0, 1) * 255).astype(np.uint8)).resize((s.w // orm_div, s.h // orm_div), Image.LANCZOS)) / 255.
        return png(L['color']), png(n * .5 + .5), png(orm)
    def save(s, prefix):
        for k, b in zip(('color', 'normal', 'orm'), s.images()): open(f'{prefix}_{k}.png', 'wb').write(b)
