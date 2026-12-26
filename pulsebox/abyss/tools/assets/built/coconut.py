# coconut (brown husk, and a green one): slightly three-sided husk with a dried cap, fibres in the texture
import numpy as np
from kit import *
from tex import *
import ph
def maps(green):
    rng = np.random.default_rng(6 if green else 2); w, h = 512, 512; f = fbm(h, w, 1.5, 70, rng, 3) if False else np.rot90(fbm(w, h, 60, 1.3, rng, 4), 1); f2 = np.rot90(fbm(w, h, 26, .8, rng, 2), 1); b = fbm(h, w, 70, 70, rng, 4); Y = np.linspace(0, 1, h)[:, None]
    # u wraps round the nut: make the noise periodic by blending the ends
    k = sstep(0, 64, np.arange(w))[None]; per = lambda a: a * k + np.roll(a, w // 2, 1) * (1 - k); f, f2, b = per(f), per(f2), per(b)
    if green: c = np.array([.47, .52, .20]) * (1 + .05 * f + .10 * b)[..., None]; c = lerp(c, np.array([.60, .55, .26]), sstep(.1, 1.1, b)[..., None] * .55); sc = sstep(.55, .75, f * .55 + b * .6 + f2 * .25); c = lerp(c, np.array([.44, .33, .20]), sc[..., None] * .8); hh = f * .12 + sc * -.6; ro = .42 + .35 * sc
    else: c = np.array([.44, .335, .235]) * (1 + .30 * f + .16 * f2 + .12 * b)[..., None]; c = lerp(c, np.array([.60, .52, .40]), (sstep(.35, 1.2, f2 + .5 * b) * .55)[..., None]); c = lerp(c, np.array([.20, .145, .10]), (sstep(.5, 1.3, -f + .3 * b) * .6)[..., None]); hh = f * 1.1 + f2 * .8; ro = .9 - .05 * f
    cap = sstep(.085, .06, Y + .012 * b); c = lerp(c, np.array([.30, .23, .15]) * (1 + .3 * f)[..., None], cap[..., None]); n = addn(np.dstack([np.zeros((h, w)), np.zeros((h, w)), np.ones((h, w))]), slope(hh, .55)); orm = np.dstack([np.clip(.88 + .10 * f - .35 * cap, 0, 1), np.clip(lerp(ro, .9, cap), 0, 1) * np.ones((h, w)), np.zeros((h, w))])
    return png(np.clip(c, 0, 1)), png(n * .5 + .5), png(orm[::2, ::2])
def nut(seg, rings, green, rng):
    g = Geo(); t = np.linspace(0, 1, rings); a = np.linspace(0, 2 * np.pi, seg + 1); R = .098 if not green else .104; H = .145 if not green else .140
    r = np.sin(np.pi * t) ** .82 * (1 + .10 * (t - .5)) * R; y = np.cos(np.pi * t) * H * (1 - .05 * np.sin(np.pi * t)); y[0] -= .008; tri_ = 1 + .055 * np.cos(3 * a)[None] * np.sin(np.pi * t)[:, None]; b = 1 + .02 * np.sin(2 * a + 1)[None] * np.sin(2 * np.pi * t)[:, None]
    P = np.stack([r[:, None] * tri_ * b * np.cos(a), np.broadcast_to(y[:, None], (rings, seg + 1)), r[:, None] * tri_ * b * np.sin(a)], -1); g.grid(P, np.stack(np.broadcast_arrays(np.linspace(0, 1, seg + 1)[None], t[:, None]), -1), 'coconut', N=unit(np.stack([P[..., 0] / R ** 2, P[..., 1] / H ** 2, P[..., 2] / R ** 2], -1)), C=np.broadcast_to(lerp(.8, 1, sstep(-.13, .05, P[..., 1]))[..., None], P.shape), wrap_j=True)
    # cap: three dried lobes round the stalk scar
    if seg > 8:
        for k in range(3):
            q = k * 2.094 + .5; d = v3(np.cos(q), 0, np.sin(q)); s = v3(-np.sin(q), 0, np.cos(q)); u = np.linspace(0, 1, 4); L = np.stack([np.outer(.012 + u * .044, d) + s * (w_ * .026) * np.sin(np.pi * (.25 + .62 * u))[:, None] + UP[None] * (np.interp(.012 + u * .044, r[:rings // 2], y[:rings // 2])[:, None] + .003 + .006 * np.sin(np.pi * u)[:, None] - .0025 * abs(w_)) for w_ in (-1, 0, 1)], 1); g.grid(L, np.stack(np.broadcast_arrays(np.linspace(.1, .3, 3)[None] + k * .3, (.005 + .05 * u)[:, None]), -1), 'coconut', flip=False, C=np.full(L.shape, .8))
        pole(g, [(0, H - .014, 0), (.002, H + .012, .001)], [.013, .010], 6, Row(.0, .06, .06, .5), 'coconut', caps='b')
    orient(g); return g.move((0, 0, 0), rotm((1, 0, 0), 78)) 
def main():
    for name, green in (('coconut', False), ('coconut_green', True)):
        c, n, o = maps(green); G = [nut(20, 12, green, None), nut(9, 6, green, None)]; lo = min(q['P'][:, 1].min() for q in G[0].p); [g.move((0, -lo, 0)) for g in G]; print(name, [g.tris for g in G], *[np.round(b, 3) for b in G[0].bounds()])
        write_glb(str(ph.RAW / f'{name}.glb'), [Node(f'{name}_LOD{i}', g) for i, g in enumerate(G)], {'coconut': Mat(name, c, n, o)})
if __name__ == '__main__': main()
