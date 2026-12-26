"""Diving gear, modelled here: oval mask with strap and snorkel, full-foot fins. Geometry is stored in the space of the bone in the
node name (head, foot_l, foot_r), so `bone.add(node)` is all that is needed. Fitted to player A, checked on player B."""
import os, sys
import numpy as np
from PIL import Image
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter1d
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))                                                # runs in isolated mode (python -I): the inputs are downloads
import mh, people, geom, glb, hair, wear, sim
from people import NAMES, EYE
from geom import Part, unit
from atlas import smoothstep, Noise, srgb2lin
from build import Group, bake, simplify, log

col = wear.col
W1 = lambda n, b: np.tile((np.array(NAMES) == b).astype(float), (n, 1))


def lathe(name, rings, bone, closed=True, uv=None):
    """skin a list of closed rings (k, m, 3) into a surface with smooth normals; uv in metres"""
    R = np.array(rings); k, m = R.shape[:2]; V = R.reshape(-1, 3); F, UV = [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(np.concatenate([R[k // 2], R[k // 2][:1]]), axis=0), axis=1))]); D = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(R, axis=0), axis=2).mean(1))])
    for j in range(k - 1):
        for i in range(m if closed else m - 1):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; ix = [(a % m) + b * m for a, b in q]; u = [(L[a], D[b]) for a, b in q]; F += [[ix[0], ix[1], ix[2]], [ix[0], ix[2], ix[3]]]; UV += [[u[0], u[1], u[2]], [u[0], u[2], u[3]]]
    return Part(name, V, F, UV, W1(len(V), bone))


def outward(p, c):
    """make faces point away from c (point or per-vertex centres)"""
    if ((p.nrm() * (p.P - c)).sum(1)).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    return p


def tube(name, way, rad, bone, n=34, seg=10, caps=True):
    way = np.array(way, float); tck, _ = splprep(way.T, s=0, k=3); P = np.array(splev(np.linspace(0, 1, n), tck)).T; T = unit(np.gradient(P, axis=0)); up = np.array([0, 0, 1.]); R = []; c = []
    for i in range(n):
        s = unit(np.cross(T[i], up)) if abs(T[i] @ up) < .95 else np.array([1., 0, 0]); u = np.cross(s, T[i]); a = np.arange(seg) / seg * 2 * np.pi; r = rad(i / (n - 1)) if callable(rad) else rad; R.append(P[i] + (np.cos(a)[:, None] * s + np.sin(a)[:, None] * u) * r); c.append(np.tile(P[i], (seg, 1)))
    if caps: R = [R[0] * .0 + P[0] - T[0] * .0002 + (R[0] - P[0]) * .82, *R, P[-1] + (R[-1] - P[-1]) * .82, P[-1] - T[-1] * .010 + (R[-1] - P[-1]) * .80, P[-1] - T[-1] * .012 + (R[-1] - P[-1]) * .02]; c = [c[0]] + c + [c[-1]] * 3
    p = lathe(name, R, bone); mid = np.concatenate(c); k = slice(seg * 4, seg * (n - 2)); 
    if ((p.nrm()[k] * (p.P[k] - mid[k])).sum(1)).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    p.attr = dict(run=np.repeat(np.concatenate([[0], np.linspace(0, 1, n), [1, 1, 1]]) if caps else np.linspace(0, 1, n), seg)); return p


def rubber(tone, rough=.62, seed=0, wear_=.5, salt=.4, tone2=None, attr=None):
    nz = Noise(seed + 5, 48)

    def f(ctx):
        P = ctx['P']; a, b, c = nz(P, 22, 3), nz(P, 95, 3), nz(P, 700, 2); k = col(*tone)[None] * np.ones((len(P), 1))
        if tone2 is not None: m = ctx[attr][:, None]; k = k * (1 - m) + col(*tone2) * m
        k = k * np.exp((b - .5) * .35 + (c - .5) * .15)[:, None]; w = smoothstep(.58, .78, b) * wear_ * .4; k = k * (1 - w[:, None]) + (k * 1.7 + .025) * w[:, None]; s = smoothstep(.55, .75, a) * smoothstep(.45, .65, b) * salt * .35; k = k * (1 - s[:, None]) + .42 * s[:, None]
        return dict(color=np.clip(k, .004, .9), rough=np.clip(rough + (b - .5) * .25 + s * .4, .2, 1), hgt=(c - .5) * .00012 + (b - .5) * .0002)
    return f


def steel(seed=0):
    nz = Noise(seed + 5, 48)

    def f(ctx):
        P = ctx['P']; b, c = nz(P, 60, 3), nz(P * [1, 1, .1], 900, 2); r = smoothstep(.62, .80, nz(P + 2, 45, 3)); k = np.array([.56, .55, .52]) * np.exp((b - .5) * .3 + (c - .5) * .25)[:, None]; k = k * (1 - r[:, None] * .8) + col(112, 78, 52) * r[:, None] * .8
        return dict(color=k, rough=np.clip(.30 + (b - .5) * .3 + (c - .5) * .2 + r * .45, .15, 1), metal=1 - r * .9, hgt=(c - .5) * .00006 + r * .0001)
    return f


def mask(r):
    """all points relative to the eye centre while building, shifted into head space at the end"""
    v = r['v'][:13380]; e = r['J']['head'] + EYE; body = sim.body_part(r, True); face = geom.bvh([body]); m = 56; th = np.arange(m) / m * 2 * np.pi; ct, st = np.cos(th), np.sin(th); sup = lambda c, n: np.sign(c) * np.abs(c) ** (2 / n); C0 = np.array([0, -.010, 0]); LENS = .061
    ell = lambda a, b, n=2.6: np.stack([sup(ct, n) * a, sup(st, n) * b * np.where(st < 0, 1.04, 1.), np.zeros(m)], 1) + C0

    def on_face(q, off):                                                                                   # project (x, y) straight back to the face
        o = []
        for x, y, _ in q: h = face.ray_cast(e + [x, y, .15], (0, 0, -1), .4); o.append(h[0][2] - e[2] + off if h[0] is not None else -.03)
        z = gaussian_filter1d(np.array(o), 1.6, mode='wrap'); return np.stack([q[:, 0], q[:, 1], z], 1)
    z = lambda q, h: q + [0, 0, h]; a, b = .0755, .0515
    rim = outward(lathe('rim', [z(ell(a - .0045, b - .0045), LENS - .001), z(ell(a - .0040, b - .0040), LENS + .0022), z(ell(a - .0008, b - .0008), LENS + .0028), z(ell(a + .0012, b + .0012), LENS + .0012), z(ell(a + .0014, b + .0014), LENS - .0085), z(ell(a - .001, b - .001), LENS - .0095)], 'head'), C0 + [0, 0, LENS - .02]); rim.shader = steel(1)
    s1, s2, s3 = on_face(ell(a + .0015, b + .002, 2.3), .008), on_face(ell(a + .0025, b + .006, 2.2), .0012), on_face(ell(a - .008, b - .004, 2.2), .0004)
    body_ = outward(lathe('skirt', [z(ell(a - .003, b - .003), LENS - .004), z(ell(a - .0002, b - .0002), LENS - .0078), z(ell(a + .0022, b + .0022), LENS - .0100), z(ell(a - .0020, b - .0020), LENS - .0140), s1 * [.98, .98, .5] + z(ell(a - .003, b - .001), LENS - .018) * [0, 0, .5], s1, s2 + [0, 0, .0022], s2, s3], 'head'), C0 + [0, 0, .02]); body_.shader = rubber((36, 38, 38), .60, 2)
    g = ell(a - .0040, b - .0040); lens = Part('lens', np.concatenate([[C0 + [0, 0, LENS + .0012]], z(g * [.55, .55, 1] + C0 * [.45, .45, 0], LENS + .0011), z(g, LENS + .0006)]), [[0, 1 + i, 1 + (i + 1) % m] for i in range(m)] + [q for i in range(m) for q in ([1 + i, 1 + m + i, 1 + m + (i + 1) % m], [1 + i, 1 + m + (i + 1) % m, 1 + (i + 1) % m])], np.zeros((3 * m, 3, 2)), W1(2 * m + 1, 'head')); lens = outward(lens, C0)
    # strap: around the back of the head, over the hair
    from config import CONFIG
    H = np.concatenate([v[mh.weights()[:13380][:, NAMES.index('head')] > .8]] + [p.P for p in CONFIG['char_player_a']['hairparts'](r) if p.name == 'shell']) - e; from scipy.spatial import ConvexHull
    q = H[np.abs(H[:, 1] - (.012 - .10 * H[:, 2])) < .010]; q = q[np.abs(q[:, 0]) < .083]; h = ConvexHull(q[:, [0, 2]]); c = q[h.vertices]; ang = np.arctan2(c[:, 0], -c[:, 2] - .06); sel = np.abs(ang) < np.radians(118); c = c[sel][np.argsort(ang[sel])]; back = c + unit((c - [0, 0, -.06]) * [1, 0, 1]) * .0035; back[:, 1] = .012 - .10 * back[:, 2]; buck = np.array([[-.0800, -.006, .030], [.0800, -.006, .030]]); way = np.concatenate([[buck[0]], back[(back[:, 2] < .0)], [buck[1]]]); keep = [0]
    for i in range(1, len(way)):
        if np.linalg.norm(way[i] - way[keep[-1]]) > .018: keep.append(i)
    way = way[keep]; way[-1] = buck[1]; tck, _ = splprep(way.T, s=2e-5, k=3); n = 40; P = np.array(splev(np.linspace(0, 1, n), tck)).T; T = unit(np.gradient(P, axis=0)); O = unit((P - [0, 0, -.05]) * [1, 0, 1]); U = unit(np.cross(T, O)); U *= np.sign(U[:, 1:2]); wd = .0105 + .0085 * np.exp(-((np.linspace(-1, 1, n)) / .28) ** 2); rings = [P - U * wd[:, None], P - U * wd[:, None] * .94 + O * .0026, P + O * .0032, P + U * wd[:, None] * .94 + O * .0026, P + U * wd[:, None]]; strap = lathe('strap', rings, 'head', closed=False); strap = outward(strap, np.tile(P - O * .02, (5, 1))); strap.shader = rubber((34, 36, 37), .66, 3, salt=.6)
    # buckles
    def box(name, c, s, sh): x = np.array([[i, j, k] for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)], float) * s + c; f = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; V = np.concatenate([x[q] for q in f]); F = [t for i in range(6) for t in ([4 * i, 4 * i + 1, 4 * i + 2], [4 * i, 4 * i + 2, 4 * i + 3])]; u = np.array([[0, 0], [1, 0], [1, 1], [0, 1]]) * .02; p = Part(name, V, F, [[u[a] for a in t] for i in range(6) for t in ((0, 1, 2), (0, 2, 3))], W1(24, 'head')); p = outward(p, c); p.shader = sh; return p
    bk = [box('buckle', np.array([s * .0805, -.006, .034]), np.array([.0036, .0135, .0085]), steel(4)) for s in (-1, 1)]
    # snorkel on the left side, mouthpiece at the lips
    lz = r['v'][people.lip_ring()].mean(0) - e; L = np.array([0, lz[1], 0]); f0 = face.ray_cast(e + [0, lz[1], .15], (0, 0, -1), .4)[0][2] - e[2]
    sn = tube('snorkel', [[.0, lz[1] - .001, f0 + .012], [.012, lz[1] - .003, f0 + .027], [.036, lz[1] - .006, f0 + .030], [.062, lz[1] - .002, f0 + .012], [.083, -.052, -.004], [.0935, -.012, -.014], [.0965, .045, -.022], [.096, .115, -.036], [.092, .185, -.055], [.086, .250, -.076]], lambda t: .0102 if t > .16 else .0085 + .0017 * t / .16, 'head', n=36, seg=12); sn.attr['tape'] = smoothstep(.875, .885, sn.attr['run']) * smoothstep(.985, .98, sn.attr['run']); sn.shader = rubber((44, 47, 48), .42, 5, tone2=(206, 96, 44), attr='tape', salt=.5)
    mp = [L + [0, 0, f0 + z_] + np.stack([sup(ct[::4], 2.6) * a_, sup(st[::4], 2.2) * b_, -np.abs(ct[::4]) ** 2 * .010 * (a_ / .027)], 1) for a_, b_, z_ in ((.006, .005, .0145), (.012, .0075, .0110), (.0255, .0125, .0065), (.0270, .0130, .0035), (.0240, .0110, .0010), (.004, .003, .0005))]; mo = outward(lathe('mouthpiece', mp, 'head'), L + [0, 0, f0 + .004]); mo.shader = rubber((40, 42, 42), .6, 6)
    a0 = np.arange(14) / 14 * 2 * np.pi; cc = np.array([.0945, -.004, -.015]); keepr = [cc + np.stack([np.cos(a0) * (rr), np.full(14, yy), np.sin(a0) * rr], 1) for rr, yy in ((.0104, -.007), (.0126, -.0065), (.0130, 0), (.0126, .0065), (.0104, .007))]; kr = outward(lathe('keeper', keepr, 'head'), cc); kr.shader = rubber((30, 32, 33), .6, 7)
    parts = [rim, body_, strap, sn, mo, kr] + bk
    for p in parts + [lens]: p.P = p.P + EYE; p.N = None
    # the buckles need flat faces: vertices are already split per side
    return parts, lens


def fin(r):
    """left fin in foot_l space (Y up, Z to the toes, sole 6 mm under the foot)"""
    C = people.canonical()['rest']; J = r['J']; W = mh.weights()[:13380]; f = r['v'][:13380][(W[:, NAMES.index('foot_l')] + W[:, NAMES.index('ball_l')]) > .75]; f = (f - J['foot_l']) @ C['foot_l']; zs = np.linspace(f[:, 2].min() - .004, f[:, 2].max() + .006, 24); m = 28; th = np.arange(m) / m * 2 * np.pi; lo, hi, top = [], [], []
    for z in zs: q = f[np.abs(f[:, 2] - np.clip(z, f[:, 2].min() + .010, f[:, 2].max() - .010)) < .010]; lo.append(q[:, 0].min()); hi.append(q[:, 0].max()); top.append(min(q[:, 1].max(), .012))
    lo, hi, top = (gaussian_filter1d(np.array(x), 1.3, mode='nearest') for x in (lo, hi, top)); top = np.minimum(top, .010) + .0045 + .0035 * smoothstep(.06, .12, zs); rings = []; n = len(zs); u = np.linspace(0, 1, n); cap = np.sqrt(np.clip(1 - np.clip((.09 - u) / .09, 0, 1) ** 2, 0, 1)) * np.sqrt(np.clip(1 - np.clip((u - .93) / .075, 0, 1) ** 2, 0, 1)); bot = -.0862
    for i in range(n):
        c, h = (lo[i] + hi[i]) / 2, (hi[i] - lo[i]) / 2 + .0055; k = max(cap[i], .05); yt = top[i] + .0050; ym = bot + (yt - bot) * .42; s = np.sin(th); cc = np.cos(th); x = c + np.sign(cc) * np.abs(cc) ** .8 * h * (.55 + .45 * k); y = ym + np.where(s > 0, np.abs(s) ** .85 * (yt - ym) * (k ** .5), -np.abs(s) ** .42 * (ym - bot) * (k ** .35)); rings.append(np.stack([x, y, np.full(m, zs[i])], 1))
    p = lathe('pocket', rings, 'foot_l'); ctr = np.repeat(np.array([[(lo[i] + hi[i]) / 2, -.045, zs[i]] for i in range(n)]), m, 0); p = outward(p, ctr); op = lambda P: np.where(P[:, 2] < .075, P[:, 1] - np.interp(P[:, 2], [-.08, -.055, -.01, .035, .055, .075], [-.012, -.020, -.030, -.020, .000, .060]), -1.); p = p.clip(op(p.P)); l = max(geom.loops(p.F), key=len); lip = geom.band('lip', p.P[l], p.W[l], np.array([0, 1., 0]), [(-.004, -.0022), (.0018, -.0020), (.0030, .0004), (.0018, .0026), (-.0045, .0030), (-.0062, .0006)], n=44)
    # blade: a ribbed plate with side rails that grows out of the front of the pocket
    nu, nv = 29, 20; U = np.linspace(-1, 1, nu); Zs = np.linspace(.085, .545, nv); half = np.interp(Zs, [.085, .16, .24, .40, .50, .545], [.046, .060, .078, .098, .106, .103]); half = gaussian_filter1d(half, 1.0, mode='nearest'); cx = np.interp(Zs, [.085, .22, .545], [(lo[14] + hi[14]) / 2, .008, .012]); yc = np.interp(Zs, [.085, .20, .36, .545], [-.068, -.0665, -.0685, -.0735]); T, B = np.zeros((nv, nu, 3)), np.zeros((nv, nu, 3)); g = lambda x, c, w: np.exp(-((x - c) / w) ** 2)
    for j in range(nv):
        fade = np.interp(Zs[j], [.085, .20, .44, .545], [1., 1., .75, .25]); end = np.interp(Zs[j], [.0, .50, .545], [0, 0, 1.]); rib = .0060 * (g(np.abs(U), .955, .050)) * fade + .0032 * (g(np.abs(U), .36, .055)) * fade * smoothstep(.17, .24, Zs[j]); th_ = .0021 + .0016 * fade; zz = Zs[j] - end * (.016 * (1 - U ** 2) + .014 * np.abs(U) ** 10); x = cx[j] + U * half[j]
        T[j] = np.stack([x, yc[j] + th_ + rib, zz], 1); B[j] = np.stack([x, yc[j] - th_ - rib * .75, zz], 1)
    V = np.concatenate([T.reshape(-1, 3), B.reshape(-1, 3)]); F, UV = [], []; k = nu * nv; ix = lambda j, i, s: j * nu + i + s * k
    for s in (0, 1):
        for j in range(nv - 1):
            for i in range(nu - 1): q = [ix(j, i, s), ix(j, i + 1, s), ix(j + 1, i + 1, s), ix(j + 1, i, s)]; q = q[::-1] if s == 0 else q; F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    edge = [(0, i) for i in range(nu)] + [(j, nu - 1) for j in range(1, nv)] + [(nv - 1, i) for i in range(nu - 2, -1, -1)] + [(j, 0) for j in range(nv - 2, 0, -1)]
    for a, b in zip(edge, edge[1:] + edge[:1]): q = [ix(*a, 0), ix(*b, 0), ix(*b, 1), ix(*a, 1)]; F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    F = np.array(F); UV = np.zeros((len(F), 3, 2)); m2 = 2 * (nu - 1) * (nv - 1); UV[:m2] = V[F[:m2]][..., [0, 2]]; UV[m2:2 * m2] = V[F[m2:2 * m2]][..., [0, 2]] + [.5, 0]; e = V[F[2 * m2:]]; UV[2 * m2:] = np.stack([np.arctan2(e[..., 0], e[..., 2] - .3) * .2 + 2, e[..., 1]], -1)
    bl = Part('blade', V, F, UV, W1(len(V), 'foot_l')); bl.N = None; nn = geom.normals(V, F)
    if nn[: k, 1].mean() < 0: bl.F = bl.F[:, ::-1]; bl.UV = bl.UV[:, ::-1]
    bl.N = geom.normals(V, bl.F); a = np.abs(np.tile(np.tile(U, nv), 2)); z = V[:, 2]; bl.attr = dict(panel=smoothstep(.90, .84, a) * smoothstep(.215, .235, z)); p.shader = rubber((37, 39, 40), .62, 11, salt=.5); lip.shader = rubber((37, 39, 40), .58, 12); bl.shader = rubber((40, 42, 43), .55, 13, tone2=(62, 104, 98), attr='panel', salt=.7); return [p, lip, bl]


def export(out):
    r = people.person('char_player_a'); mp, lens = mask(r); fp = fin(r); parts = mp + fp
    # atlas space: pull the pieces apart so occlusion between mask and fin is not mixed
    for p in fp: p.P = p.P + [0, -2., 0]
    g = Group('gear', parts, 512, 900., margin=3); cfg = dict(ao_dist=.06, bump=1., ao_color=.35, seed=9, tris={'gear': [4700, 1500]}); simplify([g], r, cfg); c, n, o = bake(g, r, cfg, geom.bvh(parts), False, None)
    G = glb.Glb(); m = G.material('gear', color=G.image(c, name='gear_color'), normal=G.image(n, name='gear_normal'), orm=G.image(o, name='gear_orm'), double=True); gl = G.material('gear_glass', rgba=(.62, .80, .82, .16), rough=.04, alpha='BLEND'); vo = np.cumsum([0] + [len(p.P) for p in parts]); own = np.searchsorted(vo, g.vi, 'right') - 1; k = len(mp); info = {}

    def prim(sel, tf=None, flip=False):
        F = g.lods[0][sel[own[g.lods[0][:, 0]]]]; u, inv = np.unique(F, return_inverse=True); inv = inv.reshape(-1, 3); P, N, U = g.P[g.vi[u]].copy(), g.N[g.vi[u]].copy(), g.vuv[u].copy(); U[:, 1] = 1 - U[:, 1]
        if tf is not None: P, N = tf(P, N)
        if flip: inv = inv[:, ::-1]
        return G.prim(P, N, inv, m, U), len(F)
    a, t = prim(np.arange(len(parts)) < k); lu = np.zeros((len(lens.P), 2)); G.node('gear_mask_head', None, mesh=G.mesh('gear_mask_head', [a, G.prim(lens.P, lens.nrm(), lens.F, gl, lu)])); info['gear_mask_head'] = t + len(lens.F)
    a, t = prim(np.arange(len(parts)) >= k, lambda P, N: (P + [0, 2., 0], N)); G.node('gear_fin_foot_l', None, mesh=G.mesh('gear_fin_foot_l', [a])); C = people.canonical()['rest']; Cl, Cr, X = C['foot_l'], C['foot_r'], np.diag([-1., 1, 1]); M = Cr.T @ X @ Cl                       # left bone space -> mirrored world -> right bone space
    b, t = prim(np.arange(len(parts)) >= k, lambda P, N: ((P + [0, 2., 0]) @ M.T, N @ M.T), True); G.node('gear_fin_foot_r', None, mesh=G.mesh('gear_fin_foot_r', [b])); info['gear_fin_foot_l'] = info['gear_fin_foot_r'] = t; G.save(out); log('gear', info)
    for x, y in (('c', c), ('n', n), ('o', o)): Image.fromarray(y).save(f'{mh.RAW}/renders/gear_{x}.png')


if __name__ == '__main__': os.makedirs(mh.RAW + '/out', exist_ok=True); export(mh.RAW + '/out/gear.glb')
