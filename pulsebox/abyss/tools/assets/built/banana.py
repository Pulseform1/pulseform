# banana_plant: 3 m, torn leaves. Same COLOR_0 meaning as the palms (R sway, G phase per leaf, B openness)
import numpy as np
from kit import *
from kit import _hemi
import leaves, ph
M = 'leaf'
def midrib(l, n):
    f = np.linspace(0, 1, n); th = np.radians(l['el'] - l['bend'] * f ** 1.5); az = np.radians(l['az'] + l['side'] * f); d = np.stack([np.cos(th) * np.sin(az), np.sin(th), np.cos(th) * np.cos(az)], 1); p = l['o'] + np.vstack([[0, 0, 0], np.cumsum((d[1:] + d[:-1]) / 2, 0) / (n - 1)]) * l['L']; h = np.stack([np.sin(az), 0 * az, np.cos(az)], 1); S = unit(np.cross(np.broadcast_to(UP, d.shape), d)); r = np.radians(l['roll'] * f)[:, None]; N = unit(np.cross(d, S)); return f, p, d, S * np.cos(r) + N * np.sin(r), N * np.cos(r) - S * np.sin(r)
def sway(l, f, t=0.): return np.clip(l['r0'] + (1 - l['r0']) * (.15 * f + .60 * f ** 1.6 + .25 * t), 0, 1)
def leaf(g, l, A, L, rng):
    """blade in separate flaps between the tears, each hanging a little differently"""
    fs, p, T, S, N = midrib(l, 41); at = lambda x: [np.stack([np.interp(x, fs, a[:, k]) for k in range(3)], -1) for a in (p, T, S, N)]; pet = .20 if L < 2 else .05; k = l['L'] / 2.45; pa = A['old' if l['old'] else 'leaf']; W = .30 * l['w'] * k
    x = np.array([0, .08, pet, .45, .7, .97]) if L == 0 else np.array([0, pet, .6, .97])
    if L < 2:   # stalk and midrib
        o, t, s, n = at(x); r = np.interp(x, [0, .08, pet, 1], [.045, .026, .020, .004]) * k; ro = A['stem']; q = np.stack([o + s * r[:, None], o - n * r[:, None] * .9, o - s * r[:, None]], 1); C = np.ones(q.shape); C[..., 0] = sway(l, x)[:, None]; C[..., 1] = l['ph']; g.grid(q, np.stack(np.broadcast_arrays((x * l['L'] / 2.)[:, None], np.array([ro.v0, .5 * (ro.v0 + ro.v1), ro.v1])[None]), -1), M, N=np.stack([s, -n, -s], 1), C=C, tag='leaf')
    m = (11, 5, 3)[L]; cr = (2, 1, 1)[L]; w = np.array([0, .5, 1.]) if cr == 2 else np.array([0, 1.])
    for sd in (1, -1):
        cuts = np.linspace(0, 1, m + 1); cuts[1:-1] += rng.uniform(-.3, .3, m - 1) / m
        for i in range(m):
            a, b = cuts[i], cuts[i + 1]; dr = l['droop'] * (1 + (rng.normal(0, .34) if L == 0 else 0)) + (rng.uniform(0, .5) if L == 0 and rng.random() < .25 else 0); lag = rng.normal(0, .02) if L == 0 else 0; P, uv, C, Nn = [], [], [], []
            for e in (a, b):
                xx = pet + (1 - pet) * e; o, t, s, n = at(xx); row, u_, c_, n_ = [], [], [], []
                for q in w: th = np.radians(l['fold']) - dr * q; dist = q * W; y = dist * (np.sinc((dr * q) / np.pi / 2)); v = s * sd * np.cos(th) + n * np.sin(th) - UP * .28 * dr * q; row.append(o + unit(v) * dist + t * (dist * .30 * q + lag * q)); u_.append(pa.uv(e, .5 + sd * .5 * q)); c_.append([sway(l, xx, q * .7), l['ph'], 1]); n_.append(unit(n * np.cos(dr * q) + s * sd * np.sin(dr * q) * .8 + UP * .25))
                P.append(row); uv.append(u_); C.append(c_); Nn.append(n_)
            g.grid(np.array(P), np.array(uv), M, N=np.array(Nn), C=np.array(C), tag='leaf')
def plant(A):
    rng = np.random.default_rng(17); G = [Geo(), Geo(), Geo()]; stems = [((0, 0, 0), (.06, 1.52, .03), .105, 9, 1.0), ((.34, 0, -.20), (.44, .62, -.27), .052, 5, .50), ((-.26, 0, .24), (-.36, .40, .32), .040, 4, .36)]; r0 = .14
    for j, (a, b, rad, n, k) in enumerate(stems):
        a, b = np.array(a), np.array(b); az0 = rng.uniform(0, 360); ls = []
        for i in range(n):
            f = i / max(1, n - 1); az = az0 + i * 142 + rng.normal(0, 10); ls.append(dict(az=az, el=np.interp(f, [0, .3, .7, 1], [84, 68, 48, 22]) + rng.normal(0, 4), bend=np.interp(f, [0, .4, 1], [18, 62, 96]) + rng.normal(0, 6), side=rng.normal(0, 9), roll=rng.normal(0, 16), L=np.interp(f, [0, .3, 1], [1.75, 2.15, 1.95]) * k * rng.uniform(.94, 1.05), w=np.interp(f, [0, .25, 1], [.55, .95, 1.]), droop=np.interp(f, [0, .4, 1], [.15, .55, .95]), fold=np.interp(f, [0, 1], [42, 14]), old=f > .72 and j == 0, ph=rng.random(), r0=r0, o=b + v3(np.sin(np.radians(az)), 0, np.cos(np.radians(az))) * rad * .35 - UP * .05 * f * k))
        for L in range(3):
            m, sd = ((8, 10), (4, 6), (2, 4))[L]; t = np.linspace(0, 1, m); p = a + (b + UP * .10 * k - a) * t[:, None] + np.outer(np.sin(np.pi * t) * .02, [1, 0, .5]); p[0] -= UP * .25; r = lerp(rad * 1.25, rad * .62, t ** .8) * (1 + (.03 * np.sin(np.arange(m) * 2.3) if L == 0 else 0)); C = np.ones((m, sd + 1, 3)); C[..., 0] = (r0 * t ** 1.6)[:, None]; C[..., 1] = 0
            if L < 2 or j == 0: pole(G[L], p, r, sd, A['stem'], M, .1 + j * .3, C=C, tag='stem', vrep=2 if L == 0 else 1)
            for i, l in enumerate(ls):
                if L == 2 and (j > 0 and i % 2): continue
                leaf(G[L], l, A, L, np.random.default_rng(900 + 31 * j + i))
        if j == 0:   # dry leaves hanging down the stem
            for i in range(5):
                q = np.radians(az0 + i * 72 + rng.normal(0, 15)); d = v3(np.sin(q), 0, np.cos(q)); s = v3(np.cos(q), 0, -np.sin(q)); h = rng.uniform(.75, 1.15); l_ = rng.uniform(.55, .85); y = np.linspace(0, 1, 5); ro = A['dry']; w = np.interp(y, [0, .2, .6, 1], [.02, .055, .075, .015]); u0 = rng.random()
                for L in (0, 1):
                    kk = [0, 1, 2, 3, 4] if L == 0 else [0, 2, 4]; o = a + (b - a) * (h / 1.5) + d * (rad * .95 + .05 * np.sin(y * 3.) + .03)[:, None] - UP * (y * l_)[:, None]; P = np.stack([o + s * w[:, None] + d * .02 * y[:, None], o - d * .018, o - s * w[:, None] + d * .02 * y[:, None]], 1)[kk]; C = np.ones(P.shape); C[..., 0] = (r0 * h / 1.6 + .25 * y[kk])[:, None]; C[..., 1] = rng.random() if L == 0 else .5; G[L].grid(P, np.stack(np.broadcast_arrays((u0 + y[kk] * l_ / 1.6)[:, None], np.array([ro.v0, (ro.v0 + ro.v1) / 2, ro.v1])[None]), -1), M, N=np.broadcast_to(d, P.shape), C=C, tag='leaf')
    for g in G: g.move(scale=.88); orient(g)
    bvh = occluder([G[0]]); H = np.array([[x * .95, z, y * .95] for x, y, z in _hemi(24)]); H[:, 1] += .12; H = unit(H)
    for g in G:
        for q in g.p:
            P, N = q['P'], q['N']; o = np.empty(len(P)); lf = q['tag'] == 'leaf'
            for i in range(len(P)):
                v = Vector(P[i] + (UP * .04 if lf else N[i] * .03)); t = 0.
                for d in H:
                    if not lf: d = unit(d * .7 + N[i] * .6)
                    h = bvh.ray_cast(v, Vector(d), 1.6)[3]; t += .75 * (1 - h / 1.6) ** .7 if h is not None else 0
                o[i] = 1 - t / len(H)
            q['C'][:, 2] = np.clip(.32 + .78 * o, .3, 1) * (1 if lf else lerp(.7, 1, sstep(-.05, .4, P[:, 1])))
    return G
def main(out):
    A, c, n, o = leaves.cached('banana_atlas'); G = plant(A); print('banana_plant', [g.tris for g in G], *[np.round(b, 2) for b in G[0].bounds()]); write_glb(out, [Node(f'banana_plant_LOD{i}', g) for i, g in enumerate(G)], {M: Mat('leaf', c, n, o, mode='MASK', cutoff=.45, double=True)})
if __name__ == '__main__': main(str(ph.RAW / 'banana_plant.glb'))
