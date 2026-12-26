"""Hair, lashes, beards (alpha-tested cards) and eyes. Everything here is weighted to the head bone only."""
import numpy as np
from scipy import ndimage
import mh, people, geom
from atlas import sample, srgb2lin, lin2srgb, smoothstep, Noise
from people import NAMES
from geom import Part, unit
from skin import tex

HEAD = NAMES.index('head')


def headw(n):
    W = np.zeros((n, len(NAMES))); W[:, HEAD] = 1; return W


def cards(r, asset, name, sel=None):
    """a MakeHuman hair / lash asset as a Part, rigid on the head"""
    a = mh.asset(asset); n = len(a.refs); v = people.repose(r, a.fit(r['natural'] * 10) * .1, headw(n)); F, T, _ = geom.triangulate(a.obj.f, a.obj.ft, v); p = Part(name, v, F, a.obj.vt[T], headw(n)); p.asset = a; p.img = tex(a.material()['diffuse'], 'RGBA'); p.alpha = p.img[..., 3:4]
    if sel is not None: q = p.keep(sel(p.UV.mean(1), p.P[p.F].mean(1))); q.asset, q.img, q.alpha = a, p.img, p.alpha; return q
    return p


def strands(p, tone, tip=None, contrast=1., rough=.52, gain=1., root=.35, grey=0., seed=0):
    """shader: keeps the painted strands of the source texture, in another hair colour"""
    im, nz = p.img, Noise(seed + 9, 48); L = np.log(srgb2lin(im[..., :3]).mean(-1) + .004); w = im[..., 3] > .5; mean = L[w].mean(); hp = L - ndimage.gaussian_filter(L, 3); tone = srgb2lin(np.array(tone, float) / 255); tip = tone if tip is None else srgb2lin(np.array(tip, float) / 255)

    def f(ctx):
        uv, P = ctx['uv'], ctx['P']; l = np.clip((sample(L[..., None], uv)[:, 0] - mean) * contrast, -1.5, 1.2); h = sample(hp[..., None], uv)[:, 0]; k = nz(P, 14, 2)[:, None]; c = (tone * (1 - k) + tip * k) * np.exp(l)[:, None]
        if grey: g = smoothstep(.45, .65, nz(P * [1, .25, 1], 160, 2) + (h > .15) * .1)[:, None] * grey; c = c * (1 - g) + np.array([.42, .41, .39]) * np.exp(l * .7)[:, None] * g
        a = sample(p.alpha, uv)[:, 0]; return dict(color=np.clip(c, .002, .9), alpha=np.clip(a * gain, 0, 1), rough=np.clip(np.full(len(P), rough) - h * .12, .3, .9), hgt=h * .00035)
    return f


def eyes(r, seg=16, rings=(0, 6.5, 13, 20, 26, 37, 52, 70, 92)):
    """front of both eyeballs, one shared radial texture"""
    G = mh.vgroups(); out = []
    for s in ('l', 'r'):
        c = r['v'][G[f'joint-{s}-eye']].mean(0); R = np.linalg.norm(r['v'][G[f'helper-{s}-eye']] - c, axis=1).mean() * r.get('eye_scale', 1.); V, N, U, F = [], [], [], []
        for t in rings:
            for i in range(seg):
                a = np.radians(t); p = 2 * np.pi * i / seg; d = np.array([np.sin(a) * np.cos(p), np.sin(a) * np.sin(p), np.cos(a)]); b = 1 + .035 * np.exp(-(t / 13.) ** 4); V.append(c + d * R * b); N.append(d); U.append((.5 + .49 * t / 92 * np.cos(p), .5 + .49 * t / 92 * np.sin(p)))
        for j in range(len(rings) - 1):
            for i in range(seg):
                a, b, e, g = j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i
                F.append([a, g, e]);
                if j: F.append([a, e, b])
        V, N, U, F = np.array(V), np.array(N), np.array(U), np.array(F); p = Part('eye_' + s, V, F, U[F], headw(len(V)), N=N); out.append(p)
    return geom.merge(out, 'eyes')


def eye_texture(iris, n=256, seed=1):
    """sRGB colour and ORM of the radial eye map; iris = (inner, outer) sRGB colours"""
    y, x = np.mgrid[0:n, 0:n]; X, Y = (x + .5) / n - .5, .5 - (y + .5) / n; t = np.hypot(X, Y) / .49 * 92; a = np.arctan2(Y, X); nz = Noise(seed, 48); q = np.stack([np.cos(a) * 4, np.sin(a) * 4, t * .05], -1); fib = nz(q, 4, 3); fine = nz(q, 14, 2)
    sc = np.array([.46, .42, .385]) * (1 - .10 * nz(np.stack([X * 20, Y * 20, X * 0], -1), 1, 2)[..., None]); sc = sc * np.exp(-smoothstep(24, 75, t)[..., None] * np.array([.18, .55, .62])); vein = smoothstep(.62, .75, nz(np.stack([a * 5, t * .02, a * 0], -1), 3, 3)) * smoothstep(28, 60, t); sc = sc * np.exp(-vein[..., None] * np.array([.05, .45, .45]))
    ci, co = (srgb2lin(np.array(c, float) / 255) for c in iris); k = smoothstep(7, 17, t)[..., None]; ir = (ci * (1 - k) + co * k) * np.exp((fib - .5) * 1.5 + (fine - .5) * 1.0)[..., None]; ir = ir * (1 - .75 * smoothstep(16.5, 20, t))[..., None] * (1 + .35 * smoothstep(.2, -.9, Y * 2 / .22)[..., None] * smoothstep(20, 10, t)[..., None])
    p = smoothstep(7.2, 6.2, t)[..., None]; ir = ir * (1 - p) + .004 * p; m = smoothstep(21.2, 19.0, t)[..., None]; c = sc * (1 - m) + ir * m
    lid = 1 - .80 * smoothstep(-.02, .15, Y) - .30 * smoothstep(-.05, -.17, Y) - .25 * smoothstep(.10, .24, np.abs(X)); lid = np.clip(lid, .2, 1); c = c * (lid[..., None] ** 1.15); orm = np.stack([lid, np.full_like(t, .09) + .05 * smoothstep(22, 30, t), np.zeros_like(t)], -1)
    return (np.clip(lin2srgb(np.clip(c, 0, 1)), 0, 1) * 255).round().astype('u1'), (np.clip(orm, 0, 1) * 255).round().astype('u1')


# ---------------------------------------------------------------- generated hair cards


def strip_image(n=8, w=64, h=224, strands=30, clump=.45, ragged=.4, wave=.10, curl=0., thick=(1.1, 2.0), taper=.55, seed=0, point=.12):
    """n hair-lock textures side by side (root at the top): float RGBA (luminance strands + coverage)"""
    from PIL import Image, ImageDraw
    rng = np.random.RandomState(seed); q = 4; L, A = Image.new('L', (n * w * q, h * q), 118), Image.new('L', (n * w * q, h * q), 0); dl, da = ImageDraw.Draw(L), ImageDraw.Draw(A)
    for k in range(n):
        x0 = k * w * q; W, H = w * q, h * q; cl = rng.uniform(.2, .8, 4); N = int(strands * rng.uniform(.85, 1.15)); order = np.sort(rng.rand(N))
        for i, b in enumerate(order):
            a = rng.uniform(.07, .93); c = cl[np.argmin(np.abs(cl - a))]; end = 1 - ragged * rng.rand() ** 1.6 - .10 * abs(a - .5) * 2; ph, am, fr = rng.uniform(0, 6.28), wave * rng.uniform(.2, 1), rng.uniform(.6, 1.6); t = np.linspace(0, end, 15); x = a + (c - a) * clump * t ** 1.3 + am * np.sin(ph + fr * t * 3.1) * t + curl * np.sin(ph + t * 16) * t * .06; x = .5 + (x - .5) * (1 - point * t ** 1.2)
            th = rng.uniform(*thick) * q; v = int(np.clip(45 + 175 * b + rng.normal(0, 16), 25, 250))
            for j in range(14):
                wd = max(1, int(round(th * (1 - taper * t[j] / end)))); s = [(x0 + x[j] * W, t[j] * H), (x0 + x[j + 1] * W, t[j + 1] * H)]; dl.line(s, fill=v, width=wd); da.line(s, fill=255, width=wd)
    down = lambda im: np.asarray(im, np.float32).reshape(h, q, n * w, q).mean((1, 3)) / 255; l, a = down(L), down(A); return np.stack([l, l, l, a], -1)


def lock_shader(p, tone, contrast=1.5, rough=.76, gain=1.25, root=.45):
    """shared lock texture: neutral strands in the hair colour, darker at the root (per-card variation is in the vertex colours)"""
    im = p.img; tone = srgb2lin(np.array(tone, float) / 255); l = im[..., 0]; hp = l - ndimage.gaussian_filter(l, 2.5); K = im.shape[1]

    def f(ctx):
        uv = ctx['uv']; s = sample(im, uv, wrap=False); h = sample(hp[..., None], uv, wrap=False)[:, 0]; t = 1 - uv[:, 1]; c = tone * np.exp((s[:, 0] - .5) * contrast)[:, None] * (1 - root * (1 - smoothstep(0, .45, t)))[:, None]
        return dict(color=np.clip(c, .002, .9), alpha=np.clip(s[:, 3] * gain, 0, 1), rough=np.clip(rough - h * .2 + .1 * (1 - t), .3, .9), hgt=h * .0011)
    return f


from functools import lru_cache


@lru_cache(None)
def hair_mask():
    """where scalp hair grows, in the skin's source UV space (from the painted hairline of a CC0 skin)"""
    from skin import SK
    a = ndimage.gaussian_filter(tex(SK['fam']).mean(-1), 4); a /= np.median(a[1300:1420, 420:780]); m = smoothstep(.80, .42, a); H, W = m.shape; y, x = np.mgrid[0:H, 0:W]; u, v = x / W, 1 - y / H
    m = m * (u > .642) * (1 - (u > .79) * (np.abs(v - .4836) < .128)) * (v > .15) * (v < .82) * (u < .945); return m.astype(np.float32)


def roots(r, n, mask, spacing, seed=0, over=14):
    """Poisson-disk points on the head. mask(X, uv) 0..1 = density; spacing(X) metres. X = position relative to the point between the eyes"""
    from skin import topology, CH
    t = topology(); s = (t['ch'] == CH['head']) & t['keep']; F, UV = t['F'][s], t['UV'][s]; v = r['v'][:13380]; e = r['v'][mh.vgroups()['joint-l-eye']].mean(0) * [0, 1, 1]; Nv = geom.normals(v, t['F']); x = v[F]; ar = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); rng = np.random.RandomState(seed)
    f = rng.choice(len(F), n * over, p=ar / ar.sum()); b = rng.dirichlet([1, 1, 1], n * over); P = np.einsum('nk,nkj->nj', b, x[f]); N = unit(np.einsum('nk,nkj->nj', b, Nv[F[f]])); uv = np.einsum('nk,nkj->nj', b, UV[f]); X = P - e; m = mask(X, uv); k = rng.rand(len(P)) < m; P, N, X, uv, m = P[k], N[k], X[k], uv[k], m[k]; d = spacing(X) * (1.6 - .6 * m)
    keep = []; grid = {}; c = .012                                                                         # hashed dart throwing
    for i in range(len(P)):
        g = tuple((P[i] // c).astype(int)); ok = True
        for a in range(-1, 2):
            for b_ in range(-1, 2):
                for q in range(-1, 2):
                    for j in grid.get((g[0] + a, g[1] + b_, g[2] + q), ()):
                        if np.sum((P[i] - P[j]) ** 2) < d[i] * d[i]: ok = False; break
                    if not ok: break
                if not ok: break
            if not ok: break
        if ok: keep.append(i); grid.setdefault(g, []).append(i)
        if len(keep) >= n: break
    return P[keep], N[keep], X[keep], m[keep]


def grow(r, name, tree, P, N, flow, length, lift, width, img, nstrip, segs=2, droop=.5, gravity=.0, clear=.0015, tilt=22., jitter=10., shade=(.8, 1.2), seed=0, soft=.72, res=(64, 224), flat=.0):
    """one card per root. flow (n,3) wanted direction (made tangent), length/lift(deg)/width per root"""
    rng = np.random.RandomState(seed); V, NN, F, UV, C = [], [], [], [], []; n = len(P); L, A, Wd = (np.broadcast_to(np.asarray(a, float), n) for a in (length, lift, width)); K = nstrip
    for i in range(n):
        nr = N[i]; d = flow[i] - nr * (flow[i] @ nr); d = unit(d); a = np.radians(rng.normal(0, jitter)); d = d * np.cos(a) + np.cross(nr, d) * np.sin(a); lf = np.radians(max(0, A[i] * rng.uniform(.75, 1.25))); d = d * np.cos(lf) + nr * np.sin(lf); p = P[i] - nr * .0015; ln = L[i] * rng.uniform(.8, 1.18); tl = np.radians(rng.normal(0, tilt)); pts, ns = [p], [nr]
        for s in range(segs):
            p = p + d * ln / segs; loc, nn, _, _ = tree.find_nearest(p); loc, nn = np.array(loc), np.array(nn); h = (p - loc) @ nn; m = clear * (1 + s)
            if h < m: p = loc + nn * m
            pts.append(p); ns.append(nn); d = unit(d - nn * droop * (d @ nn) + np.array([0, -gravity, 0]))
        pts, ns = np.array(pts), np.array(ns); T = unit(np.gradient(pts, axis=0)); S = unit(np.cross(T, ns)); cn = np.cross(S, T); S2 = S * np.cos(tl) + cn * np.sin(tl); cn2 = unit(np.cross(S2, T)); w = Wd[i] * rng.uniform(.8, 1.2) * np.linspace(.86, 1.0, segs + 1); k = rng.randint(K); mir = rng.rand() < .5; o = len(V) * 2 * (segs + 1); sh = rng.uniform(*shade)
        V.append(np.stack([pts - S2 * w[:, None] / 2, pts + S2 * w[:, None] / 2], 1).reshape(-1, 3)); nb = unit(ns * soft + cn2 * (1 - soft)); NN.append(np.repeat(nb, 2, 0)); C.append(np.repeat(sh * np.linspace(1 - flat, 1, segs + 1), 2)); e0, e1 = (k + .02) / K, (k + .98) / K; e0, e1 = (e1, e0) if mir else (e0, e1)
        for s in range(segs):
            q = o + 2 * s; v0, v1 = 1 - s / segs, 1 - (s + 1) / segs; F += [[q, q + 1, q + 3], [q, q + 3, q + 2]]; UV += [[(e0, v0), (e1, v0), (e1, v1)], [(e0, v0), (e1, v1), (e0, v1)]]
    V = np.concatenate(V); p = Part(name, V, F, UV, headw(len(V)), N=np.concatenate(NN)); p.img = img; p.alpha = img[..., 3:4]; p.shared = True; p.vcol = np.concatenate(C); p.charts = p.UV * [res[0] * K, res[1]]; p.solid = False; p.scalp = False; return p


def hmask(uv): return sample(hair_mask()[..., None], uv, wrap=False)[:, 0]


def body_tree(r):
    from skin import topology
    t = topology(); return geom.bvh([Part('b', r['v'][:13380], t['F'][t['keep']], t['UV'][t['keep']], mh.weights()[:13380])])


def card_ao(parts, r, lo=.42, rays=20, dist=.05):
    """darken cards that lie under others (vertex colours)"""
    from skin import topology
    t = topology(); tree = geom.bvh([Part('b', r['v'][:13380], t['F'][t['keep']], t['UV'][t['keep']], mh.weights()[:13380])] + parts)
    for p in parts: a = geom.occlusion(tree, p.P + p.nrm() * .0012, p.nrm(), rays, dist); p.vcol = np.clip(p.vcol * (lo + (1 - lo) * np.clip(a * 1.25, 0, 1)), 0, 1)
    return parts


def short_hair(r, tone, n=(420, 170), seed=0, top=.050, side=.021, sweep=(.45, 0, .35), lift=1., density=1., mask=None, grey=0., crown=(-.012, .098, -.135), width=1., limit=None):
    """short crop grown from the scalp: LOD0 and LOD1 card sets"""
    img = strip_image(8, 64, 224, strands=34, clump=.40, ragged=.42, wave=.09, seed=seed + 1); tree = body_tree(r); crown = np.array(crown); out = []; M = mask or (lambda X, uv: hmask(uv))
    for lod in (0, 1):
        big = 1. if lod == 0 else 1.55; sp = lambda X: (.0098 - .0014 * smoothstep(.05, .09, X[:, 1])) * big / np.sqrt(density); P, N, X, m = roots(r, n[lod], M, sp, seed)
        wt = smoothstep(.045, .100, X[:, 1]); wf = smoothstep(-.075, .0, X[:, 2]) * smoothstep(.035, .075, X[:, 1]); rad = unit(X - crown); down = np.array([0, -1., -.10]); flow = rad * (.30 + .70 * wt)[:, None] + down * (1 - wt)[:, None] * 1.1 + np.array(sweep) * wt[:, None] + np.array([.15, .10, -.05]) * wf[:, None]
        L = side + (top - side) * wt + .006 * wf; L *= (.55 + .45 * smoothstep(.15, .8, m)); lf = (9 + 17 * wt + 14 * wf) * lift; W = (.0135 + .0035 * wt) * big * width
        p = grow(r, f'hair{lod}', tree, P, N, flow, L, lf, W, img, 8, segs=2 if lod == 0 else 1, droop=.55, clear=.0016, tilt=20, jitter=12, shade=(.66, 1.12), seed=seed + 5 + lod); p.lod = lod; p.shader = lock_shader(p, tone); card_ao([p], r); out.append(p)
    return out


# ---------------------------------------------------------------- photographic shells pulled onto the scalp

class Hairline:
    """signed distance (metres, + inside the hair) to the natural hairline, for any point near the head"""
    def __init__(s, r, shift=None, n=70000):
        from scipy.spatial import cKDTree
        from skin import topology, CH
        t = topology(); k = (t['ch'] <= CH['torso']) & t['keep']; F, UV, ch = t['F'][k], t['UV'][k], t['ch'][k]; v = r['v'][:13380]; s.eye = r['v'][mh.vgroups()['joint-l-eye']].mean(0) * [0, 1, 1]; c = v[F].mean(1)[:, 1] > s.eye[1] - .17; F, UV, ch = F[c], UV[c], ch[c]
        Nv = geom.normals(v, t['F']); x = v[F]; a = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); rng = np.random.RandomState(1); f = rng.choice(len(F), n, p=a / a.sum()); b = rng.dirichlet([1, 1, 1], n)
        s.S = np.einsum('nk,nkj->nj', b, x[f]); s.N = unit(np.einsum('nk,nkj->nj', b, Nv[F[f]])); s.m = np.where(ch[f] == CH['head'], hmask(np.einsum('nk,nkj->nj', b, UV[f])), 0); s.X = s.S - s.eye; s.tree = cKDTree(s.S); s.edge = cKDTree(s.S[np.abs(s.m - .5) < .10]); s.shift = shift or (lambda X: 0.)

    def __call__(s, P):
        """(signed distance, nearest scalp point, its normal)"""
        _, i = s.tree.query(P); d, _ = s.edge.query(s.S[i]); sd = np.where(s.m[i] > .5, d, -d) - s.shift(s.X[i]); return sd, s.S[i], s.N[i]


def shell(r, asset, hl, name='shell', thick=1., near=.030, floor=.0022, sel=None, trim=True, lift=0.):
    """a MakeHuman hair mesh squeezed onto the scalp close to the hairline"""
    p = cards(r, asset, name, sel); sd, S, N = hl(p.P); h = ((p.P - S) * N).sum(1); t = smoothstep(-.004, near, sd) * thick; p.P = p.P * t[:, None] + (S + N * floor) * (1 - t)[:, None] + N * (lift * smoothstep(0, near, sd))[:, None]; p.N = None; N2 = p.nrm(); s = (N2 * N).sum(1) < 0; N2[s] = N[s]; p.N = unit(N2 + N * .35)
    q = p.keep(sd[p.F].max(1) > -.006) if trim else p; q.asset, q.img, q.alpha, q.hl = p.asset, p.img, p.alpha, hl if trim else None; return q


def photo(p, tone, contrast=.95, rough=.76, seed=0, edge=.007, grey=0., tip=None, light=(1., 1.)):
    """shader for shells: photographic strands in a new hair colour; the rim is cut along the strands at the hairline"""
    im = p.img; w = im[..., 3] > .5; L = np.log(srgb2lin(im[..., :3]).mean(-1) + .003); lo = ndimage.gaussian_filter(np.where(w, L, L[w].mean()), 26) / np.maximum(ndimage.gaussian_filter(np.ones_like(L), 26), 1e-3); H = np.where(w, L - lo, 0); sd_ = H[w].std(); H = np.clip(H / sd_, -2.6, 2.6); hp = H - ndimage.gaussian_filter(H, 2.2); nz = Noise(seed + 21, 48); tone = srgb2lin(np.array(tone, float) / 255); tip = tone if tip is None else srgb2lin(np.array(tip, float) / 255)

    def f(ctx):
        uv, P = ctx['uv'], ctx['P']; h = sample(H[..., None], uv)[:, 0]; g = sample(hp[..., None], uv)[:, 0]; k = nz(P, 26, 3); c = (tone * (1 - k[:, None]) + tip * k[:, None]) * np.exp(h * .42 * contrast + (k - .5) * .35)[:, None]; a = sample(p.alpha, uv)[:, 0]
        if grey: q = np.clip(smoothstep(.35, .75, nz(P, 60, 2) + h * .12) * grey, 0, 1)[:, None]; c = c * (1 - q) + srgb2lin(np.array([168, 164, 158]) / 255) * np.exp(h * .34)[:, None] * q
        if p.hl is not None: sd, _, _ = p.hl(P); a = np.minimum(a * 1.3, smoothstep(-.35, 1.0, (sd - .001) / edge + h * .45 + (nz(P, 210, 1) - .5) * .8))
        return dict(color=np.clip(c, .002, .9), alpha=np.clip(a, 0, 1), rough=np.clip(rough - h * .04, .35, .9), hgt=g * .00022)
    return f


def fringe(r, hl, sh, tone, n=((120, 130), (40, 45)), flow=None, edge_len=.018, top_len=.036, seed=0, width=.0085, lift=(16, 24), top=.055, shade=(.78, 1.08), rough=.76, img=None, topmask=None, contrast=1.1, fill=None):
    """generated cards: short ones along the hairline, longer ones on the crown, to break up the shell"""
    img = strip_image(8, 64, 224, strands=40, clump=.35, ragged=.55, wave=.07, thick=(1.2, 2.4), point=.80, seed=seed + 1) if img is None else img; out = []; btree = body_tree(r); stree = geom.bvh([sh]); flow = flow or (lambda X: unit(X - [-.012, .098, -.135]) * .5 + [.3, 0, .3]); rng = np.random.RandomState(seed)
    for lod in (0, 1):
        big = 1. if lod == 0 else 1.6; ps = []
        s = np.where((hl.m > .3) & (hl.edge.query(hl.S)[0] < .010))[0]; s = s[rng.permutation(len(s))]; sd = hl(hl.S[s])[0]; s = s[(sd > -.001) & (sd < .011)]; keep = thin(hl.S[s], .0068 * big, n[lod][0]); s = s[keep]; X = hl.X[s]
        ps.append(grow(r, 'edge', btree, hl.S[s], hl.N[s], flow(X), edge_len * (.8 + .5 * smoothstep(.02, .06, X[:, 1])), lift[0], width * big, img, 8, segs=2 if lod == 0 else 1, droop=.5, clear=.0022, tilt=14, jitter=14, shade=shade, seed=seed + lod, soft=.92))
        f = sh.F; x = sh.P[f]; ar = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); i = rng.choice(len(f), 9000, p=ar / ar.sum()); b = rng.dirichlet([1, 1, 1], 9000); P = np.einsum('nk,nkj->nj', b, x[i]); N = unit(np.einsum('nk,nkj->nj', b, sh.nrm()[f[i]])); X = P - hl.eye; m = (hl(P)[0] > .010) & (topmask(X) if topmask else X[:, 1] > top); P, N, X = P[m], N[m], X[m]; keep = thin(P, .0125 * big, n[lod][1]); P, N, X = P[keep], N[keep], X[keep]
        if len(P): ps.append(grow(r, 'top', stree, P - N * .002, N, flow(X), top_len, lift[1], width * 1.35 * big, img, 8, segs=2 if lod == 0 else 1, droop=.55, clear=.0012, tilt=18, jitter=16, shade=shade, seed=seed + 9 + lod, soft=.90))
        if fill:                                                                                           # scalp inside the hairline that the shell leaves bare
            i = np.where((hl.m > .25) & (hl.edge.query(hl.S)[0] < .034))[0]; i = i[rng.permutation(len(i))]; i = i[(hl(hl.S[i])[0] > -.0005)][:16000]; bare = np.array([stree.ray_cast(hl.S[j] - hl.N[j] * .004, hl.N[j], .035)[0] is None for j in i]); i = i[bare]; i = i[thin(hl.S[i], .0060 * big, fill[lod])]
            if len(i): ps.append(grow(r, 'fill', btree, hl.S[i], hl.N[i], flow(hl.X[i]), .036, 5., .0095 * big, img, 8, segs=2 if lod == 0 else 1, droop=.6, clear=.0024, tilt=8, jitter=7, shade=shade, seed=seed + 40 + lod, soft=.95))
        for nm, sel in (('flat', [a for a in ps if a.name != 'top']), ('top', [a for a in ps if a.name == 'top'])):
            if not sel: continue
            q = geom.merge(sel, f'{nm}{lod}'); q.img, q.alpha, q.shared, q.lod, q.solid, q.scalp, q.twoside = img, img[..., 3:4], True, lod, False, False, nm == 'top'; q.vcol = np.concatenate([a.vcol for a in sel]); q.charts = np.concatenate([a.charts for a in sel]); q.shader = lock_shader(q, tone, contrast=contrast, rough=rough, root=.25); q.sheet = f'cards{seed}'; out.append(q)
    return out


def thin(P, d, n):
    """indices of a Poisson-disk subset"""
    from scipy.spatial import cKDTree
    t = cKDTree(P); dead = np.zeros(len(P), bool); k = []
    for i in range(len(P)):
        if dead[i]: continue
        k.append(i); dead[t.query_ball_point(P[i], d)] = True
        if len(k) >= n: break
    return np.array(k, int)


# ---------------------------------------------------------------- beard and bun: own geometry with tiled photographic strands


@lru_cache(None)
def strand_tile():
    """a patch of the CC0 short02 texture where the strands run straight down: normalised log-luminance"""
    im = tex(mh.SYS + '/hair/short02/short02_diffuse.png', 'RGBA'); L = np.log(srgb2lin(im[..., :3]).mean(-1) + .003); L = L - ndimage.gaussian_filter(L, 26); n = im.shape[0]; q = L[int(.17 * n):int(.38 * n), int(.70 * n):int(.86 * n)]; return np.clip((q - q.mean()) / q.std(), -2.6, 2.6)


def tiled(p, tone, tip=None, contrast=.42, rough=.78, seed=0, root=None, edge=1.):
    """shader: strands along attr 't', across attr 's' (metres); attr 'rim' 0..1 fades to strand-shaped edges"""
    q = strand_tile(); h, w = q.shape; hp = q - ndimage.gaussian_filter(q, 2.2); nz = Noise(seed + 31, 48); tone = srgb2lin(np.array(tone, float) / 255); tip = tone if tip is None else srgb2lin(np.array(tip, float) / 255); tri = lambda x: 1 - np.abs((x % 2) - 1)

    def f(ctx):
        uv = np.stack([.01 + .98 * tri(ctx['s'] / .080), .01 + .98 * tri(ctx['t'] / .105)], -1); H = sample(q[..., None], uv, wrap=False)[:, 0]; g = sample(hp[..., None], uv, wrap=False)[:, 0]; P = ctx['P']; k = nz(P, 32, 3)[:, None]; k = np.clip(.5 + (k - .5) * 1.7, 0, 1); c = (tone * (1 - k) + tip * k) * np.exp(H * contrast)[:, None]; a = np.ones(len(P))
        if 'rim' in ctx: a = smoothstep(-.25, .75, (ctx['rim'] - .10) / .35 * edge + H * .30 + (nz(P, 260, 1) - .5) * .7 - .10)
        if 'deep' in ctx: c = c * (1 - .55 * ctx['deep'])[:, None]
        return dict(color=np.clip(c, .002, .92), alpha=a, rough=np.clip(rough - H * .04, .35, .95), hgt=g * .00025)
    return f


def beard(r, tone, tip, seed=0, length=1., n=((190, 46), (56, 16))):
    """full beard and moustache: a strand-textured shell that grows out of the face plus pointed locks"""
    from skin import topology, CH, beard_masks
    t = topology(); s = t['ch'] == CH['head']; F, UV = t['F'][s], t['UV'][s]; v = r['v'][:13380]; e = r['v'][mh.vgroups()['joint-l-eye']].mean(0) * [0, 1, 1]; Nv = geom.normals(v, t['F']); B = beard_masks()[0]; num, den = np.zeros(len(v)), np.zeros(len(v)); b = sample(B[..., None], UV.reshape(-1, 2), wrap=False)[:, 0]; np.add.at(num, F.reshape(-1), b); np.add.at(den, F.reshape(-1), 1); m = num / np.maximum(den, 1); X = v - e; lipy = (r['v'][people.lip_ring()].mean(0) - e)[1]
    # the painted mask leaves a wide gap around the mouth: close it up to the lips, moustache included
    box = smoothstep(.039, .030, np.abs(X[:, 0])) * smoothstep(lipy - .046, lipy - .036, X[:, 1]) * smoothstep(lipy + .0225, lipy + .0165, X[:, 1]) * (X[:, 2] > -.004); m = np.maximum(m, box)
    lips = np.exp(-(np.abs(X[:, 0] / .0205) ** 4 + np.abs((X[:, 1] - lipy + .0030) / .0056) ** 4)) * (X[:, 2] > 0); m = m * (1 - np.clip(lips * 1.5, 0, 1)); m *= smoothstep(-.026, -.036, X[:, 1])
    k = m[F].max(1) > .06; p = Part('beard', v, F[k], UV[k], headw(len(v)), N=Nv); u = np.unique(p.F); m0 = m; p = p.keep(np.ones(len(p.F), bool)); m, X = m0[p.kept], X[p.kept]; N = p.N.copy(); q = smoothstep(.10, .85, m); chin = smoothstep(-.086, -.108, X[:, 1]) * smoothstep(.052, .006, np.abs(X[:, 0])); mus = smoothstep(lipy + .004, lipy + .010, X[:, 1]) * smoothstep(.036, .024, np.abs(X[:, 0])) * (X[:, 2] > 0); side = smoothstep(-.03, -.09, X[:, 1])
    out = (.0032 + .0075 * side + .0110 * chin + .0030 * mus) * length; dn = (.004 * side + .024 * chin + .0030 * mus) * length; D = N * out[:, None] + np.array([0, -1., .10]) * dn[:, None]; D = geom.smooth_verts(D * q[:, None], p.F, 4, .5); base = p.P.copy(); p.P = p.P + D; p.N = None; p.N = unit(p.nrm() * .7 + N * .3); ang = np.arctan2(X[:, 0], X[:, 2] + .062)
    p.attr = dict(s=ang * .085, t=-X[:, 1] + .3 * np.abs(X[:, 0]), rim=q, deep=np.clip(np.exp(-((X[:, 1] - lipy + .013) / .004) ** 2) * (np.abs(X[:, 0]) < .020) * .45, 0, 1)); uvm = np.stack([ang * .085, X[:, 1]], 1); p.UV = uvm[p.F]; p.shader = tiled(p, tone, tip, seed=seed); p.alpha = np.ones((4, 4, 1), np.float32); p.hl = None; p.solid, p.scalp = True, False
    img = strip_image(8, 64, 224, strands=40, clump=.40, ragged=.55, wave=.13, curl=.5, thick=(1.2, 2.4), point=.72, seed=seed + 3); tree = geom.bvh([p]); rng = np.random.RandomState(seed); res = [p]; x = p.P[p.F]; ar = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1) * q[p.F].mean(1); f = rng.choice(len(p.F), 7000, p=ar / ar.sum()); w = rng.dirichlet([1, 1, 1], 7000); P = np.einsum('nk,nkj->nj', w, x[f]); PN = unit(np.einsum('nk,nkj->nj', w, p.nrm()[p.F[f]])); Q = P - e; mu = (Q[:, 1] > lipy + .0045) & (np.abs(Q[:, 0]) < .036) & (Q[:, 2] > 0); lipzone = (np.abs(Q[:, 0]) < .025) & (np.abs(Q[:, 1] - lipy + .0035) < .0085) & (Q[:, 2] > 0)
    for lod in (0, 1):
        big = 1. if lod == 0 else 1.7; ps = []
        for part, sel in ((0, ~mu & ~lipzone), (1, mu)):
            i = np.where(sel)[0]; i = i[thin(P[i], (.0078 if part == 0 else .0050) * big, n[lod][part])]; a, b_, c = P[i], PN[i], Q[i]; ch = smoothstep(-.09, -.125, c[:, 1]) * smoothstep(.05, .01, np.abs(c[:, 0]))
            if part == 0: flow = np.stack([-c[:, 0] * 5 * ch + np.sign(c[:, 0]) * .12, np.full(len(i), -1.), .30 + .15 * ch], 1); L = (.017 + .012 * smoothstep(-.05, -.11, c[:, 1]) + .010 * ch) * length; lf, wd = 20 + 6 * ch, .0085
            else: flow = np.stack([np.sign(c[:, 0]) * (.55 + 26 * np.abs(c[:, 0])), np.full(len(i), -1.), np.full(len(i), .10)], 1); mid = smoothstep(.026, .017, np.abs(c[:, 0])); L = ((.0095 + .16 * np.abs(c[:, 0])) * (1 - mid) + np.clip(c[:, 1] - lipy + .0005, .0045, .0105) * mid) * length; lf, wd = np.full(len(i), 10.), .0062
            ps.append(grow(r, 'lock', tree, a - b_ * .0010, b_, flow, L, lf, wd * big, img, 8, segs=2 if lod == 0 else 1, droop=.35, gravity=.12, clear=.0010, tilt=20, jitter=13, shade=(.74, 1.), seed=seed + 20 + lod * 3 + part, soft=.88))
        c = geom.merge(ps, f'beardcards{lod}'); c.img, c.alpha, c.shared, c.lod, c.solid, c.scalp = img, img[..., 3:4], True, lod, False, False; c.vcol = np.concatenate([a.vcol for a in ps]); c.charts = np.concatenate([a.charts for a in ps]); c.sheet, c.twoside = f'beard{seed}', False; c.shader = lock_shader(c, np.array(tip) * .55 + np.array(tone) * .45, contrast=.9, rough=.70, root=.22); res.append(c)
    return res


def bun(r, at, tone, tip, R=.0235, q=.0205, tilt=20., seed=0, seg=30, sec=14):
    """twisted knot of hair at the back of the head; at = centre relative to the point between the eyes"""
    e = r['v'][mh.vgroups()['joint-l-eye']].mean(0) * [0, 1, 1]; V, S, T_, F, UV = [], [], [], [], []; a = np.radians(tilt); ax = np.array([0, np.sin(a), -np.cos(a)]); u = np.array([1., 0, 0]); w = np.cross(ax, u); rng = np.random.RandomState(seed); ph = rng.rand(4) * 6.28
    for i in range(seg + 1):
        f = 2 * np.pi * i / seg; g = 1 + .07 * np.sin(2 * f + ph[0]) + .05 * np.sin(3 * f + ph[1])
        for j in range(sec + 1):
            h = 2 * np.pi * j / sec; rr = q * (1 + .08 * np.sin(2 * h + 2 * f + ph[2])); c = (u * np.cos(f) + w * np.sin(f)); V.append(np.array(at) + e + c * (R * g + rr * np.cos(h)) + ax * (rr * np.sin(h) * .92 + .003 * np.sin(f + ph[3]))); S.append(h * q); T_.append(f * R * 1.6 + h * .012); UV.append((f * R * 1.5, h * q))
    for i in range(seg):
        for j in range(sec):
            k = lambda x, y: x * (sec + 1) + y; F += [[k(i, j), k(i + 1, j), k(i + 1, j + 1)], [k(i, j), k(i + 1, j + 1), k(i, j + 1)]]
    V, F, UV = np.array(V), np.array(F), np.array(UV); p = Part('bun', V, F, UV[F], headw(len(V)))
    pos = np.round(V, 6); _, ix, inv = np.unique(pos, axis=0, return_index=True, return_inverse=True); n = geom.normals(V[ix], inv.ravel()[F]); p.N = n[inv.ravel()]; c0 = np.array(at) + e
    if ((p.N * (V - c0)).sum(1)).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = -p.N
    p.attr = dict(s=np.array(S), t=np.array(T_)); p.shader = tiled(p, tone, tip, seed=seed, contrast=.5); p.alpha = np.ones((4, 4, 1), np.float32); p.scalp = False; p.hl = None; return p
