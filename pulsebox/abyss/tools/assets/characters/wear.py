"""Clothes: fitted CC0 MakeHuman garments, re-cut (rolled sleeves, shorts), hemmed, re-dyed and weathered."""
import numpy as np
import mh, people, geom
from atlas import sample, srgb2lin, smoothstep, Noise
from people import NAMES
from geom import Part, unit
from skin import tex

SYS = 'makehuman_system_assets/clothes/'
bone = lambda *n: np.isin(NAMES, n)
col = lambda *c: srgb2lin(np.array(c, float) / 255)


def garment(r, asset, name, sel=None):
    """fitted garment as a Part in the canonical rest pose; sel(uv centre (m,2), pos centre (m,3)) -> faces to keep"""
    a = mh.asset(asset); w = mh.transfer_weights(a, mh.weights()); v = people.repose(r, a.fit(r['natural'] * 10) * .1, w); F, T, _ = geom.triangulate(a.obj.f, a.obj.ft, v); p = Part(name, v, F, a.obj.vt[T], w); p.asset = a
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


def fabric(p, dye, contrast=1., rough=.86, weave=.05, wear=None, stains=0., seed=0, crease=.0, keep=None, normal=1., bleach=.0, salt=0., ao=.6):
    """shader for a garment that has MakeHuman diffuse / normal / ao textures: keeps the photographic folds and seams, changes the colour.
    keep(uv, rgb) -> mask of texels that keep their own colour (belt, buttons)"""
    m = p.asset.material(); D = tex(m['diffuse']); Nm = tex(m['normalmap']) if 'normalmap' in m else None; A = tex(m['aomap']) if 'aomap' in m else None; nz = Noise(seed + 5, 48); dye = [col(*c) for c in dye]

    def f(ctx):
        uv, P, N = ctx['uv'], ctx['P'], ctx['N']; s = srgb2lin(sample(D, uv)); l = np.log(s.mean(-1) + .004); l = l - np.median(l); l = np.clip(l * contrast, -1.6, 1.1)
        n1, n2, n3 = nz(P, 6, 3), nz(P, 38, 3), nz(P * [1, 1, 1], 620, 2); t = np.clip(.5 + (n1 - .5) * 1.6, 0, 1)[:, None]; c = dye[0] * (1 - t) + dye[-1] * t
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

    def belt(uv, s, ctx):                                                                                 # belt and buckle keep their own look: dark leather between the loops
        y = ctx['P'][:, 1]; k = smoothstep(.968, .976, y) * smoothstep(.030, .018, s.max(-1)); lum = s.mean(-1); return k, col(74, 47, 30) * (.7 + 14 * lum)[:, None], np.full(len(k), .50)
    shirt.shader = fabric(shirt, [(222, 213, 193), (205, 194, 170)], contrast=.75, stains=.55, seed=1, bleach=.35, rough=.88, normal=1.15, crease=.0003)
    pants.shader = fabric(pants, [(126, 114, 90), (113, 102, 80)], contrast=.95, stains=.25, seed=2, salt=.10, bleach=.12, rough=.9, keep=belt, normal=1.)
    dl = np.zeros(13380, bool); dl[[i for i in T.delete if i < 13380]] = True

    def hidden(v):
        ok = dl.copy()
        for q in ('_l', '_r'):
            a = along(v, J, 'lowerarm' + q, 'hand' + q); arm = mh.weights()[:13380][:, bone('lowerarm' + q, 'hand' + q)].sum(1) > .4; ok &= ~(arm & (a > CUT - .055)); leg = v[:, 0] * (1 if q == '_l' else -1) > 0; ok &= ~(leg & (hemd(v, q) > -.075) & (v[:, 1] < .8))
        return ok
    return [shirt, pants] + parts, hidden


OUTFIT = {'char_player_a': outfit_a}
