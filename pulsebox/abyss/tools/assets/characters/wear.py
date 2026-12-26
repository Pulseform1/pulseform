"""Clothes: fitted CC0 MakeHuman garments, re-cut (rolled sleeves, shorts), hemmed, re-dyed and weathered."""
import numpy as np
import glob, json, os
import mh, people, geom, sim
from atlas import sample, srgb2lin, smoothstep, Noise
from people import NAMES
from geom import Part, unit
from skin import tex

SYS = 'makehuman_system_assets/clothes/'
bone = lambda *n: np.isin(NAMES, n)
col = lambda *c: srgb2lin(np.array(c, float) / 255)


def garment(r, asset, name, sel=None):
    """fitted garment as a Part in the canonical rest pose; sel(uv centre (m,2), pos centre (m,3)) -> faces to keep"""
    a = mh.asset(asset); w = mh.transfer_weights(a, mh.weights()); v = people.repose(r, a.fit(r['natural'] * 10) * .1, w); F, T, _ = geom.triangulate(a.obj.f, a.obj.ft, v); p = geom.fill_holes(Part(name, v, F, a.obj.vt[T], w)); p.asset = a
    if sel is not None: q = p.keep(sel(p.UV.mean(1), p.P[p.F].mean(1))); q.asset = a; return q
    return p


def limb_mask(p, names):
    """faces that belong to the given bones"""
    i = [NAMES.index(n) for n in names]; return p.W[:, i].sum(1)[p.F].mean(1) > .5


def along(P, J, a, b):
    """distance along the bone a->b measured from joint a (metres)"""
    return (P - J[a]) @ unit(J[b] - J[a])


def set_weights(p, mask, fn):
    W = p.W.copy(); W[mask] = fn(W[mask]); p.W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)


def move_weight(W, src, dst):
    i, j = [NAMES.index(n) for n in src], NAMES.index(dst); W = W.copy(); W[:, j] += W[:, i].sum(1); W[:, i] = 0; return W


def rolled_sleeve(p, J, q, cut, width=.050, thick=.0085, seed=0, n=40, loose=.0):
    """cut a sleeve on side q at `cut` metres below the elbow and add a rolled cuff; returns (sleeve part, cuff part, cut distance function)"""
    ax = unit(J['hand' + q] - J['lowerarm' + q]); d = along(p.P, J, 'lowerarm' + q, 'hand' + q) - cut; f = limb_mask(p, ['lowerarm' + q, 'hand' + q, 'upperarm' + q]); s = p.clip(np.where(p.W[:, bone('lowerarm' + q, 'hand' + q, 'upperarm' + q)].sum(1) > .3, d, -1), f)
    lp = [l for l in geom.loops(s.F) if np.abs(along(s.P[l], J, 'lowerarm' + q, 'hand' + q) - cut).max() < .004]; l = max(lp, key=len); nz = np.random.RandomState(seed); ph = nz.rand(8) * 6.28
    wob = lambda th, j: ((0, 0) if j < 2 else (.0035 * np.sin(2 * th + ph[0]) + .002 * np.sin(5 * th + ph[1]), .0016 * np.sin(3 * th + ph[2] + j) + .0011 * np.sin(7 * th + ph[3])))
    prof = [(-.004, -.001), (.0025, .0015), (.003, thick * .7), (-.002, thick), (-width * .30, thick * 1.12), (-width * .62, thick * 1.02), (-width * .92, thick * .92), (-width, thick * .55), (-width - .001, -.001)]
    c = geom.band('cuff', s.P[l], s.W[l], ax, prof, noise=wob, n=n); return s, c, d


def hem(p, l, axis, h=.022, t=.0028, n=72):
    """turned-in hem on loop l: gives the cloth an edge and an inside that follows the garment surface"""
    b = geom.band(p.name + '_hem', p.P[l], p.W[l], axis, [(0, 0), (.0012, -t * .5), (0, -t), (-h * .5, -t), (-h, -t)], n=n); tr = geom.bvh([p]); N = p.nrm()
    for i in range(2 * n, len(b.P)):
        c, _, f, d = tr.find_nearest(b.P[i])
        if f is None: continue
        c = np.array(c); w = 1 / np.maximum(np.linalg.norm(p.P[p.F[f]] - c, axis=1), 1e-6); nn = unit((N[p.F[f]] * w[:, None]).sum(0)); b.P[i] = c - nn * t
    b.N = None; return b


# ---------------------------------------------------------------- fabric shading


def clone(im, spots):
    """paint over parts of a source texture with a neighbouring area; spots: (polygon, shift) in pixels of a 2048 px image (y down)"""
    from PIL import Image, ImageDraw; from scipy.ndimage import gaussian_filter
    out = im.copy(); k = im.shape[0] / 2048
    for poly, (dx, dy) in spots:
        m = Image.new('L', im.shape[1::-1]); ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in poly], fill=255); m = np.clip(gaussian_filter(np.asarray(m, np.float32) / 255, 1.2 * k) * 1.6, 0, 1)[..., None]; out = out * (1 - m) + np.roll(out, (-round(dy * k), -round(dx * k)), (0, 1)) * m
    return out


def fabric(p, dye, contrast=1., rough=.86, weave=.05, wear=None, stains=0., seed=0, crease=.0, keep=None, normal=1., bleach=.0, salt=0., ao=.6, spots=None):
    """shader for a garment that has MakeHuman diffuse / normal / ao textures: keeps the photographic folds and seams, changes the colour.
    keep(uv, rgb) -> mask of texels that keep their own colour (belt, buttons)"""
    m = p.asset.material(); D = tex(m['diffuse']); Nm = tex(m['normalmap']) if 'normalmap' in m else None; A = tex(m['aomap']) if 'aomap' in m else None; nz = Noise(seed + 5, 48); own = isinstance(dye, float); D, Nm = (clone(D, spots), clone(Nm, spots)) if spots else (D, Nm); dye = [np.ones(3) * dye] * 2 if own else [col(*c) for c in dye]

    def f(ctx):
        uv, P, N = ctx['uv'], ctx['P'], ctx['N']; s = srgb2lin(sample(D, uv)); l = np.log(s.mean(-1) + .004); l = l - np.median(l); l = np.clip(l * contrast, -1.6, 1.1)
        n1, n2, n3 = nz(P, 6, 3), nz(P, 38, 3), nz(P * [1, 1, 1], 620, 2); t = np.clip(.5 + (n1 - .5) * 1.6, 0, 1)[:, None]; c = dye[0] * (1 - t) + dye[-1] * t
        if own: g = s.mean(-1, keepdims=True); c = (g + (s - g) * .70) * c; l = l * 0
        c = c * np.exp(l)[:, None] * np.exp((n3 - .5) * 2 * weave)[:, None] * np.exp((n2 - .5) * .16)[:, None]
        if bleach: b = smoothstep(.1, .95, N[:, 1] * .8 + .35) * bleach; c = c * (1 - b[:, None]) + (c * .5 + .42 * dye[-1] / dye[-1].max()) * b[:, None]                                          # sun-bleached shoulders and tops
        if stains: d = smoothstep(.56, .78, nz(P + 4.4, 11, 4)) * stains + smoothstep(.70, .74, nz(P + 9.1, 26, 2)) * stains * .5; c = c * np.exp(-d[:, None] * np.array([.30, .42, .60]))
        if salt: d = smoothstep(.60, .66, nz(P + 2.2, 16, 4)) * smoothstep(.72, .66, nz(P + 2.2, 16, 4)) * salt; c = c + d[:, None] * .10
        if A is not None: a = sample(A[..., :1], uv)[:, 0]; c = c * (1 - ao * .35 * (1 - a))[:, None]
        else: a = np.ones(len(P))
        R = np.full(len(P), rough) + (n2 - .5) * .08
        if 'edge' in ctx: e = ctx['edge']; k = np.exp(-(((e - .017) / .0010) ** 2)); c = c * (1 - .35 * k[:, None]); w = np.exp(-e / .0035) * .30; c = c * (1 - w[:, None]) + (c * 1.9 + .02) * w[:, None]                     # stitch line and frayed, paler edge
        if keep is not None: k, cc, rr = keep(uv, s, ctx); c = c * (1 - k[:, None]) + cc * k[:, None]; R = R * (1 - k) + rr * k
        o = dict(color=np.clip(c, .002, .92), rough=np.clip(R, .3, 1), ao=1 - ao * (1 - a))
        if Nm is not None: n = sample(Nm, uv) * 2 - 1; n[..., :2] *= normal; o['tsn'] = n
        o['hgt'] = (n3 - .5) * .00022 + (n2 - .5) * crease
        if 'edge' in ctx: o['hgt'] = o['hgt'] - np.exp(-(((ctx['edge'] - .017) / .0013) ** 2)) * .0005
        return o
    return f


def plain(dye, rough=.86, weave=.05, seed=0, stains=0., fold=.0, metal=0., stripes=None, wear=0.):
    """shader for parts without source textures (cuffs, hems, straps)"""
    nz = Noise(seed + 5, 48); dye = [col(*c) for c in dye]

    def f(ctx):
        P = ctx['P']; n1, n2, n3 = nz(P, 6, 3), nz(P, 38, 3), nz(P, 620, 2); t = np.clip(.5 + (n1 - .5) * 1.6, 0, 1)[:, None]; c = (dye[0] * (1 - t) + dye[-1] * t) * np.exp((n3 - .5) * 2 * weave + (n2 - .5) * .20)[:, None]; h = (n3 - .5) * .00022
        if fold: k = nz(P * [1, 1, 1] + 3.3, 55, 3); h = h + (k - .5) * fold; c = c * np.exp((k - .5) * .5)[:, None]
        if stains: d = smoothstep(.56, .78, nz(P + 4.4, 11, 4)) * stains; c = c * np.exp(-d[:, None] * np.array([.30, .42, .60]))
        return dict(color=np.clip(c, .002, .92), rough=np.clip(np.full(len(P), rough) + (n2 - .5) * .1, .2, 1), hgt=h, metal=np.full(len(P), metal))
    return f


# ---------------------------------------------------------------- outfits: k -> (parts, hidden(body vertices) -> bool)


def wristband(r, q, at, width, dye, thick=.0030, twist=2., seed=0, n=30):
    """a cord around the wrist, `at` metres above the joint; rigid (one set of weights)"""
    from scipy.spatial import ConvexHull
    J, W = r['J'], mh.weights()[:13380]; v = r['v'][:13380]; ax = unit(J['hand' + q] - J['lowerarm' + q]); a = (v - J['hand' + q]) @ ax + at; m = (np.abs(a) < .011) & (W[:, bone('lowerarm' + q, 'hand' + q)].sum(1) > .9); u = unit(np.cross(ax, [0, 0, 1.])); w = np.cross(ax, u); P2 = np.stack([(v[m] - J['hand' + q]) @ u, (v[m] - J['hand' + q]) @ w], 1); h = ConvexHull(P2); c = P2[h.vertices]
    tilt = np.random.RandomState(seed).uniform(-.10, .10); L = J['hand' + q] - ax * at + u * c[:, :1] + w * c[:, 1:] + ax * (tilt * c[:, :1]); L, _, _ = geom.resample_loop(L, n); wt = np.tile(W[m].mean(0), (n, 1)); mid = L.mean(0); L = L + unit(L - mid) * .0008
    prof = [(-width, -.0008), (-width * .92, thick * .55), (-width * .45, thick * .97), (width * .45, thick * .97), (width * .92, thick * .55), (width, -.0008)]; b = geom.band('cord' + q, L, wt, ax, prof); k = len(prof); s = np.tile(np.arange(n) / n, k); b.attr = dict(run=np.abs(s * 2 - 1), across=np.repeat(np.linspace(-1, 1, k), n)); nz = Noise(seed + 77, 48); dye = [col(*x) for x in dye]

    def f(ctx):
        P, x, y = ctx['P'], ctx['run'] * n * twist * np.pi / 2, ctx['across']; g = np.maximum(np.sin(x + y * 2.6), np.sin(x - y * 2.6 + np.pi)); t = smoothstep(.0, .5, np.sin(x + y * 2.6) - np.sin(x - y * 2.6 + np.pi))[:, None]; c = (dye[0] * (1 - t) + dye[-1] * t) * np.exp((g - .5) * .55 + (nz(P, 300, 2) - .5) * .5)[:, None]; return dict(color=np.clip(c, .004, .9), rough=np.full(len(P), .78), hgt=g * .00045)
    b.shader = f; b.mpp = 2.2; b.lodw = 1.3; return b


def outfit_a(r):
    """sun-bleached work shirt with rolled sleeves, open collar; canvas shorts cut above the knee, leather belt; barefoot"""
    J = r['J']; suit = garment(r, SYS + 'male_casualsuit01', 'suit'); T = suit.asset; parts = []; info = {}
    trouser = lambda uv: (uv[:, 0] > .36) & (uv[:, 0] < .712)                                              # the two trouser charts of the suit texture
    tm = trouser(suit.UV.mean(1)); shirt, pants = suit.keep(~tm), suit.keep(tm); shirt.asset = pants.asset = T
    shirt.name, pants.name = 'shirt', 'shorts'; CUT = .085
    for q in ('_l', '_r'):
        shirt, c, _ = rolled_sleeve(shirt, J, q, CUT, seed=3 if q == '_l' else 8); shirt.asset = T; c.shader = plain([(214, 205, 184), (198, 187, 163)], seed=11, stains=.4, fold=.0011); c.mpp = 1; c.name = 'cuff' + q; parts.append(c)
    # shorts
    KNEE = .045; hemd = lambda P, s: along(P, J, 'thigh' + s, 'calf' + s) - (people.THIGH - KNEE)
    for q in ('_l', '_r'):
        ax = unit(J['calf' + q] - J['thigh' + q]); m = pants.P[:, 0] * (1 if q == '_l' else -1) > 0; d = np.where(m, hemd(pants.P, q), -1.); pants = pants.clip(d, (pants.P[pants.F].mean(1)[:, 0] * (1 if q == '_l' else -1)) > 0); pants.asset = T
        m = pants.P[:, 0] * (1 if q == '_l' else -1) > .004; a = along(pants.P, J, 'thigh' + q, 'calf' + q); f = smoothstep(.08, people.THIGH - KNEE, a) * m; c = J['thigh' + q] + ax * a[:, None]; rad = pants.P - c; pants.P = pants.P + rad * (f * .13)[:, None] + np.array([0, 0, -.004]) * f[:, None]; pants.N = None
        k = m & (a > .02); w = pants.W.copy(); g = move_weight(w, ['calf' + q, 'foot' + q], 'thigh' + q); w[k] = g[k]; pants.W = w
        l = max([l for l in geom.loops(pants.F) if (np.sign(pants.P[l][:, 0]) == (1 if q == '_l' else -1)).all() and pants.P[l][:, 1].mean() < .7], key=len); h = hem(pants, l, ax, h=.03, t=.0032); h.shader = plain([(118, 107, 84), (108, 97, 76)], seed=21); h.mpp = .6; h.name = 'hem' + q; parts.append(h)
    e = np.minimum(np.abs(hemd(pants.P, '_l')), np.abs(hemd(pants.P, '_r'))); pants.attr = {'edge': e}

    from scipy.ndimage import gaussian_filter
    soft = np.stack([gaussian_filter(srgb2lin(tex(T.material()['diffuse'])[..., k]), 3) for k in range(3)], -1)

    def belt(uv, s, ctx):                                                                                 # the belt is neutral black in the source, the denim blue: turn it into brown leather
        q = sample(soft, uv); l = q.mean(-1); hue = (q[:, 2] - q[:, 0]) / (l + .004); y = ctx['P'][:, 1] - .024 * smoothstep(.03, -.05, ctx['P'][:, 2]); k = smoothstep(.34, .22, hue) * smoothstep(.930, .938, y) * smoothstep(1.018, 1.012, y) * smoothstep(.17, .11, l); return k, col(92, 58, 36) * (.62 + 7 * s.mean(-1))[:, None], np.full(len(k), .50)
    shirt.shader = fabric(shirt, [(222, 213, 193), (205, 194, 170)], contrast=.75, stains=.55, seed=1, bleach=.35, rough=.88, normal=1.15, crease=.0003)
    pants.shader = fabric(pants, [(126, 114, 90), (113, 102, 80)], contrast=.95, stains=.25, seed=2, salt=.10, bleach=.12, rough=.9, keep=belt, normal=1.)
    dl = np.zeros(13380, bool); dl[[i for i in T.delete if i < 13380]] = True

    def hidden(v):
        ok = dl.copy()
        for q in ('_l', '_r'):
            a = along(v, J, 'lowerarm' + q, 'hand' + q); arm = mh.weights()[:13380][:, bone('lowerarm' + q, 'hand' + q)].sum(1) > .4; ok &= ~(arm & (a > CUT - .055)); leg = v[:, 0] * (1 if q == '_l' else -1) > 0; ok &= ~(leg & (hemd(v, q) > -.075) & (v[:, 1] < .8))
        return ok
    parts += [wristband(r, '_l', .040, .0036, [(84, 52, 33), (62, 38, 25)], seed=2), wristband(r, '_l', .029, .0030, [(96, 64, 42), (70, 45, 30)], seed=6)]; return [shirt, pants] + parts, hidden


def pieces(p):
    """connected pieces of a part as face masks, largest first"""
    par = np.arange(len(p.P))
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for f in p.F: par[find(f[1])] = find(f[0]); par[find(f[2])] = find(f[0])
    r = np.array([find(x) for x in p.F[:, 0]]); u, n = np.unique(r, return_counts=True); return [r == k for k in u[np.argsort(-n)]]


def outside(p, inner, gap, mask, axis=(0, .012)):
    """push the vertices in mask straight out from the body's vertical axis until they clear the garments they are worn over"""
    t = geom.bvh(inner); o = p.P * [0, 1, 0] + [axis[0], 0, axis[1]]; v = p.P - o; R = np.linalg.norm(v, axis=1); u = v / np.maximum(R, 1e-6)[:, None]; need = np.zeros(len(R))
    for i in np.where(mask)[0]:
        h = t.ray_cast(o[i] + u[i] * .6, -u[i], .6)
        if h[0] is not None: need[i] = max(0, .6 - h[3] + gap - R[i])
    d = need
    for _ in range(4): d = np.maximum(need, geom.smooth_verts(np.repeat(d[:, None], 3, 1), p.F, 3, .6)[:, 0])
    return p.P + u * d[:, None]


def under(r, wrist):
    """skin that a long-sleeved top, trousers and boots always cover"""
    J, W = r['J'], mh.weights()[:13380]; arm = W[:, bone('upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'clavicle_l', 'clavicle_r', 'spine_01', 'spine_02', 'spine_03')].sum(1) > .5; L = {q: np.linalg.norm(J['hand' + q] - J['lowerarm' + q]) for q in ('_l', '_r')}

    def f(v): a = np.where(v[:, 0] > 0, along(v, J, 'lowerarm_l', 'hand_l') - L['_l'], along(v, J, 'lowerarm_r', 'hand_r') - L['_r']); lo = W[:, bone('lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r')].sum(1); nk = np.linalg.norm(v - J['neck_01'], axis=1); return (v[:, 1] < .86) | ((v[:, 1] < 1.03) & (np.abs(v[:, 0]) < .24)) | (arm & ((lo < .3) | (a < -wrist)) & (nk > .125)) | ((lo > .5) & (a < -wrist))
    return f


def visible_only(p, blockers, rays=60, reach=.6):
    """drop faces that no outside viewer can see from either side (for rigid things such as the hat)"""
    t = geom.bvh([p] + blockers); H = geom.hemisphere(rays); H = np.concatenate([H, -H]); x = p.P[p.F]; c = np.stack([x.mean(1)] + [x.mean(1) * .25 + x[:, k] * .75 for k in range(3)], 1); fn = unit(np.cross(p.P[p.F[:, 1]] - p.P[p.F[:, 0]], p.P[p.F[:, 2]] - p.P[p.F[:, 0]])); ok = np.zeros(len(c), bool)
    for i in range(len(c)):
        for q in c[i]:
            for d in H:
                s = np.sign(d @ fn[i]) or 1.
                if t.ray_cast(q + fn[i] * s * .0006, d, reach)[0] is None: ok[i] = True; break
            if ok[i]: break
    q = p.keep(ok); q.shader = getattr(p, 'shader', None); return q


def under_layer(p, top, inset=.030, gap=.030):
    """drop faces of p that lie right under another garment, except within `inset` of that garment's edge"""
    from scipy.spatial import cKDTree
    t = geom.bvh([top]); rim = cKDTree(top.P[np.concatenate(geom.loops(top.F))]); N = p.nrm(); x = p.P[p.F]; k = np.ones(len(p.F), bool)
    for i, f in enumerate(p.F): c = [t.ray_cast(p.P[j] - N[j] * .004, N[j], gap)[0] for j in f]; k[i] = any(q is None for q in c) or rim.query(x[i])[0].min() < inset
    q = p.keep(k); q.asset, q.shader = getattr(p, 'asset', None), getattr(p, 'shader', None); return q


def torso_only(p):
    """the part without its arms (the rest pose holds the hands next to the hips)"""
    w = p.W[:, [i for i, n in enumerate(NAMES) if n.startswith(('upperarm', 'lowerarm', 'hand') + people.FINGERS)]].sum(1); return p.keep(w[p.F].max(1) < .35)


def cover(parts, r, margin=.032, rays=18, extra=None, force=None):
    """hidden(v): body vertices under the clothes. Rays start 12 mm below the skin, so skin that pokes through the cloth counts as covered."""
    b = sim.body_part(r, True); t = geom.bvh(parts); from scipy.spatial import cKDTree
    N = geom.normals(b.P, b.F); H = geom.hemisphere(rays); used = np.unique(b.F); cov = np.zeros(len(b.P), bool); poke = np.zeros(len(b.P), bool)
    for i in used:
        n = N[i]; up = np.array([0, 1., 0]) if abs(n[1]) < .9 else np.array([1., 0, 0]); T = unit(np.cross(up, n)); B = np.cross(n, T); D = H @ np.stack([T, B, n]); k = sum(t.ray_cast(b.P[i] - n * .012, d, .16)[0] is not None for d in D); cov[i] = k >= rays - 1
        c, _, f, d = t.find_nearest(b.P[i], .012)
        if f is not None and cov[i]: poke[i] = t.ray_cast(b.P[i] + n * .0004, n, .10)[0] is None
    vis = used[~cov[used]]; d = cKDTree(b.P[vis]).query(b.P)[0] if len(vis) else np.full(len(b.P), 1.); hid = cov & ((d > margin) | (poke & (d > .012)))
    return lambda v: (hid if extra is None else hid & extra(v)) | (force(v) if force else False)


def rolled_leg(p, J, q, cut, width=.032, thick=.006, seed=0, n=44, flare=.0):
    """cut a trouser leg `cut` metres below the hip joint, stiffen it to the thigh, add a rolled cuff"""
    s = 1 if q == '_l' else -1; ax = unit(J['calf' + q] - J['thigh' + q]); on = lambda P: P[:, 0] * s > 0; d = np.where(on(p.P), along(p.P, J, 'thigh' + q, 'calf' + q) - cut, -1.); a = p.asset; p = p.clip(d, on(p.P[p.F].mean(1))); p.asset = a; m = on(p.P) & (p.P[:, 1] < J['thigh' + q][1] - .02)
    if flare: k = along(p.P, J, 'thigh' + q, 'calf' + q); f = smoothstep(.04, cut, k) * m; c = J['thigh' + q] + ax * k[:, None]; p.P = p.P + (p.P - c) * (f * flare)[:, None]; p.N = None
    w = move_weight(p.W, ['calf' + q, 'foot' + q], 'thigh' + q); W = p.W.copy(); W[m] = w[m]; p.W = W; l = max([l for l in geom.loops(p.F) if on(p.P[l]).all() and p.P[l][:, 1].mean() < J['thigh' + q][1] - .05], key=len); ph = np.random.RandomState(seed).rand(6) * 6.28
    wob = lambda th, j: ((0, 0) if j < 2 else (.0022 * np.sin(2 * th + ph[0]) + .0015 * np.sin(5 * th + ph[1]), .0010 * np.sin(3 * th + ph[2] + j) + .0008 * np.sin(6 * th + ph[3])))
    prof = [(-.012, -.0035), (-.001, -.003), (.0022, .0005), (.0018, thick * .8), (-.003, thick), (-width * .5, thick * 1.05), (-width * .95, thick * .95), (-width, thick * .5), (-width - .001, -.001)]; return p, geom.band('legcuff' + q, p.P[l], p.W[l], ax, prof, noise=wob, n=n)


def boots(r, asset, name, lining=.11):
    """boots standing on y = 0 (the soles are squeezed under the shared ankle height). An inner layer that is mirrored onto the texels of the outer one is cut down to the visible lining, which gets texels of its own."""
    p = garment(r, asset, name); A = p.asset; J = r['J']; lo = p.P[:, 1].min(); y = p.P[:, 1]; p.P[:, 1] = np.where(y < people.ANKLE, (y - lo) * people.ANKLE / (people.ANKLE - lo), y); p.N = None
    u, x = p.UV, p.P[p.F]; hand = np.sign((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1])); c = x.mean(1); n = np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]); drop = np.zeros(len(c), bool); UV = p.UV.copy()
    for m in pieces(p):
        q = '_l' if c[m][:, 0].mean() > 0 else '_r'; ax = unit(J['foot' + q] - J['calf' + q]); d = c - J['calf' + q]; rad = d - (d @ ax)[:, None] * ax; up = m & (c[:, 1] > .16)
        for h in (1, -1):
            k = up & (hand == h)
            if k.any() and (n[k] * rad[k]).sum() < 0: k = m & (hand == h); drop |= k & (c[:, 1] < c[up][:, 1].max() - lining); UV[k] += 3
    p.UV = UV; p = p.keep(~drop); p.asset = A; return p


def tuck(p, J, y0, y1, k=.80):
    """narrow trouser legs toward the shin between heights y0 (boot top, full) and y1 so that they go inside boots"""
    for q in ('_l', '_r'):
        s = 1 if q == '_l' else -1; m = p.P[:, 0] * s > 0; ax = unit(J['foot' + q] - J['calf' + q]); a = (p.P - J['calf' + q]) @ ax; c = J['calf' + q] + ax * a[:, None]; f = smoothstep(y1, y0, p.P[:, 1]) * m; p.P = p.P + (c - p.P) * (f * (1 - k))[:, None]
    p.N = None; return p


def outfit_b(r):
    """washed tank top, denim shorts with rolled legs; barefoot"""
    J = r['J']; suit = garment(r, SYS + 'female_casualsuit01', 'suit'); T = suit.asset; pc = pieces(suit); low = min(pc, key=lambda m: suit.P[suit.F[m]].reshape(-1, 3)[:, 1].mean()); sh = suit.keep(low); sh.name = 'shorts'; sh.asset = T; sh.P = sim.settle_out(sh, [sim.body_part(r)], .0045, 3); sh.N = None; parts = []
    for q in ('_l', '_r'):
        sh, c = rolled_leg(sh, J, q, .165, seed=5 if q == '_l' else 9, flare=.05); sh.asset = T; c.shader = plain([(150, 166, 184), (132, 150, 171)], seed=31, weave=.10, fold=.0007); parts.append(c)
    sh.shader = fabric(sh, 1.12, contrast=1., seed=3, bleach=.10, stains=.2, rough=.88, normal=1.2, spots=[([(1006, 933), (1057, 941), (1057, 963), (1000, 956)], (50, 8.5))])                  # the leather label becomes blank: no brand names
    top = garment(r, 'shirts01/clothes/toigo_camisole_top', 'tank'); A = top.asset; y = top.P[:, 1]; k = smoothstep(1.24, 1.03, y); top.P[:, 1] -= .092 * k; c = np.array([0, 0, .02]); d = (top.P - c) * [1, 0, 1]; top.P = top.P + d * (k * .05)[:, None]; top.N = None; top.P = sim.settle_out(top, [sim.body_part(r), sh], .005, 2)
    pin = smoothstep(.985, 1., (top.P[:, 1] - top.P[:, 1].min()) / np.ptp(top.P[:, 1])); top.N = None; top.P = sim.drape(top, [sim.body_part(r), sh], pin, frames=46, grow=.022, bend=.5, stretch=22, mass=.22, thick=.0045); top.N = None; top.P = geom.smooth_verts(top.P, top.F, 1, .35); top.N = None; top.asset = A
    top.shader = knit([(74, 112, 112), (62, 98, 100)], seed=6, stains=.3, bleach=.20)
    hid = cover([top, sh] + parts, r); return [top, sh] + parts + [wristband(r, '_r', .033, .0052, [(122, 66, 46), (168, 148, 118)], twist=1.5, seed=4)], hid


def knit(dye, seed=0, stains=0., bleach=0., rough=.9, rib=0., ribfreq=170., fold=.0, trim=None):
    """jersey / knit shader without source texture; rib = depth of vertical ribs (metres)"""
    nz = Noise(seed + 5, 48); dye = [col(*c) for c in dye]

    def f(ctx):
        P, N = ctx['P'], ctx['N']; n1, n2, n3 = nz(P, 6, 3), nz(P, 38, 3), nz(P, 640, 2); t = np.clip(.5 + (n1 - .5) * 1.6, 0, 1)[:, None]; c = (dye[0] * (1 - t) + dye[-1] * t) * np.exp((n3 - .5) * .16 + (n2 - .5) * .20)[:, None]; h = (n3 - .5) * .00020 + (nz(P * [1.6, .5, 1.6], 34, 3) - .5) * fold
        if bleach: b = smoothstep(.1, .95, N[:, 1] * .8 + .35) * bleach; c = c * (1 - b[:, None]) + (c * .5 + .40 * dye[-1] / dye[-1].max()) * b[:, None]
        if stains: d = smoothstep(.56, .78, nz(P + 4.4, 11, 4)) * stains; c = c * np.exp(-d[:, None] * np.array([.30, .42, .55]))
        return dict(color=np.clip(c, .002, .92), rough=np.clip(np.full(len(P), rough) + (n2 - .5) * .1, .3, 1), hgt=h)
    return f


def ring(P_, y, n=72, pad=.004, tilt=0.):
    """horizontal outline of layered clothes at height y: convex hull of the slice, resampled and pushed out"""
    from scipy.spatial import ConvexHull
    q = P_[np.abs(P_[:, 1] - (y + tilt * P_[:, 2])) < .012]; h = ConvexHull(q[:, [0, 2]]); c = q[h.vertices]; c[:, 1] = y + tilt * c[:, 2]; o, _, _ = geom.resample_loop(c, n); m = o.mean(0); return o + unit((o - m) * [1, 0, 1]) * pad


def nearest_weights(P, layers):
    """skin weights copied from the closest point of other parts"""
    from scipy.spatial import cKDTree
    V = np.concatenate([p.P for p in layers]); W = np.concatenate([p.W for p in layers]); d, i = cKDTree(V).query(P, k=6); w = 1 / np.maximum(d, 1e-4); o = np.einsum('nk,nkj->nj', w / w.sum(1, keepdims=True), W[i]); return o


def outfit_o(r):
    """work blouse with rolled sleeves, canvas trousers, laced leather boots, trader's apron"""
    J = r['J']; b = garment(r, SYS + 'female_elegantsuit01', 'blouse'); T = b.asset; pc = pieces(b); up = max(pc, key=lambda m: b.P[b.F[m]].reshape(-1, 3)[:, 1].mean()); b = b.keep(up); b.asset = T; b.P = b.P + b.nrm() * .002; b.N = None; parts = []
    for q in ('_l', '_r'): b, c, _ = rolled_sleeve(b, J, q, .075, width=.046, thick=.0075, seed=13 if q == '_l' else 17); b.asset = T; c.shader = plain([(112, 60, 50), (98, 52, 45)], seed=41, fold=.0010, stains=.2); parts.append(c)
    pants = garment(r, SYS + 'male_casualsuit01', 'trousers', lambda uv, x: (uv[:, 0] > .36) & (uv[:, 0] < .712) & (x[:, 1] > .300)); A = pants.asset; pants = tuck(pants, J, .33, .42, .72); pants.asset = A; bt = boots(r, 'suits02/clothes/rehmanpolanski_viking_boots', 'boots'); bt.mpp = .85
    b.P = outside(b, [pants], .011, b.P[:, 1] < 1.08); b.N = None
    # apron: a sheet around the front of the clothed body, then draped
    core = [torso_only(b), pants, torso_only(sim.body_part(r))]; tr = geom.bvh(core); nu, nv = 44, 64; ys = np.linspace(1.235, .60, nv); V, UV = [], []
    ax = lambda y: np.array([0, y, .012]); hip = None
    for j, y in enumerate(ys):
        w = np.interp(y, [.60, .98, 1.03, 1.235], [74, 82, 62, 36])
        for i in range(nu):
            a = np.radians((i / (nu - 1) * 2 - 1) * w); d = np.array([np.sin(a), 0, np.cos(a)]); yy = max(y, .93); h = tr.ray_cast(ax(yy) + d * .6, -d, .6); rad = .6 - h[3] if h[0] is not None else .1; V.append(np.array([0, y, .012]) + d * (rad + .010 + max(0, .93 - y) * .05)); UV.append((i / (nu - 1) * .62, (1.235 - y)))
    V = np.array(V); V = V.reshape(nv, nu, 3)
    from scipy.ndimage import gaussian_filter
    V = np.stack([gaussian_filter(V[..., k], (1.5, 1.), mode='nearest') for k in range(3)], -1).reshape(-1, 3); UV = np.array(UV); UV[:, 1] = 1 - UV[:, 1]; F = []
    for j in range(nv - 1):
        for i in range(nu - 1): a = j * nu + i; F += [[a, a + nu, a + nu + 1], [a, a + nu + 1, a + 1]]
    F = np.array(F); ap = Part('apron', V, F, UV[F], np.zeros((len(V), len(NAMES)))); ap.W = nearest_weights(V, [b, pants])
    if ((ap.nrm() * (V - V.mean(0) * [1, 0, 1] * [1, 0, 0])).sum(1)).mean() < 0: ap.F = ap.F[:, ::-1]; ap.UV = ap.UV[:, ::-1]; ap.N = None
    yy = V[:, 1]; pin = np.exp(-((yy - 1.015) / .012) ** 2) + (yy > 1.228) * (np.abs(V[:, 0]) > .05); ap.P = sim.drape(ap, core, np.clip(pin, 0, 1), frames=50, grow=.012, bend=1.2, stretch=30, mass=.35, thick=.0045, self_col=False); ap.N = None
    # apron skirt hangs from the hips and follows the thighs a little
    k = smoothstep(.965, .84, ap.P[:, 1]); ap.P[:, 2] += .010 * k; ap.N = None; W = nearest_weights(ap.P, [b, pants]); side = smoothstep(-.055, .055, ap.P[:, 0]); G = np.zeros_like(W); G[:, NAMES.index('thigh_l')] = side; G[:, NAMES.index('thigh_r')] = 1 - side; ap.W = W * (1 - k)[:, None] + G * k[:, None]
    ap.shader = canvas([(158, 142, 112), (143, 127, 98)], seed=51, stains=.7); edge = np.minimum.reduce([UV[:, 0], .62 - UV[:, 0], 1 - UV[:, 1], UV[:, 1] - (1 - .635)]); ap.attr = {'edge': np.maximum(edge, 0)}
    allp = np.concatenate([core[0].P, pants.P, ap.P]); loop = ring(allp, 1.012, pad=.0035); tie = geom.band('tie', loop, nearest_weights(loop, [b, pants]), np.array([0, 1., 0]), [(-.0115, -.001), (-.0115, .0014), (0, .0018), (.0115, .0014), (.0115, -.001)]); tie.shader = canvas([(150, 134, 105), (136, 121, 94)], seed=52); tie.mpp = .7
    b = under_layer(b, ap)
    # neck strap: from the bib corners over the shoulders and behind the neck
    c = [ap.P[0], ap.P[nu - 1]]; c = sorted(c, key=lambda q: q[0]); nk = J['neck_01']; way = [c[1], [c[1][0] * .92, nk[1] - .035, .060], [.062, nk[1] + .012, .012], [.045, nk[1] + .030, -.040], [0, nk[1] + .036, -.062], [-.045, nk[1] + .030, -.040], [-.062, nk[1] + .012, .012], [c[0][0] * .92, nk[1] - .035, .060], c[0]]; strap = ribbon('strap', way, .0105, geom.bvh([b, sim.body_part(r, True)]), [b, sim.body_part(r, True)]); strap.shader = canvas([(150, 134, 105), (136, 121, 94)], seed=53); strap.mpp = .7
    b.shader = fabric(b, [(118, 62, 51), (101, 53, 46)], contrast=.24, seed=7, stains=.25, bleach=.10, rough=.9, normal=1.1, weave=.08, keep=lambda uv, s, ctx: (smoothstep(.20, .34, s.min(-1)) * (np.ptp(s, -1) < .10), np.tile(col(205, 196, 178), (len(s), 1)), np.full(len(s), .5)))
    pants.shader = fabric(pants, [(74, 66, 56), (62, 56, 48)], contrast=.9, seed=8, stains=.35, rough=.92, bleach=.06); bt.shader = leather(bt, .80, seed=9)
    parts = [b, pants, bt, ap, tie, strap] + parts; return parts, cover(parts, r, force=lambda v: v[:, 1] < .86)


def ribbon(name, way, half, tree, layers, n=40, t=.0022):
    """flat strap along way points, lying on the surface"""
    from scipy.interpolate import splprep, splev
    way = np.array([np.asarray(w, float) for w in way]); tck, _ = splprep(way.T, s=0, k=3); P = np.array(splev(np.linspace(0, 1, n), tck)).T; N = []
    for i in range(n):
        c, m, f, d = tree.find_nearest(P[i]); c, m = np.array(c), np.array(m); P[i] = c + m * .0025 if (P[i] - c) @ m < .010 or 2 < i < n - 3 else P[i]; N.append(m)
    N = unit(np.array(N)); N[1:-1] = unit(N[:-2] + N[1:-1] * 2 + N[2:]); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; T = unit(np.gradient(P, axis=0)); S = unit(np.cross(N, T)); V = np.concatenate([P - S * half - N * .0012, P - S * half + N * t * .4, P + N * t, P + S * half + N * t * .4, P + S * half - N * .0012]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); F, UV = [], []
    for j in range(4):
        for i in range(n - 1): q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; F += [[a + b * n for a, b in (q[0], q[1], q[2])], [a + b * n for a, b in (q[0], q[2], q[3])]]; u = [(L[a], b * half * .5) for a, b in q]; UV += [[u[0], u[1], u[2]], [u[0], u[2], u[3]]]
    p = Part(name, V, F, UV, nearest_weights(V, layers)); f = np.arange(len(p.F)); c = (p.nrm()[2 * n:3 * n] * N).sum(1).mean()
    if c < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    return p


def canvas(dye, seed=0, stains=.4, rough=.93):
    """heavy cotton: coarse weave, folded hem with a stitch line, grease and wash marks"""
    nz = Noise(seed + 5, 48); dye = [col(*c) for c in dye]

    def f(ctx):
        P = ctx['P']; n1, n2, n3 = nz(P, 6, 3), nz(P, 42, 3), nz(P * [1, 1, 1], 520, 2); t = np.clip(.5 + (n1 - .5) * 1.6, 0, 1)[:, None]; c = (dye[0] * (1 - t) + dye[-1] * t) * np.exp((n3 - .5) * .26 + (n2 - .5) * .22)[:, None]; h = (n3 - .5) * .00030
        d = smoothstep(.54, .80, nz(P + 4.4, 13, 4)) * stains; c = c * np.exp(-d[:, None] * np.array([.42, .52, .66])); s = smoothstep(.66, .74, nz(P + 8.8, 24, 3)) * stains * .7; c = c * np.exp(-s[:, None] * np.array([.5, .55, .6]))
        if 'edge' in ctx: e = ctx['edge']; k = np.exp(-(((e - .014) / .0011) ** 2)); c = c * (1 - .35 * k[:, None]); h = h - k * .0005 + smoothstep(.015, .013, e) * .0004; w = np.exp(-e / .0035) * .25; c = c * (1 - w[:, None]) + (c * 1.7 + .02) * w[:, None]
        return dict(color=np.clip(c, .002, .9), rough=np.clip(np.full(len(P), rough) + (n2 - .5) * .08, .3, 1), hgt=h)
    return f


def leather(p, tint=1., rough=.58, seed=0, dirt=.5, tone=None):
    """worn leather from the source colours; mud toward the sole"""
    m = p.asset.material(); D = tex(m['diffuse']); Nm = tex(m['normalmap']) if 'normalmap' in m else None; nz = Noise(seed + 5, 48)

    def f(ctx):
        P = ctx['P']; c = srgb2lin(sample(D, ctx['uv'])) * tint; n1, n2, n3 = nz(P, 18, 3), nz(P, 70, 3), nz(P, 420, 2)
        if tone is not None: l = c.mean(-1, keepdims=True); c = col(*tone) * np.exp(np.clip(np.log(l + .004) - np.log(np.median(l) + .004), -1.4, 1.) * .8)
        c = c * np.exp((n2 - .5) * .5 + (n3 - .5) * .25)[:, None]; k = smoothstep(.10, .0, P[:, 1]) * (.35 + .65 * n1) * dirt; c = c * (1 - k[:, None]) + col(134, 116, 92) * k[:, None]; w = smoothstep(.60, .78, n2) * .30; c = c * (1 + w[:, None])
        o = dict(color=np.clip(c, .002, .9), rough=np.clip(rough + (n2 - .5) * .2 + k * .3, .25, 1), hgt=(n3 - .5) * .00025 + (n2 - .5) * .0005)
        if Nm is not None: o['tsn'] = sample(Nm, ctx['uv']) * 2 - 1
        return o
    return f


def rubber(tone, sole, seed=0):
    """wellington boots: matt rubber, scuffs, dried mud and a paler sole"""
    nz = Noise(seed + 5, 48)

    def f(ctx):
        P = ctx['P']; n1, n2, n3 = nz(P, 16, 3), nz(P, 80, 3), nz(P, 420, 2); s = smoothstep(.026, .023, P[:, 1])[:, None]; c = (col(*tone) * (1 - s) + col(*sole) * s) * np.exp((n2 - .5) * .35 + (n3 - .5) * .12)[:, None]; k = smoothstep(.10, .0, P[:, 1]) * smoothstep(.42, .80, n1) * .55; c = c * (1 - k[:, None]) + col(118, 106, 84) * k[:, None]; w = smoothstep(.66, .74, n2)[:, None] * .12; c = c * (1 - w) + (c * 1.6 + .02) * w
        return dict(color=np.clip(c, .002, .9), rough=np.clip(.50 + (n2 - .5) * .22 + k * .35, .25, 1), hgt=(n3 - .5) * .00015 - np.exp(-(((P[:, 1] - .0245) / .0016) ** 2)) * .0008 - np.exp(-(((P[:, 1] - .37) / .0016) ** 2)) * .0006)
    return f


def hat(r, tilt=-6., scale=1.065, dy=.036, dz=.004):
    """Poly Haven 'fishermans_hat' (CC0) fitted to the head"""
    d = mh.RAW + '/../ph/fishermans_hat_1k/'; g = json.load(open(glob.glob(d + '*.gltf')[0])); b = open(d + g['buffers'][0]['uri'], 'rb').read()

    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; dt = {5126: 'f4', 5123: 'u2', 5125: 'u4'}[a['componentType']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; return np.frombuffer(b, dt, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).astype(float)
    q = g['meshes'][0]['primitives'][0]; P, N, U, I = acc(q['attributes']['POSITION']), acc(q['attributes']['NORMAL']), acc(q['attributes']['TEXCOORD_0']), acc(q['indices']).astype(int).reshape(-1, 3); U[:, 1] = 1 - U[:, 1]
    k = np.round(P, 6); u, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = inv[I]; UV = U[I]; P = P[i]; a = np.radians(tilt); R = np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]]); e = r['v'][mh.vgroups()['joint-l-eye']].mean(0); P = (P * scale) @ R.T + np.array([0, e[1] + dy, e[2] - .075 + dz]); W = np.zeros((len(P), len(NAMES))); W[:, NAMES.index('head')] = 1
    p = Part('hat', P, F, UV, W); bad = (F[:, 0] == F[:, 1]) | (F[:, 1] == F[:, 2]) | (F[:, 2] == F[:, 0]); p = p.keep(~bad); t = d + 'textures/fishermans_hat_'; D, Nm, A = tex(t + 'diff_1k.jpg'), tex(t + 'nor_gl_1k.jpg'), tex(t + 'arm_1k.jpg'); band = np.unique(p.F[pieces(p)[1]]); p.P[band] = p.P[band] + p.nrm()[band] * .0018; p.N = None                      # the ribbon sits clear of the crown

    def f(ctx): o = sample(A, ctx['uv']); return dict(color=np.clip(srgb2lin(sample(D, ctx['uv'])) * [.92, .88, .80], .002, .9), rough=np.clip(o[:, 1], .3, 1), ao=o[:, 0], tsn=sample(Nm, ctx['uv']) * 2 - 1)
    p.shader = f; return p


def under_hat(h, parts, r, gap=.0035):
    """press hair and scalp that would come through the hat back inside it"""
    o = r['v'][mh.vgroups()['joint-l-eye']].mean(0) * [0, 1, 1] + [0, .045, -.071]; t = geom.bvh([h])
    for p in parts:
        i = np.where((p.P[:, 1] > o[1] - .030) & (np.linalg.norm(p.P - o, axis=1) < .20))[0]; P = p.P.copy(); k = 0
        for j in i:
            d = P[j] - o; L = np.linalg.norm(d); q = t.ray_cast(o, d / L, L + gap)
            if q[0] is not None: P[j] = o + d / L * (q[3] - gap); k += 1
        if k: p.P = P; p.N = None if p.name == 'skin' else p.N
    return parts


def outfit_t(r):
    """heavy ribbed jumper, canvas trousers tucked into wellingtons, sun hat"""
    J = r['J']; pants = garment(r, SYS + 'male_casualsuit01', 'trousers', lambda uv, x: (uv[:, 0] > .36) & (uv[:, 0] < .712) & (x[:, 1] > .335)); A = pants.asset; pants = tuck(pants, J, .37, .47, .74); pants.asset = A; bt = boots(r, 'shoes01/clothes/culturalibre_hero_boots_2', 'boots'); bt.mpp = .9
    for q in ('_l', '_r'):                                                                                 # wider shafts, like rubber boots
        s = 1 if q == '_l' else -1; m = bt.P[:, 0] * s > 0; ax = unit(J['foot' + q] - J['calf' + q]); a = (bt.P - J['calf' + q]) @ ax; c = J['calf' + q] + ax * a[:, None]; f = smoothstep(.10, .24, bt.P[:, 1]) * m; bt.P = bt.P + (bt.P - c) * (f * .12)[:, None]
    bt.N = None; sw = garment(r, 'shirts01/clothes/toigo_fisherman_sweater', 'jumper'); S = sw.asset; sw = geom.subdivide(sw); sw.asset = S; body = sim.body_part(r); sw.P = sim.settle_out(sw, [body, pants], .008, 2); sw.N = None; y = sw.P[:, 1]
    neck = np.linalg.norm(sw.P - (J['neck_01'] + [0, .0, .01]), axis=1); lf = np.minimum(np.linalg.norm(sw.P - J['hand_l'], axis=1), np.linalg.norm(sw.P - J['hand_r'], axis=1)); pin = np.clip(smoothstep(.125, .085, neck) + smoothstep(.075, .045, lf) + .6 * smoothstep(y.min() + .030, y.min() + .010, y), 0, 1)
    pre = sw.nrm(); sw.P = sim.drape(sw, [body, pants], pin, frames=44, grow=.045, bend=1.5, stretch=14, mass=.35, thick=.006, self_col=False); sw.N = None; sw.P = sim.uncrumple(geom.smooth_verts(sw.P, sw.F, 2, .4), sw.F, pre); sw.N = None
    # the source hem is a thin double fold that crumples: cut it off along a smooth line and sew a clean one
    e = min((sw.P[l] for l in geom.loops(sw.F)), key=lambda p: p[:, 1].mean()); fit = lambda P: np.stack([np.ones(len(P))] + [g(k * np.arctan2(P[:, 0], P[:, 2] - .011)) for k in (1, 2, 3) for g in (np.cos, np.sin)], 1); cut = np.linalg.lstsq(fit(e), e[:, 1], rcond=None)[0]; d = np.where(sw.P[:, 1] < 1.03, fit(sw.P) @ cut + .018 - sw.P[:, 1], -1.)
    sw = sw.clip(d); sw = sw.keep(pieces(sw)[0]); sw.asset = S; edge = min(geom.loops(sw.F), key=lambda l: sw.P[l][:, 1].mean()); hm = hem(sw, edge, np.array([0, -1., 0]), h=.026, t=.0042); hm.shader = plain([(60, 74, 93), (52, 64, 82)], seed=61, rough=.94, weave=.16); hm.mpp = .8
    sw.shader = wool(sw, [(66, 80, 99), (56, 69, 88)], seed=61); pants.shader = fabric(pants, [(92, 80, 64), (78, 68, 54)], contrast=.9, seed=62, stains=.45, rough=.93, bleach=.08); bt.shader = rubber((66, 74, 58), (118, 108, 86), seed=63); h = visible_only(hat(r), [sim.body_part(r, True)]); h.lodw = 1.9
    parts = [sw, hm, pants, bt, h]; return parts, cover(parts, r, extra=lambda v: v[:, 1] < J['head'][1] + .02, force=under(r, .045))


def wool(p, dye, seed=0, contrast=.55):
    """ribbed fisherman's knit: ribs and stitches from the CC0 knit texture"""
    m = p.asset.material(); D = tex(m['diffuse'], 'RGBA')[..., :3]; B = tex(m['bump']).mean(-1); nz = Noise(seed + 5, 48); dye = [col(*c) for c in dye]

    def f(ctx):
        uv, P, N = ctx['uv'], ctx['P'], ctx['N']; s = srgb2lin(sample(D, uv)); l = np.log(s.mean(-1) + .004); l = np.clip((l - np.median(l)) * contrast, -1.2, .9); n1, n2, n3 = nz(P, 6, 3), nz(P, 38, 3), nz(P, 620, 2); t = np.clip(.5 + (n1 - .5) * 1.6, 0, 1)[:, None]; c = (dye[0] * (1 - t) + dye[-1] * t) * np.exp(l + (n3 - .5) * .30 + (n2 - .5) * .22)[:, None]
        b = smoothstep(.2, .95, N[:, 1] * .8 + .3) * .16; c = c * (1 - b[:, None]) + (c * .5 + .28 * dye[-1] / dye[-1].max()) * b[:, None]; w = smoothstep(.68, .76, nz(P + 3.3, 30, 3)) * .22; c = c * (1 - w[:, None]) + (c * 1.5 + .012) * w[:, None]; h = np.log(s.mean(-1) + .02); return dict(color=np.clip(c, .002, .9), rough=np.clip(.94 + (n2 - .5) * .06, .5, 1), hgt=(h - h.mean()) * .0016 + (n3 - .5) * .0004)
    return f


OUTFIT = {'char_player_a': outfit_a, 'char_player_b': outfit_b, 'char_odessa': outfit_o, 'char_tobias': outfit_t}
