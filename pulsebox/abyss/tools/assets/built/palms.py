# Coconut palms. One recipe of trunk path and frond angles drives all three detail levels: LOD0 has every leaflet as geometry,
# LOD1 bends textured cards through the same leaflet positions, LOD2 keeps half of the fronds with a bolder card.
# COLOR_0: R sway (0 at the ground, 1 at the leaf tips), G random phase per frond, B openness to the sky.
import sys
import numpy as np
from kit import *
from kit import _hemi
import leaves, ph
from leaves import leaf_len, leaf_ang, PET, BLADE, CARD_L, CARD_W

DOWN = v3(0, -1, 0); REACH = .945
def rachis(fr, x):
    """points and frames at share x of the frond (0 crown, 1 end of the card)"""
    f = np.linspace(0, 1, 61); th = np.radians(fr['el'] - fr['bend'] * f ** 1.25); az = np.radians(fr['az'] + fr['side'] * f ** 1.5); d = np.stack([np.cos(th) * np.sin(az), np.sin(th), np.cos(th) * np.cos(az)], 1)
    p = np.vstack([[0, 0, 0], np.cumsum((d[1:] + d[:-1]) / 2, 0) / 60]) * fr['L'] + fr['o']; h = np.stack([np.sin(az), 0 * az, np.cos(az)], 1); S = unit(np.cross(np.broadcast_to(UP, d.shape), d)); N = unit(np.cross(d, S)); r = np.radians(fr['roll'] * f); c, s = np.cos(r)[:, None], np.sin(r)[:, None]; S, N = S * c + N * s, N * c - S * s
    x = np.atleast_1d(np.asarray(x, float)); g = lambda a: np.stack([np.interp(x, f, a[:, k]) for k in range(3)], 1); o = g(p); ex = np.maximum(x - 1, 0)[:, None]; return o + g(d) * ex * fr['L'], unit(g(d)), unit(g(S)), unit(g(N))
def leaflet(fr, T, S, N, s, sg, l, a):
    """directions of the two halves of a leaflet: springing from the stalk, then hanging"""
    k = fr['droop'] * np.interp(s, [0, .3, .8, 1], [.8, 1., .8, .35]); lift = np.radians(fr['lift']); a2 = np.radians(a) * .82; a = np.radians(a)
    d0 = unit(np.cos(a) * T + np.sin(a) * (sg * S * np.cos(lift) + N * np.sin(lift)) + DOWN * k * .28); d1 = unit(np.cos(a2) * T + np.sin(a2) * sg * S * .9 + DOWN * k * 1.15); return d0, d1
def sway(fr, x, t=0.): x = np.clip(x, 0, 1.1); return np.clip(fr['r0'] + (1 - fr['r0']) * (.18 * x + .62 * x ** 1.7 + .24 * t * (.35 + .65 * x)), 0, 1)

def frond0(g, fr, A, n, rng, mat='frond'):
    """leaflets as folded, tapering blades with two bends"""
    dry = fr['dry']; q = fr['L'] / CARD_L; st = A['stalk_dry' if dry else 'stalk']; xs = np.array([0, .035, .10, PET, .32, .5, .68, .84, .97]) if n > 24 else np.array([0, .05, PET, .45, .72, .96]); P, T, S, N = rachis(fr, xs * REACH); w = np.interp(xs, [0, .035, .1, PET, .5, 1], [.062, .040, .026, .019, .012, .003]) * q ** .5; h = w * np.interp(xs, [0, .1, 1], [.45, .8, .9])
    ring = np.stack([P + S * w[:, None], P + N * h[:, None], P - S * w[:, None], P - N * h[:, None] * .9, P + S * w[:, None]], 1); nn = np.stack([unit(S + N * .3), N, unit(-S + N * .3), -N, unit(S + N * .3)], 1); c = np.ones(ring.shape); c[..., 0] = sway(fr, xs)[:, None]; c[..., 1] = fr['ph']; v = np.array([.1, .5, .9, .5, .1])
    g.grid(ring, np.stack(np.broadcast_arrays((xs * REACH)[:, None] * 1., lerp(st.v0, st.v1, v)[None]), -1), mat, N=nn, C=c, tag='leaf')
    Pv, Nv, Uv, Cv, I = [], [], [], [], []; k = 0; names = ['leaf4', 'leaf5'] if dry else ['leaf0', 'leaf1', 'leaf2', 'leaf3']; tone_ = rng.integers(4)
    for i in range(2 * n):
        i, sd = divmod(i, 2); s = np.clip((i + .5 + rng.uniform(-.28, .28)) / n, 0, 1)
        if rng.random() < (.26 if dry else .015): continue
        sg = 1 if sd else -1; x = (PET + BLADE * s) * REACH; o, T, S, N = (a[0] for a in rachis(fr, x)); l = leaf_len(s) * q * rng.uniform(.88, 1.08) * (.8 if dry else 1); a = leaf_ang(s) + rng.normal(0, 4); d0, d1 = leaflet(fr, T, S, N, s, sg, l, a); j = rng.normal(0, .06, 3); d1 = unit(d1 + j)
        wd = (.068 if not dry else .048) * (46 / n) ** .55 * q ** .4 * rng.uniform(.85, 1.15) * (.72 + .28 * min(1, leaf_len(s) / .7)); side = lambda d, r_: unit(np.cross(N * np.cos(r_) + T * np.sin(r_), d)); r1 = rng.normal(0, .25); w0, w1 = side(d0, r1 * .4), side(d1, r1); m = o + d0 * l * .45; e = m + d1 * l * .55; b = o + S * sg * .012 * q
        Pv += [b + w0 * wd * .26, b - w0 * wd * .26, m + w1 * wd * .5, m - w1 * wd * .5, e]; n0, n1 = unit(np.cross(d0, w0)), unit(np.cross(d1, w1)); n0 = n0 * np.sign(n0 @ N or 1); n1 = n1 * np.sign(n1 @ (N + UP * .6) or 1); m0 = unit(n0 * .55 + N * .5 + UP * .2); m1 = unit(n1 * .65 + N * .3 + UP * .25 + S * sg * .15); Nv += [m0, m0, m1, m1, unit(m1 + d1 * .1)]
        p = A[names[(tone_ + (rng.random() < .35) * rng.integers(4)) % len(names)]]; Uv += [*p.uv([0, 0, .45, .45, 1], [.24, .76, .02, .98, .5])]; Cv += [[sway(fr, x, t), fr['ph'], 1] for t in (0, 0, .45, .45, 1)]; f = [[0, 1, 2], [1, 3, 2], [2, 3, 4]]
        if sg * 1 > 0: pass
        I += [[k + a_ for a_ in t] for t in f]; k += 5
    g.add(np.array(Pv), np.array(Nv), np.array(Uv), np.array(I), mat, np.array(Cv), 'leaf')

def card(g, fr, A, stations, cross, name, mat='frond', wide=1.):
    """a frond card bent through the leaflet positions"""
    p = A[name]; q = fr['L'] / CARD_L * 1.; x = np.asarray(stations, float); n = len(x)
    for sg in (1, -1):
        V, UVs, NN, CC = [], [], [], []
        for xi in x:
            s = np.clip((xi / REACH - PET) / BLADE, 0, 1); o, T, S, N = (a[0] for a in rachis(fr, xi)); row, uvr, nr, cr = [o], [(xi, 0)], [unit(N + UP * .25)], [sway(fr, xi)]
            if xi <= PET * REACH * .99: lat = [(.05, None)] * cross
            else: lat = None
            l = leaf_len(s); a = leaf_ang(s); sa, sb = np.sin(np.radians(a)), np.sin(np.radians(a * .82)); wm = .45 * l * sa; wt = wm + .55 * l * sb; we = min(CARD_W / 2, wt * 1.08 + .02)
            for j in range(1, cross + 1):
                if lat: row.append(o + S * sg * .05 * q); uvr.append((xi, .05)); nr.append(N); cr.append(sway(fr, xi)); continue
                tip = j == cross; tau = .45 * l if (not tip and cross > 1) else None
                w = wm if tau is not None else we; ext = 0 if tau is not None else (we - wm) / max(sb, .2); ln = .45 * l * np.cos(np.radians(a)) + ext * np.cos(np.radians(a * .82)); xb = max(xi - ln / CARD_L, PET * REACH * .6); sb_ = np.clip((xb / REACH - PET) / BLADE, 0, 1); ob, Tb, Sb, Nb = (a_[0] for a_ in rachis(fr, xb)); d0, d1 = leaflet(fr, Tb, Sb, Nb, sb_, sg, l, a); disp = (d0 * .45 * l + d1 * ext) * q * (1. if tau is not None else wide)
                row.append(ob + disp); uvr.append((xi, w)); nr.append(unit(np.cross(Tb, d1) * -sg * (1 if tip else .5) * .5 + Nb * .4 + UP * .3 + Sb * sg * .15)); cr.append(sway(fr, xi, .45 if tau is not None else 1.))
            V.append(row); UVs.append([p.uv(u, .5 + sg * w / CARD_W) for u, w in uvr]); NN.append(nr); CC.append([[c, fr['ph'], 1] for c in cr])
        V = np.array(V); f = sg > 0; g.grid(V, np.array(UVs), mat, N=np.array(NN), C=np.array(CC), tag='leaf', flip=f)

def nut(g, c, r, R_, patch, C, k=(5, 6), axis=None, rng=None):
    a, b = k; th = np.linspace(0, np.pi, a); ph_ = np.linspace(0, 2 * np.pi, b + 1); x = np.stack([np.sin(th)[:, None] * np.cos(ph_), np.broadcast_to(np.cos(th)[:, None], (a, b + 1)), np.sin(th)[:, None] * np.sin(ph_)], -1); ax = unit(np.asarray(axis if axis is not None else UP, float)); M = np.stack([*(lambda s: (s, np.cross(s, ax)))(unit(np.cross(ax, [.31, .2, .93]))), ax], 1)[:, [0, 2, 1]]
    P = (x * [r, R_, r]) @ M.T + c; N = unit(x / [r, R_, r]) @ M.T; uv = patch.uv(np.broadcast_to(np.linspace(0, 1, a)[:, None], (a, b + 1)), np.broadcast_to(np.linspace(0, 1, b + 1), (a, b + 1))); g.grid(P, uv, 'frond', N=N, C=np.broadcast_to(C, P.shape), tag='nut', flip=np.sum(np.cross(P[1, 1] - P[1, 0], P[2, 0] - P[1, 0]) * N[1, 0]) < 0)

def palm(cfg, A):
    rng = np.random.default_rng(cfg['seed']); trunk = cfg.get('trunk'); top = np.array(trunk[-1], float) if trunk else np.zeros(3); n = cfg['fronds']; L0 = cfg['L']; fr = []; r0 = cfg.get('r0', .15); az0 = rng.uniform(0, 360)
    for i in range(n):
        f = i / (n - 1); el = np.interp(f, [0, .12, .45, .8, 1], cfg.get('els', [80, 64, 32, 0, -26])) + rng.normal(0, 4); az = az0 + i * 137.5 + rng.normal(0, 7); a = np.radians(az)
        fr.append(dict(el=el, az=az, L=L0 * np.interp(f, [0, .2, .6, 1], [.72, .95, 1., .92]) * rng.uniform(.94, 1.05), bend=np.interp(f, [0, .3, 1], cfg.get('bends', [30, 62, 60])) + rng.normal(0, 7), side=rng.normal(0, 12), roll=rng.normal(0, 26), droop=np.interp(f, [0, .3, 1], [.25, .6, 1.05]) * rng.uniform(.85, 1.15), lift=np.interp(f, [0, .4, 1], [34, 20, 6]), dry=False, ph=rng.random(), r0=r0,
                       o=top + v3(np.sin(a), 0, np.cos(a)) * cfg.get('cr', .085) + UP * np.interp(f, [0, 1], cfg.get('oy', [.22, -.42]))))
    for i in range(cfg.get('dry', 0)):
        az = az0 + 60 + i * 360 / cfg['dry'] + rng.normal(0, 18); a = np.radians(az); fr.append(dict(el=rng.uniform(-46, -30), az=az, L=L0 * rng.uniform(.72, .88), bend=rng.uniform(26, 42), side=rng.normal(0, 8), roll=rng.normal(0, 40), droop=1.6, lift=0, dry=True, ph=rng.random(), r0=r0, o=top + v3(np.sin(a), 0, np.cos(a)) * .10 - UP * rng.uniform(.5, .62)))
    G = [Geo(), Geo(), Geo()]
    if trunk:
        r1, r2, bole = cfg['r']; ln = arclen(spline(trunk, 60))[-1]
        for L, (m, sides) in enumerate(((cfg.get('rings', 26), 10), (11, 7), (5, 4))):
            t = np.linspace(0, 1, m) ** (1.25 if L else 1.12); base = spline(trunk, 200); p = np.stack([np.interp(t, np.linspace(0, 1, 200), base[:, k]) for k in range(3)], 1); h = t * ln; r = lerp(r1, r2, t ** .8) + bole * np.exp(-np.maximum(h - .35, 0) / .42); r = r * (1 + (rng.normal(0, .018, m) if L == 0 else 0)); C = np.zeros((m, sides + 1, 3)); C[..., 0] = (r0 * t ** 2)[:, None]; S, U_, T = frames(p); a = np.linspace(0, 2 * np.pi, sides + 1)
            wob = 1 + (.05 * np.sin(a * 3 + 1)[None] * np.exp(-h / .6)[:, None] if L < 2 else 0); rr = r[:, None] * wob * np.ones(sides + 1); P = p[:, None] + S[:, None] * (rr * np.cos(a))[..., None] + U_[:, None] * (rr * np.sin(a))[..., None]; N = S[:, None] * np.cos(a)[None, :, None] + U_[:, None] * np.sin(a)[None, :, None] - T[:, None] * np.gradient(r, h)[:, None, None]
            uv = np.stack(np.broadcast_arrays((h / 2. + cfg['seed'] * .37)[:, None], np.linspace(0, 1, sides + 1)[None]), -1); C[..., 2] = 1; G[L].grid(P, uv, 'bark', N=N, C=C, tag='trunk')
        for L, sides in ((0, 9), (1, 6), (2, 4)):   # fibrous sheath round the leaf bases
            pf = [(r2 * .97, -.95), (r2 * 1.12, -.72), (r2 * 1.42, -.45), (r2 * 1.5, -.15), (r2 * 1.05, .10), (.02, .30)] if L == 0 else [(r2 * .97, -.9), (r2 * 1.45, -.4), (r2 * 1.35, 0), (.03, .28)] if L == 1 else [(r2 * 1.1, -.75), (r2 * 1.7, -.2), (.03, .55)]; f = A['fibre']; y0, y1 = pf[0][1], pf[-1][1]
            lathe(G[L], pf, sides, lambda k, a, r, y: np.moveaxis(f.uv(np.full_like(a, (y - y0) / (y1 - y0)), 1 - abs(2 * a - 1)), -1, 0), 'frond', tuple(top), C=np.array([r0, 0, .8]), tag='sheath')
        for b in range(cfg.get('bunches', 3)):   # coconuts on short stalks under the crown
            a = np.radians(az0 + 40 + b * 360 / cfg['bunches'] + rng.normal(0, 15)); d = v3(np.sin(a), 0, np.cos(a)); c0 = top + d * (r2 * 1.5 + .08) - UP * .50; ripe = rng.random()
            for k in range(cfg.get('nuts', 4)):
                an = a + rng.normal(0, .5); c = c0 + v3(np.sin(an), 0, np.cos(an)) * rng.uniform(.02, .16) + UP * (-.17 * (k // 2) - rng.uniform(0, .08)); R_ = rng.uniform(.14, .17); pa = A[['nut_green', 'nut_green', 'nut_ripe', 'nut_brown'][int(min(3, ripe * 2.2 + rng.random() * 1.3))]]; ax = unit(UP + rng.normal(0, .35, 3)); C = np.array([r0, 0, rng.uniform(.6, .9)])
                nut(G[0], c, R_ * .80, R_, pa, C, (5, 6), ax)
                if k % 2 == 0: nut(G[1], c - UP * .05, R_ * 1.05, R_ * 1.15, pa, C, (4, 4), ax)
        for L in (0,):
            for b in range(4): a = np.radians(az0 + 15 + b * 90 + rng.normal(0, 15)); f = dict(el=35., az=np.degrees(a), L=.9, bend=95., side=0, roll=0, droop=0, lift=0, dry=True, ph=0, r0=r0, o=top - UP * .30 + v3(np.sin(a), 0, np.cos(a)) * r2 * 1.3); p, T, S, N = rachis(f, np.linspace(0, 1, 5)); st = A['stalk_dry']; pole(G[L], p, np.array([.016, .014, .012, .009, .005]), 3, st, 'frond', C=np.array([r0, 0, .75]), tag='stalk')
    nl = cfg.get('leaflets', 46)
    for i, f in enumerate(fr): frond0(G[0], f, A, nl if not f['dry'] else nl // 2, np.random.default_rng(cfg['seed'] * 100 + i))
    st1 = np.array([0, PET, .30, .44, .58, .72, .86, .995]) * [0, REACH, 1, 1, 1, 1, 1, 1] if cfg['fronds'] < 24 else np.array([0, PET * REACH, .33, .5, .67, .84, .995])
    for f in fr: card(G[1], f, A, st1, 2, 'dry' if f['dry'] else 'card')
    m = cfg.get('far', 11); live = [f for f in fr if not f['dry']]; pick = [live[int(round(k))] for k in np.linspace(1, len(live) - 1, m)] + [f for f in fr if f['dry']][:1]
    for f in pick: card(G[2], dict(f, droop=f['droop'] * .9), A, np.array([.03, .30, .62, .995]), 1, 'far_dry' if f['dry'] else 'far', wide=1.12)
    for g in G: orient(g, ('leaf', 'nut'))
    # sky openness from the full model, softened because leaves let light through
    bvh = occluder([G[0]]); H = np.array([[x * .95, z, y * .95] for x, y, z in _hemi(20)]); H[:, 1] += .15; H = unit(H)
    for L, g in enumerate(G):
        for q in g.p:
            P = q['P']; out = np.empty(len(P)); Nn = q['N']; leaf = q['tag'] == 'leaf'
            for i in range(len(P)):
                o = P[i] + (UP * .05 if leaf else Nn[i] * .03); t = 0.; vo = Vector(o)
                for d in H:
                    if not leaf: d = unit(d * .7 + Nn[i] * .6)
                    h = bvh.ray_cast(vo, Vector(d), 2.6)[3]
                    if h is not None: t += .75 * (1 - h / 2.6) ** .7
                out[i] = 1 - t / len(H)
            q['C'][:, 2] = np.clip(.30 + .80 * out, .3, 1) * np.clip(q['C'][:, 2], 0, 1)
            if q['tag'] == 'trunk': q['C'][:, 2] *= lerp(.72, 1, sstep(-.1, .5, P[:, 1]))
    return G

PALMS = {
    'palm_a': dict(seed=5, trunk=[(0, -.45, 0), (.28, 1.2, .05), (.95, 3.7, .12), (1.52, 6.2, .10), (1.74, 8.25, 0)], r=(.165, .105, .17), fronds=22, dry=4, L=4.6, leaflets=42, bunches=3, nuts=5, far=14),
    'palm_b': dict(seed=9, trunk=[(0, -.45, -.25), (.03, .60, .66), (.09, 2.1, 2.15), (.15, 3.9, 3.45), (.13, 5.75, 4.05)], r=(.17, .11, .19), fronds=21, dry=3, L=4.2, leaflets=44, bunches=3, nuts=5, far=14, rings=22),
    'palm_c': dict(seed=14, trunk=[(0, -.45, 0), (-.05, 2.0, .06), (-.28, 5.1, .25), (-.30, 8.1, .30), (-.05, 10.4, .20)], r=(.135, .088, .13), fronds=20, dry=5, L=4.1, leaflets=43, bunches=2, nuts=5, far=13, rings=28),
    'palm_young': dict(seed=21, fronds=11, L=3.1, leaflets=32, els=[86, 80, 68, 52, 34], bends=[26, 48, 66], oy=[.02, -.05], cr=.05, r0=.04, far=9),
}
def main(names):
    A, fc, fn, fo = leaves.cached('frond_atlas'); bc, bn, bo = leaves.cached('bark_maps'); mats = {'bark': Mat('bark', bc, bn, bo), 'frond': Mat('frond', fc, fn, fo, mode='MASK', cutoff=.42, double=True)}
    for nme in names:
        G = palm(PALMS[nme], A); print(nme, [g.tris for g in G], 'size', *[np.round(b, 2) for b in G[0].bounds()]); write_glb(str(ph.RAW / f'{nme}.glb'), [Node(f'{nme}_LOD{i}', g) for i, g in enumerate(G)], mats)
if __name__ == '__main__': main(sys.argv[1:] or list(PALMS))
