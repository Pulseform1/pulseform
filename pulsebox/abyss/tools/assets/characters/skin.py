"""The visible skin of a person: which faces, how they share the atlas, and how each texel is coloured."""
import functools
import numpy as np
from PIL import Image
from scipy import ndimage
import mh, people, geom
from atlas import sample, srgb2lin, lin2srgb, smoothstep, Noise
from people import NAMES

S = mh.SYS + '/skins/'
SK = {'my': S + 'young_caucasian_male/young_lightskinned_male_diffuse.png', 'mm': S + 'middleage_caucasian_male/middleage_lightskinned_male_diffuse.png', 'mo': S + 'old_caucasian_male/old_lightskinned_male_diffuse.png',
      'may': S + 'young_african_male/young_darkskinned_male_diffuse.png', 'mam': S + 'middleage_african_male/middleage_darkskinned_male_diffuse.png',
      'fy': S + 'young_caucasian_female/young_lightskinned_female_diffuse.png', 'fm': S + 'middleage_caucasian_female/middleage_lightskinned_female_diffuse.png', 'fo': S + 'old_caucasian_female/old_lightskinned_female_diffuse.png',
      'fay': S + 'young_african_female/young_darkskinned_female_diffuse.png', 'fam': S + 'middleage_african_female/middleage_darkskinned_female_diffuse.png', 'fao': S + 'old_african_female/old_darkskinned_female_diffuse.png',
      'moe': mh.SRC + '/skins02/skins/onlytheghosts_old_eurasian_male/old_eurasian_male_diffuse.png', 'beard': mh.SRC + '/skins02/skins/jartur69_old_slavic_male_with_genitals_and_beard/Jartur_old_Slavic_Male_with_Genitals_and_beard_lsdif.png'}
HANDN = mh.SRC + '/skins02/skins/mindfront_aksel_skin/Aksel_Skin_NRM.png'


@functools.lru_cache(12)
def tex(path, mode='RGB'):
    return np.asarray(Image.open(path).convert(mode), np.float32) / 255


@functools.lru_cache(None)
def mirror_table():
    M = np.arange(len(mh.base().v))
    for ln in open(mh.DATA + '/mesh_metadata/hm08.mirror'):
        w = ln.split()
        if len(w) >= 2 and w[0].isdigit(): M[int(w[0])] = int(w[1])
    return M


CH = {'head': 0, 'torso': 1, 'arm': 2, 'hand': 3, 'leg': 4, 'foot': 5, 'mouth': 6}


@functools.lru_cache(None)
def topology():
    """triangles of the outer body skin (no mouth cavity, no eye sockets): F, source UV, chart id, side (+1 left), mirrored-UV"""
    b = mh.base(); sel = [i for i in range(len(b.f)) if b.g[i] == 'body']; F, T, src = geom.triangulate([b.f[i] for i in sel], [b.ft[i] for i in sel], b.v); UV = b.vt[T]; isl = geom.chart_ids(F, UV); W = mh.weights(); M = mirror_table()
    c = UV.mean(1); med = {k: np.median(c[isl == k], 0) for k in range(isl.max() + 1)}; n = np.bincount(isl); keep = np.ones(len(F), bool); ch = np.full(len(F), -1)
    dom = W.argmax(1); grp = {}
    for i, b_ in enumerate(NAMES): grp[i] = 'arm' if b_.startswith(('upperarm', 'lowerarm', 'hand')) else 'leg' if b_.startswith(('thigh', 'calf', 'foot', 'ball')) else 'torso'
    fd = np.array([np.bincount(dom[f]).argmax() for f in F]); side = np.sign(b.v[F].mean(1)[:, 0])
    for k, m in med.items():
        s = isl == k
        if n[k] < 1000:                                                                                      # eye sockets go; of the mouth cavity only the part right behind the lips stays
            keep[s] = False
            if m[0] > .7: q = np.where(s)[0]; lipz = b.v[F[s]].reshape(-1, 3)[:, 2].max(); keep[q] = b.v[F[q]].mean(1)[:, 2] > lipz - .16; ch[s] = CH['mouth']
        elif m[0] > .62 and m[1] > .2: ch[s] = CH['head']
        elif m[1] < .2: ch[s] = CH['foot'] if m[0] < .36 else CH['hand']
        else: ch[s] = [CH[grp[j]] for j in fd[s]]
    # smooth ragged borders between arm / torso / leg charts by majority vote over neighbours
    main = np.where((ch == 1) | (ch == 2) | (ch == 4))[0]; vf = [[] for _ in range(len(b.v))]
    for i in main:
        for v in F[i]: vf[v].append(i)
    for _ in range(6):
        c2 = ch.copy()
        for i in main: q = np.bincount(ch[np.concatenate([vf[v] for v in F[i]])]); c2[i] = q.argmax()
        ch = c2
    # mirrored limbs use the left side's UVs
    left = {}
    for i in range(len(F)):
        if side[i] > 0: left[tuple(sorted(F[i]))] = i
    MUV = UV.copy(); vm = M
    for i in np.where((side < 0) & np.isin(ch, [2, 3, 4, 5]))[0]:
        g = vm[F[i]]; j = left.get(tuple(sorted(g)))
        if j is None:                                                                                      # quad split the other way: find the left triangles' UVs by vertex
            MUV[i] = [np.nan] * 2; continue
        for k in range(3): MUV[i, k] = UV[j][list(F[j]).index(g[k])]
    bad = np.where(np.isnan(MUV).any((1, 2)))[0]
    if len(bad):
        lk = {}
        for j in np.where(side > 0)[0]:
            for k in range(3): lk.setdefault((F[j, k], ch[j]), []).append(UV[j, k])
        for i in bad:
            for k in range(3): o = lk[(vm[F[i, k]], ch[i])]; r = np.array(o); MUV[i, k] = r[np.argmin(np.abs(r - np.nanmean(MUV[i], 0) if not np.isnan(MUV[i]).all() else r * 0).sum(1))]
    return dict(F=F, UV=UV, MUV=MUV, ch=ch, keep=keep, side=side, src=src)


def head_warp(uv):
    """give the face more room: shrink the scalp and the back of the head smoothly"""
    x, y = uv[..., 0] - .868, uv[..., 1] - .4836
    f = lambda t, a, k: np.where(t > a, a + (t - a) * k + (1 - k) * .03 * (1 - np.exp(-np.maximum(t - a, 0) / .03)), t)
    return np.stack([-f(-x, .055, .42), np.sign(y) * f(np.abs(y), .125, .50)], -1)


# texels per metre at a 1024 atlas
DENS = {'mouth': 500, 'head': 2050, 'torso': 950, 'arm': 1350, 'hand': 2150, 'leg': 640, 'foot': 820}


def part(r, hidden, dens=None):
    """skin Part of person r without the faces flagged by hidden(vertices) -> bool per base vertex; two rings are kept under the cloth"""
    t = topology(); h = hidden(r['v'][:13380]); F = t['F']; hf = h[F].all(1) | ~t['keep']; D = {**DENS, **(dens or {})}
    p = geom.Part('skin', r['v'][:13380], F, t['UV'], mh.weights()[:13380], t['ch'], N=geom.normals(r['v'][:13380], F)); p.base = np.arange(13380)
    k = ~hf; q = p.keep(k); q.base = q.kept; q.muv = t['MUV'][k]; q.side = t['side'][k]
    A = q.muv.copy(); names = {v: n for n, v in CH.items()}
    for c in np.unique(q.reg):
        s = q.reg == c; u = head_warp(A[s]) if c == CH['head'] else A[s]
        e = lambda a: np.abs(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); face = s.copy()
        x = q.P[q.F[s]]; area = np.linalg.norm(np.cross(x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]), axis=1); ua = np.abs((u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 2, 0] - u[:, 0, 0]) * (u[:, 1, 1] - u[:, 0, 1]))
        if c == CH['head']: w = (x.mean(1)[:, 2] > r['v'][mh.vgroups()['joint-l-eye']].mean(0)[2] - .02)                # density is set by the face
        else: w = np.ones(len(area), bool)
        A[s] = u * D[names[c]] * np.sqrt(area[w].sum() / ua[w].sum())
    q.charts = A; return q


def brow_layer(r, asset, P, N):
    """alpha and strand brightness of a MakeHuman eyebrow card projected on skin points"""
    a = mh.asset(asset); H = np.zeros((len(a.refs), len(NAMES))); H[:, NAMES.index('head')] = 1; v = people.repose(r, a.fit(r['natural'] * 10) * .1, H); F, T, _ = geom.triangulate(a.obj.f, a.obj.ft, v); q = geom.Part('brow', v, F, a.obj.vt[T], H); tr = geom.bvh([q]); im = tex(a.material()['diffuse'], 'RGBA')
    al, lum = np.zeros(len(P)), np.zeros(len(P))
    for i in range(len(P)):
        c, n, f, d = tr.ray_cast(P[i] - N[i] * .004, N[i], .02)
        if f is None: continue
        t = q.P[q.F[f]]; e0, e1, e2 = t[1] - t[0], t[2] - t[0], np.array(c) - t[0]; d00, d01, d11, d20, d21 = e0 @ e0, e0 @ e1, e1 @ e1, e2 @ e0, e2 @ e1; k = d00 * d11 - d01 * d01; b1, b2 = (d11 * d20 - d01 * d21) / k, (d00 * d21 - d01 * d20) / k
        s = sample(im, (q.UV[f][0] * (1 - b1 - b2) + q.UV[f][1] * b1 + q.UV[f][2] * b2)[None])[0]; al[i], lum[i] = s[3], s[:3].mean()
    return al, lum


def hair_layer(parts, P, N, dist=.03):
    """how much each skin point is covered by hair cards just above it"""
    if not parts: return np.zeros(len(P))
    q = geom.merge(parts); tr = geom.bvh([q]); im = parts[0].alpha; al = np.zeros(len(P))
    for i in range(len(P)):
        o = P[i] - N[i] * .002
        for _ in range(4):
            c, n, f, d = tr.ray_cast(o, N[i], dist)
            if f is None: break
            t = q.P[q.F[f]]; e0, e1, e2 = t[1] - t[0], t[2] - t[0], np.array(c) - t[0]; d00, d01, d11, d20, d21 = e0 @ e0, e0 @ e1, e1 @ e1, e2 @ e0, e2 @ e1; k = d00 * d11 - d01 * d01 + 1e-20; b1, b2 = (d11 * d20 - d01 * d21) / k, (d00 * d21 - d01 * d20) / k
            a = sample(im, (q.UV[f][0] * (1 - b1 - b2) + q.UV[f][1] * b1 + q.UV[f][2] * b2)[None])[0, 0]; al[i] = 1 - (1 - al[i]) * (1 - a); o = np.array(c) + N[i] * 1e-4
            if al[i] > .97: break
    return al


@functools.lru_cache(4)
def beard_masks():
    """(smooth density 0..1, hair detail) of the painted beard in the CC0 'old slavic' skin"""
    a, b = tex(SK['beard']).mean(-1), tex(SK['mo']).mean(-1); f = lambda x: ndimage.gaussian_filter(x, 9); r = f(b) / f(b)[1300:1900, 300:1100].mean() - f(a) / f(a)[1300:1900, 300:1100].mean()
    H, Wd = r.shape; yy, xx = np.mgrid[0:H, 0:Wd]; u, v = xx / Wd, 1 - yy / H; m = smoothstep(.06, .22, r) * (u > .80) * (np.abs(v - .4836) < .17)
    hp = a - ndimage.gaussian_filter(a, 4); return ndimage.gaussian_filter(m.astype(np.float32), 5), hp / hp[(m > .8)].std()


@functools.lru_cache(12)
def highpass(path, s1, s2):
    """band-passed log luminance, used as a height map for creases and pores"""
    l = np.log(srgb2lin(tex(path)).mean(-1) + .02); return ndimage.gaussian_filter(l, s1) - ndimage.gaussian_filter(l, s2)


@functools.lru_cache(8)
def lowlog(path):
    return np.stack([ndimage.gaussian_filter(np.log(srgb2lin(tex(path)[..., k]) + .004), 9) for k in range(3)], -1)


def shade(r, cfg, ctx):
    """ctx: P, N (texel positions / normals), uv (source UV), reg, base (head-local coords helper). Returns linear colour, roughness, height gradient source"""
    P, N, uv, reg = ctx['P'], ctx['N'], ctx['uv'], ctx['reg']; G = mh.vgroups(); nz = Noise(cfg.get('seed', 1), 48)
    el = r['v'][G['joint-l-eye']].mean(0); mouth = np.array([0, r['v'][G['joint-mouth']].mean(0)[1], 0]); X = P - [0, el[1], el[2]]                                 # face-local metres
    # blended photographic base, normalised to the wanted skin tone
    src = 0; tw = sum(w for _, w in cfg['skins'])
    up = smoothstep(-.16, -.085, X[:, 1])[:, None] * (reg <= 1)[:, None]                                          # chest tone at the collar -> face tone at the jaw, continuous over the chart seam
    for k, w in cfg['skins']: im = np.log(srgb2lin(tex(SK[k])) + .004); m = np.median(im[1300:1420, 420:780].reshape(-1, 3), 0); f = np.median(sample(im, np.stack([np.full(400, .885), np.linspace(.38, .42, 400)], -1)), 0); src = src + (sample(im, uv) - (m * (1 - up) + f * up)) * w / tw
    if 'sd' in ctx:                                                                                        # the photographs have shaved scalp hair in front of our hairline: even it out
        w_ = cfg.get('temple', .85) * smoothstep(-.060, -.012, ctx['sd']) * (ctx['sd'] < .004) * (reg == CH['head']) * smoothstep(.030, .042, np.maximum(X[:, 1], np.abs(X[:, 0]) - .022)); lo = 0
        for k, w in cfg['skins']: im = lowlog(SK[k]); f = np.median(sample(im, np.stack([np.full(400, .885), np.linspace(.38, .42, 400)], -1)), 0); lo = lo + (sample(im, uv) - f) * w / tw
        src = src - np.minimum(lo, 0) * w_[:, None]
    tint = np.log(srgb2lin(np.array(cfg['tone']) / 255)); lum = src.mean(-1, keepdims=True); src = lum * cfg.get('contrast', 1.) + (src - lum) * cfg.get('chroma', .8); src = np.clip(src, -2.2, .75); c = np.exp(tint + src)
    J = r['J']; ax = geom.unit(J['hand_l'] - J['lowerarm_l']); wh = smoothstep(-.075, .020, (P - J['hand_l']) @ ax) * np.isin(reg, [CH['arm'], CH['hand']]); wf = smoothstep(.20, .075, P[:, 1]) * np.isin(reg, [CH['leg'], CH['foot']])             # soft transitions at wrist and ankle
    for k, w in (('hand', wh), ('foot', wf)):
        if k in cfg.get('part_tone', {}): c = c * (1 + w[:, None] * (np.array(cfg['part_tone'][k]) - 1))
    head = reg == CH['head']; hand = reg == CH['hand']; foot = reg == CH['foot']; arm = reg == CH['arm']; leg = reg == CH['leg']
    big, mid, fine = nz(P, 9, 3), nz(P, 45, 3), nz(P, 420, 2)
    c *= np.exp((big - .5)[:, None] * [.10, .16, .20]) * np.exp((mid - .5)[:, None] * [.10, .15, .18]) * np.exp((fine - .5)[:, None] * [.10, .13, .15])                   # blotches, mottling, pores
    # sun: tops of nose, cheeks, forehead, shoulders and forearms redder and darker
    sun = smoothstep(-.2, .9, N[:, 1] * .7 + N[:, 2] * .35) * np.where(leg | foot, .4, 1.); c *= np.exp(-sun[:, None] * np.array(cfg.get('sun', (.10, .22, .26))))
    red = np.exp(-((X[:, 0] / .016) ** 2 + ((X[:, 1] + .038) / .022) ** 2)) * (X[:, 2] > .01) + .7 * np.exp(-(((np.abs(X[:, 0]) - .042) / .022) ** 2 + ((X[:, 1] + .036) / .022) ** 2)) * (X[:, 2] > -.03); red = red * head
    c *= np.exp(-red[:, None] * np.array(cfg.get('flush', (.02, .16, .13))))
    # freckles / sun spots
    fr = cfg.get('freckles', 0)
    if fr:
        s = nz(P + 3.1, 330, 1) * .6 + nz(P + 9.7, 520, 1) * .4; d = smoothstep(.70, .80, s) * (.35 + .65 * nz(P, 30)) * np.where(head, smoothstep(-.09, -.02, X[:, 1]) * (X[:, 2] > -.06), np.where(arm | hand, .8, .45)); c *= np.exp(-d[:, None] * np.array([.45, .75, .85]) * fr)
    sp = cfg.get('spots', 0)
    if sp: d = smoothstep(.74, .80, nz(P + 1.7, 95, 2)) * (head * (X[:, 1] > 0) + hand + arm); c *= np.exp(-d[:, None] * np.array([.30, .50, .62]) * sp)
    rough = np.full(len(P), .56); rough += (mid - .5) * .12 + (fine - .5) * .10
    oily = np.exp(-((X[:, 0] / .020) ** 2 + ((X[:, 1] + .02) / .045) ** 2)) * (X[:, 2] > 0) + .7 * np.exp(-((X[:, 0] / .045) ** 2 + ((X[:, 1] - .042) / .020) ** 2)); rough -= .11 * oily * head; rough = rough + .05 * wh + .10 * wf
    # height map for the normal: creases and pores from the photographs plus procedural pores
    hgt = 0
    for k, w in cfg['skins']: hgt = hgt + (sample(highpass(SK[k], .8, 7)[..., None], uv)[:, 0] * cfg.get('crease', .0011) + sample(highpass(SK[k], .0, 1.6)[..., None], uv)[:, 0] * .00035) * w / tw
    hgt = np.clip(hgt, -.0011, .0006); hgt = hgt + (nz(P, 900, 1) - .5) * np.where(head, .00012, .00016) + (nz(P, 300, 2) - .5) * np.where(foot | leg, .0003, .00016)
    # lips
    lip = np.exp(-(np.abs(X[:, 0] / .025) ** 3 + np.abs((P[:, 1] - cfg['lip_y'](r)) / .0088) ** 3)) * (X[:, 2] > .0) * head if 'lip_y' in cfg else 0
    lp = cfg.get('lips')
    if lp is not None: c = c * (1 - .45 * lip[:, None]) + np.exp(np.log(srgb2lin(np.array(lp) / 255)) + src * .8) * .45 * lip[:, None]; rough -= .14 * lip
    # stubble or beard shadow
    b = cfg.get('beard')
    if b:
        m, hp = beard_masks(); d = sample(m[..., None], uv)[:, 0]; g = nz(P + 5.5, 1250, 1) * .55 + nz(P + 1.1, 800, 1) * .45; h = np.clip((g - .5) * 3.2, -1, 1); k = np.clip(d ** 1.3 * b['amount'] * (1 + b.get('grain', .5) * h), 0, .96) * head
        c = c * (1 - k[:, None]) + srgb2lin(np.array(b['color']) / 255) * k[:, None]; rough = rough * (1 - k) + .72 * k; hgt = hgt + h * .00010 * d
    # scalp shade under the hair and painted eyebrows
    if 'scalp' in ctx: a = np.clip(ctx['scalp'], 0, 1)[:, None] * cfg.get('scalp', .85); c = c * (1 - a) + srgb2lin(np.array(cfg['hair']) / 255) * (.55 + .5 * nz(P, 700, 1)[:, None]) * a; rough = rough * (1 - a[:, 0]) + .8 * a[:, 0]
    if 'brow' in ctx:
        al, lu = ctx['brow']; al = np.clip(al * cfg.get('brow_gain', 1.15), 0, .96)[:, None]; c = c * (1 - al) + srgb2lin(np.array(cfg['brow_color']) / 255) * (.75 + lu[:, None]) * al; rough = rough * (1 - al[:, 0]) + .65 * al[:, 0]; hgt = hgt + al[:, 0] * .0004
    # eyelid edge: darker wet line where the lashes grow
    if 'lid' in ctx: k = ctx['lid'][:, None]; c = c * (1 - k * np.array([.55, .62, .62]) * cfg.get('lid', 1.)); rough = rough * (1 - k[:, 0]) + .35 * k[:, 0]
    # dirt and dryness on feet and knees
    gr = cfg.get('grime', .0)
    if gr: d = smoothstep(.10, .0, P[:, 1]) * (.45 + .55 * mid) + .5 * smoothstep(.55, .75, nz(P, 60, 3)) * (foot | leg) * smoothstep(.5, .05, P[:, 1]); c = c * (1 - gr * d[:, None]) + srgb2lin(np.array([150, 126, 96]) / 255) * gr * d[:, None]
    mo = reg == CH['mouth']; c = np.where(mo[:, None], np.array([.045, .014, .012]), c); rough = np.where(mo, .6, rough)
    return np.clip(c, .001, .9), np.clip(rough, .28, .95), hgt
