# Texture sheets. boat_sheet: painted clinker planking, floor boards, oars, rope and iron for the rowboat (1024 px per metre).
import numpy as np
from tex import *
OFFWHITE, SEAGREEN = (.80, .785, .72), (.395, .525, .475)

def bare(tid, h, w, ppm, ys, rng, rot=False, mean=None, contrast=1., sat=1., flat=.4, nk=1., seg=620):
    S = strip(scan(tid, ppm, rot), w, h, ys, rng, seg=seg); S['color'] = tone(S['color'], mean, contrast, sat, flat); return nscale(S, nk)
def peeled(h, w, ppm, rng, wood, rgb, edge, amount=0., keep=.35, sides=(1, 1), rough=.6, dirt=.5):
    """paint with real flaking taken from a scan; `keep` hides part of the scanned flakes so that wear is uneven"""
    S = strip(scan('wood_peeling_paint_weathered', ppm), w, h, [(0, scan('wood_peeling_paint_weathered', ppm)['color'].shape[0] * 2)], rng, seg=560); m = peel_mask(S)
    hide = -fbm(h, w, 120, 26, rng) + keep * 1.6 - .5 + .35 * fbm(h, w, 24, 2, rng, 3); cov = np.minimum(np.maximum(m, sstep(-.05, .05, hide)), wear_cover(h, w, rng, edge, amount, sides=sides))
    return paint_over(wood, cov, rgb, rng, S=S, rough=rough, dirt=dirt)

def boat_sheet():
    rng = np.random.default_rng(11); P = 1024; W = 2048; s = Sheet(W, 1024, P, 3)
    grey = (.55, .49, .42); honey = (.60, .47, .33)
    brown = lambda h, mean=grey, c=1.05, sat=.75: bare('weathered_brown_planks', h, W, P, [(218, 352), (360, 495)], rng, mean=mean, contrast=c, sat=sat)
    # hull planking: paint on wood, copper rivets near the lower edge (outside) / upper edge (inside)
    for name, rgb, keep, ed in (('white_a', OFFWHITE, .42, 7), ('white_b', np.array(OFFWHITE) * .975, .18, 8), ('green_a', SEAGREEN, .5, 7)):
        r = peeled(128, W, P, rng, brown(128, grey), rgb, ed, .02, keep, sides=(1, 1)); s.row(name, rivets(r, np.arange(14) * W / 14 + 40, 115, 4.6, rgb=(.40, .33, .24), rust=.55, proud=2., metal=.4), .132)
    # thwart: thick green paint, rubbed to smooth wood where people sit (centre of the strip, u = .5)
    h = 190; wd = bare('old_planks_02', h, W, P, [(285, 520)], rng, True, mean=(.58, .48, .37), contrast=1.25, sat=1.1)
    G = strip(scan('green_rough_planks', P), W, h, [(238, 470), (22, 220)], rng, seg=700); G['color'] = tone(G['color'], SEAGREEN, .95, .62, .5); X = np.arange(W)[None]; Y = np.arange(h)[:, None]
    seat = np.exp(-((X - W / 2) / 215.) ** 2 - ((Y - h * .5) / 88.) ** 2); n = fbm(h, W, 60, 5, rng, 4); cov = wear_cover(h, W, rng, 9, .02) * (1 - sstep(.30, .52, seat + n * .22))
    r = mix(wd, G, cov); rim = np.clip(4 * gaussian_filter(cov, 1.5) * (1 - gaussian_filter(cov, 1.5)), 0, 1); r['color'] = r['color'] * (1 - .28 * rim)[..., None]; r['normal'] = addn(r['normal'], slope(gaussian_filter(cov, .7), .9)); r['rough'] = lerp(r['rough'], .48, (1 - cov) * sstep(.25, .7, seat) * .8); s.row('thwart', salt(r, rng, .22), .19)
    # bare wood: floor boards, gunwale and ribs, dark weathered oak
    fl = [dict(scan(t, P, r), color=tone(scan(t, P, r)['color'], (.50, .46, .40), c, q, .3)) for t, r, c, q in (('rough_wood', True, 1., .9), ('old_planks_02', True, 1.5, .5), ('weathered_brown_planks', False, 1.2, .3))]
    s.row('floor', salt(strip(fl, W, 100, [[(0, 1024)], [(285, 520), (5, 230)], [(218, 352), (360, 495)]], rng, seg=400, fade=110), rng, .3), .1)
    s.row('honey', salt(bare('weathered_brown_planks', 66, W, P, [(222, 348), (364, 490)], rng, mean=(.55, .44, .315), contrast=1., sat=.35, flat=.5, nk=.75), rng, .06), .07)
    s.row('oak', bare('weathered_brown_planks', 76, W, P, [(218, 352), (360, 495)], rng, mean=(.42, .35, .28), contrast=1.0, sat=.7), .08)
    s.row('rope', rope_tex(28, W, rng), .028)
    # patches: 150 px band
    H = 126; iron = patch(scan('rust_coarse_01', 700), 200, H, 40, 300); iron['color'] = tone(iron['color'], (.25, .20, .175), 1.1, .55); iron['rough'] = np.clip(iron['rough'] * .5 + .35, 0, 1); iron['metal'] = np.full((H, 200), .55)
    lea = patch(scan('brown_leather', 1500), 260, H, 30, 60); lea['color'] = tone(lea['color'], (.30, .20, .13), 1.5, .8); eg = end_grain(H, 170, rng, (.47, .40, .32))
    cop = patch(scan('rust_coarse_01', 900), 120, H, 300, 100); cop['color'] = tone(cop['color'], (.46, .33, .22), .8, .8); cop['metal'] = np.full((H, 120), .85); cop['rough'] = np.full((H, 120), .42)
    def blade():   # neck in bare wood, sea-green blade, white tip band
        X = np.arange(640)[None] + fbm(H, 640, 5, 5, rng, 2) * 1.2; rgb = np.where((X > 505)[..., None], np.array(OFFWHITE), np.array(SEAGREEN)); wd = bare('weathered_brown_planks', H, 640, P, [(218, 352), (360, 495)], rng, mean=(.56, .45, .325), contrast=1., sat=.35, flat=.5, nk=.75, seg=320); r = peeled(H, 640, P, rng, wd, rgb, 5, .03, .45, rough=.55)
        k = sstep(-14, 14, np.arange(640)[None] - 150 + fbm(H, 640, 40, 3, rng, 3) * 45); return mix(wd, r, k * np.ones((H, 1)))
    s.patches([('iron', iron), ('leather', lea), ('end', eg), ('copper', cop), ('blade_a', blade()), ('blade_b', blade())]); print('boat sheet used', s.y, 'of', s.h); return s
def bamboo_row(h, w, ppm, rng, rgb=(.60, .49, .33)):
    """one cane: long fibres, dark rings at the nodes"""
    f = fbm(h, w, 220, 1.4, rng, 3); b = fbm(h, w, 90, 20, rng, 3); c = np.asarray(rgb) * (1 + .13 * f + .12 * b)[..., None]; hh = f * .25; ring = np.zeros((h, w)); x = 30.; X = np.arange(w)[None] + 1.5 * fbm(h, w, 40, 14, rng)
    while x < w - 60: ring += np.exp(-((X - x) / 2.2) ** 2); hh = hh + 2.2 * np.exp(-((X - x - 3) / 3.5) ** 2) - 1.6 * np.exp(-((X - x + 3) / 2.) ** 2); c = lerp(c, c * np.array([.82, .78, .70]), (.8 * np.exp(-((X - x - 10) / 14) ** 2))[..., None]); x += rng.uniform(.26, .42) * ppm
    c = c * (1 - .62 * ring.clip(0, 1))[..., None]; c = lerp(c, np.array([.42, .38, .31]), (.45 * sstep(.2, 1.2, b))[..., None]); base = flat(h, w, (0, 0, 0)); return dict(color=np.clip(c, 0, 1), normal=addn(base['normal'], slope(hh, .45)), rough=np.full((h, w), .62), ao=1 - .4 * ring.clip(0, 1), metal=np.zeros((h, w)))

def timber_sheet():
    """2048 x 1024 at 512 px per metre: weathered boards, painted boards (near white, to be tinted by vertex colour), beams, poles, bamboo, rope, iron"""
    rng = np.random.default_rng(23); P, W = 512, 2048; s = Sheet(W, 1024, P, 3); grey = (.535, .49, .425)
    def nails(r, xs, ys, k=1.): return rivets(r, xs, ys, 2.1, rgb=(.30, .22, .17), rust=.8 * k, proud=1., metal=.3)
    def edges(r, d=.45, n=5):   # darker, rounded long edges so that single boards read in a wall
        h, w = r['rough'].shape; e = edge_dist(h, w); k = np.exp(-e / n); return dict(r, color=r['color'] * (1 - d * k * (1 + .5 * fbm(h, w, 50, 2, rng)))[..., None], ao=r['ao'] * (1 - .5 * k), normal=addn(r['normal'], slope(-k * 2.4, .6)))
    multi = lambda h, mean, seg=520: strip([dict(scan(t, P, r), color=tone(scan(t, P, r)['color'], mean, c, q, .3)) for t, r, c, q in (('old_planks_02', True, 1.35, .75), ('weathered_brown_planks', False, 1.05, .55), ('rough_wood', True, .95, .8), ('wood_planks_grey', True, 1.0, .35))][:4], W, h, [[(143, 263), (4, 118)], [(110, 175), (181, 246)], [(0, 512)], [(156, 300), (2, 150)]] if h <= 64 else [[(143, 263), (4, 118)], [(0, 1000)], [(0, 512)], [(156, 300), (2, 150)]], rng, seg=seg, fade=80)
    old = lambda h, mean, c=1.35, q=.8: bare('old_planks_02', h, W, P, [(143, 263), (4, 118)], rng, True, mean=mean, contrast=c, sat=q, seg=560)
    s.row('plank_a', salt(edges(nails(grime(old(100, grey), rng, .25), (26, 1010, 1034, 2022), (24, 76))), rng, .16), .2)
    s.row('plank_b', salt(edges(nails(grime(strip([dict(scan(t, P, r), color=tone(scan(t, P, r)['color'], (.575, .53, .465), c, q, .3)) for t, r, c, q in (('rough_wood', True, 1., .8), ('wood_planks_grey', True, 1.1, .35))], W, 100, [[(0, 512)], [(158, 300), (4, 150)]], rng, seg=420, fade=90), rng, .2), (20, 700, 724, 1380, 1404, 2026), (22, 78))), rng, .2), .2)
    s.row('plank_c', edges(nails(grime(old(100, (.53, .45, .355), 1.4, .85), rng, .3), (30, 1000, 1024, 2020), (26, 74))), .2)
    s.row('floor', salt(edges(nails(old(90, (.575, .52, .44), 1.2, .75), (18, 500, 1010, 1520, 2034), (20, 70), .6), .35, 4), rng, .2, nx=60, ny=16), .176)
    for nme, keep, am in (('paint_a', .42, .02), ('paint_b', .12, .05)): r = peeled(100, W, P, rng, old(100, (.50, .44, .36)), (.86, .85, .81), 5, am, keep, rough=.62); s.row(nme, edges(nails(r, (26, 1010, 1034, 2022), (24, 76)), .3), .2)
    s.row('beam', grime(bare('rough_wood', 82, W, P, [(0, 512)], rng, True, mean=(.36, .31, .255), contrast=1.05, sat=.9, seg=400), rng, .3), .16)
    s.row('pole', salt(bare('rough_wood', 82, W, P, [(0, 512)], rng, True, mean=(.50, .45, .38), contrast=.8, sat=.8, seg=360, nk=.8), rng, .22), .16)
    s.row('bamboo', bamboo_row(56, W, P, rng), .11); s.row('rope', rope_tex(24, W, rng), .047)
    H = 116; iron = patch(scan('rust_coarse_01', 360), 230, H, 40, 100); iron['color'] = tone(iron['color'], (.29, .215, .17), 1.15, .7); iron['metal'] = np.full((H, 230), .5); iron['rough'] = np.clip(iron['rough'] * .5 + .38, 0, 1)
    rust = patch(scan('rusty_metal_02', 512), 230, H, 60, 200); rust['color'] = tone(rust['color'], (.50, .37, .25), .75, .75); rust['metal'] = np.full((H, 230), .35)
    hes = patch(scan('hessian_230', 900), 300, H, 0, 0); hes['color'] = tone(hes['color'], (.52, .43, .30), 1., .85); fib = patch(scan('reed_roof_04', 400), 420, H, 0, 300); fib['color'] = tone(fib['color'], (.55, .47, .34), 1., .85)
    s.patches([('iron', iron), ('end', end_grain(H, 170, rng, (.44, .38, .31))), ('rust', rust), ('hessian', hes), ('straw', fib), ('white', flat(H, 100, (.80, .79, .75), .6)), ('dark', flat(H, 60, (.05, .045, .04), .9))]); print('timber sheet used', s.y, 'of', s.h); return s

def thatch_sheet():
    """1024 x 512 with cut-out: two courses of reed with ragged butt ends (0.56 m each, u = 2.56 m), and a bundle strip for the ridge"""
    rng = np.random.default_rng(31); P, W = 400, 1024; S = scan('reed_roof_04', P); L = flat(512, W, (.5, .43, .32), .95); al = np.ones((512, W)); rows = {}; y = 0
    for i, h in enumerate((224, 224)):
        c = strip(S, W, h, [(80, 760)], rng, seg=260, fade=70, flipy=False); Y = np.arange(h)[:, None] / h; X = np.arange(W); cut = np.zeros(W); x = 0
        while x < W: w = int(rng.integers(2, 7)); cut[x:x + w] = rng.random() ** 1.4; x += w
        big = fbm(1, W, 40, 1, rng, 3)[0]; edge = h * (.985 - .17 * cut - .045 * (big - big.min())); a = (np.arange(h)[:, None] < edge[None]).astype(float)
        # loose strands lying over the course
        strand = np.zeros((h, W)); shade = np.zeros((h, W))
        for _ in range(420):
            x0, y0, ln, sl = rng.uniform(0, W), rng.uniform(-.1, .75) * h, rng.uniform(.25, .6) * h, rng.normal(0, .10); t = np.linspace(0, 1, int(ln)); yy = (y0 + t * ln).astype(int); xx = (x0 + sl * ln * t + 3 * np.sin(t * 3 + x0)).astype(int) % W; m = (yy >= 0) & (yy < h); strand[yy[m], xx[m]] = rng.uniform(.4, 1); shade[yy[m], (xx[m] + 1) % W] = .6
        col = tone(c['color'], (.555, .47, .335), 1.05, .8, .5); col = col * (1 - .35 * shade)[..., None]; col = lerp(col, np.array([.70, .62, .46]), (strand * .45)[..., None]); col = col * lerp(.42, 1.02, sstep(-.05, .62, Y))[..., None]; col = lerp(col, col * np.array([.62, .58, .55]), (sstep(.1, 1.1, fbm(h, W, 70, 40, rng)) * .55)[..., None])
        tip = sstep(.70, .98, Y / (edge[None] / h)); col = col * (1 - .28 * tip)[..., None]
        L['color'][y:y + h] = np.clip(col, 0, 1); L['normal'][y:y + h] = addn(nscale(c, 1.1)['normal'], slope(strand * 1.4, .5)); L['ao'][y:y + h] = c['ao'] * lerp(.45, 1, sstep(0, .5, Y)); al[y:y + h] = a; rows[f'course{i}'] = Row((y + 1.) / 512, (y + h - .5) / 512, h / P, W / P); y += h + 2
    h = 512 - y; c = strip(scan('reed_roof_04', P, True), W, h, [(0, 1000)], rng, seg=240, xs=(120, 700)); L['color'][y:] = tone(c['color'], (.52, .44, .32), 1.1, .8); L['normal'][y:] = c['normal']; L['ao'][y:] = c['ao']; rows['bundle'] = Row((y + 1.5) / 512, (512 - 1.5) / 512, h / P, W / P)
    n = L['normal'] / np.linalg.norm(L['normal'], axis=-1, keepdims=True); orm = np.dstack([L['ao'], np.full((512, W), .95), np.zeros((512, W))])
    class T: pass
    t = T(); t.rows = rows; t.images = lambda: (png(np.dstack([L['color'], al])), png(n * .5 + .5), png(orm[::2, ::2])); t.save = lambda p: [open(f'{p}_{k}.png', 'wb').write(b) for k, b in zip(('color', 'normal', 'orm'), t.images())]; return t

def iron_sheet(paint=None):
    """1024 square, 2 m: galvanised roofing gone to rust, streaks along v"""
    rng = np.random.default_rng(41); P, W = 512, 1024; R = scan('rusty_metal_02', P); c = strip({k: np.rot90(v, 1) if v.ndim == 2 else np.rot90(v, 1) for k, v in R.items()}, W, W, [(0, 1000)], rng, seg=340, fade=120); st = np.rot90(fbm(W, W, 190, 5, rng, 4, True), 1); bl = fbm(W, W, 90, 110, rng, 4, True); fine = fbm(W, W, 4, 4, rng, 3, True); L = lum(tone(c['color'], (.5, .5, .5), 1, 0)) - .5
    m = sstep(-.45, .65, bl * .8 + st * .55 - L * 1.8 + .10 * fine); deep = sstep(.55, 1.35, bl + .5 * st + .25 * fine); zinc = np.array([.47, .475, .465]) * (1 + .07 * st + .10 * L + .03 * fine)[..., None]
    if paint is not None: k = sstep(.1, -.35, bl + .35 * st + .2 * fine); zinc = lerp(zinc, np.asarray(paint) * (1 + .08 * st + .04 * fine)[..., None], k[..., None] * .92)
    rust = np.array([.405, .245, .145]) * (1 + .20 * st + .16 * fine + .35 * L)[..., None]; dk = np.array([.235, .135, .085]) * (1 + .18 * fine)[..., None]; col = lerp(lerp(zinc, rust, m[..., None]), dk, (deep * .8)[..., None]); col = lerp(col, np.array([.60, .56, .50]), (.18 * sstep(.4, 1.3, np.rot90(fbm(W, W, 260, 9, rng, 3, True), 1)))[..., None])
    n = addn(flat(W, W, (0, 0, 0))['normal'], slope(gaussian_filter(m, 1) * 1.0 + fine * .28 * (.3 + m), .55)); orm = np.dstack([np.ones((W, W)), np.clip(lerp(.42, .88, m) + .05 * fine, 0, 1), np.clip(lerp(.75, .08, m) * (1 if paint is None else 1 - .8 * k), 0, 1)])
    class T: pass
    t = T(); t.rows = {'roof_iron': Row(0, 1, 2., 2.)}; h2 = lambda a: a.reshape(W // 2, 2, W // 2, 2, 3).mean((1, 3)); t.images = lambda: (png(np.clip(h2(col), 0, 1)), png(h2(n) * .5 + .5), png(h2(orm))); t.save = lambda p: [open(f'{p}_{k_}.png', 'wb').write(b) for k_, b in zip(('color', 'normal', 'orm'), t.images())]; return t

def rods_sheet():
    """1024 x 512: cane, cork, cord, foam, fibreglass, carbon weave, metals, line, float paint, bait"""
    rng = np.random.default_rng(51); W = 1024; s = Sheet(W, 512, 1024, 2); N0 = lambda h: flat(h, W, (0, 0, 0))['normal']; X = np.arange(W)[None]
    b = bamboo_row(80, W, 700, rng, (.62, .46, .26)); mot = sstep(.2, 1.2, fbm(80, W, 26, 14, rng, 4)); b['color'] = lerp(b['color'], b['color'] * np.array([.50, .42, .36]), (mot * .75)[..., None]); b['rough'] = np.full((80, W), .42) + .2 * mot; s.row('cane', b, .080)
    h = 48; f = fbm(h, W, 3, 3, rng, 2); g = fbm(h, W, 9, 7, rng, 3); pit = sstep(.75, 1.05, fbm(h, W, 4, 2.2, rng, 2)); c = np.array([.66, .50, .34]) * (1 + .10 * f + .10 * g)[..., None]; c = lerp(c, np.array([.28, .18, .11]), (pit * .85)[..., None]); c = lerp(c, c * np.array([.72, .66, .60]), (.5 * sstep(0, 1, fbm(h, W, 120, 20, rng)))[..., None]); s.row('cork', dict(color=np.clip(c, 0, 1), normal=addn(N0(h), slope(-pit * 1.6 + .2 * f, .6)), rough=np.full((h, W), .85), ao=1 - .5 * pit, metal=np.zeros((h, W))), .048)
    def wound(h, per, rgb, k=.35, rough=.7, var=.10, metal=0.):   # turns across the strip
        q = np.sqrt(np.clip(1 - ((X % per) / per * 2 - 1) ** 2, 0, 1)) * np.ones((h, 1)); v = fbm(h, W, 2, 30, rng, 2); c = np.asarray(rgb) * (1 - k + k * 1.25 * q + var * v)[..., None]; return dict(color=np.clip(c, 0, 1), normal=addn(N0(h), slope(q * per * .25, .8)), rough=np.full((h, W), rough), ao=.5 + .5 * q, metal=np.full((h, W), metal))
    s.row('cord', wound(24, 8, (.50, .40, .26)), .024); s.row('thread', wound(12, 4, (.45, .07, .05), .25, .35), .012); s.row('line', wound(16, 4, (.70, .74, .70), .30, .25), .016)
    def plain(nme, h, rgb, rough, metal=0., gr=.03, brush=0., wear=None):
        v = fbm(h, W, 60, 1.0, rng, 3) * brush + fbm(h, W, 5, 5, rng, 2) * gr; big = fbm(h, W, 60, 14, rng); c = np.asarray(rgb) * (1 + v + .05 * big)[..., None]; m = np.full((h, W), metal); ro = np.full((h, W), rough) + .10 * v + .05 * big
        if wear is not None: k = sstep(.85, 1.15, fbm(h, W, 14, 5, rng, 4) * .8 + .5 * big); c = lerp(c, np.asarray(wear), k[..., None]); m = lerp(m, 1., k); ro = lerp(ro, .35, k)
        s.row(nme, dict(color=np.clip(c, 0, 1), normal=addn(N0(h), slope(v, 1.2)), rough=np.clip(ro, 0, 1), ao=np.ones((h, W)), metal=m), h / 1024)
    plain('foam', 20, (.055, .055, .058), .92, gr=.18); plain('glass', 24, (.70, .50, .22), .28, gr=.02)
    h = 32; a, d = np.meshgrid(np.arange(W), np.arange(h)); tw = (((a + d) // 4) % 4 < 2) ^ ((d // 4) % 2 == 0); c = np.where(tw[..., None], (.075, .078, .085), (.035, .037, .042)); s.row('carbon', dict(color=c, normal=addn(N0(h), slope(tw * .5, .5)), rough=np.where(tw, .30, .38), ao=np.ones((h, W)), metal=np.full((h, W), .25)), .032)
    plain('alu', 24, (.62, .63, .64), .34, 1., brush=.06); plain('black', 24, (.05, .052, .057), .34, .3, wear=(.55, .55, .55)); plain('green', 20, (.17, .25, .21), .42, .1, wear=(.6, .6, .58)); plain('brass', 20, (.58, .43, .21), .38, 1., brush=.08, wear=(.35, .24, .13))
    r = bare('weathered_brown_planks', 34, W, 1024, [(222, 350), (364, 490)], rng, mean=(.36, .22, .13), contrast=.9, sat=.9, nk=.5); r['rough'] = r['rough'] * 0 + .5; s.row('walnut', r, .04)
    plain('red', 18, (.62, .075, .055), .32, gr=.05); plain('white', 18, (.82, .80, .74), .36, gr=.05)
    h = 24; seg = (X % 14) / 14.; q = np.sin(seg * np.pi) ** .5; c = np.array([.56, .29, .24]) * (.72 + .36 * q + .06 * fbm(h, W, 8, 8, rng))[..., None]; s.row('worm', dict(color=np.clip(c, 0, 1) * np.ones((h, 1, 1)), normal=addn(N0(h), slope(q * 2.5 * np.ones((h, 1)), .7)), rough=np.full((h, W), .28), ao=(.6 + .4 * q) * np.ones((h, 1)), metal=np.zeros((h, W))), .024); print('rods sheet used', s.y, 'of', s.h); return s

def cloth_sheet(a_=(.565, .27, .21), b_=(.80, .76, .665)):
    """1024 square with cut-out: striped awning canvas with a scalloped edge (u 2.56 m, v 2.72 m), open net (u 1 m, seven 5 cm meshes high), bunched net"""
    rng = np.random.default_rng(61); W = 1024; L = flat(W, W, b_, .92); al = np.ones((W, W)); rows = {}; h = 600; Y, X = np.mgrid[0:h, 0:W].astype(float)
    sw = W / 16; st = ((X + 1.2 * fbm(h, W, 30, 60, rng)) // sw % 2 == 0).astype(float); st = gaussian_filter(st, (.3, .7), mode=('nearest', 'wrap')); a, b = np.array(a_), np.array(b_)
    big = fbm(h, W, 130, 130, rng, 4); fade = sstep(-.6, 1.0, big + .8 * (1 - Y / h) - .3); a2 = lerp(a, a * .55 + b * .48, fade[..., None] * .75); c = lerp(b * np.ones((h, W, 1)), a2, st[..., None]); weave = fbm(h, W, 14, .8, rng, 2) * .5 + np.rot90(fbm(W, W, 14, .8, rng, 2), 1)[:h] * .5; c = c * (1 + .06 * weave + .05 * big)[..., None]
    run = np.rot90(fbm(W, W, 210, 5, rng, 4), 1)[:h]; stain = sstep(.25, 1.25, run * .8 + big * .55 + .5 * (Y / h) - .15); c = lerp(c, c * np.array([.72, .66, .56]), (stain * .6)[..., None]); mil = sstep(.55, 1.15, fbm(h, W, 9, 9, rng, 3) * .8 + sstep(.55, 1, Y / h) * .8 - .1); c = lerp(c, np.array([.29, .28, .24]), (mil * .38)[..., None])
    fold = np.zeros((h, W)); hem = [int(h * .905)]
    for y in hem + [int(h * .012)]: k = np.exp(-((Y - y) / 1.6) ** 2); c = c * (1 - .45 * k)[..., None]; fold += k * -1.5
    for x in (W * .5, W * .0): k = np.exp(-(((X - x + W / 2) % W - W / 2) / 1.3) ** 2); c = c * (1 - .28 * k)[..., None]; fold += -k
    n = addn(np.dstack([np.zeros((h, W)), np.zeros((h, W)), np.ones((h, W))]), slope(weave * .35 + fold + big * 1.5, .6)); sc = h * (.905 + .092 * np.sqrt(np.clip(np.abs(np.sin(X[0] / sw * np.pi)), 0, 1)) ** 1.1) - 3 * np.abs(fbm(1, W, 6, 1, rng)[0]); cut = (Y < sc[None]).astype(float)
    edge = np.exp(-((sc[None] - Y) / 3.) ** 2); c = c * (1 - .35 * edge)[..., None]; L['color'][:h] = np.clip(c, 0, 1); L['normal'][:h] = n; al[:h] = cut; L['rough'][:h] = .93; rows['canvas'] = Row(.5 / W, (h - .5) / W, 2.72, 2.56)
    # knotted net: diamond meshes, 5 cm
    y0, hn = h + 4, 350; Y, X = np.mgrid[0:hn, 0:W].astype(float); wob = 1.6 * np.sin(X / W * 2 * np.pi * 3 + Y / hn * 2 * np.pi) ; cell = W / 20.; cy = hn / 7.; p, q = X / cell + wob / cell, Y / cy; d1, d2 = np.abs((p + q + .5) % 1 - .5), np.abs((p - q + .5) % 1 - .5); k = np.hypot(1 / cell, 1 / cy); wd = 2.3; m1, m2 = d1 / k, d2 / k; dist = np.minimum(m1, m2); kn = np.hypot(m1, m2); mask = (dist < wd) | (kn < 4.6); hh = np.sqrt(np.clip(1 - (dist / wd) ** 2, 0, 1)) + .9 * np.sqrt(np.clip(1 - (kn / 5.2) ** 2, 0, 1)); tw = np.sin((p * 60 + q * 20)) * .5 + .5
    cn = np.array([.42, .47, .40]) * (.60 + .35 * hh + .10 * tw)[..., None] * (1 + .16 * fbm(hn, W, 60, 40, rng))[..., None]; idx = distance_transform_edt(~mask, return_distances=False, return_indices=True); s_ = np.s_[y0:y0 + hn]; L['color'][s_] = np.clip(cn, 0, 1)[idx[0], idx[1]]; nn = addn(np.dstack([np.zeros((hn, W)), np.zeros((hn, W)), np.ones((hn, W))]), slope(hh * 1.6, .6)); L['normal'][s_] = nn[idx[0], idx[1]]; al[s_] = mask; rows['net'] = Row(y0 / W, (y0 + hn) / W, .35, 1.)
    # net gathered into a rope-like roll: many strands, few holes
    y1 = y0 + hn + 4; hb = W - y1 - 1; Y, X = np.mgrid[0:hb, 0:W].astype(float); v = np.zeros((hb, W)); z = np.full((hb, W), -9.)
    for i in range(46): yy = rng.uniform(-2, hb + 2) + rng.uniform(2, 11) * np.sin(X[0] / W * 2 * np.pi * rng.integers(1, 6) + rng.uniform(0, 6.3)); r = rng.uniform(1.4, 2.4); d = np.abs(Y - yy[None]); hh = np.sqrt(np.clip(1 - (d / r) ** 2, 0, 1)) * r; dz = rng.uniform(0, 4); up = (d < r) & (dz + hh > z); z = np.where(up, dz + hh, z); v = np.where(up, rng.uniform(.65, 1.1) * (.6 + .4 * hh / r), v)
    m = z > -8; L['color'][y1:y1 + hb] = np.array([.42, .46, .39]) * np.where(m, v, .28)[..., None]; L['normal'][y1:y1 + hb] = addn(np.dstack([np.zeros((hb, W)), np.zeros((hb, W)), np.ones((hb, W))]), slope(np.where(m, z, 0), .5)); L['ao'][y1:y1 + hb] = np.where(m, 1, .4); rows['bunch'] = Row((y1 + 1) / W, (y1 + hb - 1) / W, .066, 1.)
    n = L['normal'] / np.linalg.norm(L['normal'], axis=-1, keepdims=True); orm = np.dstack([L['ao'], L['rough'], L['metal']])
    class T: pass
    t = T(); t.rows = rows; h2 = lambda q: q.reshape(W // 2, 2, W // 2, 2, 3).mean((1, 3)); t.images = lambda: (png(np.dstack([L['color'], al])), png(n * .5 + .5), png(h2(orm))); t.save = lambda p: [open(f'{p}_{k_}.png', 'wb').write(q) for k_, q in zip(('color', 'normal', 'orm'), t.images())]; return t

def masonry_sheet():
    """2048 x 1024, 4 x 2 m: courses of limestone blocks under flaking limewash, rust and rain streaks. Tiles both ways"""
    rng = np.random.default_rng(71); P, W, H = 512, 2048, 1024; S = scan('white_sandstone_blocks_02', P); q = {k: np.concatenate([v, v], 1) for k, v in S.items()}; N = lambda sx, sy, o=4: fbm(H, W, sx, sy, rng, o, True)
    stone = dict(q, color=tone(q['color'], (.56, .515, .44), 1.15, .9)); pl = scan('white_rough_plaster', 1024); f = lum(pl['color']); f = np.concatenate([f, f], 1); flake = sstep(.40, .62, f + .10 * N(120, 120)); big = N(230, 170); mort = lum(q['color']) - gaussian_filter(lum(q['color']), 9, mode='wrap')
    cov = sstep(-.12, .12, big * .9 + .62 + (flake - 1) * 1.35 + mort * 1.6 + .10 * N(5, 5, 2)); cov = np.minimum(cov, 1); st = np.rot90(fbm(W, H, 260, 4, rng, 4, True), 1); st2 = np.rot90(fbm(W, H, 330, 9, rng, 3, True), 1); m2 = N(60, 60)
    lime = np.array([.835, .825, .785]) * (1 + .035 * m2 + .02 * N(3, 3, 2) + .55 * mort)[..., None]; lime = lerp(lime, np.array([.70, .66, .56]), (.55 * sstep(.2, 1.2, st * .8 + m2 * .4))[..., None]); lime = lerp(lime, np.array([.55, .53, .47]), (.45 * sstep(.6, 1.4, st2 + .3 * m2))[..., None]); n0 = nscale(dict(q), .72)['normal']
    soft = gaussian_filter(cov, 1.2, mode='wrap'); rim = np.clip(4 * soft * (1 - soft), 0, 1) ** 1.4; col = lerp(stone['color'], lime, cov[..., None]) * (1 - .30 * rim)[..., None]; gy = (np.roll(soft, -1, 0) - np.roll(soft, 1, 0)) / 2; gx = (np.roll(soft, -1, 1) - np.roll(soft, 1, 1)) / 2; n = addn(lerp(q['normal'], n0, cov[..., None]), np.dstack([-gx * 1.6, gy * 1.6, 0 * gx])); ao = np.clip(q['ao'] * (1 - .25 * rim), 0, 1); orm = np.dstack([ao, np.clip(lerp(.92, .80, cov), 0, 1), np.zeros((H, W))])
    class T: pass
    t = T(); t.rows = {'masonry': Row(0, 1, 2., 4.)}; h2 = lambda a: a.reshape(H // 2, 2, W // 2, 2, 3).mean((1, 3)); t.images = lambda: (png(np.clip(col, 0, 1)), png(n * .5 + .5), png(h2(orm))); t.save = lambda p: [open(f'{p}_{k_}.png', 'wb').write(x) for k_, x in zip(('color', 'normal', 'orm'), t.images())]; return t
def stone_sheet():
    """1024 square, 2 m: the same blocks bare, darker and sea-stained"""
    rng = np.random.default_rng(72); P, W = 512, 1024; S = scan('white_sandstone_blocks_02', P); a, b = fbm(W, W, 110, 110, rng, 4, True), fbm(W, W, 9, 9, rng, 3, True)
    c = tone(S['color'], (.50, .465, .40), 1.25, .75); c = lerp(c, c * np.array([.62, .62, .56]), (sstep(-.1, 1.1, a) * .7)[..., None]); c = lerp(c, np.array([.30, .32, .20]), (sstep(.75, 1.3, a * .7 + b * .7) * .35)[..., None]); orm = np.dstack([S['ao'], np.clip(S['rough'], .7, 1), 0 * S['ao']])
    class T: pass
    t = T(); t.rows = {'stone': Row(0, 1, 2., 2.)}; h2 = lambda q: q.reshape(W // 2, 2, W // 2, 2, 3).mean((1, 3)); t.images = lambda: (png(np.clip(c, 0, 1)), png(S['normal'] * .5 + .5), png(h2(orm))); t.save = lambda p: [open(f'{p}_{k_}.png', 'wb').write(x) for k_, x in zip(('color', 'normal', 'orm'), t.images())]; return t

def weave_sheet():
    """1024 square, 1.9 m: plaited palm mat between split canes"""
    rng = np.random.default_rng(81); W = 1024; S = scan('bamboo_wall_03', W / 1.9); c = tone(S['color'], (.56, .47, .34), 1.15, .85); a, st = fbm(W, W, 120, 120, rng, 4, True), np.rot90(fbm(W, W, 200, 12, rng, 4, True), 1); c = lerp(c, c * np.array([.62, .60, .56]), (sstep(-.1, 1.1, a + .6 * st) * .6)[..., None]); c = lerp(c, np.array([.62, .59, .52]), (sstep(.4, 1.3, st - .4 * a) * .28)[..., None]); orm = np.dstack([S['ao'], np.clip(S['rough'], .7, 1), 0 * S['ao']])
    class T: pass
    t = T(); t.rows = {'weave': Row(0, 1, 1.9, 1.9)}; h2 = lambda q: q.reshape(W // 2, 2, W // 2, 2, 3).mean((1, 3)); t.images = lambda: (png(np.clip(c, 0, 1)), png(S['normal'] * .5 + .5), png(h2(orm))); t.save = lambda p: [open(f'{p}_{k_}.png', 'wb').write(x) for k_, x in zip(('color', 'normal', 'orm'), t.images())]; return t

def motor_sheet():
    """1024 x 512: chipped enamel, cast aluminium, steel, rubber, bronze for the outboard motor"""
    rng = np.random.default_rng(91); W = 1024; s = Sheet(W, 512, 1024, 3); N0 = lambda h: flat(h, W, (0, 0, 0))['normal']
    def enamel(nme, h, rgb, under=(.42, .42, .41), wear=.55, um=.8):
        big, fine, sc = fbm(h, W, 90, 40, rng, 4), fbm(h, W, 5, 5, rng, 3), fbm(h, W, 30, 1.2, rng, 3); chip = sstep(wear, wear + .07, big * .62 + fine * .42 + .25 * sc); rust = sstep(.05, .7, fbm(h, W, 24, 18, rng, 4)) * chip; c = np.asarray(rgb) * (1 + .06 * big + .025 * fine)[..., None]; c = lerp(c, c * .72 + np.array([.16, .15, .13]), (.45 * sstep(.1, 1.2, fbm(h, W, 70, 60, rng)))[..., None]); un = lerp(np.asarray(under), np.array([.36, .21, .12]), rust[..., None]) * (1 + .1 * fine)[..., None]; c = lerp(c, un, chip[..., None]); soft = gaussian_filter(chip, .8, mode=('nearest', 'wrap')); rim = np.clip(4 * soft * (1 - soft), 0, 1); c = c * (1 - .3 * rim)[..., None]; st = sstep(.5, 1.3, fbm(h, W, 8, 34, rng, 3)); c = lerp(c, c * np.array([.62, .55, .46]), (.45 * st)[..., None])
        s.row(nme, dict(color=np.clip(c, 0, 1), normal=addn(N0(h), slope(-soft * .9 + .10 * fine, .8)), rough=np.clip(lerp(.36 + .12 * big + .05 * fine, .62, chip), .15, 1), ao=np.ones((h, W)), metal=lerp(0., um, chip) * (1 - .8 * rust)), h / 1024)
    def metal(nme, h, rgb, rough, m, grime_=.5, gr=.05):
        big, fine = fbm(h, W, 60, 26, rng, 4), fbm(h, W, 2.2, 2.2, rng, 2); k = sstep(-.1, 1.1, big + .4 * fine) * grime_; c = np.asarray(rgb) * (1 + gr * fine + .06 * big)[..., None]; c = lerp(c, np.array([.17, .145, .12]), (k * .75)[..., None]); s.row(nme, dict(color=np.clip(c, 0, 1), normal=addn(N0(h), slope(fine * .5, .55)), rough=np.clip(rough + .3 * k + .04 * fine, 0, 1), ao=np.ones((h, W)), metal=m * (1 - .6 * k)), h / 1024)
    enamel('green', 104, (.30, .46, .41), wear=.64); enamel('cream', 56, (.74, .70, .58), wear=.62); metal('cast', 84, (.56, .565, .56), .52, .85, .75, .08); metal('steel', 40, (.55, .55, .55), .34, 1., .5); metal('dark', 40, (.10, .10, .105), .55, .4, .3); metal('bronze', 40, (.56, .40, .21), .36, 1., .55); h = 30; X = np.arange(W)[None]; q = np.sqrt(np.clip(1 - ((X % 9) / 9. * 2 - 1) ** 2, 0, 1)) * np.ones((h, 1)); s.row('rubber', dict(color=np.array([.045, .045, .046]) * (1 + .3 * q + .12 * fbm(h, W, 6, 6, rng))[..., None], normal=addn(N0(h), slope(q * 2., .7)), rough=np.full((h, W), .86), ao=.6 + .4 * q, metal=np.zeros((h, W))), .03)
    enamel('red', 26, (.52, .10, .07), wear=.7); print('motor sheet used', s.y, 'of', s.h); return s

def cached(name, *a):
    """build a sheet once per version of the texture code; returns (rows, colour png, normal png, orm png)"""
    import hashlib, pickle, inspect, tex
    src = inspect.getsource(tex) + inspect.getsource(globals()[name]) + inspect.getsource(bare) + inspect.getsource(peeled) + inspect.getsource(bamboo_row) + repr(a) + repr((OFFWHITE, SEAGREEN)); k = hashlib.md5(src.encode()).hexdigest()[:10]; f = ph.RAW / f'{name}_{k}.pkl'
    if f.exists(): return pickle.loads(f.read_bytes())
    s = globals()[name](*a); r = (s.rows, *s.images()); f.write_bytes(pickle.dumps(r)); return r
if __name__ == '__main__':
    import sys
    for q in sys.argv[1:]: globals()[q]().save(str(ph.RAW / q))
