"""Look of each person: skin blend and tone, eyes, brows, hair and triangle budgets."""
import numpy as np
import mh, hair
from geom import unit
from atlas import smoothstep

HAIR = 'makehuman_system_assets/hair/'


def lip(r):
    import people
    return r['v'][people.lip_ring()][:, 1].mean() - .001


def hair_a(r):
    """short dark crop, brushed forward and a little to the side"""
    hl = hair.Hairline(r, lambda X: .002 - .013 * smoothstep(.045, .025, np.abs(X[:, 0])) * smoothstep(-.06, -.02, X[:, 2]) + .004 * np.exp(-(((np.abs(X[:, 0]) - .056) / .014) ** 2)) * (X[:, 1] > .03) * (X[:, 2] > -.05)); sh = hair.shell(r, HAIR + 'short02', hl, thick=.72, near=.040); sh.shader = hair.photo(sh, (50, 36, 27), tip=(66, 48, 35), seed=1)
    flow = lambda X: unit(X - [-.012, .098, -.135]) * .8 + np.array([.25, 0, .25]) * smoothstep(.05, .10, X[:, 1:2]) + np.array([0, -.9, -.05]) * smoothstep(.09, .03, X[:, 1:2])
    return [sh] + hair.fringe(r, hl, sh, (76, 55, 41), flow=flow, seed=4, shade=(.72, 1.))


def pulled_back(r, tone, tip, tail, seed, shift, grey=0., edge=(76, 55, 41), n=((95, 26), (30, 10))):
    """hair combed back into a tie at the back of the head"""
    from wear import pieces
    import geom, people
    hl = hair.Hairline(r, shift); p = hair.cards(r, HAIR + 'ponytail01', 'h'); e = hl.eye; keep = np.zeros(len(p.F), bool); tl = np.zeros(len(p.F), bool)
    for m in pieces(p):
        y = p.P[np.unique(p.F[m])] - e
        if y[:, 1].min() < -.15: tl |= m
        else: keep |= m
    cap = hair.shell(r, HAIR + 'ponytail01', hl, 'cap', thick=.92, near=.022, floor=.0020, sel=lambda uv, x: keep); cap.shader = hair.photo(cap, tone, tip=tip, seed=seed, contrast=1.05, edge=.005, grey=grey); out = [cap]
    if tail:
        t = hair.cards(r, HAIR + 'ponytail01', 'tail', lambda uv, x: tl); t.hl = None; t.scalp = False; t.twoside = True; t.N = tail_normals(t); t.shader = hair.photo(t, tone, tip=tail, seed=seed + 1, contrast=1.15, grey=grey); out.append(t)
    root = np.array([-.003, .050, -.170]); flow = lambda X: unit(root - X)
    return out + hair.fringe(r, hl, cap, edge, flow=flow, seed=seed, n=n, edge_len=.024, top_len=.034, width=.0065, lift=(4, 3), top=.03, shade=(.72, 1.), fill=(110, 34)), hl


def tail_normals(t):
    """normals of a round bundle: away from the tail's centre line, so every card is lit like one volume"""
    from scipy.ndimage import gaussian_filter1d
    y = t.P[:, 1]; b = np.linspace(y.min(), y.max(), 24); i = np.clip(np.digitize(y, b) - 1, 0, 22); c = np.array([t.P[i == k].mean(0) if (i == k).any() else [np.nan] * 3 for k in range(23)]); ok = ~np.isnan(c[:, 0]); c = np.stack([np.interp(np.arange(23), np.where(ok)[0], c[ok, k]) for k in range(3)], 1); c = gaussian_filter1d(c, 1.5, axis=0, mode='nearest'); d = t.P - c[i]; d[:, 1] *= .2; return unit(unit(d) + np.array([0, .15, 0]))


def hair_b(r):
    """dark brown ponytail with sun-bleached ends"""
    return pulled_back(r, (47, 32, 24), (66, 45, 32), (104, 72, 47), 11, lambda X: -.006 * smoothstep(.05, .03, np.abs(X[:, 0])) * smoothstep(-.06, -.02, X[:, 2]), edge=(70, 49, 36))[0]


def hair_o(r):
    """grey hair in a low twisted knot"""
    h, _ = pulled_back(r, (104, 99, 94), (132, 127, 121), None, 21, lambda X: -.004 * smoothstep(.05, .03, np.abs(X[:, 0])) * smoothstep(-.06, -.02, X[:, 2]), edge=(140, 134, 127)); return h + [hair.bun(r, (-.003, .036, -.176), (98, 93, 88), (134, 129, 122), R=.0255, q=.0215, seed=3)]


def hair_t(r):
    """white-grey side hair under the hat and a full beard"""
    import geom
    hl = hair.Hairline(r, lambda X: .003 * np.ones(len(X))); sh = hair.shell(r, HAIR + 'short02', hl, thick=.42, near=.030); e = hl.eye; keep = (sh.P[sh.F].mean(1) - e)[:, 1] < .052; q = sh.keep(keep); q.asset, q.img, q.alpha, q.hl = sh.asset, sh.img, sh.alpha, sh.hl; q.shader = hair.photo(q, (128, 123, 116), tip=(160, 155, 147), seed=31, contrast=.8)
    flow = lambda X: np.array([0, -1., -.12]) + unit(X - [0, .098, -.12]) * .3; fr = hair.fringe(r, hl, q, (164, 158, 150), flow=flow, seed=33, n=((90, 24), (28, 8)), edge_len=.017, top_len=.022, width=.0085, top=-1., topmask=lambda X: X[:, 1] < .030, shade=(.74, 1.))
    fr = [hair_below(p, e[1] + .046) for p in fr]; return [q] + fr + hair.beard(r, (118, 112, 104), (166, 160, 150), seed=35)


def hair_below(p, y):
    """drop cards that would come through the hat"""
    m = p.P[p.F][:, :, 1].max(1) < y; q = p.keep(m); q.__dict__.update({k: getattr(p, k) for k in ('img', 'alpha', 'shared', 'lod', 'solid', 'scalp', 'shader', 'twoside', 'sheet')}); q.vcol = p.vcol[q.kept]; q.charts = p.charts[m]; return q


CONFIG = {
    'char_player_a': dict(
        skins=[('mm', .55), ('my', .45)], tone=(190, 139, 108), contrast=1.05, chroma=.75, seed=1, sun=(.12, .24, .30), flush=(.02, .18, .16), freckles=.35, spots=.15, grime=.18, crease=.0011,
        lash='eyelashes02', brow='eyebrow012', brow_color=(44, 32, 25), hair=(46, 34, 26), scalp=.80, beard=dict(amount=.50, color=(70, 54, 45), grain=.55), iris=((98, 66, 38), (58, 38, 22)), hand_normal=.55,
        hairparts=hair_a, hair_size=1024, hair_ppm=2400, part_tone={'hand': (.90, .87, .85), 'foot': (.93, .91, .90)}, tris=dict(skin=[10500, 2500], cloth=[6200, 1500], hair=[2200, 720])),
    'char_player_b': dict(
        skins=[('fy', .45), ('fay', .30), ('fm', .25)], tone=(158, 107, 78), contrast=1.0, chroma=.75, seed=2, sun=(.10, .18, .22), flush=(.02, .14, .11), freckles=.55, grime=.14, crease=.0009,
        lash='eyelashes02', brow='eyebrow011', brow_color=(38, 26, 20), hair=(40, 27, 20), scalp=.88, iris=((112, 78, 42), (60, 42, 24)), hand_normal=.22, lips=(158, 88, 78), lip_y=lip, lid=1.1,
        hairparts=hair_b, hair_size=1024, hair_ppm=2000, dens=dict(torso=820, arm=1050, leg=620, hand=2000), part_tone={'hand': (.93, .91, .89), 'foot': (.95, .93, .92)}, cloth_ppm=820, tris=dict(skin=[11100, 2650], cloth=[4850, 1180], hair=[2200, 640])),
    'char_odessa': dict(
        skins=[('fam', .34), ('fo', .42), ('fm', .24)], tone=(124, 83, 61), contrast=1.25, chroma=.70, seed=3, sun=(.08, .13, .16), flush=(.01, .12, .10), freckles=.20, spots=.4, crease=.0024,
        lash='eyelashes01', brow='eyebrow001', brow_color=(92, 82, 74), hair=(96, 90, 84), scalp=.70, iris=((74, 46, 26), (36, 24, 16)), hand_normal=.35, lips=(128, 76, 66), lip_y=lip,
        hairparts=hair_o, hair_size=1024, hair_ppm=2000, part_tone={'hand': (.92, .90, .88)}, cloth_ppm=700, tris=dict(skin=[8300, 1900], cloth=[8000, 2100], hair=[2800, 760])),
    'char_tobias': dict(
        skins=[('mo', .65), ('moe', .35)], tone=(186, 132, 104), contrast=1.20, chroma=.80, seed=4, sun=(.10, .22, .25), flush=(.02, .24, .20), freckles=.15, spots=.40, crease=.0021,
        lash='eyelashes01', lash_color=(110, 96, 84), brow='eyebrow010', brow_color=(176, 170, 160), brow_gain=1.0, hair=(150, 145, 138), scalp=.55, beard=dict(amount=.60, color=(126, 118, 109), grain=.35), iris=((104, 122, 130), (54, 68, 78)), hand_normal=.75, ao_dist=.22,
        hairparts=hair_t, hair_size=1024, hair_ppm=1900, part_tone={'hand': (.93, .90, .88)}, cloth_ppm=660, tris=dict(skin=[7300, 1700], cloth=[8000, 2100], hair=[3700, 960])),
}
