"""Look of each person: skin blend and tone, eyes, brows, hair and triangle budgets."""
import numpy as np
import mh, hair
from geom import unit
from atlas import smoothstep

HAIR = 'makehuman_system_assets/hair/'


def hair_a(r):
    """short dark crop, brushed forward and a little to the side"""
    hl = hair.Hairline(r, lambda X: .002 - .013 * smoothstep(.045, .025, np.abs(X[:, 0])) * smoothstep(-.06, -.02, X[:, 2]) + .004 * np.exp(-(((np.abs(X[:, 0]) - .056) / .014) ** 2)) * (X[:, 1] > .03) * (X[:, 2] > -.05)); sh = hair.shell(r, HAIR + 'short02', hl, thick=.72, near=.040); sh.shader = hair.photo(sh, (50, 36, 27), tip=(66, 48, 35), seed=1)
    flow = lambda X: unit(X - [-.012, .098, -.135]) * .8 + np.array([.25, 0, .25]) * smoothstep(.05, .10, X[:, 1:2]) + np.array([0, -.9, -.05]) * smoothstep(.09, .03, X[:, 1:2])
    return [sh] + hair.fringe(r, hl, sh, (76, 55, 41), flow=flow, seed=4, shade=(.72, 1.))


CONFIG = {
    'char_player_a': dict(
        skins=[('mm', .55), ('my', .45)], tone=(190, 139, 108), contrast=1.05, chroma=.75, seed=1, sun=(.12, .24, .30), flush=(.02, .18, .16), freckles=.35, spots=.15, grime=.18, crease=.0011,
        lash='eyelashes02', brow='eyebrow012', brow_color=(44, 32, 25), hair=(46, 34, 26), scalp=.80, beard=dict(amount=.50, color=(70, 54, 45), grain=.55), iris=((98, 66, 38), (58, 38, 22)), hand_normal=.55,
        hairparts=hair_a, hair_size=1024, hair_ppm=2400, part_tone={'hand': (.90, .87, .85), 'foot': (.93, .91, .90)}, tris=dict(skin=[10800, 2500], cloth=[6200, 1500], hair=[2300, 750])),
}
