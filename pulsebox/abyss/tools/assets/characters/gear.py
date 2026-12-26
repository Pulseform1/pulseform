"""Diving gear, modelled here: mask, tank set, fins. One material for everything. The mask is rigid on the head; the sets and the fins are skinned
to the players' skeleton, built in their rest pose: gear_set_a and gear_fins fit diver A, gear_set_b and gear_fins_b fit diver B."""
import functools, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter1d, gaussian_filter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))                                                # runs in isolated mode (python -I): the inputs are downloads
import mh, people, geom, glb, skin, suit, anims
import solid as sd
from people import NAMES, EYE
from geom import Part, unit
from atlas import smoothstep, Noise, srgb2lin, sample
from build import Group, bake, simplify, log, top4

col = suit.col; IX = NAMES.index; KEYS = ('char_player_a', 'char_player_b')
one = lambda b: (np.array(NAMES) == b).astype(float)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
BACK = .62 * one('spine_03') + .38 * one('spine_01')                                                     # the plate is held at the shoulders and at the waist


# ---------------------------------------------------------------- what the divers wear underneath


@functools.lru_cache(None)
def wearer(k):
    """suit surface of a player for fitting: tree, mesh, joints"""
    r = people.person(k); P, N, B0 = suit.shell(r); t = skin.topology(); W = mh.weights()[:13380]; s = t['keep'] & np.isin(t['ch'], [1, 2, 4]); p = Part('suit', P, t['F'][s], t['UV'][s], W, t['ch'][s]); hd = Part('head', B0, t['F'][t['keep'] & np.isin(t['ch'], [0, 6])], t['UV'][t['keep'] & np.isin(t['ch'], [0, 6])], W); return dict(r=r, J=r['J'], suit=p, tree=geom.bvh([p]), head=hd, htree=geom.bvh([hd]), eye=r['J']['head'] + EYE, lip=r['v'][people.lip_ring()].mean(0))


def snap(w, q, off):
    """points on the suit, lifted by off; also the smooth normals and skin weights there"""
    p = w['suit']; c, f, b = suit.on_skin(w['tree'], p.nrm(), p.F, p.P, q, np.zeros(len(q))); n = unit((p.nrm()[p.F[f]] * b[..., None]).sum(1)); return c + n * np.reshape(off, (-1, 1)), n, (p.W[p.F[f]] * b[..., None]).sum(1)


# ---------------------------------------------------------------- materials


def grime(P, seed=0):
    nz = Noise(seed + 5, 48); return nz(P, 24, 3), nz(P, 95, 3), nz(P, 700, 2)


def matte(tone, rough=.62, seed=0, salt=.4, wear=.4, bump=.00012):
    def f(ctx):
        a, b, c = grime(ctx['P'], seed); k = col(*tone)[None] * np.exp((b - .5) * .35 + (c - .5) * .18)[:, None]; w = smoothstep(.58, .78, b)[:, None] * wear * .4; k = k * (1 - w) + (k * 1.7 + .02) * w; s = (smoothstep(.55, .75, a) * smoothstep(.45, .65, b) * salt * .22)[:, None]; k = k * (1 - s) + .30 * s; return dict(color=np.clip(k, .004, .9), rough=np.clip(rough + (b - .5) * .22 + s[:, 0] * .4, .2, 1), hgt=(c - .5) * bump)
    return f


def metal(tone=(.60, .60, .58), rough=.26, seed=0, rust=0.):
    def f(ctx):
        a, b, c = grime(ctx['P'], seed); k = np.array(tone) * np.exp((b - .5) * .25 + (c - .5) * .18)[:, None]; r = smoothstep(.66, .82, b) * rust; k = k * (1 - r[:, None]) + col(104, 72, 48) * r[:, None]; dull = smoothstep(.45, .7, a) * .14; return dict(color=np.clip(k, .01, .9), rough=np.clip(rough + dull + (c - .5) * .16 + r * .4, .12, 1), metal=np.clip(1 - r * .9, 0, 1), hgt=(c - .5) * .00004)
    return f


def mixed(shapes, frame, mats, extra=None):
    """shader of a distance-function part: every texel takes the material of the nearest shape. extra(q, id, out) may paint details; q = local coordinates"""
    o, R = frame

    def f(ctx):
        P = ctx['P']; q = (P - o) @ R; D = np.stack([s(q.astype(np.float32)) for s, _ in shapes]); i = np.array([m for _, m in shapes])[D.argmin(0)]; out = dict(color=np.zeros((len(P), 3)), rough=np.zeros(len(P)), metal=np.zeros(len(P)), hgt=np.zeros(len(P)), ao=np.ones(len(P)))
        for m in np.unique(i):
            s = i == m; r = mats[m](dict(P=P[s], N=ctx['N'][s]))
            for k, v in r.items(): out[k][s] = v
        if extra: extra(q, i, out, ctx['N'] @ R)
        return out
    return f


def webbing(seed=0, tone=(58, 60, 62), wide=.024):
    """woven belt: ribs across, two paler lines near the edges, worn and stitched"""
    def f(ctx):
        P, x, y = ctx['P'], ctx['across'] * wide, ctx['run']; a, b, c = grime(P, seed); rib = np.sin(y / .0021 * 2 * np.pi) * .5 + .5; line = smoothstep(.0011, .0006, np.abs(np.abs(x) - wide * .70)); k = col(*tone)[None] * np.exp((b - .5) * .4 + (c - .5) * .35 + (rib - .5) * .35)[:, None]; k = k * (1 - line[:, None] * .5) + col(128, 124, 112) * (.5 * line)[:, None]; edge = smoothstep(.80, .98, np.abs(ctx['across'])); k = k * (1 + .5 * edge[:, None] * b[:, None]); return dict(color=np.clip(k, .004, .9), rough=np.clip(.84 + (b - .5) * .1, .5, 1), hgt=rib * .00035 + (c - .5) * .0003)
    return f


def chips(P, seed, amount):
    """where paint has come off: ragged spots and scratches"""
    nz = Noise(seed + 15, 48); a = nz(P, 14, 4) * .55 + nz(P, 60, 4) * .45; s = nz(P * [1, .10, 1] + 5.1, 150, 2); return np.clip(smoothstep(.70 - .20 * amount, .735 - .20 * amount, a) + smoothstep(.80, .84, s) * smoothstep(.45, .7, nz(P + 2.2, 9, 2)), 0, 1)


# ---------------------------------------------------------------- building blocks


class Item:
    """one piece: a Part fitted to diver A plus the same mesh fitted to diver B"""
    def __init__(s, p, B=None): s.p, s.B = p, B or (p.P, p.nrm(), p.W)


def place(p, frames, weights, shader_of, lodw=1., ppm=900):
    """put a mesh made in local coordinates on both divers. frames: {k: (origin, axes)}; weights: one row, or {k: rows}"""
    out = []
    for k in KEYS: o, R = frames[k]; w = weights[k] if isinstance(weights, dict) else weights; W = np.tile(w, (len(p.P), 1)) if w.ndim == 1 else w; out.append((o + p.P @ R.T, p.nrm() @ R.T, W))
    q = p.copy(); q.P, q.N, q.W = out[0]; q.attr = getattr(p, 'attr', {}); q.shader = shader_of(frames[KEYS[0]]); q.lodw = lodw
    if hasattr(p, 'iso'): q.iso = p.iso; sd.spread(q, ppm)
    else: q.charts = geom.metric_charts(p, ppm)
    return Item(q, out[1])


def lathe(name, pts, seg=28, r0=0.):
    """turned part about local Y from (radius, height) points; UVs are true lengths"""
    pts = np.array(pts, float); a = np.arange(seg + 1) / seg * 2 * np.pi; k = len(pts); V = np.stack([pts[:, None, 0] * np.sin(a), np.repeat(pts[:, 1:2], seg + 1, 1), pts[:, None, 0] * np.cos(a)], -1).reshape(-1, 3); L = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]); R = pts[:, 0].max(); F, UV = [], []; wrap = np.arange(k * (seg + 1)).reshape(k, seg + 1)
    for j in range(k - 1):
        for i in range(seg):
            q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
            for t in ((0, 1, 2), (0, 2, 3)):
                f = [wrap[q[x][0], q[x][1] % seg] for x in t]
                if len({tuple(np.round(V[m], 6)) for m in f}) < 3: continue
                F.append(f); UV.append([(a[q[x][1]] * R, L[q[x][0]]) for x in t])
    V = V.reshape(k, seg + 1, 3); V[:, seg] = V[:, 0]; V = V.reshape(-1, 3); p = Part(name, V, F, UV, np.tile(one('root'), (len(V), 1))); c = V * [0, 1, 0]; n = p.nrm()
    if ((V - c) * n).sum(1).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    p.attr = dict(run=np.repeat(L, seg + 1)); return p


def tube(name, C, rad, seg=8, W=None, up=(0, 0, 1.)):
    """round hose along the points C"""
    n = len(C); T = unit(np.gradient(C, axis=0)); s = unit(np.cross(T[0], up)); R = []; rad = np.broadcast_to(rad, n)
    for i in range(n): s = unit(s - T[i] * (s @ T[i])); u = np.cross(T[i], s); a = np.arange(seg) / seg * 2 * np.pi; R.append(C[i] + (np.cos(a)[:, None] * s + np.sin(a)[:, None] * u) * rad[i])
    R = np.array(R); V = R.reshape(-1, 3); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); F, UV = [], []; cir = 2 * np.pi * rad.mean() / seg
    for j in range(n - 1):
        for i in range(seg): q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; ix = [a * seg + b % seg for a, b in q]; u = [(b * cir, L[a]) for a, b in q]; F += [[ix[0], ix[1], ix[2]], [ix[0], ix[2], ix[3]]]; UV += [[u[0], u[1], u[2]], [u[0], u[2], u[3]]]
    p = Part(name, V, F, UV, np.repeat(W, seg, 0) if W is not None else np.tile(one('root'), (len(V), 1)))
    if ((p.nrm() * (V - np.repeat(C, seg, 0))).sum(1)).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    p.attr = dict(run=np.repeat(L, seg)); return p


def ribbon(name, C, S, Nn, wide, t, W, dive=.0056):
    """webbing: five points across (edge under the surface, shoulder, crown ...)"""
    X = np.array([-1.0, -.96, 0, .96, 1.0]); H = np.array([-dive, t * .9, t, t * .9, -dive]); n = len(C); m = 5; V = (C[:, None] + S * (X * wide)[None, :, None] + Nn * H[None, :, None]).reshape(-1, 3); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); F, UV = [], []; xs = np.array([-wide - .004, -wide, 0, wide, wide + .004])
    for j in range(n - 1):
        for i in range(m - 1): q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; ix = [a * m + b for a, b in q]; u = [(xs[b], L[a]) for a, b in q]; F += [[ix[0], ix[1], ix[2]], [ix[0], ix[2], ix[3]]]; UV += [[u[0], u[1], u[2]], [u[0], u[2], u[3]]]
    p = Part(name, V, F, UV, W.reshape(-1, W.shape[-1])); nn = p.nrm().reshape(n, m, 3)[:, 2]
    if (nn * Nn[:, 2]).sum(1).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    p.attr = dict(run=np.repeat(L, m), across=np.tile(X, n)); return p


def fit_strap(name, ways, n, wide=.024, t=.0030, lift=.0026, shader=None, lodw=.8, ppm=620, smooth=1.5, over=None, side=1):
    """a strap laid over the suit of both divers along {k: rough points}"""
    out = {}
    for k in KEYS:
        w = wearer(k); C = sd.curve(np.array(ways[k], float), n * 3); c, nn, _ = snap(w, C, 0.); c = gaussian_filter1d(c, smooth * 3, axis=0, mode='nearest'); c = sd.curve(c[::3], n); c, nn, _ = snap(w, c, 0.); nn = unit(gaussian_filter1d(nn, 1.2, axis=0, mode='nearest')); T = unit(np.gradient(c, axis=0)); S = unit(np.cross(T, nn)); X = np.array([-1., -.96, 0, .96, 1.]); q = (c[:, None] + S[:, None] * (X * wide)[None, :, None]).reshape(-1, 3); h, m2, wt = snap(w, q, 0.); d = ((h - q) * np.repeat(nn, 5, 0)).sum(1).reshape(n, 5); d = np.clip(d, -.010, .010); d[:, 2] = np.maximum(d[:, 2], (d[:, 1] + d[:, 3]) / 2 - .001); d = gaussian_filter1d(d, 1., axis=0, mode='nearest'); wt = gaussian_filter1d(wt.reshape(n, 5, -1), 1.5, axis=0, mode='nearest'); wt = wt / wt.sum(-1, keepdims=True); up = lift + .0070 * smoothstep(-.05, .55, nn[:, 1:2]) * (name == 'shoulder'); p = ribbon(name, c, S[:, None].repeat(5, 1), nn[:, None].repeat(5, 1), wide, t, wt); p.P = p.P + np.repeat(nn, 5, 0) * (d + up).reshape(-1, 1); p.N = None; out[k] = p; out[k].line = (c + nn * (d[:, 2:3] + up + t), T, S, nn, wt[:, 2])
    p = out[KEYS[0]]; p.shader = shader or webbing(); p.lodw = lodw; p.charts = geom.metric_charts(p, ppm); q = out[KEYS[1]]; q.F = p.F; it = Item(p, (q.P, q.nrm(), q.W)); it.line = {k: out[k].line for k in KEYS}; return it


def mirrored(it):
    """the right-hand twin, painted from the left one"""
    q = suit.mirrored(it.p); b = Part('b', it.B[0], it.p.F, it.p.UV, it.B[2], N=it.B[1]); b.charts = it.p.charts; qb = suit.mirrored(b); return Item(q, (qb.P, qb.nrm(), qb.W))


# ---------------------------------------------------------------- the tank set


def down(w, x, z): h = w['tree'].ray_cast((x, 1.9, z), (0, 0 - 1., 0), 1.4); return h[0][1]


@functools.lru_cache(None)
def trunk(k): p = wearer(k)['suit']; return geom.bvh([p.keep(np.isin(p.reg, [1, 4]))])


def girth(k, y, deg, off=0.):
    """point on the trunk at height y seen from the direction deg (0 = front, 90 = left side), moved out by off"""
    a = np.radians(deg); J = wearer(k)['J']; d = np.array([np.sin(a), 0, np.cos(a)]); c = np.array([0, y, J['spine_01'][2] + .045]); return np.array(trunk(k).ray_cast(tuple(c + d * .5), tuple(-d), .5)[0]) + d * off


@functools.lru_cache(None)
def back_frame(k):
    """the back plate: origin where it touches the shoulder blades, X left, Y up along it, Z toward the body"""
    w = wearer(k); J = w['J']; y1 = J['clavicle_l'][1] - .115; f = lambda y: min(trunk(k).ray_cast((x, y + d, -.6), (0, 0, 1.), 1.)[0][2] for x in (-.06, -.03, 0, .03, .06) for d in (-.02, 0, .02)); a, b = np.array([0, y1, f(y1) - .005]), np.array([0, y1 - .27, f(y1 - .27) - .006]); Y = unit(a - b); X = np.array([1., 0, 0]); return a, np.stack([X, Y, np.cross(X, Y)], 1)


def in_back(k, q): o, R = back_frame(k); return o + np.asarray(q, float) @ R.T


TR, TL = .0925, .545                                                                                     # tank radius and height of the bare cylinder up to its neck


def tank_frame(k): o, R = back_frame(k); return in_back(k, [0, .112, -(TR + .022)]), R


def text_image(w, h, items, bg=0):
    """items: (text, x, y, size, font path, colour) with x, y the middle; colours 0..255"""
    im = Image.new('L', (w, h), bg); d = ImageDraw.Draw(im); [d.text((x, y), t, fill=c, font=ImageFont.truetype(f, s), anchor='mm') for t, x, y, s, f, c in items]; return im


def tank():
    prof = [(.0, -TL), (.056, -TL), (.0700, -TL + .004), (.0830, -TL + .016), (.0900, -TL + .034), (TR, -TL + .058)] + [(TR, y) for y in np.linspace(-TL + .13, -.115, 5)] + [(TR, -.086), (.0905, -.064), (.0840, -.042), (.0720, -.023), (.0560, -.010), (.0400, -.003), (.0285, .001), (.0235, .006), (.0215, .012), (.0, .0125)]
    p = lathe('tank', prof, 30); im = text_image(360, 1040, []); H = 1040; big = text_image(1000, 230, [('LANTERN', 500, 112, 205, FONT, 255)]).rotate(90, expand=True); im.paste(big, (40, 20)); sm = text_image(620, 60, [('AIR 12 L  232 BAR', 310, 30, 52, FONT, 255)]).rotate(90, expand=True); im.paste(sm, (285, 210)); dec = np.asarray(im, np.float32)[..., None] / 255                                            # a strip 74 mm wide and 214 mm high between the two belts
    st = np.asarray(text_image(520, 64, [('ST 47  TP 348  06 21', 260, 32, 40, FONT, 255)]), np.float32)[..., None] / 255

    def shader_of(fr):
        o, R = fr

        def f(ctx):
            P = ctx['P']; q = (P - o) @ R; x, y, z = q.T; r = np.hypot(x, z); th = np.arctan2(x, -z); s = th * TR; a, b, c = grime(q, 3); k = col(205, 197, 174)[None] * (1 - .25 * a[:, None]) + col(176, 164, 138) * .25 * a[:, None]; sh = smoothstep(-.0745, -.0755, y); k = k * sh[:, None] + col(78, 98, 92) * (1 - sh)[:, None]; ln = smoothstep(.0045, .0040, np.abs(y + .083)); k = k * (1 - ln[:, None]) + col(176, 88, 40) * ln[:, None]
            t = sample(dec, np.stack([-s / .074 + .5, (y + .2685 + .107) / .214], 1), False)[:, 0] * (np.abs(s) < .0365) * (np.abs(y + .2685) < .106); t = t * smoothstep(.30, .40, nz_(q, 40)); k = k * (1 - .82 * t[:, None]) + col(38, 44, 46) * .82 * t[:, None]
            m = chips(q, 7, .50) * (1 - smoothstep(.06, .045, np.abs(s)) * smoothstep(.125, .11, np.abs(y + .2685)) * .75); e = smoothstep(.0, .5, b) * smoothstep(-TL + .110, -TL + .085, y) * .5; ch = np.clip(m + smoothstep(.55, .62, b + e * .4) * (e > .05), 0, 1); rust = smoothstep(.45, .7, nz_(q + 3, 60)); steel = col(122, 120, 114) * (1 - rust[:, None] * .75) + col(112, 74, 46) * rust[:, None] * .75; rim = np.clip(smoothstep(0, .5, ch) - smoothstep(.5, 1, ch), 0, 1); k = k * (1 - ch[:, None]) + steel * ch[:, None]; k = k * (1 - .35 * rim[:, None])
            stamp = sample(st, np.stack([-(s + .02) / .105 + .5, (y + .0515) / .0128 + .5], 1), False)[:, 0] * (np.abs(s + .02) < .052) * (np.abs(y + .0515) < .0062); neck = smoothstep(-.0005, .0005, y) + smoothstep(-TL + .0050, -TL + .0040, y) * .55; k = k * (1 - neck[:, None]) + col(120, 116, 106) * neck[:, None]; ru = smoothstep(.62, .72, nz_(q * [1, .16, 1] + 1.7, 46)) * smoothstep(-.50, -.35, y) * .0; k = k * np.exp((c - .5) * .14)[:, None]
            return dict(color=np.clip(k, .004, .9), rough=np.clip(.44 + (b - .5) * .25 + ch * (.10 + .3 * rust) + neck * -.1, .2, 1), metal=np.clip(ch * (1 - rust) * .85 + neck * .9, 0, 1), hgt=-ch * .00022 + (c - .5) * .00005 - stamp * .0005 - t * .00004)
        return f
    return place(p, {k: tank_frame(k) for k in KEYS}, BACK, shader_of, ppm=760)


@functools.lru_cache(4)
def _nz(seed): return Noise(seed, 48)


nz_ = lambda q, fr: _nz(77)(q, fr, 3)


def tank_boot():
    R = TR + .0042; prof = [(.052, -TL - .0065), (.0780, -TL - .0070), (.0900, -TL - .0030), (R, -TL + .0060), (R + .0004, -TL + .040), (R, -TL + .076), (R - .0014, -TL + .0800), (TR - .0010, -TL + .0806)]; p = lathe('boot', prof, 26)

    def shader_of(fr):
        o, M = fr; base = matte((30, 32, 33), .66, 5, salt=.5)

        def f(ctx):
            q = (ctx['P'] - o) @ M; r = base(dict(P=q)); th = np.arctan2(q[:, 0], q[:, 2]) / (2 * np.pi) * 14; y = q[:, 1] + TL; w = np.abs(np.mod(th, 1) - .5); slot = smoothstep(.33, .29, w) * smoothstep(.022, .025, y) * smoothstep(.058, .055, y); rib = smoothstep(.0016, .0008, np.abs(y - .070)) + smoothstep(.0016, .0008, np.abs(y - .012)); r['color'] = r['color'] * (1 - .62 * slot[:, None]) * (1 + .25 * rib[:, None]); r['hgt'] = r['hgt'] - slot * .0016 + rib * .0006; r['ao'] = 1 - .5 * slot; return r
        return f
    return place(p, {k: tank_frame(k) for k in KEYS}, BACK, shader_of, ppm=520)


def cam_bands():
    """two webbing belts round the tank with a steel buckle on the right"""
    out = []
    for i, y in enumerate((-.135, -.402)):
        R = TR + .0024; prof = [(R - .005, y - .0245), (R + .0020, y - .0236), (R + .0024, y), (R + .0020, y + .0236), (R - .005, y + .0245)]; p = lathe('cam', prof, 30); p.lodw = .8

        def shader_of(fr, y=y):
            o, M = fr; w = webbing(5 + i, (46, 48, 50)); st = metal((.55, .55, .53), .30, 4)

            def f(ctx):
                q = (ctx['P'] - o) @ M; s = np.arctan2(-q[:, 0], -q[:, 2]) - .62; a = (q[:, 1] - y) / .024; r = w(dict(P=ctx['P'], across=np.clip(a, -1, 1), run=s * TR)); b = s * TR; plate = smoothstep(.0245, .0238, np.abs(b)) * smoothstep(.0215, .0208, np.abs(q[:, 1] - y)); slot = plate * smoothstep(.0030, .0024, np.abs(np.abs(b) - .012)) * smoothstep(.0165, .0160, np.abs(q[:, 1] - y)); m = st(dict(P=ctx['P'])); r['metal'] = np.zeros(len(b))
                for key in ('color', 'rough', 'metal'): v = m[key]; e = plate if v.ndim == 1 else plate[:, None]; r[key] = r[key] * (1 - e) + v * e
                r['color'] = r['color'] * (1 - .8 * slot[:, None]); r['hgt'] = r['hgt'] + plate * .0014 - slot * .0014; r['ao'] = 1 - .6 * slot; return r
            return f
        out.append(place(p, {k: tank_frame(k) for k in KEYS}, BACK, shader_of, lodw=.8, ppm=560))
    return out


def valve():
    """tank valve with its knob on the diver's right, and the first stage of the regulator pointing at the neck"""
    knob_c = np.array([-.066, .042, 0]); ribs = lambda P: (lambda a, r, h: np.maximum(r - (.0185 + .0013 * np.cos(a * 9)), np.abs(h) - .0150) - .0012)(np.arctan2(P[:, 1] - knob_c[1], P[:, 2] - knob_c[2]), np.hypot(P[:, 1] - knob_c[1], P[:, 2] - knob_c[2]), P[:, 0] - knob_c[0]); body = sd.join(sd.cyl((0, .006, 0), (0, .054, 0), .0140, .002), sd.cyl((0, .010, 0), (0, .020, 0), .0200, .0015), sd.cyl((-.052, .042, 0), (.020, .042, 0), .0112, .0015), k=.004); outlet = sd.cyl((0, .042, .006), (0, .042, .024), .0150, .001); nut = sd.prism([(.0085 * np.cos(a), .0085 * np.sin(a)) for a in np.arange(6) / 6 * 2 * np.pi], 0, .010, .0006); nut = sd.at((.018, .042, 0), sd.frame(0, y=(0, 1, 0), z=(1, 0, 0)), nut)
    a8 = lambda P: np.arctan2(P[:, 0], P[:, 1] - .042); wheel = lambda P: np.maximum(np.hypot(P[:, 0], P[:, 1] - .042) - (.0205 + .0006 * np.cos(a8(P) * 16)), np.abs(P[:, 2] - .0300) - .0060) - .0010; first = sd.join(sd.cyl((0, .042, .036), (0, .042, .072), .0165, .0020), sd.cyl((0, .042, .058), (0, .042, .080), .0190, .0030), k=.002); cap = sd.cyl((0, .042, .080), (0, .042, .0845), .0150, .0018); ports = sd.join(sd.cyl((-.012, .042, .069), (-.034, .042, .069), .0068, .001), sd.cyl((.012, .042, .069), (.034, .042, .069), .0068, .001), sd.cyl((.010, .052, .048), (.022, .064, .048), .0060, .001), sd.cyl((-.010, .032, .069), (-.022, .020, .069), .0058, .001))
    S = [(body, 0), (outlet, 0), (nut, 0), (ribs, 1), (wheel, 1), (first, 2), (cap, 1), (ports, 2)]; f = sd.join(*[s for s, _ in S]); p = sd.part('valve', f, (-.088, .0, -.026), (.040, .070, .090), one('spine_03'), .0009, 9000); mats = [metal((.58, .56, .50), .30, 7), matte((28, 29, 30), .55, 8), metal((.66, .66, .65), .20, 9)]; return place(p, {k: tank_frame(k) for k in KEYS}, BACK, lambda fr: mixed(S, fr, mats), lodw=1.15, ppm=1050)


def wing():
    """the inflatable air cell between plate and tank: a soft ring, folded back round the tank"""
    n, m = 44, 12; t = np.arange(n) / n * 2 * np.pi; e = 2 / 2.7; sg = lambda c: np.sign(c) * np.abs(c) ** e; C = np.stack([sg(np.sin(t)) * .108, sg(np.cos(t)) * .176 - .058, 0 * t], 1); T = unit(np.roll(C, -1, 0) - np.roll(C, 1, 0)); O = np.stack([-T[:, 1], T[:, 0], 0 * t], 1); O *= np.sign((O * (C - [0, -.058, 0])).sum(1).mean()); rng = np.random.RandomState(4); puff = 1 + .05 * np.sin(t * 5 + 1) + .04 * np.sin(t * 11 + 2); a = np.arange(m) / m * 2 * np.pi; V = []
    for i in range(n): c, s = np.cos(a), np.sin(a); V.append(C[i] + O[i] * (np.sign(c) * np.abs(c) ** .9 * .046)[:, None] + np.array([0, 0, 1.]) * (np.sign(s) * np.abs(s) ** .8 * .0235 * puff[i])[:, None])
    V = np.array(V); x = np.abs(V[..., 0]); V[..., 2] += -.030 - .42 * np.maximum(x - .062, 0) ** 1.0 - .8 * np.maximum(x - .100, 0); F, UV = [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(C, -1, 0) - C, axis=1))]); r = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(V[0], -1, 0) - V[0], axis=1))]); ix = lambda i, j: (i % n) * m + j % m
    for i in range(n):
        for j in range(m):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            for s in ((0, 1, 2), (0, 2, 3)): F.append([ix(*q[k]) for k in s]); UV.append([(L[q[k][0]] * 1.08, r[q[k][1]]) for k in s])
    p = Part('wing', V.reshape(-1, 3), F, UV, np.tile(one('root'), (n * m, 1))); cc = np.repeat(np.stack([C[:, 0], C[:, 1], V[..., 2].mean(1)], 1), m, 0)
    if ((p.P - cc) * p.nrm()).sum(1).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    p.attr = dict(ring=np.tile(np.cos(a), n), along=np.repeat(L[:-1], m)); p.mpp = 1.

    def shader_of(fr):
        def f(ctx):
            P, g, s = ctx['P'], ctx['ring'], ctx['along']; a_, b, c = grime(P, 12); q = np.arccos(np.clip(g, -1, 1)) * .036; w = nz_(np.stack([s * 1.0, q * .10, 0 * s], 1) + 2.2, 62); wr = smoothstep(.40, .75, w) * (smoothstep(.030, .004, q) + .8 * smoothstep(.085, .110, q)); weave = np.sin(s / .0016 * np.pi) * np.sin(q / .0016 * np.pi); k = col(44, 47, 49)[None] * np.exp((b - .5) * .4 + (c - .5) * .2 + weave * .05)[:, None]; pipe = smoothstep(.0042, .0034, q); k = k * (1 - pipe[:, None]) + col(112, 106, 92) * (.7 + .5 * b)[:, None] * pipe[:, None]; sm = smoothstep(.0012, .0005, np.abs(q - .0105)) * smoothstep(.15, .4, np.abs(np.mod(s / .0048, 1) - .5) * 2); k = k * (1 - .5 * sm[:, None]) + col(120, 118, 110) * .5 * sm[:, None]; k = k * (1 + .25 * smoothstep(.55, .8, b))[:, None]; return dict(color=np.clip(k, .004, .9), rough=np.clip(.80 + (b - .5) * .12, .4, 1), hgt=wr * .0024 + weave * .00010 + pipe * .0011 - sm * .0002)
        return f
    return place(p, {k: back_frame(k) for k in KEYS}, BACK, shader_of, lodw=.75, ppm=430)


def plate():
    pts = [(-.060, .128), (-.030, .136), (.030, .136), (.060, .128), (.100, .080), (.112, .030), (.110, -.110), (.100, -.180), (.080, -.200), (-.080, -.200), (-.100, -.180), (-.110, -.110), (-.112, .030), (-.100, .080)]; f = sd.prism(pts, -.0042, -.0004, .0012); bolts = sd.join(*[sd.cyl((0, y, -.004), (0, y, -.010), .009, .001) for y in (.02, -.10)]); S = [(f, 0), (bolts, 1)]; p = sd.part('plate', sd.join(f, bolts), (-.12, -.21, -.014), (.12, .145, .006), one('spine_03'), .0016, 4000); return place(p, {k: back_frame(k) for k in KEYS}, BACK, lambda fr: mixed(S, fr, [matte((52, 54, 55), .48, 14, salt=.3), metal(seed=3)]), lodw=.45, ppm=260)


STRAP = {'char_player_a': [(.050, 1.440, -.090), (.064, 1.468, -.062), (.077, 1.498, -.018), (.087, 1.486, .045), (.096, 1.440, .085), (.103, 1.380, .118), (.111, 1.320, .128), (.121, 1.260, .124), (.133, 1.200, .105), (.139, 1.150, .070), (.138, 1.110, .030), (.130, 1.085, -.008), (.115, 1.065, -.038), (.098, 1.050, -.055)],
         'char_player_b': [(.044, 1.385, -.080), (.055, 1.414, -.050), (.063, 1.436, -.014), (.069, 1.424, .028), (.076, 1.380, .058), (.085, 1.330, .086), (.097, 1.270, .104), (.107, 1.210, .090), (.111, 1.160, .062), (.111, 1.110, .028), (.107, 1.080, .000), (.098, 1.060, -.026), (.088, 1.045, -.046)]}


def belt_line(k, a0, a1, n, drop=0.):
    y0 = wearer(k)['J']['spine_01'][1] + .030 - drop; return np.array([girth(k, y0 - .012 * np.cos(a), np.degrees(a)) for a in np.linspace(a0, a1, n)])


def ring_part():
    """steel D-ring on its slider: X across the webbing, Y along it, Z away from the body"""
    a = np.linspace(0, np.pi, 11); C = np.concatenate([[(-.0235, .002, .0030)], np.stack([-np.cos(a) * .0235, -.004 - np.sin(a) * .0250, .0030 + np.sin(a) * .0070], 1), [(.0235, .002, .0030)]]); bow = [sd.capsule(C[i], C[(i + 1) % len(C)], .0027) for i in range(len(C))]; bow = sd.join(*bow); keep = sd.cutout(sd.box((0, .0045, .0010), (.0295, .0105, .0019), .0012), sd.box((0, .0095, .0010), (.0240, .0022, .01)), sd.box((0, -.0005, .0010), (.0240, .0020, .01))); S = [(bow, 0), (keep, 0)]; p = sd.part('dring', sd.join(bow, keep), (-.034, -.036, -.004), (.034, .018, .016), one('root'), .0009, 2600); return p, S


def on_strap(it, i, flip=1.):
    """frames on a fitted strap at sample i"""
    fr, wt = {}, {}
    for k in KEYS: c, T, S, N, W = it.line[k]; t = -T[i] * flip; n = unit(N[i]); x = unit(np.cross(t, n)); fr[k] = (c[i], np.stack([x, np.cross(n, x), n], 1)); wt[k] = W[i]
    return fr, wt


def harness():
    strap = fit_strap('shoulder', STRAP, 30, shader=webbing(21), lodw=1.25); belt = fit_strap('belt', {k: belt_line(k, np.radians(-142), np.radians(142), 40) for k in KEYS}, 34, shader=webbing(22)); tail = fit_strap('tail', {k: belt_line(k, np.radians(6), np.radians(46), 8) for k in KEYS}, 6, lift=.0062, shader=webbing(23), lodw=2.); out = [mirrored(strap), belt, tail]; p, S = ring_part(); i = 11
    for it, j, mir in ((strap, i, True), (belt, 25, False)):
        fr, wt = on_strap(it, j, 1. if mir else -1.)
        if not mir:                                                                                        # the ring on the belt hangs down
            for k in KEYS: o, R = fr[k]; n = R[:, 2]; y = unit(np.array([0, 1., 0]) - n * n[1]); fr[k] = (o, np.stack([np.cross(y, n), y, n], 1))
        r = place(p, fr, wt, lambda f: mixed(S, f, [metal((.60, .60, .58), .26, 31)]), lodw=1., ppm=900); out.append(mirrored(r) if mir else r)
    win = lambda y: sd.box((0, y, 0), (.0235, .0042, .02)); b = sd.cutout(sd.box((0, 0, .0012), (.0310, .0275, .0021), .0014), win(.0150), win(-.0150)); lever = sd.box((0, 0, .0052), (.0275, .0095, .0016), .0012); B = [(b, 0), (lever, 0)]; bp = sd.part('buckle', sd.join(b, lever), (-.036, -.032, -.005), (.036, .032, .012), one('root'), .0011, 2600); n = 34 // 2; fr, wt = on_strap(belt, n, 1.); out.append(place(bp, fr, wt, lambda f: mixed(B, f, [metal((.62, .62, .60), .24, 33)]), lodw=1., ppm=850)); return out, strap, belt


def port(k, q): o, R = tank_frame(k); return o + np.array(q, float) @ R.T


def mouth_frame(k):
    w = wearer(k); y = w['lip'][1]; z = w['htree'].ray_cast((0, y - .001, .5), (0, 0, -1.), 1.)[0][2]; f = unit(np.array([0, -.10, 1.])); return np.array([0, y, z]), sd.frame(0, y=(0, 1, 0), z=f)


def second_stage():
    """the part in the mouth. Local: Z forward, Y up, X left; the hose joins on the diver's right"""
    e2 = lambda P, a, b, n=2.6: (np.abs(P[:, 0] / a) ** n + np.abs(P[:, 1] / b) ** n + 1e-9) ** (1 / n); bit = lambda P: np.maximum((e2(P, .0205, .0125) - 1) * .0125, np.abs(P[:, 2] - .002) - .0110) - .0010; neck = sd.cyl((0, 0, .008), (0, 0, .020), .0165, .002)
    case = sd.at((0, 0, .013), np.eye(3), sd.revolve([(0, 0), (.0245, 0), (.0325, .0085), (.0345, .0180), (.0335, .0270), (.0290, .0320), (0, .0325)], .0012)); cover = sd.at((0, 0, .013), np.eye(3), sd.revolve([(0, .030), (.0265, .030), (.0265, .0335), (.0215, .0352), (0, .0362)], .0008)); knob = sd.cyl((0, 0, .047), (0, 0, .0512), .0125, .0014); tee = lambda P: (lambda q: np.maximum(np.maximum((np.hypot(q[:, 1] / .0100, q[:, 2] / .0165) - 1) * .0100, np.abs(q[:, 0]) - .0430), -np.maximum((np.hypot(q[:, 1] / .0078, q[:, 2] / .0142) - 1) * .0078, .035 - np.abs(q[:, 0]))))((P - np.float32([0, -.0375, .0220])) + np.stack([P[:, 0] * 0, P[:, 0] ** 2 * 3.4, P[:, 0] ** 2 * 5.], 1)) * .85 - .0006
    hose = sd.join(sd.cyl((-.026, .002, .026), (-.047, .002, .026), .0088, .001), sd.cyl((-.036, .002, .026), (-.044, .002, .026), .0108, .001)); adj = sd.join(sd.cyl((.028, .002, .026), (.044, .002, .026), .0092, .0014)); S = [(sd.join(case, tee, k=.004), 0), (cover, 1), (knob, 2), (bit, 3), (neck, 0), (hose, 4), (adj, 0)]; f = sd.join(*[s for s, _ in S]); p = sd.part('second', f, (-.050, -.056, -.014), (.050, .040, .056), one('head'), .0009, 11000)

    def extra(q, i, o, n):
        r = np.hypot(q[:, 0], q[:, 1]); ring = np.exp(-((r - .0225) / .0009) ** 2) * (i == 1); sl = smoothstep(.0016, .0010, np.abs(np.abs(q[:, 1]) - .0165)) * (np.abs(q[:, 0]) < .013) * (i == 1); rb = smoothstep(.2, .6, np.sin(q[:, 0] / .0021 * np.pi)) * (np.abs(q[:, 1]) < .0085) * (np.abs(q[:, 0]) < .0085) * (i == 2); o['hgt'] = o['hgt'] - ring * .0006 - sl * .0012 + rb * .0006; o['color'] = o['color'] * (1 - .7 * sl[:, None]) * (1 - .4 * ring[:, None]); g = (i == 0) & (np.abs(q[:, 0] - .0365) < .0075) & (q[:, 2] > .012); o['hgt'] = o['hgt'] + g * smoothstep(-.2, .2, np.sin(np.arctan2(q[:, 1] - .002, q[:, 2] - .026) * 12)) * .0008
    mats = [matte((33, 35, 36), .46, 41, salt=.35), matte((44, 46, 47), .42, 42, salt=.3), matte((150, 92, 40), .50, 43, salt=.3), matte((62, 64, 64), .62, 44), metal((.62, .62, .61), .22, 45)]; return place(p, {k: mouth_frame(k) for k in KEYS}, one('head'), lambda fr: mixed(S, fr, mats, extra), lodw=1.35, ppm=1500)


def blend_hose(t, *stops):
    """weights along a hose: stops = (t, bone)"""
    W = np.zeros((len(t), len(NAMES))); ts = [a for a, _ in stops]
    for i, (a, b) in enumerate(stops): y = np.zeros(len(stops)); y[i] = 1; W[:, IX(b)] += np.interp(t, ts, y)
    s = W * W * (3 - 2 * W); s /= s.sum(1, keepdims=True); b = s[:, IX('spine_03')].copy(); s[:, IX('spine_03')] = 0; return s + b[:, None] * BACK


def hose_shader(seed, tone=(34, 36, 37), ends=.018, period=.0021, depth=.00025, rough=.6):
    def shader_of(L):
        base = matte(tone, rough, seed, salt=.35); st = metal((.62, .62, .60), .24, seed + 1)

        def f(ctx):
            s = ctx['run']; r = base(ctx); m = st(ctx); e = np.minimum(s, L - s); fer = smoothstep(ends, ends - .001, e); cuff = smoothstep(ends + .030, ends + .029, e) * (1 - fer); r['metal'] = np.zeros(len(s)); w = np.sin(s / period * np.pi) * .5 + .5; r['hgt'] = r['hgt'] + w * depth * (1 - fer) * (1 - cuff) + cuff * .0006
            for k in ('color', 'rough', 'metal'): v = m[k]; q = fer if v.ndim == 1 else fer[:, None]; r[k] = r[k] * (1 - q) + v * q
            return r
        return f
    return shader_of


def tube_item(name, ways, rad, n, seg, W_of, shader, lodw=1., ppm=700, fixed=None):
    P = {k: sd.curve(np.array(ways[k], float), n) for k in KEYS}; p = {k: tube(name, P[k], rad, seg, W_of(k, P[k])) for k in KEYS}; a, b = (p[k] for k in KEYS); b.F = a.F; b.N = None; L = a.attr['run'].max(); a.shader = shader(L); a.lodw = lodw; a.charts = geom.metric_charts(a, ppm); return Item(a, (b.P, b.nrm(), b.W))


def hoses():
    ways = {}
    for k in KEYS:
        w = wearer(k); a = port(k, (-.030, .042, .069)); o, R = mouth_frame(k); m = o + np.array([-.045, .002, .026]) @ R.T; xs = .112 if k == KEYS[0] else .088; top = lambda z, l: np.array([-xs, down(w, -xs, z) + l, z]); ways[k] = [a, a + [-.030, .006, .004], top(-.055, .030), top(-.010, .020), top(.035, .030) + [-.004, 0, .010], (top(.035, .03) + m) / 2 + [-.040, .000, .022], m + [-.036, -.008, -.004], m + [-.010, 0, 0], m]
    t = np.linspace(0, 1, 26); main = tube_item('hose', ways, .0056, 26, 7, lambda k, P: blend_hose(t, (0, 'spine_03'), (.42, 'spine_03'), (.66, 'neck_01'), (.90, 'head'), (1, 'head')), hose_shader(51), ppm=640)
    ways2, gf = {}, {}
    for k in KEYS:
        w = wearer(k); y1 = back_frame(k)[0][1]; a = port(k, (.030, .042, .069)); g0, n0, wg = snap(w, belt_line(k, np.radians(52), np.radians(52), 1, .062), .0165); up = unit(np.array([0, 1., 0]) - n0[0] * n0[0][1]); gf[k] = (g0[0], np.stack([np.cross(up, n0[0]), up, n0[0]], 1), wg[0]); top = g0[0] + up * .034; ways2[k] = [a, a + [.028, -.004, -.004], in_back(k, [.140, .020, -.045]) + [.004, 0, 0], girth(k, y1 - .120, 122, .022), girth(k, y1 - .200, 96, .012), girth(k, y1 - .262, 72, .010), top + up * .030 + n0[0] * .002, top]
    def wt(k, P): c, n, W = snap(wearer(k), P, 0.); s = smoothstep(.30, .55, np.linspace(0, 1, len(P)))[:, None]; W = gaussian_filter1d(W, 2, axis=0, mode='nearest'); W = W * s + BACK * (1 - s); return W / W.sum(1, keepdims=True)
    thin = tube_item('hp', ways2, .0040, 26, 5, wt, hose_shader(53, ends=.012), ppm=420, lodw=.9); return main, thin, gf


def dial(n=256):
    """face of the pressure gauge (drawn here)"""
    im = Image.new('RGB', (n * 3, n * 3), (18, 20, 22)); d = ImageDraw.Draw(im); c = n * 1.5; k = n * 3 / 100; pt = lambda a, r: (c + np.sin(a) * r * k, c - np.cos(a) * r * k); A = lambda v: np.radians(-130 + 260 * v / 300); d.ellipse([c - 46 * k, c - 46 * k, c + 46 * k, c + 46 * k], fill=(222, 218, 200)); d.arc([c - 42 * k, c - 42 * k, c + 42 * k, c + 42 * k], -90 - 130, -90 - 130 + 260 * 50 / 300, fill=(186, 52, 34), width=int(8 * k))
    for v in range(0, 301, 10): big = v % 50 == 0; d.line([pt(A(v), 43), pt(A(v), 33 if big else 38)], fill=(24, 26, 28), width=int((2.2 if big else 1.0) * k))
    for v in range(0, 301, 50): x, y = pt(A(v), 25); d.text((x, y), str(v), fill=(24, 26, 28), font=ImageFont.truetype(FONT, int(8.5 * k)), anchor='mm')
    d.text((c, c + 27 * k), 'bar', fill=(24, 26, 28), font=ImageFont.truetype(FONT, int(8 * k)), anchor='mm'); a = A(212); d.polygon([pt(a, 37), pt(a + 1.4, 3), pt(a + np.pi, 9), pt(a - 1.4, 3)], fill=(178, 44, 30)); d.ellipse([c - 4 * k, c - 4 * k, c + 4 * k, c + 4 * k], fill=(24, 26, 28)); return srgb2lin(np.asarray(im.resize((n, n), Image.LANCZOS), np.float32) / 255)


def gauge(gf):
    case = sd.revolve([(0, -.0120), (.0270, -.0120), (.0325, -.0065), (.0330, .0050), (.0312, .0105), (.0276, .0110), (.0268, .0082), (0, .0082)], .0010); neck = sd.cyl((0, .026, -.001), (0, .044, -.001), .0078, .002, .0066); clip = sd.join(sd.torus((0, -.040, 0), (1, 0, 0), .0085, .0024), sd.cyl((0, -.030, 0), (0, -.034, 0), .0055, .001)); S = [(case, 0), (neck, 0), (clip, 1)]; p = sd.part('gauge', sd.join(*[s for s, _ in S]), (-.036, -.054, -.015), (.036, .047, .015), one('root'), .0009, 5000); im = dial()

    def extra(q, i, o, n): r = np.hypot(q[:, 0], q[:, 1]); f = (r < .0270) & (q[:, 2] > .0055) & (i == 0); t = sample(im, np.stack([q[f, 0] / .0580 + .5, q[f, 1] / .0580 + .5], 1), False); o['color'][f] = t * .85; o['rough'][f] = .12; o['hgt'][f] = 0; o['metal'][f] = 0
    return place(p, {k: gf[k][:2] for k in KEYS}, {k: gf[k][2] for k in KEYS}, lambda fr: mixed(S, fr, [matte((30, 32, 33), .60, 61), metal(seed=62)], extra), lodw=1.25, ppm=1300)


def inflator():
    """corrugated hose from the wing over the left shoulder, with the push-button unit on the chest"""
    ways, end = {}, {}
    for k in KEYS:
        w = wearer(k); A = k == KEYS[0]; x = .116 if A else .092; dy = down(w, x, -.005); y1 = back_frame(k)[0][1]; f = lambda y, xx: snap(w, np.array([[xx, y, .30]]) * [1, 1, 0] + [0, 0, trunk(k).ray_cast((xx, y, .6), (0, 0, -1.), 1.)[0][2]], .0190)[0][0]; ways[k] = [in_back(k, [.070, .100, -.034]), in_back(k, [.095, .150, -.030]) + [.004, .002, 0], np.array([x, dy + .0165, -.010]), f(y1 + .080, x + (.004 if A else -.008)) + [0, .004, .004], f(y1 + .025, x + (.004 if A else .000)), f(y1 - .030, x + (.006 if A else .006)), f(y1 - .072, x + (.008 if A else .010))]
    def wt(k, P): c, n, W = snap(wearer(k), P, 0.); W = gaussian_filter1d(W, 2, axis=0, mode='nearest'); s = np.interp(np.linspace(0, 1, len(P)), [0, .2, .45, 1], [1, .9, .35, .35])[:, None]; return W * (1 - s) + BACK * s
    h = tube_item('bellows', ways, .0142, 22, 8, wt, hose_shader(71, (36, 38, 39), .010, .0066, .0022, .62), ppm=560, lodw=.9); fr, ww = {}, {}
    for k in KEYS: P = sd.curve(np.array(ways[k]), 22); y = -unit(P[-1] - P[-2]); c, n, W = snap(wearer(k), P[-1:], 0.); z = unit(n[0] - y * (n[0] @ y)); fr[k] = (P[-1], np.stack([np.cross(y, z), y, z], 1)); ww[k] = W[0] * .65 + BACK * .35
    body = sd.join(sd.cyl((0, .006, 0), (0, -.058, 0), .0155, .003), sd.cyl((0, -.050, -.002), (0, -.072, .010), .0125, .003), k=.005); b1 = sd.cyl((0, -.022, .010), (0, -.022, .0225), .0082, .0014); b2 = sd.cyl((0, -.045, .010), (0, -.045, .0205), .0070, .0014); lp = sd.cyl((.010, -.020, 0), (.030, -.012, 0), .0058, .001); band = sd.cyl((0, .004, 0), (0, -.004, 0), .0172, .001); S = [(body, 0), (b1, 1), (b2, 2), (lp, 3), (band, 0)]; p = sd.part('inflator', sd.join(*[s for s, _ in S]), (-.022, -.090, -.020), (.034, .012, .028), one('root'), .0010, 5000); return [h, place(p, fr, ww, lambda f: mixed(S, f, [matte((38, 40, 41), .50, 72), matte((168, 66, 34), .48, 73, salt=.2), matte((112, 114, 112), .5, 74), metal(seed=75)]), lodw=1.1, ppm=1000)]


def screen_image():
    """what the wrist computer shows"""
    im = Image.new('RGB', (440, 340), (14, 24, 24)); d = ImageDraw.Draw(im); F = lambda s: ImageFont.truetype(FONT, s); on, dim = (188, 226, 196), (96, 132, 118); d.text((20, 12), 'DEPTH', fill=dim, font=F(30)); d.text((250, 12), 'TIME', fill=dim, font=F(30)); d.text((16, 56), '18.6', fill=on, font=F(84)); d.text((262, 56), '24', fill=on, font=F(84)); d.line([(12, 172), (428, 172)], fill=dim, width=4); d.text((20, 184), 'NO DECO', fill=dim, font=F(30)); d.text((20, 220), '38', fill=on, font=F(92)); d.text((236, 184), 'TANK', fill=dim, font=F(30)); d.text((236, 230), '162', fill=(232, 178, 84), font=F(76)); return srgb2lin(np.asarray(im, np.float32) / 255)


def computer():
    """dive computer on the back of the left forearm, just above the glove"""
    fr = {}; ring = {}
    for k in KEYS: w = wearer(k); J = w['J']; ax = unit(J['hand_l'] - J['lowerarm_l']); L = np.linalg.norm(J['hand_l'] - J['lowerarm_l']); H = people.canonical()['rest']['hand_l']; z = -H[:, 0]; z = unit(z - ax * (z @ ax)); o = J['lowerarm_l'] + ax * (L - .076); p = w['suit']; F = p.F[p.reg == 2]; F = F[(p.P[F][:, :, 0] > 0).all(1)]; ring[k] = suit.around(p.P, F, o, ax, 30, .08); top = ((ring[k] - o) @ z).max(); x = np.cross(-ax, z); fr[k] = (o + z * (top + .0012), np.stack([x, -ax, z], 1))
    # the strap: a closed band round the sleeve
    prof = [(-.0130, -.0024), (-.0122, .0010), (-.0110, .0024), (.0110, .0024), (.0122, .0010), (.0130, -.0024)]; bs = []
    for k in KEYS:
        o, R = fr[k]; b = geom.band('cstrap', ring[k], np.tile(one('lowerarm_l'), (30, 1)), -R[:, 1], prof); bs.append(b)
    a = bs[0]; bs[1].F = a.F; bs[1].N = None; o, R = fr[KEYS[0]]; a.charts = geom.metric_charts(a, 900); base = matte((34, 36, 38), .60, 81)
    def sf(ctx): q = (ctx['P'] - o) @ R; r = base(ctx); th = np.arctan2(q[:, 0], q[:, 2] + .03); h = smoothstep(.0030, .0024, np.hypot(np.mod(th * .034 + .005, .010) - .005, q[:, 1])) * (np.abs(th) > 1.2); r['color'] = r['color'] * (1 - .7 * h[:, None]); r['hgt'] = r['hgt'] - .0012 * h + smoothstep(.0090, .0098, np.abs(q[:, 1])) * .0004; return r
    a.shader = sf; a.lodw = .9; st = Item(a, (bs[1].P, bs[1].nrm(), bs[1].W)); curved = lambda f: lambda P: f(np.stack([P[:, 0], P[:, 1], P[:, 2] + P[:, 0] ** 2 * 9.], 1)) * .8
    case = curved(sd.box((0, 0, .0052), (.0295, .0245, .0100), .0060)); bez = sd.cutout(sd.box((0, 0, .0140), (.0262, .0212, .0022), .0018), sd.box((0, 0, .0175), (.0222, .0172, .0030), .0008)); lug = sd.box((0, 0, .0000), (.0170, .0300, .0040), .0025); bt = sd.join(*[sd.cyl((.0290, y, .0085), (.0322, y, .0085), .0036, .0008) for y in (.011, -.011)]); S = [(sd.join(case, lug, k=.003), 0), (bez, 1), (bt, 2)]; p = sd.part('computer', sd.join(*[s for s, _ in S]), (-.034, -.034, -.010), (.036, .034, .020), one('lowerarm_l'), .0008, 7000); im = screen_image()

    def extra(q, i, o_, n): f = (np.abs(q[:, 0]) < .0221) & (np.abs(q[:, 1]) < .0171) & (q[:, 2] > .0110); o_['color'][f] = sample(im, np.stack([q[f, 0] / .0444 + .5, q[f, 1] / .0344 + .5], 1), False) * .9 + .006; o_['rough'][f] = .10; o_['hgt'][f] = 0; o_['metal'][f] = 0
    return [st, place(p, fr, one('lowerarm_l'), lambda f: mixed(S, f, [matte((38, 40, 42), .52, 82), matte((66, 68, 69), .40, 83, salt=.2), metal(seed=84)], extra), lodw=1.6, ppm=1900)]


def tank_set():
    H, strap, belt = harness(); main, thin, gf = hoses(); return [tank(), tank_boot(), *cam_bands(), valve(), wing(), plate(), *H, main, thin, gauge(gf), *inflator(), second_stage(), *computer()]


# ---------------------------------------------------------------- mask


@functools.lru_cache(None)
def face_map():
    """depth of both faces in front of the eyes on a 2 mm grid: the deeper and the higher of the two"""
    xs, ys = np.arange(-.10, .1001, .002), np.arange(-.075, .0701, .002); D = []
    for k in KEYS: w = wearer(k); e = w['eye']; D.append(np.array([[(lambda h: h[0][2] - e[2] if h[0] is not None else -.09)(w['htree'].ray_cast((x, e[1] + y, e[2] + .3), (0, 0, -1.), .5)) for x in xs] for y in ys]))
    lo = np.where(np.minimum(*D) < -.10, np.maximum(*D), np.minimum(*D)); return xs, ys, gaussian_filter(np.maximum(lo, -.050), 1.2), gaussian_filter(np.maximum(np.maximum(*D), -.050), 1.3)


def mask():
    """low black two-window mask. Local: middle between the eyes, X left, Y up, Z forward"""
    from scipy.ndimage import map_coordinates
    xs, ys, D, U = face_map(); look = lambda M: lambda P: map_coordinates(M, [(P[:, 1] - ys[0]) / .002, (P[:, 0] - xs[0]) / .002], order=1, mode='nearest').astype(np.float32); depth, high = look(D), look(U); half = [(0, .0235), (.016, .0272), (.040, .0298), (.0590, .0268), (.0690, .0150), (.0702, -.0020), (.0655, -.0175), (.0545, -.0285), (.0405, -.0328), (.0285, -.0300), (.0195, -.0200), (.0135, -.0085), (.0075, -.0015), (0, .0008)]
    def rounded(pts, n):
        from scipy.interpolate import splprep, splev
        p = np.array(pts, float); tck, _ = splprep(np.concatenate([p, p[:1]]).T, s=1e-6, per=True); return np.array(splev(np.linspace(0, 1, n, endpoint=False), tck)).T
    out = rounded(half + [(-x, y) for x, y in half[-2:0:-1]], 56); win = rounded([(.0108, .0105), (.0200, .0200), (.0400, .0226), (.0555, .0198), (.0628, .0095), (.0628, -.0045), (.0565, -.0172), (.0425, -.0250), (.0300, -.0216), (.0195, -.0105)], 30); bend = lambda P: np.stack([P[:, 0], P[:, 1], P[:, 2] + 2.4 * P[:, 0] ** 2 + 1.0 * np.maximum(P[:, 1], 0) ** 2], 1).astype(np.float32)
    flat = lambda pts, z0, z1, r=0., g=0.: (lambda f: lambda P: f(bend(P)) * .9 - np.float32(g))(sd.prism(pts, z0, z1, r)); both_ = lambda f: lambda P: f(np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1)); body = flat(out, .0275, .0370, .0024); glass = both_(flat(win, .0340, .060)); hole = both_(flat(win, .0230, .060, 0., -.0020)); lens = both_(lambda P: np.maximum(flat(win, .0306, .0325, 0., 0.)(P), -flat(win, -.05, .06, 0., -.0030)(P)))
    # the skirt narrows from the frame to the face and ends there; the nose pocket follows the nose
    def narrow(P): z = P[:, 2] + 2.4 * P[:, 0] ** 2; t = np.clip((.027 - z) / .040, 0, 1.4); return z, np.stack([P[:, 0] * (1 + .13 * t), P[:, 1] * (1 - .05 * t)], 1).astype(np.float32)
    def inner(P): z, q = narrow(P); q[:, 0] = np.abs(q[:, 0]); return np.maximum((sd.poly2(q, win) - .0016) * .8, z - .0285)
    def skirt(P): z, q = narrow(P); lip = np.interp(P[:, 2] - depth(P), [0, .004, .010], [.0042, .0018, .0]).astype(np.float32); return np.maximum(np.maximum((sd.poly2(q, out) + .0006 - lip) * .8, z - .030), (depth(P) - .004 - P[:, 2]) * .5)
    def nose(P): y = P[:, 1]; w = np.interp(y, [-.052, -.040, -.020, .004], [.0195, .0205, .0165, .0100]).astype(np.float32); top = (P[:, 2] - high(P) - .0070) * .62; a, b, c = np.abs(P[:, 0]) - w, -y - .0512, y - .002; m = np.maximum.reduce([a, b, c]); r = .0035; return np.maximum(np.minimum(np.maximum(m, top), 0) + np.hypot(np.maximum(m + r, 0), np.maximum(top + r, 0)) - r, (depth(P) - .004 - P[:, 2]) * .5)
    lug = both_(sd.at((.0690, .000, .0140), sd.frame(0, y=(0, 1, 0), z=(.62, 0, .78)), sd.box((0, 0, 0), (.0060, .0115, .0036), .0020))); frame_ = sd.cutout(body, glass, hole, k=.0010); sk = sd.cutout(sd.join(skirt, nose, k=.004), inner, hole, k=.0008); S = [(frame_, 0), (sk, 1), (lens, 2), (lug, 3)]; f = sd.join(*[a for a, _ in S]); p = sd.part('mask', f, (-.084, -.060, -.040), (.084, .040, .070), one('head'), .0010, 26000, small=.00012)

    def extra(q, i, o, n):
        r = i == 0; e = np.exp(-(((q[:, 2] + 2.4 * q[:, 0] ** 2) - .0322) / .0008) ** 2) * r * (np.abs(n[:, 2]) < .6); o['hgt'] = o['hgt'] - e * .0007; o['color'] = o['color'] * (1 - .5 * e[:, None]); u = (i == 1) & (q[:, 1] < -.004) & (np.abs(q[:, 0]) < .020); o['hgt'] = o['hgt'] + u * smoothstep(.2, .7, np.sin(q[:, 1] / .0036 * np.pi)) * .0005
    def glass_edge(ctx): c = grime(ctx['P'], 9)[2]; return dict(color=col(52, 78, 74)[None] * np.exp((c - .5) * .3)[:, None], rough=np.full(len(c), .10), hgt=0 * c)
    fr = {k: (wearer(k)['eye'], np.eye(3)) for k in KEYS}; it = place(p, fr, one('head'), lambda f_: mixed(S, f_, [matte((36, 38, 39), .36, 101, salt=.35, wear=.5), matte((25, 26, 27), .52, 102, salt=.45), glass_edge, metal((.60, .60, .58), .26, 103)], extra), lodw=1.2, ppm=1150)
    return [it, mask_strap()]


def mask_strap():
    """split silicone strap round the back of the head, over the hair"""
    from config import CONFIG
    from scipy.spatial import ConvexHull
    P2, res = {}, {}
    for k in KEYS:
        w = wearer(k); r = w['r']; e = w['eye']; v = r['v'][:13380]; H = np.concatenate([v[mh.weights()[:13380][:, IX('head')] > .8]] + [p.P for p in CONFIG[k]['hairparts'](r) if p.name in ('shell', 'cap')]) - e; q = H[np.abs(H[:, 1] - (.010 - .10 * H[:, 2])) < .010]; q = q[np.abs(q[:, 0]) < .086]; h = ConvexHull(q[:, [0, 2]]); P2[k] = q[h.vertices]
    n = 34; ends = np.array([.0725, .000, .0110])
    for k in KEYS:                                                                                          # one strap for both heads: the larger outline of the two counts
        pts = np.concatenate([P2[a] for a in KEYS]) if k == KEYS[0] else pts; h = pts[ConvexHull(pts[:, [0, 2]]).vertices]
    a = np.arctan2(h[:, 0], -(h[:, 2] + .060)); o = np.argsort(a); h, a = h[o], a[o]; th = np.radians(np.linspace(-96, 96, 26)); d = np.stack([np.sin(th), 0 * th, -np.cos(th)], 1); e2 = ConvexHull(h[:, [0, 2]] - [0, -.060]).equations; den = d[:, [0, 2]] @ e2[:, :2].T; rad = np.where(den > 1e-6, -e2[:, 2] / np.maximum(den, 1e-6), 9).min(1) + .0022; C = np.array([0, 0, -.060]) + d * rad[:, None]; C = C[C[:, 2] < -.006]; C = np.concatenate([[ends * [-1, 1, 1]], C, [ends]]); C[:, 1] = np.interp(C[:, 2], [-.17, .0], [.026, .001]); C[[0, -1], 1] = 0; C = sd.curve(C, n); C[:, 1] = gaussian_filter1d(C[:, 1], 2, mode='nearest'); T = unit(np.gradient(C, axis=0)); O = unit((C - [0, 0, -.055]) * [1, 0, 1]); U = unit(np.cross(O, T)); U *= np.sign(U[:, 1:2]); u = np.linspace(-1, 1, n); wd = .0085 + .0125 * np.exp(-(u / .36) ** 4); X = np.array([-1, -.94, 0, .94, 1.]); H = np.array([-.0004, .0022, .0026, .0022, -.0004]); V = (C[:, None] + U[:, None] * (X * wd[:, None])[..., None] + O[:, None] * H[None, :, None]).reshape(-1, 3); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); F, UV = [], []
    for j in range(n - 1):
        for i in range(4): q = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; ix = [a_ * 5 + b for a_, b in q]; g = [(X[b] * wd[a_], L[a_]) for a_, b in q]; F += [[ix[0], ix[1], ix[2]], [ix[0], ix[2], ix[3]]]; UV += [[g[0], g[1], g[2]], [g[0], g[2], g[3]]]
    p = Part('mstrap', V, F, UV, np.tile(one('head'), (len(V), 1))); m = p.nrm().reshape(n, 5, 3)[:, 2]
    if (m * O).sum(1).mean() < 0: p.F = p.F[:, ::-1]; p.UV = p.UV[:, ::-1]; p.N = None
    p.attr = dict(u=np.repeat(u, 5), x=np.tile(X, n)); base = matte((27, 28, 29), .55, 105, salt=.5)
    def f(ctx): r = base(ctx); u_, x_ = np.abs(ctx['u']), np.abs(ctx['x']); slit = smoothstep(.12, .07, x_) * smoothstep(.40, .34, u_); rib = smoothstep(.3, .7, np.sin(ctx['u'] * 260)) * smoothstep(.55, .62, u_) * (x_ < .7); r['color'] = r['color'] * (1 - .75 * slit[:, None]); r['hgt'] = r['hgt'] - slit * .0016 + rib * .0004 + smoothstep(.80, .92, x_) * .0004; return r
    it = place(p, {k: (wearer(k)['eye'], np.eye(3)) for k in KEYS}, one('head'), lambda fr: f, lodw=.9, ppm=520); return it


# ---------------------------------------------------------------- fins


def fin_weights(r, Q, toe, hard):
    """Q in the foot frame: the pocket gives a little with the toes, the blade bends more and more toward its tip"""
    f = Q[:, 2]; b = suit.ball_weight(r, f) * .74; b = np.where(f > toe, .74 + .26 * smoothstep(toe - .02, toe + .36, f), b); W = np.zeros((len(Q), len(NAMES))); W[:, IX('ball_l')] = b; W[:, IX('foot_l')] = 1 - b; return W


def pocket_shape(k, m=30):
    """closed rings round the booted foot at even steps from the arch to the toes (foot frame)"""
    R, toe = suit.low_rings(k); p = suit.ring_surface('b', R, np.zeros((R.shape[0] * R.shape[1], len(NAMES)))); V, F = p.P, p.F; f0 = -.030; sf, sa, sb = suit.sole_outline(k); fs = np.concatenate([np.linspace(f0, toe - .028, 15), toe - np.array([.018, .008, -.002])]); th = np.arange(m) / m * 2 * np.pi; out = []; from scipy.spatial import ConvexHull
    for i, f in enumerate(fs):
        g = min(f, toe - .004); q = suit.cut(V, F, np.array([0, 0, g]), np.array([1., 0, 0]), np.array([0, 1., 0])); q = q[q[:, 1] < .112]; q[:, 1] = np.maximum(q[:, 1], 0); g2 = min(f, toe - .004); e = [[np.interp(g2, sf, a_) + d_, y_] for a_, d_ in ((sa, -.0045), (sb, .0045)) for y_ in (-.0035, suit.SOLE)]; q = np.concatenate([q, e]); c = (q.min(0) + q.max(0)) / 2; h = ConvexHull(q - c).equations; D = np.stack([np.cos(th), np.sin(th)], 1); den = D @ h[:, :2].T; grow = .0056 + .0024 * smoothstep(toe - .10, toe - .03, f); rad = np.where(den > 1e-6, (-h[:, 2] + grow) / np.maximum(den, 1e-6), 9).min(1); rad = gaussian_filter1d(np.pad(rad, 6, mode='wrap'), 1.1)[6:-6]; P = c + D * rad[:, None]; P[:, 1] = np.where(np.sin(th) < 0, np.maximum(P[:, 1], -.0105), P[:, 1]); out.append(np.stack([P[:, 0], P[:, 1], np.full(m, f)], 1))
    R = np.array(out); R = gaussian_filter1d(R, .7, axis=0, mode='nearest'); e = R[-1]; c = e.mean(0); tip = []
    for s, d in ((.90, .0050), (.70, .0085), (.38, .0108), (.002, .0116)): q = c + (e - c) * s; q[:, 2] = e[:, 2] + d; tip.append(q)
    return np.concatenate([R, tip]), toe


def fins():
    """left fin with an open heel, a rubber pocket, side rails, a ribbed blade and a spring strap; the right one is its mirror image"""
    ring, toe = pocket_shape(KEYS[0]); rb, tb = pocket_shape(KEYS[1]); scale = tb / toe; r0, r1 = (people.person(k) for k in KEYS); O0, C0 = suit.foot_frame(r0); O1, C1 = suit.foot_frame(r1)
    # the pocket, cut open at the back
    def op(P): f = P[:, 2]; return P[:, 1] - np.interp(f, [-.040, -.022, .000, .030, .055, .074, .090], [.0230, .0280, .0350, .0470, .0620, .0900, .1200])
    A = suit.ring_surface('pocket', ring, np.zeros((ring.shape[0] * ring.shape[1], len(NAMES)))); Bp = rb.reshape(-1, 3); A.W = np.concatenate([A.W, Bp], 1); A = A.clip(op(A.P)); lp = max(geom.loops(A.F), key=len); PB = A.W[:, -3:].copy(); A.W = A.W[:, :-3]
    # lip along the opening
    prof = [(-.0100, -.0004), (-.0092, .0016), (.0006, .0018), (.0026, .0004), (.0024, -.0024), (.0000, -.0040), (-.0100, -.0040)]; mk = lambda P: geom.band('lip', P[lp], np.zeros((len(lp), len(NAMES))), np.array([0, 1., 0]), prof); la, lb = mk(A.P), mk(PB); lb.F = la.F
    # blade: a plate with rails that grows out of the front of the pocket
    nu, nv = 33, 26; U = np.linspace(-1, 1, nu); Z0, Z1 = .100, toe + .395; Zs = np.linspace(Z0, Z1, nv); t = (Zs - Z0) / (Z1 - Z0); mid = np.interp(Zs, [Z0, toe, Z1], [ring[-8][:, 0].mean(), ring[-8][:, 0].mean() + .003, ring[-8][:, 0].mean() + .010]); half = gaussian_filter1d(np.interp(t, [0, .20, .36, .60, .86, 1.0], [.046, .060, .074, .090, .1035, .1015]), 1.0, mode='nearest'); yc = np.interp(t, [0, .22, .6, 1], [-.0015, -.0040, -.0250, -.0500]); yc = gaussian_filter1d(yc, 1.5, mode='nearest'); top, bot = np.zeros((nv, nu, 3)), np.zeros((nv, nu, 3)); bump = lambda c, w: np.exp(-((np.abs(U) - c) / w) ** 4)
    for j in range(nv):
        fade = np.interp(t[j], [0, .30, .80, 1], [1, 1, .55, .22]); end = smoothstep(.80, 1., t[j]); rail = .0088 * bump(.955, .050) * fade; rib = .0030 * (np.exp(-((np.abs(U) - .42) / .040) ** 2)) * fade * smoothstep(.24, .34, t[j]) * smoothstep(1., .9, t[j]); th = .0016 + .0024 * fade; z = Zs[j] - end * (.020 * U ** 2 * 0 + .030 * np.abs(U) ** 8 + .026 * np.exp(-(U / .16) ** 2)); arch = -.004 * np.cos(U * np.pi / 2) * smoothstep(.2, .5, t[j]); top[j] = np.stack([mid[j] + U * half[j], yc[j] + arch + th + rail + rib, z], 1); bot[j] = np.stack([mid[j] + U * half[j], yc[j] + arch - th - rail * .85 - rib * .6, z], 1)
    V = np.concatenate([top.reshape(-1, 3), bot.reshape(-1, 3)]); N0 = nu * nv; F, UV = [], []; ix = lambda j, i, s: j * nu + i + s * N0
    for s in (0, 1):
        for j in range(nv - 1):
            for i in range(nu - 1): q = [ix(j, i, s), ix(j, i + 1, s), ix(j + 1, i + 1, s), ix(j + 1, i, s)]; q = q[::-1] if s == 0 else q; F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    edge = [(0, i) for i in range(nu)] + [(j, nu - 1) for j in range(1, nv)] + [(nv - 1, i) for i in range(nu - 2, -1, -1)] + [(j, 0) for j in range(nv - 2, 0, -1)]; m2 = len(F)
    for a, b in zip(edge, edge[1:] + edge[:1]): q = [ix(*a, 0), ix(*b, 0), ix(*b, 1), ix(*a, 1)]; F += [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]
    F = np.array(F); UV = np.zeros((len(F), 3, 2)); h = m2 // 2; UV[:h] = V[F[:h]][..., [0, 2]]; UV[h:m2] = V[F[h:m2]][..., [0, 2]] + [.6, 0]; run = np.concatenate([[0], np.cumsum([np.linalg.norm((top[a] - top[b])) for a, b in zip(edge, edge[1:] + edge[:1])])])
    for i in range(len(edge)): a, b = run[i], run[i + 1]; UV[m2 + 2 * i] = [(a, .9), (b, .9), (b, .904)]; UV[m2 + 2 * i + 1] = [(a, .9), (b, .904), (a, .904)]
    bl = Part('blade', V, F, UV, np.zeros((len(V), len(NAMES)))); nn = geom.normals(V, F)
    if nn[:N0, 1].mean() < 0: bl.F = bl.F[:, ::-1]; bl.UV = bl.UV[:, ::-1]
    bl.N = geom.normals(V, bl.F); u2 = np.tile(np.tile(U, nv), 2); bl.attr = dict(u=u2, v=np.tile(np.repeat(t, nu), 2), over=np.r_[np.ones(N0), np.zeros(N0)]); VB = V.copy(); VB[:, 2] = np.where(V[:, 2] < toe, V[:, 2] * scale, V[:, 2] - toe + tb); VB[:, 0] = V[:, 0] - ring[-8][:, 0].mean() + rb[-8][:, 0].mean()
    # spring strap round the heel
    def heel(k):
        from scipy.spatial import ConvexHull
        P = suit.low_rings(k)[0].reshape(-1, 3); q = P[(np.abs(P[:, 1] - .047) < .012) & (P[:, 2] < .035)]; hh = ConvexHull(q[:, [0, 2]]).equations; a = np.radians(np.linspace(-104, 104, 25)); d = np.stack([np.sin(a), -np.cos(a)], 1); c = np.array([0, .020]); den = d @ hh[:, :2].T; rad = np.where(den > 1e-6, -(hh[:, 2] + hh[:, :2] @ c) / np.maximum(den, 1e-6), 9).min(1) + .0058; rad = gaussian_filter1d(rad, 2.2, mode='nearest'); return np.stack([c[0] + d[:, 0] * rad, .050 - .020 * smoothstep(.9, 1.8, np.abs(a)), c[1] + d[:, 1] * rad], 1)
    ha, hb = (sd.curve(heel(k), 15) for k in KEYS); sa, sb = tube('spring', ha, .0042, 6, np.zeros((15, len(NAMES)))), tube('spring', hb, .0042, 6, np.zeros((15, len(NAMES)))); sb.F = sa.F
    out = []; base = matte((30, 32, 33), .50, 111, salt=.5, wear=.6)

    def pocket_s(ctx):
        P = (ctx['P'] - O0) @ C0; r = matte((32, 34, 35), .58, 112, salt=.55)(ctx); x, y, z = P.T; rib = smoothstep(.35, .65, np.sin(z / .0085 * np.pi + np.abs(x) * 30)) * smoothstep(.090, .10, z) * smoothstep(.012, .016, y); sole = y < -.0040; tr = smoothstep(-.2, .3, np.sin((z + np.abs(x) * .6) / .0070 * np.pi)); r['hgt'] = r['hgt'] + np.where(sole, tr * .0012, rib * .0006); r['color'] = r['color'] * np.where(sole, .75 + .25 * tr, 1 + .12 * rib)[:, None]; return r

    def blade_s(ctx):
        u, v = ctx['u'], ctx['v']; r = base(ctx); a = np.abs(u); pan = smoothstep(.885, .865, a) * smoothstep(.27, .29, v) * smoothstep(.985, .97, v); lane = smoothstep(.36, .34, a) * pan; b = grime(ctx['P'], 118)[1]; r['color'] = r['color'] * (1 - pan[:, None]) + col(43, 46, 47) * np.exp((b - .5) * .35)[:, None] * pan[:, None]; r['color'] = r['color'] * (1 - lane[:, None]) + col(56, 60, 61) * np.exp((b - .5) * .4)[:, None] * lane[:, None]; r['rough'] = r['rough'] + .10 * pan; st = smoothstep(.55, .85, np.sin(v * 230)) * smoothstep(.72, .60, a) * smoothstep(.36, .42, a) * pan; vent = smoothstep(.10, .06, np.abs(np.mod(a * 3.2, 1) - .5)) * smoothstep(.150, .165, v) * smoothstep(.255, .240, v) * (a < .80); r['hgt'] = r['hgt'] + st * .0005 - vent * .0018 - .0006 * (np.exp(-((a - .875) / .012) ** 2)) * smoothstep(.27, .29, v); r['color'] = r['color'] * (1 - .70 * vent[:, None]); r['ao'] = 1 - .5 * vent; sc = smoothstep(.78, .82, nz_(np.stack([u * .1, v * .02, 0 * u], 1) + 4.4, 120)) * .5; r['color'] = r['color'] * (1 - .25 * sc[:, None]) + .10 * .25 * sc[:, None]; return r
    spring = lambda ctx: (lambda r, w: {**r, 'hgt': r['hgt'] + w * .0007, 'color': r['color'] * (.55 + .45 * w)[:, None]})(metal((.55, .55, .53), .30, 114, rust=.3)(ctx), np.sin(ctx['run'] / .0017 * np.pi) * .5 + .5)

    def add(p, Pb, sh, ppm, lodw, Nb=None):
        Wa, Wb = fin_weights(r0, p.P, toe, 0), fin_weights(r1, Pb, tb, 0); q = p.copy(); q.P, q.W = O0 + p.P @ C0.T, Wa; q.N = p.nrm() @ C0.T; q.attr = getattr(p, 'attr', {}); q.shader = sh; q.lodw = lodw; q.charts = geom.metric_charts(p, ppm); nb = geom.normals(Pb, p.F) @ C1.T; out.append(mirrored(Item(q, (O1 + Pb @ C1.T, nb, Wb))))
    add(A, PB, pocket_s, 560, 1.); add(la, lb.P, matte((30, 32, 33), .55, 115), 520, .8); add(bl, VB, blade_s, 520, .85); add(sa, sb.P, spring, 520, .9)
    # the coloured mark near the tip, over and under the blade
    j0, j1 = int(np.argmin(np.abs(t - .80))), int(np.argmin(np.abs(t - .92))); i0, i1 = nu // 2 + 2, nu // 2 + 5
    for c, key in enumerate(KEYS):
        Vs, Fs, Us = [], [], []
        for s, g, sg in ((0, top, 1), (1, bot, -1)):
            q = np.array([g[j, i + (j - j0) * 0] for j in range(j0, j1 + 1) for i in (i0, i1)]) + [0, .0017 * sg, 0]; n0 = len(np.concatenate(Vs)) if Vs else 0; Vs.append(q)
            for j in range(j1 - j0): a, b, cc, d = n0 + 2 * j, n0 + 2 * j + 1, n0 + 2 * j + 3, n0 + 2 * j + 2; f = [[a, cc, b], [a, d, cc]]; f = f if s == 0 else [x[::-1] for x in f]; Fs += f; Us += [[np.concatenate(Vs)[i][[0, 2]] for i in x] for x in f]
        Vs = np.concatenate(Vs); m = Part('mark_' + 'ab'[c], Vs, Fs, Us, np.zeros((len(Vs), len(NAMES)))); Vb = Vs.copy(); Vb[:, 2] = Vs[:, 2] - toe + tb; Vb[:, 0] = Vs[:, 0] - ring[-8][:, 0].mean() + rb[-8][:, 0].mean(); add(m, Vb, matte(suit.LOOK[key]['panel'], .50, 116 + c, salt=.5, wear=.8), 260, 3.); out[-1].only = 'ab'[c]
    return out


# ---------------------------------------------------------------- one atlas, two sizes of diver


def flatten(x): return [i for a in x for i in (flatten(a) if isinstance(a, (list, tuple)) else [a])]


def export(out, draft=False):
    M, S, F = flatten([mask()]), flatten(tank_set()), flatten([fins()]); items = M + S + F; kind = np.array([0] * len(M) + [1] * len(S) + [2] * len(F)); parts = [i.p for i in items]; r = people.person(KEYS[0]); g = Group('gear', parts, 1024, 700., margin=3); w = wearer(KEYS[0])
    cfg = dict(ao_dist=.09, bump=1., ao_color=.35, seed=9, tris={'gear': [8900, 4000]}); simplify([g], r, cfg); c, n, o = bake(g, r, cfg, geom.bvh(parts + [w['suit'], w['head']] + suit.boots(r)[0]), draft, None); G = glb.Glb(); half = lambda im: np.asarray(Image.fromarray(im).resize((im.shape[1] // 2, im.shape[0] // 2), Image.LANCZOS)); m = G.material('gear', color=G.image(c, name='gear_color'), normal=G.image(n, name='gear_normal'), orm=G.image(half(o), name='gear_orm'))
    # the same triangles for both divers: only the positions, normals and weights differ
    PB, NB, WB = (np.concatenate([i.B[j] for i in items]) for j in range(3)); own = g.vown; info = {}; r2 = {k: people.person(k) for k in KEYS}; only = np.array([getattr(i, 'only', '') for i in items]); C = people.canonical()['rest']; ids = {}; J = r2[KEYS[0]]['J']
    need = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [b + q for b in ('clavicle', 'upperarm', 'lowerarm', 'thigh', 'calf', 'foot', 'ball') for q in ('_l', '_r')]
    for b in NAMES:
        if b in need: p = people.PARENT[b]; R = C[b] if p is None else C[p].T @ C[b]; t = J[b] if p is None else C[p].T @ (J[b] - J[p]); ids[b] = G.node(b, ids[p] if p else None, translation=np.round(t, 6).tolist(), rotation=anims.m2q(R).round(7).tolist())
    keep = np.array([IX(b) for b in need])

    def prim(sel, k, rigid=None):
        I = g.lods[0][sel[own[g.lods[0][:, 0]]]]; u, inv = np.unique(I, return_inverse=True); v = g.vi[u]; P, N, W = (g.P, g.N, g.W) if k == 0 else (PB, NB, WB); uv = g.vuv[u].copy(); uv[:, 1] = 1 - uv[:, 1]
        if rigid is not None: return G.prim(P[v] - rigid, N[v], inv.reshape(-1, 3), m, uv), len(I), None
        Q = W[v]; lost = 1 - Q[:, keep].sum(1); Q = Q.copy(); Q[:, IX('spine_03')] += np.maximum(lost, 0) * (lost > 1e-6); Q = Q[:, keep]; used = np.where(Q.max(0) > .01)[0]; j, wt = top4(Q[:, used]); return G.prim(P[v], N[v], inv.reshape(-1, 3), m, uv, j, wt), len(I), [need[i] for i in used]
    a, t, _ = prim(kind == 0, 0, J['head']); G.node('gear_mask_head', None, mesh=G.mesh('gear_mask_head', [a])); info['gear_mask_head'] = t
    for s, nm in ((1, 'gear_set_'), (2, 'gear_fins_')):
        for k, q in enumerate('ab'):
            a, t, js = prim((kind == s) & ((only == '') | (only == q)), k); ibm = np.linalg.inv(people.rest_matrices(r2[KEYS[k]]))[[IX(b) for b in js]]; sk = G.skin('skin_' + nm + q, [ids[b] for b in js], ibm, ids['root']); name = 'gear_fins' if nm + q == 'gear_fins_a' else nm + q; G.node(name, None, mesh=G.mesh(name, [a]), skin=sk); info[name] = t
    G.save(out); log('gear', info, 'worn', info['gear_mask_head'] + info['gear_set_a'] + info['gear_fins']); json.dump(info, open(mh.RAW + '/out/gear.json', 'w'))
    for x, y in (('c', c), ('n', n), ('o', o)): Image.fromarray(y).save(f'{mh.RAW}/renders/gear_{x}.png')


if __name__ == '__main__': os.makedirs(mh.RAW + '/out', exist_ok=True); export(mh.RAW + '/out/gear.glb', '--draft' in sys.argv)
